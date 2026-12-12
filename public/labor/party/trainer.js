// Smarttrainer per Web Bluetooth (FTMS oder Cycling Power). Läuft nur in Chrome, Edge, Opera (Desktop/Android).
// Firefox und Safari bieten Web Bluetooth nicht an. Mit echtem Gerät (Kickr Core) erster Test 06.12.2026: Verbindung steht, trennt aber ca. 5 s nach dem FTMS-Abonnement (Ursache offen).
const FTMS = 0x1826, CPS = 0x1818, INDOOR_BIKE_DATA = 0x2ad2, CPM = 0x2a63, FTMS_CONTROL = 0x2ad9;

// FTMS Indoor Bike Data (0x2AD2)
export function parseIndoorBikeData(dv) {
  const f = dv.getUint16(0, true); let o = 2; const r = {};
  if (!(f & 1)) o += 2; if (f & 2) o += 2;
  if (f & 4) { r.cadence = dv.getUint16(o, true) / 2; o += 2; }
  if (f & 8) o += 2; if (f & 16) o += 3; if (f & 32) o += 2;
  if (f & 64) { r.power = dv.getInt16(o, true); o += 2; }
  return r;
}
// Cycling Power Measurement (0x2A63), Kadenz aus Kurbelumdrehungen
export function makeCyclingPowerParser() {
  let prev = null;
  return function parse(dv) {
    const f = dv.getUint16(0, true), r = { power: dv.getInt16(2, true) }; let o = 4;
    if (f & 1) o += 1; if (f & 4) o += 2; if (f & 16) o += 6;
    if (f & 32) { const rev = dv.getUint16(o, true), t = dv.getUint16(o + 2, true);
      if (prev) { const dr = (rev - prev.rev + 65536) % 65536, dt = (t - prev.t + 65536) % 65536; if (dt > 0 && dt < 4096) r.cadence = dr / dt * 1024 * 60; }
      prev = { rev, t }; }
    return r;
  };
}

// Glättung der Trainerwerte (Flo, 07.12.2026: „die Leistung kommt irgendwie sekundenweise rüber“). Der Kickr meldet etwa einmal pro Sekunde,
// häufiger abfragen geht also nicht; stattdessen läuft der Wert pro Bild weich auf den letzten Messwert zu (Tiefpass, Zeitkonstante tau in s).
// tau = 0,8 s ist ein Vorschlag von Claude (nach rund 2,4 s sind 95 % einer Sprungänderung erreicht), nicht mit echtem Trainer abgestimmt.
// 12.12.2026 (Kevin: Schub und Tempo direkter an die Watt): 0,4 statt 0,8 s. Die Stufen des Kickr (ein Wert pro Sekunde) werden dadurch etwas
// deutlicher, dafür kommt ein Antritt doppelt so schnell an. Ebenfalls nicht mit echtem Trainer abgestimmt.
export const SMOOTH_TAU = 0.4;
export function smoothStep(cur, target, dt, tau = SMOOTH_TAU) { return cur + (target - cur) * (1 - Math.exp(-Math.max(0, dt) / tau)); }

export class Trainer {
  constructor() { this.power = 0; this.cadence = 0; this.last = 0; this.connected = false; this.name = ''; this.kind = ''; this.status = 'Nicht verbunden'; this.count = 0; this.listeners = []; this.dev = null; this.manual = false; this.lastError = ''; this.lines = []; this.prefer = 'ctl'; this.sm = null; this.gen = 0; this.handler = null; }
  get supported() { return typeof navigator !== 'undefined' && !!navigator.bluetooth; }
  get browser() { const u = navigator.userAgent; return /Firefox/i.test(u) ? 'Firefox' : /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Chrome|Chromium/i.test(u) ? 'Chrome' : /Safari/i.test(u) ? 'Safari' : 'diesem Browser'; }
  on(f) { this.listeners.push(f); }
  // Log mit Zeitstempel (letzte 1500 Zeilen), jede Statusmeldung landet automatisch darin
  log(m) { this.lines.push(new Date().toISOString().slice(11, 23) + ' ' + m); if (this.lines.length > 1500) this.lines.shift(); }
  dump() { return ['Watt-Fahrzeuge Trainer-Log', 'Browser: ' + (typeof navigator !== 'undefined' ? navigator.userAgent : '?'), 'Plattform: ' + (typeof navigator !== 'undefined' ? navigator.platform : '?'), 'Gerät: ' + (this.name || '-') + ', Dienst: ' + (this.kind || '-') + ', gewünscht: ' + this.prefer + ', Pakete: ' + this.count, 'Letzter Fehler: ' + (this.lastError || '-'), '---', ...this.lines].join('\n'); }
  set(st) { this.status = st; this.log(st); this.listeners.forEach(f => f(st)); }
  // Letzte Werte; nach 7 s ohne Daten Null (überbrückt kurze Abbrüche der Funkverbindung)
  read() {
    const now = performance.now(), stale = now - this.last > 7000, rw = stale ? 0 : this.power, rc = stale ? 0 : this.cadence;
    if (!this.sm) this.sm = { t: now, w: rw, c: rc };
    const dt = Math.min(0.5, (now - this.sm.t) / 1000); this.sm.t = now; this.sm.w = smoothStep(this.sm.w, rw, dt); this.sm.c = smoothStep(this.sm.c, rc, dt);
    return { watts: this.sm.w, cad: this.sm.c, rawWatts: rw, rawCad: rc, fresh: !stale };
  }
  onData(r) {
    const gap = this.last ? Math.round(performance.now() - this.last) : 0; this.last = performance.now(); this.count++;
    if (r.power !== undefined) this.power = Math.max(0, r.power); if (r.cadence !== undefined) this.cadence = Math.max(0, r.cadence);
    if (this.count <= 5 || this.count % 10 === 0 || gap > 2000) this.log('Paket ' + this.count + ': ' + (r.power !== undefined ? r.power + ' W' : 'keine Leistung') + ', ' + (r.cadence !== undefined ? Math.round(r.cadence) + ' rpm' : 'keine Kadenz') + ', Abstand ' + gap + ' ms');
  }
  // Testmodus wie Zwift/MyWhoosh: Control Point abonnieren (Indications) und "Request Control" (0x00) senden; senkt danach den Widerstand (Zielwiderstand 0, Gefälle -3 %)
  async requestControl(s) {
    try {
      const cp = await s.getCharacteristic(FTMS_CONTROL); this.cp = cp;
      cp.addEventListener('characteristicvaluechanged', e => { const v = new Uint8Array(e.target.value.buffer); this.log('Control Point Antwort: ' + Array.from(v).map(b => b.toString(16).padStart(2, '0')).join(' ') + (v[0] === 0x80 ? (v[2] === 1 ? ' (Erfolg)' : ' (Ergebnis ' + v[2] + ')') : '')); });
      await cp.startNotifications(); this.log('Control Point abonniert');
      const wait = ms => new Promise(r => setTimeout(r, ms));
      await cp.writeValueWithResponse(new Uint8Array([0x00])); this.log('Request Control gesendet'); await wait(300);
      // Widerstand senken, damit man per Hand drehen kann: erst Zielwiderstand 0 (0x04), dann zusätzlich Simulation mit leichtem Gefälle -3 % (0x11)
      await cp.writeValueWithResponse(new Uint8Array([0x04, 0x00])); this.log('Zielwiderstand 0 gesendet'); await wait(300);
      await cp.writeValueWithResponse(new Uint8Array([0x11, 0x00, 0x00, 0x04, 0xfe, 0x00, 0x00])); this.log('Simulation Gefälle -3 % gesendet (Widerstand niedrig)');
    } catch (e) { this.log('Steuerung anfordern fehlgeschlagen: ' + String((e && e.message) || e)); }
  }
  async viaFtms(server, ctl) { const s = await server.getPrimaryService(FTMS); if (ctl) await this.requestControl(s); const c = await s.getCharacteristic(INDOOR_BIKE_DATA); c.addEventListener('characteristicvaluechanged', e => this.onData(parseIndoorBikeData(e.target.value))); await c.startNotifications(); this.log('FTMS Indoor Bike Data abonniert'); return ctl ? 'FTMS mit Steuerung' : 'FTMS'; }
  async viaCps(server) { const s = await server.getPrimaryService(CPS), c = await s.getCharacteristic(CPM), parse = makeCyclingPowerParser(); c.addEventListener('characteristicvaluechanged', e => this.onData(parse(e.target.value))); await c.startNotifications(); this.log('Cycling Power Measurement abonniert'); return 'Cycling Power'; }
  // Dienste abonnieren: gewünschter zuerst (FTMS oder Cycling Power), der andere als Ersatz
  async subscribe(server, quiet) {
    if (!quiet) try { const l = await server.getPrimaryServices(); this.log('Dienste des Geräts: ' + l.map(s => s.uuid.slice(4, 8)).join(', ')); } catch (e) { this.log('Dienste nicht lesbar: ' + String((e && e.message) || e)); }
    const order = this.prefer === 'cps' ? [() => this.viaCps(server), () => this.viaFtms(server)] : this.prefer === 'ctl' ? [() => this.viaFtms(server, true), () => this.viaCps(server)] : [() => this.viaFtms(server), () => this.viaCps(server)];
    try { return await order[0](); } catch (e) { this.log('Erster Dienst nicht nutzbar: ' + String((e && e.message) || e)); }
    return await order[1]();
  }
  // Nach einem Abbruch (z. B. weil eine andere App den Trainer greift) mehrmals neu verbinden
  async reconnect() {
    const gen = this.gen;
    for (let i = 1; i <= 6 && !this.manual && gen === this.gen; i++) {
      this.set('Verbindung verloren nach ' + this.count + ' Paketen. Verbinde neu (' + i + '/6) …');
      await new Promise(r => setTimeout(r, i === 1 ? 300 : 1200 * i)); if (this.manual || gen !== this.gen) return;
      try { const server = await this.dev.gatt.connect(); this.kind = await this.subscribe(server, true); if (gen !== this.gen) return; this.connected = true; this.last = performance.now(); this.busy = false; this.set('Wieder verbunden: ' + this.name + ' (' + this.kind + ').'); return; } catch (e) { this.lastError = String((e && e.message) || e); this.log('Versuch ' + i + ' fehlgeschlagen: ' + this.lastError); }
    }
    if (gen !== this.gen) return;
    this.busy = false; this.connected = false;
    this.set('Getrennt (nach ' + this.count + ' Paketen). ' + (this.lastError ? 'Letzter Fehler: ' + this.lastError + '. ' : '') + 'Ursache oft: eine andere App oder ein Gerät (Wahoo-App, Zwift, Handy) hält die Verbindung. Alle schließen, Trainer kurz vom Strom nehmen, neu koppeln.');
  }
  // prefer: 'ftms' (Standard), 'cps' (Cycling Power zuerst) oder 'ctl' (FTMS mit Steuerung und niedrigem Widerstand, Test)
  async connect(prefer) {
    if (prefer) this.prefer = prefer;
    this.gen++; this.busy = false; this.connected = false; // laufende Wiederverbindung abbrechen
    if (this.dev && this.handler) { try { this.dev.removeEventListener('gattserverdisconnected', this.handler); } catch (e) { /* egal */ } try { if (this.dev.gatt.connected) this.dev.gatt.disconnect(); } catch (e) { /* egal */ } }
    if (!this.supported) { this.set(this.browser === 'Firefox' ? 'Firefox kann kein Web Bluetooth. Bitte Chrome oder Edge nehmen.' : 'Dieser Browser kann kein Web Bluetooth (Chrome oder Edge nutzen).'); return false; }
    try {
      this.manual = false; this.count = 0; this.lastError = '';
      this.set('Suche Trainer … (Auswahlfenster des Browsers beachten), Dienst zuerst: ' + (this.prefer === 'cps' ? 'Cycling Power' : this.prefer === 'ctl' ? 'FTMS mit Steuerungsanfrage' : 'FTMS'));
      const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [FTMS] }, { services: [CPS] }], optionalServices: [FTMS, CPS] });
      return await this.attach(dev);
    } catch (e) {
      const m = String((e && e.message) || e); this.lastError = m; this.set(/cancel|chosen/i.test(m) ? 'Abgebrochen: kein Gerät gewählt.' : 'Verbindung fehlgeschlagen: ' + m); return false;
    }
  }
  // Mit einem gewählten (oder früher erlaubten) Gerät verbinden und Werte abonnieren; merkt sich das Gerät für das automatische Verbinden
  async attach(dev, timeoutMs) {
    try {
      this.manual = false; this.count = 0; this.lastError = '';
      this.dev = dev; this.log('Gerät gewählt: ' + (dev.name || '(ohne Name)') + ', id ' + String(dev.id || '').slice(0, 8));
      this.handler = () => { this.log('Ereignis gattserverdisconnected nach ' + this.count + ' Paketen, manuell=' + this.manual); if (this.manual) { this.connected = false; this.set('Getrennt'); } else if (!this.busy) { this.busy = true; this.reconnect(); } }; // connected bleibt während der Wiederverbindung wahr, damit das Fahrzeug nicht auf den Auto-Fahrer umschaltet
      dev.addEventListener('gattserverdisconnected', this.handler);
      this.set('Verbinde mit ' + (dev.name || 'Trainer') + ' …');
      const conn = dev.gatt.connect(), server = await (timeoutMs ? Promise.race([conn, new Promise((_, rej) => setTimeout(() => rej(new Error('Zeitüberschreitung')), timeoutMs))]) : conn);
      this.log('GATT verbunden'); const kind = await this.subscribe(server);
      this.connected = true; this.name = dev.name || 'Trainer'; this.kind = kind; this.last = performance.now();
      try { localStorage.setItem('wf_trainer_id', dev.id); } catch (e) { /* privat */ }
      this.set('Verbunden: ' + this.name + ' (' + kind + '). Tritt kurz in die Pedale, dann erscheinen Werte.'); return true;
    } catch (e) {
      const m = String((e && e.message) || e); this.lastError = m; this.set(/cancel|chosen/i.test(m) ? 'Abgebrochen: kein Gerät gewählt.' : 'Verbindung fehlgeschlagen: ' + m); return false;
    }
  }
  // Früher gekoppelten Trainer ohne Auswahlfenster wieder verbinden (nur wo der Browser getDevices kennt, z. B. aktuelles Chrome)
  async autoConnect() {
    if (this.connected || this.busy || !this.supported || !navigator.bluetooth.getDevices) return false;
    let id = null; try { id = localStorage.getItem('wf_trainer_id'); } catch (e) { /* privat */ } if (!id) return false;
    try { const devs = await navigator.bluetooth.getDevices(), dev = devs.find(d => d.id === id); if (!dev) return false;
      this.gen++; this.set('Verbinde automatisch mit ' + (dev.name || 'Trainer') + ' …'); return await this.attach(dev, 10000);
    } catch (e) { this.log('Automatisch verbinden nicht möglich: ' + String((e && e.message) || e)); return false; }
  }
  // Simulation wie draußen (FTMS Op 0x11): Steigung in %, Gegenwind in m/s (positiv = Gegenwind), Rollwiderstand, Luftwiderstandsbeiwert·Fläche.
  // Nur mit Steuerung (Verbindung mit prefer 'ctl'). Werte werden auf vernünftige Grenzen begrenzt.
  async setSim(gradePct, windMs, crr = 0.004, cw = 0.51) {
    if (!this.cp || !this.connected || this.simBusy) return false; this.simBusy = true;
    const g = Math.round(Math.max(-15, Math.min(20, gradePct)) * 100), w = Math.round(Math.max(-30, Math.min(30, windMs)) * 1000), b = new DataView(new ArrayBuffer(7));
    b.setUint8(0, 0x11); b.setInt16(1, w, true); b.setInt16(3, g, true); b.setUint8(5, Math.round(crr * 10000)); b.setUint8(6, Math.round(cw * 100));
    try { await this.cp.writeValueWithResponse(new Uint8Array(b.buffer)); return true; } catch (e) { this.log('Simulation senden fehlgeschlagen: ' + String((e && e.message) || e)); return false; } finally { this.simBusy = false; }
  }
  disconnect() { this.manual = true; this.gen++; this.busy = false; this.log('Trennen durch Nutzer'); try { if (this.dev && this.dev.gatt.connected) this.dev.gatt.disconnect(); } catch (e) { /* egal */ } this.connected = false; this.set('Getrennt'); }
}

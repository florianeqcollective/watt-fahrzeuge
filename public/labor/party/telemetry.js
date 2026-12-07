// Rennbericht: sammelt während des Rennens Messwerte des Spielers und schickt sie am Ende automatisch an die Annahmestelle (Google-Tabelle).
// Kein Kopieren durch Tester nötig. Abschaltbar mit localStorage.wf_upload = '0'. Lokal liegt der letzte Bericht in window.__party.tel.report.
import { zoneOf } from './config.js';
import { recordRace, zonesFromRatios } from './account/history.js';
import { VERSION } from './version.js';

export const BUILD = 'Version ' + VERSION;  // Issue #17: Versionsnummer der Stage steht in jedem Rennbericht
// Adresse der Annahmestelle (Google Apps Script als Web-App); leer = kein Hochladen
export const UPLOAD_URL = 'https://script.google.com/macros/s/AKfycbwrimSYa81vDCnIZWUcbMy8P5GAfq9B85ss4_BNsLXdybxeshu2xSLdlddp0aarXOLmXQ/exec';
const KEY_ON = 'wf_upload', KEY_ID = 'wf_tester';

export function uploadEnabled() { try { return localStorage.getItem(KEY_ON) !== '0'; } catch (e) { return true; } }
export function setUploadEnabled(on) { try { localStorage.setItem(KEY_ON, on ? '1' : '0'); } catch (e) { /* egal */ } }
function testerId() { try { let t = localStorage.getItem(KEY_ID); if (!t) { t = Math.random().toString(36).slice(2, 8); localStorage.setItem(KEY_ID, t); } return t; } catch (e) { return 'anon'; } }

const fmtT = t => { const m = Math.floor(t / 60), s = Math.round(t - m * 60); return m + ':' + (s < 10 ? '0' : '') + s; };
const pct = (a, n) => n ? Math.round(100 * a / n) + ' %' : '-';

export class Telemetry {
  constructor() { this.errors = []; this.active = false; addEventListener('error', e => { if (this.errors.length < 8) this.errors.push(String(e.message || e).slice(0, 160)); }); }
  start(race, player, S, trainer, trackName) {
    this.active = true; this.sent = false; this.race = race; this.player = player; this.S = S; this.trainer = trainer; this.trackName = trackName;
    this.samples = []; this.events = []; this.dts = []; this.nextT = 0; this.noData = 0; this.errors0 = this.errors.length;
    this.startedAt = new Date(); race.listeners.push(e => { if (this.active && this.events.length < 80) this.events.push(fmtT(Math.max(0, e.t)) + ' ' + e.text); });
  }
  // pro Bild aufrufen
  tick(dt) {
    if (!this.active) return; const race = this.race, p = this.player; if (race.t < 0) return;
    if (dt > 0) this.dts.push(dt);
    if (race.t >= this.nextT && !p.finished) {
      this.nextT = race.t + 1; const o = p.last || {}; const real = this.trainer.connected; const fresh = real ? this.trainer.read().fresh : true; if (real && !fresh) this.noData++;
      this.samples.push({ t: Math.round(race.t), lap: p.lap, rank: p.rank, w: Math.round(o.watts || 0), cad: Math.round(o.cad || 0), r: o.r || 0, v: p.v, g: p.grade || 0, goal: p.goal ? p.goal.kind + (p.goal.ok ? '+' : '-') : '', fx: (p.fx.boost > 0 ? 'B' : '') + (p.fx.shield > 0 ? 'S' : '') + (p.fx.sog > 0 ? 'G' : '') + (p.fx.calm > 0 ? 'C' : ''), fresh, pk: this.trainer.count });
    }
  }
  build(kind) {
    const race = this.race, p = this.player, S = this.S, tr = this.trainer, sm = this.samples, n = sm.length || 1; const L = [];
    const mean = k => sm.reduce((a, s) => a + s[k], 0) / n; const z = [0, 0, 0, 0, 0, 0, 0, 0]; sm.forEach(s => z[zoneOf(s.r)]++);
    const dts = this.dts.slice().sort((a, b) => a - b); const fps = dts.length ? Math.round(1 / (dts.reduce((a, b) => a + b, 0) / dts.length)) : 0; const fpsLow = dts.length ? Math.round(1 / dts[Math.floor(dts.length * 0.95)]) : 0;
    const goalsOffered = (race.offerLog || []).filter(o => o.pl).length;
    L.push('Rennbericht (' + kind + ') ' + BUILD);
    L.push('Zeit: ' + this.startedAt.toISOString() + ', Tester ' + testerId() + ', Spielername ' + S.name);
    L.push('Browser: ' + navigator.userAgent + ' | ' + navigator.platform + ' | Fenster ' + innerWidth + 'x' + innerHeight + ' @' + (devicePixelRatio || 1) + ', Grafik ' + (S.quality || 'auto'));
    L.push('Bildrate: Mittel ' + fps + ', untere 5 % ' + fpsLow + ' (QR-03: 30 gefordert)');
    L.push('Strecke ' + this.trackName + ', ' + race.laps + ' Runden, ' + S.minutes + ' min, FTP ' + S.ftp + ', Fahrzeug ' + p.veh.name + ', ' + race.R.length + ' Fahrer');
    L.push('Antrieb: ' + (tr.connected ? 'echter Trainer ' + tr.name + ' (' + tr.kind + '), Pakete ' + tr.count + ', Sekunden ohne frische Daten ' + this.noData : S.drive === 'manual' ? 'Tasten' : 'Auto-Fahrer'));
    L.push('Ergebnis: Platz ' + p.place + ' von ' + race.R.length + ', ' + (p.finished ? 'Zeit ' + fmtT(p.finishT) : 'nicht im Ziel, Rennzeit ' + fmtT(race.t)) + ', Punkte ' + p.points);
    L.push('Spieler: überholt ' + p.stats.overtakes + ', Aufgaben geschafft ' + p.stats.goals + ' (Sprint ' + (p.stats.sprint || 0) + ', Intervall ' + (p.stats.interval || 0) + ', Kadenz ' + (p.stats.cadence || 0) + '), verpasst ' + p.stats.fails + ', angeboten ' + goalsOffered + ', Sog ' + Math.round(p.stats.draftT) + ' s');
    L.push('Leistung: Mittel ' + Math.round(mean('w')) + ' W, Maximum ' + Math.max(0, ...sm.map(s => s.w)) + ' W, Kadenz Mittel ' + Math.round(mean('cad')) + ' rpm; Zonen Z1 ' + pct(z[1], n) + ', Z2 ' + pct(z[2], n) + ', Z3 ' + pct(z[3], n) + ', Z4 ' + pct(z[4], n) + ', Z5 ' + pct(z[5], n) + ', Z6 ' + pct(z[6], n) + ', Z7 ' + pct(z[7], n));
    L.push('Fehler im Browser: ' + (this.errors.slice(this.errors0).join(' | ') || 'keine'));
    L.push('--- Verlauf jede Sekunde: Zeit Runde Rang Watt rpm Anteil-FTP km/h Steigung% Aufgabe(+ erfüllt) Effekte(B Boost S Schild G Sog) Daten(0 = ohne frische Trainerdaten) Pakete-seit-Start');
    sm.forEach(s => { L.push(fmtT(s.t) + ' L' + s.lap + ' #' + s.rank + ' ' + s.w + 'W ' + s.cad + 'rpm ' + s.r.toFixed(2) + ' ' + Math.round(s.v * 3.6) + 'km/h ' + (s.g * 100).toFixed(1) + '% ' + (s.goal || '-') + ' ' + (s.fx || '-') + ' ' + (s.fresh ? 1 : 0) + ' ' + s.pk); });
    L.push('--- Ereignisse');
    this.events.forEach(e => L.push(e));
    L.push('--- Trainer-Log (komplett)');
    tr.dump().split('\n').forEach(l => L.push(l));
    return L.join('\n');
  }
  // Bericht in Teile von 40000 Zeichen zerlegen (Zellgrenze der Tabelle), jeder Teil eine Zeile
  async post(kind, text, beacon) {
    const parts = []; for (let i = 0; i < text.length; i += 40000) parts.push(text.slice(i, i + 40000)); if (!parts.length) parts.push('');
    const id = Date.now().toString(36); let ok = true;
    for (let i = 0; i < parts.length; i++) {
      const body = JSON.stringify({ tester: testerId(), name: this.S.name, build: BUILD, kind: kind + ' ' + id + ' Teil ' + (i + 1) + '/' + parts.length, summary: i === 0 ? text.split('\n').slice(0, 9).join(' | ').slice(0, 900) : '', text: parts[i] });
      try {
        if (beacon && navigator.sendBeacon) navigator.sendBeacon(UPLOAD_URL, new Blob([body], { type: 'text/plain;charset=utf-8' }));
        else await fetch(UPLOAD_URL, { method: 'POST', mode: 'no-cors', keepalive: parts.length === 1, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body });
      } catch (e) { ok = false; }
    }
    return ok;
  }
  // Seite wird geschlossen: Bericht noch schnell per Beacon senden
  flush() { if (!this.active || !this.race || this.race.t < 15 || !UPLOAD_URL || !uploadEnabled()) return; this.active = false; try { this.post('Seite geschlossen', this.build('Seite geschlossen'), true); } catch (e) { /* egal */ } }
  // Rennen zu Ende oder abgebrochen: Bericht bauen und senden; liefert { text, sent }
  async finish(kind) {
    if (!this.active) return null; this.active = false; let text = ''; try { text = this.build(kind); } catch (e) { text = 'Bericht konnte nicht gebaut werden: ' + String((e && e.message) || e); }
    this.report = text; let sent = false;
    try { recordRace(localStorage, { kind, zones: zonesFromRatios(this.samples.map(x => x.r)) }); } catch (e) { /* Verlauf ist Zusatz, nie das Rennen stören */ }
    if (UPLOAD_URL && uploadEnabled()) { sent = await this.post(kind, text); }
    this.sent = sent; return { text, sent };
  }
}

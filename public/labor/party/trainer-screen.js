// Bildschirm "Trainer koppeln": hängt sich an das Menü (Startseite bekommt einen Knopf), ohne menu.js zu ändern.
export function installTrainerScreen(menu, trainer, S) {
  const root = document.getElementById('menus'); const d = document.createElement('div'); d.className = 'screen'; d.id = 'scr-trainer'; root.appendChild(d); menu.screens.trainer = d;
  const $ = (q, r) => (r || d).querySelector(q);
  menu.r_trainer = function (el) {
    const sup = trainer.supported, br = trainer.browser;
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Trainer koppeln</h2>
<p class="sub">Dein Smarttrainer (z. B. Wahoo Kickr) schickt Leistung und Kadenz per Bluetooth. Dein Fahrzeug fährt dann mit deiner echten Leistung, alles relativ zu deiner FTP.</p>
<div class="card" style="max-width:720px"><div class="${sup ? 'muted' : ''}" id="bt" style="font-weight:800;${sup ? '' : 'color:#ffb4a8'}">${sup ? 'Dein Browser (' + br + ') kann Web Bluetooth.' : (br === 'Firefox' ? 'Firefox kann kein Web Bluetooth und lässt sich dafür nicht umstellen. Bitte diese Seite in Chrome oder Edge öffnen (Windows, macOS, Linux oder Android). iPhone/iPad und Safari gehen nicht.' : 'Dieser Browser (' + br + ') kann kein Web Bluetooth. Bitte Chrome oder Edge nutzen.')}</div>
<div class="row" style="margin-top:14px"><button class="btn main" id="go" ${sup ? '' : 'disabled'}>Trainer suchen</button><button class="btn small" id="go2" ${sup ? '' : 'disabled'} title="Falls die Verbindung alle paar Sekunden abbricht">Alternativ: Cycling Power</button><button class="btn small" id="go3" ${sup ? '' : 'disabled'} title="Falls der Trainer die Steuerung ablehnt: nur Leistung und Kadenz lesen, der Widerstand bleibt unverändert">Nur lesen (ohne Widerstand)</button><button class="btn small" id="off" style="display:none">Trennen</button></div>
<div id="st" class="muted" style="margin-top:10px;min-height:1.4em"></div>
<div class="row" style="margin-top:14px;gap:26px"><div><div class="muted">LEISTUNG</div><div class="code" style="font-size:44px;letter-spacing:2px" id="w">–</div></div><div><div class="muted">KADENZ</div><div class="code" style="font-size:44px;letter-spacing:2px;color:#2fd5ff" id="c">–</div></div><div><div class="muted">PAKETE</div><div id="n" style="font-size:22px;font-weight:900">0</div></div></div></div>
<div class="card" style="max-width:720px;margin-top:14px"><div class="muted">VORHER PRÜFEN</div><ul style="margin:8px 0 0 18px;line-height:1.6"><li>Trainer eingesteckt, kurz antreten, damit er aufwacht.</li><li>Zwift, Garmin, Wahoo-App und andere Programme schließen: Die meisten Trainer erlauben nur eine Verbindung.</li><li>Bluetooth am Rechner an. Das Auswahlfenster des Browsers zeigt die Geräte, wähle deinen Trainer (Name oft "KICKR …").</li><li>Bricht die Verbindung alle paar Sekunden ab, probiere "Alternativ: Cycling Power" oder "Test: FTMS mit Steuerung".</li><li>Prüfe oben deine FTP in der Konfiguration, sonst stimmen die Zonen nicht.</li></ul></div>
<div class="card" style="max-width:720px;margin-top:14px"><div class="row" style="justify-content:space-between"><div class="muted">VERBINDUNGS-LOG</div><button class="btn small" id="cp">Log kopieren</button></div><pre id="lg" style="margin:8px 0 0;max-height:190px;overflow:auto;font-size:12px;line-height:1.4;white-space:pre-wrap;user-select:text"></pre></div>
<div class="row" style="margin-top:16px"><button class="btn cy" id="cfg">Konfiguration</button><button class="btn" id="hm">Zum Menü</button></div></div>`;
    const lg = () => { const p = $('#lg', el); p.textContent = trainer.lines.slice(-40).join('\n'); p.scrollTop = p.scrollHeight; };
    const show = () => { $('#st', el).textContent = trainer.status; $('#off', el).style.display = trainer.connected ? '' : 'none'; lg(); };
    show(); trainer.listeners = trainer.listeners.filter(f => !f.screen); const f = () => { if (menu.cur === 'trainer') show(); }; f.screen = 1; trainer.on(f);
    const tick = () => { if (menu.cur !== 'trainer') return; const r = trainer.read(); $('#w', el).textContent = trainer.connected && r.fresh ? Math.round(r.watts) + ' W' : '–'; $('#c', el).textContent = trainer.connected && r.fresh ? Math.round(r.cad) + ' rpm' : '–'; $('#n', el).textContent = trainer.count; lg(); menu.later(tick, 500); };
    tick();
    $('#go', el).onclick = async () => { await trainer.connect('ctl'); show(); };
    $('#go2', el).onclick = async () => { await trainer.connect('cps'); show(); };
    $('#go3', el).onclick = async () => { await trainer.connect('ftms'); show(); };
    $('#off', el).onclick = () => trainer.disconnect();
    $('#cp', el).onclick = async () => { const t = trainer.dump(), b = $('#cp', el), n = trainer.lines.length, z = new Date().toTimeString().slice(0, 8); try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert ✓ ' + n + ' Zeilen, ' + z; } catch (e) { $('#lg', el).textContent = t; b.textContent = 'Text unten markieren und kopieren'; } clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = 'Log kopieren'; }, 3000); };
    $('#bk', el).onclick = () => menu.go('start'); $('#hm', el).onclick = () => menu.go('start'); $('#cfg', el).onclick = () => menu.go('config');
  };
  // Startseite: Knopf "Trainer koppeln" mit Status
  const orig = menu.r_start.bind(menu);
  menu.r_start = function (el) {
    orig(el); const note = el.querySelector('p.muted'); if (note) note.textContent = 'Demo ohne Server: Freunde und Bots sind simuliert. Gefahren wird mit Auto-Fahrer, Tasten oder mit deinem Smarttrainer (Bluetooth, nur Chrome oder Edge, mit echtem Gerät noch ungetestet).'; const b = document.createElement('button'); b.className = 'btn cy'; b.id = 'mTrainer'; b.textContent = trainer.connected ? 'Trainer: ' + trainer.name + ' ✓' : 'Trainer koppeln (Bluetooth)';
    b.onclick = () => menu.go('trainer'); const m = el.querySelector('.menu'); m.insertBefore(b, m.children[2]);
  };
}

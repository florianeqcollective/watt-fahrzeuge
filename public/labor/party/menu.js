// Menüs: Startseite, Konfig, Verbinden (simuliert), Streckenwahl, Fahrzeugwahl, Ergebnis.
// Die Verbindung ist hier nur eine Simulation (kein Server): Code und Freundesliste füllen die Lobby mit Mitspielern, die sich wie echte verhalten.
import { BOT_NAMES, COLORS, MINUTES, saveSettings, defaults } from './config.js';
import { VEH } from './vehicles.js';
import { Rig } from './rig.js';
import { TRACKS } from './tracks.js';
const T = THREE;
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const mkCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[Math.floor(Math.random() * L.length)]; return s; };

function pathOf(def) {
  const c = new T.CatmullRomCurve3(def.ctrl.map(p => new T.Vector3(p[0], 0, p[1])), true, 'catmullrom', 0.5);
  return c.getSpacedPoints(160);
}
function drawPath(cv, def, col) {
  const dpr = 2, w = cv.clientWidth * dpr || 400, h = cv.clientHeight * dpr || 340; cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const P = pathOf(def); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
  const sc = Math.min((w - 50) / (x1 - x0), (h - 50) / (z1 - z0)), ox = (w - (x1 - x0) * sc) / 2, oz = (h - (z1 - z0) * sc) / 2;
  c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => { const X = ox + (p.x - x0) * sc, Z = oz + (p.z - z0) * sc; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.closePath();
  c.strokeStyle = '#07030f'; c.lineWidth = 16; c.stroke(); c.strokeStyle = col; c.lineWidth = 9; c.stroke();
  const s = P[0]; c.fillStyle = '#fff'; c.fillRect(ox + (s.x - x0) * sc - 3, oz + (s.z - z0) * sc - 11, 6, 22);
}

export class Menu {
  constructor(root, S, api) {
    this.root = root; this.S = S; this.api = api; this.lobby = null; this.cur = null; this.timers = []; this.series = {};
    this.screens = {}; ['start', 'config', 'connect', 'track', 'vehicle', 'results'].forEach(n => { const d = document.createElement('div'); d.className = 'screen'; d.id = 'scr-' + n; root.appendChild(d); this.screens[n] = d; });
    this.pv = null;
  }
  clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }
  later(f, ms) { const t = setTimeout(f, ms); this.timers.push(t); }
  go(n, arg) {
    this.clearTimers(); this.stopPreview();
    for (const k in this.screens) this.screens[k].classList.toggle('on', k === n);
    this.cur = n; if (n !== 'results') this.api.menuBg(true); this['r_' + n](this.screens[n], arg);
  }
  hide() { this.clearTimers(); this.stopPreview(); for (const k in this.screens) this.screens[k].classList.remove('on'); this.cur = null; }
  save() { saveSettings(this.S); }

  // ---------- Start ----------
  r_start(el) {
    el.innerHTML = `<div class="wrap"><h1 class="logo"><svg viewBox="0 0 280 150" role="img" aria-label="Wattzzz Up"><text aria-hidden="true" x="140" y="72" font-size="44" textLength="240" lengthAdjust="spacingAndGlyphs">WATTZZZ</text><text aria-hidden="true" class="up" x="140" y="128" font-size="52">UP</text></svg><small>Smarttrainer-Party · Prototyp</small></h1>
<p class="sub">Tritt in die Pedale, dein Fahrzeug fährt. Hinten gibt es mehr Hilfen, vorn nur kleine. Überholen geht von selbst, Windschatten gibt es obendrauf.</p>
<div class="menu">
<button class="btn main" id="mFriends">Mit Freunden fahren</button>
<button class="btn pink" id="mSolo">Schnellstart: Solo gegen Bots</button>
<button class="btn" id="mWelt">🌍 Reisen: Welt, Deutschland, Afrika (Entwurf)</button>
<button class="btn cy" id="mCfg">Konfiguration</button>
<button class="btn" id="mAbout">Stand und Hinweise</button></div>
<p class="muted" style="margin-top:26px;max-width:60ch">Demo ohne Server: Freunde und Bots sind simuliert, gefahren wird mit Auto-Fahrer oder Tasten. Echter Smarttrainer (Bluetooth) ist noch nicht angebunden.</p>
<div id="about" class="card" style="display:none;margin-top:16px;max-width:640px"><b>Stand:</b> Browser-3D bleibt (ADR-0009). Zwei Strecken, sechs Fahrzeuge, simulierte Lobby, Bots mit Kadenz-Kraft-Modell, Windschatten, Aufgaben abhängig vom Rang. <br><br><b>Nicht getestet:</b> echter Trainer, Bildrate auf echter GPU, Mehrspieler über Netzwerk.</div></div>`;
    $('#mFriends', el).onclick = () => { this.newLobby(); this.go('connect'); };
    $('#mSolo', el).onclick = () => { this.newLobby(); this.fillBots(this.S.bots); this.go('track'); };
    $('#mWelt', el).onclick = () => { location.href = new URL('../weltreise/', import.meta.url).href; }; // Einzelspieler-Weltreise, Entwurf (Kevin, 07.12.2026)
    $('#mCfg', el).onclick = () => this.go('config');
    $('#mAbout', el).onclick = () => { const a = $('#about', el); a.style.display = a.style.display === 'none' ? 'block' : 'none'; };
  }

  // ---------- Konfig ----------
  r_config(el) {
    const S = this.S;
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Konfiguration</h2><p class="sub">Alles wird auf diesem Gerät gespeichert.</p>
<div class="grid g2">
<div class="card grid"><label class="f">Dein Name<input type="text" id="cName" maxlength="12" value="${esc(S.name)}"></label>
<label class="f">FTP in Watt (alle Aufgaben sind relativ dazu)<input type="number" id="cFtp" min="80" max="500" value="${S.ftp}"></label>
<label class="f">Gewicht in kg<input type="number" id="cW" min="35" max="160" value="${S.weight}"></label>
<label class="f">Fahrweise<select id="cDrive"><option value="trainer">Smarttrainer (Standard)</option><option value="manual">Manuell (Pfeiltasten)</option><option value="auto">Auto-Fahrer (zum Zuschauen)</option></select></label></div>
<div class="card grid"><div><div class="muted" style="margin-bottom:6px">RENNDAUER</div><div class="chips" id="cMin">${MINUTES.map(m => `<button class="chip${S.minutes === m ? ' sel' : ''}" data-m="${m}">${m} min</button>`).join('')}</div></div>
<label class="f">Bots im Rennen: <span id="cBn">${S.bots}</span><input type="range" id="cB" min="0" max="7" value="${S.bots}"></label>
<label class="f">Tageszeit<select id="cNight"><option value="auto">Je nach Strecke</option><option value="day">Immer Tag</option><option value="night">Immer Nacht</option></select></label>
<label class="f">Grafik<select id="cQ"><option value="auto">Automatisch</option><option value="low">Sparsam</option><option value="high">Hoch</option></select></label></div>
<div class="card grid"><label class="f">Freundesliste (Komma getrennt)<input type="text" id="cFr" value="${esc(S.friends.join(', '))}"></label><div class="muted">Die Freunde sind in dieser Demo simuliert.</div></div>
<div class="card grid"><label class="f">Schildgröße im Spiel: <span id="cHn">${Math.round((S.hudScale || 1) * 100)} %</span><input type="range" id="cH" min="60" max="140" value="${Math.round((S.hudScale || 1) * 100)}"></label>
<label class="f">Federung der Fahrzeuge (weich bis straff)<input type="range" id="cSoft" min="0" max="100" value="${Math.round((S.soft != null ? S.soft : 0.15) * 100)}"></label>
<button class="btn small" id="cReset">Zurücksetzen</button></div></div></div>`;
    $('#cDrive', el).value = S.drive; $('#cNight', el).value = S.night == null ? 'auto' : S.night ? 'night' : 'day'; $('#cQ', el).value = S.quality;
    const bind = (id, fn, ev) => $(id, el).addEventListener(ev || 'input', fn);
    bind('#cName', e => { S.name = e.target.value.trim() || 'Du'; this.save(); });
    bind('#cFtp', e => { S.ftp = Math.max(80, Math.min(500, +e.target.value || 250)); this.save(); });
    bind('#cW', e => { S.weight = +e.target.value || 75; this.save(); });
    bind('#cDrive', e => { S.drive = e.target.value; this.save(); }, 'change');
    bind('#cNight', e => { const v = e.target.value; S.night = v === 'auto' ? null : v === 'night'; this.save(); }, 'change');
    bind('#cQ', e => { S.quality = e.target.value; this.save(); }, 'change');
    bind('#cB', e => { S.bots = +e.target.value; $('#cBn', el).textContent = S.bots; this.save(); });
    bind('#cFr', e => { S.friends = e.target.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 12); this.save(); });
    bind('#cH', e => { S.hudScale = +e.target.value / 100; $('#cHn', el).textContent = e.target.value + ' %'; this.save(); });
    bind('#cSoft', e => { S.soft = +e.target.value / 100; this.save(); });
    el.querySelectorAll('#cMin .chip').forEach(b => b.onclick = () => { S.minutes = +b.dataset.m; this.save(); el.querySelectorAll('#cMin .chip').forEach(x => x.classList.toggle('sel', x === b)); });
    $('#cReset', el).onclick = () => { Object.assign(S, defaults()); this.save(); this.go('config'); };
    $('#bk', el).onclick = () => this.go('start');
  }

  // ---------- Lobby (simuliert) ----------
  newLobby() { this.lobby = { code: mkCode(), members: [{ name: this.S.name, color: this.S.color, you: true, veh: this.S.veh, vote: null, ready: false }], joined: false }; }
  addMember(name, bot) { const L = this.lobby; if (L.members.length >= 8 || L.members.some(m => m.name === name)) return; const used = L.members.map(m => m.color); L.members.push({ name, bot: !!bot, color: pick(COLORS.filter(c => used.indexOf(c) < 0).concat(COLORS)), veh: Math.floor(Math.random() * 6), vote: null, ready: false }); }
  fillBots(n) { const L = this.lobby; L.members = L.members.filter(m => !m.bot || m.friend); let k = 0; while (L.members.length < Math.min(8, 1 + n) && k++ < 40) this.addMember(pick(BOT_NAMES), true); }
  r_connect(el) {
    const L = this.lobby, S = this.S; L.members[0].name = S.name;
    const draw = () => {
      $('#plist', el).innerHTML = L.members.map(m => `<div class="pl ${m.you ? 'ready' : ''}"><span class="dot" style="background:${m.color}"></span>${esc(m.name)}${m.you ? ' <span class="tag">du</span>' : m.bot ? ' <span class="tag">Bot</span>' : ' <span class="tag">online</span>'}<span class="st">${m.you ? 'Gastgeber' : 'verbunden'}</span></div>`).join('');
      $('#nCnt', el).textContent = L.members.length; $('#nextT', el).disabled = L.members.length < 2;
    };
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Verbinden</h2><p class="sub">Erstelle einen Raum und teile den Code, gib einen Code ein oder lade Freunde aus deiner Liste ein. In dieser Demo antworten simulierte Mitspieler.</p>
<div class="grid g2"><div class="card"><div class="muted">DEIN RAUM-CODE</div><div class="code" id="code">${L.code}</div><div class="row" style="margin-top:12px"><button class="btn small" id="newC">Neuer Code</button><button class="btn small" id="cpy">Kopieren</button></div></div>
<div class="card grid"><label class="f">Mit Code beitreten<input type="text" id="joinC" maxlength="4" placeholder="z. B. KQXT" style="text-transform:uppercase;letter-spacing:6px"></label><button class="btn small cy" id="joinB">Beitreten</button><div class="muted" id="joinM"></div></div>
<div class="card grid"><div class="muted">FREUNDE</div><div class="chips" id="frs">${S.friends.map(f => `<button class="chip" data-f="${esc(f)}">+ ${esc(f)}</button>`).join('') || '<span class="muted">Keine Freunde in der Konfiguration.</span>'}</div></div>
<div class="card grid"><div class="muted">BOTS HINZUFÜGEN</div><div class="row"><button class="btn small" id="bm">−</button><b id="bn" style="font-size:22px;min-width:30px;text-align:center">${L.members.filter(m => m.bot).length}</b><button class="btn small" id="bp">+</button><span class="muted">Bots fahren mit simulierter Kadenz und Leistung.</span></div></div></div>
<div class="card" style="margin-top:14px"><div class="muted">IM RAUM (<span id="nCnt"></span>/8)</div><div class="plist" id="plist"></div></div>
<div class="row" style="margin-top:16px"><button class="btn main" id="nextT" disabled>Weiter zur Streckenwahl →</button><span class="muted">Mindestens ein Mitspieler oder Bot nötig.</span></div></div>`;
    draw();
    $('#bk', el).onclick = () => this.go('start');
    $('#newC', el).onclick = () => { L.code = mkCode(); $('#code', el).textContent = L.code; };
    $('#cpy', el).onclick = () => { try { navigator.clipboard.writeText(L.code); } catch (e) { /* egal */ } };
    $('#joinB', el).onclick = () => { const v = $('#joinC', el).value.trim().toUpperCase(); if (v.length < 4) { $('#joinM', el).textContent = 'Der Code hat vier Buchstaben.'; return; } L.code = v; $('#code', el).textContent = v; $('#joinM', el).textContent = 'Verbinde …'; this.later(() => { $('#joinM', el).textContent = 'Verbunden mit Raum ' + v + ' (simuliert).'; const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) this.later(() => { this.addMember(pick(BOT_NAMES), false); draw(); }, 400 * (i + 1)); }, 700); };
    el.querySelectorAll('#frs .chip').forEach(b => b.onclick = () => { if (b.classList.contains('sel')) return; b.classList.add('sel'); b.textContent = '… ' + b.dataset.f; this.later(() => { this.addMember(b.dataset.f, false); const m = L.members.find(x => x.name === b.dataset.f); if (m) m.friend = true; b.textContent = '✓ ' + b.dataset.f; draw(); }, rnd(500, 1300)); });
    const setBots = d => { const have = L.members.filter(m => m.bot).length; if (d > 0) this.addMember(pick(BOT_NAMES), true); else { const i = L.members.map(m => m.bot && !m.friend).lastIndexOf(true); if (i > 0) L.members.splice(i, 1); } $('#bn', el).textContent = L.members.filter(m => m.bot).length; draw(); };
    $('#bm', el).onclick = () => setBots(-1); $('#bp', el).onclick = () => setBots(1);
    $('#nextT', el).onclick = () => this.go('track');
  }

  // ---------- Strecke ----------
  r_track(el) {
    const L = this.lobby, S = this.S; L.members.forEach(m => m.vote = null);
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Strecke wählen</h2><p class="sub">Jeder stimmt ab. Die Mehrheit gewinnt, bei Gleichstand zählt deine Stimme.</p>
<div class="grid g2">${TRACKS.map((t, i) => `<div class="card tcard" data-i="${i}"><canvas></canvas><div class="votes"></div><div class="in"><h3>${t.name}</h3><div class="muted">${t.blurb}</div></div></div>`).join('')}</div>
<div class="row" style="margin-top:16px"><button class="btn main" id="nextV" disabled>Weiter zur Fahrzeugwahl →</button><span class="muted" id="tRes">Gib deine Stimme ab.</span></div></div>`;
    const cards = el.querySelectorAll('.tcard');
    const TCOL = ['#2fd5ff', '#5fb046', '#ff8a3a', '#ff2e9a']; cards.forEach((c, i) => drawPath(c.querySelector('canvas'), TRACKS[i], TCOL[i % TCOL.length]));
    const render = () => {
      const cnt = TRACKS.map(() => 0); L.members.forEach(m => { if (m.vote != null) cnt[m.vote]++; });
      cards.forEach((c, i) => { c.querySelector('.votes').innerHTML = L.members.filter(m => m.vote === i).map(m => `<i style="background:${m.color}" title="${esc(m.name)}"></i>`).join(''); c.classList.toggle('sel', L.members[0].vote === i); });
      const all = L.members.every(m => m.vote != null);
      if (L.members[0].vote != null) { const top = Math.max(...cnt), win = cnt[L.members[0].vote] === top ? L.members[0].vote : cnt.indexOf(top); this.trackIdx = win; $('#tRes', el).textContent = (all ? 'Entscheidung: ' : 'Vorläufig: ') + TRACKS[win].name; $('#nextV', el).disabled = false; }
    };
    cards.forEach((c, i) => c.onclick = () => { L.members[0].vote = i; render(); });
    L.members.forEach((m, k) => { if (k) this.later(() => { m.vote = Math.random() < 0.55 ? (L.members[0].vote != null ? L.members[0].vote : Math.floor(Math.random() * TRACKS.length)) : Math.floor(Math.random() * TRACKS.length); render(); }, 700 + k * 450); });
    $('#bk', el).onclick = () => this.go('connect'); $('#nextV', el).onclick = () => this.go('vehicle');
  }

  // ---------- Fahrzeug ----------
  r_vehicle(el) {
    const L = this.lobby, S = this.S, me = L.members[0]; me.veh = S.veh; me.ready = false; L.members.forEach(m => { if (!m.you) m.ready = false; });
    const tr = TRACKS[this.trackIdx != null ? this.trackIdx : 0];
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Fahrzeug wählen</h2><p class="sub">Strecke: <b>${tr.name}</b>. Stärken unterscheiden sich, jedes Fahrzeug hat andere Werte.</p>
<div id="vprev"></div>
<div class="grid g3" id="vgrid">${VEH.map((v, i) => `<div class="card vcard" data-i="${i}"><canvas width="320" height="200"></canvas><h3>${v.name}</h3><div class="bars">${[['Tempo', v.top / 1.25], ['Antritt', v.acc / 1.45], ['Kurven', v.hand / 1.35], ['Komfort', 1 - v.bumpMul / 1.3]].map(b => `<div class="bar">${b[0]}<b style="width:${Math.round(25 + 75 * Math.max(0, Math.min(1, b[1])))}%"></b></div>`).join('')}</div></div>`).join('')}</div>
<div class="row" style="margin-top:16px"><span class="muted">Farbe:</span>${COLORS.map(c => `<button class="sw${S.color === c ? ' sel' : ''}" style="background:${c}" data-c="${c}"></button>`).join('')}</div>
<div class="card" style="margin-top:14px"><div class="plist" id="plist"></div></div>
<div class="row" style="margin-top:16px"><button class="btn main" id="go">Bereit!</button><span class="muted" id="gm"></span></div></div>`;
    this.startPreview($('#vprev', el), S.veh, S.color);
    const cards = el.querySelectorAll('.vcard');
    this.api.thumbs(VEH.map((v, i) => cards[i].querySelector('canvas')), S.color);
    const draw = () => { $('#plist', el).innerHTML = L.members.map(m => `<div class="pl ${m.ready ? 'ready' : ''}"><span class="dot" style="background:${m.color}"></span>${esc(m.name)}<span class="tag" style="margin-left:8px">${esc(VEH[m.veh].name)}</span><span class="st">${m.ready ? 'bereit' : 'wählt …'}</span></div>`).join(''); };
    draw();
    const sel = () => cards.forEach((c, i) => c.classList.toggle('sel', i === S.veh)); sel();
    cards.forEach((c, i) => c.onclick = () => { S.veh = i; me.veh = i; this.save(); sel(); this.preview(i, S.color); draw(); });
    el.querySelectorAll('.sw').forEach(b => b.onclick = () => { S.color = b.dataset.c; me.color = S.color; this.save(); el.querySelectorAll('.sw').forEach(x => x.classList.toggle('sel', x === b)); this.preview(S.veh, S.color); this.api.thumbs(VEH.map((v, i) => cards[i].querySelector('canvas')), S.color); draw(); });
    L.members.forEach((m, k) => { if (k) this.later(() => { m.ready = true; draw(); chk(); }, 900 + k * 500 + rnd(0, 600)); });
    const chk = () => { if (me.ready && L.members.every(m => m.ready)) { $('#gm', el).textContent = 'Alle bereit, Start …'; this.later(() => { this.hide(); this.api.startRace(L, this.trackIdx != null ? this.trackIdx : 0); }, 700); } else if (me.ready) $('#gm', el).textContent = 'Warte auf die anderen …'; };
    $('#go', el).onclick = () => { me.ready = true; $('#go', el).disabled = true; draw(); chk(); };
    $('#bk', el).onclick = () => this.go('track');
  }
  startPreview(host, vi, color) { this.pv = this.api.preview(host); this.preview(vi, color); }
  preview(vi, color) { if (this.pv) this.pv.set(vi, color); }
  stopPreview() { if (this.pv) { this.pv.stop(); this.pv = null; } }

  // ---------- Ergebnis ----------
  r_results(el, race) {
    const L = this.lobby, S = this.S, rk = race.ranking(); const tr = race.track.def;
    rk.forEach(r => { this.series[r.name] = (this.series[r.name] || 0) + r.points; });
    el.classList.add('over');
    const fmt = t => { const m = Math.floor(t / 60); const s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
    const best = rk.slice().sort((a, b) => b.stats.overtakes - a.stats.overtakes)[0];
    el.innerHTML = `<div class="wrap"><h2>Ergebnis · ${tr.name}</h2><p class="sub">${race.laps} Runden · Gesamtstand zählt über alle Läufe dieser Sitzung.</p>
<div class="card"><table class="res"><tr><th>#</th><th>Fahrer</th><th>Fahrzeug</th><th>Zeit</th><th>Punkte</th><th>Gesamt</th><th>Überholt</th><th>Aufgaben</th><th>Sog</th></tr>
${rk.map((r, i) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${r.color}"></span>${esc(r.name)}</td><td>${esc(r.veh.name)}</td><td>${r.finished ? (i ? '+' + (r.finishT - rk[0].finishT).toFixed(2) : fmt(r.finishT)) : 'noch unterwegs'}</td><td>${r.points}</td><td>${this.series[r.name]}</td><td>${r.stats.overtakes}</td><td>${r.stats.goals}/${r.stats.goals + r.stats.fails}</td><td>${r.stats.draftT.toFixed(0)} s</td></tr>`).join('')}</table></div>
<div class="row" style="margin-top:16px"><button class="btn main" id="again">Nochmal (gleiche Strecke)</button><button class="btn cy" id="other">Andere Strecke</button><button class="btn" id="home">Zum Menü</button></div></div>`;
    $('#again', el).onclick = () => { el.classList.remove('over'); this.api.stopRace(); this.go('vehicle'); };
    $('#other', el).onclick = () => { el.classList.remove('over'); this.api.stopRace(); this.trackIdx = ((this.trackIdx || 0) + 1) % TRACKS.length; this.go('vehicle'); };
    $('#home', el).onclick = () => { el.classList.remove('over'); this.api.stopRace(); this.go('start'); };
  }
}

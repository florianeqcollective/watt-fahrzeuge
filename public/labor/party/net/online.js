// Online-Raum: Bildschirm (Raum öffnen oder beitreten, Lobby) und Kleber zwischen Netz und Rennen.
// Hängt sich wie trainer-screen.js ans Menü. Ist keine Server-Adresse bekannt, bleibt der Knopf unsichtbar (Schalter aus).
import { NetClient, makeCode, serverUrl } from './client.js';
import { MAX_PLAYERS } from './protocol.js';
import { VEH } from '../vehicles.js';
import { TRACKS } from '../tracks.js';
import { VERSION } from '../version.js';
import { installAccountUi } from '../account/ui.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function installOnline(menu, S, api) {
  const root = document.getElementById('menus'); const d = document.createElement('div'); d.className = 'screen'; d.id = 'scr-online'; root.appendChild(d); menu.screens.online = d;
  const $ = (q, r) => (r || d).querySelector(q);
  const o = { net: null, active: null };
  installAccountUi(menu);   // Konto und Daten in der Konfiguration (gleiches Wrapper-Muster)

  menu.r_online = function (el) {
    const base = serverUrl(); let net = o.net;
    const joined = () => net && net.open && net.state;
    el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Online-Raum</h2>
<p class="sub">Echte Mitfahrer, bis zu ${MAX_PLAYERS} Fahrer. Einer öffnet einen Raum und nennt den Code, die anderen geben ihn ein. Testphase: Position und Zielzeit gehen über den Raum-Server der Entwickler.</p>
<div class="card" style="max-width:720px" id="box"></div></div>`;
    const box = $('#box', el);
    const drawEntry = () => {
      box.innerHTML = `<div class="row"><button class="btn main" id="mk">Neuen Raum öffnen</button></div>
<div class="row" style="margin-top:14px"><input id="cd" maxlength="4" placeholder="CODE" style="text-transform:uppercase;width:110px;font:900 22px system-ui;letter-spacing:4px;text-align:center"><button class="btn cy" id="jn">Beitreten</button></div><div class="muted" id="msg" style="margin-top:10px;min-height:1.4em"></div>`;
      const msg = (t) => { $('#msg', box).textContent = t; };
      const go = async (code) => {
        msg('Verbinde …'); if (net) net.close(); net = o.net = new NetClient();
        try { await net.connect(base, code, { name: S.name, color: S.color, veh: S.veh }); } catch (e) { msg(e.code === 'voll' || e.code === 'laeuft' ? e.message : 'Keine Verbindung zum Raum-Server (' + (e.message || '?') + ').'); net.close(); return; }
        wire(); drawLobby();
      };
      $('#mk', box).onclick = () => go(makeCode());
      $('#jn', box).onclick = () => { const v = $('#cd', box).value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(v)) { msg('Der Code hat vier Buchstaben.'); return; } go(v); };
    };
    const wire = () => {
      net.off('state'); net.off('start'); net.off('closed'); net.off('error');
      net.on('state', () => { if (menu.cur === 'online') drawLobby(); });
      net.on('closed', () => { if (menu.cur === 'online') drawEntry(); });
      net.on('error', (m) => { const e = $('#lmsg', box); if (e) e.textContent = m.msg || m.code; });
      net.on('start', (m) => beginRace(m));
    };
    const beginRace = (m) => {
      const st = net.state, you = net.you;
      const members = m.order.map(id => st.members.find(x => x.id === id)).filter(Boolean).map(x => ({ name: x.name, color: x.color, veh: x.veh, you: x.id === you, remote: x.id !== you, netId: x.id, vote: null, ready: true }));
      menu.hide(); o.active = { net, members }; api.startRace({ code: net.code, members, joined: true, online: o.active }, m.track);
    };
    const drawLobby = () => {
      const st = net.state, you = net.you, host = st.host === you; const me = st.members.find(x => x.id === you) || {};
      box.innerHTML = `<div class="muted">RAUM-CODE</div><div class="code" style="font-size:44px;letter-spacing:6px">${esc(net.code)}</div><div class="muted">Gib den Code deinen Mitfahrern.</div>
<div id="pl" style="margin-top:14px">${st.members.map(m => `<div class="pl ${m.ready ? 'ready' : ''}"><span class="dot" style="background:${esc(m.color)}"></span>${esc(m.name)}${m.id === st.host && m.id === you ? ' (Gastgeber, du)' : m.id === st.host ? ' (Gastgeber)' : m.id === you ? ' (du)' : ''}<span class="tag" style="margin-left:8px">${esc((VEH[m.veh] || VEH[0]).name)}</span><span class="st">${m.ready ? 'bereit' : 'wartet'}</span></div>`).join('')}</div>
<div class="row" style="margin-top:14px"><label class="muted">Fahrzeug <select id="vh">${VEH.map((v, i) => `<option value="${i}" ${i === me.veh ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
${host ? `<label class="muted">Strecke <select id="tk">${TRACKS.map((t, i) => `<option value="${i}" ${i === st.track ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>` : `<span class="muted">Strecke: ${esc((TRACKS[st.track] || TRACKS[0]).name)}</span>`}</div>
<div class="row" style="margin-top:14px"><button class="btn ${me.ready ? '' : 'main'}" id="rd">${me.ready ? 'Doch nicht bereit' : 'Bereit!'}</button>${host ? '<button class="btn cy" id="st">Rennen starten</button>' : ''}<button class="btn small" id="lv">Raum verlassen</button></div>
<div class="muted" id="lmsg" style="margin-top:10px;min-height:1.4em">${host ? 'Du startest, sobald mindestens zwei Fahrer bereit sind.' : 'Der Gastgeber startet das Rennen.'}</div>`;
      $('#rd', box).onclick = () => net.send({ t: 'set', ready: !me.ready });
      $('#vh', box).onchange = (e) => { S.veh = +e.target.value; net.send({ t: 'set', veh: S.veh, ready: false }); };
      if (host) { $('#tk', box).onchange = (e) => net.send({ t: 'track', i: +e.target.value }); $('#st', box).onclick = () => net.send({ t: 'start' }); }
      $('#lv', box).onclick = () => { net.close(); o.net = net = null; drawEntry(); };
    };
    if (joined()) { wire(); drawLobby(); } else drawEntry();
    $('#bk', el).onclick = () => { if (net) { net.close(); o.net = null; } menu.go('start'); };
  };

  const orig = menu.r_start.bind(menu);
  menu.r_start = function (el) {
    orig(el);
    // Spielname (Flo, 06.12.2026, 20:06: WHATZZZ UP?); menu.js trägt noch den alten Arbeitstitel im Logo.
    const logo = el.querySelector('h1.logo'); if (logo && logo.firstChild && logo.firstChild.nodeType === 3) logo.firstChild.textContent = 'WHATZZZ UP?'; // nur Text-Logo umschreiben, das SVG-Logo (Entwurf 43) bleibt heil
    // Versionsnummer (Flo, 06.12.2026, 20:18): Major.Minor.Fix aus version.js, immer sichtbar.
    const ver = document.createElement('div'); ver.id = 'mVersion'; ver.className = 'muted'; ver.style.cssText = 'margin-top:14px;font-size:12px;opacity:.7'; ver.textContent = 'Version ' + VERSION;
    (el.querySelector('.wrap') || el).appendChild(ver);
    if (!serverUrl()) return;
    // Der alte, simulierte Freunde-Dialog entfällt, sobald es den echten Online-Raum gibt (Flo, 06.12.2026, 19:58).
    const alt = el.querySelector('#mFriends'); if (alt) alt.remove();
    const note = el.querySelector('p.muted'); if (note) note.textContent = 'Solo gegen simulierte Bots oder online mit echten Mitfahrern (bis ' + MAX_PLAYERS + '). Gefahren wird mit Auto-Fahrer, Tasten oder mit deinem Smarttrainer (Bluetooth, nur Chrome oder Edge).';
    const b = document.createElement('button'); b.className = 'btn main'; b.id = 'mOnline'; b.textContent = 'Online-Raum (echt, bis ' + MAX_PLAYERS + ')'; b.onclick = () => menu.go('online');
    const m = el.querySelector('.menu'); m.insertBefore(b, m.firstChild);
  };
  return o;
}

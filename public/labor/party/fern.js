// Handy als Lenker (Test auf Yas Marina, Kevin 12.12.2026): Das Spiel zeigt einen QR-Code, das Handy öffnet fern.html
// und schickt "Spur links/rechts". Zwei Wege:
//  - lokal: der Handy-Server (scripts/handy-server.mjs) im Heimnetz reicht die Befehle weiter (Server-Sent Events + POST);
//  - Stage: über den Raum-Server. Spiel und Handy treten einem eigenen Raum bei (bleibt in der Lobby) und tauschen die
//    Befehle über das Feld "color" der Nachricht "set" aus (so ist keine Änderung am Raum-Server nötig).
//    Handy -> Spiel: "L<Zähler><L|R>", Spiel -> Handy: "S<Spur><Zähler>" bzw. "B<Spur><Zähler>" (B = blockiert).
// Läuft das Spiel lokal ohne Handy-Server, gibt startFern() null zurück und es bleiben die Pfeiltasten.
import { qrCanvas } from './qr.js';
import { makeCode, NetClient, serverUrl } from './net/client.js';
import { SERVER_URL } from './net/protocol.js';

// Pfad der Handy-Seite neben dieser Datei (die Stage lädt das Spiel von der Hauptseite, nicht aus labor/party/)
const FERN_PATH = new URL('./fern.html', import.meta.url).pathname;
const isLocalHost = () => /^(localhost|127\.|\[::1\])/.test(location.hostname);

async function localLink(code, onMsg) {
  let info; try { const r = await fetch('/fern/info', { cache: 'no-store' }); if (!r.ok) return null; info = await r.json(); } catch (e) { return null; }
  if (!info || !info.ips || !info.ips.length) return null;
  const url = 'http://' + info.ips[0] + ':' + info.port + FERN_PATH + '?c=' + code;
  const es = new EventSource('/fern/' + code + '/events?role=game');
  es.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } onMsg(m); };
  return { local: true, url, send: o => fetch('/fern/' + code + '/send?to=phone', { method: 'POST', body: JSON.stringify(o), headers: { 'content-type': 'application/json' } }).catch(() => {}), close: () => es.close() };
}

async function roomLink(code, onMsg) {
  // vom PC aus erreicht das Handy "localhost" nicht; ?fern=room erzwingt den Weg trotzdem (zum Testen am PC)
  if ((isLocalHost() && !/[?&]fern=room/.test(location.search)) || !SERVER_URL) return null;
  let net = null, n = 0, retry = null, closed = false, lastMsg = Date.now(); const seen = {};
  const onState = (st, c) => {
    const others = (st.members || []).filter(m => m.id !== c.you);
    if (others.length) onMsg({ t: 'hi' });
    for (const m of others) {
      const x = /^L(\d+)([LRF])$/.exec(m.color || ''); if (!x || seen[m.id] === x[1]) continue;
      const first = seen[m.id] == null; seen[m.id] = x[1];
      if (!first || x[1] !== '0') onMsg(x[2] === 'F' ? { t: 'fire' } : { t: 'lane', d: x[2] === 'L' ? -1 : 1 }); // "L0R" ist der Startwert des Handys, kein Druck
    }
  };
  // Verbindung zum Raum halten: bei Abbruch nach kurzer Pause mit demselben Code neu beitreten
  const join = async () => {
    if (closed) return false; clearTimeout(retry);
    if (net) { net.off('closed'); net.close(); net = null; }
    const c = new NetClient(); lastMsg = Date.now(); c.on('state', st => onState(st, c)); c.on('*', () => { lastMsg = Date.now(); }); c.on('closed', () => { if (!closed) retry = setTimeout(join, 1000); });
    try { await c.connect(serverUrl(), code, { name: 'Spiel', color: 'S1', veh: 0 }); net = c; return true; } catch (e) { if (net) retry = setTimeout(join, 2000); return false; }
  };
  if (!await join()) return null;
  // Wächter: Ping alle 5 s, ohne Antwort seit 25 s neu beitreten (Verbindung kann still abreißen)
  const ping = setInterval(() => { if (net && net.open) net.send({ t: 'ping' }); if (!closed && Date.now() - lastMsg > 25000) join(); }, 5000);
  const url = location.origin + FERN_PATH + '?c=' + code + '&m=r';
  return { local: false, url, send: o => { if (o.t === 'state' && net) net.send({ t: 'set', color: (o.buzz ? 'B' : 'S') + o.lane + Math.min(9, o.pucks || 0) + 'x' + (++n % 1000) }); }, close: () => { closed = true; clearInterval(ping); clearTimeout(retry); if (net) net.close(); } };
}

export async function startFern(onLane, onFire) {
  const code = makeCode();
  const f = { code, connected: false, last: null, closed: false };
  let link = null, panel = null;
  const connect = () => { if (f.connected || !panel) return false; f.connected = true; panel.connected(); return true; };
  const onMsg = (m) => {
    if (m.t === 'hi' || (m.t === 'peer' && m.role === 'phone')) { if ((connect() || link.local) && f.last) link.send(f.last); }
    if (m.t === 'lane' && (m.d === -1 || m.d === 1)) { connect(); onLane(m.d); }
    if (m.t === 'fire') { connect(); if (onFire) onFire(); }
  };
  link = await localLink(code, onMsg) || await roomLink(code, onMsg);
  if (!link) return null;
  f.url = link.url; f.local = link.local; f.send = o => { if (!f.closed) link.send(o); };
  // Zustand ans Handy (Spuranzeige, kurzer Text, Vibration bei "blockiert")
  f.state = (lane, text, buzz, pucks) => { const o = { t: 'state', lane, text, buzz: !!buzz, pucks: pucks || 0 }; const same = f.last && f.last.lane === lane && f.last.text === text && f.last.pucks === o.pucks && !buzz; f.last = o; if (f.connected && !same) f.send(o); };

  // Anzeige: QR-Code links, nach dem Verbinden nur ein kleines Schild mit der Spur
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:14px;top:calc(268px*var(--u,1));z-index:40;padding:10px;border-radius:14px;background:rgba(20,12,60,.88);color:#fff;font:600 13px system-ui,sans-serif;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:200px';
  const qr = qrCanvas(f.url, 150); qr.style.cssText = 'display:block;width:140px;height:140px;border-radius:8px;margin:6px auto';
  const head = document.createElement('div'); head.textContent = '📱 Handy als Lenker';
  const sub = document.createElement('div'); sub.style.cssText = 'font-weight:400;font-size:11px;opacity:.8'; sub.textContent = (link.local ? 'QR-Code scannen (gleiches WLAN).' : 'QR-Code mit dem Handy scannen.') + ' Ohne Handy: ← / → und Enter (Puck)';
  const lanesEl = document.createElement('div'); lanesEl.style.cssText = 'display:none;gap:4px;justify-content:center;margin-top:6px';
  for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.style.cssText = 'display:block;width:16px;height:22px;border-radius:4px;background:rgba(255,255,255,.18)'; lanesEl.appendChild(s); }
  box.append(head, qr, sub, lanesEl); document.body.appendChild(box);
  panel = {
    connected() { qr.style.display = 'none'; sub.textContent = 'verbunden'; head.textContent = '📱 Handy-Lenker'; },
    lane(i) { lanesEl.style.display = 'flex'; [...lanesEl.children].forEach((el, k) => { el.style.background = k === i ? '#2fd5ff' : 'rgba(255,255,255,.18)'; el.style.boxShadow = k === i ? '0 0 8px #2fd5ff' : 'none'; }); },
  };
  qr.title = f.url;
  f.panel = panel; f.box = box;
  f.close = () => { f.closed = true; link.close(); box.remove(); };
  return f;
}

// Nur die Spuranzeige ohne Handy (Pfeiltasten)
export function laneBadge() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:14px;top:calc(268px*var(--u,1));z-index:40;padding:8px 10px;border-radius:12px;background:rgba(20,12,60,.8);color:#fff;font:600 12px system-ui,sans-serif;text-align:center';
  box.innerHTML = 'Spur ← / →<div style="display:flex;gap:4px;justify-content:center;margin-top:5px"><i></i><i></i><i></i></div>';
  const cells = [...box.querySelectorAll('i')]; cells.forEach(el => { el.style.cssText = 'display:block;width:14px;height:20px;border-radius:4px;background:rgba(255,255,255,.18)'; });
  document.body.appendChild(box);
  return { lane(i) { cells.forEach((el, k) => { el.style.background = k === i ? '#2fd5ff' : 'rgba(255,255,255,.18)'; }); }, close() { box.remove(); } };
}

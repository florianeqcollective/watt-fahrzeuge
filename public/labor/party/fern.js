// Handy als Lenker und Fernbedienung (Kevin, 12.12.2026): Das Spiel zeigt einen QR-Code, das Handy öffnet fern.html.
// Zwei Wege für die Verbindung:
//  - lokal: der Handy-Server (scripts/handy-server.mjs) im Heimnetz reicht kurze Texte weiter (Server-Sent Events + POST);
//  - Stage: über den Raum-Server. Spiel und Handy treten einem eigenen Raum bei (bleibt in der Lobby) und tauschen kurze
//    Texte über das Feld "color" der Nachricht "set" aus (höchstens 9 Zeichen; so ist keine Änderung am Raum-Server nötig).
// Protokoll (beide Wege gleich):
//  Spiel -> Handy, "Seiten" (erstes Zeichen = Art):
//    N<i><Name>   Name des Fahrers i (Index in race.R)
//    O<Reihe>     Reihenfolge von vorn nach hinten, Ziffern = Fahrer, M = ich
//    S<Spur><Teile 3><Stufe><a|s>  Spur 0..2, Teile p (Puck) / b (Blei) / -, Widerstandsstufe 1..5, a = Automatik, s = selbst
//    A<Codes>     freie Aufgaben (Index in der Aufgabenliste, Basis 36); leer = keine
//    B<n> blockiert · H<i><n> du hast i getroffen · h<i><n> i hat abgewehrt · G<i><n> i hat dich getroffen
//    K<i><n> Blei-Anhänger an i · k<i><n> Blei-Anhänger von i an dir   (n = laufende Ziffer, damit gleiche Meldungen neu ankommen)
//  Handy -> Spiel, Befehle: L, R (Spur) · F<i> oder F- (Feuer auf Fahrer i bzw. den nächsten) · A<Code> (Aufgabe) · W<1..5> (Widerstand)
// Läuft das Spiel lokal ohne Handy-Server, gibt startFern() null zurück und es bleiben die Tasten.
import { qrCanvas } from './qr.js';
import { makeCode, NetClient, serverUrl } from './net/client.js';
import { SERVER_URL } from './net/protocol.js';

// Pfad der Handy-Seite neben dieser Datei (die Stage lädt das Spiel von der Hauptseite, nicht aus labor/party/)
const FERN_PATH = new URL('./fern.html', import.meta.url).pathname;
const isLocalHost = () => /^(localhost|127\.|\[::1\])/.test(location.hostname);

async function localLink(code, onHi, onCmd) {
  let info; try { const r = await fetch('/fern/info', { cache: 'no-store' }); if (!r.ok) return null; info = await r.json(); } catch (e) { return null; }
  if (!info || !info.ips || !info.ips.length) return null;
  const url = 'http://' + info.ips[0] + ':' + info.port + FERN_PATH + '?c=' + code;
  const es = new EventSource('/fern/' + code + '/events?role=game');
  es.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hi' || (m.t === 'peer' && m.role === 'phone')) onHi(); else if (m.t === 'c' && typeof m.s === 'string') onCmd(m.s); };
  return { local: true, url, send: s => fetch('/fern/' + code + '/send?to=phone', { method: 'POST', body: JSON.stringify({ t: 'p', s }), headers: { 'content-type': 'application/json' } }).catch(() => {}), close: () => es.close() };
}

async function roomLink(code, onHi, onCmd) {
  // vom PC aus erreicht das Handy "localhost" nicht; ?fern=room erzwingt den Weg trotzdem (zum Testen am PC)
  if ((isLocalHost() && !/[?&]fern=room/.test(location.search)) || !SERVER_URL) return null;
  let net = null, retry = null, closed = false, lastMsg = Date.now(); const seen = {}, queue = []; let pump = null;
  const onState = (st, c) => {
    const phones = (st.members || []).filter(m => m.id !== c.you && m.name.startsWith('Handy'));
    for (const m of phones) {
      const x = /^(\d+)(\D.*)$/.exec(m.color || ''); if (!x) continue;
      if (seen[m.id] == null) { seen[m.id] = x[1]; onHi(); if (x[1] === '0') continue; } // neu im Raum: alles neu schicken; "0-" ist der Startwert, kein Befehl
      else if (seen[m.id] === x[1]) continue;
      seen[m.id] = x[1]; onCmd(x[2]);
    }
  };
  // Verbindung zum Raum halten: bei Abbruch nach kurzer Pause mit demselben Code neu beitreten
  const join = async () => {
    if (closed) return false; clearTimeout(retry);
    if (net) { net.off('closed'); net.close(); net = null; }
    const c = new NetClient(); lastMsg = Date.now(); c.on('state', st => onState(st, c)); c.on('*', () => { lastMsg = Date.now(); }); c.on('closed', () => { if (!closed) retry = setTimeout(join, 1000); });
    try { await c.connect(serverUrl(), code, { name: 'Spiel', color: 'S', veh: 0 }); net = c; return true; } catch (e) { if (!closed) retry = setTimeout(join, 2000); return false; }
  };
  if (!await join()) return null;
  // Wächter: Ping alle 5 s, ohne Antwort seit 25 s neu beitreten (Verbindung kann still abreißen)
  const ping = setInterval(() => { if (net && net.open) net.send({ t: 'ping' }); if (!closed && Date.now() - lastMsg > 25000) join(); }, 5000);
  // Seiten nacheinander mit kleinem Abstand senden, damit das Handy jede einzeln sieht
  const flush = () => { if (!queue.length) { clearInterval(pump); pump = null; return; } if (net && net.open) net.send({ t: 'set', color: queue.shift() }); };
  const url = location.origin + FERN_PATH + '?c=' + code + '&m=r';
  return { local: false, url, send: s => { queue.push(s.slice(0, 9)); if (queue.length > 40) queue.splice(0, queue.length - 40); if (!pump) { flush(); pump = setInterval(flush, 45); } }, close: () => { closed = true; clearInterval(ping); clearInterval(pump); clearTimeout(retry); if (net) net.close(); } };
}

// onCmd(text): Befehl vom Handy. Rückgabe: { url, connected, page(text), event(text), panel, close() } oder null.
export async function startFern(onCmd) {
  const code = makeCode();
  const f = { code, connected: false, closed: false }, pages = {}; let link = null, panel = null, ev = 0;
  const onHi = () => { if (!f.connected) { f.connected = true; if (panel) panel.connected(); } for (const k in pages) link.send(pages[k]); };
  const cmd = s => { if (!f.connected) { f.connected = true; if (panel) panel.connected(); } onCmd(s); };
  link = await localLink(code, onHi, cmd) || await roomLink(code, onHi, cmd);
  if (!link) return null;
  f.url = link.url; f.local = link.local;
  // Seite ans Handy: je Art (und bei Namen je Fahrer) nur, wenn sich etwas geändert hat; wird beim Verbinden wiederholt
  f.page = s => { if (f.closed) return; const key = s[0] === 'N' ? s.slice(0, 2) : s[0]; if (pages[key] === s) return; pages[key] = s; if (f.connected) link.send(s); };
  // Meldung (Treffer, blockiert): geht immer raus, wird nicht wiederholt
  f.event = s => { if (!f.closed && f.connected) link.send(s + (ev = (ev + 1) % 10)); };

  // Anzeige: QR-Code links, nach dem Verbinden nur ein kleines Schild mit der Spur
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:14px;top:calc(268px*var(--u,1));z-index:40;padding:10px;border-radius:14px;background:rgba(20,12,60,.88);color:#fff;font:600 13px system-ui,sans-serif;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:200px';
  const qr = qrCanvas(f.url, 150); qr.style.cssText = 'display:block;width:140px;height:140px;border-radius:8px;margin:6px auto';
  const head = document.createElement('div'); head.textContent = '📱 Handy als Lenker';
  const sub = document.createElement('div'); sub.style.cssText = 'font-weight:400;font-size:11px;opacity:.8'; sub.textContent = (link.local ? 'QR-Code scannen (gleiches WLAN).' : 'QR-Code mit dem Handy scannen.') + ' Ohne Handy: ← / → und Enter (Feuer)';
  const lanesEl = document.createElement('div'); lanesEl.style.cssText = 'display:none;gap:4px;justify-content:center;margin-top:6px';
  for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.style.cssText = 'display:block;width:16px;height:22px;border-radius:4px;background:rgba(255,255,255,.18)'; lanesEl.appendChild(s); }
  box.append(head, qr, sub, lanesEl); document.body.appendChild(box);
  panel = {
    connected() { qr.style.display = 'none'; sub.textContent = 'verbunden'; head.textContent = '📱 Handy-Lenker'; },
    lane(i) { lanesEl.style.display = 'flex'; [...lanesEl.children].forEach((el, k) => { el.style.background = k === i ? '#2fd5ff' : 'rgba(255,255,255,.18)'; el.style.boxShadow = k === i ? '0 0 8px #2fd5ff' : 'none'; }); },
  };
  if (f.connected) panel.connected();
  qr.title = f.url;
  f.panel = panel; f.box = box;
  // Selbstheilung: Stand alle 4 s erneut senden, falls eine Seite unterwegs verloren ging
  const again = setInterval(() => { if (f.connected) for (const k of ['S', 'O', 'A']) if (pages[k]) link.send(pages[k]); }, 4000);
  f.close = () => { f.closed = true; clearInterval(again); link.close(); box.remove(); };
  return f;
}

// Nur die Spuranzeige ohne Handy (Pfeiltasten)
export function laneBadge() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:14px;top:calc(268px*var(--u,1));z-index:40;padding:8px 10px;border-radius:12px;background:rgba(20,12,60,.8);color:#fff;font:600 12px system-ui,sans-serif;text-align:center';
  box.innerHTML = 'Spur ← / → · Enter Feuer<div style="display:flex;gap:4px;justify-content:center;margin-top:5px"><i></i><i></i><i></i></div>';
  const cells = [...box.querySelectorAll('i')]; cells.forEach(el => { el.style.cssText = 'display:block;width:14px;height:20px;border-radius:4px;background:rgba(255,255,255,.18)'; });
  document.body.appendChild(box);
  return { lane(i) { cells.forEach((el, k) => { el.style.background = k === i ? '#2fd5ff' : 'rgba(255,255,255,.18)'; }); }, close() { box.remove(); } };
}

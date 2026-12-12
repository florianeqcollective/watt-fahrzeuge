// Lokaler Test-Server für die Handy-Fernbedienung (Spurwechsel, Kevin 12.12.2026).
// Liefert public/ aus und reicht kurze Befehle zwischen Spiel und Handy weiter (Server-Sent Events + POST), ohne Abhängigkeiten.
// Lauscht im ganzen Heimnetz, damit das Handy im selben WLAN den PC erreicht. Aufruf: node scripts/handy-server.mjs [Port]
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.argv[2]) || 5185;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp' };

// Adressen des PCs im Heimnetz (für den QR-Code)
function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  // private Netze zuerst (192.168.*, dann 10.*, dann 172.16-31.*)
  const rank = ip => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3;
  return out.sort((a, b) => rank(a) - rank(b));
}

const subs = new Map(); // "CODE:role" -> Set(res)
const key = (code, role) => code + ':' + role;
function push(code, role, msg) {
  const set = subs.get(key(code, role)); if (!set) return 0;
  for (const res of set) res.write('data: ' + msg + '\n\n');
  return set.size;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let m;
  if (url.pathname === '/fern/info') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ ips: lanIps(), port: PORT })); return;
  }
  if ((m = url.pathname.match(/^\/fern\/([A-Z]{4})\/events$/))) {
    const role = url.searchParams.get('role') === 'phone' ? 'phone' : 'game', k = key(m[1], role);
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write('retry: 1000\n\n');
    if (!subs.has(k)) subs.set(k, new Set()); subs.get(k).add(res);
    // Gegenseite erfährt, dass jemand da ist
    push(m[1], role === 'phone' ? 'game' : 'phone', JSON.stringify({ t: 'peer', role }));
    const ka = setInterval(() => res.write(': ka\n\n'), 15000);
    req.on('close', () => { clearInterval(ka); const s = subs.get(k); if (s) { s.delete(res); if (!s.size) subs.delete(k); } });
    return;
  }
  if ((m = url.pathname.match(/^\/fern\/([A-Z]{4})\/send$/)) && req.method === 'POST') {
    const to = url.searchParams.get('to') === 'phone' ? 'phone' : 'game';
    let body = ''; req.on('data', c => { body += c; if (body.length > 512) req.destroy(); });
    req.on('end', () => {
      let ok = false; try { JSON.parse(body); ok = true; } catch { /* kaputt */ }
      const n = ok ? push(m[1], to, body) : 0;
      res.writeHead(ok ? 200 : 400, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ ok, n }));
    });
    return;
  }
  // statische Dateien aus public/
  let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
  const file = path.resolve(ROOT, '.' + p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      if (!err && st.isDirectory()) { res.writeHead(301, { location: url.pathname + '/' }); res.end(); return; }
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Nicht gefunden'); return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Handy-Server läuft: http://localhost:' + PORT + '/labor/party/');
  for (const ip of lanIps()) console.log('  im WLAN: http://' + ip + ':' + PORT + '/labor/party/');
});

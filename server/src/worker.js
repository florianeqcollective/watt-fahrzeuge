/* global WebSocketPair */
// Cloudflare Worker: nimmt WebSocket-Verbindungen unter /room/<CODE> an und reicht sie an das Durable Object des Raums weiter.
import { Room } from './room.js';
import { CODE_RE } from './protocol.js';

// Nur diese Seiten dürfen sich verbinden (grober Missbrauchsschutz, kein Ersatz für Anmeldung).
const ERLAUBT = ['https://florianeqcollective.github.io', 'http://localhost:5173', 'http://localhost:8000', 'http://127.0.0.1:8000'];

export class RoomDO {
  constructor() { this.room = new Room(); }
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Erwartet WebSocket', { status: 426 });
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair); server.accept();
    const conn = { id: crypto.randomUUID().slice(0, 8), send: o => { try { server.send(JSON.stringify(o)); } catch { /* Verbindung weg */ } } };
    server.addEventListener('message', (e) => {
      if (typeof e.data !== 'string' || e.data.length > 4096) return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      this.room.message(conn, m);
    });
    const bye = () => this.room.leave(conn);
    server.addEventListener('close', bye); server.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: client });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') return new Response('Watt-Fahrzeuge Raum-Server läuft.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const m = url.pathname.match(/^\/room\/([A-Za-z]{4})$/);
    if (!m) return new Response('Nicht gefunden', { status: 404 });
    const origin = request.headers.get('Origin');
    if (origin && !ERLAUBT.includes(origin)) return new Response('Herkunft nicht erlaubt', { status: 403 });
    const code = m[1].toUpperCase(); if (!CODE_RE.test(code)) return new Response('Code ungültig', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};

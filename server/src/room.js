// Raumlogik ohne Cloudflare-Bezug (damit sie in Tests und lokal läuft). Ein Raum hält die Mitglieder, den Gastgeber,
// die Phase (lobby oder race) und verteilt Nachrichten. Der Server rechnet das Rennen NICHT: jeder Client meldet seine
// eigene Position, die anderen zeigen sie nur an (Durchstich, siehe ADR-0010).
import { MAX_PLAYERS } from './protocol.js';

const clean = (s, n) => String(s === null || s === undefined ? '' : s).replace(/[^\P{Cc}]|[<>&"]/gu, '').trim().slice(0, n);
const num = (x, lo, hi, d) => { x = Number(x); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

export class Room {
  constructor() { this.members = new Map(); this.host = null; this.phase = 'lobby'; this.track = 0; this.minutes = 7; }
  // conn: { id, send(obj) }
  state() {
    return { t: 'state', host: this.host, phase: this.phase, track: this.track, minutes: this.minutes, max: MAX_PLAYERS,
      members: [...this.members.values()].map(m => ({ id: m.id, name: m.name, color: m.color, veh: m.veh, ready: m.ready })) };
  }
  broadcast(obj, exceptId) { for (const m of this.members.values()) if (m.id !== exceptId) m.conn.send(obj); }
  pushState() { this.broadcast(this.state()); }
  message(conn, msg) {
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'ping') { conn.send({ t: 'pong' }); return; }
    if (msg.t === 'hello') return this.join(conn, msg);
    const me = this.members.get(conn.id); if (!me) return;
    switch (msg.t) {
      case 'set':
        if (this.phase !== 'lobby') return;
        if (msg.color !== undefined) me.color = clean(msg.color, 9);
        if (msg.veh !== undefined) me.veh = Math.round(num(msg.veh, 0, 10, me.veh));
        if (msg.ready !== undefined) me.ready = !!msg.ready;
        this.pushState(); return;
      case 'track':
        if (conn.id !== this.host || this.phase !== 'lobby') return;
        this.track = Math.round(num(msg.i, 0, 31, this.track)); if (msg.minutes !== undefined) this.minutes = Math.round(num(msg.minutes, 3, 15, this.minutes));
        for (const m of this.members.values()) m.ready = false; this.pushState(); return;
      case 'start': {
        if (conn.id !== this.host || this.phase !== 'lobby') return;
        const all = [...this.members.values()];
        if (all.length < 2) { conn.send({ t: 'error', code: 'zuwenig', msg: 'Mindestens zwei Fahrer nötig.' }); return; }
        if (!all.every(m => m.ready)) { conn.send({ t: 'error', code: 'nichtbereit', msg: 'Noch nicht alle sind bereit.' }); return; }
        this.phase = 'race'; this.startedAt = Date.now();
        this.broadcast({ t: 'start', track: this.track, minutes: this.minutes, order: all.map(m => m.id), at: this.startedAt });
        this.pushState(); return;
      }
      case 'lobby': // zurück in die Lobby (Gastgeber, nach dem Rennen)
        if (conn.id !== this.host) return;
        this.phase = 'lobby'; for (const m of this.members.values()) m.ready = false; this.broadcast({ t: 'lobby' }); this.pushState(); return;
      case 'pos':
        if (this.phase !== 'race') return;
        this.broadcast({ t: 'pos', id: me.id, s: num(msg.s, -50, 1e6, 0), lat: num(msg.lat, -30, 30, 0), v: num(msg.v, 0, 120, 0), lap: Math.round(num(msg.lap, 1, 99, 1)) }, me.id); return;
      case 'fin':
        if (this.phase !== 'race') return;
        this.broadcast({ t: 'fin', id: me.id, time: num(msg.time, 0, 1e5, 0) }, me.id); return;
      default:
    }
  }
  join(conn, msg) {
    if (this.members.has(conn.id)) return;
    if (this.phase === 'race') { conn.send({ t: 'error', code: 'laeuft', msg: 'Das Rennen läuft schon.' }); return; }
    if (this.members.size >= MAX_PLAYERS) { conn.send({ t: 'error', code: 'voll', msg: 'Der Raum ist voll (höchstens ' + MAX_PLAYERS + ').' }); return; }
    let name = clean(msg.name, 16) || 'Fahrer'; const taken = new Set([...this.members.values()].map(m => m.name)); let k = 2; const base = name; while (taken.has(name)) name = base.slice(0, 13) + ' ' + k++;
    this.members.set(conn.id, { id: conn.id, conn, name, color: clean(msg.color, 9) || '#ff2e9a', veh: Math.round(num(msg.veh, 0, 10, 2)), ready: false });
    if (!this.host) this.host = conn.id;
    conn.send({ t: 'state', you: conn.id, ...this.state() }); this.broadcast(this.state(), conn.id);
  }
  leave(conn) {
    if (!this.members.delete(conn.id)) return;
    if (this.host === conn.id) this.host = this.members.size ? this.members.keys().next().value : null;
    if (!this.members.size) { this.phase = 'lobby'; return; }
    this.pushState();
  }
}

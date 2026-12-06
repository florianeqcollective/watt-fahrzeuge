import { describe, it, expect, vi } from 'vitest';
import { Room } from '../server/src/room.js';
import { NetClient } from '../public/labor/party/net/client.js';

vi.mock('../public/labor/party/vehicles.js', () => ({ VEH: Array.from({ length: 6 }, (_, i) => ({ id: 'v' + i, top: 1, hand: 1, acc: 1, mass: 1, sogMul: 1, boostMul: 1, shieldMul: 1, sprintNeed: 5 })) }));
const { Race, Racer, STEP } = await import('../public/labor/party/race.js');
const { bindRace } = await import('../public/labor/party/net/race-bind.js');

// Serverseite: ein Raum, Clients hängen über künstliche WebSockets dran (Nachrichten kommen asynchron, wie im Netz)
function farm() {
  const room = new Room(); let n = 0;
  class FakeWS {
    constructor() { this.id = 'c' + n++; setTimeout(() => { this.onopen && this.onopen(); }, 0); this.conn = { id: this.id, send: o => setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify(o) }), 0) }; }
    send(txt) { setTimeout(() => room.message(this.conn, JSON.parse(txt)), 0); }
    close() { room.leave(this.conn); }
  }
  return { room, WS: FakeWS };
}
const wait = (ms = 20) => new Promise(r => setTimeout(r, ms));

describe('Client und Raum', () => {
  it('Zwei Clients: beitreten, bereit, Start, Position kommt beim anderen an', async () => {
    const { room, WS } = farm(); const a = new NetClient(WS), b = new NetClient(WS);
    const st = await a.connect('wss://x', 'ABCD', { name: 'A', color: '#f00', veh: 1 }); expect(st.host).toBe(a.you);
    await b.connect('wss://x', 'ABCD', { name: 'B', color: '#0f0', veh: 2 }); await wait();
    expect(a.state.members.length).toBe(2);
    const got = []; b.on('pos', m => got.push(m)); const started = []; b.on('start', m => started.push(m));
    a.send({ t: 'set', ready: true }); b.send({ t: 'set', ready: true }); await wait(); a.send({ t: 'start' }); await wait();
    expect(started[0].order).toEqual([a.you, b.you]);
    a.sendPos(1000, { s: 10, lat: 1, v: 5, lap: 1 }); a.sendPos(1010, { s: 11, lat: 1, v: 5, lap: 1 }); await wait();
    expect(got.length).toBe(1); expect(got[0]).toMatchObject({ id: a.you, s: 10 });
    expect(room.phase).toBe('race');
  });
  it('Fünfter Fahrer wird abgewiesen', async () => {
    const { WS } = farm(); const cs = [];
    for (let i = 0; i < 4; i++) { const c = new NetClient(WS); await c.connect('wss://x', 'ABCD', { name: 'P' + i, color: '#fff', veh: 0 }); cs.push(c); }
    await expect(new NetClient(WS).connect('wss://x', 'ABCD', { name: 'P5', color: '#fff', veh: 0 })).rejects.toMatchObject({ code: 'voll' });
  });
});

const track = { LEN: 500, ROAD: 8, kmaxAhead: () => 0, at: (s, o) => Object.assign(o || {}, { x: 0, y: 0, z: s, tx: 0, tz: 1, lx: 1, lz: 0, yaw: 0, ks: 0, g: 0 }) };
const mkRace = () => {
  const race = new Race(track, { laps: 2, countdown: 1, afterMax: 30 });
  const type = { id: 't', name: 't', ftp: 200, pace: 0.9, wp: 20, cad: 90, sprint: 0.4, skill: 1 };
  const me = race.add(new Racer({ id: 'r0', name: 'ich', isPlayer: true, vi: 0, color: '#f00', num: 1, type, ftp: 200 }));
  const he = race.add(new Racer({ id: 'r1', name: 'er', vi: 1, color: '#0f0', num: 2, type, ftp: 200, remote: true })); he.netId = 'x1';
  race.grid(); return { race, me, he };
};

describe('Ferner Fahrer im Rennen', () => {
  it('folgt den gemeldeten Positionen ohne eigene Physik und kommt ins Ziel', () => {
    const { race, he } = mkRace(); const handlers = {}; const net = { off() {}, on: (t, f) => { handlers[t] = f; }, sendPos() {}, send() {}, close() {} };
    bindRace({ net }, race, race.R[0]);
    for (let i = 0; i < 90; i++) race.step(STEP); // Countdown vorbei
    expect(he.v).toBe(0);
    handlers.pos({ id: 'x1', s: 100, lat: 1.5, v: 20 });
    for (let i = 0; i < 120; i++) race.step(STEP);
    expect(he.s).toBeGreaterThan(95); expect(he.lat).toBeCloseTo(1.5, 1); expect(he.v).toBe(20);
    handlers.pos({ id: 'x1', s: 1001, lat: 0, v: 20 });
    for (let i = 0; i < 60; i++) race.step(STEP);
    expect(he.finished).toBe(true); expect(race.finishOrder).toContain(he);
  });
  it('Ohne neue Meldung wird höchstens eine halbe Sekunde hochgerechnet', () => {
    const { race, he } = mkRace(); const handlers = {}; bindRace({ net: { off() {}, on: (t, f) => { handlers[t] = f; }, sendPos() {}, send() {}, close() {} } }, race, race.R[0]);
    for (let i = 0; i < 90; i++) race.step(STEP);
    handlers.pos({ id: 'x1', s: 100, lat: 0, v: 20 }); for (let i = 0; i < 600; i++) race.step(STEP);
    expect(he.s).toBeLessThan(112);
  });
});

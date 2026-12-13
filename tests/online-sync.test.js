// Online-Abgleich auf Yas Marina: gleicher Startwert = gleiche Schleicher, Münzen und F1-Folge; Feuer kommt über das Feld lap an.
import { describe, it, expect, vi } from 'vitest';

vi.mock('../public/labor/party/vehicles.js', () => ({ VEH: Array.from({ length: 6 }, (_, i) => ({ id: 'v' + i, top: 1, hand: 1, acc: 1, mass: 1, sogMul: 1, boostMul: 1, shieldMul: 1, sprintNeed: 5 })) }));
const { Race, Racer } = await import('../public/labor/party/race.js');
const { bindRace } = await import('../public/labor/party/net/race-bind.js');

const track = { LEN: 3150, ROAD: 7, lanes: [-3.4, 0, 3.4], def: { traffic: 8, coins: true, f1: true }, kmaxAhead: () => 0, at: (s, o) => Object.assign(o || {}, { x: 0, y: 0, z: s, tx: 0, tz: 1, lx: 1, lz: 0, yaw: 0, ks: 0, g: 0 }) };
const type = { id: 't', name: 't', ftp: 200, pace: 0.9, wp: 20, cad: 90, sprint: 0.4, skill: 1 };
const mk = (meFirst, t0) => {
  const race = new Race(track, { laps: 2, countdown: 1, afterMax: 30, online: true, seed: 1765620000123, t0 });
  const a = race.add(new Racer({ id: 'r0', name: 'A', isPlayer: meFirst, remote: !meFirst, vi: 0, color: '#f00', num: 1, type, ftp: 200 })); a.netId = 'a';
  const b = race.add(new Racer({ id: 'r1', name: 'B', isPlayer: !meFirst, remote: meFirst, vi: 1, color: '#0f0', num: 2, type, ftp: 200 })); b.netId = 'b';
  race.grid(); return { race, a, b };
};
describe('Online-Abgleich mit gemeinsamem Startwert', () => {
  it('würfelt Schleicher und Münzen auf beiden Rechnern gleich und lässt sie gleich laufen', () => {
    const t0 = performance.now() - 20000; const x = mk(true, t0), y = mk(false, t0);
    expect(x.race.sync).toBe(true); expect(x.race.laneMode).toBe(true); expect(x.race.puckOn).toBe(true); expect(x.race.f1On).toBe(true);
    expect(x.race.coins.map(c => [c.s, c.lane])).toEqual(y.race.coins.map(c => [c.s, c.lane]));
    x.race.syncT0 = y.race.syncT0 = 0; const now = performance.now; let clock = 20000; performance.now = () => clock;
    try { for (let i = 0; i < 300; i++) { clock += i % 2 ? 16 : 33; x.race.step(0.016); if (i % 3 === 0) y.race.step(0.05); } y.race.step(0.01); x.race.step(0.01); } finally { performance.now = now; }
    expect(x.race.traffic.map(t => [t.s, t.lane, t.lat])).toEqual(y.race.traffic.map(t => [t.s, t.lane, t.lat]));
    expect(x.race.f1At).toBe(y.race.f1At); expect(x.a.laneSt).toBeTruthy(); expect(x.b.laneSt).toBeFalsy();
  });
  it('ohne Startwert bleibt online alles wie bisher aus', () => {
    const race = new Race(track, { laps: 2, countdown: 1, online: true }); expect(race.sync).toBe(false); expect(race.traffic.length).toBe(0); expect(race.laneMode).toBe(false);
  });
  it('überträgt ein Feuer als Zahl im Feld lap', () => {
    const x = mk(true), y = mk(false); const sent = []; const hx = {}, hy = {};
    const bx = bindRace({ net: { off() {}, on: (t, f) => { hx[t] = f; }, sendPos: (n, p) => sent.push(p), send() {}, close() {} } }, x.race, x.a);
    bindRace({ net: { off() {}, on: (t, f) => { hy[t] = f; }, sendPos() {}, send() {}, close() {} } }, y.race, y.b);
    x.race.t = y.race.t = 5; x.a.items = ['puck']; expect(x.race.fire(x.a, x.b)).toBe(true);
    bx.tick(0); const p = sent[0]; expect(p.lap).toBe(1 + 8 + 1);
    hy.pos({ id: 'a', s: p.s, lat: p.lat, v: p.v, lap: p.lap }); expect(y.race.pucks.length).toBe(1); expect(y.race.pucks[0].target).toBe(y.b);
    hy.pos({ id: 'a', s: p.s, lat: p.lat, v: p.v, lap: p.lap }); expect(y.race.pucks.length).toBe(1);
    hy.pos({ id: 'a', s: 1, lat: 0, v: 0, lap: 1 + 16 + 4 + 1 }); expect(y.b.blei).toBeGreaterThan(0);
  });
});

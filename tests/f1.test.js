import { describe, it, expect } from 'vitest';
import { F1, spawnF1, stepF1, f1Behind, nextF1In } from '../public/labor/party/f1.js';
import { laneLats } from '../public/labor/party/lanes.js';

const L = laneLats(7), LEN = 3150;
const run = (list, racers, traffic, me, secs) => { const ev = []; for (let t = 0; t < secs; t += 1 / 60) { racers.forEach(r => { r.s += r.v / 60; }); ev.push(...stepF1(list, 1 / 60, racers, traffic, LEN, L, me)); } return ev; };

describe('F1-Überholer', () => {
  it('taucht hinter dem Spieler auf und ist deutlich schneller', () => {
    const me = { s: 1000, v: 15, lat: 0 }, f = spawnF1(me, L, () => 0, 1);
    expect(f.s).toBe(1000 - F1.behind); expect(f.v).toBeGreaterThanOrEqual(15 + F1.dv); expect(f.lane).toBe(1); // rnd 0: auf der Spur des Spielers
    expect(nextF1In(() => 0.5, true)).toBeLessThan(nextF1In(() => 0.5, false));
  });
  it('rammt den Fahrer in seiner Spur auf die Nachbarspur und bremst ihn', () => {
    const me = { s: 1000, v: 15, lat: 0, laneSt: { lane: 1 }, fx: {} }, list = [spawnF1(me, L, () => 0, 1)];
    const ev = run(list, [me], [], me, 12);
    const ram = ev.find(e => e.kind === 'ram'); expect(ram).toBeTruthy(); expect(me.laneSt.lane).not.toBe(1); expect(me.v).toBeCloseTo(15 * F1.slow, 5);
    expect(ev.filter(e => e.kind === 'ram')).toHaveLength(1); expect(ev.some(e => e.kind === 'pass')).toBe(true);
  });
  it('wer rechtzeitig die Spur wechselt, bleibt verschont; der Wagen verschwindet danach', () => {
    const me = { s: 1000, v: 15, lat: L[0], laneSt: { lane: 0 }, fx: {} }, list = [spawnF1({ s: 1000, v: 15, lat: 0 }, L, () => 0, 1)];
    const ev = run(list, [me], [], me, 25);
    expect(ev.some(e => e.kind === 'ram')).toBe(false); expect(me.v).toBe(15); expect(list).toHaveLength(0);
  });
  it('Schild fängt den Tempoverlust ab, weicht Schleichern aus', () => {
    const me = { s: 1000, v: 15, lat: 0, laneSt: { lane: 1 }, fx: { shield: 3 } }, list = [spawnF1(me, L, () => 0, 1)];
    run(list, [me], [], me, 12); expect(me.v).toBe(15);
    const me2 = { s: 2000, v: 15, lat: L[0], fx: {} }, f = spawnF1({ s: 2000, v: 15, lat: 0 }, L, () => 0, 2), truck = { s: f.s + 40, lat: 0, len: 9, v: 10 };
    stepF1([f], 1 / 60, [me2], [truck], LEN, L, me2); expect(f.lane).not.toBe(1);
  });
  it('Warnanzeige: nächster Wagen hinter mir', () => {
    const me = { s: 1000, v: 15, lat: 0 }, f = spawnF1(me, L, () => 0, 1), b = f1Behind([f], me, L);
    expect(b.gap).toBe(F1.behind); expect(b.same).toBe(true); expect(f1Behind([f], { s: 500, lat: 0 }, L)).toBeNull();
  });
});

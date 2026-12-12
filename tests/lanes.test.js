import { describe, it, expect } from 'vitest';
import { laneLats, nearestLane, shiftLane, LANE_COOLDOWN } from '../public/labor/party/lanes.js';
import { qrMatrix } from '../public/labor/party/qr.js';

describe('Spurwahl (Handy/Pfeiltasten)', () => {
  const L = laneLats(7);
  it('drei Spuren links, Mitte, rechts innerhalb der Fahrbahn', () => {
    expect(L).toHaveLength(3); expect(L[0]).toBeGreaterThan(0); expect(L[1]).toBe(0); expect(L[2]).toBeLessThan(0);
    for (const x of L) expect(Math.abs(x)).toBeLessThanOrEqual(7 - 1.7);
  });
  it('erster Befehl startet bei der nächsten Spur', () => {
    const st = { lane: null };
    expect(shiftLane(st, 1, 0, L, 2.5)).toBe(true); // nahe links -> Mitte
    expect(st.lane).toBe(1);
  });
  it('ein Druck = eine Spur, mit Sperre gegen Doppeltippen', () => {
    const st = { lane: 1 };
    expect(shiftLane(st, -1, 0, L, 0)).toBe(true); expect(st.lane).toBe(0);
    expect(shiftLane(st, 1, LANE_COOLDOWN / 2, L, 0)).toBe(false); expect(st.lane).toBe(0);
    expect(shiftLane(st, 1, LANE_COOLDOWN + 0.01, L, 0)).toBe(true); expect(st.lane).toBe(1);
  });
  it('am Rand geht es nicht weiter', () => {
    const st = { lane: 2 };
    expect(shiftLane(st, 1, 5, L, -3)).toBe(false); expect(st.lane).toBe(2);
  });
  it('nearestLane', () => { expect(nearestLane(L, -9)).toBe(2); expect(nearestLane(L, 0.3)).toBe(1); });
});

describe('QR-Code für den Handy-Link', () => {
  it('passende Größe je Länge, Suchmuster an drei Ecken', () => {
    expect(qrMatrix('A')).toHaveLength(21);
    const m = qrMatrix('http://192.168.178.45:5185/labor/party/fern.html?c=ABCD');
    expect(m).toHaveLength(33);
    const n = m.length; for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) { expect(m[y][x]).toBe(true); expect(m[y + 1][x + 1]).toBe(false); expect(m[y + 3][x + 3]).toBe(true); }
  });
  it('zu lange Texte werden abgelehnt', () => { expect(() => qrMatrix('x'.repeat(200))).toThrow(); });
});

import { makeCoins, createCoinState, stepCoins, COINS, laneAI } from '../public/labor/party/lanes.js';
import { createTraffic, stepTraffic, wrapRel } from '../public/labor/party/traffic.js';
import { grantPucks, useItem, stepPucks, PUCK, BLEI } from '../public/labor/party/pucks.js';

const rng = (seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; })(7);
const LANES = laneLats(7);

describe('Münzen', () => {
  it('50 pro Runde, Nachbarreihen auf verschiedenen Spuren', () => {
    const c = makeCoins(3150, 3, rng); expect(c).toHaveLength(COINS.groups * COINS.perGroup);
    for (let g = 1; g < COINS.groups; g++) expect(c[g * COINS.perGroup].lane).not.toBe(c[(g - 1) * COINS.perGroup].lane);
  });
  it('nur auf der richtigen Spur, bei 50 Boost', () => {
    const coins = makeCoins(3150, 3, rng), st = createCoinState();
    expect(stepCoins(st, 0, 3150, 20, coins, 3150, LANES, 0).picked).toBe(0); // neben der Fahrbahn
    let total = 0, boost = false;
    for (let lap = 0; lap < 2; lap++) for (const c of coins) { const r = stepCoins(st, lap * 3150 + c.s - 1, lap * 3150 + c.s + 1, LANES[c.lane], coins, 3150, LANES, lap * 100); total += r.picked; boost = boost || r.boost; }
    expect(total).toBe(100); expect(boost).toBe(true); expect(st.boosts).toBe(2);
  });
  it('der Vordermann schnappt sie weg, nach 6 s liegt sie wieder da', () => {
    const coins = makeCoins(3150, 3, rng), a = createCoinState(), b = createCoinState(), c = coins[0], L = LANES[c.lane];
    expect(stepCoins(a, c.s - 1, c.s + 1, L, coins, 3150, LANES, 10).picked).toBe(1);
    expect(stepCoins(b, c.s - 1, c.s + 1, L, coins, 3150, LANES, 12).picked).toBe(0); // 2 s später: weg
    expect(stepCoins(b, c.s - 1, c.s + 1, L, coins, 3150, LANES, 10 + COINS.respawn + 0.1).picked).toBe(1);
  });
});

describe('Spurwahl der Bots', () => {
  it('wechselt nach der Reaktionszeit, aber nicht in eine belegte Spur', () => {
    const free = [{ gap: 999, v: 99, side: true }, { gap: 8, v: 5, side: true }, { gap: 999, v: 99, side: false }];
    const st = { lane: 1 }; let changed = false;
    for (let t = 0; t < 3 && !changed; t += 0.1) changed = laneAI(st, free, 15, 0.1, t, LANES, 0, () => 0.5, -1);
    expect(changed).toBe(true); expect(st.lane).toBe(0);
    const stuck = [{ gap: 999, v: 99, side: false }, { gap: 8, v: 5, side: true }, { gap: 999, v: 99, side: false }], s2 = { lane: 1 };
    for (let t = 0; t < 3; t += 0.1) laneAI(s2, stuck, 15, 0.1, t, LANES, 0, () => 0.5, -1);
    expect(s2.lane).toBe(1); // eingeklemmt: geblockt
  });
});

describe('Schleicher', () => {
  it('fahren langsam auf Spuren und bleiben auf der Runde', () => {
    const t = createTraffic(8, 3150, LANES, rng);
    for (let i = 0; i < 600; i++) stepTraffic(t, 0.1, [], 3150, LANES, rng);
    for (const q of t) { expect(q.s).toBeGreaterThanOrEqual(0); expect(q.s).toBeLessThan(3150); expect(q.v).toBeLessThan(14); }
    expect(wrapRel(3100, 3150)).toBe(-50);
  });
});

describe('Puck und Blei-Anhänger', () => {
  it('je 10 Münzen ein Teil, höchstens 3', () => { const r = {}; grantPucks(r, 45); expect(r.items).toHaveLength(PUCK.max); });
  it('Puck trifft das gewählte Ziel, auch auf anderer Spur', () => {
    const me = { s: 100, v: 15, lat: 0, items: ['puck'] }, a = { s: 140, v: 15, lat: 0, fx: {} }, b = { s: 160, v: 15, lat: 4, fx: {} }, list = [];
    expect(useItem(list, me, [me, a, b], b).q).toBe(b);
    for (let i = 0; i < 100; i++) { a.s += 0.75; b.s += 0.75; stepPucks(list, 0.05, [me, a, b], [], 3150); }
    expect(b.spinT).toBeGreaterThan(0); expect(a.spinT).toBeUndefined(); expect(list).toHaveLength(0);
  });
  it('ohne Wahl: der nächste vorn, sonst der nächste hinten; Blei blockiert die Teile nicht mehr', () => {
    const me = { s: 100, v: 15, lat: 0, items: ['blei', 'puck'] }, a = { s: 80, v: 15, lat: 0, fx: {} }, b = { s: 95, v: 15, lat: 0, fx: {} }, list = [];
    expect(useItem(list, me, [me, a, b], null).q).toBe(b); expect(b.blei).toBe(BLEI.secs);
    expect(useItem(list, me, [me, a, b], null).kind).toBe('puck'); // als Letzter: Puck fliegt nach hinten
    for (let i = 0; i < 60; i++) stepPucks(list, 0.05, [me, a, b], [], 3150);
    expect(b.spinT).toBeGreaterThan(0);
  });
  it('kein Mitfahrer mehr im Rennen: Teil bleibt', () => {
    const me = { s: 100, v: 15, lat: 0, items: ['puck'] }, far = { s: 900, finished: true, fx: {} };
    expect(useItem([], me, [me, far], null).kind).toBe('none'); expect(me.items).toHaveLength(1);
  });
});

describe('Puck erreicht auch weit entfernte und schnelle Ziele', () => {
  it('600 m voraus, Ziel mit 25 m/s', () => {
    const me = { s: 0, v: 12, lat: 0, items: ['puck'] }, q = { s: 600, v: 25, lat: 3, fx: {} }, list = [];
    expect(useItem(list, me, [me, q], q).kind).toBe('puck');
    let hit = false; for (let i = 0; i < 280 && !hit; i++) { q.s += 25 * 0.05; hit = stepPucks(list, 0.05, [me, q], [], 3150).some(e => e.kind === 'hit'); }
    expect(hit).toBe(true);
  });
});

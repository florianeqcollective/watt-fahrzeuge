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

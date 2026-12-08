import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RIDERS } from '../public/labor/party/config.js';
import { engineFor, curveAt } from '../public/labor/party/engine.js';

globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop });
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { Race, Racer, STEP } = await import('../public/labor/party/race.js');

const flat = (g = 0) => ({ LEN: 2000, jump: null, sprint: null, kmaxAhead: () => 0, at: (s, o) => Object.assign(o || {}, { g, ks: 0, y: 0, x: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0 }), ROAD: 8 });
const mk = (track, vi) => { const race = new Race(track, { laps: 3, countdown: 0 }); const r = race.add(new Racer({ id: 'p', name: 'Du', isPlayer: true, vi, color: '#fff', num: 1, type: RIDERS[0], ftp: 250 })); race.grid(); return { race, r }; };
const best = (r, g) => curveAt(engineFor(r.veh.id), 0, g, null).peak;

describe('Kadenz-Aufgabe zielt auf die beste Drehzahl (Stage 0.20.0)', () => {
  it('das Ziel ist die beste Drehzahl des Fahrzeugs, auf 5 gerundet', () => {
    [0, 1, 2, 3, 4, 5].forEach(vi => { const { race, r } = mk(flat(), vi); r.offer = { kinds: ['cadence'], st: 0.5, p: 0.5 }; race.accept(r, 'cadence'); expect(r.goal.kind).toBe('cadence'); expect(Math.abs(r.goal.cadT - best(r, 0))).toBeLessThanOrEqual(2.5); });
  });
  it('am Berg wandert das Ziel nach oben, in 5er-Schritten', () => {
    const { race, r } = mk(flat(0.06), 2); r.offer = { kinds: ['cadence'], st: 0.5, p: 0.5 }; race.accept(r, 'cadence'); const t0 = r.goal.cadT;
    for (let i = 0; i < 60 * 2 && r.goal; i++) race.step(STEP);
    expect(r.goal).toBeTruthy(); expect(r.goal.cadT).toBeGreaterThanOrEqual(t0 + 10); expect(r.goal.cadT % 5).toBe(0);
  });
});

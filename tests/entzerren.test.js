import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RIDERS, OFFER_EVERY, FIRST_OFFER, CALM_SECS, CALM_GAIN, steadyStrength, strength } from '../public/labor/party/config.js';
import { STEADY_GOALS } from '../public/labor/party/steady.js';

// race.js zieht vehicles.js ein, und das erwartet THREE global (wie im Browser über cdnjs)
globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop }); // zeichnet nichts, wirft nichts
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { Race, Racer, STEP } = await import('../public/labor/party/race.js');

// Kleine Strecke ohne Darstellung: gerade, mit optionalem Sprung bei 500 bis 540 m
const flat = (jump) => ({ LEN: 2000, jump: jump || null, sprint: null, kmaxAhead: () => 0, at: (s, o) => Object.assign(o || {}, { g: 0, ks: 0, y: 0, x: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0 }), ROAD: 8 });
const mk = (track, opts = {}) => { const race = new Race(track, Object.assign({ laps: 3, countdown: 0 }, opts)); const type = Object.assign({}, RIDERS[0], { name: 'T' });
  const r = race.add(new Racer({ id: 'p', name: 'Du', isPlayer: true, vi: 0, color: '#fff', num: 1, type, ftp: 250 })); race.add(new Racer({ id: 'b', name: 'B', vi: 1, color: '#000', num: 2, type: RIDERS[1], ftp: 255 })); race.grid(); return { race, r }; };

describe('Entzerren (Stage 0.18.0)', () => {
  it('Angebote kommen seltener und frühestens nach dem ersten Abstand', () => {
    expect(OFFER_EVERY[0]).toBeGreaterThanOrEqual(30); expect(FIRST_OFFER[0]).toBeGreaterThanOrEqual(25);
    const { race, r } = mk(flat()); r.autoPick = false; let first = null; for (let i = 0; i < 60 * 60 && first === null; i++) { race.step(STEP); if (r.offer) first = race.t; }
    expect(first).toBeGreaterThanOrEqual(FIRST_OFFER[0] - 1);
  });
  it('während einer Gegenwind-Challenge oder eines Sturms kommt kein Angebot', () => {
    const { race, r } = mk(flat(), { gegenwind: true }); r.gw.phase = 'offer'; expect(race.eventBusy(r)).toBe(true);
    r.gw.phase = 'idle'; expect(race.eventBusy(r)).toBe(false); r.stormStart = race.t - 1; r.stormEnd = race.t + 10; expect(race.eventBusy(r)).toBe(true);
  });
  it('vor und während des Sprungs kommt kein Angebot, weit davor schon', () => {
    const { race, r } = mk(flat({ s0: 500, s1: 540, g0: 0, g1: 1, lip: 0.1, water: -5, vNeed: 20 })); r.v = 15;
    r.s = 0; expect(race.eventBusy(r)).toBe(false); r.s = 400; expect(race.eventBusy(r)).toBe(true); r.s = 520; expect(race.eventBusy(r)).toBe(true); r.s = 800; expect(race.eventBusy(r)).toBe(false);
  });
  it('der Angebots-Zähler steht still, solange ein anderes Ereignis läuft', () => {
    const { race, r } = mk(flat()); race.step(STEP); r.air = true; r.offerIn = 5; for (let i = 0; i < 60 * 3; i++) race.step(STEP); expect(r.offerIn).toBeCloseTo(5, 1);
  });
});

describe('ruhige Aufgaben deutlicher belohnen (Stage 0.18.0)', () => {
  const done = (kind, p) => { const { race, r } = mk(flat()); r.goal = { kind, prog: 1, need: 1, left: 50, st: strength(p), p, ok: true }; race.reward(r, r.goal); return r; };
  it('Gelassenheit: 20 s und deutlich mehr Tempo, auch für den Führenden', () => {
    const lead = done('wachsen', 0), last = done('wachsen', 1);
    expect(lead.fx.calm).toBeCloseTo(CALM_SECS * steadyStrength(0), 5); expect(last.fx.calm).toBeCloseTo(CALM_SECS * steadyStrength(1), 5);
    expect(lead.fx.calm).toBeGreaterThanOrEqual(15); expect(CALM_GAIN * lead.fx.calmK).toBeGreaterThanOrEqual(0.10); expect(CALM_GAIN * last.fx.calmK).toBeLessThanOrEqual(0.21);
  });
  it('Sog nach Takt und Konvoi hält länger als nach der Kadenz-Aufgabe', () => {
    const t = done('takt', 0.5), c = done('cadence', 0.5); expect(t.fx.sog).toBeGreaterThan(c.fx.sog);
  });
  it('die Meldung nennt Dauer und Tempo, damit man die Belohnung merkt', () => {
    const { race, r } = mk(flat()); r.goal = { kind: 'wachsen', prog: 1, need: 1, left: 50, st: 0.4, p: 0.5, ok: true }; race.reward(r, r.goal);
    const e = race.events[race.events.length - 1]; expect(e.kind).toBe('reward'); expect(e.text).toMatch(/Gelassenheit · \+\d+ % Tempo für \d+ s/);
  });
  it('alle ruhigen Aufgaben haben eine Belohnung, die gewertet wird', () => { Object.values(STEADY_GOALS).forEach(d => expect(['Gelassenheit', 'Sog']).toContain(d.reward)); });
});

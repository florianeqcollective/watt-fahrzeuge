import { describe, it, expect } from 'vitest';
import { CALM, ZONES, createCalm, stepCalm, calmShare, inCalmZone, zoneTask } from '../public/labor/party/calm.js';

const steady = { kind: 'steady' };
const ride = (st, secs, v, inZone, zone = steady, extra = {}) => { const ev = []; for (let t = 0; t < secs; t += 0.1) ev.push(...stepCalm(st, 0.1, Object.assign({ inZone, rel: v, cad: v, cadT: 90 }, extra), zone)); return ev; };

describe('Ruhezone', () => {
  it('meldet Einfahrt und Erfolg, wenn man gleichmäßig im Bereich fährt', () => {
    const st = createCalm();
    expect(ride(st, 30, 0.7, true)).toContain('enter');
    expect(calmShare(st)).toBeGreaterThan(0.95);
    expect(ride(st, 0.1, 0.7, false)).toEqual(['ok']);
  });

  it('wer durch die Zone sprintet, bekommt keinen Rückenwind', () => {
    const st = createCalm(); ride(st, 30, 1.3, true);
    expect(ride(st, 0.1, 1.3, false)).toEqual(['fail']);
  });

  it('zu locker zählt auch nicht', () => {
    const st = createCalm(); ride(st, 30, 0.4, true);
    expect(ride(st, 0.1, 0.4, false)).toEqual(['fail']);
  });

  it('verzeiht kurze Ausreißer, solange der größte Teil passt', () => {
    const st = createCalm(); stepCalm(st, 0.1, { inZone: false, rel: 0.7 }, steady);
    ride(st, 24, 0.7, true); ride(st, 6, 1.1, true);
    expect(calmShare(st)).toBeGreaterThanOrEqual(CALM.need);
    expect(ride(st, 0.1, 0.7, false)).toEqual(['ok']);
  });

  it('erkennt die Zone auch über die Ziellinie hinweg', () => {
    expect(inCalmZone(500, { s0: 400, s1: 900 })).toBe(true);
    expect(inCalmZone(100, { s0: 3000, s1: 200 })).toBe(true);
    expect(inCalmZone(1000, { s0: 3000, s1: 200 })).toBe(false);
  });
});

describe('Arten der ruhigen Höhepunkte', () => {
  it('Mühlentakt zählt die Kadenz um die eigene Wunschkadenz, nicht die Leistung', () => {
    const z = { kind: 'cadence' }, st = createCalm(), go = (s, cad) => { const ev = []; for (let t = 0; t < s; t += 0.1) ev.push(...stepCalm(st, 0.1, { inZone: true, rel: 1.4, cad, cadT: 85 }, z)); return ev; };
    go(30, 88); expect(calmShare(st)).toBeGreaterThan(0.9);
    const st2 = createCalm(); for (let t = 0; t < 30; t += 0.1) stepCalm(st2, 0.1, { inZone: true, rel: 0.7, cad: 100, cadT: 85 }, z);
    expect(calmShare(st2)).toBeLessThan(0.1);
  });

  it('Lichtung verlangt ganz lockeres Fahren', () => {
    const z = { kind: 'easy' }, st = createCalm(); ride(st, 30, 0.5, true, z);
    expect(ride(st, 0.1, 0.5, false, z)).toEqual(['ok']);
    const st2 = createCalm(); ride(st2, 30, 0.7, true, z);
    expect(ride(st2, 0.1, 0.7, false, z)).toEqual(['fail']);
  });

  it('Weinlese zählt jede Kehre, die man ruhig nimmt', () => {
    const z = { kind: 'climb', cps: [100, 200, 300] }, st = createCalm(); const ev = [];
    for (let lp = 0; lp <= 350; lp += 2) ev.push(...stepCalm(st, 0.1, { inZone: true, rel: lp > 250 ? 1.2 : 0.65, lp }, z));
    expect(ev.filter(e => e === 'cp-ok')).toHaveLength(2);
    expect(ev.filter(e => e === 'cp-miss')).toHaveLength(1);
    expect(st.cpOk).toBe(2);
  });

  it('beschreibt die Aufgabe je Art', () => {
    expect(zoneTask(ZONES.cadence, 90)).toContain('83 bis 97');
    expect(zoneTask(ZONES.easy)).toContain('40 bis 60');
  });
});

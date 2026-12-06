import { describe, it, expect } from 'vitest';
import { stepMove } from '../src/core/physics.js';
import { VEHICLES, REF, cadenceEfficiency, zoneOf } from '../src/core/model.js';

const auto = VEHICLES[1];
function ride(power, grade, seconds, v0 = 0, veh = auto, body = REF) {
  const st = { v: v0, x: 0 };
  for (let t = 0; t < seconds; t += 0.05) stepMove(body, veh, st, power, 0.05, grade);
  return st;
}

describe('Physik', () => {
  it('250 W im Flachen ergibt ein plausibles Tempo (30 bis 40 km/h)', () => {
    const kmh = ride(250, 0, 300).v * 3.6;
    expect(kmh).toBeGreaterThan(30);
    expect(kmh).toBeLessThan(40);
  });
  it('mehr Leistung ist schneller, Steigung ist langsamer, Gefälle schneller', () => {
    const flat = ride(250, 0, 300).v;
    expect(ride(300, 0, 300).v).toBeGreaterThan(flat);
    expect(ride(250, 0.05, 300).v).toBeLessThan(flat);
    expect(ride(250, -0.05, 300).v).toBeGreaterThan(flat);
  });
  it('ohne Leistung rollt das Fahrzeug aus und bleibt stehen', () => {
    expect(ride(0, 0, 600, 10).v).toBeLessThan(0.5);
  });
  it('schwerere Fahrer sind am Berg langsamer bei gleicher Leistung', () => {
    const light = ride(250, 0.07, 200, 5, auto, { mass: 62, cda: 0.3 }).v;
    const heavy = ride(250, 0.07, 200, 5, auto, { mass: 95, cda: 0.3 }).v;
    expect(light).toBeGreaterThan(heavy);
  });
  it('Tempo wird nie negativ', () => {
    expect(ride(0, 0.1, 60, 1).v).toBeGreaterThanOrEqual(0);
  });
});

describe('Modell', () => {
  it('Kadenz im Band kostet nichts, außerhalb höchstens 3 %', () => {
    expect(cadenceEfficiency(auto, 85)).toBe(1);
    expect(cadenceEfficiency(auto, 200)).toBeCloseTo(0.97, 5);
    expect(cadenceEfficiency(auto, 0)).toBe(1);
  });
  it('Zonen nach Prozent der FTP', () => {
    expect(zoneOf(40)).toBe('Z1');
    expect(zoneOf(65)).toBe('Z2');
    expect(zoneOf(150)).toBe('Z5+');
  });
});

import { describe, it, expect } from 'vitest';
import { parseIndoorBikeData, makeCyclingPowerParser } from '../src/core/bluetooth-parsers.js';

function dv(bytes) {
  return new DataView(new Uint8Array(bytes).buffer);
}

describe('FTMS Indoor Bike Data', () => {
  it('liest Kadenz und Leistung (Flags: Geschwindigkeit fehlt nicht, Kadenz, Leistung)', () => {
    // flags = bit2 (Kadenz) + bit6 (Leistung) = 0x44; bit0 = 0 => Geschwindigkeit vorhanden
    const r = parseIndoorBikeData(dv([0x44, 0x00, 0x10, 0x0e, 0xb4, 0x00, 0xfa, 0x00]));
    expect(r.cadence).toBe(90);
    expect(r.power).toBe(250);
  });
  it('überspringt Durchschnittswerte, Distanz und Widerstand', () => {
    // bits 1 (Ø-Tempo), 2 (Kadenz), 3 (Ø-Kadenz), 4 (Distanz), 5 (Widerstand), 6 (Leistung)
    const flags = 0b01111110;
    const r = parseIndoorBikeData(dv([flags, 0, 0, 0, 0, 0, 0xb4, 0, 0, 0, 0, 0, 0, 0, 0, 0xc8, 0]));
    expect(r.cadence).toBe(90);
    expect(r.power).toBe(200);
  });
});

describe('Cycling Power Measurement', () => {
  it('liest Leistung und berechnet Kadenz aus Kurbelumdrehungen', () => {
    const parse = makeCyclingPowerParser();
    // flags bit5 = Kurbeldaten; Leistung 180 W
    const first = parse(dv([0x20, 0x00, 0xb4, 0x00, 0x0a, 0x00, 0x00, 0x04]));
    expect(first.power).toBe(180);
    expect(first.cadence).toBeUndefined();
    // +1 Umdrehung in 1024/1024 s = 60 rpm
    const second = parse(dv([0x20, 0x00, 0xb4, 0x00, 0x0b, 0x00, 0x00, 0x08]));
    expect(second.cadence).toBeCloseTo(60, 5);
  });
  it('Zählerüberlauf bei 16 Bit wird korrekt behandelt', () => {
    const parse = makeCyclingPowerParser();
    parse(dv([0x20, 0x00, 0x64, 0x00, 0xff, 0xff, 0x00, 0xfc]));
    const r = parse(dv([0x20, 0x00, 0x64, 0x00, 0x00, 0x00, 0x00, 0x00]));
    expect(r.cadence).toBeCloseTo(60, 5);
  });
});

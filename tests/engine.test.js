import { describe, it, expect } from 'vitest';
import { ENGINES, engineFor, peakCad, curveAt, etaAt, ETA_FLOOR, SHIFT_UP_MAX, SHIFT_DOWN_MAX, EASY } from '../public/labor/party/engine.js';

describe('Motorkennlinie (Stage 0.19.0)', () => {
  const e = ENGINES.wattbuggy;
  it('am besten Punkt kommt die volle Leistung an, daneben weniger, weit daneben der Boden', () => {
    expect(curveAt(e, e.peak).eta).toBeCloseTo(1, 5);
    expect(curveAt(e, e.peak + 10).eta).toBeLessThan(1); expect(curveAt(e, e.peak + 10).eta).toBeGreaterThan(0.9);
    expect(curveAt(e, e.peak - 10).eta).toBeCloseTo(curveAt(e, e.peak + 10).eta, 5);               // symmetrisch
    expect(curveAt(e, e.peak + 60).eta).toBeGreaterThanOrEqual(ETA_FLOOR); expect(curveAt(e, e.peak + 60).eta).toBeLessThan(ETA_FLOOR + 0.02);
  });
  it('im Leerlauf zählt die Kennlinie nicht', () => { expect(curveAt(e, 0).eta).toBe(1); expect(etaAt({ peak: 90, w: 20, gain: 0, floor: 0.7 }, 10)).toBe(1); });
  it('am Berg liegt der beste Punkt höher, bergab niedriger, mit Grenzen', () => {
    expect(peakCad(e, 0)).toBe(e.peak); expect(peakCad(e, 0.05)).toBeCloseTo(e.peak + 10, 5); expect(peakCad(e, -0.02)).toBeCloseTo(e.peak - 4, 5);
    expect(peakCad(e, 0.10)).toBe(e.peak + SHIFT_UP_MAX); expect(peakCad(e, -0.10)).toBe(e.peak - SHIFT_DOWN_MAX);
  });
  it('wer am Berg nicht hochdreht, verliert; wer hochdreht, nicht', () => {
    const flat = curveAt(e, e.peak, 0.06).eta, matched = curveAt(e, e.peak + 12, 0.06).eta; expect(matched).toBeCloseTo(1, 5); expect(flat).toBeLessThan(0.93);
  });
  it('Lachgas: höherer Wirkungsgrad, breiteres Fenster, bester Punkt weiter unten', () => {
    const n = curveAt(e, e.peak, 0, { boost: 3, boostK: 1 }), base = curveAt(e, e.peak, 0, null);
    expect(n.gain).toBeGreaterThan(0); expect(n.w).toBeGreaterThan(base.w); expect(n.peak).toBeLessThan(base.peak);
    expect(curveAt(e, e.peak - 8, 0, { boost: 3, boostK: 1 }).eta).toBeGreaterThan(1);                // bei der tieferen Drehzahl mehr als 100 %
  });
  it('Turbo (Gelassenheit): breiteres Fenster, höherer Boden', () => {
    const t = curveAt(e, e.peak + 30, 0, { calm: 10, calmK: 1 }), b = curveAt(e, e.peak + 30, 0, null); expect(t.eta).toBeGreaterThan(b.eta); expect(t.floor).toBeGreaterThan(b.floor);
  });
  it('jedes Fahrzeug hat eine Kennlinie, unbekannte fallen auf den Wattbuggy zurück', () => {
    ['koloss', 'blitz', 'wattbuggy', 'gleiter', 'gipfel', 'pfeil', 'rakete', 'ente', 'raumrenner', 'raumlander', 'raumjaeger', 'viper', 'hornisse', 'diskus', 'brecher', 'komet'].forEach(id => { const g = engineFor(id); expect(g.peak).toBeGreaterThan(60); expect(g.peak).toBeLessThan(110); expect(g.w).toBeGreaterThan(10); });
    expect(engineFor('gibtsnicht')).toBe(ENGINES.wattbuggy);
  });
});

describe('Kennlinie als Fahrzeug-Talent (Stage 0.20.0)', () => {
  it('der Kletterer dreht am Berg weniger hoch, der Koloss mehr', () => {
    const rise = id => peakCad(ENGINES[id], 0.06) - ENGINES[id].peak;
    expect(rise('gipfel')).toBeLessThan(rise('wattbuggy')); expect(rise('koloss')).toBeGreaterThan(rise('wattbuggy'));
    expect(rise('gipfel')).toBeCloseTo(rise('wattbuggy') * 0.5, 5);
  });
  it('Pfeil: schmal mit hoher Spitze; Gleiter: breit ohne Spitze', () => {
    expect(curveAt(ENGINES.pfeil, ENGINES.pfeil.peak).eta).toBeCloseTo(1.06, 5); expect(curveAt(ENGINES.gleiter, ENGINES.gleiter.peak).eta).toBeCloseTo(1, 5);
    const off = id => curveAt(ENGINES[id], ENGINES[id].peak + 15).eta;
    expect(off('gleiter')).toBeGreaterThan(off('wattbuggy')); expect(off('pfeil')).toBeLessThan(off('wattbuggy'));
  });
  it('jedes Fahrzeug erklärt sein Talent in einem Satz', () => { Object.values(ENGINES).forEach(g => expect(g.tal.length).toBeGreaterThan(20)); });
});

describe('Leichte Kennlinie im Grand Prix Raumfahrt (Stage 0.44.0)', () => {
  const e = ENGINES.wattbuggy;
  it('ohne easy bleibt alles wie bisher', () => { expect(curveAt(e, e.peak + 10).eta).toBeLessThan(1); expect(peakCad(e, 0.05)).toBeCloseTo(e.peak + 10, 5); });
  it('rund um den besten Punkt zählt ein Bereich voll, auch am Berg ohne Hochdrehen', () => {
    const pk = peakCad(e, 0, true);
    expect(curveAt(e, pk + EASY.plateau, 0, null, true).eta).toBeCloseTo(1, 5); expect(curveAt(e, pk - EASY.plateau, 0, null, true).eta).toBeCloseTo(1, 5);
    expect(curveAt(e, pk, 0.06, null, true).eta).toBeCloseTo(1, 5);
    expect(curveAt(e, pk - 30, 0, null, true).eta).toBeLessThan(0.93);                                 // weit daneben geht weiter Leistung verloren
  });
  it('übliche Trittfrequenz bei 70 bis 80 % FTP (80 bis 92 rpm) liegt bei jedem Fahrzeug im oder nah am Idealbereich', () => {
    Object.values(ENGINES).forEach(g => [80, 86, 92].forEach(c => expect(curveAt(g, c, 0, null, true).eta).toBeGreaterThan(0.98)));
  });
  it('der beste Punkt wandert am Berg höchstens um EASY.up, bergab um EASY.down', () => {
    expect(peakCad(e, 0.2, true) - peakCad(e, 0, true)).toBe(EASY.up); expect(peakCad(e, 0, true) - peakCad(e, -0.2, true)).toBe(EASY.down);
  });
});

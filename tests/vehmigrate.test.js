import { describe, it, expect } from 'vitest';
import { migrateVeh } from '../public/labor/party/config.js';

describe('Fahrzeugwahl nach dem Entfernen von Scheibengleiter und Jetboard (Stage 0.40.0)', () => {
  it('lässt die ersten acht Fahrzeuge unverändert', () => {
    for (let i = 0; i < 8; i++) expect(migrateVeh(i, undefined)).toBe(i);
  });
  it('setzt die entfernten Fahrzeuge auf den Wattbuggy', () => {
    expect(migrateVeh(8, undefined)).toBe(2);
    expect(migrateVeh(9, undefined)).toBe(2);
  });
  it('rückt die Raumfahrzeuge zwei Plätze vor', () => {
    expect(migrateVeh(10, undefined)).toBe(8);
    expect(migrateVeh(11, undefined)).toBe(9);
    expect(migrateVeh(12, undefined)).toBe(10);
  });
  it('rechnet neue Speicherstände nicht noch einmal um', () => {
    expect(migrateVeh(9, 2)).toBe(9);
    expect(migrateVeh(10, 2)).toBe(10);
  });
});

import { describe, it, expect } from 'vitest';
import { feelGrade, Feel, FEEL } from '../public/labor/party/trainer-feel.js';
import { smoothStep, SMOOTH_TAU } from '../public/labor/party/trainer.js';

describe('Trainer glätten', () => {
  it('springt nicht, sondern läuft weich auf den neuen Messwert zu', () => {
    let w = 100; const seq = []; for (let i = 0; i < 60; i++) { w = smoothStep(w, 200, 1 / 60); seq.push(w); }
    expect(seq[0]).toBeGreaterThan(100); expect(seq[0]).toBeLessThan(105);          // erstes Bild: nur ein kleiner Schritt
    expect(seq[59]).toBeGreaterThan(160); expect(seq[59]).toBeLessThan(200);         // nach 1 s etwa 71 % (tau 0,8 s), nie darüber hinaus
    for (let i = 1; i < seq.length; i++) expect(seq[i]).toBeGreaterThanOrEqual(seq[i - 1]);
  });
  it('erreicht nach etwa dreimal tau praktisch den Zielwert, auch bei großen Bildabständen', () => {
    let w = 0; for (let i = 0; i < 4; i++) w = smoothStep(w, 250, 3 * SMOOTH_TAU / 4); expect(w).toBeGreaterThan(237);
    expect(smoothStep(10, 20, 0)).toBe(10); expect(smoothStep(10, 20, -1)).toBe(10);
  });
});

describe('Widerstand folgt der Steigung', () => {
  it('bergauf schwerer, bergab leichter, mit Grenzen', () => {
    expect(feelGrade(0)).toBe(0); expect(feelGrade(0.05)).toBeCloseTo(3.5, 5); expect(feelGrade(-0.02)).toBeCloseTo(-1.4, 5);
    expect(feelGrade(0.10)).toBe(FEEL.max); expect(feelGrade(-0.10)).toBe(FEEL.min);
  });
  it('schreibt nicht ständig: höchstens alle 1,2 s, und nur bei Änderung oder alle 4 s zur Sicherheit', () => {
    const f = new Feel(); let sends = 0, t = 0;
    for (let i = 0; i < 60 * 20; i++, t += 1 / 60) { const g = f.next(t, 0); if (g !== null) { f.sent(t, g); sends++; } }
    expect(sends).toBeGreaterThanOrEqual(4); expect(sends).toBeLessThanOrEqual(6);        // 20 s flach: nur die Wiederholung alle 4 s
    let changes = 0; for (let i = 0; i < 60 * 10; i++, t += 1 / 60) { const g = f.next(t, 0.06); if (g !== null) { f.sent(t, g); changes++; } }
    expect(changes).toBeGreaterThan(1); expect(changes).toBeLessThan(10);                  // Anstieg wird gesendet, aber nicht jedes Bild
    expect(f.sentGrade).toBeGreaterThan(3.5);
  });
  it('geht weich auf die neue Steigung, kein Sprung', () => {
    const f = new Feel(); let t = 0; const out = [];
    for (let i = 0; i < 60 * 6; i++, t += 1 / 60) { const g = f.next(t, 0.05); if (g !== null) { f.sent(t, g); out.push(g); } }
    expect(out[0]).toBeLessThan(1); for (let i = 1; i < out.length; i++) expect(out[i]).toBeGreaterThanOrEqual(out[i - 1]);
  });
});

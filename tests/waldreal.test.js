import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
globalThis.document = { createElement: () => new Proxy(function () {}, { get: () => () => new Proxy(function () {}, { get: () => () => ({ data: new Uint8ClampedArray(4) }), apply: () => ({}) }), apply: () => ({}) }) };
const W = await import('../public/labor/party/wald-real.js');

describe('Natürlicher Wald (Stage 0.31.0)', () => {
  it('Rauschen ist wiederholbar und im Bereich 0..1', () => { for (let i = 0; i < 50; i++) { const v = W.vnoise(i * 0.37, i * 1.9); expect(v).toBe(W.vnoise(i * 0.37, i * 1.9)); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } });
  it('Kiefer hat etwa Höhe 10, Laubbaum etwa 6 bis 9, Stamm steht am Boden', () => {
    const b = g => { g.computeBoundingBox(); return g.boundingBox; };
    const p = b(W.pineGeo(1)); expect(p.max.y).toBeGreaterThan(8); expect(p.max.y).toBeLessThan(12); expect(p.min.y).toBeGreaterThan(0.5);
    const l = b(W.broadGeo(3)); expect(l.max.y).toBeGreaterThan(6); expect(l.max.y).toBeLessThan(10);
    const t = b(W.trunkGeo()); expect(t.min.y).toBeCloseTo(-0.1, 0);
  });
  it('gleiche Startzahl gibt gleiche Form, andere eine andere', () => {
    const a = W.pineGeo(1).attributes.position.array, c = W.pineGeo(1).attributes.position.array, d = W.pineGeo(2).attributes.position.array;
    expect(Array.from(a)).toEqual(Array.from(c)); expect(Array.from(a)).not.toEqual(Array.from(d));
  });
  it('keine ungültigen Werte in den Geometrien', () => { [W.pineGeo(1), W.broadGeo(1), W.trunkGeo()].forEach(g => expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true)); });
});

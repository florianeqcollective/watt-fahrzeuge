import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop });
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { addFahrerDetail } = await import('../public/labor/party/fahrer.js');
const { VEH } = await import('../public/labor/party/vehicles.js');

const count = g => { let n = 0; g.traverse(o => { if (o.isMesh) n++; }); return n; };
const fake = () => ({ torso: new THREE.Group(), head: new THREE.Group(), driver: new THREE.Group() });
describe('Fahrer-Detail (Stage 0.28.0)', () => {
  it('Kopf, Torso und Rücken bekommen Teile', () => {
    const r = fake(); addFahrerDetail(r, VEH[2], false);
    expect(count(r.head)).toBeGreaterThanOrEqual(5); expect(count(r.torso)).toBeGreaterThanOrEqual(12);
  });
  it('sitzende Fahrer bekommen zusätzlich Knieschoner und Stiefelsohlen, andere Posen nicht', () => {
    const a = fake(), b = fake(); addFahrerDetail(a, VEH[2], true); addFahrerDetail(b, VEH[2], false);
    expect(count(a.driver)).toBeGreaterThan(0); expect(count(b.driver)).toBe(0);
  });
  it('funktioniert für alle Fahrzeuge', () => { VEH.forEach(v => { const r = fake(); expect(() => addFahrerDetail(r, v, true)).not.toThrow(); }); });
});

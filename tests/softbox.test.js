import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop });
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { softBox } = await import('../public/labor/party/vehicles.js');

describe('Abgerundete Kanten (Stage 0.26.0)', () => {
  it('bleibt eine BoxGeometry und behält die Außenmaße', () => {
    const g = softBox(2, 1, 3); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3());
    expect(g.type).toBe('BoxGeometry'); expect(s.x).toBeCloseTo(2, 5); expect(s.y).toBeCloseTo(1, 5); expect(s.z).toBeCloseTo(3, 5);
  });
  it('die Ecken sind eingezogen und die Normalen haben Länge 1', () => {
    const g = softBox(2, 1, 3, 0.2), P = g.attributes.position, N = g.attributes.normal; let maxCorner = 0;
    for (let i = 0; i < P.count; i++) { maxCorner = Math.max(maxCorner, Math.hypot(P.getX(i) / 1, P.getY(i) / 0.5, P.getZ(i) / 1.5)); const l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i)); expect(l).toBeCloseTo(1, 4); }
    expect(maxCorner).toBeLessThan(Math.hypot(1, 1, 1) - 0.01);
  });
  it('dünne Platten bleiben scharf', () => { expect(softBox(2, 0.05, 2).parameters.height).toBe(0.05); expect(softBox(2, 0.05, 2).attributes.position.count).toBe(24); });
});

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop });
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { surfaces, ribbon, WEAR, wearFor } = await import('../public/labor/party/feinheiten.js');
const { VEH } = await import('../public/labor/party/vehicles.js');
const { paintTex } = await import('../public/labor/party/textures.js');

const hull = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 3), new THREE.MeshToonMaterial())); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), new THREE.MeshToonMaterial())); return g; };
describe('Feinheiten (Stage 0.29.0)', () => {
  it('Streifen und Nummern sitzen nur auf großen Blechen, nicht auf Stangen', () => { expect(surfaces(hull()).length).toBe(1); });
  it('ein Band folgt der Oberfläche in gleichmäßigem Abstand darüber', () => {
    const h = hull(), list = surfaces(h), box = new THREE.Box3().setFromObject(h), m = ribbon(list, box, 0.2, 0.1, new THREE.MeshBasicMaterial());
    expect(m).toBeTruthy(); const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) expect(P.getY(i)).toBeCloseTo(0.2 + 0.014, 3);
  });
  it('an einer Stufe bricht das Band ab', () => {
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), new THREE.MeshToonMaterial()), b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), new THREE.MeshToonMaterial());
    b.position.set(0, 0.6, 1.5); g.add(a, b); const m = ribbon(surfaces(g), new THREE.Box3().setFromObject(g), 0, 0.1, new THREE.MeshBasicMaterial());
    expect(m).toBeTruthy(); const P = m.geometry.attributes.position;
    const idx = m.geometry.index.array; for (let t = 0; t < idx.length; t += 3) { const ys = [0, 1, 2].map(k => P.getY(idx[t + k])); expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.22); }
  });
  it('jedes Fahrzeug hat einen Zustand, der Koloss ist rauer als der Pfeil', () => {
    VEH.forEach(v => expect(WEAR[v.id]).toBeTruthy()); expect(wearFor('gibtsnicht')).toBe(WEAR.wattbuggy);
    expect(WEAR.koloss.rust).toBeGreaterThan(WEAR.pfeil.rust); expect(WEAR.koloss.dirt).toBeGreaterThan(WEAR.pfeil.dirt);
  });
  it('Texturen mit gleichem Zustand werden geteilt, mit anderem getrennt', () => {
    expect(paintTex(WEAR.koloss)).toBe(paintTex({ ...WEAR.koloss })); expect(paintTex(WEAR.koloss)).not.toBe(paintTex(WEAR.pfeil));
  });
});

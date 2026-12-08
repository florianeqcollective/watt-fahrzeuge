import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = THREE;
const { isReceiver, followSun, SUN_OFFSET, RECEIVER_MIN, markReceivers, markCasters } = await import('../public/labor/party/shadows.js');

const mesh = (w, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), m || new THREE.MeshLambertMaterial());
describe('Schatten (Stage 0.25.0)', () => {
  it('nur große, beleuchtete Flächen empfangen Schatten', () => {
    expect(isReceiver(mesh(RECEIVER_MIN + 1, 2))).toBe(true);
    expect(isReceiver(mesh(2, 2))).toBe(false);
    expect(isReceiver(mesh(50, 50, new THREE.MeshBasicMaterial()))).toBe(false);
  });
  it('markReceivers und markCasters setzen die Flags', () => {
    const g = new THREE.Group(), big = mesh(30, 30), small = mesh(1, 1, new THREE.MeshToonMaterial()); g.add(big, small); markReceivers(g);
    expect(big.receiveShadow).toBe(true); expect(small.receiveShadow).toBe(false);
    markCasters(g); expect(small.castShadow).toBe(true);
  });
  it('die Sonne folgt dem Spieler mit festem Abstand', () => {
    const sun = new THREE.DirectionalLight(); sun.target = new THREE.Object3D(); const p = new THREE.Vector3(10, 2, -30); followSun(sun, p);
    expect(sun.position.clone().sub(p).distanceTo(SUN_OFFSET)).toBeLessThan(1e-9); expect(sun.target.position.equals(p)).toBe(true);
  });
});

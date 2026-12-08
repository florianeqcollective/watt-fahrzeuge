import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = THREE;
const noop = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : noop), apply: () => noop });
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const { muted, MUTE, gloss } = await import('../public/labor/party/textures.js');

describe('Gedämpfte Fahrzeugfarben (Stage 0.27.0)', () => {
  it('weniger Sättigung und etwas dunkler, gleicher Farbton', () => {
    const c = new THREE.Color(0xff2e9a), m = muted(c), a = {}, b = {}; c.getHSL(a); m.getHSL(b);
    expect(b.s).toBeCloseTo(a.s * MUTE.sat, 3); expect(b.l).toBeLessThan(a.l); expect(b.h).toBeCloseTo(a.h, 3);
  });
  it('gloss dämpft Eigenleuchten und lässt Fremdmaterial unberührt', () => {
    const g = new THREE.Group(), toon = new THREE.MeshToonMaterial({ color: 0xff2e9a, emissive: new THREE.Color(0x330011) }), basic = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toon), b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), basic); g.add(a, b); gloss(g);
    expect(a.material.type).toBe('MeshPhongMaterial'); expect(a.material.emissive.r).toBeCloseTo(0x33 / 255 * MUTE.glow, 1) ; expect(b.material).toBe(basic);
  });
});

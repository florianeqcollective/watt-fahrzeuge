import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
const H = await import('../public/labor/party/himmel.js');

describe('Himmel und Weltfarben (Stage 0.32.0)', () => {
  it('Tag: Zenit tiefer und blauer als der Horizont, Nacht dunkler als Tag', () => {
    const d = H.skyColors(0xc9d8dc, false), n = H.skyColors(0xc9d8dc, true);
    expect(d.top.r).toBeLessThan(d.horizon.r); expect(d.top.b).toBeGreaterThan(d.top.r);
    expect(n.top.r + n.top.g + n.top.b).toBeLessThan(d.top.r + d.top.g + d.top.b);
  });
  it('Kuppel ist eine Kugel mit Rückseite und ohne Tiefenschreiben', () => {
    const s = H.makeSky(100); expect(s.mesh.material.side).toBe(THREE.BackSide); expect(s.mesh.material.depthWrite).toBe(false);
  });
  it('muteWorld dämpft Sättigung, lässt Leuchtfarbe und Punkte in Ruhe und zählt jedes Material einmal', () => {
    const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: new THREE.Color(0xff0066), emissive: new THREE.Color(0x00ffff) });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xff00ff })));
    const h0 = {}, h1 = {}; m.color.getHSL(h0); const e0 = m.emissive.getHex();
    expect(H.muteWorld(g)).toBe(1); m.color.getHSL(h1);
    expect(h1.s).toBeLessThan(h0.s); expect(m.emissive.getHex()).toBe(e0);
  });
});

describe('Weiche Welten (Stage 0.37.0)', () => {
  it('softenWorld setzt weiche Rampe auf Toon-Materialien und versteckt nur das übergebene Konturmaterial', () => {
    const ink = new THREE.MeshBasicMaterial(), toon = new THREE.MeshToonMaterial(), g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toon), b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), ink), c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    g.add(a, b, c); const r = H.softenWorld(g, ink);
    expect(r.hidden).toBe(1); expect(b.visible).toBe(false); expect(a.visible).toBe(true); expect(c.visible).toBe(true); expect(toon.gradientMap).toBe(H.softRamp()); expect(H.softRamp().magFilter).toBe(THREE.LinearFilter);
  });
});

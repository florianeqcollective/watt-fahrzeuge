import * as THREE from 'three';
import { THEME, toonGradient } from './theme.js';

const gradient = toonGradient();
const inkMat = new THREE.MeshBasicMaterial({ color: THEME.ink, side: THREE.BackSide });

const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
const glass = toon(0x8fe9ff, { emissive: 0x0a3a55 });
const dark = toon(0x1a1730);

/** Fügt ein Mesh samt schwarzer Comic-Kontur (aufgeblasene Rückseite) hinzu. */
function addInked(parent, mesh, outline = 0.07) {
  const o = new THREE.Mesh(mesh.geometry, inkMat);
  o.position.copy(mesh.position);
  o.rotation.copy(mesh.rotation);
  o.scale.copy(mesh.scale).multiplyScalar(1 + outline);
  parent.add(o, mesh);
  return mesh;
}
const box = (w, h, d, m, x, y, z) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
};

function wheel(group, r, w, x, y, z, list) {
  const wr = new THREE.Group();
  wr.position.set(x, y, z);
  addInked(wr, new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), dark), 0.12);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, r * 1.4, r * 0.3), toon(0x19e3ff, { emissive: 0x0b6f80 }));
  wr.add(rim);
  group.add(wr);
  list.push({ g: wr, r });
}

/**
 * Baut ein Fahrzeug. Vorderseite zeigt nach -z. Rückgabe: Gruppe mit userData {wheels, flame, label, glow, length}.
 */
export function createVehicle(id, colorHex, label) {
  const g = new THREE.Group();
  const wheels = [];
  const body = toon(new THREE.Color(colorHex));
  const accent = toon(0xffffff, { emissive: new THREE.Color(colorHex), emissiveIntensity: 0.6 });
  let len = 4.6;
  if (id === 'flitzer') {
    len = 3.8;
    addInked(g, box(1.7, 0.5, 3.8, body, 0, 0.62, 0));
    addInked(g, box(1.1, 0.42, 1.5, glass, 0, 1.05, 0.35));
    addInked(g, box(1.9, 0.08, 0.7, accent, 0, 1.08, 1.75));
    addInked(g, box(0.1, 0.4, 0.1, body, -0.7, 0.85, 1.7), 0.1);
    addInked(g, box(0.1, 0.4, 0.1, body, 0.7, 0.85, 1.7), 0.1);
    [[-0.9, -1.25], [0.9, -1.25], [-0.9, 1.25], [0.9, 1.25]].forEach((p) => wheel(g, 0.36, 0.34, p[0], 0.36, p[1], wheels));
  } else if (id === 'auto') {
    addInked(g, box(1.95, 0.75, 4.6, body, 0, 0.85, 0));
    addInked(g, box(1.65, 0.65, 2.4, glass, 0, 1.5, 0.3));
    addInked(g, box(1.97, 0.12, 0.5, accent, 0, 0.62, -2.1), 0.1);
    [[-0.95, -1.4], [0.95, -1.4], [-0.95, 1.4], [0.95, 1.4]].forEach((p) => wheel(g, 0.42, 0.36, p[0], 0.42, p[1], wheels));
  } else if (id === 'lkw') {
    len = 9;
    addInked(g, box(2.5, 2.2, 2.4, body, 0, 1.7, -3.2));
    addInked(g, box(2.2, 0.9, 0.12, glass, 0, 2.3, -4.42), 0.1);
    addInked(g, box(2.6, 2.7, 6, toon(0xe7e0ff), 0, 2.15, 1.3));
    addInked(g, box(2.62, 0.25, 6.02, accent, 0, 1.1, 1.3), 0.05);
    addInked(g, box(2.2, 0.5, 8.6, dark, 0, 0.65, 0.2));
    [[-1.1, -3.2], [1.1, -3.2], [-1.1, 0.6], [1.1, 0.6], [-1.1, 2.6], [1.1, 2.6]].forEach((p) => wheel(g, 0.58, 0.4, p[0], 0.58, p[1], wheels));
  } else {
    len = 4.8;
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), body);
    hull.scale.set(1.2, 0.5, 2.4);
    hull.position.y = 1.1;
    addInked(g, hull);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), glass);
    cab.scale.set(0.6, 0.4, 0.9);
    cab.position.set(0, 1.45, -0.5);
    addInked(g, cab);
    addInked(g, box(0.1, 0.8, 1.1, accent, -0.7, 1.5, 1.7), 0.1);
    addInked(g, box(0.1, 0.8, 1.1, accent, 0.7, 1.5, 1.7), 0.1);
  }
  // Leuchtfläche unter dem Fahrzeug in der Fahrerfarbe
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, len * 1.25).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  glow.position.y = 0.05;
  g.add(glow);
  // Antriebsflamme
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 1, 10).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  flame.position.set(0, id === 'lkw' ? 0.8 : id === 'gleiter' ? 1.1 : 0.7, len / 2 + 0.4);
  flame.visible = false;
  g.add(flame);
  // Namensschild
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const x = c.getContext('2d');
  x.font = '800 30px system-ui';
  x.textAlign = 'center';
  x.fillStyle = 'rgba(7,3,15,.85)';
  x.fillRect(24, 6, 208, 52);
  x.strokeStyle = colorHex;
  x.lineWidth = 3;
  x.strokeRect(24, 6, 208, 52);
  x.fillStyle = colorHex;
  x.fillText(label, 128, 43);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false }));
  sprite.scale.set(3.8, 0.95, 1);
  sprite.position.y = id === 'lkw' ? 4.7 : 3.2;
  g.add(sprite);
  g.userData = { wheels, flame, label: sprite, glow, length: len, id };
  g.visible = false;
  return g;
}

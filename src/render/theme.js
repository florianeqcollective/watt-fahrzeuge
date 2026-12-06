import * as THREE from 'three';

/** Farbwelt: Cyberpunk-Nacht mit Comic-Konturen. Alle Farben des Spiels kommen von hier. */
export const THEME = Object.freeze({
  sky: ['#05021a', '#2a0a5e', '#8a1d86', '#ff4fa3'],
  fog: 0x2a0a4a,
  neonMagenta: '#ff2bd6',
  neonCyan: '#19e3ff',
  neonYellow: '#ffe14d',
  asphalt: '#14102a',
  ink: '#07030f',
  gate: { sprint: '#ffe14d', flow: '#19e3ff', grind: '#ff2bd6' },
});

/** Dreistufiger Verlauf für Comic-Schattierung (Toon-Shading). */
export function toonGradient() {
  const data = new Uint8Array([60, 125, 205]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.LuminanceFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function canvasTexture(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = 4;
  return t;
}

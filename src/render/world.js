import * as THREE from 'three';
import { THEME, canvasTexture } from './theme.js';
import { GATE_TYPES } from '../core/challenges.js';
import { makeRng } from '../core/rng.js';

/** Meter Weltabstand pro Strecken-Meter (längere Sichtweite) und Überhöhung der Höhen. */
export const VIS = 2;
export const EXAG = 4;
export const ROAD_HALF = 13;
const MARGIN_START = 150;
const MARGIN_END = 500;

export const zOf = (x) => -x * VIS;

/** Erzeugt die komplette Szene für eine Challenge: Himmel, Straße, Stadt, Tore. */
export function createWorld(scene, challenge) {
  const track = challenge.track;
  const L = track.length;
  const yOf = (x) => track.elevation(x) * EXAG;
  const objects = [];
  const add = (o) => {
    scene.add(o);
    objects.push(o);
    return o;
  };

  // ---- Himmel mit Verlauf, Sterne, gestreifte Neon-Sonne ----
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 24, 16),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide, fog: false, depthWrite: false,
      map: canvasTexture(8, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, THEME.sky[0]);
        gr.addColorStop(0.45, THEME.sky[1]);
        gr.addColorStop(0.5, THEME.sky[2]);
        gr.addColorStop(0.52, THEME.sky[3]);
        gr.addColorStop(0.54, THEME.sky[2]);
        gr.addColorStop(1, THEME.sky[0]);
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }),
    }),
  );
  add(sky);
  const rng = makeRng(42);
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = rng() * Math.PI * 2;
    const e = 0.05 + rng() * 1.2;
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * 1300;
    starPos[i * 3 + 1] = Math.sin(e) * 1300;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 1300;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 3, fog: false, sizeAttenuation: false }));
  add(stars);
  const sunTex = canvasTexture(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffe14d');
    gr.addColorStop(1, '#ff2bd6');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) g.fillRect(0, h * 0.5 + i * 18, w, 2 + i * 1.6);
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false }));
  add(sun);

  // ---- Straße (ein durchgehendes Band, folgt dem Höhenprofil) ----
  function strip(xl, xr, y0, uvx, uvz, mat, step = 6) {
    const pos = [];
    const uv = [];
    const idx = [];
    let n = 0;
    for (let d = -MARGIN_START; d <= L + MARGIN_END; d += step) {
      const z = zOf(d);
      const y = yOf(Math.min(L, Math.max(0, d))) + y0;
      pos.push(xl, y, z, xr, y, z);
      uv.push(0, d / uvz, uvx, d / uvz);
      if (n > 0) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n);
      n++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    return add(m);
  }
  const lanes = [-8, -4, 0, 4, 8];
  const roadTex = canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = THEME.asphalt;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.fillStyle = THEME.neonCyan;
    g.fillRect(w * 0.012, 0, 8, h);
    g.fillRect(w * 0.988 - 8, 0, 8, h);
    g.fillStyle = THEME.neonMagenta;
    for (const lx of lanes) g.fillRect(((lx + ROAD_HALF) / (2 * ROAD_HALF)) * w - 2, 0, 4, h * 0.34);
  }, { repeat: true });
  strip(-ROAD_HALF, ROAD_HALF, 0, 1, 9, new THREE.MeshBasicMaterial({ map: roadTex }));
  const gridTex = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#0b0524';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b3189f';
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
  }, { repeat: true });
  const groundMat = new THREE.MeshBasicMaterial({ map: gridTex });
  strip(-ROAD_HALF - 600, -ROAD_HALF, -0.2, 30, 20, groundMat, 12);
  strip(ROAD_HALF, ROAD_HALF + 600, -0.2, 30, 20, groundMat, 12);
  // Leitplanken als leuchtende Bänder
  strip(-ROAD_HALF - 0.9, -ROAD_HALF - 0.3, 0.8, 1, 9, new THREE.MeshBasicMaterial({ color: THEME.neonMagenta, side: THREE.DoubleSide }));
  strip(ROAD_HALF + 0.3, ROAD_HALF + 0.9, 0.8, 1, 9, new THREE.MeshBasicMaterial({ color: THEME.neonCyan, side: THREE.DoubleSide }));

  // ---- Stadt: Hochhäuser mit beleuchteten Fenstern, Neon-Dachkanten ----
  const winTex = (seed) => {
    const r = makeRng(seed);
    return canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = '#0c0820';
      g.fillRect(0, 0, w, h);
      const cols = ['#19e3ff', '#ff2bd6', '#ffe14d', '#fff1c9'];
      for (let y = 6; y < h; y += 12) {
        for (let x = 6; x < w; x += 14) {
          if (r() < 0.3) {
            g.fillStyle = cols[Math.floor(r() * cols.length)];
            g.fillRect(x, y, 8, 6);
          }
        }
      }
    }, { repeat: true });
  };
  const bMats = [0xb8a0d8, 0x9a88c8, 0x88b8d0].map((c, i) => new THREE.MeshBasicMaterial({ map: winTex(11 + i), color: c }));
  const roofCols = [THEME.neonCyan, THEME.neonMagenta, THEME.neonYellow];
  const r2 = makeRng(7);
  for (const side of [-1, 1]) {
    for (let zw = 80; zw > zOf(L) - MARGIN_END * VIS; zw -= 14 + r2() * 26) {
      const w = 14 + r2() * 22;
      const dp = 14 + r2() * 22;
      const h = 30 + r2() * 130 * (r2() < 0.2 ? 1.6 : 1);
      const x = side * (ROAD_HALF + 14 + w / 2 + r2() * 40);
      const d = -zw / VIS;
      const y0 = yOf(Math.min(L, Math.max(0, d))) - 0.2;
      const geo = new THREE.BoxGeometry(w, h, dp);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 14), uv.getY(i) * (h / 24));
      const mi = Math.floor(r2() * 3);
      const b = new THREE.Mesh(geo, bMats[mi]);
      b.position.set(x, y0 + h / 2, zw);
      add(b);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.8, dp + 0.6), new THREE.MeshBasicMaterial({ color: roofCols[mi] }));
      roof.position.set(x, y0 + h + 0.2, zw);
      add(roof);
    }
  }

  // ---- Start, Ziel, Bonus-Tore ----
  const labelSprite = (text, color) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.font = '900 72px system-ui';
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = THEME.ink;
    g.strokeText(text, 256, 88);
    g.fillStyle = color;
    g.fillText(text, 256, 88);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, fog: false }));
    s.scale.set(24, 6, 1);
    return s;
  };
  const arch = (d, color, text, h = 9) => {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 0.8), mat);
    const p2 = p1.clone();
    p1.position.set(-ROAD_HALF - 0.4, h / 2, 0);
    p2.position.set(ROAD_HALF + 0.4, h / 2, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2 * ROAD_HALF + 1.6, 0.8, 0.8), mat);
    top.position.set(0, h, 0);
    grp.add(p1, p2, top);
    if (text) {
      const s = labelSprite(text, color);
      s.position.set(0, h + 4.5, 0);
      grp.add(s);
    }
    grp.position.set(0, yOf(d), zOf(d));
    scene.add(grp);
    objects.push(grp);
    return { grp, mat };
  };
  arch(0, '#ffffff', 'START');
  arch(L, '#ffffff', 'ZIEL');
  const gates = challenge.gates.map((g) => {
    const type = GATE_TYPES[g.type];
    const color = THEME.gate[g.type];
    const a = arch(g.at, color, type.name.toUpperCase());
    const b = arch(g.at + g.len, color, null, 6);
    // Zone als eigenes Band nur über die Länge des Tores
    const pos = [];
    const idx = [];
    let n = 0;
    for (let d = g.at; d <= g.at + g.len + 0.1; d += 5) {
      const y = yOf(Math.min(L, d)) + 0.15;
      pos.push(-ROAD_HALF, y, zOf(d), ROAD_HALF, y, zOf(d));
      if (n > 0) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n);
      n++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const zm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    zm.frustumCulled = false;
    add(zm);
    return { a, b, zm, base: 0.25 };
  });

  return {
    yOf,
    slopeAt: (x) => (track.grade(x) * EXAG) / VIS,
    /** Himmel und Sonne folgen der Kamera. */
    followCamera(cam) {
      sky.position.copy(cam.position);
      stars.position.copy(cam.position);
      sun.position.set(0, cam.position.y + 150, cam.position.z - 1100);
    },
    /** Zeigt eingesammelte Tore des beobachteten Fahrers gedimmt an. */
    markCollected(collected) {
      gates.forEach((g, i) => {
        const done = collected.has(i);
        g.zm.material.opacity = done ? 0.04 : g.base;
        g.a.mat.opacity = 1;
        g.a.grp.visible = true;
        g.a.mat.transparent = done;
        g.a.mat.opacity = done ? 0.25 : 1;
        g.b.mat.transparent = done;
        g.b.mat.opacity = done ? 0.25 : 1;
      });
    },
    dispose() {
      for (const o of objects) {
        scene.remove(o);
        o.traverse?.((c) => {
          c.geometry?.dispose?.();
        });
      }
      objects.length = 0;
    },
  };
}

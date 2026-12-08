// Wald mit natürlicherem Aussehen (Stage 0.31.0, Wunsch Flo 08.12.2026, 18:29: Welten Richtung Photorealismus, nicht wie Zwift).
// Alles generiert und deterministisch: unregelmäßige, hängende Nadeletagen für Kiefern, Laubbäume aus mehreren verformten Kugeln, Rindentextur,
// Laub- und Nadeltextur (hell-dunkel, wird mit der Farbe der Instanz getönt) und ein Waldboden aus mehreren Rauschstufen ohne Blümchen.
const T = THREE;

// Einfaches, wiederholbares Rauschen (kein Math.random, damit jeder Baum in jeder Sitzung gleich aussieht)
export const h1 = (a, b = 0, c = 0) => { let x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
export function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h1(ix, iy), b = h1(ix + 1, iy), c = h1(ix, iy + 1), d = h1(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

// Mehrere Geometrien zu einer vereinen (r128 hat keinen Merge im Kern)
export function merge(list) {
  const pos = [], uv = [], idx = []; let off = 0;
  list.forEach(g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off); off += p.count; });
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); r.setIndex(idx); r.computeVertexNormals(); return r;
}

// Kiefer: sieben hängende Etagen, jede mit unregelmäßigem Rand; Höhe etwa 10 (wie die alten Kegel)
export function pineGeo(seed = 1) {
  const tiers = [];
  for (let t = 0; t < 7; t++) {
    const f = t / 6, r = 3.5 * Math.pow(1 - f, 0.85) + 0.55, hgt = 2.6 - f * 0.6, y = 2.8 + t * 1.05;
    const g = new T.ConeGeometry(r, hgt, 11, 2, true), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), yy = P.getY(i), z = P.getZ(i), rad = Math.hypot(x, z); if (rad < 1e-4) continue;
      const a = Math.atan2(z, x), edge = (hgt / 2 - yy) / hgt;                    // 0 an der Spitze, 1 am Rand
      const k = 1 + (h1(a * 3.1 + t, seed, t) - 0.5) * 0.38 * edge, droop = edge * edge * r * 0.12 * (0.6 + h1(a, t, seed));
      P.setXYZ(i, x * k, yy - droop + (h1(a * 5, seed, t) - 0.5) * 0.18 * edge, z * k);
    }
    g.rotateY(h1(t, seed) * 6.283).translate(0, y, 0); tiers.push(g);
  }
  return merge(tiers);
}
// Laubbaum: Krone aus sechs verformten Kugeln um etwa Höhe 6, Verformung nach Rauschen
export function broadGeo(seed = 2) {
  const blobs = [], N = 6;
  for (let i = 0; i < N; i++) {
    const a = i / N * 6.283 + h1(i, seed) * 0.8, rr = i === 0 ? 0 : 1.5 + h1(i, seed, 3) * 0.8, r = 1.9 + h1(i, seed, 5) * 0.9, y = 6.0 + (i === 0 ? 1.0 : h1(i, seed, 7) * 1.2 - 0.3);
    const g = new T.IcosahedronGeometry(r, 2), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), yy = P.getY(k), z = P.getZ(k), n = 0.82 + 0.36 * vnoise(x * 1.3 + i * 7, z * 1.3 + yy * 1.1 + seed); P.setXYZ(k, x * n, yy * n * 0.85, z * n); }
    g.translate(Math.cos(a) * rr, y, Math.sin(a) * rr); blobs.push(g);
  }
  return merge(blobs);
}
// Stamm: leicht verjüngt, unten verbreitert
export const trunkGeo = () => { const g = new T.CylinderGeometry(0.42, 0.78, 4.2, 9, 3).translate(0, 2.0, 0), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + (vnoise(y * 1.7, Math.atan2(z, x) * 2) - 0.5) * 0.16; P.setXYZ(i, x * n, y, z * n); } g.computeVertexNormals(); return g; };

const ctex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || rx); return t; };
let C = {};
export const leafTex = () => C.leaf || (C.leaf = ctex(128, 128, (g, w, h) => {
  g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { const x = h1(i, 1) * w, y = h1(i, 2) * h, l = 3 + h1(i, 3) * 7, a = h1(i, 4) * 6.283, v = 110 + Math.floor(h1(i, 5) * 140); g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}));
export const barkTex = () => C.bark || (C.bark = ctex(64, 128, (g, w, h) => {
  g.fillStyle = '#7a5a40'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 2) { const v = 60 + Math.floor(vnoise(x * 0.35, 3) * 90); g.fillStyle = `rgba(${v},${Math.floor(v * 0.7)},${Math.floor(v * 0.5)},0.75)`; g.fillRect(x, 0, 2, h); }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(30,20,12,0.35)'; g.fillRect(h1(i, 6) * w, h1(i, 7) * h, 1.5, 5 + h1(i, 8) * 12); }
}, 1, 2));
// Waldboden: Laubstreu, Gras und Erde, mehrere Rauschstufen, ohne Blümchen
export const floorTex = (rep) => ctex(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n1 = vnoise(x / 40, y / 40), n2 = vnoise(x / 11 + 9, y / 11), n3 = vnoise(x / 3.5 + 3, y / 3.5), m = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;
    const grass = Math.min(1, Math.max(0, (n1 - 0.35) * 2.2)), r = 52 + 40 * m + (1 - grass) * 38, gg = 84 + 56 * m - (1 - grass) * 14, b = 38 + 22 * m, k = (y * w + x) * 4;
    im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${70 + Math.floor(h1(i, 9) * 60)},${110 + Math.floor(h1(i, 10) * 60)},50,0.35)`; g.lineWidth = 1; const x = h1(i, 11) * w, y = h1(i, 12) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (h1(i, 13) - 0.5) * 4, y - 3 - h1(i, 14) * 5); g.stroke(); }
}, rep, rep);

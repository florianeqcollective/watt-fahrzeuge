// Gemeinsame Bausteine für die Landstraßen der Sonntagsfahrt (aus dem Seeufer herausgelöst, Kevin 08.12.2026: Grafik nach dem Vorbild der Weltreise).
// Texturen und Geometrien (Laubbäume aus Blattkarten, Fichten, Grasbüschel, Schilf), Häuser mit Fensterläden, Kirche, Schilder, Bänke,
// Wald und Wiesen setzen, Leitpfosten, Berge, Wolken, Blätter oder Blüten im Rückenwind. Alles mit festem Zufall.
import { toon, glowTex, gradientMap } from './vehicles.js';
import { tools } from './scenery.js';
const T = THREE;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
const lam = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
const vnoise = (x, z) => Math.sin(x * 0.013 + 1.7) * Math.sin(z * 0.011 + 0.4) * 0.6 + Math.sin(x * 0.041 - z * 0.037) * 0.3 + Math.sin(x * 0.11 + z * 0.09) * 0.1;

// ---------- Texturen (einmal je Seite) ----------
let TX = null;
function textures() {
  if (TX) return TX;
  const leaf = canvasTex(256, 256, (g) => { const G = ['#2f5a22', '#3e6b2a', '#4f7d33', '#5f8f3b', '#6f9e45', '#84ae50']; g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), 0.6) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, sh = Math.min(5, Math.floor((1 - y / 256) * 3 + Math.random() * 3.5));
      g.save(); g.translate(x, y); g.rotate(Math.random() * 6.3); g.fillStyle = G[sh]; g.beginPath(); g.ellipse(0, 0, 5 + Math.random() * 5, 2.4 + Math.random() * 2.4, 0, 0, 7); g.fill(); g.restore(); } });
  const needle = canvasTex(128, 128, (g) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 100); for (let x = 128; x >= 0; x -= 8) g.lineTo(x - 4, 100 + (x % 16 ? 26 : 8) + Math.random() * 4); g.closePath(); g.clip();
    g.fillStyle = '#23421f'; g.fillRect(0, 0, 128, 128); const G = ['#1d3a1a', '#2a4f26', '#355e2f', '#3f6b36', '#4b7a3e']; for (let i = 0; i < 1200; i++) { const x = Math.random() * 128, y = Math.random() * 128, l = 4 + Math.random() * 7; g.strokeStyle = G[Math.floor(Math.random() * 5)]; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 6, y + l); g.stroke(); } });
  const tuft = canvasTex(128, 64, (g) => { const G = ['#4a7a2c', '#5c8c37', '#6f9e42', '#86b04e', '#a3bf5c', '#b8b86a']; g.clearRect(0, 0, 128, 64);
    for (let i = 0; i < 70; i++) { const x = 6 + Math.random() * 116, h = 22 + Math.random() * 40, b = (Math.random() - 0.5) * 22; g.strokeStyle = G[Math.floor(Math.random() * 6)]; g.lineWidth = 1.2 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + b * 0.3, 64 - h * 0.6, x + b, 64 - h); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#ffffff', '#ffe36a', '#c9a6ff'][i % 3]; g.beginPath(); g.arc(10 + Math.random() * 108, 10 + Math.random() * 26, 2.2, 0, 7); g.fill(); } });
  const reed = canvasTex(64, 128, (g) => { g.clearRect(0, 0, 64, 128); for (let i = 0; i < 26; i++) { const x = 4 + Math.random() * 56, h = 70 + Math.random() * 56, b = (Math.random() - 0.5) * 14; g.strokeStyle = ['#7a8a3a', '#8e9a48', '#a8a85a', '#6a7a32'][i % 4]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * 0.5, x + b, 128 - h); g.stroke(); if (i % 4 === 0) { g.fillStyle = '#5a3a24'; g.fillRect(x + b - 1.5, 128 - h, 3, 9); } } });
  const grass = canvasTex(256, 256, (g) => { g.fillStyle = '#c8d4b4'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { const x = Math.random() * 256, y = Math.random() * 256, l = 2 + Math.random() * 4, c = 150 + Math.random() * 90; g.strokeStyle = `rgba(${c * 0.85 | 0},${c | 0},${c * 0.7 | 0},.55)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 2, y - l); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = ['#ffffff', '#fff2a0', '#e8d0ff'][i % 3]; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
  const facade = canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const x = 14 + k * 38, y = 14 + r * 56; g.fillStyle = '#3a4250'; g.fillRect(x, y, 22, 30); g.fillStyle = '#e8eef4'; g.fillRect(x + 10, y, 2, 30); g.fillRect(x, y + 14, 22, 2); g.fillStyle = '#4d7a45'; g.fillRect(x - 6, y, 5, 30); g.fillRect(x + 23, y, 5, 30); g.fillStyle = '#d8d0c0'; g.fillRect(x - 2, y + 30, 26, 3); } });
  const rock = canvasTex(128, 128, (g) => { g.fillStyle = '#7a7670'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 400; i++) { const c = 90 + Math.random() * 80; g.fillStyle = `rgba(${c},${c - 4},${c - 10},.5)`; g.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 10, 2 + Math.random() * 4); } for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(40,38,34,.5)'; g.beginPath(); const x = Math.random() * 128; g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 40, 128); g.stroke(); } });
  const wood = canvasTex(64, 64, (g) => { g.fillStyle = '#8a6440'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) { g.fillStyle = 'rgba(40,24,10,.45)'; g.fillRect(0, y, 64, 1.5); } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(Math.random() * 64, Math.random() * 64, 10, 1); } });
  const mist = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const blob = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const ray = canvasTex(64, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, 'rgba(255,240,200,0)'); r.addColorStop(0.3, 'rgba(255,240,200,.5)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 256); const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 64, 256); });
  [leaf, needle, tuft, reed].forEach(t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; });
  TX = { leaf, needle, tuft, reed, grass, facade, rock, wood, mist, blob, ray };
  return TX;
}

// ---------- Viele kleine Teile (Häuser) zu wenigen Körpern zusammenfassen: je Material-Art und Textur ein Körper, Farbe als Vertexfarbe ----------
function mergeInto(group, roots) {
  const buckets = new Map(), c = new T.Color();
  roots.forEach(r => { r.updateMatrixWorld(true); r.traverse(o => { if (!o.isMesh) return; const m = o.material, key = m.type + '|' + (m.map ? m.map.uuid : '-') + '|' + m.side;
    let b = buckets.get(key); if (!b) { b = { m, P: [], N: [], U: [], C: [] }; buckets.set(key, b); }
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(o.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals();
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; c.copy(m.color);
    for (let i = 0; i < pa.count; i++) { b.P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); b.N.push(na.getX(i), na.getY(i), na.getZ(i)); b.U.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); b.C.push(c.r, c.g, c.b); } }); });
  buckets.forEach(b => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.C, 3));
    const m = b.m.clone(); m.vertexColors = true; m.color.set(0xffffff); const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; group.add(mesh); });
}

// ---------- Geometrien: Baumkronen aus Blattkarten, Normalen vom Mittelpunkt weg (wirkt rund beleuchtet) ----------
function mergeCards(list) {
  const P = [], U = [], Nn = [];
  list.forEach(({ g, nrm }) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); const pa = n.attributes.position.array, ua = n.attributes.uv.array, na = n.attributes.normal.array;
    for (let i = 0; i < pa.length / 3; i++) { P.push(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]); U.push(ua[i * 2], ua[i * 2 + 1]); const v = nrm ? nrm(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]) : [na[i * 3], na[i * 3 + 1], na[i * 3 + 2]]; Nn.push(v[0], v[1], v[2]); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); return g;
}
function crownCards(cx, cy, cz, rx, ry, rz, n, size, sd) {
  let q = sd; const rr = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; const L = [];
  for (let i = 0; i < n; i++) { const a = rr() * 6.283, e = Math.acos(rr() * 2 - 1), k = 0.55 + 0.45 * Math.cbrt(rr()); const px = cx + Math.sin(e) * Math.cos(a) * rx * k, py = cy + Math.cos(e) * ry * k, pz = cz + Math.sin(e) * Math.sin(a) * rz * k;
    const pg = new T.PlaneGeometry(size * (0.8 + rr() * 0.5), size * (0.8 + rr() * 0.5)); pg.rotateX(rr() * 6.3); pg.rotateY(rr() * 6.3); pg.rotateZ(rr() * 6.3); pg.translate(px, py, pz);
    L.push({ g: pg, nrm: (x, y, z) => { const dx = x - cx, dy = (y - cy) * 0.8 + 0.25 * ry, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1; return [dx / l, dy / l, dz / l]; } }); }
  return L;
}
let GEO = null;
function geos() {
  if (GEO) return GEO;
  // Laubbaum 1 m hoch (wird skaliert): Stamm mit drei Ästen, Krone aus zwei Blatt-Ballen
  const trunk = new T.CylinderGeometry(0.03, 0.055, 0.62, 7).translate(0, 0.31, 0);
  const branches = [0, 1, 2].map(k => new T.CylinderGeometry(0.01, 0.022, 0.32, 5).translate(0, 0.16, 0).rotateZ(0.75).rotateY(k * 2.1 + 0.4).translate(0, 0.42, 0));
  const wood = mergeCards([trunk, ...branches].map(g => ({ g })));
  const crown = mergeCards([...crownCards(0, 0.72, 0, 0.38, 0.3, 0.38, 30, 0.4, 11), ...crownCards(0.12, 0.92, 0.05, 0.22, 0.18, 0.22, 8, 0.34, 29)]);
  // Fichte 1 m: sieben Nadeletagen
  const spruce = mergeCards([...Array.from({ length: 7 }, (_, i) => { const r = 0.4 * (1 - i / 7.6), h = 0.25, yb = 0.12 + i * 0.115; const cg = new T.ConeGeometry(r, h, 9, 1, true); cg.translate(0, yb + h / 2, 0); return { g: cg, nrm: (x, y, z) => { const l = Math.hypot(x, z) || 1; return [x / l * 0.8, 0.6, z / l * 0.8]; } }; }), { g: new T.ConeGeometry(0.07, 0.18, 8, 1, true).translate(0, 0.95, 0) }]);
  const spruceWood = new T.CylinderGeometry(0.025, 0.045, 0.3, 6).translate(0, 0.15, 0);
  const tuft = mergeCards([0, 1, 2].map(k => ({ g: new T.PlaneGeometry(1, 0.5).translate(0, 0.25, 0).rotateY(k * Math.PI / 3), nrm: () => [0, 1, 0] })));
  const reed = mergeCards([0, 1].map(k => ({ g: new T.PlaneGeometry(1, 2).translate(0, 1, 0).rotateY(k * Math.PI / 2), nrm: () => [0, 1, 0] })));
  const blob = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const bush = mergeCards(crownCards(0, 0.4, 0, 0.5, 0.4, 0.5, 26, 0.45, 5));
  // Fernbäume: wenige Dreiecke, gleiche Silhouette
  const farLeaf = new T.IcosahedronGeometry(0.36, 0).scale(1, 0.85, 1).translate(0, 0.74, 0), farSpruce = new T.ConeGeometry(0.36, 0.9, 6).translate(0, 0.55, 0);
  GEO = { wood, crown, spruce, spruceWood, tuft, reed, blob, bush, farLeaf, farSpruce };
  return GEO;
}


// Höhenprofil aus einem Hügel (def.hill = [x, z, Breite, Höhe] in Entwurfs-Einheiten), geglättet, Steigung auf def.maxGrade begrenzt (Standard 5 %)
export function hillHeights(def, PTS, N, DS) {
  const S = def.scale, [hx, hz, hw, hh] = def.hill, hill = new Float32Array(N), g = def.maxGrade || 0.05, base = def.baseH != null ? def.baseH : 0.7;
  for (let i = 0; i < N; i++) { const dx = PTS[i].x - hx * S, dz = PTS[i].z - hz * S, d2 = (dx * dx + dz * dz) / (hw * S * hw * S); hill[i] = hh * Math.exp(-d2 / 2); }
  const smooth = (a, k) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -k; j <= k; j++) s += a[(i + j + N) % N]; o[i] = s / (2 * k + 1); } return o; };
  const hs = smooth(smooth(hill, 12), 12); let gm = 0; for (let i = 0; i < N; i++) gm = Math.max(gm, Math.abs(hs[(i + 1) % N] - hs[(i + N - 1) % N]) / (2 * DS));
  const k = Math.min(1, g / (gm || 1)), H = new Float32Array(N); for (let i = 0; i < N; i++) H[i] = base + hs[i] * k;
  return H;
}

export { canvasTex, lam, vnoise, sstep, clamp, textures, geos, mergeInto };

// Werkzeugkasten für eine Strecke. opts.blocked(x, z): true, wo nichts stehen darf (z. B. Wasser)
export function makeKit(env, opts) {
  const { PTS, LEFT, TAN, N, DS, ROAD, group, dist2Track, def } = env;
  const K = tools(env, (opts && opts.seed) || 77), { rnd, bounds: B } = K, S = def.scale, X = textures(), G = geos();
  const blocked = (opts && opts.blocked) || (() => false);
  const near = k => K.idxNear(def.ctrl[k][0] * S, def.ctrl[k][1] * S);
  const placed = [], cell = 10, grid = new Map(), houses = [];
  const free = (x, z, r, road) => { if (dist2Track(x, z) < ROAD + (road == null ? 4 : road) + r) return false; if (blocked(x, z)) return false; const kx = Math.floor(x / cell), kz = Math.floor(z / cell), rr = Math.ceil((r + 14) / cell); for (let a = -rr; a <= rr; a++) for (let b = -rr; b <= rr; b++) { const v = grid.get((kx + a) + ',' + (kz + b)); if (v) for (const q of v) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; } return true; };
  const take = (x, z, r) => { const k = Math.floor(x / cell) + ',' + Math.floor(z / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]); placed.push([x, z, r]); };
  const dm = new T.Object3D();
  const M4 = (x, y, z, ry, sx, sy, sz) => { dm.position.set(x, y, z); dm.rotation.set(0, ry || 0, 0); dm.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); dm.updateMatrix(); return dm.matrix.clone(); };
  function inst(geo, mat, list, colors) { if (!list.length) return null; const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((mx, i) => m.setMatrixAt(i, mx)); if (colors) { colors.forEach((c, i) => m.setColorAt(i, c)); m.instanceColor.needsUpdate = true; } m.frustumCulled = false; group.add(m); return m; }
  const side = (i, o) => [PTS[i].x + LEFT[i].x * o, PTS[i].z + LEFT[i].z * o];
  const yawAt = i => Math.atan2(TAN[i].x, TAN[i].z);

  function house(x, y, z, yaw, w, d, h, wall, roof, balcony, plain) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
    const bg = new T.BoxGeometry(w, h, d); if (!plain) { const ua = bg.attributes.uv, rx = Math.max(1, Math.round(d / 7)); for (let j = 0; j < ua.count; j++) ua.setX(j, ua.getX(j) * rx); }
    const body = new T.Mesh(bg, plain ? lam(wall) : lam(wall, { map: X.facade })); body.position.y = h / 2; g.add(body);
    const base = new T.Mesh(new T.BoxGeometry(w + 0.3, 0.8, d + 0.3), lam(0x9a948a)); base.position.y = 0.4; g.add(base);
    // Satteldach mit Überstand, First entlang d
    const rh = w * 0.42, sh = new T.Shape(); sh.moveTo(-w / 2 - 0.9, -0.2); sh.lineTo(w / 2 + 0.9, -0.2); sh.lineTo(0, rh); sh.closePath();
    const rg = new T.ExtrudeGeometry(sh, { depth: d + 1.4, bevelEnabled: false }); rg.translate(0, h, -d / 2 - 0.7); g.add(new T.Mesh(rg, toon(roof)));
    const gable = new T.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, rh - 0.3); gable.closePath();
    [-1, 1].forEach(s => { const gm = new T.Mesh(new T.ShapeGeometry(gable), lam(wall, { side: T.DoubleSide })); gm.position.set(0, h, s * d / 2 + s * 0.01); g.add(gm); });
    if (!plain) { const ch = new T.Mesh(new T.BoxGeometry(0.8, 2.2, 0.8), lam(0x8a5a44)); ch.position.set(w * 0.18, h + rh * 0.55, d * 0.25); g.add(ch); }
    if (balcony) { const bz = new T.Group(); bz.position.set(w / 2 + 0.6, h * 0.62, 0); const fl = new T.Mesh(new T.BoxGeometry(1.2, 0.15, d * 0.8), lam(0x6a4a2e)); bz.add(fl); const rl = new T.Mesh(new T.BoxGeometry(0.1, 1, d * 0.8), lam(0x7a5636)); rl.position.set(0.55, 0.5, 0); bz.add(rl);
      const fb = new T.Mesh(new T.BoxGeometry(0.4, 0.35, d * 0.78), lam(0xd8302a)); fb.position.set(0.55, 1.1, 0); bz.add(fb); g.add(bz); }
    const door = new T.Mesh(new T.PlaneGeometry(1.3, 2.3), lam(0x5a3a24)); door.position.set(w / 2 + 0.01, 1.95, d * 0.3); door.rotation.y = Math.PI / 2; g.add(door);
    houses.push(g); return g;
  }
  function church(x, y, z, yaw) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; houses.push(g);
    const nave = new T.Mesh(new T.BoxGeometry(10, 9, 18), lam(0xf4ecdc)); nave.position.y = 4.5; g.add(nave);
    const rh = 4.5, sh = new T.Shape(); sh.moveTo(-5.8, 0); sh.lineTo(5.8, 0); sh.lineTo(0, rh); sh.closePath(); const rg = new T.ExtrudeGeometry(sh, { depth: 19, bevelEnabled: false }); rg.translate(0, 9, -9.5); g.add(new T.Mesh(rg, toon(0x7a2e22)));
    const tw = new T.Mesh(new T.BoxGeometry(5, 22, 5), lam(0xf4ecdc)); tw.position.set(0, 11, -11); g.add(tw);
    const clock = new T.Mesh(new T.CircleGeometry(1.2, 20), lam(0x2a2a2a)); clock.position.set(2.51, 17, -11); clock.rotation.y = Math.PI / 2; g.add(clock);
    const on = new T.Mesh(new T.SphereGeometry(3, 14, 10), toon(0x2f6a48)); on.scale.y = 1.25; on.position.set(0, 25, -11); g.add(on);
    const on2 = new T.Mesh(new T.SphereGeometry(1.2, 10, 8), toon(0x2f6a48)); on2.scale.y = 1.4; on2.position.set(0, 29.2, -11); g.add(on2);
    const sp = new T.Mesh(new T.ConeGeometry(0.4, 3.5, 8), lam(0xc8a040)); sp.position.set(0, 32, -11); g.add(sp);
  }
  function sign(x, y, z, yaw, title, sub) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; group.add(g);
    [-1.6, 1.6].forEach(px => { const p = new T.Mesh(new T.BoxGeometry(0.2, 3.2, 0.2), lam(0x5a3e26)); p.position.set(px, 1.6, 0); g.add(p); });
    const tex = canvasTex(512, 200, (c, w, h) => { c.fillStyle = '#7a5636'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe4cc'; c.fillRect(10, 10, w - 20, h - 20); c.fillStyle = '#2f5a3a'; c.textAlign = 'center'; c.font = 'bold 64px system-ui,sans-serif'; c.fillText(title, w / 2, 92); c.font = '30px system-ui,sans-serif'; c.fillStyle = '#4a4030'; c.fillText(sub, w / 2, 152); });
    const b = new T.Mesh(new T.PlaneGeometry(4.2, 1.65), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); b.position.set(0, 2.5, 0.12); g.add(b);
  }
  function bench(x, y, z, yaw) { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; const w = lam(0x8a6440); const s = new T.Mesh(new T.BoxGeometry(1.8, 0.08, 0.45), w); s.position.y = 0.45; g.add(s); const b = new T.Mesh(new T.BoxGeometry(1.8, 0.4, 0.06), w); b.position.set(0, 0.75, -0.2); g.add(b); [-0.8, 0.8].forEach(px => { const l = new T.Mesh(new T.BoxGeometry(0.08, 0.45, 0.4), lam(0x3a3a3a)); l.position.set(px, 0.22, 0); g.add(l); }); group.add(g); }

  // Wald, Einzelbäume und Fernbäume. o: { count, area (Rand um die Strecke), forest(x, z) -> 0..1 Dichte, spruce(x, z) -> Anteil Fichten, near (Meter: dichter nahe der Straße), hue }
  function forest(groundH, o) {
    o = o || {}; const leafM = lam(0xffffff, { map: X.leaf, alphaTest: 0.45, side: T.DoubleSide }), needleM = lam(0xffffff, { map: X.needle, alphaTest: 0.45, side: T.DoubleSide }), woodM = lam(0x4e3a28), blobM = new T.MeshBasicMaterial({ map: X.blob, transparent: true, depthWrite: false });
    const LW = [], LCol = [], SW = [], SCol = [], BL = [], FL = [], FLC = [], FS = [], FSC = [], A = o.area || 480, n = o.count || 2600, hue = o.hue || 0.22;
    for (let k = 0; k < n * 6 && LW.length + SW.length + FL.length + FS.length < n; k++) {
      const x = B.bx0 - A + rnd() * (B.bx1 - B.bx0 + 2 * A), z = B.bz0 - A + rnd() * (B.bz1 - B.bz0 + 2 * A), d = dist2Track(x, z);
      const dens = o.forest ? o.forest(x, z, d) : (vnoise(x * 0.8, z * 0.8) > 0.05 ? 1 : 0.08); if (rnd() > dens) continue; if (d > 180 && rnd() > 0.35) continue;
      if (!free(x, z, 2.6, o.road == null ? 6 : o.road)) continue; take(x, z, 2.6);
      const far = d > 200, spr = o.spruce ? rnd() < o.spruce(x, z) : false, y = groundH(x, z) - 0.1, r = rnd() * 6.3;
      if (spr) { const h = 14 + rnd() * 12, w = h * (0.7 + rnd() * 0.2), m = M4(x, y, z, r, w, h, w); if (far) { FS.push(m); FSC.push(new T.Color().setHSL(0.33, 0.35, 0.16 + rnd() * 0.06)); } else { SW.push(m); SCol.push(new T.Color().setHSL(0.3, 0.2, 0.7 + rnd() * 0.2)); BL.push(M4(x, y + 0.05, z, 0, h * 0.5)); } }
      else { const h = (o.leafH || 9) + rnd() * 9, w = h * (0.85 + rnd() * 0.3), m = M4(x, y, z, r, w, h, w); if (far) { FL.push(m); FLC.push(new T.Color().setHSL(hue + 0.02 + rnd() * 0.06, 0.4, 0.26 + rnd() * 0.08)); } else { LW.push(m); LCol.push(new T.Color().setHSL(hue + rnd() * 0.07, 0.35 + rnd() * 0.2, 0.62 + rnd() * 0.18)); BL.push(M4(x, y + 0.05, z, 0, h * 0.75)); } }
    }
    inst(G.wood, woodM, LW); inst(G.crown, leafM, LW, LCol); inst(G.spruceWood, woodM, SW); inst(G.spruce, needleM, SW, SCol);
    inst(G.farLeaf, lam(0xffffff), FL, FLC); inst(G.farSpruce, lam(0xffffff), FS, FSC); inst(G.blob, blobM, BL);
  }
  // Bäume an bestimmten Stellen (Alleen, Hofbäume); kind: 'leaf' | 'poplar'
  function trees(groundH, spots, kind) {
    const leafM = lam(0xffffff, { map: X.leaf, alphaTest: 0.45, side: T.DoubleSide }), woodM = lam(0x4e3a28), blobM = new T.MeshBasicMaterial({ map: X.blob, transparent: true, depthWrite: false });
    const W = [], C = [], BL = [];
    spots.forEach(([x, z, hh]) => { const y = groundH(x, z) - 0.1, h = hh || 10 + rnd() * 6, w = kind === 'poplar' ? h * 0.32 : h * (0.85 + rnd() * 0.3); W.push(M4(x, y, z, rnd() * 6.3, w, h, w)); C.push(new T.Color().setHSL(0.22 + rnd() * 0.06, 0.4, 0.62 + rnd() * 0.15)); BL.push(M4(x, y + 0.05, z, 0, w * 0.9)); });
    inst(G.wood, woodM, W); inst(G.crown, leafM, W, C); inst(G.blob, blobM, BL);
  }
  // Grasbüschel am Straßenrand und auf den Wiesen
  function tufts(groundH, o) {
    o = o || {}; const tuftM = lam(0xffffff, { map: X.tuft, alphaTest: 0.4, side: T.DoubleSide }), TF = [];
    for (let i = 0; i < N; i++) for (let k = 0; k < (o.road || 5); k++) { const s = rnd() < 0.5 ? 1 : -1, off = s * (ROAD + 1.4 + Math.pow(rnd(), 1.6) * 16), [x, z] = side(i, off); if (blocked(x, z) || (o.skip && o.skip(x, z))) continue; TF.push(M4(x + TAN[i].x * rnd() * DS, groundH(x, z) - 0.05, z + TAN[i].z * rnd() * DS, rnd() * 6.3, 0.9 + rnd() * 1.1, 0.6 + rnd() * 0.9)); }
    for (let k = 0; k < (o.field == null ? 5000 : o.field); k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (blocked(x, z) || dist2Track(x, z) < ROAD + 2 || (o.skip && o.skip(x, z))) continue; TF.push(M4(x, groundH(x, z) - 0.05, z, rnd() * 6.3, 1 + rnd(), 0.7 + rnd() * 0.6)); }
    inst(G.tuft, tuftM, TF);
  }
  // Leitpfosten alle 50 m; skip(i): an Brücken, im Tunnel, im Dorf
  function delineators(skip) {
    const postG = new T.BoxGeometry(0.12, 1.0, 0.12).translate(0, 0.5, 0), bandG = new T.BoxGeometry(0.13, 0.2, 0.13).translate(0, 0.82, 0), refG = new T.BoxGeometry(0.135, 0.08, 0.06).translate(0, 0.82, 0); const P = [];
    for (let i = 0; i < N; i += Math.round(50 / DS)) if (!(skip && skip(i))) [1, -1].forEach(s => { const [x, z] = side(i, s * (ROAD + 1.6)); P.push(M4(x, env.HS[i] - 0.1, z, yawAt(i))); });
    inst(postG, lam(0xf4f4f0), P); inst(bandG, new T.MeshBasicMaterial({ color: 0x161616 }), P); inst(refG, new T.MeshBasicMaterial({ color: 0xff9a1f }), P);
  }
  // Berge in Reihen am Horizont; rows: [[Abstand, Farbe, Größe, Winkel von, Winkel bis, Anzahl, Schnee]]
  function mountains(rows) {
    rows.forEach(([R, col, sc, a0, a1, n, snow]) => { const mtM = lam(col, { fog: false }), snowM = lam(0xf4f6fa, { fog: false });
      for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * (k + rnd() * 0.5) / n, r = R + rnd() * 400, h = (300 + rnd() * 380) * sc, w = (280 + rnd() * 240) * sc, x = B.cx + Math.cos(a) * r, z = B.cz + Math.sin(a) * r;
        const geo = new T.ConeGeometry(w, h, 9, 3); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { if (pa.getY(i) < h / 2 - 1) { const f = 1 + (rnd() - 0.5) * 0.22; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } } geo.computeVertexNormals();
        const m = new T.Mesh(geo, mtM); m.position.set(x, h / 2 - 30, z); group.add(m);
        if (snow) { const s = new T.Mesh(new T.ConeGeometry(w * 0.27, h * 0.27, 9), snowM); s.position.set(x, h - 30 - h * 0.135 + 1, z); group.add(s); } } });
  }
  // sanfte Hügel am Horizont (Halbkugeln)
  function hills(n, col, r0, hMin, hMax) { const m = lam(col); const R = Math.max(B.bx1 - B.bx0, B.bz1 - B.bz0) / 2; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd() * 0.3, sc = 90 + rnd() * 130, r = R + r0 + rnd() * 300; const h = new T.Mesh(new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); h.scale.set(sc * 1.8, hMin + rnd() * (hMax - hMin), sc * 1.4); h.position.set(B.cx + Math.cos(a) * r, -1, B.cz + Math.sin(a) * r); h.rotation.y = rnd() * 3; group.add(h); } return m; }
  function farGround(col, y) { const g0 = env.ground, E = 6000, fm = lam(col); [[g0.x0 - E, g0.z0 - E, g0.x1 + E, g0.z0], [g0.x0 - E, g0.z1, g0.x1 + E, g0.z1 + E], [g0.x0 - E, g0.z0, g0.x0, g0.z1], [g0.x1, g0.z0, g0.x1 + E, g0.z1]].forEach(([a, b, c, d]) => { const f = new T.Mesh(new T.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), fm); f.position.set((a + c) / 2, y, (b + d) / 2); group.add(f); }); return fm; }
  function sun(col, x, y, z, s) { const g = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, fog: false, depthWrite: false, blending: T.AdditiveBlending })); g.scale.set(s, s, 1); g.position.set(x, y, z); group.add(g); return g; }
  // Wolken
  function clouds(n, y) { const cm = new T.MeshToonMaterial({ color: 0xffffff, gradientMap, fog: false }), cg = new T.Group(); for (let k = 0; k < n; k++) { const g = new T.Group(); for (let j = 0; j < 4; j++) { const b = new T.Mesh(new T.SphereGeometry(1, 10, 8), cm); b.scale.set(16 + rnd() * 10, 7 + rnd() * 4, 11); b.position.set(j * 15 - 22, rnd() * 4, rnd() * 5); g.add(b); } g.position.set(B.cx - 900 + rnd() * 1800, y + rnd() * 60, B.cz - 900 + rnd() * 1800); cg.add(g); } group.add(cg); return cg; }
  // Teilchen im Rückenwind (Blätter, Blütenblätter, Glühwürmchen): treiben schneller als du nach vorn; update(px, pz, py, t, dt, an)
  function windParticles(cols, o) {
    o = o || {}; const tex = canvasTex(32, 32, (g) => { g.clearRect(0, 0, 32, 32); if (o.glow) { const r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); } else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 6, 0.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,80,30,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(6, 23); g.lineTo(26, 9); g.stroke(); } });
    const n = o.n || 70, mat = new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: o.glow ? 0 : 0.3, side: T.DoubleSide, depthWrite: false, blending: o.glow ? T.AdditiveBlending : T.NormalBlending });
    const im = new T.InstancedMesh(new T.PlaneGeometry(o.size || 0.5, o.size || 0.5), mat, n); im.frustumCulled = false; im.visible = false; group.add(im);
    const P = []; for (let k = 0; k < n; k++) { im.setColorAt(k, new T.Color(cols[k % cols.length]).offsetHSL(0, 0, (rnd() - 0.5) * 0.1)); P.push({ ox: (rnd() - 0.5) * 30, oy: 0.5 + rnd() * (o.h || 5), oz: rnd() * 60 - 20, sp: rnd() * 6 }); } im.instanceColor.needsUpdate = true;
    let last = null, vx = 0, vz = 0; const d = new T.Object3D();
    return { mesh: im, update(px, pz, py, t, dt, on) {
      if (last && dt > 0) { const ax = (px - last[0]) / dt, az = (pz - last[1]) / dt; vx += (ax - vx) * Math.min(1, dt * 3); vz += (az - vz) * Math.min(1, dt * 3); } last = [px, pz];
      im.visible = on; if (!on) return; const sp = Math.hypot(vx, vz) || 1, fx = vx / sp, fz = vz / sp;
      P.forEach((u, k) => { u.oz += (sp * (o.rise ? 0.2 : 0.45) + 6) * dt; if (u.oz > 45) u.oz -= 65; const y = py + u.oy + Math.sin(t * 3 + u.sp) * 0.6 + (o.rise ? (u.oz + 20) * 0.12 : 0); d.position.set(px + fx * u.oz - fz * u.ox, y, pz + fz * u.oz + fx * u.ox); d.rotation.set(t * 2 + u.sp, t * 1.3 + u.sp, 0); d.scale.setScalar(o.glow ? 0.6 + 0.4 * Math.sin(t * 5 + u.sp) : 1); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }); im.instanceMatrix.needsUpdate = true; } };
  }
  // Nebelschwaden (zeigen zur Kamera)
  function mist(x, y, z, sz, op) { const m = new T.Sprite(new T.SpriteMaterial({ map: X.mist, transparent: true, depthWrite: false, opacity: op })); m.scale.set(sz, sz * 0.3, 1); m.position.set(x, y, z); group.add(m); return m; }
  // Lichtstrahlen (für den Erfolg im Höhepunkt)
  function ray(x, y, z) { const r = new T.Mesh(new T.PlaneGeometry(26, 90), new T.MeshBasicMaterial({ map: X.ray, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false, side: T.DoubleSide })); r.position.set(x, y, z); r.rotation.set(0, rnd() * 3, -0.35); group.add(r); return r; }
  const finish = () => mergeInto(group, houses);
  // Himmel, Nebel, Licht
  function lightTheme(ctx, v) { ctx.scene.background = new T.Color(v.bg); ctx.scene.fog = new T.Fog(v.fog, v.near, v.far); ctx.hemi.intensity = v.hemi; ctx.hemi.color.set(v.sky); ctx.hemi.groundColor.set(v.ground); ctx.sun.intensity = v.sunI; ctx.sun.color.set(v.sun); }
  return { K, rnd, B, S, X, G, near, side, yawAt, M4, inst, free, take, dm, houses, house, church, sign, bench, forest, trees, tufts, delineators, mountains, hills, farGround, sun, clouds, windParticles, mist, ray, finish, lightTheme };
}

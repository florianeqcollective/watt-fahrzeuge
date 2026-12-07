// Details für Yas Marina und Shanghai (Stage 0.12.0): Dächer mit Aufbauten, Wüstenbewuchs, Ufer-Promenade.
// Nur Dinge, die an dieser Stelle Sinn haben; alles in wenigen gemeinsamen Netzen (kaum zusätzliche Zeichenaufrufe).
// Läuft nach dem Aufbau der Landschaft (scenery.js) und findet deren Gebäude, Boden und Wasser selbst in der Szene.
const T = THREE;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const rgb = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const MB = () => ({ p: [], n: [], uv: [], c: [], i: [] });
function quad(b, A, B, C, D, nr, uvs, col) {
  const k = b.p.length / 3;
  [A, B, C, D].forEach((v, j) => { b.p.push(v[0], v[1], v[2]); b.n.push(nr[0], nr[1], nr[2]); b.uv.push(uvs[j][0], uvs[j][1]); b.c.push(col[0], col[1], col[2]); });
  b.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
const toGeo = b => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); return g; };
// Quader (ohne Boden) mit Drehung um Y; Mittelpunkt unten
function addBox(b, cx, cy, cz, sx, sy, sz, ry, col) {
  const c = Math.cos(ry), s = Math.sin(ry), hx = sx / 2, hz = sz / 2;
  const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
  const N = (x, z) => [x * c + z * s, 0, -x * s + z * c];
  const z0 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  quad(b, P(-hx, 0, hz), P(hx, 0, hz), P(hx, sy, hz), P(-hx, sy, hz), N(0, 1), z0, col);
  quad(b, P(hx, 0, -hz), P(-hx, 0, -hz), P(-hx, sy, -hz), P(hx, sy, -hz), N(0, -1), z0, col);
  quad(b, P(hx, 0, hz), P(hx, 0, -hz), P(hx, sy, -hz), P(hx, sy, hz), N(1, 0), z0, col);
  quad(b, P(-hx, 0, -hz), P(-hx, 0, hz), P(-hx, sy, hz), P(-hx, sy, -hz), N(-1, 0), z0, col);
  quad(b, P(-hx, sy, hz), P(hx, sy, hz), P(hx, sy, -hz), P(-hx, sy, -hz), [0, 1, 0], z0, col);
}
function addCyl(b, cx, cy, cz, r, h, seg, col) {
  const z0 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832, am = (a0 + a1) / 2;
    quad(b, [cx + Math.cos(a0) * r, cy, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r], [cx + Math.cos(a1) * r, cy + h, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, cy + h, cz + Math.sin(a0) * r], [Math.cos(am), 0, Math.sin(am)], z0, col);
    const k0 = b.p.length / 3; b.p.push(cx, cy + h, cz, cx + Math.cos(a0) * r, cy + h, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + h, cz + Math.sin(a1) * r);
    for (let j = 0; j < 3; j++) { b.n.push(0, 1, 0); b.uv.push(0, 0); b.c.push(col[0] * 1.1, col[1] * 1.1, col[2] * 1.1); } b.i.push(k0, k0 + 2, k0 + 1);
  }
}
function pavingTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#5a5478'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(i * 32, j * 32, 32, 32); }
  g.fillStyle = '#3c3858'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 2, 128); g.fillRect(0, i * 32, 128, 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = hash(i, 3) < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(hash(i, 4) * 128, hash(i, 5) * 128, 2, 2); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// Höhe des Geländes aus dem Bodennetz der Strecke (gleiches Verfahren wie in worlddetail.js)
function groundSampler(group) {
  let gm = null; group.children.forEach(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.attributes.position.count > 1000) gm = m; });
  if (!gm) return () => 0;
  const pa = gm.geometry.attributes.position, nx = gm.geometry.parameters.widthSegments, nz = gm.geometry.parameters.heightSegments, W = nx + 1;
  const x0 = pa.getX(0), x1 = pa.getX(nx), z0 = pa.getZ(0), z1 = pa.getZ(nz * W), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  return (x, z) => {
    const fx = Math.min(nx - 1e-6, Math.max(0, (x - x0) / dx)), fz = Math.min(nz - 1e-6, Math.max(0, (z - z0) / dz)), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const h = (a, b) => pa.getY(b * W + a);
    return (h(ix, iz) * (1 - tx) + h(ix + 1, iz) * tx) * (1 - tz) + (h(ix, iz + 1) * (1 - tx) + h(ix + 1, iz + 1) * tx) * tz;
  };
}

function lamV() { return new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }); }
function emit(group, b, mat) { if (!b.p.length) return; const m = new T.Mesh(toGeo(b), mat); m.frustumCulled = false; group.add(m); }
// beliebige Geometrie (flach schattiert) in den Sammler schreiben
function addGeo(b, geo, pos, scl, ry, col) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, c = Math.cos(ry), s = Math.sin(ry), k = b.p.length / 3;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * scl[0], y = p.getY(i) * scl[1], z = p.getZ(i) * scl[2];
    b.p.push(pos[0] + x * c + z * s, pos[1] + y, pos[2] - x * s + z * c);
    const nx = n.getX(i), nz = n.getZ(i); b.n.push(nx * c + nz * s, n.getY(i), -nx * s + nz * c); b.uv.push(0, 0); b.c.push(col[0], col[1], col[2]); b.i.push(k + i);
  }
  g.dispose();
}

// Dächer: Brüstung, Klimageräte, bei niedrigen Häusern teils Wassertank, bei hohen eine Antenne (das Warnlicht setzt die Landschaft schon)
export function roofDetail(group, boxes) {
  const b = MB(), par = rgb(0x6a6490);
  boxes.forEach((o, ti) => {
    const { x, z, w, h, d, ry } = o, yt = o.y + h, c = Math.cos(ry), s = Math.sin(ry), hx = w / 2, hz = d / 2;
    const corner = (px, pz) => [x + px * c + pz * s, z - px * s + pz * c];
    const T0 = 0.3, PH = 0.9, edge = (px, pz, sx, sz) => { const q = corner(px, pz); addBox(b, q[0], yt, q[1], sx, PH, sz, ry, par); };
    edge(0, hz - T0 / 2, w, T0); edge(0, -hz + T0 / 2, w, T0); edge(hx - T0 / 2, 0, T0, d - 2 * T0); edge(-hx + T0 / 2, 0, T0, d - 2 * T0);
    if (w < 9 || d < 9) return;
    const nu = 1 + Math.floor(hash(ti, 80) * 3);
    for (let u = 0; u < nu; u++) { const q = corner((hash(ti, 81 + u) - 0.5) * (w - 6), (hash(ti, 85 + u) - 0.5) * (d - 6)); addBox(b, q[0], yt, q[1], 2 + hash(ti, 90 + u) * 2.2, 1.1 + hash(ti, 95 + u) * 0.8, 1.6 + hash(ti, 99 + u), ry, rgb(hash(ti, 70 + u) < 0.5 ? 0x8a88a8 : 0x6f7aa0)); }
    if (h < 60 && hash(ti, 120) < 0.3 && w > 12 && d > 12) { // Wassertank auf vier Stützen
      const q = corner((hash(ti, 121) - 0.5) * (w - 8), (hash(ti, 122) - 0.5) * (d - 8));
      [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]].forEach(l => addBox(b, q[0] + l[0], yt, q[1] + l[1], 0.2, 1.6, 0.2, 0, rgb(0x55506f)));
      addCyl(b, q[0], yt + 1.6, q[1], 1.2, 2.2, 10, rgb(0x8a6a4a));
    }
    if (h > 70) { const q = corner(0, 0); addBox(b, q[0], yt, q[1], 0.35, 6, 0.35, ry, rgb(0x55506f)); }
  });
  emit(group, b, lamV());
}

// Yas Marina: Wüstenbewuchs und Felsen hinter dem Fangzaun (Gelände zwischen Zaun und Horizont war leer)
export function desertDetail(env, free, groundH) {
  const { group, PTS, LEFT, N, DS, ROAD } = env, RUN = ROAD + 9;
  const bS = MB(), bR = MB(), cone = new T.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), rock = new T.IcosahedronGeometry(1, 0);
  const greens = [rgb(0x6a7040), rgb(0x7d7a4a), rgb(0x58603a), rgb(0x8a8250)], stones = [rgb(0x8a7660), rgb(0x6f5e4c), rgb(0x9a866c)];
  let ns = 0, nr = 0;
  for (let i = 0, k = 0; i < N; i += Math.max(1, Math.round(7 / DS)), k++) {
    for (let side = 0; side < 2; side++) {
      const a = hash(k, 500 + side), s = side ? 1 : -1; if (a < 0.45) continue;
      const o = s * (RUN + 9 + hash(k, 510 + side) * 55), x = PTS[i].x + LEFT[i].x * o, z = PTS[i].z + LEFT[i].z * o;
      if (!free(x, z, 3)) continue;
      const y = groundH(x, z);
      if (hash(k, 520 + side) < 0.68) { // Strauch: mehrere dünne Kegel, sieht aus wie dürres Gras
        const n = 4 + Math.floor(hash(k, 530) * 3), col = greens[Math.floor(hash(k, 540 + side) * greens.length)];
        for (let j = 0; j < n; j++) { const ang = j / n * 6.28 + hash(k, 550 + j), r = 0.4 + hash(k, 560 + j) * 0.5, hh = 0.5 + hash(k, 570 + j) * 0.7; addGeo(bS, cone, [x + Math.cos(ang) * r, y - 0.05, z + Math.sin(ang) * r], [0.3, hh, 0.3], 0, col); }
        ns++;
      } else { // Fels, ein Stück im Sand versunken
        const sc = 0.5 + hash(k, 580 + side) * 1.1; addGeo(bR, rock, [x, y + sc * 0.1, z], [sc * 1.3, sc * 0.7, sc], hash(k, 590) * 6.28, stones[Math.floor(hash(k, 600 + side) * stones.length)]); nr++;
      }
    }
  }
  emit(group, bS, lamV()); emit(group, bR, lamV());
}

// Shanghai: gepflasterte Uferpromenade mit Geländer an der Kaimauer, Platanen und Bänken (nur dort, wo keine Strecke und keine Rampe liegt)
export function promenadeDetail(env, groundH, R0, R1, zFrom, zTo, dist2Track) {
  const { group, ROAD } = env, STEP = 8, W = 5;
  const bP = MB(), bT = MB(), bC = MB(), bH = MB(), crown = new T.IcosahedronGeometry(1, 1);
  const pave = new T.MeshLambertMaterial({ map: pavingTex() });
  const rail = rgb(0x8c88a8), post = rgb(0x6a6688), bark = rgb(0x4a382e), leaves = [rgb(0x3f6a4a), rgb(0x4a7a52), rgb(0x356048)], wood = rgb(0x6a4a34);
  const side = (xq, dir, sd) => { // xq: Kaimauer, dir: Richtung weg vom Wasser (West -1, Ost +1)
    for (let z = zFrom, k = 0; z < zTo; z += STEP, k++) {
      const zm = z + STEP / 2, xm = xq + dir * (W / 2 + 0.5);
      if (dist2Track(xm, zm) < ROAD + 12 || dist2Track(xq + dir * 1, zm) < ROAD + 12) continue;
      const xa = xq + dir * 0.5, xb = xq + dir * (0.5 + W), y1 = Math.min(groundH(xa, z), 0.9) + 0.05, y2 = Math.min(groundH(xb, z), 0.9) + 0.05, y3 = Math.min(groundH(xb, z + STEP), 0.9) + 0.05, y4 = Math.min(groundH(xa, z + STEP), 0.9) + 0.05;
      quad(bP, [xa, y1, z], [xb, y2, z], [xb, y3, z + STEP], [xa, y4, z + STEP], [0, 1, 0], [[0, 0], [W / 4, 0], [W / 4, STEP / 4], [0, STEP / 4]], [1, 1, 1]);
      // Geländer: Pfosten alle 4 m, Handlauf durchgehend, an der Wasserkante
      const rx = xq + dir * 0.4; addBox(bH, rx, 0.9, z, 0.15, 1.0, 0.15, 0, post); addBox(bH, rx, 0.9 + 1.0, z + STEP / 2, 0.12, 0.1, STEP, 0, rail); addBox(bH, rx, 0.9, z + STEP / 2, 0.1, 1.0, 0.1, 0, post);
      // Platane alle 24 m, Bank dazwischen, beide mit Abstand zur Kante
      if (k % 3 === 1) { const tx = xq + dir * 3.2, ty = Math.min(groundH(tx, zm), 0.9) + 0.05, hh = 3.2 + hash(k, sd) * 1.2; addCyl(bT, tx, ty, zm, 0.22, hh, 6, bark); addGeo(bC, crown, [tx, ty + hh + 1.2, zm], [2.2 + hash(k, sd + 1) * 0.6, 1.9, 2.2 + hash(k, sd + 2) * 0.6], hash(k, sd + 3) * 6.28, leaves[Math.floor(hash(k, sd + 4) * 3)]); }
      else if (k % 3 === 0) { const tx = xq + dir * 2.6, ty = Math.min(groundH(tx, zm), 0.9) + 0.05, f = dir > 0 ? Math.PI : 0; addBox(bH, tx, ty + 0.45, zm, 0.5, 0.08, 1.8, f, wood); addBox(bH, tx + dir * 0.28, ty + 0.45, zm, 0.08, 0.5, 1.8, f, wood); addBox(bH, tx, ty, zm - 0.8, 0.08, 0.45, 0.08, f, post); addBox(bH, tx, ty, zm + 0.8, 0.08, 0.45, 0.08, f, post); }
    }
  };
  side(R0, -1, 700); side(R1, 1, 800);
  emit(group, bP, pave); emit(group, bT, lamV()); emit(group, bC, lamV()); emit(group, bH, lamV());
}

// Einstieg: wird nach dem Aufbau jeder Strecke aufgerufen (aus trackdetail.js), tut nur bei Yas Marina und Shanghai etwas
export function addSceneryDetail(env) {
  const { group, PTS, N, def } = env, biome = def.biome;
  if (biome !== 'yas' && biome !== 'shanghai') return;
  const groundH = groundSampler(group);
  const dist2Track = (x, z) => { let m = 1e18; for (let i = 0; i < N; i += 2) { const dx = PTS[i].x - x, dz = PTS[i].z - z, d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  // Gebäude der Landschaft: Quader mit sechs Material-Einträgen (Fassadentextur); Unterkante und Maße aus der Geometrie
  const boxes = [];
  group.children.forEach(m => {
    if (!m.isMesh || m.geometry.type !== 'BoxGeometry' || !Array.isArray(m.material) || m.material.length !== 6) return;
    const p = m.geometry.parameters; boxes.push({ x: m.position.x, y: m.position.y - p.height / 2, z: m.position.z, w: p.width, h: p.height, d: p.depth, ry: m.rotation.y });
  });
  roofDetail(group, boxes);
  let zMin = 1e9, zMax = -1e9; PTS.forEach(p => { zMin = Math.min(zMin, p.z); zMax = Math.max(zMax, p.z); });
  if (biome === 'shanghai') {
    const sc = def.scale || 1; promenadeDetail(env, groundH, def.river[0] * sc, def.river[1] * sc, zMin - 300, zMax + 300, dist2Track);
  } else {
    // frei: Land (nicht Wasser, auch nicht am Ufer), nicht in einem Gebäude, mit Abstand zur Strecke
    const land = (x, z) => [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].every(q => groundH(x + q[0], z + q[1]) > -0.45);
    const inBox = (x, z, r) => boxes.some(o => { const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < o.w / 2 + r && Math.abs(dx * s + dz * c) < o.d / 2 + r; });
    desertDetail(env, (x, z, r) => land(x, z) && !inBox(x, z, r + 2) && dist2Track(x, z) > env.ROAD + 9 + r, groundH);
  }
}

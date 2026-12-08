// Welt-Details (Wunsch Flo, 07.12.2026, 11:12 und 11:38: Strecken und Welten mit derselben Detailtiefe, es muss Sinn machen). Eigene Gestaltung, alles aus dem Code.
// Neon-Stadt: Hochhäuser bekommen Fassade mit Fensterraster, Sockelgeschoss mit Läden und Eingang, Dach mit Brüstung, Klimageräten, Wassertank und (hohe Türme) Antenne mit Warnlicht; Gehweg beidseits der Strecke.
// Märchenwald: Rinde an den Stämmen, Gebüsch, Grasbüschel am Streckenrand, Baumstümpfe und umgestürzte Stämme.
// Alle Hochhäuser werden zu drei Netzen zusammengefasst (weniger Zeichenaufrufe als vorher). Maße sind Schätzungen von Claude, rein optisch.
import { gradientMap, INK } from './vehicles.js';
const T = THREE;
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || 1); return t;
}

// ---------- einfacher Netz-Sammler ----------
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
const rgb = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

// ---------- Texturen ----------
// Fassade: Kachel aus 8 Achsen (je 3 m) und 16 Geschossen (je 3,6 m); Tag und Nacht (leuchtende Fenster) decken sich
function facadeTex() {
  // Stage 0.35.0 (Qualitätsziel Flo, 08.12.2026: Satisfactory-Fassade): Stahlpaneele mit Fugen, Nieten und Kantenlicht, durchgehende Fensterbänder,
  // senkrechte Rohrstränge und einzelne orange Wartungsfelder. Gleiche Kachel wie vorher (8 Achsen x 16 Geschosse), nur feiner gezeichnet.
  const cw = 32, cols = 8, rows = 16, W = cw * cols, H = cw * rows;
  const band = r => r % 4 === 1 || r % 4 === 2;                       // Fensterband über zwei Geschosse, dann zwei Geschosse Paneele
  const pipeCols = [2, 5];
  const lit = []; for (let r = 0; r < rows; r++) { let run = 0, on = false, colr = null; for (let c = 0; c < cols; c++) { if (run <= 0) { run = 1 + Math.floor(Math.random() * 3); const q = Math.random(); on = q < 0.62; colr = q < 0.34 ? '#e4f4ff' : q < 0.5 ? '#ffe0a8' : q < 0.58 ? '#58e8ff' : '#ff9040'; } lit.push(on ? colr : null); run--; } }
  const orange = []; for (let i = 0; i < rows * cols; i++) orange.push(Math.random() < 0.05);
  const day = canvasTex(W, H, g => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * cw, k = r * cols + c, tone = 86 + Math.floor(hash(k, 3) * 22);
      g.fillStyle = `rgb(${tone - 12},${tone + 2},${tone + 30})`; g.fillRect(x, y, cw, cw);                       // Paneel (kühles Stahlblau)
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 1, y + 1, cw - 2, 2); g.fillRect(x + 1, y + 1, 2, cw - 2);  // Kantenlicht oben links
      g.fillStyle = 'rgba(0,0,20,.45)'; g.fillRect(x, y + cw - 2, cw, 2); g.fillRect(x + cw - 2, y, 2, cw);            // Fuge unten rechts
      g.fillStyle = 'rgba(20,24,40,.55)'; [[4, 4], [cw - 6, 4], [4, cw - 6], [cw - 6, cw - 6]].forEach(p => g.fillRect(x + p[0], y + p[1], 2, 2));  // Nieten
      if (band(r)) {                                                                                               // Fensterband
        g.fillStyle = '#1a2036'; g.fillRect(x, y + (r % 4 === 1 ? 7 : 0), cw, r % 4 === 1 ? cw - 7 : cw - 7);
        g.fillStyle = lit[k] ? '#3a4a6e' : '#27304c'; g.fillRect(x + 1, y + (r % 4 === 1 ? 9 : 2), cw - 2, cw - 13);
        g.fillStyle = 'rgba(190,215,255,.22)'; g.fillRect(x + 1, y + (r % 4 === 1 ? 9 : 2), cw - 2, 4);
        g.fillStyle = '#10142a'; g.fillRect(x + cw - 2, y + (r % 4 === 1 ? 7 : 0), 2, cw - 7);                      // Pfosten
      } else if (orange[k]) { g.fillStyle = 'rgba(196,104,52,.85)'; g.fillRect(x + 4, y + 5, cw - 8, cw - 11); g.fillStyle = 'rgba(40,20,10,.6)'; g.fillRect(x + 4, y + 5, cw - 8, 2); }
      if (pipeCols.includes(c) && !band(r)) { g.fillStyle = '#20263c'; g.fillRect(x + 11, y, 10, cw); g.fillStyle = 'rgba(160,185,230,.35)'; g.fillRect(x + 13, y, 2, cw); g.fillStyle = '#12162a'; g.fillRect(x + 9, y + 12, 14, 3); }
    }
  });
  const night = canvasTex(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) { if (!band(r)) continue; for (let c = 0; c < cols; c++) { const k = r * cols + c; if (!lit[k]) continue; g.fillStyle = lit[k]; g.fillRect(c * cw + 1, r * cw + (r % 4 === 1 ? 9 : 2), cw - 2, cw - 13); } }
  });
  return { day, night };
}
// Sockelgeschoss: vier Läden je 4 m mit Markise, Schaufenster, ein Eingang; Kachel 16 m x 4,6 m
function shopTex() {
  const W = 128, H = 64, lit = ['#ffd98a', '#ff9ad2', '#48e8ff', '#ffd98a'];
  const day = canvasTex(W, H, g => {
    g.fillStyle = '#4a4470'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2548'; g.fillRect(0, 0, W, 8); g.fillStyle = '#3a345c'; g.fillRect(0, H - 4, W, 4);
    for (let i = 0; i < 4; i++) {
      const x = i * 32;
      for (let s = 0; s < 3; s++) { g.fillStyle = s % 2 ? '#f4f0ff' : (i % 2 ? '#ff2e9a' : '#2fd5ff'); g.fillRect(x + 3 + s * 9, 8, 9, 10); }
      if (i === 2) { g.fillStyle = '#1b1738'; g.fillRect(x + 7, 18, 18, 46); g.fillStyle = '#2c3868'; g.fillRect(x + 9, 20, 14, 42); g.fillStyle = '#d8d2f0'; g.fillRect(x + 19, 40, 2, 5); }
      else { g.fillStyle = '#1b1738'; g.fillRect(x + 3, 18, 26, 38); g.fillStyle = '#2c3868'; g.fillRect(x + 5, 20, 22, 34); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 5, 20, 22, 8); }
    }
  });
  const night = canvasTex(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = i * 32; g.fillStyle = lit[i]; if (i === 2) g.fillRect(x + 9, 20, 14, 42); else g.fillRect(x + 5, 20, 22, 34); g.fillStyle = '#ffffff'; g.fillRect(x + 3, 2, 26, 3); }
  });
  return { day, night };
}
const pavingTex = () => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#5a5478'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(i * 32, j * 32, 32, 32); }
  g.fillStyle = '#3c3858'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 2, h); g.fillRect(0, i * 32, w, 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
});

// ---------- Neon-Stadt ----------
function cityDetail(env) {
  const { group, PTS, LEFT, HS, N, DS, ROAD, basic, ribbon } = env;
  // Hochhäuser einsammeln (Kästen mit leuchtender Fassade) und durch gemeinsame Netze ersetzen
  const towers = []; group.children.forEach(m => { if (m.isMesh && m.geometry.type === 'BoxGeometry' && m.material && !Array.isArray(m.material) && m.material.emissiveMap) towers.push(m); });
  if (towers.length) {
    const towerMat = towers[0].material, fac = facadeTex(), shop = shopTex();
    towerMat.map = fac.day; towerMat.emissiveMap = fac.night; towerMat.vertexColors = true; towerMat.needsUpdate = true;
    const baseMat = new T.MeshToonMaterial({ map: shop.day, emissiveMap: shop.night, emissive: 0xffffff, emissiveIntensity: 0, color: 0xbdb4e8, gradientMap, vertexColors: true });
    let ei = towerMat.emissiveIntensity; // Nacht-Umschaltung der Stadt (theme) schaltet die Läden mit
    const apply = v => { baseMat.emissiveIntensity = v; baseMat.color.set(v > 0.5 ? 0x5a5488 : 0xbdb4e8); };
    Object.defineProperty(towerMat, 'emissiveIntensity', { get() { return ei; }, set(v) { ei = v; apply(v); }, configurable: true }); apply(ei);
    const roofMat = new T.MeshToonMaterial({ color: 0xffffff, gradientMap, vertexColors: true }), beaconMat = new T.MeshBasicMaterial({ color: 0xff3030 });
    const bF = MB(), bB = MB(), bR = MB(), bBe = MB();
    const tints = [[1, 1, 1], [1, .92, .85], [.85, .95, 1], [.92, .85, 1], [.82, .82, .92]], BASE = 4.6, BAY = 3, FLOOR = 3.6;
    towers.forEach((m, ti) => {
      const gp = m.geometry.parameters, w = gp.width, h = gp.height, d = gp.depth, ry = m.rotation.y, cx = m.position.x, cz = m.position.z, y0 = m.position.y - h / 2, yt = m.position.y + h / 2;
      const c = Math.cos(ry), s = Math.sin(ry), tint = tints[Math.floor(hash(ti, 77) * tints.length)], off = Math.floor(hash(ti, 78) * 8) / 8;
      const corner = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
      const hx = w / 2, hz = d / 2, cs = [corner(-hx, hz), corner(hx, hz), corner(hx, -hz), corner(-hx, -hz)], ya = y0 + BASE;
      const nf = Math.max(2, Math.round((yt - ya) / FLOOR));
      for (let k = 0; k < 4; k++) {
        const P0 = cs[k], P1 = cs[(k + 1) % 4], L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), nb = Math.max(2, Math.round(L / BAY)), nx = (P1[1] - P0[1]) / L, nz = -(P1[0] - P0[0]) / L;
        // Fassade
        quad(bF, [P0[0], ya, P0[1]], [P1[0], ya, P1[1]], [P1[0], yt, P1[1]], [P0[0], yt, P0[1]], [nx, 0, nz], [[off, 0], [off + nb / 8, 0], [off + nb / 8, nf / 16], [off, nf / 16]], tint);
        // Sockel (leicht vorspringend, bis tief unter das Gelände gezogen, damit er auf Hängen nicht schwebt)
        const ex = nx * 0.3, ez = nz * 0.3, B0 = [P0[0] + ex, P0[1] + ez], B1 = [P1[0] + ex, P1[1] + ez], yb = y0 - 1.5;
        quad(bB, [B0[0], yb, B0[1]], [B1[0], yb, B1[1]], [B1[0], ya + 0.25, B1[1]], [B0[0], ya + 0.25, B0[1]], [nx, 0, nz], [[0, 0], [L / 16, 0], [L / 16, 1], [0, 1]], [1, 1, 1]);
      }
      // Dach: Fläche, Brüstung, Aufbauten
      const roofC = rgb(0x4a4466), par = rgb(0x6a6490);
      quad(bR, [cs[0][0], yt, cs[0][1]], [cs[1][0], yt, cs[1][1]], [cs[2][0], yt, cs[2][1]], [cs[3][0], yt, cs[3][1]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], roofC);
      quad(bR, [cs[0][0], ya + 0.25, cs[0][1]], [cs[1][0], ya + 0.25, cs[1][1]], [cs[2][0], ya + 0.25, cs[2][1]], [cs[3][0], ya + 0.25, cs[3][1]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], rgb(0x3a3560));
      const T0 = 0.3, PH = 0.9; // Brüstung: vier dünne Quader entlang der Kanten
      const edge = (px, pz, sx, sz) => { const q = corner(px, pz); addBox(bR, q[0], yt, q[1], sx, PH, sz, ry, par); };
      edge(0, hz - T0 / 2, w, T0); edge(0, -hz + T0 / 2, w, T0); edge(hx - T0 / 2, 0, T0, d - 2 * T0); edge(-hx + T0 / 2, 0, T0, d - 2 * T0);
      const nu = 1 + Math.floor(hash(ti, 80) * 3);
      for (let u = 0; u < nu; u++) { const q = corner((hash(ti, 81 + u) - 0.5) * (w - 6), (hash(ti, 85 + u) - 0.5) * (d - 6)); addBox(bR, q[0], yt, q[1], 2 + hash(ti, 90 + u) * 2.2, 1.1 + hash(ti, 95 + u) * 0.8, 1.6 + hash(ti, 99 + u), ry, rgb(hash(ti, 70 + u) < 0.5 ? 0x8a88a8 : 0x6f7aa0)); }
      if (hash(ti, 120) < 0.3) { // Wassertank auf vier Stützen
        const q = corner((hash(ti, 121) - 0.5) * (w - 8), (hash(ti, 122) - 0.5) * (d - 8));
        [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]].forEach(l => addBox(bR, q[0] + l[0], yt, q[1] + l[1], 0.2, 1.6, 0.2, 0, rgb(0x55506f)));
        addCyl(bR, q[0], yt + 1.6, q[1], 1.2, 2.2, 10, rgb(0x8a6a4a));
      }
      if (h > 48) { // Antenne mit Warnlicht
        const q = corner(0, 0); addBox(bR, q[0], yt, q[1], 0.35, 9, 0.35, ry, rgb(0x55506f));
        addBox(bBe, q[0], yt + 9, q[1], 0.7, 0.7, 0.7, ry, [1, 1, 1]);
      }
      group.remove(m); m.geometry.dispose();
    });
    [[bF, towerMat], [bB, baseMat], [bR, roofMat], [bBe, beaconMat]].forEach(a => { if (!a[0].p.length) return; const mm = new T.Mesh(toGeo(a[0]), a[1]); mm.frustumCulled = false; group.add(mm); });
  }
  // Gehweg beidseits der Strecke (Pflaster), Platten etwa 1 m
  const pave = pavingTex(), mat = basic({ map: pave });
  [[ROAD + 1.1, ROAD + 5.2], [-ROAD - 5.2, -ROAD - 1.1]].forEach(o => ribbon(o[0], o[1], 0.1, 4, mat));
}

// ---------- Märchenwald ----------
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
const barkTex = () => canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#8a5d37'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { g.fillStyle = Math.random() < 0.55 ? 'rgba(40,22,8,.55)' : 'rgba(200,150,100,.35)'; g.fillRect(Math.random() * w, 0, 1 + Math.random() * 2, h * (0.5 + Math.random() * 0.5)); }
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(30,16,6,.7)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3, 5, 0, 0, 6.3); g.fill(); }
}, 3, 2);
const ringTex = () => canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#d9b27c'; g.fillRect(0, 0, w, h);
  for (let r = 30; r > 2; r -= 4) { g.strokeStyle = r % 8 ? '#b88b55' : '#9a6e3d'; g.lineWidth = 1.4; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 6.3); g.stroke(); }
});
function mergeGeos(list) {
  const P = [], N = []; list.forEach(g => { const q = g.toNonIndexed(), a = q.attributes.position.array, b = q.attributes.normal.array; for (let i = 0; i < a.length; i++) { P.push(a[i]); N.push(b[i]); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}
function forestDetail(env) {
  const { group, PTS, LEFT, HS, N, ROAD } = env, gh = groundSampler(group), dummy = new T.Object3D(), tmp = new T.Matrix4();
  // vorhandene Bäume einlesen: Rinde auf die Stämme, Positionen merken
  const trees = new Map(), CELL = 4; let trunkMat = null;
  group.children.forEach(m => {
    if (m.isInstancedMesh && m.geometry.type === 'CylinderGeometry' && m.geometry.parameters.radiusTop === 0.5 && m.geometry.parameters.height === 3.4) {
      trunkMat = m.material;
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, tmp); const x = tmp.elements[12], z = tmp.elements[14], k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!trees.has(k)) trees.set(k, []); trees.get(k).push([x, z]); }
    }
  });
  if (trunkMat) { trunkMat.map = barkTex(); trunkMat.color.set(0xe8d0b8); trunkMat.needsUpdate = true; }
  const nearTree = (x, z, r) => { const kx = Math.floor(x / CELL), kz = Math.floor(z / CELL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = trees.get((kx + a) + ',' + (kz + b)); if (v && v.some(q => Math.hypot(q[0] - x, q[1] - z) < r)) return true; } return false; };
  const sub = []; for (let i = 0; i < N; i += 2) sub.push(PTS[i]);
  const dTrack = (x, z) => { let m = 1e18; for (const p of sub) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); };
  const side = (i, o) => { const p = PTS[i], l = LEFT[i]; return [p.x + l.x * o, p.z + l.z * o]; };
  const inst = (geo, mat, mats, cols) => { if (!mats.length) return null; const m = new T.InstancedMesh(geo, mat, mats.length); mats.forEach((mx, i) => m.setMatrixAt(i, mx)); if (cols) { cols.forEach((c, i) => m.setColorAt(i, c)); m.instanceColor.needsUpdate = true; } m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; group.add(m); return m; };
  const mat4 = (x, y, z, ry, sx, sy, sz) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); return dummy.matrix.clone(); };
  const green = new T.MeshToonMaterial({ color: 0xffffff, gradientMap });
  // Gebüsch: am Streckenrand in kleinen Gruppen, nie auf der Fahrbahn und nicht in Bäumen
  const bM = [], bI = [], bC = [];
  for (let i = 2; i < N && bM.length < 720; i += 5) [-1, 1].forEach(sd => {
    if (hash(i, sd * 5) > 0.55) return;
    const o = (ROAD + 4.2 + hash(i, sd * 9) * 6) * sd, q = side(i, o), n = 1 + Math.floor(hash(i, sd * 13) * 3);
    for (let k = 0; k < n; k++) {
      const x = q[0] + (hash(i, k + 3) - 0.5) * 3, z = q[1] + (hash(i, k + 7) - 0.5) * 3;
      if (dTrack(x, z) < ROAD + 3.6 || nearTree(x, z, 1.6)) continue;
      const sc = 0.7 + hash(i, k + 11) * 0.8, y = gh(x, z) + sc * 0.3, ry = hash(i, k + 17) * 6;
      bM.push(mat4(x, y, z, ry, sc * 1.2, sc * 0.8, sc * 1.2)); bI.push(mat4(x, y, z, ry, sc * 1.2 * 1.08, sc * 0.8 * 1.08, sc * 1.2 * 1.08));
      bC.push(new T.Color().setHSL(0.24 + hash(i, k + 19) * 0.1, 0.55, 0.26 + hash(i, k + 23) * 0.12));
    }
  });
  const bg = new T.IcosahedronGeometry(1, 0); inst(bg, green, bM, bC); inst(bg, INK, bI);
  // Grasbüschel im Streifen zwischen Randstein und Wald
  const parts = []; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832, g = new T.ConeGeometry(0.09, 0.8, 4).translate(0, 0.4, 0); g.rotateZ(0.35); g.rotateY(a); parts.push(g); }
  const tuft = mergeGeos(parts), tM = [], tC = [];
  for (let i = 0; i < N; i += 2) [-1, 1].forEach(sd => {
    const o = (ROAD + 1.6 + hash(i, sd * 31) * 3.2) * sd, q = side(i, o), x = q[0], z = q[1], sc = 0.45 + hash(i, sd * 37) * 0.6;
    if (hash(i, sd * 41) > 0.7) return;
    tM.push(mat4(x, gh(x, z) - 0.02, z, hash(i, sd * 43) * 6, sc, sc, sc)); tC.push(new T.Color().setHSL(0.22 + hash(i, sd * 47) * 0.1, 0.6, 0.3 + hash(i, sd * 53) * 0.15));
  });
  inst(tuft, green, tM, tC);
  // Baumstümpfe (stehen) und umgestürzte Stämme (liegen), beide mit sichtbaren Jahresringen an der Schnittfläche
  const ringMat = new T.MeshToonMaterial({ map: ringTex(), gradientMap }), barkSide = trunkMat || new T.MeshToonMaterial({ color: 0x6b4423, gradientMap });
  const stump = new T.CylinderGeometry(0.45, 0.58, 0.6, 10).translate(0, 0.3, 0), sM = [], lM = [];
  const log = new T.CylinderGeometry(0.34, 0.38, 3.4, 9).rotateZ(Math.PI / 2);
  for (let i = 4; i < N; i += 11) {
    const sd = hash(i, 61) < 0.5 ? 1 : -1, o = (ROAD + 4 + hash(i, 62) * 7) * sd, q = side(i, o), x = q[0], z = q[1];
    if (dTrack(x, z) < ROAD + 3.4 || nearTree(x, z, 1.8)) continue;
    if (hash(i, 63) < 0.55) sM.push(mat4(x, gh(x, z) - 0.05, z, hash(i, 64) * 6, 1, 0.7 + hash(i, 65) * 0.8, 1));
    else lM.push(mat4(x, gh(x, z) + 0.3, z, hash(i, 66) * 6, 1, 1, 1));
  }
  inst(stump, [barkSide, ringMat, barkSide], sM); inst(log, [barkSide, ringMat, ringMat], lM);
}

export function addWorldDetail(env) {
  const b = env.def.biome;
  if (b === 'city') cityDetail(env); else if (b === 'forest') forestDetail(env);
}

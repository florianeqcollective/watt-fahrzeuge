// Streckendetails (Wunsch Flo, 07.12.2026, 11:12: „Strecken und Welten mit derselben Detailtiefe“). Eigene Gestaltung, alles aus dem Code.
// Nur Dinge, die an einer Rennstrecke an dieser Stelle Sinn haben:
//  - Fahrbahn-Auflage (durchsichtig): Asphalt mit Rissen, Flicken, Ölflecken, Dehnungsfugen; Waldweg mit Pfützen und Steinen
//  - Gummispur (dunkle Ideallinie) am Kurveninneren enger Kurven (Reifenabrieb)
//  - Leitplanken mit Pfosten und Reflektoren nur auf der Außenseite von Kurven (dort fliegt man hinaus)
//  - Reifenstapel an der Außenseite enger Kurven
//  - Entfernungstafeln „noch 300 m“ bis 100 m vor dem Ziel am rechten Streckenrand
// Maße sind Schätzungen von Claude, rein optisch, keine Änderung an Fahrbahn und Physik.
import { toon } from './vehicles.js';
import { addWorldDetail } from './worlddetail.js';
import { addSceneryDetail } from './scenerydetail.js';
const T = THREE;
const rnd = (a, b) => a + Math.random() * (b - a);

function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || 1); return t;
}
const asphaltOverlay = () => canvasTex(512, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
  // Flicken: dunklere Rechtecke mit Rand
  for (let i = 0; i < 3; i++) { const x = rnd(30, w - 140), y = rnd(30, h - 160), a = rnd(70, 130), b = rnd(60, 150); g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(x, y, a, b); g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; g.strokeRect(x, y, a, b); }
  // Ölflecken
  for (let i = 0; i < 9; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(14, 46); const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(10,8,20,0.35)'); k.addColorStop(1, 'rgba(10,8,20,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  // Risse: verzweigte Linien
  g.strokeStyle = 'rgba(8,6,16,0.6)';
  for (let i = 0; i < 14; i++) { let x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.28); g.lineWidth = rnd(1, 2.4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * rnd(8, 22); y += Math.sin(a) * rnd(8, 22); g.lineTo(x, y); } g.stroke(); }
  // Dehnungsfugen quer, Fuge mit Lichtkante
  [h * 0.02, h * 0.52].forEach(y => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y, w, 4); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 4, w, 2); });
  // feines Korn
  for (let i = 0; i < 2200; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
});
// Waldweg: Pfützen und Steine statt Risse und Fugen
const dirtOverlay = () => canvasTex(512, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { const x = rnd(40, w - 40), y = rnd(0, h), rx = rnd(22, 60), ry = rnd(10, 26); g.fillStyle = 'rgba(40,60,80,0.38)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.3, rx * 0.4, ry * 0.25, 0, 0, 6.3); g.fill(); }
  for (let i = 0; i < 420; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(1.5, 4); g.fillStyle = Math.random() < 0.5 ? 'rgba(210,200,185,0.55)' : 'rgba(60,45,30,0.5)'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
});
const rubberTex = () => canvasTex(128, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd(0.15, 0.9) + ')'; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(2, 9)); }
});
const boardTex = (txt) => canvasTex(128, 64, (g, w, h) => {
  g.fillStyle = '#101018'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd21f'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#ffd21f'; g.font = '900 34px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2);
});

export function addTrackDetail(env) {
  const { group, PTS, TAN, LEFT, HS, N, DS, LEN, ROAD, KS, GAPF, basic, def } = env, forest = def.biome === 'forest';
  const wrap = i => ((i % N) + N) % N;
  // Sperrbereiche: Start/Ziel-Tor und Lücken (Sprung)
  const block = new Uint8Array(N);
  for (let i = 0; i < N; i++) { if (i < 14 || i > N - 14) block[i] = 1; if (GAPF[i]) for (let k = -10; k <= 10; k++) block[wrap(i + k)] = 1; }
  // Kurvenrichtung und Außenseite je Probe (+1 links, -1 rechts)
  const outer = new Int8Array(N), mask = new Uint8Array(N), tight = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const a = TAN[wrap(i - 3)], b = TAN[wrap(i + 3)], d = LEFT[i].x * (b.x - a.x) + LEFT[i].z * (b.z - a.z);
    outer[i] = d > 0 ? -1 : 1; if (KS[i] > 0.005) mask[i] = 1; if (KS[i] > 0.011) tight[i] = 1;
  }
  const dil = (src, r) => { const o = new Uint8Array(N); for (let i = 0; i < N; i++) if (src[i]) for (let k = -r; k <= r; k++) o[wrap(i + k)] = 1; return o; };
  const railMask = dil(mask, 6), tightMask = dil(tight, 4);

  // Auflage auf der Fahrbahn
  const ribbon = (off0, off1, y, vScale, mat, alphaFn) => {
    const pos = [], uv = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = PTS[k], l = LEFT[k], o0 = typeof off0 === 'function' ? off0(k) : off0, o1 = typeof off1 === 'function' ? off1(k) : off1;
      pos.push(p.x + l.x * o0, y + HS[k], p.z + l.z * o0, p.x + l.x * o1, y + HS[k], p.z + l.z * o1);
      uv.push(0, i * DS / vScale, 1, i * DS / vScale);
      if (alphaFn) { const al = alphaFn(k); col.push(0, 0, 0, al, 0, 0, 0, al); }
      if (i < N && !GAPF[k] && !GAPF[(k + 1) % N]) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (alphaFn) g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m;
  };
  const decal = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  ribbon(-ROAD, ROAD, 0.045, 28, basic(Object.assign({ map: forest ? dirtOverlay() : asphaltOverlay() }, decal)));
  // Gummispur: Kurveninneres, nur in engen Kurven (Alpha folgt der Krümmung)
  const inner = k => -outer[k] * ROAD * 0.38;
  if (!forest) ribbon(k => inner(k) - 0.75, k => inner(k) + 0.75, 0.05, 10, basic(Object.assign({ map: rubberTex(), vertexColors: true }, decal)), k => Math.min(0.75, Math.max(0, (KS[k] - 0.004) * 55)) * (block[k] ? 0 : 1));

  // Leitplanken (Außenseite von Kurven), Pfosten, Reflektoren
  const railMat = toon(forest ? 0x9a6a3a : 0xaeb4c4), postMat = toon(forest ? 0x6b4423 : 0x5a6070), refl = new T.MeshBasicMaterial({ color: 0xff8a1f });
  const rails = [], posts = [], refs = [], dummy = new T.Object3D(), OFF = ROAD + 2.4;
  for (let i = 0; i < N; i++) {
    if (!railMask[i] || block[i]) continue;
    const s = outer[i], p = PTS[i], l = LEFT[i], t = TAN[i], y = HS[i], o = OFF * s;
    dummy.position.set(p.x + l.x * o, y + 0.72, p.z + l.z * o); dummy.rotation.set(0, Math.atan2(t.x, t.z), 0); dummy.scale.set(1, 1, DS * 1.04); dummy.updateMatrix(); rails.push(dummy.matrix.clone());
    dummy.position.set(p.x + l.x * o, y + 0.42, p.z + l.z * o); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); posts.push(dummy.matrix.clone());
    if (i % 3 === 0) { dummy.position.set(p.x + l.x * (o - s * 0.07), y + 0.72, p.z + l.z * (o - s * 0.07)); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); refs.push(dummy.matrix.clone()); }
  }
  const inst = (geo, mat, arr) => { if (!arr.length) return; const m = new T.InstancedMesh(geo, mat, arr.length); arr.forEach((mx, i) => m.setMatrixAt(i, mx)); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; group.add(m); };
  inst(new T.BoxGeometry(0.1, 0.34, 1), railMat, rails);
  inst(new T.BoxGeometry(0.12, 0.84, 0.12), postMat, posts);
  inst(new T.BoxGeometry(0.03, 0.12, 0.2), refl, refs);

  // Reifenstapel an der Außenseite enger Kurven: je Stapel drei Reifen mit weißem Band, dahinter die Leitplanke
  const tireGeo = new T.CylinderGeometry(0.46, 0.46, 0.3, 14), bandGeo = new T.CylinderGeometry(0.465, 0.465, 0.07, 14);
  const tires = [], bands = [];
  for (let i = 0; i < N; i += 4) {
    if (!tightMask[i] || block[i]) continue;
    const s = outer[i], p = PTS[i], l = LEFT[i], o = (ROAD + 1.9) * s;
    for (let k = 0; k < 3; k++) { dummy.position.set(p.x + l.x * o, HS[i] + 0.15 + k * 0.3, p.z + l.z * o); dummy.rotation.set(0, k * 0.5, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tires.push(dummy.matrix.clone()); if (k === 1) bands.push(dummy.matrix.clone()); }
  }
  inst(tireGeo, toon(0x1a1a22), tires); inst(bandGeo, new T.MeshBasicMaterial({ color: 0xf2f2f2 }), bands);

  // Entfernungstafeln rechts neben der Strecke (rechts = negativer Versatz)
  const poleGeo = new T.CylinderGeometry(0.05, 0.05, 2.1, 6), poleMat = toon(0x3a3f4c);
  for (let rem = 300; rem >= 100; rem -= 100) {
    const i = wrap(Math.round((LEN - rem) / DS)); if (block[i]) continue;
    const p = PTS[i], l = LEFT[i], t = TAN[i], o = -(ROAD + 4.4), x = p.x + l.x * o, z = p.z + l.z * o, y = HS[i];
    const pole = new T.Mesh(poleGeo, poleMat); pole.position.set(x, y + 1.05, z); group.add(pole);
    const plate = new T.Mesh(new T.BoxGeometry(1.5, 0.75, 0.06), new T.MeshBasicMaterial({ map: boardTex(rem + ' m') })); plate.position.set(x, y + 2.15, z); plate.rotation.y = Math.atan2(-t.x, -t.z); group.add(plate);
  }
  // Welt-Details (Hochhäuser, Gehweg, Unterholz): eigene Datei
  addWorldDetail({ group, PTS, TAN, LEFT, HS, N, DS, ROAD, def, basic, ribbon });
  // Yas Marina und Shanghai (Landschaft aus scenery.js): Dächer, Wüstenbewuchs, Uferpromenade
  addSceneryDetail({ group, PTS, LEFT, HS, N, DS, ROAD, def });
}

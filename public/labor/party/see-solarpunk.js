// Schwanensee, Variante 3 (Solarpunk): zusätzliche Details (Kevin, 09.12.2026: „Mehr Details“).
// Solardach über einem grünen Radweg neben der Straße, Glaskuppel-Gewächshäuser, Gartentürme mit begrünten Etagen,
// schwimmende Solarinseln auf dem See, kreisende Lieferdrohnen und ein Solar-Luftschiff über dem See.
// Alles prozedural mit festem Zufall, viele Teile als InstancedMesh. T ist das globale THREE (r128).
import { lam } from './rural-kit.js';

const T = THREE;

const hash = n => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };

// Solarzellen-Textur: dunkelblaue Zellen mit hellen Fugen und leichtem Glanzverlauf
function panelTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 128, 256); gr.addColorStop(0, '#1d3c78'); gr.addColorStop(0.5, '#10264e'); gr.addColorStop(1, '#1a3466');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = 'rgba(190,210,235,0.55)'; g.lineWidth = 2;
  for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  g.strokeStyle = 'rgba(150,175,215,0.25)'; g.lineWidth = 1;
  for (let x = 16; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.strokeStyle = '#c8d4e0'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 256);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}

// Kuppelgitter: Kanten einer Ikosaeder-Kugel, nur die obere Hälfte
function domeLines(detail) {
  const e = new T.EdgesGeometry(new T.IcosahedronGeometry(1, detail), 1), p = e.attributes.position, out = [];
  for (let i = 0; i < p.count; i += 2) if (p.getY(i) > -0.02 && p.getY(i + 1) > -0.02) out.push(p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); return g;
}

export function solarpunkDecor(o) {
  const { env, C, groundH, lakeIn, lakeSide, inRange, ex } = o;
  const { PTS, TAN, HS, N, DS, ROAD, group, dist2Track, KS } = env;
  const { rnd, B, side, inst, free, take } = C;
  const dm = new T.Object3D(); dm.rotation.order = 'YXZ';
  const MX = (x, y, z, yaw, roll, sx, sy, sz, pitch) => { dm.position.set(x, y, z); dm.rotation.set(pitch || 0, yaw || 0, roll || 0); dm.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); dm.updateMatrix(); return dm.matrix.clone(); };
  const whiteM = lam(0xf4f7fa), glowM = new T.MeshBasicMaterial({ color: 0x6ff4ff }), panelM = lam(0xffffff, { map: panelTex() });
  const greenM = lam(0xffffff), laneM = lam(0x1a5a34), woodM = lam(0xc89a64);
  const village = i => i < N * 0.07 || i > N * 0.965;
  const movers = [];
  const unit = new T.BoxGeometry(1, 1, 1), bush = new T.IcosahedronGeometry(1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
  const bushes = [], bushCols = [], tmpC = new T.Color();
  const addBush = (x, y, z, r) => { bushes.push(MX(x, y, z, rnd() * 6, 0, r, r * (0.75 + rnd() * 0.3), r)); bushCols.push(tmpC.setHSL(0.26 + rnd() * 0.09, 0.55 + rnd() * 0.2, 0.26 + rnd() * 0.12).convertSRGBToLinear().clone()); };
  const flowerCols = [0xff7ab8, 0xffd23a, 0xffffff, 0x8ad0ff, 0xff8a4a];
  const blooms = [], bloomCols = [];
  const addBloom = (x, y, z, r) => { blooms.push(MX(x, y, z, 0, 0, r)); bloomCols.push(new T.Color(flowerCols[Math.floor(rnd() * flowerCols.length)]).convertSRGBToLinear()); };

  // ---------- 1) Solardach über einem grünen Radweg (Landseite, in Abschnitten von rund 240 m) ----------
  { const st = Math.max(1, Math.round(5 / DS)), seg = st * DS, A = ROAD + 3.2, Bo = ROAD + 7.4, W = Bo - A, MID = (A + Bo) / 2;
    const P = { lane: [], strip: [], panel: [], beam: [], cross: [], col: [] }; let k = 0;
    for (let i = 0; i < N; i += st) {
      if (village(i) || inRange(i, ex.iT0 - 12, ex.iT1 + 12) || inRange(i, ex.iBay0 - 10, ex.iBay1 + 10)) continue;
      if (hash(Math.floor(i * DS / 240)) > 0.55 || KS[i] > 0.012) continue;
      const s = -lakeSide(i), [xm, zm] = side(i, s * MID), [xa, za] = side(i, s * A), [xb, zb] = side(i, s * Bo);
      if (lakeIn(xb, zb) > -4) continue;
      const ga = groundH(xa, za), gb = groundH(xb, zb), gm = groundH(xm, zm); if (Math.abs(ga - gb) > 1.2 || Math.abs(gm - HS[i]) > 2.5) continue;
      // Neigung entlang der Strecke aus dem Gelände davor und dahinter, damit Radweg und Dach am Hang nicht in Stufen springen
      const ip = (i - st + N) % N, inx = (i + st) % N, pitch = -Math.atan2(groundH(...side(inx, s * MID)) - groundH(...side(ip, s * MID)), 2 * seg);
      const yaw = Math.atan2(TAN[i].x, TAN[i].z), top = gm + 3.6; // folgt dem Gelände gleichmäßig
      P.lane.push(MX(xm, gm + 0.03, zm, yaw, 0, W - 0.5, 0.1, seg * 1.08, pitch));
      { const [x, z] = side(i, s * (A + 0.35)); P.strip.push(MX(x, groundH(x, z) + 0.09, z, yaw, 0, 0.12, 0.05, seg * 1.08, pitch)); }
      P.panel.push(MX(xm, top, zm, yaw, s * 0.1, W + 0.8, 0.07, seg * 0.98, pitch));
      [A + 0.15, Bo - 0.15].forEach(off => { const [x, z] = side(i, s * off); P.beam.push(MX(x, top - 0.16, z, yaw, 0, 0.14, 0.18, seg * 1.04, pitch)); });
      P.cross.push(MX(xm, top - 0.2, zm, yaw, 0, W, 0.14, 0.12));
      if (k % 2 === 0) [A + 0.15, Bo - 0.15].forEach(off => { const [x, z] = side(i, s * off), g = groundH(x, z) - 0.2; P.col.push(MX(x, g, z, 0, 0, 0.11, top - g - 0.1, 0.11)); });
      if (k % 3 === 0) { const [x, z] = side(i, s * (Bo + 0.9)); addBush(x, groundH(x, z) + 0.3, z, 0.55 + rnd() * 0.3); if (rnd() < 0.7) addBloom(x + (rnd() - 0.5), groundH(x, z) + 0.75, z + (rnd() - 0.5), 0.16); }
      take(xm, zm, 3.6); k++; }
    inst(unit, laneM, P.lane); inst(unit, glowM, P.strip); const pm = inst(unit, panelM, P.panel); if (pm) pm.castShadow = true;
    inst(unit, whiteM, P.beam); inst(unit, whiteM, P.cross); inst(cyl, whiteM, P.col); }

  // ---------- 2) Glaskuppel-Gewächshäuser auf den Wiesen ----------
  { const glassM = new T.MeshLambertMaterial({ color: 0xcaf2ff, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, emissive: 0x204a58, emissiveIntensity: 0.4 });
    const lineM = new T.LineBasicMaterial({ color: 0xffffff }), lines = domeLines(2), half = new T.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const bases = []; let n = 0;
    for (let t = 0; t < 5000 && n < 8; t++) { const x = B.bx0 - 150 + rnd() * (B.bx1 - B.bx0 + 300), z = B.bz0 - 150 + rnd() * (B.bz1 - B.bz0 + 300), d = dist2Track(x, z), R = 7 + rnd() * 6;
      if (d < 30 + R || d > 190 || lakeIn(x, z) > -14 - R || !free(x, z, R + 3, 10)) continue;
      let y = groundH(x, z); for (let a = 0; a < 6; a++) y = Math.min(y, groundH(x + Math.cos(a) * R, z + Math.sin(a) * R)); y -= 0.2;
      if (groundH(x, z) - y > 3) continue; take(x, z, R + 3);
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rnd() * 6;
      const sh = new T.Mesh(half, glassM); sh.scale.setScalar(R); sh.renderOrder = 2; g.add(sh);
      const ln = new T.LineSegments(lines, lineM); ln.scale.setScalar(R * 1.004); g.add(ln); group.add(g);
      bases.push(MX(x, y - 0.3, z, 0, 0, R * 1.03, 0.9, R * 1.03));
      for (let b = 0; b < 9 + R; b++) { const a = rnd() * 6.28, r = rnd() * R * 0.72; const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, s = 0.8 + rnd() * 1.6 * (1 - r / R); addBush(bx, y + s * 0.6, bz, s); if (rnd() < 0.5) addBloom(bx, y + s * 1.25, bz, 0.25); }
      n++; }
    inst(cyl, whiteM, bases); }

  // ---------- 3) Gartentürme: weißer Kern, runde Etagen mit Grün und hängenden Ranken, Solarkrone ----------
  { const rails = [], decks = [], cores = [], vines = [], crowns = [], halos = []; const vineG = new T.ConeGeometry(0.22, 1, 5).translate(0, -0.5, 0), crownG = new T.CylinderGeometry(1, 0.55, 1, 12, 1, true); let n = 0;
    for (let t = 0; t < 5000 && n < 5; t++) { const x = B.bx0 - 150 + rnd() * (B.bx1 - B.bx0 + 300), z = B.bz0 - 150 + rnd() * (B.bz1 - B.bz0 + 300), d = dist2Track(x, z);
      if (d < 40 || d > 150 || lakeIn(x, z) > -20 || !free(x, z, 12, 12)) continue; take(x, z, 12);
      const y = groundH(x, z) - 0.3, F = 7 + Math.floor(rnd() * 3), H = 4.8, R = 7 + rnd() * 2;
      cores.push(MX(x, y, z, 0, 0, 2.6, F * H + 2, 2.6));
      for (let f = 1; f <= F; f++) { const fy = y + f * H, r = R * (1 - f * 0.04);
        decks.push(MX(x, fy - 0.6, z, 0, 0, r, 0.6, r)); rails.push(MX(x, fy + 0.55, z, 0, 0, r + 0.05, 1, r + 0.05));
        const cnt = 14 + Math.floor(r * 2.2); for (let b = 0; b < cnt; b++) { const a = b / cnt * 6.28 + rnd() * 0.2, bx = x + Math.cos(a) * (r - 1.1), bz = z + Math.sin(a) * (r - 1.1);
          addBush(bx, fy + 0.5, bz, 1.0 + rnd() * 0.6); if (rnd() < 0.5) { const ai = a + 0.2, ri = r * 0.55; addBush(x + Math.cos(ai) * ri, fy + 0.9, z + Math.sin(ai) * ri, 1.2 + rnd() * 0.8); } if (rnd() < 0.3) addBloom(bx, fy + 1.05, bz, 0.2);
          if (rnd() < 0.8) vines.push(MX(x + Math.cos(a) * (r - 0.1), fy - 0.3, z + Math.sin(a) * (r - 0.1), 0, 0, 1, 1.2 + rnd() * 2.4, 1)); } }
      const ty = y + F * H + 2; crowns.push(MX(x, ty + 0.9, z, 0, 0, R * 0.95, 1.8, R * 0.95)); decks.push(MX(x, ty - 0.1, z, 0, 0, R * 0.56, 0.3, R * 0.56)); halos.push(MX(x, ty + 0.1, z, 0, 0, R * 0.62, 0.12, R * 0.62));
      n++; }
    inst(cyl, whiteM, cores); inst(cyl, whiteM, decks); inst(new T.TorusGeometry(1, 0.035, 5, 40).rotateX(Math.PI / 2), glowM, rails); inst(vineG, lam(0x3e8a3a), vines);
    const cm = inst(crownG, new T.MeshLambertMaterial({ color: 0xffffff, map: panelM.map, side: T.DoubleSide }), crowns); if (cm) cm.castShadow = true; inst(cyl, glowM, halos); }

  // ---------- 4) Schwimmende Solarinseln auf dem See ----------
  { const pans = [], floats = [], rims = []; const ctr = []; let n = 0;
    for (let t = 0; t < 6000 && n < 5; t++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0);
      if (lakeIn(x, z) < 34 || dist2Track(x, z) < 60 || ctr.some(c => Math.hypot(c[0] - x, c[1] - z) < 130)) continue; ctr.push([x, z]);
      const yaw = rnd() * 6, cs = Math.cos(yaw), sn = Math.sin(yaw), cols = 8 + Math.floor(rnd() * 4), rows = 4 + Math.floor(rnd() * 3), y = -1.1;
      floats.push(MX(x, y - 0.1, z, yaw, 0, cols * 2.6 + 1.2, 0.35, rows * 2.0 + 1.2));
      rims.push(MX(x, y + 0.1, z, yaw, 0, cols * 2.6 + 1.4, 0.06, rows * 2.0 + 1.4));
      for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) { const lx = (a - (cols - 1) / 2) * 2.6, lz = (b - (rows - 1) / 2) * 2.0;
        dm.position.set(x + lx * cs + lz * sn, y + 0.55, z - lx * sn + lz * cs); dm.rotation.set(0.32, yaw, 0); dm.scale.set(2.3, 0.06, 1.6); dm.updateMatrix(); pans.push(dm.matrix.clone()); }
      n++; }
    inst(unit, whiteM, floats); inst(unit, glowM, rims); inst(unit, panelM, pans); }

  // ---------- 5) Lieferdrohnen und Solar-Luftschiff ----------
  { const bodyG = new T.SphereGeometry(0.7, 12, 8).scale(1, 0.45, 1), armG = new T.BoxGeometry(2.6, 0.08, 0.12), rotG = new T.TorusGeometry(0.45, 0.06, 6, 16).rotateX(Math.PI / 2), boxG = new T.BoxGeometry(0.6, 0.45, 0.6);
    for (let k = 0; k < 12; k++) { const i = Math.floor(rnd() * N), off = (rnd() < 0.5 ? 1 : -1) * (18 + rnd() * 50), [cx, cz] = side(i, off);
      const g = new T.Group(); g.add(new T.Mesh(bodyG, whiteM)); [0, Math.PI / 2].forEach(r => { const a = new T.Mesh(armG, whiteM); a.rotation.y = r + Math.PI / 4; g.add(a); });
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const r = new T.Mesh(rotG, glowM); r.position.set(sx * 0.92, 0.1, sz * 0.92); g.add(r); });
      if (rnd() < 0.6) { const bx = new T.Mesh(boxG, woodM); bx.position.y = -0.55; g.add(bx); }
      g.scale.setScalar(1.3); group.add(g);
      movers.push({ g, kind: 'drone', cx, cz, y: HS[i] + 14 + rnd() * 18, r: 20 + rnd() * 45, v: (rnd() < 0.5 ? 1 : -1) * (0.12 + rnd() * 0.1), a: rnd() * 6.28, ph: rnd() * 6 }); }
    // Luftschiff: weißer Rumpf mit Solarfolie oben, Glasgondel, vier Leitwerke, Leuchtband; kreist langsam über dem See
    // (eigenes, leicht selbstleuchtendes Weiß, sonst färbt das grüne Bodenlicht die Unterseite grün)
    const g = new T.Group(), L = 46, Rr = 8, shipM = lam(0xf4f7fa, { emissive: 0x5a5e64 });
    const hull = new T.Mesh(new T.SphereGeometry(1, 32, 16), shipM); hull.scale.set(Rr, Rr, L / 2); g.add(hull);
    const film = new T.Mesh(new T.SphereGeometry(1.01, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.32), new T.MeshLambertMaterial({ color: 0xffffff, map: panelM.map })); film.scale.set(Rr, Rr, L / 2 * 0.86); g.add(film);
    const band = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 48), glowM); band.scale.set(Rr * 1.0, Rr * 1.0, 1); [-0.3, 0.3].forEach(zz => { const b = band.clone(); b.position.z = zz * L / 2; b.scale.set(Rr * Math.sqrt(1 - zz * zz), Rr * Math.sqrt(1 - zz * zz), 1); g.add(b); });
    const gon = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 9, 14), new T.MeshLambertMaterial({ color: 0x9ad8f0, emissive: 0x1a4a5a })); gon.rotation.x = Math.PI / 2; gon.position.y = -Rr - 0.8; g.add(gon);
    for (let f = 0; f < 4; f++) { const fin = new T.Mesh(new T.BoxGeometry(0.3, 6, 7), shipM); fin.position.set(0, 0, -L / 2 + 4); fin.rotation.z = f * Math.PI / 2; fin.translateY(Rr * 0.75); g.add(fin); }
    group.add(g); movers.push({ g, kind: 'ship', cx: B.cx, cz: B.cz, y: 115, r: Math.min(B.bx1 - B.bx0, B.bz1 - B.bz0) * 0.32, v: 0.012, a: 1.2 });
  }

  // gesammelte Büsche und Blüten
  inst(bush, greenM, bushes, bushCols); inst(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: 0xffffff }), blooms, bloomCols);

  return {
    update(t) {
      for (const m of movers) { const a = m.a + t * m.v, x = m.cx + Math.cos(a) * m.r, z = m.cz + Math.sin(a) * m.r;
        if (m.kind === 'drone') { m.g.position.set(x, m.y + Math.sin(t * 0.8 + m.ph) * 1.5, z); m.g.rotation.y = -a + (m.v > 0 ? 0 : Math.PI); }
        else { m.g.position.set(x, m.y + Math.sin(t * 0.2) * 3, z); m.g.rotation.y = -a + (m.v > 0 ? 0 : Math.PI); } }
    }
  };
}

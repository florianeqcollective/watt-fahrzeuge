// Schwanensee: mehr Details für alle Varianten (Kevin, 09.12.2026: „mehr details generell! … es soll alles sehr smooth aussehen“).
// Sträucher und Hecken am Straßenrand (je Jahreszeit gefärbt, im Solarpunk als runde Formschnitt-Kugeln), Weidezäune und Heuballen
// (klassische Varianten), Findlinge mit Fels-Textur, Kurventafeln an den Kehren. Glatte Formen (fein unterteilte Kugeln), alles instanziert.
import { lam, vnoise } from './rural-kit.js';

const T = THREE;

export function seeDetails(o) {
  const { env, C, groundH, lakeIn, VAR, PL, iT0, iT1, iBay0, iBay1, inRange, hair } = o;
  const { TAN, LEFT, N, ROAD, group, KS } = env;
  const { rnd, side, inst, free, take } = C;
  const futur = VAR.set === 'futur', winter = !!VAR.winter, autumn = !!(VAR.leaf && VAR.leaf.autumn);
  const dm = new T.Object3D();
  const MX = (x, y, z, ry, sx, sy, sz, rx, rz) => { dm.position.set(x, y, z); dm.rotation.set(rx || 0, ry || 0, rz || 0); dm.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); dm.updateMatrix(); return dm.matrix.clone(); };
  const village = i => i < N * 0.07 || i > N * 0.965;
  const skip = i => inRange(i, iT0 - 14, iT1 + 14) || inRange(i, iBay0 - 8, iBay1 + 8);
  const lampNear = (x, z, r) => PL.lamps.some(l => Math.abs(l[0] - x) < r && Math.abs(l[2] - z) < r);
  const lin = c => c.convertSRGBToLinear();

  // ---------- Sträucher und Hecken ----------
  { const geo = new T.IcosahedronGeometry(1, 2), P = [], CL = [], c = new T.Color();
    const pal = () => { if (winter) return c.setHSL(0.6, 0.18, 0.86 + rnd() * 0.06); // verschneite Hügel statt grüner Sträucher if (autumn) return rnd() < 0.8 ? c.setHSL(0.04 + rnd() * 0.08, 0.75, 0.42 + rnd() * 0.12) : c.setHSL(0.22 + rnd() * 0.06, 0.45, 0.36);
      if (futur) return c.setHSL(0.29 + rnd() * 0.04, 0.5, 0.4 + rnd() * 0.06); return c.setHSL(0.24 + rnd() * 0.1, 0.45 + rnd() * 0.2, 0.33 + rnd() * 0.1); };
    for (let i = 0; i < N; i += 2) { if (skip(i) || village(i) && !futur) continue; if (vnoise(i * 0.09, 3.7) < -0.05) continue;
      [1, -1].forEach(s => { if (rnd() < 0.45) return; const off = ROAD + 2.8 + rnd() * 5, [x, z] = side(i, s * off), r = futur ? 0.75 + rnd() * 0.25 : 0.7 + rnd() * 0.7;
        if (lakeIn(x, z) > -3 || lampNear(x, z, 2) || !free(x, z, r + 0.4, 1.4)) return; take(x, z, r + 0.3);
        const y = groundH(x, z), cnt = futur ? 1 : 2 + Math.floor(rnd() * 3);
        for (let k = 0; k < cnt; k++) { const a = rnd() * 6.28, d = k ? r * (0.5 + rnd() * 0.5) : 0, rr = r * (k ? 0.6 + rnd() * 0.35 : 1);
          P.push(MX(x + Math.cos(a) * d, y + rr * (futur ? 0.95 : 0.55), z + Math.sin(a) * d, rnd() * 6, rr, rr * (futur ? 1 : 0.75 + rnd() * 0.25), rr)); CL.push(lin(pal().clone())); } }); }
    const m = inst(geo, lam(0xffffff), P, CL); if (m) { m.castShadow = true; m.receiveShadow = true; } }

  // ---------- Findlinge: glatte, unregelmäßige Steine mit Fels-Textur ----------
  { const tex = new T.TextureLoader().load(new URL('./modelle/fels.jpg', import.meta.url).href); tex.wrapS = tex.wrapT = T.RepeatWrapping;
    const geo = new T.IcosahedronGeometry(1, 3), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), f = 1 + 0.18 * Math.sin(x * 2.3 + z * 1.7) + 0.1 * Math.sin(y * 3.1 - x * 2.2) + 0.06 * Math.sin(z * 5.3 + y * 4.1); pa.setXYZ(i, x * f, y * f * 0.72, z * f); }
    geo.computeVertexNormals();
    const P = [], CL = [], c = new T.Color();
    for (let k = 0, n = 0; k < 6000 && n < 140; k++) { const i = Math.floor(rnd() * N); if (skip(i)) continue; const s = rnd() < 0.5 ? 1 : -1, off = ROAD + 4 + Math.pow(rnd(), 1.5) * 70, [x, z] = side(i, s * off), r = 0.5 + Math.pow(rnd(), 2.2) * 2.2;
      if (lakeIn(x, z) > -2 || !free(x, z, r + 0.5, 3)) continue; take(x, z, r + 0.4);
      P.push(MX(x, groundH(x, z) + r * 0.12, z, rnd() * 6, r * (0.9 + rnd() * 0.4), r * (0.8 + rnd() * 0.5), r * (0.9 + rnd() * 0.4), (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3));
      CL.push(lin(c.setHSL(0.1, 0.06, winter ? 0.62 : 0.5 + rnd() * 0.12).clone())); n++;
      if (rnd() < 0.4) { const a = rnd() * 6.28, d = r * 1.4, rs = r * (0.3 + rnd() * 0.25); P.push(MX(x + Math.cos(a) * d, groundH(x, z) + rs * 0.1, z + Math.sin(a) * d, rnd() * 6, rs)); CL.push(CL[CL.length - 1].clone()); } }
    const m = inst(geo, lam(0xffffff, { map: tex }), P, CL); if (m) { m.castShadow = true; m.receiveShadow = true; } }

  // ---------- Weidezäune und Heuballen (klassische Varianten) ----------
  if (!futur) {
    const postG = new T.CylinderGeometry(0.07, 0.08, 1.25, 8).translate(0, 0.62, 0), railG = new T.BoxGeometry(0.06, 0.1, 1), wood = lam(winter ? 0x6a5844 : 0x7a5c3c);
    const posts = [], rails = [];
    for (let i = 0; i < N; i += 1) { if (skip(i) || village(i)) continue; if (vnoise(i * 0.035 + 9, 1.3) < 0.12) continue; // in Abschnitten
      [1, -1].forEach(s => { if (vnoise(i * 0.02 + s * 40, 7.1) < -0.1) return; const off = ROAD + 10.5, [x, z] = side(i, s * off), j = K1(i), [x2, z2] = side(j, s * off);
        if (lakeIn(x, z) > -3 || lakeIn(x2, z2) > -3 || !free(x, z, 0.4, 2) || !free(x2, z2, 0.4, 2)) return;
        const y = groundH(x, z), y2 = groundH(x2, z2); if (Math.abs(y - y2) > 1.2) return; posts.push(MX(x, y - 0.05, z, 0, 1));
        const len = Math.hypot(x2 - x, z2 - z), yaw = Math.atan2(x2 - x, z2 - z), pitch = -Math.atan2(y2 - y, len);
        [0.45, 0.95].forEach(h => rails.push(MX((x + x2) / 2, (y + y2) / 2 + h, (z + z2) / 2, yaw, 1, 1, len * 1.02, pitch))); }); }
    function K1(i) { return (i + 1) % N; }
    inst(postG, wood, posts); inst(railG, wood, rails);
    if (!winter) { // Rundballen in weißer Folie oder als Heu, in Gruppen auf den Wiesen
      const baleG = new T.CylinderGeometry(0.75, 0.75, 1.2, 28, 1).rotateZ(Math.PI / 2), P = [], CL = [], c = new T.Color();
      for (let k = 0, n = 0; k < 3000 && n < 14; k++) { const i = Math.floor(rnd() * N); if (skip(i) || village(i)) continue; const s = rnd() < 0.5 ? 1 : -1, [cx, cz] = side(i, s * (ROAD + 18 + rnd() * 60));
        if (lakeIn(cx, cz) > -6 || !free(cx, cz, 6, 8)) continue; take(cx, cz, 6); const wrap = rnd() < 0.35;
        for (let b = 0; b < 3 + Math.floor(rnd() * 4); b++) { const x = cx + (rnd() - 0.5) * 9, z = cz + (rnd() - 0.5) * 9; P.push(MX(x, groundH(x, z) + 0.7, z, rnd() * 6, 1));
          CL.push(lin(wrap ? c.setRGB(0.92, 0.93, 0.9).clone() : c.setHSL(0.11 + rnd() * 0.02, 0.5, autumn ? 0.42 : 0.5).clone())); } n++; }
      const m = inst(baleG, lam(0xffffff), P, CL); if (m) m.castShadow = true; }
  }

  // ---------- Kurventafeln an den Kehren (Außenseite) ----------
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = futur ? '#f2f6f8' : '#ffffff'; g.fillRect(0, 0, 256, 128); g.fillStyle = futur ? '#1ec8dc' : '#d8202a';
    for (let k = 0; k < 3; k++) { const x0 = 30 + k * 72; g.beginPath(); g.moveTo(x0, 14); g.lineTo(x0 + 36, 14); g.lineTo(x0 + 76, 64); g.lineTo(x0 + 36, 114); g.lineTo(x0, 114); g.lineTo(x0 + 40, 64); g.closePath(); g.fill(); }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const boardM = new T.MeshLambertMaterial({ map: tex }), backM = lam(0x5a5e62), poleM = lam(0x9aa0a6);
    const [h0, h1] = hair;
    for (let i = h0; i < h1; i++) { if (!(KS[i] > 0.02) || KS[i - 1] > 0.02) continue; // Beginn einer Kehre
      const j = Math.min(N - 1, i + 6), turn = (TAN[j].x - TAN[i].x) * LEFT[i].x + (TAN[j].z - TAN[i].z) * LEFT[i].z, s = turn > 0 ? -1 : 1;
      for (let k = 0; k < 4; k++) { const ii = (i + 2 + k * 3) % N, [x, z] = side(ii, s * (ROAD + 2.2)), y = groundH(x, z), yaw = Math.atan2(TAN[ii].x, TAN[ii].z) + Math.PI;
        // Pfeile zeigen zur Innenseite der Kurve (rechts aus Fahrersicht = (-tz, tx))
        const inX = -s * LEFT[ii].x, inZ = -s * LEFT[ii].z, flip = inX * -TAN[ii].z + inZ * TAN[ii].x > 0 ? 1 : -1, g2 = new T.Group(); g2.position.set(x, y, z); g2.rotation.y = yaw; group.add(g2);
        const bd = new T.Mesh(new T.PlaneGeometry(1.6, 0.8), boardM); bd.position.set(0, 1.35, 0.04); bd.scale.x = flip; g2.add(bd);
        const bk = new T.Mesh(new T.BoxGeometry(1.64, 0.84, 0.05), backM); bk.position.set(0, 1.35, 0); g2.add(bk);
        [-0.6, 0.6].forEach(px => { const p = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.0, 8), poleM); p.position.set(px, 0.5, -0.04); g2.add(p); }); } }
  }
}

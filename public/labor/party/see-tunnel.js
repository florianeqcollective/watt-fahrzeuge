// Schwanensee: Tunnel durch einen echten Berg (Kevin, 09.12.2026: „der tunnel sieht total komisch aus. bau ihn durch einen berg“).
// Der Berg ist eine Erhebung des Geländes über der Tunnelachse (Höhe bis rund 40 m, weiche Flanken, Fels an steilen Stellen).
// Er geht in groundMod ein (Bäume, Häuser und Schloss stehen richtig darauf) und wird als eigenes feines Netz (2-m-Raster) gezeichnet,
// weil das allgemeine Gelände (7-m-Raster) die Tunnelöffnung nicht sauber freilassen kann; darunter wird das allgemeine Gelände abgesenkt.
// Innen: gewölbte Röhre aus Beton mit Gehwegen, Lichtbändern und Deckenleuchten; außen: Portale mit Gewölbering, Namensschild und Stützmauern.
import { lam, vnoise, sstep } from './rural-kit.js';

const T = THREE;

export function makeTunnelMountain(o) {
  const { env, K, lakeIn, a, b: b0, futur, winter } = o;
  const { PTS, TAN, LEFT, HS, N, DS, ROAD, group, dist2Track } = env;
  const b = b0 >= a ? b0 : b0 + N, mid = (a + b) / 2, Lh = (b - a) * DS / 2;
  const W = ROAD + 0.9, WALL = 2.6, RV = 5.0, TOP = WALL + RV; // Röhre: senkrechte Wände bis 2,6 m, darüber Ellipsenbogen bis 7,6 m
  const HW = TOP + 5.2, HPK = 40, WS = Lh / 1.14; // Portalhöhe; Berg: Gipfel 40 m über der Straße, am Portal rund 11 m
  // Tunnelachse mit Verlängerung (Zufahrten): Punkte mit Bogenlänge s (0 = Tunnelmitte)
  const EX = []; for (let k = a - 90; k <= b + 90; k++) { const i = K.wrap(k); EX.push({ x: PTS[i].x, z: PTS[i].z, tx: TAN[i].x, tz: TAN[i].z, lx: LEFT[i].x, lz: LEFT[i].z, s: (k - mid) * DS }); }
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; EX.forEach(p => { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); });
  const MAR = 150; bx0 -= MAR; bx1 += MAR; bz0 -= MAR; bz1 += MAR;
  const local = (x, z) => { let m = 1e18, best = null; for (const p of EX) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; best = p; } }
    const dx = x - best.x, dz = z - best.z; return { s: best.s + dx * best.tx + dz * best.tz, q: Math.abs(dx * best.lx + dz * best.lz), d: Math.sqrt(m) }; };
  // Berghöhe über dem normalen Gelände (0 außerhalb)
  function M(x, z) {
    if (x < bx0 || x > bx1 || z < bz0 || z > bz1) return 0;
    const L = local(x, z), as = Math.abs(L.s);
    const wq = 58 * (1 + 0.25 * vnoise(x * 0.011 + 3, z * 0.011 - 7));
    let h = HPK * Math.exp(-((L.s / WS) ** 2)) * Math.exp(-((L.q / wq) ** 2));
    // weiche Formen: großes, mittleres und feines Rauschen; nahe den Portalen ruhiger, damit der Hang nicht über das Portal ragt
    const n = vnoise(x * 0.03, z * 0.03) * 0.6 + vnoise(x * 0.08 + 11, z * 0.08) * 0.3 + vnoise(x * 0.19, z * 0.19 + 5) * 0.1;
    const calm = Math.max(sstep(ROAD + 6, ROAD + 24, L.q), sstep(Lh - 6, Lh - 24, as));
    h *= 1 + 0.35 * n * calm; h += 3.5 * n * sstep(10, 30, h) * calm;
    // über der Röhre immer genug Fels
    const inTun = as < Lh && L.q <= dist2Track(x, z) + 0.5;
    if (inTun) h = Math.max(h, (TOP + 3) * sstep(ROAD + 12, ROAD + 4, L.q));
    else { // Einschnitt für alle Straßen außerhalb des Tunnels: direkt am Portal steil (Stützmauer davor), weiter draußen breiter
      const d = dist2Track(x, z), wide = Math.max(0, as - Lh) * 0.8; h *= sstep(ROAD + 2.4, ROAD + 3.2 + wide, d); }
    h *= sstep(-2, -25, lakeIn(x, z));
    return h > 0.01 ? h : 0;
  }

  // ---------- Texturen ----------
  const texL = (f, rep) => { const t = new T.TextureLoader().load(new URL('./modelle/' + f, import.meta.url).href); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep, rep); return t; };
  const rockTex = texL('fels.jpg'), betonTex = texL('beton.jpg'); betonTex.encoding = T.sRGBEncoding;
  const betonFace = texL('beton.jpg', 0.25); betonFace.encoding = T.sRGBEncoding; // eigene Instanz (ein Klon vor dem Laden bliebe schwarz)

  // ---------- Bergnetz ----------
  function buildMountain(groundH, groundColor, groundTex) {
    const st = 2, nx = Math.ceil((bx1 - bx0) / st), nz = Math.ceil((bz1 - bz0) / st), cnt = (nx + 1) * (nz + 1);
    const pos = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), col = new Float32Array(cnt * 3), rk = new Float32Array(cnt), mv = new Float32Array(cnt), sv = new Float32Array(cnt), qv = new Float32Array(cnt);
    const c = new T.Color();
    for (let j = 0, v = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, v++) {
      const x = bx0 + i * st, z = bz0 + j * st, m = M(x, z), y = groundH(x, z) - (m > 0.05 ? 0 : 0.3);
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; uv[v * 2] = (x - 60) / 1800 + 0.5; uv[v * 2 + 1] = 0.5 - (z + 40) / 1800;
      mv[v] = m; const L = local(x, z); sv[v] = Math.abs(L.s); qv[v] = L.q;
      groundColor(x, z, y, c); col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; }
    const idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v0 = j * (nx + 1) + i, v1 = v0 + 1, v2 = v0 + nx + 1, v3 = v2 + 1;
      [[v0, v2, v1], [v1, v2, v3]].forEach(([p, q, r]) => {
        if (mv[p] <= 0.05 && mv[q] <= 0.05 && mv[r] <= 0.05) return; // dort zeigt das normale Gelände
        // Zufahrt vor den Portalen frei lassen (sonst läge die Bergflanke vor der Öffnung)
        const sc = (sv[p] + sv[q] + sv[r]) / 3, qc = (qv[p] + qv[q] + qv[r]) / 3; if (qc < ROAD + 2.2 && sc > Lh - 2.5) return;
        idx.push(p, q, r); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // Fels an steilen und hohen Stellen (Weltkoordinaten-Projektion der Fels-Textur), dazwischen Wiese wie ringsum
    const nrm = g.attributes.normal;
    for (let v = 0; v < cnt; v++) { const m = mv[v], ny = nrm.getY(v), x = pos[v * 3], z = pos[v * 3 + 2];
      let r = sstep(0.18, 0.42, 1 - ny) * sstep(0.3, 2.5, m) + sstep(20, 38, m) * (0.45 + 0.4 * vnoise(x * 0.07, z * 0.07));
      r = Math.min(1, r) * (winter ? 0.55 : 1); rk[v] = r;
      const rc = winter ? [1.9, 1.92, 2.0] : [1.05, 1.03, 1.0];
      for (let k = 0; k < 3; k++) col[v * 3 + k] = col[v * 3 + k] * (1 - r) + rc[k] * r; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('rk', new T.BufferAttribute(rk, 1));
    const mat = new T.MeshLambertMaterial({ map: groundTex || null, vertexColors: true });
    mat.onBeforeCompile = sh => {
      sh.uniforms.rockMap = { value: rockTex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rk; varying float vRk; varying vec3 vWp; varying vec3 vWn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = rk; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rockMap; varying float vRk; varying vec3 vWp; varying vec3 vWn;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        if (vRk > 0.003) {
          vec3 bw = pow(abs(normalize(vWn)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec3 r1 = texture2D(rockMap, vWp.zy * 0.06).rgb * bw.x + texture2D(rockMap, vWp.xz * 0.06).rgb * bw.y + texture2D(rockMap, vWp.xy * 0.06).rgb * bw.z;
          vec3 r2 = texture2D(rockMap, vWp.xz * 0.013 + 0.37).rgb;
          vec3 rc = pow(r1 * 0.75 + r2 * 0.25, vec3(2.4)) * 0.48;
          diffuseColor.rgb = mix(diffuseColor.rgb, rc, vRk);
        }`);
    };
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  }

  // allgemeines Gelände unter dem Berg absenken, damit es nirgends durch das feine Bergnetz oder in die Röhre ragt
  function sinkGround() {
    const gm = group.children.find(c => c.isMesh && c.geometry && c.geometry.type === 'PlaneGeometry' && c.material && c.material.vertexColors);
    if (!gm) return; const pa = gm.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), m = M(x, z); if (m > 0.1) pa.setY(i, pa.getY(i) - sstep(0.1, 2.0, m) * (m + 1.0)); }
    pa.needsUpdate = true; gm.geometry.computeVertexNormals();
  }

  // ---------- Röhre und Ausstattung: Flächen entlang der Strecke aus einem Querschnitt (u seitlich, v Höhe) ----------
  function loft(prof, k0, k1, mat, vScale, inward) {
    const pos = [], uv = [], idx = [], nrm = [], np = prof.length; let acc = [0]; for (let j = 1; j < np; j++) acc.push(acc[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    let row = 0;
    for (let k = k0; k <= k1; k++, row++) { const i = K.wrap(k), p = PTS[i], l = LEFT[i], y0 = HS[i];
      for (let j = 0; j < np; j++) { const [u, v] = prof[j]; pos.push(p.x + l.x * u, y0 + v, p.z + l.z * u); uv.push(acc[j] / (vScale || 4), k * DS / (vScale || 4));
        if (inward) { const nu = -u / W, nv = -(v - WALL) / RV * (v > WALL ? 1 : 0), ln = Math.hypot(nu, nv) || 1; nrm.push(l.x * nu / ln, nv / ln, l.z * nu / ln); } }
      if (k < k1) for (let j = 0; j < np - 1; j++) { const A = row * np + j, B = A + np; idx.push(A, B, A + 1, A + 1, B, B + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    if (inward) g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); else g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.frustumCulled = false; group.add(m); return m;
  }
  const tubeProfile = () => { const P = [[W, -0.3], [W, WALL]]; for (let j = 1; j < 24; j++) { const t = j / 24 * Math.PI; P.push([W * Math.cos(t), WALL + RV * Math.sin(t)]); } P.push([-W, WALL], [-W, -0.3]); return P; };

  function buildTube() {
    const tubeM = new T.MeshLambertMaterial({ color: 0x202020, map: betonTex, emissive: futur ? 0x9aa4a8 : 0x9c9890, emissiveMap: betonTex, side: T.DoubleSide }); // gleichmäßig ausgeleuchtet statt Sonnenlicht
    loft(tubeProfile(), a, b, tubeM, 4, true);
    // Gehwege mit Bordstein, dunkler Sockel
    const curbM = lam(0xb4b2aa), baseM = lam(0x4a4c50, { side: T.DoubleSide });
    [1, -1].forEach(s => { loft([[s * ROAD, -0.05], [s * ROAD, 0.22], [s * (W - 0.02), 0.22]], a, b, curbM);
      loft([[s * (W - 0.03), 0.22], [s * (W - 0.03), 1.25]], a, b, baseM); });
    // Lichtbänder an beiden Wänden und in der Decke (futuristisch kühl, sonst warm), Leuchten unter der Decke
    const ledM = new T.MeshBasicMaterial({ color: futur ? 0x7af6ff : 0xffd9a0, side: T.DoubleSide });
    [1, -1].forEach(s => loft([[s * (W - 0.04), 2.05], [s * (W - 0.04), 2.2]], a, b, ledM));
    const lampG = new T.BoxGeometry(1.8, 0.14, 0.55), lampM = new T.MeshBasicMaterial({ color: futur ? 0xeefcff : 0xfff0d0 }), housing = new T.BoxGeometry(2.0, 0.22, 0.7), housM = lam(0x6a6c70);
    for (let k = a + 2; k <= b - 2; k += 5) { const i = K.wrap(k), yaw = Math.atan2(TAN[i].x, TAN[i].z);
      [-2.6, 2.6].forEach(u => { const v = WALL + RV * Math.sqrt(Math.max(0, 1 - (u / W) ** 2)) - 0.25, x = PTS[i].x + LEFT[i].x * u, z = PTS[i].z + LEFT[i].z * u;
        const h = new T.Mesh(housing, housM); h.position.set(x, HS[i] + v + 0.05, z); h.rotation.y = yaw; group.add(h);
        const l = new T.Mesh(lampG, lampM); l.position.set(x, HS[i] + v - 0.06, z); l.rotation.y = yaw; group.add(l); }); }
    // Dämmerung auf der Fahrbahn im Tunnel (die Sonne hat hier keinen Schatten)
    const dimM = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    loft([[-ROAD, 0.03], [ROAD, 0.03]], a + 1, b - 1, dimM);
  }

  // ---------- Portale ----------
  function nameplate() { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = futur ? '#f4f8fa' : '#2a4a8a'; g.fillRect(0, 0, 512, 96); g.strokeStyle = futur ? '#3ad8e8' : '#f0f0f0'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 84);
    g.fillStyle = futur ? '#14303a' : '#ffffff'; g.font = 'bold 36px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SCHWANENTUNNEL  ' + Math.round(Lh * 2) + ' m', 256, 50);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function buildPortals() {
    const faceM = new T.MeshLambertMaterial({ color: futur ? 0xeef2f4 : 0xc8c2b6, map: betonFace });
    const ringM = new T.MeshLambertMaterial({ color: futur ? 0xffffff : 0x9a948a, map: betonFace });
    const ledM = new T.MeshBasicMaterial({ color: 0x7af6ff }), plateM = new T.MeshBasicMaterial({ map: nameplate() });
    const outline = (w, rv, y0, Cls) => { const p = new (Cls || T.Path)(); p.moveTo(w, y0); p.lineTo(w, WALL); p.absellipse(0, WALL, w, rv, 0, Math.PI, false); p.lineTo(-w, y0); p.lineTo(w, y0); return p; };
    const BW = ROAD + 10, TW = ROAD + 7.5, DEP = 2.6;
    [[a, -1], [b, 1]].forEach(([k, dir]) => { const i = K.wrap(k), g = new T.Group(); g.position.set(PTS[i].x, HS[i], PTS[i].z); g.rotation.y = Math.atan2(TAN[i].x * dir, TAN[i].z * dir); group.add(g);
      // Stirnwand: Trapez mit Bogenöffnung, Kanten abgerundet
      const sh = new T.Shape(); sh.moveTo(-BW, -1.2); sh.lineTo(-W, -1.2); sh.lineTo(-W, WALL); sh.absellipse(0, WALL, W, RV, Math.PI, 0, true); sh.lineTo(W, -1.2); sh.lineTo(BW, -1.2); sh.lineTo(TW, HW); sh.lineTo(-TW, HW); // Trapez mit Bogenöffnung als ein Umriss (ein Loch wurde nicht zuverlässig ausgeschnitten)
      const face = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: DEP, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 3, curveSegments: 40 }), faceM);
      face.position.z = -DEP + 0.1; face.castShadow = true; g.add(face);
      // Gewölbering, der etwas vorsteht
      const rs = outline(W + 1.1, RV + 1.1, -0.9, T.Shape); rs.holes.push(outline(W, RV, -0.6));
      const ring = new T.Mesh(new T.ExtrudeGeometry(rs, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 40 }), ringM); ring.position.z = 0.15; g.add(ring);
      // Gesims oben
      const cor = new T.Mesh(new T.BoxGeometry(2 * TW + 1.2, 0.55, DEP + 0.9), ringM); cor.position.set(0, HW + 0.2, -DEP / 2 + 0.3); g.add(cor);
      // Namensschild über dem Bogen
      const pl = new T.Mesh(new T.PlaneGeometry(7.2, 1.35), plateM); pl.position.set(0, TOP + 2.2, 0.36); g.add(pl);
      if (futur) { const pts = []; for (let j = 0; j <= 64; j++) { const t = j / 64 * Math.PI; pts.push(new T.Vector3((W + 0.55) * Math.cos(t), WALL + (RV + 0.55) * Math.sin(t), 0.78)); }
        pts.unshift(new T.Vector3(W + 0.55, 0, 0.78)); pts.push(new T.Vector3(-(W + 0.55), 0, 0.78));
        g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, 0.09, 8, false), ledM)); }
      // Stützmauern entlang des Einschnitts, Höhe folgt dem Hang dahinter
      [1, -1].forEach(s => { const pos = [], idx = []; let n = 0;
        for (let j = 0; j <= 14; j++) { const kk = K.wrap(k + dir * j), p = PTS[kk], l = LEFT[kk], u = s * (ROAD + 2.4);
          const hx = p.x + l.x * (u + s * 1.0), hz = p.z + l.z * (u + s * 1.0), top = Math.min(HW, M(hx, hz) + 0.5); if (top < 0.6 && j > 0) break;
          const x = p.x + l.x * u, z = p.z + l.z * u, x2 = p.x + l.x * (u + s * 0.6), z2 = p.z + l.z * (u + s * 0.6);
          pos.push(x, HS[kk] - 0.5, z, x, HS[kk] + top, z, x2, HS[kk] + top, z2); n++; }
        for (let j = 0; j < n - 1; j++) { const A = j * 3, B = A + 3; idx.push(A, B, A + 1, A + 1, B, B + 1, A + 1, B + 1, A + 2, A + 2, B + 1, B + 2); }
        if (n > 1) { const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); wg.setIndex(idx); wg.computeVertexNormals();
          const uvs = []; for (let j = 0; j < n; j++) uvs.push(j * DS / 4, -0.1, j * DS / 4, 1.5, j * DS / 4, 1.65); wg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
          const wm = new T.Mesh(wg, new T.MeshLambertMaterial({ color: futur ? 0xe4e8ea : 0xb8b2a6, map: betonTex, side: T.DoubleSide })); wm.frustumCulled = false; group.add(wm); } });
    });
  }

  return {
    M, Lh,
    build(groundH, groundColor, groundTex) { buildMountain(groundH, groundColor, groundTex); sinkGround(); buildTube(); buildPortals(); },
  };
}

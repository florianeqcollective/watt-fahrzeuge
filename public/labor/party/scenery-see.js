// Seeufer im Morgennebel, zweite Fassung (Kevin, 08.12.2026: „strecken sind sau langweilig und auch die grafik ist einfach mies“).
// Verlauf: Start im Dorf, Holzbrücke über die Bucht, Kehren hinauf zur Landzunge, Felsentunnel, Abfahrt ans Nordufer mit der Ruhezone (calm.js).
// Grafik nach dem Vorbild der Weltreise: beleuchtetes Gelände mit Farbflächen, Laubbäume aus Blattkarten, Fichten mit Nadeletagen, Grasbüschel,
// Häuser mit Fensterläden, Dachüberstand und Schornstein, Leitpfosten, Bootssteg, Schwäne. Alles fest platziert, fester Zufall.
import { toon, glowTex } from './vehicles.js';
import { waterPlane } from './scenery.js';
import { makeKit, hillHeights, lam, vnoise, sstep } from './rural-kit.js';
import { loadModels, modelGroup, modelInstances, glowMaterials } from './modelle.js';
import { currentVariant } from './see-varianten.js';
import { makeLakeWater } from './see-wasser.js';
import { makeGrass } from './see-gras.js';
import { solarpunkDecor } from './see-solarpunk.js';
import { makeTunnelMountain } from './see-tunnel.js';
import { seeDetails } from './see-details.js';
const MODEL_URL = new URL('./modelle/schwanensee.glb', import.meta.url).href;
const T = THREE;

// Höhenprofil: am Wasser flach, Hügel der Landzunge, Steigung bis 5 %
export const lakeHeights = hillHeights;

export function lakeScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def, KS } = env;
  const S = def.scale, M = def.marks;
  const LK = def.lakes.map(([cx, cz, rx, rz]) => [cx * S, cz * S, rx * S, rz * S]);
  const WATER = -1.1, BED = -5;
  // Seetiefe: >0 im Wasser (Meter bis zum Ufer, angenähert)
  const lakeIn = (x, z) => { let d = -1e9; for (const [cx, cz, rx, rz] of LK) { const q = Math.hypot((x - cx) / rx, (z - cz) / rz); d = Math.max(d, (1 - q) * Math.min(rx, rz)); } return d; };
  const [hx, hz, hw, hh] = def.hill; const HX = hx * S, HZ = hz * S, HW = hw * S;
  const inRange = (i, a, b) => (a <= b ? i >= a && i <= b : i >= a || i <= b);
  // Gelände: Seebecken, Hügel hinter der Landzunge, sanfte Wellen draußen
  const groundMod = (x, z, h) => {
    const d = dist2Track(x, z), w = lakeIn(x, z);
    if (w > 0) return Math.min(h, -0.3 + (BED + 0.3) * sstep(0, 22, w));
    const far = sstep(ROAD + 10, ROAD + 90, d), hd2 = ((x - HX) ** 2 + (z - HZ) ** 2) / (HW * HW * 2.2);
    let up = 30 * Math.exp(-hd2 / 2) * sstep(ROAD + 6, ROAD + 60, d) + 7 * (vnoise(x, z) + 0.4) * far;
    up *= sstep(-2, -40, w); // zum Ufer hin flach
    return h + Math.max(0, up) + TUN.M(x, z); // Berg über dem Tunnel
  };
  // Farben des Geländes: Wiesen in mehreren Grüntönen, Kiesstrand am Wasser, Felsflecken am Hang, dunkler unter Wald
  const tmp = new T.Color(), VAR = currentVariant(), GT = VAR.ground;
  const groundColor = (x, z, y, c) => {
    if (GT.snow) { const w = lakeIn(x, z), n = vnoise(x * 1.3, z * 1.3), m = vnoise(x * 0.4 + 20, z * 0.4); c.setRGB(0.9 + 0.06 * n, 0.92 + 0.05 * n, 0.98 + 0.02 * m); if (w > -6) c.lerp(tmp.setRGB(0.72, 0.76, 0.84), sstep(-6, -0.5, w)); if (y > 14) c.lerp(tmp.setRGB(0.62, 0.62, 0.66), sstep(14, 32, y) * Math.max(0, n) * 0.6); return; }
    const w = lakeIn(x, z), n = vnoise(x * 1.7, z * 1.7), m = vnoise(x * 0.5 + 40, z * 0.5);
    c.setRGB(0.36 + 0.08 * n, 0.5 + 0.1 * n + 0.04 * m, 0.27 + 0.05 * m);
    if (m > 0.35) c.lerp(tmp.setRGB(0.56, 0.58, 0.34), (m - 0.35) * 1.4); // trockene Wiese
    if (w > -10) c.lerp(tmp.setRGB(0.78, 0.74, 0.62), sstep(-10, -1, w)); // Kiesstrand
    if (y > 12) c.lerp(tmp.setRGB(0.6, 0.6, 0.56), sstep(12, 30, y) * (0.5 + 0.5 * n)); // Fels am Hügel
    if (VAR.leaf.autumn && w < -3) { const q = vnoise(x * 2.3 + 7, z * 2.1 - 3); if (q > 0.2) c.lerp(tmp.setRGB(0.5, 0.38, 0.2), Math.min(0.42, (q - 0.2) * 1.4)); } // Falllaub
    c.r *= GT.tint[0]; c.g *= GT.tint[1]; c.b *= GT.tint[2];
    if (groundTex) c.multiplyScalar(1.85); // mit der Foto-Grastextur multipliziert: aufhellen, sonst zu dunkel
  };
  // Fahrbahn aus Foto-Asphalt (Poly Haven, CC0) mit Randlinien, gestrichelter Mittellinie und dunkleren Fahrspuren; eine Kachel = 16 m Strecke
  const roadMap = (() => { try { const c = document.createElement('canvas'); c.width = 512; c.height = 682; const g = c.getContext('2d'); g.fillStyle = '#5a5a5c'; g.fillRect(0, 0, 512, 682);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.encoding = T.sRGBEncoding;
    const img = new Image(); img.onload = () => { const tw = 512 / 3, th = 682 / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) g.drawImage(img, x * tw, y * th, tw, th);
      g.fillStyle = 'rgba(0,0,0,0.16)'; [[0.22, 0.12], [0.66, 0.12]].forEach(([u, w]) => g.fillRect(u * 512, 0, w * 512, 682));
      g.fillStyle = VAR.winter ? 'rgba(40,46,60,0.25)' : 'rgba(30,30,32,0.18)'; g.fillRect(0, 0, 512, 682);
      g.fillStyle = VAR.winter ? 'rgba(235,238,245,0.75)' : 'rgba(240,238,228,0.92)'; g.fillRect(14, 0, 7, 682); g.fillRect(512 - 21, 0, 7, 682); g.fillRect(253, 0, 6, 682 * 0.34);
      t.needsUpdate = true; };
    img.src = new URL(VAR.winter ? './modelle/asphalt-schnee.jpg' : './modelle/asphalt.jpg', import.meta.url).href; return t; } catch (e) { return null; } })();
  // Foto-Gras (Poly Haven, CC0) statt der gemalten Bodentextur; eine Kachel etwa 10 m
  const groundTex = GT.snow ? null : (() => { try { const t = new T.TextureLoader().load(new URL('./modelle/gras.jpg', import.meta.url).href); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(180, 180); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; } catch (e) { return null; } })();

  let sky, water, sunG, ctxRef = null, age = 0, isNight = false, calmK = 0, calmT = 0;
  const mists = [], swans = [], boats = [], rays = []; let wind = null;
  // Blender-Modelle (modelle/schwanensee.glb): Plätze werden beim Bau festgelegt, gesetzt wird, sobald die Datei geladen ist
  const oldPortals = [], fams = [], PL = { boathouse: null, moored: [], willow: [], lilies: [], lamps: [], rocks: [], castle: null, island: null };
  let famMesh = null, lampGlow = null, lampPools = null, glowMats = [], MD = null; const oldMts = [], mtMats = [], oldTrees = [], TR = { leaf: [], spruce: [] };
  const glowLevel = n => { glowMats.forEach(m => { m.emissiveIntensity = /Fenster/.test(m.name) ? (n ? 1.5 : 0) : n ? 2.2 : 0.6; }); }; // Fensterlicht nur nachts
  const tmpV = new T.Vector3(); let skyU = null;
  const DAY = VAR.day, NIGHT = VAR.nightL; let wat = null, grass = null, fxPts = [], moon = null, houseSpots = [], leafMats = [], winMats = [];
  const nm = n => (VAR.set === 'classic' && MD && MD['c_' + n] && MD['c_' + n].length ? 'c_' + n : n); // klassisches oder futuristisches Modellset
  const C = makeKit(env, { seed: 77, blocked: (x, z) => lakeIn(x, z) > -2 }), { K, rnd, B, X, G, near, side, M4, inst, free, take, house, church, sign, bench } = C;
  const iBay0 = near(M.bay0), iBay1 = near(M.bay1), iT0 = near(M.tun0), iT1 = near(M.tun1), iC0 = near(M.calm0), iC1 = near(M.calm1);
  const TUN = makeTunnelMountain({ env, K, lakeIn, a: iT0, b: iT1, futur: VAR.set === 'futur', winter: !!VAR.winter });
  const lakeSide = i => (lakeIn(...side(i, ROAD + 30)) > lakeIn(...side(i, -(ROAD + 30))) ? 1 : -1);

  function build(groundH) {
    sky = K.skyDome([[0, '#6a98cc'], [0.3, '#a8c0d8'], [0.44, '#f1d6be'], [0.49, '#ffe6c8'], [0.52, '#c8c4b4'], [1, '#6a7a6a']], [[0, '#050a20'], [0.4, '#1a2850'], [0.5, '#3a4a70'], [0.52, '#1a2030'], [1, '#0a0e18']]);
    sky.mesh.visible = false; // die Himmelskuppel aus himmel.js (Verlauf, Sonne, Wolken) übernimmt; die alte Kuppel hat sie verdeckt
    sunG = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffd0a0, fog: false, depthWrite: false, blending: T.AdditiveBlending })); sunG.scale.set(620, 620, 1); sunG.position.set(B.cx + 1700, 120, B.cz - 1500); group.add(sunG);
    // Boden außerhalb, Berge im Dunst (mehrere Reihen, die hinteren blasser), Schneekappen
    { const g0 = env.ground, E = 6000, fm = lam(0x6a8a50); [[g0.x0 - E, g0.z0 - E, g0.x1 + E, g0.z0], [g0.x0 - E, g0.z1, g0.x1 + E, g0.z1 + E], [g0.x0 - E, g0.z0, g0.x0, g0.z1], [g0.x1, g0.z0, g0.x1 + E, g0.z1]].forEach(([a, b, c, d]) => { const f = new T.Mesh(new T.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), fm); f.position.set((a + c) / 2, 6, (b + d) / 2); group.add(f); }); }
    [[2200, 0x8e9cb4, 1], [3000, 0xa8b4c8, 1.4]].forEach(([R, col, sc], row) => { const mtM = lam(col, { fog: false }), snowM = lam(0xf4f6fa, { fog: false });
      for (let k = 0; k < 16; k++) { const a = -2.9 + k * 0.2 + rnd() * 0.08 + row * 0.1, r = R + rnd() * 400, h = (300 + rnd() * 380) * sc, w = (280 + rnd() * 240) * sc, x = B.cx + Math.cos(a) * r, z = B.cz + Math.sin(a) * r;
        const geo = new T.ConeGeometry(w, h, 9, 3); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < h / 2 - 1) { const f = 1 + (rnd() - 0.5) * 0.22; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } } geo.computeVertexNormals();
        const m = new T.Mesh(geo, mtM); m.position.set(x, h / 2 - 30, z); group.add(m); oldMts.push(m);
        const s = new T.Mesh(new T.ConeGeometry(w * 0.27, h * 0.27, 9), snowM); s.position.set(x, h - 30 - h * 0.135 + 1, z); group.add(s); oldMts.push(s); } });
    // Wasser
    // Wasser: eigener Shader mit Himmelsspiegelung, Wellen und Glitzern (see-wasser.js); Tiefe aus der Seeform
    { const E = 350; wat = makeLakeWater(B.bx0 - E, B.bz0 - E, B.bx1 + E, B.bz1 + E, WATER, (x, z) => lakeIn(x, z) + 0.6, VAR.water); group.add(wat.mesh); water = wat.mesh; if (VAR.winter) wat.colors({ ice: 6.5 }); }
    if (VAR.set === 'futur') futurDecor(groundH);
    // ---------- Leitpfosten ----------
    { const postG = new T.BoxGeometry(0.12, 1.0, 0.12).translate(0, 0.5, 0), bandG = new T.BoxGeometry(0.13, 0.2, 0.13).translate(0, 0.82, 0), refG = new T.BoxGeometry(0.135, 0.08, 0.06).translate(0, 0.82, 0); const P = [];
      for (let i = 0; i < N; i += Math.round(50 / DS)) if (!inRange(i, iT0, iT1) && !inRange(i, iBay0, iBay1)) [1, -1].forEach(s => { const [x, z] = side(i, s * (ROAD + 1.6)); P.push(M4(x, HS[i] - 0.1, z, Math.atan2(TAN[i].x, TAN[i].z))); });
      inst(postG, lam(0xf4f4f0), P); inst(bandG, new T.MeshBasicMaterial({ color: 0x161616 }), P); inst(refG, new T.MeshBasicMaterial({ color: 0xff9a1f }), P); }
    // ---------- Dorf am Start: Häuser dicht an der Straße, Kirche mit Zwiebelturm, Brunnen, Blumenkästen ----------
    const wallCols = [0xf4ecdc, 0xf6e8c8, 0xeadfd2, 0xf2e2d0, 0xe4e8dc], roofCols = [0x9a3e2a, 0x7a2e22, 0x8a4a32, 0x5a4a44];
    const villageI = []; for (let i = 0; i < N; i++) if (i < N * 0.07 || i > N * 0.965) villageI.push(i);
    for (const i of villageI) { if (i % 4) continue; [1, -1].forEach(s => { if (rnd() < 0.18) return; const o = s * (ROAD + 7 + rnd() * 3), [x, z] = side(i, o), w = 7 + rnd() * 3, d = 9 + rnd() * 4, r = Math.max(w, d) * 0.6; if (!free(x, z, r, 3)) return; take(x, z, r);
      // Platz merken: gesetzt werden Chalets bzw. Villen aus Blender, sobald geladen; Front zur Straße
      houseSpots.push({ x, z, y: groundH(x, z) - 0.3, yaw: Math.atan2(-LEFT[i].x * s, -LEFT[i].z * s), k: houseSpots.length, proc: [w, d, 5 + rnd() * 2.5, wallCols[Math.floor(rnd() * 5)], roofCols[Math.floor(rnd() * 4)], rnd() < 0.5, Math.atan2(TAN[i].x, TAN[i].z) + (rnd() < 0.55 ? Math.PI / 2 : 0)] }); }); }
    { const i = Math.round(N * 0.025), [x, z] = side(i, -(ROAD + 30)); if (free(x, z, 10, 4)) { take(x, z, 10); church(x, groundH(x, z) - 0.3, z, Math.atan2(TAN[i].x, TAN[i].z)); } }
    // zweite Häuserreihe im Dorf und zwei Weiler an der Landstraße (Chalets bzw. Villen aus Blender)
    { const rows = [[villageI, 24, 0.3], [villageI, 40, 0.55]], hamlets = [Math.round(N * 0.42), Math.round(N * 0.62)];
      const trySpot = (i, o) => { const s = o > 0 ? 1 : -1, [x, z] = side(i, o); if (lakeIn(x, z) > -10 || !free(x, z, 7, 4)) return; take(x, z, 7.5); houseSpots.push({ x, z, y: groundH(x, z) - 0.3, yaw: Math.atan2(-LEFT[i].x * s, -LEFT[i].z * s) + (rnd() - 0.5) * 0.4, k: houseSpots.length, proc: [8, 9, 5.5, wallCols[0], roofCols[0], false, Math.atan2(TAN[i].x, TAN[i].z)] }); };
      rows.forEach(([list, off, p]) => { for (const i of list) { if (i % 5) continue; [1, -1].forEach(s => { if (rnd() < p) return; trySpot(i, s * (ROAD + off + rnd() * 6)); }); } });
      hamlets.forEach(i0 => { for (let k = -18; k <= 18; k += 6) { const i = K.wrap(i0 + k); [1, -1].forEach(s => { if (rnd() < 0.35) return; trySpot(i, s * (ROAD + 9 + rnd() * 5)); }); } }); }
    // ---------- Holzbrücke über die Bucht ----------
    { const woodM2 = lam(0xffffff, { map: X.wood, side: T.DoubleSide }), a = iBay0 - 6, b = iBay1 + 6;
      [1, -1].forEach(s => { K.wall(s * (ROAD + 0.4), -1.4, 0.15, woodM2, a, b, 3); });
      const P = [], R = [];
      for (let i = a; i <= b; i++) { const k = K.wrap(i), yaw = Math.atan2(TAN[k].x, TAN[k].z); if ((i - a) % 2 === 0) [1, -1].forEach(s => { const [x, z] = side(k, s * (ROAD + 0.3)); P.push(M4(x, HS[k], z, yaw, 1)); }); if ((i - a) % 4 === 0) [1, -1].forEach(s => { const [x, z] = side(k, s * (ROAD - 1)); R.push(M4(x, WATER - 2, z, yaw, 1)); }); }
      inst(new T.BoxGeometry(0.18, 1.2, 0.18).translate(0, 0.6, 0), lam(0x6a4a2e), P);
      inst(new T.CylinderGeometry(0.35, 0.4, HS[iBay0] - WATER + 1.4, 8).translate(0, (HS[iBay0] - WATER + 1.4) / 2, 0), lam(0x5a4030), R);
      [1, -1].forEach(s => { K.wall(s * (ROAD + 0.3), 1.05, 1.2, lam(0x7a5636, { side: T.DoubleSide }), a, b, 3); K.wall(s * (ROAD + 0.3), 0.55, 0.65, lam(0x7a5636, { side: T.DoubleSide }), a, b, 3); }); }
    // ---------- Kehren: Trockenmauern außen ----------
    { const stone = lam(0xffffff, { map: X.rock, side: T.DoubleSide }); const a = near(M.hair0), b = near(M.hair1); for (let i = a; i < b; i++) { if (!(KS[i] > 0.01) || KS[i - 1] > 0.01) continue; let j = i; while (j < b && KS[j + 1] > 0.01) j++; [1, -1].forEach(s => K.wall(s * (ROAD + 1.3), -0.4, 0.9, stone, i - 4, j + 4, 3)); } }
    // ---------- Tunnel durch den Berg (see-tunnel.js): Bergnetz, Röhre, Portale, Stützmauern ----------
    TUN.build(groundH, groundColor, groundTex);
    // ---------- Bootshaus auf Pfählen mit Steg (Blender-Modell, Seeseite nach der Brücke), davor vertäute Ruder- und Tretboote ----------
    // Platz: die Stelle nach der Brücke, an der das Ufer am nächsten an der Straße liegt und davor tiefes Wasser ist
    { const shoreAt = (i, s) => { for (let o = ROAD + 3; o < ROAD + 30; o += 1) if (lakeIn(...side(i, s * o)) > 1) return o; return -1; };
      let i = -1, o = 0, bestD = 1e9; const i0 = K.wrap(iBay1 + Math.round(70 / DS));
      for (let k = 0; k < N; k++) { if (inRange(k, iT0, iT1) || inRange(k, iBay0 - 8, iBay1 + 8)) continue; const s = lakeSide(k), sh = shoreAt(k, s); if (sh < 0 || lakeIn(...side(k, s * (sh + 18))) < 6) continue;
        const d = Math.min(Math.abs(k - i0), N - Math.abs(k - i0)); if (d < bestD) { bestD = d; i = k; o = Math.max(ROAD + 3, sh - 2); } }
      if (i < 0) { i = i0; o = ROAD + 4; }
      const s = lakeSide(i), dx = LEFT[i].x * s, dz = LEFT[i].z * s, yaw = Math.atan2(dx, dz);
      const [x0, z0] = side(i, s * o); PL.boathouse = { x: x0, z: z0, yaw };
      // vertäut am Steg: links Ruderboote, rechts Schwanen-Tretboote (Steg reicht 16 m ins Wasser)
      for (let k = 0; k < 3; k++) { const d = 4 + k * 4; PL.moored.push({ kind: ['rowboat_red', 'rowboat_blue', 'rowboat_white'][k], x: x0 + dx * d + dz * 5.2, z: z0 + dz * d - dx * 5.2, yaw: yaw + 0.1 * k - 0.1 });
        PL.moored.push({ kind: 'pedalo', x: x0 + dx * d - dz * 5.4, z: z0 + dz * d + dx * 5.4, yaw: yaw + Math.PI * 0.5 + 0.12 * k }); } }
    for (let k = 0; k < 9; k++) { let x, z, t = 0; do { x = B.bx0 + rnd() * (B.bx1 - B.bx0); z = B.bz0 + rnd() * (B.bz1 - B.bz0); } while ((lakeIn(x, z) < (k < 4 ? 30 : 50)) && ++t < 300);
      const kind = k < 4 ? 'pedalo' : ['rowboat_red', 'sailboat', 'rowboat_blue', 'sailboat', 'rowboat_white'][k - 4];
      const b = k < 4 ? new T.Group() : boat([0xc8452a, 0xf0e8d8, 0x2a6aa0, 0xf0e8d8, 0x3a8a5a][k - 4], kind === 'sailboat'); b.position.set(x, WATER + 0.05, z); b.userData = { x, z, a: rnd() * 6, r: 10 + rnd() * 20, v: (k < 4 ? 0.01 : 0.015) + rnd() * 0.025, kind }; group.add(b); boats.push(b); }
    // ---------- Ruhezone am Nordufer: Schilder, Bänke, Schwäne, dichter Nebel ----------
    { [iC0, iC1].forEach((i, e) => { const s = -lakeSide(i), [x, z] = side(i, s * (ROAD + 3)); sign(x, groundH(x, z), z, Math.atan2(TAN[i].x, TAN[i].z) + (s > 0 ? Math.PI / 2 : -Math.PI / 2), e ? 'Ende der Ruhezone' : 'Ruhezone', e ? 'Rückenwind, wenn du ruhig warst' : 'Gleichmäßig fahren · 45 bis 85 % FTP'); });
      const a = iC0, b = iC1 > iC0 ? iC1 : iC1 + N;
      for (let i = a + 10; i < b; i += Math.round(90 / DS)) { const k = K.wrap(i), s = lakeSide(k), [x, z] = side(k, s * (ROAD + 4)); bench(x, groundH(x, z), z, Math.atan2(TAN[k].x, TAN[k].z) + (s > 0 ? -Math.PI / 2 : Math.PI / 2)); }
      for (let k = 0; k < 9; k++) { const i = K.wrap(a + Math.round((b - a) * rnd())), s = lakeSide(i), [x, z] = side(i, s * (ROAD + 26 + rnd() * 40)); if (lakeIn(x, z) < 3) continue; const sw = swan(); sw.position.set(x, WATER, z); sw.rotation.y = rnd() * 6; Object.assign(sw.userData, { x, z, y0: WATER, a: rnd() * 6, fly: 0, vx: (rnd() - 0.5) * 4, vz: (rnd() - 0.5) * 4 }); group.add(sw); swans.push(sw); }
      for (let k = 0; k < 36; k++) { const i = K.wrap(a - 30 + Math.round((b - a + 60) * rnd())), s = rnd() < 0.7 ? lakeSide(i) : -lakeSide(i), [x, z] = side(i, s * (rnd() * 60)); const sz = 30 + rnd() * 40; const m = new T.Sprite(new T.SpriteMaterial({ map: X.mist, transparent: true, depthWrite: false, opacity: 0.55 })); m.scale.set(sz, sz * 0.3, 1);
        m.position.set(x, HS[i] + 1 + rnd() * 3, z); m.userData = { o: 0.45 + rnd() * 0.25, v: 0.6 + rnd() * 1.2, x0: x }; group.add(m); mists.push(m); }
      for (let k = 0; k < 7; k++) { const i = K.wrap(a + Math.round((b - a) * (k + 0.5) / 7)), [x, z] = side(i, lakeSide(i) * 25); const r = new T.Mesh(new T.PlaneGeometry(26, 90), new T.MeshBasicMaterial({ map: X.ray, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false, side: T.DoubleSide }));
        r.position.set(x, HS[i] + 40, z); r.rotation.set(0, rnd() * 3, -0.35); group.add(r); rays.push(r); } }
    // Nebel auch über dem übrigen See
    for (let k = 0; k < 10; k++) { let x, z, t = 0; do { x = B.bx0 + rnd() * (B.bx1 - B.bx0); z = B.bz0 + rnd() * (B.bz1 - B.bz0); } while (lakeIn(x, z) < 20 && ++t < 200); const sz = 80 + rnd() * 80; const m = new T.Sprite(new T.SpriteMaterial({ map: X.mist, transparent: true, depthWrite: false, opacity: 0.4 })); m.scale.set(sz, sz * 0.22, 1); m.position.set(x, WATER + 1.5 + rnd() * 3, z); m.userData = { o: 0.35, v: 1 + rnd(), x0: x, lake: true }; group.add(m); mists.push(m); }
    // ---------- Plätze für die Blender-Modelle (vor dem Wald, damit dort keine Bäume stehen) ----------
    { const [lcx, lcz] = LK[0];
      // Schwanenturm (Wahrzeichen, futuristisch): höchster freier Platz mit Blick über den See, 45 bis 130 m neben der Strecke
      let best = null;
      for (let x = B.bx0 - 150; x <= B.bx1 + 150; x += 12) for (let z = B.bz0 - 150; z <= B.bz1 + 150; z += 12) {
        const d = dist2Track(x, z), w = lakeIn(x, z); if (d < 45 || d > 130 || w > -22 || !free(x, z, 19, 30)) continue;
        const y = groundH(x, z), sc = y - 0.6 * Math.max(0, -w - 45); if (!best || sc > best.sc) best = { x, z, y, sc }; } // hoch, aber nah am See
      if (best) { take(best.x, best.z, 30); let y0 = 1e9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) y0 = Math.min(y0, groundH(best.x + a * 16, best.z + b * 10)); PL.castle = { x: best.x, z: best.z, y: y0 - 0.5, yaw: Math.atan2(lcx - best.x, lcz - best.z) }; }
      // Schwaneninsel mit Musikpavillon: tiefes Wasser, etwa 85 m neben der Strecke
      let isl = null;
      for (let x = B.bx0; x <= B.bx1; x += 8) for (let z = B.bz0; z <= B.bz1; z += 8) { const w = lakeIn(x, z); if (w < 40) continue; const sc = Math.abs(dist2Track(x, z) - 85); if (!isl || sc < isl.sc) isl = { x, z, sc }; }
      if (isl) { PL.island = isl;
        const hill = new T.Mesh(new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam(VAR.winter ? 0xf0f3fa : 0x6f9250)); hill.scale.set(16, 2.2, 16); hill.position.set(isl.x, WATER - 0.6, isl.z); group.add(hill);
        const beach = new T.Mesh(new T.CylinderGeometry(17.5, 19, 0.7, 28), lam(VAR.winter ? 0xdde3ec : 0xcfc3a0)); beach.position.set(isl.x, WATER - 0.2, isl.z); group.add(beach); }
      // Trauerweiden am Ufer: entlang der Strecke auf der Seeseite und rund um den See
      for (let i = 0; i < N; i += Math.max(1, Math.round(22 / DS))) { if (inRange(i, iT0, iT1)) continue; const s = lakeSide(i);
        for (let o = ROAD + 12; o < ROAD + 40; o += 2) { const [x, z] = side(i, s * o), w = lakeIn(x, z); if (w > -2) break; if (w < -10 || rnd() < 0.5) continue; if (!free(x, z, 4.5, 7)) continue; take(x, z, 5); PL.willow.push([x, z, 0.8 + rnd() * 0.45]); break; } }
      for (let k = 0; k < 4000 && PL.willow.length < 95; k++) { const x = B.bx0 - 60 + rnd() * (B.bx1 - B.bx0 + 120), z = B.bz0 - 60 + rnd() * (B.bz1 - B.bz0 + 120), w = lakeIn(x, z); if (w > -2.5 || w < -11 || !free(x, z, 4.5, 8)) continue; take(x, z, 5); PL.willow.push([x, z, 0.75 + rnd() * 0.5]); }
      // Seerosen in Gruppen im flachen Wasser, Findlinge am Ufer
      for (let k = 0; k < 20000 && PL.lilies.length < 170; k++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0), w = lakeIn(x, z); if (w < 3 || w > 32 || dist2Track(x, z) < ROAD + 5 || vnoise(x * 1.6 + 30, z * 1.6) < 0.05) continue; PL.lilies.push([x, z, rnd() * 6.3, 0.8 + rnd() * 0.7]); }
      PL.cliffs = []; for (let k = 0; k < 3000 && PL.cliffs.length < 26; k++) { const a = rnd() * 6.3, r = HW * (0.5 + rnd() * 1.4), x = HX + Math.cos(a) * r, z = HZ + Math.sin(a) * r; if (lakeIn(x, z) > -15 || !free(x, z, 7, 6)) continue; take(x, z, 7); PL.cliffs.push([x, z, rnd() * 6.3, 0.6 + rnd() * 0.7]); }
      for (let k = 0; k < 20000 && PL.rocks.length < 60; k++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0), w = lakeIn(x, z); if (w < -3 || w > 2 || dist2Track(x, z) < ROAD + 6) continue; PL.rocks.push([x, z, rnd() * 6.3, 0.6 + rnd() * 1.8]); }
      // Parklaternen: Uferpromenade (Seeseite, wo das Wasser nah ist), auf der Brücke beidseitig, im Dorf
      const village = i => i < N * 0.07 || i > N * 0.965;
      for (let i = 0; i < N; i += Math.max(1, Math.round(16 / DS))) { if (inRange(i, iT0, iT1)) continue;
        const toRoad = s => Math.atan2(-LEFT[i].x * s, -LEFT[i].z * s); // Leuchtkopf ragt über die Straße
        if (inRange(i, iBay0 - 6, iBay1 + 6)) { if (i % Math.max(1, Math.round(24 / DS)) < Math.max(1, Math.round(16 / DS))) [1, -1].forEach(s => { const [x, z] = side(i, s * (ROAD + 0.75)); PL.lamps.push([x, HS[i], z, toRoad(s)]); }); continue; }
        if (i % Math.max(1, Math.round(32 / DS)) >= Math.max(1, Math.round(16 / DS))) continue;
        if (village(i)) { [1, -1].forEach(s => { const [x, z] = side(i, s * (ROAD + 1.9)); PL.lamps.push([x, groundH(x, z) - 0.1, z, toRoad(s)]); }); continue; }
        const s = lakeSide(i), [x, z] = side(i, s * (ROAD + 2.2)); if (lakeIn(...side(i, s * (ROAD + 26))) > -4) PL.lamps.push([x, groundH(x, z) - 0.1, z, toRoad(s)]); }
      // Schwanenfamilien: zwei Altvögel und drei bis fünf Küken ziehen langsam ihre Runden in Ufernähe
      for (let k = 0; k < 6000 && fams.length < 7; k++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0), w = lakeIn(x, z), d = dist2Track(x, z);
        if (w < 22 || d < 35 || d > 120 || fams.some(f => Math.hypot(f.cx - x, f.cz - z) < 110)) continue; fams.push({ cx: x, cz: z, R: 8 + rnd() * 10, a: rnd() * 6.3, v: (rnd() < 0.5 ? 1 : -1) * (0.012 + rnd() * 0.01), kids: 3 + Math.floor(rnd() * 3) }); }
      if (isl) fams.push({ cx: isl.x, cz: isl.z, R: 26, a: 0, v: 0.016, kids: 4 }); // Familie zieht um die Pavillon-Insel
      // Laternenlicht bei Nacht: ein Punktwolken-Körper für alle Laternen
      if (PL.lamps.length) { const pos = new Float32Array(PL.lamps.length * 3); PL.lamps.forEach(([x, y, z, yaw], k) => { pos[k * 3] = x + Math.sin(yaw) * 1.25; pos[k * 3 + 1] = y + 5.0; pos[k * 3 + 2] = z + Math.cos(yaw) * 1.25; });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        lampGlow = new T.Points(g, new T.PointsMaterial({ map: glowTex, color: 0xffc890, size: 4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); lampGlow.visible = false; group.add(lampGlow);
        // Lichtkegel auf dem Boden (nur nachts): weiche helle Kreise unter den Laternenköpfen
        const pool = canv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,160,0.55)'); r.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
        const pm = new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
        lampPools = new T.InstancedMesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), pm, PL.lamps.length); lampPools.frustumCulled = false;
        PL.lamps.forEach(([x, y, z, yaw], k) => lampPools.setMatrixAt(k, M4(x + Math.sin(yaw) * 1.6, y + 0.08, z + Math.cos(yaw) * 1.6, 0, 1)));
        lampPools.visible = false; group.add(lampPools); } }
    // ---------- Wald und Bäume ----------
    const leafM = lam(0xffffff, { map: X.leaf, alphaTest: 0.45, side: T.DoubleSide }), needleM = lam(0xffffff, { map: X.needle, alphaTest: 0.45, side: T.DoubleSide }), woodM = lam(0x4e3a28), blobM = new T.MeshBasicMaterial({ map: X.blob, transparent: true, depthWrite: false });
    const LW = [], LC = [], LCol = [], SW = [], SN = [], SCol = [], BL = [];
    const FL = [], FLC = [], FS = [], FSC = []; // Fernbäume (mehr als 200 m von der Strecke)
    const addLeaf = (x, z, h, far) => { const y = groundH(x, z) - 0.1, r = rnd() * 6.3, w = h * (0.85 + rnd() * 0.3), m = M4(x, y, z, r, w, h, w);
      if (far) { FL.push(m); FLC.push(VAR.winter ? new T.Color().setHSL(0.07, 0.12, 0.32 + rnd() * 0.08) : VAR.leaf.autumn ? new T.Color().setHSL(0.04 + rnd() * 0.08, 0.7, 0.36 + rnd() * 0.1) : new T.Color().setHSL(0.24 + rnd() * 0.06, 0.4, 0.26 + rnd() * 0.08)); return; } // Fernbäume passend zur Jahreszeit
      LW.push(m); LC.push(m); LCol.push(new T.Color().setHSL(0.22 + rnd() * 0.07, 0.35 + rnd() * 0.2, 0.62 + rnd() * 0.18)); BL.push(M4(x, y + 0.05, z, 0, h * 0.75)); };
    const addSpruce = (x, z, h, far) => { const y = groundH(x, z) - 0.1, r = rnd() * 6.3, w = h * (0.7 + rnd() * 0.2), m = M4(x, y, z, r, w, h, w);
      if (far) { FS.push(m); FSC.push(VAR.winter ? new T.Color().setHSL(0.55, 0.1, 0.78 + rnd() * 0.1) : new T.Color().setHSL(0.33, 0.35, 0.16 + rnd() * 0.06)); return; }
      SW.push(m); SN.push(m); SCol.push(new T.Color().setHSL(0.3, 0.2, 0.7 + rnd() * 0.2)); BL.push(M4(x, y + 0.05, z, 0, h * 0.5)); };
    // Waldstücke: Fichtenwald am Hügel, Laubwald und Einzelbäume auf den Wiesen, dichter nahe der Straße
    for (let k = 0; k < 30000 && LW.length + SW.length + FL.length + FS.length < 6200; k++) { // dichter Wald (Schwanensee-Varianten)
      const x = B.bx0 - 480 + rnd() * (B.bx1 - B.bx0 + 960), z = B.bz0 - 480 + rnd() * (B.bz1 - B.bz0 + 960); const d = dist2Track(x, z);
      const hillD = Math.hypot(x - HX, z - HZ) / HW, forest = vnoise(x * 0.8, z * 0.8) > 0.05 || hillD < 1.4;
      if (!forest && rnd() > 0.12) continue; if (d > 180 && rnd() > 0.4) continue;
      if (lakeIn(x, z) > -35 && d < 120) continue; // Ufer frei lassen: Blick auf den See
      if (!free(x, z, 2.6, 6)) continue; take(x, z, 2.6);
      const far = d > 200; if (hillD < 1.8 && rnd() < 0.75) addSpruce(x, z, 14 + rnd() * 12, far); else addLeaf(x, z, 9 + rnd() * 9, far); }
    oldTrees.push(inst(G.wood, woodM, LW), inst(G.crown, leafM, LC, LCol), inst(G.spruceWood, woodM, SW), inst(G.spruce, needleM, SN, SCol)); TR.leaf = LW; TR.spruce = SW;
    inst(G.farLeaf, lam(0xffffff), FL, FLC); inst(G.farSpruce, lam(0xffffff), FS, FSC);
    // ---------- Grasbüschel am Straßenrand und auf den Wiesen, Schilf am Ufer ----------
    const tuftM = lam(0xffffff, { map: X.tuft, alphaTest: 0.4, side: T.DoubleSide }), TF = [];
    for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const s = rnd() < 0.5 ? 1 : -1, o = s * (ROAD + 1.4 + Math.pow(rnd(), 1.6) * 16), [x, z] = side(i, o); if (lakeIn(x, z) > -1) continue; TF.push(M4(x + TAN[i].x * rnd() * DS, groundH(x, z) - 0.05, z + TAN[i].z * rnd() * DS, rnd() * 6.3, 0.9 + rnd() * 1.1, 0.6 + rnd() * 0.9)); }
    for (let k = 0; k < 5000; k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (lakeIn(x, z) > -1 || dist2Track(x, z) < ROAD + 2) continue; TF.push(M4(x, groundH(x, z) - 0.05, z, rnd() * 6.3, 1 + rnd(), 0.7 + rnd() * 0.6)); }
    const tuftMesh = inst(G.tuft, tuftM, TF); if (tuftMesh) tuftMesh.visible = false; // die alten Büschelkarten flimmerten als helle Flecken; das echte Gras (see-gras.js) ersetzt sie
    const reedM = lam(0xffffff, { map: X.reed, alphaTest: 0.4, side: T.DoubleSide }), RD = [];
    for (let k = 0; k < 26000 && RD.length < 2600; k++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0), w = lakeIn(x, z); if (w < 0.5 || w > 9 || dist2Track(x, z) < ROAD + 3) continue; if (vnoise(x * 2, z * 2) < -0.1) continue; RD.push(M4(x, WATER - 0.2, z, rnd() * 6.3, 1.4 + rnd() * 1.4, 0.9 + rnd() * 0.7)); }
    inst(G.reed, reedM, RD);
    inst(G.blob, blobM, BL);
    C.finish();
    // Rückenwind sichtbar: goldene Blätter, die schneller als du nach vorn treiben (nur während des Rückenwinds)
    wind = C.windParticles(['#e8a030', '#d8782a', '#f0c040', '#c85a2a']);
    loadModels(MODEL_URL).then(md => { if (md) placeModels(md, groundH); else houseSpots.forEach(h => { const [w, d, hh, wc, rc, bal, yaw] = h.proc; group.add(house(h.x, h.y, h.z, yaw, w, d, hh, wc, rc, bal)); }); });
    // Dichtes Gras mit Blumen um den Fahrer (see-gras.js)
    if (VAR.grass.density > 0) { const G2 = VAR.grass; grass = makeGrass({ groundH, base: G2.base, tip: G2.tip, flowers: G2.flowers, density: G2.density,
      ok: (x, z) => { const d = dist2Track(x, z); if (d < ROAD + 1.4) return 0; const w = lakeIn(x, z); if (w > -1.8) return 0; if (w > -7) return 0.3; if (inRange(K.idxNear(x, z), iT0, iT1) && d < ROAD + 9) return 0; return d < ROAD + 3 ? 0.7 : 1; } });
      group.add(grass.mesh); if (grass.flowers) group.add(grass.flowers); }
    seeDetails({ env, C, groundH, lakeIn, VAR, PL, iT0, iT1, iBay0, iBay1, inRange, hair: [near(M.hair0), near(M.hair1)] });
    buildFx(groundH);
    group.userData.see = { PL, houseSpots, variant: VAR }; // für Tests und Kamerafahrten
  }



  // ---------- Solarpunk: Leuchtkanten an der Straße, weiße Lichtbögen über der Fahrbahn, Windräder auf den Hügeln ----------
  const rotors = []; let solar = null;
  function futurDecor(groundH) {
    solar = solarpunkDecor({ env, C, groundH, lakeIn, lakeSide, inRange, ex: { iT0, iT1, iBay0, iBay1 } });
    const glowM = new T.MeshBasicMaterial({ color: 0x6ff4ff, side: T.DoubleSide }), whiteM = lam(0xf2f6fa);
    [1, -1].forEach(s => K.ribbon(s * (ROAD + 0.08), s * (ROAD + 0.32), 0.07, 1, glowM, 0, N));
    const step = Math.round(170 / DS);
    for (let i = Math.round(60 / DS); i < N; i += step) { if (inRange(i, iT0 - 8, iT1 + 8) || inRange(i, iBay0 - 4, iBay1 + 4)) continue;
      const yaw = Math.atan2(TAN[i].x, TAN[i].z), g = new T.Group(); g.position.set(PTS[i].x, HS[i], PTS[i].z); g.rotation.y = yaw;
      const a = new T.Mesh(new T.TorusGeometry(ROAD + 2.4, 0.42, 10, 48, Math.PI), whiteM); g.add(a);
      const b = new T.Mesh(new T.TorusGeometry(ROAD + 1.95, 0.09, 6, 48, Math.PI), glowM); b.position.z = 0.25; g.add(b);
      const b2 = b.clone(); b2.position.z = -0.25; g.add(b2);
      [1, -1].forEach(sd => { const f = new T.Mesh(new T.CylinderGeometry(0.7, 0.9, 0.5, 12), whiteM); f.position.set(sd * (ROAD + 2.4), 0.2, 0); g.add(f); });
      group.add(g); }
    // Windräder: weiße Türme mit drei Blättern, drehen sich langsam
    let n = 0;
    for (let k = 0; k < 3000 && n < 9; k++) { const x = B.bx0 - 250 + rnd() * (B.bx1 - B.bx0 + 500), z = B.bz0 - 250 + rnd() * (B.bz1 - B.bz0 + 500), d = dist2Track(x, z);
      if (d < 120 || d > 420 || lakeIn(x, z) > -20 || rotors.some(r => Math.hypot(r.x - x, r.z - z) < 140)) continue;
      const y = groundH(x, z), H = 62, g = new T.Group(); g.position.set(x, y - 1, z);
      const tw = new T.Mesh(new T.CylinderGeometry(0.9, 2.0, H, 14), whiteM); tw.position.y = H / 2; g.add(tw);
      const na = new T.Mesh(new T.CylinderGeometry(1.3, 1.5, 6, 14), whiteM); na.rotation.x = Math.PI / 2; na.position.set(0, H + 1, 0.5); g.add(na);
      const hub = new T.Group(); hub.position.set(0, H + 1, -2.6);
      for (let b = 0; b < 3; b++) { const bl = new T.Mesh(new T.BoxGeometry(1.6, 26, 0.35).translate(0, 13.5, 0), whiteM); bl.rotation.z = b * Math.PI * 2 / 3; hub.add(bl); }
      const ring = new T.Mesh(new T.TorusGeometry(1.5, 0.12, 6, 20), glowM); hub.add(ring); g.add(hub);
      const face = Math.atan2(B.cx - x, B.cz - z); g.rotation.y = face; group.add(g); rotors.push({ x, z, hub, v: 0.35 + rnd() * 0.25 }); n++; }
  }

  // ---------- Gemalte Texturen für Blatt- und Nadelkarten (hell und neutral, Farbe kommt aus Material und Instanz) ----------
  let LEAF = null, NEEDLE = null;
  function canv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  function leafTex() {
    if (LEAF) return LEAF;
    LEAF = canv(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); const r = (a, b) => a + Math.random() * (b - a);
      { const rg = g.createRadialGradient(128, 128, 20, 128, 128, 118); rg.addColorStop(0, 'rgba(170,185,130,0.95)'); rg.addColorStop(0.75, 'rgba(170,185,130,0.75)'); rg.addColorStop(1, 'rgba(170,185,130,0)'); g.fillStyle = rg; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); }
      for (let i = 0; i < 230; i++) { const a = Math.random() * 6.283, d = Math.pow(Math.random(), 0.7) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, L = r(10, 17), w = L * r(0.42, 0.55), rot = r(0, 6.283), sh = 150 + Math.floor(r(0, 100) * (1 - d / 160));
        g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = `rgb(${sh},${Math.min(255, sh + 12)},${sh - 20})`; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -w, L / 2, 0); g.quadraticCurveTo(0, w, -L / 2, 0); g.fill();
        g.strokeStyle = `rgba(60,70,40,0.35)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); g.restore(); }
      for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,70,50,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + r(-90, 90), 128 + r(-90, 90)); g.stroke(); } });
    LEAF.generateMipmaps = true; return LEAF;
  }
  let WILLOW = null;
  function willowTex() {
    if (WILLOW) return WILLOW;
    WILLOW = canv(128, 512, (g, W, H) => { g.clearRect(0, 0, W, H);
      for (let k = 0; k < 9; k++) { const x0 = 8 + k * 14 + Math.random() * 6, sway = (Math.random() - 0.5) * 18, len = H * (0.65 + Math.random() * 0.35);
        g.strokeStyle = 'rgba(120,110,80,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + sway * 0.3, len * 0.5, x0 + sway, len); g.stroke();
        for (let i = 0; i < 46; i++) { const t = i / 46, x = x0 + sway * t * t, y = t * len, sh = 170 + Math.random() * 80; for (const sd of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(sd * (0.35 + Math.random() * 0.3)); g.fillStyle = `rgb(${sh - 20},${sh},${sh - 50})`; g.beginPath(); g.ellipse(sd * 4, 3, 2.2, 7, 0, 0, 7); g.fill(); g.restore(); } } } });
    return WILLOW;
  }
  function needleTex() {
    if (NEEDLE) return NEEDLE;
    NEEDLE = canv(128, 256, (g, W, H) => { g.clearRect(0, 0, W, H);
      // Ast von unten (Stamm, v=0) zur Spitze (v=1); Zweige seitlich, Nadeln als kurze Striche
      const twig = (x0, y0, x1, y1, n, len) => { g.strokeStyle = 'rgb(110,90,70)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (const sd of [-1, 1]) { const sh = 170 + Math.random() * 70; g.strokeStyle = `rgb(${sh - 30},${sh},${sh - 40})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sd * len * (0.6 + Math.random() * 0.5), y - len * 0.5 - Math.random() * 3); g.stroke(); } } };
      g.fillStyle = 'rgba(150,170,120,0.85)'; g.beginPath(); g.moveTo(64, 256); g.lineTo(6, 40); g.quadraticCurveTo(64, -10, 122, 40); g.closePath(); g.fill(); // Grundfläche: aus der Ferne kein Ausdünnen
      twig(64, 256, 64, 6, 70, 11);
      for (let k = 0; k < 9; k++) { const y = 240 - k * 26, L = 52 * (1 - k / 11); twig(64, y, 64 - L, y - 22, 18, 9); twig(64, y - 12, 64 + L, y - 34, 18, 9); } });
    return NEEDLE;
  }
  // Schnee auf den Gipfeln: oben und auf flachen Hängen weiß (Shader-Zusatz am Lambert-Material)
  function snowify(m, row) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq = modelMatrix * instanceMatrix * vec4(transformed, 1.0); vWp = wq.xyz; vWn = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <map_fragment>', `#include <map_fragment>
        float sn = smoothstep(${VAR.winter ? '60.0' : '230.0'}, ${VAR.winter ? '160.0' : '360.0'}, vWp.y + ${row ? '40.0' : '0.0'}) * smoothstep(0.25, 0.65, vWn.y + 0.15);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.98, 1.0), sn);`);
    };
    m.needsUpdate = true;
  }
  // ---------- Effekte je Variante: Glühwürmchen, Schneefall, fallende Blätter, Mond ----------
  function pointsFx(n, color, size, opts) {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { seed[i * 4] = Math.random(); seed[i * 4 + 1] = Math.random(); seed[i * 4 + 2] = Math.random(); seed[i * 4 + 3] = Math.random(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial(Object.assign({ color, size, sizeAttenuation: true, transparent: true, depthWrite: false, map: glowTex }, opts || {}));
    const p = new T.Points(g, m); p.frustumCulled = false; group.add(p); return { p, pos, seed, n, g, m };
  }
  function buildFx(groundH) {
    const fx = VAR.fx || [];
    if (fx.includes('fireflies')) { const f = pointsFx(700, 0xd8ff7a, 0.28, { blending: T.AdditiveBlending }); f.kind = 'fireflies'; f.gh = groundH; fxPts.push(f); }
    if (fx.includes('snow')) { const f = pointsFx(2600, 0xffffff, 0.22, { opacity: 0.9 }); f.kind = 'snow'; fxPts.push(f); }
    if (fx.includes('leaves')) { const f = pointsFx(420, 0xffffff, 0.32, { map: fallLeafTex(), alphaTest: 0.4, transparent: false, depthWrite: true }); f.kind = 'leaves'; fxPts.push(f); }
    if (fx.includes('moon')) { moon = new T.Sprite(new T.SpriteMaterial({ map: moonTex(), color: 0xffffff, fog: false, depthWrite: false })); moon.scale.set(260, 260, 1); moon.position.set(B.cx - 1400, 520, B.cz - 1600); moon.visible = false; group.add(moon); }
  }
  function fallLeafTex() { return canv(64, 64, (g) => { g.clearRect(0, 0, 64, 64); const cols = ['#d8642a', '#e8a030', '#b8401e', '#f0c040']; for (let k = 0; k < 4; k++) { g.save(); g.translate(16 + (k % 2) * 32, 16 + Math.floor(k / 2) * 32); g.rotate(k * 1.3); g.fillStyle = cols[k]; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -8, 11, 0); g.quadraticCurveTo(0, 8, -11, 0); g.fill(); g.restore(); } }); }
  function moonTex() { return canv(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,245,1)'); r.addColorStop(0.36, 'rgba(250,250,235,1)'); r.addColorStop(0.4, 'rgba(200,215,255,0.35)'); r.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(190,190,180,0.35)'; [[110, 110, 14], [150, 140, 10], [120, 150, 8], [140, 100, 6]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); }); }
  function updateFx(px, pz, py, t, dt) {
    for (const f of fxPts) {
      const P = f.pos, S4 = f.seed;
      for (let i = 0; i < f.n; i++) { const a = S4[i * 4], b = S4[i * 4 + 1], c = S4[i * 4 + 2], d = S4[i * 4 + 3];
        if (f.kind === 'snow') { const R = 40, x = px + (a - 0.5) * 2 * R + Math.sin(t * 0.7 + d * 9) * 1.2, z = pz + (b - 0.5) * 2 * R, y = (py || 0) + 22 - (((t * (1.1 + d * 0.8) + c * 24) % 24)); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
        else if (f.kind === 'leaves') { const R = 34, x = px + (a - 0.5) * 2 * R + Math.sin(t * 1.3 + d * 7) * 2.2, z = pz + (b - 0.5) * 2 * R + Math.cos(t * 1.1 + c * 5) * 1.5, y = (py || 0) + 14 - (((t * (0.9 + d * 0.6) + c * 14) % 14)); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
        else if (f.kind === 'fireflies') { const R = 45; let x = px + (a - 0.5) * 2 * R, z = pz + (b - 0.5) * 2 * R; x += Math.sin(t * 0.5 + d * 20) * 1.5; z += Math.cos(t * 0.4 + c * 20) * 1.5; const y = (py || 0) + 0.3 + c * 2.6 + Math.sin(t * 0.8 + a * 30) * 0.3; P[i * 3] = x; P[i * 3 + 1] = (Math.sin(t * 2.2 + d * 40) > 0.2 || lakeIn(x, z) > -1 && dist2Track(x, z) < ROAD + 2) ? y : -999; P[i * 3 + 2] = z; }
      }
      f.g.attributes.position.needsUpdate = true;
      if (f.kind === 'fireflies') f.p.visible = isNight;
    }
  }

  // ---------- Blender-Modelle setzen (siehe modelle.js; ohne Datei bleibt die Strecke wie zuvor) ----------
  function placeModels(md0, groundH) {
    // eigene Materialkopien je Strecke: Varianten ändern Farben, die geladene Datei bleibt unberührt (Taste V wechselt ohne Neuladen)
    const md = {}; Object.keys(md0).forEach(k => { md[k] = md0[k].map(p => Object.assign({}, p, { mat: p.mat.clone() })); });
    MD = md; const has = n => md[n] && md[n].length;
    // Winter: Schnee auf allen Dächern (Dachmaterialien der Modelle aufhellen)
    if (VAR.winter) Object.values(md).forEach(parts => parts.forEach(p => { if (/Schindel|Ziegel|DachSchiefer|DachGruen|DachRot/.test(p.name)) p.mat.color.set(0xeef2f8); }));
    const put = (name, x, y, z, yaw, sc) => { if (!has(name)) return null; const g = modelGroup(md[name]); g.position.set(x, y, z); g.rotation.y = yaw || 0; if (sc) g.scale.setScalar(sc); group.add(g); return g; };
    if (PL.castle) { const lm = put(VAR.landmark, PL.castle.x, PL.castle.y, PL.castle.z, PL.castle.yaw);
      if (lm && VAR.landmark === 'castle') lm.children.forEach(m => { if (/Fenster/.test(m.material.name)) winMats.push(m.material); }); }
    const classic = VAR.set === 'classic' && has('c_pedalo');
    // Dorf: Chalets (klassisch) oder Villen (futuristisch) aus Blender; Front zur Straße
    const hs = classic || !has('f_house_a') ? ['c_house_a', 'c_house_b', 'c_house_c'] : ['f_house_a', 'f_house_b'];
    houseSpots.forEach(h => { const n = hs[h.k % hs.length]; if (!put(n, h.x, h.y, h.z, h.yaw)) { const [w, d, hh, wc, rc, bal, yaw] = h.proc; group.add(house(h.x, h.y, h.z, yaw, w, d, hh, wc, rc, bal)); } });
    if (PL.boathouse) put(nm('boathouse'), PL.boathouse.x, WATER - 0.1, PL.boathouse.z, PL.boathouse.yaw);
    PL.moored.forEach(b => put(nm(b.kind), b.x, WATER - (b.kind === 'pedalo' ? (classic ? 0.3 : 0) : 0.15), b.z, b.yaw));
    if (PL.island) { const { x, z } = PL.island; put(nm('pavilion'), x, WATER + 1.0, z, 0.4); put(nm('lamp'), x + 6, WATER + 1.4, z - 6.5, 2.4); put(nm('lamp'), x - 6, WATER + 1.4, z + 6.5, -0.7);
      PL.willow.push([x + 10, z + 4, 0.75], [x - 9, z - 6, 0.7]); }
    const willowParts = has('willow') ? md.willow.map(p => {
      if (p.name === 'Weidenkarte') { const m = new T.MeshLambertMaterial({ map: willowTex(), alphaTest: 0.4, side: T.DoubleSide, vertexColors: !!p.geo.attributes.color }); m.color.setHSL(VAR.leaf.autumn ? 0.13 : 0.22, VAR.leaf.autumn ? 0.7 : 0.5, VAR.leaf.autumn ? 0.5 : 0.45); return { geo: p.geo, mat: m }; }
      if (p.name === 'Blattkarte') { const m = new T.MeshLambertMaterial({ map: leafTex(), alphaTest: 0.42, side: T.DoubleSide, vertexColors: !!p.geo.attributes.color }); m.color.setHSL(VAR.leaf.autumn ? 0.12 : 0.23, VAR.leaf.autumn ? 0.7 : 0.45, 0.42); return { geo: p.geo, mat: m }; }
      return p; }) : null;
    if (willowParts && !VAR.winter) modelInstances(group, willowParts, PL.willow.map(([x, z, s]) => M4(x, groundH(x, z) - 0.2, z, (x * 7.3 + z) % 6.3, s * 0.8)), PL.willow.map(([x, z]) => new T.Color().setHSL(0, 0, 0.85 + 0.25 * Math.abs(Math.sin(x * 12.9898 + z * 78.233)))));
    if (has('lilies') && !VAR.winter) modelInstances(group, md.lilies, PL.lilies.map(([x, z, r, s]) => M4(x, WATER + 0.02, z, r, s)));
    // Fotoscan-Felsen (Poly Haven): Findlinge am Ufer, Felswände am Hügel
    if (has('boulder') && has('stone')) { const big = PL.rocks.filter((r, k) => k % 3 === 0), small = PL.rocks.filter((r, k) => k % 3);
      modelInstances(group, md.boulder, big.map(([x, z, r, s]) => M4(x, Math.max(WATER, groundH(x, z)) - 0.35 * s, z, r, s * 0.8)));
      modelInstances(group, md.stone, small.map(([x, z, r, s]) => M4(x, Math.max(WATER, groundH(x, z)) - 0.2 * s, z, r, s * 1.8))); }
    else if (has('rock')) modelInstances(group, md.rock, PL.rocks.map(([x, z, r, s]) => M4(x, Math.max(WATER, groundH(x, z)) - 0.3 * s, z, r, s * 1.6, s, s * 1.3)));
    if (has('cliff')) modelInstances(group, md.cliff, PL.cliffs.map(([x, z, r, s]) => M4(x, groundH(x, z) - 1.5, z, r, s)));
    // Bäume aus Blender statt der Blattkarten: Fichten, Laubbäume, dazwischen Birken (gleiche Plätze und Größen)
    if (has('spruce') && has('leaftree') && has('birch')) { oldTrees.forEach(m => { if (m) m.visible = false; });
      // Blattkarten bekommen gemalte Blatt- bzw. Nadeltexturen; Farbe kommt aus der Variante und je Baum leicht verschieden
      const LF = VAR.leaf, hsh = k => Math.abs(Math.sin(k * 12.9898 + 4.1)) % 1;
      const fixParts = (parts, kind) => parts.filter(p => !(LF.bare && p.name === 'Blattkarte' && kind === 'birch')).map(p => {
        if (p.name === 'Blattkarte') { const m = new T.MeshLambertMaterial({ map: leafTex(), alphaTest: 0.32, side: T.DoubleSide, vertexColors: !!p.geo.attributes.color }); if (LF.autumn) m.color.set(0xffffff); else m.color.setHSL(LF.h, LF.s, LF.l); leafMats.push(m); return { geo: p.geo, mat: m }; }
        if (p.name === 'Nadelkarte') { const m = new T.MeshLambertMaterial({ map: needleTex(), alphaTest: 0.3, side: T.DoubleSide, vertexColors: !!p.geo.attributes.color }); m.color.set(VAR.spruce); return { geo: p.geo, mat: m }; }
        return p; });
      const leafTint = k => { const r = hsh(k); if (LF.autumn) { const pal = [[0.07, 0.85, 0.5], [0.02, 0.8, 0.42], [0.12, 0.85, 0.55], [0.1, 0.6, 0.38], [0.2, 0.5, 0.4]]; const c = pal[Math.floor(r * pal.length)]; return new T.Color().setHSL(c[0], c[1], c[2]); }
        return new T.Color().setHSL(0, 0, 0.82 + 0.3 * r).lerp(new T.Color().setHSL(LF.h + (r - 0.5) * LF.spread * 2, 0.5, 0.75), 0.25); };
      const cast = arr => arr.forEach(m => { m.castShadow = true; });
      const spr = fixParts(md[VAR.winter && has('spruce_snow') ? 'spruce_snow' : 'spruce'], 'spruce');
      cast(modelInstances(group, spr, TR.spruce, TR.spruce.map((m, k) => new T.Color().setHSL(0, 0, 0.85 + 0.25 * hsh(k + 3)))));
      const lf = TR.leaf.filter((m, k) => k % 4), bi = TR.leaf.filter((m, k) => !(k % 4));
      cast(modelInstances(group, fixParts(md[LF.bare && has('leaftree_bare') ? 'leaftree_bare' : 'leaftree'], 'leaf'), lf, lf.map((m, k) => leafTint(k))));
      cast(modelInstances(group, fixParts(md.birch, 'birch'), bi, bi.map((m, k) => leafTint(k + 50)))); }
    // Bergpanorama aus Fels-Fotoscans (ohne Nebel, bläulich im Dunst) statt der Kegel
    if (has('cliff')) { oldMts.forEach(m => { m.visible = false; });
      // Dunst: Felsfarbe aufgehellt und bläulich, hintere Reihe heller (Luftperspektive)
      [[2300, 0xb4bfd0, 0x5c6a80, 0], [3100, 0xc8d0dc, 0x7a879c, 1]].forEach(([R, col, haze, row]) => { const parts = md.cliff.map(p => ({ geo: p.geo, mat: Object.assign(p.mat.clone(), { fog: false }) })); parts.forEach(p => { p.mat.color.set(VAR.mountains.col).lerp(new T.Color(col), 0.5); p.mat.emissive = new T.Color(isNight ? 0x0a1020 : VAR.mountains.haze); p.mat.userData.haze = VAR.mountains.haze; if (VAR.mountains.snow) snowify(p.mat, row); mtMats.push(p.mat); }); const L = [];
        for (let a = -3.05 + row * 0.05; a < 0.5; a += 0.075 + rnd() * 0.04) { const r = R + rnd() * 380, x = B.cx + Math.cos(a) * r, z = B.cz + Math.sin(a) * r, sc = (32 + rnd() * 26) * (row ? 1.35 : 1); L.push(M4(x, -60, z, Math.atan2(B.cx - x, B.cz - z) + (rnd() - 0.5) * 0.5, sc, sc * (0.8 + rnd() * 0.5), sc)); }
        modelInstances(group, parts, L); }); }
    const lampN = nm('lamp'); if (has(lampN)) modelInstances(group, md[lampN], PL.lamps.map(([x, y, z, yaw]) => M4(x, y, z, yaw, 1)));
    if (lampGlow && classic) { const pa = lampGlow.geometry.attributes.position; PL.lamps.forEach(([x, y, z, yaw], k) => pa.setXYZ(k, x + Math.sin(yaw) * 1.15, y + 4.05, z + Math.cos(yaw) * 1.15)); pa.needsUpdate = true; }
    glowMats = glowMaterials(md); glowLevel(isNight);
    // Tunnelportale aus Naturstein statt der glatten Platten
    if (has(nm('portal'))) oldPortals.forEach(({ g, k, e }) => { g.visible = false; const yaw = e ? Math.atan2(TAN[k].x, TAN[k].z) : Math.atan2(-TAN[k].x, -TAN[k].z); put(nm('portal'), PTS[k].x, HS[k] - 0.5, PTS[k].z, yaw); });
    // Schwäne der Ruhezone: Blender-Schwan schwimmend, beim Auffliegen Flugkörper mit schlagenden Flügeln
    if (has('swan') && has('swanfly') && has('swanwing')) swans.forEach(sw => { while (sw.children.length) sw.remove(sw.children[0]);
      const sit = modelGroup(md.swan), fly = modelGroup(md.swanfly), wings = [-1, 1].map(s => { const w = modelGroup(md.swanwing); w.position.set(s * 0.22, 0.45, 0.25); w.scale.x = s; fly.add(w); return w; });
      sit.position.y = -0.12; fly.visible = false; sw.add(sit, fly); Object.assign(sw.userData, { sit, flyG: fly, wings }); });
    // Boote auf dem See: schwebende Schwanen-Tretboote, E-Boote, Foil-Katamarane
    boats.forEach(b => { const k = nm(b.userData.kind); if (!has(k)) return; while (b.children.length) b.remove(b.children[0]); const g = modelGroup(md[k]); g.position.y = k === 'pedalo' ? -0.05 : k === 'c_pedalo' ? -0.35 : -0.2; b.add(g); b.userData.hover = k === 'pedalo' ? g : null; });
    // Schwanenfamilien als Instanzen (Lage wird jedes Bild neu gesetzt)
    if (fams.length && has('swan') && has('cygnet')) { const nA = fams.length * 2, nK = fams.reduce((n, f) => n + f.kids, 0), I = new T.Matrix4();
      famMesh = { a: modelInstances(group, md.swan, Array.from({ length: nA }, () => I)), k: modelInstances(group, md.cygnet, Array.from({ length: nK }, () => I)) }; }
  }
  const famDummy = new T.Object3D();
  function updateFams(t) {
    if (!famMesh) return; let ia = 0, ik = 0;
    const set = (list, idx, f, lag, sc) => { const a = f.a - lag * Math.sign(f.v), x = f.cx + Math.cos(a) * f.R, z = f.cz + Math.sin(a) * f.R * 0.7;
      const dx = -Math.sin(a) * Math.sign(f.v), dz = Math.cos(a) * 0.7 * Math.sign(f.v); famDummy.position.set(x, WATER - 0.12 * sc + Math.sin(t * 1.3 + lag * 4) * 0.03, z); famDummy.rotation.set(0, Math.atan2(dx, dz), 0); famDummy.scale.setScalar(sc); famDummy.updateMatrix(); list.forEach(m => m.setMatrixAt(idx, famDummy.matrix)); };
    fams.forEach(f => { set(famMesh.a, ia++, f, 0, 1.05); for (let j = 0; j < f.kids; j++) set(famMesh.k, ik++, f, (0.16 + j * 0.11) * 12 / f.R, 1); set(famMesh.a, ia++, f, (0.2 + f.kids * 0.11 + 0.1) * 12 / f.R, 1); });
    famMesh.a.concat(famMesh.k).forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  const wingsOn = (s, on) => { const u = s.userData; u.wings.forEach(w => { w.visible = on; }); if (u.flyG) { u.flyG.visible = on; u.sit.visible = !on; } };

  // ---------- Bauteile ----------
  function boat(col, sail) {
    const g = new T.Group(), hull = new T.Mesh(new T.BoxGeometry(1.5, 0.6, 3.6), toon(col)); hull.position.y = 0.3; g.add(hull);
    const bow = new T.Mesh(new T.ConeGeometry(0.75, 1.3, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), toon(col)); bow.scale.set(1, 0.55, 1); bow.position.set(0, 0.3, 2.4); g.add(bow);
    const seat = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 0.4), toon(0x8a6a48)); seat.position.y = 0.62; g.add(seat);
    if (sail) { const mast = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 6, 5), toon(0x8a6a48)); mast.position.y = 3.2; g.add(mast); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 5.2); sh.lineTo(2.4, 0); const s = new T.Mesh(new T.ShapeGeometry(sh), lam(0xfaf6ee, { side: T.DoubleSide })); s.position.set(0, 0.9, 0); s.rotation.y = Math.PI / 2; g.add(s); }
    return g;
  }
  function swan() {
    const g = new T.Group(), wm = lam(0xfafaf6), body = new T.Mesh(new T.SphereGeometry(0.55, 12, 8), wm); body.scale.set(1, 0.6, 1.6); body.position.y = 0.3; g.add(body);
    const neck = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 1.1, 6), wm); neck.position.set(0, 0.85, 0.7); neck.rotation.x = 0.25; g.add(neck);
    const head = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), wm); head.position.set(0, 1.38, 0.82); g.add(head); const bk = new T.Mesh(new T.ConeGeometry(0.06, 0.22, 5).rotateX(Math.PI / 2), lam(0xe8782a)); bk.position.set(0, 1.36, 1.0); g.add(bk);
    const wings = [-1, 1].map(s => { const w = new T.Mesh(new T.PlaneGeometry(1.6, 0.8), lam(0xffffff, { side: T.DoubleSide })); w.geometry.translate(s * 0.8, 0, 0); w.rotation.x = -Math.PI / 2; w.position.y = 0.45; w.visible = false; g.add(w); return w; });
    g.userData.wings = wings; return g;
  }

  return {
    groundMod, groundColor, groundTex, roadMap, build, far: 3600, weather: VAR.weather, fixedNight: VAR.night, sunPhase: VAR.night ? undefined : VAR.golden ? 0.05 : VAR.winter ? 0.07 : 0.18, variant: VAR,
    theme(n, ctx) { isNight = n; ctxRef = ctx; age = 0; calmK = 0; calmT = 0; sky.set(n); sunG.visible = !n; const v = n ? NIGHT : DAY; ctx.scene.background = new T.Color(v.bg); ctx.scene.fog = new T.Fog(v.fog, v.near, v.far); ctx.hemi.intensity = v.hemi; ctx.hemi.color.set(v.sky); ctx.hemi.groundColor.set(v.ground); ctx.sun.intensity = v.sunI; ctx.sun.color.set(v.sun);
      swans.forEach(s => { const u = s.userData; u.fly = 0; s.position.set(u.x, u.y0, u.z); wingsOn(s, false); });
      if (lampGlow) lampGlow.visible = n; if (lampPools) lampPools.visible = n; glowLevel(n); mtMats.forEach(m => m.emissive.setHex(n ? 0x0a1020 : m.userData.haze));
      if (wat) { const W = VAR.water; wat.colors(n ? { deep: 0x030a18, shallow: 0x0a1a30, sky: 0x1a2a50, hor: v.fog, sun: 0xd8e4ff, sunPow: 600, foam: 0.25 } : { deep: W.deep, shallow: W.shallow, sky: W.sky, hor: W.hor != null ? W.hor : v.fog, sun: W.sun, sunPow: VAR.golden ? 120 : 260, foam: VAR.winter ? 1.6 : 1 }); }
      winMats.forEach(m => { m.emissive.setHex(n ? 0xffb050 : 0x000000); m.emissiveIntensity = n ? 1.4 : 0; });
      mists.forEach(m => { m.material.color.set(n ? 0x2a3656 : 0xffffff); m.material.opacity = m.userData.o * (n ? 0.35 : 1) * VAR.mist / 0.4; });
      if (moon) moon.visible = n; },
    // Spieler hat die Ruhezone geschafft: Nebel reißt auf, Lichtstrahlen, Schwäne fliegen auf
    calmFx(e) { if (e.kind === 'calm-ok' && e.who && e.who.isPlayer) { calmT = 25; swans.forEach((s, k) => { s.userData.fly = 0.01 + k * 0.4; }); } },
    update(px, pz, t, dt, duel, py) {
      age += dt; if (calmT > 0) calmT -= dt; calmK += ((calmT > 0 ? 1 : 0) - calmK) * Math.min(1, dt * 0.6);
      if (wat) { const sp = ctxRef && ctxRef.sun; wat.update(t, sp ? tmpV.copy(sp.position).sub(sp.target.position).normalize() : null); }
      // kräftigerer Himmel je Variante: nach umwelt.js (das den Himmel aus der Dunstfarbe ableitet) die Zenitfarbe setzen
      if (!skyU) group.children.forEach(o => { if (o.material && o.material.uniforms && o.material.uniforms.top && o.material.uniforms.sunDir) skyU = o.material.uniforms; });
      if (skyU && isNight) skyU.aurora.value *= 0.12; // Nordlicht dezenter
      if (skyU && !isNight && VAR.skyTop) { skyU.top.value.set(VAR.skyTop); skyU.haze.value = 0; skyU.horizon.value.lerp(skyU.top.value, 0.22); }
      if (grass) grass.update(px, pz, t); updateFx(px, pz, py, t, dt); rotors.forEach(r => { r.hub.rotation.z = t * r.v; }); if (solar) solar.update(t);
      boats.forEach(b => { const u = b.userData; u.a += u.v * dt; b.position.x = u.x + Math.cos(u.a) * u.r; b.position.z = u.z + Math.sin(u.a) * u.r; b.rotation.y = -u.a; if (u.hover) u.hover.position.y = -0.05 + Math.sin(t * 1.6 + u.a * 3) * 0.06; });
      // Der Nebel lichtet sich in den ersten 25 Sekunden (Kevin, 08.12.2026, vorher sechs Minuten); in der Ruhezone hält er sich, bis jemand ruhig hindurchfährt
      const lift = sstep(0, 25, age);
      mists.forEach(m => { const u = m.userData; m.position.x = u.x0 + Math.sin(t * 0.05 * u.v) * 20; if (!isNight) m.material.opacity = u.o * VAR.mist / 0.4 * (u.lake ? 1 - 0.7 * lift : 1 - 0.85 * calmK); });
      rays.forEach((r, k) => { r.material.opacity = calmK * (0.35 + 0.15 * Math.sin(t * 0.7 + k)); });
      swans.forEach(s => { const u = s.userData; if (u.fly > 0) { u.fly += dt; const f = Math.max(0, u.fly - 0.4); s.position.set(u.x + u.vx * f * 3, u.y0 + f * f * 1.8 + f * 2, u.z + u.vz * f * 3 + f * 9); s.rotation.y = Math.atan2(u.vx * 3, u.vz * 3 + 9); wingsOn(s, true); u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(u.fly * (u.flyG ? 6 : 9)) * 0.7; }); if (u.fly > 30) { u.fly = 0; s.position.set(u.x, u.y0, u.z); wingsOn(s, false); } } else { u.a += dt * 0.08; s.position.x = u.x + Math.cos(u.a) * 3; s.position.z = u.z + Math.sin(u.a) * 3; s.position.y = u.y0 + Math.sin(t + u.a) * 0.04; s.rotation.y = -u.a; } });
      updateFams(t); fams.forEach(f => { f.a += f.v * dt; });
      if (wind) wind.update(px, pz, py, t, dt, calmT > 0);
      if (ctxRef && !isNight && ctxRef.scene.fog) { ctxRef.scene.fog.near = 30 + (DAY.near * 2 - 30) * lift + 80 * calmK; ctxRef.scene.fog.far = 320 + (DAY.far * 1.8 - 320) * lift + 500 * calmK; }
    }
  };
}

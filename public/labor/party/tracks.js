// Rundkurse in verschiedenen Biomen: Neon-Stadt, Märchenwald, Yas Marina, Shanghai. Alles fest platziert, nichts taucht auf oder verschwindet.
import { makeSky, applySky, muteWorld, softenWorld } from './himmel.js';
import { pineGeo, broadGeo, trunkGeo, leafTex, barkTex, floorTex } from './wald-real.js';
import { toon, glowy, inked, M, glowTex, gradientMap, INK, clamp } from './vehicles.js';
import { yasScenery, yasHeights, shanghaiScenery, shanghaiHeights } from './scenery.js';
import { addTrackDetail } from './trackdetail.js';
import { addSprintFinish } from './sprint-finish.js';
import { tulipScenery, tulipHeights } from './scenery-tulpen.js';
import { vineScenery, vineHeights } from './scenery-wein.js';
import { forestAddon } from './scenery-wald.js';
import { desertScenery, desertHeights } from './scenery-wueste.js';
const ADDONS = { forest: forestAddon }; // Zusätze zu Strecken ohne eigene Landschaftsdatei
import { lakeScenery, lakeHeights } from './scenery-see.js';
const SCENERY = { yas: yasScenery, shanghai: shanghaiScenery, lake: lakeScenery, tulips: tulipScenery, vineyard: vineScenery, desert: desertScenery };
const T = THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function ctex(w, h, fn, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || rx); return t;
}

import { SPACE_DEFS, buildSpaceTrack } from './space-track.js';
export const TRACKS = [
  { id: 'city', name: 'Neon-Stadt', biome: 'city', blurb: 'Lange Runde: Boulevard, Schikane, Haarnadel, Hochhaus-Schlucht und Hügel (bis 6 % Steigung).', lapLen: 3150, road: 7, defaultNight: true, lapRef: 132, elev: { a: [9, 5, 3.2, 1.6, 1.0], ph: [0.6, 2.1, 4.0, 1.2, 5.1], g: 0.06 },
    ctrl: [[0, 0], [70, -8], [150, -30], [215, -80], [250, -150], [310, -175], [370, -140], [380, -70], [335, -20], [345, 50], [400, 100], [395, 175], [330, 215], [255, 195], [215, 140], [150, 120], [105, 165], [110, 235], [60, 280], [-20, 270], [-60, 215], [-40, 150], [-95, 115], [-160, 140], [-215, 110], [-205, 40], [-150, 5], [-165, -60], [-110, -105], [-55, -80], [-30, -35]] },
  { id: 'forest', name: 'Märchenwald', biome: 'forest', calmKind: 'easy', marks: { calm0: 19, calm1: 22 }, blurb: 'Lange Runde: Serpentinen, enge Waldstücke und echte Anstiege (bis 10 %). Höhepunkt: die Glühwürmchen-Lichtung. Wer dort ganz locker rollt, bekommt Rückenwind für den Schluss.', lapLen: 3150, road: 7.5, defaultNight: false, lapRef: 132, elev: { a: [20, 8, 4.5, 2.2, 1.2], ph: [1.9, 0.4, 3.1, 5.0, 2.2], g: 0.10 },
    ctrl: [[0, 0], [80, 15], [160, 0], [230, -50], [300, -60], [350, -120], [330, -190], [260, -215], [230, -280], [270, -350], [200, -400], [120, -380], [90, -320], [30, -300], [-30, -330], [-100, -300], [-120, -230], [-60, -190], [-100, -140], [-180, -150], [-250, -100], [-240, -30], [-170, 10], [-190, 80], [-130, 130], [-60, 100], [-30, 50]] },
  // Frei nach dem Yas-Marina-Circuit (Labor-Entwurf strecken-yas), nicht maßstabsgetreu, auf 3,15 km skaliert. marks: Kontrollpunkte der markanten Stellen.
  { id: 'yas', name: 'Yas Marina', biome: 'yas', blurb: 'Abendrennen am Golf: lange Gerade neben der Achterbahn, Haarnadel, Hafenschleife unter dem Hotel mit Leuchtgitter, Meer und Jachten. Fast flach.', lapLen: 3150, road: 7, defaultNight: true, lapRef: 132, gegenwind: true, // Gegenwind-Challenges und Sturm (Idee I-08, Kevin 07.12.2026)
    heights: yasHeights, marks: { hair: 7, back0: 8, back1: 11, chi: 18, hotel: 22 },
    ctrl: [[175, 0], [100, 0], [20, 10], [0, 80], [30, 140], [0, 200], [-50, 260], [-40, 320], [10, 332], [250, 322], [500, 310], [700, 300], [780, 290], [850, 262], [875, 200], [850, 150], [760, 140], [620, 150], [540, 125], [490, 150], [452, 110], [445, 40], [420, -25], [360, -45], [315, -15], [250, 0]] },
  // Frei nach Shanghai (Labor-Entwurf Huangpu-Grand-Tour): Westufer mit alten Fassaden, zwei Brücken über den Huangpu, Ostufer mit der Skyline von Pudong. river: Flussband in x (Entwurfs-Einheiten).
  { id: 'shanghai', name: 'Shanghai bei Nacht', biome: 'shanghai', blurb: 'Promenade am Huangpu, Turbo-Schanze über die Lücke in der Schrägseilbrücke nach Pudong (Sprungweite je nach Watt im Anlauf), Wolkenkratzer, zweite Brücke zurück.', lapLen: 3150, road: 7, defaultNight: true, lapRef: 132,
    river: [-70, 30], heights: shanghaiHeights, jump: true,
    ctrl: [[-125, 20], [-120, -60], [-130, -200], [-60, -280], [60, -280], [140, -220], [120, -140], [200, -100], [240, -20], [180, 40], [220, 120], [160, 200], [60, 260], [-40, 290], [-120, 250], [-130, 100]] },
  // Grand Prix der Gelassenheit (vorher Sonntagsfahrt; Idee I-10, Kevin 08.12.2026): friedlich, Landstraße, Tag. country: Landstraße statt Rennstrecke.
  // Neu (Kevin, 08.12.2026: „strecken sind sau langweilig“): Start im Dorf, Holzbrücke über eine Bucht, Kehren auf die Landzunge, Felsentunnel, Ruhezone am Nordufer.
  // marks: Kontrollpunkt-Nummern (Brücke, Tunnel, Ruhezone, Kehren); lakes: Seeflächen als Ellipsen in Entwurfs-Einheiten [cx, cz, rx, rz].
  { id: 'lake', name: 'Schwanensee-Runde', biome: 'lake', country: true, quiet: true, calmKind: 'steady', blurb: 'Durchs Dorf und über die Laternenbrücke an der Bucht, vorbei an Bootshaus, Schwanenfamilien, Tretbooten und der Pavillon-Insel, Kehren hinauf unterm Schlösschen und durchs Steintor in den Felsentunnel. Höhepunkt: die Ruhezone am nebligen Nordufer. Wer dort gleichmäßig fährt, bekommt Rückenwind. Bis 5 %. Fünf Grafik-Varianten (Sommer, Herbst, Solarpunk, Mondnacht, Winter): im Rennen Taste V.', lapLen: 3150, road: 6, defaultNight: false, lapRef: 132, gp: 'sonntag',
    heights: lakeHeights, marks: { bay0: 5, bay1: 6, hair0: 9, hair1: 14, tun0: 15, tun1: 16, calm0: 18, calm1: 22 },
    lakes: [[0, -10, 275, 170], [330, 75, 125, 42], [-100, -178, 130, 24]], hill: [390, -255, 120, 24],
    ctrl: [[0, 230], [90, 228], [170, 215], [240, 190], [300, 150], [330, 110], [345, 40], [350, -40], [330, -110], [360, -170], [420, -200], [440, -260], [390, -290], [330, -255], [275, -295], [215, -325], [140, -305], [60, -250], [-40, -222], [-140, -218], [-230, -188], [-300, -128], [-332, -40], [-320, 60], [-280, 140], [-200, 200], [-110, 225]] },
  // Neu (Kevin, 08.12.2026): Grachtendorf, Klappbrücke, Kurven durch die Felder, Mühlentakt an der großen Mühle. gracht: [z, x0, x1], mill: [x, z] in Entwurfs-Einheiten.
  { id: 'tulips', name: 'Tulpenmühle', biome: 'tulips', country: true, quiet: true, calmKind: 'cadence', blurb: 'Grachtendorf, Klappbrücke über den Kanal, Kurven durch bunte Blütenfelder. Höhepunkt: der Mühlentakt an der großen Mühle. Wer gleichmäßig tritt, dreht ihre Flügel mit und bekommt Rückenwind. Knapp 2 %.', lapLen: 3150, road: 6, defaultNight: false, lapRef: 132, gp: 'sonntag',
    heights: tulipHeights, marks: { calm0: 6, calm1: 10 }, gracht: [22, -60, 270], mill: [110, -310],
    ctrl: [[0, 0], [120, 0], [240, -5], [330, -30], [365, -100], [350, -190], [300, -240], [210, -255], [110, -262], [10, -255], [-70, -228], [-125, -180], [-110, -120], [-170, -70], [-150, 10], [-85, 32], [-35, 14]] },
  // Neu (Kevin, 08.12.2026): Weindorf am Fluss, fünf Kehren durch die Reben, Höhenweg, Abfahrt. river: [z, halbe Breite], cps: Kehren für die Weinlese.
  // Neu (Flo, 09.12.2026, nach seinem Wüsten-Video): Staubpiste durch rote Tafelberge, Strommasten, Wracks, tiefe Sonne.
  { id: 'desert', name: 'Staubpiste', biome: 'desert', country: true, lapLen: 3150, road: 8, lapRef: 135, blurb: 'Staubpiste durch rote Tafelberge: Strommasten, Wracks am Rand, Dornbüsche, tiefe warme Sonne und aufgewirbelter Staub. Lang, schnell, weit.',
    heights: desertHeights, hill: [-80, -120, 150, 6], maxGrade: 0.04,
    ctrl: [[0, 0], [130, 12], [250, -15], [345, -85], [350, -190], [285, -265], [180, -295], [75, -250], [-20, -295], [-125, -265], [-195, -185], [-155, -100], [-215, -30], [-150, 45], [-65, 30]] },
  { id: 'vineyard', name: 'Weinlese-Kehren', biome: 'vineyard', country: true, quiet: true, calmKind: 'climb', blurb: 'Weindorf am Fluss mit Fest am Ziel, fünf Kehren durch die Reben hinauf, Höhenweg mit Blick ins Tal. Höhepunkt: die Weinlese. Wer die Kehren ruhig hinauffährt, bekommt von jedem Winzer eine Traube und oben Rückenwind. Bis 6 %.', lapLen: 3150, road: 6, defaultNight: false, lapRef: 132, gp: 'sonntag',
    heights: vineHeights, hill: [360, -330, 130, 60], maxGrade: 0.06, river: [48, 16], marks: { calm0: 3, calm1: 10, cps: [5, 6, 7, 8, 9] },
    ctrl: [[0, 0], [140, 5], [260, -10], [330, -60], [300, -120], [385, -150], [305, -190], [390, -225], [310, -265], [395, -300], [340, -350], [230, -365], [120, -335], [20, -355], [-80, -300], [-150, -230], [-120, -150], [-170, -80], [-110, -20]] }
];
// Grand Prix Raumfahrt (Kevin, 09.12.2026): vier Raumstrecken, hinten angehängt, damit die Nummern der anderen Strecken bleiben
TRACKS.push(...SPACE_DEFS);
// Strecken mit lapLen: Maßstab so, dass eine Runde diese Länge hat
TRACKS.forEach(d => { if (d.lapLen) d.scale = d.lapLen / new T.CatmullRomCurve3(d.ctrl.map(p => V(p[0], 0, p[1])), true, 'catmullrom', 0.5).getLength(); });

function instanced(geo, mat, mats, colors, ink) {
  const m = new T.InstancedMesh(geo, mat, mats.length);
  mats.forEach((mx, i) => m.setMatrixAt(i, mx));
  if (colors) { colors.forEach((c, i) => m.setColorAt(i, c)); m.instanceColor.needsUpdate = true; }
  m.instanceMatrix.needsUpdate = true; m.frustumCulled = false;
  return m;
}

export function buildTrack(def) {
  if (def.space != null) return buildSpaceTrack(def);   // Grand Prix Raumfahrt: eigene Welt (space-track.js)
  const ROAD = def.road, group = new T.Group();
  const pts = def.ctrl.map(p => V(p[0] * def.scale, 0, p[1] * def.scale));
  const curve = new T.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const LEN0 = curve.getLength(), N = Math.round(LEN0 / 3.5);
  const PTS = curve.getSpacedPoints(N).slice(0, N);
  const TAN = [], LEFT = [], KAP = [];
  for (let i = 0; i < N; i++) { const a = PTS[(i + N - 1) % N], b = PTS[(i + 1) % N]; const t = b.clone().sub(a).normalize(); TAN.push(t); LEFT.push(V(t.z, 0, -t.x)); }
  const LEN = LEN0, DS = LEN / N;
  const head = TAN.map(t => Math.atan2(-t.x, -t.z));
  for (let i = 0; i < N; i++) KAP.push(wrapA(head[(i + 1) % N] - head[i]) / DS);
  const sm = (arr, f) => arr.map((_, i) => { let s = 0; for (let k = -5; k <= 5; k++) s += f(arr[(i + k + N) % N]); return s / 11; });
  const KS = sm(KAP, Math.abs), KSG = sm(KAP, x => x);
  // Höhenprofil: Summe weniger Sinuswellen (geschlossen), auf die gewünschte Maximalsteigung skaliert, Start bei Höhe 0
  const HS = new Float32Array(N), GS = new Float32Array(N);
  let JUMP = null; const GAPF = new Uint8Array(N); // Sprung: Lücke in der Fahrbahn
  if (def.heights) { const H = def.heights(def, PTS, N, LEN0 / N); if (H.jump) { JUMP = H.jump; for (let k = JUMP.g0 + 1; k !== JUMP.g1; k = (k + 1) % N) GAPF[k] = 1; } for (let i = 0; i < N; i++) HS[i] = H[i]; for (let i = 0; i < N; i++) GS[i] = (HS[(i + 1) % N] - HS[(i + N - 1) % N]) / (2 * LEN0 / N); }
  else { const e = def.elev; for (let i = 0; i < N; i++) { let h = 0; for (let k = 0; k < e.a.length; k++) h += e.a[k] * Math.sin(2 * Math.PI * (k + 1) * i / N + e.ph[k]); HS[i] = h; }
    const g0 = new Float32Array(N); let gm = 0; for (let i = 0; i < N; i++) { g0[i] = (HS[(i + 1) % N] - HS[(i + N - 1) % N]) / (2 * DS); gm = Math.max(gm, Math.abs(g0[i])); }
    const f = e.g / gm, h0 = HS[0] * f; for (let i = 0; i < N; i++) { HS[i] = HS[i] * f - h0; GS[i] = g0[i] * f; } }
  let hMin = 1e9, hMax = -1e9, gMax = 0; for (let i = 0; i < N; i++) { hMin = Math.min(hMin, HS[i]); hMax = Math.max(hMax, HS[i]); gMax = Math.max(gMax, Math.abs(GS[i])); }
  const T0 = { x: 0, y: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0, ks: 0, g: 0 };

  // Position, Richtung und Krümmung bei Strecken-Distanz s (mit Umlauf)
  function at(s, o) {
    o = o || T0;
    const f = (((s / DS) % N) + N) % N, i = Math.floor(f), j = (i + 1) % N, t = f - i;
    const a = PTS[i], b = PTS[j];
    o.x = a.x + (b.x - a.x) * t; o.z = a.z + (b.z - a.z) * t;
    let tx = TAN[i].x + (TAN[j].x - TAN[i].x) * t, tz = TAN[i].z + (TAN[j].z - TAN[i].z) * t; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    o.tx = tx; o.tz = tz; o.lx = tz; o.lz = -tx; o.yaw = Math.atan2(-tx, -tz); o.ks = KSG[i] + (KSG[j] - KSG[i]) * t;
    o.y = HS[i] + (HS[j] - HS[i]) * t; o.g = GS[i] + (GS[j] - GS[i]) * t;
    return o;
  }
  const kmaxAhead = (s, dist) => { const i0 = Math.floor((((s / DS) % N) + N) % N), cnt = Math.max(2, Math.floor(dist / DS)); let m = 0; for (let k = 0; k < cnt; k += 2) m = Math.max(m, KS[(i0 + k) % N]); return m; };

  function ribbon(off0, off1, y, vScale, mat) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = PTS[k], l = LEFT[k];
      pos.push(p.x + l.x * off0, y + HS[k], p.z + l.z * off0, p.x + l.x * off1, y + HS[k], p.z + l.z * off1);
      uv.push(0, i * DS / vScale, 1, i * DS / vScale);
      if (i < N && !GAPF[k] && !GAPF[(k + 1) % N]) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.frustumCulled = false; group.add(m); return m;
  }
  const dsd = { side: T.DoubleSide };
  const basics = []; // Materialien, die nachts abgedunkelt werden
  const basic = (o) => { const m = new T.MeshBasicMaterial(Object.assign({}, o, dsd)); basics.push(m); return m; };
  const desert = def.biome === 'desert', forest = def.biome === 'forest', yas = def.biome === 'yas', sha = def.biome === 'shanghai', country = !!def.country, rural = forest || country;
  const GRASS = { lake: '#dfe6d2', tulips: '#6a9a48', vineyard: '#8a8a4a' }[def.biome] || '#5a9a40';

  // Straße, Randstreifen
  const roadTex = desert
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = '#5e4030'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1100; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(200,150,105,.1)' : 'rgba(30,14,7,.26)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(25,12,6,.5)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 4 + Math.random() * 10); }
      x.fillStyle = 'rgba(30,14,8,.45)'; x.fillRect(w * 0.2, 0, w * 0.13, h); x.fillRect(w * 0.67, 0, w * 0.13, h); x.fillStyle = 'rgba(190,140,95,.2)'; x.fillRect(w * 0.45, 0, w * 0.1, h); })
    : country
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = '#5c5a5e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(w * 0.22, 0, w * 0.12, h); x.fillRect(w * 0.66, 0, w * 0.12, h); x.fillStyle = '#f4f2ea'; x.fillRect(5, 0, 3, h); x.fillRect(w - 8, 0, 3, h); x.fillRect(w / 2 - 2, 0, 4, h * 0.4); })
    : (yas || sha)
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = yas ? '#3a3644' : '#25223a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 160; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(w * 0.25, 0, w * 0.1, h); x.fillRect(w * 0.65, 0, w * 0.1, h); x.fillStyle = '#f6efe6'; x.fillRect(3, 0, 3, h); x.fillRect(w - 6, 0, 3, h); if (sha) { x.fillRect(w / 2 - 2, 0, 4, h * 0.45); } })
    : forest
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = '#9a7548'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(70,45,20,.35)'; x.fillRect(w * 0.22, 0, w * 0.14, h); x.fillRect(w * 0.64, 0, w * 0.14, h);
      for (let i = 0; i < 140; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,230,180,.18)' : 'rgba(60,40,20,.25)'; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      x.fillStyle = '#ffe9a8'; x.fillRect(w / 2 - 2, 0, 4, h * 0.45); })
    : ctex(128, 128, (x, w, h) => { x.fillStyle = '#262244'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 120; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      x.fillStyle = '#2fd5ff'; x.fillRect(4, 0, 4, h); x.fillRect(w - 8, 0, 4, h); x.fillStyle = '#ffe9a8'; x.fillRect(w / 2 - 3, 0, 6, h * 0.55); });
  const curbTex = desert ? ctex(32, 64, (x, w, h) => { x.fillStyle = '#3e2c20'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const r = 1 + Math.random() * 3; x.fillStyle = ['#4a3628', '#2e2018', '#5a4232', '#241610'][i % 4]; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r, r * 0.7, 0, 0, 7); x.fill(); } })
    : country // Bankett: Schotter mit Grasflecken
    ? ctex(32, 64, (x, w, h) => { x.fillStyle = '#9b927c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(60,50,40,.35)' : 'rgba(230,220,200,.35)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(80,120,50,.7)'; x.fillRect(w * 0.6 + Math.random() * w * 0.4, Math.random() * h, 3, 4); } })
    : (yas || sha)
    ? ctex(32, 64, (x, w, h) => { x.fillStyle = '#f6efe6'; x.fillRect(0, 0, w, h); x.fillStyle = yas ? '#e8233a' : '#ff2e9a'; x.fillRect(0, 0, w, h / 2); })
    : forest
    ? ctex(32, 64, (x, w, h) => { x.fillStyle = '#6b4423'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#e8a23a'; x.fillRect(0, h / 2, w, h / 2); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, h / 2 - 2, w, 3); x.fillRect(0, h - 2, w, 3); })
    : ctex(32, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#ff2e9a'; x.fillRect(0, h / 2, w, h / 2); });
  const surf = o => (country ? new T.MeshLambertMaterial(Object.assign({}, o, dsd)) : basic(o)); // Landstraße: beleuchtet
  const roadMesh = ribbon(-ROAD, ROAD, 0.03, 16, surf({ map: roadTex }));
  ribbon(ROAD, ROAD + 1.1, 0.05, 2, surf({ map: curbTex }));
  ribbon(-ROAD - 1.1, -ROAD, 0.05, 2, surf({ map: curbTex }));
  // Boden
  const groundTex = desert
    ? ctex(256, 256, (x, w, h) => { x.fillStyle = '#80583a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(235,175,115,.18)' : 'rgba(55,25,12,.3)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
      for (let i = 0; i < 160; i++) { const px = Math.random() * w, py = Math.random() * h, r = 1.5 + Math.random() * 3.5; x.fillStyle = 'rgba(30,14,8,.4)'; x.beginPath(); x.ellipse(px + 1, py + 1, r, r * .7, 0, 0, 7); x.fill(); x.fillStyle = ['#8a5a3c', '#b8845a', '#6a4430', '#a07050'][i % 4]; x.beginPath(); x.ellipse(px, py, r, r * .7, 0, 0, 7); x.fill(); }
      for (let i = 0; i < 14; i++) { x.strokeStyle = 'rgba(25,10,5,.5)'; x.lineWidth = 1; x.beginPath(); let cx = Math.random() * w, cy = Math.random() * h; x.moveTo(cx, cy); for (let j = 0; j < 6; j++) { cx += (Math.random() - 0.5) * 24; cy += (Math.random() - 0.5) * 24; x.lineTo(cx, cy); } x.stroke(); } }, 1800 / 14, 1800 / 14)
    : country
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = GRASS; x.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,200,.10)' : 'rgba(20,50,10,.14)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 0, 7); x.fill(); }
      for (let i = 0; i < 10; i++) { x.fillStyle = ['#ffe36a', '#ffffff', '#ff9ad2'][i % 3]; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 1800 / 12, 1800 / 12)
    : yas
    ? ctex(128, 128, (x, w, h) => { x.fillStyle = '#c9a46a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,240,200,.25)' : 'rgba(120,80,40,.18)'; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2); } }, 1800 / 10, 1800 / 10)
    : sha ? ctex(128, 128, (x, w, h) => { x.fillStyle = '#2a2638'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a3550'; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); x.fillStyle = 'rgba(255,255,255,.03)'; for (let i = 0; i < 80; i++) x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }, 1800 / 6, 1800 / 6)
    : forest
    ? floorTex(1800 / 22)
    : ctex(128, 128, (x, w, h) => { x.fillStyle = '#14102b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2fd5ff'; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); x.strokeStyle = 'rgba(255,46,154,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); }, 1800 / 8, 1800 / 8);
  const groundMat = basic({ map: groundTex });

  // Nähe zur Strecke (für Platzierung der Dinge)
  const sub = []; for (let i = 0; i < N; i += 2) sub.push(PTS[i]);
  const dist2Track = (x, z) => { let m = 1e9; for (const p of sub) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); };
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; PTS.forEach(p => { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); });
  // eigene Landschaft (Yas Marina, Shanghai): schneidet Wasser ins Gelände und setzt danach ihre Objekte
  const M0 = 520, land = SCENERY[def.biome] ? SCENERY[def.biome]({ def, group, jump: JUMP, gap: GAPF, PTS, TAN, LEFT, HS, N, DS, ROAD, KS, dist2Track, ground: { x0: bx0 - M0, x1: bx1 + M0, z0: bz0 - M0, z1: bz1 + M0 } }) : null;

  // Gelände: Höhe folgt der Strecke (nächster Punkt), läuft nach außen flach aus
  const hFar = (hMin + hMax) / 2 - 0.3; // Gelände läuft sanft auf die mittlere Streckenhöhe aus (keine Wände neben tiefen Streckenstücken)
  const SI = []; for (let i = 0; i < N; i += 2) SI.push(i);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function groundH(x, z) {
    // gewichtetes Mittel der Streckenhöhen (nahe Punkte zählen stark): keine Sprünge zwischen Streckenabschnitten, an der Straße exakt Streckenhöhe
    let m = 1e18, sw = 0, sh = 0; for (const i of SI) { const p = PTS[i], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; const w = 1 / (d * d * d + 1); sw += w; sh += w * HS[i]; }
    const w = sstep(ROAD + 10, ROAD + 220, Math.sqrt(m)), h = (sh / sw - 0.3) * (1 - w) + hFar * w; return land ? land.groundMod(x, z, h) : h;
  }
  {
    const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, wx = bx1 - bx0 + 2 * M0, wz = bz1 - bz0 + 2 * M0, nx = Math.ceil(wx / 7), nz = Math.ceil(wz / 7);
    const g = new T.PlaneGeometry(wx, wz, nx, nz).rotateX(-Math.PI / 2); const pa = g.attributes.position, ua = g.attributes.uv;
    const gc = land && land.groundColor, col = gc ? new Float32Array(pa.count * 3) : null, cc = new T.Color();
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + cx, z = pa.getZ(i) + cz, y = groundH(x, z); pa.setXYZ(i, x, y, z); ua.setXY(i, (x - 60) / 1800 + 0.5, 0.5 - (z + 40) / 1800); if (gc) { gc(x, z, y, cc); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } }
    if (gc) g.setAttribute('color', new T.BufferAttribute(col, 3));
    // land.groundTex: eigene Bodentextur der Landschaft (Schwanensee: Foto-Gras)
    g.computeVertexNormals(); const gm = new T.Mesh(g, gc ? new T.MeshLambertMaterial({ map: (land && land.groundTex) || groundTex, vertexColors: true }) : groundMat); gm.frustumCulled = false; group.add(gm); gm.frustumCulled = false; group.add(gm);
    const far = new T.Mesh(new T.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), groundMat); far.position.set(60, hMin - 6, -40); if (!land) group.add(far);
  }
  if (land && land.roadMap) { roadMesh.material.map = land.roadMap; roadMesh.material.needsUpdate = true; } // eigene Fahrbahn der Landschaft (Schwanensee: Foto-Asphalt)
  if (land) land.build(groundH);

  // Start/Ziel-Torbogen
  {
    const p = PTS[0], t = TAN[0], yaw = Math.atan2(t.x, t.z);
    const sl = new T.Mesh(new T.PlaneGeometry(ROAD * 2, 1.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: ctex(64, 16, x => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#07030f'; x.fillRect(i * 8, j * 8, 8, 8); } }) }));
    sl.position.set(p.x, 0.07, p.z); sl.rotation.y = yaw; group.add(sl);
    const arch = new T.Group(); arch.position.set(p.x, 0, p.z); arch.rotation.y = yaw;
    const W = ROAD + 2.2, pm = toon(0x39414f);
    [-1, 1].forEach(s => { const c = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 9, 8), pm); c.position.set(s * W, 4.5, 0); inked(arch, c, 0.08); });
    const bannerTex = ctex(256, 64, (x, w, h) => { x.fillStyle = '#07030f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd21f'; x.font = '900 40px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START · ZIEL', w / 2, h / 2 + 2); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff' : '#ff2e9a'; x.fillRect(i * 16, 0, 16, 6); x.fillRect(i * 16, h - 6, 16, 6); } });
    const bn = new T.Mesh(new T.BoxGeometry(W * 2 + 1.2, 2.2, 0.5), [toon(0x1a1730), toon(0x1a1730), toon(0x1a1730), toon(0x1a1730), new T.MeshBasicMaterial({ map: bannerTex }), new T.MeshBasicMaterial({ map: bannerTex })]);
    bn.position.set(0, 8.4, 0); inked(arch, bn, 0.04); group.add(arch);
  }

  // Bodenwellen (Stadt: Gelb, Wald: Wurzeln)
  const BUMP_H = 0.3, BUMP_R = 1.5;
  const bumpGeo = new T.CylinderGeometry(1, 1, 2 * ROAD, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  const bumpMat = rural ? toon(0x6b4423, { emissive: 0x1a0d04 }) : toon(0xffb21a, { emissive: 0x7a4a00 });
  const bumps = [];
  (country ? [] : [0.17, 0.42, 0.68, 0.88]).forEach(f => { // Landstraßen ohne Bodenwellen (sahen aus wie Balken quer über der Straße)
    let i = Math.floor(N * f); for (let k = 0; k < 40 && KS[(i + k) % N] > 0.004; k++) i = (i + 1) % N;
    if (JUMP && Math.abs(((i - JUMP.g0 + N + N / 2) % N) - N / 2) * DS < 320) return; // keine Bodenwelle im Sprung-Anlauf
    const p = PTS[i], t = TAN[i]; const m = new T.Mesh(bumpGeo, bumpMat); m.scale.set(1, BUMP_H, BUMP_R); m.position.set(p.x, HS[i], p.z); m.rotation.y = Math.atan2(t.x, t.z); group.add(m);
    bumps.push({ x: p.x, z: p.z, tx: t.x, tz: t.z, s: i * DS });
  });
  const bumpAt = (wx, wz) => { let h = 0; for (const b of bumps) { const dx = wx - b.x, dz = wz - b.z; const d = dx * b.tx + dz * b.tz; const lat = Math.abs(dx * (-b.tz) + dz * b.tx); if (lat < ROAD && Math.abs(d) < BUMP_R) h = Math.max(h, BUMP_H * Math.sqrt(1 - (d / BUMP_R) * (d / BUMP_R))); } return h; };

  // Lichter am Rand
  const poleMat = new T.MeshBasicMaterial({ color: 0xffe9a8 }); const posts = [];
  for (let i = 0; i < N; i += rural ? 20 : 14) {
    if (GAPF[i] || (country && land)) continue; // Landstraßen mit eigener Landschaft setzen Leitpfosten statt Laternen
    const s = (i / 14 | 0) % 2 ? 1 : -1; const p = PTS[i], l = LEFT[i];
    const g = new T.Group(); g.position.set(p.x + l.x * (ROAD + 3.2) * s, (rural ? 2.4 : 3.5) + HS[i], p.z + l.z * (ROAD + 3.2) * s);
    g.add(new T.Mesh(new T.CylinderGeometry(0.1, 0.14, rural ? 4.8 : 7, 6), rural ? toon(0x6b4423) : M.dark));
    const h = new T.Mesh(new T.SphereGeometry(0.4, 10, 8), poleMat); h.position.y = rural ? 2.6 : 3.7; g.add(h);
    const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: rural ? 0xffb050 : 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); gl.scale.set(rural ? 7 : 9, rural ? 7 : 9, 1); gl.position.y = rural ? 2.6 : 3.7; g.add(gl);
    g.userData.glow = gl; group.add(g); posts.push(g);
  }

  // Ruhiger Höhepunkt (Grand Prix der Sonntagsfahrt): von marks.calm0 bis marks.calm1, Art def.calmKind, Wegmarken marks.cps (z. B. Kehren)
  let CALMZ = null, CLEAR = null;
  if (def.marks && def.marks.calm0 != null) { const near = k => { const c = def.ctrl[k]; let mi = 0, m = 1e18; PTS.forEach((p, i) => { const d = (p.x - c[0] * def.scale) ** 2 + (p.z - c[1] * def.scale) ** 2; if (d < m) { m = d; mi = i; } }); return mi; };
    const a = near(def.marks.calm0), b = near(def.marks.calm1); CALMZ = { s0: a * DS, s1: b * DS, i0: a, i1: b, kind: def.calmKind || 'steady', cps: (def.marks.cps || []).map(k => near(k) * DS).sort((x, y) => x - y) };
    // Lichtung im Wald: dort keine Bäume
    const cl = []; for (let i = a - 8; i <= (b < a ? b + N : b) + 8; i += 2) cl.push(PTS[((i % N) + N) % N]); CLEAR = (x, z) => cl.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 55 * 55); }
  // Zonen: langsam wechselnde Landschaft (Stadt: Hochhausviertel und niedrige Viertel, Wald: dichter Forst und Lichtungen)
  const zn = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.0105 + 1.3) * Math.sin(z * 0.0127 + 2.1) + 0.25 * Math.sin((x + z) * 0.021);
  const glowing = []; // Materialien, die nachts leuchten (Pilze, Fenster)
  let towerMat = null, cloudGroup = null;
  if (def.biome === 'city') {
    // Hochhäuser
    const winTex = ctex(64, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { if (Math.random() < .45) { x.fillStyle = Math.random() < .2 ? '#ff2e9a' : '#48e8ff'; x.fillRect(c * 10 + 3, r * 8 + 2, 6, 4); } } }, 2, 3);
    towerMat = new T.MeshToonMaterial({ color: 0x201a45, gradientMap, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 1 });
    const spots = [];
    for (let i = 0; i < N; i += 7) [-1, 1].forEach(s => { const l = LEFT[i], p = PTS[i]; const o = (ROAD + 16 + hash(i, s) * 48) * s; const x = p.x + l.x * o, z = p.z + l.z * o; if (dist2Track(x, z) > ROAD + 14 && spots.every(q => Math.hypot(q[0] - x, q[1] - z) > 24)) spots.push([x, z]); });
    for (let k = 0; k < 360; k++) { const x = bx0 - 120 + hash(k, 1) * (bx1 - bx0 + 240), z = bz0 - 120 + hash(k, 2) * (bz1 - bz0 + 240); if (dist2Track(x, z) > ROAD + 16 && spots.every(q => Math.hypot(q[0] - x, q[1] - z) > 26)) spots.push([x, z]); }
    spots.forEach((q, i) => { const hh = (10 + hash(i, 5) * 52) * (0.35 + 1.1 * clamp(zn(q[0], q[1]), 0, 1)), w = 12 + hash(i, 6) * 16, d = 12 + hash(i, 7) * 16; const t = new T.Mesh(new T.BoxGeometry(w, hh, d), towerMat); t.position.set(q[0], hh / 2 + groundH(q[0], q[1]) - 1, q[1]); t.rotation.y = hash(i, 9) * 0.6; group.add(t); });
  } else if (forest) {
    // Wald: Bäume, Felsen, Pilze (alles mit Instanzen, Konturen als zweite Instanz)
    const treePos = [], taken = new Map(); const cell = 5;
    const free = (x, z) => { const kx = Math.floor(x / cell), kz = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = taken.get((kx + a) + ',' + (kz + b)); if (v && v.some(q => Math.hypot(q[0] - x, q[1] - z) < 5.5)) return false; } return true; };
    const take = (x, z) => { const key = Math.floor(x / cell) + ',' + Math.floor(z / cell); if (!taken.has(key)) taken.set(key, []); taken.get(key).push([x, z]); };
    for (let i = 0; i < N; i += 2) [-1, 1].forEach(s => { for (let k = 0; k < 2; k++) { const l = LEFT[i], p = PTS[i]; const o = (ROAD + 5 + hash(i, s * 3 + k) * 22) * s; const x = p.x + l.x * o, z = p.z + l.z * o; if (dist2Track(x, z) > ROAD + 4.5 && free(x, z) && !(CLEAR && CLEAR(x, z)) && (zn(x, z) < 0.62 || hash(i, k + 90) < 0.3)) { take(x, z); treePos.push([x, z]); } } });
    for (let k = 0; k < 14000 && treePos.length < 2400; k++) { const x = bx0 - 160 + hash(k, 11) * (bx1 - bx0 + 320), z = bz0 - 160 + hash(k, 12) * (bz1 - bz0 + 320); if (dist2Track(x, z) > ROAD + 6 && free(x, z) && !(CLEAR && CLEAR(x, z)) && (zn(x, z) < 0.62 || hash(k, 91) < 0.12)) { take(x, z); treePos.push([x, z]); } }
    const mPine = [], mBroad = [], cPine = [], cBroad = []; const dummy = new T.Object3D(); const inkP = [], inkB = [];
    treePos.forEach((q, i) => {
      const sc = 0.8 + hash(i, 21) * 0.9; dummy.position.set(q[0], groundH(q[0], q[1]) - 0.2, q[1]); dummy.rotation.set(0, hash(i, 22) * 6.28, 0); dummy.scale.set(sc, sc * (0.9 + hash(i, 23) * 0.4), sc); dummy.updateMatrix();
      const m = dummy.matrix.clone(); dummy.scale.multiplyScalar(1.07); dummy.updateMatrix(); const mi = dummy.matrix.clone();
      const col = new T.Color().setHSL(0.3 + hash(i, 24) * 0.06, 0.38, 0.5 + hash(i, 25) * 0.2);
      if (hash(i, 26) < 0.68) { mPine.push(m); inkP.push(mi); cPine.push(col); } else { mBroad.push(m); inkB.push(mi); cBroad.push(new T.Color().setHSL(0.2 + hash(i, 24) * 0.08, 0.45, 0.56 + hash(i, 25) * 0.2)); }
    });
    const trunkMat = new T.MeshLambertMaterial({ color: 0xffffff, map: barkTex() });
    const trunkP = instanced(trunkGeo(), trunkMat, mPine), trunkB = instanced(trunkGeo(), trunkMat, mBroad);
    group.add(trunkP, trunkB);
    const leafMat = new T.MeshLambertMaterial({ color: 0xffffff, map: leafTex(), side: T.DoubleSide });   // Natürlicher Wald (wald-real.js, Stage 0.31.0): ohne Konturen, mit Laub- und Nadeltextur
    group.add(instanced(pineGeo(1), leafMat, mPine, cPine));
    group.add(instanced(broadGeo(3), leafMat, mBroad, cBroad));
    // Felsen
    const rockM = [], rockI = []; for (let k = 0; k < 200 && rockM.length < 110; k++) { const x = bx0 - 120 + hash(k, 31) * (bx1 - bx0 + 240), z = bz0 - 120 + hash(k, 32) * (bz1 - bz0 + 240); if (dist2Track(x, z) > ROAD + 3) { const sc = 0.8 + hash(k, 33) * 2.2; dummy.position.set(x, sc * 0.4 + groundH(x, z), z); dummy.rotation.set(hash(k, 34), hash(k, 35) * 6, 0); dummy.scale.set(sc, sc * 0.7, sc); dummy.updateMatrix(); rockM.push(dummy.matrix.clone()); dummy.scale.multiplyScalar(1.08); dummy.updateMatrix(); rockI.push(dummy.matrix.clone()); } }
    const rg = new T.DodecahedronGeometry(1.2, 0); group.add(instanced(rg, toon(0x8c93a8), rockM), instanced(rg, INK, rockI));
    // Leuchtpilze am Rand: Hut und Stiel
    const mushM = [], mushI = [], mushC = [];
    for (let i = 3; i < N; i += 9) { const s = hash(i, 41) < 0.5 ? 1 : -1, l = LEFT[i], p = PTS[i]; const o = (ROAD + 2.6 + hash(i, 42) * 5) * s; const sc = 1.1 + hash(i, 43) * 1.8; dummy.position.set(p.x + l.x * o, groundH(p.x + l.x * o, p.z + l.z * o), p.z + l.z * o); dummy.rotation.set(0, hash(i, 44) * 6, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix(); mushM.push(dummy.matrix.clone()); dummy.scale.multiplyScalar(1.07); dummy.updateMatrix(); mushI.push(dummy.matrix.clone()); mushC.push(new T.Color().setHSL(hash(i, 45) < 0.5 ? 0.0 : 0.82, 0.8, 0.5)); }
    const capMat = new T.MeshToonMaterial({ color: 0xffffff, gradientMap, emissive: 0x552211, emissiveIntensity: 0.4 }); glowing.push({ m: capMat, day: 0.15, night: 1.4 });
    const stem = new T.CylinderGeometry(0.28, 0.38, 1.1, 8).translate(0, 0.55, 0), cap = new T.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.0, 0);
    const stemMat = toon(0xf3ead8);
    group.add(instanced(stem, stemMat, mushM), instanced(cap, capMat, mushM, mushC), instanced(cap, INK, mushI));
    // Hügel am Horizont: stehen weit genug außerhalb (Abstand zur Strecke und zum Gelände), nebelfrei, damit man ihre Silhouette sieht
    const hillMat = new T.MeshToonMaterial({ color: 0x4a8a3a, gradientMap, fog: false });
    const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2; let rTrack = 0; PTS.forEach(p => { rTrack = Math.max(rTrack, Math.hypot(p.x - cx, p.z - cz)); });
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + hash(k, 51); const sc = 60 + hash(k, 53) * 50, r = rTrack + sc * 1.6 + 220 + hash(k, 52) * 60; const h = new T.Mesh(new T.SphereGeometry(1, 14, 8), hillMat); h.scale.set(sc * 1.6, sc * 0.75, sc * 1.6); h.position.set(cx + Math.cos(a) * r, hFar - sc * 0.35, cz + Math.sin(a) * r); group.add(h); }
    // Wolken
    cloudGroup = new T.Group(); const cm = new T.MeshToonMaterial({ color: 0xffffff, gradientMap });
    for (let k = 0; k < 16; k++) { const g = new T.Group(); for (let j = 0; j < 4; j++) { const b = new T.Mesh(new T.SphereGeometry(1, 10, 8), cm); b.scale.set(14 + hash(k, j) * 8, 7 + hash(j, k) * 3, 10); b.position.set(j * 14 - 20, hash(k + j, 3) * 4, hash(j, k) * 4); g.add(b); } g.position.set(cx - 400 + hash(k, 61) * 800, 110 + hash(k, 62) * 50, cz - 400 + hash(k, 63) * 800); cloudGroup.add(g); }
    group.add(cloudGroup);
  }

  const addon = ADDONS[def.id] ? ADDONS[def.id]({ def, group, PTS, TAN, LEFT, HS, KS, N, DS, ROAD, gap: GAPF, dist2Track, groundH, ground: { x0: bx0 - M0, x1: bx1 + M0, z0: bz0 - M0, z1: bz1 + M0 } }) : null;

  // Sterne, Glühwürmchen
  const stars = (() => { const g = new T.BufferGeometry(); const p = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) { const u = Math.random() * Math.PI * 2, v = Math.random() * 1.3, r = 650; p[i * 3] = Math.cos(u) * Math.sin(v) * r; p[i * 3 + 1] = Math.cos(v) * r; p[i * 3 + 2] = Math.sin(u) * Math.sin(v) * r; } g.setAttribute('position', new T.BufferAttribute(p, 3)); return new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })); })();
  group.add(stars);
  const FF = 160, ffGeo = new T.BufferGeometry(), ffPos = new Float32Array(FF * 3);
  for (let i = 0; i < FF; i++) { ffPos[i * 3] = (Math.random() - .5) * 90; ffPos[i * 3 + 1] = 0.5 + Math.random() * 7; ffPos[i * 3 + 2] = (Math.random() - .5) * 90; }
  ffGeo.setAttribute('position', new T.BufferAttribute(ffPos, 3));
  const ffMat = new T.PointsMaterial({ color: forest ? 0xffe98a : 0xc6ff9a, size: 0.5, map: glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  const fireflies = new T.Points(ffGeo, ffMat); fireflies.frustumCulled = false; group.add(fireflies);

  softenWorld(group, INK);   // weiche Schattierung, keine Konturen (Stage 0.37.0)
  muteWorld(group);   // Weltfarben dämpfen, vor dem Himmel (Stage 0.32.0)
  const skyDome = makeSky(); group.add(skyDome.mesh);
  let night = def.defaultNight;
  function theme(n, ctx) {
    night = n; const sc = ctx.scene;
    const sky = forest ? (n ? 0x0b1233 : 0x9fbfd6) : (n ? 0x120a30 : 0x8cc4f0);
    sc.background = new T.Color(sky); sc.fog = new T.Fog(forest ? (n ? 0x24346a : 0xc9d8dc) : (n ? 0x2c2b6e : sky), n ? 45 : (forest ? 60 : 120), n ? 340 : (forest ? 380 : 480));
    ctx.hemi.intensity = n ? 0.75 : 1.1; ctx.hemi.color.set(n ? 0x8aa0ff : 0xffffff); ctx.hemi.groundColor.set(forest ? (n ? 0x10301a : 0x5a8a3a) : (n ? 0x1a1030 : 0x7a6aa0));
    ctx.sun.intensity = n ? 0.7 : 1.0; ctx.sun.color.set(n ? 0xb9a8ff : 0xfff2d6);
    stars.visible = n; ffMat.opacity = n ? 0.9 : 0;
    if (towerMat) { towerMat.emissiveIntensity = n ? 1 : 0; towerMat.color.set(n ? 0x201a45 : 0x6a5fa8); }
    glowing.forEach(g => { g.m.emissiveIntensity = n ? g.night : g.day; });
    if (cloudGroup) cloudGroup.visible = !n;
    basics.forEach(m => m.color.set(n ? 0x7a7aa8 : 0xffffff));
    poleMat.color.set(n ? 0xffe9a8 : 0xd8d0c0); posts.forEach(p => { p.userData.glow.visible = n; });
    if (land) land.theme(n, ctx);
    if (addon) addon.theme(n, ctx);
    // Himmelskuppel: Horizont = Dunstfarbe der Welt (Stage 0.32.0)
    { const fogC = sc.fog ? sc.fog.color : sc.background; applySky(skyDome, fogC.getHex(), n, ctx.sun && ctx.sun.position); sc.background = fogC.clone(); }
    if (ctx.camera) { ctx.camera.far = land ? land.far : 900; ctx.camera.updateProjectionMatrix(); }
  }
  function update(px, pz, t, dt, py, duel, player) {
    skyDome.mesh.position.set(px, py || 0, pz); skyDome.mat.uniforms.time.value = t; stars.position.set(px, 0, pz); fireflies.position.y = py || 0;
    const pa = ffGeo.attributes.position;
    for (let i = 0; i < FF; i++) { let x = pa.array[i * 3], z = pa.array[i * 3 + 2]; x += Math.sin(t * 0.7 + i) * dt * 0.5; const dx = x - px, dz = z - pz; if (dx > 45) x -= 90; else if (dx < -45) x += 90; if (dz > 45) z -= 90; else if (dz < -45) z += 90; pa.array[i * 3] = x; pa.array[i * 3 + 2] = z; pa.array[i * 3 + 1] += Math.sin(t * 1.1 + i * 2) * dt * 0.3; }
    pa.needsUpdate = true;
    if (land) land.update(px, pz, t, dt, duel, py || 0, player);
    if (addon) addon.update(px, pz, t, dt, duel, py || 0, player);
  }
  // Minikarte: Umrisse auf 0..1
  let mx0 = 1e9, mx1 = -1e9, mz0 = 1e9, mz1 = -1e9; PTS.forEach(p => { mx0 = Math.min(mx0, p.x); mx1 = Math.max(mx1, p.x); mz0 = Math.min(mz0, p.z); mz1 = Math.max(mz1, p.z); });
  const mscale = Math.max(mx1 - mx0, mz1 - mz0);
  const mini = (x, z, w, h, pad) => [pad + (x - mx0) / mscale * (w - 2 * pad) + ((w - 2 * pad) - (mx1 - mx0) / mscale * (w - 2 * pad)) / 2, pad + (z - mz0) / mscale * (h - 2 * pad) + ((h - 2 * pad) - (mz1 - mz0) / mscale * (h - 2 * pad)) / 2];
  function drawMini(ctx, w, h, pad, lineCol) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); PTS.forEach((p, i) => { const q = mini(p.x, p.z, w, h, pad); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath();
    ctx.strokeStyle = '#07030f'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = lineCol || '#8d83b5'; ctx.lineWidth = 5; ctx.stroke();
    const s0 = mini(PTS[0].x, PTS[0].z, w, h, pad); ctx.fillStyle = '#fff'; ctx.fillRect(s0[0] - 2, s0[1] - 6, 4, 12);
  }
  let minClear = 1e9; for (let i = 0; i < N; i += 3) for (let j = i + 1; j < N; j += 3) { const di = Math.min(j - i, N - (j - i)); if (di < N / 12) continue; minClear = Math.min(minClear, Math.hypot(PTS[i].x - PTS[j].x, PTS[i].z - PTS[j].z)); }
  // Sprint gegen die Achterbahn: von der ersten zur letzten Markierung der langen Geraden (nur Strecken mit marks.back0/back1)
  let SPRINT = null;
  if (def.marks && def.marks.back0 != null) { const near = k => { const c = def.ctrl[k]; let mi = 0, m = 1e18; PTS.forEach((p, i) => { const d = (p.x - c[0] * def.scale) ** 2 + (p.z - c[1] * def.scale) ** 2; if (d < m) { m = d; mi = i; } }); return mi; };
    const a = near(def.marks.back0), b = near(def.marks.back1); SPRINT = { s0: a * DS, s1: (b < a ? b + N : b) * DS, i0: a, i1: b }; }
  if (!country) addTrackDetail({ group, PTS, TAN, LEFT, HS, N, DS, LEN, ROAD, KS, GAPF, basic, def }); // Landstraßen der Sonntagsfahrt bringen ihre eigenen Details mit
  if (SPRINT) addSprintFinish(group, at, SPRINT, ROAD); // Ziellinie für den Sprint gegen die Achterbahn
  return { def, group, skyDome, stars, weather: land && land.weather, fixedNight: land ? land.fixedNight : undefined, sunPhase: land ? land.sunPhase : undefined, // Landschaft kann Wetter und feste Tageszeit vorgeben (Schwanensee-Varianten)
    jump: JUMP, sprint: SPRINT, calm: CALMZ, calmFx: (land && land.calmFx) || (addon && addon.calmFx) || null, look: (land && land.look) || null, trainPos: land && land.trainPos ? land.trainPos : null, N, LEN, DS, ROAD, HS, PTS, TAN, LEFT, KS, at, kmaxAhead, bumps, bumpAt, theme, update, drawMini, mini, info: { len: Math.round(LEN), hoehe: +(hMax - hMin).toFixed(1), maxSteigung: +(gMax * 100).toFixed(1), minR: +(1 / Math.max(...KS)).toFixed(1), clear: +minClear.toFixed(1) }, defaultNight: def.defaultNight };
}

// Vorschau „Gegenwind“ (Idee I-08) im Look des Party-Spiels: Fahrzeuge und Fahrer aus party/rig.js, Neon-Allee, Sturm mit Gesicht.
// Die Regeln stehen in gegenwind.js (getestet), hier nur Darstellung, Ton und ein vereinfachtes Rennen.
import { GW, createGW, forceOffer, stepGW, inBand, bandText, offerChance, pickTargets, applyStorm, stormLevel, stormGrade, stormSpeed } from './gegenwind.js';
import { speedAt } from '../party/duel.js';
import { Trainer } from '../party/trainer.js';
import { Rig } from '../party/rig.js';
import { toon, inked, ball, box, glowTex, clamp } from '../party/vehicles.js';
import { Sfx } from '../party/storm-sfx.js';
import { miniCloud, evilCloud, drawWind } from '../party/storm-fx.js';

const $ = id => document.getElementById(id);
const rng = Math.random;
const trainer = new Trainer();

// ---------- Rennen (vereinfacht: eine lange, gerade Neon-Allee ohne Runden) ----------
// id, Name, Farbe, Fahrzeug (Index in VEH), Spur (x in m)
const NAMES = [['du', 'Du', 0xffe14a, 2, 1.15], ['mira', 'Mira', 0x48e8ff, 1, -1.15], ['tobi', 'Tobi', 0xff2e9a, 3, 3.4], ['kai', 'Kai', 0xc6ff3d, 0, -3.4]];
const S = { riders: [] };
function reset() {
  Object.assign(S, { t: 0, auto: S.auto || 'off', manual: S.manual ?? 0.95, gw: createGW(rng, GW, 6), log: [], card: null, flashA: 0, flashB: 0, simT: 0, simLast: -1, shots: [] });
  S.riders.forEach((r, i) => { r.pos = i ? 230 + i * 85 + Math.random() * 25 : 0; r.v = 22; r.rel = 0.95; r.immuneUntil = 0; r.stormStart = -99; r.stormEnd = -99; r.laughAt = -99; });
  log('Rennen gestartet. Du liegst hinten. Eine Challenge kommt zufällig (erster Wurf in 6 s).');
}
const me = () => S.riders[0];
const shownR = () => S.riders.find(r => r.id === $('who').value) || S.riders[1];
const byPos = () => [...S.riders].sort((a, b) => b.pos - a.pos);
const rankOf = r => byPos().indexOf(r) + 1;
const stormT = r => S.t - r.stormStart;
const inStorm = r => S.t >= r.stormStart && S.t < r.stormEnd;
const lvOf = r => (r && inStorm(r) ? stormLevel(stormT(r)) : 0);
function log(m) { const t = S.t || 0, mm = Math.floor(t / 60), ss = String(Math.floor(t % 60)).padStart(2, '0'); S.log.unshift(`<b>${mm}:${ss}</b> ${m}`); S.log.length = Math.min(S.log.length, 40); $('log').innerHTML = S.log.join('<br>'); }
const ftp = () => Math.max(80, +$('ftp').value || 250);

function myRel() {
  const tr = trainer.read();
  if (trainer.connected && tr.fresh && S.auto === 'off') return tr.watts / ftp();
  const ty = S.gw.type, aim = ty.hi === Infinity ? ty.lo + 0.12 : (ty.lo + ty.hi) / 2, wob = ty.hi === Infinity ? 0.05 : 0.02, act = S.gw.phase === 'offer' || S.gw.phase === 'hold';
  if (S.auto === 'win') return act ? aim + Math.sin(S.t * 3) * wob : 0.95;
  if (S.auto === 'lose') return S.gw.phase === 'offer' || (S.gw.phase === 'hold' && S.gw.hold < ty.holdS * 0.35) ? aim : S.gw.phase === 'hold' ? (ty.hi === Infinity ? 1.2 : 1.0) : 0.95;
  return S.manual;
}

function stormOn(r, from) {
  applyStorm(r, S.t); r.laughAt = S.t;
  if (r === me()) S.flashA = 1; if (r === shownR()) S.flashB = 1;
  if (r === me() || r === shownR()) { Sfx.laugh(); Sfx.thunder(0.9); }
  log(`🌪️ Sturm trifft <b>${r.name}</b>${from ? ' (von ' + from + ')' : ''}: +${GW.peakGrade} % am Trainer für ${GW.stormS} s.`);
}

function step(dt) {
  S.t += dt; const n = S.riders.length, m = me();
  m.rel = myRel();
  for (const r of S.riders) {
    if (r !== m) r.rel = r.base + Math.sin(S.t * 0.4 + r.ph) * 0.05;
    const f = inStorm(r) ? stormSpeed(stormT(r)) : 1, vt = speedAt(r.rel, 1) * f, v0 = r.v;
    r.v += Math.max(-6, Math.min(4.8, (vt - r.v) * 1.2)) * dt; r.pos += r.v * dt; r.ax = (r.v - v0) / Math.max(dt, 1e-3);
  }
  const ev = stepGW(S.gw, dt, { rank: rankOf(m), n, rel: m.rel }, rng);
  for (const e of ev) {
    if (e === 'offer') { Sfx.jingle(); log(`⚡ Challenge eingeblendet: ${S.gw.type.name}, ${bandText(S.gw.type)} FTP für ${S.gw.type.holdS} s.`); }
    if (e === 'start') log('Losgetreten, die 30 s laufen.');
    if (e === 'expire') { S.card = { kind: 'bad', until: S.t + 3, ico: '⌛', t: 'ZU SPÄT', big: 'Challenge verfallen', sub: 'Die nächste kommt zufällig.' }; Sfx.fail(); log('Angebot verfallen.'); }
    if (e === 'fail') { S.card = { kind: 'bad', until: S.t + 3.5, ico: '💨', t: 'PUFFER AUFGEBRAUCHT', big: 'Kein Sturm diesmal', sub: 'Nächste Chance kommt zufällig, frühestens in 60 s.' }; Sfx.fail(); log('Challenge gescheitert.'); }
    if (e === 'success') {
      const ids = pickTargets(S.riders, 'du', S.t), tg = ids.map(id => S.riders.find(r => r.id === id));
      Sfx.success();
      if (!tg.length) { S.card = { kind: 'good', until: S.t + 4, ico: '🏁', t: 'GESCHAFFT', big: 'Niemand mehr vor dir', sub: 'Du hast beim Sprint alle überholt, der Sturm verpufft.' }; log('Challenge geschafft, aber niemand mehr vor dir.'); }
      else {
        S.card = { kind: 'good', until: S.t + 4, ico: '🌪️', t: 'GESCHAFFT', big: 'Sturm ist unterwegs!', sub: 'Trifft: ' + tg.map(r => r.name).join(', ') };
        log(`Challenge geschafft! Sturm fliegt zu ${tg.map(r => r.name).join(', ')}.`); Sfx.whoosh();
        // Der Sturm fliegt sichtbar nach vorn; wer weit vorn ist, wird etwas später getroffen
        tg.forEach((r, i) => S.shots.push({ to: r, t: 0, dur: 1.1 + i * 0.25 }));
      }
    }
  }
  for (const s of S.shots) { s.t += dt; if (s.t >= s.dur && !s.hit) { s.hit = true; stormOn(s.to, 'Du'); } }
  S.shots = S.shots.filter(s => !s.hit || s.t < s.dur + 0.1);
  // Sturmwind hörbar, solange die gezeigte Person oder du im Sturm steckt
  const lv = Math.max(lvOf(m), lvOf(shownR()));
  if (lv > 0) { Sfx.windStart(); Sfx.setWind(lv); } else if (Sfx.windNode) Sfx.windStop();
  // eigener Trainer: Steigung alle 0,5 s nachführen, am Ende zurück auf flach
  if (trainer.connected && trainer.cp) {
    S.simT -= dt; const g = inStorm(m) ? Math.round(stormGrade(stormT(m)) * 10) / 10 : 0;
    if (S.simT <= 0 && g !== S.simLast) { S.simT = 0.5; trainer.setSim(g, 0).then(ok => { if (ok) S.simLast = g; }); }
  }
  // zufällige Blitze im Sturm
  for (const [r, k] of [[m, 'flashA'], [shownR(), 'flashB']]) if (Math.random() < dt * 0.6 * lvOf(r)) { S[k] = 1; Sfx.thunder(0.3 + Math.random() * 0.5); }
  S.flashA = Math.max(0, S.flashA - dt * 2.5); S.flashB = Math.max(0, S.flashB - dt * 2.5);
}

// ---------- 3D-Welt im Look des Party-Spiels ----------
const T = window.THREE;
const SL = 30; // Länge eines Straßenstücks in m
const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
let W = null;

function buildWorld() {
  const scene = new T.Scene(); scene.fog = new T.Fog(0x2a0f55, 40, 320);
  const hemi = new T.HemisphereLight(0x9a8cff, 0x1a1030, 0.95), dir = new T.DirectionalLight(0xfff0f8, 0.55); dir.position.set(6, 14, 8); scene.add(hemi, dir);
  // Himmel als Kuppel, folgt der Kamera; dazu eine Synthwave-Sonne am Horizont
  const dome = new T.Mesh(new T.SphereGeometry(460, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { storm: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float storm; uniform float flash; varying float vy;
      void main(){ float h = clamp(vy,0.0,1.0);
        vec3 calm = mix(vec3(1.0,0.36,0.62), vec3(0.29,0.08,0.43), smoothstep(0.0,0.22,h)); calm = mix(calm, vec3(0.09,0.03,0.22), smoothstep(0.22,0.7,h));
        vec3 st = mix(vec3(0.16,0.13,0.26), vec3(0.03,0.02,0.07), smoothstep(0.0,0.5,h));
        vec3 c = mix(calm, st, storm) + flash * vec3(0.75,0.72,1.0); gl_FragColor = vec4(c,1.0); }`,
  }));
  const sky = new T.Group(); sky.add(dome); scene.add(sky);
  const sunTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe14a'); gr.addColorStop(1, '#ff2e9a'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const y = h * 0.55 + i * 15, hh = 3 + i * 1.6; g.fillRect(0, y, w, hh); } });
  const sun = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false })); sun.position.set(0, 28, -440); sky.add(sun);
  const sp = []; for (let i = 0; i < 700; i++) { const a = hash(i, 1) * Math.PI * 2, e = 0.12 + hash(i, 2) * 1.3, r = 440; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(sp, 3)), new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true }));
  sky.add(stars);

  // Texturen: Straße, Fenster, Leuchtschilder
  const roadTex = canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#1d1936'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#48e8ff'; g.fillRect(6, 0, 7, h); g.fillStyle = '#ff2e9a'; g.fillRect(w - 13, 0, 7, h);
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const x of [w * 0.28, w * 0.72]) for (let y = 0; y < h; y += 256) g.fillRect(x - 3, y + 40, 6, 120);
    g.fillStyle = '#ffe14a'; for (let y = 0; y < h; y += 256) g.fillRect(w / 2 - 4, y + 20, 8, 170);
  });
  const winTex = [0, 1, 2].map(k => canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#100b26'; g.fillRect(0, 0, w, h); const cols = [['#48e8ff', '#7ff3ff'], ['#ff2e9a', '#ff8fd0'], ['#ffe14a', '#fff2b0']][k];
    for (let y = 6; y < h - 6; y += 12) for (let x = 6; x < w - 6; x += 14) { const r = Math.random(); g.fillStyle = r < 0.35 ? cols[0] : r < 0.5 ? cols[1] : '#1a1438'; g.fillRect(x, y, 9, 7); }
  }));
  const signs = ['WATT!', 'ZONE 2', 'FTP', 'SPRINT', 'WHATZZZ UP?', 'KADENZ', 'NITRO', '150 %'].map((txt, i) => canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#07030f'; g.fillRect(0, 0, w, h); const c = ['#48e8ff', '#ff2e9a', '#ffe14a', '#c6ff3d'][i % 4];
    g.strokeStyle = c; g.lineWidth = 8; g.shadowColor = c; g.shadowBlur = 24; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = c; g.font = '900 86px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4);
  }));
  const unit = new T.BoxGeometry(1, 1, 1), plane = new T.PlaneGeometry(1, 1);
  const mat = {
    road: new T.MeshLambertMaterial({ map: roadTex }), ground: new T.MeshLambertMaterial({ color: 0x0c0a1c }), walk: toon(0x2b2350), curbC: new T.MeshBasicMaterial({ color: 0x48e8ff }), curbP: new T.MeshBasicMaterial({ color: 0xff2e9a }),
    pole: toon(0x2a2545), lamp: new T.MeshBasicMaterial({ color: 0xfff2b0 }),
    bld: winTex.map(t => toon(0x1a1438, { emissive: 0xffffff, emissiveMap: t })), far: toon(0x140f2c), rim: [0x48e8ff, 0xff2e9a, 0xffe14a].map(c => new T.MeshBasicMaterial({ color: c })),
    sign: signs.map(t => new T.MeshBasicMaterial({ map: t })), glow: new T.SpriteMaterial({ map: glowTex, color: 0xfff2b0, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }),
  };
  const mk = (geo, m, sx, sy, sz, x, y, z) => { const o = new T.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
  function slot(i) {
    const g = new T.Group(); g.position.z = -(i * SL + SL / 2);
    const road = mk(plane, mat.road, 10.6, SL, 1, 0, 0, 0); road.rotation.x = -Math.PI / 2; g.add(road);
    const gr = mk(plane, mat.ground, 260, SL, 1, 0, -0.03, 0); gr.rotation.x = -Math.PI / 2; g.add(gr);
    for (const s of [-1, 1]) {
      g.add(mk(unit, mat.walk, 3.2, 0.25, SL, s * 6.9, 0.12, 0), mk(unit, s < 0 ? mat.curbC : mat.curbP, 0.14, 0.14, SL, s * 5.35, 0.18, 0));
      // Häuserzeile: 1 bis 2 Blöcke je Seite, mit Fensterlicht, Dachkante und Tusche-Umriss wie die Fahrzeuge
      let z = -SL / 2 + 1;
      while (z < SL / 2 - 4) {
        const k = Math.floor(hash(i, z + s * 7) * 3), d = 8 + hash(i, z * 3 + s) * 10, wdt = 7 + hash(i, z + s * 3) * 9, h = 9 + Math.pow(hash(i, z * 5 + s), 1.6) * 42, x = s * (9.6 + wdt / 2 + hash(i, z - s) * 2.5);
        const dd = Math.min(d, SL / 2 - 1 - z), cz = z + dd / 2, b = mk(unit, mat.bld[k], wdt, h, dd, x, h / 2, cz);
        inked(g, b, 0.35 / Math.max(wdt, h)); g.add(mk(unit, mat.rim[k], wdt + 0.3, 0.35, dd + 0.3, x, h, cz));
        if (hash(i, z + s * 11) < 0.22 && h > 14) { const sg = mk(plane, mat.sign[Math.floor(hash(i, z * 9 + s) * mat.sign.length)], 7, 2.2, 1, x - s * (wdt / 2 + 0.05), Math.min(h - 3, 7 + hash(i, s) * 6), cz); sg.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sg); }
        z += dd + 1.5 + hash(i, z + 13) * 2;
      }
      // Laterne
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
        const lx = s * 5.9; g.add(mk(unit, mat.pole, 0.18, 6.5, 0.18, lx, 3.25, 0), mk(unit, mat.pole, 1.6, 0.14, 0.14, lx - s * 0.8, 6.4, 0), mk(unit, mat.lamp, 0.7, 0.18, 0.4, lx - s * 1.5, 6.3, 0));
        const gl = new T.Sprite(mat.glow); gl.position.set(lx - s * 1.5, 6.1, 0); gl.scale.setScalar(4.5); g.add(gl);
      }
      // ferne Hochhäuser als Silhouette
      if (hash(i, s * 5) < 0.6) { const h = 40 + hash(i, s * 9) * 90, wd = 12 + hash(i, s * 2) * 14, x = s * (45 + hash(i, s * 4) * 60), b = mk(unit, mat.far, wd, h, wd, x, h / 2, 0); g.add(b, mk(unit, mat.rim[Math.floor(hash(i, s) * 3)], wd + 0.4, 0.6, wd + 0.4, x, h, 0)); }
    }
    return g;
  }
  const slots = new Map();
  function ensure(views) {
    const need = new Set(); for (const p of views) for (let i = Math.floor((p - 40) / SL); i <= Math.floor((p + 330) / SL); i++) need.add(i);
    for (const [i, g] of slots) if (!need.has(i)) { scene.remove(g); slots.delete(i); }
    for (const i of need) if (!slots.has(i)) { const g = slot(i); slots.set(i, g); scene.add(g); }
  }

  // Fahrer
  const nameTag = (txt, col) => { const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = 'rgba(5,3,18,.85)'; g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 16); g.fill(); g.stroke(); g.fillStyle = '#' + col.toString(16).padStart(6, '0'); g.font = '900 38px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.6, 0.65, 1); s.renderOrder = 5; return s; };
  for (const [id, name, color, vi, lane] of NAMES) {
    const rig = new Rig(vi, { color, soft: 0.3 }); scene.add(rig.root);
    const r = { id, name, color, lane, rig, base: 0.97 + Math.random() * 0.04, ph: Math.random() * 6, tag: nameTag(name, color), mini: miniCloud() };
    r.tag.position.set(0, 3.4, 0); rig.root.add(r.tag); r.mini.position.set(0, 5, 0); rig.root.add(r.mini);
    S.riders.push(r);
  }

  // Sturm: Gewitterwolke mit Gesicht, Regen, Windlinien, Blitz (wird je Ansicht vor die Kamera gesetzt)
  const evil = evilCloud(); scene.add(evil.g);
  const N = 320, rp = new Float32Array(N * 6), rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rp, 3)), new T.LineBasicMaterial({ color: 0xb8c4ff, transparent: true, opacity: 0.55 }));
  const drops = Array.from({ length: N }, () => [Math.random() * 50 - 25, Math.random() * 20, Math.random() * 60 - 52]); rain.frustumCulled = false; scene.add(rain);
  const NW = 40, wp = new Float32Array(NW * 6), wind = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(wp, 3)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }));
  const side = () => (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 9), streaks = Array.from({ length: NW }, () => [side(), 0.4 + Math.random() * 4, Math.random() * 70 - 60, 2 + Math.random() * 5]); wind.frustumCulled = false; scene.add(wind);
  const bp = new Float32Array(16 * 3), bolt = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(bp, 3)), new T.LineBasicMaterial({ color: 0xffffff })); bolt.frustumCulled = false; scene.add(bolt);
  const boltGlow = new T.PointLight(0xc8b8ff, 0, 120, 1.5); scene.add(boltGlow);
  const shotG = new T.Group(); scene.add(shotG);
  // Böen: helle Streifen und bunte Papierfetzen, die aus dem Mund der Wolke auf den Fahrer zu blasen (Koordinaten relativ zur Kamera)
  const gustG = new T.Group(); scene.add(gustG);
  // Wind-Kringel im Comic-Stil: geschwungene Linie mit Locke am Ende, weiß mit dunklem Rand
  const swoosh = canvasTex(256, 128, (g, w, h) => {
    const path = () => { g.beginPath(); g.moveTo(10, 78); g.bezierCurveTo(70, 40, 130, 100, 180, 64); g.bezierCurveTo(215, 40, 240, 70, 222, 88); g.bezierCurveTo(205, 104, 186, 84, 200, 72); };
    g.lineCap = 'round'; g.strokeStyle = 'rgba(7,3,15,.9)'; g.lineWidth = 16; path(); g.stroke(); g.strokeStyle = '#f2f8ff'; g.lineWidth = 8; path(); g.stroke();
    g.strokeStyle = 'rgba(7,3,15,.9)'; g.lineWidth = 12; g.beginPath(); g.moveTo(40, 30); g.bezierCurveTo(90, 12, 120, 44, 160, 26); g.stroke(); g.strokeStyle = '#d8ecff'; g.lineWidth = 5; g.stroke();
  });
  const gustM = { opacity: 0 };
  const gusts = Array.from({ length: 28 }, (_, i) => { const debris = true, m = debris ? new T.Mesh(new T.PlaneGeometry(0.35, 0.22), new T.MeshBasicMaterial({ color: [0xff2e9a, 0x48e8ff, 0xffe14a, 0xc6ff3d][i % 4], side: T.DoubleSide, fog: false })) : new T.Sprite(new T.SpriteMaterial({ map: swoosh, transparent: true, depthWrite: false, fog: false, rotation: (Math.random() - 0.5) * 0.8 })); gustG.add(m); return { m, debris, u: Math.random(), spd: 0.7 + Math.random() * 0.6, ex: 0, ey: 0, sz: 1.2 + Math.random() * 1.6, sp: Math.random() * 10 }; });
  gustG.visible = false;
  W = { gustG, gusts, gustM, mat, scene, hemi, dir, sky, dome, sun, stars, ensure, evil, rain, rp, drops, wind, wp, streaks, bolt, bp, boltGlow, shotG, cam: new T.PerspectiveCamera(60, 16 / 9, 0.1, 900) };
}

function renderView(rend, cv, view, flash) {
  const r = cv.getBoundingClientRect(); if (!r.width) return; const w = Math.round(r.width), h = Math.round(r.height);
  if (rend.domElement.width !== Math.round(w * rend.getPixelRatio()) || rend.domElement.height !== Math.round(h * rend.getPixelRatio())) rend.setSize(w, h, false);
  const c = W.cam; c.aspect = w / h; c.updateProjectionMatrix();
  const lv = lvOf(view), st = stormT(view), t = S.t, sh = lv * 0.12;
  const cx = view.lane * 0.55, cz = -view.pos + 7.2;
  c.position.set(cx + Math.sin(t * 31) * sh, 3.1 + Math.sin(t * 27) * sh, cz); c.lookAt(cx, 1.3, -view.pos - 12);
  // Licht, Nebel, Himmel
  const k = lv;
  W.scene.fog.color.setRGB(0.165 * (1 - k) + 0.04 * k + flash * 0.5, 0.06 * (1 - k) + 0.03 * k + flash * 0.5, 0.33 * (1 - k) + 0.09 * k + flash * 0.55);
  W.scene.fog.near = 40 - 25 * k; W.scene.fog.far = 320 - 190 * k;
  W.hemi.intensity = 0.95 - 0.5 * k + flash * 2.2; W.dir.intensity = 0.55 * (1 - k) + flash;
  W.sky.position.copy(c.position); W.dome.material.uniforms.storm.value = k; W.dome.material.uniforms.flash.value = flash * 0.8;
  W.sun.material.opacity = 1 - k; W.stars.material.opacity = 1 - k;
  for (const m of W.mat.bld) m.emissiveIntensity = 1 - 0.65 * k + flash * 0.5; for (const m of [...W.mat.rim, ...W.mat.sign, W.mat.curbC, W.mat.curbP]) { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).multiplyScalar(1 - 0.55 * k); }
  W.mat.glow.opacity = 0.55 * (1 - 0.6 * k);
  // Wolken über den Köpfen: für alle, außer über dem eigenen Kopf
  for (const x of S.riders) { x.mini.visible = inStorm(x) && x !== view; x.tag.visible = x !== view; }
  // große Wolke, Regen, Wind, Blitz
  const show = k > 0.01; W.evil.g.visible = W.rain.visible = W.wind.visible = show;
  if (show) {
    const laugh = Math.max(0, 1 - (t - view.laughAt) / 3.2), bob = Math.sin(t * 24) * 0.35 * laugh;
    W.evil.g.position.set(cx - 1.2, 8.6 + bob + (1 - k) * 8, -view.pos - 30); W.evil.g.scale.setScalar(0.45 + 0.6 * k); W.evil.g.lookAt(c.position);
    const blowing = t - view.laughAt > 2.6; W.evil.mouth.visible = !blowing; W.evil.blowM.visible = blowing;
    W.evil.mouth.scale.set(1, 0.35 + 0.65 * laugh * (0.5 + 0.5 * Math.abs(Math.sin(t * 24))), 1); W.evil.glow.intensity = 0.35 + 0.25 * Math.sin(t * 6);
    const puff = blowing ? 1 + 0.06 * Math.sin(t * 5) : 1; W.evil.face.scale.set(puff, 1 / Math.sqrt(puff), puff); W.evil.blowM.scale.setScalar(0.9 + 0.25 * Math.abs(Math.sin(t * 5)));
    // Böen aus dem Mund auf die Kamera zu (relativ zur Kamera, damit beide Ansichten dieselben Teilchen nutzen)
    W.gustG.visible = true; W.gustG.position.copy(c.position); const mouthW = W.evil.blowM.localToWorld(new T.Vector3()).sub(c.position), gk = k * (blowing ? 1 : 0.35);
    for (const q of W.gusts) {
      const u = q.u, a = mouthW, b = new T.Vector3(q.ex, q.ey, 2.5), p = a.clone().lerp(b, u); q.m.position.copy(p);
      if (q.debris) { q.m.rotation.set(t * 7 + q.sp, t * 5 + q.sp, 0); q.m.scale.setScalar(0.3 + u * 0.9); q.m.visible = gk > 0.05 && u > 0.3; }
      else { const sc = q.sz * (0.25 + u * 1.6); q.m.scale.set(sc * 2, sc, 1); q.m.material.opacity = gk * Math.min(1, u * 4) * Math.min(1, (1 - u) * 5); q.m.visible = gk > 0.02; }
    }
    W.rain.position.set(c.position.x, 0, c.position.z); W.wind.position.set(c.position.x, 0, c.position.z);
    W.rain.material.opacity = 0.22 * k; W.wind.material.opacity = 0.28 * k;
  }
  if (!show) W.gustG.visible = false;
  W.bolt.visible = flash > 0.7; W.boltGlow.intensity = flash * 3;
  if (W.bolt.visible) { let x = cx + (Math.random() - 0.5) * 20, y = 13, z = -view.pos - 34 - Math.random() * 10; for (let i = 0; i < 16; i++) { W.bp.set([x, y, z], i * 3); y -= 0.9; x += (Math.random() - 0.5) * 1.6; } W.bolt.geometry.attributes.position.needsUpdate = true; W.boltGlow.position.set(x, 8, z); }
  rend.render(W.scene, c);
  let mx = 0.5, my = 0.25, gk = 0;
  if (show) { const p = W.evil.blowM.localToWorld(new T.Vector3()).project(c); mx = (p.x + 1) / 2; my = (1 - p.y) / 2; gk = k * (t - view.laughAt > 2.6 ? 1 : 0.35); }
  drawWind(cv.parentElement.querySelector('.wind'), mx, my, gk, S.t);
  // Sprechblase über dem Wolkenmund
  const bub = cv.parentElement.querySelector('.bubble'), on = show && t - view.laughAt > 0.25 && t - view.laughAt < 3.4;
  bub.classList.toggle('on', on);
  if (on) { const p = W.evil.face.localToWorld(new T.Vector3(-6.5, 3.4, 0)).project(c); bub.style.left = ((p.x + 1) / 2 * 100) + '%'; bub.style.top = ((1 - p.y) / 2 * 100) + '%'; }
}

function animate(dt) {
  const t = S.t, m = me();
  W.ensure([m.pos, shownR().pos]);
  for (const q of W.gusts) { q.u += dt * q.spd * 0.9; if (q.u > 1) { q.u = 0; const a = Math.random() * Math.PI * 2, rr = 1 + Math.random() * 6; q.ex = Math.cos(a) * rr; q.ey = 1.2 + Math.abs(Math.sin(a)) * rr * 0.6; } }
  for (const r of S.riders) {
    // Der Sturm bläst das Fahrzeug sichtbar zurück (bis gut 2 m, in Böen), es fährt dabei weiter; die Kamera bleibt an der echten Position
    const lv = lvOf(r), back = lv * (1.0 + 0.5 * Math.sin(t * 2.3 + r.ph) + 0.25 * Math.sin(t * 7.1));
    r.rig.root.position.set(r.lane + lv * 0.25 * Math.sin(t * 3.3 + r.ph), 0, -r.pos + back); r.rig.root.rotation.x = 0.06 * lv * (0.7 + 0.3 * Math.sin(t * 6));
        r.rig.update({ v: r.v, ax: clamp(r.ax || 0, -6, 6), alat: inStorm(r) ? Math.sin(t * 9) * 3 * lvOf(r) : 0, steer: inStorm(r) ? Math.sin(t * 7) * 0.25 * lvOf(r) : 0, boost: false /* wer die Challenge fährt oder schafft, bekommt keinen Rückenwind und keinen Boost (Kevin, 07.12.2026) */, shield: false, sog: false }, dt, true);
    if (r.mini.visible || inStorm(r)) { const rr = r.mini.userData.rain, a = rr.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) - dt * 6; if (y < -3.2) y = -0.6; a.setY(i, y); a.setY(i + 1, y - 0.6); } a.needsUpdate = true; r.mini.position.y = 5 + Math.sin(t * 3 + r.ph) * 0.15; }
  }
  // Regen fällt schräg auf die Kamera zu (Gegenwind), Windlinien rauschen vorbei
  if (W.rain.visible || lvOf(m) > 0 || lvOf(shownR()) > 0) {
    for (let i = 0; i < W.drops.length; i++) { const d = W.drops[i]; d[1] -= dt * 26; d[2] += dt * 9; if (d[1] < 0) { d[1] = 20; d[0] = Math.random() * 50 - 25; d[2] = Math.random() * 60 - 52; } if (d[2] > 8) d[2] -= 60; W.rp.set([d[0], d[1], d[2], d[0], d[1] + 1.4, d[2] - 0.5], i * 6); }
    W.rain.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < W.streaks.length; i++) { const s = W.streaks[i]; s[2] += dt * 55; if (s[2] > 9) { s[2] = -60; s[0] = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 9); } W.wp.set([s[0], s[1], s[2], s[0], s[1], s[2] - s[3]], i * 6); }
    W.wind.geometry.attributes.position.needsUpdate = true;
  }
  // fliegende Sturmwolken vom Auslöser zu den Zielen
  while (W.shotG.children.length < S.shots.length) { const g = miniCloud(); g.visible = true; g.userData.rain.visible = false; const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xb04aff, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(5); g.add(s); W.shotG.add(g); }
  W.shotG.children.forEach((g, i) => { const s = S.shots[i]; g.visible = !!s && !s.hit; if (!g.visible) return; const u = Math.min(1, s.t / s.dur), a = new T.Vector3(m.lane, 2.5, -m.pos), b = new T.Vector3(s.to.lane, 5, -s.to.pos); g.position.lerpVectors(a, b, u); g.position.y += Math.sin(Math.PI * u) * 7; g.rotation.y = t * 8; g.scale.setScalar(0.7 + u * 0.6); });
}

// ---------- Anzeige ----------
function rankHtml(view) { const list = byPos(), top = list[0].pos; return list.map((r, i) => `<div class="${r === view ? 'me' : ''}"><span>${i + 1}. ${r.name}${inStorm(r) ? ' 🌪️' : ''}</span><span>${i ? '−' + Math.round(top - r.pos) + ' m' : ''}</span></div>`).join(''); }
const fmt = x => x.toFixed(1).replace('.', ',');
const ring = (frac, col, num) => `<div class="ring"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="31" fill="rgba(0,0,0,.45)" stroke="#000" stroke-width="10"/><circle cx="37" cy="37" r="31" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(194.8 * Math.max(0, Math.min(1, frac))).toFixed(1)} 999"/></svg><div class="n">${num}</div></div>`;

function hud() {
  const m = me(), gw = S.gw, n = S.riders.length, rk = rankOf(m), pct = Math.round(m.rel * 100), pctS = Math.round(gw.relS * 100);
  $('meTitle').textContent = `Platz ${rk} von ${n}`; $('rank').innerHTML = rankHtml(m);
  $('pw').textContent = `${pct} % FTP · ${Math.round(m.rel * ftp())} W`; $('pwBar').style.width = Math.min(100, pct / 2.5) + '%'; $('pwBar').style.background = gw.phase !== 'idle' && inBand(gw.relS, gw.type) ? 'var(--lime)' : 'var(--cy)';
  const ty = gw.type, band = $('pwBand'); band.style.display = gw.phase === 'idle' ? 'none' : 'block'; band.style.left = (ty.lo / 2.5 * 100) + '%'; band.style.width = ((Math.min(ty.hi, 2.5) - ty.lo) / 2.5 * 100) + '%';
  const card = $('card');
  const sprint = ty.hi === Infinity, big = sprint ? Math.round(ty.lo * 100) + ' %' : Math.round(ty.lo * 100) + '–' + Math.round(ty.hi * 100) + ' %', watt = sprint ? 'ab ' + Math.round(ty.lo * ftp()) + ' W' : Math.round(ty.lo * ftp()) + ' bis ' + Math.round(ty.hi * ftp()) + ' W';
  const ICO = { sprint: '⚡', steady: '🎯', easy: '🍃' }, HINT = { sprint: 'Volle Kraft!', steady: 'Gleichmäßig bleiben, nicht drüber!', easy: 'Locker rollen, nicht aufhören!' };
  if (gw.phase === 'offer') { card.className = 'hud card on'; card.innerHTML = `<div class="t">${ICO[ty.id]} GEGENWIND-CHALLENGE · ${ty.name.toUpperCase()}</div><div class="cw">${ring(gw.wait / GW.acceptS, '#ffe14a', Math.ceil(gw.wait))}<div><div class="pct">${big}</div><div class="big">deiner FTP · ${ty.holdS} s halten</div><div class="sub">= ${watt} · ${HINT[ty.id]} · jetzt ${pctS} %</div></div></div>`; }
  else if (gw.phase === 'hold') { const ok = inBand(gw.relS, ty), hi = gw.relS > ty.hi; card.className = 'hud card on ' + (ok ? 'good' : 'bad'); card.innerHTML = `<div class="t">${ok ? (sprint ? '🔥 HALTEN!' : '✅ IM BAND, WEITER SO') : hi ? '⚠️ ZU VIEL, RAUS AUS DEM DRUCK!' : '⚠️ MEHR DRUCK!'}</div><div class="cw">${ring(gw.hold / ty.holdS, ok ? '#c6ff3d' : '#ff4a4a', Math.ceil(ty.holdS - gw.hold))}<div style="flex:1"><div class="pct" style="color:${ok ? 'var(--lime)' : 'var(--red)'}">${pctS} %</div><div class="sub">Ziel ${bandText(ty)} · Puffer ${fmt(Math.max(0, ty.graceS - gw.below))} s</div><div class="bar grace" style="height:8px"><i style="width:${Math.max(0, 1 - gw.below / ty.graceS) * 100}%"></i></div></div></div>`; }
  else if (S.card && S.t < S.card.until) { const c = S.card; card.className = 'hud card on ' + c.kind; card.innerHTML = `<div class="t">${c.t}</div><div class="cw"><div class="ico">${c.ico}</div><div><div class="big">${c.big}</div><div class="sub">${c.sub}</div></div></div>`; }
  else card.className = 'hud card';
  const ch = offerChance(rk, n);
  $('dbg').textContent = `Platz ${rk}/${n} · Chance pro Wurf ${Math.round(ch * 100)} % · ` + (gw.phase === 'idle' ? (gw.cooldown > 0 ? `Pause noch ${Math.ceil(gw.cooldown)} s · ` : '') + `nächster Wurf in ${Math.ceil(gw.untilCheck)} s` : 'Challenge läuft') + (trainer.connected ? ` · Trainer ${Math.round(trainer.read().watts)} W` : '');
  for (const [r, side] of [[m, 'A'], [shownR(), 'B']]) {
    const on = inStorm(r), st = on ? stormT(r) : 0, gr = on ? stormGrade(st) : 0;
    $('storm' + side).className = 'hud storm' + (on && st < 2.6 ? ' on' : ''); $('res' + side).className = 'hud res' + (on ? ' on' : ''); $('vig' + side).classList.toggle('on', on);
    if (on) { $('storm' + side + 'Sub').textContent = r === m ? 'Ein Sturm erwischt dich!' : 'von Du! Dein Widerstand steigt'; $('res' + side + 'T').textContent = `Widerstand +${fmt(gr)} % · noch ${Math.ceil(GW.stormS - st)} s`; $('res' + side + 'Bar').style.width = (gr / GW.peakGrade) * 100 + '%'; }
    $('stage' + side).classList.toggle('shake', on && stormLevel(st) > 0.6 && S.t - r.laughAt < 3);
  }
  $('rankB').innerHTML = rankHtml(shownR());
}

// ---------- Bedienung ----------
function setAuto(a) { S.auto = a; document.querySelectorAll('[data-auto]').forEach(b => b.classList.toggle('on', b.dataset.auto === a)); }
document.querySelectorAll('[data-auto]').forEach(b => b.onclick = () => { Sfx.init(); setAuto(b.dataset.auto); });
const setManual = v => { S.manual = Math.max(0, Math.min(2.5, v)); $('pwr').value = Math.round(S.manual * 100); $('pwrV').textContent = Math.round(S.manual * 100) + ' %'; };
$('pwr').oninput = e => { setManual(+e.target.value / 100); setAuto('off'); };
const force = () => { Sfx.init(); if (S.gw.phase === 'idle') { const k = $('kind').value; forceOffer(S.gw, GW, k === 'zufall' ? null : k); Sfx.jingle(); log(`⚡ Challenge eingeblendet (von Hand): ${S.gw.type.name}, ${bandText(S.gw.type)} FTP für ${S.gw.type.holdS} s.`); } };
const selfStorm = () => { Sfx.init(); if (!inStorm(me())) stormOn(me(), 'Trainer-Test, nicht Teil des Spiels'); };
$('force').onclick = force; $('selfStorm').onclick = selfStorm;
$('snd').onclick = () => { Sfx.on = !Sfx.on; $('snd').classList.toggle('on', Sfx.on); $('snd').textContent = Sfx.on ? 'Ton an' : 'Ton aus'; if (!Sfx.on) Sfx.windStop(); };
$('reset').onclick = () => reset();
$('trainer').onclick = async () => { Sfx.init(); const ok = await trainer.connect('ctl'); if (ok) { await trainer.setSim(0, 0); log('Trainer gekoppelt, Widerstand flach. „Sturm auf mich“ drücken, um ihn zu spüren.'); } };
trainer.on(st => { $('trSt').textContent = st; });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowUp') { setManual(S.manual + 0.05); setAuto('off'); e.preventDefault(); }
  if (e.key === 'ArrowDown') { setManual(S.manual - 0.05); setAuto('off'); e.preventDefault(); }
  if (e.key === 'c' || e.key === 'C') force();
  if (e.key === 's' || e.key === 'S') selfStorm();
});
addEventListener('pointerdown', () => Sfx.init(), { once: true });
$('who').innerHTML = NAMES.slice(1).map(([id, n]) => `<option value="${id}">${n}</option>`).join('');
$('vals').innerHTML = [
  ...GW.types.map(t => ['Challenge ' + t.name, `${bandText(t)} FTP für ${t.holdS} s, ${t.graceS} s Puffer`]),
  ['Angebot', `zufällig eine der drei Arten, ${GW.acceptS} s Zeit zum Einsteigen`],
  ['Zufall', `Wurf alle ${GW.checkMinS} bis ${GW.checkMaxS} s; Letzter ${GW.chanceLast * 100} %, Mitte bis ${GW.chanceBehind * 100} %, Erster 0 %`],
  ['Sturm', `${GW.stormS} s, +${GW.peakGrade} % Steigung am Trainer, ${GW.rampS} s weich hoch/runter, im Spiel ${Math.round((1 - GW.gameSlow) * 100)} % langsamer`],
  ['Ziele', 'alle, die beim Erfolg vor dem Auslöser liegen'],
  ['Pausen', `${GW.cooldownS} s nach einer Challenge, ${GW.immuneS} s Schutz nach einem Treffer`],
].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');

// ---------- Start ----------
buildWorld(); reset(); setManual(0.95);
const rA = new T.WebGLRenderer({ canvas: $('cvA'), antialias: true }), rB = new T.WebGLRenderer({ canvas: $('cvB'), antialias: true });
for (const r of [rA, rB]) r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
// Shader für Sturm, Wolken und Blitz schon beim Laden übersetzen, sonst stockt das Bild, wenn der Sturm zum ersten Mal kommt
{ const hid = [W.evil.g, W.rain, W.wind, W.gustG, W.bolt, ...S.riders.map(r => r.mini)]; hid.forEach(o => (o.visible = true)); W.cam.position.set(0, 3, 8); W.cam.lookAt(0, 1, -10); W.evil.g.position.set(0, 8, -20); W.boltGlow.intensity = 1;
  for (const r of [rA, rB]) { r.compile(W.scene, W.cam); r.render(W.scene, W.cam); } hid.forEach(o => (o.visible = false)); W.boltGlow.intensity = 0; }
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.paused) step(dt);
  animate(dt);
  renderView(rA, $('cvA'), me(), S.flashA);
  renderView(rB, $('cvB'), shownR(), S.flashB);
  hud(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__gw = { S, GW, step, force, selfStorm, setAuto, trainer, W: () => W };

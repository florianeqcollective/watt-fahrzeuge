// Raumfahrt-Modus (Entwurf): vier Strecken, Raumgleiter, Rennlogik aus dem Party-Spiel (Aufgaben, Windschatten,
// Hilfen nach Position, Leistungsmodell mit Kadenz und Gaengen). Darstellung: world.js, ships.js.
import { W, ZONES, TRACKS, SUN_DIR, buildTrack, buildTrackMesh, buildSky, buildZones, buildUfo, buildSection, buildBoostPad, UPDATERS, SECTION, SHARED, SPIN_TIME } from './world.js';
import { Ship, SHIPS as RENNER, AVATARS } from './ships.js';
import { FUN, FunShip } from './funships.js';
// Auswahl: zuerst die fuenf neuen Charakter-Maschinen (fuer das bestehende Spiel gedacht), dann die 50 Renner
const SHIPS = FUN.map((f, i) => ({ fun: i, name: f.name, tag: 'neu', base: f.base, color: f.color })).concat(RENNER);
const makeShip = (i, color, opts) => SHIPS[i].fun != null ? new FunShip(SHIPS[i].fun, color, opts) : new Ship(i - FUN.length, color, opts);
import { engineFor, curveAt, ENGINES } from '../party/engine.js';
import { speedAt } from '../party/duel.js';
import { SpaceMusic } from './music.js';
import { Race, Racer } from '../party/race.js';
import { RIDERS, GOALS, ZCOL, zoneOf, strength } from '../party/config.js';
import { VEH } from '../party/vehicles.js';
const T = THREE;
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (k, dt) => 1 - Math.exp(-k * dt);

// ------------------------------------------------------------------ Auswahl: Fahrzeug, Fahrer, Strecke
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : +v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher */ } } };
let selShip = clamp(Q.has('fz') ? +Q.get('fz') : store.get('wf_raumschiff', 0), 0, SHIPS.length - 1), selAv = clamp(Q.has('av') ? +Q.get('av') : store.get('wf_raumfahrer', 0), 0, AVATARS.length - 1);
async function showMenu() {
  $('load').classList.add('hidden'); $('menu').classList.add('on');
  const link = i => `?strecke=${i + 1}&fz=${selShip}&av=${selAv}`;
  const cards = TRACKS.map((t, i) => { const a = document.createElement('a'); a.href = link(i); a.className = 'card panel'; a.innerHTML = `<small>Strecke ${i + 1}</small><b>${t.name}</b><span>${t.sub}</span>`; $('cards').appendChild(a); return a; });
  const info = () => { const S = SHIPS[selShip], E = ENGINES[S.base] || ENGINES.wattbuggy; $('shipinfo').innerHTML = `<b>${S.name}${S.tag ? ' ' + S.tag : ''}</b> · Fahrwerte wie ${S.base} · Kennlinie: beste Drehzahl ${E.peak} U/min, Fenster ${E.w} · ${E.tal}`; cards.forEach((a, i) => { a.href = link(i); }); };
  AVATARS.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = i === selAv ? 'on' : ''; b.onclick = () => { selAv = i; store.set('wf_raumfahrer', i); [...$('avatars').children].forEach((c, k) => c.classList.toggle('on', k === i)); info(); }; $('avatars').appendChild(b); });
  // Vorschaubilder der 50 Fahrzeuge rendern
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(240, 140); r.setPixelRatio(1);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 240 / 140, 0.1, 100); cam.position.set(6.2, 3.0, -7.4); cam.lookAt(0, 0.45, 0.1);
  sc.add(new T.HemisphereLight(0xcfe4ff, 0x30304a, 0.9)); const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(4, 8, -3); sc.add(dl);
  const es = new T.Scene(), sk = buildSky(es); sk.material.uniforms.uTop.value.set(0x1a2a5a); sk.material.uniforms.uMid.value.set(0x5a6ab0); sk.material.uniforms.uLow.value.set(0xb0a0d0);
  const crt = new T.WebGLCubeRenderTarget(64), cc = new T.CubeCamera(1, 6000, crt); cc.update(r, es); sc.environment = new T.PMREMGenerator(r).fromCubemap(crt.texture).texture;
  const tiles = [];
  for (let i = 0; i < SHIPS.length; i++) {
    const ship = makeShip(i, SHIPS[i].color, { avatar: i % 4 }); ship.update({ v: 0, ax: 0, alat: 0 }, 0.016); sc.add(ship.root); r.render(sc, cam);
    const d = document.createElement('div'); d.className = 'ship' + (i === selShip ? ' on' : ''); d.innerHTML = `<img src="${r.domElement.toDataURL()}" alt=""><span>${SHIPS[i].name}${SHIPS[i].tag ? ' <i>' + SHIPS[i].tag + '</i>' : ''}</span>`;
    d.onclick = () => { selShip = i; store.set('wf_raumschiff', i); tiles.forEach((t, k) => t.classList.toggle('on', k === i)); info(); };
    $('ships').appendChild(d); tiles.push(d); sc.remove(ship.root);
    if (i % 6 === 5) await new Promise(q => setTimeout(q, 0));
  }
  r.dispose(); info();
}
if (!Q.has('strecke')) { await showMenu(); await new Promise(() => {}); }
const TI = clamp((+Q.get('strecke') || 1) - 1, 0, TRACKS.length - 1), DEF = TRACKS[TI];
$('load').textContent = DEF.name + ' lädt';
try { await document.fonts.load('84px "Faster One"'); } catch (e) { /* Ersatzschrift */ }
await new Promise(r => setTimeout(r, 30));

// ------------------------------------------------------------------ Renderer
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const PR = Math.min(devicePixelRatio || 1, Q.has('pr') ? +Q.get('pr') : 1.5);
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new T.Scene();
scene.fog = new T.Fog(0x40205f, 120, 1500);
const camera = new T.PerspectiveCamera(66, innerWidth / innerHeight, 0.3, 9000);
let composer = null, bloom = null;
if (!Q.has('nobloom') && T.EffectComposer && T.UnrealBloomPass) {
  const rt = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(innerWidth * PR, innerHeight * PR, { format: T.RGBAFormat }) : undefined;
  composer = new T.EffectComposer(renderer, rt);
  composer.addPass(new T.RenderPass(scene, camera));
  bloom = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.85);
  composer.addPass(bloom);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  if (composer) { composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth / 2, innerHeight / 2); }
});
const hemi = new T.HemisphereLight(0xffffff, 0x222244, 0.5);
const sun = new T.DirectionalLight(0xffffff, 1.15);
renderer.shadowMap.enabled = !Q.has('noshadow'); renderer.shadowMap.type = T.PCFSoftShadowMap;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); sun.shadow.bias = -0.0008;
scene.add(hemi, sun, sun.target);

// ------------------------------------------------------------------ Welt
const tr = buildTrack(DEF);
const trackG = buildTrackMesh(tr, scene);
const shadowCatch = new T.Mesh(trackG.children[0].geometry, new T.ShadowMaterial({ opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: T.DoubleSide }));
shadowCatch.receiveShadow = true; shadowCatch.frustumCulled = false; scene.add(shadowCatch);
const sky = buildSky(scene);
const zonesRoot = buildZones(tr, scene);

const zc = { top: new T.Color(), mid: new T.Color(), low: new T.Color(), fog: new T.Color(), key: new T.Color(), hs: new T.Color(), hg: new T.Color() };
const ZT = ZONES.map(Z => ({ top: new T.Color(Z.sky[0]), mid: new T.Color(Z.sky[1]), low: new T.Color(Z.sky[2]), fog: new T.Color(Z.fog), key: new T.Color(Z.key), hs: new T.Color(Z.hemi[0]), hg: new T.Color(Z.hemi[1]), amb: Z.amb == null ? 0.5 : Z.amb }));
let ambI = 0.5;
function applyZone(z, k) { for (const key in zc) zc[key].lerp(ZT[z][key], k); ambI += (ZT[z].amb - ambI) * k; }
applyZone(tr.Z[0], 1);
// Umgebungsspiegelung aus dem Himmel der aktuellen Zone
const pmrem = new T.PMREMGenerator(renderer), envScene = new T.Scene();
envScene.add(new T.Mesh(sky.geometry, sky.material));
const envLights = [1, -1].map(y => { const b = new T.Mesh(new T.SphereGeometry(300, 12, 8), new T.MeshBasicMaterial()); b.position.copy(SUN_DIR).multiplyScalar(y * 3000); envScene.add(b); return b; });
const cubeRT = new T.WebGLCubeRenderTarget(128, { generateMipmaps: false }), cubeCam = new T.CubeCamera(1, 6000, cubeRT); envScene.add(cubeCam);
let envRT = null, envT = 0;
function updateEnv() {
  sky.material.uniforms.uTop.value.copy(zc.top); sky.material.uniforms.uMid.value.copy(zc.mid); sky.material.uniforms.uLow.value.copy(zc.low);
  envLights[0].material.color.copy(zc.key); envLights[1].material.color.copy(zc.low);
  cubeCam.update(renderer, envScene);
  const rt = pmrem.fromCubemap(cubeRT.texture); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture;
}
updateEnv();

// ------------------------------------------------------------------ Strecke fuer die Rennlogik des Spiels
const F = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 };
const F2 = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 };
const wrap = s => ((s % tr.L) + tr.L) % tr.L;
const gameTrack = {
  LEN: tr.L, ROAD: W / 2, jump: null, calm: null, sprint: null, def: { quiet: false },
  at(s, o) { o = o || {}; tr.frame(s, F2); o.x = F2.p.x; o.y = F2.p.y; o.z = F2.p.z; o.tx = F2.t.x; o.tz = F2.t.z; o.lx = -F2.r.x; o.lz = -F2.r.z; o.yaw = Math.atan2(F2.t.x, F2.t.z); o.ks = tr.KS[Math.floor(wrap(s))]; o.g = F2.t.y; return o; },
  kmaxAhead(s, dist) { let m = 0; for (let d = 0; d < dist; d += 4) m = Math.max(m, Math.abs(tr.KS[Math.floor(wrap(s + d))])); return m; },
};
const LAPS = Q.has('runden') ? +Q.get('runden') : 3;
const race = new Race(gameTrack, { laps: LAPS, countdown: Q.has('nostart') ? 0.5 : 5 });
const FTP = Q.has('ftp') ? +Q.get('ftp') : 250;
// Fahrwerte und Motorkennlinie kommen vom Grundtyp des gewaehlten Fahrzeugs (ship.base), die Balance des Spiels bleibt
const vi = id => { const k = VEH.findIndex(v => v.id === id); return k < 0 ? VEH.findIndex(v => v.id === 'wattbuggy') : k; };
const others = SHIPS.map((_, i) => i).filter(i => i !== selShip).sort(() => Math.random() - 0.5);
const FIELD = ['Nova', 'Zora', 'Du', 'Kiko', 'Mira', 'Rex'].map((name, i) => name === 'Du' ? { name, ship: selShip, you: true, av: selAv } : { name, ship: others[i], av: (i * 3 + 1) % 4 });
const ships = new Map();
FIELD.forEach((f, i) => {
  const S = SHIPS[f.ship], base = RIDERS[(i * 3 + 1) % RIDERS.length], type = f.you ? Object.assign({}, RIDERS[3], { ftp: FTP }) : base;
  const r = race.add(new Racer({ id: 'r' + i, name: f.name, isPlayer: !!f.you, vi: vi(S.base), color: S.color, num: i + 1, type, ftp: type.ftp }));
  const ship = makeShip(f.ship, S.color, { lines: !!f.you, avatar: f.av }); scene.add(ship.root); ships.set(r, ship); r.shipName = S.name + (S.tag ? ' ' + S.tag : '');
});
race.grid();
const me = race.R.find(r => r.isPlayer);

// ------------------------------------------------------------------ Eingabe: Trainer-Ersatz per Tastatur
// ↑ ↓ Watt, Leertaste Antritt (180 % FTP wie im Spiel), 1/2/3 Aufgabe annehmen, A Auto-Fahrer. Test: U UFO-Jagd, B Blitzer.
let auto = Q.has('auto'), watt = Math.round(FTP * 0.85 / 10) * 10, camMode = Q.has('cam') ? +Q.get('cam') : 1;
const keys = {};
const music = new SpaceMusic(DEF.id);
const wake = () => { if (!Q.has('stumm')) music.start(); };
addEventListener('pointerdown', wake);
addEventListener('keydown', e => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  keys[e.key] = true; wake();
  if (e.key === 'ArrowUp') watt = Math.min(FTP * 2.4, watt + 10);
  if (e.key === 'ArrowDown') watt = Math.max(0, watt - 10);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { me.brain.gear = clamp(me.brain.gear + (e.key === 'ArrowRight' ? 1 : -1), 0, 12); me.brain.shiftCd = 6; }   // Gang von Hand: Drehzahl an die Kennlinie anpassen
  if (e.key === 'c' || e.key === 'C') camMode = camMode % 4 + 1;
  if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('nohud');
  if (e.key === 'a' || e.key === 'A') auto = !auto;
  if (e.key === 'm' || e.key === 'M') music.toggle();
  if ((e.key === 'u' || e.key === 'U') && race.t > 0) { if (ufo.mode === 'idle') ufo.force = true; else if (ufo.mode === 'chase') ufo.gap = 0; }      // Test: UFO-Jagd ausloesen, nochmal U = gefangen
  if ((e.key === 'b' || e.key === 'B') && race.t > 0) blitzMe();
  if (me.offer && '123'.includes(e.key)) { const k = me.offer.kinds[+e.key - 1]; if (k) race.accept(me, k); }
});
addEventListener('keyup', e => { keys[e.key] = false; });
if (Q.has('nohud')) document.body.classList.add('nohud');
function control() {
  me.autoPick = auto;
  if (auto) me.manualR = race.t < 0 ? (race.t > -1.2 ? 0.75 : 0) : ufo.mode === 'chase' ? 1.1 : me.sc && me.sc.in ? (me.v > SC.limit * 0.97 ? 0.3 : 0.62) : null;
  else if (race.t < 0) me.manualR = keys[' '] ? 1.5 : keys.ArrowUp ? watt / FTP : 0;        // vor dem Start steht man, bis man antritt
  else me.manualR = keys[' '] ? Math.max(1.8, watt / FTP) : watt / FTP;
  // Kadenz-Aufgabe: Mit Tastatur gibt es keine echte Trittfrequenz, darum schaltet das Modell passend (mit Trainer zaehlt die echte Kadenz)
  if (!auto && me.goal && me.goal.kind === 'cadence') { me.brain.cadPref = me.goal.cadT; if (Math.abs(me.last.cad - me.goal.cadT) > 9) me.brain.gear = me.brain.gearFor(me.v, me.goal.cadT); }
}

// ------------------------------------------------------------------ Anzeige
let popT = 0, tagT = 0, zoneShown = -1, zoneT = 0;
function pop(txt, col, dur) { const el = $('pop'); el.textContent = txt; el.style.color = col || '#ffe27a'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); popT = dur || 1.1; }
function tag(txt, col) { const el = $('tag'); el.textContent = txt; el.style.color = col || '#9fe8ff'; el.classList.add('on'); tagT = 2.6; }
race.listeners.push(e => {
  if (e.kind === 'go') pop('LOS', '#7affc8');
  else if (e.who === me) { if (e.kind === 'pass') pop(e.text, '#ffe27a'); else if (e.kind === 'finish') pop('ZIEL · PLATZ ' + me.place, '#7affc8', 3); else tag(e.text, e.kind === 'fail' ? '#ff8a9a' : e.kind === 'reward' ? '#ffe27a' : '#9fe8ff'); }
});

// ------------------------------------------------------------------ Raketenstart: im Mittel der letzten Sekunde ab 50 % FTP (klein) bis 70 % FTP (voll)
let startAcc = 0, startN = 0, started = false, countShown = 9;
function rocketStart(dt) {
  if (race.t < 0) {
    const n = Math.ceil(-race.t); if (n !== countShown && n <= 3) { countShown = n; pop(String(n), '#ffffff', 0.8); if (n === 2) tag('Antreten für den Raketenstart: ab 50 % FTP'); }
    if (race.t > -1) { startAcc += me.last.r * dt; startN += dt; }
  } else if (!started) {
    started = true; const q = clamp((startAcc / Math.max(startN, 1e-3) - 0.5) / 0.2, 0, 1), ok = startAcc / Math.max(startN, 1e-3) >= 0.5;
    if (ok) { me.fx.boost = 0.9 + 0.9 * q; me.fx.boostK = 0.4 + 0.5 * q; tag(q >= 1 ? 'Raketenstart!' : 'Guter Start!', '#ffe27a'); fovKick = 4 + 4 * q; }
  }
}

// ------------------------------------------------------------------ UFO-Jagd (Strecke Mondbasis)
// Ein UFO haengt sich hinter dich; sein Teleport-Schein wandert auf der Fahrbahn auf dich zu. Ab 100 % FTP ziehst du davon,
// darunter holt er auf. Erreicht er dich, wirst du kurz weggebeamt (Zeitverlust). Entkommen gibt einen Boost, hinten staerker.
const hasUfo = tr.Z.includes(5);
const ufo = { mode: 'idle', gap: 0, t: 0, lap: 0, lift: 0, spin: 0 };
const UFO_S0 = tr.sOfIndex(0.3), UFO_S1 = tr.sOfIndex(0.52), UFO_GAP0 = 24, UFO_FREE = 46;
let ufoObj = null, ufoSpot = null, ufoHome = null, scouts = [];
{
  ufoObj = buildUfo(false); scene.add(ufoObj);
  const mond = zonesRoot.userData.mond; ufoHome = mond ? mond.base.clone().add(new T.Vector3(0, 46, 0)) : tr.P[0].clone().addScaledVector(tr.Rt[0], 90).add(new T.Vector3(0, 70, 0)); ufoObj.position.copy(ufoHome);
  ufoSpot = new T.Mesh(new T.RingGeometry(0.2, 4.6, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uTime: SHARED.uTime, uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform float uA; varying vec2 vP; void main() { float r = length(vP) / 4.6; float ring = smoothstep(0.75, 0.98, r) * (1.0 - smoothstep(0.98, 1.0, r)); float sw = 0.5 + 0.5 * sin(atan(vP.y, vP.x) * 6.0 - uTime * 7.0); gl_FragColor = vec4(vec3(0.48, 1.0, 0.78) * (0.3 * (1.0 - r) + ring * (0.8 + 0.6 * sw)) * uA, 1.0); }' }));
  ufoSpot.visible = false; scene.add(ufoSpot);
  if (mond) scouts = [0, 1, 2, 3].map(() => { const u = buildUfo(true); u.scale.setScalar(0.5); scene.add(u); return u; });
}
function ufoStep(dt) {
  if (race.t < 0 || me.finished) return;
  const w = wrap(me.s); ufo.t += dt;
  if (ufo.mode === 'idle' && (ufo.force || (hasUfo && w >= UFO_S0 && w < UFO_S0 + 50 && ufo.lap !== me.lap))) {
    ufo.until = ufo.force ? me.s + 280 : me.s - w + UFO_S1; ufo.force = false;
    ufo.mode = 'chase'; ufo.t = 0; ufo.gap = UFO_GAP0; ufo.lap = me.lap; pop('UFO-ALARM', '#7affc8', 1.4); tag('Entkomm dem Teleport-Schein: mindestens 100 % FTP halten', '#7affc8'); $('ufo').classList.add('on');
  } else if (ufo.mode === 'chase') {
    ufo.gap += clamp((me.last.r - 1.0) * 45, -7, 9) * dt;
    if (ufo.gap <= 0.5) { ufo.mode = 'caught'; ufo.t = 0; pop('WEGGEBEAMT', '#7affc8', 1.6); $('ufo').classList.remove('on'); }
    else if (ufo.gap >= UFO_FREE || me.s >= ufo.until) {
      ufo.mode = 'leave'; ufo.t = 0; const st = strength(me.p01 || 0); me.fx.boost = 3 * (0.5 + st * 0.6); me.fx.boostK = 0.5 + 0.7 * st;
      pop('ENTKOMMEN', '#ffe27a'); tag('Boost' + (st > 1.1 ? ' (stark)' : st < 0.6 ? ' (schwach)' : ''), '#ffe27a'); fovKick = 6; $('ufo').classList.remove('on');
    }
  } else if (ufo.mode === 'caught') {
    const u = ufo.t / 2.2; ufo.lift = 6.5 * Math.pow(Math.sin(Math.min(1, u) * Math.PI), 0.7); ufo.spin += dt * 8 * Math.sin(Math.min(1, u) * Math.PI);
    me.v = Math.min(me.v, 7);
    if (u >= 1) { ufo.mode = 'leave'; ufo.t = 0; ufo.lift = 0; ufo.spin = 0; }
  } else if (ufo.mode === 'leave' && ufo.t > 3.5) ufo.mode = 'idle';
}
const ufoTgt = new T.Vector3(), spotP = new T.Vector3(), vTmp = new T.Vector3(), mBasis = new T.Matrix4();
function ufoVisual(dt) {
  const ud = ufoObj.userData, tt = SHARED.uTime.value;
  ud.lights.rotation.y += dt * 2.5; ud.head.rotation.y = Math.sin(tt * 1.3) * 0.6;
  let beam = false, len = 40, k = 0.8;
  if (ufo.mode === 'chase' || ufo.mode === 'caught') {
    const gap = ufo.mode === 'caught' ? 0 : ufo.gap;
    tr.frame(me.s - gap, F2); spotP.copy(F2.p).addScaledVector(F2.r, me.lat).addScaledVector(F2.up, 0.06);
    mBasis.makeBasis(F2.r, F2.t, F2.up); ufoSpot.visible = false;   // kein Kreis auf der Fahrbahn, nur der Strahl (Kevin, 09.12.2026)
    ufoSpot.material.uniforms.uA.value = 0.8 + 0.2 * Math.sin(tt * 14);
    ufoTgt.copy(spotP).addScaledVector(F2.up, 12).addScaledVector(F2.t, -3); beam = ufo.t > 0.5 || ufo.mode === 'caught'; len = 13; k = 6;
  } else {
    ufoSpot.visible = false;
    if (ufo.mode === 'leave') { ufoTgt.copy(ufoObj.position).addScaledVector(F.up, 50 * dt).addScaledVector(F.r, 70 * dt); k = 5; }
    else { ufoTgt.copy(ufoHome).add(vTmp.set(Math.cos(tt * 0.25) * 30, Math.sin(tt * 0.7) * 3, Math.sin(tt * 0.25) * 30)); beam = true; len = 52; }
  }
  ufoObj.position.lerp(ufoTgt, damp(k, dt));
  ufoObj.rotation.set(Math.sin(tt * 1.7) * 0.06, 0, Math.cos(tt * 1.3) * 0.06);
  ud.beam.visible = beam; ud.beam.scale.set(1, len, 1); ud.beam.material.uniforms.uA.value = 0.8 + 0.2 * Math.sin(tt * 20);
  const b = zonesRoot.userData.mond ? zonesRoot.userData.mond.base : ufoHome;
  scouts.forEach((u, i) => { const a = tt * 0.3 + i * 0.6, rr = 190 + i * 15; u.position.set(b.x + Math.cos(a) * rr, b.y + 75 + Math.sin(tt * 0.8 + i) * 8 + i * 5, b.z + Math.sin(a) * rr * 1.4); u.rotation.z = Math.sin(a) * 0.3; u.userData.lights.rotation.y += dt * 4; });
  if (ufo.mode === 'chase') { const q = clamp(ufo.gap / UFO_FREE, 0, 1); $('ufobar').style.width = q * 100 + '%'; $('ufobar').style.background = me.last.r >= 1 ? '#7affc8' : '#ff7a8a'; $('ufotxt').textContent = me.last.r >= 1 ? 'Du ziehst davon' : 'Der Schein holt auf: mehr treten!'; }
}

// ------------------------------------------------------------------ Section-Control mit Polizei
// Auf 10 % der Runde gilt ein Tempolimit. Gemessen wird der Schnitt zwischen den beiden Radarportalen. Wer im Schnitt zu schnell war,
// wird hinter dem Ausgang geblitzt, von der Polizei in die Parkbucht gefuehrt und wartet dort 1 s je km/h ueber dem Limit (hoechstens 30 s). Die Gegner halten sich meist daran, manche riskieren es.
const SC = { s0: tr.sOfIndex(SECTION.from), s1: tr.sOfIndex(SECTION.to), kmh: 70, limit: 70 / 3.6, tol: 3 / 3.6, maxPen: 30, after: 55 };   // after: Meter hinter dem zweiten Tor, ab denen geblitzt wird
const scProps = buildSection(tr, scene, SC.s0, SC.s1, SC.kmh);
const police = new Ship(15, 0x2a6cff, { police: true, avatar: 2 }); scene.add(police.root);
const pol = { target: null, pos: scProps.park.clone(), t: 0 };
let flashT = 0;
const BOOST_S = tr.sOfIndex(0.86); buildBoostPad(tr, scene, BOOST_S);
const BAY_X = W / 2 + 0.7 + SECTION.bayW * 0.5, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function caught(r, c, txt, over) {
  // geblitzt: die Polizei setzt sich davor und fuehrt in die Parkbucht; dort 5 s Halt, dann geht es weiter
  const base = r.s - wrap(r.s), stop = base + (scProps.b0 + scProps.b1) / 2 - 6;
  c.phase = 'lead'; c.sC = r.s; c.sStop = stop > r.s + 8 ? stop : r.s + 30; c.hold = c.pen = clamp(Math.round(over), 1, SC.maxPen); c.t = 0; pol.target = r; pol.t = 0;   // Strafzeit: 1 s je km/h ueber dem Limit
  if (r === me) { flashT = 0.5; pop('GEBLITZT', '#ffffff', 1.6); tag('Polizei: ' + txt + ' · ' + c.pen + ' s Strafzeit · bitte in die Parkbucht folgen', '#ff8a9a'); } else if (Math.abs(r.s - me.s) < 140) { flashT = 0.25; tag(r.name + ' wurde geblitzt (' + txt + ')', '#ffb020'); }
}
function blitzMe() {       // Test (Taste B): setzt dich kurz vor den Ausgang der Messstrecke und loest den Blitzer aus
  const c = me.sc; if (!c || c.phase) return;
  me.s = me.s - wrap(me.s) + SC.s1 - 22; me.ps = me.s; me.rs = null; first = true; c.in = true; c.t0 = race.t - 1; c.s0 = me.s - 34; $('sc').classList.add('on');
}
function sectionStep(dt) {
  if (race.t < 0) return;
  for (const r of race.R) {
    { const a = wrap(r.ps == null ? r.s : r.ps), b = wrap(r.s); if (!r.finished && a < BOOST_S && b >= BOOST_S && b - a < 5) { const st = strength(r.p01 || 0); r.fx.boost = Math.max(r.fx.boost, 2.2 * (0.5 + st * 0.6)); r.fx.boostK = 0.5 + 0.7 * st; if (r === me) { pop('BOOST', '#ffe27a'); fovKick = 6; } } }
    const c = r.sc || (r.sc = { in: false, t0: 0, s0: 0, hold: 0, hs: 0, avg: 0, risk: false, warned: -1, phase: null, off: 0 });
    if (c.phase === 'lead') {
      const u = sst(0.15, 0.9, (r.s - c.sC) / (c.sStop - c.sC)); c.off = (BAY_X - r.lat) * u;
      r.v = Math.min(r.v, Math.max(3, 1.5 + 0.45 * (c.sStop - r.s))); r.v = Math.min(r.v, 11);
      if (r.s >= c.sStop - 0.4) { c.phase = 'wait'; c.hs = r.s; r.v = 0; }
      continue;
    }
    if (c.phase === 'wait') { c.hold -= dt; r.v = 0; r.s = c.hs; c.off = BAY_X - r.lat; if (r === me && c.hold > 0) tag('Strafzeit: noch ' + Math.ceil(c.hold) + ' s (' + c.pen + ' km/h zu schnell)', '#ff8a9a'); if (c.hold <= 0) { c.phase = 'out'; c.t = 0; if (r === me) tag('Weiterfahrt frei', '#7affc8'); } continue; }
    if (c.phase === 'out') { c.t += dt; c.off = (BAY_X - r.lat) * (1 - sst(0, 2.2, c.t)); r.v = Math.min(r.v, 6 + c.t * 7); if (c.t > 2.2) { c.phase = null; c.off = 0; } continue; }
    if (r.finished) continue;
    const w = wrap(r.s), inside = w >= SC.s0 && w < SC.s1 + SC.after, measuring = w < SC.s1;
    if (r === me && !inside && c.warned !== r.lap) { const d = SC.s0 - w; if (d > 0 && d < 170) { c.warned = r.lap; tag('Section-Control in 150 m: Limit ' + SC.kmh + ' km/h', '#ffb020'); } }
    if (inside && measuring && !c.in) { c.in = true; c.fix = false; c.t0 = race.t; c.s0 = r.s; c.risk = !r.isPlayer && Math.random() < 0.16; if (r === me) $('sc').classList.add('on'); }
    if (c.in) {
      if (measuring || !c.fix) { c.avg = (r.s - c.s0) / Math.max(0.3, race.t - c.t0); c.fix = !measuring; }      // Schnitt steht fest, sobald das zweite Tor erreicht ist
      if (!r.isPlayer) r.manualR = c.risk || !measuring ? null : (r.v > SC.limit * 0.97 ? 0.3 : 0.62);
      if (r === me && !measuring) $('sc').classList.remove('on');
      if (!inside) {
        c.in = false; c.fix = false; if (!r.isPlayer) r.manualR = null; if (r === me) $('sc').classList.remove('on');
        if (c.avg > SC.limit + SC.tol) caught(r, c, Math.round(c.avg * 3.6) + ' km/h statt ' + SC.kmh, c.avg * 3.6 - SC.kmh);
        else if (r === me) tag('Schnitt ' + Math.round(c.avg * 3.6) + ' km/h: sauber durch', '#7affc8');
      }
    }
  }
}
const polT = new T.Vector3();
function policeVisual(dt) {
  pol.t += dt;
  const r = pol.target, c = r && r.sc, busy = c && (c.phase === 'lead' || c.phase === 'wait');
  if (busy) { tr.frame((r.rs == null ? r.s : r.rs) + 9, F2); polT.copy(F2.p).addScaledVector(F2.r, r.lat + c.off).addScaledVector(F2.up, 0.02); }
  else { polT.copy(scProps.park); tr.frame(scProps.ip, F2); if (r && !c.phase) pol.target = null; }
  pol.pos.lerp(polT, damp(busy ? 4 : 1.2, dt));
  back.copy(F2.t).negate(); basis.makeBasis(F2.r, F2.up, back);
  police.root.position.copy(pol.pos); police.root.quaternion.setFromRotationMatrix(basis);
  police.update({ v: busy ? (r.v || 0) : 0, ax: 0, alat: 0, siren: busy }, dt);
  if (flashT > 0) { flashT -= dt; $('flash').style.opacity = clamp(flashT * 3, 0, 0.9); } else $('flash').style.opacity = 0;
  if (me.sc && me.sc.in) { const a = me.sc.avg * 3.6, bad = me.sc.avg > SC.limit + SC.tol; $('scavg').textContent = Math.round(a); $('scavg').style.color = bad ? '#ff7a8a' : '#7affc8'; $('screst').textContent = Math.max(0, Math.round(SC.s1 - wrap(me.s))) + ' m'; $('schint').textContent = bad ? 'Zu schnell: Tempo rausnehmen!' : 'Schnitt passt'; }
}

// ------------------------------------------------------------------ Kamera
const camPos = new T.Vector3(), camLook = new T.Vector3(), camUp = new T.Vector3(0, 1, 0);
let first = true, fov = 66, fovKick = 0, camRoll = 0;
const basis = new T.Matrix4(), back = new T.Vector3();

// ------------------------------------------------------------------ Schleife
const clock = new T.Clock();
let acc = 0, fpsAcc = 0, fpsN = 0, hudT = 0, resultShown = false;
const STEP = 1 / 60;
function step(dt) { for (const r of race.R) { r.ps = r.s; r.pl = r.lat; } control(); race.step(dt); sectionStep(dt); rocketStart(dt); ufoStep(dt); }
let alpha = 1;
// Vor dem Zeichnen: Positionen glaetten. Ueberholt wird per automatischem Spurwechsel (Rennlogik des Spiels); hier wird nur sichergestellt,
// dass nie zwei Fahrzeuge an derselben Stelle gezeichnet werden (seitlich auseinanderschieben). Kein Durchscheinen (Kevin, 09.12.2026).
const NEAR_S = 5.2, NEAR_L = 2.3;
function prepass(dt) {
  for (const r of race.R) {
    const sT = r.ps == null ? r.s : r.ps + (r.s - r.ps) * alpha, lT = r.pl == null ? r.lat : r.pl + (r.lat - r.pl) * alpha;
    if (r.rs == null || Math.abs(sT - r.rs) > 12) { r.rs = sT; r.rl = lT; }
    r.rs += (sT - r.rs) * damp(12, dt); r.rl += (lT - r.rl) * damp(9, dt);
    const off = r.sc ? r.sc.off : 0; r.offR = (r.offR || 0) + (off - (r.offR || 0)) * damp(6, dt);
    r.sepT = 0; r.fadeT = 1;
  }
  const R2 = race.R;
  for (let i = 0; i < R2.length; i++) for (let j = i + 1; j < R2.length; j++) {
    const a = R2[i], b = R2[j], ds = Math.abs(a.rs - b.rs), la = a.rl + a.offR, lb = b.rl + b.offR, dl = lb - la;
    if (ds < NEAR_S && Math.abs(dl) < NEAR_L) {
      const k = (1 - ds / NEAR_S), need = (NEAR_L - Math.abs(dl)) * 0.5 * Math.min(1, k * 2.5), dir = Math.abs(dl) > 0.02 ? Math.sign(dl) : (a.num < b.num ? 1 : -1);
      a.sepT -= need * dir; b.sepT += need * dir;
      const f = 1 - 0.55 * Math.min(1, k * 1.6) * (1 - Math.abs(dl) / NEAR_L); a.fadeT = Math.min(a.fadeT, f); b.fadeT = Math.min(b.fadeT, f);
    }
  }
  for (const r of R2) { r.sepR = (r.sepR || 0) + (r.sepT - (r.sepR || 0)) * damp(7, dt); r.fadeR = (r.fadeR == null ? 1 : r.fadeR) + (r.fadeT - (r.fadeR == null ? 1 : r.fadeR)) * damp(8, dt); }
}
function place(r, dt) {
  const ship = ships.get(r);
  const s = r.rs, lat = clamp(r.rl + r.sepR, -W / 2 + 1.2, W / 2 - 1.2) + r.offR;
  tr.frame(s, F);
  const mine = r === me;
  const pos = F.p.clone().addScaledVector(F.r, lat).addScaledVector(F.up, 0.02);
  back.copy(F.t).negate(); basis.makeBasis(F.r, F.up, back);
  ship.root.position.copy(pos); ship.root.quaternion.setFromRotationMatrix(basis);
  ship.root.rotateY(-clamp((r.latV || 0) * 0.05, -0.2, 0.2) + (mine ? ufo.spin : 0));
  ship.lift = (mine ? ufo.lift : 0) + 0.35 * Math.sin(Math.PI * clamp(Math.abs(r.offR) / 6, 0, 1));
  const ks = tr.KS[Math.floor(wrap(r.s))];
  ship.update({ v: r.v, ax: r.ax, alat: ks * r.v * r.v, boost: r.fx.boost > 0, shield: r.fx.shield > 0, sog: r.fx.sog > 0 || r.drafting > 0.35 }, dt);
  return pos;
}
// Motorkennlinie (Flo): Wirkungsgrad ueber der Drehzahl, bester Punkt wandert mit der Steigung; Marke = deine Kadenz
const kctx = $('kenn').getContext('2d');
function drawCurve(o) {
  const eng = engineFor(me.veh.id), W2 = 220, H2 = 62, c0 = 50, c1 = 130, x = c => (c - c0) / (c1 - c0) * W2, y = e => H2 - 6 - (e - 0.65) / 0.55 * (H2 - 14);
  kctx.clearRect(0, 0, W2, H2);
  kctx.beginPath(); for (let c = c0; c <= c1; c += 2) { const e = curveAt(eng, c, me.grade || 0, me.fx).eta; if (c === c0) kctx.moveTo(x(c), y(e)); else kctx.lineTo(x(c), y(e)); }
  kctx.strokeStyle = '#9fe8ff'; kctx.lineWidth = 2; kctx.stroke();
  kctx.lineTo(W2, H2); kctx.lineTo(0, H2); kctx.closePath(); kctx.fillStyle = 'rgba(88,232,255,0.12)'; kctx.fill();
  const cv = curveAt(eng, o.cad, me.grade || 0, me.fx);
  kctx.strokeStyle = 'rgba(255,255,255,0.35)'; kctx.setLineDash([3, 3]); kctx.beginPath(); kctx.moveTo(x(cv.peak), 4); kctx.lineTo(x(cv.peak), H2); kctx.stroke(); kctx.setLineDash([]);
  const good = cv.eta > 0.95; kctx.fillStyle = good ? '#7affc8' : cv.eta > 0.85 ? '#ffe27a' : '#ff8a9a';
  if (o.cad > 20) { kctx.beginPath(); kctx.arc(x(clamp(o.cad, c0, c1)), y(cv.eta), 5, 0, 7); kctx.fill(); }
  $('eta').textContent = 'Kennlinie: ' + Math.round(cv.eta * 100) + ' % Wirkung · beste Drehzahl ' + Math.round(cv.peak) + ' U/min'; $('eta').style.color = kctx.fillStyle;
}
function hud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const o = me.last, z = zoneOf(o.r);
  $('pos').textContent = me.finished ? me.place : me.rank; $('lap').textContent = Math.min(LAPS, me.lap) + '/' + LAPS;
  const tt = Math.max(0, race.t); $('time').textContent = Math.floor(tt / 60) + ':' + (tt % 60).toFixed(1).padStart(4, '0').replace('.', ',');
  $('kmh').textContent = Math.round(me.v * 3.6);
  $('watt').textContent = Math.round(o.watts) + ' W'; $('ftp').textContent = Math.round(o.r * 100) + ' % FTP · Zone ' + z; $('ftp').style.color = ZCOL[z];
  $('motor').textContent = Math.round(o.cad) + ' U/min · Gang ' + (o.gear || '–') + ' · ' + Math.round(o.torque) + ' Nm';
  $('wbal').style.width = clamp(o.wbal, 0, 1) * 100 + '%';
  drawCurve(o);
  const fx = []; if (me.fx.boost > 0) fx.push('Boost ' + me.fx.boost.toFixed(1) + ' s'); if (me.fx.shield > 0) fx.push('Schild ' + me.fx.shield.toFixed(0) + ' s'); if (me.fx.sog > 0) fx.push('Sog ' + me.fx.sog.toFixed(0) + ' s'); else if (me.drafting > 0.35) fx.push('Windschatten');
  $('fx').textContent = fx.join(' · ');
  const g = $('goal');
  if (me.goal) {
    const G = GOALS[me.goal.kind], gl = me.goal, txt = gl.kind === 'cadence' ? 'Beste Drehzahl halten: ' + (gl.cadT - gl.band) + ' bis ' + (gl.cadT + gl.band) + ' U/min' : G.hint ? G.hint(gl) : G.text;
    g.innerHTML = `<small>Aufgabe · ${G.reward} · noch ${Math.ceil(gl.left)} s</small><b>${G.ico} ${txt}</b><div class="bar"><i style="width:${clamp(gl.prog / gl.need, 0, 1) * 100}%;background:${gl.ok ? '#7affc8' : '#ffb35c'}"></i></div>`; g.classList.add('on');
  } else if (me.offer) {
    g.innerHTML = '<small>Aufgabe wählen</small>' + me.offer.kinds.map((k, i) => `<span class="pick"><kbd>${i + 1}</kbd> ${GOALS[k].ico} ${GOALS[k].name} → ${GOALS[k].reward}</span>`).join(''); g.classList.add('on');
  } else g.classList.remove('on');
  if (race.done && !resultShown) {
    resultShown = true; const rk = race.ranking();
    $('result').innerHTML = `<h2>${DEF.name}</h2>` + rk.map((r, i) => `<div class="row${r === me ? ' me' : ''}"><span>${i + 1}</span><b>${r.name}</b><i>${r.shipName}</i><em>${r.points} P</em></div>`).join('') + `<p><a href="?strecke=${TI + 1}">Nochmal</a> · <a href="?">Streckenwahl</a></p>`;
    $('result').classList.add('on');
  }
}
function tick() {
  const dt = Math.min(0.1, clock.getDelta());
  acc += dt; let n = 0; while (acc >= STEP && n < 5) { step(STEP); acc -= STEP; n++; } if (n === 5) acc = 0;
  alpha = clamp(acc / STEP, 0, 1);
  for (const f of UPDATERS) f(SHARED.uTime.value);
  SHARED.uTime.value += dt; SPIN_TIME.value += dt;
  prepass(dt);
  let mePos; for (const r of race.R) { const p = place(r, dt); if (r === me) mePos = p; }
  tr.frame(me.rs, F);
  const z = F.zone;
  if (z !== zoneShown) { zoneShown = z; const el = $('zone'); el.innerHTML = `<small>${DEF.name}</small>${ZONES[z].name}`; el.classList.add('on'); zoneT = 3; }
  applyZone(z, damp(0.8, dt));
  sky.material.uniforms.uTop.value.copy(zc.top); sky.material.uniforms.uMid.value.copy(zc.mid); sky.material.uniforms.uLow.value.copy(zc.low);
  scene.fog.color.copy(zc.fog); SHARED.uFogColor.value.copy(zc.fog);
  hemi.color.copy(zc.hs); hemi.groundColor.copy(zc.hg); sun.color.copy(zc.key); hemi.intensity = ambI; sun.intensity = 1.15 + (0.5 - ambI) * 1.6;
  SHARED.uLight.value.copy(SUN_DIR); SHARED.uSkyA.value.copy(zc.mid); SHARED.uSkyB.value.copy(zc.low); SHARED.uKeyCol.value.copy(zc.key);
  envT -= dt; if (envT <= 0) { updateEnv(); envT = 0.6; }
  ufoVisual(dt); policeVisual(dt); tr.frame(me.rs, F);
  // Kamera: ruhig, weich nachgefuehrt; bei der UFO-Jagd Blick zurueck, damit man UFO und Schein sieht
  const t = F.t, up = F.up, r = F.r, boost = ships.get(me).boost;
  const chase = ufo.mode === 'chase' || ufo.mode === 'caught';
  let cp, cl;
  if (chase) { cp = mePos.clone().addScaledVector(t, 12).addScaledVector(up, 3.4).addScaledVector(r, 4.5); cl = mePos.clone().addScaledVector(t, -9).addScaledVector(up, 3.5); }
  else if (camMode === 1) { tr.frame(me.rs + 14, F2); cp = mePos.clone().addScaledVector(t, -(8.6 + me.v * 0.04 + boost * 1.2)).addScaledVector(up, 3.2); cl = F2.p.clone().addScaledVector(F2.r, me.rl * 0.7).addScaledVector(F2.up, 1.3); }
  else if (camMode === 2) { cp = mePos.clone().addScaledVector(r, 8).addScaledVector(t, 3).addScaledVector(up, 1.9); cl = mePos.clone().addScaledVector(up, 0.9); }
  else if (camMode === 3) { cp = mePos.clone().addScaledVector(t, 10).addScaledVector(up, 2.4).addScaledVector(r, -2.5); cl = mePos.clone().addScaledVector(up, 1); }
  else { cp = mePos.clone().addScaledVector(t, -30).addScaledVector(up, 20).addScaledVector(r, 12); cl = mePos.clone().addScaledVector(t, 16); }
  if (first) { camPos.copy(cp); camLook.copy(cl); camUp.copy(up); first = false; }
  camPos.lerp(cp, damp(chase ? 3 : 6, dt)); camLook.lerp(cl, damp(8, dt)); camUp.lerp(up, damp(5, dt)).normalize();
  const ksNow = tr.KS[Math.floor(wrap(me.rs))], tt = SHARED.uTime.value, rumble = boost * 0.05;
  camRoll += (clamp(-ksNow * me.v * me.v * 0.006, -0.09, 0.09) - camRoll) * damp(3, dt);
  camera.position.copy(camPos).addScaledVector(r, rumble * Math.sin(tt * 41)).addScaledVector(up, rumble * Math.sin(tt * 33 + 1));
  camera.up.copy(camUp).applyAxisAngle(vTmp.subVectors(camLook, camPos).normalize(), camMode === 1 && !chase ? camRoll : 0); camera.lookAt(camLook);
  fovKick *= Math.exp(-2.5 * dt);
  fov += (64 + clamp((me.v - 20) * 0.35, 0, 6) + boost * 5 + fovKick - fov) * damp(4, dt);
  camera.fov = fov; camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  sun.target.position.copy(mePos).addScaledVector(F.t, 18); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 120);
  music.setSpeed(me.v);
  if (composer) composer.render(dt); else renderer.render(scene, camera);
  hud(dt);
  if (popT > 0) { popT -= dt; if (popT <= 0) $('pop').classList.remove('on'); }
  if (tagT > 0) { tagT -= dt; if (tagT <= 0) $('tag').classList.remove('on'); }
  if (zoneT > 0) { zoneT -= dt; if (zoneT <= 0) $('zone').classList.remove('on'); }
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { if (Q.has('fps')) $('fps').textContent = Math.round(fpsN / fpsAcc) + ' Bilder/s'; fpsAcc = 0; fpsN = 0; }
  requestAnimationFrame(tick);
}
window.__rs = { scene, camera, renderer, composer, tr, race, me, keys, ufo, music, step, setCam: m => { camMode = m; first = true; }, setAuto: a => { auto = a; },
  SC, pol, jump: s => { race.R.forEach((r, i) => { r.s = s - i * 7; r.ps = r.s; r.trace.length = 0; }); first = true; }, settle: () => { race.R.forEach(r => { r.ps = r.s; r.pl = r.lat; r.rs = null; }); tr.frame(me.s, F); applyZone(F.zone, 1); envT = 0; first = true; } };
$('load').classList.add('hidden');
requestAnimationFrame(tick);

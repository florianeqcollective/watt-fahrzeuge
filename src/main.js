import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CHALLENGES, buildChallenge } from './core/challenges.js';
import { REF, VEHICLES } from './core/model.js';
import { Race } from './core/race.js';
import { DT, makeTestEntrants } from './core/sim.js';
import { TEST_RIDERS } from './core/riders.js';
import { Simulator } from './input/simulator.js';
import { Trainer } from './input/trainer.js';
import { createVehicle } from './render/vehicles.js';
import { createWorld, zOf, VIS, EXAG } from './render/world.js';
import { THEME } from './render/theme.js';
import { drawHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const FX = params.get('fx') !== '0';

// ---------- Einstellungen (im Browser gespeichert) ----------
const stored = (() => { try { return JSON.parse(localStorage.getItem('wf-settings') || '{}'); } catch { return {}; } })();
const settings = { ftp: 200, mass: 75, mode: 'fair', vehicle: 1, challenge: 0, z1Required: true, ...stored };
const save = () => { try { localStorage.setItem('wf-settings', JSON.stringify(settings)); } catch { /* ignorieren */ } };

// ---------- Renderer ----------
const glCanvas = $('gl');
const hudCanvas = $('hud');
const g2 = hudCanvas.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true });
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(THEME.fog, 70, 620);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 2200);
scene.add(new THREE.HemisphereLight(0xb9a6ff, 0x3a0f5c, 0.8));
const key = new THREE.DirectionalLight(0xffb0e8, 0.7);
key.position.set(-40, 80, 60);
scene.add(key);
let composer = null;
let W = 0;
let H = 0;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, FX ? 1.5 : 2);
  W = window.innerWidth;
  H = window.innerHeight;
  hudCanvas.width = W * dpr;
  hudCanvas.height = H * dpr;
  g2.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  if (composer) composer.setSize(W, H);
}
if (FX) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.45, 0.4, 0.62));
}
window.addEventListener('resize', resize);
resize();

// ---------- Zustand ----------
const sim = new Simulator();
sim.attachKeyboard();
const trainer = new Trainer();
let phase = 'menu'; // menu | countdown | race | done
let demo = false;
let race = null;
let challenge = buildChallenge(CHALLENGES[settings.challenge]);
let world = null;
let vehicles = new Map();
let focusIdx = -1; // -1 = Führender
let timeScale = 1;
let countdown = 0;
let banners = [];
let z1Charge = 0;
let menuUnlocked = false;
let z1Time = 0;
let lastInput = { power: 0, cadence: 0 };

function humanBody() {
  const m = settings.mass;
  return { mass: m, ftp: settings.ftp, cda: Math.min(0.4, Math.max(0.27, 0.3 + 0.0021 * (m - 62))) };
}

function buildScene() {
  world?.dispose();
  for (const v of vehicles.values()) scene.remove(v);
  vehicles = new Map();
  world = createWorld(scene, challenge);
}
function placeVehicles(entrants) {
  for (const v of vehicles.values()) scene.remove(v);
  vehicles = new Map();
  for (const e of entrants) {
    const v = createVehicle(VEHICLES[e.vehicle].id, e.color, e.name);
    scene.add(v);
    vehicles.set(e.id, v);
  }
}
const laneX = (i, n) => (i - (n - 1) / 2) * 4;

function startRace(isDemo) {
  demo = isDemo;
  challenge = buildChallenge(CHALLENGES[settings.challenge]);
  buildScene();
  const bots = makeTestEntrants(settings.vehicle);
  const entrants = isDemo
    ? bots
    : [{ id: 'you', name: 'Du', color: '#ffffff', human: true, body: humanBody(), vehicle: settings.vehicle }, ...bots];
  race = new Race({ challenge, entrants, mode: settings.mode, seed: Math.floor(Math.random() * 1e9) });
  placeVehicles(race.entrants);
  banners = [];
  focusIdx = isDemo ? -1 : 0;
  timeScale = 1;
  setTimeScale(1);
  phase = 'countdown';
  countdown = isDemo ? 1.5 : 5;
  race.start();
  race.running = false; // läuft erst nach dem Countdown
  $('menu').hidden = true;
  $('result').hidden = true;
  $('sim').hidden = false;
}
function backToMenu() {
  phase = 'menu';
  race = null;
  demo = false;
  challenge = buildChallenge(CHALLENGES[settings.challenge]);
  buildScene();
  menu.show(true);
  $('result').hidden = true;
}
function setTimeScale(n) {
  timeScale = n;
  document.querySelectorAll('#t-speed button').forEach((b) => b.classList.toggle('on', Number(b.dataset.ts) === n));
}

const menu = createMenu(settings, {
  onChallenge: () => { save(); challenge = buildChallenge(CHALLENGES[settings.challenge]); buildScene(); },
  onVehicle: () => save(),
  onSettings: (p) => { Object.assign(settings, p); sim.ftp = settings.ftp; save(); },
  onStart: () => startRace(false),
  onDemo: () => startRace(true),
  onBluetooth: async () => { await trainer.connect((t) => menu.setStatus(t)); },
  onSimDriver: () => { sim.demoDriver = !sim.demoDriver; sim.demoTime = 0; },
});
sim.ftp = settings.ftp;

$('t-menu').onclick = backToMenu;
$('t-cam').onclick = cycleCamera;
document.querySelectorAll('#t-speed button').forEach((b) => (b.onclick = () => setTimeScale(Number(b.dataset.ts))));
$('r-again').onclick = () => startRace(demo);
$('r-menu').onclick = backToMenu;
$('sim-p').oninput = (e) => { sim.targetPower = Number(e.target.value); };
$('sim-c').oninput = (e) => { sim.targetCadence = Number(e.target.value); };
function cycleCamera() {
  if (!race) return;
  const n = race.entrants.length;
  focusIdx = focusIdx + 1 >= n ? -1 : focusIdx + 1;
}
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === 'Enter' && phase === 'menu' && !$('menu').classList.contains('locked')) startRace(false);
  if (e.key === 'Escape') backToMenu();
  if (e.key === 'c' || e.key === 'C') cycleCamera();
  if (e.key === 't' || e.key === 'T') setTimeScale([1, 4, 16, 64][([1, 4, 16, 64].indexOf(timeScale) + 1) % 4]);
  if (phase === 'menu' && e.key >= '1' && e.key <= '4') { settings.vehicle = Number(e.key) - 1; menu.sync(); save(); }
});

backToMenu();

// ---------- Hauptschleife ----------
function readInput(dt) {
  return trainer.connected ? trainer.read() : sim.update(dt);
}

function focusEntrant() {
  if (!race) return null;
  if (focusIdx >= 0) return race.entrants[focusIdx];
  return race.ranking()[0];
}

function updateMenu(dt, input) {
  const pct = (input.power / settings.ftp) * 100;
  const inZ1 = input.power > 0 && pct >= 20 && pct < 55;
  if (inZ1) { z1Charge = Math.min(1, z1Charge + dt / 8); z1Time += dt; }
  else z1Charge = Math.max(0, z1Charge - dt / (input.power === 0 ? 5 : 12));
  if (z1Charge >= 0.3) menuUnlocked = true;
  if (z1Charge <= 0.04) menuUnlocked = false;
  const locked = settings.z1Required && !menuUnlocked;
  menu.setLocked(locked);
  let text;
  if (!settings.z1Required) text = 'Z1-Pflicht aus: Menü ist frei bedienbar';
  else if (pct >= 55) text = 'Zu hart! Bitte locker treten (unter 55 % FTP)';
  else if (inZ1) text = menuUnlocked ? `Z1 · Menü aktiv · Warm-up ${Math.floor(z1Time / 60)}:${String(Math.floor(z1Time % 60)).padStart(2, '0')}` : 'Weiter so, Menü lädt …';
  else text = 'Tritt locker (Zone 1: 20 bis 55 % FTP), um das Menü zu aktivieren';
  menu.setZ1(settings.z1Required ? z1Charge : 1, text);
}

function updateCamera(f, now) {
  const veh = VEHICLES[f ? f.vehicle : settings.vehicle];
  const camD = { flitzer: 9.5, auto: 11, lkw: 16, gleiter: 10.5 }[veh.id];
  const camH = { flitzer: 3.1, auto: 3.6, lkw: 5.2, gleiter: 3.4 }[veh.id];
  let x = f ? f.st.x : 0;
  let orbit = 0;
  if (phase === 'menu') { x = 0; orbit = Math.sin(now / 4000) * 9; }
  const tz = zOf(x);
  const v = f ? f.st.v : 0;
  const lane = race && f ? laneX(race.entrants.indexOf(f), race.entrants.length) : 0;
  camera.position.set(orbit + lane, world.yOf(x) + camH + 1.2 * (phase === 'menu'), tz + camD + v * 0.1);
  camera.lookAt(lane, world.yOf(x + 9) + 1.4, tz - 18);
  camera.fov = 60 + Math.min(14, v * 0.7) + (f && f.effects.length ? 6 : 0);
  camera.updateProjectionMatrix();
  world.followCamera(camera);
}

let lastT = performance.now();
function frame(now) {
  const real = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const input = readInput(real);
  lastInput = input;
  $('sim-pv').textContent = `${Math.round(input.power)} W`;
  $('sim-cv').textContent = `${Math.round(input.cadence)} rpm`;
  if (!trainer.connected && !sim.demoDriver) { $('sim-p').value = sim.targetPower; $('sim-c').value = sim.targetCadence; }

  if (phase === 'menu') updateMenu(real, input);
  if (phase === 'countdown') {
    countdown -= real;
    if (countdown <= 0) { phase = 'race'; race.running = true; }
  }
  if (race && (phase === 'race' || phase === 'done')) {
    let budget = real * timeScale;
    const maxSteps = 4000;
    let steps = 0;
    while (budget > 1e-9 && steps < maxSteps && race.running) {
      const dt = Math.min(DT, budget);
      race.step(dt, { you: input });
      budget -= dt;
      steps++;
    }
    const you = race.entrants.find((e) => e.id === 'you');
    if (phase === 'race' && (demo ? !race.running : you && you.finish !== null)) showResult();
  }
  // Ereignisse in Popups wandeln
  if (race) {
    const f0 = focusEntrant();
    for (const ev of race.events.splice(0)) {
      if (ev.type === 'gate' && f0 && ev.id === f0.id) banners.push({ ...ev, age: 0 });
    }
  }
  banners = banners.filter((b) => (b.age += real) < 2);

  // Szene aktualisieren
  const f = focusEntrant();
  if (race) {
    const n = race.entrants.length;
    race.entrants.forEach((e, i) => {
      const v = vehicles.get(e.id);
      if (!v) return;
      v.visible = true;
      const x = e.st.x;
      const z = zOf(x);
      const isGlide = v.userData.id === 'gleiter';
      v.position.set(laneX(i, n), world.yOf(x) + (isGlide ? 0.45 + Math.sin(now / 330 + i) * 0.08 : 0), z);
      v.rotation.x = Math.atan(world.slopeAt(x));
      v.userData.wheels.forEach((w) => { w.g.rotation.x = -(x * VIS) / w.r; });
      const fl = v.userData.flame;
      fl.visible = e.power > 20;
      const k = Math.min(1, e.power / 700);
      fl.scale.set(1, 1, 0.3 + 1.2 * k);
      fl.position.z = v.userData.length / 2 + 0.2 + fl.scale.z * 0.5;
      v.userData.label.visible = e !== f;
      v.userData.glow.material.opacity = e.effects.length ? 0.85 : 0.4;
    });
    world.markCollected(f.collected);
  } else {
    // Menü: Vorschau-Fahrzeug an der Startlinie
    if (!vehicles.has('preview') || vehicles.get('preview').userData.id !== VEHICLES[settings.vehicle].id) {
      const old = vehicles.get('preview');
      if (old) scene.remove(old);
      const v = createVehicle(VEHICLES[settings.vehicle].id, '#ffffff', 'Du');
      scene.add(v);
      vehicles.set('preview', v);
    }
    const v = vehicles.get('preview');
    v.visible = true;
    v.userData.label.visible = false;
    v.position.set(0, world.yOf(0), zOf(0));
    v.rotation.x = Math.atan(world.slopeAt(0));
  }
  updateCamera(f, now);
  if (composer) composer.render(); else renderer.render(scene, camera);

  if (race) {
    drawHud(g2, W, H, {
      race, challenge, focus: f, banners, phase, countdown, timeScale,
      human: input, t: now / 1000, top: $('toolbar').offsetHeight,
      elevRange: challenge.track.minMaxElevation(),
    });
  } else g2.clearRect(0, 0, W, H);
  requestAnimationFrame(frame);
}

function showResult() {
  phase = 'done';
  const list = $('r-list');
  list.innerHTML = '';
  const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  race.ranking().forEach((e) => {
    const li = document.createElement('li');
    li.style.color = e.color;
    li.textContent = `${e.name} · ${e.finish !== null ? fmt(e.finish) : 'unterwegs'} · ${e.collected.size} Boni`;
    list.appendChild(li);
  });
  $('r-title').textContent = demo ? 'Demo beendet' : race.ranking()[0].id === 'you' ? 'Sieg!' : 'Ziel!';
  $('result').hidden = false;
}

requestAnimationFrame(frame);

// Debug-Zugang für automatische Browser-Tests
window.__wf = {
  get phase() { return phase; },
  get race() { return race; },
  settings,
  sim,
  start: startRace,
  setTimeScale,
  REF,
  TEST_RIDERS,
  get input() { return lastInput; },
  EXAG,
};

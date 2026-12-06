// Hauptprogramm: Szene, Spielschleife, Verbindung der Teile. Logik läuft in festen Schritten (race.js), gezeichnet wird danach.
import { Rig } from './rig.js';
import { VEH } from './vehicles.js';
import { TRACKS, buildTrack } from './tracks.js';
import { Race, Racer, STEP } from './race.js';
import { RIDERS, loadSettings } from './config.js';
import { Hud } from './ui.js';
import { Menu } from './menu.js';
import { Trainer } from './trainer.js';
import { installTrainerScreen } from './trainer-screen.js';
import { Telemetry } from './telemetry.js';
import { installOnline } from './net/online.js';
import { bindRace } from './net/race-bind.js';
import { arcHeight } from './jump.js';
import { Music } from './music.js';
const music = new Music();
const T = THREE;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const hex = c => parseInt(String(c).slice(1), 16);
const S = loadSettings();

// ---------- Szene ----------
const canvas = document.getElementById('gl');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 1, 0.3, 900);
const hemi = new T.HemisphereLight(0xffffff, 0x444466, 1); scene.add(hemi);
const sun = new T.DirectionalLight(0xffffff, 1); sun.position.set(60, 120, 40); scene.add(sun);
function pr() { const d = window.devicePixelRatio || 1; return S.quality === 'low' ? Math.min(d, 0.8) : S.quality === 'high' ? Math.min(d, 2) : Math.min(d, 1.4); }
function resize() { renderer.setPixelRatio(pr()); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); document.getElementById('hud').style.setProperty('--us', S.hudScale || 1); }
addEventListener('resize', resize); resize();

const hud = new Hud(document.getElementById('hud'));
const trackCache = {};
const getTrack = i => trackCache[i] || (trackCache[i] = buildTrack(TRACKS[i]));

// ---------- Vorschau und Vorschaubilder für die Fahrzeugwahl ----------
let pvR = null;
function pvRenderer() { if (!pvR) { pvR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } return pvR; }
function pvScene() {
  const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x554488, 1.15)); const d = new T.DirectionalLight(0xffffff, 0.9); d.position.set(4, 8, 5); sc.add(d);
  const disc = new T.Mesh(new T.CylinderGeometry(3.2, 3.4, 0.2, 32), new T.MeshToonMaterial({ color: 0x2b1f6e })); disc.position.y = -0.1; sc.add(disc);
  return sc;
}
function mkRig(vi, color) { const r = new Rig(vi, { color: hex(color), number: 7, soft: 0.2 }); for (let i = 0; i < 3; i++) r.update({ v: 0, ax: 0, alat: 0, steer: 0 }, 0.016, true); return r; }
const api = {
  menuBg() { },
  thumbs(canvases, color) {
    const r = pvRenderer(), sc = pvScene(), cam = new T.PerspectiveCamera(32, 320 / 200, 0.1, 100); r.setSize(320, 200, false); r.setPixelRatio(1);
    VEH.forEach((v, i) => { const g = mkRig(i, color); g.root.rotation.y = -0.6; sc.add(g.root); cam.position.set(5.2, 2.6, 6.4); cam.lookAt(0, 0.6, 0); r.render(sc, cam); const c = canvases[i].getContext('2d'); c.clearRect(0, 0, 320, 200); c.drawImage(r.domElement, 0, 0); sc.remove(g.root); });
  },
  preview(host) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); host.appendChild(r.domElement);
    const sc = pvScene(), cam = new T.PerspectiveCamera(34, 2, 0.1, 100); let rig = null, run = true, t = 0, raf = 0, last = performance.now();
    const fit = () => { const w = host.clientWidth || 600, h = host.clientHeight || 320; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const loop = (ts) => { if (!run) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ts - last) / 1000); last = ts; t += dt; fit(); if (rig) { rig.root.rotation.y = t * 0.6; rig.update({ v: 5, ax: 0, alat: 0, steer: Math.sin(t) * 0.4 }, dt, true); } cam.position.set(6.2, 3.2, 7.4); cam.lookAt(0, 0.7, 0); r.render(sc, cam); };
    raf = requestAnimationFrame(loop);
    return {
      set(vi, color) { if (rig) sc.remove(rig.root); rig = new Rig(vi, { color: hex(color), number: 7, soft: 0.2 }); sc.add(rig.root); },
      stop() { run = false; cancelAnimationFrame(raf); host.removeChild(r.domElement); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* egal */ } }
    };
  },
  startRace, stopRace
};
const menu = new Menu(document.getElementById('menus'), S, api);
const trainer = new Trainer(); installTrainerScreen(menu, trainer, S); installOnline(menu, S, api);
const tel = new Telemetry();
// kleine Meldung unten links (Hinweis auf den Rennbericht, Bestätigung nach dem Senden)
function toast(t) { let d = document.getElementById('wfToast'); if (!d) { d = document.createElement('div'); d.id = 'wfToast'; d.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99;padding:8px 12px;border-radius:10px;background:rgba(20,12,60,.85);color:#fff;font:600 13px system-ui;pointer-events:none;transition:opacity .4s'; document.body.appendChild(d); } d.textContent = t; d.style.opacity = 1; clearTimeout(d._t); d._t = setTimeout(() => { d.style.opacity = 0; }, 6000); }
addEventListener('pagehide', () => tel.flush());
async function sendReport(kind) { const r = await tel.finish(kind); if (r) toast(r.sent ? 'Rennbericht abgeschickt ✓' : 'Rennbericht nicht gesendet (aus oder keine Verbindung)'); }

// ---------- Rennen ----------
let race = null, netBind = null, rigs = {}, player = null, running = false, last = 0, acc = 0, speedMul = 1, paused = false, cdShown = 99, finishedShown = false;
const ctl = { manual: false, r: 0.85, sprint: false };
const keys = new Set(); const tmpA = { x: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0, ks: 0 };
const cam = { yaw: 0, x: 0, y: 4, z: 0, init: false, fov: 62 };

function startRace(lobby, ti) {
  stopRace();
  const track = getTrack(ti), def = track.def;
  const night = S.night == null ? def.defaultNight : S.night;
  track.theme(night, { scene, hemi, sun, camera }); scene.add(track.group);
  const laps = Math.max(2, Math.round(S.minutes * 60 / def.lapRef));
  race = new Race(track, { laps, countdown: 5, afterMax: lobby.online ? 30 : 6 });
  lobby.members.forEach((m, i) => {
    const base = RIDERS[(i * 3 + 1) % RIDERS.length];
    const type = m.you ? { id: 'du', name: S.name, ftp: S.ftp, pace: 0.88, wp: 20, cad: 90, sprint: 0.4, skill: 1, col: m.color } : Object.assign({}, base, { name: m.name, col: m.color });
    const r = race.add(new Racer({ id: 'r' + i, name: m.name, isPlayer: !!m.you, vi: m.veh, color: m.color, num: i + 1, type, ftp: type.ftp, remote: !!m.remote })); r.netId = m.netId || null;
    const rig = new Rig(m.veh, { color: hex(m.color), number: i + 1, soft: S.soft != null ? S.soft : 0.15, lines: !!m.you });
    rig.bumpAt = track.bumpAt; scene.add(rig.root); rigs[r.id] = rig; r.latPrev = 0;
    if (m.you) player = r;
  });
  race.grid(); netBind = lobby.online ? bindRace(lobby.online, race, player) : null;
  ctl.manual = S.drive === 'manual'; ctl.r = 0.85; ctl.sprint = false; player.autoPick = false;
  hud.setTrack(track); hud.setAll(race); hud.onPick = k => race.accept(player, k); hud.show(true);
  const demo = document.getElementById('demoBar'); demo.innerHTML = '<span class="tag">' + (trainer.connected ? 'Trainer: ' + trainer.name : 'Demo') + (lobby.online ? ' · Online, ' + lobby.members.length + ' Fahrer · ' : ' · simulierte Mitfahrer · ') + laps + ' Runden</span>';
  music.play(def.biome);
  buildCtl(); tel.start(race, player, S, trainer, def.name); toast('Testphase: Am Rennende geht ein Rennbericht (Watt, Kadenz, Verlauf, Trainer-Log, Name) automatisch an die Entwickler.');
  cam.init = false; cam.y0 = 0; cdShown = 99; finishedShown = false; paused = false; acc = 0; last = performance.now(); running = true; speedMul = 1;
  requestAnimationFrame(frame);
}
function stopRace() {
  music.stop();
  running = false; if (netBind) { netBind.close(); netBind = null; } if (!race) return;
  if (tel.active && !race.over && race.t > 15) sendReport('abgebrochen'); else tel.active = false;
  for (const id in rigs) scene.remove(rigs[id].root); rigs = {}; scene.remove(race.track.group); race = null; player = null; hud.show(false);
}
function buildCtl() {
  const c = document.getElementById('ctl'); c.style.top = 'calc(240px*var(--u))';
  c.innerHTML = '<button class="btn small" id="kMode"></button><button class="btn small" id="kUp">Leistung +</button><button class="btn small" id="kDn">Leistung −</button><button class="btn small pink" id="kSp">Sprint (halten)</button><button class="btn small cy" id="kSpd">Tempo ×1</button><button class="btn small" id="kMus"></button><button class="btn small" id="kEnd">Beenden</button>';
  const mode = () => { document.getElementById('kMode').textContent = ctl.manual ? 'Auto-Fahrer einschalten' : 'Selbst fahren (Tasten)'; };
  mode();
  document.getElementById('kMode').onclick = () => { ctl.manual = !ctl.manual; ctl.r = Math.max(0.5, player.brain.r || 0.85); mode(); };
  const nudge = d => { ctl.manual = true; ctl.r = clamp(ctl.r + d, 0.3, 2.0); mode(); };
  document.getElementById('kUp').onclick = () => nudge(0.08); document.getElementById('kDn').onclick = () => nudge(-0.08);
  const sp = document.getElementById('kSp'); sp.onpointerdown = () => ctl.sprint = true; sp.onpointerup = sp.onpointerleave = () => ctl.sprint = false;
  document.getElementById('kSpd').onclick = e => { speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 4 : 1; e.target.textContent = 'Tempo ×' + speedMul; };
  const mus = () => { document.getElementById('kMus').textContent = music.on ? 'Musik: an (M)' : 'Musik: aus (M)'; }; mus(); buildCtl.mus = mus;
  document.getElementById('kMus').onclick = () => { music.toggle(); mus(); };
  document.getElementById('kEnd').onclick = () => { stopRace(); menu.go('start'); };
  document.getElementById('help').textContent = '↑/↓ Leistung · Leertaste Sprint · A Auto · 1/2/3 Aufgabe wählen · M Musik';
}
addEventListener('keydown', e => {
  if (!race || !player) return; const k = e.key;
  if (k === ' ') { ctl.sprint = true; e.preventDefault(); } else if (k === 'a' || k === 'A') { ctl.manual = false; } else if (k === '1') race.accept(player, 'sprint'); else if (k === '2') race.accept(player, 'interval'); else if (k === '3') race.accept(player, 'cadence'); else if (k === 'p' || k === 'P') paused = !paused; else if (k === 'm' || k === 'M') { music.toggle(); if (buildCtl.mus) buildCtl.mus(); }
  keys.add(k);
});
addEventListener('keyup', e => { keys.delete(e.key); if (e.key === ' ') ctl.sprint = false; });

function pose(r, rig, dt, v) {
  const a = race.track.at(r.s, tmpA); const lv0 = dt > 0 ? (r.lat - r.latPrev) / dt : 0; r.latPrev = r.lat; r.lvS = (r.lvS || 0) + (lv0 - (r.lvS || 0)) * Math.min(1, dt * 5); const lv = r.lvS; // geglättet, sonst zittert die Fahrtrichtung
  const x = a.x + a.lx * r.lat, z = a.z + a.lz * r.lat;
  // Sprung: in der Luft eigene Höhe und Neigung, beim Platsch unter Wasser; ferne Fahrer fliegen auf einer geschätzten Parabel
  const J = race.track.jump; let y = a.y || 0, pitch = Math.atan(a.g || 0);
  if (r.air) { y = r.y; pitch = clamp(Math.atan2(r.vy, Math.max(r.v, 1)), -0.6, 0.5); }
  else if (r.splash > 0 && J) y = J.water - 3;
  else if (J && r.remote) { const lp = ((r.s % race.track.LEN) + race.track.LEN) % race.track.LEN, u = lp - J.s0; if (u > 0 && u < J.gap + 20) y = race.track.HS[J.g0] + arcHeight(Math.max(r.v, J.vNeed), J.lip, u); }
  rig.root.position.set(x, y, z); rig.root.rotation.order = 'YXZ'; rig.root.rotation.x = pitch;
  const sp = Math.max(r.v, 3), vx = a.tx * sp + a.lx * lv * -1, vz = a.tz * sp + a.lz * lv * -1;
  rig.root.rotation.y = Math.atan2(-vx, -vz);
}
function frame(ts) {
  if (!running) return; requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  if (!paused && !race.over) {
    // Eingabe
    if (keys.has('ArrowUp') || keys.has('w')) { ctl.manual = true; ctl.r = clamp(ctl.r + 0.5 * dt, 0.3, 2); }
    if (keys.has('ArrowDown') || keys.has('s')) { ctl.manual = true; ctl.r = clamp(ctl.r - 0.5 * dt, 0.3, 2); }
    acc += dt * (trainer.connected ? 1 : speedMul); let n = 0;
    while (acc >= STEP && n < 8) { const tr = trainer.connected; player.real = tr ? trainer.read() : null; player.manualR = tr ? null : ctl.sprint ? 1.8 : ctl.manual ? ctl.r : null; player.autoPick = !tr && !ctl.manual; race.step(STEP); acc -= STEP; n++; }
    if (acc > STEP * 8) acc = 0;
    if (netBind) netBind.tick(performance.now());
    // Countdown
    const c = Math.ceil(-race.t); if (race.t < 0 && c <= 3 && c !== cdShown) { cdShown = c; hud.countdown(String(c)); } else if (race.t >= 0 && cdShown !== 0) { cdShown = 0; hud.countdown('LOS!'); }
    if (race.done && !race.over) { race.over = true; sendReport('beendet'); menu.go('results', race); }
  }
  tel.tick(dt); music.setSpeed(player.v);
  // Darstellung
  const track = race.track; let hacc = 0;
  for (const r of race.R) {
    const rig = rigs[r.id]; pose(r, rig, dt, r.v);
    const dx = rig.root.position.x - camera.position.x, dz = rig.root.position.z - camera.position.z; const near = r.isPlayer || dx * dx + dz * dz < 70 * 70;
    rig.root.visible = dx * dx + dz * dz < 260 * 260 && !(r.splash > 0);
    if (rig.root.visible) rig.update({ v: r.v, ax: r.ax, alat: r.alat, steer: r.steer, boost: r.fx.boost > 0, shield: r.fx.shield > 0, shieldT: r.fx.shield, sog: r.drafting > 0.35 }, dt, near);
    if (r.isPlayer) hacc = rig.hacc;
  }
  // Kamera hinter dem Spieler
  const rp = rigs[player.id].root, yaw = rp.rotation.y;
  if (!cam.init) { cam.yaw = yaw; cam.init = true; }
  cam.yaw += wrapA(yaw - cam.yaw) * (1 - Math.exp(-dt * 4.5));
  const dist = 8.2 + player.v * 0.035, h = 3.5;
  const tx = rp.position.x + Math.sin(cam.yaw) * dist, tz = rp.position.z + Math.cos(cam.yaw) * dist;
  const k = race.t < 0 ? 1 : 1 - Math.exp(-dt * 9);
  camera.position.x += (tx - camera.position.x) * (cam.init && cam.x ? k : 1); camera.position.z += (tz - camera.position.z) * (cam.init && cam.x ? k : 1); cam.x = 1;
  camera.position.y += (rp.position.y + h + (player.fx.boost > 0 ? Math.sin(ts * 0.09) * 0.03 : 0) - camera.position.y) * (race.t < 0 || !cam.y0 ? 1 : 1 - Math.exp(-dt * 6)); cam.y0 = 1;
  camera.lookAt(rp.position.x - Math.sin(cam.yaw) * 10, rp.position.y + 1.5 + (player.grade || 0) * 10, rp.position.z - Math.cos(cam.yaw) * 10);
  const fovT = 62 + clamp(player.v - 10, 0, 22) * 0.55 + (player.fx.boost > 0 ? 8 : 0) + (player.drafting > 0.4 ? 3 : 0); cam.fov += (fovT - cam.fov) * Math.min(1, dt * 3); camera.fov = cam.fov; camera.updateProjectionMatrix();
  track.update(rp.position.x, rp.position.z, performance.now() / 1000, dt, rp.position.y);
  renderer.render(scene, camera);
  hud.swing(dt, player, hacc);
  hud.update(race, player, cam, r => {
    const rg = rigs[r.id]; if (!rg || !rg.root.visible) return null; const v = rg.root.position.clone(); v.y += 2.7; const d = camera.position.distanceTo(v); if (d > 150 || d < 9) return null; v.project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1) return null;
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, o: clamp(1 - (d - 70) / 80, 0, 1), sc: clamp(28 / d, 0.55, 1.1) };
  });
}

// ---------- Start ----------
menu.go('start');
// Test- und Entwicklungszugriff
window.__party = {
  S, menu, api, hud, trainer, renderer, scene, camera, tel,
  get race() { return race; }, get player() { return player; }, get rigs() { return rigs; }, ctl,
  step(n) { for (let i = 0; i < n && race; i++) { const tr = trainer.connected; player.real = tr ? trainer.read() : null; player.manualR = tr ? null : ctl.sprint ? 1.8 : ctl.manual ? ctl.r : null; player.autoPick = !tr && !ctl.manual; race.step(STEP); } },
  quick(ti, bots) { menu.newLobby(); menu.fillBots(bots != null ? bots : 5); menu.lobby.members.forEach(m => m.ready = true); menu.trackIdx = ti || 0; menu.hide(); startRace(menu.lobby, ti || 0); }
};

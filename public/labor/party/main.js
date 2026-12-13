// Hauptprogramm: Szene, Spielschleife, Verbindung der Teile. Logik läuft in festen Schritten (race.js), gezeichnet wird danach.
import './look.js';   // Farbpipeline, muss zuerst geladen werden
import { createBloom } from './bloom.js';
import { createUmwelt } from './umwelt.js';
import { initShadows, setShadows, markReceivers, markCasters, followSun, setSunOffset } from './shadows.js';
import { Rig } from './rig.js';
import { VEH, modelsReady } from './vehicles.js';
import { TRACKS, buildTrack } from './tracks.js';
import { Race, Racer, STEP } from './race.js';
import { RIDERS, loadSettings, LAPS, GOALS } from './config.js';
import { Hud } from './ui.js';
import { Menu } from './menu.js';
import { Trainer } from './trainer.js';
import { installTrainerScreen } from './trainer-screen.js';
import { Feel } from './trainer-feel.js';
import { Telemetry } from './telemetry.js';
import { installOnline } from './net/online.js';
import { bindRace } from './net/race-bind.js';
import { arcHeight } from './jump.js';
import { Music } from './music.js';
import { GwRace } from './gw-race.js';
import { forceOffer, GW } from './gegenwind.js';
import { CALM, calmProgress, calmIn, zoneOfKind, zoneTask } from './calm.js';
import { shiftLane, nearestLane } from './lanes.js';
import { Sfx } from './storm-sfx.js';
import { startFern, laneBadge } from './fern.js';
const music = new Music();

// ---------- Ergebnisfenster für Sprung und Achterbahn-Duell, mit Bestenliste im Browser ----------
const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt1 = x => x.toFixed(1).replace('.', ',');
const pop = (() => {
  const st = document.createElement('style'); st.textContent = `
#wfPop{position:fixed;left:50%;top:15%;transform:translate(-50%,-14px) scale(.94);opacity:0;pointer-events:none;transition:all .25s ease;display:flex;gap:14px;z-index:60;font-family:system-ui,sans-serif}
#wfPop.show{opacity:1;transform:translate(-50%,0) scale(1)}
#wfPop .bx{background:rgba(16,10,44,.9);border:2px solid #ffd21f;border-radius:16px;padding:12px 18px;color:#fff;box-shadow:0 0 24px rgba(255,210,31,.3)}
#wfPop .nm{color:#ffd21f;font-weight:800;font-size:13px;letter-spacing:1px;text-transform:uppercase}
#wfPop .big{font-size:54px;font-weight:900;line-height:1.05;text-shadow:0 0 18px #ff2e9a;font-variant-numeric:tabular-nums}
#wfPop .sub{color:#48e8ff;font-weight:700;font-size:14px;max-width:300px}
#wfPop h3{margin:0 0 6px;font-size:13px;color:#ffd21f;text-transform:uppercase;letter-spacing:1px}
#wfPop ol{margin:0;padding-left:20px;min-width:170px;font-size:14px}#wfPop li{margin:2px 0}#wfPop li.new{color:#ff2e9a;font-weight:800}#wfPop li span{color:#b8b0e0;font-size:12px}
#wfDuel{position:fixed;left:50%;top:9%;transform:translateX(-50%);width:min(520px,70vw);z-index:59;display:none;font:800 13px system-ui,sans-serif;color:#fff;background:rgba(16,10,44,.85);border:2px solid #ff3a3a;border-radius:14px;padding:8px 12px}
#wfDuel .tr{position:relative;height:14px;margin-top:6px;background:#2a2260;border-radius:7px}
#wfDuel .tr i{position:absolute;top:-3px;width:20px;height:20px;border-radius:50%;margin-left:-10px;box-shadow:0 0 8px currentColor}
#wfDuel .fin{position:absolute;right:0;top:-4px;width:4px;height:22px;background:repeating-linear-gradient(#fff 0 4px,#000 4px 8px)}`;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'wfPop'; document.body.appendChild(el);
  const bar = document.createElement('div'); bar.id = 'wfDuel'; bar.innerHTML = '<div id="wfDuelT"></div><div class="tr"><span class="fin"></span><i id="wfDuelC" style="background:#ff3a3a;color:#ff3a3a"></i><i id="wfDuelP" style="background:#48e8ff;color:#48e8ff"></i></div>'; document.body.appendChild(bar);
  let timer = 0;
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
  return {
    // Eintrag in die Bestenliste (Top 5): better(a, b) > 0, wenn a besser ist
    show(title, big, sub, key, entry, better, fmtE) {
      let list = load(key), rank = -1;
      if (entry) { const now = new Date(); entry.n = (S.name || 'Du').slice(0, 16); entry.t = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        list.push(entry); list.sort((a, b) => better(b, a)); rank = list.indexOf(entry); list = list.slice(0, 5); try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) { /* privat */ } }
      const rk = rank === 0 ? 'Neuer Rekord!' : rank > 0 && rank < 5 ? 'Platz ' + (rank + 1) + ' der Bestenliste' : '';
      el.innerHTML = `<div class="bx"><div class="nm">${escH(title)}</div><div class="big">${escH(big)}</div><div class="sub">${escH(sub)}${rk ? '<br>' + rk : ''}</div></div>` +
        `<div class="bx"><h3>Bestenliste</h3><ol>${list.length ? list.map((e, i) => `<li class="${i === rank ? 'new' : ''}">${escH(fmtE(e))} <i>${escH(e.n)}</i><br><span>${escH(e.t)}</span></li>`).join('') : '<li><span>noch keine Einträge</span></li>'}</ol></div>`;
      el.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => el.classList.remove('show'), 5000);
    },
    duel(d) {
      if (!d || d.done) { bar.style.display = 'none'; return; }
      bar.style.display = 'block'; const gap = d.ps - d.cs;
      document.getElementById('wfDuelT').textContent = 'Sprint gegen die Achterbahn · ' + (gap >= 0 ? 'Du führst +' : 'Zug vorn ') + Math.abs(gap).toFixed(0) + ' m · noch ' + Math.max(0, d.len - Math.max(d.ps, d.cs)).toFixed(0) + ' m';
      document.getElementById('wfDuelP').style.left = clamp(d.ps / d.len, 0, 1) * 100 + '%'; document.getElementById('wfDuelC').style.left = clamp(d.cs / d.len, 0, 1) * 100 + '%';
    },
    hide() { el.classList.remove('show'); bar.style.display = 'none'; }
  };
})();
function onRaceEvent(e) {
  if (!race || e.who !== player || !e.data) return;
  const id = race.track.def.id;
  if (e.kind === 'jump') pop.show('Sprung über den Huangpu', fmt1(e.data.d) + ' m', 'Anlauf mit Ø ' + Math.round(e.data.rel * 100) + ' % FTP', 'wf-sprung-' + id, { d: +e.data.d.toFixed(1), p: Math.round(e.data.rel * 100) }, (a, b) => a.d - b.d, x => fmt1(x.d) + ' m · ' + x.p + ' %');
  else if (e.kind === 'splash') pop.show('Sprung über den Huangpu', 'Platsch!', 'Zu wenig Schwung: Anlauf mit Ø ' + Math.round(e.data.rel * 100) + ' % FTP, ab 60 % klappt es', 'wf-sprung-' + id, null, null, x => fmt1(x.d) + ' m · ' + x.p + ' %');
  else if (e.kind === 'duel') { const m = (e.data.win ? 1 : -1) * e.data.margin; pop.show('Sprint gegen die Achterbahn', e.data.win ? 'Gewonnen!' : 'Verloren', e.data.win ? fmt1(e.data.margin) + ' s vor dem Zug' : 'Der Zug war ' + fmt1(e.data.margin) + ' s schneller. Tipp: Sprint (Leertaste) halten', 'wf-duell-' + id, { m: +m.toFixed(2) }, (a, b) => a.m - b.m, x => (x.m >= 0 ? '+' : '−') + fmt1(Math.abs(x.m)) + ' s'); }
}
const T = THREE;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const hex = c => parseInt(String(c).slice(1), 16);
const S = loadSettings();

// ---------- Szene ----------
const canvas = document.getElementById('gl');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
const bloom = createBloom(renderer);
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 1, 0.3, 900);
const hemi = new T.HemisphereLight(0xffffff, 0x444466, 1); scene.add(hemi);
const sun = new T.DirectionalLight(0xffffff, 1); sun.position.set(60, 120, 40); scene.add(sun);
initShadows(renderer, sun, scene);
function pr() { const d = window.devicePixelRatio || 1; return S.quality === 'low' ? Math.min(d, 0.8) : S.quality === 'high' ? Math.min(d, 2) : Math.min(d, 1.4); }
function resize() { renderer.setPixelRatio(pr()); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); document.getElementById('hud').style.setProperty('--us', S.hudScale || 1); }
addEventListener('resize', resize); resize();

const hud = new Hud(document.getElementById('hud'));
const gwFx = new GwRace(scene, camera); // Gegenwind (Idee I-08), nur auf Strecken mit gegenwind: true
// Linie auf der Fahrbahn auf Höhe des Achterbahnzugs, sobald er vorn liegt (zeigt, wie viel Gas nötig ist)
const duelLine = (() => {
  const g = new T.Group(); g.visible = false;
  const tex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(0.1, 'rgba(255,40,60,1)'); gr.addColorStop(0.9, 'rgba(255,40,60,1)'); gr.addColorStop(1, 'rgba(255,40,60,0)'); x.fillStyle = gr; x.fillRect(0, 6, 256, 20); x.fillStyle = '#fff'; x.fillRect(16, 14, 224, 4); return new T.CanvasTexture(c); })();
  const bar = new T.Mesh(new T.PlaneGeometry(1, 1.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); bar.position.y = 0.12; g.add(bar);
  const wall = new T.Mesh(new T.PlaneGeometry(1, 2.2), new T.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); wall.position.y = 1.1; g.add(wall);
  scene.add(g); const a = { x: 0, y: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0, ks: 0, g: 0 };
  return {
    update(d, t) {
      if (!race || !d || d.done || d.cs <= d.ps + 1) { g.visible = false; return; }
      const w = race.track.ROAD * 2; bar.scale.x = w; wall.scale.x = w; race.track.at(d.s0 + d.cs, a);
      g.position.set(a.x, a.y, a.z); g.rotation.y = a.yaw; g.visible = true; wall.material.opacity = 0.16 + 0.08 * Math.sin(t * 8);
    }
  };
})();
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
    const draw = () => VEH.forEach((v, i) => { if (!canvases[i]) return; const g = mkRig(i, color); g.root.rotation.y = -0.6; sc.add(g.root); cam.position.set(5.2, 2.6, 6.4); cam.lookAt(0, 0.6, 0); r.render(sc, cam); const c = canvases[i].getContext('2d'); c.clearRect(0, 0, 320, 200); c.drawImage(r.domElement, 0, 0); sc.remove(g.root); });
    draw(); modelsReady.then(draw);   // Raumfahrzeuge erscheinen, sobald ihre Modelle geladen sind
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
const ctl = { mode: 'trainer', manual: false, r: 0.85, sprint: false };
// Spurwahl (Handy oder Pfeiltasten, nur auf Strecken mit laneCtl und nicht online): fern = Handy-Verbindung, laneUi = Spuranzeige
let fern = null, laneUi = null, laneHint = -99, laneTick = 0;
function laneCmd(d) {
  if (!race || !player || !player.laneSt || !race.track.lanes) return;
  const first = player.laneSt.auto; player.laneSt.auto = false;
  if (first) toast('Spurwahl aktiv: Du wählst die Spur jetzt selbst (◀ ▶). Blockiert dich jemand, wechsle zum Überholen.');
  shiftLane(player.laneSt, d, race.t, race.track.lanes, player.lat);
  laneShow();
}
// Feuer: want = Fahrer oder null (dann der nächste vor dir, sonst der nächste hinter dir)
function fireCmd(want) {
  if (!race || !player || !race.puckOn || race.t <= 0) return;
  if (!(player.items && player.items.length)) toast('Nichts zum Abfeuern: je 20 Münzen gibt es Puck oder Blei-Anhänger'); else { const n0 = race.pucks.length; race.fire(player, want || null); if (race.pucks.length > n0) pipShow(race.pucks[race.pucks.length - 1].target, 9, '🎯 Puck fliegt auf ' + race.pucks[race.pucks.length - 1].target.name, ''); }
  laneShow();
}
// Trainer-Widerstand in 5 Stufen (Handy oder Tasten 6 bis 0 … hier: Bild↑/Bild↓): verschiebt die Steigung am Trainer. Zahlen sind Vorschläge.
const RES_GRADE = [-2, -1, 0, 1.5, 3], RES_NAME = ['sehr leicht', 'leicht', 'normal', 'schwer', 'sehr schwer'];
let resLevel = 3;
function setRes(n) {
  resLevel = clamp(Math.round(n), 1, 5); gwFx.resOffset = RES_GRADE[resLevel - 1];
  toast('Trainer-Widerstand: Stufe ' + resLevel + ' (' + RES_NAME[resLevel - 1] + ', ' + (RES_GRADE[resLevel - 1] >= 0 ? '+' : '') + String(RES_GRADE[resLevel - 1]).replace('.', ',') + ' % Steigung)' + (trainer.connected && trainer.cp ? '' : ' · wirkt nur, wenn der Trainer mit Steuerung gekoppelt ist'));
  laneShow();
}
// Befehl vom Handy (Protokoll in fern.js)
function fernCmd(c) {
  if (!race || !player) return; const k = c[0], a = c.slice(1);
  if (k === 'L') laneCmd(-1); else if (k === 'R') laneCmd(1);
  else if (k === 'F') fireCmd(a === '-' || a === '' ? null : race.R[+a]);
  else if (k === 'A') { const kind = Object.keys(GOALS)[parseInt(a, 36)]; if (kind) race.accept(player, kind); }
  else if (k === 'W') setRes(+a);
}
// Kurzes Fenster in der Bildmitte: Treffer (Kevin, 12.12.2026)
const hitPop = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:32%;transform:translate(-50%,-50%) scale(.8);z-index:60;padding:16px 30px;border-radius:18px;font:800 calc(30px*var(--u,1)) system-ui,sans-serif;color:#fff;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5);border:3px solid rgba(255,255,255,.85);opacity:0;transition:opacity .18s,transform .18s;pointer-events:none'; document.body.appendChild(d); let t = null;
  return (title, sub, bad) => { d.innerHTML = title + (sub ? '<div style="font:600 calc(16px*var(--u,1)) system-ui;margin-top:4px">' + sub + '</div>' : ''); d.style.background = bad ? 'linear-gradient(160deg,#e0403a,#a81f2a)' : 'linear-gradient(160deg,#ff9a1f,#e2560f)'; d.style.opacity = 1; d.style.transform = 'translate(-50%,-50%) scale(1)'; clearTimeout(t); t = setTimeout(() => { d.style.opacity = 0; d.style.transform = 'translate(-50%,-50%) scale(.8)'; }, 2300); }; })();
// Treffer-Kamera: kleines Fenster oben in der Mitte zeigt live den Mitfahrer, auf den du geschossen hast (Kevin, 12.12.2026).
// Zweite Kamera, die denselben 3D-Raum in einen Ausschnitt der Zeichenfläche zeichnet; Rahmen und Text liegen als HTML darüber.
const pip = { q: null, t: 0, cam: new T.PerspectiveCamera(50, 16 / 9, 0.3, 900), pos: new T.Vector3(), look: new T.Vector3(), el: null, cap: null, w: 0, h: 0, x: 0, y: 0 };
function pipShow(q, secs, title, sub, bad) {
  if (!pip.el) { pip.el = document.createElement('div'); pip.el.style.cssText = 'position:fixed;z-index:58;pointer-events:none;border:3px solid #fff;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.55);display:none;overflow:hidden';
    pip.cap = document.createElement('div'); pip.cap.style.cssText = 'position:absolute;left:0;right:0;bottom:0;padding:6px 10px;font:800 calc(17px*var(--u,1)) system-ui,sans-serif;color:#fff;text-align:center'; pip.el.appendChild(pip.cap); document.body.appendChild(pip.el); }
  const first = pip.q !== q || pip.t <= 0; pip.q = q; pip.t = secs; pip.first = first;
  pip.cap.innerHTML = title + (sub ? ' <span style="font-weight:600;opacity:.9">· ' + sub + '</span>' : ''); pip.cap.style.background = bad ? 'rgba(200,40,45,.9)' : 'rgba(226,86,15,.9)'; pip.el.style.borderColor = bad ? '#ff8a8a' : '#ffe27a';
}
function pipRender(dt) {
  if (!pip.q || pip.t <= 0 || !race) { if (pip.el && pip.el.style.display !== 'none') pip.el.style.display = 'none'; return; }
  pip.t -= dt; const rg = rigs[pip.q.id]; if (!rg) { pip.t = 0; return; }
  const W = innerWidth, H = innerHeight, w = Math.round(clamp(W * 0.3, 240, 460)), h = Math.round(w * 9 / 16), x = Math.round((W - w) / 2), y = Math.round(H * 0.2);
  if (pip.w !== w || pip.x !== x || pip.y !== y || pip.el.style.display === 'none') { pip.w = w; pip.x = x; pip.y = y; pip.el.style.cssText += ';display:block;left:' + (x - 3) + 'px;top:' + (y - 3) + 'px;width:' + w + 'px;height:' + h + 'px'; pip.cam.aspect = w / h; pip.cam.updateProjectionMatrix(); }
  // Kamera schräg vor dem Ziel, blickt zurück: man sieht den Puck kommen und das Trudeln
  const a = race.track.at(pip.q.s, tmpA), p = rg.root.position, side = pip.q.lat > 0 ? -1 : 1;
  pip.look.set(p.x, p.y + 1.1, p.z); const tx = p.x + a.tx * 9 + a.lx * 3.5 * side, tz = p.z + a.tz * 9 + a.lz * 3.5 * side, ty = p.y + 3.2;
  if (pip.first) { pip.pos.set(tx, ty, tz); pip.first = false; } else pip.pos.lerp(_pv.set(tx, ty, tz), 1 - Math.exp(-dt * 5));
  pip.cam.position.copy(pip.pos); pip.cam.lookAt(pip.look);
  renderer.setScissorTest(true); renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h); renderer.render(scene, pip.cam);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
}
const _pv = new T.Vector3();
// Rempler (Kevin, 12.12.2026: „bei remplern akustisch und visuell“): dumpfer Schlag, Funken an der Stoßstelle, Kamera wackelt, Bildrand blitzt
const bumpFx = (() => { const N = 36, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const pts = new T.Points(g, new T.PointsMaterial({ size: 0.34, color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  const edge = document.createElement('div'); edge.style.cssText = 'position:fixed;inset:0;z-index:28;pointer-events:none;opacity:0;box-shadow:inset 0 0 calc(120px*var(--u,1)) calc(30px*var(--u,1)) rgba(255,150,60,.85)'; document.body.appendChild(edge);
  return { pts, pos, vel, N, life: 0, shake: 0, edge }; })();
function onBump(b) {
  if (!race || !player || (b.back !== player && b.front !== player)) return;
  const k = clamp(b.dv / 7, 0.25, 1), rb = rigs[b.back.id]; Sfx.bump(k); bumpFx.shake = Math.max(bumpFx.shake, 0.25 + 0.5 * k); if (!rb) return;
  const p = rb.root.position, y = rb.root.rotation.y, fx = -Math.sin(y), fz = -Math.cos(y);
  for (let i = 0; i < bumpFx.N; i++) { bumpFx.pos.set([p.x + fx * 2 + (Math.random() - 0.5) * 1.2, p.y + 0.5 + Math.random() * 0.5, p.z + fz * 2 + (Math.random() - 0.5) * 1.2], i * 3); bumpFx.vel.set([(Math.random() - 0.5) * 9 - fx * 3, 2 + Math.random() * 5, (Math.random() - 0.5) * 9 - fz * 3], i * 3); }
  bumpFx.life = 1; bumpFx.pts.visible = true;
}
function bumpFrame(dt) {
  const f = bumpFx; f.edge.style.opacity = f.shake > 0.02 ? f.shake * 0.9 : 0;
  if (f.shake > 0.01) { camera.position.x += (Math.random() - 0.5) * f.shake * 0.5; camera.position.y += (Math.random() - 0.5) * f.shake * 0.35; f.shake *= Math.exp(-dt * 7); }
  if (f.life <= 0) return; f.life -= dt * 2.2;
  for (let i = 0; i < f.N * 3; i += 3) { f.vel[i + 1] -= 16 * dt; f.pos[i] += f.vel[i] * dt; f.pos[i + 1] += f.vel[i + 1] * dt; f.pos[i + 2] += f.vel[i + 2] * dt; }
  f.pts.geometry.attributes.position.needsUpdate = true; f.pts.material.opacity = Math.max(0, f.life); if (f.life <= 0) f.pts.visible = false;
}
// F1-Überholer (f1.js): Warnton und Handy-Warnung, wenn er in deiner Spur kommt; Motorgeräusch beim Vorbeifahren; Rempler-Effekt beim Rammen
let f1Warned = null;
function onF1(e) {
  if (!race || !player) return;
  if (e.kind === 'pass') Sfx.f1pass();
  else if (e.kind === 'ram' && e.r === player) { Sfx.bump(1); bumpFx.shake = 0.9; hitPop('🏎️ Weggerammt!', e.shield ? 'Das Schild fängt den Stoß ab' : 'Ein F1-Wagen schiebt dich auf die Nachbarspur', true); if (fern) fern.event('G' + 9); }
}
function f1Frame() {
  if (!race || !player || !race.f1 || !race.f1.length || !race.track.lanes) { f1Warned = null; return; }
  const f = race.f1.find(q => q.s < player.s && Math.abs(race.track.lanes[q.lane] - player.lat) < 2.3 && player.s - q.s < 150);
  if (f && f1Warned !== f) { f1Warned = f; Sfx.f1warn(); if (fern) fern.event('V'); } else if (!f) f1Warned = null;
}
function onHit(h) {
  if (!race || !player) return; const mine = h.by === player, me = h.q === player; if (!mine && !me) return;
  const i = race.R.indexOf(mine ? h.q : h.by);
  if (mine && h.lost) { if (h.q) pipShow(h.q, 1.6, '✖ ' + h.lost, '', true); return; }
  if (mine && h.shield) { pipShow(h.q, 2, '🛡️ Abgewehrt', h.q.name + ' hatte ein Schild', true); if (fern) fern.event('h' + i); }
  else if (mine) { pipShow(h.q, h.item === 'blei' ? 3.2 : 2.6, h.item === 'blei' ? '⚓ Blei-Anhänger sitzt!' : '🎯 Treffer!', h.item === 'blei' ? h.q.name + ' zieht 8 s Blei hinter sich her' : 'Du hast ' + h.q.name + ' getroffen'); if (fern) fern.event((h.item === 'blei' ? 'K' : 'H') + i); }
  else if (h.shield) hitPop('🛡️ Schild hält', 'Angriff von ' + h.by.name + ' abgewehrt');
  else { hitPop(h.item === 'blei' ? '⚓ Blei-Anhänger an dir!' : '💥 Getroffen!', 'von ' + h.by.name, true); if (fern) fern.event((h.item === 'blei' ? 'k' : 'G') + i); }
}
function laneShow() {
  if (!player || !player.laneSt || !race.track.lanes) return;
  const i = player.laneSt.lane != null ? player.laneSt.lane : nearestLane(race.track.lanes, player.lat);
  if (laneUi) laneUi.lane(i);
  if (!fern) return;
  const it = (player.items || []).map(k => (k === 'blei' ? 'b' : 'p')).join('').padEnd(3, '-').slice(0, 3);
  fern.page('S' + i + it + resLevel + (player.laneSt.auto ? 'a' : 's'));
  fern.page('O' + race.R.map((r, k) => ({ r, k })).sort((a, b) => b.r.s - a.r.s).map(o => (o.r === player ? 'M' : String(o.k))).join('').slice(0, 8));
  const keys = Object.keys(GOALS); fern.page('A' + (player.offer && !player.goal ? player.offer.kinds.map(k => keys.indexOf(k).toString(36)).join('') : ''));
}
function laneFrame(dt) {
  if (!player || !player.laneSt || race.t < 0) return;
  laneTick += dt; if (laneTick > 0.25) { laneTick = 0; laneShow(); }
  if (player.blocked && !player.laneSt.auto && race.t - laneHint > 12) { laneHint = race.t; toast('Vor dir fährt jemand: Spur wechseln (◀ ▶), um zu überholen'); if (fern) fern.event('B'); }
}
function laneStop() { if (fern) fern.close(); if (laneUi && laneUi !== (fern && fern.panel)) laneUi.close(); fern = null; laneUi = null; }
let startHold = false; // Trainer-Modus: Countdown startet erst, wenn auf dem Trainer getreten wird (über START_W) oder eine andere Steuerung gewählt wird
const START_W = 30;
const feel = new Feel(); // Widerstand am Trainer folgt der Steigung der Strecke (nicht bei Gegenwind, dort steuert gw-race.js)
function feelStop() { if (feel.used && trainer.connected && trainer.cp) trainer.setSim(0, 0); feel.reset(); }
// Steuerung: 'trainer' (Standard: Leistung kommt vom Smarttrainer), 'keys' (Pfeiltasten) oder 'auto' (Auto-Fahrer). Umgestellt wird nur bewusst.
const MODES = { trainer: 'Trainer', keys: 'Tasten', auto: 'Auto-Fahrer' };
function applyInput() {
  const useT = ctl.mode === 'trainer' && trainer.connected;
  player.real = useT ? trainer.read() : null;
  player.manualR = useT ? null : ctl.mode === 'trainer' ? 0 : ctl.mode === 'keys' ? (ctl.sprint ? 1.8 : ctl.r) : (ctl.sprint ? 1.8 : null);
  player.autoPick = ctl.mode === 'auto';
  if (race.track.input) race.track.input(player, ctl.mode);
}
function setMode(m) { ctl.mode = m; ctl.manual = m === 'keys'; if (m === 'keys') ctl.r = Math.max(0.5, (player && player.brain.r) || 0.85); if (buildCtl.mode) buildCtl.mode(); noTrainer(); }
// Hinweis, wenn der Trainer gewählt, aber nicht verbunden ist
// Vollbild: Knopf im Rennen, schwebender Knopf überall, Taste F im Rennen
function toggleFull() { const d = document; if (!d.fullscreenElement) (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => {})).call(d.documentElement); else (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
{ const b = document.createElement('button'); b.id = 'wfFull'; b.className = 'btn small'; b.title = 'Vollbild an/aus (im Rennen auch Taste F)';
  b.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:70;opacity:.85'; b.onclick = toggleFull; document.body.appendChild(b);
  const lab = () => { b.textContent = document.fullscreenElement ? '⤢ Vollbild aus' : '⛶ Vollbild'; const k = document.getElementById('kFull'); if (k) k.textContent = document.fullscreenElement ? 'Vollbild aus (F)' : 'Vollbild (F)'; };
  lab(); document.addEventListener('fullscreenchange', lab); }
function noTrainer() {
  let d = document.getElementById('wfNoTr');
  const show = !!race && ctl.mode === 'trainer' && (!trainer.connected || startHold);
  if (!show) { if (d) d.style.display = 'none'; return; }
  if (!d) { d = document.createElement('div'); d.id = 'wfNoTr'; d.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:61;background:rgba(16,10,44,.92);border:2px solid #48e8ff;border-radius:14px;padding:12px 16px;color:#fff;font:600 14px system-ui;text-align:center;max-width:min(520px,90vw)';
    d.innerHTML = '<div id="wfNoTrH" style="font-weight:800;color:#48e8ff;margin-bottom:6px"></div><div id="wfNoTrS" style="color:#c8c0ee;font-size:12px;margin-bottom:8px"></div><button class="btn small cy" id="wfNoTrC">Trainer koppeln</button> <button class="btn small" id="wfNoTrK">Mit Tasten fahren</button> <button class="btn small" id="wfNoTrA">Auto-Fahrer</button>';
    document.body.appendChild(d);
    document.getElementById('wfNoTrC').onclick = async () => { await trainer.connect('ctl'); noTrainer(); }; // immer mit Steuerung, damit Steigung und Gegenwind am Trainer spürbar sind
    document.getElementById('wfNoTrK').onclick = () => setMode('keys'); document.getElementById('wfNoTrA').onclick = () => setMode('auto'); }
  d.style.display = 'block'; const con = trainer.connected;
  document.getElementById('wfNoTrH').textContent = con ? 'Tritt in die Pedale, dann startet das Rennen' : 'Kein Trainer verbunden';
  document.getElementById('wfNoTrS').textContent = con ? 'Trainer: ' + trainer.name + ' · jetzt ' + Math.round(trainer.read().watts) + ' W (Start ab ' + START_W + ' W)' : (trainer.status || '');
  document.getElementById('wfNoTrC').style.display = con ? 'none' : '';
}
trainer.on(() => noTrainer());
const keys = new Set(); const tmpA = { x: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0, ks: 0 };
const cam = { yaw: 0, x: 0, y: 4, z: 0, init: false, fov: 62 };

let env = null;
function startRace(lobby, ti) {
  stopRace();
  const track = getTrack(ti), def = track.def;
  scene.add(track.group); env = track.space ? null : createUmwelt({ scene, hemi, sun, camera, track, S });   // Raumstrecken bringen Himmel und Licht selbst mit   // Tageszeit, Wetter, Regen (umwelt.js); ruft track.theme selbst auf
  setShadows(renderer, sun, S.quality !== 'low'); markReceivers(track.group); setSunOffset(track.look && track.look.sun); if (bloom) bloom.setLook(track.look && track.look.grade);
  const laps = LAPS;   // feste Renndistanz: 3 Runden zu je rund 3,15 km (Kevin, 09.12.2026; Rundenlänge Vorgabe Flo)
  race = new Race(track, { laps, countdown: 5, afterMax: lobby.online ? 30 : 6, gegenwind: !!def.gegenwind && !lobby.online, online: !!lobby.online, seed: lobby.online ? lobby.online.seed : null, t0: lobby.online ? lobby.online.t0 : null }); race.listeners.push(onRaceEvent, e => gwFx.event(e)); if (track.calmFx) race.listeners.push(track.calmFx); pop.hide();
  lobby.members.forEach((m, i) => {
    const base = RIDERS[(i * 3 + 1) % RIDERS.length];
    const type = m.you ? { id: 'du', name: S.name, ftp: S.ftp, pace: 0.88, wp: 20, cad: 90, sprint: 0.4, skill: 1, col: m.color } : Object.assign({}, base, { name: m.name, col: m.color });
    const r = race.add(new Racer({ id: 'r' + i, name: m.name, isPlayer: !!m.you, vi: m.veh, color: m.color, num: i + 1, type, ftp: type.ftp, remote: !!m.remote, kg: m.you ? S.weight : 75 })); r.netId = m.netId || null;
    const rig = new Rig(m.veh, { color: hex(m.color), number: i + 1, soft: S.soft != null ? S.soft : 0.15, lines: !!m.you });
    rig.bumpAt = track.bumpAt; scene.add(rig.root); markCasters(rig.root); rigs[r.id] = rig; r.latPrev = 0;
    if (m.you) player = r;
  });
  if (track.attach) track.attach({ renderer, scene, camera, hemi, sun, race, player, hud, online: !!lobby.online && !race.sync });
  gwFx.attach(race, rigs, player, trainer, toast); gwFx.keyR = () => (ctl.mode === 'keys' ? ctl.r : null);
  race.grid(); if (race.gwOn) { const back = race.R.reduce((a, b) => (b.s < a.s ? b : a)); if (back !== player) { [back.s, player.s] = [player.s, back.s]; [back.lat, player.lat] = [player.lat, back.lat]; back.latT = back.lat; player.latT = player.lat; } }
  netBind = lobby.online ? bindRace(lobby.online, race, player) : null;
  if (track.lanes && (!lobby.online || race.sync)) { if (!player.laneSt) player.laneSt = { lane: null, auto: true }; laneHint = -99; const myRace = race; race.onF1 = onF1; race.onHit = onHit; race.onCoin = n => Sfx.coin(n); race.onBump = onBump; gwFx.resOffset = RES_GRADE[resLevel - 1]; startFern(fernCmd).then(f => { if (race !== myRace) { if (f) f.close(); return; } fern = f; laneUi = f ? f.panel : laneBadge(); if (f) race.R.forEach((r, k) => { if (r !== player) f.page('N' + k + r.name.slice(0, 7)); }); laneShow(); }); }
  ctl.mode = S.drive === 'manual' ? 'keys' : S.drive === 'auto' ? 'auto' : 'trainer'; ctl.manual = ctl.mode === 'keys'; ctl.r = 0.85; ctl.sprint = false; player.autoPick = false;
  if (ctl.mode === 'trainer' && !trainer.connected) trainer.autoConnect().then(() => noTrainer());
  startHold = !lobby.online && ctl.mode === 'trainer'; // online startet der Raum gemeinsam, dort wird nicht gewartet
  hud.setTrack(track); hud.setAll(race); hud.onPick = k => race.accept(player, k); hud.show(true);
  const demo = document.getElementById('demoBar'); demo.innerHTML = '<span class="tag">' + (trainer.connected ? 'Trainer: ' + trainer.name : ctl.mode === 'trainer' ? 'Trainer gewählt' : 'Demo') + (lobby.online ? ' · Online, ' + lobby.members.length + ' Fahrer · ' : ' · simulierte Mitfahrer · ') + laps + ' Runden</span>';
  music.play(def.biome);
  buildCtl(); tel.start(race, player, S, trainer, def.name); toast('Testphase: Am Rennende geht ein Rennbericht (Watt, Kadenz, Verlauf, Trainer-Log, Name) automatisch an die Entwickler.'); if (race.gwOn) setTimeout(() => race && toast('🌪️ Gegenwind aktiv: Du startest hinten. ↑/↓ Leistung in 5-%-Schritten, G holt sofort eine Challenge, S schickt dir einen Test-Sturm (beides zum Testen).'), 6500);
  cam.init = false; cam.y0 = 0; cdShown = 99; finishedShown = false; paused = false; acc = 0; last = performance.now(); running = true; speedMul = 1;
  noTrainer(); document.getElementById('wfFull').style.display = 'none'; // im Rennen gibt es den Knopf in der Steuerleiste
  requestAnimationFrame(frame);
}
// Einblendungen des Rennens wegräumen, bevor die Auswertung erscheint (sonst liegen Münzanzeige, Sprint-Fenster und Gegenwind darüber)
function clearRaceOverlays() { calmEl.style.display = 'none'; pop.hide(); duelLine.update(null, 0); gwFx.detach(); laneStop(); if (race && race.track.detach) race.track.detach(); if (pip.el) pip.el.style.display = 'none'; pip.t = 0; }
function stopRace() {
  calmEl.style.display = 'none'; if (bloom) bloom.setLook(null); setSunOffset(null);
  music.stop(); pop.hide(); duelLine.update(null, 0); gwFx.detach(); feelStop(); laneStop();
  running = false; if (netBind) { netBind.close(); netBind = null; } if (!race) return;
  if (tel.active && !race.over && race.t > 15) sendReport('abgebrochen'); else tel.active = false;
  for (const id in rigs) scene.remove(rigs[id].root); rigs = {}; scene.remove(race.track.group); if (race.track.detach) race.track.detach(); if (env) { env.dispose(); env = null; } race = null; player = null; hud.show(false); noTrainer(); document.getElementById('wfFull').style.display = '';
}
function buildCtl() {
  const c = document.getElementById('ctl'); c.style.top = 'calc(240px*var(--u))';
  c.innerHTML = '<button class="btn small" id="kMode"></button><button class="btn small" id="kUp">Leistung +</button><button class="btn small" id="kDn">Leistung −</button><button class="btn small pink" id="kSp">Sprint (halten)</button><button class="btn small cy" id="kSpd">Tempo ×1</button><button class="btn small" id="kMus"></button><button class="btn small" id="kFull">Vollbild (F)</button><button class="btn small" id="kEnd">Beenden</button>';
  const mode = () => { document.getElementById('kMode').textContent = 'Steuerung: ' + MODES[ctl.mode] + (ctl.mode === 'trainer' && !trainer.connected ? ' (nicht verbunden)' : ''); };
  mode(); buildCtl.mode = mode;
  // Knopf wechselt bewusst: Trainer -> Tasten -> Auto-Fahrer -> Trainer
  document.getElementById('kMode').onclick = () => setMode(ctl.mode === 'trainer' ? 'keys' : ctl.mode === 'keys' ? 'auto' : 'trainer');
  const nudge = d => { if (ctl.mode === 'trainer' && trainer.connected) return; if (ctl.mode !== 'keys') setMode('keys'); ctl.r = clamp(ctl.r + d, 0.3, 2.0); };
  document.getElementById('kUp').onclick = () => nudge(0.08); document.getElementById('kDn').onclick = () => nudge(-0.08);
  const sp = document.getElementById('kSp'); sp.onpointerdown = () => ctl.sprint = true; sp.onpointerup = sp.onpointerleave = () => ctl.sprint = false;
  document.getElementById('kSpd').onclick = e => { speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 4 : 1; e.target.textContent = 'Tempo ×' + speedMul; };
  const mus = () => { document.getElementById('kMus').textContent = music.on ? 'Musik: an (M)' : 'Musik: aus (M)'; }; mus(); buildCtl.mus = mus;
  document.getElementById('kMus').onclick = () => { music.toggle(); mus(); };
  document.getElementById('kFull').onclick = toggleFull;
  // Beenden: nach mehr als 10 s Fahrt die Auswertung zeigen (Kevin, 12.12.2026), sonst direkt ins Menü
  document.getElementById('kEnd').onclick = () => { if (race && !race.over && race.t > 10) { race.over = true; race.aborted = true; feelStop(); sendReport('abgebrochen'); clearRaceOverlays(); menu.go('results', race); } else { stopRace(); menu.go('start'); } };
  document.getElementById('help').textContent = (race && race.gwOn ? 'G Gegenwind-Challenge · S Test-Sturm · ' : '') + (race && race.track.lanes ? '←/→ Spur · ' + (race.puckOn ? 'Enter Feuer · Bild↑/↓ Widerstand · ' : '') : '') + '↑/↓ ±5 % · Leertaste Sprint · T Trainer · A Auto · 1/2/3 Aufgabe · M Musik · F Vollbild';
}
// Zahlentaste 1 bis 4 (auch Ziffernblock): wählt die Aufgabe mit dieser Nummer in der Anzeige (vorher fest 1 Sprint, 2 Intervall, 3 Kadenz)
const pickNo = e => { const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code || ''); return m ? +m[1] : '1234'.includes(e.key) && e.key.length === 1 ? +e.key : 0; };
addEventListener('keydown', e => {
  if (!race || !player) return; const k = e.key;
  // ↑/↓: Leistung in 5-%-Schritten der FTP, Halten wiederholt; nie, solange der Trainer gewählt und verbunden ist
  if (k === 'Enter' && race.puckOn) { e.preventDefault(); fireCmd(null); return; }
  if ((k === 'PageUp' || k === 'PageDown') && player.laneSt) { e.preventDefault(); setRes(resLevel + (k === 'PageUp' ? 1 : -1)); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { if (player.laneSt) { e.preventDefault(); laneCmd(k === 'ArrowLeft' ? -1 : 1); } return; }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); if (ctl.mode === 'trainer' && trainer.connected) return; if (ctl.mode !== 'keys') setMode('keys'); const d = k === 'ArrowUp' ? 0.05 : -0.05; ctl.r = clamp(Math.round((ctl.r + d) * 20) / 20, 0.3, 2); return; }
  if (race.track.key && race.track.key(k)) return; // Raumstrecken: U (UFO-Jagd) und B (Blitzer) zum Ausprobieren
  if ((k === 'g' || k === 'G') && race.gwOn) { window.__party.gwForce(); return; } // Test: Gegenwind-Challenge sofort holen
  if ((k === 's' || k === 'S') && race.gwOn) { race.gwSelfTest(player); return; } // Test: Sturm auf dich selbst (sehen und am Trainer spüren)
  if (k === ' ') { e.preventDefault(); if (!(ctl.mode === 'trainer' && trainer.connected)) { if (ctl.mode === 'trainer') setMode('keys'); ctl.sprint = true; } } else if (k === 'a' || k === 'A') { setMode('auto'); } else if (k === 't' || k === 'T') { setMode('trainer'); } else if (k === 'f' || k === 'F') { toggleFull(); } else if (pickNo(e)) { const kd = player.offer && player.offer.kinds[pickNo(e) - 1]; if (kd) race.accept(player, kd); } else if (k === 'p' || k === 'P') paused = !paused; else if (k === 'm' || k === 'M') { music.toggle(); if (buildCtl.mus) buildCtl.mus(); }
  if (k === 'v' || k === 'V') { cam.q1 = cam.q1 ? 0 : 1; return; } // Kamera: hinten oder Dreiviertelansicht
  keys.add(k);
});
addEventListener('keyup', e => { keys.delete(e.key); if (e.key === ' ') ctl.sprint = false; });

function pose(r, rig, dt, v) {
  const a = race.track.at(r.s, tmpA); const lv0 = dt > 0 ? (r.lat - r.latPrev) / dt : 0; r.latPrev = r.lat; r.lvS = (r.lvS || 0) + (lv0 - (r.lvS || 0)) * Math.min(1, dt * 5); const lv = r.lvS; // geglättet, sonst zittert die Fahrtrichtung
  const lat = r.lat + (r.xoff || 0), x = a.x + a.lx * lat, z = a.z + a.lz * lat; // xoff, yoff, spin: Parkbucht und UFO auf den Raumstrecken
  // Sprung: in der Luft eigene Höhe und Neigung, beim Platsch unter Wasser; ferne Fahrer fliegen auf einer geschätzten Parabel
  const J = race.track.jump; let y = (a.y || 0) + (a.ly || 0) * lat + (r.yoff || 0), pitch = Math.atan(a.g || 0);
  if (r.air) { y = r.y; pitch = clamp(Math.atan2(r.vy, Math.max(r.v, 1)), -0.6, 0.5); }
  else if (r.splash > 0 && J) y = J.water - 3;
  else if (J && r.remote) { const lp = ((r.s % race.track.LEN) + race.track.LEN) % race.track.LEN, u = lp - J.s0; if (u > 0 && u < J.gap + 20) y = race.track.HS[J.g0] + arcHeight(Math.max(r.v, J.vNeed), J.lip, u); }
  rig.root.position.set(x, y, z); rig.root.rotation.order = 'YXZ'; rig.root.rotation.x = pitch;
  const sp = Math.max(r.v, 3), vx = a.tx * sp + a.lx * lv * -1, vz = a.tz * sp + a.lz * lv * -1;
  rig.root.rotation.y = Math.atan2(-vx, -vz) + (r.spin || 0); rig.root.rotation.z = a.roll || 0;
}
// Ruhezone (Sonntagsfahrt): kleine Anzeige oben, solange man im Zonenstück ist; danach kurz das Ergebnis bzw. der Rückenwind
const calmEl = (() => { const d = document.createElement('div'); d.id = 'calmBar'; d.style.cssText = 'position:fixed;left:50%;top:calc(118px*var(--u,1));transform:translateX(-50%);z-index:30;display:none;padding:8px 16px;border-radius:14px;background:rgba(20,40,34,.82);color:#eafff2;font:600 15px system-ui,sans-serif;text-align:center;min-width:260px;box-shadow:0 4px 18px rgba(0,0,0,.3)'; document.body.appendChild(d); return d; })();
function calmBar() {
  const cz = player && player.cz; if (!cz) { calmEl.style.display = 'none'; return; }
  if (cz.inZone) { const z = zoneOfKind(race.calm.kind), cadT = player.cadT || 90, sh = Math.round(calmProgress(cz) * 100), ok = calmIn(cz, z, cadT), left = Math.max(0, Math.ceil(CALM.needS - cz.tOk));
    const now = z.band ? Math.round(cz.cad || 0) + ' U/min' : Math.round(cz.rel * 100) + ' %', high = z.band ? (cz.cad || 0) > cadT + z.band : cz.rel > z.hi;
    const cps = race.calm.cps && race.calm.cps.length ? ` · ${'🍇'.repeat(cz.cpOk)}${'·'.repeat(Math.max(0, race.calm.cps.length - cz.cpOk))}` : '';
    calmEl.innerHTML = `${z.icon} ${z.name} · ${zoneTask(z, cadT)}<div style="margin:6px 0 3px;height:8px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden"><div style="height:100%;width:${sh}%;background:${cz.done ? '#7be0a0' : '#ffd27a'}"></div></div><span style="font-weight:400;opacity:.9">jetzt ${now} ${ok ? '✓ ruhig' : high ? '· etwas ruhiger' : '· etwas mehr'} · ${cz.done ? 'geschafft, Rückenwind!' : 'noch ' + left + ' s'}${cps}</span>`;
    calmEl.style.display = 'block'; }
  else if (player.fx.tail > 0) { calmEl.innerHTML = '🌤 Rückenwind · noch ' + Math.ceil(player.fx.tail) + ' s'; calmEl.style.display = 'block'; }
  else calmEl.style.display = 'none';
}
function frame(ts) {
  if (!running) return; requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  if (!paused && !race.over) {
    // Eingabe
    // Pfeiltasten stellen auf Tasten um, aber nie, solange der Trainer verbunden und gewählt ist (kein versehentliches Umschalten)
    const trLock = ctl.mode === 'trainer' && trainer.connected;
    // Startwarten: erst losrechnen, wenn getreten wird oder auf Tasten/Auto umgestellt wurde
    if (startHold) { if (ctl.mode !== 'trainer' || (trainer.connected && trainer.read().watts > START_W)) { startHold = false; noTrainer(); } else { acc = 0; noTrainer(); } }
    if (!startHold) acc += dt * (trLock ? 1 : speedMul); let n = 0;
    while (acc >= STEP && n < 8) { applyInput(); race.step(STEP); if (race.track.step) race.track.step(STEP); acc -= STEP; n++; }
    if (acc > STEP * 8) acc = 0;
    if (netBind) netBind.tick(performance.now());
    if (!race.gwOn && !startHold && race.t >= 0 && !race.done && ctl.mode === 'trainer' && trainer.connected && trainer.cp) { const now = performance.now() / 1000, g = feel.next(now, player.grade || 0); if (g != null) trainer.setSim(g, 0).then(ok => { if (ok) feel.sent(now, g); }); }
    // Countdown
    const c = Math.ceil(-race.t); if (race.t < 0 && c <= 3 && c !== cdShown) { cdShown = c; hud.countdown(String(c)); } else if (race.t >= 0 && cdShown !== 0) { cdShown = 0; hud.countdown('LOS!'); }
    if (race.done && !race.over) { race.over = true; feelStop(); sendReport('beendet'); clearRaceOverlays(); menu.go('results', race); }
  }
  calmBar(); laneFrame(dt); tel.tick(dt); music.setSpeed(player.v); pop.duel(race.duel); duelLine.update(race.duel, ts / 1000);
  // Darstellung
  const track = race.track; let hacc = 0;
  for (const r of race.R) {
    const rig = rigs[r.id]; pose(r, rig, dt, r.v);
    const dx = rig.root.position.x - camera.position.x, dz = rig.root.position.z - camera.position.z; const near = r.isPlayer || dx * dx + dz * dz < 70 * 70;
    rig.root.visible = dx * dx + dz * dz < 260 * 260 && !(r.splash > 0);
    if (rig.root.visible) rig.update({ v: r.v, ax: r.ax, alat: r.alat, steer: r.steer, boost: r.fx.boost > 0, shield: r.fx.shield > 0, shieldT: r.fx.shield, sog: r.drafting > 0.35, pw: r.last ? r.last.r : 0 }, dt, near); // pw: Leistung als Anteil der FTP, treibt den Schub sichtbar an
    if (r.isPlayer) hacc = rig.hacc;
  }
  // Kamera hinter dem Spieler
  const rp = rigs[player.id].root, yaw = rp.rotation.y;
  if (!cam.init) { cam.yaw = yaw; cam.init = true; }
  cam.yaw += wrapA(yaw - cam.yaw) * (1 - Math.exp(-dt * 4.5));
  // Sprint gegen die Achterbahn: Kamera weicht zur anderen Seite aus, steigt etwas und schaut schräg, damit Zug und Fahrzeug zusammen im Bild sind
  const tp = race.duel && !race.duel.done && track.trainPos ? track.trainPos() : null;
  cam.duel = (cam.duel || 0) + ((tp ? 1 : 0) - (cam.duel || 0)) * Math.min(1, dt * 2);
  let sx = 0, sz = 0; if (tp) { const dx = tp.x - rp.position.x, dz = tp.z - rp.position.z, dl = Math.hypot(dx, dz) || 1; cam.sx = dx / dl; cam.sz = dz / dl; }
  if (cam.duel > 0.001 && cam.sx != null) { sx = cam.sx; sz = cam.sz; }
  cam.q = (cam.q || 0) + ((cam.q1 || 0) - (cam.q || 0)) * Math.min(1, dt * 2.5);
  const dist = (8.2 + player.v * 0.035) * (1 - 0.42 * cam.q) + cam.duel * 4, h = 3.5 - 1.3 * cam.q + cam.duel * 3.5, lat = 5.2 * cam.q;
  const tx = rp.position.x + Math.sin(cam.yaw) * dist + Math.cos(cam.yaw) * lat - sx * 7 * cam.duel, tz = rp.position.z + Math.cos(cam.yaw) * dist - Math.sin(cam.yaw) * lat - sz * 7 * cam.duel;
  const k = race.t < 0 ? 1 : 1 - Math.exp(-dt * 9);
  camera.position.x += (tx - camera.position.x) * (cam.init && cam.x ? k : 1); camera.position.z += (tz - camera.position.z) * (cam.init && cam.x ? k : 1); cam.x = 1;
  camera.position.y += (rp.position.y + h + (player.fx.boost > 0 ? Math.sin(ts * 0.09) * 0.03 : 0) - camera.position.y) * (race.t < 0 || !cam.y0 ? 1 : 1 - Math.exp(-dt * 6)); cam.y0 = 1;
  if (env) env.update(dt);
  followSun(sun, rp.position);
  camera.lookAt(rp.position.x - Math.sin(cam.yaw) * 10 + sx * 9 * cam.duel, rp.position.y + 1.5 + (player.grade || 0) * 10 + cam.duel * 1.5, rp.position.z - Math.cos(cam.yaw) * 10 + sz * 9 * cam.duel);
  if (track.camFx) track.camFx(camera, rp.position, dt);
  if (window.__party && window.__party.camOverride) window.__party.camOverride(camera, rp.position, cam.yaw);   // Testhaken: feste Kamera für Nahaufnahmen
  const fovT = 62 + clamp(player.v - 10, 0, 22) * 0.55 + (player.fx.boost > 0 ? 8 : 0) + (player.drafting > 0.4 ? 3 : 0); cam.fov += (fovT - cam.fov) * Math.min(1, dt * 3); camera.fov = cam.fov; camera.updateProjectionMatrix();
  track.update(rp.position.x, rp.position.z, performance.now() / 1000, dt, rp.position.y, race.duel, player);
  gwFx.frame(dt, renderer);
  bumpFrame(dt); f1Frame();
  if (bloom && S.quality !== 'low') bloom.render(scene, camera); else renderer.render(scene, camera);
  pipRender(dt);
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
  get env() { return env; },
  S, menu, api, hud, trainer, renderer, scene, camera, tel,
  get race() { return race; }, get player() { return player; }, get rigs() { return rigs; }, ctl,
  step(n) { for (let i = 0; i < n && race; i++) { applyInput(); race.step(STEP); if (race.track.step) race.track.step(STEP); } }, setMode, gwFx, laneCmd, fernCmd, Sfx, get fern() { return fern; },
  gwForce(kind) { if (race && player && player.gw && player.gw.phase === 'idle') { forceOffer(player.gw, GW, kind || null); race.emit('Gegenwind-Challenge: ' + player.gw.type.name, 'gw-offer', player, { type: player.gw.type }); } },
  quick(ti, bots) { menu.newLobby(); menu.fillBots(bots != null ? bots : 5); menu.lobby.members.forEach(m => m.ready = true); menu.trackIdx = ti || 0; menu.hide(); startRace(menu.lobby, ti || 0); }
};

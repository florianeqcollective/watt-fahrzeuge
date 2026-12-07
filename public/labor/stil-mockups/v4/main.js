// Übersicht der 20 neuen Entwürfe: Vorschaubilder werden nacheinander im Browser erzeugt,
// ein Klick öffnet den Entwurf live im Vollbild. ?look=<id> öffnet direkt einen Entwurf.
import { LOOKS as LOOKS20, buildLook } from './looks.js';
import { preloadHumans } from '../v2/rider3.js';
await preloadHumans(); // echtes Menschenmodell vor den Vorschaubildern laden

// Eigene Figur: im Browser gespeichert, gilt für alle Entwürfe
const AV_KEY = 'wf_figur_v1';
const AV_DEF = { name: 'KEVIN', jersey: '#1a8fa6', accent: '#ff6a2a', pattern: '0', helmet: '#f4f4f2', visor: '#ff8a3a', frame: '#18191d', skin: '#d9a27e', hair: 'zopf', hairColor: '#4a3426', beard: false, body: 'frau' };
let av = (() => { try { return { ...AV_DEF, ...JSON.parse(localStorage.getItem(AV_KEY) || '{}') }; } catch (e) { return { ...AV_DEF }; } })();
{ const q = new URLSearchParams(location.search).get('koerper'); if (q === 'mann') av = { ...av, body: 'mann', hair: 'kurz', beard: true }; else if (q === 'frau') av = { ...av, body: 'frau', beard: false }; } // nur Ansicht, wird nicht gespeichert
let camMode = (() => { try { return localStorage.getItem('wf_figur_kamera') || 'folgen'; } catch (e) { return 'folgen'; } })();
const THREE = window.THREE;

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const qs = new URLSearchParams(location.search);
const grid = document.getElementById('grid'), viewer = document.getElementById('viewer'), vInfo = document.getElementById('vinfo'), fpsEl = document.getElementById('fps');

const cards = LOOKS20.map((D, i) => {
  const el = document.createElement('article'); el.className = 'card';
  el.innerHTML = `<div class="thumb"><span class="num">${String(i + 1).padStart(2, '0')}</span><img alt=""><span class="wait">wird gebaut …</span><span class="play">Live ansehen</span></div>
    <div class="txt"><h2>${D.name}</h2><p>${D.idea}</p><p class="why"><b>Dranbleiben:</b> ${D.why}</p><p class="tag">Umsetzungsaufwand: ${D.aufwand}</p></div>`;
  el.querySelector('.thumb').onclick = () => openLook(i);
  grid.appendChild(el); return el;
});

let live = null, liveI = -1, t0 = 0, last = 0, fN = 0, fA = 0, fT = 0;
function sizeTo(w, h) { renderer.setSize(w, h, false); }
let thumbGen = 0;
async function thumbs() {
  const gen = ++thumbGen;
  for (let i = 0; i < LOOKS20.length; i++) {
    if (gen !== thumbGen) return;
    if (live) { await new Promise(r => { const iv = setInterval(() => { if (!live) { clearInterval(iv); r(); } }, 300); }); }
    await new Promise(r => setTimeout(r, 20));
    if (gen !== thumbGen || live) { i--; if (gen !== thumbGen) return; continue; }
    sizeTo(800, 450);
    const L = buildLook(renderer, LOOKS20[i], av, 'folgen');
    L.camera.aspect = 16 / 9; L.camera.updateProjectionMatrix();
    let t = 50 + i * 2; L.W.s += t * L.W.speed; L.update(t, 0); for (let k = 0; k < 4; k++) { t += 0.05; L.update(t, 0.05); }
    L.render(t);
    const img = cards[i].querySelector('img'); img.src = canvas.toDataURL('image/jpeg', 0.86); cards[i].classList.add('ready');
    L.dispose();
  }
  document.body.classList.add('thumbs-done');
}

function openLook(i) {
  closeLook(true);
  const D = LOOKS20[i]; liveI = i;
  viewer.classList.add('on'); document.body.classList.add('viewing');
  vInfo.innerHTML = `<h2>${String(i + 1).padStart(2, '0')} · ${D.name}</h2><p>${D.idea}</p><p class="why"><b>Dranbleiben:</b> ${D.why}</p><p class="tag">Umsetzungsaufwand: ${D.aufwand}</p>`;
  setTimeout(() => { live = buildLook(renderer, D, av, camMode); live.setWeather(wxMode, true); const ts = Number(qs.get('t')) || 50; live.W.s += ts * live.W.speed; t0 = performance.now() / 1000 - ts; last = performance.now() / 1000; live.update(ts, 0); }, 30);
  history.replaceState(null, '', `?look=${D.id}`);
}
function closeLook(keep) {
  if (live) { live.dispose(); live = null; }
  if (needThumbs && !keep) { needThumbs = false; cards.forEach(c => c.classList.remove('ready')); setTimeout(thumbs, 50); }
  viewer.classList.remove('on'); document.body.classList.remove('viewing'); history.replaceState(null, '', location.pathname);
}
document.getElementById('back').onclick = closeLook;
document.getElementById('prev').onclick = () => openLook((liveI + LOOKS20.length - 1) % LOOKS20.length);
document.getElementById('next').onclick = () => openLook((liveI + 1) % LOOKS20.length);
addEventListener('keydown', e => { if (!live) return; if (e.key === 'Escape') closeLook(); if (e.key === 'ArrowRight') document.getElementById('next').click(); if (e.key === 'ArrowLeft') document.getElementById('prev').click(); });

const PAUSE = Number(qs.get('pause')) || 0; let PAUSE_N = 0;
// Prüfansicht: ?pause=30&camat=x,y,z,blickhöhe,fov (Kamera relativ zur Fahrerin)
if (qs.get('camat')) { const [x, y, z, ly = 1.15, fov = 30, lx = 0, lz = -0.1] = qs.get('camat').split(',').map(Number); window.__camHold = L => { const r = L.W.rider, c = L.camera; r.updateMatrixWorld(); c.position.copy(r.localToWorld(new THREE.Vector3(x, y, z))); c.lookAt(r.localToWorld(new THREE.Vector3(lx, ly, lz))); c.fov = fov; c.updateProjectionMatrix(); }; }
function frame(ms) {
  requestAnimationFrame(frame);
  if (!live) return;
  const now = ms / 1000, dt = Math.max(0, Math.min(0.05, now - last)); last = now;
  const w = innerWidth, h = innerHeight; const sz = renderer.getSize(new THREE.Vector2()); if (sz.x !== w || sz.y !== h) sizeTo(w, h);
  live.camera.aspect = w / h; live.camera.updateProjectionMatrix();
  if (PAUSE) { live.update(PAUSE, 0.5 * (PAUSE_N++ < 40)); if (window.__camHold) window.__camHold(live); live.render(PAUSE); return; } // Standbild zum Prüfen (?pause=Sekunde)
  live.update(now - t0, dt); live.render(now - t0);
  steigT -= dt; if (steigT <= 0) { steigT = 0.25; const g = live.gradient(); steigEl.querySelector('b').textContent = (g > 0.05 ? '+' : '') + g.toFixed(1).replace('.', ',') + ' %'; steigEl.querySelector('b').style.color = g > 4 ? '#ff8a5a' : g > 1.5 ? '#f2c230' : g < -1.5 ? '#7ad0ff' : '#fff'; steigEl.style.setProperty('--p', Math.min(100, Math.max(4, Math.abs(g) * 12)) + '%'); }
  fN++; fA += dt; if (now - fT > 1) { fT = now; fpsEl.textContent = `${Math.round(fN / fA)} Bilder/s`; fN = 0; fA = 0; }
}
window.__v3 = { get live() { return live; } };
// ---- Wetter und Steigung ----
let wxMode = 'nebel', steigT = 0;
const steigEl = document.getElementById('steig');
function wxButtons() { document.querySelectorAll('#wbar button').forEach(b => b.classList.toggle('on', b.dataset.wx === wxMode)); }
document.querySelectorAll('#wbar button').forEach(b => b.onclick = () => { wxMode = b.dataset.wx; if (live) live.setWeather(wxMode); wxButtons(); });
wxButtons();
requestAnimationFrame(frame);

// ---- Editor für die eigene Figur ----
const ed = document.getElementById('editor'), F = id => document.getElementById('f-' + id);
const FIELDS = ['name', 'jersey', 'accent', 'pattern', 'helmet', 'visor', 'frame', 'skin', 'body', 'hair', 'hairColor'];
function fillForm() { FIELDS.forEach(k => { F(k).value = av[k]; }); F('beard').checked = !!av.beard; document.getElementById('meName').textContent = `Unterwegs als ${av.name || 'Fahrer'} · Trikot ${av.jersey}`; }
let rebuildT = null;
function onChange() {
  FIELDS.forEach(k => { av[k] = F(k).value; }); av.name = (av.name || '').toUpperCase(); av.beard = F('beard').checked;
  try { localStorage.setItem(AV_KEY, JSON.stringify(av)); } catch (e) { /* privat */ }
  document.getElementById('meName').textContent = `Unterwegs als ${av.name || 'Fahrer'} · Trikot ${av.jersey}`;
  if (live) live.setRider(av);
  clearTimeout(rebuildT); rebuildT = setTimeout(() => { if (!live) { cards.forEach(c => c.classList.remove('ready')); thumbs(); } else needThumbs = true; }, 900);
}
let needThumbs = false;
[...FIELDS, 'beard'].forEach(k => { F(k).addEventListener('input', onChange); F(k).addEventListener('change', onChange); });
document.getElementById('meOpen').onclick = document.getElementById('meOpen2').onclick = () => ed.classList.toggle('on');
document.getElementById('meClose').onclick = () => ed.classList.remove('on');
fillForm();
// ---- Kameraeinstellungen in der Live-Ansicht ----
function camButtons() { document.querySelectorAll('#cbar button').forEach(b => b.classList.toggle('on', b.dataset.cam === camMode)); }
document.querySelectorAll('#cbar button').forEach(b => b.onclick = () => { camMode = b.dataset.cam; try { localStorage.setItem('wf_figur_kamera', camMode); } catch (e) { /* privat */ } if (live) live.setCam(camMode); camButtons(); });
camButtons();
if (qs.get('cam')) { camMode = qs.get('cam'); camButtons(); }
if (qs.get('wetter')) { wxMode = qs.get('wetter'); wxButtons(); }
const start = qs.get('look'); const si = LOOKS20.findIndex(d => d.id === start);
if (si >= 0) openLook(si); else thumbs();

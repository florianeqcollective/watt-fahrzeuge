// Stil-Richtungen v2: eine Szene im Vollbild, oben umschaltbar zwischen den drei Looks.
import { LOOKS } from './looks.js';
const THREE = window.THREE;

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const qs = new URLSearchParams(location.search);
const tabs = document.getElementById('tabs'), hud = document.getElementById('hud'), info = document.getElementById('info'), loading = document.getElementById('loading');
const built = {};
let cur = null, curId = null, tOff = Number(qs.get('t') || 0), speed = 1;

LOOKS.forEach(L => {
  const b = document.createElement('button'); b.textContent = L.name; b.dataset.id = L.id;
  b.onclick = () => select(L.id); tabs.appendChild(b);
});
document.getElementById('speed').onclick = e => { speed = speed === 1 ? 4 : 1; e.target.textContent = speed === 1 ? 'Zeitraffer aus' : 'Zeitraffer 4×'; e.target.classList.toggle('on', speed > 1); };
document.getElementById('toggleInfo').onclick = () => info.classList.toggle('min');

function select(id) {
  if (id === curId) return;
  const L = LOOKS.find(l => l.id === id); curId = id;
  tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  info.querySelector('.body').innerHTML = `<h2>${L.name}</h2><p>${L.idea}</p><p class="why"><b>Dranbleiben:</b> ${L.why}</p><p class="tag">Aufwand im Spiel: ${L.effort}</p>`;
  cur = null; hud.innerHTML = ''; hud.className = 'hud-' + id;
  loading.classList.add('on');
  setTimeout(() => {
    if (!built[id]) built[id] = L.build(renderer);
    cur = built[id]; hud.innerHTML = cur.hudHTML || '';
    window.__look = cur;
    if (cur.clock == null) { cur.clock = tOff; cur.W.s += tOff * cur.W.speed; }
    cur.update(cur.clock, 0);
    loading.classList.remove('on');
    history.replaceState(null, '', `?look=${id}`);
  }, 30);
}

let last = performance.now() / 1000, fN = 0, fA = 0, fT = 0, hudT = 0;
const fpsEl = document.getElementById('fps');
function frame(ms) {
  requestAnimationFrame(frame);
  const now = ms / 1000, dt = Math.min(0.05, now - last); last = now;
  const w = window.innerWidth, h = window.innerHeight, sz = renderer.getSize(new THREE.Vector2());
  if (sz.x !== w || sz.y !== h) renderer.setSize(w, h, false);
  if (!cur) return;
  cur.clock += dt * speed;
  cur.camera.aspect = w / h; cur.camera.updateProjectionMatrix();
  cur.update(cur.clock, dt * speed);
  cur.render(cur.clock);
  if (now - hudT > 0.15) {
    hudT = now; cur.hud && cur.hud(cur.clock, hud);
  }
  fN++; fA += dt; if (now - fT > 1) { fT = now; fpsEl.textContent = `${Math.round(fN / fA)} Bilder/s`; fN = 0; fA = 0; }
}
requestAnimationFrame(frame);
select(qs.get('look') || 'illu');

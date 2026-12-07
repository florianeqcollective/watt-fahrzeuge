// Eine WebGL-Fläche für alle Karten: Jede Karte wird per Scissor in ihren Bereich gezeichnet.
// Nur sichtbare Karten werden gebaut, bewegt und gerendert.
import { STYLES } from './styles.js';
import { buildWorld } from './world.js';
import { VERT } from './shaders.js';
const THREE = window.THREE;

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);

const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);

const grid = document.getElementById('grid');
const cards = STYLES.map((st, i) => {
  const el = document.createElement('article'); el.className = 'card';
  el.innerHTML = `<div class="view"><span class="num">${String(i + 1).padStart(2, '0')}</span><span class="hud ${st.hudClass || ''}"></span>${st.overlay || ''}<span class="zoom">Groß ansehen</span></div>
    <div class="txt"><h2>${st.name}</h2><p>${st.idea}</p><p class="why"><b>Dranbleiben:</b> ${st.why}</p><p class="tag">Umsetzungsaufwand: ${st.aufwand}</p></div>`;
  grid.appendChild(el);
  const c = { st, el, view: el.querySelector('.view'), hudEl: el.querySelector('.hud'), W: null, mat: null, rt: null, t0: Math.random() * 30, hudT: 0 };
  c.view.addEventListener('click', () => openModal(c));
  return c;
});

// Großansicht
const modal = document.getElementById('modal'), mView = document.getElementById('mview'), mLayer = document.getElementById('mlayer'), mOver = document.getElementById('mover');
let active = null;
function openModal(c) {
  active = c;
  mOver.innerHTML = `<span class="hud ${c.st.hudClass || ''}"></span>${c.st.overlay || ''}`;
  document.getElementById('mtxt').innerHTML = `<h2>${c.st.name}</h2><p>${c.st.idea}</p><p class="why"><b>Dranbleiben:</b> ${c.st.why}</p><p class="tag">Umsetzungsaufwand: ${c.st.aufwand}</p>`;
  c.hudOrig = c.hudEl; c.hudEl = mOver.querySelector('.hud');
  document.body.classList.add('mopen'); modal.classList.add('open'); mLayer.classList.add('open');
}
function closeModal() { if (!active) return; active.hudEl = active.hudOrig; active = null; document.body.classList.remove('mopen'); modal.classList.remove('open'); mLayer.classList.remove('open'); }
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
mLayer.querySelector('.close').addEventListener('click', closeModal);
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function ensure(c) {
  if (c.W) return;
  c.W = buildWorld(c.st.world);
  c.st.setup && c.st.setup(c.W);
  if (c.st.post) {
    const uniforms = {
      tDiffuse: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
      near: { value: 0.5 }, far: { value: 700 }, ortho: { value: 0 }, boost: { value: 0 },
    };
    for (const [k, v] of Object.entries(c.st.post.uniforms || {})) uniforms[k] = { value: v };
    c.mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: c.st.post.frag, depthTest: false, depthWrite: false });
  }
}
function makeRT(w, h, nearest) {
  const f = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f, depthBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(w, h); rt.depthTexture.type = THREE.UnsignedIntType;
  return rt;
}

let last = performance.now() / 1000, fpsAcc = 0, fpsN = 0, fpsT = 0;
const fpsEl = document.getElementById('fps');
function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000, dt = Math.min(0.05, now - last); last = now;
  const W0 = window.innerWidth, H0 = window.innerHeight;
  const sz = renderer.getSize(new THREE.Vector2());
  if (sz.x !== W0 || sz.y !== H0) renderer.setSize(W0, H0, false);
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.clear();
  const list = active ? [active] : cards;
  for (const c of list) {
    const el = active ? mView : c.view;
    const r = el.getBoundingClientRect();
    if (active) Object.assign(mLayer.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    if (r.bottom < 0 || r.top > H0 || r.width < 2) continue;
    ensure(c);
    const W = c.W, st = c.st, cam = W.camera;
    let t = now + c.t0;
    if (st.world.stepFps) t = Math.floor(t * st.world.stepFps) / st.world.stepFps;
    W.update(t, dt);
    const aspect = r.width / r.height;
    if (cam.isPerspectiveCamera) cam.aspect = aspect;
    else { const s = W.orthoSize; cam.left = -s * aspect / 2; cam.right = s * aspect / 2; cam.top = s / 2; cam.bottom = -s / 2; }
    cam.updateProjectionMatrix();
    const x = r.left, y = H0 - r.bottom;
    if (!c.mat) {
      renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height); renderer.setScissorTest(true);
      renderer.render(W.scene, cam);
    } else {
      const pr = renderer.getPixelRatio(), sc = st.rtScale ? st.rtScale : pr;
      const rw = Math.max(2, Math.round(r.width * sc)), rh = Math.max(2, Math.round(r.height * sc));
      if (!c.rt || c.rt.width !== rw || c.rt.height !== rh) { c.rt && c.rt.dispose(); c.rt = makeRT(rw, rh, st.nearest); }
      renderer.setRenderTarget(c.rt); renderer.render(W.scene, cam); renderer.setRenderTarget(null);
      const u = c.mat.uniforms;
      u.tDiffuse.value = c.rt.texture; u.tDepth.value = c.rt.depthTexture; u.res.value.set(rw, rh);
      u.near.value = cam.near; u.far.value = cam.far; u.ortho.value = cam.isOrthographicCamera ? 1 : 0; u.time.value = t;
      st.postUpdate && st.postUpdate(u, t, W);
      quad.material = c.mat;
      renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height); renderer.setScissorTest(true);
      renderer.render(quadScene, quadCam);
    }
    if (st.hud && now - c.hudT > 0.2) { c.hudT = now; const s = st.hud(W); if (c.hudEl.textContent !== s) c.hudEl.textContent = s; }
  }
  fpsAcc += dt; fpsN++;
  if (now - fpsT > 1) { fpsT = now; fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} Bilder/s`; fpsAcc = 0; fpsN = 0; }
}
requestAnimationFrame(frame);

// Übersichtsblatt: ?sheet=5 zeigt alle Karten kompakt in 5 Spalten
const sheet = new URLSearchParams(location.search).get('sheet');
if (sheet) { document.body.classList.add('sheet'); document.body.style.setProperty('--cols', sheet); }

// Direktlink auf einen Stil: ?s=7 öffnet Karte 7 groß
const qs = Number(new URLSearchParams(location.search).get('s'));
if (qs >= 1 && qs <= cards.length) openModal(cards[qs - 1]);

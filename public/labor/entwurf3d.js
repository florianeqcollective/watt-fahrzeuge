// Gemeinsames Gerüst für 3D-Entwurfsseiten im Labor (Achterbahn, Sturm): ein WebGL-Renderer, viele Karten.
// Jede Karte hat eine eigene Szene; gezeichnet werden nur sichtbare Karten, das Bild wird in die 2D-Leinwand der Karte kopiert.
// Look wie im Party-Spiel: Toon-Materialien mit Tusche-Kontur aus party/vehicles.js, Abendhimmel über Yas Marina.
import { toon, inked } from './party/vehicles.js';
const T = window.THREE;
export const TAU = Math.PI * 2;
export const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export { toon, inked };

// Weiche Texturen aus der Leinwand
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
export const softDot = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
export const smokeTex = canvasTex(128, 128, (g, w) => { for (let i = 0; i < 40; i++) { const x = w / 2 + (rnd(i) - 0.5) * w * 0.5, y = w / 2 + (rnd(i, 2) - 0.5) * w * 0.5, r = w * (0.12 + rnd(i, 3) * 0.2), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } });
// längliche Schliere: in Längsrichtung weich ein- und ausblendend, quer weich
export const streakTex = canvasTex(32, 256, (g, w, h) => { for (let y = 0; y < h; y++) { const a = Math.sin(Math.PI * y / h) ** 1.5; const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, w, 1); } });

// Kulisse: Himmel als Kuppel, Sonne, Meer, Skyline, Boden, Rennstrecke entlang -z mit rot-weißen Randsteinen
export function makeEnv(scene, o = {}) {
  const top = new T.Color(o.sky0 || 0x1a0838), mid = new T.Color(o.sky1 || 0xa0306a), bot = new T.Color(o.sky2 || 0xffa070);
  const dome = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: top }, b: { value: mid }, c: { value: bot } },
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying float vy; void main(){ float h = clamp(vy,0.0,1.0); vec3 col = mix(c, b, smoothstep(0.0,0.12,h)); col = mix(col, a, smoothstep(0.12,0.6,h)); gl_FragColor = vec4(col,1.0); }' }));
  scene.add(dome);
  if (!o.noSun) { const sun = new T.Mesh(new T.CircleGeometry(40, 32), new T.MeshBasicMaterial({ color: o.sunCol || 0xffd890, fog: false })); sun.position.set(-150, 30, -520); scene.add(sun); }
  scene.fog = new T.Fog(o.fog || 0x6a2a5a, o.fogNear || 80, o.fogFar || 520);
  scene.add(new T.HemisphereLight(o.hemiSky || 0xffd8f0, o.hemiGround || 0x302040, o.hemi || 1.0)); const d = new T.DirectionalLight(o.sunLight || 0xffe0c0, o.dir ?? 0.7); d.position.set(-60, 80, -40); scene.add(d);
  const ground = new T.Mesh(new T.PlaneGeometry(2000, 2000), toon(o.ground || 0x3a2a48)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
  const sea = new T.Mesh(new T.PlaneGeometry(2000, 600), toon(o.sea || 0x2a4a8a, { emissive: 0x0a1030 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.01, -700); scene.add(sea);
  const cityM = toon(o.city || 0x2a1840), winM = new T.MeshBasicMaterial({ color: o.win || 0xffd890 });
  for (let i = 0; i < 70; i++) { const x = (rnd(i) - 0.5) * 1100, z = -420 - rnd(i, 2) * 220, w = 12 + rnd(i, 3) * 20, h = 20 + rnd(i, 4) * 90, b = new T.Mesh(new T.BoxGeometry(w, h, w), cityM); b.position.set(x, h / 2, z); scene.add(b);
    if (rnd(i, 5) < 0.6) { const s = new T.Mesh(new T.PlaneGeometry(w * 0.6, h * 0.7), winM); s.position.set(x, h / 2, z + w / 2 + 0.1); s.material = winM; scene.add(s); } }
  // Rennstrecke entlang -z, x zwischen -7 und 7
  const road = new T.Mesh(new T.PlaneGeometry(14, 2000), toon(o.road || 0x2a2638)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -600); scene.add(road);
  const kerbW = new T.MeshBasicMaterial({ color: 0xffffff }), kerbR = new T.MeshBasicMaterial({ color: 0xe3192b });
  for (let z = 300; z > -1200; z -= 3) for (const x of [-7.4, 7.4]) { const k = new T.Mesh(new T.BoxGeometry(0.8, 0.08, 3), (Math.floor(z / 3) & 1) ? kerbW : kerbR); k.position.set(x, 0.04, z); scene.add(k); }
  const dashM = new T.MeshBasicMaterial({ color: 0xffe14a }); for (let z = 300; z > -1200; z -= 10) { const k = new T.Mesh(new T.BoxGeometry(0.25, 0.03, 4), dashM); k.position.set(0, 0.03, z); scene.add(k); }
  return { dome, ground };
}

// Seite mit Karten: entries = [{ n, d, build(scene, camera) → update(t, dt) }]
export function mountCards(grid, entries, o = {}) {
  const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); const W = o.w || 960, H = o.h || 540; R.setSize(W, H, false); R.setPixelRatio(1);
  const cards = entries.map((e, i) => {
    const el = document.createElement('div'); el.className = 'card'; el.innerHTML = `<canvas width="${W}" height="${H}"></canvas><div class="info"><h2><b>${i + 1}</b>${e.n}</h2><p>${e.d}</p></div>`; grid.appendChild(el);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(o.fov || 55, W / H, 0.1, 1500), update = e.build(scene, camera, i);
    return { e, cv: el.querySelector('canvas'), scene, camera, update, vis: true, t0: rnd(i, 9) * 3 };
  });
  const io = new IntersectionObserver(es => es.forEach(x => { const k = cards.find(c => c.cv === x.target); if (k) k.vis = x.isIntersecting; })); cards.forEach(c => io.observe(c.cv));
  let last = performance.now();
  const draw = (c, t, dt) => { c.update(t + c.t0, dt); R.render(c.scene, c.camera); c.cv.getContext('2d').drawImage(R.domElement, 0, 0, c.cv.width, c.cv.height); };
  function frame(now) { const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now; for (const c of cards) if (c.vis) { try { draw(c, t, dt); } catch (err) { console.error(c.e.n, err); } } requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  return { cards, drawAll(t) { cards.forEach(c => draw(c, t, 1 / 30)); }, renderer: R };
}

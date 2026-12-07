// Ziel des Sprints gegen die Achterbahn (Kevin, 07.12.2026: „wir brauchen noch eine ziellinie beim achterbahn sprint“):
// Bogen mit Schachbrett-Banner und „ZIEL“ über die Fahrbahn, leuchtende Schachbrettlinie auf der Straße, Pfosten mit Licht.
// Steht dort, wo das Duell gewertet wird: Start der langen Geraden plus Sprintlänge (wie in race.js duelStep).
import { DUEL_LEN } from './duel.js';
import { toon, inked, glowTex } from './vehicles.js';
const T = window.THREE;

function checker(w, h, cells, text) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), s = h / cells;
  for (let i = 0; i < w / s; i++) for (let j = 0; j < cells; j++) { x.fillStyle = (i + j) % 2 ? '#111018' : '#f6f4ff'; x.fillRect(i * s, j * s, s, s); }
  if (text) { const bw = w * 0.36; x.fillStyle = '#e3192b'; x.fillRect(w / 2 - bw / 2, 0, bw, h); x.strokeStyle = '#07030f'; x.lineWidth = 6; x.strokeRect(w / 2 - bw / 2 + 3, 3, bw - 6, h - 6);
    x.fillStyle = '#ffffff'; x.font = `900 ${Math.round(h * 0.62)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2); }
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

// group: Streckengruppe, at(s): Streckenpunkt, sprint: { s0, s1 }, ROAD: halbe Fahrbahnbreite
export function addSprintFinish(group, at, sprint, ROAD) {
  const len = Math.min(DUEL_LEN, sprint.s1 - sprint.s0), a = at(sprint.s0 + len), g = new T.Group(), half = ROAD + 1.2, H = 6.6;
  g.position.set(a.x, a.y || 0, a.z); g.rotation.y = a.yaw;
  // Linie auf der Fahrbahn
  const line = new T.Mesh(new T.PlaneGeometry(ROAD * 2, 1.8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: checker(512, 64, 2), transparent: true, opacity: 0.95, depthWrite: false }));
  line.position.y = 0.06; g.add(line);
  const glow = new T.Mesh(new T.PlaneGeometry(ROAD * 2, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, blending: T.AdditiveBlending }));
  glow.position.y = 0.05; g.add(glow);
  // Pfosten und Banner
  const postM = toon(0xe3192b), capM = new T.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.6, H, 0.6), postM); p.position.set(s * half, H / 2, 0); inked(g, p, 0.06);
    const cap = new T.Mesh(new T.SphereGeometry(0.5, 12, 8), capM); cap.position.set(s * half, H + 0.3, 0); g.add(cap);
    const lg = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); lg.position.copy(cap.position); lg.scale.setScalar(4); g.add(lg); }
  const banner = new T.Mesh(new T.BoxGeometry(half * 2 + 0.6, 1.6, 0.25), [toon(0x111018), toon(0x111018), toon(0x111018), toon(0x111018), new T.MeshBasicMaterial({ map: checker(1024, 96, 3, 'ZIEL') }), new T.MeshBasicMaterial({ map: checker(1024, 96, 3, 'ZIEL') })]);
  banner.position.set(0, H - 0.5, 0); inked(g, banner, 0.03);
  group.add(g); return g;
}

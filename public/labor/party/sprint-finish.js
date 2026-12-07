// Ziel des Sprints gegen die Achterbahn (Kevin, 07.12.2026: „wir brauchen noch eine ziellinie beim achterbahn sprint“):
// Nur eine leuchtende Schachbrettlinie auf der Straße (Kevin, 07.12.2026: Tor weg, die Linie reicht).
// Steht dort, wo das Duell gewertet wird: Start der langen Geraden plus Sprintlänge (wie in race.js duelStep).
import { DUEL_LEN } from './duel.js';
const T = window.THREE;

function checker(w, h, cells) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), s = h / cells;
  for (let i = 0; i < w / s; i++) for (let j = 0; j < cells; j++) { x.fillStyle = (i + j) % 2 ? '#111018' : '#f6f4ff'; x.fillRect(i * s, j * s, s, s); }
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

// group: Streckengruppe, at(s): Streckenpunkt, sprint: { s0, s1 }, ROAD: halbe Fahrbahnbreite
export function addSprintFinish(group, at, sprint, ROAD) {
  const len = Math.min(DUEL_LEN, sprint.s1 - sprint.s0), a = at(sprint.s0 + len), g = new T.Group();
  g.position.set(a.x, a.y || 0, a.z); g.rotation.y = a.yaw;
  // Linie auf der Fahrbahn
  const line = new T.Mesh(new T.PlaneGeometry(ROAD * 2, 1.8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: checker(512, 64, 2), transparent: true, opacity: 0.95, depthWrite: false }));
  line.position.y = 0.06; g.add(line);
  const glow = new T.Mesh(new T.PlaneGeometry(ROAD * 2, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, blending: T.AdditiveBlending }));
  glow.position.y = 0.05; g.add(glow);
  group.add(g); return g;
}

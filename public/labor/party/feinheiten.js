// Dritte Detailstufe (Stage 0.29.0, Wunsch Flo 08.12.2026, 18:26: „noch einen Durchgang mit allen identifizierten Punkten“).
// Regel von Flo (07.12.2026): nur Teile, die an echter Stelle sitzen und einen Zweck haben. Deshalb liegen alle Teile hier auf der gemessenen Oberfläche:
// Per Strahl nach unten bzw. zur Seite wird die Karosserie abgetastet, Streifen und Startnummern folgen genau dieser Fläche.
//   • Rennstreifen (zwei Bänder entlang der Karosserie, folgen der Wölbung, brechen an Kanten ab)
//   • Startnummern als runde Scheibe an beiden Seiten (Rennnummer des Fahrers)
//   • Zustand je Fahrzeug (WEAR): Dreck, Kratzer und Rost, der Koloss rau, der Pfeil sauber
import { INK, toon } from './vehicles.js';
const T = THREE;

// Zustand je Fahrzeug: Mengen für Dreckflecken, Kratzer und Rostpunkte (1 = Standard)
export const WEAR = {
  koloss: { dirt: 2.2, scratch: 1.6, rust: 2.6 }, blitz: { dirt: 0.5, scratch: 0.8, rust: 0.2 }, wattbuggy: { dirt: 1, scratch: 1, rust: 1 },
  gleiter: { dirt: 0.4, scratch: 0.4, rust: 0 }, gipfel: { dirt: 1.6, scratch: 1.4, rust: 1.2 }, pfeil: { dirt: 0.3, scratch: 0.3, rust: 0 },
  rakete: { dirt: 1, scratch: 0.8, rust: 0.8 }, ente: { dirt: 0.8, scratch: 0.5, rust: 0 },
  // Raumfahrzeuge (0.39.0): fast neu, kaum Spuren
  raumrenner: { dirt: 0.3, scratch: 0.3, rust: 0 }, raumlander: { dirt: 0.6, scratch: 0.6, rust: 0 }, raumjaeger: { dirt: 0.3, scratch: 0.4, rust: 0 },
  // Rennmaschinen des Raumfahrt-Modus (0.42.0)
  viper: { dirt: 0.4, scratch: 0.5, rust: 0 }, hornisse: { dirt: 0.3, scratch: 0.4, rust: 0 }, diskus: { dirt: 0.3, scratch: 0.3, rust: 0 }, brecher: { dirt: 1.4, scratch: 1.2, rust: 0.4 }, komet: { dirt: 0.4, scratch: 0.4, rust: 0 }
};
export const wearFor = id => WEAR[id] || WEAR.wattbuggy;

const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0), nm = new T.Matrix3();
// Flächen der Karosserie, auf die Dekor gelegt werden darf: nur größere Bleche, keine Stangen und Kleinteile
export function surfaces(root) {
  const list = []; root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.material === INK || o.material.transparent || o.material.type === 'MeshBasicMaterial') return;
    const s = new T.Box3().setFromObject(o).getSize(new T.Vector3()), a = [s.x, s.y, s.z].sort((p, q) => q - p);
    if (a[0] >= 0.5 && a[1] >= 0.3 && a[2] >= 0.1) list.push(o);
  });
  return list;
}
function hit(list, from, dir) {
  ray.set(from, dir); const h = ray.intersectObjects(list, false)[0]; if (!h) return null;
  nm.getNormalMatrix(h.object.matrixWorld); const n = h.face.normal.clone().applyMatrix3(nm).normalize(); return { p: h.point, n };
}
// Band entlang z bei x = x0, Breite w; liefert ein Mesh oder null. Abbruch, wenn die Höhe zwischen zwei Proben um mehr als jump springt.
export function ribbon(list, box, x0, w, mat, lift = 0.014, step = 0.08, jump = 0.22) {
  const pos = [], idx = []; let prev = null, rows = 0;
  for (let z = box.min.z; z <= box.max.z; z += step) {
    const a = hit(list, new T.Vector3(x0 - w / 2, box.max.y + 2, z), down), b = hit(list, new T.Vector3(x0 + w / 2, box.max.y + 2, z), down);
    const ok = a && b && a.n.y > 0.5 && b.n.y > 0.5 && (!prev || (Math.abs(a.p.y - prev.a.p.y) < jump && Math.abs(b.p.y - prev.b.p.y) < jump));
    if (!ok) { prev = null; continue; }
    const pa = a.p.clone().addScaledVector(a.n, lift), pb = b.p.clone().addScaledVector(b.n, lift); pos.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    if (prev) { const i = rows * 2 - 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    prev = { a, b }; rows++;
  }
  if (rows < 3) return null;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, mat); m.frustumCulled = false; return m;
}
function numberTex(n, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f3f0ff'; x.beginPath(); x.arc(64, 64, 62, 0, 6.283); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(64, 64, 52, 0, 6.283); x.fill();
  x.fillStyle = '#f3f0ff'; x.font = '900 70px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 68);
  return new T.CanvasTexture(c);
}
export function addFeinheiten(rig, number, hex) {
  const v = rig.v; if (v.model || v.gmodel) return;   // Raumfahrzeuge bringen eigene Streifen mit
  const list = surfaces(rig.body); if (!list.length) return;
  const box = new T.Box3(); list.forEach(o => box.expandByObject(o));
  const g = new T.Group(); rig.chassis.add(g); rig.fein = g;
  const white = new T.MeshPhongMaterial({ color: 0xe8e6ee, shininess: 50, specular: 0x444444, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const acc = new T.MeshPhongMaterial({ color: new T.Color(v.pal.b), shininess: 50, specular: 0x444444, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const sz = box.getSize(new T.Vector3()), k = Math.max(0.7, Math.min(1.3, sz.x / 1.6));
  [-1, 1].forEach(s => { const r1 = ribbon(list, box, s * 0.17 * k, 0.12 * k, white), r2 = ribbon(list, box, s * 0.17 * k, 0.04 * k, acc, 0.02); if (r1) g.add(r1); if (r2) g.add(r2); });
  // Startnummer seitlich, mittig auf der Karosserie, nur wenn dort wirklich eine senkrechte Fläche liegt
  const zc = (box.min.z + box.max.z) / 2, yc = box.min.y + (box.max.y - box.min.y) * 0.45, tex = numberTex(number || 7, '#' + new T.Color(hex != null ? hex : v.pal.a).multiplyScalar(0.7).getHexString());
  [-1, 1].forEach(s => {
    const h = hit(list, new T.Vector3(s * 20, yc, zc), new T.Vector3(-s, 0, 0)); if (!h || Math.abs(h.n.x) < 0.8) return;
    const d = new T.Mesh(new T.CircleGeometry(0.15 * k, 24), new T.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    d.position.copy(h.p).addScaledVector(h.n, 0.02); d.lookAt(h.p.clone().add(h.n)); g.add(d);
  });
}

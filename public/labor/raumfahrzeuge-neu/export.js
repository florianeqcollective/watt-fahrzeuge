// Exportiert fuenf Raumfahrzeuge aus ships.js als GLB im Format der Spielmodelle (party/models):
// Nase nach +z, Boden bei y = 0, Masse in "Blender-Metern" (das Spiel skaliert mit 1,35), Materialien mit Namen
// (akzent* = Spielerfarbe, licht_* leuchtet), Fahrer als eigener Knoten "Pilot". Ohne Kanzelglas, Flammen und Effekte (die macht das Spiel).
import { Ship, SHIPS } from '../party/space-ships.js';
import { FUN, buildFun } from './funships.js';
const T = THREE, S = 1 / 1.35, YOFF = 0.62;
// Spass-Fahrzeuge aus funships.js (Entwurf 2). Die glatten Renner aus ships.js lassen sich weiter mit { ship: Index, ... } exportieren.
const PICK = FUN.map((f, i) => ({ fun: i, id: f.id, name: f.name, base: f.base, av: f.av, b: f.color }));
const log = t => { document.getElementById('log').textContent += '\n' + t; };
const fix = new T.Matrix4().makeScale(-S, S, -S).multiply(new T.Matrix4().makeTranslation(0, YOFF, 0));   // 180 Grad drehen, anheben, skalieren
// Farben linear ablegen: Das Spiel rechnet GLB-Farben beim Laden nach sRGB zurueck (vehicles.js, modelMat)
function std(name, color, emissive) { const c = new T.Color(color).convertSRGBToLinear(), m = new T.MeshStandardMaterial({ color: emissive ? 0x050505 : c, emissive: emissive ? c : 0x000000, roughness: 0.35, metalness: 0.4 }); m.name = name; return m; }

function convert(P) {
  const ship = P.fun != null ? buildFun(P.fun) : new Ship(P.ship, 0xf3f2f8, { avatar: P.av, plain: true }); ship.hull.position.set(0, 0, 0); ship.hull.rotation.set(0, 0, 0); ship.root.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(ship.hull.matrixWorld).invert(), buckets = { body: new Map(), pilot: new Map() }, mats = new Map();
  let pilotPos = null;
  const visit = (o, inPilot, skip) => {
    if (o.userData.fx) return; if (o.name === 'Pilot') { inPilot = true; pilotPos = new T.Vector3().setFromMatrixPosition(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)).applyMatrix4(fix); }
    if (o.isMesh && o.material.name !== 'glas') {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)).applyMatrix4(fix);
      const src = o.material, parts = [];
      if (src.vertexColors && g.attributes.color) {
        // Lackflaechen nach Farbe trennen: je Farbe ein eigenes Material
        const C = g.attributes.color, pos = g.attributes.position, nor = g.attributes.normal, keys = Object.keys(ship.paintCols), by = {}, c = new T.Color();
        for (let i = 0; i < pos.count; i += 3) { const q = i - (i % 6); c.setRGB(C.getX(q), C.getY(q), C.getZ(q));   // je Viereck eine Farbe (kein Saegezahn an den Kanten)
          let best = keys[0], bd = 9; for (const k of keys) { const pc = ship.paintCols[k], d = Math.abs(pc.r - c.r) + Math.abs(pc.g - c.g) + Math.abs(pc.b - c.b); if (d < bd) { bd = d; best = k; } } (by[best] = by[best] || []).push(i); }
        for (const k in by) { const n = by[k].length * 3, p = new Float32Array(n * 3), nn = new Float32Array(n * 3); by[k].forEach((i, t) => { for (let v = 0; v < 3; v++) { p.set([pos.getX(i + v), pos.getY(i + v), pos.getZ(i + v)], (t * 3 + v) * 3); nn.set([nor.getX(i + v), nor.getY(i + v), nor.getZ(i + v)], (t * 3 + v) * 3); } }); const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(p, 3)); gg.setAttribute('normal', new T.BufferAttribute(nn, 3)); parts.push([k, gg, ship.paintCols[k], false]); }
      } else {
        const basic = src.isMeshBasicMaterial, name = (inPilot ? 'pilot_' : '') + (src.name || (basic ? 'licht_' : 'teil_') + src.color.getHexString());
        const gg = new T.BufferGeometry(); gg.setAttribute('position', g.attributes.position); gg.setAttribute('normal', g.attributes.normal); parts.push([name, gg, src.color, basic]);
      }
      for (const [name, gg, color, emissive] of parts) {
        // Punkte verschmelzen (kleinere Datei), Normalen aus dem Modell behalten (die Drehung um 180 Grad spiegelt nicht)
        const m = T.BufferGeometryUtils.mergeVertices(gg, 1e-4);
        if (!mats.has(name)) mats.set(name, std(name, color, emissive));
        const B = inPilot ? buckets.pilot : buckets.body; (B.get(name) || B.set(name, []).get(name)).push(m.toNonIndexed());
      }
    }
    for (const ch of o.children) visit(ch, inPilot);
  };
  visit(ship.hull, false);
  const root = new T.Group(); root.name = P.id;
  for (const [name, list] of buckets.body) { const m = new T.Mesh(T.BufferGeometryUtils.mergeVertices(T.BufferGeometryUtils.mergeBufferGeometries(list), 1e-4), mats.get(name)); m.name = name; root.add(m); }
  const pilot = new T.Group(); pilot.name = 'Pilot'; pilot.position.copy(pilotPos); root.add(pilot);
  for (const [name, list] of buckets.pilot) { const g = T.BufferGeometryUtils.mergeVertices(T.BufferGeometryUtils.mergeBufferGeometries(list), 1e-4); g.translate(-pilotPos.x, -pilotPos.y, -pilotPos.z); const m = new T.Mesh(g, mats.get(name)); m.name = name; pilot.add(m); }
  // Angaben fuer vehicles.js (Modell-Einheiten; Hoehen relativ zu 0,6 wie bei den vorhandenen Raumfahrzeugen)
  const d = ship.dims, r3 = v => +v.toFixed(2), last = ship.rear || ship.S.hull[ship.S.hull.length - 1];
  const info = { id: P.id, name: P.name, base: P.base, model: P.id + '.glb', fig: 'Pilot', x: r3(d.half * S), z: r3((d.z1 - d.z0) * 0.3 * S), rz: r3(d.z1 * S), plate: r3((last.y + YOFF) * S - 0.6), tail: [r3(last.w * 0.72 * S), r3((last.y + last.t * 0.55 + YOFF) * S - 0.6)],
    flames: ship.nozzles.map(n => [r3(-n[0] * S), r3((n[1] + YOFF) * S - 0.6), r3(n[2] * S)]), bubble: r3((d.z1 - d.z0) * 0.5 * S + 1), pal: { a: 0xf3f2f8, b: P.b, h: P.b, s: 0x1b1830 } };
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  return { root, info, tris };
}
const out = [];
for (const P of PICK) {
  const { root, info, tris } = convert(P);
  const buf = await new Promise(res => new T.GLTFExporter().parse(root, res, { binary: true }));
  const r = await fetch('http://localhost:5199/save/' + P.id + '.glb', { method: 'POST', body: buf });
  log(P.id + '.glb  ' + Math.round(buf.byteLength / 1024) + ' kB  ' + tris + ' Dreiecke  ' + (r.ok ? 'gespeichert' : 'FEHLER ' + r.status)); out.push(info);
}
const r = await fetch('http://localhost:5199/save/fahrzeuge.json', { method: 'POST', body: JSON.stringify(out, null, 1) });
log('fahrzeuge.json ' + (r.ok ? 'gespeichert' : 'FEHLER')); log('FERTIG'); window.__done = out;

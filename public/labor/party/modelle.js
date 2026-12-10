// Modelle aus Blender (GLB) laden und in die Landschaft setzen (Schwanensee-Neubau, Kevin 08.12.2026).
// Quelle der Modelle: labor/blender/*.blend, Export nach public/labor/party/modelle/*.glb (ohne Texturen, Farben als Materialfarben).
// Jedes Objekt der Datei wird zu „Teilen“ (Geometrie + Material je Blender-Material). Viele gleiche Objekte werden als Instanzen gesetzt,
// bewegte (Schwäne, Boote) als eigene Gruppen mit geteilter Geometrie. Fehlt der Lader oder die Datei, bleibt alles beim Alten (Rückfall).
const T = THREE;
const cache = {};

// Glas (Materialname enthält „Glas“) wird halbdurchsichtig, Leuchtmaterialien behalten ihr Leuchten (Stärke über emissiveIntensity)
function toLambert(m, geo) {
  const o = { color: m.color ? m.color.clone() : new T.Color(0xffffff) };
  if (m.map) o.map = m.map; // Fototextur (Felsen)
  if (geo && geo.attributes.color) o.vertexColors = true; // in Blender gebackene Umgebungsverdeckung
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01) o.emissive = m.emissive.clone();
  if (/^FuturGlas/.test(m.name || '')) Object.assign(o, { transparent: true, opacity: 0.55, depthWrite: false });
  return new T.MeshLambertMaterial(o);
}

// Alle leuchtenden Materialien einer geladenen Datei (für Tag und Nacht)
export function glowMaterials(md) {
  const out = new Set(); Object.values(md).forEach(parts => parts.forEach(p => { if (p.mat.emissive && (p.mat.emissive.r + p.mat.emissive.g + p.mat.emissive.b) > 0.01) out.add(p.mat); }));
  return [...out];
}

// Alle Netze eines Objekts einsammeln, Lage relativ zum Objekt in die Geometrie backen, gleiche Materialien zusammenlegen
function toParts(root) {
  root.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert(), byMat = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.name || o.material.uuid;
    if (!byMat.has(key)) byMat.set(key, { mat: Object.assign(toLambert(o.material, o.geometry), { name: o.material.name || '' }), geos: [], name: o.material.name || '' });
    byMat.get(key).geos.push(g);
  });
  return [...byMat.values()].map(({ mat, geos, name }) => ({ mat, name, geo: geos.length === 1 ? geos[0] : merge(geos) }));
}

// Kleine Zusammenführung (BufferGeometryUtils ist in r128 ohne Build nicht geladen)
function merge(geos) {
  const nonIdx = geos.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; nonIdx.forEach(g => { n += g.attributes.position.count; });
  const out = new T.BufferGeometry();
  // Lage, Normale, Texturkoordinaten und Farbe (Umgebungsverdeckung) übernehmen, soweit alle Teile sie haben
  ['position', 'normal', 'uv', 'color'].forEach(name => { if (!nonIdx.every(g => g.attributes[name])) return;
    const size = name === 'uv' ? 2 : name === 'color' ? nonIdx[0].attributes.color.itemSize : 3, arr = new Float32Array(n * size); let o = 0;
    nonIdx.forEach(g => { const a = g.attributes[name]; for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) arr[(o + i) * size + c] = a.array[i * a.itemSize + c] / (a.normalized ? (a.array instanceof Uint8Array ? 255 : a.array instanceof Uint16Array ? 65535 : 1) : 1); o += a.count; });
    out.setAttribute(name, new T.BufferAttribute(arr, size)); });
  return out;
}

// Lädt eine GLB-Datei einmal je Seite. Ergebnis: { name: [Teile] } oder null, wenn es nicht geht.
export function loadModels(url) {
  if (cache[url]) return cache[url];
  cache[url] = new Promise(res => {
    if (!T.GLTFLoader) { res(null); return; }
    try {
      new T.GLTFLoader().load(url, g => { const out = {}; g.scene.children.forEach(o => { out[o.name] = toParts(o); }); res(out); }, undefined, () => res(null));
    } catch (e) { res(null); }
  });
  return cache[url];
}

// Ein Objekt als Gruppe (für bewegte Dinge); Geometrie und Material werden geteilt
export function modelGroup(parts) {
  const g = new T.Group();
  parts.forEach(p => { const m = new T.Mesh(p.geo, p.mat); g.add(m); });
  return g;
}

// Viele gleiche Objekte als Instanzen. list: Matrix4[]; colors: optional je Instanz (multipliziert die Materialfarbe aller Teile)
export function modelInstances(group, parts, list, colors) {
  if (!parts || !list.length) return [];
  return parts.map(p => {
    const m = new T.InstancedMesh(p.geo, p.mat, list.length);
    list.forEach((mx, i) => m.setMatrixAt(i, mx));
    if (colors) { colors.forEach((c, i) => m.setColorAt(i, c)); m.instanceColor.needsUpdate = true; }
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; group.add(m); return m;
  });
}

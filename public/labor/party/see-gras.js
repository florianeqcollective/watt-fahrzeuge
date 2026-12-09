// Dichtes Gras mit Blumen um den Fahrer (Schwanensee-Varianten): ein Raster aus Halmbüscheln wandert mit, nur die Randzeilen werden neu gesetzt.
// Jedes Büschel besteht aus gebogenen, spitz zulaufenden Halmen mit Farbverlauf (unten dunkel, oben hell); der Wind biegt die Spitzen.
// Kein Gras auf Straße, Wasser und dicht am Ufer; Höhe aus dem Gelände. Reine Darstellung, keine Spielwirkung.
const T = THREE;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function bladeClump(n, seed) {
  const pos = [], h = [], idx = []; let v = 0;
  for (let k = 0; k < n; k++) {
    const a = hash(k, seed) * 6.283, r = hash(k, seed + 1) * 0.35, ox = Math.cos(a) * r, oz = Math.sin(a) * r, ht = 0.45 + hash(k, seed + 2) * 0.55, w = 0.035 + hash(k, seed + 3) * 0.02;
    const yaw = hash(k, seed + 4) * 6.283, bend = 0.15 + hash(k, seed + 5) * 0.3, cx = Math.cos(yaw), sx = Math.sin(yaw);
    const segs = 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, ww = w * (1 - t * 0.92), y = ht * t, off = bend * t * t;
      // Halm: zwei Ecken je Stufe, quer zur Biegerichtung
      pos.push(ox - sx * ww + cx * off, y, oz + cx * ww + sx * off, ox + sx * ww + cx * off, y, oz - cx * ww + sx * off); h.push(t, t);
      if (s < segs) { const b = v + s * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    v += (segs + 1) * 2;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('h', new T.Float32BufferAttribute(h, 1)); g.setIndex(idx);
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new T.BufferAttribute(nor, 3)); // nach oben: kein dunkles Gegenlicht
  return g;
}
function flowerHead() {
  const g = new T.BufferGeometry(), pos = [0, 0.62, 0], idx = [];
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, b = a + 0.5; pos.push(Math.cos(a) * 0.07, 0.63, Math.sin(a) * 0.07, Math.cos(b) * 0.05, 0.6, Math.sin(b) * 0.05); idx.push(0, 1 + k * 2, 2 + k * 2, 0, 2 + k * 2, 1 + ((k + 1) % 5) * 2); }
  pos.push(0, 0, 0.012, 0, 0.6, 0.012, 0, 0, -0.012); idx.push(11, 12, 13); // Stängel
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Windbiegung im Lambert-Shader: Spitzen schwingen, abhängig von Ort und Zeit
function windMat(color, tip, uni) {
  const m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.time = uni.time; sh.uniforms.cBase = { value: new T.Color(color) }; sh.uniforms.cTip = { value: new T.Color(tip) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float h; varying float vH; uniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = h; vec3 ip = vec3(instanceMatrix[3]);
        float wv = sin(time * 1.6 + ip.x * 0.21 + ip.z * 0.17) * 0.6 + sin(time * 2.7 + ip.x * 0.7) * 0.25;
        transformed.x += wv * 0.16 * h * h; transformed.z += wv * 0.09 * h * h;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform vec3 cBase; uniform vec3 cTip;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * mix(cBase, cTip, smoothstep(0.0, 1.0, vH)) * (0.55 + 0.45 * vH), opacity );');
  };
  return m;
}

// o: { groundH, ok(x, z) -> 0..1 Dichte, base, tip, flowers: [Farben], density, radius, step }
export function makeGrass(o) {
  const R = o.radius || 40, S = o.step || 0.7, G = Math.ceil(2 * R / S), uni = { time: { value: 0 } };
  const geo = bladeClump(6, 3), mat = windMat(o.base, o.tip, uni);
  const mesh = new T.InstancedMesh(geo, mat, G * G); mesh.frustumCulled = false;
  const cols = (o.flowers || []).map(c => new T.Color(c)), nF = cols.length ? Math.floor(G * G / 9) : 0;
  const fmat = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, emissive: 0x222222 });
  const fl = nF ? new T.InstancedMesh(flowerHead(), fmat, nF) : null; if (fl) fl.frustumCulled = false;
  const key = new Int32Array(G * G).fill(0x7fffffff), keyZ = new Int32Array(G * G), m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), p = new T.Vector3(), up = new T.Vector3(0, 1, 0), tint = new T.Color();
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  const dens = o.density == null ? 1 : o.density;
  function place(slot, cx, cz) {
    const x = cx * S + (hash(cx, cz) - 0.5) * S * 0.9, z = cz * S + (hash(cz, cx + 7) - 0.5) * S * 0.9, d = o.ok(x, z) * dens;
    if (d <= 0 || hash(cx * 3, cz * 5) > d) { mesh.setMatrixAt(slot, zero); if (fl && slot % 9 === 0) fl.setMatrixAt(slot / 9, zero); return; }
    const y = o.groundH(x, z) - 0.03, s = (0.42 + hash(cx + 11, cz) * 0.5) * (o.height || 1);
    q.setFromAxisAngle(up, hash(cx, cz + 3) * 6.283); p.set(x, y, z); sc.set(s, s * (0.8 + 0.5 * hash(cz, cx + 5)), s);
    mesh.setMatrixAt(slot, m4.compose(p, q, sc));
    tint.setHSL(0, 0, 0.82 + 0.3 * hash(cx + 2, cz + 9)); mesh.setColorAt(slot, tint);
    if (fl && slot % 9 === 0) { const fi = slot / 9; if (hash(cx + 5, cz + 1) < 0.55) { sc.setScalar(0.7 + hash(cx, cz + 8) * 0.6); p.x += 0.2; fl.setMatrixAt(fi, m4.compose(p, q, sc)); fl.setColorAt(fi, cols[Math.floor(hash(cx + 9, cz + 4) * cols.length)]); } else fl.setMatrixAt(fi, zero); }
  }
  let first = true;
  function update(px, pz, t) {
    uni.time.value = t;
    const ox = Math.floor(px / S) - (G >> 1), oz = Math.floor(pz / S) - (G >> 1); let changed = false;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const cx = ox + i, cz = oz + j, slot = (((cz % G) + G) % G) * G + (((cx % G) + G) % G);
      if (key[slot] === cx && keyZ[slot] === cz) continue;
      key[slot] = cx; keyZ[slot] = cz; place(slot, cx, cz); changed = true;
    }
    if (changed) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; if (fl) { fl.instanceMatrix.needsUpdate = true; if (fl.instanceColor) fl.instanceColor.needsUpdate = true; } }
    first = false;
  }
  // Instanzfarben anlegen (sonst fehlt instanceColor bis zum ersten Setzen)
  mesh.setColorAt(0, tint.set(1, 1, 1)); if (fl && cols.length) fl.setColorAt(0, cols[0]);
  return { mesh, flowers: fl, update, get first() { return first; } };
}

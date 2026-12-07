// Fahrerin/Fahrer, dritte Generation (Wunsch Kevin, 07.12.2026: „bau doch einfach einen menschen da aufs rad“):
// echtes, geriggtes Menschenmodell (Quaternius „Universal Base Characters“, CC0, siehe ../assets/ubc/LICENSE-Quaternius-CC0.txt).
// Rad, Helm und Brille kommen aus rider2.js; der Körper wird über das Skelett gestellt (Becken auf den Sattel,
// Hände an die Griffe, Füße auf die Pedale), Radkleidung entsteht im Shader aus den Körperzonen.
// Gleiche Schnittstelle wie makeRiderPro: makeRiderHuman(K, o) -> Group mit userData.update(dist, t, st).
// Bis das Modell geladen ist (oder wenn es nicht lädt), fährt die Figur aus rider2.js.
const THREE = window.THREE;
import { makeRiderPro, jerseyFull } from './rider2.js';
import { nameTex, numberTex } from './props.js';

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
const BASE = new URL('../assets/ubc/', import.meta.url).href;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const script = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
let libP = null;
const libs = () => libP || (libP = (async () => {
  if (!THREE.GLTFLoader) await script(CDN + 'loaders/GLTFLoader.js');
  if (!THREE.SkeletonUtils) await script(CDN + 'utils/SkeletonUtils.js');
})());
const glbCache = new Map(), glbDone = new Map();
const loadGLB = name => {
  if (!glbCache.has(name)) glbCache.set(name, libs().then(() => new Promise((res, rej) => new THREE.GLTFLoader().load(BASE + name + '.glb', gl => { glbDone.set(name, gl); res(gl); }, undefined, rej))));
  return glbCache.get(name);
};
const ALL_HAIR = ['hair_buzzedfemale', 'hair_buns', 'hair_long', 'hair_buzzed', 'hair_simpleparted', 'hair_beard'];
const HAIR = { frau: { kurz: 'hair_buzzedfemale', zopf: 'hair_buns', lang: 'hair_long' }, mann: { kurz: 'hair_buzzed', zopf: 'hair_simpleparted', lang: 'hair_long' } };
/** Lädt Körper (und optional Frisuren) vorab; Aufrufer können darauf warten, damit Vorschaubilder schon den Menschen zeigen. */
export function preloadHumans(kinds = ['frau', 'mann'], hair = ALL_HAIR) {
  return Promise.all([...kinds.map(loadGLB), ...hair.map(loadGLB)]).catch(e => { console.warn('Menschenmodell nicht geladen, Ersatzfigur bleibt', e); });
}

// Knochen, die gestellt werden (Unreal-Namen)
const BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const FINGERS = ['index', 'middle', 'ring', 'pinky'];

const qI = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
const vA = V(0, 0, 0), vB = V(0, 0, 0), vC = V(0, 0, 0);
// Rotation, die das Achsenpaar (y0, n0) auf (y1, n1) dreht (y = Knochenrichtung, n = Beugeachse)
function frameQ(y0, n0, y1, n1, out) {
  const z0 = vA.crossVectors(n0, y0).normalize(), x0 = vB.crossVectors(y0, z0).normalize();
  mA.makeBasis(x0, y0, z0);
  const yy = y1.clone().normalize(), zz = V(0, 0, 0).crossVectors(n1, yy).normalize(), xx = V(0, 0, 0).crossVectors(yy, zz).normalize();
  mB.makeBasis(xx, yy, zz);
  mA.transpose(); mB.multiply(mA);
  return out.setFromRotationMatrix(mB);
}
// Drehung, die (d0, p0) auf (d1, p1) bringt (d = Richtung zu den Fingern, p = Handflächennormale)
function mapQ(d0, p0, d1, p1, out) {
  const b = (d, p) => { const y = d.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y)).normalize(), x = V(0, 0, 0).crossVectors(y, z); return new THREE.Matrix4().makeBasis(x, y, z); };
  const m0 = b(d0, p0), m1 = b(d1, p1); m0.transpose(); m1.multiply(m0); return out.setFromRotationMatrix(m1);
}
function ik2(A, Bp, a, b, pole) {
  const dv = Bp.clone().sub(A); let d = dv.length(); const dir = dv.divideScalar(d); d = Math.min(d, a + b - 0.001);
  const al = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - al * al));
  const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return A.clone().addScaledVector(dir, al).addScaledVector(pp, h);
}

// Radkleidung im Shader: Zonen aus der Ruheposition (T-Pose, Füße auf y = 0, Blick nach +z)
const KIT_VERT_HEAD = 'varying vec3 vBind;\n';
const KIT_FRAG_HEAD = `varying vec3 vBind;
uniform sampler2D uJersey; uniform vec3 uJerseyC, uAccC, uShortsC, uSockC, uShoeC, uGloveC, uSkinTint;
uniform float uHide, uMidZ, uThighX, uThighZ, uNeckZ, uWaist, uNeck, uKnee, uAnkle, uShX, uElbX, uWristX, uArmY;
float kJ, kS, kSo, kSh, kG, kSk, kSl, kFold, kSeam;
`;
const KIT_FRAG_MAP = `#include <map_fragment>
{
  vec3 b = vBind; float ax = abs(b.x);
  float arm = smoothstep(uShX - 0.03, uShX + 0.02, ax) * step(uArmY, b.y);
  float sleeveEnd = uShX + 0.42 * (uElbX - uShX);
  float onSleeve = arm * (1.0 - step(sleeveEnd, ax));
  float onGlove = arm * step(uWristX - 0.012, ax);
  float torso = 1.0 - arm;
  if (uHide > 0.5 && arm < 0.5 && b.y > uWaist - 0.12) discard; // Ich-Sicht: Rumpf und Kopf ausblenden, Arme und Hände bleiben
  // Kragen: nur rund um den Hals bleibt Haut frei, die Schultern sind bedeckt
  float collar = step(uNeck - 0.03, b.y) * (1.0 - smoothstep(0.058, 0.066, length(vec2(b.x, (b.z - uNeckZ) * 0.9)))) + step(uNeck + 0.04, b.y);
  kJ = torso * step(uWaist, b.y) * (1.0 - clamp(collar, 0.0, 1.0)) + onSleeve;
  kS = torso * step(uKnee + 0.075, b.y) * (1.0 - step(uWaist, b.y));
  kSh = torso * (1.0 - step(uAnkle + 0.015, b.y));
  kSo = torso * step(uAnkle + 0.015, b.y) * (1.0 - step(uAnkle + 0.13, b.y));
  kG = onGlove;
  kSk = clamp(1.0 - kJ - kS - kSh - kSo - kG, 0.0, 1.0);
  kSl = onSleeve;
  // Trikot: Muster rundherum (vorn u = 0.75, hinten u = 0.25), am Ärmel Grundfarbe mit Bündchen
  float ang = atan(b.x, b.z);
  vec2 juv = vec2(fract(0.75 + ang / 6.2831853), clamp((b.y - uWaist) / (uNeck - uWaist), 0.02, 0.98));
  vec3 jc = texture2D(uJersey, juv).rgb;
  float cuff = step(sleeveEnd - 0.035, ax);
  vec3 sleeveC = mix(uJerseyC, uAccC, cuff);
  vec3 jersey = mix(jc, sleeveC, kSl);
  // Bündchen der Radhose
  vec3 shorts = mix(uShortsC, uAccC, step(b.y, uKnee + 0.1) * 0.85);
  vec3 skin = diffuseColor.rgb * uSkinTint;
  // Nähte: Seitennaht an Trikot und Hose, Steppnaht über dem Trikotsaum und über dem Ärmelbündchen
  float flank = step(0.085, ax) * torso * (1.0 - smoothstep(0.0022, 0.0045, abs(b.z - uMidZ))) * step(uKnee + 0.1, b.y);
  float outer = kS * step(uThighX + 0.035, ax) * (1.0 - smoothstep(0.0022, 0.0045, abs(b.z - uThighZ)));
  float dash = step(0.5, fract(ang * 70.0));
  float hem = kJ * torso * (1.0 - smoothstep(0.0015, 0.003, abs(b.y - uWaist - 0.012))) * dash;
  float slSt = kSl * (1.0 - smoothstep(0.0015, 0.003, abs(ax - sleeveEnd + 0.043))) * step(0.5, fract(b.y * 180.0 + b.z * 180.0));
  kSeam = clamp(flank + outer + hem + slSt, 0.0, 1.0);
  // Falten: Bauch und Hüftbeuge (vorgebeugt), Ärmel an der Achsel, Hose hinter dem Knie
  float front = smoothstep(uMidZ - 0.01, uMidZ + 0.04, b.z);
  float belly = kJ * torso * front * (1.0 - smoothstep(uWaist + 0.02, uWaist + 0.2, b.y)) * sin((b.y - uWaist) * 120.0 + sin(b.x * 45.0) * 1.8);
  float hipF = kS * front * smoothstep(uWaist - 0.16, uWaist - 0.08, b.y) * (1.0 - smoothstep(uWaist - 0.04, uWaist, b.y)) * sin(b.y * 140.0 + b.x * 30.0);
  float pit = kSl * (1.0 - smoothstep(uShX, uShX + 0.09, ax)) * sin(ax * 160.0 + b.z * 40.0) * 0.7;
  kFold = belly + hipF + pit;
  vec3 col = skin * kSk + jersey * kJ + shorts * kS + uSockC * kSo + uShoeC * kSh + uGloveC * kG;
  col *= 1.0 - 0.07 * max(kFold, 0.0);
  col = mix(col, col * 0.62, kSeam * (1.0 - kSk));
  diffuseColor.rgb = col;
}
`;
const KIT_ROUGH = `#include <roughnessmap_fragment>
roughnessFactor = 0.62 * kSk + 0.58 * kJ + 0.34 * kS + 0.8 * kSo + 0.35 * kSh + 0.7 * kG;
`;
const KIT_NORMAL = `#include <normal_fragment_maps>`;

function kitMaterial(src, U) {
  const m = src.clone();
  m.skinning = true; m.metalness = 0; m.roughness = 0.6;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = KIT_VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    sh.fragmentShader = KIT_FRAG_HEAD + sh.fragmentShader
      .replace('#include <map_fragment>', KIT_FRAG_MAP)
      .replace('#include <roughnessmap_fragment>', KIT_ROUGH)
      // Normalenkarte (Muskeln, Zehen) unter der Kleidung abschwächen
      .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (kSk + 0.18 * kJ + 0.22 * kS + 0.15 * kSo + 0.0 * kSh + 0.5 * kG); mapN.y += kFold * 0.32; mapN.xy += kSeam * vec2(0.0, 0.25) * (1.0 - kSk);');
  };
  m.customProgramCacheKey = () => 'ubc-kit-v3';
  return m;
}

// Bezugsfarbe der hellen Hauttextur (sRGB), daraus der Farbfaktor für den gewählten Hautton
const SKIN_REF = { frau: 0xa97957, mann: 0xa67858 };
// Haartexturen sind grau (Mittel etwa #8e8e8b, linear 0,27): Faktor, damit die gewählte Haarfarbe herauskommt
const HAIR_GAIN = 3.2;

export function makeRiderHuman(K, o = {}) {
  const g = makeRiderPro(K, o);
  const kind = o.body || (o.beard ? 'mann' : 'frau');
  const hairName = HAIR[kind][o.hair || 'zopf'];
  const upd = g.userData.update; let last = [0, 0, {}], H = null;
  g.userData.update = (dist, t, st = {}) => { last = [dist, t, st]; upd(dist, t, st); if (H) H.pose(g.userData.pose); };
  const need = [kind, o.noHair ? null : hairName, o.beard ? 'hair_beard' : null];
  if (need.every(n => !n || glbDone.has(n))) { // schon geladen: sofort bauen (wichtig für Vorschaubilder)
    H = buildHuman(K, o, g, kind, ...need.map(n => n && glbDone.get(n))); g.userData.human = H; g.userData.update(0, 0);
    g.userData.ready = Promise.resolve(); return g;
  }
  g.userData.ready = Promise.all([loadGLB(kind), o.noHair ? null : loadGLB(hairName).catch(() => null), o.beard ? loadGLB('hair_beard').catch(() => null) : null])
    .then(([gl, hair, beard]) => { H = buildHuman(K, o, g, kind, gl, hair, beard); g.userData.human = H; g.userData.update(...last); })
    .catch(e => console.warn('Menschenmodell fehlt, Ersatzfigur bleibt', e));
  return g;
}

// Sportlicher Körperbau: das Grundmodell ist eine Superhelden-Figur. In der Ruhepose (T-Pose) werden
// Arme und Beine schlanker, Brust und Po flacher, beim Mann der Oberkörper schmaler (einmal pro Körper).
const smst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function sculpt(geo, kind, P) {
  if (geo.userData.sculpted) return; geo.userData.sculpted = true;
  const pa = geo.attributes.position, fem = kind === 'frau';
  const shX = Math.abs(P.upperarm_l.x), ay = P.upperarm_l.y, az = P.upperarm_l.z, thX = Math.abs(P.thigh_l.x), thZ = P.thigh_l.z, knee = P.calf_l.y, hip = P.thigh_l.y;
  const armK = fem ? 0.9 : 0.82, thK = fem ? 0.93 : 0.89, calfK = fem ? 0.95 : 0.92;
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const ax = Math.abs(x);
    const aw = smst(shX - 0.01, shX + 0.07, ax) * smst(ay - 0.25, ay - 0.15, y);
    if (aw > 0) { const k = 1 - (1 - armK) * aw; y = ay + (y - ay) * k; z = az + (z - az) * k; }
    const lw = (1 - smst(hip - 0.12, hip - 0.02, y)) * smst(0.1, 0.2, y) * (1 - aw);
    if (lw > 0) { const cx = Math.sign(x) * thX, k = 1 - (1 - (y > knee ? thK : calfK)) * lw; x = cx + (x - cx) * k; z = thZ + (z - thZ) * k; }
    const bw = smst(1.12, 1.2, y) * (1 - smst(1.37, 1.44, y)) * (1 - smst(0.15, 0.2, ax)) * (1 - aw);
    const zr = fem ? 0.083 : 0.095, kb = fem ? 0.42 : 0.7;
    if (bw > 0 && z > zr) z = zr + (z - zr) * (1 - (1 - kb) * bw);
    const gw = smst(0.8, 0.88, y) * (1 - smst(0.98, 1.06, y)) * (1 - aw);
    const zg = fem ? -0.105 : -0.1, kg = fem ? 0.55 : 0.7;
    if (gw > 0 && z < zg) z = zg + (z - zg) * (1 - (1 - kg) * gw);
    if (!fem) { const tw = smst(1.1, 1.2, y) * (1 - smst(1.42, 1.5, y)) * (1 - aw); x *= 1 - 0.06 * tw; }
    pa.setXYZ(i, x, y, z);
  }
  pa.needsUpdate = true;
}

function buildHuman(K, o, g, kind, gl, hairGl, beardGl) {
  const M = g.userData.mats;
  const holder = new THREE.Group(); holder.rotation.y = Math.PI; g.add(holder);
  const root = THREE.SkeletonUtils.clone(gl.scene); holder.add(root);
  const bodyMesh = []; root.traverse(n => { if (n.isSkinnedMesh) { bodyMesh.push(n); n.frustumCulled = false; n.castShadow = true; } });
  const skMesh = bodyMesh.find(n => /Superhero/i.test(n.material.name)) || bodyMesh[bodyMesh.length - 1];
  const skel = skMesh.skeleton; const B = {}; skel.bones.forEach(b => { B[b.name] = b; });
  // Ruhepositionen der Gelenke im Modellraum (aus den Bindematrizen)
  const bindP = {}; skel.bones.forEach((b, i) => { bindP[b.name] = V(0, 0, 0).setFromMatrixPosition(mA.copy(skel.boneInverses[i]).invert()); });
  sculpt(skMesh.geometry, kind, bindP);
  const legLen = bindP.thigh_l.distanceTo(bindP.calf_l) + bindP.calf_l.distanceTo(bindP.foot_l);
  const s = (o.legScale ?? 1) * 0.9 / legLen; holder.scale.setScalar(s);

  // ---- Material: Radkleidung ----
  const lin = c => new THREE.Color(c);
  const tintRef = new THREE.Color(SKIN_REF[kind]).convertSRGBToLinear(), skinC = M.skin.color.clone();
  const U = {
    uJersey: { value: jerseyFull(K, o.jersey ?? K.col('jersey'), o.jersey2 ?? K.col('jersey2'), o.style ?? 0) },
    uJerseyC: { value: M.sleeve.color }, uAccC: { value: M.acc.color }, uShortsC: { value: M.shorts.color }, uSockC: { value: M.sock.color },
    uShoeC: { value: M.shoe.color }, uGloveC: { value: M.glove.color },
    uSkinTint: { value: V(skinC.r / tintRef.r, skinC.g / tintRef.g, skinC.b / tintRef.b) },
    uHide: { value: 0 }, uMidZ: { value: bindP.spine_01.z - 0.012 }, uThighX: { value: Math.abs(bindP.thigh_l.x) }, uThighZ: { value: bindP.thigh_l.z }, uNeckZ: { value: bindP.neck_01.z }, uWaist: { value: bindP.pelvis.y + 0.06 }, uNeck: { value: bindP.neck_01.y }, uKnee: { value: bindP.calf_l.y }, uAnkle: { value: bindP.foot_l.y },
    uShX: { value: Math.abs(bindP.upperarm_l.x) }, uElbX: { value: Math.abs(bindP.lowerarm_l.x) }, uWristX: { value: Math.abs(bindP.hand_l.x) }, uArmY: { value: bindP.upperarm_l.y - 0.2 },
  };
  skMesh.material = kitMaterial(skMesh.material, U);
  const hairC = new THREE.Color(o.hairColor ?? 0x5a3e2e).convertSRGBToLinear();
  bodyMesh.forEach(n => { if (n !== skMesh && /Hair/i.test(n.material.name)) { n.material = n.material.clone(); n.material.color.copy(hairC).multiplyScalar(HAIR_GAIN); } });

  // ---- Ruhepose merken (Raum: g-lokal, vorn = -z) ----
  const rq = {}, rp = {}, restQ = {}, restP = {};
  const order = BONES.filter(n => B[n]);
  const parentOf = n => B[n].parent;
  holder.updateMatrix();
  const hq = new THREE.Quaternion().setFromEuler(holder.rotation);
  const relOf = bone => { // Weltlage relativ zu g, aus lokalen Transformationen
    const chain = []; for (let b = bone; b && b !== holder; b = b.parent) chain.unshift(b);
    const q = hq.clone(), p = V(0, 0, 0);
    for (const b of chain) { p.add(b.position.clone().multiplyScalar(s).applyQuaternion(q)); q.multiply(b.quaternion); }
    return { q, p };
  };
  for (const n of order) { const r = relOf(B[n]); restQ[n] = r.q; restP[n] = r.p; }
  const restLocalQ = {}; skel.bones.forEach(b => { restLocalQ[b.name] = b.quaternion.clone(); });
  const len = (a, b) => restP[a].distanceTo(restP[b]);
  const L = { ua: len('upperarm_l', 'lowerarm_l'), fa: len('lowerarm_l', 'hand_l'), th: len('thigh_l', 'calf_l'), ca: len('calf_l', 'foot_l') };
  const FWD = V(0, 0, -1), BACK = V(0, 0, 1), UPV = V(0, 1, 0);
  const restDir = (a, b) => restP[b].clone().sub(restP[a]).normalize();
  const side = ['l', 'r'];
  const R0 = {};
  for (const x of side) {
    const yu = restDir('upperarm_' + x, 'lowerarm_' + x), yf = restDir('lowerarm_' + x, 'hand_' + x);
    const yt = restDir('thigh_' + x, 'calf_' + x), yc = restDir('calf_' + x, 'foot_' + x);
    R0[x] = { yu, yf, nArm: V(0, 0, 0).crossVectors(yu, FWD).normalize(), yt, yc, nLeg: V(0, 0, 0).crossVectors(yt, BACK).normalize(),
      ballOff: restP['ball_' + x].clone().sub(restP['foot_' + x]), ballY: restP['ball_' + x].y };
  }
  const torsoUp = restP.neck_01.clone().sub(restP.pelvis).normalize();
  const thighMidLocal = B.thigh_l.position.clone().add(B.thigh_r.position).multiplyScalar(0.5 * s);

  // ---- Helm und Brille aus rider2 auf den Kopf setzen ----
  const gear = g.userData.gear;
  const HEAD = (() => { // Modellraum
    const pa = skMesh.geometry.attributes.position; let top = 0;
    for (let i = 0; i < pa.count; i++) top = Math.max(top, pa.getY(i));
    let hw = 0, zmin = 9, zmax = -9;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > top - 0.1) { hw = Math.max(hw, Math.abs(pa.getX(i))); zmin = Math.min(zmin, pa.getZ(i)); zmax = Math.max(zmax, pa.getZ(i)); } }
    const k = hw / 0.094 * (o.gearScale ?? 1.06);
    return { top, hw, zc: (zmin + zmax) / 2, k, c: V(0, top - 0.106 * k, (zmin + zmax) / 2) };
  })();
  {
    // Helm auf den Schädel einpassen: Kopfoberkante, Schädelbreite und -mitte aus den Ruhe-Vertices
    const center = V(0, HEAD.top - 0.118 * HEAD.k + (o.gearY ?? 0.008), -(HEAD.zc - 0.006 * HEAD.k)).multiplyScalar(s);
    gear.parent.remove(gear); B.Head.add(gear);
    const cradle = gear.getObjectByName('cradle'); if (cradle) cradle.visible = false;
    const glasses = gear.getObjectByName('glasses'); if (glasses) glasses.position.set(0, o.glassesY ?? -0.02, -0.004); // Gläser auf Augenhöhe
    // Lage relativ zum Kopfknochen in Ruhe
    const inv = restQ.Head.clone().invert();
    gear.position.copy(center.sub(restP.Head).applyQuaternion(inv).divideScalar(s));
    gear.quaternion.copy(inv);
    gear.scale.setScalar(HEAD.k);
  }
  // Frisur und Bart: Modelle liegen im Modellraum auf dem stehenden Kopf
  const attachToHead = (gltf, underHelmet) => {
    if (!gltf) return;
    const sc = gltf.scene.clone(true); sc.updateMatrixWorld(true);
    const headBindInv = skel.boneInverses[skel.bones.indexOf(B.Head)];
    sc.traverse(n => { if (n.isMesh) {
      const geo = n.geometry.clone(); geo.applyMatrix4(n.matrixWorld);
      if (underHelmet) { // alles über der Helmkante in die Helmschale drücken, nichts sticht durch
        const pa = geo.attributes.position, c = HEAD.c, rin = 0.112 * HEAD.k, v = V(0, 0, 0);
        for (let i = 0; i < pa.count; i++) {
          v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).sub(c); const w = smst(-0.05 * HEAD.k, -0.01 * HEAD.k, v.y), l = v.length();
          if (w > 0 && l > rin) { v.multiplyScalar(1 - w * (1 - rin / l)); pa.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); }
        }
        geo.computeVertexNormals();
      }
      const m = new THREE.Mesh(geo, n.material.clone()); m.material.color.copy(hairC).multiplyScalar(HAIR_GAIN); m.castShadow = true;
      m.matrixAutoUpdate = false; m.matrix.copy(headBindInv); B.Head.add(m);
    } });
  };
  attachToHead(hairGl, true); attachToHead(beardGl, false);

  // Name oder Nummer auf dem Rücken
  const num = o.name ? new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), K.mat('sign', 0xffffff, { map: nameTex(K, o.name, o.nameColor ?? 0xffffff), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
    : new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.095), K.mat('sign', 0xffffff, { map: numberTex(K, o.number ?? 27), polygonOffset: true, polygonOffsetFactor: -2 }));
  {
    const inv = restQ.spine_02.clone().invert();
    // Rückenfläche auf Höhe von spine_02 aus den Ruhe-Vertices suchen (Modell: hinten = -z)
    const pa = skMesh.geometry.attributes.position, y0 = bindP.spine_02.y + 0.03; let zb = 0;
    for (let i = 0; i < pa.count; i++) if (Math.abs(pa.getX(i)) < 0.04 && Math.abs(pa.getY(i) - y0) < 0.03) zb = Math.min(zb, pa.getZ(i));
    const at = V(0, (y0 + 0.0) * s, (-zb + 0.012) * s);
    num.position.copy(at.sub(restP.spine_02).applyQuaternion(inv).divideScalar(s));
    num.quaternion.copy(inv); num.scale.setScalar(1 / s); B.spine_02.add(num);
  }

  g.userData.body.visible = false;
  // Radschuhe aus rider2 bleiben sichtbar (rider2 stellt sie auf die Pedale), der Fuß des Modells steckt darin
  for (const sh of g.userData.shoes) { sh.parent.remove(sh); g.add(sh); sh.scale.set(1.08, 1.1, 1.06); }

  // ---- Stellen pro Bild ----
  const cq = {}, cp = {};
  const setRel = (n, q, p) => { // setzt Knochen so, dass seine g-relative Lage q (und ggf. p) ist
    const par = parentOf(n); const pq = par === holder || par === root || !cq[par.name] ? relOf(par) : { q: cq[par.name], p: cp[par.name] };
    const ipq = pq.q.clone().invert();
    B[n].quaternion.copy(ipq).multiply(q);
    if (p) B[n].position.copy(p).sub(pq.p).applyQuaternion(ipq).divideScalar(s);
    cq[n] = q.clone(); cp[n] = pq.p.clone().add(B[n].position.clone().multiplyScalar(s).applyQuaternion(pq.q));
  };
  const follow = (n, q) => setRel(n, q.clone().multiply(restQ[n]));
  // Hand-Ruherahmen (g-Raum): Richtung zu den Fingern, Knöchellinie (kleiner Finger -> Zeigefinger), Handflächennormale
  const HF = {};
  for (const x of side) {
    const rp = n => relOf(B[n]).p, h = rp('hand_' + x), mid = rp('middle_01_' + x), ix = rp('index_01_' + x), pk = rp('pinky_01_' + x), th = rp('thumb_02_' + x);
    const d0 = mid.clone().sub(h).normalize(), t0 = ix.clone().sub(pk).normalize(); t0.addScaledVector(d0, -t0.dot(d0)).normalize();
    let p0 = V(0, 0, 0).crossVectors(d0, t0); if (th.clone().sub(h).dot(p0) < 0) p0.negate(); // Daumen liegt auf der Handflächenseite
    HF[x] = { d0, p0, t0, len: h.distanceTo(mid) };
    // Finger beugen: Achse = Knöchellinie im eigenen Ruherahmen des Knochens, Vorzeichen so, dass sich die Finger zur Handfläche schließen
    const sign = Math.sign(V(0, 0, 0).crossVectors(t0, d0).dot(p0)) || 1;
    const ang = [1.05, 1.15, 0.75];
    for (const f of FINGERS) for (let j = 1; j <= 3; j++) { const b = B[`${f}_0${j}_${x}`]; if (!b) continue; const ax = t0.clone().applyQuaternion(relOf(b).q.invert()).normalize(); b.quaternion.copy(restLocalQ[b.name]).multiply(new THREE.Quaternion().setFromAxisAngle(ax, sign * ang[j - 1] * (o.curl ?? 1))); }
    for (let j = 2; j <= 3; j++) { const b = B[`thumb_0${j}_${x}`]; if (!b) continue; const ax = t0.clone().applyQuaternion(relOf(b).q.invert()).normalize(); b.quaternion.copy(restLocalQ[b.name]).multiply(new THREE.Quaternion().setFromAxisAngle(ax, sign * 0.45)); }
  }
  const H = {
    holder, bones: B, scale: s,
    // Ich-Sicht: Rumpf, Kopf, Helm, Haare und Rückennummer ausblenden, Arme, Hände und Beine bleiben sichtbar
    setPOV(on) { U.uHide.value = on ? 1 : 0; B.Head.scale.setScalar(on ? 0.001 : 1); num.visible = !on; bodyMesh.forEach(n => { if (n !== skMesh) n.visible = !on; }); },
    pose(P) {
      if (!P || !P.hipC) return;
      for (const k in cq) delete cq[k];
      // Rumpf: gerundeter Rücken vom Becken bis zur Brust
      // flacher Rücken: Rumpf gegenüber rider2 weiter nach vorn geneigt
      const d = P.shC.clone().sub(P.hipC).applyAxisAngle(V(1, 0, 0), -(o.lean ?? 0.2) * (1 - (P.stand || 0) * 0.6)).normalize();
      const Rt = new THREE.Quaternion().setFromUnitVectors(torsoUp, d);
      const twist = new THREE.Quaternion().setFromAxisAngle(d, -(P.prock || 0) * 0.8);
      const Rr = twist.multiply(Rt);
      const f = [['pelvis', 0.62], ['spine_01', 0.8], ['spine_02', 0.93], ['spine_03', 1.02]];
      const qP = qI.clone().slerp(Rr, f[0][1]).multiply(restQ.pelvis);
      const hipT = P.hipC.clone().add(V(0, -0.035 + (o.hipY ?? 0), (o.hipZ ?? 0.0)));
      const pPel = hipT.sub(thighMidLocal.clone().applyQuaternion(qP));
      setRel('pelvis', qP, pPel);
      for (const [n, k] of f.slice(1)) follow(n, qI.clone().slerp(Rr, k));
      // Kopf: Blick nach vorn, mit Umschauen/Trinken aus rider2
      const qHead = new THREE.Quaternion().setFromEuler(P.headRot || new THREE.Euler());
      const qHeadT = qHead.clone().multiply(qI.clone().slerp(Rr, 0.12));
      follow('neck_01', qI.clone().slerp(Rr, 0.55).slerp(qHeadT, 0.35));
      follow('Head', qHeadT.clone().multiply(qA.setFromAxisAngle(V(1, 0, 0), 0.22)));
      // Arme
      for (let si = 0; si < 2; si++) {
        const x = si ? 'r' : 'l', sg = si ? -1 : 1, r0 = R0[x];
        follow('clavicle_' + x, qI.clone().slerp(Rr, 1.0));
        // Schultergelenk aus der Kette
        setRel('upperarm_' + x, restQ['upperarm_' + x]);
        const sh = cp['upperarm_' + x].clone();
        // rider2: s=0 ist rechte Hand (x > 0) – Modell: _l liegt bei x > 0 im g-Raum? (vorn -z, Modell gedreht) -> Seite über x-Vorzeichen zuordnen
        const hi = sh.x > 0 ? 0 : 1;
        const hn = P.hands[hi];
        // Griff auf der Bremsgriffhaube: Handfläche liegt oben auf der Haube, Finger nach vorn unten, Handfläche zeigt nach innen unten
        const sgn = sh.x > 0 ? 1 : -1, hf = HF[x];
        const d1 = V(sgn * 0.1, -0.42, -1).normalize(), p1 = V(-sgn * 0.6, -0.8, 0.1).normalize();
        const hood = V(sgn * 0.2 + (hn.x - sgn * 0.19), hn.y + 0.024, -0.56 + (hn.z + 0.565));
        const wrist = hood.clone().addScaledVector(d1, -hf.len * 0.62).addScaledVector(p1, -0.024);
        const pole = V((sh.x > 0 ? 1 : -1) * (0.85 - (P.tuck || 0) * 0.6), -0.45 - (P.tuck || 0) * 0.4, 0.35 + (P.tuck || 0) * 0.5);
        const elb = ik2(sh, wrist, L.ua, L.fa, pole);
        const yU = elb.clone().sub(sh), yF = wrist.clone().sub(elb);
        let n = V(0, 0, 0).crossVectors(yU, yF); if (n.lengthSq() < 1e-8) n.crossVectors(yU, FWD); n.normalize();
        setRel('upperarm_' + x, frameQ(r0.yu, r0.nArm, yU, n, new THREE.Quaternion()).multiply(restQ['upperarm_' + x]));
        setRel('lowerarm_' + x, frameQ(r0.yf, r0.nArm, yF, n, new THREE.Quaternion()).multiply(restQ['lowerarm_' + x]));
        // Hand: Finger nach vorn unten, Handfläche nach innen unten
        setRel('hand_' + x, mapQ(hf.d0, hf.p0, d1, p1, new THREE.Quaternion()).multiply(restQ['hand_' + x]));
        // Beine
        const pi = sh.x > 0 ? 0 : 1; // gleiche Seite wie die Hand
        const pd = P.pd[pi], pitch = P.pitch[pi];
        const qf = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), pitch + (o.footPitch ?? -0.1));
        const ballT = pd.clone().add(V((sh.x > 0 ? 1 : -1) * 0.012, 0.024 + r0.ballY, 0));
        const ankle = ballT.clone().sub(r0.ballOff.clone().applyQuaternion(qf));
        const hip = cp.pelvis.clone().add(B['thigh_' + x].position.clone().multiplyScalar(s).applyQuaternion(cq.pelvis));
        const kn = ik2(hip, ankle, L.th, L.ca, V((sh.x > 0 ? 1 : -1) * (0.08 - (P.tuck || 0) * 0.04), 0.15, -1));
        const yT = kn.clone().sub(hip), yC = ankle.clone().sub(kn);
        let nl = V(0, 0, 0).crossVectors(yT, yC); if (nl.lengthSq() < 1e-8) nl.crossVectors(yT, BACK); nl.normalize();
        setRel('thigh_' + x, frameQ(r0.yt, r0.nLeg, yT, nl, new THREE.Quaternion()).multiply(restQ['thigh_' + x]));
        setRel('calf_' + x, frameQ(r0.yc, r0.nLeg, yC, nl, new THREE.Quaternion()).multiply(restQ['calf_' + x]));
        setRel('foot_' + x, qf.clone().multiply(restQ['foot_' + x]));
      }
    },
  };
  return H;
}

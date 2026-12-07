// Fahrerin/Fahrer, zweite Generation (Wunsch Kevin, 07.12.2026: „wir brauchen den Fahrer viel besser“):
// Körper aus anatomisch geformten Hüllen mit ovalem Querschnitt, Übergänge an den Nähten der Radkleidung,
// Gesicht mit Brauen, Wangen, Kiefer, Lippen und Augen hinter getönten Gläsern, Helm mit Lüftungsöffnungen,
// natürliche Trittbewegung (Beckenwippen, Fußgelenk, Atmung) und ein detailliertes Rennrad.
// Gleiche Schnittstelle wie makeRider: makeRiderPro(K, o) -> Group mit userData.update(dist, t, st).
const THREE = window.THREE;
import { canvasTex, jerseyTex, nameTex, numberTex } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const css = c => '#' + new THREE.Color(c).getHexString();

// Hülle entlang der y-Achse (0..1) mit ovalen Querschnitten: [t, rx, rz, cx, cz]
function loft(sec, seg = 22) {
  const pos = [], uv = [], idx = [], n = sec.length;
  for (let i = 0; i < n; i++) {
    const [t, rx, rz, cx = 0, cz = 0] = sec[i];
    for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; pos.push(cx + rx * Math.cos(a), t, cz + rz * Math.sin(a)); uv.push(j / seg, t); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal; // Naht schließen
  for (let i = 0; i < n; i++) { const a = i * (seg + 1), b = a + seg; const x = (nr.getX(a) + nr.getX(b)) / 2, y = (nr.getY(a) + nr.getY(b)) / 2, z = (nr.getZ(a) + nr.getZ(b)) / 2; nr.setXYZ(a, x, y, z); nr.setXYZ(b, x, y, z); }
  return g;
}

export function makeRiderPro(K, o = {}) {
  const g = new THREE.Group();
  const lo = !!o.lowDetail, SEG = lo ? 12 : 24;
  const ball = new THREE.SphereGeometry(1, lo ? 12 : 22, lo ? 9 : 16);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, lo ? 8 : 14, 1);
  const tmp = V(0, 0, 0);
  const bike = new THREE.Group(); g.add(bike); let parent = bike;
  const add = (m, cast = true) => { m.castShadow = cast; parent.add(m); return m; };
  const el = (mat, sx, sy = sx, sz = sx, x = 0, y = 0, z = 0) => { const m = add(new THREE.Mesh(ball, mat)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; };
  const rod = (mat, rx, rz = rx) => { const m = add(new THREE.Mesh(cyl, mat)); m.userData.rx = rx; m.userData.rz = rz; return m; };
  const setRod = (m, a, b) => { tmp.subVectors(b, a); const l = tmp.length(); m.position.copy(a).addScaledVector(tmp, 0.5); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); m.scale.set(m.userData.rx, l, m.userData.rz); };
  const hull = (geo, mat) => add(new THREE.Mesh(geo, mat));
  const setHull = (m, a, b, stretch = 1) => { tmp.subVectors(b, a); const l = tmp.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); m.scale.set(1, l * stretch, 1); };

  const jC = o.jersey ?? K.col('jersey'), aC = o.jersey2 ?? K.col('jersey2'), style = o.style ?? 0;
  const M = {
    frame: K.mat('bikeFrame', o.frame), accent: K.mat('bikeAccent', o.accent ?? aC), carbon: K.mat('bikeDark'), metal: K.mat('metal'), tire: K.mat('tire'),
    alu: K.mat('alu', 0xc8ccd2), chain: K.mat('chain', 0x3a3c40), tape: K.mat('tape', 0x1c1d20), skinwall: K.mat('skinwall', 0x9a7a52),
    jersey: K.mat('jersey', jC, { map: jerseyFull(K, jC, aC, style) }), sleeve: K.mat('jersey', jC), acc: K.mat('jersey2', aC), shorts: K.mat('shorts'),
    skin: K.mat('skin', o.skin), lip: K.mat('lip', 0x9a5a52), eye: K.mat('eye', 0xf2f0ea), iris: K.mat('iris', 0x2a2420), brow: K.mat('brow', o.hairColor ?? 0x3a2a20),
    helmet: K.mat('helmet', o.helmet ?? K.col('helmet'), { map: helmetMap(K, o.helmet ?? K.col('helmet'), aC), alphaMap: ventMap(), alphaTest: 0.5, side: THREE.DoubleSide }),
    liner: K.mat('liner', 0x2a2c30, { side: THREE.DoubleSide }), lens: K.mat('lens', o.visor ?? K.col('visor'), { transparent: true, opacity: 0.62 }),
    shoe: K.mat('shoe'), sole: K.mat('sole', 0x1a1a1c), glove: K.mat('glove'), sock: K.mat('sock', o.sock ?? 0xffffff), hair: K.mat('hair', o.hairColor),
  };

  // =================== Rad ===================
  const wheels = [];
  const spokeG = new THREE.BoxGeometry(0.004, 0.25, 0.0016).translate(0, 0.125 + 0.025, 0);
  for (const z of [0.5, -0.5]) {
    const w = new THREE.Group(); w.position.set(0, 0.34, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.0165, 10, 64), M.tire); tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
    for (const x of [-0.012, 0.012]) { const sw = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.004, 4, 64), M.skinwall); sw.rotation.y = Math.PI / 2; sw.position.x = x; w.add(sw); }
    const rimG = new THREE.RingGeometry(0.255, 0.306, 64);
    for (const x of [-0.011, 0.011]) { const r = new THREE.Mesh(rimG, K.mat('rim', null, { side: THREE.DoubleSide })); r.rotation.y = Math.PI / 2; r.position.x = x; w.add(r); }
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.005, 4, 64), M.accent); stripe.rotation.y = Math.PI / 2; stripe.position.x = 0.0125; w.add(stripe);
    const nS = lo ? 12 : 24;
    for (let k = 0; k < nS; k++) { const sp = new THREE.Mesh(spokeG, M.carbon); sp.rotation.x = k / nS * Math.PI * 2; sp.position.x = (k % 2 ? 1 : -1) * 0.008; sp.rotation.z = (k % 2 ? -1 : 1) * 0.03; w.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 16), M.alu); hub.rotation.z = Math.PI / 2; w.add(hub);
    for (const x of [-0.035, 0.035]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16), M.alu); fl.rotation.z = Math.PI / 2; fl.position.x = x; w.add(fl); }
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), M.metal); valve.position.y = -0.24; w.add(valve);
    bike.add(w); wheels.push(w);
  }
  const Rr = V(0, 0.34, 0.5), F = V(0, 0.34, -0.5), B = V(0, 0.28, 0.08), S = V(0, 0.78, 0.24), Ht = V(0, 0.77, -0.38), Hb = V(0, 0.6, -0.42);
  [[Rr, B, 0.012, 0.022], [Rr, S, 0.01, 0.016], [B, S, 0.016, 0.036], [B, Hb, 0.018, 0.042], [S, Ht, 0.015, 0.032], [Ht, Hb, 0.022, 0.034]].forEach(([a, b, rx, rz]) => setRod(rod(M.frame, rx, rz), a, b));
  for (const x of [-0.045, 0.045]) { setRod(rod(M.frame, 0.008, 0.016), V(x * 0.4, 0.6, -0.42), V(x, 0.34, -0.5)); setRod(rod(M.frame, 0.007, 0.012), V(x * 0.3, 0.33, 0.08), V(x, 0.34, 0.5)); setRod(rod(M.frame, 0.006, 0.011), V(x * 0.3, 0.76, 0.24), V(x, 0.34, 0.5)); }
  const crown = el(M.frame, 0.035, 0.018, 0.03, 0, 0.6, -0.42);
  setRod(rod(M.accent, 0.019, 0.044), B.clone().lerp(Hb, 0.35), B.clone().lerp(Hb, 0.55));
  // Sattelstütze und Sattel
  setRod(rod(M.carbon, 0.012, 0.02), S, V(0, 0.855, 0.27));
  const sad = new THREE.Shape(); sad.moveTo(0, -0.14); sad.bezierCurveTo(0.075, -0.12, 0.07, 0.03, 0.022, 0.1); sad.lineTo(0.014, 0.135); sad.lineTo(-0.014, 0.135); sad.lineTo(-0.022, 0.1); sad.bezierCurveTo(-0.07, 0.03, -0.075, -0.12, 0, -0.14);
  const sg = new THREE.ExtrudeGeometry(sad, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3, curveSegments: 10 }); sg.rotateX(Math.PI / 2); sg.translate(0, 0.885, 0.265);
  add(new THREE.Mesh(sg, M.carbon));
  // Cockpit: Vorbau, Lenker mit Band, Unterlenker, Griffgummis mit Bremshebeln
  setRod(rod(M.carbon, 0.016, 0.022), Ht, V(0, 0.82, -0.47));
  setRod(rod(M.tape, 0.012), V(-0.2, 0.82, -0.48), V(0.2, 0.82, -0.48));
  for (const x of [-0.2, 0.2]) {
    const c = new THREE.CatmullRomCurve3([V(x, 0.82, -0.48), V(x, 0.825, -0.56), V(x * 1.02, 0.79, -0.615), V(x * 1.03, 0.73, -0.585), V(x * 1.04, 0.705, -0.5)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.012, 8), M.tape));
    const hood = el(M.carbon, 0.019, 0.034, 0.04, x, 0.85, -0.565); hood.rotation.x = 0.4;
    const lever = add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.018), M.alu)); lever.position.set(x, 0.79, -0.6); lever.rotation.x = 0.25;
  }
  // Bremsen
  for (const [y, z] of [[0.64, -0.455], [0.66, 0.46]]) { const cal = add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.02), M.carbon)); cal.position.set(0, y, z); }
  // Antrieb: zwei Kettenblätter, Kurbeln, Kassette, Schaltwerk, Kette
  const ringG = new THREE.Group(); ringG.position.copy(B); bike.add(ringG);
  for (const [r, x] of [[0.105, 0.05], [0.085, 0.044]]) { const cr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 4, 48), M.carbon); cr.rotation.y = Math.PI / 2; cr.position.x = x; ringG.add(cr); }
  for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.09, 0.016), M.carbon); sp.position.set(0.047, 0, 0); sp.rotation.x = k * Math.PI / 2; sp.translateY(0.045); ringG.add(sp); }
  const cas = new THREE.Group(); cas.position.copy(Rr); bike.add(cas);
  for (let k = 0; k < 9; k++) { const cg = new THREE.Mesh(new THREE.CylinderGeometry(0.056 - k * 0.0038, 0.056 - k * 0.0038, 0.0025, 24), M.alu); cg.rotation.z = Math.PI / 2; cg.position.x = 0.03 + k * 0.004; cas.add(cg); }
  const rd = new THREE.Group(); rd.position.set(0.055, 0.25, 0.49); bike.add(rd);
  const pulleys = [];
  for (const [y, z] of [[0.03, 0.0], [-0.04, -0.01]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 14), M.carbon); p.rotation.z = Math.PI / 2; p.position.set(0, y, z); rd.add(p); pulleys.push(p); }
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.1, 0.03), M.alu); cage.position.set(0.008, -0.005, -0.005); rd.add(cage);
  const fd = add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.06), M.alu)); fd.position.set(0.05, 0.42, 0.12);
  { // Kette: oben vom großen Blatt zur Kassette, unten über die Röllchen zurück
    const x = 0.05, pts = [V(x, B.y + 0.105, B.z), V(x, Rr.y + 0.05, Rr.z - 0.01), V(x, Rr.y + 0.035, Rr.z + 0.045), V(x, rd.position.y + 0.03, rd.position.z + 0.012), V(x, rd.position.y - 0.058, rd.position.z - 0.01), V(x, B.y - 0.1, B.z + 0.03), V(x, B.y - 0.09, B.z - 0.06), V(x, B.y + 0.06, B.z - 0.09)];
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.0045, 6, true), M.chain));
  }
  const cranks = [0, 1].map(() => rod(M.carbon, 0.011, 0.02));
  const pedals = [0, 1].map(() => add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.07), M.carbon)));
  // Flaschenhalter mit Flasche
  parent = g;
  const bottle = rod(M.acc, 0.03); const BOT_A = V(0, 0.42, -0.06), BOT_B = V(0, 0.58, -0.19);
  parent = bike; setRod(rod(M.carbon, 0.032, 0.034), V(0, 0.44, -0.075), V(0, 0.5, -0.125)); parent = g;

  // =================== Körper ===================
  // Alles Körperliche hängt an `body` (rider3.js blendet es aus, wenn das echte Menschenmodell geladen ist)
  const body = new THREE.Group(); g.add(body); parent = body;
  // Rumpf: Becken, Taille, Rippen, Brust, Schulterblätter, Schulterlinie (vorn = -z)
  const torso = hull(loft([[0, 0.148, 0.12, 0, 0.008], [0.12, 0.153, 0.122, 0, 0.004], [0.3, 0.13, 0.108, 0, -0.004], [0.5, 0.142, 0.122, 0, -0.008], [0.66, 0.156, 0.13, 0, -0.006], [0.8, 0.168, 0.122, 0, 0.012], [0.9, 0.158, 0.104, 0, 0.022], [0.97, 0.11, 0.08, 0, 0.016], [1.0, 0.062, 0.058, 0, 0.006]], SEG), M.jersey);
  const pelvis = el(M.shorts, 0.155, 0.1, 0.13);
  const bibs = [-1, 1].map(() => rod(M.shorts, 0.012, 0.004));
  const deltoid = [0, 1].map(() => el(M.sleeve, 0.06, 0.058, 0.068));
  const num = o.name ? add(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), K.mat('sign', 0xffffff, { map: nameTex(K, o.name, o.nameColor ?? 0xffffff), transparent: true })))
    : add(new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.11), K.mat('sign', 0xffffff, { map: numberTex(K, o.number ?? 27) })));
  const neck = hull(loft([[0, 0.052, 0.05], [0.5, 0.046, 0.046], [1, 0.044, 0.046, 0, -0.004]], 16), M.skin);
  // Arme: Ärmel, Bündchen, Unterarm, Ellbogen, Handschuh
  const upperG = loft([[0, 0.054, 0.05], [0.18, 0.057, 0.054], [0.45, 0.05, 0.05], [0.58, 0.047, 0.046]], 16);
  const upperSkinG = loft([[0, 0.045, 0.044], [0.6, 0.041, 0.04], [1, 0.038, 0.037]], 16);
  const foreG = loft([[0, 0.038, 0.036], [0.18, 0.044, 0.04], [0.5, 0.037, 0.032], [0.88, 0.028, 0.024], [1, 0.027, 0.023]], 16);
  const cuffG = loft([[0, 0.049, 0.048], [1, 0.049, 0.048]], 16);
  const sleeves = [0, 1].map(() => hull(upperG, M.sleeve)), cuffs = [0, 1].map(() => hull(cuffG, M.acc)), uskin = [0, 1].map(() => hull(upperSkinG, M.skin));
  const fores = [0, 1].map(() => hull(foreG, M.skin)), elbows = [0, 1].map(() => el(M.skin, 0.04, 0.04, 0.042));
  const hands = [0, 1].map(s => { const h = new THREE.Group(); const x = s ? -1 : 1; parent = h;
    el(M.glove, 0.034, 0.024, 0.048, 0, 0.012, 0); for (let k = 0; k < 4; k++) { const f = el(M.glove, 0.0105, 0.012, 0.03, x * (k - 1.5) * 0.0195 * -1, -0.012, -0.03); f.rotation.x = 0.9; }
    const th = el(M.glove, 0.011, 0.011, 0.028, x * 0.032, 0.0, -0.012); th.rotation.y = x * 0.6;
    parent = body; body.add(h); return h; });
  // Beine: Hose bis übers Knie, Beinabschluss, Knie, Wade, Socke, Schuh
  const thighG = loft([[0, 0.074, 0.07], [0.12, 0.08, 0.076, 0, -0.006], [0.4, 0.077, 0.072, 0, -0.01], [0.7, 0.066, 0.062, 0, -0.008], [0.9, 0.056, 0.052], [1, 0.052, 0.05]], 18);
  const gripG = loft([[0, 0.055, 0.052], [1, 0.053, 0.05]], 18);
  const calfG = loft([[0, 0.05, 0.048], [0.12, 0.054, 0.056, 0, 0.008], [0.32, 0.057, 0.064, 0, 0.012], [0.58, 0.044, 0.046, 0, 0.006], [0.82, 0.031, 0.031], [1, 0.029, 0.03]], 18);
  const sockG = loft([[0, 0.031, 0.031], [1, 0.033, 0.036, 0, 0.004]], 14);
  const thighs = [0, 1].map(() => hull(thighG, M.shorts)), grips = [0, 1].map(() => hull(gripG, M.acc)), knees = [0, 1].map(() => el(M.skin, 0.05, 0.052, 0.05));
  const calves = [0, 1].map(() => hull(calfG, M.skin)), socks = [0, 1].map(() => hull(sockG, M.sock));
  const shoes = [0, 1].map(() => { const sgp = new THREE.Group(); parent = sgp;
    el(M.shoe, 0.046, 0.04, 0.122, 0, 0.012, 0.0); el(M.shoe, 0.04, 0.042, 0.05, 0, 0.03, 0.07);
    const sole = add(new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.016, 0.26), M.sole)); sole.position.set(0, -0.022, 0.0);
    const cl = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.07), M.accent)); cl.position.set(0, -0.034, -0.035);
    const boa = add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 14), M.accent)); boa.position.set(0.03, 0.048, 0.02); boa.rotation.z = 1.2;
    const strap = add(new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.008, 0.025), M.sole)); strap.position.set(0, 0.05, -0.04);
    parent = body; body.add(sgp); return sgp; });

  // =================== Kopf ===================
  const headG = new THREE.Group(); body.add(headG); parent = headG;
  el(M.skin, 0.094, 0.106, 0.11, 0, 0.012, 0.006);
  el(M.skin, 0.077, 0.086, 0.06, 0, -0.012, -0.058);
  el(M.skin, 0.07, 0.016, 0.028, 0, 0.026, -0.088);
  for (const x of [-1, 1]) { el(M.skin, 0.024, 0.018, 0.02, x * 0.05, -0.016, -0.084); el(M.skin, 0.012, 0.03, 0.021, x * 0.097, -0.012, 0.012); }
  el(M.skin, 0.066, 0.048, 0.07, 0, -0.06, -0.036);
  el(M.skin, 0.026, 0.023, 0.026, 0, -0.088, -0.076);
  const nose = el(M.skin, 0.0125, 0.026, 0.017, 0, -0.016, -0.106); nose.rotation.x = 0.38; el(M.skin, 0.014, 0.012, 0.012, 0, -0.035, -0.114);
  el(M.lip, 0.024, 0.0055, 0.01, 0, -0.058, -0.1); el(M.lip, 0.022, 0.006, 0.011, 0, -0.066, -0.098);
  for (const x of [-1, 1]) { el(M.eye, 0.015, 0.0095, 0.008, x * 0.031, 0.006, -0.094); el(M.iris, 0.006, 0.006, 0.004, x * 0.031, 0.006, -0.101); const br = add(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.004, 0.006), M.brow)); br.position.set(x * 0.032, 0.025, -0.104); br.rotation.z = -x * 0.12; }
  if (o.beard) { el(M.hair, 0.068, 0.04, 0.066, 0, -0.068, -0.044); }
  // Ausrüstung am Kopf (Brille, Helm, Riemen) als eigene Gruppe, damit rider3.js sie auf den Kopf des Menschenmodells setzen kann
  const gear = new THREE.Group(); headG.add(gear);
  const glasses = new THREE.Group(); glasses.name = 'glasses'; gear.add(glasses); parent = glasses;
  // Brille: gewölbte Gläser, schmaler Rahmen, Bügel
  const lens = add(new THREE.Mesh(new THREE.SphereGeometry(0.111, 32, 6, -Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.16, 0.24), M.lens), false); lens.position.set(0, 0.006, -0.004);
  const gf = add(new THREE.Mesh(new THREE.TorusGeometry(0.111, 0.0035, 4, 32, 1.9), M.carbon), false); gf.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.95); gf.position.set(0, 0.03, -0.004);
  for (const x of [-1, 1]) { const arm = add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.095), M.carbon), false); arm.position.set(x * 0.104, 0.016, 0.03); }
  parent = gear;
  // Helm: Schale mit Lüftungsöffnungen, dunkle Innenschale, Nackenhalterung, Riemen
  const helP = [[0.001, 0], [0.07, 0.02], [0.113, 0.08], [0.128, 0.15], [0.121, 0.22], [0.086, 0.29], [0.03, 0.335]].map(([r, y]) => new THREE.Vector2(r, y));
  const mkShell = sc => { const hg = new THREE.LatheGeometry(helP, 40, 0, Math.PI); hg.rotateX(Math.PI / 2); hg.rotateZ(Math.PI / 2); hg.translate(0, 0, -0.14); hg.scale(sc, sc, sc); return hg; };
  const shell = add(new THREE.Mesh(mkShell(1), M.helmet)); shell.position.set(0, 0.022, 0); shell.rotation.x = -0.12;
  const liner = add(new THREE.Mesh(mkShell(0.93), M.liner), false); liner.position.set(0, 0.02, 0.004); liner.rotation.x = -0.12;
  el(M.carbon, 0.05, 0.016, 0.02, 0, -0.045, 0.118).name = 'cradle';
  for (const x of [-1, 1]) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x * 0.104, 0.04, -0.01), V(x * 0.1, -0.03, 0.0), V(x * 0.07, -0.095, -0.03), V(0, -0.108, -0.05)]), 10, 0.0035, 5), M.carbon), false);
  parent = headG;
  // Haare: Zopf (schwingt), lang oder kurz
  const tail = new THREE.Group(); tail.position.set(0, -0.035, 0.11); headG.add(tail); parent = tail;
  const tl = o.hair === 'lang' ? 4 : 3; for (let k = 0; k < tl; k++) el(M.hair, 0.03 - k * 0.004, 0.03 - k * 0.004, 0.04, 0, -k * 0.03, 0.02 + k * 0.035);
  tail.visible = o.hair !== 'kurz'; parent = headG;
  if (o.hair === 'kurz') el(M.hair, 0.088, 0.05, 0.065, 0, -0.03, 0.05);
  parent = g;

  // =================== Bewegung ===================
  const L1 = 0.445, L2 = 0.44, AU = 0.29, AF = 0.29, spine = V(0, 0, 0), back = V(0, 0, 0);
  const rollP = (v, r) => { const c = Math.cos(r), sn = Math.sin(r); return V(v.x * c - v.y * sn, v.x * sn + v.y * c, v.z); };
  const ik2 = (A, Bp, a, b, pole) => { const dv = Bp.clone().sub(A); let d = dv.length(); const dir = dv.divideScalar(d); d = Math.min(d, a + b - 0.002);
    const al = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - al * al)); const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(); return A.clone().addScaledVector(dir, al).addScaledVector(pp, h); };
  const lerpV = (a, b, t) => a.clone().lerp(b, t);
  const pose = { hands: [], elb: [], pd: [], pitch: [] };
  g.userData.body = body; g.userData.gear = gear; g.userData.shoes = shoes; g.userData.pose = pose; g.userData.mats = M;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.update = (dist, t, st = {}) => {
    const stand = st.stand ?? 0, drink = st.drink ?? 0, look = st.look ?? 0, wave = st.wave ?? 0, tuck = st.tuck ?? 0;
    const cad = st.cad ?? (88 - stand * 16);
    for (const w of wheels) w.rotation.x = -dist / 0.34;
    pulleys.forEach(p => { p.rotation.x = -dist / 0.04; });
    const a0 = st.crank ?? t * cad / 60 * Math.PI * 2;
    ringG.rotation.x = -a0;
    const roll = Math.sin(a0) * 0.2 * stand; bike.rotation.z = roll;
    // Becken wippt mit dem Tritt, Atmung hebt den Brustkorb
    const breath = Math.sin(t * 2.4) * 0.006, prock = Math.sin(a0) * (0.03 + stand * 0.05);
    const hipC = V(Math.sin(a0) * 0.008 - roll * 0.25, 0.955 + stand * 0.24 + Math.abs(Math.cos(a0)) * 0.035 * stand, 0.205 - stand * 0.34);
    const shC = V(-roll * 0.45 - prock * 0.15, 1.26 + stand * 0.12 + drink * 0.1 + breath, -0.28 - stand * 0.15 + drink * 0.06);
    hipC.lerp(V(0, 0.92, 0.3), tuck); shC.lerp(V(0, 1.0, -0.43), tuck);
    Object.assign(pose, { hipC, shC, roll, prock, breath, stand, tuck, drink, wave, look, t, a0 });
    pelvis.position.copy(hipC).add(V(0, -0.01, 0.025)); pelvis.rotation.set(0.25, 0, prock);
    spine.subVectors(shC, hipC); const sl = spine.length(); spine.divideScalar(sl);
    setHull(torso, hipC.clone().addScaledVector(spine, -0.04), shC.clone().addScaledVector(spine, 0.06)); torso.scale.x = 1 + breath * 2; torso.rotateY(prock * 0.6);
    back.set(0, -spine.z, spine.y).normalize();
    num.position.copy(hipC).addScaledVector(spine, sl * 0.48).addScaledVector(back, 0.108); num.quaternion.setFromUnitVectors(V(0, 0, 1), back);
    const neckTop = shC.clone().add(V(0, 0.05, -0.07)).add(V(0, drink * 0.02, drink * 0.03 - tuck * 0.03));
    setHull(neck, shC.clone().addScaledVector(spine, 0.03), neckTop);
    pose.headPos = headG.position; pose.headRot = headG.rotation;
    headG.position.copy(neckTop).add(V(0, 0.065, -0.03)); headG.rotation.set(-drink * 0.55 + stand * 0.1 + tuck * 0.25 + Math.sin(a0 * 2) * 0.01, look * 1.1, -look * 0.12 + prock * 0.3, 'YXZ');
    tail.rotation.set(0.35 + Math.sin(t * 6.5) * 0.12 + stand * 0.25, Math.sin(a0) * 0.25, 0);
    // Arme
    const mouth = headG.position.clone().add(V(0.02, -0.07, -0.1));
    const reach = sm(0, 0.15, drink) * (1 - sm(0.85, 1, drink)), lift = sm(0.15, 0.35, drink) * (1 - sm(0.7, 0.85, drink));
    let bottleAt = null;
    for (let s = 0; s < 2; s++) {
      const x = s ? -1 : 1;
      const shp = rollP(V(0, 0, 0), 0).add(shC).add(V(x * 0.172, -0.035, 0.012));
      deltoid[s].position.copy(shp).add(V(x * 0.012, 0.008, 0)); deltoid[s].quaternion.copy(torso.quaternion);
      let hn = rollP(V(x * 0.19, 0.86, -0.565), roll);
      if (tuck > 0) hn = lerpV(hn, rollP(V(x * 0.11, 0.8, -0.5), roll), tuck);
      if (s === 0 && drink > 0) { hn = lerpV(lerpV(hn, rollP(BOT_B, roll).add(V(0.05, 0, 0)), reach), mouth, lift); if (drink > 0.12 && drink < 0.88) bottleAt = hn; }
      if (s === 1 && wave > 0) hn = lerpV(hn, V(-0.42, shC.y + 0.32 + Math.sin(t * 10) * 0.05, shC.z + 0.02 + Math.sin(t * 10) * 0.08), wave);
      const elb = ik2(shp, hn, AU, AF, V(x * (0.85 - tuck * 0.6), -0.45 - tuck * 0.4, 0.35 + tuck * 0.5));
      const mid = lerpV(shp, elb, 0.58);
      setHull(sleeves[s], shp, elb); sleeves[s].scale.y *= 1.0;
      setHull(cuffs[s], mid, lerpV(mid, elb, 0.1)); setHull(uskin[s], lerpV(mid, elb, 0.05), elb);
      elbows[s].position.copy(elb); setHull(fores[s], elb, hn);
      pose.hands[s] = hn; pose.elb[s] = elb;
      hands[s].position.copy(hn); hands[s].rotation.set(0.2 + wave * (s ? -1.2 : 0), 0, roll);
      // Beine mit Fußgelenk: Ferse unten bei 3 Uhr, Zehen unten bei 6 Uhr
      const a = a0 + s * Math.PI;
      const pd = rollP(V(x * 0.105, B.y + 0.17 * Math.cos(a), B.z - 0.17 * Math.sin(a)), roll);
      setRod(cranks[s], rollP(V(x * 0.075, B.y, B.z), roll), pd);
      const footPitch = -0.22 - 0.2 * Math.sin(a + 0.6) + stand * 0.15;
      pose.pd[s] = pd; pose.pitch[s] = footPitch;
      pedals[s].position.copy(pd).add(V(x * 0.02, 0, 0)); pedals[s].rotation.set(footPitch, 0, roll);
      shoes[s].position.copy(pd).add(V(x * 0.012, 0.03, -0.0)); shoes[s].rotation.set(footPitch, 0, roll);
      const ankle = pd.clone().add(V(0, 0.07 * Math.cos(footPitch) + 0.1 * Math.sin(-footPitch) + 0.02, 0.1 * Math.cos(footPitch) - 0.07 * Math.sin(-footPitch) - 0.02));
      const hp = V(x * 0.088 + hipC.x, hipC.y - 0.035 + x * prock * 0.06, hipC.z);
      const kn = ik2(hp, ankle, L1, L2, V(x * (0.06 - tuck * 0.04), 0.15, -1));
      setHull(thighs[s], hp, kn, 0.93); setHull(grips[s], lerpV(hp, kn, 0.86), lerpV(hp, kn, 0.95));
      knees[s].position.copy(kn); setHull(calves[s], kn, ankle, 1.0);
      setHull(socks[s], lerpV(ankle, kn, 0.16), ankle);
    }
    // Bügelträger der Radhose über den Schultern sind unter dem Trikot verborgen; Flasche
    bibs.forEach(b => { b.visible = false; });
    if (bottleAt) setRod(bottle, bottleAt.clone().add(V(0, -0.07, 0.02)), bottleAt.clone().add(V(0, 0.08 + lift * 0.02, -0.04 - lift * 0.06)));
    else setRod(bottle, rollP(BOT_A, roll), rollP(BOT_B, roll));
  };
  g.userData.update(0, 0);
  return g;
}

// Trikot mit Muster, Reißverschluss vorn und drei Rückentaschen (UV: u rundherum, v entlang der Wirbelsäule)
const fullCache = new Map();
export function jerseyFull(K, base, accent, style) {
  const key = base + '|' + accent + '|' + style + '|' + !!K.srgb;
  if (fullCache.has(key)) return fullCache.get(key);
  const src = jerseyTex(K, base, accent, style).image;
  const t = canvasTex(512, 512, (g, w, h) => {
    g.save(); g.translate(0, h); g.scale(1, -1); g.drawImage(src, 0, 0, w, h); g.restore();
    // vorn (u = 0.75): Reißverschluss
    g.fillStyle = 'rgba(20,20,22,0.85)'; g.fillRect(w * 0.75 - 3, h * 0.3, 6, h * 0.7);
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = h * 0.3; y < h; y += 8) g.fillRect(w * 0.75 - 1, y, 2, 4);
    // hinten (u = 0.25): drei Taschen im unteren Drittel
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const x0 = w * (0.15 + k * 0.067); g.strokeRect(x0, h * 0.1, w * 0.062, h * 0.22); }
    g.fillStyle = css(accent); g.fillRect(w * 0.15, h * 0.315, w * 0.2, 5);
    // Kragen
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h - 10, w, 10);
  }, K);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false; fullCache.set(key, t); return t;
}
function helmetMap(K, base, accent) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = css(base); g.fillRect(0, 0, w, h); g.fillStyle = css(accent); g.fillRect(0, h * 0.42, w, 10); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h * 0.9, w, h * 0.1); }, K);
}
let ventCache = null;
function ventMap() { // weiß = Schale, schwarz = Lüftungsöffnung
  if (ventCache) return ventCache;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#000';
  for (let k = 0; k < 7; k++) { const u = 28 + k * 33; g.beginPath(); g.ellipse(u, 150, 7, 42 + (k % 2) * 10, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(60 + k * 45, 62, 6, 18, 0, 0, 7); g.fill(); }
  ventCache = new THREE.CanvasTexture(c); return ventCache;
}

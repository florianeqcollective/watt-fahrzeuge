// Detaillierte Bausteine: Rennrad mit Fahrer, Häuser (Fachwerk, verputzt, Scheune), Kirche,
// Bäume (instanziert), Kühe, Autos, Leute, Leitpfosten, Ortstafel, Info-Tafel, Maibaum, Zug.
// Farben und Materialien kommen aus dem Kit K des jeweiligen Looks: K.mat(rolle, farbe?), K.col(rolle).
const THREE = window.THREE;
import { rng, smooth } from './terrain.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const css = c => '#' + new THREE.Color(c).getHexString();

export function canvasTex(w, h, draw, K) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (K && K.srgb) t.encoding = THREE.sRGBEncoding;
  return t;
}

// ---------- Rennrad mit Fahrerin ----------
function lathe(prof, seg = 18) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.translate(0, -0.5, 0); return g; }
const kitTexCache = new Map();
export function jerseyTex(K, base, accent, style) {
  const key = base + '|' + accent + '|' + style + '|' + !!K.srgb;
  if (kitTexCache.has(key)) return kitTexCache.get(key);
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = css(base); g.fillRect(0, 0, w, h);
    g.fillStyle = css(accent);
    if (style === 0) { // kräftiger Chevron über der Brust, feine Streifen
      g.beginPath(); for (let x = 0; x <= w; x += 32) { g.lineTo(x, 70 + ((x / 32) % 2 ? 22 : 0)); } for (let x = w; x >= 0; x -= 32) { g.lineTo(x, 104 + ((x / 32) % 2 ? 22 : 0)); } g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(0, 134, w, 4); g.fillRect(0, 144, w, 2);
    } else if (style === 1) { // Diagonale Schärpe
      g.save(); g.translate(w / 2, h / 2); g.rotate(-0.5); g.fillRect(-w, -26, w * 2, 52); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(-w, 30, w * 2, 5); g.restore();
    } else { // Farbverlauf mit Querbalken
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, css(accent)); gr.addColorStop(0.55, css(base)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 96, w, 10);
    }
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 12, w, 12);
  }, K);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; kitTexCache.set(key, t); return t;
}
function helmetTex(K, base, accent) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = css(base); g.fillRect(0, 0, w, h);
    g.fillStyle = css(accent); g.fillRect(0, 40, w, 10);
    g.fillStyle = 'rgba(10,10,12,0.85)';
    for (let k = 0; k < 7; k++) { const x = 6 + k * 17; g.beginPath(); g.ellipse(x + 6, 82, 4, 16, 0, 0, 7); g.fill(); }
  }, K);
}
export function nameTex(K, name, accent) {
  return canvasTex(256, 96, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = css(accent ?? 0xffffff); g.font = 'bold 64px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(name).toUpperCase().slice(0, 10), w / 2, h / 2 + 3, w - 10); }, K);
}
export function numberTex(K, n) {
  return canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 64px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 4); }, K);
}
export function makeRider(K, o = {}) {
  const g = new THREE.Group();
  const seg = o.lowDetail ? 8 : 14;
  const ballGeo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const cyl = new THREE.CylinderGeometry(1, 1, 1, o.lowDetail ? 6 : 10, 1);
  const tmp = V(0, 0, 0);
  const bike = new THREE.Group(); g.add(bike); let parent = bike;
  const part = (geo, mat, rx = 1, rz = rx) => { const m = new THREE.Mesh(geo, mat); m.userData.rx = rx; m.userData.rz = rz; m.castShadow = true; parent.add(m); return m; };
  const setRod = (m, a, b) => { tmp.subVectors(b, a); const l = tmp.length(); m.position.copy(a).addScaledVector(tmp, 0.5); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); m.scale.set(m.userData.rx, l, m.userData.rz); };
  const ball = (mat, sx, sy = sx, sz = sx) => { const m = new THREE.Mesh(ballGeo, mat); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; };
  const jC = o.jersey ?? K.col('jersey'), aC = o.jersey2 ?? K.col('jersey2'), style = o.style ?? 0;
  const mFrame = K.mat('bikeFrame', o.frame), mAccent = K.mat('bikeAccent', o.accent ?? aC), mDark = K.mat('bikeDark'), mMetal = K.mat('metal'), mTire = K.mat('tire');
  const mJersey = K.mat('jersey', jC, { map: jerseyTex(K, jC, aC, style) }), mSleeve = K.mat('jersey', jC), mAcc = K.mat('jersey2', aC);
  const mShorts = K.mat('shorts'), mSkin = K.mat('skin', o.skin);
  const mHelmet = K.mat('helmet', 0xffffff, { map: helmetTex(K, o.helmet ?? K.col('helmet'), aC) }), mVisor = K.mat('visor', o.visor ?? K.col('visor')), mShoe = K.mat('shoe'), mSock = K.mat('sock', o.sock ?? aC);

  // ---- Aero-Rad ----
  const wheels = [];
  const ringGeo = new THREE.RingGeometry(0.245, 0.305, 48);
  for (const z of [0.5, -0.5]) {
    const w = new THREE.Group(); w.position.set(0, 0.34, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.016, 8, 48), mTire); tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
    for (const x of [-0.011, 0.011]) { const r = new THREE.Mesh(ringGeo, K.mat('rim', null, { side: THREE.DoubleSide })); r.rotation.y = Math.PI / 2; r.position.x = x; w.add(r); }
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.006, 4, 48), mAccent); stripe.rotation.y = Math.PI / 2; stripe.position.x = 0.013; w.add(stripe);
    const sp = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; sp.push(k % 2 ? 0.01 : -0.01, 0, 0, 0, Math.cos(a) * 0.245, Math.sin(a) * 0.245); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    w.add(new THREE.LineSegments(sg, K.lineMat ? K.lineMat('spoke') : new THREE.LineBasicMaterial({ color: 0x55585e })));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), mMetal); hub.rotation.z = Math.PI / 2; w.add(hub);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), K.mat('blur', 0x202226, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); blur.rotation.y = Math.PI / 2; w.add(blur);
    bike.add(w); wheels.push(w);
  }
  const Rr = V(0, 0.34, 0.5), F = V(0, 0.34, -0.5), B = V(0, 0.28, 0.08), S = V(0, 0.78, 0.24), Ht = V(0, 0.77, -0.38), Hb = V(0, 0.6, -0.42);
  [[Rr, B, 0.012, 0.02], [Rr, S, 0.01, 0.016], [B, S, 0.014, 0.034], [B, Hb, 0.016, 0.04], [S, Ht, 0.014, 0.03], [Hb, F, 0.012, 0.026], [Ht, Hb, 0.02, 0.036]]
    .forEach(([a, b, rx, rz]) => setRod(part(cyl, mFrame, rx, rz), a, b));
  setRod(part(cyl, mAccent, 0.016, 0.042), B.clone().lerp(Hb, 0.35), B.clone().lerp(Hb, 0.55));
  setRod(part(cyl, mDark, 0.011, 0.02), S, V(0, 0.86, 0.27));
  const saddle = ball(mDark, 0.06, 0.02, 0.13); saddle.position.set(0, 0.875, 0.27);
  setRod(part(cyl, mDark, 0.014, 0.03), Ht, V(0, 0.82, -0.47));
  setRod(part(cyl, mDark, 0.008, 0.022), V(-0.19, 0.82, -0.48), V(0.19, 0.82, -0.48));
  for (const x of [-0.19, 0.19]) {
    const c = new THREE.CatmullRomCurve3([V(x, 0.82, -0.48), V(x, 0.825, -0.57), V(x, 0.77, -0.61), V(x, 0.71, -0.57), V(x, 0.7, -0.49)]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.012, 6), mDark));
    const hood = ball(mDark, 0.018, 0.032, 0.035); hood.position.set(x, 0.845, -0.565);
  }
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 28), mMetal); ring.rotation.z = Math.PI / 2; ring.position.set(0.05, 0.28, 0.08); bike.add(ring);
  setRod(part(cyl, mDark, 0.005), V(0.05, 0.38, 0.08), V(0.05, 0.36, 0.5));
  setRod(part(cyl, mDark, 0.005), V(0.05, 0.18, 0.08), V(0.05, 0.32, 0.5));
  parent = g;
  const bottle = part(cyl, mAcc, 0.028); const BOT_A = V(0, 0.42, -0.06), BOT_B = V(0, 0.57, -0.18);

  // ---- Fahrerin ----
  const thighG = lathe([[0.08, 0], [0.093, 0.12], [0.095, 0.35], [0.084, 0.62], [0.066, 0.88], [0.058, 1]]);
  const calfG = lathe([[0.046, 0], [0.056, 0.12], [0.061, 0.3], [0.05, 0.55], [0.033, 0.85], [0.03, 1]]);
  const upperG = lathe([[0.058, 0], [0.061, 0.15], [0.056, 0.45], [0.047, 0.8], [0.043, 1]]), foreG = lathe([[0.043, 0], [0.047, 0.2], [0.041, 0.5], [0.031, 0.9], [0.029, 1]]);
  const gripG = lathe([[0.061, 0], [0.061, 1]]), cuffG = lathe([[0.05, 0], [0.05, 1]]);
  const pelvis = ball(mShorts, 0.16, 0.12, 0.15);
  // Rumpf als gedrehtes Profil: Hüfte, Taille, Brustkorb, Schultern (realistischere Silhouette)
  const torso = new THREE.Mesh(lathe([[0.125, 0], [0.116, 0.2], [0.127, 0.45], [0.148, 0.68], [0.156, 0.8], [0.135, 0.92], [0.07, 1]], 24), mJersey); torso.castShadow = true; g.add(torso);
  const shoulders = ball(mSleeve, 0.2, 0.09, 0.12);
  const num = o.name ? new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), K.mat('sign', 0xffffff, { map: nameTex(K, o.name, o.nameColor ?? 0xffffff), transparent: true })) : new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.11), K.mat('sign', 0xffffff, { map: numberTex(K, o.number ?? 27) })); g.add(num);
  const neck = part(cyl, mSkin, 0.042);
  const headG = new THREE.Group(); g.add(headG); parent = headG;
  const head = ball(mSkin, 0.092, 0.1, 0.098);
  const nose = ball(mSkin, 0.014, 0.024, 0.022); nose.position.set(0, -0.012, -0.097); nose.rotation.x = 0.35;
  const jaw = ball(mSkin, 0.074, 0.055, 0.08); jaw.position.set(0, -0.055, -0.022);
  const chin = ball(mSkin, 0.03, 0.025, 0.03); chin.position.set(0, -0.085, -0.07);
  for (const x of [-0.094, 0.094]) { const ear = ball(mSkin, 0.012, 0.028, 0.02); ear.position.set(x, -0.012, 0.012); }
  const helGeo = new THREE.LatheGeometry([[0.001, 0], [0.07, 0.02], [0.112, 0.08], [0.126, 0.15], [0.118, 0.22], [0.082, 0.29], [0.026, 0.335]].map(([r, y]) => new THREE.Vector2(r, y)), 18, 0, Math.PI);
  helGeo.rotateX(Math.PI / 2); helGeo.rotateZ(Math.PI / 2); helGeo.translate(0, 0, -0.14);
  const helmet = new THREE.Mesh(helGeo, mHelmet); helmet.castShadow = true; helmet.position.set(0, 0.02, 0); helmet.rotation.x = -0.12; headG.add(helmet);
  // Sportbrille: gewölbte, verspiegelte Gläser mit schmalem Rahmen und Bügeln
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.106, 28, 6, -Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.13, 0.17), mVisor); visor.position.set(0, 0.008, -0.006); headG.add(visor);
  const gFrame = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.004, 4, 28, 1.9), mDark); gFrame.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 - 0.95 + Math.PI); gFrame.position.set(0, 0.024, -0.006); headG.add(gFrame);
  for (const x of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.09), mDark); arm.position.set(x * 0.1, 0.01, 0.035); headG.add(arm);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x * 0.1, 0.05, 0.0), V(x * 0.098, -0.04, 0.0), V(x * 0.06, -0.1, -0.03), V(0, -0.11, -0.04)]), 8, 0.004, 4), mDark); headG.add(strap); }
  const mouth = new THREE.Mesh(ballGeo, K.mat('mouth', 0x7a3a32)); mouth.scale.set(0.026, 0.007, 0.012); mouth.position.set(0, -0.052, -0.09); headG.add(mouth);
  const tail = new THREE.Group(); const mHair = K.mat('hair', o.hairColor); const tb = new THREE.Mesh(ballGeo, mHair); tb.scale.set(0.035, 0.035, o.hair === 'lang' ? 0.12 : 0.07); tb.position.z = o.hair === 'lang' ? 0.08 : 0.04; tail.add(tb); tail.visible = o.hair !== 'kurz';
  if (o.hair === 'kurz') { const nape = new THREE.Mesh(ballGeo, mHair); nape.scale.set(0.085, 0.05, 0.06); nape.position.set(0, -0.035, 0.055); headG.add(nape); }
  if (o.beard) { const b = new THREE.Mesh(ballGeo, mHair); b.scale.set(0.07, 0.045, 0.06); b.position.set(0, -0.06, -0.06); headG.add(b); } tail.position.set(0, -0.03, 0.1); headG.add(tail);
  parent = g;
  const upper = [part(upperG, mSleeve), part(upperG, mSleeve)], cuff = [part(cuffG, mAcc), part(cuffG, mAcc)], fore = [part(foreG, mSkin), part(foreG, mSkin)];
  const elbow = [ball(mSkin, 0.043), ball(mSkin, 0.043)], hand = [ball(K.mat('glove'), 0.032, 0.03, 0.05), ball(K.mat('glove'), 0.032, 0.03, 0.05)];
  hand.forEach(h => { const f = new THREE.Mesh(ballGeo, K.mat('glove')); f.scale.set(0.9, 0.7, 0.55); f.position.set(0, -0.6, -0.55); h.add(f); const th = new THREE.Mesh(ballGeo, K.mat('glove')); th.scale.set(0.35, 0.35, 0.6); th.position.set(0.7, 0.1, -0.4); h.add(th); });
  const thigh = [part(thighG, mShorts), part(thighG, mShorts)], grip = [part(gripG, mAcc), part(gripG, mAcc)], calf = [part(calfG, mSkin), part(calfG, mSkin)];
  const knee = [ball(mSkin, 0.056), ball(mSkin, 0.056)], sock = [part(cyl, mSock, 0.034), part(cyl, mSock, 0.034)];
  const mkShoe = () => { const sg = new THREE.Group(); const up = new THREE.Mesh(ballGeo, mShoe); up.scale.set(0.045, 0.042, 0.125); up.position.y = 0.012; up.castShadow = true; sg.add(up);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.255), mDark); sole.position.y = -0.022; sg.add(sole); const cl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.07), K.mat('bikeAccent', o.accent ?? aC)); cl.position.set(0, -0.036, -0.02); sg.add(cl);
    const strapS = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.01, 0.03), mDark); strapS.position.set(0, 0.05, -0.03); sg.add(strapS); g.add(sg); return sg; };
  const shoe = [mkShoe(), mkShoe()];
  const crank = [part(cyl, mDark, 0.012), part(cyl, mDark, 0.012)];
  const L1 = 0.44, L2 = 0.45, AU = 0.3, AF = 0.29, back = V(0, 0, 0), spine = V(0, 0, 0);
  // Punkt am Rad mitkippen (das Rad schaukelt im Wiegetritt um den Aufstandspunkt)
  const rollP = (v, r) => { const c = Math.cos(r), sn = Math.sin(r); return V(v.x * c - v.y * sn, v.x * sn + v.y * c, v.z); };
  // Zwei-Gelenk-Arm: Schulter S, Hand H, Beugerichtung pole
  const ik2 = (S0, H, a, b, pole) => {
    const dv = H.clone().sub(S0); let d = dv.length(); const dir = dv.divideScalar(d); d = Math.min(d, a + b - 0.002);
    const al = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - al * al));
    const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    return S0.clone().addScaledVector(dir, al).addScaledVector(pp, h);
  };
  const lerpV = (a, b, t) => a.clone().lerp(b, t);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.update = (dist, t, st = {}) => {
    const stand = st.stand ?? 0, drink = st.drink ?? 0, look = st.look ?? 0, wave = st.wave ?? 0, tuck = st.tuck ?? 0, cheer = st.cheer ?? 0;
    const cad = st.cad ?? (88 - stand * 16);
    for (const w of wheels) w.rotation.x = -dist / 0.34;
    const a0 = st.crank ?? t * cad / 60 * Math.PI * 2;
    const roll = Math.sin(a0) * 0.2 * stand;
    bike.rotation.z = roll;
    const sway = Math.sin(a0) * (0.012 + stand * 0.03);
    const pump = Math.abs(Math.cos(a0)) * 0.04 * stand;
    const hip = V(sway * 0.5 - roll * 0.25, 0.96 + stand * 0.24 + pump, 0.21 - stand * 0.34);
    const sh = V(sway * 1.4 - roll * 0.45, 1.25 + stand * 0.12 + drink * 0.1, -0.29 - stand * 0.15 + drink * 0.06);
    hip.lerp(V(0, 0.92, 0.31), tuck).lerp(V(0, 0.98, 0.2), cheer);
    sh.lerp(V(0, 0.99, -0.42), tuck).lerp(V(0, 1.44, -0.1), cheer);
    pelvis.position.copy(hip);
    spine.subVectors(sh, hip); const sl = spine.length(); spine.divideScalar(sl);
    torso.position.copy(hip).addScaledVector(spine, sl * 0.53); torso.quaternion.setFromUnitVectors(UP, spine); torso.scale.set(1.25, sl * 1.06, 0.82);
    shoulders.position.copy(sh).addScaledVector(spine, -0.04); shoulders.quaternion.copy(torso.quaternion);
    back.set(0, -spine.z, spine.y).normalize();
    num.position.copy(hip).addScaledVector(spine, sl * 0.38).addScaledVector(back, 0.136); num.quaternion.setFromUnitVectors(V(0, 0, 1), back);
    const hd = V(sh.x * 1.1, sh.y + 0.125 + drink * 0.02 - tuck * 0.02 + cheer * 0.03, sh.z - 0.14 + drink * 0.04 - tuck * 0.03 + cheer * 0.06);
    setRod(neck, sh, hd); headG.position.copy(hd);
    headG.rotation.set(-drink * 0.55 + stand * 0.1 + tuck * 0.25 - cheer * 0.35, look * 1.1, -look * 0.15, 'YXZ');
    tail.rotation.set(0.5 + Math.sin(t * 7) * 0.12 + stand * 0.2, Math.sin(a0) * 0.25, 0);
    // Trinkflasche: Greifen, Trinken, Zurückstecken (rechte Hand)
    const bA = rollP(BOT_A, roll), bB = rollP(BOT_B, roll);
    const mouth = hd.clone().add(V(0.02, -0.07, -0.1));
    const reach = sm(0, 0.15, drink) * (1 - sm(0.85, 1, drink)), lift = sm(0.15, 0.35, drink) * (1 - sm(0.7, 0.85, drink));
    let bottleAt = null;
    for (let s = 0; s < 2; s++) {
      const x = s ? -1 : 1;
      const shp = V(x * 0.17 + sh.x, sh.y - 0.02, sh.z);
      let hn = rollP(V(x * 0.19, 0.86, -0.56), roll);
      if (stand > 0) hn = lerpV(hn, rollP(V(x * 0.19, 0.84, -0.56), roll), stand);
      if (s === 0 && drink > 0) {
        const grab = bB.clone().add(V(0.05, 0, 0));
        hn = lerpV(lerpV(hn, grab, reach), mouth, lift);
        if (drink > 0.12 && drink < 0.88) bottleAt = hn;
      }
      if (tuck > 0) hn = lerpV(hn, rollP(V(x * 0.1, 0.8, -0.5), roll), tuck);
      if (cheer > 0) hn = lerpV(hn, V(x * 0.36 + sh.x, sh.y + 0.5, sh.z + 0.02 + Math.sin(t * 6 + s) * 0.03), cheer);
      if (s === 1 && wave > 0) {
        const up = V(-0.42, sh.y + 0.32 + Math.sin(t * 10) * 0.05, sh.z + 0.02 + Math.sin(t * 10) * 0.08);
        hn = lerpV(hn, up, wave);
      }
      const el = ik2(shp, hn, AU, AF, V(x * (0.8 - tuck * 0.6), -0.5 + cheer * 0.2 - tuck * 0.4, 0.4 + tuck * 0.5));
      const mid = lerpV(shp, el, 0.6);
      setRod(upper[s], shp, mid); setRod(cuff[s], mid, lerpV(mid, el, 0.12)); elbow[s].position.copy(el); setRod(fore[s], el, hn); hand[s].position.copy(hn);
      const a = a0 + s * Math.PI;
      const pd = rollP(V(x * 0.1, B.y + 0.17 * Math.cos(a), B.z - 0.17 * Math.sin(a)), roll);
      setRod(crank[s], rollP(V(x * 0.07, B.y, B.z), roll), pd);
      const hp = V(x * 0.095 + hip.x, hip.y - 0.03, hip.z);
      const vy = pd.y + 0.05 - hp.y, vz = pd.z - hp.z; let d = Math.hypot(vy, vz); d = Math.min(d, L1 + L2 - 0.002);
      const aa = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - aa * aa));
      const kn = V((hp.x + pd.x) / 2 + x * (0.015 - tuck * 0.03), hp.y + vy * aa / d - hh * vz / d, hp.z + vz * aa / d + hh * vy / d);
      const ankle = V(pd.x, pd.y + 0.05, pd.z + 0.02);
      setRod(thigh[s], hp, kn); setRod(grip[s], lerpV(hp, kn, 0.86), lerpV(hp, kn, 0.94));
      knee[s].position.copy(kn); setRod(calf[s], kn, ankle);
      setRod(sock[s], lerpV(ankle, kn, 0.14), ankle);
      shoe[s].position.set(pd.x, pd.y + 0.02, pd.z - 0.035); shoe[s].rotation.set(Math.sin(a) * 0.25, 0, roll);
    }
    if (bottleAt) { const tip = bottleAt.clone().add(V(0, 0.08 + lift * 0.02, -0.04 - lift * 0.06)); setRod(bottle, bottleAt.clone().add(V(0, -0.07, 0.02)), tip); }
    else setRod(bottle, bA, bB);
  };
  g.userData.update(0, 0);
  return g;
}

// ---------- Hausfassaden-Texturen ----------
function facadeTex(K, kind, wall, beam, mask) {
  return canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = mask ? '#000' : css(wall); g.fillRect(0, 0, w, h);
    const MR = rng(kind.length * 7 + 3);
    if (K.grain !== false && !mask) { const R = rng(7); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.035})`; g.fillRect(R() * w, R() * h, 3, 3); } }
    const win = (x, y, ww, hh) => {
      if (mask) { if (MR() < 0.7) { g.fillStyle = MR() < 0.5 ? '#ffd89a' : '#ffc070'; g.fillRect(x, y, ww, hh); } return; }
      g.fillStyle = css(K.col('frame')); g.fillRect(x - 5, y - 5, ww + 10, hh + 10);
      g.fillStyle = css(K.col('window')); g.fillRect(x, y, ww, hh);
      g.fillStyle = css(K.col('frame')); g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh * 0.4, ww, 4);
      if (K.shutters) { g.fillStyle = css(K.col('shutter')); g.fillRect(x - 22, y - 5, 15, hh + 10); g.fillRect(x + ww + 7, y - 5, 15, hh + 10); }
      if (K.flowers) { g.fillStyle = '#7a4a2a'; g.fillRect(x - 4, y + hh + 4, ww + 8, 8); for (let k = 0; k < 6; k++) { g.fillStyle = ['#e0443a', '#f2c94c', '#e05a9a'][k % 3]; g.beginPath(); g.arc(x + 2 + k * (ww / 5), y + hh + 3, 4, 0, 7); g.fill(); } }
    };
    if (kind === 'barn') {
      if (mask) return;
      g.fillStyle = css(beam); for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 3, h);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(80, 60, 96, 132);
      return;
    }
    if (kind === 'fachwerk') {
      if (mask) { win(88, 22, 40, 50); win(150, 22, 40, 50); win(88, 118, 40, 50); return; }
      g.fillStyle = css(beam); const b = 9;
      g.fillRect(0, 0, w, b); g.fillRect(0, h / 2 - b / 2, w, b); g.fillRect(0, h - b, w, b);
      for (const x of [0, 64, 128, 192, 256 - b]) g.fillRect(x, 0, b, h);
      g.lineWidth = b; g.strokeStyle = css(beam);
      for (const [x0, y0, x1, y1] of [[0, h / 2, 64, 0], [192, 0, 256, h / 2], [0, h, 64, h / 2], [256, h, 192, h / 2]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      win(88, 22, 40, 50); win(150, 22, 40, 50); win(88, 118, 40, 50);
      return;
    }
    win(30, 26, 44, 54); win(108, 26, 44, 54); win(186, 26, 44, 54); win(30, 118, 44, 54); win(186, 118, 44, 54);
    if (!mask) { g.fillStyle = css(K.col('door')); g.fillRect(110, 110, 40, 82); }
  }, K);
}
function roofTex(K, col) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = css(col); g.fillRect(0, 0, w, h);
    if (K.roofRows === false) return;
    for (let y = 0; y < h; y += 10) {
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y + 7, w, 3);
      for (let x = (y / 10) % 2 ? 0 : 8; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x, y, 2, 10); }
      g.fillStyle = `rgba(255,255,255,${0.04 + ((y * 7) % 5) * 0.01})`; g.fillRect(0, y, w, 3);
    }
  }, K);
}
function boxUV(geo, w, h, d, tw, th) {
  const uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
}
const texCache = new WeakMap();
function kitCache(K) { if (!texCache.has(K)) texCache.set(K, {}); return texCache.get(K); }
function cachedMat(K, key, make) { const c = kitCache(K); return c[key] || (c[key] = make()); }

export function makeHouse(K, R, kind) {
  const g = new THREE.Group();
  kind = kind || (R() < 0.45 ? 'fachwerk' : R() < 0.8 ? 'plaster' : 'barn');
  const w = kind === 'barn' ? 9 + R() * 4 : 7 + R() * 3, d = kind === 'barn' ? 7 + R() * 2 : 6 + R() * 2.5, h = kind === 'barn' ? 4.5 : 5.2 + R() * 1.2;
  const walls = [].concat(K.col('wall')), roofs = [].concat(K.col('roof'));
  const wi = Math.floor(R() * walls.length), ri = Math.floor(R() * roofs.length);
  const wallC = kind === 'barn' ? K.col('barn') : walls[wi];
  const wm = cachedMat(K, 'wall' + kind + wi, () => K.mat('wall', wallC, K.windowGlow ? { map: facadeTex(K, kind, wallC, K.col('beam')), emissiveMap: facadeTex(K, kind, wallC, K.col('beam'), true) } : { map: facadeTex(K, kind, wallC, K.col('beam')) }));
  const rm = cachedMat(K, 'roof' + ri, () => K.mat('roof', roofs[ri], { map: roofTex(K, roofs[ri]) }));
  const plainM = cachedMat(K, 'gable' + kind + wi, () => K.mat('wall', wallC, {}));
  const bg = new THREE.BoxGeometry(w, h, d); boxUV(bg, w, h, d, w > 8 ? w / 2 : w, h / 2);
  const body = new THREE.Mesh(bg, wm); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  // Giebel
  const rh = kind === 'barn' ? 3.2 : 3.6 + R() * 1.2;
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rh); s.lineTo(-w / 2, 0);
  const gg = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); gg.translate(0, 0, -d / 2);
  const gable = new THREE.Mesh(gg, kind === 'barn' ? wm : plainM); gable.position.y = h; gable.castShadow = true; g.add(gable);
  // Dach aus zwei Platten mit Überstand
  const slope = Math.hypot(w / 2 + 0.5, rh + 0.35), ang = Math.atan2(rh + 0.35, w / 2 + 0.5);
  for (const sgn of [-1, 1]) {
    const pg = new THREE.BoxGeometry(slope, 0.18, d + 0.9); boxUV(pg, slope, 0.18, d + 0.9, 2, 2);
    const p = new THREE.Mesh(pg, rm); p.castShadow = p.receiveShadow = true;
    p.position.set(sgn * (w / 2 + 0.5) / 2, h - 0.35 + (rh + 0.35) / 2 + 0.08, 0); p.rotation.z = -sgn * ang; g.add(p);
  }
  if (kind !== 'barn') {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.6), K.mat('chimney')); ch.position.set(w * 0.22, h + rh * 0.6, d * 0.15); ch.castShadow = true; g.add(ch);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.8), K.mat('stone')); step.position.set(kind === 'fachwerk' ? -w * 0.32 : 0, 0.12, d / 2 + 0.4); g.add(step);
    if (kind === 'fachwerk') { const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.08), K.mat('door')); door.position.set(-w * 0.32, 1.05, d / 2 + 0.04); g.add(door); }
  }
  g.userData.size = Math.max(w, d);
  return g;
}

export function makeChurch(K) {
  const g = new THREE.Group();
  const wallC = K.col('churchWall');
  const wm = K.mat('wall', wallC, { map: facadeTex(K, 'church', wallC, K.col('beam')) });
  const rm = K.mat('roof', K.col('slate'), { map: roofTex(K, K.col('slate')) });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 18), wm); nave.position.set(0, 4, 2); g.add(nave);
  const s = new THREE.Shape(); s.moveTo(-4.5, 0); s.lineTo(4.5, 0); s.lineTo(0, 6); s.lineTo(-4.5, 0);
  const ng = new THREE.ExtrudeGeometry(s, { depth: 18, bevelEnabled: false }); ng.translate(0, 0, -7);
  const gab = new THREE.Mesh(ng, K.mat('wall', wallC)); gab.position.y = 8; g.add(gab);
  const sl = Math.hypot(5, 6.3), an = Math.atan2(6.3, 5);
  for (const sg of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.25, 19), rm); p.position.set(sg * 2.5, 8 + 3.05, 2); p.rotation.z = -sg * an; g.add(p); }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 20, 5), wm); tower.position.set(0, 10, -9); g.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.7, 13, 4), rm); spire.position.set(0, 26.5, -9); spire.rotation.y = Math.PI / 4; g.add(spire);
  const clockT = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 10); c.moveTo(32, 32); c.lineTo(46, 38); c.stroke(); }, K);
  for (const [x, z, ry] of [[0, -11.52, Math.PI], [0, -6.48, 0], [2.52, -9, Math.PI / 2], [-2.52, -9, -Math.PI / 2]]) {
    const cl = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), K.mat('clock', 0xffffff, { map: clockT })); cl.position.set(x, 16.5, z); cl.rotation.y = ry; g.add(cl);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), K.mat('metal')); cross.position.set(0, 33.7, -9); g.add(cross);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.15), K.mat('metal')); cb.position.set(0, 34, -9); g.add(cb);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function makeMaypole(K) {
  const g = new THREE.Group();
  const pt = canvasTex(32, 256, (c, w, h) => { for (let y = 0; y < h; y += 32) { c.fillStyle = css(K.col('poleA')); c.fillRect(0, y, w, 16); c.fillStyle = css(K.col('poleB')); c.fillRect(0, y + 16, w, 16); } }, K);
  pt.repeat.set(1, 1);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 22, 10), K.mat('pole', 0xffffff, { map: pt })); pole.position.y = 11; g.add(pole);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 6, 20), K.mat('foliage', [].concat(K.col('foliage'))[0])); wreath.rotation.x = Math.PI / 2; wreath.position.y = 16; g.add(wreath);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.5, 7), K.mat('foliage', [].concat(K.col('foliage'))[1] ?? [].concat(K.col('foliage'))[0])); top.position.y = 23; g.add(top);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- Bäume (instanziert) ----------
export function treeGeometries(K) {
  if (K.treeGeo) return K.treeGeo(K);
  const leaf = new THREE.IcosahedronGeometry(1, K.round ? 2 : 1);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i); const f = 1 + 0.16 * Math.sin(x * 5.1 + z * 2.3) * Math.cos(y * 4.2) + 0.06 * Math.sin(z * 9 + x); lp.setXYZ(i, x * f, y * f * 0.92, z * f); }
  leaf.computeVertexNormals();
  // Laubkrone aus drei Klumpen
  const parts = [[0, 0, 0, 1], [0.55, -0.25, 0.25, 0.7], [-0.5, -0.2, -0.3, 0.72], [0.1, 0.55, -0.15, 0.62]];
  const crown = mergeGeos(parts.map(([x, y, z, s]) => leaf.clone().scale(s, s, s).translate(x, y, z)));
  const con = mergeGeos([0, 1, 2, 3].map(k => new THREE.ConeGeometry(1.25 - k * 0.24, 1.9, K.round ? 12 : 8).translate(0, k * 1.15, 0)));
  const trunk = new THREE.CylinderGeometry(0.13, 0.2, 1, 7).translate(0, 0.5, 0);
  return { crown, con, trunk };
}
export function mergeGeos(list) {
  let total = 0; const idxs = [];
  const geos = list.map(g => g.index ? g.toNonIndexed() : g);
  geos.forEach(g => { total += g.attributes.position.count; });
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
export function plantTrees(K, scene, list, opts = {}) {
  // list: [{x,y,z,s,kind:'leaf'|'con', c: Color}]
  const G = treeGeometries(K);
  const leafL = list.filter(t => t.kind === 'leaf'), conL = list.filter(t => t.kind === 'con');
  const o = new THREE.Object3D();
  const make = (geo, mat, arr, fn) => {
    if (!arr.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, arr.length);
    arr.forEach((t, i) => { fn(o, t); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (t.c) im.setColorAt(i, t.c); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!opts.shadows; im.receiveShadow = !!opts.shadows; im.frustumCulled = false; scene.add(im); return im;
  };
  const trunkAll = leafL.concat(conL);
  make(G.trunk, K.mat('trunk'), trunkAll, (o, t) => { o.position.set(t.x, t.y - 0.2, t.z); o.rotation.set(0, t.r || 0, 0); o.scale.set(t.s, t.s * (t.kind === 'con' ? 1.4 : 2.6), t.s); });
  make(G.crown, K.mat('foliageI', 0xffffff), leafL, (o, t) => { o.position.set(t.x, t.y + t.s * 3.6, t.z); o.rotation.set(0, t.r || 0, 0); o.scale.set(t.s * 2.3, t.s * 2.3, t.s * 2.3); });
  make(G.con, K.mat('foliageI', 0xffffff), conL, (o, t) => { o.position.set(t.x, t.y + t.s * 1.5, t.z); o.rotation.set(0, t.r || 0, 0); o.scale.set(t.s * 1.6, t.s * 1.9, t.s * 1.6); });
}

// ---------- Tiere, Leute, Autos ----------
export function makeCow(K, R) {
  const g = new THREE.Group();
  const spots = canvasTex(128, 64, (c, w, h) => { c.fillStyle = css(K.col('cowA')); c.fillRect(0, 0, w, h); c.fillStyle = css(K.col('cowB')); for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 16, 6 + Math.random() * 10, Math.random() * 3, 0, 7); c.fill(); } }, K);
  const bm = K.mat('cow', 0xffffff, { map: spots });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bm); body.scale.set(0.42, 0.45, 0.9); body.position.y = 1.0; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 1.15, -0.95);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), bm); hm.scale.set(0.2, 0.22, 0.32); head.add(hm);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), K.mat('snout')); snout.scale.set(0.16, 0.12, 0.1); snout.position.set(0, -0.08, -0.3); head.add(snout);
  for (const x of [-0.14, 0.14]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), K.mat('horn')); hn.position.set(x, 0.2, 0.05); hn.rotation.z = -x * 4; head.add(hn); }
  g.add(head);
  for (const x of [-0.24, 0.24]) for (const z of [-0.55, 0.55]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.75, 6), bm); l.position.set(x, 0.38, z); g.add(l); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4), bm); tail.position.set(0, 0.8, 0.95); g.add(tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const ph = R() * 10;
  g.userData.update = t => { head.rotation.x = 0.55 + Math.sin(t * 0.7 + ph) * 0.35; head.position.y = 1.0 + Math.cos(t * 0.7 + ph) * 0.12; tail.rotation.z = Math.sin(t * 2.3 + ph) * 0.4; };
  return g;
}
export function makePerson(K, R) {
  const g = new THREE.Group();
  const shirt = K.mat('shirt', [].concat(K.col('shirt'))[Math.floor(R() * [].concat(K.col('shirt')).length)]);
  const legs = K.mat('trousers');
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 10), shirt); body.position.y = 1.15; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), K.mat('skin')); head.position.y = 1.65; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), K.mat('hair')); hair.position.y = 1.67; g.add(hair);
  for (const x of [-0.1, 0.1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.8, 6), legs); l.position.set(x, 0.4, 0); g.add(l); }
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.26, 1.45, 0); armR.position.set(0.26, 1.45, 0);
  for (const a of [armL, armR]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.62, 6), shirt); m.position.y = -0.3; a.add(m); g.add(a); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const ph = R() * 10, waver = R() < 0.6;
  g.userData.update = (t, near) => { armR.rotation.z = waver && near ? 2.6 + Math.sin(t * 9 + ph) * 0.45 : 0.1; armL.rotation.z = -0.1; };
  return g;
}
export function makeCar(K, R, color) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  [[-2.1, 0.25], [2.1, 0.25], [2.15, 0.75], [1.4, 0.85], [-1.7, 0.9], [-2.15, 0.7]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const bodyG = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); bodyG.translate(0, 0, -0.8); bodyG.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(bodyG, K.mat('car', color)); g.add(body);
  const c = new THREE.Shape();
  [[-1.4, 0.85], [1.0, 0.85], [0.55, 1.45], [-1.15, 1.45]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  const cg = new THREE.ExtrudeGeometry(c, { depth: 1.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); cg.translate(0, 0, -0.7); cg.rotateY(Math.PI / 2);
  g.add(new THREE.Mesh(cg, K.mat('glass')));
  const wheels = [];
  for (const x of [-0.82, 0.82]) for (const z of [-1.35, 1.35]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), K.mat('tire')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.34, z); g.add(w); wheels.push(w); }
  for (const x of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.05), K.mat('lamp')); l.position.set(x, 0.62, 2.2); g.add(l); const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), K.mat('tail')); r.position.set(x, 0.65, -2.2); g.add(r); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.update = d => { for (const w of wheels) w.rotation.x = d / 0.34; };
  return g;
}

// ---------- Schilder ----------
export function makeTownSign(K, name, sub) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#f1c40f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 92px Arial, sans-serif'; c.fillText(name, w / 2, 108);
    c.font = '34px Arial, sans-serif'; c.fillText(sub, w / 2, 186);
  }, K);
  for (const x of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), K.mat('metal')); p.position.set(x, 1.3, -0.05); g.add(p); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 0.04), K.mat('metal')); back.position.y = 2.15; g.add(back);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), K.mat('sign', 0xffffff, { map: tex })); f.position.set(0, 2.15, 0.025); g.add(f);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeInfoBoard(K, lines) {
  const g = new THREE.Group();
  const tex = canvasTex(640, 420, (c, w, h) => {
    c.fillStyle = css(K.col('board')); c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(24, 24, w - 48, h - 48);
    c.fillStyle = css(K.col('boardInk')); c.font = 'bold 44px Georgia, serif'; c.fillText(lines[0], 50, 84);
    c.font = '28px Georgia, serif'; lines.slice(1).forEach((l, i) => c.fillText(l, 50, 134 + i * 38));
    c.strokeStyle = css(K.col('boardInk')); c.lineWidth = 5; c.beginPath();
    const pts = [0, 10, 18, 14, 30, 48, 40, 62, 58, 44, 50, 36, 42, 20];
    pts.forEach((p, i) => { const x = 50 + i * (w - 100) / (pts.length - 1), y = h - 60 - p * 1.3; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.fillStyle = '#d9534f'; c.beginPath(); c.arc(50 + 6 * (w - 100) / 13, h - 60 - 40 * 1.3, 11, 0, 7); c.fill();
  }, K);
  for (const x of [-1.1, 1.1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 0.15), K.mat('wood')); p.position.set(x, 1.35, 0); g.add(p); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 0.08), K.mat('wood')); back.position.y = 1.75; g.add(back);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), K.mat('sign', 0xffffff, { map: tex })); f.position.set(0, 1.75, 0.045); g.add(f);
  const s = new THREE.Shape(); s.moveTo(-1.45, 0); s.lineTo(1.45, 0); s.lineTo(0, 0.55); s.lineTo(-1.45, 0);
  const rg = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }); rg.translate(0, 0, -0.3);
  const roof = new THREE.Mesh(rg, K.mat('wood')); roof.position.y = 2.6; g.add(roof);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeBench(K) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.45), K.mat('wood')); seat.position.y = 0.48; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 0.06), K.mat('wood')); back.position.set(0, 0.8, 0.2); g.add(back);
  for (const x of [-0.8, 0.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.45), K.mat('wood')); l.position.set(x, 0.24, 0); g.add(l); }
  return g;
}

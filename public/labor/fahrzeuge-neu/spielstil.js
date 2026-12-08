// Kevins Auswahl aus den 50 Varianten (08.12.2026: „rakete 42 und die flugzeuge 45 und 47 nett … motorrädern 37, die 24 (aber die bitte als skateboard hovern) …
// das jetzt in den bisherigen spielstil anpassen und alle hovern“, „auf den fahrzeugen müssen die avatare schon sitzen“).
// Spielstil wie in party/: Toon-Material mit Stufenschattierung, schwarze Tusche-Kontur, Leuchtfarben; alle schweben auf Leuchtkissen.
// Die Fahrerfigur ist die aus dem Spiel (party/rig.js): Anzug, Helm mit Leuchtvisier, Zierstreifen, Arme zu den Griffen.
import { toon, glowy, M, glowTex, shadowTex } from '../party/vehicles.js';
import { profile, lathe, pipe, rod, boxR, canvasTex, glass } from './teile.js';
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
const neon = (c) => basic(c, { fog: false });

// Tusche-Kontur für beliebige Formen: Rückseite, entlang der Normalen aufgeblasen
const INKM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: 0.022 } }, vertexShader: 'uniform float w; void main(){ vec3 p = position + normalize(normal) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.027, 0.012, 0.06, 1.0); }' });
const INK_THIN = INKM.clone(); INK_THIN.uniforms = { w: { value: 0.011 } };
export function ink(root) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.noInk && o.material && !o.material.transparent && o.material.type !== 'MeshBasicMaterial' && o.material.type !== 'ShaderMaterial') list.push(o); });
  list.forEach(o => { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); const m = new T.Mesh(o.geometry, r < 0.12 ? INK_THIN : INKM); m.userData.noInk = true; o.add(m); });
}
const tex = (w, h, draw) => { const t = canvasTex(w, h, draw); t.encoding = T.LinearEncoding; return t; };
const tm = (c, map) => toon(map ? 0xffffff : c, map ? { map } : undefined);
function decal(g, t, w, h, x, y, z, ry) { const m = new T.Mesh(new T.PlaneGeometry(w, h), basic(0xffffff, { map: t, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; }
function sprite(c, s, op = 0.7) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, fog: false })); sp.scale.set(s, s, 1); return sp; }
const put = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };

// Schwebekissen: Gehäuse, Leuchtscheibe unten, Lichtkegel zum Boden. Gibt die Teile zum Pulsieren zurück.
function pad(s, x, y, z, r, c) {
  const g = s.body, h = Math.max(0.05, y + s.hover - r * 0.5);
  put(g, lathe([[-r * 0.5, r * 0.75], [-r * 0.2, r], [r * 0.3, r], [r * 0.5, r * 0.6]], toon(0x2a2640)), x, y, z, -Math.PI / 2);
  const disc = put(g, new T.Mesh(new T.CircleGeometry(r * 0.8, 24), neon(c)), x, y - r * 0.52, z, Math.PI / 2);
  const ring = put(g, new T.Mesh(new T.TorusGeometry(r * 0.9, r * 0.08, 8, 28), neon(c)), x, y - r * 0.4, z, Math.PI / 2);
  const cone = new T.Mesh(new T.ConeGeometry(r * 1.4, h, 24, 1, true), basic(c, { transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); cone.position.set(x, y - r * 0.5 - h / 2, z); g.add(cone);
  const sp = put(g, sprite(c, r * 6, 0.55), x, y - r * 0.6, z);
  const out = { disc, ring, cone, s: sp }; s.pads.push(out); return out;
}
// Düse mit Flamme nach hinten (+z)
function nozzle(g, x, y, z, r, len, c, fl) {
  put(g, lathe([[-len, r * 1.05], [-len * 0.2, r], [0, r * 0.85]], toon(0x5a5e6a)), x, y, z);
  put(g, new T.Mesh(new T.CircleGeometry(r * 0.78, 20), neon(0xffd27a)), x, y, z - 0.02);
  const f = new T.Mesh(new T.ConeGeometry(r * 0.75, r * 5, 16, 1, true).rotateX(-Math.PI / 2), basic(c, { transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending, fog: false })); f.geometry.translate(0, 0, r * 2.5); put(g, f, x, y, z); fl.push(f);
  put(g, sprite(c, r * 7, 0.6), x, y, z + r);
}
function canopy(g, y, z, l, w, h, frame) { const c = new T.Mesh(new T.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), new T.MeshToonMaterial({ color: 0x8fe9ff, emissive: 0x0a3a55, transparent: true, opacity: 0.38, depthWrite: false, gradientMap: M.glass.gradientMap })); c.scale.set(w, h, l); put(g, c, 0, y, z);
  g.add(pipe(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return V(0, y + Math.sin(a) * h, z - Math.cos(a) * l); }), 0.025, frame, 24)); return c; }
function wing(pts, th, mat, y) { const s = new T.Shape(); s.moveTo(pts[0][0], -pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], -p[1])); const geo = new T.ExtrudeGeometry(s, { depth: th * 0.4, bevelEnabled: true, bevelThickness: th * 0.3, bevelSize: Math.min(th * 0.9, 0.04), bevelSegments: 3 }); geo.translate(0, 0, -th * 0.2); geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, mat); m.position.y = y; return m; }
const sym = h => h.concat(h.map(p => [-p[0], p[1]]).reverse());

// ---------- Fahrerfigur aus dem Spiel ----------
// pose: 'sitz' (Beine nach vorn), 'liegend' (Motorrad, Oberkörper flach), 'stehend' (Brett, seitlich)
export function fahrer(o = {}) {
  const suit = toon(o.suit ?? 0x3b2a8f), helmM = toon(o.helm ?? 0xf3f0ff), trim = glowy(o.trim ?? 0xff2e9a, 0.35), glove = toon(o.glove ?? o.trim ?? 0xff2e9a), vis = neon(o.visor ?? 0x48e8ff);
  const d = new T.Group(), box = (w, h, dd, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, dd), m); b.position.set(x, y, z); return b; };
  const cyl = (r, m) => new T.Mesh(new T.CylinderGeometry(r, r, 1, 8), m);
  const legs = new T.Group(); d.add(legs);
  // Glied als Kasten zwischen zwei Punkten
  const seg = (w, dd, m, p, q) => { const b = new T.Mesh(new T.BoxGeometry(w, 1, dd), m), dv = q.clone().sub(p), len = dv.length(); b.position.copy(p).addScaledVector(dv, 0.5); b.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); b.scale.y = len; legs.add(b); return b; };
  const leg = (hip, knee, foot, bootRy = 0) => { seg(0.2, 0.2, suit, hip, knee); seg(0.18, 0.18, suit, knee, foot); const kb = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), suit); kb.position.copy(knee); legs.add(kb); const bt = box(0.22, 0.13, 0.34, M.dark, foot.x, foot.y - 0.02, foot.z - 0.08); bt.rotation.y = bootRy; legs.add(bt); };
  if (o.pose === 'stehend') { legs.add(box(0.5, 0.2, 0.34, suit, 0, 0.0, 0)); [-1, 1].forEach(s => leg(V(s * 0.15, -0.05, 0), V(s * 0.3, -0.5, -0.16), V(s * 0.4, -0.94, 0.02), s * 0.25)); }
  else if (o.pose === 'reiten') { legs.add(box(0.5, 0.2, 0.34, suit, 0, 0.04, 0)); [-1, 1].forEach(s => leg(V(s * 0.15, 0.02, -0.05), V(s * 0.22, -0.08, -0.5), V(s * 0.24, -0.5, -0.24))); }
  else if (o.pose === 'liegend') { legs.add(box(0.5, 0.2, 0.34, suit, 0, 0.04, 0)); [-1, 1].forEach(s => leg(V(s * 0.15, 0.0, 0.05), V(s * 0.22, -0.3, 0.42), V(s * 0.22, -0.32, 0.86))); }
  else { legs.add(box(0.5, 0.2, 0.34, suit, 0, 0.04, 0)); [-1, 1].forEach(s => { legs.add(box(0.2, 0.18, 0.62, suit, s * 0.14, 0.1, -0.3)); legs.add(box(0.2, 0.2, 0.3, M.dark, s * 0.14, 0.06, -0.66)); }); }
  const torso = new T.Group(); torso.position.set(0, 0.12, 0); d.add(torso);
  torso.add(box(0.54, 0.64, 0.3, suit, 0, 0.32, 0)); torso.add(box(0.5, 0.1, 0.32, trim, 0, 0.12, 0));
  const head = new T.Group(); head.position.set(0, 0.7, 0); torso.add(head);
  head.add(box(0.12, 0.1, 0.12, M.dark, 0, 0.02, 0)); const hb = new T.Mesh(new T.SphereGeometry(0.26, 18, 14), helmM); hb.position.set(0, 0.24, 0); hb.scale.set(1, 0.95, 1.08); head.add(hb);
  head.add(box(0.36, 0.15, 0.12, vis, 0, 0.25, -0.22)); head.add(box(0.07, 0.12, 0.34, trim, 0, 0.5, 0)); head.add(box(0.06, 0.16, 0.16, trim, -0.26, 0.22, 0.02)); head.add(box(0.06, 0.16, 0.16, trim, 0.26, 0.22, 0.02));
  const arms = [-1, 1].map(s => ({ s, up: cyl(0.075, suit), fo: cyl(0.065, suit), el: new T.Mesh(new T.SphereGeometry(0.085, 10, 8), suit), hand: new T.Mesh(new T.SphereGeometry(0.1, 12, 10), glove) }));
  arms.forEach(a => d.add(a.up, a.fo, a.el, a.hand));
  const link = (m, a, b) => { const dv = b.clone().sub(a), len = dv.length() || 1e-4; m.position.copy(a).addScaledVector(dv, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), dv.divideScalar(len)); m.scale.y = len; };
  return { g: d, torso, head, legs,
    // hands: Zielpunkte in Fahrer-Koordinaten; lean: Vorlage; look: Kopfdrehung
    update(hands, lean = 0, t = 0, look = 0, roll = 0) {
      torso.rotation.set(-lean, look * 0.3, roll); head.rotation.set(lean * 0.85, look, -roll * 0.5); torso.updateMatrix();
      arms.forEach((a, i) => { const hand = hands[i].clone(), sh = V(a.s * 0.3, 0.5, 0).applyMatrix4(torso.matrix); const dv = hand.clone().sub(sh); const L = 0.42; let dist = clamp(dv.length(), 0.05, 2 * L - 0.015); const dir = dv.normalize();
        if (dv.length() === 0) return; const hand2 = sh.clone().addScaledVector(dir, dist); const hgt = Math.sqrt(Math.max(0, L * L - (dist / 2) ** 2)); const pole = V(a.s * 0.6, -1, 0.35); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        const el = sh.clone().addScaledVector(dir, dist / 2).addScaledVector(pole, hgt); link(a.up, sh, el); link(a.fo, el, hand2); a.el.position.copy(el); a.hand.position.copy(hand2); }); } };
}

// Lackierung auf Profil-Seiten (wie teile.livery, aber als Toon-Material)
function toonLivery(base, box, draw) {
  const [z0, z1, y0, y1] = box, W = 512, H = Math.max(64, Math.round(512 * (y1 - y0) / (z1 - z0)));
  const t = tex(W, H, (x, w, h) => { x.fillStyle = '#' + new T.Color(base).getHexString(); x.fillRect(0, 0, w, h); const sx = w / (z1 - z0), sy = h / (y1 - y0); draw(x, (z, y) => [(z - z0) * sx, h - (y - y0) * sy], sx, w, h); });
  t.repeat.set(-1 / (z1 - z0), 1 / (y1 - y0)); t.offset.set(-z0 / (z1 - z0), -y0 / (y1 - y0)); return toon(0xffffff, { map: t });
}
const fuselage = (prof, base, draw) => lathe(prof, draw ? toon(0xffffff, { map: tex(512, 512, (x, w, h) => { x.fillStyle = '#' + new T.Color(base).getHexString(); x.fillRect(0, 0, w, h); draw(x, w, h); }) }) : toon(base), 48);

// Gemeinsame Hülle: Gruppe, Schwebe-Animation, Fahrer, Flammen, Kissen
function shell(rider, hover = 0.55) {
  const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = hover;
  const sh = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 })); sh.position.y = 0.03; root.add(sh);
  return { root, body, sh, fl: [], pads: [], hover, rider };
}
function finish(s, o) {
  ink(s.body);
  return { g: s.root, anim(t, dt, v = 0) {
    s.body.position.y = s.hover + Math.sin(t * 2.2) * 0.05; s.body.rotation.z = Math.sin(t * 1.3) * (o.roll ?? 0.03); s.body.rotation.x = Math.sin(t * 1.7) * 0.015;
    s.fl.forEach(f => f.scale.set(1, 1, 0.8 + Math.random() * 0.45));
    s.pads.forEach((p, i) => { const k = 0.8 + 0.2 * Math.sin(t * 9 + i * 1.7); p.s.material.opacity = 0.45 * k; p.cone.material.opacity = 0.12 + 0.06 * k; });
    if (o.anim) o.anim(t, dt);
    if (s.drv) s.drv.update(o.hands(t), o.lean ?? 0, t, o.look ? o.look(t) : 0, o.roll2 ? o.roll2(t) : 0);
  } };
}


// Leuchtring statt Rad (senkrecht), mit Lichtspeichen und Schwebekissen darunter
function ringWheel(s, z, r, c) {
  const b = s.body; put(b, new T.Mesh(new T.TorusGeometry(r, r * 0.13, 12, 44), neon(c)), 0, 0, z, 0, Math.PI / 2, 0);
  put(b, new T.Mesh(new T.TorusGeometry(r * 0.8, r * 0.06, 8, 40), toon(0x2a2640)), 0, 0, z, 0, Math.PI / 2, 0);
  put(b, new T.Mesh(new T.CylinderGeometry(r * 0.18, r * 0.18, 0.16, 18).rotateZ(Math.PI / 2), toon(0xd8dce4)), 0, 0, z);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = new T.Mesh(new T.BoxGeometry(0.02, r * 0.62, 0.025), neon(c)); m.position.set(0, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48); m.rotation.x = -a; b.add(m); }
  put(b, sprite(c, r * 4.5, 0.35), 0, 0, z); pad(s, 0, -r - 0.04, z, 0.1, c);
}
function headlampToon(r) { const g = new T.Group(); g.add(lathe([[0.0, r * 0.6], [-r * 0.6, r], [-r * 0.85, r * 0.95]], toon(0xd8dce4))); put(g, new T.Mesh(new T.CircleGeometry(r * 0.8, 20), neon(0xfff4d0)), 0, 0, -r * 0.86, 0, Math.PI, 0); put(g, sprite(0xfff4d0, r * 9, 0.5), 0, 0, -r); return g; }
// Brett mit hochgezogenen Enden, Griffband und bunter Unterseite; Fahrer steht quer
function skate(s, o) {
  const b = s.body, L = o.len, hl = L / 2, deckM = toon(o.col);
  b.add(profile([[-hl, 0.14], [-hl + 0.12, 0.03], [-hl + 0.28, 0.0], [hl - 0.28, 0.0], [hl - 0.12, 0.03], [hl, 0.14], [hl - 0.02, 0.17], [hl - 0.14, 0.07], [hl - 0.28, 0.045], [-hl + 0.28, 0.045], [-hl + 0.14, 0.07], [-hl + 0.02, 0.17]], 0.36, [deckM, deckM], { bevel: 0.03 }));
  const grip = new T.Mesh(new T.PlaneGeometry(0.34, L - 0.56), toon(0xffffff, { map: tex(64, 256, (x, w, h) => { x.fillStyle = '#1a1826'; x.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } x.fillStyle = '#' + new T.Color(o.glow).getHexString(); x.fillRect(w * 0.44, 0, w * 0.12, h); }) })); grip.userData.noInk = true; put(b, grip, 0, 0.069, 0, -Math.PI / 2);
  const under = new T.Mesh(new T.PlaneGeometry(0.34, L - 0.5), toon(0xffffff, { map: tex(64, 256, (x, w, h) => { o.under.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h / o.under.length, w, h / o.under.length); }); x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '900 40px system-ui'; x.save(); x.translate(w / 2, h / 2); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.fillText('WATT', 0, 14); x.restore(); }) })); under.userData.noInk = true; put(b, under, 0, -0.005, 0, Math.PI / 2);
  for (const sx of [-1, 1]) put(b, new T.Mesh(new T.BoxGeometry(0.014, 0.02, L - 0.5), neon(o.glow)), sx * 0.19, 0.03, 0);
  if (o.pads !== false) for (const z of [-hl + 0.42, hl - 0.42]) { put(b, boxR(0.3, 0.06, 0.14, toon(0x3a3458), 0.02), 0, -0.04, z); for (const sx of [-1, 1]) pad(s, sx * 0.12, -0.1, z, 0.08, o.glow); }
  put(b, sprite(o.glow, 2.2, 0.35), 0, -0.12, 0); s.sh.scale.set(1.1, 1, L * 1.2);
}
function rider(s, suit, trim, helm, crouch = 0) {
  s.drv = fahrer({ pose: 'stehend', suit, trim, helm }); s.drv.g.position.set(0, 1.07 - crouch, 0.02); s.drv.g.rotation.y = Math.PI / 2; s.drv.legs.scale.y = 1 - crouch * 0.4; s.body.add(s.drv.g);
  return finish(s, { hands: (t) => [V(-0.78, 0.38 + Math.sin(t * 2) * 0.12, 0.08), V(0.78, 0.4 - Math.sin(t * 2) * 0.12, -0.02)], lean: 0.18 + crouch, look: () => -Math.PI / 2 * 0.85, roll2: t => Math.sin(t * 2) * 0.08, roll: 0.07 });
}

// ---------- Die Fahrzeuge ----------
export const AUSWAHL = [
  { nr: 42, name: 'Retro-Rakete', d: 'Silberne Rakete mit roter Spitze, Bullaugen und drei roten Flossen; an den Flossenspitzen sitzen jetzt Schwebekissen statt Räder. Fahrer unter der Glaskuppel, Glutdüse hinten.', build() {
    const s = shell(true, 0.75), b = s.body, red = toon(0xe3192b), sil = 0xd8dce4;
    b.add(fuselage([[-1.3, 0.0], [-1.1, 0.16], [-0.7, 0.34], [0.0, 0.42], [0.7, 0.38], [1.0, 0.3], [1.05, 0.26]], sil, (x, w, h) => { x.fillStyle = '#e3192b'; x.fillRect(0, 0, w, h * 0.2); x.fillStyle = '#07030f'; x.fillRect(0, h * 0.2, w, h * 0.02); x.fillStyle = '#e3192b'; x.fillRect(w * 0.47, h * 0.22, w * 0.06, h * 0.7); }));
    for (const sx of [-1, 1]) { put(b, new T.Mesh(new T.TorusGeometry(0.09, 0.025, 10, 24), toon(0xf3f0ff)), sx * 0.41, 0.05, 0.25, 0, Math.PI / 2, 0); put(b, new T.Mesh(new T.CircleGeometry(0.075, 20), neon(0x8fe9ff)), sx * 0.418, 0.05, 0.25, 0, sx * Math.PI / 2, 0); }
    for (const a of [-0.55, 0.55, Math.PI]) { const f = new T.Group(); f.rotation.z = a + Math.PI; f.add(profile([[0.2, 0.3], [0.72, 0.62], [1.05, 0.66], [0.95, 0.3]], 0.06, [red, red], { bevel: 0.025 })); b.add(f);
      const p = new T.Vector3(0, 0.66, 0.95).applyAxisAngle(V(0, 0, 1), a + Math.PI); if (p.y < 0) pad(s, p.x, p.y, p.z, 0.16, 0x48e8ff); }
    pad(s, 0, -0.38, -0.75, 0.14, 0x48e8ff);
    canopy(b, 0.25, -0.42, 0.5, 0.3, 0.42, toon(0xf3f0ff));
    s.drv = fahrer({ pose: 'sitz', suit: 0x3b2a8f, trim: 0xe3192b, helm: 0xf3f0ff }); s.drv.g.position.set(0, -0.22, -0.32); s.drv.g.scale.setScalar(0.62); b.add(s.drv.g);
    put(b, rod(V(0, -0.02, -0.75), V(0, 0.2, -0.82), 0.02, M.dark), 0, 0, 0);
    nozzle(b, 0, 0, 1.06, 0.22, 0.2, 0xff8a2a, s.fl); s.sh.scale.set(2.4, 1, 3.2);
    return finish(s, { hands: () => [V(-0.1, 0.33, -0.7), V(0.1, 0.33, -0.7)], lean: 0.05, look: t => Math.sin(t * 0.6) * 0.3 }); } },
  { nr: 45, name: 'Ente', d: 'Entenflügel vorn, Deltaflügel hinten und zwei schräge Leitwerke in Weiß und Türkis; unter den Flügeln drei Schwebekissen, zwei Düsen. Fahrer in der Kanzel.', build() {
    const s = shell(true, 0.8), b = s.body, wh = toon(0xf3f0ff), tq = toon(0x12c9b5);
    const f = fuselage([[-1.55, 0.0], [-1.2, 0.15], [-0.4, 0.3], [0.6, 0.3], [1.2, 0.26]], 0xf3f0ff, (x, w, h) => { x.fillStyle = '#12c9b5'; x.fillRect(0, h * 0.12, w, h * 0.03); for (let i = 0; i < 6; i++) x.fillRect(w * 0.4, h * (0.3 + i * 0.07), w * 0.2, h * 0.025); x.fillStyle = '#ff2e9a'; x.fillRect(0, h * 0.7, w, h * 0.02); }); f.scale.y = 0.85; b.add(f);
    b.add(wing(sym([[0.2, -0.1], [1.3, 0.85], [1.3, 1.0], [0.2, 1.05]]), 0.06, wh, -0.08)); b.add(wing(sym([[0.2, -1.0], [0.62, -0.72], [0.62, -0.62], [0.2, -0.62]]), 0.04, tq, 0.04));
    for (const sx of [-1, 1]) { const fin = profile([[0.6, 0.15], [0.95, 0.75], [1.12, 0.75], [1.18, 0.15]], 0.05, [tq, tq], { bevel: 0.02, sharp: true }); fin.position.x = sx * 0.26; fin.rotation.z = -sx * 0.28; b.add(fin); nozzle(b, sx * 0.13, 0, 1.2, 0.12, 0.2, 0xff8a2a, s.fl); put(b, new T.Mesh(new T.BoxGeometry(0.05, 0.03, 1.2), neon(0xff2e9a)), sx * 0.7, -0.05, 0.4, 0, -sx * 0.78, 0); }
    pad(s, 0, -0.3, -0.9, 0.14, 0x48e8ff); pad(s, -0.75, -0.12, 0.6, 0.17, 0x48e8ff); pad(s, 0.75, -0.12, 0.6, 0.17, 0x48e8ff);
    canopy(b, 0.16, -0.5, 0.55, 0.24, 0.4, toon(0x12c9b5));
    s.drv = fahrer({ pose: 'sitz', suit: 0x12c9b5, trim: 0xff2e9a, helm: 0xf3f0ff }); s.drv.g.position.set(0, -0.22, -0.38); s.drv.g.scale.setScalar(0.55); b.add(s.drv.g);
    s.sh.scale.set(3.2, 1, 3.4); return finish(s, { hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)], lean: 0.08, look: t => Math.sin(t * 0.7) * 0.25 }); } },
  // ---------- Neu (Kevin, 08.12.2026: „vom rest bin ich enttäuscht. mach die nochmal neu“): je drei Vorschläge statt 47, 37 und 24 ----------
  { nr: '47 A', name: 'Sky-Kurier', d: 'Kugeliger Kurierjet in Sonnengelb mit marineblauem Bauch, großer Glaskuppel, Triebwerksgondeln unter geraden Flügeln, T-Leitwerk und leuchtenden Winglets.', build() {
    const s = shell(true, 0.85), b = s.body, ye = toon(0xffc21f), nv = toon(0x1e2a6a);
    b.add(fuselage([[-1.4, 0.0], [-1.25, 0.24], [-0.8, 0.44], [0.0, 0.5], [0.8, 0.44], [1.3, 0.24], [1.45, 0.08]], 0xffc21f, (x, w, h) => { x.fillStyle = '#1e2a6a'; x.fillRect(0, 0, w * 0.2, h); x.fillRect(w * 0.8, 0, w * 0.2, h); x.fillStyle = '#f3f0ff'; x.fillRect(w * 0.2, 0, w * 0.025, h); x.fillRect(w * 0.775, 0, w * 0.025, h); x.fillStyle = '#1e2a6a'; for (const u of [0.32, 0.68]) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w * u, h * (0.42 + i * 0.08), 9, 0, TAU); x.fill(); } }));
    b.add(wing(sym([[0.3, -0.15], [1.65, 0.0], [1.65, 0.38], [0.3, 0.45]]), 0.08, ye, -0.12));
    for (const sx of [-1, 1]) { put(b, lathe([[-0.45, 0.13], [-0.35, 0.17], [0.3, 0.16], [0.42, 0.12]], nv), sx * 0.95, -0.28, 0.05); put(b, new T.Mesh(new T.CircleGeometry(0.12, 20), toon(0x2a2640)), sx * 0.95, -0.28, -0.46, 0, Math.PI, 0); nozzle(b, sx * 0.95, -0.28, 0.43, 0.11, 0.1, 0xff8a2a, s.fl);
      b.add(rod(V(sx * 0.95, -0.15, 0.0), V(sx * 0.95, -0.1, 0.1), 0.05, nv)); put(b, boxR(0.05, 0.36, 0.32, neon(0x48e8ff), 0.02), sx * 1.66, 0.04, 0.2); pad(s, sx * 0.95, -0.48, 0.05, 0.13, 0x48e8ff); }
    b.add(profile([[0.9, 0.3], [1.25, 1.05], [1.48, 1.05], [1.45, 0.25]], 0.08, [nv, nv], { bevel: 0.03, sharp: true })); b.add(wing(sym([[0.0, 1.05], [0.75, 1.2], [0.75, 1.4], [0.0, 1.42]]), 0.05, ye, 1.02));
    pad(s, 0, -0.42, -0.95, 0.13, 0x48e8ff);
    canopy(b, 0.22, -0.62, 0.62, 0.36, 0.44, nv);
    s.drv = fahrer({ pose: 'sitz', suit: 0x1e2a6a, trim: 0xffc21f, helm: 0xffc21f }); s.drv.g.position.set(0, -0.18, -0.5); s.drv.g.scale.setScalar(0.62); b.add(s.drv.g);
    s.sh.scale.set(3.6, 1, 3.2); return finish(s, { hands: () => [V(-0.12, 0.32, -0.62), V(0.12, 0.32, -0.62)], lean: 0.05, look: t => Math.sin(t * 0.6) * 0.35 }); } },
  { nr: '47 B', name: 'Möwe', d: 'Weiß-oranger Flitzer mit Möwenflügeln (erst hoch, dann runter), Schwebekissen an den Flügelspitzen, Triebwerk oben auf dem V-Leitwerk, Fahrer unter einer langen Kanzel.', build() {
    const s = shell(true, 0.8), b = s.body, wh = toon(0xf3f0ff), or = toon(0xff7a1f);
    b.add(fuselage([[-1.55, 0.0], [-1.3, 0.2], [-0.6, 0.36], [0.4, 0.36], [1.1, 0.24], [1.3, 0.12]], 0xf3f0ff, (x, w, h) => { x.fillStyle = '#ff7a1f'; x.fillRect(w * 0.38, 0, w * 0.24, h); x.fillStyle = '#2a2640'; x.fillRect(0, h * 0.86, w, h * 0.02); }));
    for (const sx of [-1, 1]) { const inner = wing([[0, -0.2], [0.85, -0.05], [0.85, 0.35], [0, 0.5]], 0.07, wh, 0); inner.rotation.z = sx * 0.32; inner.scale.x = sx; inner.position.set(sx * 0.2, -0.02, 0); b.add(inner);
      const outer = wing([[0, -0.05], [0.8, 0.12], [0.8, 0.32], [0, 0.35]], 0.06, or, 0); outer.rotation.z = -sx * 0.32; outer.scale.x = sx; outer.position.set(sx * 0.98, 0.25, 0); b.add(outer);
      pad(s, sx * 1.75, -0.08, 0.2, 0.15, 0xff9a3a); const vt = profile([[0.75, 0.2], [1.05, 0.72], [1.22, 0.72], [1.28, 0.15]], 0.05, [or, or], { bevel: 0.02, sharp: true }); vt.rotation.z = -sx * 0.6; vt.position.x = sx * 0.05; b.add(vt); }
    put(b, lathe([[-0.4, 0.15], [-0.3, 0.18], [0.3, 0.16], [0.42, 0.12]], wh), 0, 0.56, 0.75); nozzle(b, 0, 0.56, 1.17, 0.12, 0.1, 0xff8a2a, s.fl); b.add(rod(V(0, 0.3, 0.7), V(0, 0.42, 0.75), 0.06, wh));
    pad(s, 0, -0.32, -1.0, 0.13, 0xff9a3a); pad(s, 0, -0.34, 0.55, 0.13, 0xff9a3a);
    canopy(b, 0.16, -0.55, 0.75, 0.25, 0.4, or);
    s.drv = fahrer({ pose: 'sitz', suit: 0xff7a1f, trim: 0x48e8ff, helm: 0xf3f0ff }); s.drv.g.position.set(0, -0.2, -0.45); s.drv.g.scale.setScalar(0.56); b.add(s.drv.g);
    s.sh.scale.set(3.8, 1, 3.2); return finish(s, { hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)], lean: 0.06, look: t => Math.sin(t * 0.7) * 0.3 }); } },
  { nr: '47 C', name: 'Disco-Jet', d: 'Perlrosa Partyjet mit umlaufendem Lichtband, Sternen auf zwei Leitwerken, Pfeilflügeln mit Neonkanten und einem großen Ringtriebwerk am Heck. Kanzel in Magenta getönt.', build() {
    const s = shell(true, 0.8), b = s.body, pk = toon(0xff8ac8), wh = toon(0xf3f0ff), lights = [];
    b.add(fuselage([[-1.5, 0.0], [-1.2, 0.2], [-0.5, 0.36], [0.5, 0.38], [1.1, 0.3], [1.3, 0.22]], 0xff8ac8, (x, w, h) => { x.fillStyle = '#f3f0ff'; x.fillRect(0, h * 0.5, w, h * 0.06); x.fillStyle = '#7a2a8a'; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc((i + 0.5) * w / 24, h * 0.53, 5, 0, TAU); x.fill(); } }));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, m = put(b, new T.Mesh(new T.SphereGeometry(0.035, 8, 6), neon([0xff2e9a, 0x48e8ff, 0xffd21f, 0x46d36b][i % 4])), Math.sin(a) * 0.385, Math.cos(a) * 0.385, 0.2); lights.push(m); }
    b.add(wing(sym([[0.25, -0.35], [1.4, 0.55], [1.4, 0.75], [0.25, 0.7]]), 0.06, wh, -0.1)); for (const sx of [-1, 1]) put(b, new T.Mesh(new T.BoxGeometry(0.04, 0.04, 1.45), neon(0xff2e9a)), sx * 0.82, -0.08, 0.1, 0, -sx * 0.78, 0);
    const star = tex(64, 64, (x) => { x.fillStyle = '#ffd21f'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i / 10 * TAU - Math.PI / 2; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); });
    for (const sx of [-1, 1]) { const fin = profile([[0.6, 0.25], [0.95, 0.9], [1.12, 0.9], [1.18, 0.2]], 0.05, [pk, pk], { bevel: 0.02, sharp: true }); fin.position.x = sx * 0.3; fin.rotation.z = -sx * 0.25; b.add(fin); decal(b, star, 0.26, 0.26, sx * (0.3 + 0.12) + sx * 0.04, 0.6, 0.92, sx * Math.PI / 2); }
    put(b, new T.Mesh(new T.TorusGeometry(0.34, 0.07, 12, 36), wh), 0, 0, 1.28); put(b, new T.Mesh(new T.TorusGeometry(0.27, 0.03, 8, 36), neon(0x48e8ff)), 0, 0, 1.33); nozzle(b, 0, 0, 1.32, 0.24, 0.1, 0xff4fb8, s.fl);
    pad(s, 0, -0.34, -0.95, 0.13, 0xff4fb8); pad(s, -0.7, -0.2, 0.45, 0.16, 0xff4fb8); pad(s, 0.7, -0.2, 0.45, 0.16, 0xff4fb8);
    const can = canopy(b, 0.2, -0.5, 0.6, 0.27, 0.4, wh); can.material.color.set(0xff6ad8);
    s.drv = fahrer({ pose: 'sitz', suit: 0x7a2a8a, trim: 0x48e8ff, helm: 0xff8ac8 }); s.drv.g.position.set(0, -0.18, -0.38); s.drv.g.scale.setScalar(0.56); b.add(s.drv.g);
    s.sh.scale.set(3.2, 1, 3.4); return finish(s, { hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)], lean: 0.05, look: t => Math.sin(t * 0.8) * 0.3, anim: (t) => lights.forEach((m, i) => m.visible = Math.sin(t * 8 + i) > -0.3) }); } },

  { nr: '37 A', name: 'Neon-Sprinter', d: 'Rennmaschine in Weiß und Rot mit Vollverkleidung, getönter Scheibe und Startnummer 37; statt Rädern zwei senkrechte Leuchtringe mit Speichen aus Licht. Fahrer sitzt sportlich geduckt.', build() {
    const s = shell(true, 0.42), b = s.body, wh = toon(0xf3f0ff), rd = toon(0xe3192b);
    b.add(profile([[-1.05, 0.28], [-0.95, 0.5], [-0.7, 0.72], [-0.45, 0.78], [-0.25, 0.6], [0.0, 0.5], [0.25, 0.32], [0.1, 0.08], [-0.5, 0.06], [-0.85, 0.12]], 0.5, [toonLivery(0xf3f0ff, [-1.1, 0.3, 0.0, 0.9], (x, P, sc, w, h) => { const a = P(-1.1, 0.42), c = P(0.3, 0.3); x.fillStyle = '#e3192b'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(c[0], c[1]); x.lineTo(c[0], c[1] + 0.12 * sc); x.lineTo(a[0], a[1] + 0.12 * sc); x.fill(); }), wh], { bevel: 0.16 }));
    b.add(profile([[-0.2, 0.58], [-0.1, 0.72], [0.15, 0.74], [0.3, 0.62], [0.2, 0.5]], 0.36, [rd, rd], { bevel: 0.1 }));
    b.add(profile([[0.3, 0.56], [0.32, 0.66], [0.62, 0.66], [0.66, 0.56]], 0.28, [toon(0x1a1826), toon(0x1a1826)], { bevel: 0.07 }));
    b.add(profile([[0.6, 0.5], [0.62, 0.66], [0.95, 0.84], [1.05, 0.78], [0.9, 0.5]], 0.3, [rd, rd], { bevel: 0.08 }));
    b.add(profile([[-0.72, 0.74], [-0.62, 0.92], [-0.44, 0.9], [-0.48, 0.76]], 0.34, [glass(0x223344), glass(0x223344)], { bevel: 0.02 }));
    const n37 = tex(128, 96, (x, w, h) => { x.fillStyle = '#f3f0ff'; x.beginPath(); x.ellipse(64, 48, 58, 42, 0, 0, TAU); x.fill(); x.fillStyle = '#e3192b'; x.font = '900 60px system-ui'; x.textAlign = 'center'; x.fillText('37', 64, 70); });
    for (const sx of [-1, 1]) decal(b, n37, 0.3, 0.22, sx * 0.3, 0.4, -0.45, sx * Math.PI / 2);
    for (const z of [-0.95, 0.85]) ringWheel(s, z, 0.36, 0x48e8ff);
    for (const sx of [-1, 1]) { b.add(rod(V(sx * 0.1, 0.0, -0.95), V(sx * 0.12, 0.6, -0.62), 0.03, toon(0xd8dce4))); b.add(pipe([V(sx * 0.12, 0.2, 0.0), V(sx * 0.14, 0.05, 0.5), V(sx * 0.1, 0.0, 0.85)], 0.035, toon(0x2a2640), 12)); b.add(rod(V(sx * 0.12, 0.62, -0.6), V(sx * 0.3, 0.6, -0.5), 0.02, toon(0x2a2640))); }
    put(b, boxR(0.12, 0.05, 0.04, neon(0xe8f4ff), 0.015), 0, 0.55, -1.08); put(b, sprite(0xe8f4ff, 1.2, 0.6), 0, 0.55, -1.15); put(b, boxR(0.16, 0.04, 0.03, neon(0xff2a4a), 0.012), 0, 0.78, 1.05);
    s.drv = fahrer({ pose: 'reiten', suit: 0xe3192b, trim: 0xf3f0ff, helm: 0xf3f0ff, visor: 0x2a2640 }); s.drv.g.position.set(0, 0.74, 0.42); s.drv.g.scale.setScalar(0.85); b.add(s.drv.g);
    s.sh.scale.set(1.3, 1, 2.8); return finish(s, { hands: () => [V(-0.35, -0.16, -1.1), V(0.35, -0.16, -1.1)], lean: 0.85, roll: 0.04 }); } },
  { nr: '37 B', name: 'Scheibengleiter', d: 'Schlankes Schwebemotorrad in Türkis und Weiß: vorn und hinten liegen flache Leuchtscheiben waagerecht unter Gabel und Schwinge, darüber Tank, Sitzbank und Lenker zum Festhalten.', build() {
    const s = shell(true, 0.5), b = s.body, tq = toon(0x12c9b5), wh = toon(0xf3f0ff);
    b.add(profile([[-0.75, 0.42], [-0.6, 0.66], [-0.2, 0.72], [0.05, 0.62], [0.05, 0.4], [-0.4, 0.3]], 0.42, [tq, tq], { bevel: 0.14 }));
    b.add(profile([[0.0, 0.52], [0.05, 0.62], [0.6, 0.62], [0.95, 0.72], [1.0, 0.62], [0.7, 0.5]], 0.32, [wh, wh], { bevel: 0.08 }));
    b.add(profile([[-0.3, 0.2], [0.3, 0.18], [0.5, 0.36], [-0.2, 0.42]], 0.34, [toon(0x2a2640), toon(0x2a2640)], { bevel: 0.06 }));
    for (let i = 0; i < 4; i++) put(b, boxR(0.38, 0.02, 0.36, toon(0x5a5e6a), 0.006), 0, 0.22 + i * 0.05, 0.1);
    const disc = (z, y, r) => { put(b, new T.Mesh(new T.CylinderGeometry(r, r * 1.05, 0.1, 40), toon(0xf3f0ff)), 0, y, z); put(b, new T.Mesh(new T.TorusGeometry(r * 1.02, 0.035, 8, 48), neon(0x48e8ff)), 0, y - 0.03, z, Math.PI / 2); pad(s, 0, y - 0.08, z, r * 0.5, 0x48e8ff); put(b, sprite(0x48e8ff, r * 4, 0.35), 0, y - 0.06, z); };
    disc(-1.0, -0.05, 0.36); disc(0.95, -0.05, 0.4);
    for (const sx of [-1, 1]) { b.add(rod(V(sx * 0.1, 0.0, -1.0), V(sx * 0.1, 0.75, -0.7), 0.028, toon(0xd8dce4))); b.add(pipe([V(sx * 0.12, 0.3, 0.2), V(sx * 0.14, 0.12, 0.6), V(sx * 0.1, 0.0, 0.95)], 0.03, tq, 12)); }
    b.add(pipe([V(-0.42, 0.86, -0.6), V(-0.2, 0.82, -0.7), V(0.2, 0.82, -0.7), V(0.42, 0.86, -0.6)], 0.022, toon(0x2a2640), 20));
    put(b, headlampToon(0.09), 0, 0.62, -0.88); put(b, boxR(0.14, 0.04, 0.03, neon(0xff2a4a), 0.012), 0, 0.68, 1.02);
    s.drv = fahrer({ pose: 'reiten', suit: 0x2a2640, trim: 0x12c9b5, helm: 0x12c9b5 }); s.drv.g.position.set(0, 0.76, 0.35); s.drv.g.scale.setScalar(0.85); b.add(s.drv.g);
    s.sh.scale.set(1.4, 1, 3.0); return finish(s, { hands: () => [V(-0.5, 0.08, -1.12), V(0.5, 0.08, -1.12)], lean: 0.55, roll: 0.04 }); } },
  { nr: '37 C', name: 'Turbo-Chopper', d: 'Schwebe-Chopper in Candy-Violett mit Flammen auf dem Tropfentank, langer Chrom-Gabel bis zum vorderen Leuchtring, Hochlenker, Sissybar und zwei Chromrohren, aus denen Flammen schlagen.', build() {
    const s = shell(true, 0.48), b = s.body, pu = toon(0x8a2ab8), ch = toon(0xd8dce4);
    b.add(profile([[-0.55, 0.52], [-0.45, 0.68], [-0.15, 0.72], [0.08, 0.62], [0.05, 0.5], [-0.3, 0.46]], 0.34, [toonLivery(0x8a2ab8, [-0.6, 0.1, 0.4, 0.8], (x, P, sc, w, h) => { x.fillStyle = '#ff8a1f'; for (let i = 0; i < 4; i++) { const [a, c] = P(-0.55 + i * 0.03, 0.6); x.beginPath(); x.moveTo(a, c); x.bezierCurveTo(a + 40, c - 30 - i * 6, a + 90, c + 10, a + 150 + i * 10, c - 10); x.bezierCurveTo(a + 90, c + 26, a + 40, c + 16, a, c + 14); x.fill(); } }), pu], { bevel: 0.12 }));
    b.add(profile([[0.05, 0.4], [0.1, 0.5], [0.4, 0.48], [0.55, 0.56], [0.6, 0.48], [0.3, 0.38]], 0.32, [toon(0x1a1218), toon(0x1a1218)], { bevel: 0.08 }));
    b.add(profile([[-0.4, 0.1], [0.3, 0.1], [0.35, 0.4], [-0.35, 0.44]], 0.3, [ch, ch], { bevel: 0.06 }));
    for (const [a, z] of [[-0.45, -0.18], [0.45, 0.1]]) { const c = new T.Group(); c.position.set(0, 0.42, z); c.rotation.x = a; for (let i = 0; i < 6; i++) put(c, new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.025, 20), ch), 0, i * 0.045, 0); put(c, boxR(0.18, 0.06, 0.18, ch, 0.02), 0, 0.3, 0); b.add(c); }
    ringWheel(s, -1.3, 0.34, 0xff4fd8); ringWheel(s, 0.85, 0.38, 0xff4fd8);
    for (const sx of [-1, 1]) { b.add(rod(V(sx * 0.1, 0.0, -1.3), V(sx * 0.09, 0.8, -0.62), 0.025, ch)); b.add(pipe([V(sx * 0.12, 0.3, 0.1), V(sx * 0.14, 0.05, 0.5), V(sx * 0.1, 0.0, 0.85)], 0.03, pu, 12));
      b.add(pipe([V(sx * 0.12, 0.35, -0.2), V(sx * 0.2, 0.2, 0.2), V(sx * 0.22, 0.28, 0.9)], 0.035, ch, 20)); nozzle(b, sx * 0.22, 0.3, 1.05, 0.05, 0.15, 0xff8a2a, s.fl); }
    b.add(pipe([V(-0.42, 0.95, -0.42), V(-0.34, 1.32, -0.55), V(-0.12, 0.9, -0.62), V(0.12, 0.9, -0.62), V(0.34, 1.32, -0.55), V(0.42, 0.95, -0.42)], 0.02, ch, 40));
    b.add(pipe([V(-0.15, 0.5, 0.55), V(-0.14, 1.15, 0.6), V(0, 1.22, 0.6), V(0.14, 1.15, 0.6), V(0.15, 0.5, 0.55)], 0.02, ch, 30)); put(b, headlampToon(0.1), 0, 0.7, -0.78);
    s.drv = fahrer({ pose: 'reiten', suit: 0x1a1218, trim: 0xff8a1f, helm: 0x8a2ab8 }); s.drv.g.position.set(0, 0.6, 0.28); s.drv.g.scale.setScalar(0.85); b.add(s.drv.g);
    s.sh.scale.set(1.4, 1, 3.2); return finish(s, { hands: () => [V(-0.5, 0.42, -0.78), V(0.5, 0.42, -0.78)], lean: -0.08, look: t => Math.sin(t * 0.6) * 0.25 }); } },

  { nr: '24 A', name: 'Hoverdeck', d: 'Langes Brett mit hochgezogenen Enden, Griffband mit Neonstreifen, bunte Unterseite, vier Leuchtkissen statt Achsen und zwei kleine Düsen am Heck. Fahrer steht quer, Knie gebeugt, Arme zum Ausbalancieren.', build() {
    const s = shell(true, 0.38), b = s.body; skate(s, { len: 1.7, col: 0xff2e9a, glow: 0xff2e9a, under: ['#ff2e9a', '#ffd21f', '#48e8ff'] });
    for (const sx of [-1, 1]) { put(b, lathe([[-0.18, 0.05], [0.0, 0.07], [0.08, 0.06]], toon(0x3a3458)), sx * 0.1, -0.02, 0.86); nozzle(b, sx * 0.1, -0.02, 0.94, 0.05, 0.05, 0xff8a2a, s.fl); }
    return rider(s, 0x3b2a8f, 0x48e8ff, 0xff2e9a); } },
  { nr: '24 B', name: 'Surfgleiter', d: 'Ein schwebendes Surfbrett: spitze Nase, Finne hinten, Wellenmuster in Türkis und Weiß; darunter ein langes Leuchtkissen wie eine Welle aus Licht. Fahrer in Surfer-Haltung.', build() {
    const s = shell(true, 0.42), b = s.body, wh = toon(0xf3f0ff);
    const sh = new T.Shape(); sh.moveTo(0, -1.0); sh.bezierCurveTo(0.28, -0.6, 0.32, 0.3, 0.2, 0.85); sh.lineTo(-0.2, 0.85); sh.bezierCurveTo(-0.32, 0.3, -0.28, -0.6, 0, -1.0);
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 }); geo.rotateX(Math.PI / 2);
    const wave = tex(256, 256, (x, w, h) => { x.fillStyle = '#f3f0ff'; x.fillRect(0, 0, w, h); x.fillStyle = '#12c9b5'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, h * (0.2 + i * 0.16)); for (let k = 0; k <= 8; k++) x.quadraticCurveTo(k * w / 8 - w / 16, h * (0.2 + i * 0.16) - 14, k * w / 8, h * (0.2 + i * 0.16)); x.lineTo(w, h * (0.26 + i * 0.16)); x.lineTo(0, h * (0.26 + i * 0.16)); x.fill(); } }); wave.wrapS = wave.wrapT = T.RepeatWrapping; wave.repeat.set(1.5, 1.5);
    const board = new T.Mesh(geo, toon(0xffffff, { map: wave })); board.position.y = 0.06; b.add(board);
    b.add(profile([[0.55, 0.0], [0.62, -0.2], [0.78, -0.22], [0.8, 0.0]], 0.03, [toon(0x12c9b5), toon(0x12c9b5)], { bevel: 0.01 }));
    const glowWave = new T.Mesh(new T.SphereGeometry(1, 24, 12), basic(0x48e8ff, { transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, fog: false })); glowWave.scale.set(0.22, 0.05, 0.8); glowWave.position.y = -0.04; b.add(glowWave);
    for (const z of [-0.5, 0.0, 0.5]) pad(s, 0, -0.03, z, 0.09, 0x48e8ff);
    return rider(s, 0x12c9b5, 0xffd21f, 0xf3f0ff, 0.0); } },
  { nr: '24 C', name: 'Jetboard', d: 'Kurzes Carbon-Brett mit zwei seitlichen Turbinen an Auslegern, orangefarbene Kanten, Leuchtkissen unter den Turbinen. Fahrer steht tief in den Knien wie beim Snowboarden.', build() {
    const s = shell(true, 0.45), b = s.body; skate(s, { len: 1.35, col: 0x2a2a30, glow: 0xff7a1f, under: ['#ff7a1f', '#2a2a30'], pads: false });
    for (const sx of [-1, 1]) { b.add(rod(V(sx * 0.16, 0.0, 0.0), V(sx * 0.38, -0.02, 0.0), 0.03, toon(0x3a3458))); put(b, lathe([[-0.3, 0.09], [-0.2, 0.12], [0.2, 0.12], [0.28, 0.08]], toon(0xff7a1f)), sx * 0.45, -0.03, 0.0); put(b, new T.Mesh(new T.CircleGeometry(0.09, 18), toon(0x2a2640)), sx * 0.45, -0.03, -0.31, 0, Math.PI, 0); nozzle(b, sx * 0.45, -0.03, 0.28, 0.08, 0.06, 0xff8a2a, s.fl); pad(s, sx * 0.45, -0.16, 0.0, 0.1, 0xff7a1f); }
    return rider(s, 0x2a2a30, 0xff7a1f, 0xff7a1f, 0.1); } }

];

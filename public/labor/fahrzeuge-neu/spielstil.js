// Kevins Auswahl aus den 50 Varianten (08.12.2026: „rakete 42 und die flugzeuge 45 und 47 nett … motorrädern 37, die 24 (aber die bitte als skateboard hovern) …
// das jetzt in den bisherigen spielstil anpassen und alle hovern“, „auf den fahrzeugen müssen die avatare schon sitzen“).
// Spielstil wie in party/: Toon-Material mit Stufenschattierung, schwarze Tusche-Kontur, Leuchtfarben; alle schweben auf Leuchtkissen.
// Die Fahrerfigur ist die aus dem Spiel (party/rig.js): Anzug, Helm mit Leuchtvisier, Zierstreifen, Arme zu den Griffen.
import { toon, glowy, M, glowTex, shadowTex } from '../party/vehicles.js';
import { profile, lathe, pipe, rod, boxR, canvasTex } from './teile.js';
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
  if (o.pose === 'stehend') { [-1, 1].forEach(s => { const l1 = box(0.2, 0.52, 0.2, suit, s * 0.2, -0.3, 0); l1.rotation.z = -s * 0.12; legs.add(l1); legs.add(box(0.19, 0.5, 0.19, suit, s * 0.27, -0.76, 0)); legs.add(box(0.22, 0.12, 0.34, M.dark, s * 0.28, -1.02, -0.05)); }); }
  else if (o.pose === 'liegend') { legs.add(box(0.5, 0.2, 0.34, suit, 0, 0.04, 0)); [-1, 1].forEach(s => { const th = box(0.19, 0.18, 0.56, suit, s * 0.17, -0.12, 0.12); th.rotation.x = 0.9; legs.add(th); const sh = box(0.17, 0.17, 0.46, suit, s * 0.18, -0.34, 0.42); sh.rotation.x = -0.5; legs.add(sh); legs.add(box(0.2, 0.18, 0.28, M.dark, s * 0.18, -0.5, 0.55)); }); }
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

// ---------- Die fünf Fahrzeuge ----------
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
  { nr: 47, name: 'Mini-Jet', d: 'Kleiner Reisejet mit T-Leitwerk, zwei Hecktriebwerken, Fensterreihe und Winglets in Weiß mit Goldband; schwebt auf drei Kissen, Fahrer vorn im Cockpit.', build() {
    const s = shell(true, 0.85), b = s.body, wh = toon(0xf3f0ff), go = glowy(0xffc23a, 0.25);
    b.add(fuselage([[-1.8, 0.0], [-1.6, 0.18], [-1.2, 0.32], [0.0, 0.36], [1.0, 0.34], [1.6, 0.18], [1.75, 0.06]], 0xf3f0ff, (x, w, h) => { x.fillStyle = '#ffc23a'; x.fillRect(0, h * 0.62, w, h * 0.02); x.fillRect(w * 0.2, h * 0.05, w * 0.03, h * 0.9); x.fillRect(w * 0.77, h * 0.05, w * 0.03, h * 0.9); x.fillStyle = '#2a2640'; for (let i = 0; i < 6; i++) for (const u of [0.25, 0.75]) { x.beginPath(); x.ellipse(w * u, h * (0.3 + i * 0.06), 9, 13, 0, 0, TAU); x.fill(); } }));
    b.add(wing(sym([[0.25, -0.2], [1.55, 0.35], [1.55, 0.55], [0.25, 0.55]]), 0.06, wh, -0.16));
    for (const sx of [-1, 1]) { const wl = profile([[0.35, -0.16], [0.5, 0.16], [0.6, 0.16], [0.58, -0.16]], 0.04, [go, go], { bevel: 0.015, sharp: true }); wl.position.x = sx * 1.56; b.add(wl);
      put(b, lathe([[-0.4, 0.16], [-0.3, 0.18], [0.3, 0.16], [0.36, 0.13]], wh), sx * 0.46, 0.2, 1.0); b.add(rod(V(sx * 0.28, 0.16, 1.0), V(sx * 0.38, 0.18, 1.0), 0.05, wh)); nozzle(b, sx * 0.46, 0.2, 1.36, 0.1, 0.12, 0xffb05a, s.fl); }
    b.add(profile([[1.1, 0.23], [1.55, 0.98], [1.78, 0.98], [1.72, 0.18]], 0.07, [wh, wh], { bevel: 0.025, sharp: true })); b.add(wing(sym([[0.0, 1.45], [0.7, 1.7], [0.7, 1.82], [0.0, 1.82]]), 0.04, wh, 0.96));
    pad(s, 0, -0.34, -1.2, 0.13, 0x48e8ff); pad(s, -0.55, -0.3, 0.3, 0.17, 0x48e8ff); pad(s, 0.55, -0.3, 0.3, 0.17, 0x48e8ff);
    canopy(b, 0.14, -1.1, 0.5, 0.27, 0.36, toon(0xffc23a));
    s.drv = fahrer({ pose: 'sitz', suit: 0x2a2640, trim: 0xffc23a, helm: 0xf3f0ff }); s.drv.g.position.set(0, -0.22, -0.98); s.drv.g.scale.setScalar(0.52); b.add(s.drv.g);
    s.sh.scale.set(3.4, 1, 4.2); return finish(s, { hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)], lean: 0.05, look: t => Math.sin(t * 0.5) * 0.3 }); } },
  { nr: 37, name: 'Lichtrenner', d: 'Futuristisches Motorrad in Glanzschwarz mit Lichtkante; statt Rädern zwei leuchtende Schwebe-Ringe. Fahrer liegt flach auf dem Rumpf, Hände an den Stummellenkern.', build() {
    const s = shell(true, 0.45), b = s.body, bk = toon(0x16141f);
    b.add(profile([[-1.28, 0.18], [-1.1, 0.42], [-0.7, 0.58], [-0.3, 0.56], [0.1, 0.42], [0.6, 0.52], [1.1, 0.54], [1.3, 0.38], [1.0, 0.06], [0.3, -0.02], [-0.5, -0.02], [-1.1, 0.06]], 0.4, [bk, bk], { bevel: 0.13 }));
    for (const sx of [-1, 1]) b.add(pipe([V(sx * 0.27, 0.18, -1.15), V(sx * 0.285, 0.36, -0.6), V(sx * 0.285, 0.26, 0.2), V(sx * 0.27, 0.42, 0.9), V(sx * 0.22, 0.4, 1.26)], 0.018, neon(0x48e8ff), 60));
    for (const z of [-0.85, 0.85]) { const r = new T.Mesh(new T.TorusGeometry(0.38, 0.06, 12, 40), neon(0x48e8ff)); put(b, r, 0, 0.0, z, 0, Math.PI / 2, 0); const inner = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 8, 36), toon(0x2a2640)); put(b, inner, 0, 0.0, z, 0, Math.PI / 2, 0); put(b, sprite(0x48e8ff, 1.6, 0.4), 0, 0, z);
      pad(s, 0, -0.32, z, 0.12, 0x48e8ff); }
    put(b, boxR(0.3, 0.035, 0.03, neon(0xff2a4a), 0.012), 0, 0.42, 1.31); put(b, boxR(0.28, 0.03, 0.03, neon(0xe8f4ff), 0.012), 0, 0.3, -1.3); put(b, sprite(0xe8f4ff, 1.4, 0.6), 0, 0.3, -1.4);
    const sc = new T.Mesh(new T.SphereGeometry(0.22, 18, 10, 0, TAU, 0, Math.PI / 2), new T.MeshToonMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.4, depthWrite: false, gradientMap: M.glass.gradientMap })); sc.scale.set(1, 0.6, 1.4); put(b, sc, 0, 0.56, -0.7, -0.25);
    for (const sx of [-1, 1]) b.add(rod(V(sx * 0.1, 0.55, -0.62), V(sx * 0.3, 0.52, -0.5), 0.02, toon(0x3a3458)));
    s.drv = fahrer({ pose: 'liegend', suit: 0x16141f, trim: 0x48e8ff, helm: 0x16141f, visor: 0x48e8ff }); s.drv.g.position.set(0, 0.62, 0.28); s.drv.g.scale.setScalar(0.85); b.add(s.drv.g);
    s.sh.scale.set(1.4, 1, 3.4); return finish(s, { hands: () => [V(-0.36, -0.08, -0.9), V(0.36, -0.08, -0.9)], lean: 1.05, roll: 0.05 }); } },
  { nr: 24, name: 'Hover-Skateboard', d: 'Aus dem Schwebebrett wird ein Skateboard ohne Lenkstange: Brett mit hochgezogenen Enden, Griffbelag und Grafik, vier Schwebekissen statt Achsen. Fahrer steht quer drauf und balanciert.', build() {
    const s = shell(true, 0.42), b = s.body, wh = toon(0xf3f0ff), mg = toon(0xff2e9a);
    const deck = profile([[-0.78, 0.12], [-0.66, 0.02], [-0.5, 0.0], [0.5, 0.0], [0.66, 0.02], [0.78, 0.12], [0.76, 0.15], [0.64, 0.06], [0.5, 0.045], [-0.5, 0.045], [-0.64, 0.06], [-0.76, 0.15]], 0.34, [mg, mg], { bevel: 0.03 }); b.add(deck);
    const grip = new T.Mesh(new T.PlaneGeometry(0.32, 1.0), toon(0xffffff, { map: tex(64, 256, (x, w, h) => { x.fillStyle = '#1a1826'; x.fillRect(0, 0, w, h); x.fillStyle = '#48e8ff'; x.fillRect(w * 0.42, 0, w * 0.16, h); x.fillStyle = '#ff2e9a'; for (let i = 0; i < 6; i++) x.fillRect(0, h * (0.1 + i * 0.15), w, 3); }) })); put(b, grip, 0, 0.058, 0, -Math.PI / 2); grip.userData.noInk = true;
    for (const sx of [-1, 1]) put(b, new T.Mesh(new T.BoxGeometry(0.012, 0.02, 1.0), neon(0x48e8ff)), sx * 0.175, 0.02, 0);
    for (const z of [-0.4, 0.4]) { put(b, boxR(0.28, 0.05, 0.12, toon(0x3a3458), 0.02), 0, -0.04, z); for (const sx of [-1, 1]) pad(s, sx * 0.13, -0.1, z, 0.08, 0xff2e9a); }
    s.drv = fahrer({ pose: 'stehend', suit: 0x3b2a8f, trim: 0x48e8ff, helm: 0xff2e9a }); s.drv.g.position.set(0, 1.08, 0); s.drv.g.rotation.y = Math.PI / 2; b.add(s.drv.g);
    s.sh.scale.set(1.2, 1, 2.0);
    return finish(s, { hands: (t) => [V(-0.5, 0.35 + Math.sin(t * 2) * 0.08, 0.1), V(0.5, 0.38 - Math.sin(t * 2) * 0.08, -0.05)], lean: 0.12, look: () => -Math.PI / 2 * 0.9, roll2: t => Math.sin(t * 2) * 0.06, roll: 0.06 }); } }
];

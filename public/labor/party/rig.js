// Ein Fahrzeug samt Fahrer: gefedertes Fahrwerk (vier Ecken), bewegter Fahrer mit Armen am Lenkrad und Schalthebel.
import { VEH, buildBody, buildWheel, toon, glowy, inked, box, ball, link, V, Zv, Yv, M, clamp, glowTex, shadowTex } from './vehicles.js';
import { addDetails, animDetails } from './details.js';
import { addTeile } from './teile.js';
import { addFahrerDetail } from './fahrer.js';
import { addFeinheiten, wearFor } from './feinheiten.js';
import { texturize, tireSkin, skinShared, gloss, paintTex } from './textures.js';
import { customBody, legsFor } from './neue-fahrzeuge.js';
const T = THREE;

class Sp { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(t, dt) { this.v += ((t - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; } }
const tmp = new T.Vector3();
const cylG = (r, m) => new T.Mesh(new T.CylinderGeometry(r, r, 1, 8), m);

export class Rig {
  // opts: color (Hauptfarbe), number (Startnummer), soft (Federung 0..1), drv (Fahrer-Ausschlag)
  constructor(vi, opts) {
    opts = opts || {};
    this.vi = vi; this.v = VEH[vi]; this.soft = opts.soft != null ? opts.soft : 0.15; this.drv = opts.drv != null ? opts.drv : 1;
    const v = this.v;
    this.root = new T.Group(); this.chassis = new T.Group(); this.root.add(this.chassis);
    const b = v.custom ? customBody(v, opts.color) : buildBody(v, opts.color, opts.number); this.cu = v.custom ? b : null;   // neue Schwebe-Fahrzeuge bringen eigene Karosserie und Fahrerhaltung mit
    this.body = b.body; this.flames = b.flames; this.chassis.add(this.body);
    this.hw = new T.Group(); this.root.add(this.hw);
    this.C = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => {
      const c = { x: q[0] * v.x, z: q[1] * v.z, front: q[1] < 0, gh: 0, vgh: 0 };
      const w = buildWheel(v); c.root = w.root; c.spin = w.spin; c.glow = w.root.userData.hover;
      this.hw.add(c.root);
      c.arm = cylG(0.05, M.dark); c.rod = cylG(0.035, v.gmodel ? M.steel : M.lime); if (!v.custom) this.hw.add(c.arm); if (v.rings > 0) this.hw.add(c.rod); if (v.custom) c.root.visible = false;
      c.rings = []; for (let k = 0; k < v.rings; k++) { const r = new T.Mesh(new T.TorusGeometry(v.ringR, v.ringR * 0.3, 6, 12), v.gmodel ? toon(0xb02a1c) : glowy(v.pal.b, 0.35)); this.hw.add(r); c.rings.push(r); }
      this.C.push(c);
    });
    // Fahrer
    const suit = toon(v.pal.s), helmM = toon(opts.helmet != null ? opts.helmet : v.pal.h), trim = glowy(v.pal.b, 0.35), glove = toon(v.pal.b);
    const vis = new T.MeshBasicMaterial({ color: 0x48e8ff });
    this.driver = new T.Group(); this.chassis.add(this.driver);
    this.wheelG = new T.Group(); this.chassis.add(this.wheelG);
    this.lever = new T.Group(); this.chassis.add(this.lever);
    const d = this.driver, cu = this.cu;
    if (cu && cu.pose !== 'sitz') d.add(legsFor(cu.pose, suit, inked, box));
    else { inked(d, box(0.5, 0.2, 0.34, suit, 0, 0.04, 0));
    [-1, 1].forEach(s => { inked(d, box(0.2, 0.18, 0.62, suit, s * 0.14, 0.1, -0.3)); inked(d, box(0.2, 0.2, 0.3, M.dark, s * 0.14, 0.06, -0.66)); }); }
    this.torso = new T.Group(); this.torso.position.set(0, 0.12, 0); d.add(this.torso);
    inked(this.torso, box(0.54, 0.64, 0.3, suit, 0, 0.32, 0)); inked(this.torso, box(0.5, 0.1, 0.32, trim, 0, 0.12, 0), 0.1);
    this.head = new T.Group(); this.head.position.set(0, 0.7, 0); this.torso.add(this.head);
    inked(this.head, box(0.12, 0.1, 0.12, M.dark, 0, 0.02, 0), 0.1);
    inked(this.head, ball(0.26, helmM, 0, 0.24, 0, 1, 0.95, 1.08), 0.07);
    this.head.add(box(0.36, 0.15, 0.12, vis, 0, 0.25, -0.22));
    inked(this.head, box(0.07, 0.12, 0.34, trim, 0, 0.5, 0), 0.12);
    inked(this.head, box(0.06, 0.16, 0.16, trim, -0.26, 0.22, 0.02), 0.1); inked(this.head, box(0.06, 0.16, 0.16, trim, 0.26, 0.22, 0.02), 0.1);
    addFahrerDetail(this, v, !cu || cu.pose === 'sitz');
    this.arms = [-1, 1].map(s => ({ s, up: cylG(0.075, suit), fo: cylG(0.065, suit), el: ball(0.085, suit), hand: ball(0.1, glove) }));
    this.arms.forEach(a => d.add(a.up, a.fo, a.el, a.hand));
    this.arms.forEach(a => { a.el.add(ball(0.1, trim, 0, 0, 0, 1, 0.75, 1)); a.hand.add(box(0.13, 0.04, 0.06, M.dark, 0, 0.08, 0)); });   // Ellbogenpolster, Handschuhband (0.29.0)
    inked(this.wheelG, new T.Mesh(new T.TorusGeometry(0.2, 0.032, 8, 18), M.lime), 0.3);
    this.wheelG.add(box(0.4, 0.04, 0.04, M.dark));
    this.lever.add(box(0.045, 0.3, 0.045, M.lime, 0, 0.15, 0)); this.lever.add(ball(0.06, glove, 0, 0.31, 0));
    const sc = cu ? cu.sc : v.sc, seat = cu ? cu.seat : v.seat;
    d.position.set(seat[0], seat[1], seat[2]); d.scale.setScalar(sc); if (cu) { d.rotation.y = cu.rotY; this.wheelG.visible = false; this.lever.visible = false; }
    this.wheelG.position.set(seat[0], seat[1] + 0.36 * sc, seat[2] - 0.55 * sc); this.wheelG.scale.setScalar(sc);
    this.lever.position.set(seat[0] + 0.58 * sc, seat[1] - 0.04 * sc, seat[2] - 0.15 * sc); this.lever.scale.setScalar(sc);
    this.leverTop = V(this.lever.position.x, this.lever.position.y + 0.32 * sc, this.lever.position.z);
    // Raumfahrzeug: Fahrer und Lenkrad stecken im Modell, eigene Figur und Aufhängung ausblenden
    if (v.model || v.gmodel) { this.driver.visible = false; this.wheelG.visible = false; this.lever.visible = false; if (v.model) this.C.forEach(c => { c.arm.visible = false; }); }
    // Effekte
    this.shadow = new T.Mesh(new T.PlaneGeometry(3.4, 5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    this.shadow.position.y = 0.04; this.shadow.scale.set(v.x * 1.05, 1, v.z / 1.25); this.root.add(this.shadow);
    this.bubble = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0x48e8ff, transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    this.bubble.visible = false; this.bubble.scale.setScalar(v.bubble); this.bubble.position.set(0, 0.4, 0); this.chassis.add(this.bubble);
    this.lines = [];
    if (opts.lines) {
      for (let i = 0; i < 40; i++) {
        const m = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 3.5), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
        const a = Math.random() * Math.PI * 2, r = 1.8 + Math.random() * 3.2; m.userData = { x: Math.cos(a) * r, y: 0.4 + Math.abs(Math.sin(a)) * r * 0.7, z: -10 + Math.random() * 24 };
        this.root.add(m); this.lines.push(m);
      }
    }
    // Federungszustand
    this.h = 0; this.vh = 0; this.th = 0; this.vth = 0; this.ph = 0; this.vph = 0; this.hacc = 0; this.spin = 0; this.shiftT = -1; this.t = 0; this.boostLvl = 0;
    this.sp = { tx: new Sp(70, 8), tz: new Sp(70, 8), ty: new Sp(90, 9), hx: new Sp(120, 7), hz: new Sp(120, 7), hy: new Sp(60, 9), bob: new Sp(160, 10) };
    this.bumpAt = null;
    addDetails(this);   // Motor, Auspuff, Tanks, Bügel, Profil, Funken (details.js)
    addTeile(this);   // viele weitere Bauteile (teile.js)
    skinShared(); if (!v.custom && !v.gmodel) texturize(this.body, 1.3, paintTex(wearFor(v.id))); addFeinheiten(this, opts.number, opts.color); if (this.det && this.det.g) texturize(this.det.g, 1.3); gloss(this.body); if (this.det && this.det.g) gloss(this.det.g); gloss(this.driver); gloss(this.hw, true);   // Texturen (textures.js)
    if (v.model || v.gmodel) this.body.userData.onModel = () => gloss(this.body);   // Raumfahrzeug: Modell kommt evtl. erst nach dem Laden
    if (v.hover === 0) this.C.forEach(c => tireSkin(c.spin, v.R, v.w));
  }
  shift() { this.shiftT = 0; }
  dispose() { /* Geometrien bleiben klein, die Szene räumt über remove auf */ }

  // st: v, ax, alat, steer, boost (0..1 Ziel), shield (bool), shieldT, sog (bool)
  update(st, dt, full) {
    dt = clamp(dt, 0.001, 0.05); this.t += dt;
    const v = this.v, C = this.C;
    this.boostLvl += ((st.boost ? 1 : 0) - this.boostLvl) * Math.min(1, dt * (st.boost ? 10 : 3));
    this.spin += st.v / v.R * dt;
    const mf = v.mass, k = (35 + 140 * this.soft), cd = (3.2 + 8 * this.soft);
    this.root.updateMatrixWorld(true);
    let F = 0, Mp = 0, Mr = 0;
    for (const c of C) {
      tmp.set(c.x, 0, c.z); this.root.localToWorld(tmp);
      let g = this.bumpAt ? this.bumpAt(tmp.x, tmp.z) * v.bumpMul : 0; if (st.shield) g *= 0.1;
      c.vgh = (g - c.gh) / dt; c.gh = g;
      const zn = -c.z / v.z * 1.25, xn = c.x / v.x;
      const bh = this.h + zn * this.th + xn * this.ph, bv = this.vh + zn * this.vth + xn * this.vph;
      const f = k * (c.gh - bh) + cd * (c.vgh - bv);
      F += f; Mp += f * zn; Mr += f * xn;
    }
    const hOld = this.vh;
    this.vh += (F / 4 / mf) * dt; this.vth += (Mp / 5.8 / mf + st.ax * 0.5 / mf) * dt; this.vph += (Mr / 4 / mf - st.alat * 0.7 / mf) * dt;
    this.h += this.vh * dt; this.th += this.vth * dt; this.ph += this.vph * dt;
    this.hacc += (((this.vh - hOld) / dt) - this.hacc) * Math.min(1, dt * 12);
    this.chassis.position.set(0, v.rest + this.h + (v.hover > 0 ? Math.sin(this.t * 2.2) * 0.04 : 0), 0);
    this.chassis.rotation.set(this.th, 0, this.ph);
    for (const c of C) {
      const hub = V(c.x, v.R + c.gh + v.hover, c.z);
      c.root.position.copy(hub); c.root.rotation.y = c.front ? st.steer * 0.38 : 0;
      if (v.hover === 0) c.spin.rotation.x = this.spin; else c.spin.rotation.y = this.spin * 0.1;
      if (c.glow) c.glow.position.y = -(v.R + v.hover + c.gh) + 0.06;
      const top = V(c.x * v.sx, v.sy, c.z).applyEuler(this.chassis.rotation).add(this.chassis.position);
      const low = V(c.x * 0.4, -0.14, c.z).applyEuler(this.chassis.rotation).add(this.chassis.position);
      link(c.arm, low, hub);
      if (v.rings > 0) {
        link(c.rod, hub.clone().add(V(-c.x * 0.1, 0.1, 0)), top);
        const dd = top.clone().sub(hub).normalize();
        c.rings.forEach((rg, i) => { rg.position.copy(hub).addScaledVector(top.clone().sub(hub), (i + 0.5) / c.rings.length); rg.quaternion.setFromUnitVectors(Zv, dd); });
      }
    }
    // Effekte
    // Raumfahrzeuge: Düsen zeigen auch beim normalen Beschleunigen Feuer (Kevin, 08.12.2026), beim Boost am stärksten
    if (v.model) this.accLvl = (this.accLvl || 0) + (clamp((st.ax - 0.15) / 1.5, 0, 1) - (this.accLvl || 0)) * Math.min(1, dt * 6);
    // Schub folgt direkt der getretenen Leistung (Kevin, 12.12.2026: „viel direkter auf die gefahrenen watt gekoppelt“):
    // ab 30 % FTP sichtbar, bei 130 % voll, Reaktion in rund 0,1 s. Boost setzt obendrauf.
    this.pwLvl = (this.pwLvl || 0) + (clamp(((st.pw || 0) - 0.3) / 1.0, 0, 1.15) - (this.pwLvl || 0)) * Math.min(1, dt * 12);
    const fl = st.pw != null ? Math.max(this.boostLvl, this.pwLvl * 0.9) : (v.model || v.gmodel) ? Math.max(this.boostLvl, (this.accLvl || 0) * 0.85) : this.boostLvl; this.thrust = fl;
    this.flames.forEach((f, i) => { f.visible = fl > 0.05; const l = fl * (1.2 + 0.5 * Math.random() + 0.3 * Math.sin(this.t * 60 + i)); const n = f.userData.len || 2, wd = f.userData.big ? 0.8 + 0.2 * fl : 1; f.scale.set(wd, wd, Math.max(0.01, l * n)); f.position.z = f.userData.z0 + l * n / 2; });
    this.bubble.visible = !!st.shield;
    if (st.shield) this.bubble.material.opacity = 0.12 + 0.08 * Math.sin(this.t * 6) + ((st.shieldT || 9) < 3 ? 0.1 * Math.sin(this.t * 20) : 0);
    if (this.lines.length) {
      const sog = !!st.sog;
      this.lines.forEach(m => { const u = m.userData; u.z += st.v * dt * (1 + this.boostLvl * 0.6) * 1.4; if (u.z > 14) u.z = -12; m.position.set(u.x, u.y, u.z); m.material.color.set(sog ? 0x48e8ff : 0xffffff); m.material.opacity = clamp((st.v - 14) / 20, 0, 1) * 0.25 + this.boostLvl * 0.55 + (sog ? 0.25 : 0); });
    }
    animDetails(this, st, dt);
    if (!full) return;
    // Fahrer
    const A = this.drv, sp = this.sp, lean0 = v.lean0;
    const tx2 = sp.tx.step(clamp(st.ax * 0.04, -0.5, 0.5) * A - this.th * 0.4 * A + lean0, dt);
    const tz2 = sp.tz.step(clamp(-st.alat * 0.035, -0.5, 0.5) * A + this.ph * 0.5 * A, dt);
    const ty2 = sp.ty.step(-st.steer * 0.18 * A, dt);
    const bb = sp.bob.step(clamp(-this.hacc * 0.0035, -0.08, 0.08) * A, dt);
    this.torso.rotation.set(tx2, ty2, tz2); this.torso.position.y = 0.12 + bb;
    this.head.rotation.set(sp.hx.step(clamp(st.ax * 0.03, -0.4, 0.4) * A - (tx2 - lean0) * 0.6 - lean0 * 0.6 + clamp(this.hacc * 0.004, -0.2, 0.2) * A, dt), sp.hy.step(st.steer * 0.55 * A, dt), sp.hz.step(clamp(-st.alat * 0.025, -0.4, 0.4) * A - tz2 * 0.6, dt));
    this.torso.updateMatrix();
    if (this.eyes) { const bl = (this.t % 4.2) > 4.09 ? 0.12 : 1; this.eyes.forEach(e => { e.scale.y = bl; e.position.x = e.userData.x0 + clamp(st.steer, -1, 1) * 0.035; }); }   // Blinzeln und Blick (0.29.0)
    let env = 0; if (this.shiftT >= 0) { this.shiftT += dt; const u = this.shiftT / 0.55; if (u >= 1) this.shiftT = -1; else env = Math.sin(Math.PI * u); }
    this.lever.rotation.x = -0.5 * env;
    this.wheelG.rotation.set(-0.62, 0, st.steer * 1.2); this.wheelG.updateMatrix();
    const cu = this.cu, sc = cu ? cu.sc : v.sc, dr = this.driver, ch = cu ? cu.hands(this.t) : null;
    if (cu) { cu.anim(this.t, this.thrust); this.head.rotation.y += cu.yaw; this.torso.rotation.y += cu.yaw * 0.3; if (cu.sway) this.torso.rotation.z += Math.sin(this.t * 2) * 0.08; this.torso.updateMatrix(); }
    for (const a of this.arms) {
      const ang = (a.s < 0 ? 2.6 : 0.54) + st.steer * 1.2;
      const hand = ch ? ch[a.s < 0 ? 0 : 1].clone() : V(0.2 * Math.cos(ang), 0.2 * Math.sin(ang), 0).applyMatrix4(this.wheelG.matrix).sub(dr.position).divideScalar(sc);
      if (!cu && a.s > 0 && env > 0) { const lv = this.leverTop.clone().add(V(0, 0.02, -0.15 * env)).sub(dr.position).divideScalar(sc); hand.lerp(lv, env); }
      const sh = V(a.s * 0.3, 0.5, 0).applyMatrix4(this.torso.matrix);
      const dv = hand.clone().sub(sh); let dist = dv.length(); const L = 0.42; dist = clamp(dist, 0.05, 2 * L - 0.015);
      const dir = dv.clone().normalize(); const hgt = Math.sqrt(Math.max(0, L * L - (dist / 2) * (dist / 2)));
      const pole = V(a.s * 0.6, -1, 0.35); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      const el = sh.clone().addScaledVector(dir, dist / 2).addScaledVector(pole, hgt);
      link(a.up, sh, el); link(a.fo, el, hand); a.el.position.copy(el); a.hand.position.copy(hand);
    }
    // Figur im Raumfahrzeug neigt sich mit (Modell ist um 180° gedreht, daher Vorzeichen)
    const gT = this.body.userData.gT;   // Fahrer aus Blender: Oberkörper und Kopf federn mit denselben Federn wie die Figur
    if (gT) { gT.rotation.set((tx2 - lean0) * 0.7, ty2 * 0.8, tz2 * 0.7); gT.position.y = gT.userData.y0 + bb * 0.8; const gk = gT.userData.kopf; if (gk) gk.rotation.set(this.head.rotation.x * 0.8, this.head.rotation.y * 0.8, this.head.rotation.z * 0.8); }
    const fig = this.body.userData.fig;
    if (fig) fig.rotation.set(-(tx2 - lean0) * 0.5, ty2 * 1.4, -tz2 * 0.8);
  }
}

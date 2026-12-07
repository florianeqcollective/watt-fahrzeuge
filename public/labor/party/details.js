// Mehr Detailgrad für alle Fahrzeuge (Wunsch Flo, 07.12.2026, 11:03, Video als Orientierung für Detailgrad, Fahrverhalten und Stil).
// Eigene Gestaltung, kein Nachbau des Fahrzeugs aus dem Video: offener Motor mit bewegten Kolben, zwei Auspuffrohre mit Abgaswölkchen,
// Seitentanks, Überrollbügel, Profilstollen an den Reifen und Funken beim Nitro. Reine Optik, die Fahrphysik bleibt unberührt.
import { M, toon, glowy, inked, box, ball, cylX, cylY, cylZ, clamp } from './vehicles.js';
const T = THREE;
const PUFFS = 7, SPARKS = 22;

// Wird einmal am Ende des Fahrzeugbaus aufgerufen (rig.js)
export function addDetails(rig) {
  const v = rig.v, sc = v.sc, seat = v.seat, pal = v.pal, D = (rig.det = { t: 0, ph: 0, puffs: [], sparks: [], pistons: [], hover: v.hover > 0 });
  // Profilstollen an allen Rädern ohne eigene Stollen
  if (v.hover === 0 && !v.lugs) {
    const n = 14;
    rig.C.forEach(c => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const l = box(v.w * 1.02, v.R * 0.16, v.R * 0.2, M.rubber, 0, Math.cos(a) * v.R, Math.sin(a) * v.R); l.rotation.x = -a; c.spin.add(l); } });
  }
  const g = new T.Group(); rig.chassis.add(g); D.g = g;
  if (v.hover === 0) {
    const s = sc * 0.62, ez = seat[2] + (v.rz - seat[2]) * 0.58, ey = seat[1] + 0.3 * sc;
    const eng = new T.Group(); eng.position.set(0, ey, ez); g.add(eng);
    inked(eng, box(0.62 * s, 0.34 * s, 0.5 * s, M.dark, 0, 0, 0), 0.08);
    inked(eng, box(0.5 * s, 0.1 * s, 0.4 * s, toon(pal.b), 0, 0.2 * s, 0), 0.08);
    // zwei Zylinder mit Kolbenstange
    [-1, 1].forEach(q => {
      const cyl = cylY(0.13 * s, 0.34 * s, M.steel, q * 0.17 * s, 0.34 * s, 0); inked(eng, cyl, 0.1);
      const rod = cylY(0.045 * s, 0.34 * s, M.lime, q * 0.17 * s, 0.34 * s, 0); eng.add(rod);
      const head = ball(0.12 * s, glowy(pal.a, 0.3), q * 0.17 * s, 0.56 * s, 0, 1, 0.55, 1); inked(eng, head, 0.1);
      D.pistons.push({ rod, y0: 0.34 * s, amp: 0.1 * s, q });
    });
    // zwei Auspuffrohre nach oben und hinten
    const ex = [];
    [-1, 1].forEach(q => {
      const pipe = cylY(0.045 * s, 0.7 * s, M.steel, q * 0.34 * s, 0.34 * s, 0.14 * s); inked(eng, pipe, 0.14);
      const tip = cylY(0.07 * s, 0.1 * s, glowy(pal.a, 0.5), q * 0.34 * s, 0.72 * s, 0.14 * s); eng.add(tip);
      ex.push({ x: q * 0.34 * s, y: 0.8 * s, z: 0.14 * s });
    });
    D.ex = ex; D.eng = eng;
    // Seitentanks
    [-1, 1].forEach(q => {
      const tk = cylZ(0.14 * sc, 0.14 * sc, 0.72 * sc, toon(pal.b), q * v.x * 0.62, seat[1] - 0.02 * sc, seat[2] + 0.18 * sc); inked(g, tk, 0.1);
      g.add(cylZ(0.15 * sc, 0.15 * sc, 0.08 * sc, glowy(pal.a, 0.4), q * v.x * 0.62, seat[1] - 0.02 * sc, seat[2] + 0.18 * sc));
    });
    // Überrollbügel hinter dem Sitz
    const hz = seat[2] + 0.34 * sc, hr = 0.42 * sc;
    const hoop = new T.Mesh(new T.TorusGeometry(hr, 0.035 * sc, 8, 16, Math.PI), M.steel); hoop.position.set(0, seat[1] + 0.18 * sc, hz); inked(g, hoop, 0.25);
    [-1, 1].forEach(q => g.add(cylY(0.035 * sc, 0.34 * sc, M.steel, q * hr, seat[1] + 0.01 * sc, hz)));
    D.puffs = []; const pm = new T.MeshBasicMaterial({ color: 0xc9c4d9, transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < PUFFS * 2; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 8, 6), pm.clone()); m.visible = false; rig.root.add(m); D.puffs.push({ m, life: -1, side: i % 2 }); }
  }
  // Nitro-Funken
  for (let i = 0; i < SPARKS; i++) {
    const m = new T.Mesh(new T.BoxGeometry(0.04, 0.04, 0.34), new T.MeshBasicMaterial({ color: i % 2 ? 0xfff2b0 : 0xff9a1f, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    m.visible = false; rig.root.add(m); D.sparks.push({ m, life: -1, vx: 0, vy: 0, vz: 0 });
  }
}

// Pro Bild: Kolben, Abgas und Funken (st: v, boost wie in Rig.update)
export function animDetails(rig, st, dt) {
  const D = rig.det; if (!D) return; const v = rig.v; D.t += dt;
  const sp = clamp(st.v / 14, 0, 1.4);
  D.ph += (6 + st.v * 1.1 + rig.boostLvl * 14) * dt;
  D.pistons.forEach(p => { p.rod.position.y = p.y0 + Math.sin(D.ph + (p.q > 0 ? Math.PI : 0)) * p.amp * (0.4 + 0.6 * clamp(sp, 0.3, 1)); });
  if (D.eng) D.eng.position.x = Math.sin(D.ph * 2.1) * 0.006 * (0.5 + sp);   // leichtes Rütteln
  // Abgas: Wölkchen aus beiden Rohren, mehr bei Nitro
  if (D.ex) {
    const rate = (3 + sp * 5 + rig.boostLvl * 10) * dt; D.pAcc = (D.pAcc || 0) + rate;
    while (D.pAcc >= 1) {
      D.pAcc -= 1; const p = D.puffs.find(q => q.life < 0); if (!p) break;
      const e = D.ex[p.side ^ (Math.random() < 0.5 ? 0 : 1)] || D.ex[0]; const w = new T.Vector3(e.x, e.y, e.z).add(D.eng.position);
      rig.chassis.updateMatrix(); w.applyMatrix4(rig.chassis.matrix);
      p.m.position.copy(w); p.life = 0; p.vy = 0.8 + Math.random() * 0.6; p.vz = 0.5 + st.v * 0.05 + Math.random() * 0.4; p.vx = (Math.random() - 0.5) * 0.4; p.m.visible = true;
    }
    D.puffs.forEach(p => { if (p.life < 0) return; p.life += dt; const u = p.life / 0.9; if (u >= 1) { p.life = -1; p.m.visible = false; return; }
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += (p.vz) * dt; p.m.scale.setScalar((0.05 + u * 0.16) * v.sc); p.m.material.opacity = (1 - u) * 0.45; });
  }
  // Funken am Heck bei Nitro
  const boost = rig.boostLvl > 0.25;
  D.sparks.forEach(s => {
    if (s.life < 0) {
      if (boost && Math.random() < dt * 40) {
        const f = v.flames[Math.floor(Math.random() * v.flames.length)]; s.life = 0; s.m.visible = true;
        s.m.position.set(f[0] + (Math.random() - 0.5) * 0.15, f[1] + rig.chassis.position.y, f[2] - 0.2); s.vx = (Math.random() - 0.5) * 3; s.vy = 1 + Math.random() * 2; s.vz = 5 + Math.random() * 6;
      }
      return;
    }
    s.life += dt; const u = s.life / 0.5; if (u >= 1) { s.life = -1; s.m.visible = false; return; }
    s.vy -= 9 * dt; s.m.position.x += s.vx * dt; s.m.position.y = Math.max(0.05, s.m.position.y + s.vy * dt); s.m.position.z += s.vz * dt; s.m.material.opacity = 1 - u;
  });
}

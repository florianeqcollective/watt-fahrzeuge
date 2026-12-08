// Märchenwald: Glühwürmchen-Lichtung als ruhiger Höhepunkt vor dem Schluss (Kevin, 08.12.2026; calm.js, Art easy).
// Zusatz zur bestehenden Waldlandschaft in tracks.js: Die Lichtung ist baumfrei (tracks.js lässt dort keine Bäume stehen),
// hier kommen Schilder, Bänke, Sonnenflecken, Lichtstrahlen und die Glühwürmchen dazu, die aufsteigen, wenn du ganz locker gefahren bist.
import { makeKit } from './rural-kit.js';
const T = THREE;

export function forestAddon(env) {
  const { PTS, HS, N, group, def } = env, groundH = env.groundH;
  const C = makeKit(env, { seed: 91 }), { K, rnd, near, side, yawAt } = C, M = def.marks;
  const iC0 = near(M.calm0), iC1 = near(M.calm1), b = iC1 > iC0 ? iC1 : iC1 + N;
  let calmT = 0, inZone = false; const rays = [], spots = [];
  [iC0, iC1].forEach((i, e) => { const [x, z] = side(i, -(env.ROAD + 3)); C.sign(x, groundH(x, z), z, yawAt(i) - Math.PI / 2, e ? 'Ende der Lichtung' : 'Glühwürmchen-Lichtung', e ? 'Rückenwind für den Schluss' : 'Ganz locker rollen · 40 bis 60 % FTP'); });
  for (let i = iC0 + 12; i < b - 6; i += 24) { const k = K.wrap(i), s = rnd() < 0.5 ? 1 : -1, [x, z] = side(k, s * (env.ROAD + 4)); C.bench(x, groundH(x, z), z, yawAt(k) + (s > 0 ? -Math.PI / 2 : Math.PI / 2)); }
  // Sonnenflecken auf der Wiese (weiche helle Flecken), Lichtstrahlen durch die Baumkronen
  const spotTex = C.X.mist;
  for (let k = 0; k < 14; k++) { const i = K.wrap(iC0 + Math.round((b - iC0) * rnd())), [x, z] = side(i, (rnd() - 0.5) * 50); const m = new T.Mesh(new T.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: spotTex, color: 0xfff0b0, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, groundH(x, z) + 0.2, z); group.add(m); spots.push(m); }
  for (let k = 0; k < 6; k++) { const i = K.wrap(iC0 + Math.round((b - iC0) * (k + 0.5) / 6)), [x, z] = side(i, (k % 2 ? 1 : -1) * 18); rays.push(C.ray(x, HS[i] + 40, z)); }
  const flies = C.windParticles(['#fff2a0', '#ffe070', '#d8ff9a'], { n: 90, glow: true, size: 0.35, rise: true, h: 4 });
  C.finish();
  return {
    theme() { calmT = 0; },
    calmFx(e) { if (e.who && e.who.isPlayer) { if (e.kind === 'calm-ok') calmT = 25; if (e.kind === 'calm-in') inZone = true; if (e.kind === 'calm-ok' || e.kind === 'calm-fail') inZone = false; } },
    update(px, pz, t, dt, duel, py) {
      if (calmT > 0) calmT -= dt;
      rays.forEach((r, k) => { r.material.opacity = (calmT > 0 ? 1 : inZone ? 0.35 : 0.12) * (0.35 + 0.12 * Math.sin(t * 0.6 + k)); });
      spots.forEach((s, k) => { s.material.opacity = 0.25 + 0.1 * Math.sin(t * 0.5 + k); });
      flies.update(px, pz, py, t, dt, calmT > 0 || inZone);
    }
  };
}

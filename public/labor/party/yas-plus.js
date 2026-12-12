// Yas Marina: Ausschmückung (Kevin, 12.12.2026: „mach die landschaft detailreicher“, „achterbahn viel cooler, einfach alles
// komplett nochmal überarbeiten“). Baut auf der Landschaft aus scenery.js auf (Daten über track.plus) und ergänzt:
//  Achterbahn: Doppelschienen, laufendes Neonlicht, Lichtringe an der Abschussgeraden (blitzen, wenn der Zug durchfährt),
//              Fachwerk-Stützen, Turm mit Suchscheinwerfern am Top-Hat, Leuchtschweif und Düsenflammen am Zug
//  Landschaft: Riesenrad, Feuerwerk, Drohnen-Show, Luftschiff, Videowände, Lichterketten am Fangzaun, Blitzlichter auf der
//              Tribüne, beleuchtete Hochhäuser, Suchscheinwerfer am Hotel
// Alles ohne Fremddateien, aus Grundformen. Bewegtes läuft in update(t, dt).
import { glowTex } from './vehicles.js';
const T = THREE, TAU = Math.PI * 2;
const V = (x, y, z) => new T.Vector3(x, y, z);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const neon = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false }, o || {}));
const add = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false, side: T.DoubleSide }, o || {}));
const metal = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.4, metalness: 0.75, envMapIntensity: 2 }, o || {}));
const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
// Zylinder zwischen zwei Punkten (Matrix für InstancedMesh, Grundform: Höhe 1 entlang y)
const Y1 = V(0, 1, 0);
const strutM = (a, b, r) => { const d = b.clone().sub(a), l = d.length(); return new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(Y1, d.normalize()), V(r, l, r)); };
const inst = (group, geo, mat, mats, cols) => { if (!mats.length) return null; const m = new T.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => { m.setMatrixAt(i, x); if (cols) m.setColorAt(i, new T.Color(cols[i])); }); m.frustumCulled = false; group.add(m); return m; };

export function addYasPlus(track) {
  const Y = track.plus; if (!Y || !Y.coaster) return { update() {} };
  const group = track.group, C = Y.coaster, ups = [];
  const { toW, L, dB, nB, PARK, PR, RUN } = Y;
  const yawB = Math.atan2(dB.x, dB.z);

  // ================= Achterbahn =================
  // Doppelschienen aus Chrom und ein Neonband, dessen Licht die Bahn entlangläuft
  { const tube = (pts, r, mat) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), C.NS * 2, r, 6, true), mat); m.frustumCulled = false; group.add(m); return m; };
    const rail = metal(0xe8ecf4, { roughness: 0.2, metalness: 1 }); tube(C.rl, 0.13, rail); tube(C.rr, 0.13, rail);
    const run = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uTrain: { value: 0 } },
      vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT; uniform float uTrain; varying float vU; void main(){ float p = fract(vU * 60.0 - uT * 1.4); float band = smoothstep(0.0, 0.08, p) * (1.0 - smoothstep(0.25, 0.9, p)); float d = abs(fract(vU - uTrain + 0.5) - 0.5); float near = exp(-d * 90.0); vec3 c = mix(vec3(1.0, 0.15, 0.35), vec3(0.3, 0.9, 1.0), 0.5 + 0.5 * sin(vU * 40.0 + uT)); gl_FragColor = vec4(c * (0.25 + 0.9 * band) + vec3(1.0, 0.95, 0.85) * near * 2.5, 1.0); }' });
    tube(C.tl, 0.24, run);
    ups.push((t) => { run.uniforms.uT.value = t; run.uniforms.uTrain.value = ((C.st.s / C.len) % 1 + 1) % 1; }); }

  // Fachwerk: jede hohe Stütze bekommt zwei schräge Streben und Querriegel, oben ein rotes Flugwarnlicht
  { const mats = [], lamps = [], geo = new T.CylinderGeometry(1, 1, 1, 6);
    for (const [x, h, z] of C.sups) { if (h < 12) continue; const top = V(x, h * 0.92, z), sp = Math.min(9, 2.5 + h * 0.13);
      for (const s of [-1, 1]) { const foot = V(x + nB.x * s * sp, 0, z + nB.z * s * sp); mats.push(strutM(foot, top, 0.22));
        for (let f = 0.3; f < 0.9; f += 0.3) mats.push(strutM(foot.clone().lerp(top, f), V(x, h * 0.92 * f, z), 0.11)); }
      if (h > 30) lamps.push(new T.Matrix4().compose(V(x, h + 1.2, z), new T.Quaternion(), V(0.45, 0.45, 0.45))); }
    inst(group, geo, metal(0xb0162a, { roughness: 0.45, metalness: 0.6, emissive: 0x30060c }), mats);
    inst(group, new T.SphereGeometry(1, 8, 6), neon(0xff2a2a), lamps); }

  // Lichtringe über der Abschussgeraden: Der Zug schießt hindurch, jeder Ring blitzt auf und klingt aus
  { const rings = [], geo = new T.TorusGeometry(5.2, 0.28, 8, 40), base = new T.Color(0x2fd5ff), hot = new T.Color(0xffffff);
    for (let u = 110; u < 0.72 * L; u += 46) { const p = toW(u, 0, 6.4), m = new T.Mesh(geo, neon(0x2fd5ff)); m.position.copy(p); m.rotation.y = yawB; group.add(m);
      for (const s of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 7, 6), metal(0x2a2e3c)); leg.position.set(p.x + nB.x * s * 5.2, 3.2, p.z + nB.z * s * 5.2); group.add(leg); }
      rings.push({ m, k: 0, c: (rings.length % 2 ? new T.Color(0xff2e9a) : base).clone() }); }
    ups.push((t, dt) => { const lead = C.cars[0].position; for (const r of rings) { if (lead.distanceToSquared(r.m.position) < 90) r.k = 1; r.k = Math.max(0, r.k - dt * 1.6); r.m.material.color.copy(r.c).multiplyScalar(0.55 + 0.25 * Math.sin(t * 3 + r.m.position.x * 0.05)).lerp(hot, r.k); const s = 1 + r.k * 0.25; r.m.scale.set(s, s, 1); } }); }

  // Turm am Top-Hat (72 m): zwei Pylone mit Leuchtkanten, Krone, vier kreisende Suchscheinwerfer
  const beamGeo = new T.CylinderGeometry(11, 0.4, 320, 20, 1, true).translate(0, 160, 0);
  const searchlight = (x, y, z, col, tilt, speed, ph) => { const piv = new T.Group(); piv.position.set(x, y, z); const arm = new T.Group(); arm.rotation.z = tilt; const cone = new T.Mesh(beamGeo, add(col, { opacity: 0.085 })); cone.frustumCulled = false; arm.add(cone); piv.add(arm); group.add(piv);
    const lamp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, depthWrite: false, blending: T.AdditiveBlending, fog: false })); lamp.scale.set(14, 14, 1); piv.add(lamp);
    ups.push(t => { piv.rotation.y = ph + t * speed; arm.rotation.z = tilt + 0.18 * Math.sin(t * speed * 1.7 + ph); }); };
  { const top = toW(0.9 * L, 0, 0), H = 84, pylM = metal(0x1a1c26, { roughness: 0.35 });
    for (const s of [-1, 1]) { const x = top.x + nB.x * s * 9, z = top.z + nB.z * s * 9;
      const pyl = new T.Mesh(new T.BoxGeometry(2.4, H, 2.4), pylM); pyl.position.set(x, H / 2, z); pyl.rotation.y = yawB; group.add(pyl);
      for (const e of [-1, 1]) { const strip = new T.Mesh(new T.BoxGeometry(0.22, H, 0.22), neon(s > 0 ? 0xff2e9a : 0x2fd5ff)); strip.position.set(x + dB.x * e * 1.3, H / 2, z + dB.z * e * 1.3); group.add(strip); } }
    const crown = new T.Mesh(new T.TorusGeometry(10.5, 0.7, 8, 48), neon(0xffe27a)); crown.position.set(top.x, H + 1, top.z); crown.rotation.x = Math.PI / 2; group.add(crown);
    const bar = new T.Mesh(new T.BoxGeometry(22, 1.6, 2.6), pylM); bar.position.set(top.x, H - 1, top.z); bar.rotation.y = yawB + Math.PI / 2; group.add(bar);
    const sign = new T.Mesh(new T.PlaneGeometry(20, 5), neon(0xffffff, { transparent: true, side: T.DoubleSide, map: ctex(512, 128, (x, w, h) => { x.font = '900 86px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff2e9a'; x.shadowBlur = 22; x.fillStyle = '#fff'; x.fillText('WATT-WELT', w / 2, h / 2 + 4); }) })); sign.position.set(top.x, H + 6, top.z); sign.rotation.y = yawB + Math.PI; group.add(sign);
    [[0xff2e9a, 0.55, 0.5, 0], [0x2fd5ff, 0.7, -0.4, 1.6], [0xffe27a, 0.45, 0.33, 3.1], [0xffffff, 0.8, -0.27, 4.7]].forEach(([c, tilt, sp, ph]) => searchlight(top.x, H + 2, top.z, c, tilt, sp, ph)); }

  // Zug: Leuchtschweif hinter dem Frontwagen, Düsenflammen am letzten Wagen, Scheinwerferkegel
  { const N = 16, trail = [], last = V(); let acc = 0;
    for (let k = 0; k < N; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff5a3a, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0 })); s.frustumCulled = false; group.add(s); trail.push({ s, life: 0 }); }
    const tail = C.cars[C.cars.length - 1], flames = [];
    for (const z of [-0.5, 0.5]) { const f = new T.Mesh(new T.ConeGeometry(0.45, 5, 10).rotateX(-Math.PI / 2).translate(0, 0, 2.5), add(0x66d8ff, { opacity: 0.9 })); f.position.set(z, 1, 2.6); tail.add(f); flames.push(f); }
    const head = new T.Mesh(new T.CylinderGeometry(0.3, 4.5, 30, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, -15), add(0xfff2d0, { opacity: 0.12 })); head.position.set(0, 1, -6); C.cars[0].add(head);
    let i = 0;
    ups.push((t, dt) => { const lead = C.cars[0].position, v = C.st.v; acc += lead.distanceTo(last); last.copy(lead);
      if (acc > 2.2 && v > 6) { acc = 0; const q = trail[i = (i + 1) % N]; q.s.position.copy(lead); q.s.position.y += 0.8; q.life = 1; }
      for (const q of trail) { q.life = Math.max(0, q.life - dt * 1.5); q.s.material.opacity = q.life * 0.8; const sc = 2.5 + (1 - q.life) * 5; q.s.scale.set(sc, sc, 1); q.s.material.color.setHSL(0.03 + 0.5 * (1 - q.life), 1, 0.6); }
      const k = Math.min(1.4, v / 40); flames.forEach((f, n) => { f.scale.set(1, 1, 0.25 + k * (0.9 + 0.2 * Math.sin(t * 40 + n))); f.material.opacity = 0.35 + 0.5 * k; }); }); }

  // ================= Landschaft =================
  const b = Y.bounds, CX = b.cx, CZ = b.cz, a0 = {};
  // Riesenrad am Park: dreht sich, Gondeln bleiben waagrecht, Kranz wechselt die Farbe
  { let spot = null; for (let k = 0; k < 40 && !spot; k++) { const a = k * 0.6, r = PR * (1.75 + 0.25 * (k % 3)), x = PARK.x + Math.cos(a) * r, z = PARK.z + Math.sin(a) * r; if (Y.free(x, z, 30)) spot = [x, z]; }
    if (spot) { Y.placed.push([spot[0], spot[1], 34]); const R = 44, H = R + 8, root = new T.Group(); root.position.set(spot[0], Y.groundH(spot[0], spot[1]), spot[1]); root.rotation.y = Math.atan2(CX - spot[0], CZ - spot[1]); group.add(root);
      const wheel = new T.Group(); wheel.position.y = H; root.add(wheel);
      const rimM = neon(0xff2e9a), rim2M = neon(0x2fd5ff);
      for (const z of [-1.6, 1.6]) { const r1 = new T.Mesh(new T.TorusGeometry(R, 0.45, 8, 72), rimM); r1.position.z = z; wheel.add(r1); const r2 = new T.Mesh(new T.TorusGeometry(R * 0.62, 0.3, 6, 56), rim2M); r2.position.z = z; wheel.add(r2); }
      const spokes = [], geo = new T.CylinderGeometry(1, 1, 1, 5);
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, e = V(Math.cos(a) * R, Math.sin(a) * R, 0); for (const z of [-1.6, 1.6]) spokes.push(strutM(V(0, 0, z), e.clone().setZ(z), 0.12)); spokes.push(strutM(e.clone().setZ(-1.6), e.clone().setZ(1.6), 0.16)); }
      wheel.add(Object.assign(new T.InstancedMesh(geo, metal(0xdfe4ee), spokes.length), { frustumCulled: false })); spokes.forEach((m, k) => wheel.children[wheel.children.length - 1].setMatrixAt(k, m));
      const hub = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 5, 20).rotateX(Math.PI / 2), neon(0xffe27a)); wheel.add(hub);
      const gond = [], gM = [0xff2e9a, 0x2fd5ff, 0xffe27a, 0x7affc8].map(c => metal(c, { emissive: c, emissiveIntensity: 0.45, metalness: 0.3 }));
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, g = new T.Group(); g.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); const cab = new T.Mesh(new T.BoxGeometry(3, 3.2, 2.6), gM[k % 4]); cab.position.y = -2.4; g.add(cab); const win = new T.Mesh(new T.BoxGeometry(3.05, 1.2, 2.65), neon(0xfff2c8)); win.position.y = -2.0; g.add(win); wheel.add(g); gond.push(g); }
      const legM = metal(0xdfe4ee); for (const z of [-4, 4]) for (const s of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(0.7, 1, 1, 8), legM); leg.applyMatrix4(strutM(V(s * 20, 0, z * 1.4), V(0, H, z), 1)); root.add(leg); }
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff66c0, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0.5 })); halo.scale.set(R * 3.2, R * 3.2, 1); halo.position.y = H; root.add(halo);
      ups.push(t => { wheel.rotation.z = t * 0.09; for (const g of gond) g.rotation.z = -wheel.rotation.z; rimM.color.setHSL((t * 0.05) % 1, 1, 0.6); rim2M.color.setHSL((t * 0.05 + 0.5) % 1, 1, 0.6); }); } }

  // Feuerwerk über dem Park: vier Raketen im Wechsel, Funken fallen und verglühen
  { const NB = 4, NP = 110, bursts = [];
    for (let k = 0; k < NB; k++) { const g = new T.BufferGeometry(), pos = new Float32Array(NP * 3); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      const m = new T.PointsMaterial({ size: 3.4, map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, sizeAttenuation: true }); const p = new T.Points(g, m); p.frustumCulled = false; group.add(p);
      bursts.push({ p, pos, vel: new Float32Array(NP * 3), life: 0, next: 2 + k * 2.3 }); }
    let n = 0;
    ups.push((t, dt) => { for (const B of bursts) {
      if (B.life <= 0) { B.next -= dt; B.p.visible = false; if (B.next > 0) continue; n++; B.life = 1; B.next = 3 + hash(n) * 5; B.p.visible = true; B.p.material.color.setHSL(hash(n * 3.1), 1, 0.62);
        const c = toW(L * (0.15 + 0.7 * hash(n * 1.7)), 150 + 120 * hash(n * 2.3), 95 + 75 * hash(n * 5.9));
        for (let i = 0; i < NP; i++) { const u = hash(n * 13 + i) * 2 - 1, a = hash(n * 7 + i * 3) * TAU, r = Math.sqrt(1 - u * u), sp = 20 + 14 * hash(i + n); B.pos[i * 3] = c.x; B.pos[i * 3 + 1] = c.y; B.pos[i * 3 + 2] = c.z; B.vel[i * 3] = Math.cos(a) * r * sp; B.vel[i * 3 + 1] = u * sp; B.vel[i * 3 + 2] = Math.sin(a) * r * sp; } }
      B.life -= dt * 0.42; const dr = Math.exp(-dt * 1.3);
      for (let i = 0; i < NP * 3; i += 3) { B.vel[i] *= dr; B.vel[i + 1] = B.vel[i + 1] * dr - 7 * dt; B.vel[i + 2] *= dr; B.pos[i] += B.vel[i] * dt; B.pos[i + 1] += B.vel[i + 1] * dt; B.pos[i + 2] += B.vel[i + 2] * dt; }
      B.p.geometry.attributes.position.needsUpdate = true; B.p.material.opacity = Math.max(0, Math.min(1, B.life * 1.6)); } }); }

  // Drohnen-Show am Ende der langen Geraden: Lichtpunkte bilden einen Schriftzug und funkeln
  { const W = 220, H = 46, cv = document.createElement('canvas'); cv.width = 220; cv.height = 46; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WATTZZZ UP', 110, 25);
    const d = x.getImageData(0, 0, 220, 46).data, pts = [], ph = []; for (let py = 0; py < 46; py += 2) for (let px = 0; px < 220; px += 2) if (d[(py * 220 + px) * 4 + 3] > 128) { pts.push(px - W / 2, H - py, 0); ph.push(hash(px * 31 + py)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('aPh', new T.Float32BufferAttribute(ph, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 } },
      vertexShader: 'attribute float aPh; uniform float uT; varying float vK; varying float vH; void main(){ vK = 0.55 + 0.45 * sin(uT * 3.0 + aPh * 40.0); vH = aPh; vec3 p = position; p.y += sin(uT * 0.8 + position.x * 0.03) * 2.0; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = 900.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uT; varying float vK; varying float vH; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; vec3 c = 0.5 + 0.5 * cos(6.2832 * (uT * 0.05 + vH * 0.15 + vec3(0.0, 0.33, 0.67))); gl_FragColor = vec4((c * 0.7 + 0.5) * pow(max(0.0, 1.0 - r), 1.6) * vK * 1.6, 1.0); }' });
    const p = new T.Points(g, m); p.frustumCulled = false; const c = toW(L + 330, 40, 70); p.position.copy(c); p.rotation.y = yawB + Math.PI; p.scale.setScalar(1.25); group.add(p);
    ups.push(t => { m.uniforms.uT.value = t; }); }

  // Luftschiff mit Leuchtschrift kreist über der Strecke
  { const ship = new T.Group(), hull = new T.Mesh(new T.SphereGeometry(1, 28, 18), metal(0xe9ecf4, { roughness: 0.35, metalness: 0.5 })); hull.scale.set(34, 9, 9); ship.add(hull);
    const gon = new T.Mesh(new T.BoxGeometry(9, 2.4, 3), metal(0x22252e)); gon.position.y = -9.6; ship.add(gon); const gw = new T.Mesh(new T.BoxGeometry(9.1, 0.9, 3.05), neon(0xfff2c8)); gw.position.y = -9.3; ship.add(gw);
    for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const fin = new T.Mesh(new T.BoxGeometry(9, 7, 0.5), metal(0xd8233a, { emissive: 0x40060c })); fin.position.set(-29, Math.cos(r) * 6, Math.sin(r) * 6); fin.rotation.x = r; ship.add(fin); }
    const tx = ctex(512, 96, (x, w, h) => { x.fillStyle = '#0a0c16'; x.fillRect(0, 0, w, h); x.font = '900 64px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe27a'; x.shadowColor = '#ff9a1f'; x.shadowBlur = 14; x.fillText('YAS MARINA GP', w / 2, h / 2 + 4); });
    for (const s of [-1, 1]) { const led = new T.Mesh(new T.PlaneGeometry(40, 7.5), neon(0xffffff, { map: tx })); led.position.set(0, 0, s * 8.4); led.rotation.y = s > 0 ? 0 : Math.PI; ship.add(led); }
    const nav = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff3030, depthWrite: false, blending: T.AdditiveBlending, fog: false })); nav.scale.set(10, 10, 1); nav.position.y = -11.5; ship.add(nav);
    group.add(ship); const R = Math.max(b.bx1 - b.bx0, b.bz1 - b.bz0) * 0.42;
    ups.push(t => { const a = t * 0.035; ship.position.set(CX + Math.cos(a) * R, 150 + 8 * Math.sin(t * 0.3), CZ + Math.sin(a) * R * 0.8); ship.rotation.y = -a - Math.PI / 2; nav.material.opacity = 0.4 + 0.6 * (Math.sin(t * 4) > 0.3 ? 1 : 0); }); }

  // Videowände an der Strecke: laufende Leuchtschrift auf zwei Masten
  { const texts = ['YAS MARINA GP', 'WATTZZZ UP', 'TEMPO 70 · SECTION CONTROL', '50 MÜNZEN = BOOST'], cols = ['#ff2e9a', '#2fd5ff', '#ffb020', '#7affc8'], poleM = metal(0x2a2e3c);
    [0.11, 0.33, 0.5, 0.79].forEach((f, k) => { for (const tryS of [f, f + 0.02, f - 0.02, f + 0.04]) for (const side of [-1, 1]) { const A = track.at(tryS * track.LEN, a0), o = side * (RUN + 11), x = A.x + A.lx * o, z = A.z + A.lz * o; if (!Y.free(x, z, 9)) continue;
      Y.placed.push([x, z, 12]); const tex = ctex(1024, 192, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0b0d18'); g.addColorStop(0.5, '#1a1440'); g.addColorStop(1, '#0b0d18'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = cols[k]; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); c.font = '900 104px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = cols[k]; c.shadowBlur = 24; c.fillStyle = '#fff'; c.fillText(texts[k], w / 2, h / 2 + 6, w - 60); });
      tex.wrapS = T.RepeatWrapping; const y0 = Y.groundH(x, z), yaw = Math.atan2(-side * A.lx, -side * A.lz), wall = new T.Group(); wall.position.set(x, y0, z); wall.rotation.y = yaw; group.add(wall);
      const scr = new T.Mesh(new T.PlaneGeometry(30, 7), neon(0xffffff, { map: tex })); scr.position.y = 13; wall.add(scr); const back = new T.Mesh(new T.BoxGeometry(31, 8, 0.8), poleM); back.position.set(0, 13, -0.5); wall.add(back);
      for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.4, 0.55, 10, 8), poleM); p.position.set(s * 11, 5, -0.5); wall.add(p); }
      ups.push(t => { tex.offset.x = (t * 0.03 * (k % 2 ? 1 : -1)) % 1; }); return; } }); }

  // Lichterketten oben am Fangzaun (beide Seiten, rund um die Strecke)
  { const mats = [], cols = [], pal = [0xfff2c8, 0x2fd5ff, 0xff2e9a, 0xfff2c8, 0xffe27a], q = new T.Quaternion(), sc = V(0.17, 0.17, 0.17); let n = 0;
    for (let s = 0; s < track.LEN; s += 7) { const A = track.at(s, a0); for (const side of [-1, 1]) { const o = side * (RUN + 0.2); mats.push(new T.Matrix4().compose(V(A.x + A.lx * o, (A.y || 0) + 4.35 - 0.25 * Math.abs(Math.sin(s * 0.11)), A.z + A.lz * o), q, sc)); cols.push(pal[n++ % pal.length]); } }
    inst(group, new T.SphereGeometry(1, 6, 5), neon(0xffffff), mats, cols); }

  // Blitzlichter der Fotografen auf der Tribüne an Start und Ziel
  { const pos = [], ph = [];
    for (let k = 0; k < 420; k++) { const s = -60 + hash(k * 3.3) * 170, r = Math.floor(hash(k * 7.7) * 9), A = track.at(s, a0), o = RUN + 4.8 + r * 1.6; pos.push(A.x + A.lx * o, (A.y || 0) + 1.9 + r * 0.9, A.z + A.lz * o); ph.push(hash(k * 1.9) * 50); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aPh', new T.Float32BufferAttribute(ph, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'attribute float aPh; uniform float uT; varying float vF; void main(){ float c = uT * 0.35 + aPh; float ph = fract(c); float on = step(fract(sin(floor(c) * 91.7 + aPh * 13.0) * 4375.5), 0.4); vF = on * smoothstep(0.0, 0.01, ph) * (1.0 - smoothstep(0.01, 0.07, ph)); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (260.0 + 500.0 * vF) / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vF; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.98, 0.95) * pow(max(0.0, 1.0 - r), 2.0) * vF * 2.2, 1.0); }' });
    const p = new T.Points(g, m); p.frustumCulled = false; group.add(p); ups.push(t => { m.uniforms.uT.value = t; }); }

  // Beleuchtete Hochhäuser rund um die Strecke: Glasfassaden mit Fenstern, Leuchtkanten, Dachkrone, Warnlicht
  { const winTex = ctex(128, 256, (x, w, h) => { x.fillStyle = '#05060a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let c = 0; c < 12; c++) { const u = hash(r * 17 + c * 3.1); if (u < 0.42) continue; x.fillStyle = u > 0.93 ? '#9fe9ff' : u > 0.7 ? '#ffe9b0' : '#ffcf7a'; x.globalAlpha = 0.45 + 0.55 * hash(r + c * 9.7); x.fillRect(c * 10.6 + 2, r * 8 + 1.5, 7, 5); } x.globalAlpha = 1; });
    winTex.wrapS = winTex.wrapT = T.RepeatWrapping; const edgeC = [0x2fd5ff, 0xff2e9a, 0xffe27a, 0x7affc8];
    let made = 0;
    for (let k = 0; k < 90 && made < 16; k++) { const a = hash(k * 2.7) * TAU, r = 330 + hash(k * 5.3) * 520, x = CX + Math.cos(a) * r * 1.25, z = CZ + Math.sin(a) * r, w = 26 + hash(k * 9.1) * 22, h = 90 + Math.pow(hash(k * 4.4), 1.5) * 190;
      if (!Y.free(x, z, w * 0.9)) continue; Y.placed.push([x, z, w]); made++;
      const geo = new T.BoxGeometry(w, h, w), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 26, uv.getY(i) * h / 60);
      const y0 = Y.groundH(x, z), tw = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x141826, roughness: 0.18, metalness: 0.85, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.95, envMapIntensity: 2.2 })); tw.position.set(x, y0 + h / 2, z); tw.rotation.y = hash(k) * 1.5; group.add(tw);
      const ec = edgeC[made % 4]; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const e = new T.Mesh(new T.BoxGeometry(0.5, h, 0.5), neon(ec)); e.position.set(sx * w / 2, 0, sz * w / 2); tw.add(e); }
      const crown = new T.Mesh(new T.BoxGeometry(w * 0.6, 6, w * 0.6), neon(ec)); crown.position.y = h / 2 + 3; tw.add(crown);
      const mast = new T.Mesh(new T.CylinderGeometry(0.3, 0.5, 22, 6), metal(0x9aa0ae)); mast.position.y = h / 2 + 17; tw.add(mast);
      const bl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff2a2a, depthWrite: false, blending: T.AdditiveBlending, fog: false })); bl.scale.set(12, 12, 1); bl.position.y = h / 2 + 29; tw.add(bl); const ph = hash(k * 8.8) * 6;
      ups.push(t => { bl.material.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2 + ph)); }); } }

  // Dünen in Streckennähe und Kamel-Karawanen (Kevin, 12.12.2026: „bau ein paar dünen und kamele ein in die landschaft“)
  { const sandM = new T.MeshStandardMaterial({ color: 0x77593a, roughness: 1, metalness: 0, envMapIntensity: 0.7 }), crestM = new T.MeshStandardMaterial({ color: 0x8c6c47, roughness: 1, metalness: 0, envMapIntensity: 0.8 });
    let made = 0;
    for (let k = 0; k < 160 && made < 16; k++) { const a = hash(k * 3.9 + 5) * TAU, r = 150 + hash(k * 6.1 + 2) * 520, x = CX + Math.cos(a) * r * 1.3, z = CZ + Math.sin(a) * r, R = 34 + hash(k * 2.3) * 60;
      if (!Y.free(x, z, R * 0.9)) continue; Y.placed.push([x, z, R * 0.8]); made++;
      const y0 = Y.groundH(x, z), h = 7 + hash(k * 8.7) * 13, yaw = hash(k * 1.3) * TAU;
      // Sicheldüne: flache Luvseite, steiler Leehang (Kugelhälfte, einseitig gestaucht), heller Kamm
      const geo = new T.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), lee = px > 0 ? 0.55 : 1.25; p.setXYZ(i, px * lee + 0.12 * Math.sin(pz * 5), py * (1 + 0.12 * Math.sin(pz * 3 + px * 2)), pz * (1 + 0.25 * px * px)); }
      geo.computeVertexNormals(); const d = new T.Mesh(geo, sandM); d.scale.set(R, h, R * 0.75); d.position.set(x, y0 - 0.4, z); d.rotation.y = yaw; d.receiveShadow = true; group.add(d);
      const cr = new T.Mesh(new T.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), crestM); cr.scale.set(R * 0.5, h * 0.55, R * 0.4); cr.position.set(x + Math.cos(yaw) * R * 0.5, y0 - 0.3, z - Math.sin(yaw) * R * 0.5); cr.rotation.y = yaw + 0.5; group.add(cr); }
    // Kamel aus Grundformen (Blickrichtung +x): Rumpf, Höcker, Hals, Kopf, vier Beine mit Gelenk, Schwanz, bunte Decke
    const fur = new T.MeshStandardMaterial({ color: 0xa67c4e, roughness: 0.95, metalness: 0, envMapIntensity: 1 }), furD = new T.MeshStandardMaterial({ color: 0x7c5a36, roughness: 0.95, metalness: 0, envMapIntensity: 1 }), eyeM = new T.MeshBasicMaterial({ color: 0x120c08 });
    const blank = [0xd8233a, 0x1c7fb6, 0xf1a208, 0x12a58c].map(c => new T.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.12 }));
    const ell = (g, m, sx, sy, sz, x, y, z, rz) => { const e = new T.Mesh(new T.SphereGeometry(1, 16, 12), m); e.scale.set(sx, sy, sz); e.position.set(x, y, z); if (rz) e.rotation.z = rz; e.castShadow = true; g.add(e); return e; };
    function camel(n) {
      const g = new T.Group(), sc = 0.9 + hash(n * 5.1) * 0.25;
      ell(g, fur, 1.25, 0.72, 0.56, 0, 1.95, 0); ell(g, fur, 0.55, 0.62, 0.42, -0.1, 2.62, 0); ell(g, furD, 0.5, 0.3, 0.4, -0.1, 3.02, 0);                       // Rumpf, Höcker
      const neck = new T.Mesh(new T.CylinderGeometry(0.2, 0.3, 1.5, 10), fur); neck.position.set(1.4, 2.6, 0); neck.rotation.z = -0.62; neck.castShadow = true; g.add(neck);
      const head = new T.Group(); head.position.set(1.82, 3.3, 0); g.add(head);
      ell(head, fur, 0.44, 0.24, 0.21, 0.22, 0, 0); ell(head, furD, 0.2, 0.15, 0.17, 0.6, -0.06, 0);                                                              // Kopf, Schnauze
      for (const s of [-1, 1]) { ell(head, furD, 0.07, 0.13, 0.05, -0.08, 0.24, s * 0.14); const ey = new T.Mesh(new T.SphereGeometry(0.045, 8, 6), eyeM); ey.position.set(0.3, 0.07, s * 0.19); head.add(ey); }
      const b = new T.Mesh(new T.CylinderGeometry(0.6, 0.72, 0.9, 14, 1, true, Math.PI * 0.08, Math.PI * 0.84), blank[n % 4]); b.rotation.x = Math.PI / 2; b.rotation.z = Math.PI / 2; b.position.set(-0.1, 2.25, 0); b.scale.set(1, 1.05, 1.25); g.add(b);   // Decke über dem Rücken
      const legs = [[0.8, 0.3], [0.8, -0.3], [-0.85, 0.3], [-0.85, -0.3]].map(([x, z], i) => { const hip = new T.Group(); hip.position.set(x, 1.6, z); g.add(hip);
        const up = new T.Mesh(new T.CylinderGeometry(0.14, 0.1, 0.85, 8), fur); up.position.y = -0.42; up.castShadow = true; hip.add(up); const knee = new T.Group(); knee.position.y = -0.84; hip.add(knee);
        const lo = new T.Mesh(new T.CylinderGeometry(0.085, 0.07, 0.78, 8), fur); lo.position.y = -0.38; lo.castShadow = true; knee.add(lo); const foot = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), furD); foot.scale.y = 0.5; foot.position.y = -0.76; knee.add(foot); return { hip, knee, ph: (i === 0 || i === 3) ? 0 : Math.PI }; });
      const tail = new T.Mesh(new T.CylinderGeometry(0.035, 0.02, 0.9, 6), furD); tail.position.set(-1.28, 1.7, 0); tail.rotation.z = -0.25; g.add(tail);
      g.scale.setScalar(sc); return { g, legs, head, neck, ph: hash(n * 7.7) * 6 };
    }
    // Karawanen: drei bis vier Kamele hintereinander, ziehen langsam neben der Strecke hin und her
    let cn = 0;
    [0.07, 0.24, 0.43, 0.6, 0.86].forEach((f, ci) => { for (const side of [-1, 1]) { const A = track.at(f * track.LEN, a0), o = side * (RUN + 24 + hash(ci * 4.4) * 16), x = A.x + A.lx * o, z = A.z + A.lz * o; if (!Y.free(x, z, 14)) continue;
      Y.placed.push([x, z, 16]); const dirX = A.tx, dirZ = A.tz, cams = []; const count = 3 + (ci % 2);
      for (let k = 0; k < count; k++) { const c = camel(cn++); group.add(c.g); cams.push(c); }
      const span = 26, base = { x, z };
      ups.push(t => { const ph = (t * 0.035 + ci * 0.3) % 2, u = ph < 1 ? ph : 2 - ph, fw = ph < 1 ? 1 : -1;                                     // hin und zurück
        cams.forEach((c, k) => { const d = (u - 0.5) * span - fw * k * 4.2, px = base.x + dirX * d, pz = base.z + dirZ * d; c.g.position.set(px, Y.groundH(px, pz), pz); c.g.rotation.y = Math.atan2(-dirZ * fw, dirX * fw);
          const w = t * 2.1 + c.ph + k; c.legs.forEach(l => { l.hip.rotation.z = Math.sin(w + l.ph) * 0.32; l.knee.rotation.z = Math.max(0, Math.sin(w + l.ph + 1.2)) * -0.5; });
          c.head.position.y = 3.3 + Math.sin(w * 2) * 0.05; c.head.rotation.z = Math.sin(w) * 0.06; c.g.position.y += Math.abs(Math.sin(w)) * 0.05; }); });
      return; } }); }

  // Suchscheinwerfer am Hotel
  if (Y.HP) { searchlight(Y.HP.x + 30, 40, Y.HP.z + 20, 0x9fb8ff, 0.5, 0.31, 0.4); searchlight(Y.HP.x - 30, 40, Y.HP.z - 20, 0xff9ad8, 0.6, -0.26, 2.2); }

  return { update(t, dt) { for (const f of ups) f(t, dt); } };
}

// Baut die gemeinsame Reisewelt aus Gelände, Straße und Bausteinen. Der Look liefert das Kit K
// (Materialien, Farben) und Optionen O; zurück kommt W mit update(t, dt).
const THREE = window.THREE;
import { buildRoute, buildTerrain, buildRoadMesh, terrainMaterial, forestMask, fbm, noise, rng, smooth, ellR } from './terrain.js';
import { makeRiderHuman as makeRiderPro } from './rider3.js';
import { makeRider, makeHouse, makeChurch, makeMaypole, plantTrees, makeCow, makePerson, makeCar, makeTownSign, makeInfoBoard, makeBench } from './props.js';

export const VILLAGES = [
  { f: 0.035, name: 'Lindenau', sub: 'Landkreis Talheim' },
  { f: 0.36, name: 'Wiesenthal', sub: 'Gemeinde Auenried' },
  { f: 0.68, name: 'Bergfelden', sub: 'Landkreis Talheim' },
];

export function buildWorld(K, O = {}) {
  const scene = new THREE.Scene();
  const R = rng(17);
  const route = buildRoute({ seed: 5, flatIn: O.flatIn, flatOut: O.flatOut });
  const W = { scene, route, K, O, s: O.start ?? 30, speed: O.speed ?? 9, actors: [], people: [], cows: [] };
  const lane = -1.75; // rechte Fahrspur (side zeigt nach links)
  const place = (obj, s, off, yaw = 0) => {
    const a = route.at(s); const p = a.p.clone().addScaledVector(a.side, off);
    p.y = route.groundY(p.x, p.z); obj.position.copy(p);
    obj.rotation.y = Math.atan2(-a.t.x, -a.t.z) + yaw; return a;
  };

  const vil = VILLAGES.map(v => { const s = v.f * route.len; return { ...v, s, c: route.at(s).p, r: 90 }; });
  W.villages = vil;

  // Gelände und Straße
  const tgeo = buildTerrain(route, { villages: vil, flatIn: O.flatIn, flatOut: O.flatOut, seg: O.terrainSeg || 300 });
  const terrain = new THREE.Mesh(tgeo, terrainMaterial(K.terrainBase(), K.fieldCols, K.fieldDetail ?? 1, K.hedges ?? 1));
  terrain.receiveShadow = true; scene.add(terrain); W.terrain = terrain;
  const road = buildRoadMesh(route, K.roadMat(), { width: 7 }); scene.add(road); W.road = road;

  // Leitpfosten
  {
    const pts = [];
    for (let s = 0; s < route.len; s += 50) for (const off of [-4.3, 4.3]) {
      if (vil.some(v => Math.abs(((s - v.s + route.len * 1.5) % route.len) - route.len / 2) < 85)) continue;
      const a = route.at(s + (off > 0 ? 25 : 0)); const p = a.p.clone().addScaledVector(a.side, off); p.y = route.groundY(p.x, p.z); pts.push(p);
    }
    const o = new THREE.Object3D();
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.0, 0.12).translate(0, 0.5, 0), K.mat('post'), pts.length);
    const band = new THREE.InstancedMesh(new THREE.BoxGeometry(0.125, 0.22, 0.125).translate(0, 0.78, 0), K.mat('postBand'), pts.length);
    pts.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); post.setMatrixAt(i, o.matrix); band.setMatrixAt(i, o.matrix); });
    post.frustumCulled = band.frustumCulled = false; post.castShadow = true; scene.add(post, band);
  }

  // Bäume: Wälder, Alleen, Einzelbäume
  {
    const list = []; const fol = [].concat(K.col('foliage')), con = [].concat(K.col('conifer'));
    const pickC = (arr, v) => new THREE.Color(arr[Math.floor(R() * arr.length)]).multiplyScalar(0.9 + R() * 0.2 + v);
    const step = O.treeStep || 12;
    for (let x = -1300; x < 1300; x += step) for (let z = -1300; z < 1300; z += step) {
      const px = x + (R() - 0.5) * step, pz = z + (R() - 0.5) * step;
      const nr = route.nearest(px, pz);
      const y = route.groundY(px, pz);
      const f = forestMask(px, pz, nr.d, y, vil);
      const lone = nr.d > 18 && ellR(px, pz) < 850 && R() < 0.004 && !vil.some(v => Math.hypot(px - v.c.x, pz - v.c.z) < v.r);
      if ((f > 0.45 && R() < f * 0.85) || lone) {
        const cf = y > 70 || fbm(px * 0.01 + 40, pz * 0.01, 2) > 0.58;
        if (y > 230) continue;
        list.push({ x: px, y, z: pz, s: 0.85 + R() * 0.55, r: R() * 6, kind: cf ? 'con' : 'leaf', c: cf ? pickC(con, 0) : pickC(fol, 0) });
      }
    }
    for (let s = 0; s < route.len; s += 13) {
      if (noise(s * 0.004, 3.3) < 0.6) continue;
      if (vil.some(v => Math.abs(((s - v.s + route.len * 1.5) % route.len) - route.len / 2) < 120)) continue;
      for (const off of [-8.5, 8.5]) { const a = route.at(s); const p = a.p.clone().addScaledVector(a.side, off); list.push({ x: p.x, y: route.groundY(p.x, p.z), z: p.z, s: 1.05 + R() * 0.2, r: R() * 6, kind: 'leaf', c: pickC(fol, 0.05) }); }
    }
    if (list.length > (O.maxTrees || 6000)) list.length = O.maxTrees || 6000;
    plantTrees(K, scene, list, { shadows: !!O.treeShadows });
    W.treeCount = list.length;
  }
  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });

  // Dörfer
  const housePts = [];
  for (const v of vil) {
    for (let ds = -70; ds <= 70; ds += 15 + R() * 6) {
      for (const sd of [-1, 1]) {
        if (R() < 0.15) continue;
        const h = makeHouse(K, R);
        const off = sd * (13 + h.userData.size / 2 + R() * 3);
        const a = place(h, v.s + ds, off);
        h.rotation.y = Math.atan2(-a.side.x * sd, -a.side.z * sd) + (R() - 0.5) * 0.12;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(h.userData.size + 1, 3, h.userData.size + 1), K.mat('stone')); plinth.position.y = -1.45; h.add(plinth);
        scene.add(h); housePts.push([h.position.x, h.position.z, h.userData.size]);
        if (R() < 0.5) { const h2 = makeHouse(K, R); const a2 = place(h2, v.s + ds + 6, sd * (34 + R() * 8)); h2.rotation.y = Math.atan2(-a2.side.x * sd, -a2.side.z * sd) + (R() - 0.5) * 0.4; const pl = plinth.clone(); h2.add(pl); scene.add(h2); housePts.push([h2.position.x, h2.position.z, h2.userData.size]); }
      }
    }
    const gl = [], fol2 = [].concat(K.col('foliage'));
    for (let k = 0; k < 40; k++) {
      const a = route.at(v.s - 90 + R() * 180); const off = (R() < 0.5 ? -1 : 1) * (11 + R() * 50); const p = a.p.clone().addScaledVector(a.side, off);
      if (housePts.some(([x, z, s]) => Math.hypot(p.x - x, p.z - z) < s * 0.8 + 3)) continue;
      gl.push({ x: p.x, y: route.groundY(p.x, p.z), z: p.z, s: 0.7 + R() * 0.5, r: R() * 6, kind: R() < 0.8 ? 'leaf' : 'con', c: new THREE.Color(fol2[Math.floor(R() * fol2.length)]) });
    }
    plantTrees(K, scene, gl, { shadows: !!O.treeShadows });
    const ch = makeChurch(K); const ac = place(ch, v.s + 22, -50); ch.rotation.y = Math.atan2(-ac.side.x, -ac.side.z) + Math.PI / 2; scene.add(ch);
    const mp = makeMaypole(K); place(mp, v.s - 4, -11); scene.add(mp);
    const b = makeBench(K); place(b, v.s + 6, -6.5, Math.PI / 2); scene.add(b);
    for (let k = 0; k < 7; k++) { const p = makePerson(K, R); place(p, v.s - 40 + R() * 80, (R() < 0.5 ? -1 : 1) * (5.5 + R() * 3)); p.rotation.y += Math.PI / 2 * (p.position.x > 0 ? 1 : -1); scene.add(p); W.people.push(p); }
    const sIn = makeTownSign(K, v.name, v.sub); place(sIn, v.s - 85, -5.2); scene.add(sIn);
    const sOut = makeTownSign(K, v.name, v.sub); place(sOut, v.s + 85, 5.2, Math.PI); scene.add(sOut);
  }

  // Kuhweiden
  for (const f of [0.12, 0.22, 0.5, 0.82, 0.93]) {
    const a = route.at(f * route.len); const sd = R() < 0.5 ? -1 : 1;
    for (let k = 0; k < 7; k++) {
      const cw = makeCow(K, R); const p = a.p.clone().addScaledVector(a.side, sd * (28 + R() * 40)).addScaledVector(a.t, (R() - 0.5) * 50);
      p.y = route.groundY(p.x, p.z); cw.position.copy(p); cw.rotation.y = R() * 6; scene.add(cw); W.cows.push(cw);
    }
  }

  // Info-Tafel am Aussichtspunkt
  { const ib = makeInfoBoard(K, ['Etappe 4 · Voralpenland', 'Aussichtspunkt Falkenkopf  1,2 km', 'Höhe 642 m  ·  noch 23 km bis Bergfelden']); place(ib, route.len * 0.2, -6.2, -0.5); scene.add(ib);
    const ib2 = makeInfoBoard(K, ['Wiesenthal · Ortsgeschichte', 'Erste Erwähnung 1141', 'Sehenswert: Kirche St. Veit, Mühle']); place(ib2, vil[1].s - 60, -6.4, -0.5); scene.add(ib2); }

  // Fahrerin und Mitfahrende
  const mkR = O.pro ? makeRiderPro : makeRider;
  W.rider = mkR(K, O.rider || {}); scene.add(W.rider);
  const mates = (O.mates ?? [{ ds: 18, off: -1.2, jersey: K.col('mateA'), jersey2: 0xffffff, style: 1, helmet: 0x1a1a1a, number: 12 }, { ds: 26, off: -2.3, jersey: K.col('mateB'), jersey2: 0x4fd0e0, style: 2, helmet: 0xffffff, number: 41 }, { ds: 70, off: -1.6, jersey: K.col('mateC'), jersey2: 0x1a1a1a, style: 0, helmet: 0xf2c230, number: 8 }]);
  W.mates = mates.map((m, i) => { const r = mkR(K, { jersey: m.jersey, jersey2: m.jersey2, style: m.style, helmet: m.helmet, number: m.number, sock: 0xffffff, lowDetail: true, body: m.body ?? (i % 2 ? 'frau' : 'mann'), hair: m.hair ?? (i % 2 ? 'zopf' : 'kurz'), skin: m.skin ?? [0xd9a27e, 0xf1c8a8, 0x8a5a3c, 0xc48a66][i % 4], hairColor: [0x2a1c14, 0x8a5a30, 0x1a1412, 0x6a4a2a][i % 4] }); scene.add(r); return { r, ...m, ph: i * 1.3 }; });

  // Gegenverkehr
  const carCols = [].concat(K.col('carBody'));
  W.cars = [0, 1, 2, 3].map(i => { const c = makeCar(K, R, carCols[i % carCols.length]); scene.add(c); return { c, s0: i * route.len / 4, v: 17 + i * 2 }; });

  const tmpA = new THREE.Vector3();
  W.riderPos = new THREE.Vector3(); W.riderDir = new THREE.Vector3();
  const placeRider = (r, s, off, t, dist, st) => {
    const a = route.at(s), b = route.at(s + 2), c = route.at(s - 2);
    const p = a.p.clone().addScaledVector(a.side, off); p.y = a.p.y + 0.06;
    r.position.copy(p); r.rotation.order = 'YXZ';
    r.rotation.y = Math.atan2(-a.t.x, -a.t.z); r.rotation.x = Math.atan((b.p.y - c.p.y) / 4);
    // Kurvenlage aus der Krümmung und dem Tempo
    const t1 = route.at(s - 6).t, t2 = route.at(s + 6).t, k = (t1.z * t2.x - t1.x * t2.z) / 12;
    const leanT = Math.max(-0.42, Math.min(0.42, Math.atan(W.speed * W.speed * k / 9.81)));
    st.lean = (st.lean ?? 0) + (leanT - (st.lean ?? 0)) * 0.08;
    r.rotation.z = st.lean;
    r.userData.update(dist, t, st);
    return a;
  };
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const env = (x, a, b, e = 0.6) => sm(a, a + e, x) * (1 - sm(b - e, b, x)); // weiches Ein/Aus im Fenster [a,b]
  const grade = s => (route.at(s + 6).p.y - route.at(s - 6).p.y) / 12;
  const mod = v => ((v % route.len) + route.len) % route.len;
  const ease = (st, key, target, rate, dt) => { st[key] = (st[key] ?? 0) + (target - (st[key] ?? 0)) * Math.min(1, dt * rate); return st[key]; };
  // Verhalten: Wiegetritt am Berg und bei Antritten, Hocke bergab, Trinken, Umschauen, Winken
  const behave = (t, s, ph, st, dt) => {
    const g = grade(s);
    ease(st, 'tuck', g < -0.03 ? 1 : 0, 2, dt);
    const want = Math.max(g > 0.03 ? 1 : 0, env((t + ph) % 47, 30, 37)) * (1 - st.tuck);
    ease(st, 'stand', want, 3, dt);
    const cad = (88 - st.stand * 14) * (1 - st.tuck);
    st.crank = (st.crank ?? ph) + dt * cad / 60 * Math.PI * 2;
    const dp = (t + 10 + ph * 3) % 53; st.drink = dp < 4.5 && st.stand < 0.3 && st.tuck < 0.2 ? dp / 4.5 : 0;
    st.look = env((t + ph * 2) % 23, 12, 14.5) * (ph % 2 ? -0.9 : 0.9);
    st.wave = W.inVillage ? env((t + ph) % 9, 1, 3.5) : 0;
    return st;
  };
  W.riderState = {}; W.mates.forEach((m, i) => { m.st = {}; m.k = i; });
  W.speed = W.speed || 9;
  const SLOTS = O.mateSlots || [8.4, 6.3, 4.2, 2.1], P = 15; // Windschatten-Reihe vor der Fahrerin, Führung wechselt alle 15 s
  W.update = (t, dt) => {
    const d = dt || 0.016;
    const g = grade(W.s);
    W.speed += (Math.max(5, Math.min(16, 9 - g * 70)) - W.speed) * Math.min(1, d * 0.8);
    W.s += W.speed * dt;
    const a = placeRider(W.rider, W.s, lane, t, W.s, behave(t, W.s, 0, W.riderState, d));
    W.riderPos.copy(W.rider.position); W.riderDir.copy(a.t); W.riderSide = a.side;
    const n = Math.floor(t / P), f = sm(P - 3.5, P, t % P);
    for (const m of W.mates) {
      const j0 = ((m.k - n) % 4 + 4) % 4, j1 = ((m.k - n - 1) % 4 + 4) % 4;
      const ds = SLOTS[j0] + (SLOTS[j1] - SLOTS[j0]) * f;
      const off = lane + (j0 === 0 ? Math.sin(f * Math.PI) * 1.15 : 0) + Math.sin(t * 0.3 + m.k) * 0.08;
      placeRider(m.r, W.s + ds, off, t * 1.01 + m.k * 0.37, W.s + ds, behave(t, W.s + ds, m.k + 1, m.st, d));
    }
    for (const c of W.cars) {
      const s = c.s0 - t * c.v; const ca = route.at(s);
      const p = ca.p.clone().addScaledVector(ca.side, 1.8); p.y = ca.p.y + 0.06; c.c.position.copy(p);
      c.c.rotation.y = Math.atan2(-ca.t.x, -ca.t.z); c.c.userData.update(t * c.v);
    }
    for (const cw of W.cows) cw.userData.update(t);
    for (const p of W.people) p.userData.update(t, tmpA.subVectors(p.position, W.riderPos).length() < 40);
    // Ort und Höhe für Anzeigen
    W.km = (37.4 + W.s / 1000);
    W.alt = Math.round(520 + a.p.y * 1.6);
    let near = null; for (const v of vil) { const d = ((W.s - v.s) % route.len + route.len * 1.5) % route.len - route.len / 2; if (d > -90 && d < 90) near = v; }
    W.inVillage = near;
    let nv = null, nd = 1e9; for (const v of vil) { const d = ((v.s - W.s) % route.len + route.len) % route.len; if (d < nd) { nd = d; nv = v; } }
    W.nextVillage = nv; W.nextDist = nd;
  };
  W.update(0, 0);
  return W;
}

// Kamera folgt der Fahrerin weich (Abstand nach hinten, Höhe, seitlich, Blick nach vorn)
export function followCam(cam, W, o, dt) {
  const back = o.back ?? 7, up = o.up ?? 2.6, side = o.side ?? 1.2, ahead = o.ahead ?? 8, lookUp = o.lookUp ?? 1.2;
  const a = W.route.at(W.s - back), f = W.route.at(W.s + ahead);
  const want = a.p.clone().addScaledVector(a.side, -1.75 + side); want.y = Math.max(a.p.y, W.route.groundY(want.x, want.z)) + up;
  const look = f.p.clone().addScaledVector(f.side, -1.75 + (o.lookSide ?? 0)); look.y += lookUp;
  if (!cam.userData.init || dt === 0) { cam.position.copy(want); cam.userData.look = look.clone(); cam.userData.init = true; }
  const k = 1 - Math.exp(-dt * (o.stiff ?? 3));
  cam.position.lerp(want, k); cam.userData.look.lerp(look, k);
  cam.lookAt(cam.userData.look);
}

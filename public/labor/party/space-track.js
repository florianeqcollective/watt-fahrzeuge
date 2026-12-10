// Raumstrecken (Grand Prix Raumfahrt): vier Strecken aus space-world.js als normale Strecken des Spiels.
// Gefahren wird mit den Fahrzeugen und der Rennlogik des Spiels. Nur hier: Raketenstart (50 bis 70 % FTP), Section-Control mit Polizei,
// ein Boost-Streifen je Runde, UFO-Jagd auf der Mondbasis (ab 100 % FTP entkommt man). Testtasten im Solo-Rennen: U (UFO), B (Blitzer).
import { LAP_M, W, ZONES, TRACKS as SPACE, SUN_DIR, buildTrack as buildPath, buildTrackMesh, buildSky, buildZones, buildUfo, buildSection, buildBoostPad, UPDATERS, SECTION, SHARED, SPIN_TIME } from './space-world.js';
import { Ship } from './space-ships.js';
import { strength } from './config.js';
import { SUN_OFFSET } from './shadows.js';
const T = THREE;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Einträge für die Streckenliste des Spiels (tracks.js hängt sie an). ctrl: Umriss für die kleine Karte in der Streckenwahl.
const BLURB = {
  stadt: 'Hochhausschluchten und Orbitalstation. Raketenstart, Section-Control mit Polizei, Boost-Streifen.',
  mond: 'Krater, Kuppeln und ein UFO, das dich wegbeamen will: ab 100 % FTP entkommst du.',
  mine: 'Vom Asteroidengürtel in die leuchtende Kristallhöhle. Section-Control und Boost-Streifen.',
  pilz: 'Schwebende Inseln über einem grünen Gasriesen. Das Finale zählt doppelt.'
};
export const SPACE_DEFS = SPACE.map((d, i) => {
  const S = d.shape, ctrl = [];
  for (let k = 0; k < 28; k++) { const a = -k / 28 * Math.PI * 2, w = 1 + S.m * Math.sin(S.p * a + S.ph); ctrl.push([S.a * Math.sin(a) * w, -S.b * Math.cos(a) * w + S.b]); }   // nur der Umriss für die kleine Karte, Maßstab egal
  return { id: 'space-' + d.id, space: i, name: d.name, biome: 'space', blurb: BLURB[d.id] || d.sub, road: W / 2, lapLen: LAP_M, lapRef: 132, easyEngine: true, defaultNight: true, ctrl };
});

export function buildSpaceTrack(def) {
  const D = SPACE[def.space], tr = buildPath(D), group = new T.Group();
  const n0 = UPDATERS.length;
  const trackG = buildTrackMesh(tr, group);
  const shadowCatch = new T.Mesh(trackG.children[0].geometry, new T.ShadowMaterial({ opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: T.DoubleSide }));
  shadowCatch.receiveShadow = true; shadowCatch.frustumCulled = false; group.add(shadowCatch);
  const sky = buildSky(group), zonesRoot = buildZones(tr, group);
  const SC = { s0: tr.sOfIndex(SECTION.from), s1: tr.sOfIndex(SECTION.to), kmh: 70, limit: 70 / 3.6, tol: 3 / 3.6, maxPen: 30, after: 55 };
  const scProps = buildSection(tr, group, SC.s0, SC.s1, SC.kmh);
  const BOOST_S = tr.sOfIndex(0.86); buildBoostPad(tr, group, BOOST_S);
  const police = new Ship(15, 0x2a6cff, { police: true, avatar: 2 }); group.add(police.root);
  const ufoObj = buildUfo(false); group.add(ufoObj);
  const mond = zonesRoot.userData.mond, ufoHome = mond ? mond.base.clone().add(new T.Vector3(0, 46, 0)) : tr.P[0].clone().addScaledVector(tr.Rt[0], 90).add(new T.Vector3(0, 70, 0)); ufoObj.position.copy(ufoHome);
  const scouts = mond ? [0, 1, 2, 3].map(() => { const u = buildUfo(true); u.scale.setScalar(0.5); group.add(u); return u; }) : [];
  const updaters = UPDATERS.splice(n0);     // bewegte Szenen dieser Strecke; laufen nur, solange sie gefahren wird

  const LEN = tr.L, wrap = s => ((s % LEN) + LEN) % LEN;
  const F = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 }, F2 = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 };
  const T0 = {};
  // Schnittstelle der Rennlogik. Zusätzlich ly (Höhenanteil quer, wegen der Überhöhung) und roll (Querneigung der Fahrbahn).
  function at(s, o) {
    o = o || T0; tr.frame(s, F2);
    o.x = F2.p.x; o.y = F2.p.y + 0.02; o.z = F2.p.z; const l = Math.hypot(F2.t.x, F2.t.z) || 1; o.tx = F2.t.x / l; o.tz = F2.t.z / l;
    o.lx = -F2.r.x; o.lz = -F2.r.z; o.ly = -F2.r.y; o.roll = Math.asin(clamp(F2.r.y, -1, 1)); o.yaw = Math.atan2(-o.tx, -o.tz);
    o.ks = tr.KS[Math.floor(wrap(s))]; o.g = F2.t.y; return o;
  }
  const kmaxAhead = (s, dist) => { let m = 0; for (let d = 0; d < dist; d += 4) m = Math.max(m, Math.abs(tr.KS[Math.floor(wrap(s + d))])); return m; };
  // Punkt auf der Fahrbahn: lat wie in der Rennlogik (links positiv), h über der Fahrbahn
  const point = (s, lat, h, out) => { tr.frame(s, F2); return out.copy(F2.p).addScaledVector(F2.r, -lat).addScaledVector(F2.up, h || 0); };

  // Karte und Höhenprofil für die Anzeige
  const HS = new Float32Array(LEN); let hMin = 1e9, hMax = -1e9, gMax = 0, kMax = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  tr.P.forEach((p, i) => { HS[i] = p.y; hMin = Math.min(hMin, p.y); hMax = Math.max(hMax, p.y); gMax = Math.max(gMax, Math.abs(tr.T[i].y)); kMax = Math.max(kMax, Math.abs(tr.KS[i])); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
  const msc = Math.max(x1 - x0, z1 - z0);
  const mini = (x, z, w, h, pad) => [pad + (x - x0) / msc * (w - 2 * pad) + ((w - 2 * pad) - (x1 - x0) / msc * (w - 2 * pad)) / 2, pad + (z - z0) / msc * (h - 2 * pad) + ((h - 2 * pad) - (z1 - z0) / msc * (h - 2 * pad)) / 2];
  function drawMini(c, w, h, pad, col) {
    c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < LEN; i += 4) { const q = mini(tr.P[i].x, tr.P[i].z, w, h, pad); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath();
    c.strokeStyle = '#07030f'; c.lineWidth = 9; c.stroke(); c.strokeStyle = col; c.lineWidth = 5; c.stroke();
    // Section-Control blau wie auf der Fahrbahn
    c.beginPath(); for (let i = SC.s0; i <= SC.s1; i += 3) { const q = mini(tr.P[i].x, tr.P[i].z, w, h, pad); if (i === SC.s0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.strokeStyle = '#3aa0ff'; c.lineWidth = 5; c.stroke();
    const s = mini(tr.P[0].x, tr.P[0].z, w, h, pad); c.fillStyle = '#fff'; c.fillRect(s[0] - 2, s[1] - 6, 4, 12);
  }

  // ---------- Licht, Himmel, Dunst je Zone ----------
  const zc = { top: new T.Color(), mid: new T.Color(), low: new T.Color(), fog: new T.Color(), key: new T.Color(), hs: new T.Color(), hg: new T.Color() };
  const ZT = ZONES.map(Z => ({ top: new T.Color(Z.sky[0]), mid: new T.Color(Z.sky[1]), low: new T.Color(Z.sky[2]), fog: new T.Color(Z.fog), key: new T.Color(Z.key), hs: new T.Color(Z.hemi[0]), hg: new T.Color(Z.hemi[1]), amb: Z.amb == null ? 0.5 : Z.amb }));
  let ambI = 0.5;
  const applyZone = (z, k) => { for (const key in zc) zc[key].lerp(ZT[z][key], k); ambI += (ZT[z].amb - ambI) * k; };
  let X = null;     // Zustand des laufenden Rennens (attach bis detach)
  const envScene = new T.Scene(); envScene.add(new T.Mesh(sky.geometry, sky.material));
  const envLights = [1, -1].map(y => { const b = new T.Mesh(new T.SphereGeometry(300, 12, 8), new T.MeshBasicMaterial()); b.position.copy(SUN_DIR).multiplyScalar(y * 3000); envScene.add(b); return b; });
  function updateEnv() {
    const u = sky.material.uniforms; u.uTop.value.copy(zc.top); u.uMid.value.copy(zc.mid); u.uLow.value.copy(zc.low);
    envLights[0].material.color.copy(zc.key); envLights[1].material.color.copy(zc.low);
    X.cubeCam.update(X.renderer, envScene);
    const rt = X.pmrem.fromCubemap(X.cubeRT.texture); if (X.envRT) X.envRT.dispose(); X.envRT = rt; X.scene.environment = rt.texture;
  }
  function light(dt, z) {
    applyZone(z, damp(0.8, dt));
    const u = sky.material.uniforms; u.uTop.value.copy(zc.top); u.uMid.value.copy(zc.mid); u.uLow.value.copy(zc.low);
    X.scene.fog.color.copy(zc.fog); SHARED.uFogColor.value.copy(zc.fog); X.scene.background = X.scene.fog.color;
    X.hemi.color.copy(zc.hs); X.hemi.groundColor.copy(zc.hg); X.sun.color.copy(zc.key); X.hemi.intensity = ambI; X.sun.intensity = 1.15 + (0.5 - ambI) * 1.6;
    SHARED.uLight.value.copy(SUN_DIR); SHARED.uSkyA.value.copy(zc.mid); SHARED.uSkyB.value.copy(zc.low); SHARED.uKeyCol.value.copy(zc.key);
    X.envT -= dt; if (X.envT <= 0) { updateEnv(); X.envT = 0.6; }
    sky.position.copy(X.camera.position);
  }

  // ---------- Anzeige: eine kleine Tafel oben (Section-Control, UFO) und der Blitz ----------
  let bar = null, flash = null;
  function dom() {
    if (bar) return;
    bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:50%;top:calc(118px*var(--u,1));transform:translateX(-50%);z-index:30;display:none;padding:8px 16px;border-radius:14px;background:rgba(12,16,40,.86);color:#eaf4ff;font:600 15px system-ui,sans-serif;text-align:center;min-width:260px;border:2px solid #3aa0ff';
    flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:29;background:#fff;opacity:0;pointer-events:none';
    document.body.append(bar, flash);
  }
  const say = (txt, kind) => X.race.emit(txt, kind || 'info', X.me);
  const big = txt => X.hud.countdown(txt);

  // ---------- Raketenstart ----------
  function rocketStart(dt) {
    const me = X.me, race = X.race;
    if (race.t < 0) { if (race.t > -1) { X.startAcc += me.last.r * dt; X.startN += dt; } if (race.t > -2.2 && !X.startHint) { X.startHint = true; say('Antreten für den Raketenstart: ab 50 % FTP'); } }
    else if (!X.started) {
      X.started = true; const avg = X.startAcc / Math.max(X.startN, 1e-3), q = clamp((avg - 0.5) / 0.2, 0, 1);
      if (avg >= 0.5) { me.fx.boost = 0.9 + 0.9 * q; me.fx.boostK = 0.4 + 0.5 * q; say(q >= 1 ? 'Raketenstart!' : 'Guter Start!', 'reward'); }
    }
  }

  // ---------- UFO-Jagd ----------
  const hasUfo = tr.Z.includes(5), UFO_S0 = tr.sOfIndex(0.3), UFO_S1 = tr.sOfIndex(0.52), UFO_GAP0 = 24, UFO_FREE = 46;
  function ufoStep(dt) {
    const me = X.me, race = X.race, ufo = X.ufo; if (race.t < 0 || me.finished) return;
    const w = wrap(me.s); ufo.t += dt;
    if (ufo.mode === 'idle' && (ufo.force || (hasUfo && w >= UFO_S0 && w < UFO_S0 + 50 && ufo.lap !== me.lap))) {
      ufo.until = ufo.force ? me.s + 280 : me.s - w + UFO_S1; ufo.force = false;
      ufo.mode = 'chase'; ufo.t = 0; ufo.gap = UFO_GAP0; ufo.lap = me.lap; big('UFO-ALARM'); say('Entkomm dem Teleport-Schein: mindestens 100 % FTP halten');
    } else if (ufo.mode === 'chase') {
      ufo.gap += clamp((me.last.r - 1.0) * 45, -7, 9) * dt;
      if (ufo.gap <= 0.5) { ufo.mode = 'caught'; ufo.t = 0; big('WEGGEBEAMT'); say('Das UFO hat dich erwischt', 'fail'); }
      else if (ufo.gap >= UFO_FREE || me.s >= ufo.until) {
        ufo.mode = 'leave'; ufo.t = 0; const st = strength(me.p01 || 0); me.fx.boost = 3 * (0.5 + st * 0.6); me.fx.boostK = 0.5 + 0.7 * st;
        big('ENTKOMMEN'); say('Dem UFO entkommen: Boost' + (st > 1.1 ? ' (stark)' : st < 0.6 ? ' (schwach)' : ''), 'reward');
      }
    } else if (ufo.mode === 'caught') {
      const u = ufo.t / 2.2, k = Math.sin(Math.min(1, u) * Math.PI); me.yoff = 6.5 * Math.pow(k, 0.7); me.spin = (me.spin || 0) + dt * 8 * k; me.v = Math.min(me.v, 7);
      if (u >= 1) { ufo.mode = 'leave'; ufo.t = 0; me.yoff = 0; me.spin = 0; }
    } else if (ufo.mode === 'leave' && ufo.t > 3.5) ufo.mode = 'idle';
  }
  const ufoTgt = new T.Vector3(), spotP = new T.Vector3(), vTmp = new T.Vector3();
  function ufoVisual(dt) {
    const ud = ufoObj.userData, tt = SHARED.uTime.value, ufo = X.ufo, me = X.me;
    ud.lights.rotation.y += dt * 2.5; ud.head.rotation.y = Math.sin(tt * 1.3) * 0.6;
    let beam = false, len = 40, k = 0.8;
    if (ufo.mode === 'chase' || ufo.mode === 'caught') {
      point(me.s - (ufo.mode === 'caught' ? 0 : ufo.gap), me.lat, 0.06, spotP);
      ufoTgt.copy(spotP).addScaledVector(F2.up, 12).addScaledVector(F2.t, -3); beam = ufo.t > 0.5 || ufo.mode === 'caught'; len = 13; k = 6;
    } else if (ufo.mode === 'leave') { tr.frame(me.s, F2); ufoTgt.copy(ufoObj.position).addScaledVector(F2.up, 50 * dt).addScaledVector(F2.r, 70 * dt); k = 5; }
    else { ufoTgt.copy(ufoHome).add(vTmp.set(Math.cos(tt * 0.25) * 30, Math.sin(tt * 0.7) * 3, Math.sin(tt * 0.25) * 30)); beam = true; len = 52; }
    ufoObj.position.lerp(ufoTgt, damp(k, dt)); ufoObj.rotation.set(Math.sin(tt * 1.7) * 0.06, 0, Math.cos(tt * 1.3) * 0.06);
    ud.beam.visible = beam; ud.beam.scale.set(1, len, 1); ud.beam.material.uniforms.uA.value = 0.8 + 0.2 * Math.sin(tt * 20);
    const b = mond ? mond.base : ufoHome;
    scouts.forEach((u, i) => { const a = tt * 0.3 + i * 0.6, rr = 190 + i * 15; u.position.set(b.x + Math.cos(a) * rr, b.y + 75 + Math.sin(tt * 0.8 + i) * 8 + i * 5, b.z + Math.sin(a) * rr * 1.4); u.rotation.z = Math.sin(a) * 0.3; u.userData.lights.rotation.y += dt * 4; });
  }

  // ---------- Section-Control mit Polizei, Boost-Streifen ----------
  // Im Schnitt zwischen den beiden Toren höchstens 70 km/h (3 km/h Toleranz). Wer drüber liegt, wird hinter dem zweiten Tor geblitzt,
  // folgt der Polizei in die Parkbucht (rechts) und wartet 1 s je km/h zu viel, höchstens 30 s.
  const BAY = -(W / 2 + 0.7 + SECTION.bayW * 0.5);      // Querlage der Parkbucht in der Zählung der Rennlogik (rechts ist negativ)
  function caught(r, c, txt, over) {
    const base = r.s - wrap(r.s), stop = base + (scProps.b0 + scProps.b1) / 2 - 6, me = X.me;
    c.phase = 'lead'; c.sC = r.s; c.sStop = stop > r.s + 8 ? stop : r.s + 30; c.hold = c.pen = clamp(Math.round(over), 1, SC.maxPen); c.t = 0; X.pol.target = r;
    if (r === me) { X.flashT = 0.5; big('GEBLITZT'); say('Polizei: ' + txt + ' · ' + c.pen + ' s Strafzeit · bitte in die Parkbucht folgen', 'fail'); }
    else if (Math.abs(r.s - me.s) < 140) { X.flashT = 0.25; say(r.name + ' wurde geblitzt (' + txt + ')'); }
  }
  function sectionStep(dt) {
    const race = X.race, me = X.me; if (race.t < 0) return;
    for (const r of race.R) {
      { const a = wrap(r.sPrev == null ? r.s : r.sPrev), b = wrap(r.s); if (!r.finished && a < BOOST_S && b >= BOOST_S && b - a < 5) { const st = strength(r.p01 || 0); r.fx.boost = Math.max(r.fx.boost, 2.2 * (0.5 + st * 0.6)); r.fx.boostK = 0.5 + 0.7 * st; if (r === me) big('BOOST'); } }
      r.sPrev = r.s;
      const c = r.sc || (r.sc = { in: false, t0: 0, s0: 0, hold: 0, hs: 0, avg: 0, risk: false, warned: -1, phase: null });
      if (c.phase === 'lead') {
        r.xoff = (BAY - r.lat) * sst(0.15, 0.9, (r.s - c.sC) / (c.sStop - c.sC));
        r.v = Math.min(r.v, Math.max(3, 1.5 + 0.45 * (c.sStop - r.s)), 11);
        if (r.s >= c.sStop - 0.4) { c.phase = 'wait'; c.hs = r.s; r.v = 0; }
        continue;
      }
      if (c.phase === 'wait') { c.hold -= dt; r.v = 0; r.s = c.hs; r.xoff = BAY - r.lat; if (c.hold <= 0) { c.phase = 'out'; c.t = 0; if (r === me) say('Weiterfahrt frei', 'reward'); } continue; }
      if (c.phase === 'out') { c.t += dt; r.xoff = (BAY - r.lat) * (1 - sst(0, 2.2, c.t)); r.v = Math.min(r.v, 6 + c.t * 7); if (c.t > 2.2) { c.phase = null; r.xoff = 0; } continue; }
      if (r.finished) continue;
      const w = wrap(r.s), inside = w >= SC.s0 && w < SC.s1 + SC.after, measuring = w < SC.s1;
      if (r === me && !inside && c.warned !== r.lap) { const d = SC.s0 - w; if (d > 0 && d < 170) { c.warned = r.lap; say('Section-Control in 150 m: Limit ' + SC.kmh + ' km/h'); } }
      if (inside && measuring && !c.in) { c.in = true; c.fix = false; c.t0 = race.t; c.s0 = r.s; c.risk = !r.isPlayer && Math.random() < 0.16; }
      if (c.in) {
        if (measuring || !c.fix) { c.avg = (r.s - c.s0) / Math.max(0.3, race.t - c.t0); c.fix = !measuring; }      // Schnitt steht fest, sobald das zweite Tor erreicht ist
        if (!r.isPlayer) r.manualR = c.risk || !measuring ? null : (r.v > SC.limit * 0.97 ? 0.3 : 0.62);
        if (!inside) {
          c.in = false; c.fix = false; if (!r.isPlayer) r.manualR = null;
          if (c.avg > SC.limit + SC.tol) caught(r, c, Math.round(c.avg * 3.6) + ' km/h statt ' + SC.kmh, c.avg * 3.6 - SC.kmh);
          else if (r === me) say('Schnitt ' + Math.round(c.avg * 3.6) + ' km/h: sauber durch', 'reward');
        }
      }
    }
  }
  const polT = new T.Vector3(), basis = new T.Matrix4(), back = new T.Vector3();
  function policeVisual(dt) {
    const pol = X.pol, r = pol.target, c = r && r.sc, busy = c && (c.phase === 'lead' || c.phase === 'wait');
    if (busy) point(r.s + 9, r.lat + (r.xoff || 0), 0.02, polT);
    else { polT.copy(scProps.park); tr.frame(scProps.ip, F2); if (r && !c.phase) pol.target = null; }
    pol.pos.lerp(polT, damp(busy ? 4 : 1.2, dt));
    back.copy(F2.t).negate(); basis.makeBasis(F2.r, F2.up, back);
    police.root.position.copy(pol.pos); police.root.quaternion.setFromRotationMatrix(basis);
    police.update({ v: busy ? (r.v || 0) : 0, ax: 0, alat: 0, siren: busy }, dt);
    if (X.flashT > 0) { X.flashT -= dt; flash.style.opacity = clamp(X.flashT * 3, 0, 0.9); } else flash.style.opacity = 0;
  }
  function panel() {
    const me = X.me, c = me.sc, ufo = X.ufo; let h = '';
    if (ufo.mode === 'chase') { const q = clamp(ufo.gap / UFO_FREE, 0, 1), ok = me.last.r >= 1; h = `🛸 UFO-Jagd · mindestens 100 % FTP<div style="margin:6px 0 3px;height:8px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden"><div style="height:100%;width:${q * 100}%;background:${ok ? '#7affc8' : '#ff7a8a'}"></div></div><span style="font-weight:400">${ok ? 'Du ziehst davon' : 'Der Schein holt auf: mehr treten!'}</span>`; }
    else if (c && c.phase === 'wait') h = `🚓 Strafzeit · noch ${Math.max(0, Math.ceil(c.hold))} s<br><span style="font-weight:400">${c.pen} km/h zu schnell</span>`;
    else if (c && c.phase === 'lead') h = '🚓 Der Polizei in die Parkbucht folgen';
    else if (c && c.in && wrap(me.s) < SC.s1) { const bad = c.avg > SC.limit + SC.tol; h = `Section-Control · Limit ${SC.kmh} km/h<br>Schnitt <b style="font-size:22px;color:${bad ? '#ff7a8a' : '#7affc8'}">${Math.round(c.avg * 3.6)}</b> km/h · noch ${Math.max(0, Math.round(SC.s1 - wrap(me.s)))} m<br><span style="font-weight:400">${bad ? 'Zu schnell: Tempo rausnehmen!' : 'Schnitt passt'}</span>`; }
    if (h !== X.panelH) { X.panelH = h; bar.innerHTML = h; bar.style.display = h ? 'block' : 'none'; }
  }

  // ---------- Anschluss ans Spiel ----------
  function theme(n, ctx) { if (!ctx.scene.fog) ctx.scene.fog = new T.Fog(0x40205f, 120, 1500); else { ctx.scene.fog.near = 120; ctx.scene.fog.far = 1500; } }
  function attach(ctx) {
    dom(); theme(true, ctx);
    X = Object.assign({ me: ctx.player, special: !ctx.online, far: ctx.camera.far, envT: 0, envRT: null, startAcc: 0, startN: 0, started: false, startHint: false, flashT: 0, panelH: null,
      ufo: { mode: 'idle', gap: 0, t: 0, lap: 0 }, pol: { target: null, pos: scProps.park.clone() }, camK: 0 }, ctx);
    X.pmrem = new T.PMREMGenerator(ctx.renderer); X.cubeRT = new T.WebGLCubeRenderTarget(128, { generateMipmaps: false }); X.cubeCam = new T.CubeCamera(1, 6000, X.cubeRT);
    ctx.camera.far = 9000; ctx.camera.updateProjectionMatrix(); SUN_OFFSET.copy(SUN_DIR).multiplyScalar(140);
    tr.frame(X.me.s, F); applyZone(F.zone, 1); light(0, F.zone); ufoObj.position.copy(ufoHome);
  }
  function detach() {
    if (!X) return;
    X.camera.far = X.far; X.camera.updateProjectionMatrix(); X.scene.environment = null; X.scene.background = null;
    if (X.envRT) X.envRT.dispose(); X.cubeRT.dispose(); X.pmrem.dispose(); bar.style.display = 'none'; flash.style.opacity = 0; X = null;
  }
  // nach jedem Rechenschritt des Rennens
  function step(dt) { if (!X || !X.special) return; sectionStep(dt); rocketStart(dt); ufoStep(dt); }
  // Auto-Fahrer: hält in der Section-Control das Limit und tritt bei der UFO-Jagd an
  function input(p, mode) { if (!X || !X.special || mode !== 'auto' || X.race.t < 0) return; if (X.ufo.mode === 'chase') p.manualR = 1.1; else if (p.sc && p.sc.in && wrap(p.s) < SC.s1) p.manualR = p.v > SC.limit * 0.97 ? 0.3 : 0.62; }
  function key(k) {
    if (!X || !X.special || X.race.t <= 0) return false; const me = X.me;
    if (k === 'u' || k === 'U') { if (X.ufo.mode === 'idle') X.ufo.force = true; else if (X.ufo.mode === 'chase') X.ufo.gap = 0; return true; }
    if (k === 'b' || k === 'B') { const c = me.sc; if (c && !c.phase) { me.s = me.s - wrap(me.s) + SC.s1 - 22; me.sPrev = me.s; c.in = true; c.fix = false; c.t0 = X.race.t - 1; c.s0 = me.s - 34; } return true; }
    return false;
  }
  function update(px, pz, t, dt) {
    if (!X) return;
    for (const f of updaters) f(SHARED.uTime.value);
    SHARED.uTime.value += dt; SPIN_TIME.value += dt;
    tr.frame(X.me.s, F); light(dt, F.zone); ufoVisual(dt); policeVisual(dt); panel();
  }
  // Bei der UFO-Jagd schaut die Kamera von vorn zurück, damit UFO und Schein zu sehen sind
  const cp = new T.Vector3(), cl = new T.Vector3(), cl0 = new T.Vector3();
  function camFx(camera, pos, dt) {
    if (!X) return; const on = X.ufo.mode === 'chase' || X.ufo.mode === 'caught'; X.camK += ((on ? 1 : 0) - X.camK) * damp(3, dt); if (X.camK < 0.003) return;
    tr.frame(X.me.s, F); cp.copy(pos).addScaledVector(F.t, 12).addScaledVector(F.up, 3.4).addScaledVector(F.r, 4.5); cl.copy(pos).addScaledVector(F.t, -9).addScaledVector(F.up, 3.5);
    cl0.copy(pos).addScaledVector(F.t, 10).addScaledVector(F.up, 1.5); camera.position.lerp(cp, X.camK); camera.lookAt(cl0.lerp(cl, X.camK));
  }
  return { def, group, space: true, skyDome: null, stars: null, jump: null, sprint: null, calm: null, calmFx: null, trainPos: null, N: LEN, LEN, DS: 1, ROAD: W / 2, HS, PTS: tr.P, KS: tr.KS,
    at, kmaxAhead, bumpAt: null, theme, update, drawMini, mini, attach, detach, step, input, key, camFx, sectionAt: SC,
    info: { len: Math.round(LEN), hoehe: +(hMax - hMin).toFixed(1), maxSteigung: +(gMax * 100).toFixed(1), minR: +(1 / kMax).toFixed(1), clear: 0 }, defaultNight: true };
}

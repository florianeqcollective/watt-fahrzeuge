// Yas Marina als Autobahn (Kevin, 12.12.2026: „bau bei yas marina die bessere grafik vom raumcup ein und dreispurig und die
// section control“, „autobahnfeeling mit schleichern, die man überholen muss“).
// Übernimmt aus dem Grand Prix Raumfahrt (space-world.js): Fahrbahn mit drei leuchtenden Spuren, Borde mit Leuchtleisten,
// Portale, Leitplanken, Section-Control mit Radarportalen, Polizei und Parkbucht. Dazu die Schleicher (Logik in traffic.js).
// Die Raumcup-Bauteile erwarten eine Strecke mit 1 m Schrittweite (P, T, Up, Rt je Meter); yasPath() baut sie aus track.at().
import { W, SECTION, SHARED, buildTrackMesh, buildSection } from './space-world.js';
import { Ship } from './space-ships.js';
import { INK } from './vehicles.js';
import { addYasPlus } from './yas-plus.js';
const T = THREE;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Strecke im Format der Raumcup-Bauteile. lift: Höhe der Fahrbahn über dem Gelände.
export function yasPath(track, lift) {
  const L = Math.round(track.LEN), P = [], Tg = [], Up = [], Rt = [], F = [], Z = [], a = {};
  for (let i = 0; i < L; i++) {
    track.at(i * track.LEN / L, a);
    const t = new T.Vector3(a.tx, a.g || 0, a.tz).normalize(), up = new T.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize();
    P.push(new T.Vector3(a.x, (a.y || 0) + lift, a.z)); Tg.push(t); Up.push(up); Rt.push(new T.Vector3().crossVectors(t, up).normalize()); F.push(i / L);
    Z.push(i / L < 0.5 ? 0 : 4); // Leuchtfarbe: erste Hälfte türkis, zweite magenta (weich überblendet)
  }
  const tr = { L, P, T: Tg, Up, Rt, F, Z, KS: new Float32Array(L), jump: { s0: -1e6, s1: -1e6, h: 0 } };
  tr.frame = (s, out) => {
    s = ((s % L) + L) % L; const i = Math.floor(s), j = (i + 1) % L, f = s - i;
    out.p.copy(P[i]).lerp(P[j], f); out.t.copy(Tg[i]).lerp(Tg[j], f).normalize(); out.up.copy(Up[i]).lerp(Up[j], f).normalize(); out.r.copy(Rt[i]).lerp(Rt[j], f).normalize(); out.zone = Z[i]; return out;
  };
  tr.sOfIndex = f => Math.round(f * L) % L;
  return tr;
}

// ---------- Realistischerer Look (Kevin, 12.12.2026: „die grafik noch viel besser und weg vom comic style“) ----------
// Comic-Materialien (Stufen-Schattierung, flache Farben) werden zu Glanzmaterialien mit Licht, Schatten und Himmelsspiegelung.
// Leuchtendes (Fenster, Neon, Schilder) behält sein Leuchten über emissive. Durchsichtiges und Shader bleiben, wie sie sind.
const ENV_K = 2.4; // Himmelslicht kräftig: das Abendrennen soll hell und plastisch wirken, nicht wie Nacht
const isGlow = m => m.toneMapped === false || m.blending === T.AdditiveBlending;
function pbrOf(m, cache) {
  if (cache.has(m)) return cache.get(m);
  let n = null;
  if (m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    const hsl = {}; m.color.getHSL(hsl);
    n = new T.MeshStandardMaterial({ color: m.color, map: m.map || null, emissive: m.emissive || new T.Color(0), emissiveMap: m.emissiveMap || null, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, alphaTest: m.alphaTest,
      roughness: m.metalness != null && m.metalness > 0.5 ? 0.3 : 0.5 + 0.25 * (1 - hsl.s), metalness: m.metalness != null ? m.metalness : (hsl.s < 0.15 && hsl.l > 0.45 ? 0.55 : 0.08), envMapIntensity: ENV_K });
  } else if (m.isMeshBasicMaterial && !m.transparent && !isGlow(m) && m.fog !== false && m.side !== T.BackSide && m.depthWrite !== false) { // Himmel und Leuchtflächen bleiben
    const hsl = {}; m.color.getHSL(hsl);
    if (m.userData && m.userData.matte) n = new T.MeshStandardMaterial({ color: m.color, map: m.map || null, roughness: 0.92, metalness: 0, side: m.side, envMapIntensity: 0.9 });
    else if (m.map) n = new T.MeshStandardMaterial({ color: m.color, map: m.map, emissive: new T.Color(0xffffff), emissiveMap: m.map, emissiveIntensity: 0.55, roughness: 0.7, metalness: 0.05, side: m.side, vertexColors: m.vertexColors, envMapIntensity: 1.1 });
    else if (hsl.l < 0.62 || hsl.s < 0.5) n = new T.MeshStandardMaterial({ color: m.color, roughness: 0.62, metalness: 0.08, side: m.side, vertexColors: m.vertexColors, envMapIntensity: ENV_K });
  }
  cache.set(m, n); return n;
}
export function realLook(root, cache) {
  cache = cache || new Map(); let k = 0;
  root.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    if (o.material === INK || (o.material && o.material.userData && o.material.userData.ink)) { o.visible = false; return; }
    if (Array.isArray(o.material)) { o.material = o.material.map(m => pbrOf(m, cache) || m); return; }
    const n = o.material && pbrOf(o.material, cache); if (n) { o.material = n; k++; }
  });
  return k;
}
// Himmel als Spiegelung (Abendlicht am Golf): Verlauf von Tiefblau über Violett zu Orange, helle Sonne
function skyEnv(renderer, night) {
  const sc = new T.Scene(), geo = new T.SphereGeometry(300, 32, 16);
  const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { n: { value: night ? 1 : 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float n; varying vec3 vP; void main(){ float y = vP.y; vec3 top = mix(vec3(0.16,0.22,0.55), vec3(0.03,0.04,0.12), n), mid = mix(vec3(0.85,0.45,0.55), vec3(0.35,0.18,0.42), n), low = mix(vec3(1.0,0.62,0.32), vec3(0.6,0.3,0.25), n), grd = vec3(0.06,0.06,0.08);'
      + ' vec3 c = y > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, y)) : mix(low, grd, smoothstep(0.0, 0.25, -y)); c = mix(c, low, exp(-abs(y) * 14.0) * 0.8); vec3 sd = normalize(vec3(-0.6, 0.12, -0.75)); c += vec3(1.6,1.0,0.6) * pow(max(dot(vP, sd), 0.0), 220.0) * (1.0 - n * 0.7); gl_FragColor = vec4(c, 1.0); }' });
  sc.add(new T.Mesh(geo, mat));
  // wie bei den Raumstrecken: erst in einen Würfel zeichnen, dann vorfiltern (fromScene lieferte im Test eine schwarze Spiegelung)
  const cubeRT = new T.WebGLCubeRenderTarget(128, { generateMipmaps: false }), cam = new T.CubeCamera(1, 6000, cubeRT); cam.update(renderer, sc);
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromCubemap(cubeRT.texture); pm.dispose(); cubeRT.dispose(); geo.dispose(); mat.dispose();
  return rt;
}

// Erweitert eine fertig gebaute Strecke (tracks.js) um Raumcup-Fahrbahn, Section-Control und Verkehr.
export function addAutobahn(track) {
  const tr = yasPath(track, 0.04), group = track.group, LEN = track.LEN, wrap = s => ((s % LEN) + LEN) % LEN;
  buildTrackMesh(tr, group);
  // Schatten der Fahrzeuge auf der Fahrbahn (der Fahrbahn-Shader selbst rechnet ohne Schatten)
  { const road = group.children[group.children.length - 1].children[0]; const sc = new T.Mesh(road.geometry, new T.ShadowMaterial({ opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: T.DoubleSide })); sc.receiveShadow = true; sc.frustumCulled = false; group.add(sc); }
  const SC = { s0: tr.sOfIndex(SECTION.from), s1: tr.sOfIndex(SECTION.to), kmh: 70, limit: 70 / 3.6, tol: 3 / 3.6, maxPen: 30, after: 55 };
  const scProps = buildSection(tr, group, SC.s0, SC.s1, SC.kmh);
  const police = new Ship(15, 0x2a6cff, { police: true, avatar: 2 }); group.add(police.root);
  const F2 = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 };
  const point = (s, lat, h, out) => { tr.frame(s, F2); return out.copy(F2.p).addScaledVector(F2.r, -lat).addScaledVector(F2.up, h || 0); };
  let X = null, bar = null, flash = null;
  const dom = () => {
    if (bar) return;
    bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:50%;top:calc(118px*var(--u,1));transform:translateX(-50%);z-index:30;display:none;padding:8px 16px;border-radius:14px;background:rgba(12,16,40,.86);color:#eaf4ff;font:600 15px system-ui,sans-serif;text-align:center;min-width:260px;border:2px solid #3aa0ff';
    flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:29;background:#fff;opacity:0;pointer-events:none';
    document.body.append(bar, flash);
  };
  const say = (txt, kind) => X.race.emit(txt, kind || 'info', X.me);
  const big = txt => X.hud.countdown(txt);

  // ---------- Section-Control (wie im Raumcup): Schnitt höchstens 70 km/h, sonst Polizei, Parkbucht, 1 s je km/h zu viel ----------
  const BAY = -(W / 2 + 0.7 + SECTION.bayW * 0.5);
  function caught(r, c, txt, over) {
    const stop = r.s - wrap(r.s) + (scProps.b0 + scProps.b1) / 2 - 6, me = X.me;
    c.phase = 'lead'; c.sC = r.s; c.sStop = stop > r.s + 8 ? stop : r.s + 30; c.hold = c.pen = clamp(Math.round(over), 1, SC.maxPen); c.t = 0; X.pol.target = r;
    if (r === me) { X.flashT = 0.5; big('GEBLITZT'); say('Polizei: ' + txt + ' · ' + c.pen + ' s Strafzeit · bitte in die Parkbucht folgen', 'fail'); }
    else if (Math.abs(r.s - me.s) < 140) { X.flashT = 0.25; say(r.name + ' wurde geblitzt (' + txt + ')'); }
  }
  function sectionStep(dt) {
    const race = X.race, me = X.me; if (race.t < 0) return;
    for (const r of race.R) {
      if (r.remote) continue;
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
        if (measuring || !c.fix) { c.avg = (r.s - c.s0) / Math.max(0.3, race.t - c.t0); c.fix = !measuring; }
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
    const me = X.me, c = me.sc; let h = '';
    if (c && c.phase === 'wait') h = `🚓 Strafzeit · noch ${Math.max(0, Math.ceil(c.hold))} s<br><span style="font-weight:400">${c.pen} km/h zu schnell</span>`;
    else if (c && c.phase === 'lead') h = '🚓 Der Polizei in die Parkbucht folgen';
    else if (c && c.in && wrap(me.s) < SC.s1) { const bad = c.avg > SC.limit + SC.tol; h = `Section-Control · Limit ${SC.kmh} km/h<br>Schnitt <b style="font-size:22px;color:${bad ? '#ff7a8a' : '#7affc8'}">${Math.round(c.avg * 3.6)}</b> km/h · noch ${Math.max(0, Math.round(SC.s1 - wrap(me.s)))} m<br><span style="font-weight:400">${bad ? 'Zu schnell: Tempo rausnehmen!' : 'Schnitt passt'}</span>`; }
    if (h !== X.panelH) { X.panelH = h; bar.innerHTML = h; bar.style.display = h ? 'block' : 'none'; }
  }

  // ---------- Schleicher: einfache Fahrzeuge im Stil des Spiels ----------
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.15 }, o || {}));
  const box = (g, w, h, l, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, l), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const glass = mat(0x1a2433, { roughness: 0.15, metalness: 0.6 }), tyre = mat(0x111114, { roughness: 0.9 }), chrome = mat(0xc8ccd4, { metalness: 0.9, roughness: 0.25 });
  const PAINT = { lkw: [0xf2f2ee, 0x2f6fd6, 0xe0782a, 0xd8312e], transporter: [0xf4f4f4, 0xb9c2cc, 0xf1c232], kombi: [0xc9b18a, 0x6e8b5a, 0x8a5a44, 0x9aa6b8] };
  // Beschriftung der Lastwagen und Transporter (eigene Fantasie-Firmen)
  const BRANDS = [['WATT-LOGISTIK', '#e8233a'], ['KADENZ CARGO', '#1c5f96'], ['FTP EXPRESS', '#f1a208'], ['SOG & SÖHNE', '#12a58c']];
  const sideTex = (txt, col, dark) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'); x.fillStyle = dark ? '#2b2f3a' : '#eceef2'; x.fillRect(0, 0, 512, 192); x.fillStyle = col; x.fillRect(0, 150, 512, 42); x.beginPath(); x.moveTo(0, 0); x.lineTo(150, 0); x.lineTo(60, 150); x.lineTo(0, 150); x.fill();
    x.fillStyle = dark ? '#fff' : '#1b1f2a'; x.font = '900 58px system-ui'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, 150, 76, 340); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(k * 85, 0); x.lineTo(k * 85, 150); x.stroke(); } return new T.CanvasTexture(c); };
  const rearTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#dfe2e8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6a6f7c'; x.lineWidth = 3; x.strokeRect(4, 4, 58, 120); x.strokeRect(66, 4, 58, 120); x.fillStyle = '#6a6f7c'; for (const u of [56, 70]) x.fillRect(u, 30, 3, 70);
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#e8233a' : '#f2f2ee'; x.fillRect(k * 16, 116, 16, 12); } return new T.CanvasTexture(c); })();
  const plateTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#1b3fa0'; x.fillRect(0, 0, 14, 32); x.fillStyle = '#111'; x.font = '900 24px system-ui'; x.textBaseline = 'middle'; x.fillText('WF·' + 'ZZZ 70', 18, 17); return new T.CanvasTexture(c); })();
  const tailM = new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }), amberM = new T.MeshBasicMaterial({ color: 0xffa020, toneMapped: false }), headM = new T.MeshBasicMaterial({ color: 0xfff2d0, toneMapped: false });
  function vehicleMesh(t) {
    const g = new T.Group(), cols = PAINT[t.kind], paint = mat(cols[Math.floor(Math.random() * cols.length)], { roughness: 0.3, metalness: 0.45, envMapIntensity: 2 });
    const wheels = (pairs, r, w) => { for (const z of pairs) for (const sx of [-1, 1]) { const wh = new T.Mesh(new T.CylinderGeometry(r, r, 0.42, 18), tyre); wh.rotation.z = Math.PI / 2; wh.position.set(sx * (w / 2 - 0.16), r, z); g.add(wh); const rim = new T.Mesh(new T.CylinderGeometry(r * 0.55, r * 0.55, 0.44, 12), chrome); rim.rotation.z = Math.PI / 2; rim.position.copy(wh.position); g.add(rim); } };
    const plane = (w, h, tex, x, y, z, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18 })); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
    const brand = BRANDS[Math.floor(Math.random() * BRANDS.length)];
    let half, w, tailY = 0.95;
    if (t.kind === 'lkw') {
      w = 2.5; half = t.len / 2; const boxL = t.len - 2.7, bz = 1.35;
      box(g, w, 2.5, 2.2, paint, 0, 1.85, -half + 1.1); box(g, w + 0.02, 0.9, 0.08, glass, 0, 2.45, -half - 0.02);                    // Fahrerhaus, Frontscheibe
      for (const sx of [-1, 1]) { box(g, 0.06, 0.8, 1.1, glass, sx * (w / 2 + 0.01), 2.45, -half + 0.85); box(g, 0.5, 0.3, 0.12, chrome, sx * (w / 2 + 0.3), 2.5, -half + 0.2); const hl = new T.Mesh(new T.BoxGeometry(0.5, 0.22, 0.06), headM); hl.position.set(sx * 0.85, 0.95, -half - 0.03); g.add(hl); }
      box(g, w, 0.35, 0.3, mat(0x2a2e3a), 0, 0.7, -half - 0.05); box(g, w * 0.8, 0.22, 0.6, paint, 0, 3.2, -half + 1.0);                 // Stoßfänger, Dachspoiler
      box(g, w, 3.2, boxL, mat(0xe9ebf0, { roughness: 0.5 }), 0, 2.3, bz); box(g, w + 0.06, 0.12, boxL + 0.06, chrome, 0, 0.72, bz);    // Koffer, Rahmen
      for (const sx of [-1, 1]) plane(boxL - 0.1, 3.0, sideTex(brand[0], brand[1]), sx * (w / 2 + 0.012), 2.35, bz, sx * Math.PI / 2);
      plane(w - 0.1, 3.0, rearTex, 0, 2.35, half + 0.012, 0);
      box(g, w, 0.14, 0.14, mat(0x2a2e3a), 0, 0.55, half - 0.05);                                                                       // Unterfahrschutz
      for (const sx of [-1, 1]) { box(g, 0.5, 0.5, 0.05, mat(0x15171c), sx * (w / 2 - 0.3), 0.55, half - 0.5); for (const k of [-1, 0, 1]) { const ml = new T.Mesh(new T.SphereGeometry(0.05, 6, 5), amberM); ml.position.set(sx * (w / 2 + 0.02), 0.85, bz + k * boxL * 0.35); g.add(ml); } }
      for (const sx of [-0.8, -0.4, 0, 0.4, 0.8]) { const ml = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), amberM); ml.position.set(sx, 3.95, half - 0.02); g.add(ml); }
      wheels([-half + 1.1, half - 2.3, half - 1.0], 0.55, w); tailY = 1.0;
    } else if (t.kind === 'transporter') {
      w = 2.1; half = t.len / 2;
      box(g, w, 1.5, t.len, paint, 0, 1.1, 0); box(g, w - 0.08, 0.95, t.len - 1.5, paint, 0, 2.3, 0.7);                                  // Körper, Hochdach hinten
      const hood = box(g, w - 0.08, 0.95, 1.5, glass, 0, 2.2, -half + 0.85); hood.rotation.x = -0.25;                                    // Frontscheibe schräg
      for (const sx of [-1, 1]) { plane(t.len - 1.9, 1.5, sideTex(brand[0], brand[1], true), sx * (w / 2 + 0.012), 1.75, 0.85, sx * Math.PI / 2); box(g, 0.06, 0.6, 0.9, glass, sx * (w / 2 + 0.005), 2.05, -half + 1.0); const hl = new T.Mesh(new T.BoxGeometry(0.4, 0.2, 0.06), headM); hl.position.set(sx * 0.7, 0.9, -half - 0.03); g.add(hl); }
      plane(w - 0.2, 1.9, rearTex, 0, 1.75, half + 0.012, 0); box(g, w + 0.04, 0.25, 0.2, mat(0x2a2e3a), 0, 0.5, half); box(g, w + 0.04, 0.25, 0.2, mat(0x2a2e3a), 0, 0.5, -half);
      wheels([-half + 1.0, half - 1.0], 0.42, w);
    } else {
      w = 1.85; half = t.len / 2;
      box(g, w, 0.62, t.len, paint, 0, 0.72, 0); box(g, w - 0.06, 0.2, t.len - 0.1, paint, 0, 1.1, 0);                                    // Karosserie mit Schulter
      box(g, w - 0.22, 0.62, t.len * 0.6, glass, 0, 1.5, 0.3); box(g, w - 0.18, 0.08, t.len * 0.62, paint, 0, 1.84, 0.3);                 // Fenster ringsum, Dach
      for (const sx of [-1, 1]) for (const z of [-0.45, 0.3, 1.05]) box(g, 0.08, 0.62, 0.09, paint, sx * (w / 2 - 0.12), 1.5, z);         // Säulen
      box(g, w * 0.82, 0.1, 1.5, chrome, 0, 1.95, 0.35); box(g, w * 0.7, 0.34, 1.2, mat(0x2a2e3a, { roughness: 0.6 }), 0, 2.17, 0.35);     // Träger mit Dachbox
      for (const z of [-half, half]) box(g, w + 0.06, 0.2, 0.16, mat(0x2a2e3a), 0, 0.5, z);
      for (const sx of [-1, 1]) { const hl = new T.Mesh(new T.BoxGeometry(0.36, 0.16, 0.06), headM); hl.position.set(sx * 0.62, 0.82, -half - 0.03); g.add(hl); }
      wheels([-half + 0.8, half - 0.8], 0.36, w); tailY = 0.85;
    }
    // Rücklichter, Kennzeichen, Blinker hinten (+z ist hinten)
    for (const sx of [-1, 1]) { const l = new T.Mesh(new T.BoxGeometry(0.34, 0.2, 0.06), tailM); l.position.set(sx * (w / 2 - 0.25), tailY, half + 0.03); g.add(l); }
    const pl = new T.Mesh(new T.PlaneGeometry(0.62, 0.16), new T.MeshBasicMaterial({ map: plateTex })); pl.position.set(0, tailY - 0.28, half + 0.1); g.add(pl);
    const bl = [-1, 1].map(sx => { const m = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.08), new T.MeshBasicMaterial({ color: 0xffa020, toneMapped: false })); m.position.set(sx * (w / 2 - 0.02), tailY + 0.24, half + 0.04); g.add(m); return m; });
    g.userData.blink = bl;
    return g;
  }
  const meshes = new Map(), tmpA = {};
  function trafficVisual(t) {
    for (const q of X.race.traffic) {
      let m = meshes.get(q); if (!m) { m = vehicleMesh(q); meshes.set(q, m); group.add(m); }
      track.at(q.s, tmpA); const y = (tmpA.y || 0) + 0.04;
      m.position.set(tmpA.x + tmpA.lx * q.lat, y, tmpA.z + tmpA.lz * q.lat); m.rotation.y = Math.atan2(-tmpA.tx, -tmpA.tz);
      const on = q.blink > 0 && Math.floor(t * 3) % 2 === 0; m.userData.blink.forEach((b, k) => { b.visible = on && (k === 0 ? q.blinkDir > 0 : q.blinkDir < 0); }); // links (k 0) blinkt beim Wechsel nach links
    }
  }

  // ---------- Münzen, Plasma-Pucks, Blei-Anhänger, Anzeige ----------
  // Watt-Münze (überarbeitet 12.12.2026, Kevin: „die münzen müssen auch cooler aussehen“): sechseckige Goldmünze mit geprägtem
  // Blitz, gegenläufig kreisender Neonring, Lichtsäule und Leuchtfleck auf der Fahrbahn; beim Einsammeln platzt ein Lichtring auf.
  const coinFace = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(52, 44, 6, 64, 64, 64); g.addColorStop(0, '#fff6c2'); g.addColorStop(0.55, '#ffc531'); g.addColorStop(1, '#c97a00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#8a4e00'; x.lineWidth = 7; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; x[k ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); } x.closePath(); x.stroke();
    x.fillStyle = '#fffbe6'; x.strokeStyle = '#8a4e00'; x.lineWidth = 4; x.beginPath(); [[72, 20], [42, 70], [60, 70], [52, 108], [88, 54], [68, 54]].forEach(([px, py], k) => x[k ? 'lineTo' : 'moveTo'](px, py)); x.closePath(); x.fill(); x.stroke(); return new T.CanvasTexture(c); })();
  const coinGeo = new T.CylinderGeometry(0.66, 0.66, 0.16, 6).rotateX(Math.PI / 2);
  const coinSide = new T.MeshStandardMaterial({ color: 0xffb41f, emissive: 0xb86a00, emissiveIntensity: 0.5, metalness: 1, roughness: 0.22, envMapIntensity: 2.5 });
  const coinCap = new T.MeshStandardMaterial({ map: coinFace, emissive: 0xffffff, emissiveMap: coinFace, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.25, envMapIntensity: 2.5 });
  const ringGeo = new T.TorusGeometry(0.95, 0.045, 6, 36), ringMat = new T.MeshBasicMaterial({ color: 0x7af7ff, toneMapped: false });
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, 'rgba(255,200,80,.75)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 32, 128); return new T.CanvasTexture(c); })();
  const glowTexC = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,220,120,0.9)'); g.addColorStop(1, 'rgba(255,160,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const addM = (o) => new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }, o));
  const beamGeo = new T.PlaneGeometry(1.1, 3.4).translate(0, 1.2, 0), spotGeo = new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), popGeo = new T.RingGeometry(0.75, 1, 28);
  const coinMeshes = []; let coinsBuilt = null;
  function buildCoins(coins, lanes) {
    for (const c of coins) {
      const g = new T.Group(), spin = new T.Group(); g.add(spin);
      const d = new T.Mesh(coinGeo, [coinSide, coinCap, coinCap]); d.castShadow = true; spin.add(d);
      const ring = new T.Mesh(ringGeo, ringMat); ring.rotation.x = 1.15; g.add(ring);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTexC, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); sp.scale.set(3, 3, 1); g.add(sp);
      const beam = new T.Mesh(beamGeo, addM({ map: beamTex, opacity: 0.5 })); beam.position.y = -1.1; g.add(beam); const beam2 = beam.clone(); beam2.rotation.y = Math.PI / 2; g.add(beam2);
      const spot = new T.Mesh(spotGeo, addM({ map: glowTexC, opacity: 0.7 })); spot.position.y = -1.08; g.add(spot);
      track.at(c.s, tmpA); const x = tmpA.x + tmpA.lx * lanes[c.lane], z = tmpA.z + tmpA.lz * lanes[c.lane], y = (tmpA.y || 0) + 1.2; g.position.set(x, y, z);
      // Lichtring beim Einsammeln (liegt außerhalb der Münzgruppe, damit er nach dem Verschwinden weiterläuft)
      const pop = new T.Mesh(popGeo, addM({ color: 0xffe27a, opacity: 0 })); pop.position.set(x, y, z); pop.visible = false; group.add(pop);
      g.userData = { yaw: Math.atan2(-tmpA.tx, -tmpA.tz), y, spin, ring, pop, k: 1, was: true, popT: 0 };
      group.add(g); coinMeshes.push(g);
    }
    coinsBuilt = coins;
  }
  const puckGeo = new T.CylinderGeometry(0.45, 0.55, 0.28, 20), puckMat = new T.MeshBasicMaterial({ color: 0x7af7ff, toneMapped: false });
  const puckRingGeo = new T.TorusGeometry(0.75, 0.07, 8, 24).rotateX(Math.PI / 2), puckRingMat = new T.MeshBasicMaterial({ color: 0xff3df0, toneMapped: false });
  const puckPool = [];
  function puckMesh(i) {
    if (puckPool[i]) return puckPool[i];
    const g = new T.Group(); g.add(new T.Mesh(puckGeo, puckMat), new T.Mesh(puckRingGeo, puckRingMat));
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTexC, color: 0x66e6ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); sp.scale.set(3.2, 3.2, 1); g.add(sp);
    const trail = new T.Mesh(new T.PlaneGeometry(0.7, 6).rotateX(-Math.PI / 2).translate(0, 0, 3), new T.MeshBasicMaterial({ color: 0x40d8ff, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide })); g.add(trail);
    group.add(g); puckPool[i] = g; return g;
  }
  // Blei-Anhänger: grauer Klotz mit „Pb“ an einer Kette hinter dem Fahrzeug
  const leadTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#6d7480'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#e8ecf2'; x.font = '700 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Pb', 64, 34); return new T.CanvasTexture(c); })();
  const leadMat = new T.MeshStandardMaterial({ color: 0x8a919c, metalness: 0.7, roughness: 0.45, map: leadTex });
  const leads = new Map();
  function leadMesh(r) {
    let g = leads.get(r); if (g) return g;
    g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(1.6, 1.0, 1.6), leadMat); b.position.y = 0.55; b.castShadow = true; g.add(b);
    for (const sx of [-1, 1]) { const w = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.25, 12), tyre); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.9, 0.3, 0); g.add(w); }
    const bar = new T.Mesh(new T.BoxGeometry(0.12, 0.12, 2.2), chrome); bar.position.set(0, 0.45, -1.8); g.add(bar);
    group.add(g); leads.set(r, g); return g;
  }
  let hudEl = null, hudH = '';
  function itemsVisual(t) {
    const race = X.race, me = X.me;
    if (race.coins) {
      if (coinsBuilt !== race.coins) { for (const m of coinMeshes) { group.remove(m); group.remove(m.userData.pop); } coinMeshes.length = 0; buildCoins(race.coins, track.lanes); }
      const dtc = Math.min(0.1, Math.max(0, t - (itemsVisual.t || t))); itemsVisual.t = t;
      coinMeshes.forEach((m, i) => { const c = race.coins[i], u = m.userData, there = race.t >= c.until;
        if (u.was && !there) { u.popT = 1; u.pop.visible = true; } u.was = there;                     // gerade eingesammelt: Lichtring
        if (u.popT > 0) { u.popT = Math.max(0, u.popT - dtc * 3); const s = 1 + (1 - u.popT) * 3; u.pop.scale.set(s, s, s); u.pop.material.opacity = u.popT * 0.9; u.pop.quaternion.copy(X.camera.quaternion); if (u.popT <= 0) u.pop.visible = false; }
        u.k += ((there ? 1 : 0) - u.k) * Math.min(1, dtc * (there ? 5 : 14));                           // weich wieder einblenden
        m.visible = u.k > 0.02 && wrapRel2(m.position, me) < 420; if (!m.visible) return;
        m.scale.setScalar(u.k); u.spin.rotation.y = u.yaw + t * 2.6 + i * 0.3; u.ring.rotation.z = -t * 1.9 + i; m.position.y = u.y + Math.sin(t * 2.5 + i) * 0.14; });
    }
    puckPool.forEach(m => { m.visible = false; });
    race.pucks.forEach((p, i) => { const m = puckMesh(i); track.at(p.s, tmpA); m.visible = true; m.position.set(tmpA.x + tmpA.lx * p.lat, (tmpA.y || 0) + 0.6, tmpA.z + tmpA.lz * p.lat); m.rotation.y = Math.atan2(-tmpA.tx, -tmpA.tz); m.children[0].rotation.y = t * 20; });
    for (const r of race.R) {
      const on = r.blei > 0, g = on ? leadMesh(r) : leads.get(r); if (!g) continue; g.visible = on; if (!on) continue;
      track.at(r.s - 4.2, tmpA); const lat = r.lat + (r.xoff || 0); g.position.set(tmpA.x + tmpA.lx * lat, (tmpA.y || 0) + 0.04, tmpA.z + tmpA.lz * lat); g.rotation.y = Math.atan2(-tmpA.tx, -tmpA.tz); g.rotation.z = Math.sin(t * 9) * 0.04;
    }
    // Anzeige links: Münzen bis 50, Teile, Boost/Blei
    if (!hudEl) { hudEl = document.createElement('div'); hudEl.style.cssText = 'position:fixed;left:14px;top:calc(200px*var(--u,1));z-index:40;padding:7px 12px;border-radius:12px;background:rgba(20,12,60,.86);color:#fff;font:700 14px system-ui,sans-serif;min-width:170px;box-shadow:0 4px 14px rgba(0,0,0,.3)'; document.body.appendChild(hudEl); }
    if (!race.coins) { hudEl.style.display = 'none'; return; }
    const n = me.coin ? me.coin.count : 0, items = (me.items || []).map(k => (k === 'blei' ? '⚓' : '🎯')).join(' ') || '–';
    const extra = me.blei > 0 ? `<div style="color:#ffb0b0">Blei-Anhänger: noch ${Math.ceil(me.blei)} s</div>` : me.fx.boost > 0 && me.coin && me.coin.boosts ? `<div style="color:#ffe27a">Boost: noch ${Math.ceil(me.fx.boost)} s</div>` : '';
    const h = `🪙 ${n} / 50<div style="height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin:4px 0;overflow:hidden"><div style="height:100%;width:${n * 2}%;background:linear-gradient(90deg,#ffb020,#ffe27a)"></div></div><span style="font-weight:600;font-size:12px">Feuer (Enter/Handy): ${items}</span>${extra}`;
    if (h !== hudH) { hudH = h; hudEl.innerHTML = h; } hudEl.style.display = 'block';
  }
  const wrapRel2 = (pos, me) => { track.at(me.s, tmpA); return Math.hypot(pos.x - tmpA.x, pos.z - tmpA.z); };

  // ---------- Licht der Raumcup-Fahrbahn an die Abendstimmung von Yas anpassen ----------
  const sunDir = new T.Vector3();
  function light(dt) {
    SHARED.uTime.value += dt;
    const f = X.scene.fog;
    if (f) { SHARED.uFogColor.value.copy(f.color); if (f.isFogExp2) { SHARED.uFogNear.value = 0; SHARED.uFogFar.value = 2.2 / Math.max(1e-4, f.density); } else { SHARED.uFogNear.value = f.near; SHARED.uFogFar.value = f.far; } }
    else { SHARED.uFogNear.value = 1e5; SHARED.uFogFar.value = 2e5; }
    sunDir.copy(X.sun.position).sub(X.sun.target.position).normalize(); SHARED.uLight.value.copy(sunDir);
    SHARED.uSkyA.value.copy(X.hemi.color); SHARED.uSkyB.value.copy(X.hemi.groundColor); SHARED.uKeyCol.value.copy(X.sun.color); SHARED.uKey.value = clamp(X.sun.intensity, 0.3, 1.3);
  }

  // ---------- Anschluss ans Spiel (wie bei den Raumstrecken: attach, step, input, key, update) ----------
  const update0 = track.update, drawMini0 = track.drawMini; let envRT = null;
  realLook(group); // Welt: Glanzmaterialien statt Comic-Schattierung, keine Konturen
  let plus = { update() {} }; try { plus = addYasPlus(track); } catch (e) { console.warn('yas-plus', e); } // Ausschmückung: fällt sie aus, fährt die Strecke trotzdem
  // Kamera-Look: kühle Schatten, warmes Licht, leichte Vignette, wenig Korn, kräftiges Glühen nur bei hellen Lichtern
  track.look = Object.assign({}, track.look || {}, { grade: { shade: [0.9, 0.96, 1.05], light: [1.06, 1.0, 0.93], vig: 0.26, grain: 0.018, sat: 1.04, glow: 0.45, thr: 0.8, blur: 0 } });
  track.attach = ctx => {
    dom();
    // Spiegelung und Fahrzeuge ohne Comic-Look (die Fahrzeuge werden je Rennen neu gebaut, darum hier)
    // Himmelsspiegelung für alle Glanzmaterialien, Fahrzeuge ohne Comic-Look (werden je Rennen neu gebaut, darum hier)
    try { envRT = skyEnv(ctx.renderer, false); ctx.scene.environment = envRT.texture; } catch (e) { envRT = null; }
    const rc = new Map(); ctx.scene.children.forEach(o => { if (o !== group && o.type === 'Group' && !o.isLight) realLook(o, rc); });
    X = Object.assign({ me: ctx.player, special: !ctx.online, flashT: 0, panelH: null, pol: { target: null, pos: scProps.park.clone() } }, ctx);
  };
  track.detach = () => {
    if (!X) return;
    if (envRT) { if (X.scene.environment === envRT.texture) X.scene.environment = null; envRT.dispose(); envRT = null; }
    for (const m of meshes.values()) group.remove(m); meshes.clear();
    for (const m of coinMeshes) { group.remove(m); group.remove(m.userData.pop); } coinMeshes.length = 0; coinsBuilt = null; puckPool.forEach(m => { m.visible = false; }); for (const g of leads.values()) group.remove(g); leads.clear(); if (hudEl) hudEl.style.display = 'none';
    bar.style.display = 'none'; flash.style.opacity = 0; X = null;
  };
  track.step = dt => { if (X && X.special) sectionStep(dt); };
  track.input = (p, mode) => { if (!X || !X.special || mode !== 'auto' || X.race.t < 0) return; if (p.sc && p.sc.in && wrap(p.s) < SC.s1) p.manualR = p.v > SC.limit * 0.97 ? 0.3 : 0.62; };
  track.key = k => {
    if (!X || !X.special || X.race.t <= 0) return false; const me = X.me;
    if (k === 'b' || k === 'B') { const c = me.sc; if (c && !c.phase) { me.s = me.s - wrap(me.s) + SC.s1 - 22; c.in = true; c.fix = false; c.t0 = X.race.t - 1; c.s0 = me.s - 34; } return true; }
    return false;
  };
  track.update = function (px, pz, t, dt, ...rest) {
    update0.call(this, px, pz, t, dt, ...rest);
    plus.update(t, dt);
    if (!X) return;
    light(dt); policeVisual(dt); panel(); trafficVisual(t); itemsVisual(t);
  };
  // Karte: Section-Control blau
  track.drawMini = (c, w, h, pad, col) => {
    drawMini0(c, w, h, pad, col);
    c.beginPath(); for (let s = SC.s0; s <= SC.s1; s += 6) { const a = track.at(s, tmpA), q = track.mini(a.x, a.z, w, h, pad); if (s === SC.s0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.strokeStyle = '#3aa0ff'; c.lineWidth = 5; c.stroke();
  };
  track.sectionAt = SC;
  return track;
}

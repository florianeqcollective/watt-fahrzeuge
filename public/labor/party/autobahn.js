// Yas Marina als Autobahn (Kevin, 12.12.2026: „bau bei yas marina die bessere grafik vom raumcup ein und dreispurig und die
// section control“, „autobahnfeeling mit schleichern, die man überholen muss“).
// Übernimmt aus dem Grand Prix Raumfahrt (space-world.js): Fahrbahn mit drei leuchtenden Spuren, Borde mit Leuchtleisten,
// Portale, Leitplanken, Section-Control mit Radarportalen, Polizei und Parkbucht. Dazu die Schleicher (Logik in traffic.js).
// Die Raumcup-Bauteile erwarten eine Strecke mit 1 m Schrittweite (P, T, Up, Rt je Meter); yasPath() baut sie aus track.at().
import { W, SECTION, SHARED, buildTrackMesh, buildSection, logoTex } from './space-world.js';
import { Ship } from './space-ships.js';
import { INK } from './vehicles.js';
import { addYasPlus } from './yas-plus.js';
import { f1Car } from './coaster-f1.js';
import { f1Behind } from './f1.js';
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
  if ((m.userData && m.userData.matte) || (m.isMeshLambertMaterial && m.vertexColors && m.map)) { // Sand und Boden: matt, wenig Himmelslicht
    n = new T.MeshStandardMaterial({ color: m.color, map: m.map || null, vertexColors: m.vertexColors, roughness: 1, metalness: 0, side: m.side, envMapIntensity: 0.75 });
  } else if (m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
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
  // Parkbucht mit zwei Plätzen (Kevin, 12.12.2026): je Platz ein Polizeiauto und ein Geblitzter. Ist die Bucht voll, hat der Nächste Glück.
  const polices = [0, 1].map(k => { const p = new Ship(15, 0x2a6cff, { police: true, avatar: 2 + k }); group.add(p.root); return p; });
  const F2 = { p: new T.Vector3(), t: new T.Vector3(), up: new T.Vector3(), r: new T.Vector3(), zone: 0 };
  const point = (s, lat, h, out) => { tr.frame(s, F2); return out.copy(F2.p).addScaledVector(F2.r, -lat).addScaledVector(F2.up, h || 0); };
  let X = null, bar = null, flash = null;
  const dom = () => {
    if (bar) return;
    bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:50%;top:calc(262px*var(--u,1));transform:translateX(-50%);z-index:30;display:none;padding:8px 16px;border-radius:14px;background:rgba(12,16,40,.86);color:#eaf4ff;font:600 15px system-ui,sans-serif;text-align:center;min-width:260px;border:2px solid #3aa0ff';
    flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:29;background:#fff;opacity:0;pointer-events:none';
    document.body.append(bar, flash);
  };
  const say = (txt, kind) => X.race.emit(txt, kind || 'info', X.me);
  const big = txt => X.hud.countdown(txt);

  // ---------- Section-Control (wie im Raumcup): Schnitt höchstens 70 km/h, sonst Polizei, Parkbucht, 1 s je km/h zu viel ----------
  const BAY = -(W / 2 + 0.7 + SECTION.bayW * 0.5);
  // Platz k: Halt des Geblitzten (innen) und Parkplatz des Polizeiautos 9 m davor (außen), hintereinander in der Bucht
  // Alle Wege sind an die Bucht gebunden (Kevin, 12.12.2026: „die polizeifahrzeuge dürfen nicht im zaun fahren“): seitlich hinein erst
  // hinter dem Anfang der Bucht (b0 + 4 bis b0 + 24 m), vorher bleiben Polizei und Geblitzter auf der Fahrbahn; hinaus vor ihrem Ende.
  const BAY_IN = BAY + 1.45, BAY_OUT = BAY - 1.6, B0 = scProps.b0, inK = s => sst(B0 + 4, B0 + 24, wrap(s));
  const SLOTS = [B0 + 48, B0 + 30].map(stop => ({ stop, park: point(stop + 9, BAY_OUT, 0.02, new T.Vector3()), parkS: stop + 9, r: null }));
  function caught(r, c, txt, over) {
    const me = X.me, k = SLOTS.findIndex(sl => !sl.r);
    if (k < 0) { if (r === me) { big('GLÜCK GEHABT'); say('Zu schnell (' + txt + '), aber die Parkbucht ist voll: keine Strafe', 'reward'); } return; }
    const sl = SLOTS[k], stop = r.s - wrap(r.s) + sl.stop; sl.r = r; c.slot = k; r.ghost = true;
    c.phase = 'lead'; c.sC = r.s; c.sStop = stop > r.s + 8 ? stop : r.s + 30; c.hold = c.pen = clamp(Math.round(over), 1, SC.maxPen); c.t = 0;
    if (r === me) { X.flashT = 0.5; big('GEBLITZT'); say('Polizei: ' + txt + ' · ' + c.pen + ' s Strafzeit · bitte in die Parkbucht folgen', 'fail'); }
    else if (Math.abs(r.s - me.s) < 140) { X.flashT = 0.25; say(r.name + ' wurde geblitzt (' + txt + ')'); }
  }
  const freeSlot = (r, c) => { if (c.slot != null && SLOTS[c.slot].r === r) SLOTS[c.slot].r = null; c.slot = null; r.ghost = false; };
  function sectionStep(dt) {
    const race = X.race, me = X.me; if (race.t < 0) return;
    for (const r of race.R) {
      if (r.remote) continue;
      const c = r.sc || (r.sc = { in: false, t0: 0, s0: 0, hold: 0, hs: 0, avg: 0, risk: false, warned: -1, phase: null });
      if (c.phase === 'lead') {
        r.xoff = (BAY_IN - r.lat) * inK(r.s);
        r.v = Math.min(r.v, Math.max(3, 1.5 + 0.45 * (c.sStop - r.s)), 11);
        if (r.s >= c.sStop - 0.4) { c.phase = 'wait'; c.hs = r.s; r.v = 0; }
        continue;
      }
      if (c.phase === 'wait') { c.hold -= dt; r.v = 0; r.s = c.hs; r.xoff = BAY_IN - r.lat; if (c.hold <= 0) { c.phase = 'out'; c.t = 0; if (r === me) say('Weiterfahrt frei', 'reward'); } continue; }
      if (c.phase === 'out') { c.t += dt; r.xoff = (BAY_IN - r.lat) * (1 - sst(0, 1.5, c.t)); r.v = Math.min(r.v, 6 + c.t * 7); if (c.t > 1.5) { c.phase = null; r.xoff = 0; freeSlot(r, c); } continue; }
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
    SLOTS.forEach((sl, k) => {
      const pol = X.pol[k], r = sl.r, c = r && r.sc, busy = c && c.phase === 'lead';
      // Beim Hinführen fährt das Polizeiauto außen vor dem Geblitzten her, sonst steht es auf seinem Platz
      if (busy) { const ps = Math.min(r.s + 9, r.s - wrap(r.s) + sl.parkS); point(ps, r.lat + (BAY_OUT - r.lat) * inK(ps), 0.02, polT); } else { polT.copy(sl.park); tr.frame(sl.parkS, F2); }
      pol.pos.lerp(polT, damp(busy ? 4 : 2, dt));
      back.copy(F2.t).negate(); basis.makeBasis(F2.r, F2.up, back);
      polices[k].root.position.copy(pol.pos); polices[k].root.quaternion.setFromRotationMatrix(basis);
      polices[k].update({ v: busy ? (r.v || 0) : 0, ax: 0, alat: 0, siren: !!(c && (c.phase === 'lead' || c.phase === 'wait')) }, dt);
    });
    if (X.flashT > 0) { X.flashT -= dt; flash.style.opacity = clamp(X.flashT * 3, 0, 0.9); } else flash.style.opacity = 0;
  }
  function panel() {
    const me = X.me, c = me.sc; let h = '';
    // F1 von hinten: Abstand und ob er in deiner Spur kommt
    const fb = X.race.f1 && X.race.f1.length ? f1Behind(X.race.f1, me, track.lanes) : null;
    if (fb && !(c && c.phase)) h = fb.same ? `🏎️ <b style="color:#ff7a8a">F1 von hinten in DEINER Spur!</b><br><span style="font-weight:400">noch ${Math.round(fb.gap)} m · Spur wechseln, sonst rammt er dich weg</span>` : `🏎️ F1 von hinten · noch ${Math.round(fb.gap)} m<br><span style="font-weight:400">Spur ${['links', 'Mitte', 'rechts'][fb.f.lane]} · bleib, wo du bist</span>`;
    else
    if (c && c.phase === 'wait') h = `🚓 Strafzeit · noch ${Math.max(0, Math.ceil(c.hold))} s<br><span style="font-weight:400">${c.pen} km/h zu schnell</span>`;
    else if (c && c.phase === 'lead') h = '🚓 Der Polizei in die Parkbucht folgen';
    else if (c && c.in && wrap(me.s) < SC.s1) { const bad = c.avg > SC.limit + SC.tol; h = `Section-Control · Limit ${SC.kmh} km/h<br>Schnitt <b style="font-size:22px;color:${bad ? '#ff7a8a' : '#7affc8'}">${Math.round(c.avg * 3.6)}</b> km/h · noch ${Math.max(0, Math.round(SC.s1 - wrap(me.s)))} m<br><span style="font-weight:400">${bad ? 'Zu schnell: Tempo rausnehmen!' : 'Schnitt passt'}</span>`; }
    if (h !== X.panelH) { X.panelH = h; bar.innerHTML = h; bar.style.display = h ? 'block' : 'none'; }
  }

  // ---------- Schleicher: einfache Fahrzeuge im Stil des Spiels ----------
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.15 }, o || {}));
  const box = (g, w, h, l, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, l), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const glass = mat(0x1a2433, { roughness: 0.15, metalness: 0.6 }), tyre = mat(0x111114, { roughness: 0.9 }), chrome = mat(0xc8ccd4, { metalness: 0.9, roughness: 0.25 });
  const PAINT = { lkw: [0xf2f2ee, 0x2f6fd6, 0xe0782a, 0xd8312e], transporter: [0xf4f4f4, 0xb9c2cc, 0xf1c232], kombi: [0xc9b18a, 0x6e8b5a, 0x8a5a44, 0x9aa6b8, 0x2f6fd6, 0xd8312e], wohnmobil: [0xf2efe6, 0xdfe4ee] };
  // Schleicher, detailreich (Kevin, 12.12.2026: „müssen viel detailreicher gestaltet sein und sollen das wattzzz up logo tragen teilweise“).
  // Vier Sorten: Sattelzug, Transporter, Kombi mit Fahrradträger, Wohnmobil. Etwa die Hälfte trägt das Wattzzz-Up-Logo,
  // die anderen eigene Fantasie-Firmen. Fahrtrichtung der Modelle ist −z, hinten ist +z.
  const BRANDS = [['WATT-LOGISTIK', '#e8233a'], ['KADENZ CARGO', '#1c5f96'], ['FTP EXPRESS', '#f1a208'], ['SOG & SÖHNE', '#12a58c']];
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
  const sideTex = (txt, col, dark) => cv(512, 192, (x) => { x.fillStyle = dark ? '#2b2f3a' : '#eceef2'; x.fillRect(0, 0, 512, 192); x.fillStyle = col; x.fillRect(0, 150, 512, 42); x.beginPath(); x.moveTo(0, 0); x.lineTo(150, 0); x.lineTo(60, 150); x.lineTo(0, 150); x.fill();
    x.fillStyle = dark ? '#fff' : '#1b1f2a'; x.font = '900 58px system-ui'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, 150, 76, 340); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(k * 85, 0); x.lineTo(k * 85, 150); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 60; k++) x.fillRect(8 + k * 8.4, 4, 2, 2); });
  // Seitenwand mit großem Wattzzz-Up-Logo (gelbes Schild wie im Menü) auf dunklem Grund mit Farbkeil
  const logoSide = (dark) => cv(512, 192, (x) => { x.fillStyle = dark ? '#191c26' : '#f1f2f5'; x.fillRect(0, 0, 512, 192); x.fillStyle = '#ff2e9a'; x.beginPath(); x.moveTo(380, 0); x.lineTo(512, 0); x.lineTo(512, 192); x.lineTo(300, 192); x.fill(); x.fillStyle = '#2fd5ff'; x.beginPath(); x.moveTo(350, 0); x.lineTo(380, 0); x.lineTo(300, 192); x.lineTo(270, 192); x.fill();
    const L = logoTex().image; x.save(); x.translate(26, 40); x.rotate(-0.03); x.drawImage(L, 0, 0, 330, 103); x.restore(); x.fillStyle = dark ? '#cfd6e6' : '#3a4050'; x.font = '700 22px system-ui'; x.fillText('Smarttrainer-Party', 34, 172); });
  const rearTex = cv(128, 128, (x) => { x.fillStyle = '#dfe2e8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6a6f7c'; x.lineWidth = 3; x.strokeRect(4, 4, 58, 108); x.strokeRect(66, 4, 58, 108); x.fillStyle = '#6a6f7c'; for (const u of [56, 70]) x.fillRect(u, 22, 3, 74); for (const v of [20, 56, 92]) for (const u of [6, 118]) x.fillRect(u, v, 5, 9);
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#e8233a' : '#f2f2ee'; x.fillRect(k * 16, 114, 16, 14); } });
  const rearLogo = cv(128, 128, (x) => { x.drawImage(rearTex.image, 0, 0); x.drawImage(logoTex().image, 14, 34, 100, 31); });
  const grilleTex = cv(64, 64, (x) => { x.fillStyle = '#15171c'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#aeb4c0'; for (let k = 0; k < 8; k++) x.fillRect(3, 4 + k * 7.5, 58, 2.5); x.fillRect(30, 0, 4, 64); });
  const plateTex = cv(128, 32, (x) => { x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#1b3fa0'; x.fillRect(0, 0, 14, 32); x.fillStyle = '#111'; x.font = '900 24px system-ui'; x.textBaseline = 'middle'; x.fillText('WF·ZZZ 70', 18, 17); });
  const tailM = new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }), amberM = new T.MeshBasicMaterial({ color: 0xffa020, toneMapped: false }), headM = new T.MeshBasicMaterial({ color: 0xfff2d0, toneMapped: false }), reflM = new T.MeshBasicMaterial({ color: 0xff7a1a });
  const darkM = mat(0x23262f, { roughness: 0.6 }), blackM = mat(0x111318, { roughness: 0.85 }), rubberM = tyre;
  const lit = tex => new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.12, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.2 });
  function vehicleMesh(t) {
    const g = new T.Group(), cols = PAINT[t.kind] || PAINT.kombi, paint = mat(cols[Math.floor(Math.random() * cols.length)], { roughness: 0.28, metalness: 0.5, envMapIntensity: 2.2 });
    const cyl = (r, len, m, x, y, z, axis) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, len, 14), m); if (axis === 'x') c.rotation.z = Math.PI / 2; else if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
    const plane = (w, h, tex, x, y, z, ry, m) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m || lit(tex)); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
    const wheel = (x, r, z, wide) => { cyl(r, wide, rubberM, x, r, z, 'x'); cyl(r * 0.58, wide + 0.03, chrome, x, r, z, 'x'); cyl(r * 0.2, wide + 0.06, darkM, x, r, z, 'x'); };
    const axle = (z, r, w, dual) => { for (const sx of [-1, 1]) { wheel(sx * (w / 2 - 0.2), r, z, dual ? 0.62 : 0.34); box(g, 0.5, 0.06, r * 2.5, blackM, sx * (w / 2 - 0.22), r * 2 + 0.08, z); box(g, 0.44, r * 0.9, 0.04, blackM, sx * (w / 2 - 0.22), r * 0.75, z + r * 1.22); } };
    const mirror = (sx, w, y, z) => { box(g, 0.34, 0.05, 0.05, blackM, sx * (w / 2 + 0.17), y, z); box(g, 0.08, 0.42, 0.26, blackM, sx * (w / 2 + 0.36), y - 0.05, z); };
    const lamp = (m, w, h, x, y, z) => { const l = new T.Mesh(new T.BoxGeometry(w, h, 0.06), m); l.position.set(x, y, z); g.add(l); return l; };
    const useLogo = Math.random() < 0.5, brand = BRANDS[Math.floor(Math.random() * BRANDS.length)];
    let half = t.len / 2, w, tailY = 0.95;
    if (t.kind === 'lkw') {
      // ---- Sattelzug: Zugmaschine mit Hochdach, Auspuff, Tank, Stufen; Kofferauflieger mit Unterfahrschutz und Stützen ----
      w = 2.5; const cz = -half + 1.1, boxL = t.len - 2.9, bz = half - boxL / 2;
      box(g, 0.9, 0.28, t.len - 0.8, darkM, 0, 0.82, 0.3);                                                                  // Rahmen
      box(g, w, 1.35, 2.2, paint, 0, 1.6, cz); box(g, w - 0.06, 1.25, 2.05, paint, 0, 2.9, cz + 0.07);                       // Fahrerhaus unten, oben
      const ws = box(g, w - 0.22, 1.0, 0.06, glass, 0, 2.9, -half - 0.0); ws.rotation.x = -0.1;                              // Frontscheibe
      box(g, w + 0.04, 0.14, 0.42, blackM, 0, 3.5, -half - 0.12);                                                            // Sonnenblende
      plane(w * 0.74, 0.8, grilleTex, 0, 1.55, -half - 0.012, Math.PI);                                                       // Kühlergrill
      box(g, w + 0.06, 0.4, 0.34, darkM, 0, 0.72, -half - 0.08); for (const sx of [-1, 1]) { lamp(headM, 0.46, 0.2, sx * 0.9, 1.05, -half - 0.03); lamp(amberM, 0.16, 0.12, sx * 1.16, 1.05, -half - 0.03); lamp(headM, 0.2, 0.1, sx * 0.6, 0.66, -half - 0.26); }
      const wed = box(g, w - 0.3, 0.08, 1.5, paint, 0, 3.86, cz + 0.2); wed.rotation.x = 0.36; box(g, 0.08, 0.5, 1.3, paint, w / 2 - 0.2, 3.72, cz + 0.3); box(g, 0.08, 0.5, 1.3, paint, -w / 2 + 0.2, 3.72, cz + 0.3);   // Dachspoiler
      for (const sx of [-0.5, 0.5]) cyl(0.07, 0.6, chrome, sx, 3.62, cz - 0.55, 'z'); for (const sx of [-0.9, -0.45, 0, 0.45, 0.9]) { const ml = new T.Mesh(new T.SphereGeometry(0.05, 6, 5), amberM); ml.position.set(sx, 3.56, -half - 0.02); g.add(ml); }
      for (const sx of [-1, 1]) { box(g, 0.06, 0.85, 1.0, glass, sx * (w / 2 + 0.005), 2.95, cz - 0.25); box(g, 0.03, 1.9, 0.03, blackM, sx * (w / 2 + 0.01), 2.2, cz + 0.42); box(g, 0.03, 0.08, 0.2, chrome, sx * (w / 2 + 0.02), 2.1, cz + 0.2);   // Fenster, Türfuge, Griff
        mirror(sx, w, 3.05, -half + 0.3); for (const y of [0.55, 0.95]) box(g, 0.3, 0.06, 0.7, chrome, sx * (w / 2 - 0.1), y, cz - 0.1); }                                                                                                // Spiegel, Trittstufen
      cyl(0.11, 3.0, chrome, w / 2 - 0.2, 2.4, cz + 1.22, 'y'); cyl(0.14, 0.5, darkM, w / 2 - 0.2, 3.5, cz + 1.22, 'y');      // Auspuff mit Hitzeschild
      cyl(0.36, 1.3, chrome, -(w / 2 - 0.42), 0.82, cz + 1.9, 'z'); cyl(0.3, 0.9, darkM, w / 2 - 0.45, 0.82, cz + 2.0, 'z');   // Tank, Luftkessel
      box(g, w - 0.5, 0.12, 1.4, darkM, 0, 1.12, cz + 2.0);                                                                   // Sattelplatte
      // Auflieger
      box(g, w, 3.1, boxL, mat(0xeceef2, { roughness: 0.45, metalness: 0.2 }), 0, 2.75, bz); box(g, w + 0.05, 0.12, boxL + 0.05, chrome, 0, 1.18, bz); box(g, w + 0.05, 0.08, boxL + 0.05, chrome, 0, 4.32, bz);
      const st = useLogo ? logoSide(false) : sideTex(brand[0], brand[1]);
      for (const sx of [-1, 1]) { plane(boxL - 0.12, 2.95, st, sx * (w / 2 + 0.012), 2.78, bz, sx * Math.PI / 2); box(g, 0.05, 0.42, boxL * 0.55, chrome, sx * (w / 2 - 0.05), 0.72, bz - 0.4);                      // Seitlicher Unterfahrschutz
        for (const k of [-0.42, -0.14, 0.14, 0.42]) { const ml = new T.Mesh(new T.SphereGeometry(0.05, 6, 5), amberM); ml.position.set(sx * (w / 2 + 0.03), 1.3, bz + k * boxL); g.add(ml); } cyl(0.06, 0.75, darkM, sx * 0.8, 0.6, bz - boxL / 2 + 1.5, 'y'); }
      plane(w - 0.08, 2.95, useLogo ? rearLogo : rearTex, 0, 2.78, half + 0.012, 0);
      box(g, w, 0.14, 0.14, darkM, 0, 0.6, half - 0.06); for (const sx of [-1, 1]) { box(g, 0.1, 0.5, 0.1, darkM, sx * 0.8, 0.85, half - 0.06); lamp(reflM, 0.5, 0.08, sx * 0.75, 1.3, half + 0.02); }
      for (const sx of [-0.8, -0.4, 0, 0.4, 0.8]) { const ml = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), tailM); ml.position.set(sx, 4.3, half + 0.01); g.add(ml); }
      axle(-half + 1.1, 0.55, w, false); axle(-half + 3.3, 0.55, w, true); axle(half - 2.5, 0.55, w, true); axle(half - 1.25, 0.55, w, true); tailY = 1.02;
    } else if (t.kind === 'transporter') {
      // ---- Transporter: Kastenwagen mit Schiebetür, Dachträger und Leiter ----
      w = 2.1;
      box(g, w, 1.25, t.len, paint, 0, 1.1, 0); box(g, w - 0.06, 1.0, t.len - 1.55, paint, 0, 2.2, 0.72);
      const hood = box(g, w - 0.14, 1.0, 1.25, glass, 0, 2.08, -half + 1.02); hood.rotation.x = -0.42; box(g, w - 0.04, 0.5, 0.9, paint, 0, 1.55, -half + 0.45);
      plane(w * 0.6, 0.36, grilleTex, 0, 1.05, -half - 0.012, Math.PI); box(g, w + 0.05, 0.3, 0.24, darkM, 0, 0.58, -half - 0.02); box(g, w + 0.05, 0.3, 0.24, darkM, 0, 0.58, half + 0.02);
      const st = useLogo ? logoSide(true) : sideTex(brand[0], brand[1], true);
      for (const sx of [-1, 1]) { plane(t.len - 2.0, 1.7, st, sx * (w / 2 + 0.012), 1.75, 0.85, sx * Math.PI / 2); box(g, 0.06, 0.62, 0.95, glass, sx * (w / 2 + 0.005), 2.05, -half + 1.25); mirror(sx, w, 2.1, -half + 0.85);
        lamp(headM, 0.42, 0.2, sx * 0.72, 1.12, -half - 0.03); lamp(amberM, 0.14, 0.14, sx * 0.98, 1.12, -half - 0.03); box(g, 0.03, 1.7, 0.03, blackM, sx * (w / 2 + 0.012), 1.75, -half + 1.85); box(g, 0.03, 0.03, t.len - 2.2, blackM, sx * (w / 2 + 0.012), 2.62, 0.8); box(g, 0.03, 0.07, 0.18, chrome, sx * (w / 2 + 0.02), 1.6, -half + 2.0); }
      plane(w - 0.16, 1.9, useLogo ? rearLogo : rearTex, 0, 1.75, half + 0.012, 0);
      for (const z of [-0.2, 0.9, 2.0]) box(g, w - 0.1, 0.06, 0.08, chrome, 0, 2.78, z - 0.3); for (const sx of [-1, 1]) box(g, 0.06, 0.06, 2.6, chrome, sx * (w / 2 - 0.12), 2.78, 0.6);          // Dachträger
      for (const sx of [0.35, 0.75]) box(g, 0.04, 2.0, 0.04, chrome, sx, 1.8, half + 0.06); for (const y of [1.0, 1.4, 1.8, 2.2, 2.6]) box(g, 0.44, 0.04, 0.04, chrome, 0.55, y, half + 0.06);   // Leiter
      axle(-half + 1.0, 0.42, w, false); axle(half - 1.05, 0.42, w, false); tailY = 0.98;
    } else if (t.kind === 'wohnmobil') {
      // ---- Wohnmobil: Alkoven über dem Fahrerhaus, Markise, Dachhaube, Fahrräder am Heck ----
      w = 2.3; const cabL = 1.9, bodyL = t.len - cabL, bz = half - bodyL / 2, cream = mat(0xf2efe6, { roughness: 0.45, metalness: 0.15 });
      box(g, w - 0.2, 1.1, cabL, paint, 0, 1.05, -half + cabL / 2); const hood = box(g, w - 0.3, 0.9, 1.0, glass, 0, 1.95, -half + 1.0); hood.rotation.x = -0.5;
      plane(w * 0.55, 0.32, grilleTex, 0, 0.95, -half - 0.012, Math.PI); box(g, w - 0.1, 0.28, 0.22, darkM, 0, 0.55, -half - 0.02);
      box(g, w, 2.35, bodyL, cream, 0, 1.8, bz); box(g, w, 0.95, 1.7, cream, 0, 2.52, -half + 1.2);                                              // Aufbau, Alkoven
      const st = useLogo ? logoSide(false) : cv(512, 192, (x) => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 512, 192); x.strokeStyle = brand[1]; x.lineWidth = 16; x.beginPath(); x.moveTo(0, 150); x.bezierCurveTo(160, 60, 320, 190, 512, 90); x.stroke(); x.strokeStyle = '#2fd5ff'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 170); x.bezierCurveTo(160, 80, 320, 210, 512, 110); x.stroke(); x.fillStyle = '#3a4050'; x.font = '800 30px system-ui'; x.fillText('SONNTAGSFAHRER 520', 150, 40); });
      for (const sx of [-1, 1]) { plane(bodyL - 0.1, 2.2, st, sx * (w / 2 + 0.012), 1.82, bz, sx * Math.PI / 2); for (const z of [-0.9, 0.9]) { box(g, 0.05, 0.6, 0.95, glass, sx * (w / 2 + 0.02), 2.05, bz + z); box(g, 0.06, 0.68, 1.03, blackM, sx * (w / 2 + 0.008), 2.05, bz + z); }
        mirror(sx, w - 0.2, 1.85, -half + 0.75); lamp(headM, 0.4, 0.2, sx * 0.72, 1.05, -half - 0.03); box(g, 0.05, 0.5, 0.75, glass, sx * (w / 2 - 0.09), 1.85, -half + 1.2); }
      cyl(0.09, bodyL - 0.8, mat(0xd8233a, { roughness: 0.5 }), w / 2 + 0.08, 2.85, bz, 'z');                                                     // Markise
      box(g, 0.9, 0.16, 0.9, mat(0xdfe4ee), 0, 3.06, bz + 0.4); box(g, 0.5, 0.1, 1.2, darkM, 0, 3.03, bz - 1.4);                                   // Dachhaube, Solarfeld
      plane(w - 0.3, 1.2, rearTex, 0, 2.2, half + 0.012, 0); if (useLogo) plane(1.4, 0.44, logoTex(), 0, 2.72, half + 0.02, 0);
      // Fahrradträger mit zwei Rädern
      box(g, 1.9, 0.05, 0.05, chrome, 0, 1.0, half + 0.35); for (const sx of [-0.8, 0.8]) box(g, 0.05, 0.05, 0.4, chrome, sx, 1.0, half + 0.18);
      for (const [dz, c] of [[0.24, 0xe8233a], [0.46, 0x2fd5ff]]) { const fm = mat(c, { roughness: 0.4 }); for (const sx of [-0.5, 0.5]) { const wl = new T.Mesh(new T.TorusGeometry(0.33, 0.028, 6, 22), blackM); wl.position.set(sx, 1.36, half + dz); g.add(wl); }
        box(g, 1.0, 0.035, 0.035, fm, 0, 1.36, half + dz); const tb = box(g, 0.62, 0.035, 0.035, fm, -0.12, 1.6, half + dz); tb.rotation.z = 0.5; const sb = box(g, 0.55, 0.035, 0.035, fm, 0.18, 1.6, half + dz); sb.rotation.z = -0.9; box(g, 0.22, 0.05, 0.08, blackM, 0.3, 1.86, half + dz); box(g, 0.05, 0.05, 0.36, blackM, -0.42, 1.86, half + dz); }
      axle(-half + 0.95, 0.4, w - 0.1, false); axle(half - 1.5, 0.4, w, false); tailY = 0.9;
    } else {
      // ---- Kombi: Familienauto mit Dachbox, Fensterrahmen, Türgriffen, Auspuff ----
      w = 1.85;
      box(g, w, 0.55, t.len, paint, 0, 0.7, 0); box(g, w - 0.05, 0.22, t.len - 0.12, paint, 0, 1.08, 0); const bon = box(g, w - 0.1, 0.1, 1.2, paint, 0, 1.2, -half + 0.72); bon.rotation.x = 0.06;
      box(g, w - 0.2, 0.6, t.len * 0.58, glass, 0, 1.5, 0.42); box(g, w - 0.16, 0.07, t.len * 0.6, paint, 0, 1.83, 0.42);
      const wsF = box(g, w - 0.24, 0.66, 0.06, glass, 0, 1.5, -half + 1.42); wsF.rotation.x = -0.5; const wsR = box(g, w - 0.24, 0.6, 0.06, glass, 0, 1.5, half - 0.42); wsR.rotation.x = 0.35;
      for (const sx of [-1, 1]) { for (const z of [-0.28, 0.5, 1.28]) box(g, 0.07, 0.6, 0.09, paint, sx * (w / 2 - 0.11), 1.5, z); mirror(sx, w - 0.1, 1.28, -half + 1.5);
        for (const z of [-0.1, 0.75]) { box(g, 0.02, 0.5, 0.02, blackM, sx * (w / 2 + 0.005), 0.92, z + 0.4); box(g, 0.03, 0.04, 0.16, chrome, sx * (w / 2 + 0.015), 1.06, z + 0.15); }
        lamp(headM, 0.4, 0.16, sx * 0.62, 0.86, -half - 0.03); lamp(amberM, 0.12, 0.1, sx * 0.86, 0.86, -half - 0.03); box(g, 0.05, 0.05, t.len * 0.5, chrome, sx * (w / 2 - 0.2), 1.9, 0.42); box(g, w + 0.02, 0.06, 0.02, blackM, 0, 0.62, 0); }
      plane(w * 0.6, 0.22, grilleTex, 0, 0.72, -half - 0.012, Math.PI); for (const z of [-half - 0.02, half + 0.02]) box(g, w + 0.06, 0.22, 0.18, darkM, 0, 0.48, z);
      for (const z of [0.0, 0.85]) box(g, w * 0.86, 0.05, 0.06, chrome, 0, 1.94, z);
      const rb = box(g, w * 0.62, 0.36, 1.7, mat(useLogo ? 0xffd21f : 0x23262f, { roughness: 0.45 }), 0, 2.16, 0.42); rb.castShadow = true;                 // Dachbox
      if (useLogo) for (const sx of [-1, 1]) plane(1.0, 0.31, logoTex(), sx * (w * 0.31 + 0.012), 2.16, 0.42, sx * Math.PI / 2);
      if (useLogo) plane(0.9, 0.28, logoTex(), 0, 1.02, half + 0.02, 0);
      cyl(0.04, 0.3, chrome, 0.55, 0.36, half - 0.05, 'z');
      axle(-half + 0.85, 0.36, w, false); axle(half - 0.85, 0.36, w, false); tailY = 0.86;
    }
    // Rücklichter, Kennzeichen, Blinker hinten
    for (const sx of [-1, 1]) { lamp(tailM, 0.34, 0.2, sx * (w / 2 - 0.26), tailY, half + 0.035); lamp(reflM, 0.12, 0.2, sx * (w / 2 - 0.52), tailY, half + 0.035); }
    const pl = new T.Mesh(new T.PlaneGeometry(0.62, 0.16), new T.MeshBasicMaterial({ map: plateTex })); pl.position.set(0, tailY - 0.3, half + 0.13); g.add(pl);
    const bl = [-1, 1].map(sx => lamp(new T.MeshBasicMaterial({ color: 0xffa020, toneMapped: false }), 0.2, 0.2, sx * (w / 2 - 0.04), tailY + 0.24, half + 0.045));
    g.userData.blink = bl;
    return g;
  }
  // F1-Überholer: Formel-Wagen in fünf Lackierungen (Bauteile aus coaster-f1.js, dort Fahrtrichtung +x), Glanzlack, Scheinwerfer, rotes Regenlicht
  const F1_LOOK = [{ col: 0xd8121f, acc: 0xffffff }, { col: 0xc8ccd4, acc: 0x12c9b5 }, { col: 0xff7a1a, acc: 0x1b1f2a }, { col: 0x1b4fd0, acc: 0xffe14a }, { col: 0x0f6a4a, acc: 0xffffff }];
  const f1Meshes = new Map();
  function f1Mesh(f) {
    const g = new T.Group(), k = F1_LOOK[f.col % F1_LOOK.length], inner = f1Car({ col: k.col, acc: k.acc, stripe: true, num: String(f.num), wideWing: true, helm: k.acc, rimGlow: false }); inner.rotation.y = Math.PI / 2; inner.scale.setScalar(1.12); g.add(inner);
    realLook(g); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    for (const sx of [-0.55, 0.55]) { const hl = new T.Sprite(new T.SpriteMaterial({ map: glowTexC, color: 0xfff6e0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); hl.scale.set(1.6, 1.6, 1); hl.position.set(sx, 0.55, -3.6); g.add(hl); }
    const rl = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.08), new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false })); rl.position.set(0, 0.75, 2.6); g.add(rl);
    const beam = new T.Mesh(new T.CylinderGeometry(0.3, 3.2, 22, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, -11), addM({ color: 0xfff2d0, opacity: 0.1 })); beam.position.set(0, 0.6, -3.6); g.add(beam);
    g.userData.wheels = inner.userData.wheels || []; return g;
  }
  function f1Visual(dt) {
    const list = X.race.f1 || [];
    for (const [f, m] of f1Meshes) if (!list.includes(f)) { group.remove(m); f1Meshes.delete(f); }
    for (const f of list) { let m = f1Meshes.get(f); if (!m) { m = f1Mesh(f); f1Meshes.set(f, m); group.add(m); }
      track.at(f.s, tmpA); m.position.set(tmpA.x + tmpA.lx * f.lat, (tmpA.y || 0) + 0.05, tmpA.z + tmpA.lz * f.lat); m.rotation.y = Math.atan2(-tmpA.tx, -tmpA.tz); m.userData.wheels.forEach(w => { w.rotation.z -= f.v * dt / 0.43; }); }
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
  const update0 = track.update, drawMini0 = track.drawMini; let envRT = null, shadowSave = null;
  realLook(group); // Welt: Glanzmaterialien statt Comic-Schattierung, keine Konturen
  let plus = { update() {} }; try { plus = addYasPlus(track); } catch (e) { console.warn('yas-plus', e); } // Ausschmückung: fällt sie aus, fährt die Strecke trotzdem
  // Kamera-Look: kühle Schatten, warmes Licht, leichte Vignette, wenig Korn, kräftiges Glühen nur bei hellen Lichtern
  // Mehr Plastik (Kevin, 12.12.2026: „alles soll mehr nach richtiger 3d animation aussehen“): Die ganze Umgebung wirft Schatten
  // (Palmen, Masten, Gebäude, Schleicher, Kamele), nicht nur die Fahrzeuge; tief stehende Abendsonne für lange Schatten; kräftigeres Hauptlicht.
  const _bs = new T.Vector3();
  const markCast = root => root.traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial || o.material.transparent || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); o.geometry.boundingBox.getSize(_bs).multiply(o.scale); if (Math.max(_bs.x, _bs.z) < 260) { o.castShadow = true; o.receiveShadow = true; } });
  track.look = Object.assign({}, track.look || {}, { sun: [-125, 62, 40], grade: { shade: [0.9, 0.96, 1.05], light: [1.06, 1.0, 0.93], vig: 0.26, grain: 0.018, sat: 1.04, glow: 0.45, thr: 0.8, blur: 0 } });
  markCast(group);
  track.attach = ctx => {
    dom();
    // Spiegelung und Fahrzeuge ohne Comic-Look (die Fahrzeuge werden je Rennen neu gebaut, darum hier)
    // Schattenfenster von 16 auf 60 m Halbbreite, feinere Schattenkarte; wird beim Verlassen zurückgestellt
    { const sh = ctx.sun.shadow, c = sh.camera; shadowSave = { l: c.left, r: c.right, t: c.top, b: c.bottom, far: c.far, w: sh.mapSize.x, h: sh.mapSize.y, nb: sh.normalBias };
      c.left = c.bottom = -60; c.right = c.top = 60; c.far = 520; c.updateProjectionMatrix(); sh.mapSize.set(2048, 2048); sh.normalBias = 0.12; if (sh.map) { sh.map.dispose(); sh.map = null; } }
    // Himmelsspiegelung für alle Glanzmaterialien, Fahrzeuge ohne Comic-Look (werden je Rennen neu gebaut, darum hier)
    try { envRT = skyEnv(ctx.renderer, false); ctx.scene.environment = envRT.texture; } catch (e) { envRT = null; }
    const rc = new Map(); ctx.scene.children.forEach(o => { if (o !== group && o.type === 'Group' && !o.isLight) realLook(o, rc); });
    X = Object.assign({ me: ctx.player, special: !ctx.online, flashT: 0, panelH: null, pol: SLOTS.map(sl => ({ pos: sl.park.clone() })) }, ctx); SLOTS.forEach(sl => { sl.r = null; });
  };
  track.detach = () => {
    if (!X) return;
    if (envRT) { if (X.scene.environment === envRT.texture) X.scene.environment = null; envRT.dispose(); envRT = null; }
    if (shadowSave) { const sh = X.sun.shadow, c = sh.camera, v = shadowSave; c.left = v.l; c.right = v.r; c.top = v.t; c.bottom = v.b; c.far = v.far; c.updateProjectionMatrix(); sh.mapSize.set(v.w, v.h); sh.normalBias = v.nb; if (sh.map) { sh.map.dispose(); sh.map = null; } shadowSave = null; }
    for (const m of meshes.values()) group.remove(m); meshes.clear(); for (const m of f1Meshes.values()) group.remove(m); f1Meshes.clear();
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
    light(dt); policeVisual(dt); panel(); trafficVisual(t); itemsVisual(t); f1Visual(dt);
    X.sun.intensity = Math.max(X.sun.intensity, 1.55); X.sun.color.setHex(0xffcf9a); // warmes, kräftiges Hauptlicht: Formen und Schatten treten hervor
  };
  // Karte: Section-Control blau
  track.drawMini = (c, w, h, pad, col) => {
    drawMini0(c, w, h, pad, col);
    c.beginPath(); for (let s = SC.s0; s <= SC.s1; s += 6) { const a = track.at(s, tmpA), q = track.mini(a.x, a.z, w, h, pad); if (s === SC.s0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.strokeStyle = '#3aa0ff'; c.lineWidth = 5; c.stroke();
  };
  track.sectionAt = SC;
  return track;
}

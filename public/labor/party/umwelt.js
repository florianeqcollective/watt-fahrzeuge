// Umwelt: fortlaufende Tageszeit, Wetter und Regen (Stage 0.33.0, Wunsch Flo 08.12.2026: Tag/Nacht wie in Satisfactory, Planeten, Regen).
// Die Welten kennen weiter nur Tag und Nacht (theme). Dieses Modul nimmt beide Zustände als Eckwerte auf und blendet dazwischen stufenlos;
// die Sonne wandert, nachts steht der Mond, Planeten und Sterne erscheinen, Wetter dämpft Licht, Himmel und Sicht.
import { applySky } from './himmel.js';
import { makePlaneten } from './planeten.js';
import { SUN_OFFSET } from './shadows.js';
const T = THREE, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Reine Rechenfunktionen (getestet)
// Satisfactory-Rhythmus: 75 % des Tages hell, 25 % Nacht (45 von 60 Minuten Tag, 15 Nacht)
export const DAY_SHARE = 0.75;
export const sunAngle = t => t < DAY_SHARE ? Math.PI * t / DAY_SHARE : Math.PI + Math.PI * (t - DAY_SHARE) / (1 - DAY_SHARE);
export const elevation = t => Math.sin(sunAngle(t));
export const nightFactor = e => 1 - sstep(-0.12, 0.22, e);
export const duskGlow = e => Math.exp(-Math.pow(e / 0.18, 2));
export function lightDir(t) {
  const a = sunAngle(t), e = Math.sin(a), d = new T.Vector3(Math.cos(a) * 0.9, e, 0.45);
  if (e < 0.04) { d.x = -d.x; d.y = -e; }                  // unter dem Horizont: Mondlicht von der Gegenseite
  d.y = Math.max(d.y, 0.25); return d.normalize();
}
export const startPhase = night => night ? 0.875 : 0.25;       // 0.375 = Mittag, 0.875 = Mitternacht
export const WEATHER = { clear: 0, cloudy: 0.45, rain: 1 };
// Nebeldichte schwankt im Tagesverlauf: Morgen- und Abenddunst, dazu eine langsame Welle
export const fogSwing = (t, e) => 1 - 0.3 * duskGlow(e) + 0.1 * Math.sin(2 * Math.PI * t * 2.3);
export function weatherEffect(w) { const o = clamp(w * 1.4, 0, 1); return { overcast: o, fogNear: 1 - 0.55 * w, fogFar: 1 - 0.6 * w, hemi: 1 - 0.2 * w, sun: 1 - 0.75 * o, rain: sstep(0.35, 0.8, w) }; }

function snapshot(scene, hemi, sun) {
  const f = scene.fog;
  return { fogC: f ? f.color.clone() : new T.Color(0x888888), near: f ? f.near : 100, far: f ? f.far : 500, hemiI: hemi.intensity, hemiC: hemi.color.clone(), hemiG: hemi.groundColor.clone(), sunI: sun.intensity, sunC: sun.color.clone() };
}

export function makeRain(n = 1600) {
  const pos = new Float32Array(n * 6), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed[i * 3] = Math.random() * 40 - 20; seed[i * 3 + 1] = Math.random() * 30; seed[i * 3 + 2] = Math.random() * 40 - 20; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.LineBasicMaterial({ color: 0xbcc8e0, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const lines = new T.LineSegments(g, m); lines.frustumCulled = false; lines.visible = false; lines.renderOrder = 5;
  let t = 0;
  function update(dt, cam, intensity) {
    lines.visible = intensity > 0.02; if (!lines.visible) return;
    t += dt; m.opacity = 0.42 * intensity;
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, P = g.attributes.position.array, fall = 26, len = 0.55 + 0.5 * intensity, wind = 3;
    const count = Math.floor(n * (0.25 + 0.75 * intensity));
    for (let i = 0; i < n; i++) {
      const j = i * 6;
      if (i >= count) { P[j] = P[j + 3] = cx; P[j + 1] = P[j + 4] = cy - 50; P[j + 2] = P[j + 5] = cz; continue; }
      const y = ((seed[i * 3 + 1] - t * fall) % 30 + 30) % 30, x = cx + seed[i * 3] + (30 - y) * wind * 0.02 * 0, z = cz + seed[i * 3 + 2];
      P[j] = x; P[j + 1] = cy - 8 + y; P[j + 2] = z; P[j + 3] = x - wind * 0.02 * len; P[j + 4] = cy - 8 + y + len; P[j + 5] = z;
    }
    g.attributes.position.needsUpdate = true;
  }
  return { lines, update, dispose() { g.dispose(); m.dispose(); } };
}

// ctx: { scene, hemi, sun, camera, track, S }
export function createUmwelt(ctx) {
  const { scene, hemi, sun, camera, track } = ctx, S = ctx.S || {};
  const forced = track.fixedNight === true || track.fixedNight === false;  // Landschaft gibt die Tageszeit vor (Schwanensee-Varianten)
  const fixed = forced || S.night === true || S.night === false;         // feste Tageszeit aus dem Menü
  const dayLen = (S.dayMin || 60) * 60;
  const startNight = forced ? track.fixedNight : S.night == null ? !!track.def.defaultNight : S.night;
  const box = { scene, camera, hemi, sun };
  track.theme(false, box); const D = snapshot(scene, hemi, sun);
  track.theme(true, box); const N = snapshot(scene, hemi, sun);
  let t = forced && track.sunPhase != null ? track.sunPhase : startPhase(startNight), isNight = startNight; track.theme(isNight, box);
  const planets = makePlaneten(), rain = makeRain();
  scene.add(planets.group, rain.lines);
  if (track.stars) track.stars.material.transparent = true;
  let w = 0, wTarget = 0, wTimer = 0;
  const mode = S.weather || track.weather || 'auto';
  const pickWeather = () => { const r = Math.random(); return r < 0.55 ? 0 : r < 0.75 ? WEATHER.cloudy : WEATHER.rain; };
  if (mode === 'rain') { w = wTarget = 1; } else if (mode === 'cloudy') { w = wTarget = WEATHER.cloudy; } else if (mode === 'clear') { w = wTarget = 0; }
  const raw = new T.Vector3(), col = new T.Color(), orange = new T.Color(0xff8a4a), grey = new T.Color(0x8a93a0), dir = new T.Vector3();
  const state = { f: 0, w, e: 0 };
  function update(dt) {
    if (!fixed) t = (t + dt / dayLen) % 1;
    const e = elevation(t), f = fixed ? (startNight ? 1 : 0) : nightFactor(e);
    if (fixed) { /* feste Tageszeit: Sonnenstand wie beim Start, aber ohne Wanderung */ }
    if (mode === 'auto') { wTimer -= dt; if (wTimer <= 0) { wTarget = pickWeather(); wTimer = 150 + Math.random() * 240; } }
    w += clamp(wTarget - w, -dt / 60, dt / 60);                                    // Wetter wechselt über rund eine Minute
    const fx = weatherEffect(w), glow = duskGlow(e) * (1 - fx.overcast * 0.6) * (fixed && !forced ? 0 : 1);
    if (!fixed && (f > 0.5) !== isNight) { isNight = f > 0.5; track.theme(isNight, box); }
    // Licht
    dir.copy(fixed ? lightDir(forced ? t : startPhase(startNight)) : lightDir(t)); SUN_OFFSET.copy(dir).multiplyScalar(140);
    hemi.intensity = (D.hemiI + (N.hemiI - D.hemiI) * f) * fx.hemi; hemi.color.copy(D.hemiC).lerp(N.hemiC, f); hemi.groundColor.copy(D.hemiG).lerp(N.hemiG, f);
    sun.intensity = (D.sunI + (N.sunI - D.sunI) * f) * fx.sun * (1 - 0.2 * (1 - sstep(-0.05, 0.12, e)) * (fixed ? 0 : 1));
    sun.color.copy(D.sunC).lerp(N.sunC, f).lerp(orange, 0.5 * glow).lerp(grey, 0.5 * fx.overcast);
    // Dunst
    if (scene.fog) {
      scene.fog.color.copy(D.fogC).lerp(N.fogC, f).lerp(orange, 0.3 * glow).lerp(col.copy(grey).multiplyScalar(1 - 0.65 * f), 0.7 * fx.overcast);
      const sw = fixed ? 1 : fogSwing(t, e); scene.fog.near = (D.near + (N.near - D.near) * f) * fx.fogNear * sw; scene.fog.far = (D.far + (N.far - D.far) * f) * fx.fogFar * sw;
      scene.background = scene.fog.color.clone();
    }
    // Himmel, Sterne, Planeten
    if (track.skyDome) applySky(track.skyDome, scene.fog ? scene.fog.color.getHex() : 0x888888, f, raw.set(Math.cos(sunAngle(t)) * 0.9, e, 0.45), fx.overcast, col.copy(grey).multiplyScalar(1 - 0.7 * f).getHex());
    const starOp = sstep(0.35, 0.9, f) * (1 - fx.overcast);
    if (track.stars) { track.stars.visible = starOp > 0.02; track.stars.material.opacity = starOp; track.stars.rotation.set(0.4, sunAngle(t) * 0.5, 0); }
    planets.setOpacity(starOp); planets.group.rotation.set(0.4, sunAngle(t) * 0.5, 0); planets.group.position.copy(camera.position);
    rain.update(dt, camera, fx.rain);
    Object.assign(state, { f, w, e, t });
  }
  return { update, state, planets, rain, setPhase(x) { t = x; }, setWeather(m) { wTarget = WEATHER[m] != null ? WEATHER[m] : wTarget; }, dispose() { scene.remove(planets.group, rain.lines); rain.dispose(); } };
}

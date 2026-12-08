// Prozedurale Texturen für die Fahrzeuge (Wunsch Flo, 07.12.2026, 11:08: „Texturen würden sich auch gut machen“).
// Alles wird einmal im Browser auf Canvas gezeichnet, keine Bilddateien, keine fremden Vorlagen. Die Texturen sind helle Muster, die mit der
// Farbe des Materials malgenommen werden (Lack mit Kratzern, Rost, Blechnähten und Nieten; Reifenprofil; gebürstetes Metall).
import { M } from './vehicles.js';
const T = THREE;
const cache = {};
const rnd = (a, b) => a + Math.random() * (b - a);
function mk(size, draw, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (repeat) t.repeat.set(repeat[0], repeat[1]); return t;
}
// Lack: heller Grund, Dreck-Flecken, Kratzer, Rostpunkte, Blechnaht mit Nieten
export function paintTex(w) {
  w = w || { dirt: 1, scratch: 1, rust: 1 }; const key = 'paint' + w.dirt + '_' + w.scratch + '_' + w.rust;
  return cache[key] || (cache[key] = mk(512, (g, S) => {
    g.fillStyle = '#f4f2f8'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < Math.round(120 * w.dirt); i++) { const x = rnd(0, S), y = rnd(0, S), r = rnd(10, 60); const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(70,55,60,' + rnd(0.04, 0.14) + ')'); k.addColorStop(1, 'rgba(70,55,60,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.lineCap = 'round';
    for (let i = 0; i < Math.round(90 * w.scratch); i++) { const x = rnd(0, S), y = rnd(0, S), a = rnd(-0.6, 0.6), l = rnd(8, 46); g.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(40,30,40,0.35)'; g.lineWidth = rnd(0.6, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < Math.round(70 * w.rust); i++) { const x = rnd(0, S), y = rnd(0, S), r = rnd(1.5, 6); g.fillStyle = 'rgba(' + Math.round(rnd(120, 170)) + ',' + Math.round(rnd(60, 80)) + ',30,' + rnd(0.25, 0.6) + ')'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
    // Blechnähte (Kreuz in der Mitte der Kachel) mit Nieten
    g.strokeStyle = 'rgba(30,20,40,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, S / 2 + 3); g.lineTo(S, S / 2 + 3); g.moveTo(S / 2 + 3, 0); g.lineTo(S / 2 + 3, S); g.stroke();
    for (let i = 0; i < 16; i++) for (const q of [S / 2 - 9, S / 2 + 12]) { const p = i * S / 16 + S / 32; for (const [x, y] of [[p, q], [q, p]]) { g.fillStyle = 'rgba(30,20,40,0.6)'; g.beginPath(); g.arc(x, y, 3.4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - 0.8, y - 0.8, 1.4, 0, 6.3); g.fill(); } }
  }));
}
// Reifenlauffläche: Winkelprofil (Fischgräten), v quer über die Breite, u rund um den Reifen
export function treadTex() {
  return cache.tread || (cache.tread = mk(256, (g, S) => {
    g.fillStyle = '#d8d6e0'; g.fillRect(0, 0, S, S); g.fillStyle = '#3c3a4a';
    const n = 8; for (let i = 0; i < n; i++) { const x = i * S / n; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, S / 2); g.lineTo(x + S / n * 0.45, S / 2 + s * S * 0.5); g.lineTo(x + S / n * 0.62, S / 2 + s * S * 0.5); g.lineTo(x + S / n * 0.17, S / 2); g.closePath(); g.fill(); } }
    g.fillStyle = '#9a98a8'; g.fillRect(0, S / 2 - 3, S, 6);
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd(0.02, 0.1) + ')'; g.fillRect(rnd(0, S), rnd(0, S), rnd(1, 3), rnd(1, 3)); }
  }, [14, 1]));
}
// Reifenflanke: Ringe und Schriftfeld
export function sideTex() {
  return cache.side || (cache.side = mk(256, (g, S) => {
    g.fillStyle = '#b8b6c4'; g.fillRect(0, 0, S, S);
    for (const [r, c] of [[118, '#55536a'], [96, '#8e8ca0'], [70, '#55536a'], [44, '#7c7a90']]) { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(S / 2, S / 2, r, 0, 6.3); g.stroke(); }
    g.fillStyle = '#e8e6f0'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; g.fillRect(S / 2 + Math.cos(a) * 106 - 3, S / 2 + Math.sin(a) * 106 - 6, 6, 12); }
    for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd(0.02, 0.12) + ')'; g.fillRect(rnd(0, S), rnd(0, S), rnd(1, 4), rnd(1, 4)); }
  }));
}
// Gebürstetes Metall
export function metalTex() {
  return cache.metal || (cache.metal = mk(256, (g, S) => {
    g.fillStyle = '#d6d8e4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { g.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '40,40,60') + ',' + rnd(0.05, 0.22) + ')'; g.lineWidth = rnd(0.5, 1.4); const y = rnd(0, S), x = rnd(0, S); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(20, 120), y + rnd(-1, 1)); g.stroke(); }
    for (let i = 0; i < 18; i++) { const x = rnd(0, S), y = rnd(0, S), r = rnd(3, 10); g.fillStyle = 'rgba(150,80,30,' + rnd(0.1, 0.3) + ')'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
  }));
}
// Leder/Sitz: Steppmuster
export function seatTex() {
  return cache.seat || (cache.seat = mk(256, (g, S) => {
    g.fillStyle = '#d9d2d0'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(30,20,20,0.5)'; g.lineWidth = 3;
    for (let i = -S; i < S * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
    for (let i = 0; i < 800; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd(0.03, 0.1) + ')'; g.fillRect(rnd(0, S), rnd(0, S), 2, 2); }
  }));
}

// Boxen: UV nach Kantenlänge skalieren, damit Nähte und Nieten nicht gestreckt werden (eine Kachel je 'unit' Meter)
export function texturize(root, unit, tex) {
  const map = tex || paintTex(); unit = unit || 1.3; const done = new Set(); const mc = texturize.mc || (texturize.mc = new Map());
  root.traverse(o => {
    if (!o.isMesh || !o.material || o.material.type !== 'MeshToonMaterial' || o.material.map || done.has(o)) return;
    if (o.material === M.lime || o.material === M.dark || o.material === M.rubber || o.material === M.glass || o.material === M.steel) return;
    const gm = o.geometry; if (!gm || !gm.attributes.uv) return; done.add(o);
    const g2 = gm.clone(), uv = g2.attributes.uv, sc = o.scale;
    if (gm.type === 'BoxGeometry') {
      const p = gm.parameters, W = p.width * sc.x / unit, H = p.height * sc.y / unit, Dp = p.depth * sc.z / unit; const dims = [[Dp, H], [Dp, H], [W, Dp], [W, Dp], [W, H], [W, H]];
      const nv = uv.count / 6; for (let f = 0; f < 6; f++) for (let i = 0; i < nv; i++) { const k = f * nv + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
    } else { for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2, uv.getY(k) * 2); }
    uv.needsUpdate = true; o.geometry = g2;
    let per = mc.get(map); if (!per) { per = new Map(); mc.set(map, per); } let m = per.get(o.material); if (!m) { m = o.material.clone(); m.map = map; per.set(o.material, m); } o.material = m;
  });
}
// Gemeinsame Materialien bekommen ihre Oberfläche einmal
export function skinShared() {
  if (skinShared.done) return; skinShared.done = true;
  M.steel.map = metalTex(); M.steel.needsUpdate = true;
}
// Reifen: Lauffläche und Flanke
export function tireSkin(spin, R, w) {
  spin.children.forEach(o => {
    if (o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry' && o.material === M.rubber && Math.abs(o.geometry.parameters.radiusTop - R) < 1e-6) {
      const tread = new T.MeshToonMaterial({ color: 0x3a3848, map: treadTex(), gradientMap: M.rubber.gradientMap }), side = new T.MeshToonMaterial({ color: 0x4c4a5e, map: sideTex(), gradientMap: M.rubber.gradientMap });
      o.material = [tread, side, side];
    }
  });
}

// Lack mit Glanz (Stage 0.24.0, Wunsch Flo 08.12.2026, 18:00: Qualität wie in der Videovorlage, alles generiert): wandelt die Toon-Materialien einer Karosserie
// in glänzende Materialien um (Lichtreflex auf Lack und Metall, dunkle Teile matter). Gleiche Quellmaterialien bleiben gemeinsam genutzt.
// Seit 0.27.0 (Flo, 08.12.2026, 18:13: „zu knallig und zu Bonbon“) werden die Farben dabei etwas gedämpft: weniger Sättigung, leicht dunkler, weniger Eigenleuchten.
export const MUTE = { sat: 0.72, light: 0.94, glow: 0.65 };
export function muted(c) { const h = {}; c.getHSL(h); return new T.Color().setHSL(h.h, h.s * MUTE.sat, h.l * MUTE.light); }
export function gloss(root, matte) {
  const mc = gloss.mc || (gloss.mc = new Map());
  root.traverse(o => {
    const m = o.material; if (!o.isMesh || !m || m.type !== 'MeshToonMaterial') return;
    const key = matte ? m.uuid + 'm' : m; let p = mc.get(key);
    if (!p) {
      const dark = (m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11) < 0.12;
      p = new T.MeshPhongMaterial({ color: muted(m.color), emissive: m.emissive.clone().multiplyScalar(MUTE.glow), map: m.map || null, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite,
        shininess: matte ? 10 : dark ? 22 : 70, specular: new T.Color(matte ? 0x151518 : dark ? 0x1c1c24 : 0x666666) });
      mc.set(key, p);
    }
    o.material = p;
  });
}

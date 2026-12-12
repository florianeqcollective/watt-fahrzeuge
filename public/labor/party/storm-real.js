// Gegenwind-Sturm in neuer Optik (Kevin, 12.12.2026: „der sturm soll auch eine viel bessere grafik bekommen“, weg vom Comic-Stil).
// Statt der Comic-Wolke mit Gesicht: eine dunkle Gewitterzelle aus vielen weichen Wolkenballen mit Abendlicht an den Rändern,
// Wetterleuchten im Inneren, verästelte Blitze, Regenschleier unter der Wolke und ein drehender Windwirbel, aus dem es bläst.
// Gleiche Schnittstelle wie puffyCloud() und miniCloud() aus storm-fx.js, damit gw-race.js unverändert damit arbeitet.
import { glowTex } from './vehicles.js';
const T = window.THREE, TAU = Math.PI * 2;
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };

// Weicher Wolkenballen: mehrere überlagerte Kreise mit weichem Rand, oben heller als unten
const puffTex = tex(128, 128, (x, w) => { for (let k = 0; k < 9; k++) { const cx = 64 + (rnd(k, 1) - 0.5) * 44, cy = 64 + (rnd(k, 2) - 0.5) * 36, r = 26 + rnd(k, 3) * 22, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }
  const sh = x.createLinearGradient(0, 30, 0, 110); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = sh; x.fillRect(0, 0, w, w);
  const m = x.createRadialGradient(64, 64, 30, 64, 64, 63); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = m; x.fillRect(0, 0, w, w); }); // Rand sicher auf null: sonst sieht man die Kanten der Flächen
// Spiralarme für den Windwirbel
const swirlTex = tex(256, 256, (x, w) => { x.translate(128, 128); x.lineCap = 'round'; for (let a = 0; a < 5; a++) { x.rotate(TAU / 5); for (let i = 0; i < 60; i++) { const u = i / 60, r = 8 + u * 112, an = u * 4.2; x.strokeStyle = 'rgba(255,255,255,' + (0.5 * Math.sin(Math.PI * u)) + ')'; x.lineWidth = 2 + u * 9; x.beginPath(); x.moveTo(Math.cos(an) * r, Math.sin(an) * r); x.lineTo(Math.cos(an + 0.09) * (r + 2.4), Math.sin(an + 0.09) * (r + 2.4)); x.stroke(); } } });
// Regenschleier: senkrechte, unregelmäßige Streifen
const veilTex = tex(128, 256, (x, w, h) => { for (let k = 0; k < 70; k++) { const px = rnd(k, 5) * w, len = 60 + rnd(k, 6) * 190, y0 = rnd(k, 7) * (h - len), g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + (0.15 + rnd(k, 8) * 0.3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px, y0, 1 + rnd(k, 9) * 1.5, len); } });
veilTex.wrapS = veilTex.wrapT = T.RepeatWrapping;

const puff = (c, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color: c, transparent: true, opacity: op, depthWrite: false, fog: false })); m.scale.set(s, s * 0.8, 1); return m; };

// Große Gewitterzelle vor dem Fahrer. set(cheek, open, grin, t): open = es bläst gerade; flash(k) = Wetterleuchten und Blitz.
export function stormCell() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const dark = [0x566078, 0x6a7590, 0x8490ac, 0x9aa6c0], puffs = [];
  // Amboss: breite Krone oben, darunter der dunkle, ausgefranste Bauch
  // Bauch und Regenfahnen enden deutlich über der Straße (Kevin, 12.12.2026: „soll nicht ganz bis zur straße runter reichen“)
  for (let i = 0; i < 80; i++) { const top = i < 30, a = rnd(i) * TAU, r = (top ? 6 + rnd(i, 2) * 13 : rnd(i, 2) * 10), y = top ? 5 + rnd(i, 3) * 6 : -1 + rnd(i, 3) * 6.5, s = (top ? 9 : 9) + rnd(i, 4) * (top ? 8 : 6);
    const p = puff(dark[top ? 2 + (i % 2) : i % 3], s, 0.9); p.position.set(Math.cos(a) * r * 1.5, y, Math.sin(a) * r * 0.45 - 3); p.material.rotation = rnd(i, 5) * TAU; p.renderOrder = 2; body.add(p); puffs.push({ p, ph: rnd(i, 6) * 6, x: p.position.x, y: p.position.y }); }
  // Abendlicht an den Rändern oben, kaltes Dunkel unten
  for (let i = 0; i < 16; i++) { const p = puff(i % 2 ? 0xffb07a : 0xff8a9a, 6 + rnd(i, 11) * 5, 0.38); p.position.set((rnd(i, 12) - 0.5) * 44, 9 + rnd(i, 13) * 4, -4); p.renderOrder = 3; body.add(p); }
  for (let i = 0; i < 10; i++) { const p = puff(0x2a3040, 8 + rnd(i, 21) * 4, 0.85); p.position.set((rnd(i, 22) - 0.5) * 26, -1.5 - rnd(i, 23) * 2, -1); p.renderOrder = 3; body.add(p); }
  // Wetterleuchten im Inneren
  const inner = [[-9, 3], [4, 6], [11, 1]].map(([x, y]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xc8b8ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.set(26, 18, 1); s.position.set(x, y, -1); s.renderOrder = 4; body.add(s); return s; });
  // Regenschleier unter der Wolke
  const veils = []; for (let i = 0; i < 5; i++) { const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { map: { value: veilTex }, off: { value: new T.Vector2() }, col: { value: new T.Color(0xa9b6d6) }, op: { value: 0.55 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform vec2 off; uniform vec3 col; uniform float op; varying vec2 vUv; void main(){ float a = texture2D(map, vUv + off).a; float e = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.75, vUv.y); gl_FragColor = vec4(col, a * e * op); }' });
    const m = new T.Mesh(new T.PlaneGeometry(15, 6.5), mt); m.position.set(-15 + i * 7.5, -6.2, -2 - (i % 2) * 2); m.rotation.z = 0.12; m.renderOrder = 1; g.add(m); veils.push(m); }
  // Windwirbel: drei Spiralscheiben hintereinander, drehen gegenläufig; aus der Mitte bläst es (dort sitzt „face“ für gw-race.js)
  const face = new T.Group(); face.position.set(0, 0.4, 4.4); g.add(face);
  const swirls = [0, 1, 2].map(i => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: swirlTex, color: [0xdfe8ff, 0xb8c8ff, 0xffffff][i], transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide })); m.position.set(0, -1.1, 0.7 - i * 0.9); m.renderOrder = 5; face.add(m); return m; });
  const core = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xe8f0ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); core.position.set(0, -1.1, 0.9); core.renderOrder = 6; face.add(core);
  // Fieses Gesicht (Kevin, 12.12.2026: „ein fieses gesicht kann bleiben, das den sturm rauspustet“), ohne Comic-Konturen:
  // glühende Schlitzaugen, finstere Brauen aus dunklen Wolkenballen, Backen, die beim Luftholen aufquellen,
  // ein dunkler Schlund um den Wirbel und beim Auftakt ein leuchtendes, zackiges Grinsen.
  const eyeTex = tex(128, 64, (x) => { const g2 = x.createRadialGradient(70, 40, 2, 64, 36, 60); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.3, 'rgba(210,180,255,1)'); g2.addColorStop(1, 'rgba(120,60,255,0)'); x.fillStyle = g2;
    x.beginPath(); x.moveTo(6, 22); x.quadraticCurveTo(70, 34, 124, 50); x.quadraticCurveTo(70, 66, 16, 50); x.closePath(); x.fill(); x.fillStyle = 'rgba(8,6,20,.95)'; x.beginPath(); x.ellipse(80, 46, 9, 6, 0.2, 0, TAU); x.fill(); });
  const grinTex = tex(256, 96, (x) => { x.fillStyle = 'rgba(6,6,14,.92)'; x.beginPath(); x.moveTo(8, 18); x.quadraticCurveTo(128, 120, 248, 18); x.quadraticCurveTo(128, 60, 8, 18); x.fill(); x.fillStyle = 'rgba(225,215,255,.95)'; for (let k = 0; k < 11; k++) { const u = (k + 0.5) / 11, px = 20 + u * 216, py = 22 + Math.sin(Math.PI * u) * 30; x.beginPath(); x.moveTo(px - 9, py); x.lineTo(px + 9, py); x.lineTo(px, py + 15); x.closePath(); x.fill(); } });
  const sp = (map, c, blend, op) => new T.Sprite(new T.SpriteMaterial({ map, color: c, transparent: true, opacity: op, depthWrite: false, fog: false, blending: blend ? T.AdditiveBlending : T.NormalBlending }));
  const eyes = [-1, 1].map(sx => { const halo = sp(glowTex, 0x9a6aff, true, 0.5); halo.scale.set(7, 4.4, 1); halo.position.set(sx * 3.4, 2.5, 0.2); halo.renderOrder = 8; face.add(halo);
    const e = sp(eyeTex, 0xffffff, false, 1); e.scale.set(-sx * 4.6, 2.3, 1); e.position.set(sx * 3.4, 2.5, 0.4); e.renderOrder = 9; face.add(e);
    const brow = puff(0x1c2030, 6.5, 0.95); brow.scale.set(7, 2.6, 1); brow.position.set(sx * 3.3, 4.15, 0.6); brow.material.rotation = -sx * 0.38; brow.renderOrder = 10; face.add(brow); return { e, halo, brow, sx }; });
  const cheeks = [-1, 1].map(sx => { const c = puff(0xa6b2cc, 4.8, 0.95); c.position.set(sx * 4.3, -1.3, 0.3); c.renderOrder = 4; face.add(c); return c; });
  const maw = sp(glowTex, 0x05060c, false, 0.95); maw.position.set(0, -1.1, 0.5); maw.renderOrder = 4; face.add(maw);
  const grinS = sp(grinTex, 0xffffff, false, 0); grinS.scale.set(7.5, 2.8, 1); grinS.position.set(0, -1.5, 0.8); grinS.renderOrder = 9; face.add(grinS);
  // Verästelte Blitze: drei Bahnen aus kurzen Leuchtstäben
  const boltM = new T.MeshBasicMaterial({ color: 0xf2ecff, transparent: true, opacity: 0, fog: false, toneMapped: false }), bolts = new T.Group(); g.add(bolts);
  const segG = new T.CylinderGeometry(1, 1, 1, 5), Y = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  const segs = Array.from({ length: 46 }, () => { const m = new T.Mesh(segG, boltM); m.renderOrder = 7; bolts.add(m); return m; });
  const boltGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xd8c8ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); boltGlow.scale.set(22, 34, 1); boltGlow.renderOrder = 6; g.add(boltGlow);
  let n = 0, was = 0;
  const strike = () => { n++; let k = 0; const x0 = (rnd(n, 31) - 0.5) * 26; boltGlow.position.set(x0, -9, 0);
    const path = (x, y, z, len, r, depth) => { for (let i = 0; i < len && k < segs.length; i++) { a.set(x, y, z); x += (rnd(n * 7 + k, 32) - 0.5) * 3.2; y -= 1.4 + rnd(n * 5 + k, 33) * 1.4; z += (rnd(n * 3 + k, 34) - 0.5) * 1.2; b.set(x, y, z); const m = segs[k++]; d.subVectors(b, a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.visible = true;
      if (depth < 2 && rnd(n * 11 + k, 35) < 0.22) path(x, y, z, 4 + Math.floor(rnd(n + k, 36) * 4), r * 0.55, depth + 1); } };
    path(x0, -3, 0, 13, 0.16, 0); for (; k < segs.length; k++) segs[k].visible = false; };
  let blowS = 0;
  return { g, face, mouth: face, blowM: face, glow: { intensity: 0 },
    // cheek: Luftholen (1 bis 1,8), open: bläst (0 bis 1), grin: Auftakt nach dem Treffer, t: Zeit
    set(cheek, open, grin, t) {
      g.scale.setScalar(1); blowS += ((open > 0.1 ? 1 : 0) - blowS) * 0.15; const pull = cheek - 1;
      for (const q of puffs) { q.p.position.x = q.x * (1 + pull * 0.06) + Math.sin(t * 0.5 + q.ph) * 0.5; q.p.position.y = q.y + Math.cos(t * 0.4 + q.ph) * 0.35; }
      swirls.forEach((m, i) => { const s = (4.5 + i * 2.6) * (0.75 + 0.35 * pull + 0.5 * blowS); m.scale.set(s, s, 1); m.rotation.z = t * (i % 2 ? -1 : 1) * (1.6 + i * 0.9 + blowS * 5); m.material.opacity = 0.07 + 0.05 * grin + 0.22 * blowS + 0.08 * pull; });
      core.scale.setScalar(3 + 4 * blowS + 2 * pull); core.material.opacity = 0.15 + 0.4 * blowS;
      veils.forEach((m, i) => { m.material.uniforms.off.value.set(i * 0.21, t * (0.55 + i * 0.07)); });
      inner.forEach((s, i) => { s.material.opacity = Math.max(s.material.opacity * 0.9, 0.05 + 0.06 * Math.sin(t * 2.3 + i * 2)); });
      // Gesicht: Augen verengen sich beim Pusten und glühen beim Lachen, Backen quellen beim Luftholen, Schlund öffnet sich
      eyes.forEach(q => { q.e.scale.set(-q.sx * 4.6, 2.3 * (1 - 0.35 * blowS + 0.15 * grin), 1); q.halo.material.opacity = 0.4 + 0.25 * Math.sin(t * 3) + 0.35 * grin; q.brow.position.y = 4.15 - 0.35 * blowS - 0.2 * grin; });
      cheeks.forEach((c, i) => { const k = 4.8 * (1 + pull * 0.95 - blowS * 0.3); c.scale.set(k, k * 0.8, 1); c.position.x = (i ? 1 : -1) * (4.3 + pull * 0.9); });
      const mw = 3.2 + 4.2 * blowS + 1.6 * pull; maw.scale.set(mw, mw, 1); maw.material.opacity = 0.55 + 0.4 * blowS;
      grinS.material.opacity = blowS > 0.2 ? 0 : Math.min(1, 0.35 + grin) * (1 - pull * 0.8); grinS.scale.set(7.5 + grin * 1.2, 2.8 + grin * 0.6 + Math.sin(t * 22) * 0.12 * grin, 1);
    },
    // k: 1 direkt beim Blitz, klingt auf 0 ab
    flash(k) { if (k > 0.9 && was <= 0.9) { strike(); inner[n % 3].material.opacity = 0.95; } was = k; boltM.opacity = k > 0.25 ? Math.min(1, k * 1.3) * (Math.sin(k * 60) > -0.4 ? 1 : 0.25) : 0; boltGlow.material.opacity = k * 0.55; bolts.visible = k > 0.25; }
  };
}

// Kleine Schauerwolke über einem getroffenen Mitfahrer (für alle anderen sichtbar)
export function miniStorm() {
  const g = new T.Group();
  for (let i = 0; i < 9; i++) { const p = puff([0x343a4c, 0x444b60, 0x565e76][i % 3], 1.6 + rnd(i, 41) * 1.1, 0.92); p.position.set((rnd(i, 42) - 0.5) * 2.6, (rnd(i, 43) - 0.4) * 0.8, (rnd(i, 44) - 0.5) * 0.8); g.add(p); }
  const hot = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xc8b8ff, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, fog: false })); hot.scale.set(3.4, 2, 1); g.add(hot);
  const lp = []; for (let i = 0; i < 40; i++) { const x = Math.random() * 2.6 - 1.3, z = Math.random() * 1.4 - 0.7, y = -0.6 - Math.random() * 2.6; lp.push(x, y, z, x - 0.08, y - 0.6, z); }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lp, 3)), new T.LineBasicMaterial({ color: 0xc4d0ff, transparent: true, opacity: 0.7 })); g.add(rain); g.userData.rain = rain;
  g.visible = false; return g;
}

// Die 20 Stil-Entwürfe. Jeder Eintrag: Texte für die Karte, Weltoptionen, optionale
// Nachbearbeitung (post) und eine kleine Anzeige (hud), die den Dranbleib-Effekt zeigt.
import { MAT, smooth, canvasTex } from './world.js';
import * as SH from './shaders.js';
const THREE = window.THREE;
const C = h => new THREE.Color(h);
const V3 = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };

// ---------- Hilfen für einzelne Stile ----------
let woodTexCache = null;
function woodTex() {
  if (woodTexCache) return woodTexCache;
  woodTexCache = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4ece0'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const a = 0.05 + 0.08 * Math.abs(Math.sin(y * 0.13) * Math.sin(y * 0.031));
      g.strokeStyle = `rgba(120,70,30,${a})`; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + y * 0.1) * 3);
      g.stroke();
    }
  });
  woodTexCache.wrapS = woodTexCache.wrapT = THREE.RepeatWrapping;
  return woodTexCache;
}

function synthGround(W) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { off: { value: 0 }, pulse: { value: 0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float off; uniform float pulse; varying vec3 vW;
      void main(){ vec2 p = vec2(vW.x, vW.z - off);
        vec2 g = abs(fract(p / 4.0) - 0.5) * 4.0; float w = fwidth(p.x) * 1.2 + 0.03;
        float line = 1.0 - smoothstep(0.0, w * 4.0, min(g.x, g.y));
        float fade = exp(-abs(vW.z) * 0.012);
        vec3 c = vec3(0.05, 0.01, 0.12) + line * mix(vec3(1.0, 0.15, 0.75), vec3(0.2, 0.9, 1.0), 0.3) * (0.7 + pulse * 0.8) * fade;
        gl_FragColor = vec4(c, 1.0); }`,
    extensions: { derivatives: true },
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat); g.rotation.x = -Math.PI / 2; g.position.y = -0.01;
  W.scene.add(g);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(48, 48), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vU; void main(){ vec3 c = mix(vec3(1.0,0.15,0.55), vec3(1.0,0.85,0.25), vU.y);
      float band = step(0.5, fract(vU.y * 14.0 - t * 0.4)) + step(0.55, vU.y); if (band < 0.5 && vU.y < 0.55) discard; gl_FragColor = vec4(c, 1.0); }`,
  }));
  sun.position.set(0, 18, -300); W.scene.add(sun);
  W.ups.push(t => { mat.uniforms.off.value = -(t * W.speed) % 4; const p = Math.exp(-((t * 2) % 1) * 5); mat.uniforms.pulse.value = p; W.pulse = p; sun.material.uniforms.t.value = t; });
}

function cumulus(W, n, color) {
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: (MAT.toon(2)(0)).gradientMap });
  const towers = [];
  for (let k = 0; k < n; k++) {
    const g = new THREE.Group();
    const cx = -150 + k * (300 / (n - 1)) + (Math.random() - 0.5) * 30, cz = -150 - Math.random() * 50;
    for (let i = 0; i < 30; i++) {
      const lvl = Math.random(); const r = 10 + Math.random() * 11 * (1 - lvl * 0.5);
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat);
      m.position.set((Math.random() - 0.5) * 50 * (1 - lvl * 0.6), 34 + lvl * 60, (Math.random() - 0.5) * 20);
      m.scale.y = 0.85; g.add(m);
    }
    g.position.set(cx, 0, cz); W.scene.add(g); towers.push(g);
  }
  W.ups.push((t, dt) => towers.forEach((g, i) => { g.position.x += dt * 1.2; if (g.position.x > 220) g.position.x -= 440; g.scale.setScalar(1 + Math.sin(t * 0.15 + i) * 0.03); }));
}

function bigMountain(W, col, snow) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ConeGeometry(95, 110, 40, 1, true), W.M('mountain', col));
  m.position.y = 55; g.add(m);
  const capGeo = new THREE.ConeGeometry(30, 32, 40, 3, true);
  const p = capGeo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -10) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) - 6 * Math.abs(Math.sin(a * 5))); }
  const cap = new THREE.Mesh(capGeo, W.M('snow', snow)); cap.position.y = 110 - 16 + 0.3; g.add(cap);
  g.position.set(-25, -6, -250); W.scene.add(g);
}

// Fahrdaten-Simulation für Anzeigen
const watts = t => Math.round(182 + Math.sin(t * 0.9) * 9 + Math.sin(t * 2.3) * 4);
const km = t => (37.4 + t * 0.008).toFixed(2).replace('.', ',');

// ---------- Die 20 Stile ----------
export const STYLES = [
  {
    id: 'tusche', name: 'Tusche & Cel', aufwand: 'mittel',
    idea: 'Farbflächen in drei harten Helligkeitsstufen, darüber schwarze Tuschekonturen, die leicht in der Strichstärke schwanken. Wirkt wie ein gezeichnetes Abenteuerheft, das sich bewegt.',
    why: 'Alle paar Hundert Meter liegt ein Stern auf der Straße, der beim Durchfahren in Funken zerplatzt: ein kleiner Belohnungsmoment, ohne dass man etwas tun muss außer weiterzutreten.',
    world: {
      mat: MAT.toon(3), hemi: 0.5, sunI: 0.95,
      pal: { skyTop: 0x3f9be6, skyBottom: 0xc4e8ff, ground: 0x6cc04a, road: 0x4a4e57, leaf: [0x2f9a3a, 0x48b84a, 0x1f7d45], wall: [0xfff1d6, 0xffe0b8, 0xf7f7f7], roof: [0xe0442e, 0x2d6cdf, 0xf39c1a], mountain: 0x6a7fb5, hill: 0x58a845, frame: 0xff3b30, jersey: 0xffd60a, coin: 0xffd23a },
      collect: { kind: 'star', n: 5, color: 0xffd23a },
    },
    post: { frag: SH.INK, uniforms: { ink: C(0x15121c) } },
    hud: W => `★ ${W.state.collected}`,
  },
  {
    id: 'aquarell', name: 'Aquarell-Etappe', aufwand: 'mittel',
    idea: 'Weiche, ineinanderlaufende Farben mit dunkleren Pigmenträndern und sichtbarer Papierkörnung. Die Ränder „atmen“ dreimal pro Sekunde wie frisch gemalt.',
    why: 'Die Tageszeit wandert sichtbar weiter, vom Mittagslicht über Abendrot bis zur blauen Stunde: Wer eine Stunde fährt, erlebt einen ganzen Tag und will wissen, wie das Licht als Nächstes aussieht.',
    world: {
      mat: MAT.lambert, fog: [40, 300], hemi: 0.6, day: { period: 48 },
      pal: { skyTop: 0x8fbfe0, skyBottom: 0xf3ead8, ground: 0x9cc47a, road: 0x8a8580, leaf: [0x6fa85a, 0x89b862, 0x4f8f5a], wall: [0xf6e7cf, 0xefd9c2], roof: [0xc8644a, 0x9a6a8a], mountain: 0x8fa3c0, hill: 0x93b77a, jersey: 0xd9534f, frame: 0x3a6ea5 },
    },
    post: { frag: SH.WATER },
    hud: W => W.dayName || '',
  },
  {
    id: 'papier', name: 'Papier-Diorama', aufwand: 'mittel',
    idea: 'Bäume, Häuser und Bergketten sind ausgeschnittene Kartonteile mit echten Schlagschatten, von schräg oben gesehen. Die Tilt-Shift-Unschärfe lässt alles wie eine Miniatur auf dem Küchentisch wirken.',
    why: 'Die Landschaft klappt vor einem auf wie ein Pop-up-Buch: Jedes neue Haus und jeder Baum stellt sich beim Näherkommen auf, so wird der Blick ständig nach vorn gezogen.',
    world: {
      tree: ['paper', 'paperRound'], house: 'paper', mountainType: 'paper', cloud: 'flat', pop: 'fold', shadows: true,
      cam: [5.5, 5.2, 9.5], look: [0, 1.2, -14], fov: 38, trees: 46, houses: 8, hemi: 0.62, sunI: 0.75, sunDir: [-14, 30, 18], cloudY: 16, tufts: 0,
      pal: { skyTop: 0xa9d6e5, skyBottom: 0xf4ecd8, ground: 0x9ccc65, road: 0xb8ad9b, leaf: [0x4c9a52, 0x6ab04c, 0x2f7d5b, 0x8bc34a], wall: [0xfdf6e3, 0xffd8a8, 0xf8c8c8], roof: [0xe76f51, 0x2a9d8f, 0xe9c46a], mountain: [0x7fa7c9, 0x9cbcd8, 0xbad0e5], cloud: 0xffffff, jersey: 0xe76f51, frame: 0x264653 },
    },
    post: { frag: SH.TILT, uniforms: { focus: 0.4, amount: 1.0 } },
  },
  {
    id: 'pixel', name: 'Pixel-Voxel', aufwand: 'gering',
    idea: 'Eine echte 3D-Welt aus Klötzchen, absichtlich grob gerastert und auf eine eigene 16-Farben-Palette mit Rastermuster reduziert. Retro-Charme, aber mit Tiefe und Kamerafahrt.',
    why: 'Münzen auf der Fahrspur zählen hörbar hoch (im Spiel mit 8-Bit-Klang): Der Zähler ist ein einfacher, ständiger Antrieb, und Münzen lassen sich am Etappenziel gegen Fahrzeugteile tauschen.',
    world: {
      tree: 'box', mountainType: 'voxel', cloud: 'box', mat: MAT.flat, hemi: 0.6,
      pal: { skyTop: 0x4f6d8f, skyBottom: 0x8fb8de, ground: 0x6abe30, road: 0x5a5a66, stripe: 0xe8f1f2, leaf: [0x3f7d3a, 0x6abe30], trunk: 0x7a4b2a, wall: [0xe0b070, 0xe8f1f2], roof: [0xd94a3a, 0x9b5fc0], mountain: 0x4f6d8f, snow: 0xe8f1f2, hill: 0x3f7d3a, jersey: 0xf2a03d, frame: 0xd94a3a, coin: 0xf5d75a },
      collect: { kind: 'coin', n: 6, color: 0xf5d75a },
    },
    rtScale: 0.3, nearest: true,
    post: { frag: SH.PIXEL, uniforms: { pal: [0x1b1b2f, 0x2e3a59, 0x4f6d8f, 0x8fb8de, 0xe8f1f2, 0x3f7d3a, 0x6abe30, 0xb5e061, 0x7a4b2a, 0xb57a43, 0xe0b070, 0xd94a3a, 0xf2a03d, 0xf5d75a, 0x9b5fc0, 0x5a5a66].map(V3) } },
    hud: W => `◉ ${String(W.state.collected).padStart(3, '0')}`,
  },
  {
    id: 'pastell', name: 'Pastell-Low-Poly', aufwand: 'gering',
    idea: 'Kantige Flächen mit wenigen Polygonen in zarten Pastelltönen, weicher rosa Dunst am Horizont. Ruhig, freundlich und sehr leicht für den Rechner.',
    why: 'Die Jahreszeit wechselt langsam mit der gefahrenen Strecke, das Laub färbt sich vom Sommergrün ins Herbstorange und Pollen tanzen im Licht: Fortschritt wird ohne Zahlen spürbar.',
    world: {
      mat: MAT.flat, fog: [30, 230], hemi: 0.7, sunI: 0.6, tree: ['cone', 'ball', 'pyramid'], mountainSeg: 5,
      seasons: { period: 36, color: 0xf2a65a }, particles: { type: 'pollen', count: 260, color: 0xfff6c8, size: 0.14 },
      pal: { skyTop: 0xbfd8f5, skyBottom: 0xfde2e4, fog: 0xfbe3e8, ground: 0xb8e0b8, road: 0xc9c3d6, leaf: [0x9ed9a8, 0xb5e3a1, 0x86c9a7], trunk: 0xc9a68a, wall: [0xfff4e6, 0xffe1ec, 0xe6f0ff], roof: [0xf4a6b8, 0xa6c8f4, 0xf7d08a], mountain: 0xb9b4e0, hill: 0xa8d8b0, jersey: 0xff9eb5, frame: 0x7ec8e3, tuft: 0x9fd4a0, hemiGround: 0xd8c8e8 },
    },
    hud: W => W.seasonName || '',
  },
  {
    id: 'synthwave', name: 'Synthwave-Landstraße', aufwand: 'gering',
    idea: 'Nachtfahrt durch eine Welt aus Leuchtkanten: pulsierendes Gitter, gestreifte Sonne, Bäume und Häuser als Neon-Umrisse. Knüpft direkt an die Neon-Stadt des Party-Modus an.',
    why: 'Gitter, Straße und Leuchten pulsieren im Takt der Musik (hier 120 Schläge pro Minute): Wer im Rhythmus tritt, fühlt sich wie in einem Musikvideo, und die Trittfrequenz kann den Takt sogar steuern.',
    world: {
      mat: MAT.basic, ground: false, mountainSeg: 8, hills: false, cloud: false, tufts: 0,
      particles: { type: 'sparks', count: 120, color: 0xff6ad5, size: 0.1 },
      pal: { skyTop: 0x07021c, skyBottom: 0x4a0f5e, road: 0x0a0618, stripe: 0x19e3ff, trunk: 0x05030c, leaf: 0x061418, wall: 0x14061c, roof: 0x14061c, window: 0xffd23f, door: 0x14061c, mountain: 0x0b0320, snow: null, post: 0x0b0320, tire: 0x0b0320, frame: 0x0a0618, jersey: 0x0a0618, shorts: 0x0a0618, skin: 0x0a0618, helmet: 0x0a0618, metal: 0x0a0618, sign: 0xffffff, signBack: 0x0b0320 },
      edgeLines: { leaf: 0x00ffd0, trunk: 0x00ffd0, wall: 0xff3cac, roof: 0xffd23f, mountain: 0xff2fd0, post: 0x19e3ff, frame: 0x00e5ff, jersey: 0xff3cac, shorts: 0xff3cac, skin: 0xffb3e6, helmet: 0xffffff, tire: 0x19e3ff, metal: 0x19e3ff, signBack: 0x19e3ff },
      signStyle: { town: { bg: '#12051f', fg: '#ff3cac' }, info: { bg: '#0b0320', frame: '#19e3ff', fg: '#19e3ff', accent: '#ff3cac' } },
    },
    setup: synthGround,
    post: { frag: SH.SYNTH },
    postUpdate: (u, t, W) => { u.boost.value = W.pulse || 0; },
    hud: () => '♪ 120 BPM',
  },
  {
    id: 'bleistift', name: 'Skizzenbuch', aufwand: 'mittel',
    idea: 'Die Ferne ist eine zittrige Bleistiftskizze mit Schraffuren auf Zeichenpapier. Erst rund um die Fahrerin wird die Welt mit Farbe ausgemalt.',
    why: 'Die Welt entsteht beim Fahren: Was man erreicht, wird farbig, und am Etappenende kann die ganz ausgemalte Seite ins eigene Reise-Skizzenbuch wandern.',
    world: {
      mat: MAT.lambert, hemi: 0.55, sunI: 0.9,
      pal: { skyTop: 0xcfe3f2, skyBottom: 0xf4f1e8, ground: 0x8fbf6a, road: 0x6a6a70, leaf: [0x4f9a4a, 0x6aae55], wall: [0xf3e2c7, 0xf7efe2], roof: [0xc0533a, 0x7a4a3a], mountain: 0x8a98ac, hill: 0x8ab070, jersey: 0x2f7fd0, frame: 0xd9483b },
    },
    post: { frag: SH.PENCIL },
  },
  {
    id: 'linol', name: 'Linolschnitt', aufwand: 'mittel',
    idea: 'Zwei Druckfarben auf cremigem Papier: Schatten bestehen aus geschnittenen Linien, die mit der Dunkelheit dicker werden. Rot sind nur Dächer, Rahmen und Ortstafel.',
    why: 'Jede gefahrene Etappe wird zum handgedruckten Blatt, das man sammelt und an die Wand hängt: Eine Serie von Drucken ist ein starker Grund, die nächste Etappe auch noch zu fahren.',
    world: {
      mat: MAT.lambert, hemi: 0.35, sunI: 1.15, sunDir: [-30, 30, 10],
      pal: { skyTop: 0xf5ecd8, skyBottom: 0xfaf3e2, ground: 0x93a37a, road: 0x4f4f4f, stripe: 0xf5ecd8, leaf: [0x2f4030, 0x3d5040], trunk: 0x3a2a20, wall: [0xe8e0cc], roof: [0xc0302a], window: 0x202020, mountain: 0x9a9a9a, snow: 0xffffff, hill: 0x7f8f6a, frame: 0xc0302a, jersey: 0xc0302a, cloud: 0xffffff, tuft: 0x4a5a40 },
      signStyle: { town: { bg: '#e8d8c0', fg: '#c0302a' } },
    },
    post: { frag: SH.LINO, uniforms: { paper: C(0xf1e7d2), inkA: C(0x1d1a1c), inkB: C(0xc23a2b) } },
  },
  {
    id: 'knete', name: 'Knete-Stop-Motion', aufwand: 'mittel',
    idea: 'Alles sieht aus wie geknetet: runde, leicht glänzende Formen, ein knubbeliges Auto, Schafe auf der Weide. Die Bewegung läuft bewusst mit 12 Bildern pro Sekunde und alles zittert ein wenig.',
    why: 'Das ständige leichte Wackeln lässt selbst ruhige Abschnitte lebendig wirken, und kleine Szenen am Wegesrand (hüpfende Schafe) geben dem Auge etwas zu entdecken.',
    world: {
      mat: MAT.phong(18), round: true, tree: 'blob', vehicle: 'car', carRound: true, stepFps: 12, boil: 0.05, hemi: 0.55, sunI: 0.8,
      critters: { kind: 'sheep', count: 6 },
      pal: { skyTop: 0x81d4fa, skyBottom: 0xe1f5fe, ground: 0x8bc34a, road: 0x8d8d95, leaf: [0x4caf50, 0x7cb342, 0x388e3c], trunk: 0x8d6e63, wall: [0xffe0b2, 0xffccbc, 0xfff9c4], roof: [0xe53935, 0x1e88e5, 0xfdd835], car: 0xff7043, carTop: 0xfff3e0, critter: 0xfafafa, critter2: 0x4e342e, mountain: 0x9fa8da, hill: 0x9ccc65, tire: 0x37474f },
    },
    post: { frag: SH.CLAY, uniforms: { frame: 0 } },
    postUpdate: (u, t) => { u.frame.value = Math.floor(t * 12); },
  },
  {
    id: 'holz', name: 'Holzspielzeug', aufwand: 'mittel',
    idea: 'Die Welt als Spielzeug aus lackiertem Holz: Kugelbäume auf Stäben, Klötzchenhäuser, eine Straße aus Brettern und ein Holzauto mit Holzrädern. Warmes Licht und Tilt-Shift wie auf dem Kinderzimmerboden.',
    why: 'Neue Spielzeugteile werden mit gefahrenen Kilometern freigeschaltet und stehen danach in der eigenen Welt: Man fährt, um den nächsten Bauklotz zu bekommen.',
    world: {
      mat: (c, r, x = {}) => new THREE.MeshLambertMaterial({ color: c, map: x.map || woodTex() }),
      tree: 'toy', vehicle: 'car', round: true, shadows: true, roadKind: 'planks', hemi: 0.55, sunI: 0.75, sunDir: [-18, 30, 16],
      cam: [4.2, 3.4, 7.2], look: [0.4, 0.6, -6],
      pal: { skyTop: 0x9ec9e8, skyBottom: 0xf5e6cc, ground: 0x86b562, road: 0xd9b483, leaf: [0x5f9e4f, 0x7bb35a, 0xd0a040], trunk: 0xb07a45, wall: [0xe8c99a, 0xd9b07a], roof: [0xc0392b, 0x2e86c1, 0x27ae60], car: 0xe74c3c, carTop: 0xf1d6a8, tire: 0x9a6a3a, metal: 0x6a4a2a, mountain: 0xa7b8a0, hill: 0x8fb36a, cloud: 0xfaf3e6, post: 0xf1e0c0, sunLight: 0xffe8c8 },
    },
    post: { frag: SH.TILT, uniforms: { focus: 0.42, amount: 0.55 } },
  },
  {
    id: 'iso', name: 'Isometrische Miniaturwelt', aufwand: 'gering',
    idea: 'Ein schwebendes Stück Land mit Erdkante, von schräg oben ohne Perspektive gesehen. Vorn verschwindet die Landschaft, hinten wächst sie Kachel für Kachel nach.',
    why: 'Jede gefahrene Kachel landet auf einer großen Reisekarte, die man am Ende von oben anschaut: Fortschritt wird zu einem sichtbaren Bauwerk, das jeden Tag wächst.',
    world: {
      ortho: 30, slab: 28, vehicleScale: 2, zmin: -34, zlen: 46, shadows: true, sky: false, tree: ['cone', 'ball'], trees: 22, houses: 4, tufts: 40,
      cam: [22, 22, 6], look: [0, 0, -11], hemi: 0.6, sunI: 0.75, sunDir: [-10, 30, 12], shadowExt: 32,
      pal: { bg: 0xf1ece2, slab: 0x8d6e53, slab2: 0x6d5240, ground: 0x8fcf6a, road: 0x60636b, leaf: [0x3f9a4a, 0x5fb85a, 0x2f8050], wall: [0xfaf3e6, 0xf6d8b8], roof: [0xe76f51, 0x457b9d], jersey: 0x457b9d, frame: 0xe76f51 },
    },
    hud: W => `Kachel ${Math.floor(W.t * W.speed / 46) + 112}`,
  },
  {
    id: 'plakat', name: 'Reiseplakat', aufwand: 'gering',
    idea: 'Wie ein altes Reiseplakat: sechs Druckfarben, große Sonne, klare Silhouetten, leichter Farbversatz und Papierkörnung. Dazu eine Titelzeile wie auf einem Bahnhofsplakat.',
    why: 'Am Etappenende wird genau diese Ansicht mit Name, Strecke und Datum als Plakat gedruckt: ein Sammelobjekt, das man teilen kann und das zur nächsten Region lockt.',
    world: {
      mat: MAT.flat, hemi: 0.7, sunI: 0.6, cam: [3.0, 1.6, 6.5], look: [0.2, 2.6, -10], fov: 46, tree: ['cone'],
      pal: { skyTop: 0xf2b84b, skyBottom: 0xf1e4c3, ground: 0x4f7b3a, road: 0x1f3b4d, stripe: 0xf1e4c3, leaf: [0x1f3b4d, 0x2f5f3a], trunk: 0x1f3b4d, wall: [0xf1e4c3], roof: [0xe36b3a], window: 0x1f3b4d, mountain: 0x1f3b4d, snow: 0xf1e4c3, hill: 0x2f7f79, jersey: 0xe36b3a, frame: 0x1f3b4d, cloud: 0xf1e4c3, tuft: 0x2f5f3a },
    },
    setup: W => { const s = new THREE.Mesh(new THREE.CircleGeometry(26, 40), new THREE.MeshBasicMaterial({ color: 0xe36b3a })); s.position.set(30, 40, -290); W.scene.add(s); },
    post: { frag: SH.POSTER, uniforms: { pal: [0xf1e4c3, 0x1f3b4d, 0x2f7f79, 0xe36b3a, 0xf2b84b, 0x4f7b3a].map(V3) } },
    overlay: '<div class="poster-t"><b>VORALPENLAND</b><span>Etappe 4 · mit dem Rad</span></div>',
  },
  {
    id: 'holzschnitt', name: 'Farbholzschnitt', aufwand: 'mittel',
    idea: 'Angelehnt an alte japanische Farbholzschnitte: ein mächtiger Berg, flache Wolkenbänder, Indigo-Konturen und ein Himmel, der oben in einem dunklen Band ausläuft. Nur allgemeine Merkmale, keine Motive nachgebaut.',
    why: 'Fahrtwind wird sichtbar: Windlinien ziehen an einem vorbei, und bei höherer Leistung werden sie dichter. Zusammen mit dem stets präsenten Berg entsteht ein klares Ziel am Horizont.',
    world: {
      mat: MAT.flat, hemi: 0.75, sunI: 0.45, skyExp: 2.2, cloud: 'band', clouds: 4, mountainCount: 4, cloudY: 38,
      particles: { type: 'wind', count: 60, color: 0xf2e8d0, opacity: 0.7, len: 2.5 },
      pal: { skyTop: 0x24507e, skyBottom: 0xefe3c8, ground: 0x9aab7a, road: 0x8a7a62, stripe: 0xefe3c8, leaf: [0x3d5a3d, 0x56744a], trunk: 0x4a3828, wall: [0xe9dcc0], roof: [0x2b2b33, 0x5a3a2a], mountain: 0x6a8aa8, snow: 0xf5efe0, hill: 0x7f9a6a, jersey: 0xb5523b, frame: 0x24507e, cloud: 0xf5efe0, tuft: 0x6a805a },
      signStyle: { town: { bg: '#e9dcc0', fg: '#24507e' }, info: { bg: '#3a2f28', fg: '#efe3c8', accent: '#b5523b' } },
    },
    setup: W => bigMountain(W, 0x3e5f8a, 0xf5efe0),
    post: { frag: SH.UKIYO, uniforms: { paper: C(0xefe3c8), ink: C(0x1c2a44) } },
  },
  {
    id: 'gouache', name: 'Gouache-Bilderbuch', aufwand: 'mittel',
    idea: 'Deckende, satte Farben mit sichtbaren Pinselstrichen, die einer Fließrichtung folgen, wie in einem gemalten Kinderbuch. Am Wegesrand hoppeln Hasen, Vögel kreisen.',
    why: 'Die Kamera wechselt alle paar Momente die Einstellung (seitlich, von vorn, von hinten) wie in einem Bilderbuchfilm, dazu kleine Geschichten am Rand: Abwechslung ohne Ablenkung vom Treten.',
    world: {
      mat: MAT.lambert, hemi: 0.6, sunI: 0.85, tree: ['ball', 'cone'],
      critters: { kind: 'rabbit', count: 7 }, birds: { count: 5, color: 0x3a2a2a },
      pal: { skyTop: 0x3c7fc9, skyBottom: 0xf7d9a8, ground: 0x6aa84f, road: 0x7d6a5a, leaf: [0x2e7d32, 0x558b2f, 0xd84315, 0x9e9d24], wall: [0xffe0a8, 0xf5f0e1, 0xffc4a8], roof: [0xc62828, 0x283593, 0xef6c00], mountain: 0x7e6fa8, hill: 0x7cb342, critter: 0xc9a27e, jersey: 0xffb300, frame: 0x283593 },
      camMove: (cam, t, W) => {
        const shots = [[3.4, 2.5, 6.4, 0.5, 1.1, -6], [7, 1.4, 0.5, 0.5, 1.1, -1], [-1.5, 1.2, -6, 0.9, 1.0, 1], [3.4, 2.5, 6.4, 0.5, 1.1, -6]];
        const ph = (t / 7) % 3, i = Math.floor(ph), f = smooth(0.75, 1, ph - i);
        const a = shots[i], b = shots[i + 1];
        cam.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
        cam.lookAt(a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f, a[5] + (b[5] - a[5]) * f);
      },
    },
    post: { frag: SH.GOUACHE },
  },
  {
    id: 'origami', name: 'Origami-Faltwelt', aufwand: 'gering',
    idea: 'Alles ist aus gefaltetem Papier: vierkantige Pyramidenbäume, scharfe Falzkanten, die das Licht fangen, und Papierkraniche am Himmel. Ruhige, edle Farben auf faserigem Papier.',
    why: 'Ein Schwarm Papierkraniche begleitet die Fahrt; im Spiel kommen bei gleichmäßiger Trittfrequenz weitere Kraniche dazu, so wird das ruhige Zone-2-Treten selbst zur Belohnung.',
    world: {
      mat: (c, r, x = {}) => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0, specular: 0, side: THREE.DoubleSide, ...x }),
      tree: 'pyramid', mountainSeg: 4, cloud: 'flat', cloudY: 24, hemi: 0.55, sunI: 0.85, birds: { count: 9, color: 0xf4ede0, size: 1.6, flap: 3 },
      pal: { skyTop: 0xc9dceb, skyBottom: 0xf7f3ea, ground: 0xa5c88a, road: 0xd2cbbd, stripe: 0xffffff, leaf: [0x5f9e6e, 0x7fb77e, 0x3e7c59], trunk: 0x8a6a4a, wall: [0xf4ede0, 0xf0d9c4], roof: [0xd35d47, 0x4a7fa7], mountain: 0x8ba3b8, hill: 0x94b87e, jersey: 0xd35d47, frame: 0x4a7fa7, cloud: 0xffffff, bird: 0xf4ede0, tuft: 0x86b070 },
    },
    post: { frag: SH.ORIGAMI },
  },
  {
    id: 'blaupause', name: 'Blaupause', aufwand: 'gering',
    idea: 'Die Strecke als technische Zeichnung: weiße Konturen auf blauem Millimeterraster, dazu Maßangaben und Kilometrierung wie auf einem Bauplan. Klar, ruhig und eigenständig.',
    why: 'Die Fahrt wird live vermessen: Kilometer, Steigung und Höhenmeter erscheinen als Bauplan-Notizen, und jede fertige Etappe ergibt ein Planblatt für die eigene Mappe.',
    world: {
      mat: MAT.lambert, hemi: 0.6, sunI: 0.7,
      pal: { skyTop: 0x555555, skyBottom: 0x777777, ground: 0x8a8a8a, road: 0x5a5a5a, leaf: [0x707070, 0x808080], wall: [0xb0b0b0], roof: [0x909090], mountain: 0x7a7a7a, hill: 0x828282, jersey: 0xd0d0d0, frame: 0xffffff },
    },
    post: { frag: SH.BLUEPRINT },
    overlay: '<div class="bp-t">ETAPPE 4 · VORALPENLAND<br>M 1:250 · BLATT 12</div>',
    hud: W => `km ${km(W.t)} · ↗ 2,1 %`,
  },
  {
    id: 'waerme', name: 'Wärmebild', aufwand: 'gering',
    idea: 'Die Welt als Wärmekamera: kalte Berge und Bäume in Violett, warme Straße in Rot, die Fahrerin glüht gelb bis weiß. Ein Datenlook, der die eigene Anstrengung zeigt.',
    why: 'Die eigene Leistung wird sichtbar: Die Fahrerin glüht im Takt der Watt, in Zone 2 gleichmäßig orange; wer über- oder unterzieht, sieht es sofort, ohne auf Zahlen zu schauen.',
    world: {
      mat: (c, role) => {
        const H = { ground: 0.28, road: 0.52, stripe: 0.58, trunk: 0.24, leaf: 0.17, wall: 0.42, roof: 0.56, window: 0.85, door: 0.5, mountain: 0.07, snow: 0.0, hill: 0.15, cloud: 0.02, post: 0.33, tire: 0.64, frame: 0.5, jersey: 0.82, shorts: 0.86, skin: 1.0, helmet: 0.7, tuft: 0.2, sign: 0.35, signBack: 0.3, metal: 0.45 };
        const h = H[role] ?? 0.3;
        return new THREE.MeshLambertMaterial({ color: new THREE.Color(h * 0.35, h * 0.35, h * 0.35), emissive: new THREE.Color(h * 0.78, h * 0.78, h * 0.78) });
      },
      hemi: 0.5, sunI: 0.5,
      pal: { skyTop: 0x050505, skyBottom: 0x141414 },
    },
    update: (W, t) => {
      const k = 0.85 + Math.sin(t * 0.9) * 0.08 + Math.sin(t * 2.3) * 0.04;
      for (const r of ['jersey', 'shorts', 'skin']) for (const m of W.mats[r] || []) m.emissive.setScalar(Math.min(1, k * (r === 'skin' ? 1.08 : 0.92)));
    },
    post: { frag: SH.THERMAL },
    hud: W => `${watts(W.t)} W · Zone 2`,
  },
  {
    id: 'klemmbaustein', name: 'Klemmbaustein-Welt', aufwand: 'mittel',
    idea: 'Alles aus glänzenden Kunststoff-Bausteinen mit Noppen: Grundplatte, Stufenbäume, Häuser mit Noppendach und ein Auto mit Noppen. Bewusst ohne Marke und ohne bekannte Figuren.',
    why: 'Jeder eingesammelte Baustein landet im eigenen Baukasten; am Etappenziel baut man daraus ein Bauwerk, das in der Reisewelt stehen bleibt. Sammeln mit sichtbarem Ergebnis.',
    world: {
      mat: MAT.phong(70), tree: 'brick', house: 'brick', vehicle: 'car', studs: true, shadows: true, groundTex: false, hemi: 0.6, sunI: 0.7, round: true,
      collect: { kind: 'cube', n: 4, color: 0xfdd835 },
      pal: { skyTop: 0x64b5f6, skyBottom: 0xe3f2fd, ground: 0x43a047, road: 0x9e9e9e, leaf: [0x2e7d32, 0x43a047, 0x66bb6a], trunk: 0x6d4c41, wall: [0xffffff, 0xfdd835, 0xe53935], roof: [0xe53935, 0x1e88e5], car: 0xfdd835, carTop: 0x1e88e5, mountain: 0x90a4ae, hill: 0x4caf50, tuft: 0x2e7d32, coin: 0xfdd835 },
    },
    setup: W => {
      const geo = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10);
      const pts = []; for (let x = -18; x <= 18; x += 1) if (Math.abs(x) > 2.6) for (let z = -60; z <= 12; z += 1) pts.push([x, z]);
      const inst = new THREE.InstancedMesh(geo, W.M('ground'), pts.length); const o = new THREE.Object3D();
      pts.forEach(([x, z], i) => { o.position.set(x, 0.05, z); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
      inst.receiveShadow = true; const g = new THREE.Group(); g.add(inst); W.scene.add(g);
      W.ups.push(t => { g.position.z = (t * W.speed) % 1; });
    },
    hud: W => `▣ ${W.state.collected} Steine`,
  },
  {
    id: 'comic', name: 'Comic-Tempo', aufwand: 'mittel',
    idea: 'Knallige Farben mit Rasterpunkten wie im gedruckten Comic, dicke Konturen. Bei Leistungsspitzen schießen Speedlines von den Rändern herein und ein Lautwort erscheint.',
    why: 'Sprints und kurze Antritte bekommen ein eigenes Comic-Panel mit Speedlines und „WUSCH!“: Abwechslung im gleichmäßigen Fahren, die man sich mit kurzem Antreten selbst holen kann.',
    world: {
      mat: MAT.toon(2), hemi: 0.5, sunI: 1.0,
      particles: { type: 'wind', count: 30, color: 0xffffff, opacity: 0.8, len: 3 },
      pal: { skyTop: 0x2f8fff, skyBottom: 0xbfe4ff, ground: 0x7ccf3a, road: 0x50505a, leaf: [0x2fae4a, 0x55c43a], wall: [0xfff3c4, 0xffd0d0], roof: [0xff3b3b, 0x2b59ff], mountain: 0x7b6cff, hill: 0x5cbf3a, jersey: 0xff2d55, frame: 0x111111 },
    },
    post: { frag: SH.COMIC },
    postUpdate: (u, t) => { const ph = t % 9; u.boost.value = smooth(0, 0.3, ph) * (1 - smooth(2.4, 2.8, ph)); },
    hud: W => { const ph = W.t % 9; return ph < 2.6 ? 'WUSCH!' : ''; }, hudClass: 'boom',
  },
  {
    id: 'wolken', name: 'Wolkenhimmel', aufwand: 'mittel',
    idea: 'Eigener Entwurf für großes Himmelskino: riesige, sich auftürmende Haufenwolken mit zwei Lichtstufen, sattes Blau, wogende Wiesen. Die Landschaft ist klein, der Himmel ist die Bühne.',
    why: 'Wolken wandern und wachsen, Wind lässt das Gras wogen, und die Kamera gleitet langsam wie in einem Animationsfilm: ein ruhiger, fast meditativer Sog, ideal für lange Grundlagenfahrten.',
    world: {
      mat: MAT.toon(2), round: true, cloud: false, tree: ['puff', 'ball'], tufts: 260, mountainCount: 6, tuftGeo: 'blade', sway: true, hemi: 0.65, sunI: 0.85,
      cam: [3.6, 1.8, 6.4], look: [0.4, 2.8, -8], fov: 48,
      camMove: (cam, t, W) => { cam.position.set(W.camBase.x + Math.sin(t * 0.09) * 2.2, W.camBase.y + Math.sin(t * 0.06) * 0.5, W.camBase.z); cam.lookAt(W.look.x, W.look.y + Math.sin(t * 0.05) * 0.8, W.look.z); },
      pal: { skyTop: 0x1f6fd1, skyBottom: 0xa8d8f5, ground: 0x5fae3a, road: 0x6b6f75, leaf: [0x2f8a3a, 0x46a043], wall: [0xfdf3e1], roof: [0xc2452d, 0x3a6fb0], mountain: 0x5b7fae, snow: 0xffffff, hill: 0x4f9e3a, tuft: 0x6cc04a, hemiSky: 0x9ec4ff, hemiGround: 0x6a9a5a, sunLight: 0xfff2d8, jersey: 0xffc21a, frame: 0xc2452d },
    },
    setup: W => cumulus(W, 6, 0xffffff),
    post: { frag: SH.GLOW },
  },
];

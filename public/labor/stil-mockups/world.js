// Gemeinsame Mini-Welt für die Stil-Mockups: Landstraße, Wiese, Bäume, Häuser, Berge,
// Ortstafel, Info-Tafel und ein Rennrad (oder Spielzeugauto). Jeder Stil steuert nur
// Farben, Materialien, Formen und Extras bei. Die Welt läuft als Laufband: das Fahrzeug
// bleibt stehen, die Landschaft zieht in +z vorbei und wird hinten wieder eingesetzt.
const THREE = window.THREE;

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const css = c => '#' + (c >>> 0).toString(16).padStart(6, '0');

// ---------- Materialfabriken ----------
const gradCache = {};
export function toonGrad(steps = 3) {
  if (gradCache[steps]) return gradCache[steps];
  const d = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) { const v = Math.round(255 * Math.pow((i + 1) / steps, 0.9)); d.set([v, v, v, 255], i * 4); }
  const tx = new THREE.DataTexture(d, steps, 1, THREE.RGBAFormat);
  tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true;
  return (gradCache[steps] = tx);
}
export const MAT = {
  flat: (c, r, x = {}) => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0, specular: 0x000000, ...x }),
  lambert: (c, r, x = {}) => new THREE.MeshLambertMaterial({ color: c, ...x }),
  phong: shin => (c, r, x = {}) => new THREE.MeshPhongMaterial({ color: c, shininess: shin, specular: 0x333333, ...x }),
  toon: steps => (c, r, x = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad(steps), ...x }),
  basic: (c, r, x = {}) => new THREE.MeshBasicMaterial({ color: c, ...x }),
};

// ---------- Texturen ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function groundTex(seed = 3) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const R = rng(seed);
    for (let i = 0; i < 80; i++) {
      const v = Math.floor(205 + R() * 45), x = R() * w, y = R() * h, rx = 8 + R() * 30, ry = 5 + R() * 18, a = R() * 3;
      g.fillStyle = `rgba(${v},${v},${v},0.6)`;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); g.fill(); }
    }
  });
}
function roadTex(P, kind) {
  return canvasTex(128, 256, (g, w, h) => {
    if (kind === 'planks') {
      g.fillStyle = css(P.road); g.fillRect(0, 0, w, h);
      const R = rng(5);
      for (let y = 0; y < h; y += 32) {
        g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`; g.fillRect(0, y, w, 32);
        g.fillStyle = 'rgba(60,30,10,0.55)'; g.fillRect(0, y, w, 2);
        for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(90,50,20,0.25)'; g.beginPath(); const yy = y + 4 + R() * 26; g.moveTo(0, yy); g.bezierCurveTo(40, yy + 3, 80, yy - 3, w, yy + 1); g.stroke(); }
      }
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(60, 0, 8, 128);
      return;
    }
    g.fillStyle = css(P.road); g.fillRect(0, 0, w, h);
    const R = rng(9);
    for (let i = 0; i < 500; i++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.04 + R() * 0.05})`; g.fillRect(R() * w, R() * h, 2, 2); }
    if (kind === 'none') return;
    g.fillStyle = css(P.stripe);
    g.fillRect(6, 0, 5, h); g.fillRect(w - 11, 0, 5, h);
    g.fillRect(w / 2 - 3, 0, 6, h * 0.45);
  });
}
export function townSignTex(name, o = {}) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = o.bg || '#f2c500'; g.fillRect(0, 0, w, h);
    g.strokeStyle = o.fg || '#111'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = o.fg || '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold 96px ${o.font || 'Arial, sans-serif'}`; g.fillText(name, w / 2, h / 2 - 12);
    g.font = `36px ${o.font || 'Arial, sans-serif'}`; g.fillText(o.sub || 'Landkreis Talheim', w / 2, h / 2 + 62);
  });
}
export function infoSignTex(lines, o = {}) {
  return canvasTex(512, 340, (g, w, h) => {
    g.fillStyle = o.bg || '#5a3d24'; g.fillRect(0, 0, w, h);
    g.strokeStyle = o.frame || '#2f1f12'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = o.fg || '#f3e6c8'; g.textAlign = 'left'; g.textBaseline = 'top';
    g.font = `bold 46px ${o.font || 'Georgia, serif'}`; g.fillText(lines[0], 34, 30);
    g.font = `32px ${o.font || 'Georgia, serif'}`;
    lines.slice(1).forEach((l, i) => g.fillText(l, 34, 96 + i * 42));
    // kleines Höhenprofil
    g.strokeStyle = o.fg || '#f3e6c8'; g.lineWidth = 5; g.beginPath();
    const pts = [0, 10, 18, 14, 30, 48, 40, 62, 58, 44, 50, 36, 42, 20];
    pts.forEach((p, i) => { const x = 34 + i * (w - 68) / (pts.length - 1), y = h - 40 - p * 1.1; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    g.fillStyle = o.accent || '#e8743b'; g.beginPath(); g.arc(34 + 6 * (w - 68) / 13, h - 40 - 40 * 1.1, 10, 0, 7); g.fill();
  });
}

function skyMat(top, bottom, exp) {
  return new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, ex: { value: exp } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float ex; varying vec3 vP; void main(){ float h = max(vP.y, 0.0); gl_FragColor = vec4(mix(bottom, top, pow(h, ex)), 1.0); }',
    side: THREE.BackSide, depthWrite: false,
  });
}

export const DEF_PAL = {
  skyTop: 0x6fb3e8, skyBottom: 0xdff1f8, ground: 0x7cb35a, road: 0x55585e, stripe: 0xf2f2f2,
  trunk: 0x7a5230, leaf: [0x3f8a3a, 0x55a043, 0x2f7a3f], wall: [0xf1e3c8, 0xe8d1b0, 0xf4f0e6],
  roof: [0xb5452f, 0x8a3b2a, 0x5a4a44], window: 0x3a4a5a, door: 0x5a3a22, mountain: 0x7c8aa0,
  snow: 0xf4f7fb, hill: 0x6a9a52, cloud: 0xffffff, post: 0xf2f2f2, metal: 0x8a8f96, frame: 0xd93a2b,
  jersey: 0x2b6cd9, shorts: 0x1d1d22, skin: 0xf0c8a0, helmet: 0xffffff, tire: 0x1a1a1a, tuft: 0x5d9c43,
  car: 0xd93a2b, carTop: 0xf2f2f2, glass: 0x2a3a4a, coin: 0xffcc33, critter: 0xf5f0e6, critter2: 0x3a3030,
  bird: 0x333333, sign: 0xffffff, signBack: 0x8a8f96, slab: 0x8d6e53,
};

const DAYKEYS = [
  { n: 'Mittag', top: 0x6fb3e8, bottom: 0xe3f1f6, sun: 0.9, hemi: 0.6, sc: 0xffffff },
  { n: 'Goldene Stunde', top: 0x6b8fd0, bottom: 0xffd9a0, sun: 0.85, hemi: 0.5, sc: 0xffc890 },
  { n: 'Abendrot', top: 0x3a4a8a, bottom: 0xff9a70, sun: 0.5, hemi: 0.38, sc: 0xff8a60 },
  { n: 'Blaue Stunde', top: 0x16224a, bottom: 0x5a5a8a, sun: 0.2, hemi: 0.3, sc: 0x8899ff },
  { n: 'Morgen', top: 0x5a7fc0, bottom: 0xffd0c0, sun: 0.65, hemi: 0.45, sc: 0xffe0d0 },
];

// ---------- Weltbau ----------
export function buildWorld(S) {
  const R = rng(S.seed || 11);
  const P = { ...DEF_PAL, ...(S.pal || {}) };
  const mk = S.mat || MAT.flat;
  const zmin = S.zmin ?? -90, zlen = S.zlen ?? 110, zmax = zmin + zlen;
  const speed = S.speed ?? 8;
  const scene = new THREE.Scene();
  const W = { scene, P, S, R, movers: [], ups: [], mats: {}, state: { collected: 0 }, speed, zmin, zlen, t: 0 };
  const lowSeg = S.round ? 16 : 6;

  const pickC = role => { const v = P[role]; return Array.isArray(v) ? v[Math.floor(R() * v.length)] : v; };
  const cache = new Map();
  const M = W.M = (role, color, extra) => {
    const c = color ?? pickC(role);
    if (extra) { const m = mk(c, role, extra); m.userData.role = role; m.userData.base = new THREE.Color(c); (W.mats[role] || (W.mats[role] = [])).push(m); return m; }
    const k = role + '|' + c;
    if (!cache.has(k)) { const m = mk(c, role, {}); m.userData.role = role; m.userData.base = new THREE.Color(c); cache.set(k, m); (W.mats[role] || (W.mats[role] = [])).push(m); }
    return cache.get(k);
  };
  const mesh = W.mesh = (geo, role, color, extra) => {
    const m = new THREE.Mesh(geo, M(role, color, extra)); m.userData.role = role;
    if (S.shadows) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };
  const wrapZ = z => ((z - zmin) % zlen + zlen) % zlen + zmin;
  const addMover = W.addMover = (obj, z0, opt = {}) => {
    const m = { obj, z0, s: obj.scale.clone(), x0: obj.position.x, y0: obj.position.y, ...opt };
    W.movers.push(m); scene.add(obj); return m;
  };

  // Himmel
  if (S.sky !== false) {
    W.sky = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 12), skyMat(P.skyTop, P.skyBottom, S.skyExp ?? 0.6));
    scene.add(W.sky);
  } else scene.background = new THREE.Color(P.bg ?? P.skyBottom);
  if (S.fog) scene.fog = new THREE.Fog(P.fog ?? P.skyBottom, S.fog[0], S.fog[1]);

  // Licht
  W.hemi = new THREE.HemisphereLight(P.hemiSky ?? 0xffffff, P.hemiGround ?? 0x667755, S.hemi ?? 0.55);
  W.sun = new THREE.DirectionalLight(P.sunLight ?? 0xffffff, S.sunI ?? 0.85);
  const sd = S.sunDir || [-20, 40, 15];
  W.sun.position.set(sd[0], sd[1], sd[2] - 8); W.sun.target.position.set(0, 0, -8);
  if (S.shadows) {
    W.sun.castShadow = true; W.sun.shadow.mapSize.set(1024, 1024);
    const c = W.sun.shadow.camera, e = S.shadowExt || 28;
    c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 160; W.sun.shadow.bias = -0.0015;
  }
  scene.add(W.hemi, W.sun, W.sun.target);

  // Boden
  if (S.slab) {
    const sw = S.slab;
    const gt = groundTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(sw / 20, zlen / 20);
    const side = M('slab', P.slab), side2 = M('slab', P.slab2 ?? P.slab);
    const top = M('ground', P.ground, { map: gt });
    const g = new THREE.Mesh(new THREE.BoxGeometry(sw, 3, zlen), [side, side, top, side2, side2, side2]);
    g.position.set(0, -1.5, zmin + zlen / 2); g.receiveShadow = true; scene.add(g);
    W.ups.push(t => { gt.offset.y = (t * speed / 20) % 1; });
  } else if (S.ground !== false) {
    let gt = null;
    if (S.groundTex !== false) { gt = groundTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(30, 30); }
    const g = mesh(new THREE.PlaneGeometry(600, 600), 'ground', P.ground, gt ? { map: gt } : undefined);
    g.rotation.x = -Math.PI / 2; g.castShadow = false; scene.add(g); W.ground = g;
    if (gt) W.ups.push(t => { gt.offset.y = (t * speed / 20) % 1; });
  }

  // Straße
  if (S.road !== false) {
    const rtx = roadTex(P, S.roadKind); rtx.wrapS = rtx.wrapT = THREE.RepeatWrapping;
    const rl = S.slab ? zlen : 420; rtx.repeat.set(1, rl / 8);
    const road = mesh(new THREE.PlaneGeometry(S.roadW ?? 4.4, rl), 'road', 0xffffff, { map: rtx });
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, S.slab ? zmin + zlen / 2 : -100); road.castShadow = false;
    scene.add(road); W.road = road;
    W.ups.push(t => { rtx.offset.y = (t * speed / 8) % 1; });
  }

  // Berge und Hügel (statisch, weit hinten)
  if (S.mountains !== false && !S.slab) {
    if (S.mountainType === 'paper') {
      const cols = [].concat(P.mountain);
      for (let l = 0; l < 3; l++) {
        const sh = new THREE.Shape(); sh.moveTo(-260, 0);
        let x = -260; while (x < 260) { x += 14 + R() * 26; sh.lineTo(x, (40 - l * 9) * (0.4 + R() * 0.7)); }
        sh.lineTo(260, 0); sh.lineTo(-260, 0);
        const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }), 'mountain', cols[(2 - l) % cols.length]);
        m.position.set(0, -2, -150 + l * 22); m.castShadow = false; scene.add(m);
      }
    } else {
      const n = S.mountainCount ?? 9;
      for (let i = 0; i < n; i++) {
        const h = 30 + R() * 38, r = h * (0.85 + R() * 0.3), x = -160 + i * (320 / n) + R() * 18, z = -175 - R() * 50;
        let m;
        if (S.mountainType === 'voxel') {
          m = new THREE.Group();
          for (let k = 0; k < 5; k++) { const s = r * 1.6 * (1 - k / 5); const lh = h * 0.12; const b = mesh(new THREE.BoxGeometry(s, lh, s), k > 3 ? 'snow' : 'mountain'); b.position.y = lh / 2 + k * lh; m.add(b); }
        } else {
          const seg = S.mountainSeg ?? lowSeg;
          m = mesh(new THREE.ConeGeometry(r, h, seg), 'mountain'); m.position.y = h / 2;
          if (P.snow != null && S.snow !== false) {
            const ch = h * 0.28; const cap = mesh(new THREE.ConeGeometry(r * 0.28 * 1.02, ch, seg), 'snow');
            cap.position.y = h / 2 - ch / 2 + 0.05; m.add(cap);
          }
          const g = new THREE.Group(); g.add(m); m = g;
        }
        m.position.set(x, 0, z); m.rotation.y = R() * 3; m.traverse(o => { o.castShadow = false; }); scene.add(m);
      }
    }
    if (S.hills !== false && S.mountainType !== 'paper') {
      for (let i = 0; i < 7; i++) {
        const geo = S.round ? new THREE.SphereGeometry(1, 20, 12) : new THREE.IcosahedronGeometry(1, 1);
        const m = mesh(geo, 'hill'); m.scale.set(22 + R() * 18, 6 + R() * 6, 12 + R() * 6);
        m.position.set(-120 + i * 40 + R() * 10, -1, -105 - R() * 25); m.castShadow = false; scene.add(m);
      }
    }
  }

  // Bäume
  const treeTypes = [].concat(S.tree || ['cone', 'ball']);
  const xMax = S.slab ? S.slab / 2 - 1 : 26;
  for (let i = 0; i < (S.trees ?? 30); i++) {
    const side = R() < 0.5 ? -1 : 1;
    const t = makeTree(treeTypes[Math.floor(R() * treeTypes.length)]);
    t.scale.setScalar(0.8 + R() * 0.6);
    t.position.set(side * (3.8 + R() * (xMax - 3.8)), 0, 0);
    if (S.tree !== 'paper' && !String(treeTypes).includes('paper')) t.rotation.y = R() * 6;
    addMover(t, zmin + R() * zlen);
  }
  function makeTree(type) {
    const g = new THREE.Group();
    const add = (geo, role, y, color) => { const m = mesh(geo, role, color); m.position.y = y; g.add(m); return m; };
    switch (type) {
      case 'cone':
        add(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 5), 'trunk', 0.45);
        { const c = pickC('leaf'); add(new THREE.ConeGeometry(0.95, 2.0, lowSeg), 'leaf', 1.7, c); add(new THREE.ConeGeometry(0.68, 1.5, lowSeg), 'leaf', 2.6, c); }
        break;
      case 'ball':
        add(new THREE.CylinderGeometry(0.12, 0.16, 1.2, 5), 'trunk', 0.6);
        add(S.round ? new THREE.SphereGeometry(1, 16, 12) : new THREE.IcosahedronGeometry(1.05, 0), 'leaf', 1.95).scale.y = 1.1;
        break;
      case 'box':
        add(new THREE.BoxGeometry(0.34, 1.1, 0.34), 'trunk', 0.55);
        { const c = pickC('leaf'); add(new THREE.BoxGeometry(1.5, 1.3, 1.5), 'leaf', 1.7, c); add(new THREE.BoxGeometry(0.9, 0.6, 0.9), 'leaf', 2.6, c); }
        break;
      case 'pyramid':
        add(new THREE.CylinderGeometry(0.1, 0.12, 0.8, 4), 'trunk', 0.4);
        add(new THREE.ConeGeometry(1.0, 2.8, 4), 'leaf', 2.0);
        break;
      case 'blob': {
        add(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 12), 'trunk', 0.55);
        const geo = new THREE.SphereGeometry(1, 24, 18); const p = geo.attributes.position; const ph = R() * 10;
        for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const f = 1 + 0.08 * Math.sin(x * 4 + ph) * Math.sin(y * 5) + 0.05 * Math.sin(z * 6 + ph); p.setXYZ(k, x * f, y * f, z * f); }
        geo.computeVertexNormals(); add(geo, 'leaf', 1.85);
        break;
      }
      case 'toy':
        add(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 16), 'trunk', 0.6);
        add(new THREE.SphereGeometry(0.85, 24, 16), 'leaf', 1.65);
        break;
      case 'brick': {
        add(new THREE.BoxGeometry(0.4, 1.2, 0.4), 'trunk', 0.6);
        const c = pickC('leaf');
        [[1.6, 1.5], [1.2, 2.1], [0.8, 2.7]].forEach(([s, y]) => { add(new THREE.BoxGeometry(s, 0.6, s), 'leaf', y, c); addStuds(g, s, y + 0.3, c, 'leaf'); });
        break;
      }
      case 'puff': {
        add(new THREE.CylinderGeometry(0.14, 0.2, 1.3, 8), 'trunk', 0.65);
        const c = pickC('leaf');
        for (let k = 0; k < 4; k++) { const m = add(new THREE.SphereGeometry(0.6 + R() * 0.3, 16, 12), 'leaf', 1.7 + R() * 0.8, c); m.position.x = (R() - 0.5) * 0.9; m.position.z = (R() - 0.5) * 0.9; }
        break;
      }
      case 'paper': case 'paperRound': {
        const c = pickC('leaf');
        if (type === 'paper') {
          const s = new THREE.Shape(); const pts = [[0, 3.2], [0.9, 1.9], [0.45, 1.9], [1.2, 0.8], [0.15, 0.8], [0.15, 0], [-0.15, 0], [-0.15, 0.8], [-1.2, 0.8], [-0.45, 1.9], [-0.9, 1.9]];
          pts.forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y));
          add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), 'leaf', 0, c);
        } else {
          const s = new THREE.Shape(); s.absarc(0, 2.0, 0.95, 0, Math.PI * 2, false);
          add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), 'leaf', 0, c);
          add(new THREE.BoxGeometry(0.22, 1.3, 0.06), 'trunk', 0.65).position.z = -0.04;
        }
        break;
      }
    }
    return g;
  }
  function addStuds(g, s, y, color, role) {
    const n = Math.max(1, Math.round(s / 0.5));
    const geo = new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const st = mesh(geo, role, color); st.position.set((a - (n - 1) / 2) * (s / n), y + 0.06, (b - (n - 1) / 2) * (s / n)); g.add(st);
    }
  }
  W.addStuds = addStuds;

  // Häuser
  for (let i = 0; i < (S.houses ?? 6); i++) {
    const side = R() < 0.5 ? -1 : 1;
    const h = makeHouse();
    h.position.set(side * (S.slab ? 5.5 + R() * 5 : 7 + R() * 10), 0, 0);
    if (S.house !== 'paper') h.rotation.y = (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.5;
    addMover(h, zmin + R() * zlen);
  }
  function makeHouse() {
    const g = new THREE.Group();
    const w = 2.2 + R() * 1.6, h = 1.6 + R() * 1.2, d = 2 + R() * 1.2, rh = 1.1 + R() * 0.6;
    const wallC = pickC('wall'), roofC = pickC('roof');
    if (S.house === 'paper') {
      const s = new THREE.Shape(); [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + rh], [-w / 2, h]].forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y));
      for (const wx of [-w / 4, w / 4]) { const ho = new THREE.Path(); ho.moveTo(wx - 0.22, h * 0.5); ho.lineTo(wx + 0.22, h * 0.5); ho.lineTo(wx + 0.22, h * 0.5 + 0.44); ho.lineTo(wx - 0.22, h * 0.5 + 0.44); s.holes.push(ho); }
      g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }), 'wall', wallC));
      const r = new THREE.Shape(); [[-w / 2 - 0.25, h - 0.1], [0, h + rh + 0.15], [w / 2 + 0.25, h - 0.1], [w / 2, h - 0.25], [0, h + rh - 0.15], [-w / 2, h - 0.25]].forEach(([x, y], k) => k ? r.lineTo(x, y) : r.moveTo(x, y));
      const rm = mesh(new THREE.ExtrudeGeometry(r, { depth: 0.1, bevelEnabled: false }), 'roof', roofC); rm.position.z = 0.22; g.add(rm);
      return g;
    }
    const body = mesh(new THREE.BoxGeometry(w, h, d), 'wall', wallC); body.position.y = h / 2; g.add(body);
    if (S.house === 'brick') {
      const top = mesh(new THREE.BoxGeometry(w, 0.4, d), 'roof', roofC); top.position.y = h + 0.2; g.add(top);
      addStuds(g, Math.min(w, d), h + 0.4, roofC, 'roof');
    } else {
      const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.18, 0); s.lineTo(w / 2 + 0.18, 0); s.lineTo(0, rh); s.lineTo(-w / 2 - 0.18, 0);
      const rg = new THREE.ExtrudeGeometry(s, { depth: d + 0.3, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.3) / 2);
      const roof = mesh(rg, 'roof', roofC); roof.position.y = h; g.add(roof);
      const ch = mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), 'wall', wallC); ch.position.set(w * 0.25, h + rh * 0.6, -d * 0.2); g.add(ch);
    }
    const wg = new THREE.BoxGeometry(0.42, 0.42, 0.06);
    for (const wx of [-w / 4, w / 4]) { const wm = mesh(wg, 'window'); wm.position.set(wx, h * 0.62, d / 2 + 0.02); g.add(wm); }
    const dm = mesh(new THREE.BoxGeometry(0.42, 0.75, 0.06), 'door'); dm.position.set(0, 0.375, d / 2 + 0.02); g.add(dm);
    return g;
  }

  // Leitpfosten
  if (S.posts !== false) {
    const n = Math.round(zlen / 10);
    for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const p = mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), 'post'); p.position.y = 0.4; g.add(p);
      const b = mesh(new THREE.BoxGeometry(0.13, 0.14, 0.13), 'tire'); b.position.y = 0.66; g.add(b);
      g.position.x = side * 2.7; addMover(g, zmin + (i + (side > 0 ? 0 : 0.5)) * zlen / n);
    }
  }

  // Ortstafel und Info-Tafel
  if (S.signs !== false) {
    const so = S.signStyle || {};
    { // Ortstafel
      const g = new THREE.Group();
      for (const x of [-0.55, 0.55]) { const p = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), 'metal'); p.position.set(x, 1.1, 0); g.add(p); }
      const back = mesh(new THREE.BoxGeometry(1.5, 0.75, 0.05), 'signBack'); back.position.y = 1.85; g.add(back);
      const front = mesh(new THREE.PlaneGeometry(1.5, 0.75), 'sign', 0xffffff, { map: townSignTex(S.townName || 'Lindenau', so.town || {}) });
      front.position.set(0, 1.85, 0.03); g.add(front);
      g.position.x = 3.3; g.rotation.y = -0.35; addMover(g, zmin + zlen * 0.62);
    }
    { // Info-Tafel
      const g = new THREE.Group();
      for (const x of [-0.85, 0.85]) { const p = mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), 'trunk'); p.position.set(x, 1.15, 0); g.add(p); }
      const back = mesh(new THREE.BoxGeometry(1.95, 1.3, 0.06), 'trunk'); back.position.y = 1.55; g.add(back);
      const front = mesh(new THREE.PlaneGeometry(1.86, 1.24), 'sign', 0xffffff, { map: infoSignTex(S.infoLines || ['Etappe 4 · Voralpenland', 'Aussichtspunkt  2 km', 'Höhe 642 m · noch 23 km'], so.info || {}) });
      front.position.set(0, 1.55, 0.035); g.add(front);
      const s = new THREE.Shape(); s.moveTo(-1.15, 0); s.lineTo(1.15, 0); s.lineTo(0, 0.45); s.lineTo(-1.15, 0);
      const rg = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }); rg.translate(0, 0, -0.2);
      const roof = mesh(rg, 'roof'); roof.position.y = 2.25; g.add(roof);
      g.position.x = 3.6; g.rotation.y = -0.4; addMover(g, zmin + zlen * 0.12);
    }
  }

  // Grasbüschel (instanziert)
  const nt = S.tufts ?? 60;
  if (nt > 0) {
    const geo = S.tuftGeo === 'blade' ? new THREE.ConeGeometry(0.06, 0.6, 3) : new THREE.ConeGeometry(0.14, 0.38, 4);
    const inst = new THREE.InstancedMesh(geo, M('tuft'), nt);
    const data = []; for (let i = 0; i < nt; i++) { const side = R() < 0.5 ? -1 : 1; data.push({ x: side * (2.6 + R() * (xMax - 2.6)), z0: zmin + R() * zlen, s: 0.7 + R() * 0.9, ph: R() * 6 }); }
    const o = new THREE.Object3D();
    W.ups.push(t => {
      for (let i = 0; i < nt; i++) {
        const d = data[i]; const z = wrapZ(d.z0 + t * speed);
        const k = smooth(zmin, zmin + 8, z) * (S.slab ? 1 - smooth(zmax - 4, zmax, z) : 1);
        o.position.set(d.x, S.tuftGeo === 'blade' ? 0.3 * d.s * k : 0.15 * d.s, z);
        o.rotation.set(0, d.ph, S.sway ? Math.sin(t * 1.6 + d.x * 0.3 + z * 0.15) * 0.35 : 0);
        o.scale.setScalar(d.s * Math.max(k, 0.001)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    });
    scene.add(inst);
  }

  // Wolken
  if (S.cloud !== false && !S.slab) {
    const type = S.cloud || 'puff';
    const cl = [];
    for (let i = 0; i < (S.clouds ?? 7); i++) {
      const g = new THREE.Group();
      if (type === 'flat') {
        const s = new THREE.Shape(); s.moveTo(-6, 0); s.absarc(-3.5, 1.6, 2.6, Math.PI, 0, true); s.absarc(0.5, 2.6, 3.4, Math.PI, 0, true); s.absarc(4.2, 1.4, 2.2, Math.PI, 0, true); s.lineTo(-6, 0);
        g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }), 'cloud'));
      } else if (type === 'band') {
        const m = mesh(new THREE.SphereGeometry(1, 24, 10), 'cloud'); m.scale.set(26 + R() * 18, 1.6, 5); g.add(m);
      } else {
        const n = 4 + Math.floor(R() * 3);
        for (let k = 0; k < n; k++) {
          const s = 2.5 + R() * 2.5;
          const geo = type === 'box' ? new THREE.BoxGeometry(s * 1.6, s * 1.2, s * 1.6) : S.round ? new THREE.SphereGeometry(s, 16, 12) : new THREE.IcosahedronGeometry(s, 1);
          const m = mesh(geo, 'cloud'); m.position.set((k - n / 2) * 3.2, R() * 2, (R() - 0.5) * 3); m.castShadow = false; g.add(m);
        }
      }
      g.position.set(-140 + R() * 280, S.cloudY ?? (22 + R() * 14), -90 - R() * 130);
      g.traverse(o => { o.castShadow = false; });
      scene.add(g); cl.push(g);
    }
    W.clouds = cl;
    W.ups.push((t, dt) => { for (const g of cl) { g.position.x += dt * 1.6; if (g.position.x > 170) g.position.x -= 340; } });
  }

  // Fahrzeug
  W.vehicle = S.vehicle === 'car' ? makeCar() : makeBike();
  W.vehicle.position.x = 0.9;
  if (S.vehicleScale) W.vehicle.scale.multiplyScalar(S.vehicleScale);
  scene.add(W.vehicle);

  function makeBike() {
    const g = new THREE.Group();
    const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
    const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
    const rod = (role, r) => { const m = mesh(rodGeo, role); m.userData.r = r; g.add(m); return m; };
    const setRod = (m, a, b) => { tmp.subVectors(b, a); const len = tmp.length(); m.position.copy(a).addScaledVector(tmp, 0.5); m.quaternion.setFromUnitVectors(up, tmp.divideScalar(len)); m.scale.set(m.userData.r, len, m.userData.r); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const wheels = [];
    for (const z of [0.55, -0.55]) {
      const w = new THREE.Group(); w.position.set(0, 0.35, z);
      const tire = mesh(new THREE.TorusGeometry(0.33, 0.035, 6, S.round ? 28 : 16), 'tire'); tire.rotation.y = Math.PI / 2; w.add(tire);
      for (let k = 0; k < 3; k++) { const sp = mesh(new THREE.BoxGeometry(0.015, 0.64, 0.015), 'metal'); sp.rotation.x = k * Math.PI / 3; w.add(sp); }
      g.add(w); wheels.push(w);
    }
    const Rr = V(0, 0.35, 0.55), F = V(0, 0.35, -0.55), B = V(0, 0.33, 0.05), Sd = V(0, 0.95, 0.2), H = V(0, 0.95, -0.42), Hb = V(0, 0.78, -0.46);
    [[Rr, B], [Rr, Sd], [B, Sd], [B, Hb], [Sd, H], [Hb, F], [H, Hb]].forEach(([a, b]) => setRod(rod('frame', 0.025), a, b));
    const bar = mesh(new THREE.BoxGeometry(0.42, 0.04, 0.05), 'metal'); bar.position.set(0, 0.99, -0.46); g.add(bar);
    const saddle = mesh(new THREE.BoxGeometry(0.1, 0.05, 0.26), 'shorts'); saddle.position.set(0, 0.99, 0.22); g.add(saddle);
    // Fahrerin
    const torso = rod('jersey', 0.15), head = mesh(new THREE.SphereGeometry(0.11, 12, 10), 'skin');
    const helmet = mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'helmet');
    g.add(head, helmet);
    const arms = [rod('jersey', 0.045), rod('jersey', 0.045)];
    const thighs = [rod('shorts', 0.07), rod('shorts', 0.07)], shins = [rod('skin', 0.05), rod('skin', 0.05)];
    const feet = [mesh(new THREE.BoxGeometry(0.08, 0.06, 0.2), 'shorts'), mesh(new THREE.BoxGeometry(0.08, 0.06, 0.2), 'shorts')]; g.add(...feet);
    const cranks = [rod('metal', 0.015), rod('metal', 0.015)];
    const L1 = 0.44, L2 = 0.44;
    W.ups.push((t, dt) => {
      for (const w of wheels) w.rotation.x = -t * speed / 0.36;
      const bob = Math.sin(t * 9) * 0.01;
      const hip = V(0, 1.02 + bob, 0.18), sh = V(0, 1.42 + bob, -0.22);
      setRod(torso, hip, sh);
      head.position.set(0, 1.58 + bob, -0.36); helmet.position.set(0, 1.6 + bob, -0.35);
      for (let s = 0; s < 2; s++) {
        const x = s ? -0.11 : 0.11;
        setRod(arms[s], V(x * 1.5, 1.4 + bob, -0.22), V(x * 1.7, 1.0, -0.47));
        const a = t * 9 + s * Math.PI;
        const pd = V(x, B.y + 0.17 * Math.cos(a), B.z - 0.17 * Math.sin(a));
        setRod(cranks[s], V(x, B.y, B.z), pd);
        const hp = V(x, hip.y - 0.02, hip.z);
        const vy = pd.y - hp.y, vz = pd.z - hp.z; let d = Math.hypot(vy, vz); d = Math.min(d, L1 + L2 - 0.001);
        const aa = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - aa * aa));
        const ky = hp.y + vy * aa / d + hh * (-vz / d), kz = hp.z + vz * aa / d + hh * (vy / d);
        const knee = V(x, ky, kz);
        setRod(thighs[s], hp, knee); setRod(shins[s], knee, pd); feet[s].position.copy(pd);
      }
      g.rotation.z = Math.sin(t * 9) * 0.015;
    });
    g.scale.setScalar(1.15);
    return g;
  }

  function makeCar() {
    const g = new THREE.Group();
    if (S.carRound) {
      const b = mesh(new THREE.SphereGeometry(1, 24, 16), 'car'); b.scale.set(0.68, 0.36, 1.2); b.position.y = 0.55; g.add(b);
      const c = mesh(new THREE.SphereGeometry(1, 24, 16), 'carTop'); c.scale.set(0.5, 0.36, 0.62); c.position.set(0, 0.85, 0.12); g.add(c);
      const hd = mesh(new THREE.SphereGeometry(0.16, 16, 12), 'skin'); hd.position.set(0, 1.12, 0.05); g.add(hd);
    } else {
      const b = mesh(new THREE.BoxGeometry(1.2, 0.45, 2.2), 'car'); b.position.y = 0.5; g.add(b);
      const c = mesh(new THREE.BoxGeometry(1.0, 0.42, 1.1), 'carTop'); c.position.set(0, 0.93, 0.15); g.add(c);
      const gl = mesh(new THREE.BoxGeometry(0.9, 0.3, 0.05), 'glass'); gl.position.set(0, 0.95, -0.41); g.add(gl);
      if (S.studs) W.addStuds(g, 0.9, 1.14, P.carTop, 'carTop');
      for (const x of [-0.35, 0.35]) { const l = mesh(new THREE.BoxGeometry(0.22, 0.12, 0.05), 'post'); l.position.set(x, 0.55, -1.11); g.add(l); }
    }
    const wheels = [];
    for (const x of [-0.6, 0.6]) for (const z of [-0.72, 0.72]) {
      const w = new THREE.Group(); w.position.set(x, 0.3, z);
      const m = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, S.round ? 20 : 10), 'tire'); m.rotation.z = Math.PI / 2; w.add(m);
      const hub = mesh(new THREE.BoxGeometry(0.22, 0.08, 0.36), 'metal'); w.add(hub);
      g.add(w); wheels.push(w);
    }
    W.ups.push(t => { for (const w of wheels) w.rotation.x = -t * speed / 0.3; g.position.y = Math.abs(Math.sin(t * 7)) * 0.02; });
    return g;
  }

  // Sammelobjekte
  if (S.collect) {
    const c = S.collect, n = c.n || 4;
    for (let i = 0; i < n; i++) {
      let geo;
      if (c.kind === 'star') { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.16 : 0.38, a = k * Math.PI / 5 + Math.PI / 2; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); geo.translate(0, 0, -0.05); }
      else if (c.kind === 'gem') geo = new THREE.OctahedronGeometry(0.3, 0);
      else if (c.kind === 'cube') geo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      else { geo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16); geo.rotateX(Math.PI / 2); }
      const m = mesh(geo, 'coin', c.color ?? P.coin); m.position.set(0.9, c.y ?? 1.0, 0);
      addMover(m, zmin + (i + 0.5) * zlen / n, { collect: true });
    }
    // Funkenregen beim Einsammeln
    const bn = 40, bp = new Float32Array(bn * 3), bv = [];
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const bm = new THREE.PointsMaterial({ color: c.burst ?? c.color ?? P.coin, size: c.burstSize ?? 0.16, transparent: true, opacity: 0, depthWrite: false });
    const pts = new THREE.Points(bg, bm); pts.frustumCulled = false; scene.add(pts);
    let life = 0;
    W.burst = (p) => { life = 1; for (let i = 0; i < bn; i++) { bp.set([p.x, p.y, p.z], i * 3); const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = 2 + Math.random() * 3; bv[i] = [Math.cos(a) * s * Math.sqrt(1 - u * u), Math.abs(u) * s + 1, Math.sin(a) * s * Math.sqrt(1 - u * u)]; } };
    W.ups.push((t, dt) => {
      if (life <= 0) return; life -= dt * 1.1; bm.opacity = Math.max(0, life);
      for (let i = 0; i < bn; i++) { const v = bv[i]; v[1] -= 6 * dt; bp[i * 3] += v[0] * dt; bp[i * 3 + 1] += v[1] * dt; bp[i * 3 + 2] += v[2] * dt + speed * dt; }
      bg.attributes.position.needsUpdate = true;
    });
  }

  // Wetter und Partikel
  if (S.particles) {
    const o = S.particles, n = o.count || 400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 50, Math.random() * 18, -50 + Math.random() * 62], i * 3);
    let obj;
    if (o.type === 'wind') {
      const lp = new Float32Array(n * 6);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
      obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: o.color, transparent: true, opacity: o.opacity ?? 0.6 }));
      W.ups.push((t, dt) => {
        for (let i = 0; i < n; i++) {
          pos[i * 3 + 2] += speed * 2.2 * dt; if (pos[i * 3 + 2] > 12) pos[i * 3 + 2] -= 62;
          const x = pos[i * 3], y = pos[i * 3 + 1] * 0.5 + 0.3, z = pos[i * 3 + 2];
          lp.set([x, y, z, x, y, z - (o.len ?? 2)], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
      });
    } else {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      obj = new THREE.Points(geo, new THREE.PointsMaterial({ color: o.color, size: o.size || 0.12, transparent: true, opacity: o.opacity ?? 0.9, depthWrite: false }));
      W.ups.push((t, dt) => {
        for (let i = 0; i < n; i++) {
          const k = i * 3;
          if (o.type === 'rain') { pos[k + 1] -= 22 * dt; pos[k + 2] += speed * dt; }
          else if (o.type === 'snow') { pos[k + 1] -= 1.4 * dt; pos[k] += Math.sin(t + i) * 0.4 * dt; pos[k + 2] += speed * dt; }
          else if (o.type === 'sparks') { pos[k + 1] += 1.5 * dt; pos[k + 2] += speed * 1.4 * dt; }
          else if (o.type === 'leaves') { pos[k + 1] -= 0.9 * dt; pos[k] += Math.sin(t * 2 + i) * 0.8 * dt; pos[k + 2] += speed * dt; }
          else { pos[k + 1] += Math.sin(t * 0.7 + i) * 0.25 * dt; pos[k] += 0.4 * dt; pos[k + 2] += speed * 0.7 * dt; }
          if (pos[k + 1] < 0) pos[k + 1] += 18; if (pos[k + 1] > 18) pos[k + 1] -= 18;
          if (pos[k + 2] > 12) pos[k + 2] -= 62; if (pos[k] > 25) pos[k] -= 50;
        }
        geo.attributes.position.needsUpdate = true;
      });
    }
    obj.frustumCulled = false; scene.add(obj); W.particles = obj;
  }

  // Vögel / Papierkraniche
  if (S.birds) {
    const o = S.birds;
    for (let i = 0; i < (o.count || 5); i++) {
      const g = new THREE.Group(); const s = o.size || 1;
      const wingGeo = new THREE.BufferGeometry();
      wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.3 * s, 0, 0, 0.25 * s, 0.9 * s, 0, 0.05 * s]), 3)); wingGeo.computeVertexNormals();
      const mat = M('bird', o.color, { side: THREE.DoubleSide });
      const wl = new THREE.Mesh(wingGeo, mat), wr = new THREE.Mesh(wingGeo, mat); wr.scale.x = -1;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.7 * s, 4), mat); body.rotation.x = -Math.PI / 2;
      g.add(wl, wr, body);
      const base = { x: (Math.random() - 0.5) * 30, y: 6 + Math.random() * 6, z: -14 - Math.random() * 26, ph: Math.random() * 6 };
      W.ups.push(t => { g.position.set(base.x + Math.sin(t * 0.3 + base.ph) * 4, base.y + Math.sin(t * 1.3 + base.ph) * 0.6, base.z + Math.cos(t * 0.25 + base.ph) * 3); const f = Math.sin(t * (o.flap || 7) + base.ph) * 0.7; wl.rotation.z = f; wr.rotation.z = -f; });
      scene.add(g);
    }
  }

  // Tiere am Wegesrand
  if (S.critters) {
    const o = S.critters;
    for (let i = 0; i < (o.count || 6); i++) {
      const g = new THREE.Group();
      if (o.kind === 'sheep') {
        const b = mesh(S.round ? new THREE.SphereGeometry(0.45, 16, 12) : new THREE.IcosahedronGeometry(0.45, 1), 'critter'); b.scale.set(1, 0.85, 1.25); b.position.y = 0.6; g.add(b);
        const h = mesh(new THREE.SphereGeometry(0.2, 12, 10), 'critter2'); h.position.set(0, 0.75, -0.55); g.add(h);
        for (const x of [-0.2, 0.2]) for (const z of [-0.3, 0.3]) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6), 'critter2'); l.position.set(x, 0.2, z); g.add(l); }
      } else {
        const b = mesh(new THREE.SphereGeometry(0.25, 12, 10), 'critter'); b.scale.set(1, 0.85, 1.3); b.position.y = 0.25; g.add(b);
        const h = mesh(new THREE.SphereGeometry(0.15, 12, 10), 'critter'); h.position.set(0, 0.45, -0.25); g.add(h);
        for (const x of [-0.06, 0.06]) { const e = mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), 'critter'); e.position.set(x, 0.68, -0.22); g.add(e); }
      }
      const side = Math.random() < 0.5 ? -1 : 1;
      g.position.x = side * (4 + Math.random() * 10); g.rotation.y = Math.random() * 6;
      addMover(g, zmin + Math.random() * zlen, { hop: o.kind === 'sheep' ? 0.12 : 0.45, hf: o.kind === 'sheep' ? 3 : 7, ph: Math.random() * 6 });
    }
  }

  // Tageszeiten
  if (S.day) {
    const keys = S.day.keys || DAYKEYS, per = S.day.period || 50;
    const c1 = new THREE.Color(), c2 = new THREE.Color();
    W.ups.push(t => {
      const ph = (t / per) % 1 * keys.length, i = Math.floor(ph), f = smooth(0, 1, ph - i);
      const a = keys[i], b = keys[(i + 1) % keys.length];
      if (W.sky) { W.sky.material.uniforms.top.value.copy(c1.set(a.top)).lerp(c2.set(b.top), f); W.sky.material.uniforms.bottom.value.copy(c1.set(a.bottom)).lerp(c2.set(b.bottom), f); }
      if (scene.fog) scene.fog.color.copy(W.sky.material.uniforms.bottom.value);
      W.sun.intensity = a.sun + (b.sun - a.sun) * f; W.hemi.intensity = a.hemi + (b.hemi - a.hemi) * f;
      W.sun.color.copy(c1.set(a.sc)).lerp(c2.set(b.sc), f);
      W.dayName = f < 0.5 ? a.n : b.n;
    });
  }

  // Jahreszeiten (Laubfarbe)
  if (S.seasons) {
    const per = S.seasons.period || 40, autumn = new THREE.Color(S.seasons.color ?? 0xe8923a), tmpc = new THREE.Color();
    W.ups.push(t => {
      const f = smooth(0.15, 0.85, 0.5 - 0.5 * Math.cos(t / per * Math.PI * 2));
      for (const m of W.mats.leaf || []) m.color.copy(tmpc.copy(m.userData.base).lerp(autumn, f * 0.85));
      W.seasonName = f < 0.33 ? 'Sommer' : f < 0.66 ? 'Spätsommer' : 'Herbst';
    });
  }

  // Leuchtkanten (z. B. Synthwave)
  if (S.edgeLines) {
    const lineMats = {};
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o === W.sky) return;
      const col = S.edgeLines[o.userData.role]; if (col == null) return;
      const lm = lineMats[col] || (lineMats[col] = new THREE.LineBasicMaterial({ color: col }));
      o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), lm));
    });
  }

  // Kamera
  let cam;
  if (S.ortho) { cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300); W.orthoSize = S.ortho; }
  else cam = new THREE.PerspectiveCamera(S.fov ?? 42, 1.6, 0.5, 700);
  cam.position.set(...(S.cam || [3.4, 2.5, 6.4]));
  W.look = new THREE.Vector3(...(S.look || [0.5, 1.1, -6]));
  cam.lookAt(W.look); W.camera = cam; W.camBase = cam.position.clone();

  // Pro Bild
  const pop = S.pop ?? 'scale';
  W.update = (t, dt) => {
    W.t = t;
    const step = S.stepFps ? Math.floor(t * S.stepFps) : 0;
    W.movers.forEach((m, i) => {
      const z = wrapZ(m.z0 + t * speed);
      const o = m.obj; o.position.z = z;
      let k = smooth(zmin, zmin + 14, z);
      if (S.slab) k *= 1 - smooth(zmax - 5, zmax, z);
      if (pop === 'fold') { o.rotation.x = -(1 - k) * Math.PI / 2; }
      else if (pop === 'scale') { o.scale.copy(m.s).multiplyScalar(Math.max(k, 0.001)); }
      if (m.hop) o.position.y = m.y0 + Math.abs(Math.sin(t * m.hf + m.ph)) * m.hop;
      if (S.boil) { o.position.x = m.x0 + (hash(i, step) - 0.5) * S.boil; o.rotation.z = (hash(i + 7, step) - 0.5) * S.boil * 0.6; }
      if (m.collect) {
        if (m.prevZ !== undefined) {
          if (z < m.prevZ - 1) m.done = false;
          else if (!m.done && m.prevZ < 0 && z >= 0) { m.done = true; W.state.collected++; W.burst && W.burst(o.position); W.lastCollect = t; }
        }
        m.prevZ = z; o.visible = !m.done; o.rotation.y = t * 3;
      }
    });
    for (const u of W.ups) u(t, dt);
    if (S.camMove) S.camMove(cam, t, W);
    else { cam.position.y = W.camBase.y + Math.sin(t * 0.7) * 0.04; cam.lookAt(W.look); }
    S.update && S.update(W, t, dt);
  };
  return W;
}

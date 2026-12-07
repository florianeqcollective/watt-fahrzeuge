// Zusätze für die Kino-Atmosphäre: Bodennebel in Senken, wehendes Gras, Wind in den Baumkronen,
// Pfützen mit Spiegelung, Blitz, Glühwürmchen.
const THREE = window.THREE;
import { smooth } from './terrain.js';

// ---- Nebel: Entfernungsnebel plus Bodennebel, der sich in tiefen Lagen sammelt ----
// Genutzt wird THREE.Fog: near = Dichte des Entfernungsnebels, far = Stärke des Bodennebels.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float fogDepth; varying vec3 fogWorld;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n fogDepth = - mvPosition.z;\n vec4 fogW = vec4( transformed, 1.0 );\n #ifdef USE_INSTANCING\n fogW = instanceMatrix * fogW;\n #endif\n fogWorld = ( modelMatrix * fogW ).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float fogDepth; varying vec3 fogWorld;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 #ifdef FOG_EXP2
  float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
 #else
  float f1 = 1.0 - exp( - fogNear * fogNear * fogDepth * fogDepth );
  float hf = exp( - max( fogWorld.y + 8.0, 0.0 ) / 9.0 );
  float f2 = ( 1.0 - exp( - fogDepth * 0.025 ) ) * hf * fogFar;
  float fogFactor = clamp( f1 + f2 - f1 * f2, 0.0, 1.0 );
 #endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

export const windU = { uTime: { value: 0 }, uWind: { value: 0.4 } };

// Baumkronen wiegen im Wind (für instanzierte Kronen)
export function swayMaterial(m, amount = 0.05) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, windU);
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
       float ph = instanceMatrix[3].x * 0.07 + instanceMatrix[3].z * 0.05;
       float k = max(position.y + 1.0, 0.0) * ${amount.toFixed(3)} * (0.4 + uWind);
       transformed.x += sin(uTime * (1.1 + uWind) + ph) * k;
       transformed.z += cos(uTime * 0.9 + ph * 1.3) * k * 0.6;
      #endif`);
  };
  return m;
}

// Gras: Halme in einem Feld um die Fahrerin, die beim Weiterfahren nach vorn umgesetzt werden
export function addGrass(scene, W, colors, count = 16000) {
  const R = 42, size = R * 2;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, -0.028, 0.5, 0, 0.028, 0.5, 0, 0, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.3, 1, 0, 0.3, 1, 0, 0.5, 1, 0, 0.5, 1, 0, 0.8, 1], 3));
  geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, windU);
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
       float ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.22;
       float gust = 0.6 + 0.4 * sin(uTime * 0.7 + instanceMatrix[3].x * 0.05);
       float bend = position.y * position.y * (0.12 + uWind * 0.45) * gust;
       transformed.x += sin(uTime * (2.0 + uWind * 2.0) + ph) * bend;
       transformed.z += bend * 0.6;
      #endif`);
  };
  const im = new THREE.InstancedMesh(geo, mat, count); im.frustumCulled = false; im.receiveShadow = true;
  const ox = new Float32Array(count), oz = new Float32Array(count), cx = new Float32Array(count).fill(1e9), cz = new Float32Array(count);
  const sc = new Float32Array(count), rot = new Float32Array(count);
  const cols = colors.map(c => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    ox[i] = Math.random() * size; oz[i] = Math.random() * size; sc[i] = 0.18 + Math.random() * 0.35; rot[i] = Math.random() * Math.PI;
    im.setColorAt(i, cols[i % cols.length].clone().multiplyScalar(0.8 + Math.random() * 0.4));
  }
  const o = new THREE.Object3D(), route = W.route;
  const wrap = (v, base) => base + ((((v - base) % size) + size) % size);
  W.grassUpdate = () => {
    const bx = W.riderPos.x - R, bz = W.riderPos.z - R; let dirty = false;
    for (let i = 0; i < count; i++) {
      const x = wrap(ox[i], bx), z = wrap(oz[i], bz);
      if (Math.abs(x - cx[i]) < 1e-3 && Math.abs(z - cz[i]) < 1e-3) continue;
      cx[i] = x; cz[i] = z; dirty = true;
      const nr = route.nearest(x, z);
      let s = sc[i] * smooth(4.6, 6.5, nr.d);
      if (W.villages.some(v => Math.hypot(x - v.c.x, z - v.c.z) < v.r - 20)) s *= 0.5;
      o.position.set(x, route.groundY(x, z), z); o.rotation.set(0, rot[i], 0); o.scale.set(1, Math.max(s, 0.001), 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    if (dirty) im.instanceMatrix.needsUpdate = true;
  };
  im.instanceColor.needsUpdate = true;
  scene.add(im);
  return im;
}

// Nasse Straße: Pfützen mit sehr glatter Oberfläche, die den Himmel spiegeln
export const roadU = { uWet: { value: 0 }, uRefl: { value: new THREE.Color() }, uRain: { value: 0 } };
export function wetRoad(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, roadU, { uTime: windU.uTime });
    sh.vertexShader = 'varying vec3 vRw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRw = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = `uniform float uWet; uniform vec3 uRefl; uniform float uRain; uniform float uTime; varying vec3 vRw;
      float rh(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
      ` + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float pn = rn(vRw.xz * 0.22) * 0.65 + rn(vRw.xz * 0.9) * 0.35;
        float puddle = smoothstep(0.63, 0.67, pn) * smoothstep(0.15, 0.6, uWet);
        float ripple = uRain * step(0.985, rh(floor(vRw.xz * 6.0) + floor(uTime * 8.0)));
        roughnessFactor = mix(roughnessFactor, 0.03 + ripple * 0.3, puddle);
        diffuseColor.rgb *= mix(1.0, 0.3, puddle);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
        totalEmissiveRadiance += uRefl * (puddle * 0.5 + uWet * 0.06) * (0.08 + fres * 1.1);`);
  };
  return m;
}

// Blitz: gezackte Linie zwischen Wolke und Horizont
export function makeBolt(scene) {
  const n = 18, pos = new Float32Array(n * 2 * 3 * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: new THREE.Color(8, 8, 10), fog: false, transparent: true });
  const bolt = new THREE.LineSegments(g, m); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);
  bolt.userData.strike = (cam) => {
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    const base = cam.position.clone().addScaledVector(dir, 900 + Math.random() * 500).addScaledVector(side, (Math.random() - 0.5) * 900);
    let p = base.clone().setY(420); let k = 0;
    const seg = (a, b) => { pos.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 6); k++; };
    for (let i = 0; i < n && k < n * 2; i++) {
      const q = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 70, -420 / n, (Math.random() - 0.5) * 70)); seg(p, q);
      if (Math.random() < 0.3 && k < n * 2) seg(q, q.clone().add(new THREE.Vector3((Math.random() - 0.5) * 90, -40 - Math.random() * 30, (Math.random() - 0.5) * 90)));
      p = q;
    }
    for (; k < n * 2; k++) pos.fill(0, k * 6, k * 6 + 6);
    g.attributes.position.needsUpdate = true;
  };
  return bolt;
}

// Glühwürmchen in der Nacht rund um die Fahrerin
export function addFireflies(scene, W, count = 150) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) seed.set([(Math.random() - 0.5) * 60, Math.random(), (Math.random() - 0.5) * 60], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const m = new THREE.PointsMaterial({ color: new THREE.Color(4, 3.4, 1.0), map: dot, size: 0.09, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  pts.userData.update = (t, k) => {
    m.opacity = k; if (k < 0.01) return;
    for (let i = 0; i < count; i++) {
      let x = seed[i * 3] + Math.sin(t * 0.4 + i) * 1.5, z = seed[i * 3 + 2] + Math.cos(t * 0.3 + i * 1.7) * 1.5;
      x = W.riderPos.x + ((x % 60) + 60) % 60 - 30; z = W.riderPos.z + ((z % 60) + 60) % 60 - 30;
      const nr = W.route.nearest(x, z); const y = W.route.groundY(x, z) + 0.4 + seed[i * 3 + 1] * 1.6 + Math.sin(t * 1.3 + i) * 0.3;
      pos.set([x, nr.d < 5 ? -999 : y, z], i * 3);
    }
    g.attributes.position.needsUpdate = true;
    m.size = 0.08 + 0.03 * Math.sin(t * 3);
  };
  return pts;
}

// Regenbogen als großer, durchscheinender Bogen gegenüber der Sonne (steht auch vor Bergen)
export function makeRainbow(scene) {
  const D = 700, t1 = Math.tan(19.5 * Math.PI / 180) * D, t2 = Math.tan(21.5 * Math.PI / 180) * D, s1 = Math.tan(25 * Math.PI / 180) * D, s2 = Math.tan(27.5 * Math.PI / 180) * D;
  const mk = (ri, ro, k, flip) => new THREE.Mesh(new THREE.RingGeometry(ri, ro, 128, 1), new THREE.ShaderMaterial({
    uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float a; varying vec2 vP;
      vec3 hue(float h){ return clamp(abs(fract(vec3(h) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
      void main(){ float t = (length(vP) - ${ri.toFixed(2)}) / ${(ro - ri).toFixed(2)}; float h = ${flip ? 't' : '1.0 - t'} * 0.78;
        gl_FragColor = vec4(hue(h) * sin(t * 3.14159) * a * ${k.toFixed(2)}, 1.0); }`,
  }));
  const g = new THREE.Group(); g.add(mk(t1, t2, 0.55, false), mk(s1, s2, 0.18, true)); g.visible = false; scene.add(g);
  g.userData.update = (cam, sunV, k) => {
    g.visible = k > 0.01; if (!g.visible) return;
    g.position.copy(cam.position).addScaledVector(sunV, -D); g.lookAt(cam.position);
    g.children.forEach(m => { m.material.uniforms.a.value = k; });
  };
  return g;
}

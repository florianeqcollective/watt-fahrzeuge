// Stil-Entwürfe v4: Kevin mag den „Nebelwald“ aus v3 (07). Alle Entwürfe hier haben dasselbe Licht,
// denselben Dunst und dieselbe Kamera; sie unterscheiden sich nur im Stil: Formen, Material, Linien,
// Farbbehandlung und Detailgrad.
const THREE = window.THREE;
import { buildLook } from '../v3/kit.js';
import { mergeGeos } from '../v2/props.js';

// ---------- gemeinsames Licht und Atmosphäre (wie Nebelwald) ----------
const MIST = {
  sky: { zen: 0x9aa8a8, hor: 0xd8dcd0, sunC: 0xfff0c8, cover: 0.4, sunGlow: 1.6 }, sun: { elev: 14, az: 5, c: 0xfff0d0, i: 2.2 }, hemi: 0.8,
  fog: 0.02, fogC: 0xcfd4c8, pal: { foliage: [0x3a5a3a, 0x4a6a42, 0x2a4a32] },
};
const G0 = { exp: 1.0, sat: 0.75, tint: [0.98, 1.02, 0.98], bloom: 0.35, rays: 2.2, vig: 0.6 };
const mist = (o = {}) => ({ ...MIST, ...o, pal: { ...MIST.pal, ...(o.pal || {}) }, grade: { ...G0, ...(o.grade || {}) } });

// ---------- Baumformen ----------
const trunkCyl = (seg = 7) => new THREE.CylinderGeometry(0.13, 0.2, 1, seg).translate(0, 0.5, 0);
const TREES = {
  facet: () => {
    const crown = mergeGeos([[0, 0, 0, 1], [0.55, -0.3, 0.2, 0.62], [-0.45, -0.25, -0.3, 0.66]].map(([x, y, z, s]) => new THREE.IcosahedronGeometry(1, 0).scale(s, s * 1.15, s).translate(x, y, z)));
    const con = mergeGeos([0, 1, 2].map(k => new THREE.ConeGeometry(1.3 - k * 0.32, 2.3, 5).translate(0, k * 1.35, 0)));
    return { crown, con, trunk: trunkCyl(5) };
  },
  round: () => {
    const crown = mergeGeos([[0, 0, 0, 1], [0.5, -0.35, 0.25, 0.7], [-0.5, -0.3, -0.25, 0.72]].map(([x, y, z, s]) => new THREE.SphereGeometry(s, 28, 18).translate(x, y, z)));
    const con = mergeGeos([new THREE.ConeGeometry(1.15, 4.6, 32).translate(0, 1.6, 0), new THREE.SphereGeometry(1.15, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -0.7, 0)]);
    return { crown, con, trunk: trunkCyl(16) };
  },
  voxel: () => {
    const crown = mergeGeos([[0, 0, 0, 1.6], [0, 0.95, 0, 1.0], [0.55, -0.35, 0.4, 0.8]].map(([x, y, z, s]) => new THREE.BoxGeometry(s, s * 0.8, s).translate(x, y, z)));
    const con = mergeGeos([0, 1, 2, 3].map(k => new THREE.BoxGeometry(2.0 - k * 0.45, 1.0, 2.0 - k * 0.45).translate(0, k * 1.0, 0)));
    return { crown, con, trunk: new THREE.BoxGeometry(0.34, 1, 0.34).translate(0, 0.5, 0) };
  },
  lolli: () => { // grafische Kugel- und Spitzformen wie aus dem Bilderbuch
    const crown = new THREE.SphereGeometry(1.05, 32, 20).scale(1, 1.25, 1).toNonIndexed();
    const con = new THREE.ConeGeometry(0.95, 5.2, 32).translate(0, 1.9, 0).toNonIndexed();
    return { crown, con, trunk: trunkCyl(12) };
  },
};

// ---------- Nachbearbeitungen (alle mit Lichtstrahlen und Dunst wie im Nebelwald) ----------
const base = 'vec3 h = rays(bloomAdd(texture2D(tDiffuse, vUv).rgb));';
const INK = `void main(){ vec2 px = 1.0 / res; ${base} vec3 c = tone(h);
  c = floor(c * 7.0 + 0.5) / 7.0 * 0.6 + c * 0.4;
  float d = linD(vUv); float w = mix(1.8, 0.9, smoothstep(5.0, 60.0, d));
  float e = max(dEdge(vUv, px * w, 0.025), cEdge(vUv, px * w, 0.45));
  vec3 ink = mix(vec3(0.12, 0.14, 0.13), vec3(0.62, 0.66, 0.62), smoothstep(20.0, 120.0, d));
  c = mix(c, ink, e); c *= 0.96 + 0.05 * noise(vUv * res * 0.4);
  gl_FragColor = vec4(finish(c), 1.0); }`;
const LAYERS = `void main(){ ${base} vec3 c = tone(h); float raw = rawD(vUv), d = linD(vUv);
  float f = 1.0 - exp(-d / 70.0); float fq = floor(f * 6.0 + 0.5) / 6.0;
  vec3 haze = mix(vec3(0.83, 0.85, 0.80), vec3(0.74, 0.79, 0.77), smoothstep(0.3, 0.9, vUv.y));
  vec3 flat_ = mix(vec3(0.16, 0.24, 0.2), haze, fq);
  vec3 o = step(0.99999, raw) > 0.5 ? c : mix(flat_, c, 0.18 * (1.0 - fq));
  o = mix(o, o * 1.08, smoothstep(0.6, 1.0, lum(c)) * 0.5);
  gl_FragColor = vec4(finish(o), 1.0); }`;
const PAINT = `void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res; float a = fbm(fc * 0.006) * 6.28; vec2 dir = vec2(cos(a), sin(a));
  vec3 acc = vec3(0.0); for (int i = -4; i <= 4; i++){ vec2 uv = vUv + dir * px * float(i) * 2.2; acc += tone(rays(texture2D(tDiffuse, uv).rgb)); } acc /= 9.0;
  float s = noise(vec2(dot(fc, dir) * 0.05, dot(fc, vec2(-dir.y, dir.x)) * 0.55)); acc *= 0.9 + 0.16 * s;
  acc = mix(acc, floor(acc * 8.0 + 0.5) / 8.0, 0.35); acc *= 0.95 + 0.06 * fbm(fc * 0.25);
  gl_FragColor = vec4(finish(acc), 1.0); }`;
const MONO = `void main(){ ${base} vec3 c = tone(h); float l = smoothstep(0.05, 0.95, lum(c));
  vec3 o = mix(vec3(0.07, 0.13, 0.11), vec3(0.62, 0.72, 0.62), smoothstep(0.0, 0.6, l)); o = mix(o, vec3(0.93, 0.95, 0.88), smoothstep(0.6, 1.0, l));
  gl_FragColor = vec4(finish(o), 1.0); }`;
const CHARCOAL = `void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res; ${base} vec3 c = tone(h); float l = lum(c);
  float e = max(dEdge(vUv, px * 1.5, 0.03), cEdge(vUv, px * 1.3, 0.4));
  float smudge = fbm(fc * 0.015 + 2.0) * 0.25; float tone_ = smoothstep(0.95, 0.15, l) * 0.85 + smudge * smoothstep(0.9, 0.4, l);
  float grain = noise(fc * vec2(0.9, 0.25)); tone_ *= 0.75 + 0.5 * grain;
  vec3 paper = vec3(0.93, 0.91, 0.86) * (0.95 + 0.05 * fbm(fc * 0.3));
  vec3 o = mix(paper, vec3(0.1, 0.1, 0.11), clamp(tone_ * 0.8 + e * 0.9, 0.0, 1.0));
  gl_FragColor = vec4(o * (1.0 - dot(vUv - 0.5, vUv - 0.5) * 0.4), 1.0); }`;
const PASTEL = `void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res; ${base} vec3 c = tone(h);
  float a = 0.8 + noise(fc * 0.01) * 0.6; vec2 d = vec2(cos(a), sin(a));
  float stroke = noise(vec2(dot(fc, d) * 0.12, dot(fc, vec2(-d.y, d.x)) * 1.1)); float tooth = step(0.35, noise(fc * 0.7));
  vec3 paper = vec3(0.9, 0.88, 0.82); vec3 col = mix(c, vec3(1.0), 0.12) * (0.9 + 0.2 * stroke);
  float cov = smoothstep(0.15, 0.6, stroke * 0.6 + 0.5) * (0.6 + 0.4 * tooth);
  vec3 o = mix(paper, col, cov); float e = cEdge(vUv, px * 1.5, 0.4); o = mix(o, o * 0.6, e * 0.6);
  gl_FragColor = vec4(finish(o), 1.0); }`;
const CLEAN = `void main(){ ${base} vec3 c = tone(h); c = mix(c, smoothstep(0.0, 1.0, c), 0.25); gl_FragColor = vec4(finish(c), 1.0); }`;

const WHITE_P = { foliage: [0xf2f0ea, 0xe8e6de, 0xdedbd2], conifer: [0xe0ddd4, 0xd4d0c6], trunk: 0xc8c2b6, wall: [0xf4f2ec, 0xeae6dc], roof: [0xd8d2c6, 0xccc6ba], beam: 0xcfc8bc, frame: 0xf6f4ee, window: 0xa8a49a, shutter: 0xdcd6ca, door: 0xb8b2a6, barn: 0xd8d2c6, chimney: 0xd0cabe, stone: 0xd8d4ca, churchWall: 0xf4f2ec, slate: 0xc8c2b6, cowA: 0xf0ede6, cowB: 0xb8b2a8, carBody: [0xe8e4dc, 0xd8d4cc], car: 0xe8e4dc, post: 0xf0ede6, postBand: 0x9a968e, shirt: [0xe8e4dc], trousers: 0xb8b2a8, board: 0xc8c2b6, wood: 0xc8c2b6, poleA: 0xe8e4dc, poleB: 0xf4f2ec, mateA: 0xe8e4dc, mateB: 0xd8d4cc, mateC: 0xccc8c0 };
const WHITE_F = { cMeadow: 0xe8e6e0, cMeadow2: 0xdedcd4, cRape: 0xe4e2da, cWheat: 0xe0ddd4, cPlow: 0xd2cec4, cCorn: 0xdcd9d0, cForest: 0xcfccc2, cRock: 0xbfbab0, cSnow: 0xf4f4f0, cVerge: 0xe2e0d8 };

export const LOOKS = [
  mist({ id: 'ref', name: 'Nebelwald (Referenz)', aufwand: 'mittel', post: CLEAN,
    idea: 'Der Entwurf 07 aus der letzten Runde, unverändert, als Vergleich: weiche, leicht kantige Formen, gedämpfte Grüntöne, Dunst in der Tiefe, Licht durch den Nebel.',
    why: 'Die Welt zeigt sich erst beim Näherkommen. Das weckt Neugier auf das, was als Nächstes aus dem Nebel auftaucht.' }),
  mist({ id: 'facette', name: 'Facettiert', aufwand: 'gering', flat: true, treeGeo: TREES.facet, clean: true, post: CLEAN,
    idea: 'Alles aus klaren, flachen Facetten wie geschliffenes Glas: kristalline Baumkronen, kantige Tannen, auch das Gelände zeigt seine Flächen. Keine Texturen, nur Form und Licht.',
    why: 'Sehr aufgeräumt und modern, jede Facette fängt das Licht anders. Läuft auch auf schwächeren Rechnern flüssig.' }),
  mist({ id: 'weich', name: 'Weich und rund', aufwand: 'gering', treeGeo: TREES.round, clean: true, rough: 0.95, post: CLEAN, hemi: 1.0,
    idea: 'Runde, glatte Formen ohne Kanten: Kugelkronen, sanfte Kegeltannen, mattes Material wie Ton. Die Welt wirkt freundlich und weich, fast wie ein Spielzeug für Erwachsene.',
    why: 'Beruhigend und angenehm über Stunden. Die weichen Formen passen zu entspanntem Grundlagentraining.' }),
  mist({ id: 'tusche', name: 'Tuschelinien', aufwand: 'mittel', treeGeo: TREES.facet, clean: true, post: INK,
    idea: 'Wie ein illustriertes Reisebuch: ruhige, gedämpfte Farbflächen mit gezeichneten Konturen, die vorn kräftig sind und in der Ferne im Nebel blass werden.',
    why: 'Die Linien geben Halt im Dunst, die Welt bleibt gut lesbar. Ein eigener, gezeichneter Look, der sich klar von anderen Spielen abhebt.' }),
  mist({ id: 'kulissen', name: 'Kulissen', aufwand: 'mittel', treeGeo: TREES.lolli, clean: true, post: LAYERS,
    idea: 'Die Landschaft zerfällt nach hinten in flache, gestaffelte Ebenen wie Theaterkulissen: vorn dunkle Silhouetten, dahinter immer hellere, nebelige Schichten.',
    why: 'Sehr starke Tiefe mit wenig Mitteln. Jede neue Kulisse, die aus dem Dunst auftaucht, ist ein kleiner Auftritt.' }),
  mist({ id: 'gemalt', name: 'Gemalt', aufwand: 'mittel', treeGeo: TREES.round, clean: true, post: PAINT,
    idea: 'Mit breitem Pinsel gemalt: Farben verlaufen in Strichen, die einer Richtung folgen, Details lösen sich in Farbflächen auf, der Nebel wird zu weicher Lasur.',
    why: 'Wirkt wie ein bewegtes Landschaftsbild. Ruhig und edel, ideal für lange, gleichmäßige Fahrten.' }),
  mist({ id: 'mono', name: 'Grün-Monochrom', aufwand: 'gering', treeGeo: TREES.facet, clean: true, post: MONO,
    idea: 'Die ganze Welt in einer einzigen Farbfamilie von tiefem Waldgrün bis Nebelweiß. Form und Licht tragen alles, Farbe lenkt nicht ab.',
    why: 'Sehr wiedererkennbar und markentauglich. Die eigene Figur kann als einziger Farbtupfer herausstechen.' }),
  mist({ id: 'modell', name: 'Architekturmodell', aufwand: 'gering', clean: true, pal: WHITE_P, fields: WHITE_F, rough: 0.92, post: CLEAN, grade: { sat: 0.9 },
    idea: 'Die Welt als weißes Architekturmodell aus Karton und Gips: Häuser, Bäume, Kühe und Gelände in Weiß und Hellgrau, nur die eigene Figur trägt Farbe.',
    why: 'Edel und ruhig, alles Augenmerk liegt auf der eigenen Figur und dem Licht im Nebel.' }),
  mist({ id: 'voxel', name: 'Voxel-Terrassen', aufwand: 'mittel', treeGeo: TREES.voxel, terrace: 1.0, flat: true, clean: true, post: CLEAN,
    idea: 'Gelände in Stufen und Bäume aus Blöcken: eine Würfelwelt, die im Nebel trotzdem stimmungsvoll und nicht verspielt wirkt.',
    why: 'Klare, bauklotzartige Formen, die man sofort erkennt. Passt zu Sammelmechaniken, etwa freischaltbaren Bauwerken.' }),
  mist({ id: 'kohle', name: 'Kohlezeichnung', aufwand: 'mittel', treeGeo: TREES.round, clean: true, post: CHARCOAL,
    idea: 'Mit Zeichenkohle auf rauem Papier: tiefe, verwischte Schwärzen vorn, nach hinten nur noch zarte Schatten im Nebel, kräftige Konturen.',
    why: 'Sehr künstlerisch und eigen. Jede Etappe wirkt wie ein Blatt aus einem Skizzenbuch.' }),
  mist({ id: 'pastell', name: 'Pastellkreide', aufwand: 'mittel', treeGeo: TREES.lolli, clean: true, post: PASTEL,
    idea: 'Weiche Pastellkreide auf getöntem Papier: sichtbare Striche, die Papierkörnung scheint durch, Farben bleiben zart und neblig.',
    why: 'Warm und handgemacht. Die Struktur der Striche lebt beim Fahren ständig mit.' }),
  mist({ id: 'detail', name: 'Detailreich', aufwand: 'hoch', treeStep: 8, detail: 1.6, post: CLEAN, round: true,
    idea: 'Dieselbe Welt mit viel mehr Dichte: doppelt so viele Bäume, feine Feldstrukturen, Blumenkästen und Fensterläden, mehr Texturen an Häusern und Boden.',
    why: 'Für alle, die gern schauen: Es gibt ständig Kleinigkeiten zu entdecken. Braucht aber den stärksten Rechner.' }),
];
export { buildLook };

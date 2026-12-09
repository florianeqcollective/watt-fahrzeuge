// Fünf Grafik-Varianten der Schwanensee-Runde (Kevin, 08.12.2026: „bis morgen früh will ich 5 varianten und alle sehr detailliert und gut ausgearbeitet“).
// Strecke, Höhenprofil und Spielregeln sind in allen Varianten gleich; es ändern sich Licht, Farben, Pflanzen, Bauten und Effekte.
// Auswahl: URL-Parameter ?see=1..5, sonst gespeicherte Wahl (localStorage wf_see_variante), sonst Variante 1. Im Rennen schaltet Taste V weiter.
const KEY = 'wf_see_variante';

export const VARIANTS = [
  { id: 1, name: 'Bergsee im Sommer', short: 'Sommer', skyTop: 0x2f6fc4,
    blurb: 'Klarer Bergsee, Blumenwiesen, Fichtenwald und Almdorf, Felsgipfel im Sonnenlicht.',
    night: false, weather: 'clear', set: 'classic', landmark: 'castle',
    day: { bg: 0xc4daee, fog: 0xc0d6ea, near: 60, far: 900, hemi: 0.78, sky: 0xdceeff, ground: 0x4a6034, sunI: 1.45, sun: 0xfff0d4 },
    nightL: { bg: 0x0c1428, fog: 0x101a34, near: 50, far: 500, hemi: 0.55, sky: 0x8aa0ff, ground: 0x1a2420, sunI: 0.4, sun: 0xb9c8ff },
    water: { deep: 0x0f4f5c, shallow: 0x2f9a9a, sky: 0x6a9ad0, hor: 0xc4dcee, sun: 0xfff4dc, rough: 1.0 },
    grass: { base: 0x3f6a22, tip: 0x9ac44e, flowers: [0xffffff, 0xffd84a, 0xb98cff, 0xff6fa0], density: 1.0 },
    ground: { tint: [1, 1, 1], beach: [0.86, 0.82, 0.7] },
    leaf: { h: 0.25, s: 0.45, l: 0.42, spread: 0.06 }, spruce: 0x467a42, mountains: { col: 0xb4bfd0, haze: 0x5c6a80, snow: true },
    mist: 0.18, fx: [] },
  { id: 2, name: 'Goldener Herbst', short: 'Herbst', skyTop: 0x5a78b0,
    blurb: 'Tief stehende Abendsonne, rotes und goldenes Laub, Dunst über dem Wasser, lange Schatten.',
    night: false, weather: 'clear', set: 'classic', landmark: 'castle', golden: true,
    day: { bg: 0xf0dcc0, fog: 0xead6bc, near: 55, far: 750, hemi: 0.72, sky: 0xffe2c4, ground: 0x5a4028, sunI: 1.55, sun: 0xffb874 },
    nightL: { bg: 0x1a1024, fog: 0x24182c, near: 40, far: 420, hemi: 0.5, sky: 0xa08cff, ground: 0x2a1a14, sunI: 0.4, sun: 0xc0b0ff },
    water: { deep: 0x0a1c2c, shallow: 0x2a4a50, sky: 0x6a88b0, hor: 0xd8b090, sun: 0xffc070, rough: 0.7 },
    grass: { base: 0x6a6428, tip: 0xe0c060, flowers: [0xff9a3a, 0xd84a2a, 0xffd860], density: 0.8 },
    ground: { tint: [1.3, 1.1, 0.8], beach: [0.9, 0.78, 0.6] },
    leaf: { h: 0.06, s: 0.75, l: 0.5, spread: 0.07, autumn: true }, spruce: 0x4a6232, mountains: { col: 0xb8b8c2, haze: 0x5a5a6a, snow: true },
    mist: 0.3, fx: ['leaves'] },
  { id: 3, name: 'Solarpunk', short: 'Solarpunk', skyTop: 0x1f7ad8,
    blurb: 'Weiße Architektur mit Glas und Licht, Schwanenturm, schwebende Tretboote, üppiges Grün.',
    night: false, weather: 'clear', set: 'futur', landmark: 'tower',
    day: { bg: 0xc8e4f4, fog: 0xc4e0f0, near: 70, far: 1000, hemi: 0.82, sky: 0xe4f6ff, ground: 0x3a6a44, sunI: 1.4, sun: 0xffffff },
    nightL: { bg: 0x081428, fog: 0x0c1c38, near: 50, far: 520, hemi: 0.6, sky: 0x7ab0ff, ground: 0x10282a, sunI: 0.35, sun: 0xa8d8ff },
    water: { deep: 0x0a4a6a, shallow: 0x2ab0c0, sky: 0x5aa0e0, hor: 0xc8e4f4, sun: 0xffffff, rough: 0.8 },
    grass: { base: 0x2e7a32, tip: 0x8ad860, flowers: [0xffffff, 0x7ae0ff, 0xff9ad2], density: 1.0 },
    ground: { tint: [0.95, 1.05, 1.0], beach: [0.92, 0.92, 0.88] },
    leaf: { h: 0.3, s: 0.55, l: 0.42, spread: 0.05 }, spruce: 0x3e8256, mountains: { col: 0xc0cce0, haze: 0x6a7a98, snow: true },
    mist: 0.2, fx: ['glow'] },
  { id: 4, name: 'Mondnacht', short: 'Mondnacht', skyTop: 0x2f6fc4,
    blurb: 'Vollmond über dem See, leuchtende Seerosen und Glühwürmchen, Laternen und erleuchtetes Schloss.',
    night: true, weather: 'clear', set: 'classic', landmark: 'castle',
    day: { bg: 0xcfe0ee, fog: 0xc9dbe8, near: 60, far: 800, hemi: 1.0, sky: 0xeaf4ff, ground: 0x5a7040, sunI: 1.1, sun: 0xfff1d8 },
    nightL: { bg: 0x0a1630, fog: 0x13244a, near: 60, far: 700, hemi: 0.85, sky: 0x8aa8ff, ground: 0x18283a, sunI: 0.75, sun: 0xc8d8ff },
    water: { deep: 0x040c1c, shallow: 0x0c2240, sky: 0x3a5a9a, sun: 0xe8f0ff, rough: 0.6 },
    grass: { base: 0x1a3a2a, tip: 0x4a7a5a, flowers: [0x9ad8ff, 0xd0b0ff], density: 0.9 },
    ground: { tint: [0.9, 1.0, 1.15], beach: [0.7, 0.72, 0.8] },
    leaf: { h: 0.33, s: 0.35, l: 0.3, spread: 0.05 }, spruce: 0x2e5040, mountains: { col: 0x8a98c0, haze: 0x0a1428, snow: true },
    mist: 0.5, fx: ['fireflies', 'moon'] },
  { id: 5, name: 'Winterzauber', short: 'Winter', skyTop: 0x7f8cc4,
    blurb: 'Verschneite Ufer, Eis am Rand des Sees, Fichten unter Schnee, Birken, rosa Abendlicht und Schneefall.',
    night: false, weather: 'clear', set: 'classic', landmark: 'castle', winter: true,
    day: { bg: 0xdfe2ec, fog: 0xdcdfea, near: 50, far: 650, hemi: 0.8, sky: 0xf4f0f6, ground: 0x9aa4b8, sunI: 1.25, sun: 0xffe0cc },
    nightL: { bg: 0x101830, fog: 0x1a2440, near: 40, far: 420, hemi: 0.6, sky: 0x8aa0ff, ground: 0x2a3040, sunI: 0.4, sun: 0xb9c8ff },
    water: { deep: 0x12304a, shallow: 0x3a6a88, sky: 0x8aa0c8, hor: 0xc8d2e4, sun: 0xffe0d0, rough: 0.35 },
    grass: { base: 0x6a6a50, tip: 0xc8c4a8, flowers: [], density: 0.25 },
    ground: { snow: true, tint: [1, 1, 1], beach: [0.95, 0.95, 0.98] },
    leaf: { h: 0.12, s: 0.25, l: 0.55, spread: 0.04, bare: true }, spruce: 0x40604c, mountains: { col: 0xe4e8f2, haze: 0x9aa0c0, snow: true },
    mist: 0.3, fx: ['snow'] }
];

export function variantIndex() {
  try { const q = new URLSearchParams(location.search).get('see'); if (q && VARIANTS[+q - 1]) return +q - 1; } catch (e) { /* kein Browser */ }
  try { const v = +localStorage.getItem(KEY); if (VARIANTS[v - 1]) return v - 1; } catch (e) { /* kein Speicher */ }
  return 0;
}
export const currentVariant = () => VARIANTS[variantIndex()];
export function setVariant(id) { try { localStorage.setItem(KEY, String(id)); } catch (e) { /* kein Speicher */ } }
export function nextVariant() { const n = (variantIndex() + 1) % VARIANTS.length; setVariant(n + 1); return VARIANTS[n]; }

// Schwanensee-Varianten (Kevin, 08.12.2026: fünf ausgearbeitete Grafik-Varianten) und Vorgaben der Landschaft an Tageszeit und Wetter.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
const V = await import('../public/labor/party/see-varianten.js');
const U = await import('../public/labor/party/umwelt.js');

describe('Schwanensee-Varianten', () => {
  it('genau fünf Varianten mit fortlaufenden Nummern und eigenen Namen', () => {
    expect(V.VARIANTS.length).toBe(5);
    expect(V.VARIANTS.map(v => v.id)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(V.VARIANTS.map(v => v.name)).size).toBe(5);
  });
  it('jede Variante bringt Licht, Wasser, Gras, Laub und Berge mit', () => {
    for (const v of V.VARIANTS) {
      for (const k of ['day', 'nightL', 'water', 'grass', 'ground', 'leaf', 'mountains']) expect(v[k], v.name + ' ' + k).toBeTruthy();
      for (const k of ['bg', 'fog', 'near', 'far', 'hemi', 'sky', 'ground', 'sunI', 'sun']) expect(typeof v.day[k], v.name + ' day.' + k).toBe('number');
      expect(v.day.near).toBeLessThan(v.day.far);
      expect(['classic', 'futur']).toContain(v.set);
      expect(['castle', 'tower']).toContain(v.landmark);
    }
  });
  it('genau eine Nacht-, eine Winter- und eine futuristische Variante', () => {
    expect(V.VARIANTS.filter(v => v.night).length).toBe(1);
    expect(V.VARIANTS.filter(v => v.winter).length).toBe(1);
    expect(V.VARIANTS.filter(v => v.set === 'futur').length).toBe(1);
  });
  it('ohne Browser (kein location/localStorage) gilt Variante 1, Weiterschalten läuft im Kreis', () => {
    expect(V.variantIndex()).toBe(0);
    expect(V.currentVariant().id).toBe(1);
    expect(() => V.nextVariant()).not.toThrow();
  });
});

describe('Landschaft gibt Tageszeit und Wetter vor (umwelt.js)', () => {
  const mk = (extra) => {
    const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), camera = new THREE.PerspectiveCamera();
    const calls = [];
    const track = Object.assign({ def: { defaultNight: false }, theme(n) { calls.push(n); scene.fog = new THREE.Fog(n ? 0x101020 : 0xc0d0e0, 50, 500); hemi.intensity = n ? 0.5 : 1; } }, extra);
    return { u: U.createUmwelt({ scene, hemi, sun, camera, track, S: {} }), calls, scene };
  };
  it('feste Nacht der Landschaft bleibt Nacht, auch über lange Zeit', () => {
    const { u, calls } = mk({ fixedNight: true, weather: 'clear' });
    for (let i = 0; i < 200; i++) u.update(30);
    expect(u.state.f).toBe(1); expect(calls[calls.length - 1]).toBe(true); expect(u.state.w).toBe(0);
  });
  it('fester Tag mit tiefer Sonne (sunPhase) bleibt Tag', () => {
    const { u } = mk({ fixedNight: false, sunPhase: 0.05, weather: 'clear' });
    for (let i = 0; i < 200; i++) u.update(30);
    expect(u.state.f).toBe(0); expect(u.state.t).toBeCloseTo(0.05, 6);
  });
  it('ohne Vorgabe wandert die Tageszeit wie bisher', () => {
    const { u } = mk({});
    const t0 = (u.update(1), u.state.t); u.update(600);
    expect(u.state.t).not.toBeCloseTo(t0, 4);
  });
});

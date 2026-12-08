import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
const { toLinear, toSRGB, LOOK } = await import('../public/labor/party/look.js');
const T = globalThis.THREE;

describe('Farbpipeline (Stage 0.30.0)', () => {
  it('sRGB und linear sind Umkehrungen voneinander', () => { [0, 0.02, 0.2, 0.5, 0.9, 1].forEach(x => expect(toSRGB(toLinear(x))).toBeCloseTo(x, 6)); });
  it('Hex-Farben werden nach linear umgerechnet und kommen als gleiche Hex-Zahl zurück', () => {
    const c = new T.Color(0x808080); expect(c.r).toBeCloseTo(toLinear(0x80 / 255), 6); expect(c.r).toBeLessThan(0.25); expect(c.getHex()).toBe(0x808080);
    expect(new T.Color(0xff2e9a).getHex()).toBe(0xff2e9a); expect(new T.Color(0xffffff).r).toBe(1);
  });
  it('HSL-Rundreise bleibt stabil (Dämpfen, Aufhellen)', () => {
    const c = new T.Color(0x3a7dd8), h = {}; c.getHSL(h); const d = new T.Color().setHSL(h.h, h.s, h.l);
    expect(Math.abs(d.getHex() - c.getHex())).toBeLessThan(0x020202); const e = new T.Color(0x3a7dd8).offsetHSL(0, 0, 0); expect(e.getHex()).toBe(0x3a7dd8);
  });
  it('setRGB gilt als sRGB, Weiß und Schwarz bleiben unverändert', () => {
    const c = new T.Color().setRGB(0.5, 0.5, 0.5); expect(c.r).toBeCloseTo(toLinear(0.5), 6); expect(new T.Color().setRGB(0, 0, 0).r).toBe(0); expect(new T.Color().setRGB(1, 1, 1).g).toBe(1);
  });
  it('Zeichenflächen-Texturen sind sRGB und Renderer bekommen Filmkurve', () => {
    const t = new T.CanvasTexture({}); expect(t.encoding).toBe(T.sRGBEncoding); expect(LOOK.exposure).toBeGreaterThan(0.5);
  });
  it('mehrfaches Laden patcht nicht doppelt', async () => { await import('../public/labor/party/look.js?zweimal'); expect(new T.Color(0x808080).getHex()).toBe(0x808080); });
});

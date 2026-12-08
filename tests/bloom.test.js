import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
const B = await import('../public/labor/party/bloom.js');

describe('Bloom (Stage 0.36.0)', () => {
  it('Stufen sind 1/4 und 1/8 der Bildgröße und nie null', () => {
    expect(B.levels(1600, 800)).toEqual([[400, 200], [200, 100]]); expect(B.levels(2, 2)).toEqual([[1, 1], [1, 1]]);
  });
  it('fällt ohne Gleitkomma-Ziele auf normales Zeichnen zurück', () => {
    const calls = []; const r = { capabilities: { isWebGL2: false }, getDrawingBufferSize: v => v.set(100, 100), setRenderTarget: t => { if (t) throw new Error('keine Ziele'); }, render: (...a) => calls.push(a), };
    const b = B.createBloom(r); b.render({}, {}); expect(b.ok).toBe(false); expect(calls.length).toBeGreaterThan(0);
  });
});

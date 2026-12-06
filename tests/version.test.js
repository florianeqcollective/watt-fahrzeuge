import { describe, it, expect } from 'vitest';
import { VERSION } from '../public/labor/party/version.js';

describe('Versionsnummer der Stage', () => {
  it('hat die Form Major.Minor.Fix', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('bleibt unter Major 1, solange Flo Major nicht angefordert hat', () => {
    expect(Number(VERSION.split('.')[0])).toBe(0);
  });
});

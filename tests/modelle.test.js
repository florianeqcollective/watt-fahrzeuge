import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Prüft das Blender-Modell des Wattbuggys, ohne es zu laden: Knoten, Materialnamen und Größe (Schnittstelle zum Spiel, tools/blender/).
function glb(pfad) {
  const d = readFileSync(new URL(pfad, import.meta.url)); const n = d.readUInt32LE(12);
  return JSON.parse(d.subarray(20, 20 + n).toString('utf8'));
}
describe('Wattbuggy-Modell', () => {
  const j = glb('../public/labor/party/models/wattbuggy.glb');
  const names = j.nodes.map(n => n.name);
  it('hat die Knoten, die das Spiel sucht', () => {
    for (const n of ['karosse', 'rad', 'torso_a', 'torso_b', 'torso_c', 'torso_d', 'kopf_a', 'kopf_d']) expect(names).toContain(n);
  });
  it('hat Spielerfarbe und Leuchten über Materialnamen', () => {
    const m = j.materials.map(x => x.name);
    expect(m.some(x => /^akzent/.test(x))).toBe(true);
    expect(m.some(x => /^licht/.test(x))).toBe(true);
  });
  it('bleibt unter dem Größenrahmen (8 MB) und hat Texturen', () => {
    expect(readFileSync(new URL('../public/labor/party/models/wattbuggy.glb', import.meta.url)).length).toBeLessThan(8 * 1024 * 1024);
    expect((j.images || []).length).toBeGreaterThan(5);
  });
  it('Federbeine fehlen im Modell, sie zeichnet das Spiel beweglich', () => {
    expect(names.some(n => /^(daempfer|feder|achsarm)/.test(n))).toBe(false);
  });
});

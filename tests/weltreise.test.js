import { describe, it, expect } from 'vitest';
import { STAGES, PLACES } from '../public/labor/weltreise/world.js';
import { ROUTE } from '../public/labor/weltreise/route-rosenheim-salzburg.js';
import { POIS, TOWNS } from '../public/labor/weltreise/etappe-01.js';
import { worldProgress, rideKm, stageStarts, fmtPct, steadySpeed, speedStep, dueInfo, nextInfo, loadSave, writeSave, freshSave, SAVE_KEY, EQUATOR_KM } from '../public/labor/weltreise/progress.js';

describe('Weltroute', () => {
  it('beginnt und endet in Rosenheim, jede Etappe schließt an die vorige an', () => {
    expect(STAGES[0].from).toBe('rosenheim');
    expect(STAGES[STAGES.length - 1].to).toBe('rosenheim');
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i].from).toBe(STAGES[i - 1].to);
  });
  it('kennt alle Orte und zählt nur gefahrene Abschnitte', () => {
    STAGES.forEach(s => { expect(PLACES[s.from]).toBeTruthy(); expect(PLACES[s.to]).toBeTruthy(); if (s.mode !== 'ride') expect(s.km).toBe(0); });
  });
  it('ist ungefähr so lang wie der Äquator (90 bis 110 %)', () => {
    const r = rideKm(STAGES) / EQUATOR_KM;
    expect(r).toBeGreaterThan(0.9); expect(r).toBeLessThan(1.1);
  });
  it('Etappe 1 passt zur vermessenen Route', () => {
    expect(Math.abs(STAGES[0].km - ROUTE.length / 1000)).toBeLessThan(1);
    expect(stageStarts(STAGES)[1]).toBe(STAGES[0].km);
  });
});

describe('Fortschritt der Weltumrundung', () => {
  it('ist am Anfang 0 und nach der ganzen Route 100 %', () => {
    expect(worldProgress(STAGES, [], 0, 0).pct).toBe(0);
    const all = STAGES.map(s => s.i);
    expect(worldProgress(STAGES, all, null, 0).pct).toBeCloseTo(100, 6);
  });
  it('zählt den Stand in der aktuellen Etappe mit, aber nie mehr als die Etappe lang ist', () => {
    const half = worldProgress(STAGES, [], 0, 48.5);
    expect(half.km).toBeCloseTo(48.5, 6);
    expect(worldProgress(STAGES, [], 0, 500).km).toBe(STAGES[0].km);
  });
  it('zählt eine wiederholte Etappe nicht doppelt', () => {
    expect(worldProgress(STAGES, [0], 0, 50).km).toBe(STAGES[0].km);
  });
  it('zeigt kleine Prozentwerte mit drei Nachkommastellen', () => {
    expect(fmtPct(0.2353)).toBe('0,235 %');
    expect(fmtPct(12.34)).toBe('12,3 %');
  });
});

describe('Fahrphysik', () => {
  it('liefert realistische Geschwindigkeiten für 85 kg', () => {
    const flat = steadySpeed(180, 0) * 3.6, climb = steadySpeed(180, 0.06) * 3.6, down = steadySpeed(180, -0.04) * 3.6;
    expect(flat).toBeGreaterThan(27); expect(flat).toBeLessThan(35);
    expect(climb).toBeGreaterThan(8); expect(climb).toBeLessThan(15);
    expect(down).toBeGreaterThan(flat);
  });
  it('wird ohne Leistung langsamer und nie negativ', () => {
    let v = 8; for (let i = 0; i < 2000; i++) v = speedStep(v, 0, 0.05, 0.05);
    expect(v).toBe(0);
  });
});

describe('Info-Tafeln und Ortstafeln', () => {
  it('sind nach Kilometer sortiert, eindeutig und liegen auf der Etappe', () => {
    const ids = new Set(POIS.map(p => p.id)); expect(ids.size).toBe(POIS.length);
    for (let i = 1; i < POIS.length; i++) expect(POIS[i].km).toBeGreaterThan(POIS[i - 1].km);
    POIS.forEach(p => { expect(p.km).toBeLessThan(ROUTE.length / 1000); expect(p.text.length).toBeGreaterThan(30); });
    TOWNS.forEach(t => { expect(t.b).toBeGreaterThan(t.a); expect(t.county).toBeTruthy(); });
  });
  it('zeigt jede Tafel genau einmal', () => {
    const seen = []; let p;
    while ((p = dueInfo(POIS, 30, seen))) seen.push(p.id);
    expect(seen.length).toBe(POIS.filter(q => q.km <= 30).length);
    expect(nextInfo(POIS, 30).km).toBeGreaterThan(30);
  });
});

describe('Speicherstand', () => {
  it('überlebt Speichern und Laden und fällt bei Unsinn auf den Anfang zurück', () => {
    const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
    const s = freshSave(); s.km = 42.1; s.done = [0]; writeSave(s, mem);
    expect(loadSave(mem).km).toBe(42.1); expect(loadSave(mem).done).toEqual([0]);
    mem.d[SAVE_KEY] = '{kaputt'; expect(loadSave(mem).km).toBe(0);
  });
  it('liegt unter dem Präfix wf_ (Export und Löschen in der Konfiguration) und übernimmt den alten Schlüssel', () => {
    expect(SAVE_KEY.startsWith('wf_')).toBe(true);
    const mem = { d: { 'whatzzzup-weltreise-v1': JSON.stringify({ km: 12.5 }) }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
    expect(loadSave(mem).km).toBe(12.5); expect(mem.d[SAVE_KEY]).toBeTruthy(); expect(mem.d['whatzzzup-weltreise-v1']).toBeUndefined();
  });
});

describe('Deutschlandreise', async () => {
  const { DE_STAGES, DE_LINE } = await import('../public/labor/weltreise/de/index.js');
  it('hat Etappen von etwa 40 km, die lückenlos aneinander anschließen', () => {
    expect(DE_STAGES.length).toBeGreaterThan(20);
    DE_STAGES.forEach((s, i) => { expect(s.km).toBeGreaterThan(19); expect(s.km).toBeLessThan(61); if (i) expect(s.from).toBe(DE_STAGES[i - 1].to); });
    expect(DE_STAGES[0].from).toBe('Flensburg');
    expect(DE_STAGES[DE_STAGES.length - 1].to).toMatch(/Füssen/);
    expect(DE_LINE.length).toBeGreaterThan(100);
  });
  it('jede Etappendatei passt zur Liste und hat Start- und Zielbereich', async () => {
    for (const [i, s] of DE_STAGES.entries()) {
      const m = await import(`../public/labor/weltreise/de/etappe-${String(i + 1).padStart(2, '0')}.js`);
      expect(m.STAGE.nr).toBe(i + 1); expect(Math.abs(m.ROUTE.length / 1000 - s.km)).toBeLessThan(0.2);
      expect(m.ROUTE.lon.length).toBe(m.ROUTE.lat.length); expect(m.ROUTE.ele.length).toBe(m.ROUTE.lon.length);
      for (let k = 1; k < m.POIS.length; k++) expect(m.POIS[k].km).toBeGreaterThan(m.POIS[k - 1].km);
      m.TOWNS.forEach(t => { expect(t.b).toBeGreaterThanOrEqual(t.a); expect(t.name).toBeTruthy(); });
    }
  });
  it('zählt den Fortschritt der Deutschlandreise wie bei der Weltreise', () => {
    const total = rideKm(DE_STAGES); expect(total).toBeGreaterThan(1000); expect(total).toBeLessThan(1300);
    expect(worldProgress(DE_STAGES, [0, 1], 2, 20).km).toBeCloseTo(DE_STAGES[0].km + DE_STAGES[1].km + 20, 6);
  });
});

import { describe, it, expect } from 'vitest';
import { getAccount, signIn, canSignIn } from '../public/labor/party/account/account.js';
import { exportAll, deleteAll, listKeys } from '../public/labor/party/account/store.js';
import { recordRace, loadHistory, load, zonesFromRatios, KEEP_DAYS, DAY } from '../public/labor/party/account/history.js';
import { challengeWeights, pickKind, bandShares, TARGET, BANDS } from '../public/labor/party/account/plan.js';

const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const NOW = Date.UTC(2026, 11, 7, 12);
const entry = (daysAgo, zones) => ({ t: NOW - daysAgo * DAY, kind: 'beendet', zones });

describe('Gast-Konto', () => {
  it('legt einmal eine Kennung an und behält sie', () => { const s = mem(); const a = getAccount(s), b = getAccount(s); expect(a.id).toBe(b.id); expect(a.kind).toBe('gast'); });
  it('Anmeldung ist im Closed-Betrieb nicht verfügbar', async () => { expect(canSignIn()).toBe(false); expect((await signIn('google')).ok).toBe(false); });
});

describe('Export und Löschen (DSGVO)', () => {
  it('exportiert nur eigene Daten und löscht sie vollständig', () => {
    const s = mem(); getAccount(s); s.setItem('wf_upload', '1'); s.setItem('watt-fahrzeuge-party-v1', JSON.stringify({ name: 'X' })); s.setItem('fremd', 'bleibt');
    expect(listKeys(s)).toEqual(['watt-fahrzeuge-party-v1', 'wf_account', 'wf_upload']);
    const ex = exportAll(s, new Date(NOW)); expect(ex.data.wf_account.kind).toBe('gast'); expect(ex.data.fremd).toBeUndefined();
    expect(deleteAll(s)).toBe(3); expect(listKeys(s)).toEqual([]); expect(s.getItem('fremd')).toBe('bleibt');
  });
});

describe('Verlauf', () => {
  it('speichert nur Zonensekunden und verwirft Zu-Kurzes und Altes', () => {
    const s = mem();
    expect(recordRace(s, { t: NOW, zones: [10, 0, 0, 0, 0, 0, 0] }, NOW)).toBeNull();
    recordRace(s, entry(1, [600, 300, 0, 0, 0, 0, 0]), NOW); recordRace(s, entry(KEEP_DAYS + 5, [600, 0, 0, 0, 0, 0, 0]), NOW);
    const h = loadHistory(s); expect(h).toHaveLength(1); expect(Object.keys(h[0]).sort()).toEqual(['kind', 't', 'zones']);
  });
  it('rechnet Last der letzten Tage', () => {
    const l = load([entry(1, [60, 0, 0, 0, 0, 0, 0]), entry(10, [999, 0, 0, 0, 0, 0, 0])], NOW, 7); expect(l.total).toBe(60); expect(l.share[0]).toBe(1);
  });
  it('zählt Zonen aus Anteilen der FTP', () => { expect(zonesFromRatios([0.4, 0.6, 1.0, 1.6])).toEqual([1, 1, 0, 1, 0, 0, 1]); });
});

describe('Wochenlast und Challenge-Auswahl', () => {
  const sum = w => BANDS.reduce((a, b) => a + w[b], 0);
  it('ohne Verlauf überwiegen ruhige Challenges', () => { const w = challengeWeights([], NOW); expect(sum(w)).toBeCloseTo(1); expect(w.steady).toBeGreaterThan(w.tempo + w.hard); });
  it('wer zuletzt viel Hartes gefahren ist, bekommt nichts Hartes', () => {
    const w = challengeWeights([entry(0.2, [600, 0, 0, 0, 0, 300, 0])], NOW); expect(w.hard).toBe(0); expect(sum(w)).toBeCloseTo(1);
  });
  it('Verlauf mit zu wenig Ruhigem erhöht das ruhige Gewicht', () => {
    const hist = [entry(3, [0, 0, 1200, 1200, 600, 0, 0])]; const w = challengeWeights(hist, NOW), base = challengeWeights([], NOW);
    expect(w.steady).toBeGreaterThan(base.steady);
  });
  it('Auswahl folgt den Gewichten und das Ziel summiert zu 1', () => {
    expect(pickKind({ steady: 0.5, tempo: 0.3, hard: 0.2 }, () => 0.1)).toBe('steady'); expect(pickKind({ steady: 0.5, tempo: 0.3, hard: 0.2 }, () => 0.95)).toBe('hard');
    expect(TARGET.steady + TARGET.tempo + TARGET.hard).toBeCloseTo(1); expect(bandShares([1, 0, 0, 0, 0, 0, 0]).steady).toBe(1);
  });
});

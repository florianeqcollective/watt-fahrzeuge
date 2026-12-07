// Verlauf der gefahrenen Rennen, nur lokal. Gespeichert werden Datum, Dauer und Sekunden je Zone, keine Wattwerte, kein Name.
// Datensparsamkeit: Einträge älter als KEEP_DAYS werden beim Speichern verworfen, höchstens MAX_ENTRIES.
import { zoneOf } from '../config.js';
const KEY = 'wf_history';
export const KEEP_DAYS = 90, MAX_ENTRIES = 300, DAY = 86400000;

export function loadHistory(storage) { try { const a = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
export function pruneHistory(list, now) { const lim = now - KEEP_DAYS * DAY; return list.filter(e => e && e.t >= lim).slice(-MAX_ENTRIES); }

// Aus Messproben (jede Sekunde ein Anteil der FTP) die Sekunden je Zone Z1..Z7 zählen
export function zonesFromRatios(ratios) { const z = [0, 0, 0, 0, 0, 0, 0]; ratios.forEach(r => { z[zoneOf(r) - 1]++; }); return z; }

export function recordRace(storage, entry, now = Date.now()) {
  const e = { t: entry.t != null ? entry.t : now, kind: entry.kind || 'beendet', zones: (entry.zones || []).slice(0, 7).map(x => Math.max(0, Math.round(+x || 0))) };
  while (e.zones.length < 7) e.zones.push(0);
  if (e.zones.reduce((a, b) => a + b, 0) < 30) return null;   // zu kurz, zählt nicht
  const list = pruneHistory(loadHistory(storage).concat(e), now);
  try { storage.setItem(KEY, JSON.stringify(list)); } catch (err) { /* privater Modus */ }
  return e;
}

// Last der letzten `days` Tage: Sekunden je Zone, Summe und Anteile
export function load(history, now, days = 7) {
  const lim = now - days * DAY, sec = [0, 0, 0, 0, 0, 0, 0];
  history.forEach(e => { if (e.t >= lim) e.zones.forEach((s, i) => { sec[i] += s; }); });
  const total = sec.reduce((a, b) => a + b, 0);
  return { sec, total, share: sec.map(s => total ? s / total : 0) };
}

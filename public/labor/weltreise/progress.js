// Weltreise: reine Logik ohne Browser (Fortschritt, Physik, Speicherstand). Getestet in tests/weltreise.test.js.

export const EQUATOR_KM = 40075;

// Gefahrene Kilometer der ganzen Route (Fähren und Flüge zählen nicht)
export const rideKm = stages => stages.reduce((s, st) => s + (st.mode === 'ride' ? st.km : 0), 0);

// Kilometerstand am Beginn jeder Etappe (nur gefahrene Abschnitte zählen)
export function stageStarts(stages) { let s = 0; return stages.map(st => { const a = s; if (st.mode === 'ride') s += st.km; return a; }); }

// Fortschritt der Weltumrundung: abgeschlossene Etappen plus Stand in der aktuellen Etappe.
// done: Liste der Indizes abgeschlossener Etappen; cur: aktuelle Etappe; km: Reise-km in cur.
export function worldProgress(stages, done, cur, km) {
  const total = rideKm(stages);
  let d = 0; const set = new Set(done);
  stages.forEach((st, i) => { if (st.mode === 'ride' && set.has(i)) d += st.km; });
  if (cur != null && !set.has(cur) && stages[cur] && stages[cur].mode === 'ride') d += Math.min(Math.max(km || 0, 0), stages[cur].km);
  return { km: d, total, pct: total ? d / total * 100 : 0, equator: d / EQUATOR_KM * 100 };
}

// Prozent schön, aber ehrlich: kleine Werte mit mehr Nachkommastellen, damit sich schon 1 km bewegt
export function fmtPct(p) { const d = p < 1 ? 3 : p < 10 ? 2 : 1; return p.toFixed(d).replace('.', ',') + ' %'; }
export const fmtKm = (km, d) => km.toLocaleString('de-DE', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }) + ' km';

// Geschwindigkeit eines Rads mit Fahrer (realistisch, Straße): Masse m (kg), Steigung g (Anteil, 0.05 = 5 %), Leistung P (W).
// m dv/dt = P/v - Rollwiderstand - Hangabtrieb - Luftwiderstand (Fahrtwind plus Gegenwind o.wind). Gibt die neue Geschwindigkeit in m/s zurück.
export function speedStep(v, P, g, dt, o) {
  o = o || {}; const m = o.mass || 85, crr = o.crr || 0.005, cda = o.cda || 0.32, rho = 1.2, G = 9.81, va = v + (o.wind || 0); // wind > 0: Gegenwind in m/s
  const th = Math.atan(g), vv = Math.max(v, 1);
  const F = P / vv - crr * m * G * Math.cos(th) - m * G * Math.sin(th) - 0.5 * rho * cda * va * Math.abs(va);
  return Math.max(0, v + F / m * dt);
}
// Tempo, das zur Leistung passt: Gleichgewicht aus Leistung, Rollwiderstand, Steigung und Luft (Halbierungssuche, schnell genug für jedes Bild)
export function targetSpeed(P, g, o) {
  o = o || {}; const m = o.mass || 85, crr = o.crr || 0.005, cda = o.cda || 0.32, rho = 1.2, G = 9.81, w = o.wind || 0, th = Math.atan(g);
  const F = v => Math.max(P, 0) / Math.max(v, 0.3) - crr * m * G * Math.cos(th) - m * G * Math.sin(th) - 0.5 * rho * cda * (v + w) * Math.abs(v + w);
  let lo = 0, hi = 40; if (F(0.05) <= 0) return 0;
  for (let i = 0; i < 32; i++) { const mid = (lo + hi) / 2; if (F(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
// Anzeige-Tempo folgt dem passenden Tempo zügig (etwa 2 s), damit Watt und km/h immer zusammenpassen
export function followSpeed(v, P, g, dt, o) { const t = targetSpeed(P, g, o), tau = t > v ? 2.2 : 1.6; return v + (t - v) * Math.min(1, dt / tau); }
// Gleichgewichtstempo bei konstanter Leistung (für Tests und Vorschau)
export function steadySpeed(P, g, o) { let v = 5; for (let i = 0; i < 4000; i++) v = speedStep(v, P, g, 0.05, o); return v; }

// Info-Tafeln: die nächste noch nicht gezeigte Tafel, deren Kilometer erreicht ist
export function dueInfo(pois, km, seen) { return pois.find(p => km >= p.km && !seen.includes(p.id)) || null; }
export function nextInfo(pois, km) { return pois.find(p => p.km > km) || null; }

// Speicherstand im Browser
// Schlüssel mit Präfix wf_, damit „Meine Daten exportieren/löschen“ in der Konfiguration ihn erfasst (account/store.js). Früherer Schlüssel wird übernommen.
export const SAVE_KEY = 'wf_weltreise_v1'; const OLD_KEY = 'whatzzzup-weltreise-v1';
// Jede Reise hat ihren eigenen Speicherstand (Weltreise: wf_weltreise_v1, Deutschlandreise: wf_deutschland_v1)
let KEY_NOW = SAVE_KEY; export function useSaveKey(k) { KEY_NOW = k || SAVE_KEY; }
export const freshSave = () => ({ cur: 0, km: 0, done: [], seen: [], rideSec: 0, z2Sec: 0, scale: 4 });
export function loadSave(store, key) { try { const st = store || localStorage, K = key || KEY_NOW; let raw = st.getItem(K); if (raw == null && K === SAVE_KEY && st.getItem(OLD_KEY) != null) { raw = st.getItem(OLD_KEY); st.setItem(K, raw); st.removeItem(OLD_KEY); } const o = JSON.parse(raw || 'null'); return o ? Object.assign(freshSave(), o) : freshSave(); } catch (e) { return freshSave(); } }
export function writeSave(s, store, key) { try { (store || localStorage).setItem(key || KEY_NOW, JSON.stringify(s)); } catch (e) { /* privat oder voll */ } }

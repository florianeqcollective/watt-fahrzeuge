// "Langsam und stetig"-Aufgaben (Idee Flo, 07.12.2026, Issue #21): ruhige Aufgaben im Bereich Z1 bis Z3, damit sich Spielende nicht
// gleich in der ersten Challenge verausgaben. Sie werden vom Zielmodell (account/plan.js) in der Auswahl häufiger angeboten als harte.
// Alles ist relativ zur FTP (fair für jede FTP). ALLE Bänder, Zeiten und Strecken sind Vorschläge von Claude, fachlich NICHT geprüft (ADR-0008).
// Reine Spiellogik, kein Browser nötig (Tests: tests/steady.test.js).

// Hook: Gewichte der Auswahl (steady/tempo/hard). Die Oberfläche setzt hier den Verlauf ein; ohne Verlauf gilt die Grundverteilung.
export const hooks = { weights: () => ({ steady: 0.6, tempo: 0.28, hard: 0.12 }) };

const inB = (x, a, b) => x >= a && x <= b;
const pc = x => Math.round(x * 100);
// ctx: { o: Ausgabe des Fahrer-Gehirns {r, cad, watts}, v, dt, others: [{ds, r}] (andere Fahrer, ds = Abstand in m, r = Anteil FTP), t: Rennzeit }
// Jede Aufgabe: band, when(ctx) = darf angeboten werden, init(g, rnd) = Startwerte, step(g, ctx) = { ok, gain, loss }, hint(g, p) = Text im Schild
export const STEADY_GOALS = {
  water: { id: 'water', name: 'Wassertransport', ico: '💧', band: 'steady', minP: 0, win: 75, need: 40, reward: 'Gelassenheit', text: 'Wasserschüssel ruhig halten', lossRate: 1.0,
    init: g => { g.lo = 0.60; g.hi = 0.70; }, step: (g, c) => ({ ok: inB(c.o.r, g.lo, g.hi), gain: c.dt }), hint: g => `Halte ${pc(g.lo)}–${pc(g.hi)} % FTP, sonst schwappt es (jetzt ${pc(g.now || 0)} %)` },
  takt: { id: 'takt', name: 'Takt', ico: '🥁', band: 'steady', minP: 0, win: 70, need: 40, reward: 'Sog', text: 'Rhythmus halten', lossRate: 0.5,
    init: g => { g.cadT = 90; g.band = 5; }, step: (g, c) => ({ ok: Math.abs(c.o.cad - g.cadT) <= g.band && c.o.r < 0.78 && c.v > 3, gain: c.dt }), hint: g => `Kadenz ${g.cadT - g.band}–${g.cadT + g.band} rpm bei leichter Last (unter 78 % FTP)` },
  schleicher: { id: 'schleicher', name: 'Schleicher', ico: '🤫', band: 'steady', minP: 0, win: 70, need: 35, reward: 'Gelassenheit', text: 'Gleichmäßig und leise', lossRate: 0.7,
    init: g => { g.ema = null; g.dev = 0; }, step: (g, c) => { const r = c.o.r; if (g.ema == null) g.ema = r; g.dev += (Math.abs(r - g.ema) - g.dev) * Math.min(1, c.dt * 1.5); g.ema += (r - g.ema) * Math.min(1, c.dt * 0.6); return { ok: g.dev < 0.04 && inB(r, 0.4, 0.8), gain: c.dt }; }, hint: g => `Leistung gleichmäßig halten (Schwankung ${pc(g.dev)} %, höchstens 4 %), zwischen 40 und 80 % FTP` },
  gleitflug: { id: 'gleitflug', name: 'Gleitflug', ico: '🪂', band: 'steady', minP: 0, win: 60, need: 30, reward: 'Gelassenheit', text: 'Enges Band halten', lossRate: 1.0,
    init: (g, rnd) => { g.tgt = Math.round(rnd(0.58, 0.72) * 100) / 100; g.w = 0.035; }, step: (g, c) => ({ ok: Math.abs(c.o.r - g.tgt) <= g.w, gain: c.dt }), hint: g => `Bleibe bei ${pc(g.tgt)} % FTP (±${(g.w * 100).toFixed(1).replace('.', ',')}), jetzt ${pc(g.now || 0)} %` },
  wartung: { id: 'wartung', name: 'Warmfahren', ico: '🔧', band: 'steady', minP: 0, win: 100, need: 60, reward: 'Gelassenheit', text: 'Motor warm fahren', lossRate: 0.3,
    when: c => c.t < 180, step: (g, c) => ({ ok: c.o.r <= 0.62 && c.o.cad >= 60, gain: c.dt }), hint: () => 'Locker drehen: unter 62 % FTP bei mindestens 60 rpm (nur zu Rennbeginn)' },
  wachsen: { id: 'wachsen', name: 'Garten', ico: '🌱', band: 'steady', minP: 0, win: 110, need: 60, reward: 'Gelassenheit', text: 'Der Garten wächst', lossRate: 0,
    step: (g, c) => ({ ok: inB(c.o.r, 0.55, 0.75), gain: c.dt }), hint: g => `Zone 2 (55–75 % FTP) lässt den Garten wachsen, Pausen schaden nicht (jetzt ${pc(g.now || 0)} %)` },
  erkundung: { id: 'erkundung', name: 'Erkundung', ico: '🧭', band: 'steady', minP: 0, win: 120, need: 700, unit: 'm', reward: 'Gelassenheit', text: 'Ruhig erkunden', lossRate: 0,
    step: (g, c) => ({ ok: c.o.r < 0.85 && c.v > 3, gain: c.v * c.dt }), hint: () => 'Fahre 700 m ruhig (unter 85 % FTP), schnelles Fahren pausiert die Erkundung' },
  konvoi: { id: 'konvoi', name: 'Konvoi', ico: '🚐', band: 'steady', minP: 0, win: 80, need: 40, reward: 'Sog', text: 'Zusammenbleiben', lossRate: 0.5,
    when: c => c.others.length >= 2, step: (g, c) => ({ ok: c.others.some(q => Math.abs(q.ds) < 30) && c.o.r < 0.9, gain: c.dt }), hint: () => 'Bleibe höchstens 30 m neben einem anderen Fahrer und unter 90 % FTP' },
  puls: { id: 'puls', name: 'Gruppenpuls', ico: '💓', band: 'steady', minP: 0, win: 80, need: 40, reward: 'Gelassenheit', text: 'Im Gleichschritt', lossRate: 0.5,
    when: c => c.others.filter(q => q.r != null).length >= 2, step: (g, c) => { const gr = c.others.filter(q => q.r != null); if (!gr.length) return { ok: false, gain: 0 }; const m = gr.reduce((a, q) => a + q.r, 0) / gr.length; g.mean = m; return { ok: Math.abs(c.o.r - m) <= 0.07 && c.o.r < 0.9, gain: c.dt }; }, hint: g => `Bleibe im Gleichschritt mit der Gruppe (Mittel ${pc(g.mean || 0)} %, ±7 %)` }
};

// Ein Schritt einer ruhigen Aufgabe; liefert true bei Erfolg. g.now = aktueller Anteil (für die Anzeige)
export function stepSteady(g, ctx) {
  const def = STEADY_GOALS[g.kind]; g.left -= ctx.dt; g.now = ctx.o.r;
  const s = def.step(g, ctx); g.ok = s.ok;
  if (s.ok) g.prog += s.gain; else g.prog = Math.max(0, g.prog - ctx.dt * (def.lossRate || 0));
  return g.prog >= g.need;
}
export const startSteady = (g, rnd) => { const def = STEADY_GOALS[g.kind]; g.need = def.need; if (def.init) def.init(g, rnd); g.prog = 0; };

// Welche ruhigen Aufgaben dürfen jetzt angeboten werden (höchstens max, zufällig, ohne die zuletzt gemachte)
export function steadyOffers(ctx, rng, max = 3, skip = null) {
  const all = Object.values(STEADY_GOALS).filter(d => d.id !== skip && (!d.when || d.when(ctx)));
  const pool = all.length ? all : Object.values(STEADY_GOALS).filter(d => !d.when);
  const out = []; const a = pool.slice(); while (out.length < max && a.length) out.push(a.splice(Math.floor(rng() * a.length), 1)[0].id);
  return out;
}

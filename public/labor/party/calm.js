// Ruhige Höhepunkte (Grand Prix der Sonntagsfahrt, Kevin 08.12.2026: „den höhepunkt in diesem grandprix aber so machen, dass man irgendwas ruhiges machen soll. keinen sprint bitte“).
// Auf einem markierten Streckenstück sammelt man Zeit im ruhigen Bereich; sobald genug gesammelt ist, gibt es sofort Rückenwind.
// Leichter seit Stage 0.22.1 (Kevin, 08.12.2026: „größere range anbieten bitte und weniger lange sammeln“): breitere Bereiche, 10 s statt 70 % der Zone.
// Vier Arten, damit jede Strecke ihren eigenen Moment hat: gleichmäßig fahren (Seeufer), gleichmäßig treten (Tulpen), ruhig klettern (Weinberg),
// ganz locker rollen (Märchenwald). Leistung immer relativ zur FTP, Kadenz relativ zur eigenen Wunschkadenz (fair für alle).
// Reine Rechnung ohne Darstellung, Tests in tests/calm.test.js. Alle Zahlen sind Vorschläge von Claude, nicht ausbalanciert.
export const CALM = {
  needS: 10,    // so viele Sekunden im Bereich reichen (müssen nicht am Stück sein); vorher 70 % der ganzen Zone
  smoothS: 1.5, // Leistung und Kadenz geglättet, einzelne Spitzen zählen nicht
  tailS: 25,    // so lange hält der Rückenwind
  tailK: 0.08   // Tempo bei gleicher Leistung: +8 % (ein Boost gibt bis +35 %)
};

export const ZONES = {
  // Bereiche verbreitert (vorher 55–80 %, ±7 U/min, 55–75 %, 40–60 %)
  steady: { id: 'steady', name: 'Ruhezone', icon: '🦢', lo: 0.45, hi: 0.85 },
  cadence: { id: 'cadence', name: 'Mühlentakt', icon: '🌷', band: 12 },  // ±12 U/min um die eigene Wunschkadenz
  climb: { id: 'climb', name: 'Weinlese', icon: '🍇', lo: 0.45, hi: 0.85 },
  easy: { id: 'easy', name: 'Glühwürmchen-Lichtung', icon: '✨', lo: 0.3, hi: 0.65 }
};
export const zoneOfKind = k => ZONES[k] || ZONES.steady;

// Text für Anzeige und Schilder
export function zoneTask(z, cadT) {
  if (z.band) return 'gleichmäßig treten: ' + (cadT - z.band) + ' bis ' + (cadT + z.band) + ' U/min';
  return (z.id === 'easy' ? 'ganz locker ' : z.id === 'climb' ? 'ruhig klettern ' : 'gleichmäßig ') + Math.round(z.lo * 100) + ' bis ' + Math.round(z.hi * 100) + ' % FTP';
}

export function createCalm() { return { inZone: false, tIn: 0, tOk: 0, done: false, rel: null, cad: null, lp: null, cpOk: 0, cpN: 0 }; }

// Fortschritt 0..1: gesammelte Zeit im Bereich gegen die nötige Zeit
export const calmProgress = (st, c = CALM) => Math.min(1, st.tOk / c.needS);
// Im Bereich? z: Zonenart, st: geglättete Werte, cadT: Wunschkadenz
export function calmIn(st, z = ZONES.steady, cadT = 90) {
  if (z.band) return st.cad != null && Math.abs(st.cad - cadT) <= z.band;
  return st.rel != null && st.rel >= z.lo && st.rel <= z.hi;
}

// Ein Schritt. inZone: im Zonenstück; rel: Leistung als Anteil der FTP; cad: Kadenz; lp: Runden-Position (für Wegmarken);
// zone: { kind, cps } mit optionalen Wegmarken (Meter), z. B. die Kehren am Weinberg. Ereignisse: 'enter', 'cp-ok', 'cp-miss', 'ok' (sofort, wenn genug gesammelt), 'fail' (Zone verlassen ohne Erfolg).
export function stepCalm(st, dt, { inZone, rel, cad, cadT, lp }, zone, c = CALM) {
  const ev = [], z = zoneOfKind(zone && zone.kind), k = Math.min(1, dt / c.smoothS);
  st.rel = st.rel == null ? rel : st.rel + (rel - st.rel) * k;
  if (cad != null) st.cad = st.cad == null ? cad : st.cad + (cad - st.cad) * k;
  if (inZone && !st.inZone) { st.inZone = true; st.tIn = 0; st.tOk = 0; st.done = false; st.cpOk = 0; st.cpN = 0; ev.push('enter'); }
  if (st.inZone && inZone) {
    st.tIn += dt; if (calmIn(st, z, cadT)) st.tOk += dt;
    if (!st.done && st.tOk >= c.needS) { st.done = true; ev.push('ok'); }
    if (zone && zone.cps && st.lp != null && lp != null && lp >= st.lp) for (const cp of zone.cps) if (st.lp < cp && lp >= cp) { st.cpN++; if (calmIn(st, z, cadT)) { st.cpOk++; ev.push('cp-ok'); } else ev.push('cp-miss'); }
  }
  if (st.inZone && !inZone) { st.inZone = false; if (!st.done) ev.push('fail'); }
  st.lp = lp;
  return ev;
}

// Liegt die Runden-Position lp (Meter) im Zonenstück [s0, s1]? Auch über die Ziellinie hinweg.
export function inCalmZone(lp, z) { return z.s0 <= z.s1 ? lp >= z.s0 && lp <= z.s1 : lp >= z.s0 || lp <= z.s1; }

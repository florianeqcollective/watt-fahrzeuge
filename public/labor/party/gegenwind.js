// Gegenwind (Idee I-08, Party-Modus): Wer hinten liegt, bekommt zufällig eine Challenge angeboten.
// Schafft er sie, zieht ein Sturm über die Mitspieler vor ihm, und deren Trainer-Widerstand steigt kurz.
// Reine Rechnung ohne Darstellung, testbar ohne Browser. Zufall nur über eine übergebene rng-Funktion (z. B. makeRng(seed)).
// ALLE Zahlen sind Vorschläge von Claude, nicht entschieden und nicht ausbalanciert.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const GW = {
  // Drei Arten von Challenges, zufällig gezogen, damit nicht alles auf Kraft ausgelegt ist (Kevin, 07.12.2026).
  // lo/hi: erlaubtes Band als Anteil der eigenen FTP (relativ, für jede FTP gleich schwer), holdS: so lange halten,
  // graceS: so viele Sekunden darf man insgesamt außerhalb des Bands sein (Schalten, kurzer Einbruch), danach gescheitert.
  // Sprint 150 % / 30 s ist Kevins Beispiel; die Räume 50 bis 65 % und 70 bis 85 % sind seine Werte (07.12.2026: „nicht genau mit den prozentzahlen sondern in räumen“), die Dauer schlägt Claude vor.
  types: [
    { id: 'sprint', name: 'Sprint', lo: 1.5, hi: Infinity, holdS: 30, graceS: 4 },
    { id: 'steady', name: 'Gleichmäßig', lo: 0.7, hi: 0.85, holdS: 60, graceS: 5 },
    { id: 'easy', name: 'Locker', lo: 0.5, hi: 0.65, holdS: 45, graceS: 5 },
  ],
  smoothS: 1,        // Leistung wird geglättet, damit einzelne Messspitzen nicht zählen
  acceptS: 12,       // so lange steht das Angebot, bis man losgetreten haben muss
  checkMinS: 15,     // zufälliger Abstand zwischen zwei Würfen, ob eine Challenge kommt
  checkMaxS: 35,
  chanceLast: 0.35,  // Chance pro Wurf für den Letzten
  chanceBehind: 0.12,// Chance pro Wurf für die Mitte (abgestuft nach Platz), der Erste bekommt nie eine
  cooldownS: 60,     // Pause nach einer gelösten oder gescheiterten Challenge
  expireCooldownS: 20, // Pause, wenn man das Angebot verfallen lässt
  stormS: 15,        // Dauer des Sturms (Wunsch Kevin: 15 s)
  rampS: 2,          // Widerstand steigt und fällt weich, kein Schlag ins Knie
  baseGrade: 1,      // Grundlast am Trainer auf Gegenwind-Strecken: +1 % Steigung (FTMS-Simulation), ab Rennstart und nach dem Sturm.
                     // Ein „Mittelmaß“, damit der Sturm spürbar mehr ist (Kevin, 07.12.2026); der Wert ist ein Vorschlag von Claude.
  peakGrade: 6,      // zusätzliche Steigung in % am Trainer (FTMS-Simulation) auf dem Höhepunkt
  gameSlow: 0.8,     // im Spiel: Tempo bei gleicher Leistung auf dem Höhepunkt (sonst würde mehr Widerstand im Spiel schneller machen)
  immuneS: 45,       // wer getroffen wurde, ist so lange danach geschützt (nach Ende des Sturms)
};

// Chance pro Wurf nach Platz (1 = vorn). Der Erste nie, der Letzte am häufigsten.
export function offerChance(rank, n, c = GW) {
  if (n < 2 || rank <= 1) return 0;
  if (rank >= n) return c.chanceLast;
  return c.chanceBehind * (rank - 1) / (n - 1);
}

export function nextCheck(rng, c = GW) { return c.checkMinS + rng() * (c.checkMaxS - c.checkMinS); }

// Zustand eines Fahrers. first: Sekunden bis zum ersten Wurf (Standard: zufällig wie immer)
export function createGW(rng, c = GW, first) {
  return { phase: 'idle', untilCheck: first ?? nextCheck(rng, c), cooldown: 0, wait: 0, hold: 0, below: 0, relS: 0, type: c.types[0] };
}
export const typeById = (id, c = GW) => c.types.find(t => t.id === id) || c.types[0];
export const inBand = (rel, t) => rel >= t.lo && rel <= t.hi;
// Bandbeschreibung für die Anzeige, z. B. „mindestens 150 %“ oder „70 bis 85 %“
export const bandText = t => (t.hi === Infinity ? 'mindestens ' + Math.round(t.lo * 100) + ' %' : Math.round(t.lo * 100) + ' bis ' + Math.round(t.hi * 100) + ' %');

// Angebot einblenden; ohne Art wird zufällig gezogen (alle gleich wahrscheinlich). Auch für Tests und die Vorschau.
export function forceOffer(s, c = GW, type, rng = Math.random) {
  s.type = typeof type === 'string' ? typeById(type, c) : type || c.types[Math.floor(rng() * c.types.length) % c.types.length];
  s.phase = 'offer'; s.wait = c.acceptS; s.hold = 0; s.below = 0; return s;
}

// Ein Schritt. inp: { rank, n, rel } mit rel = aktuelle Leistung / FTP. Gibt Ereignisse zurück:
// 'offer' (Challenge eingeblendet), 'start' (losgetreten), 'expire' (Angebot verfallen), 'fail', 'success' (Sturm auslösen)
export function stepGW(s, dt, inp, rng, c = GW) {
  const ev = [], k = 1 - Math.exp(-dt / c.smoothS);
  s.relS += (inp.rel - s.relS) * k;
  const ok = inBand(s.relS, s.type);
  if (s.phase === 'idle') {
    s.cooldown = Math.max(0, s.cooldown - dt);
    s.untilCheck -= dt;
    if (s.untilCheck <= 0) {
      s.untilCheck = nextCheck(rng, c);
      if (s.cooldown <= 0 && rng() < offerChance(inp.rank, inp.n, c)) { forceOffer(s, c, null, rng); ev.push('offer'); }
    }
  } else if (s.phase === 'offer') {
    s.wait -= dt;
    if (ok) { s.phase = 'hold'; s.hold = 0; s.below = 0; ev.push('start'); }
    else if (s.wait <= 0) { s.phase = 'idle'; s.cooldown = c.expireCooldownS; ev.push('expire'); }
  } else if (s.phase === 'hold') {
    if (ok) s.hold += dt; else s.below += dt;
    if (s.below > s.type.graceS) { s.phase = 'idle'; s.cooldown = c.cooldownS; ev.push('fail'); }
    else if (s.hold >= s.type.holdS) { s.phase = 'idle'; s.cooldown = c.cooldownS; ev.push('success'); }
  }
  return ev;
}

// Wen trifft der Sturm? Alle, die vor dem Auslöser liegen und gerade nicht geschützt sind.
// riders: [{ id, pos, immuneUntil }], now: Sekunden seit Rennstart
export function pickTargets(riders, attackerId, now, c = GW) {
  const a = riders.find(r => r.id === attackerId); if (!a) return [];
  return riders.filter(r => r.id !== attackerId && r.pos > a.pos && !(r.immuneUntil > now)).map(r => r.id);
}

// Wer vor dem Auslöser lag, als er die Challenge begann (startIds), bleibt Ziel, auch wenn er beim langen Sprint überholt wurde.
// Sonst träfe ein geschaffter Sprint oft niemanden mehr (Befund im Browser-Test, 07.12.2026). Geschützte bleiben ausgenommen.
export function pickTargetsWithStart(riders, attackerId, now, startIds, c = GW) {
  const set = new Set(pickTargets(riders, attackerId, now, c));
  for (const id of startIds || []) { const r = riders.find(q => q.id === id); if (r && id !== attackerId && !(r.immuneUntil > now)) set.add(id); }
  return [...set];
}

// Sturm auf einen Fahrer legen: Ende und Schutzzeit
export function applyStorm(r, now, c = GW) { r.stormStart = now; r.stormEnd = now + c.stormS; r.immuneUntil = r.stormEnd + c.immuneS; return r; }

// Stärke 0..1 nach t Sekunden Sturm: weich hoch, halten, weich runter
export function stormLevel(t, c = GW) {
  if (t < 0 || t >= c.stormS) return 0;
  const up = clamp(t / c.rampS, 0, 1), down = clamp((c.stormS - t) / c.rampS, 0, 1), e = Math.min(up, down);
  return e * e * (3 - 2 * e);
}
// zusätzliche Steigung in % für die FTMS-Simulation
export const stormGrade = (t, c = GW) => stormLevel(t, c) * c.peakGrade;
// Faktor auf das Spieltempo bei gleicher Leistung
export const stormSpeed = (t, c = GW) => 1 - (1 - c.gameSlow) * stormLevel(t, c);

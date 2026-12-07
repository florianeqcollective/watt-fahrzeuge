// Gegenwind (Idee I-08, Party-Modus): Wer hinten liegt, bekommt zufällig eine Challenge angeboten.
// Schafft er sie, zieht ein Sturm über die Mitspieler vor ihm, und deren Trainer-Widerstand steigt kurz.
// Reine Rechnung ohne Darstellung, testbar ohne Browser. Zufall nur über eine übergebene rng-Funktion (z. B. makeRng(seed)).
// ALLE Zahlen sind Vorschläge von Claude, nicht entschieden und nicht ausbalanciert.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const GW = {
  // Drei Arten von Challenges, zufällig gezogen, damit nicht alles auf Kraft ausgelegt ist (Kevin, 07.12.2026).
  // lo/hi: Bereich als Anteil der eigenen FTP (relativ, für jede FTP gleich schwer); chargeS: so lange muss man insgesamt im Bereich sein.
  // Aufladen statt Durchhalten (Kevin, 07.12.2026: „aufladen aber man kann auch rausfallen. man sollte es so in 70-80% schaffen können“):
  // Im Bereich füllt sich die Anzeige, außerhalb läuft sie mit drain mal der Ladegeschwindigkeit leer. Zeitfenster windowK × chargeS.
  // Damit gelingt es, wenn man etwa 68 % der Zeit im Bereich ist: p − drain·(1 − p) ≥ 1 / windowK, also p ≥ 0,68 bei drain 0,5 und windowK 1,92.
  // 150 % und die Räume 50 bis 65 % und 70 bis 85 % sind Kevins Werte, Ladezeiten, drain und windowK schlägt Claude vor.
  types: [
    // Bereiche verbreitert (Kevin, 07.12.2026: „mach den grünen bereich doppelt so groß“): Gleichmäßig und Locker doppelt so breit,
    // Sprint ab 125 % statt 150 % (doppelt so breit wäre ab 100 %, also normales Fahren und kein Sprint mehr)
    { id: 'sprint', name: 'Sprint', lo: 1.25, hi: Infinity, chargeS: 20 },
    { id: 'steady', name: 'Gleichmäßig', lo: 0.6, hi: 0.9, chargeS: 30 },
    { id: 'easy', name: 'Locker', lo: 0.4, hi: 0.7, chargeS: 30 },
  ],
  drain: 0.5,        // außerhalb des Bereichs läuft die Anzeige halb so schnell leer, wie sie sich füllt
  windowK: 1.92,     // Zeitfenster ab dem Einstieg: 1,92 × Ladezeit (20 % mehr als vorher 1,6; Kevin, 07.12.2026: „gib 20% mehr zeit es zu schaffen“)
  smoothS: 1,        // Leistung wird geglättet, damit einzelne Messspitzen nicht zählen
  acceptS: 12,       // so lange steht das Angebot, bis man losgetreten haben muss
  checkMinS: 15,     // zufälliger Abstand zwischen zwei Würfen, ob eine Challenge kommt
  checkMaxS: 35,
  chanceLast: 0.35,  // Chance pro Wurf für den Letzten
  chanceBehind: 0.12,// Chance pro Wurf für die Mitte (abgestuft nach Platz), der Erste bekommt nie eine
  cooldownS: 60,     // Pause nach einer gelösten oder gescheiterten Challenge
  expireCooldownS: 20, // Pause, wenn man das Angebot verfallen lässt
  stormS: 15,        // Grunddauer des Sturms (Wunsch Kevin: 15 s); im Rennen hängt sie vom Platz des Auslösers ab, siehe stormDuration
  stormMinS: 12,     // Sturm vom Zweiten (Kevin, 07.12.2026: „je weiter man hinten ist, desto länger soll der sturm einem entgegenkommen“)
  stormMaxS: 26,     // Sturm vom Letzten, 30 % länger als vorher 20 s (Kevin, 07.12.2026: „wenn man letzter ist sollten die anderen 30% länger gegenwind bekommen“); dazwischen abgestuft
  rampS: 2,          // Widerstand steigt und fällt weich, kein Schlag ins Knie
  baseGrade: 1,      // Grundlast am Trainer auf Gegenwind-Strecken: +1 % Steigung (FTMS-Simulation), ab Rennstart und nach dem Sturm.
                     // Ein „Mittelmaß“, damit der Sturm spürbar mehr ist (Kevin, 07.12.2026); der Wert ist ein Vorschlag von Claude.
  peakGrade: 7.8,    // zusätzliche Steigung in % am Trainer (FTMS-Simulation) auf dem Höhepunkt; 30 % stärker als vorher 6 % (Kevin, 07.12.2026: „mach den widerstand im trainer bei den betroffenen um 30% stärker“)
  gameSlow: 0.8,     // im Spiel: Tempo bei gleicher Leistung auf dem Höhepunkt (sonst würde mehr Widerstand im Spiel schneller machen)
  immuneS: 10,       // wer getroffen wurde, ist so lange danach geschützt (nach Ende des Sturms); vorher 45 s, dann waren oft alle geschützt (Kevin, 07.12.2026)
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
  return { phase: 'idle', untilCheck: first ?? nextCheck(rng, c), cooldown: 0, wait: 0, charge: 0, left: 0, relS: 0, type: c.types[0] };
}
export const typeById = (id, c = GW) => c.types.find(t => t.id === id) || c.types[0];
export const inBand = (rel, t) => rel >= t.lo && rel <= t.hi;
// Bandbeschreibung für die Anzeige, z. B. „mindestens 150 %“ oder „70 bis 85 %“
export const bandText = t => (t.hi === Infinity ? 'mindestens ' + Math.round(t.lo * 100) + ' %' : Math.round(t.lo * 100) + ' bis ' + Math.round(t.hi * 100) + ' %');

// Angebot einblenden; ohne Art wird zufällig gezogen (alle gleich wahrscheinlich). Auch für Tests und die Vorschau.
export function forceOffer(s, c = GW, type, rng = Math.random) {
  s.type = typeof type === 'string' ? typeById(type, c) : type || c.types[Math.floor(rng() * c.types.length) % c.types.length];
  s.phase = 'offer'; s.wait = c.acceptS; s.charge = 0; s.left = 0; return s;
}

// Ein Schritt. inp: { rank, n, rel, busy } mit rel = aktuelle Leistung / FTP, busy = gerade andere Aufgabe oder Achterbahn-Sprint. Gibt Ereignisse zurück:
// 'offer' (Challenge eingeblendet), 'start' (erstmals im Bereich, ab jetzt läuft das Zeitfenster), 'expire' (Angebot verfallen), 'fail', 'success' (Sturm auslösen)
export function stepGW(s, dt, inp, rng, c = GW) {
  const ev = [], k = 1 - Math.exp(-dt / c.smoothS);
  s.relS += (inp.rel - s.relS) * k;
  const ok = inBand(s.relS, s.type);
  if (s.phase === 'idle') {
    s.cooldown = Math.max(0, s.cooldown - dt);
    s.untilCheck -= dt;
    // Gewürfelt wird immer im gleichen Takt. Eingeblendet wird die Challenge nur, wer frei ist (keine andere Aufgabe, kein Achterbahn-Sprint; Kevin, 07.12.2026);
    // ein Treffer während einer Aufgabe wartet und kommt, sobald man frei ist. Vorher wurde der Wurf selbst verschoben: Weil Aufgaben fast
    // durchgehend laufen, kam auch als Letzter minutenlang keine Challenge (Kevin, 07.12.2026: „ich bin letzter und es läuft seit über 5 minuten“).
    if (s.untilCheck <= 0) {
      s.untilCheck = nextCheck(rng, c);
      if (s.cooldown <= 0 && !s.pending && rng() < offerChance(inp.rank, inp.n, c)) s.pending = true;
    }
    if (s.pending && !inp.busy && s.cooldown <= 0) { s.pending = false; forceOffer(s, c, null, rng); ev.push('offer'); }
  } else if (s.phase === 'offer') {
    s.wait -= dt;
    if (ok) { s.phase = 'hold'; s.charge = 0; s.left = s.type.chargeS * c.windowK; ev.push('start'); }
    else if (s.wait <= 0) { s.phase = 'idle'; s.cooldown = c.expireCooldownS; ev.push('expire'); }
  } else if (s.phase === 'hold') {
    s.left -= dt;
    s.charge = ok ? Math.min(1, s.charge + dt / s.type.chargeS) : Math.max(0, s.charge - dt * c.drain / s.type.chargeS);
    if (s.charge >= 1) { s.phase = 'idle'; s.cooldown = c.cooldownS; ev.push('success'); }
    else if (s.left <= 0) { s.phase = 'idle'; s.cooldown = c.cooldownS; ev.push('fail'); }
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
// Sturmdauer nach Platz des Auslösers (1 = vorn, n = Letzter): je weiter hinten, desto länger
export function stormDuration(rank, n, c = GW) {
  if (n < 3) return c.stormMaxS;
  const k = Math.max(0, Math.min(1, (rank - 2) / (n - 2)));
  return Math.round((c.stormMinS + (c.stormMaxS - c.stormMinS) * k) * 10) / 10;
}

// Sturm auf einen Fahrer legen: Ende, Dauer und Schutzzeit (len: Dauer in s, Standard stormS)
export function applyStorm(r, now, c = GW, len = c.stormS) { r.stormStart = now; r.stormLen = len; r.stormEnd = now + len; r.immuneUntil = r.stormEnd + c.immuneS; return r; }

// Stärke 0..1 nach t Sekunden Sturm: weich hoch, halten, weich runter
export function stormLevel(t, c = GW, len = c.stormS) {
  if (t < 0 || t >= len) return 0;
  const up = clamp(t / c.rampS, 0, 1), down = clamp((len - t) / c.rampS, 0, 1), e = Math.min(up, down);
  return e * e * (3 - 2 * e);
}
// zusätzliche Steigung in % für die FTMS-Simulation
export const stormGrade = (t, c = GW, len = c.stormS) => stormLevel(t, c, len) * c.peakGrade;
// Faktor auf das Spieltempo bei gleicher Leistung
export const stormSpeed = (t, c = GW, len = c.stormS) => 1 - (1 - c.gameSlow) * stormLevel(t, c, len);

// F1-Überholer auf Yas Marina (Kevin, 12.12.2026: „manchmal von hinten ganz schnell f1 fahrzeuge überholen, die einen ggf.
// wegrammen auf eine andere spur und etwas verlangsamen“). Reine Logik ohne Darstellung.
// Alle 35 bis 70 s taucht ein Formel-Wagen 170 m hinter dem Spieler auf und schießt mit rund 24 m/s Überschuss vorbei.
// Wer in seiner Spur fährt, wird auf die Nachbarspur gerammt und verliert 20 % Tempo (Schild: kein Tempoverlust).
// Schleichern weicht der Wagen aus. Zahlen sind Vorschläge von Claude.
import { wrapRel } from './traffic.js';
import { nearestLane } from './lanes.js';
export const F1 = { first: [20, 35], every: [35, 70], behind: 170, ahead: 320, dv: 24, minV: 46, slow: 0.8, hitS: 3.4, hitLat: 1.9, len: 5.2, side: 8, sameLane: 0.6 };

export const nextF1In = (rnd, first) => { const [a, b] = first ? F1.first : F1.every; return a + rnd() * (b - a); };

// Neuer Wagen hinter dem Ziel-Fahrer: meist auf dessen Spur (sonst müsste man nie reagieren)
export function spawnF1(target, lanes, rnd, n = 0) {
  const mine = nearestLane(lanes, target.lat), lane = rnd() < F1.sameLane ? mine : Math.floor(rnd() * lanes.length);
  return { id: 'f' + n, s: target.s - F1.behind, lane, lat: lanes[lane], v: Math.max(target.v + F1.dv, F1.minV), hit: new Set(), passed: false, gone: false, num: 1 + Math.floor(rnd() * 98), col: Math.floor(rnd() * 5) };
}

// Ein Schritt. Rückgabe: Ereignisse { kind: 'ram' | 'pass', f, r, to }
export function stepF1(list, dt, racers, traffic, len, lanes, target) {
  const ev = [];
  for (const f of list) {
    if (f.gone) continue;
    f.v = Math.max(f.v, target.v + F1.dv, F1.minV); f.s += f.v * dt;
    // Schleicher voraus in der eigenen Spur: auf die freieste Spur wechseln
    const gapOn = k => { let g = 999; for (const q of traffic) { if (Math.abs(q.lat - lanes[k]) > 2.3) continue; const d = wrapRel(q.s - f.s, len); if (d > -12 && d < g) g = d; } return g; };
    if (gapOn(f.lane) < 70) { let best = f.lane, bg = gapOn(f.lane); for (let k = 0; k < lanes.length; k++) { const g = gapOn(k); if (g > bg + 1) { bg = g; best = k; } } f.lane = best; }
    f.lat += Math.max(-F1.side * dt, Math.min(F1.side * dt, lanes[f.lane] - f.lat));
    // Rammen: Fahrer in der Spur, den der Wagen gerade erreicht
    for (const r of racers) {
      if (r.finished || r.remote || r.ghost || r.air || f.hit.has(r)) continue;
      const d = r.s - f.s; if (d > F1.hitS || d < -2 || Math.abs(r.lat - f.lat) > F1.hitLat) continue;
      f.hit.add(r);
      const cur = nearestLane(lanes, r.lat), opts = [cur - 1, cur + 1].filter(k => k >= 0 && k < lanes.length);
      // Nachbarspur ohne anderen Fahrer daneben bevorzugen
      const free = k => !racers.some(q => q !== r && !q.finished && Math.abs(q.lat - lanes[k]) < 2 && Math.abs(q.s - r.s) < 6);
      const to = opts.find(free) != null ? opts.find(free) : opts[0];
      if (r.laneSt) { r.laneSt.lane = to; r.laneSt.until = -1; } else r.lat = lanes[to];
      const shield = !!(r.fx && r.fx.shield > 0); if (!shield) r.v *= F1.slow;
      f.v *= 0.97; ev.push({ kind: 'ram', f, r, to, shield });
    }
    if (!f.passed && f.s > target.s) { f.passed = true; ev.push({ kind: 'pass', f }); }
    if (f.s > target.s + F1.ahead) f.gone = true;
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].gone) list.splice(i, 1);
  return ev;
}

// Nächster Wagen hinter Fahrer r (für die Warnanzeige): { f, gap, same } oder null
export function f1Behind(list, r, lanes) {
  let best = null; for (const f of list) { const gap = r.s - f.s; if (gap > 0 && gap < F1.behind + 20 && (!best || gap < best.gap)) best = { f, gap, same: Math.abs(lanes[f.lane] - r.lat) < 2.3 }; }
  return best;
}

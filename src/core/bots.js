import { GATE_TYPES } from './challenges.js';

/** Zustand der Taktik eines Testfahrers (Würfe zu Beginn, damit Läufe reproduzierbar sind). */
export function newBotMind(ai, challenge, rng) {
  return {
    intends: challenge.gates.map((g) => rng() < ai.skill[g.type]),
    form: 1 + (rng() * 2 - 1) * ai.form,
    wobble: 1,
    wobbleT: 0,
  };
}

/**
 * Entscheidet, was der Testfahrer gerade tut.
 * @returns {{pct:number,cad:number}} Wunschleistung als Anteil der FTP und Kadenz
 */
export function botDecide(ai, mind, ctx, dt, rng) {
  const { distance, grade, length, gates, collected, reserve } = ctx;
  mind.wobbleT -= dt;
  if (mind.wobbleT <= 0) {
    mind.wobbleT = 4 + rng() * 4;
    mind.wobble = 1 + (rng() * 2 - 1) * ai.noise * 1.7;
  }
  const terrain = grade < -0.025 ? 'desc' : grade > 0.03 ? 'climb' : 'flat';
  let pct = ai.pace[terrain] * mind.wobble * mind.form;
  let cad = ai.cad[terrain === 'desc' ? 'flat' : terrain];

  // Tor-Taktik: in der Zone das Tor fahren, sofern die Reserve reicht
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    if (collected.has(i) || !mind.intends[i]) continue;
    if (distance >= g.at && distance <= g.at + g.len) {
      if (g.type === 'sprint' && reserve > 12) {
        pct = Math.min(ai.peak, 1.55);
        cad = Math.max(ai.cad.sprint, 105);
      } else if (g.type === 'flow') {
        pct = Math.min(1.0, Math.max(0.8, pct));
        cad = Math.max(ai.cad.flat, 100);
      } else if (g.type === 'grind') {
        pct = Math.max(1.0, pct);
        cad = Math.min(ai.cad.climb, 68);
      }
      break;
    }
  }
  // Zielsprint auf den letzten 300 m, soweit die Reserve reicht
  if (length - distance < 300 && reserve > 4) {
    pct = ai.peak;
    cad = ai.cad.sprint;
  }
  return { pct, cad };
}

export { GATE_TYPES };

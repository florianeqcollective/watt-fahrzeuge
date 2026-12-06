// Balance-Simulation: Wie oft gewinnt welcher Testfahrertyp? Aufruf: node scripts/balance.mjs [Rennen] [fair|real]
import { simulate } from '../src/core/sim.js';

const n = Number(process.argv[2] ?? 300);
const mode = process.argv[3] ?? 'fair';
const res = simulate({ races: n, mode });
for (const [cid, r] of Object.entries(res)) {
  console.log(`\n${cid} (${mode}, ${n} Rennen), Siege in %:`);
  for (const [id, s] of Object.entries(r.wins)) console.log(`  ${id.padEnd(11)} ${(s * 100).toFixed(1).padStart(5)} %   Ø Zeit ${r.avg[id].toFixed(1)} s`);
}

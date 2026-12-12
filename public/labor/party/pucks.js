// Plasma-Puck (Kevin, 12.12.2026: Wurfgeschoss zum Abfeuern, auch übers Handy). Reine Logik ohne Darstellung.
// Je 10 Münzen gibt es einen Puck (höchstens 3). Er fliegt die Spur des Schützen entlang und trifft den ersten Fahrer davor:
// der gerät 1,3 s ins Trudeln und verliert Tempo. Schild schützt. Schleicher fangen den Puck ab. Nach 5 s verglüht er.
import { wrapRel } from './traffic.js';
// Blei-Anhänger (Kevin, 12.12.2026: „dass man jemandem einen blei anhänger verpassen kann“): trifft den nächsten Fahrer hinter dir
// (bis 60 m, egal welche Spur); er zieht 8 s lang einen schweren Anhänger und fährt 15 % langsamer.
export const BLEI = { share: 0.35, range: 60, secs: 8, slow: 0.15 };
export const PUCK = { per: 10, max: 3, speed: 16, minV: 28, life: 5, spin: 1.3, keep: 0.35, hitS: 1.8, hitLat: 1.9 };

export function grantPucks(r, picked) {
  if (!picked) return 0; const before = Math.floor((r.coinTotal || 0) / PUCK.per); r.coinTotal = (r.coinTotal || 0) + picked;
  const n = Math.floor(r.coinTotal / PUCK.per) - before; r.items = r.items || [];
  for (let k = 0; k < n; k++) if (r.items.length < PUCK.max) r.items.push(Math.random() < BLEI.share ? 'blei' : 'puck');
  r.pucks = r.items.length; return n;
}
// Nächstes Teil benutzen: Puck nach vorn oder Blei-Anhänger nach hinten. Rückgabe { kind, p, q } oder null (nichts da / kein Ziel)
export function useItem(list, r, lat, racers) {
  if (!r.items || !r.items.length || r.finished) return null;
  if (r.items[0] === 'blei') {
    let q = null; for (const o of racers) { if (o === r || o.finished || o.remote) continue; const d = r.s - o.s; if (d > 2 && d < BLEI.range && (!q || d < r.s - q.s)) q = o; }
    if (!q) return { kind: 'blei-none' };
    r.items.shift(); r.pucks = r.items.length;
    if (q.fx && q.fx.shield > 0) return { kind: 'blei-shield', q };
    q.blei = BLEI.secs; return { kind: 'blei', q };
  }
  r.items.shift(); r.pucks = r.items.length;
  return { kind: 'puck', p: firePuck(list, r, lat, true) };
}
export function firePuck(list, r, lat, counted) {
  if (!counted) { if (!r.pucks || r.finished) return null; r.pucks--; }
  const p = { s: r.s + 2.5, lat: lat == null ? r.lat : lat, v: Math.max(r.v + PUCK.speed, PUCK.minV), owner: r, t: 0, dead: false };
  list.push(p); return p;
}
// Ein Schritt. Rückgabe: Liste der Ereignisse { kind: 'hit' | 'shield' | 'blocked' | 'fizzle', p, q }
export function stepPucks(list, dt, racers, traffic, len) {
  const ev = [];
  for (const p of list) {
    if (p.dead) continue;
    p.t += dt; const s0 = p.s; p.s += p.v * dt;
    if (p.t > PUCK.life) { p.dead = true; ev.push({ kind: 'fizzle', p }); continue; }
    for (const q of traffic) { const d = wrapRel(q.s - p.s, len); if (Math.abs(d) < q.len / 2 + 0.8 && Math.abs(q.lat - p.lat) < 1.8) { p.dead = true; ev.push({ kind: 'blocked', p, q }); break; } }
    if (p.dead) continue;
    for (const q of racers) {
      if (q === p.owner || q.finished || q.remote || q.air) continue;
      if (q.s > s0 - PUCK.hitS && q.s < p.s + PUCK.hitS && Math.abs(q.lat - p.lat) < PUCK.hitLat) {
        p.dead = true;
        if (q.fx && q.fx.shield > 0) ev.push({ kind: 'shield', p, q });
        else { q.spinT = PUCK.spin; q.v *= PUCK.keep; ev.push({ kind: 'hit', p, q }); }
        break;
      }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].dead) list.splice(i, 1);
  return ev;
}
// Trudeln nach einem Treffer (für jeden Fahrer pro Schritt)
export function stepSpin(r, dt) {
  if (!(r.spinT > 0)) { if (r.spinT !== undefined && r.spin) r.spin = 0; return; }
  r.spinT -= dt; r.v = Math.min(r.v, 6); r.spin = (r.spin || 0) + dt * 11;
  if (r.spinT <= 0) { r.spinT = 0; r.spin = 0; }
}
// Bots feuern, wenn jemand 15 bis 70 m vor ihnen auf ihrer Spur fährt
export function botWantsFire(r, racers, dt, rnd) {
  if (!r.pucks || r.isPlayer || r.remote) return false;
  if (r.items && r.items[0] === 'blei') { for (const q of racers) { if (q === r || q.finished) continue; const d = r.s - q.s; if (d > 4 && d < 40) return rnd() < dt * 0.4; } return false; }
  for (const q of racers) { if (q === r || q.finished) continue; const d = q.s - r.s; if (d > 15 && d < 70 && Math.abs(q.lat - r.lat) < 1.6) return rnd() < dt * 0.5; }
  return false;
}

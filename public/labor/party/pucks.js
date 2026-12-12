// Plasma-Puck und Blei-Anhänger (Kevin, 12.12.2026). Reine Logik ohne Darstellung.
// Je 20 Münzen gibt es zufällig einen Puck oder einen Blei-Anhänger (höchstens 2 Teile; Kevin, 12.12.2026: „weniger feuer“, vorher je 10 und 3). Beide gehen auf ein gewähltes Ziel
// (am Handy antippen); ohne Wahl auf den nächsten Fahrer vor dir, sonst auf den nächsten hinter dir. Reichweite 200 m.
// Puck: fliegt dem Ziel nach (auch über die Spuren), der Getroffene trudelt 1,3 s. Schild schützt, Schleicher fangen ihn ab.
// Blei-Anhänger: hängt sofort am Ziel, 8 s lang 15 % langsamer.
// Früher traf der Blei-Anhänger nur nach hinten; lag niemand hinter einem, blockierte er alle Teile dahinter („Feuer geht nicht mehr“).
import { wrapRel } from './traffic.js';
export const BLEI = { share: 0.35, secs: 8, slow: 0.15 };
export const PUCK = { per: 20, max: 2, speed: 16, minV: 28, back: 12, side: 7, life: 14, close: 14, spin: 1.3, keep: 0.35, hitS: 1.8, hitLat: 1.9 };

export function grantPucks(r, picked, rnd = Math.random) {
  if (!picked) return 0; const before = Math.floor((r.coinTotal || 0) / PUCK.per); r.coinTotal = (r.coinTotal || 0) + picked;
  const n = Math.floor(r.coinTotal / PUCK.per) - before; r.items = r.items || [];
  for (let k = 0; k < n; k++) if (r.items.length < PUCK.max) r.items.push(rnd() < BLEI.share ? 'blei' : 'puck');
  r.pucks = r.items.length; return n;
}
// Ziel bestimmen: gewählter Fahrer, wenn in Reichweite; sonst der nächste vorn, sonst der nächste hinten
export function pickTarget(r, racers, want) {
  const ok = q => q && q !== r && !q.finished; // keine Reichweitengrenze mehr: weit entfernte Ziele ließen das Feuer scheinbar ausfallen
  if (ok(want)) return want;
  let ahead = null, behind = null;
  for (const q of racers) { if (!ok(q)) continue; const d = q.s - r.s; if (d >= 0) { if (!ahead || d < ahead.s - r.s) ahead = q; } else if (!behind || d > behind.s - r.s) behind = q; }
  return ahead || behind;
}
// Nächstes Teil benutzen. Rückgabe null (kein Teil) oder { kind: 'none' | 'puck' | 'blei' | 'blei-shield', q, p }
export function useItem(list, r, racers, want) {
  if (!r.items || !r.items.length || r.finished) return null;
  const q = pickTarget(r, racers, want); if (!q) return { kind: 'none' };
  const item = r.items.shift(); r.pucks = r.items.length;
  if (item === 'blei') { if (q.fx && q.fx.shield > 0) return { kind: 'blei-shield', q }; q.blei = BLEI.secs; return { kind: 'blei', q }; }
  const p = { s: r.s + (q.s >= r.s ? 2.5 : -2.5), lat: r.lat, v: Math.max(r.v + PUCK.speed, PUCK.minV), owner: r, target: q, t: 0, dead: false };
  list.push(p); return { kind: 'puck', q, p };
}
// Ein Schritt. Rückgabe: Ereignisse { kind: 'hit' | 'shield' | 'blocked' | 'fizzle', p, q }
export function stepPucks(list, dt, racers, traffic, len) {
  const ev = [];
  for (const p of list) {
    if (p.dead) continue;
    const q = p.target; p.t += dt;
    if (p.t > PUCK.life || !q || q.finished) { p.dead = true; ev.push({ kind: 'fizzle', p }); continue; }
    // Der Puck ist immer mindestens 14 m/s schneller als das Ziel und bei großem Abstand so schnell, dass er in etwa 5 s ankommt
    const ds = q.s - p.s; if (ds >= 0) p.v = Math.max(p.v, q.v + PUCK.close, q.v + ds / 5);
    const step = (ds >= 0 ? p.v : -Math.max(PUCK.back, -ds / 5)) * dt;
    p.s += Math.abs(step) > Math.abs(ds) ? ds : step; // nicht über das Ziel hinausschießen
    p.lat += Math.max(-PUCK.side * dt, Math.min(PUCK.side * dt, q.lat - p.lat));
    for (const tq of traffic) { const d = wrapRel(tq.s - p.s, len); if (Math.abs(d) < tq.len / 2 + 0.8 && Math.abs(tq.lat - p.lat) < 1.5) { p.dead = true; ev.push({ kind: 'blocked', p, q: tq }); break; } }
    if (p.dead) continue;
    if (Math.abs(q.s - p.s) < PUCK.hitS && Math.abs(q.lat - p.lat) < PUCK.hitLat) {
      p.dead = true;
      if (q.fx && q.fx.shield > 0) ev.push({ kind: 'shield', p, q });
      else { q.spinT = PUCK.spin; q.v *= PUCK.keep; ev.push({ kind: 'hit', p, q }); }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].dead) list.splice(i, 1);
  return ev;
}
// Trudeln nach einem Treffer (für jeden Fahrer pro Schritt)
export function stepSpin(r, dt) {
  if (!(r.spinT > 0)) return;
  r.spinT -= dt; r.v = Math.min(r.v, 6); r.spin = (r.spin || 0) + dt * 11;
  if (r.spinT <= 0) { r.spinT = 0; r.spin = 0; }
}
// Bots feuern, wenn jemand bis 70 m vor ihnen fährt (Blei-Anhänger auch auf Verfolger bis 40 m)
export function botWantsFire(r, racers, dt, rnd) {
  if (!r.items || !r.items.length || r.isPlayer || r.remote) return false;
  for (const q of racers) { if (q === r || q.finished) continue; const d = q.s - r.s; if ((d > 12 && d < 70) || (r.items[0] === 'blei' && d < -4 && d > -40)) return rnd() < dt * 0.15; } // im Schnitt erst nach gut 6 s in Schussweite
  return false;
}

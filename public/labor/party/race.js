// Rennlogik (ohne Darstellung): Fahrer, Physik, Überholen, Windschatten, positionsabhängige Aufgaben, Rundenzählung.
import { VEH } from './vehicles.js';
import { Brain } from './bots.js';
import { STEADY_GOALS, stepSteady, startSteady, steadyOffers, hooks } from './steady.js';
import { pickKind } from './account/plan.js';
import { engineFor, curveAt } from './engine.js';
import { zoneOf, GOALS, strength, OFFER_EVERY, FIRST_OFFER, FAIL_COOLDOWN, REWARD_COOLDOWN, EVENT_GAP, steadyStrength, CALM_SECS, CALM_GAIN, SOG_SECS_STEADY, POINTS, GEARS } from './config.js';
import { takeoffSpeed, APPROACH, G } from './jump.js';
import { speedAt, startDuel, stepDuel, DUEL_LEN, duelBoost } from './duel.js';
import { CALM, createCalm, stepCalm, inCalmZone, calmProgress, zoneOfKind, zoneTask } from './calm.js';
import { realSpeed } from './bilanz.js';
import { F1, nextF1In, spawnF1, stepF1 } from './f1.js';
import { shiftLane } from './lanes.js';
import { createTraffic, stepTraffic, wrapRel } from './traffic.js';
import { PUCK, BLEI, grantPucks, useItem, stepPucks, stepSpin, botWantsFire } from './pucks.js';
import { laneAI, nearestLane, makeCoins, createCoinState, stepCoins, COINS } from './lanes.js';
import { createGW, stepGW, pickTargets, pickTargetsWithStart, applyStorm, stormSpeed, stormDuration, GW } from './gegenwind.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + Math.random() * (b - a);
// Zufall mit Startwert (mulberry32): gleiche Zahlenfolge auf jedem Rechner
export const seeded = (seed) => { let a = (Math.floor(seed) % 4294967296) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const STEP = 1 / 60;
const tmpAt = { x: 0, y: 0, z: 0, tx: 0, tz: 0, lx: 0, lz: 0, yaw: 0, ks: 0, g: 0 };

const PROG = {};
export class Racer {
  constructor(o) {
    Object.assign(this, { id: o.id, name: o.name, isPlayer: !!o.isPlayer, vi: o.vi, color: o.color, num: o.num, type: o.type });
    this.kg = o.kg || 75; this.veh = VEH[o.vi]; this.brain = new Brain(o.type, { ftp: o.ftp });
    this.s = 0; this.lat = 0; this.latT = 0; this.v = 0; this.lap = 1; this.finished = false; this.finishT = 0; this.place = 0; this.points = 0;
    this.ax = 0; this.alat = 0; this.steer = 0; this.rank = 1; this.drafting = 0; this.trace = [];
    this.eta = 1; this.engPeak = 90; this.fx = { boost: 0, shield: 0, sog: 0, calm: 0 }; this.goal = null; this.offer = null; this.offerIn = rnd(FIRST_OFFER[0], FIRST_OFFER[1]); this.cool = 0;
    this.stats = { overtakes: 0, goals: 0, fails: 0, draftT: 0 }; this.ftp = this.brain.ftp; this.manualR = null; this.last = this.brain.out;
    this.gT = 0; this.lastRank = 1; this.real = null; this.grade = 0; this.remote = !!o.remote; this.net = null;
    this.air = false; this.y = 0; this.vy = 0; this.splash = 0; this.jr = 0; this.jt = 0; this.jumps = []; // Sprung: Flug, Platsch, Leistungs-Schnitt im Anlauf
  }
}

export class Race {
  constructor(track, opts) {
    this.track = track; this.laps = opts.laps; this.total = opts.laps * track.LEN; this.R = []; this.t = -opts.countdown; this.countdown = opts.countdown; this.events = []; this.done = false; this.finishOrder = [];
    this.go = false; this.after = 0; this.afterMax = opts.afterMax || 6; this.listeners = [];
    this.calm = opts.online ? null : track.calm || null; // Ruhezone (Sonntagsfahrt): gleichmäßig fahren gibt Rückenwind
    this.quiet = !!(track.def && track.def.quiet); // ruhige Serie: nur Kadenz-Aufgaben, keine Sprints
    // Autobahn-Verkehr (Schleicher) auf Strecken mit def.traffic und festen Spuren, nicht online
    // Online mit gemeinsamem Startwert (opts.seed, nur Strecken mit Verkehr = Yas Marina): alle im Raum würfeln gleich, Schleicher laufen nach der Uhr seit dem Startsignal
    const sync = !!opts.online && opts.seed != null && !!track.lanes && !!(track.def && track.def.traffic), off = !!opts.online && !sync; this.sync = sync;
    const rnd0 = sync ? seeded(opts.seed) : Math.random; this.rndT = sync ? seeded(opts.seed + 7) : Math.random; this.rndF = sync ? seeded(opts.seed + 13) : Math.random;
    this.syncT0 = opts.t0 != null ? opts.t0 : performance.now(); this.trT = 0;
    this.traffic = !off && track.def && track.def.traffic && track.lanes ? createTraffic(track.def.traffic, track.LEN, track.lanes, rnd0) : [];
    // Feste Spuren für alle (Bots wechseln nach kurzer Reaktionszeit, man kann sich blocken) und Münzen, nur offline
    this.laneMode = !off && !!track.lanes;
    this.coins = this.laneMode && track.def && track.def.coins ? makeCoins(track.LEN, track.lanes.length, rnd0) : null;
    this.f1 = []; this.f1On = this.laneMode && !!(track.def && track.def.f1); this.f1In = nextF1In(this.rndF, true); this.f1At = opts.countdown + this.f1In; this.f1N = 0; // F1-Überholer (f1.js)
    this.pucks = []; this.puckOn = !!this.coins; // Plasma-Pucks: je 10 Münzen einer
    this.gwOn = !!opts.gegenwind; this.gwShots = []; // Gegenwind (Idee I-08): nur, wenn die Strecke es vorsieht und nicht online
  }
  add(r) { this.R.push(r); if (this.laneMode && !r.remote) r.laneSt = { lane: null, auto: true }; if (this.coins) r.coin = createCoinState(); if (this.calm) r.cz = createCalm(); if (this.gwOn) { r.gw = createGW(Math.random, GW, 8 + Math.random() * 12); r.immuneUntil = 0; r.stormStart = -99; r.stormEnd = -99; } return r; }
  inStorm(r) { return this.t >= r.stormStart && this.t < r.stormEnd; }
  grid() {
    // Startaufstellung: zwei Spalten, versetzt hinter der Linie; Index 0 vorn
    const n = this.R.length; this.R.forEach((r, i) => { r.p01 = n > 1 ? i / (n - 1) : 0; r.s = -(8 + Math.floor(i / 2) * 12 + (i % 2) * 5); r.lat = (i % 2 ? 1 : -1) * 2.3; r.latT = r.lat; r.v = 0; r.tr = 0; });
  }
  get easy() { return !!(this.track.def && this.track.def.easyEngine); }   // leichte Motorkennlinie (engine.js EASY), vorerst nur Grand Prix Raumfahrt
  emit(text, kind, who, data) { const e = { t: this.t, text, kind: kind || 'info', who, data }; this.events.push(e); if (this.events.length > 40) this.events.shift(); this.listeners.forEach(f => f(e)); }
  // Zeit, zu der Fahrer r die Marke k (alle 10 m) überschritten hat
  timeGap(me, ahead) { // Abstand in Sekunden anhand der Spur: Wann war der Vordermann dort, wo ich jetzt bin?
    const k = Math.floor(me.s / 10); const ta = ahead.trace[k]; if (ta == null) return (ahead.s - me.s) / Math.max(ahead.v, 8); return Math.max(0, this.t - ta);
  }
  ranking() { return this.R.slice().sort((a, b) => (b.finished && a.finished) ? a.finishT - b.finishT : b.finished ? 1 : a.finished ? -1 : b.s - a.s); }

  step(dt) {
    const tr = this.track; this.t += dt;
    if (this.t < 0) { this.R.forEach(r => { r.last = r.brain.update(dt, { v: 0, kAhead: 0, goal: null, rank01: 0, start: false, manualR: r.manualR != null ? r.manualR : 0.0 }); }); return; }
    if (!this.go) { this.go = true; this.emit('LOS!', 'go'); }
    const rk = this.ranking(); const n = rk.length;
    rk.forEach((r, i) => { r.rank = i + 1; r.p01 = n > 1 ? i / (n - 1) : 0; });
    const A = {}; const Bt = {};
    for (const r of this.R) {
      if (r.finished) { r.v = Math.max(0, r.v - 8 * dt); r.s += r.v * dt; continue; }
      if (r.remote) { const sR = r.s; this.remoteMove(r, dt); if (this.coins && r.coin) stepCoins(r.coin, sR, r.s, r.lat, this.coins, tr.LEN, tr.lanes, this.t); this.progress(r); continue; }
      const veh = r.veh, J = tr.jump, lapPos = s => ((s % tr.LEN) + tr.LEN) % tr.LEN;
      // Platsch: kurz warten, dann hinter der Lücke weiter (kostet Zeit)
      if (J && r.splash > 0) { r.splash -= dt; r.v = 0; r.ax = 0; if (r.splash <= 0) { const lp = lapPos(r.s); r.s += (J.s1 + 25 - lp + tr.LEN) % tr.LEN; r.v = 10; r.air = false; } this.progress(r); continue; }
      const topE = 1 + (veh.top - 1) * 0.45, accE = 1 + (veh.acc - 1) * 0.6;
      // Aufgaben
      this.goals(r, dt, rk);
      // Antrieb
      const kA = tr.kmaxAhead(r.s, Math.max(30, r.v * 2.6));
      const startPhase = this.t < 4.5;
      const gwG = r.gw && (r.gw.phase === 'offer' || r.gw.phase === 'hold') ? { kind: 'gw', aim: r.gw.type.hi === Infinity ? r.gw.type.lo + 0.15 : (r.gw.type.lo + r.gw.type.hi) / 2 } : null;
      const czIn = this.calm && inCalmZone(((r.s % tr.LEN) + tr.LEN) % tr.LEN, this.calm);
      const czZ = this.calm && zoneOfKind(this.calm.kind), czG = czIn && !r.isPlayer ? { kind: 'gw', aim: czZ.lo ? (czZ.lo + czZ.hi) / 2 : 0.7 } : null; // Bots fahren in der Zone ruhig
      const eng = engineFor(veh.id), cadHint = curveAt(eng, 0, r.grade || 0, null, this.easy).peak;   // Motorkennlinie, Stage 0.19.0
      const o = r.brain.update(dt, { v: r.v, kAhead: kA, goal: gwG || czG || r.goal, rank01: r.p01, cadHint, start: startPhase && !r.isPlayer ? true : startPhase && r.manualR == null, manualR: r.manualR, real: r.real });
      r.last = o;
      if (this.t > 0 && !r.finished) { const st = r.stats; st.secs = (st.secs || 0) + dt; st.realM = (st.realM || 0) + realSpeed(o.watts, r.kg) * dt; (st.zt = st.zt || [0, 0, 0, 0, 0, 0, 0])[zoneOf(o.r) - 1] += dt; } // Bilanz: Zeit, echte Strecke, Zonen
      if (this.t > 0 && !r.finished) r.stats.kj = (r.stats.kj || 0) + o.watts * dt / 1000;   // getretene Arbeit, für die Bilanz am Ende (kcal)
      if (r.cz && this.t > 0) this.calmStep(r, dt, czIn, o);
      let rr = o.r;
      if (!r.isPlayer && !r.remote && tr.def && tr.def.botPower) rr *= tr.def.botPower; // Gegner schwächer (Yas Marina: 35 % weniger Leistung, Kevin 12.12.2026)
      // Windschatten: direkt hinter einem Vordermann auf ähnlicher Spur
      let draft = 0, lead = null;
      for (const q of this.R) { if (q === r || q.finished) continue; const ds = q.s - r.s; if (ds > 1.5 && ds < 15 && Math.abs(q.lat - r.lat) < 2.3) { const d = (1 - ds / 15) * (1 - Math.abs(q.lat - r.lat) / 2.6); if (d > draft) { draft = d; lead = q; } } }
      // Windschatten hinter Schleichern (Lastwagen geben mehr)
      for (const q of this.traffic) { const ds = wrapRel(q.s - r.s, tr.LEN) - q.len / 2; if (ds > 1 && ds < 18 && Math.abs(q.lat - r.lat) < 2.3) { const d = (1 - ds / 18) * (1 - Math.abs(q.lat - r.lat) / 2.6) * (q.kind === 'lkw' ? 1.1 : 0.8); if (d > draft) { draft = Math.min(1, d); lead = q; } } }
      if (r.fx.sog > 0) draft = Math.max(draft, 0.9 * veh.sogMul);
      r.drafting += (draft - r.drafting) * Math.min(1, dt * 4);
      const cv = curveAt(eng, o.cad, r.grade || 0, r.fx, this.easy); r.eta = cv.eta; r.engPeak = cv.peak;   // wie viel der Leistung als Tempo ankommt, je nach Drehzahl
      const effR = rr * cv.eta * (1 + 0.32 * r.drafting);
      if (r.drafting > 0.2 && lead) r.stats.draftT += dt;
      // Zielgeschwindigkeit
      let vt = speedAt(effR, topE) * (o.watts < 5 ? 0.0 : 1);
      if (r.fx.boost > 0) vt *= 1 + 0.35 * r.fx.boostK;
      if (r.blei > 0) { vt *= 1 - BLEI.slow; r.blei = Math.max(0, r.blei - dt); } // Blei-Anhänger
      if (r.fx.shield > 0) vt *= 1 + 0.05 * r.fx.shieldK;
      if (r.fx.calm > 0) vt *= 1 + CALM_GAIN * r.fx.calmK;   // Gelassenheit: Belohnung der ruhigen Aufgaben (Vorschlag von Claude), seit 0.18.0 deutlicher
      if (r.fx.tail > 0) vt *= 1 + CALM.tailK; // Rückenwind nach ruhig gefahrener Ruhezone
      // Gegenwind-Sturm: bei gleicher Leistung langsamer (am Trainer steigt zugleich der Widerstand)
      if (r.gw && this.inStorm(r)) vt *= stormSpeed(this.t - r.stormStart, GW, r.stormLen);
      const aa = tr.at(r.s + r.v * 0.25, tmpAt);
      // Steigung: bergauf langsamer, bergab schneller; Schwere leiden bergauf mehr, der Gipfelstürmer weniger
      const gk = 3.4 * (1 + (veh.mass - 1) * 0.3) * (veh.id === 'gipfel' ? 0.75 : 1); vt *= clamp(1 - gk * aa.g, 0.5, 1.4); r.grade = aa.g;
      // Kein Kurvenlimit: Das Tempo folgt nur Leistung (Anteil der FTP), Windschatten, Effekten und Steigung (Kevin, 06.12.2026)
      // Turbo-Anlauf vor der Schanze: Absprungtempo nur aus dem Schnitt des FTP-Anteils im Anlauf (fair für alle FTP)
      let toJump = 0; if (J && !r.air) { toJump = (J.s0 - lapPos(r.s) + tr.LEN) % tr.LEN; if (toJump > 0 && toJump < APPROACH) { r.jr += o.r * dt; r.jt += dt; vt = takeoffSpeed(J.vNeed, r.jr / Math.max(0.1, r.jt)); } else if (r.jt) { r.jr = 0; r.jt = 0; } }
      if (this.t < 0.4) vt = 0;
      // Tempo folgt der Leistung direkter (Kevin, 12.12.2026): Annäherung ans Zieltempo mit 3,0 statt 1,25 pro Sekunde (rund 0,35 s statt 0,8 s
      // bis zwei Drittel einer Änderung), Beschleunigung bis 9 statt 4,8 m/s². Der Anlauf zur Schanze bleibt wie er war.
      const a = clamp((vt - r.v) * (toJump > 0 && toJump < APPROACH ? 1.8 : 3.0) * accE, -9, (toJump > 0 && toJump < APPROACH ? 8 : 9) * accE);
      const lp0 = lapPos(r.s), sOld = r.s;
      if (r.air) r.ax = 0; else { r.ax = a; r.v = Math.max(0, r.v + a * dt); } // in der Luft bleibt das Tempo
      r.s += r.v * dt;
      if (J) this.flight(r, dt, lp0, lapPos(r.s));
      if (this.coins && r.coin && !r.air && !(r.sc && r.sc.phase)) { const c = stepCoins(r.coin, sOld, r.s, r.lat, this.coins, tr.LEN, tr.lanes, this.t); if (c.picked && r.isPlayer && this.onCoin) this.onCoin(r.coin.count); if (grantPucks(r, c.picked) && r.isPlayer) this.emit((r.items[r.items.length - 1] === 'blei' ? 'Blei-Anhänger' : 'Plasma-Puck') + ' bekommen (' + r.pucks + '/' + PUCK.max + '): Feuer am Handy oder Enter', 'reward', r); if (c.boost) { r.fx.boostK = r.fx.boost > 0 ? Math.max(r.fx.boostK || 0, COINS.boostK) : COINS.boostK; r.fx.boost = Math.max(r.fx.boost, COINS.boostSecs); this.emit(r.isPlayer ? 'MÜNZ-BOOST! ' + COINS.goal + ' Münzen: ' + COINS.boostSecs + ' s Boost' : r.name + ' hat ' + COINS.goal + ' Münzen: Boost', 'reward', r); } }
      if (tr.sprint && r.isPlayer) this.duelStep(r, dt, lp0, lapPos(r.s), topE);
      if (r.gw) this.gegenwind(r, dt, o, rk);
      // Spur-Zeit alle 10 m
      const k = Math.floor(r.s / 10); while (r.trace.length <= k) r.trace.push(this.t);
      // Effekt-Timer
      for (const key of ['boost', 'shield', 'sog', 'calm', 'tail']) if (r.fx[key] > 0) r.fx[key] = Math.max(0, r.fx[key] - dt);
      this.progress(r);
    }
    if (this.gwOn) this.gwFly(dt);
    if (this.puckOn) {
      for (const r of this.R) { stepSpin(r, dt); if (botWantsFire(r, this.R, dt, Math.random)) this.fire(r); }
      for (const e of stepPucks(this.pucks, dt, this.R, this.traffic, tr.LEN)) {
        const me = e.q && e.q.isPlayer, mine = e.p.owner.isPlayer;
        if (e.kind === 'hit') { if (me || mine) this.emit(me ? 'Getroffen von ' + e.p.owner.name + '!' : 'Treffer: ' + e.q.name + ' trudelt', me ? 'fail' : 'reward', e.q, { puck: true }); if (this.onHit) this.onHit({ item: 'puck', by: e.p.owner, q: e.q }); }
        else if (e.kind === 'shield') { if (me || mine) this.emit(me ? 'Schild hat den Puck abgewehrt' : e.q.name + ' wehrt mit Schild ab', 'info', e.q); if (this.onHit) this.onHit({ item: 'puck', by: e.p.owner, q: e.q, shield: true }); }
        else if (e.kind === 'blocked' && mine) { this.emit('Puck am Lastwagen zerschellt', 'fail', e.p.owner); if (this.onHit) this.onHit({ item: 'puck', by: e.p.owner, q: e.p.target, lost: 'Am Lastwagen zerschellt' }); }
        else if (e.kind === 'fizzle' && mine) { this.emit('Puck verglüht, Ziel nicht erreicht', 'fail', e.p.owner); if (this.onHit) this.onHit({ item: 'puck', by: e.p.owner, q: e.p.target, lost: 'Puck verglüht' }); }
      }
    }
    if (this.f1On) {
      const me = this.R.find(r => r.isPlayer && !r.finished) || (this.sync ? this.R.find(r => !r.finished) : null);
      if (me) {
        if (this.sync ? this.syncTau() >= this.f1At : ((this.f1In -= dt) <= 0 && this.t > 0)) { this.f1In = nextF1In(this.rndF, false); this.f1At += this.f1In; const alive = this.R.filter(q => !q.finished); const tg = this.sync ? alive[Math.floor(this.rndF() * alive.length)] || me : me; const f = spawnF1(tg, tr.lanes, this.rndF, ++this.f1N); f.target = tg; this.f1.push(f); if (this.onF1) this.onF1({ kind: 'spawn', f }); }
        // Bots und der Spieler im Automatik-Modus weichen meist rechtzeitig aus (nicht immer)
        for (const f of this.f1) for (const r of this.R) { if (!r.laneSt || !r.laneSt.auto || r.finished || r.ghost || f.hit.has(r)) continue; const gap = r.s - f.s;
          if (gap > 12 && gap < 75 && r.laneSt.lane === f.lane && Math.random() < dt * 0.9) shiftLane(r.laneSt, r.laneSt.lane === 0 ? 1 : r.laneSt.lane === tr.lanes.length - 1 ? -1 : (Math.random() < 0.5 ? 1 : -1), this.t, tr.lanes, r.lat); }
        for (const e of this.stepF1All(dt, me)) {
          if (e.kind === 'ram') { if (e.r.isPlayer) this.emit(e.shield ? 'F1-Wagen rammt dich zur Seite, das Schild fängt den Stoß ab' : 'Von einem F1-Wagen weggerammt: minus ' + Math.round((1 - F1.slow) * 100) + ' % Tempo', 'fail', e.r); else if (Math.abs(e.r.s - me.s) < 120) this.emit(e.r.name + ' wird von einem F1-Wagen weggerammt', 'info', e.r); }
          if (this.onF1) this.onF1(e);
        }
      }
    }
    if (this.traffic.length) {
      if (this.sync) { const tau = this.syncTau(), H = 1 / 120; let n = 0; while (this.trT + H <= tau && n++ < 50000) { stepTraffic(this.traffic, H, [], tr.LEN, tr.lanes, this.rndT); this.trT += H; } } // feste Schritte nach der Uhr, ohne Rücksicht auf Fahrer: bei allen gleich
      else stepTraffic(this.traffic, dt, this.R, tr.LEN, tr.lanes, Math.random);
    }
    this.lanes(dt, rk);
    // Rangwechsel melden (Überholen)
    const rk2 = this.ranking(); rk2.forEach((r, i) => { const nr = i + 1; if (r.rank !== nr && !r.finished) { if (nr < r.lastRank && this.t - (r.gT || -9) > 2) { r.stats.overtakes++; r.gT = this.t; if (r.isPlayer) this.emit('Überholt! Platz ' + nr, 'pass', r); } } r.lastRank = nr; r.rank = nr; });
    if (this.R.every(r => r.finished) || (this.finishOrder.length && this.finishOrder.some(r => r.isPlayer) && this.R.filter(r => !r.finished).length === 0)) this.done = true;
    // Spieler fertig: Rest läuft noch kurz weiter
    const pl = this.R.find(r => r.isPlayer); if (pl && pl.finished) { this.after += dt; if (this.after > this.afterMax) this.done = true; }
    if (this.done && !this.sealed) this.seal();
  }

  // Runden zählen und Ziel prüfen (für eigene und ferne Fahrer gleich)
  progress(r) {
    const tr = this.track;
    const k = Math.floor(Math.max(0, r.s) / 10); while (r.trace.length <= k) r.trace.push(this.t);
    if (tr.at && !r.finished) { const y = tr.at(r.s, PROG).y || 0; if (r.yPrev != null && y > r.yPrev) r.stats.up = (r.stats.up || 0) + (y - r.yPrev); r.yPrev = y; }   // Höhenmeter (nur bergauf)
    const lap = Math.floor(Math.max(0, r.s) / tr.LEN) + 1;
    if (lap > r.lap && lap <= this.laps) { r.lap = lap; if (r.isPlayer) this.emit('Runde ' + lap + ' von ' + this.laps, 'lap', r); }
    if (r.s >= this.total) { r.finished = true; r.finishT = this.t - (r.s - this.total) / Math.max(r.v, 1); this.finishOrder.push(r); r.place = this.finishOrder.length; r.points = POINTS[Math.min(POINTS.length - 1, r.place - 1)]; this.emit(r.name + ' im Ziel (Platz ' + r.place + ')', 'finish', r); }
  }
  // Sprung über die Lücke: Abflug an der Kante mit ihrer Steigung, Wurfparabel, Landung oder Platsch ins Wasser
  flight(r, dt, lp0, lp1) {
    const tr = this.track, J = tr.jump;
    if (!r.air && lp0 < J.s0 && lp1 >= J.s0 && lp1 - lp0 < 50) { r.air = true; r.y = tr.HS[J.g0]; r.vy = r.v * J.lip; r.jumpS0 = r.s - (lp1 - J.s0); r.jumpRel = r.jt ? r.jr / r.jt : r.last.r; }
    if (!r.air) return;
    r.vy -= G * dt; r.y += r.vy * dt;
    const inGap = lp1 > J.s0 && lp1 < J.s1, road = inGap ? -1e9 : tr.at(r.s, tmpAt).y;
    const short = !inGap && r.y < road - 1.0; // unter der Landekante angekommen: zu kurz, ab in den Fluss
    if (r.y <= road && !short) { r.air = false; r.y = road; const d = r.s - r.jumpS0; r.jumps.push(d); if (r.isPlayer) this.emit('Sprung über den Huangpu: ' + d.toFixed(1).replace('.', ',') + ' m (Anlauf ' + Math.round(r.jumpRel * 100) + ' % FTP)', 'jump', r, { d, rel: r.jumpRel, w: r.jumpRel * r.ftp }); }
    else if (short || (inGap && r.y < J.water)) { r.air = false; r.splash = 1.6; r.v = 0; this.emit(r.isPlayer ? 'Platsch! Zu wenig Schwung im Anlauf (' + Math.round(r.jumpRel * 100) + ' % FTP)' : r.name + ' fällt in den Huangpu', r.isPlayer ? 'splash' : 'fail', r, { rel: r.jumpRel }); }
  }
  // Sprint gegen die Achterbahn (nur für den eigenen Spieler): Start am Anfang der langen Geraden, Ziel am Ende
  duelStep(r, dt, lp0, lp1, topE) {
    const SP = this.track.sprint, len = Math.min(DUEL_LEN, SP.s1 - SP.s0);
    if (!this.duel || (this.duel.done && this.duel.show <= 0)) { if (this.duel && this.duel.done) this.duel = null;
      if (lp0 < SP.s0 && lp1 >= SP.s0 && lp1 - lp0 < 50) { this.duel = startDuel(len, topE, r.v); this.duel.s0 = r.s - (lp1 - SP.s0); this.emit('Die Achterbahn startet neben dir: Sprint über ' + Math.round(len) + ' m!', 'duel-start', r); }
      return; }
    const d = this.duel, was = d.done; stepDuel(d, dt, r.s - d.s0, r.v);
    if (d.done && !was) { const m = d.margin.toFixed(1).replace('.', ','); this.emit(d.win ? 'Achterbahn geschlagen! ' + m + ' s Vorsprung' : 'Die Achterbahn war ' + m + ' s schneller', 'duel', r, { win: d.win, margin: d.margin, t: d.t }); }
    // Sieg gegen die Achterbahn: Boost, als Erster wenig, als Letzter viel
    if (d.done && !was && d.win) { const b = duelBoost(r.p01); r.fx.boost = Math.max(r.fx.boost, b.secs * r.veh.boostMul); r.fx.boostK = b.k; this.emit('Boost für den Sieg: ' + Math.round(b.secs) + ' s' + (r.p01 > 0.6 ? ' (stark, weil du hinten liegst)' : r.p01 < 0.2 ? ' (klein, weil du vorn liegst)' : ''), 'reward', r); }
  }
  // Ferner Fahrer (Online): keine eigene Physik, Position kommt vom Netz (r.net = { s, lat, v, age }), dazwischen Hochrechnung und weiches Nachziehen
  syncTau() { return (performance.now() - this.syncT0) / 1000; }
  // F1-Wagen: online hat jeder Wagen sein eigenes, für alle gleich gewürfeltes Ziel
  stepF1All(dt, me) {
    const tr = this.track; if (!this.sync) return stepF1(this.f1, dt, this.R, this.traffic, tr.LEN, tr.lanes, me);
    const ev = []; for (const f of this.f1.slice()) ev.push(...stepF1([f], dt, this.R, this.traffic, tr.LEN, tr.lanes, f.target && !f.target.finished ? f.target : me));
    for (let i = this.f1.length - 1; i >= 0; i--) if (this.f1[i].gone) this.f1.splice(i, 1); return ev;
  }
  // Feuer eines fernen Fahrers (Online): kommt als Zahl im Feld lap der Positionsmeldung, 1 + Zähler * 8 + (Blei ? 4 : 0) + Nummer des Ziels
  netFire(r, code) {
    const c = Math.round(code) - 1, seq = c >> 3; if (!this.sync || !(c >= 0) || !r.remote || seq === (r.fireSeq || 0)) return false; r.fireSeq = seq;
    const q = this.R[c & 3]; if (!q || q === r || this.t <= 0) return false; r.items = [(c & 4) ? 'blei' : 'puck']; return this.fire(r, q);
  }
  remoteMove(r, dt) {
    const n = r.net; if (!n) { r.v = 0; return; }
    n.age += dt; const tgt = n.s + n.v * Math.min(n.age, 0.5), a = Math.min(1, dt * 8);
    const old = r.lat; r.s += (tgt - r.s) * a; r.lat += (n.lat - r.lat) * a; r.v = n.v; r.latT = r.lat; r.steer = clamp((r.lat - old) / dt / 3, -1, 1) * 0.5;
  }

  // Gegenwind (Idee I-08): zufällige Challenge nach Platz; wer sie schafft, schickt einen Sturm zu allen vor ihm. Kein Vorteil für den Auslöser.
  gegenwind(r, dt, o, rk) {
    const busy = !!(r.goal || r.offer || (r.isPlayer && this.duel && !this.duel.done));
    const ev = stepGW(r.gw, dt, { rank: r.rank, n: rk.length, rel: o.r, busy }, Math.random);
    if (ev.includes('start')) r.gw.startIds = this.R.filter(q => q !== r && !q.finished && !q.remote && q.s > r.s).map(q => q.id);
    for (const e of ev) {
      const ty = r.gw.type;
      if (!r.isPlayer && e !== 'success') continue; // von Bots nur den Erfolg melden, sonst wird die Meldungsleiste voll
      if (e === 'offer') this.emit(r.isPlayer ? 'Gegenwind-Challenge: ' + ty.name : r.name + ' hat eine Gegenwind-Challenge', 'gw-offer', r, { type: ty });
      else if (e === 'start') this.emit(r.isPlayer ? 'Der Sturm lädt: im grünen Bereich bleiben' : r.name + ' lädt einen Sturm', 'gw-start', r, { type: ty });
      else if (e === 'expire') this.emit(r.isPlayer ? 'Challenge verfallen' : r.name + ' lässt die Challenge verfallen', 'gw-expire', r, { type: ty });
      else if (e === 'fail') this.emit(r.isPlayer ? 'Challenge verpasst, kein Sturm' : r.name + ' schafft die Challenge nicht', 'gw-fail', r, { type: ty });
      else if (e === 'success') {
        const ids = pickTargetsWithStart(this.R.filter(q => !q.finished && !q.remote).map(q => ({ id: q.id, pos: q.s, immuneUntil: q.immuneUntil })), r.id, this.t, r.gw.startIds), tg = ids.map(id => this.R.find(q => q.id === id));
        const len = stormDuration(r.rank, rk.length); // je weiter hinten der Auslöser, desto länger der Sturm
        tg.forEach((q, i) => this.gwShots.push({ from: r, to: q, t: 0, dur: 1.1 + i * 0.2, len }));
        // Warum niemand getroffen wird: alle vor ihm schon im Ziel, gerade geschützt, oder wirklich niemand vor ihm
        const ahead = this.R.filter(q => q !== r && !q.remote && (q.s > r.s || (r.gw.startIds || []).includes(q.id)));
        const why = tg.length ? '' : !ahead.length ? 'niemand mehr vor dir' : ahead.every(q => q.finished) ? 'alle vor dir sind schon im Ziel' : 'alle vor dir sind gerade geschützt (eben erst getroffen)';
        this.emit(tg.length ? (r.isPlayer ? 'Sturm (' + Math.round(len) + ' s) ist unterwegs zu ' + tg.map(q => q.name).join(', ') : r.name + ' schickt einen Sturm!') : (r.isPlayer ? 'Geschafft, aber ' + why : r.name + ' schafft die Challenge'), 'gw-success', r, { type: ty, targets: tg, why, len });
      }
    }
  }
  // Der Sturm fliegt sichtbar vom Auslöser zu den Zielen; bei Ankunft beginnt er (Dauer nach Platz des Auslösers)
  gwFly(dt) {
    for (const s of this.gwShots) { s.t += dt; if (s.t >= s.dur && !s.hit) { s.hit = true; if (!s.to.finished && !(s.to.immuneUntil > this.t)) { applyStorm(s.to, this.t, GW, s.len); s.to.stormFrom = s.from; this.emit(s.to.isPlayer ? 'STURM von ' + s.from.name + '! Dein Widerstand steigt' : s.to.name + ' steckt im Sturm', 'gw-hit', s.to, { from: s.from }); } } }
    this.gwShots = this.gwShots.filter(s => !s.hit);
  }
  // Test (Taste S): Sturm auf sich selbst, um ihn zu sehen und am Trainer zu spüren, auch als Letzter. Dauer wie vom Letzten.
  gwSelfTest(r) {
    if (!this.gwOn || !r || r.finished || this.inStorm(r)) return false;
    applyStorm(r, this.t, GW, GW.stormMaxS); r.immuneUntil = this.t; r.stormFrom = { name: 'Test (Taste S)' };
    this.emit(r.isPlayer ? 'Test-Sturm: so fühlt sich der Gegenwind an' : r.name + ' steckt im Sturm', 'gw-hit', r, { from: r.stormFrom, test: true }); return true;
  }

  // Wer beim Abpfiff noch fährt, bekommt Platz und Punkte nach aktuellem Stand
  seal() { this.sealed = true; this.ranking().forEach((r, i) => { if (!r.finished) { r.place = i + 1; r.points = POINTS[Math.min(POINTS.length - 1, i)]; } }); }

  // Aufgaben: Angebote nach Position, Fortschritt, Belohnung
  goals(r, dt, rk) {
    const o = r.last; const z = zoneOf(o.r); const p = r.p01 != null ? r.p01 : 0; const st = strength(p);
    if (r.cool > 0) r.cool -= dt;
    if (!r.goal) {
      if (!this.eventBusy(r)) r.offerIn -= dt;   // während eines anderen Ereignisses läuft die Wartezeit nicht weiter
      if (r.offerIn <= 0 && r.cool <= 0 && !this.eventBusy(r)) {
        const kinds = this.offerKinds(r, p);
        r.offer = { kinds: kinds.map(g => g.id), st, p, born: this.t }; (this.offerLog = this.offerLog || []).push({ p: +p.toFixed(2), k: r.offer.kinds.length, pl: r.isPlayer }); r.offerIn = rnd(OFFER_EVERY[0], OFFER_EVERY[1]);
        if (!r.isPlayer) this.accept(r, kinds[Math.floor(Math.random() * kinds.length)].id);
        else if (r.autoPick) this.accept(r, kinds[Math.floor(Math.random() * kinds.length)].id);
      }
      if (r.offer && r.isPlayer && this.t - r.offer.born > 9) r.offer = null;
      return;
    }
    const g = r.goal, def = GOALS[g.kind];
    if (STEADY_GOALS[g.kind]) {   // ruhige Aufgaben: eigene Logik in steady.js
      if (stepSteady(g, this.steadyCtx(r, dt))) this.reward(r, g);
      else if (g.left <= 0) { r.stats.fails++; if (r.isPlayer) this.emit(def.name + ' verpasst', 'fail', r); r.goal = null; r.cool = FAIL_COOLDOWN; }
      return;
    }
    g.left -= dt;
    if (g.kind === 'sprint') { if (o.r >= 1.2) g.prog += dt; else g.prog = Math.max(0, g.prog - dt * 0.5); g.need = r.veh.sprintNeed; }
    else if (g.kind === 'interval') { if (z === 4) g.prog += dt; else g.prog = Math.max(0, g.prog - dt * 0.7); g.need = 30; }
    else { if (g.kind === 'cadence') { const pk = curveAt(engineFor(r.veh.id), 0, r.grade || 0, null, this.easy).peak; if (Math.abs(pk - g.cadT) > 3.5) g.cadT = Math.round(pk / 5) * 5; }   // das Ziel wandert mit der Steigung, in 5er-Schritten
      const inR = Math.abs(o.cad - g.cadT) <= g.band && r.v > 6; if (inR) g.prog += dt; else g.prog = Math.max(0, g.prog - dt * 0.5); g.need = 18; }
    g.ok = g.kind === 'sprint' ? o.r >= 1.2 : g.kind === 'interval' ? z === 4 : Math.abs(o.cad - g.cadT) <= g.band;
    if (g.prog >= g.need) this.reward(r, g);
    else if (g.left <= 0) { r.stats.fails++; if (r.isPlayer) this.emit(def.name + ' verpasst', 'fail', r); r.goal = null; r.cool = FAIL_COOLDOWN; }
  }
  // Läuft gerade ein anderes Ereignis, das die Aufmerksamkeit braucht? Dann kommt kein Angebot (Entzerren, Stage 0.18.0).
  // Gegenwind-Challenge oder Sturm, Sprung (Anlauf, Flug, Platsch), Achterbahn-Sprint (nur der Spieler) samt kurzem Vorlauf davor.
  eventBusy(r) {
    const tr = this.track, lp = ((r.s % tr.LEN) + tr.LEN) % tr.LEN;
    if (r.gw && (r.gw.phase !== 'idle' || this.inStorm(r))) return true;
    if (r.air || r.splash > 0) return true;
    const J = tr.jump; if (J) { const to = (J.s0 - lp + tr.LEN) % tr.LEN; if (to < APPROACH + EVENT_GAP * Math.max(r.v, 8) || (lp > J.s0 && lp < J.s1 + 40)) return true; }
    if (r.isPlayer && tr.sprint) { const SP = tr.sprint, to = (SP.s0 - lp + tr.LEN) % tr.LEN; if (to < EVENT_GAP * Math.max(r.v, 8) || (this.duel && !this.duel.done)) return true; }
    return false;
  }
  // Umgebung für ruhige Aufgaben: Messwerte des Fahrers und Abstände zu den anderen
  steadyCtx(r, dt) {
    const others = this.R.filter(q => q !== r && !q.finished).map(q => ({ ds: q.s - r.s, r: q.remote ? null : (q.last ? q.last.r : 0) }));
    return { o: r.last, v: r.v, dt: dt || 0, t: this.t, others };
  }
  // Welche Aufgaben werden angeboten? Das Zielmodell (account/plan.js) wählt das Band (ruhig, mittel, hart); so passiert nicht alles gleichzeitig.
  offerKinds(r, p) {
    const W = this.weights || (this.weights = hooks.weights());
    const byBand = b => Object.values(GOALS).filter(g => g.band === b && p >= g.minP - 1e-6 && !STEADY_GOALS[g.id]);
    const band = pickKind(W, Math.random);
    let kinds = band === 'steady' ? [] : byBand(band);
    if (!kinds.length && band === 'hard') kinds = byBand('tempo');
    if (!kinds.length) kinds = steadyOffers(this.steadyCtx(r, 0), Math.random, 3, r.lastKind).map(id => GOALS[id]);
    // Ruhige Serie (Grand Prix der Sonntagsfahrt): keine Sprints und Intervalle, nur Kadenz und ruhige Aufgaben (Kevin, 08.12.2026: „keinen sprint bitte“)
    if (this.quiet) { kinds = kinds.filter(g => g.id === 'cadence' || STEADY_GOALS[g.id]); if (!kinds.length) kinds = steadyOffers(this.steadyCtx(r, 0), Math.random, 3, r.lastKind).map(id => GOALS[id]); }
    return kinds;
  }
  calmStep(r, dt, inZone, o) {
    const Z = this.calm, z = zoneOfKind(Z.kind), cadT = r.type && r.type.cad ? Math.round(r.type.cad) : 90, lp = ((r.s % this.track.LEN) + this.track.LEN) % this.track.LEN;
    r.cadT = cadT;
    // Bots: Kadenz folgt ihrem Gangmodell; im Mühlentakt zählt bei ihnen die gleichmäßige Leistung (sonst schafften sie es nie)
    const cad = z.band && !r.isPlayer ? (o.r >= 0.55 && o.r <= 0.85 ? cadT : cadT + 20) : o.cad;
    const ev = stepCalm(r.cz, dt, { inZone, rel: o.r, cad, cadT, lp }, Z);
    for (const e of ev) {
      if (e === 'enter') { if (r.isPlayer) this.emit(z.name + ': ' + zoneTask(z, cadT), 'calm-in', r); }
      else if (e === 'cp-ok' || e === 'cp-miss') { if (r.isPlayer) this.emit(e === 'cp-ok' ? 'Kehre ruhig genommen (' + r.cz.cpOk + ')' : 'Kehre zu unruhig', 'calm-cp', r, { ok: e === 'cp-ok', n: r.cz.cpN }); }
      else if (e === 'ok') { r.fx.tail = CALM.tailS; r.stats.zone = (r.stats.zone || 0) + 1; this.emit(r.isPlayer ? 'Geschafft! Rückenwind für ' + CALM.tailS + ' s' : r.name + ' hat Rückenwind', 'calm-ok', r); }
      else if (e === 'fail' && r.isPlayer) this.emit('Diesmal kein Rückenwind (' + Math.round(r.cz.tOk) + ' von ' + CALM.needS + ' s im Bereich)', 'calm-fail', r);
    }
  }
  accept(r, kind) {
    if (!r.offer || r.goal || r.offer.kinds.indexOf(kind) < 0) return false;
    const def = GOALS[kind]; const g = { kind, prog: 0, need: 1, left: def.win, st: r.offer.st, p: r.offer.p, ok: false };
    if (kind === 'cadence') { g.cadT = Math.round(curveAt(engineFor(r.veh.id), 0, r.grade || 0, null, this.easy).peak / 5) * 5; g.band = 8; }   // Ziel = beste Drehzahl des Motors (seit 0.20.0)
    if (STEADY_GOALS[kind]) startSteady(g, rnd);
    r.lastKind = kind; r.goal = g; r.offer = null; if (r.isPlayer) this.emit(def.name + ' gestartet', 'goal', r); return true;
  }
  reward(r, g) {
    const def = GOALS[g.kind], v = r.veh, steady = !!STEADY_GOALS[g.kind], st = steady ? steadyStrength(g.p || 0) : g.st; r.stats.goals++; r.stats[g.kind] = (r.stats[g.kind] || 0) + 1;
    let msg = '';
    if (g.kind === 'sprint') { r.fx.boost = 3.2 * v.boostMul * (0.5 + st * 0.6); r.fx.boostK = 0.5 + 0.7 * st; }
    else if (g.kind === 'interval') { r.fx.shield = 8 * v.shieldMul * (0.5 + st * 0.6); r.fx.shieldK = 0.5 + 0.9 * st; }
    else if (def.reward === 'Gelassenheit') { r.fx.calm = CALM_SECS * st; r.fx.calmK = st; msg = ' · +' + Math.round(CALM_GAIN * st * 100) + ' % Tempo für ' + Math.round(r.fx.calm) + ' s'; }
    else if (steady) { r.fx.sog = SOG_SECS_STEADY * st; msg = ' · Windschatten für ' + Math.round(r.fx.sog) + ' s'; }
    else { r.fx.sog = 8 * (0.5 + st * 0.6); }
    this.emit(r.name + ': ' + def.reward + msg + (!steady && st < 0.6 ? ' (schwach)' : st > 1.1 ? ' (stark)' : ''), 'reward', r);
    r.goal = null; r.cool = REWARD_COOLDOWN;
  }

  // Plasma-Puck abfeuern (Spieler per Handy oder Enter, Bots selbst)
  // Teil abfeuern (Spieler per Handy oder Enter, Bots selbst). want: gewähltes Ziel oder null (dann der nächste Fahrer).
  // onHit({ item, by, q, shield }) meldet Treffer an die Anzeige (Fenster im Spiel und am Handy).
  fire(r, want) {
    if (!this.puckOn || this.t <= 0) return false;
    const u = useItem(this.pucks, r, this.R, want || null); if (!u) return false;
    if (u.kind === 'none') { if (r.isPlayer) this.emit('Kein Mitfahrer mehr im Rennen', 'info', r); return false; }
        const me = u.q.isPlayer;    if (this.sync && r.isPlayer) { r.fireSeq = ((r.fireSeq || 0) + 1) % 8; r.netCode = 1 + r.fireSeq * 8 + (u.kind === 'puck' ? 0 : 4) + (Math.max(0, this.R.indexOf(u.q)) & 3); }

    if (u.kind === 'puck' && r.isPlayer) this.emit('Puck fliegt auf ' + u.q.name, 'info', r);
    if (u.kind === 'blei') { if (r.isPlayer || me) this.emit(r.isPlayer ? 'Blei-Anhänger an ' + u.q.name + ' (' + BLEI.secs + ' s)' : r.name + ' hängt dir einen Blei-Anhänger an!', r.isPlayer ? 'reward' : 'fail', u.q); if (this.onHit) this.onHit({ item: 'blei', by: r, q: u.q }); }
    if (u.kind === 'blei-shield') { if (r.isPlayer || me) this.emit(u.q.name + ' wehrt den Blei-Anhänger mit Schild ab', 'info', u.q); if (this.onHit) this.onHit({ item: 'blei', by: r, q: u.q, shield: true }); }
    return true;
  }
  // Blick auf jede Spur für Fahrer r: freie Meter bis zum nächsten Hindernis (Fahrer oder Schleicher), dessen Tempo, Platz daneben
  laneLook(r) {
    const tr = this.track, L = tr.lanes, out = L.map(() => ({ gap: 999, v: 99, side: true }));
    const see = (ds, len, lat, v) => { for (let k = 0; k < L.length; k++) { if (Math.abs(lat - L[k]) > 2.3) continue; const o = out[k], half = len / 2;
      if (ds - half > 0.5 && ds - half < o.gap) { o.gap = ds - half; o.v = v; } if (ds + half > -7 && ds - half < 5) o.side = false; } };
    for (const q of this.R) if (q !== r && !q.finished && !q.remote && !q.ghost) see(q.s - r.s, 2, q.lat, q.v);
    for (const q of this.traffic) see(wrapRel(q.s - r.s, tr.LEN), q.len, q.lat, q.v);
    return out;
  }
  // Spur der nächsten noch nicht geholten Münzreihe in 30 bis 90 m (für die Bots), sonst -1
  coinLane(r) {
    if (!this.coins || !r.coin) return -1; const LEN = this.track.LEN, lap = Math.floor(r.s / LEN), w = r.s - lap * LEN;
    for (const c of this.coins) { const d = ((c.s - w) % LEN + LEN) % LEN; if (d > 30 && d < 90 && this.t >= c.until) return c.lane; }
    return -1;
  }
  // Spurwechsel, Überholen, weiche Trennung
  lanes(dt, rk) {
    const tr = this.track, maxL = tr.ROAD - 1.7;
    for (const r of this.R) {
      if (r.remote) continue;
      let want = r.pref != null ? r.pref : 0, block = null;
      // Feste Spuren (laneMode): kein freies Ausweichen. Bots und der Spieler im Automatik-Modus wechseln per laneAI nach kurzer
      // Reaktionszeit, wer selbst wählt (Handy, Pfeiltasten), wechselt nur auf Befehl. Wer blockiert ist, bleibt dahinter (Windschatten).
      const own = r.laneSt && tr.lanes;
      if (own) {
        if (r.laneSt.lane == null) r.laneSt.lane = nearestLane(tr.lanes, r.lat);
        const look = this.laneLook(r);
        r.blocked = look[r.laneSt.lane].gap < 10;
        if (r.laneSt.auto && this.t > 0 && !(r.sc && r.sc.phase)) laneAI(r.laneSt, look, r.v, dt, this.t, tr.lanes, r.lat, Math.random, this.coinLane(r));
        want = tr.lanes[r.laneSt.lane];
      }
      if (!own) for (const q of this.R) {
        if (q === r || q.finished) continue;
        const ds = q.s - r.s;
        if (ds > 0.5 && ds < 22 && Math.abs(q.lat - r.lat) < 2.6 && (q.v < r.v + 1.5 || ds < 8)) { block = q; break; }
      }
      // Schleicher früh umfahren (Bots und Spieler, solange er die Spur nicht selbst wählt)
      if (!own && !block) for (const q of this.traffic) { const ds = wrapRel(q.s - r.s, tr.LEN) - q.len / 2; if (ds > 0 && ds < 30 && Math.abs(q.lat - r.lat) < 2.8 && q.v < r.v + 1) { block = q; break; } }
      // Ausweichen mit Gedächtnis: Die gewählte Seite bleibt, solange derselbe Vordermann im Weg ist, und noch 0,8 s danach (kein Hin und Her)
      if (block) {
        if (r.passQ !== block || r.passSide == null) { const left = block.lat + 2.9, right = block.lat - 2.9; r.passSide = (Math.abs(left) <= maxL && (Math.abs(right) > maxL || Math.abs(left - r.lat) <= Math.abs(right - r.lat))) ? 1 : -1; r.passQ = block; }
        r.passHold = 0.8; r.passing = this.t;
      } else if (r.passHold > 0) r.passHold -= dt; else { r.passQ = null; r.passSide = null; }
      if (!own && r.passQ && r.passSide != null) want = clamp(r.passQ.lat + 2.9 * r.passSide, -maxL, maxL);
      r.latT = want;
      // weich lenken: Seitentempo folgt dem Ziel gedämpft statt sprunghaft; eigene Spurwahl reagiert flotter (etwa 1 s pro Spur)
      const vMax = own ? 4.2 : 2.6, vT = clamp((r.latT - r.lat) * (own ? 3 : 2.2), -vMax, vMax); r.latV = (r.latV || 0) + (vT - (r.latV || 0)) * Math.min(1, dt * 6);
      const d = r.latV * dt; r.lat = clamp(r.lat + d, -maxL, maxL);
      r.steer = clamp(d / dt / 3, -1, 1) * 0.5 + clamp(tr.at(r.s).ks * r.v * 1.4, -1, 1) * 0.7;
      r.alat = tr.at(r.s).ks * r.v * r.v * -0.5;
    }
    // Schleicher: wer auffährt, bleibt dahinter (kein Durchfahren); seitlich wird er sanft weggeschoben
    for (const q of this.traffic) for (const r of this.R) {
      if (r.finished || r.remote || r.air || r.splash > 0 || r.ghost) continue;
      const ds = wrapRel(q.s - r.s, tr.LEN), dl = r.lat - q.lat, reach = q.len / 2 + 2.1;
      if (Math.abs(ds) < reach && Math.abs(dl) < 2.4) {
        if (ds > 0 && Math.abs(dl) < 1.6) { const dv = r.v - q.v; if (dv > 0.6 && this.t - (r.bumpAt || -9) > 0.8) { r.bumpAt = this.t; if (this.onBump) this.onBump({ back: r, front: q, dv }); } r.v = Math.min(r.v, q.v * 0.995); r.s -= reach - ds - 0.02; }
        else r.lat += Math.sign(dl || 1) * Math.min(2.4 - Math.abs(dl), 3 * dt);
      }
    }
    // Weiche Kollision: überlappende Fahrer werden getrennt, der hintere nimmt Tempo raus
    for (let i = 0; i < this.R.length; i++) for (let j = i + 1; j < this.R.length; j++) {
      const a = this.R[i], b = this.R[j]; if (a.ghost || b.ghost) continue; /* in der Parkbucht: zählt nicht als Hindernis */ if (a.finished || b.finished || a.remote || b.remote || a.air || b.air || a.splash > 0 || b.splash > 0) continue;
      const ds = a.s - b.s, dl = a.lat - b.lat;
      if (Math.abs(ds) < 4.2 && Math.abs(dl) < 2.0) {
        const back = ds < 0 ? a : b, front = ds < 0 ? b : a;
        const dv = back.v - (front.v * 0.995 + 0.2); if (dv > 0.6 && this.t - (back.bumpAt || -9) > 0.8) { back.bumpAt = this.t; if (this.onBump) this.onBump({ back, front, dv }); } // Rempler: Ton und Funken (main.js)
        back.v = Math.min(back.v, front.v * 0.995 + 0.2); back.s = Math.min(back.s, front.s - 4.2 + 0.02);
        // seitlich sanft auseinander (pro Sekunde, nicht pro Schritt), Richtung bei gleicher Spur fest nach Startnummer
        const dir = Math.abs(dl) > 0.05 ? Math.sign(dl) : (a.num < b.num ? 1 : -1), push = Math.min(2.0 - Math.abs(dl), 3 * dt) * 0.5 * dir; a.lat += push; b.lat -= push;
      }
    }
  }
}

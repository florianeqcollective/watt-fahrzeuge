import { REF, VEHICLES, cadenceEfficiency } from './model.js';
import { GATE_TYPES } from './challenges.js';
import { stepMove } from './physics.js';
import { botDecide, newBotMind } from './bots.js';
import { makeRng } from './rng.js';

const HUMAN_WP = 80; // geschätzte Reserve für die Anzeige, begrenzt Menschen NICHT

/**
 * Rennen auf einer Challenge-Strecke. Reine Logik ohne Browser: wird im Spiel, in der Demo und in Tests genutzt.
 *
 * mode 'fair'  : jeder wird auf den Referenzfahrer umgerechnet (Leistung relativ zur eigenen FTP).
 *                Entscheidend sind Pacing, Sprints und Bonus-Tore, nicht die Beine. (ADR-0002)
 * mode 'real'  : echte Werte (Gewicht, Watt), für Vergleiche und Simulation.
 *
 * entrants: [{ id, name, color, human?, vehicle (Index), body:{mass,ftp,cda}, ai? }]
 */
export class Race {
  constructor({ challenge, entrants, mode = 'fair', seed = 1 }) {
    this.challenge = challenge;
    this.track = challenge.track;
    this.mode = mode;
    this.rng = makeRng(seed);
    this.time = 0;
    this.events = [];
    this.running = false;
    this.entrants = entrants.map((e, lane) => ({
      ...e,
      lane,
      st: { v: 0, x: 0 },
      finish: null,
      effects: [],
      collected: new Set(),
      progress: new Map(),
      mind: e.ai ? newBotMind(e.ai, challenge, this.rng) : null,
      rel: 0,
      cad: 0,
      power: 0,
      eff: 1,
      w: e.ai ? e.ai.wp : HUMAN_WP,
      wmax: e.ai ? e.ai.wp : HUMAN_WP,
      ts: 0,
    }));
  }

  start() {
    this.running = true;
  }

  /** @param {Object<string,{power:number,cadence:number}>} inputs Eingaben für menschliche Fahrer nach id */
  step(dt, inputs = {}) {
    if (!this.running) return;
    this.time += dt;
    for (const e of this.entrants) {
      if (e.finish !== null) continue;
      this.#stepEntrant(e, dt, inputs[e.id]);
      if (e.st.x >= this.track.length) {
        e.finish = this.time;
        this.events.push({ t: this.time, id: e.id, type: 'finish' });
      }
    }
    if (this.entrants.every((e) => e.finish !== null)) this.running = false;
  }

  #stepEntrant(e, dt, input) {
    const veh = VEHICLES[e.vehicle];
    const x = e.st.x;
    const grade = this.track.grade(x);
    let rel;
    let cad;
    if (e.ai) {
      const d = botDecide(
        e.ai, e.mind,
        { distance: x, grade, length: this.track.length, gates: this.challenge.gates, collected: e.collected, reserve: e.w },
        dt, this.rng,
      );
      rel = this.#limit(e, d.pct, dt);
      cad = d.cad;
    } else {
      rel = Math.max(0, (input?.power ?? 0) / e.body.ftp);
      cad = input?.cadence ?? 0;
      this.#limit(e, rel, dt, true);
    }
    e.rel = rel;
    e.cad = cad;

    // Boni ablaufen lassen
    let powerMul = 1;
    let dragMul = 1;
    let massMul = 1;
    e.effects = e.effects.filter((f) => (f.left -= dt) > 0);
    for (const f of e.effects) {
      powerMul *= f.power ?? 1;
      dragMul *= f.drag ?? 1;
      massMul *= f.mass ?? 1;
    }

    const eff = cadenceEfficiency(veh, cad);
    e.eff = eff;
    let body;
    let power;
    if (this.mode === 'fair') {
      body = { mass: REF.mass * massMul, cda: REF.cda };
      power = REF.ftp * rel * powerMul * eff;
    } else {
      body = { mass: e.body.mass * massMul, cda: e.body.cda };
      power = rel * e.body.ftp * powerMul * eff;
    }
    e.power = power;
    stepMove(body, veh, e.st, power, dt, grade, { drag: dragMul });

    this.#gates(e, rel, cad, dt);
  }

  /** Anaerobe Reserve (in FTP-Sekunden) und Spitzenleistung. Menschen: nur Anzeige, keine Begrenzung. */
  #limit(e, rel, dt, display = false) {
    let p = Math.max(0, rel);
    const ai = e.ai;
    if (!display) {
      if (p > 1.2) e.ts += dt;
      else if (p < 1.05) e.ts = 0;
      const cap = 1 + (ai.peak - 1) * Math.exp(-e.ts / ai.tau);
      p = Math.min(p, cap);
    }
    if (p > 1) {
      e.w -= (p - 1) * dt;
      if (e.w <= 0) {
        e.w = 0;
        if (!display) p = Math.min(p, 1);
      }
    } else {
      e.w = Math.min(e.wmax, e.w + ((1 - p) * (e.wmax - e.w)) / e.wmax * dt);
    }
    return p;
  }

  #gates(e, rel, cad, dt) {
    const gates = this.challenge.gates;
    for (let i = 0; i < gates.length; i++) {
      if (e.collected.has(i)) continue;
      const g = gates[i];
      if (e.st.x < g.at || e.st.x > g.at + g.len) continue;
      const type = GATE_TYPES[g.type];
      if (!type.test(rel, cad)) continue;
      const prog = (e.progress.get(i) ?? 0) + dt;
      e.progress.set(i, prog);
      if (prog >= type.need) {
        e.collected.add(i);
        e.effects = e.effects.filter((f) => f.kind !== g.type);
        e.effects.push({ kind: g.type, left: type.effect.seconds, ...type.effect });
        this.events.push({ t: this.time, id: e.id, type: 'gate', gate: i, kind: g.type, name: type.name });
      }
    }
  }

  /** Rangfolge: Fertige nach Zeit, danach nach Strecke. */
  ranking() {
    return [...this.entrants].sort((a, b) => {
      if (a.finish !== null && b.finish !== null) return a.finish - b.finish;
      if (a.finish !== null) return -1;
      if (b.finish !== null) return 1;
      return b.st.x - a.st.x;
    });
  }
}

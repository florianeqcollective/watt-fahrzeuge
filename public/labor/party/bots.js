// Fahrer-Gehirn: erzeugt realistische Leistung, Kadenz, Drehmoment und Schaltvorgänge.
// Gleicher Code für Bots und den Auto-Fahrer des Spielers; mit echtem Trainer kommen Leistung und Kadenz vom Gerät (ctx.real).
import { GEARS } from './config.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Geglättetes Zufallsrauschen (Ornstein-Uhlenbeck)
class Noise { constructor(tau, amp) { this.tau = tau; this.amp = amp; this.x = 0; } step(dt) { this.x += (-this.x / this.tau) * dt + this.amp * Math.sqrt(2 * dt / this.tau) * (Math.random() * 2 - 1) * 1.7; return this.x; } }

export class Brain {
  constructor(type, opts) {
    opts = opts || {};
    this.t = type; this.ftp = opts.ftp || type.ftp; this.wp = type.wp * 1000; this.wbal = this.wp;
    this.gear = 0; this.shiftCd = 0; this.dip = 0; this.dipLen = 0.4;
    this.cad = 0; this.watts = 0; this.torque = 0; this.r = 0;
    this.nW = new Noise(2.5, 0.025); this.nC = new Noise(3, 1.6);
    this.burst = 0; this.burstR = 0; this.afterCorner = 0; this.prevCoast = false; this.cadPref = type.cad;
    this.manual = null; this.target = null; this.sprintCd = 6 + Math.random() * 20; this.out = { watts: 0, cad: 0, torque: 0, r: 0, gear: 0, shifted: false, wbal: 1 };
  }
  // Wunschgang für Wunschkadenz bei Geschwindigkeit v
  gearFor(v, cad) { let best = 0, e = 1e9; for (let i = 0; i < GEARS.length; i++) { const c = v * 60 / GEARS[i]; const d = Math.abs(c - cad); if (d < e) { e = d; best = i; } } return best; }
  // ctx: { v, kAhead, goal (aktive Aufgabe oder null), rank01, behind (s hinter Gruppe), start (bool), manualR, real }
  update(dt, ctx) {
    const T = this.t, v = ctx.v, o = this.out; o.shifted = false;
    // Echter Trainer: Leistung und Kadenz kommen vom Gerät, das Modell rechnet nur Drehmoment und W'-Haushalt
    if (ctx.real) {
      const w = Math.max(0, ctx.real.watts), over = w - this.ftp;
      if (over > 0) this.wbal = Math.max(0, this.wbal - over * dt); else this.wbal = Math.min(this.wp, this.wbal + (-over) * dt * 0.18);
      this.watts += (w - this.watts) * Math.min(1, dt * 8); this.cad += (ctx.real.cad - this.cad) * Math.min(1, dt * 8); this.r = this.watts / this.ftp;
      const om = Math.max(this.cad, 20) * Math.PI / 30; this.torque = this.watts / om;
      o.watts = this.watts; o.cad = this.cad; o.torque = this.torque; o.r = this.r; o.gear = 0; o.wbal = this.wbal / this.wp; o.force = this.torque / 0.1725;
      return o;
    }
    // 1) Zielleistung (Anteil der FTP)
    let rT;
    if (ctx.manualR != null) rT = ctx.manualR;
    else {
      rT = T.pace;
      // Kurven: kein Rollenlassen mehr, die Leistung bleibt auch in Kurven (Kevin, 06.12.2026: kein automatisches Bremsen, Tempo folgt den Watt)
      // Aufgaben: gezielt erfüllen
      const g = ctx.goal;
      if (g) {
        if (g.kind === 'gw') rT = g.aim; // Gegenwind-Challenge (I-08): Mitte des Bands bzw. etwas über der Sprintschwelle
        else if (g.kind === 'sprint') rT = 1.75 + 0.35 * T.sprint;
        else if (g.kind === 'interval') rT = 0.985;
        else if (g.kind === 'cadence') this.cadPref = g.cadT;
      } else this.cadPref = ctx.cadHint != null ? 0.65 * ctx.cadHint + 0.35 * T.cad : T.cad;   // Bots kennen ihren Motor: Wunschkadenz zieht zur besten Drehzahl (Stage 0.19.0)
      // Spontane kurze Antritte, wenn hinten oder sprintfreudig
      this.sprintCd -= dt; if (this.sprintCd <= 0) { this.sprintCd = 14 + Math.random() * 30 - T.sprint * 8; if (!g && Math.random() < 0.25 + T.sprint * 0.5 + ctx.rank01 * 0.2) { this.burst = 3 + Math.random() * 6; this.burstR = 1.25 + T.sprint * 0.55; } }
      if (this.burst > 0 && !(g && g.kind === 'gw')) { this.burst -= dt; rT = Math.max(rT, this.burstR); }
      if (ctx.start) rT = Math.max(rT, 1.5);
    }
    // 2) W'-Haushalt (Anaerobe Reserve): über FTP leert, darunter füllt
    const wNow = this.watts, over = wNow - this.ftp;
    if (over > 0) this.wbal = Math.max(0, this.wbal - over * dt); else this.wbal = Math.min(this.wp, this.wbal + (-over) * dt * 0.18);
    const wf = this.wbal / this.wp;
    if (wf < 0.12) rT = Math.min(rT, 0.97 - (0.12 - wf) * 1.2);
    if (ctx.manualR == null && wf < 0.3 && !ctx.start) rT = Math.min(rT, 1.1);
    // 3) Leistung: träge Anpassung + Rauschen + Schaltpause
    rT = Math.max(0, rT);
    const rate = rT > this.r ? (rT > 1.3 ? 4.5 : 2.2) : 2.8;       // Antritt geht schnell, Nachlassen etwas langsamer
    this.r += (rT - this.r) * Math.min(1, dt * rate);
    let rN = this.r * (1 + this.nW.step(dt)); if (rN < 0) rN = 0;
    if (this.dip > 0) { this.dip -= dt; rN *= 0.45 + 0.55 * (1 - Math.sin(Math.PI * clamp(this.dip / this.dipLen, 0, 1))); }
    this.watts = rN * this.ftp; o.r = rN;
    // 4) Kadenz folgt aus Geschwindigkeit und Gang; Wunschkadenz steigt mit der Leistung
    const want = this.cadPref + clamp((this.r - 0.8) * 22, -10, 28);
    let cadNow = v * 60 / GEARS[this.gear];
    this.shiftCd -= dt;
    if (this.shiftCd <= 0) {
      let g2 = this.gear;
      if (cadNow > want + 12 && g2 < GEARS.length - 1) g2++;
      else if (cadNow < want - 14 && g2 > 0) g2--;
      // Weit daneben (z. B. nach dem Start): gleich mehrere Gänge springen
      if (Math.abs(cadNow - want) > 30) g2 = this.gearFor(v, want);
      if (ctx.manualR == null && ctx.goal && ctx.goal.kind === 'cadence') g2 = this.gearFor(v, ctx.goal.cadT);
      if (g2 !== this.gear) { const big = Math.abs(g2 - this.gear) > 1; this.gear = g2; this.shiftCd = big ? 0.5 : 0.8; this.dip = this.dipLen = 0.35; o.shifted = true; }
    }
    cadNow = v * 60 / GEARS[this.gear] + this.nC.step(dt);
    if (v < 2) cadNow = Math.min(cadNow, 25 + this.r * 40);   // aus dem Stand: erst Kraft, dann Drehzahl
    this.cad = this.cad + (cadNow - this.cad) * Math.min(1, dt * 7);
    // 5) Drehmoment an der Kurbel (Nm) = Leistung / Winkelgeschwindigkeit; Kraft am Pedal bei 17,5 cm Kurbel
    const omega = Math.max(this.cad, 20) * Math.PI / 30;
    this.torque = this.watts / omega;
    o.watts = this.watts; o.cad = this.cad; o.torque = this.torque; o.gear = this.gear + 1; o.wbal = wf;
    o.force = this.torque / 0.1725;
    return o;
  }
}

// Realistische Beispielzusammenhänge zum Nachlesen und für Tests: Leistung = Drehmoment × Winkelgeschwindigkeit
export function cadenceCurve(ftp, r) { const out = []; for (let c = 50; c <= 130; c += 10) out.push({ cad: c, nm: +(ftp * r / (c * Math.PI / 30)).toFixed(1) }); return out; }

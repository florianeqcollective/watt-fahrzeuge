/** Simulator: Tastatur und Regler ersetzen den Trainer (zum Testen ohne Gerät). */
export class Simulator {
  constructor() {
    this.targetPower = 0;
    this.targetCadence = 0;
    this.power = 0;
    this.cadence = 0;
    this.keys = {};
    this.demoDriver = false;
    this.demoTime = 0;
    this.ftp = 200;
  }

  attachKeyboard(target = window) {
    target.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    });
    target.addEventListener('keyup', (e) => {
      this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
    });
  }

  /** Schleife des Demo-Fahrers (nur Simulator): 80 s Z2, Sprint, Erholung, Ausrollen. */
  #demoProfile(t) {
    const c = t % 80;
    if (c < 40) return [0.75 * (1 + 0.05 * Math.sin(t * 0.7)), 88];
    if (c < 50) return [2.0, 105];
    if (c < 60) return [0.6, 82];
    if (c < 68) return [0, 0];
    return [0.82, 90];
  }

  update(dt) {
    const k = this.keys;
    let tp;
    let tc;
    if (this.demoDriver) {
      this.demoTime += dt;
      const [p, c] = this.#demoProfile(this.demoTime);
      tp = p * this.ftp;
      tc = c;
      this.targetPower = tp;
      this.targetCadence = tc;
    } else {
      if (k.ArrowUp || k.w) this.targetPower = Math.min(1500, this.targetPower + 150 * dt);
      if (k.ArrowDown || k.s) this.targetPower = Math.max(0, this.targetPower - 150 * dt);
      if (k.ArrowRight || k.d) this.targetCadence = Math.min(140, this.targetCadence + 30 * dt);
      if (k.ArrowLeft || k.a) this.targetCadence = Math.max(0, this.targetCadence - 30 * dt);
      tp = this.targetPower + (k[' '] ? 400 : 0);
      tc = this.targetCadence;
      if (tp > 0 && tc < 30 && !(k.ArrowLeft || k.a)) tc = Math.max(tc, 30);
    }
    this.power += (tp - this.power) * (1 - Math.exp(-dt / 0.7));
    this.cadence += (tc - this.cadence) * (1 - Math.exp(-dt / 0.9));
    if (tp === 0 && this.power < 5) this.power = 0;
    if (tc === 0 && this.cadence < 3) this.cadence = 0;
    return { power: this.power, cadence: this.cadence };
  }
}

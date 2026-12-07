// Widerstand am Trainer folgt der Steigung der Strecke (Flo, 07.12.2026: „kann es sein, dass der Trainer nicht umgestellt wird, also dass es kein Feedback gibt?“).
// Bisher änderte nur der Gegenwind (Yas Marina) den Widerstand, und nur mit Steuerung; sonst blieb er, wie er war.
// Jetzt: bergauf wird es schwerer, bergab leichter, über die FTMS-Simulation (siehe Trainer.setSim). Reine Rechnung, testbar ohne Browser.
// ALLE Zahlen sind Vorschläge von Claude, mit echtem Trainer NICHT geprüft: factor 0,7 mildert die Streckensteigung (Strecken haben bis 6 bzw. 10 %),
// die Grenzen halten den Widerstand erträglich, die Zeiten halten die Funkverbindung ruhig (nicht ständig schreiben).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const FEEL = { factor: 0.7, min: -3, max: 6, tau: 1.5, everyS: 1.2, resendS: 4, delta: 0.4 };

// Steigung der Strecke (Anteil, 0,06 = 6 %) -> Steigung am Trainer in %
export const feelGrade = (g, c = FEEL) => clamp(g * 100 * c.factor, c.min, c.max);

export class Feel {
  constructor(c = FEEL) { this.c = c; this.reset(); }
  reset() { this.cur = 0; this.at = null; this.sentGrade = null; this.sentT = -99; this.used = false; }
  // now in Sekunden, g = Steigung der Strecke unter dem Fahrer (Anteil). Liefert die zu sendende Steigung in % oder null (jetzt nichts senden).
  next(now, g) {
    const c = this.c, tgt = feelGrade(g, c), dt = this.at == null ? 0 : Math.min(0.5, Math.max(0, now - this.at)); this.at = now;
    this.cur += (tgt - this.cur) * (1 - Math.exp(-dt / c.tau));
    const due = now - this.sentT >= c.everyS && (this.sentGrade == null || Math.abs(this.cur - this.sentGrade) >= c.delta || now - this.sentT >= c.resendS);
    return due ? Math.round(this.cur * 10) / 10 : null;
  }
  // Nach erfolgreichem Senden aufrufen
  sent(now, grade) { this.sentGrade = grade; this.sentT = now; this.used = true; }
}

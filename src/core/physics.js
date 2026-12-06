import { G, RHO, ETA, BIKE_MASS, CRR0 } from './model.js';

/**
 * Ein Zeitschritt der Längsdynamik.
 * @param {{mass:number,cda:number}} body Fahrer (Masse kg, CdA m²), bereits ggf. normiert
 * @param {{mass:number,cda:number,crr:number}} veh Fahrzeug
 * @param {{v:number,x:number}} st Zustand (Tempo m/s, Strecke m), wird verändert
 * @param {number} power Leistung W am Pedal
 * @param {number} dt Sekunden
 * @param {number} grade Steigung als Anteil (0.05 = 5 %)
 * @param {{drag?:number}} [mods] Faktor auf den Luftwiderstand (Boni)
 */
export function stepMove(body, veh, st, power, dt, grade, mods = {}) {
  const th = Math.atan(grade);
  const m = body.mass + BIKE_MASS + veh.mass;
  const drag = mods.drag ?? 1;
  const fr =
    CRR0 * veh.crr * m * G * Math.cos(th) +
    m * G * Math.sin(th) +
    0.5 * RHO * body.cda * veh.cda * drag * st.v * st.v;
  const fd = (power * ETA) / Math.max(st.v, 1.0);
  const a = (fd - fr) / (m + 1.5); // +1,5 kg Trägheit der Räder
  st.v = Math.max(0, st.v + a * dt);
  st.x += st.v * dt;
  return st;
}

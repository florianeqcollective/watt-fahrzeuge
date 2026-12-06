// Konstanten und Stammdaten des Spielmodells. Keine Abhängigkeit von Browser oder Three.js.

export const G = 9.81;
export const RHO = 1.2; // Luftdichte kg/m³
export const ETA = 0.975; // Wirkungsgrad Antrieb
export const BIKE_MASS = 10; // kg
export const CRR0 = 0.004; // Rollwiderstand Basis

/** Referenzfahrer des Fair-Modus: Alle werden auf diesen Fahrer umgerechnet. */
export const REF = Object.freeze({ mass: 75, ftp: 250, cda: 0.32 });

/**
 * Fahrzeuge verschieben Masse und Widerstände nur um wenige Prozent (Design-Entscheidung ADR-0003:
 * Fahrer und Taktik zählen mehr als das Fahrzeug).
 * mass = Zusatzmasse in kg, cda/crr = Faktoren, cad = Kadenzband für Effizienz.
 */
export const VEHICLES = Object.freeze([
  { id: 'flitzer', name: 'Flitzer', mass: -4, cda: 1.05, crr: 1.05, cad: [90, 110] },
  { id: 'auto', name: 'Auto', mass: 0, cda: 1.0, crr: 1.0, cad: [80, 95] },
  { id: 'lkw', name: 'LKW', mass: 3, cda: 0.93, crr: 0.85, cad: [65, 80] },
  { id: 'gleiter', name: 'Gleiter', mass: 5, cda: 0.95, crr: 0.8, cad: [85, 105] },
]);

/** Kadenz-Effizienz: je rpm außerhalb des Fahrzeugbands 0,2 % Verlust, höchstens 3 %. */
export function cadenceEfficiency(vehicle, cad) {
  if (!(cad > 0)) return 1;
  const [lo, hi] = vehicle.cad;
  const d = cad < lo ? lo - cad : cad > hi ? cad - hi : 0;
  return 1 - Math.min(0.03, 0.002 * d);
}

/** Leistungszonen nach Prozent der FTP (vereinfacht nach Coggan). */
export function zoneOf(pctFtp) {
  if (pctFtp < 55) return 'Z1';
  if (pctFtp <= 75) return 'Z2';
  if (pctFtp <= 90) return 'Z3';
  if (pctFtp <= 105) return 'Z4';
  return 'Z5+';
}

// Sprung über eine Lücke (Shanghai: Lücke mitten in der Nordbrücke über den Huangpu). Reine Rechnung ohne Darstellung, testbar ohne Browser.
// Fairness: Die Absprunggeschwindigkeit hängt nur vom Leistungs-Schnitt im Anlauf relativ zur eigenen FTP ab, nicht von absoluten Watt.
export const G = 9.81;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const APPROACH = 260; // Meter Anlauf vor der Kante, in denen der Schnitt zählt

// Faktor auf die Mindestgeschwindigkeit: 60 % FTP im Anlauf reicht knapp, 100 % gibt Luft, 200 % ist das Maximum (Vorschlag Claude, wie im Labor-Entwurf)
export const jumpFactor = rel => 0.85 + 0.25 * clamp(rel, 0.4, 2);

// Mindestgeschwindigkeit, um eine Lücke der Länge gap zu überspringen: Kante mit Steigung lip, Landung dh Meter tiefer als die Kante
export const neededSpeed = (gap, dh, lip) => Math.sqrt(G * gap * gap / (2 * (dh + lip * gap)));

// Waagerechte Flugweite bis zur Höhe dh unter der Kante (Wurfparabel)
export const flightDistance = (v, lip, dh) => (lip + Math.sqrt(lip * lip + 2 * G * dh / (v * v))) * v * v / G;

// Absprunggeschwindigkeit aus dem mittleren Anteil der FTP im Anlauf
export const takeoffSpeed = (vNeed, avgRel) => vNeed * jumpFactor(avgRel);

// Höhe über der Kante nach x Metern Flug (für Darstellung ferner Fahrer, die ohne eigene Physik fliegen)
export const arcHeight = (v, lip, x) => lip * x - G * x * x / (2 * v * v);

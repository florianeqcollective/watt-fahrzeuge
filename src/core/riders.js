/**
 * Testfahrer: simulierte Fahrertypen für Demo, Balance-Tests und Bots (ADR-0004).
 * Später fahren echte Menschen. Die Typen unterscheiden sich in Taktik und Gewohnheiten,
 * alle Zahlen für Leistung sind RELATIV zur FTP (Fair-Modus), absolute Werte nur für den realistischen Modus.
 *
 *  wp     anaerobe Reserve in FTP-Sekunden (Sekunden, die man mit 200 % der FTP fahren könnte)
 *  peak   Spitzenleistung als Vielfaches der FTP, tau = Abfall der Spitze in s
 *  pace   Zielleistung als Anteil der FTP je Gelände
 *  cad    übliche Kadenz je Gelände und beim Sprint
 *  skill  Wahrscheinlichkeit, ein Tor dieser Art tatsächlich zu fahren
 *  noise  Schwankung der Zielleistung innerhalb des Rennens (Anteil)
 *  form   Tagesform: Schwankung der gesamten Leistung von Rennen zu Rennen (Anteil)
 */
export const TEST_RIDERS = Object.freeze([
  {
    id: 'sprinter', name: 'Sprinter', color: '#ffd23f',
    body: { mass: 82, ftp: 270, cda: 0.34 },
    wp: 110, peak: 2.2, tau: 12,
    pace: { flat: 0.925, climb: 0.925, desc: 0.5 },
    cad: { flat: 92, climb: 86, sprint: 115 },
    skill: { sprint: 0.95, flow: 0.45, grind: 0.45 },
    noise: 0.02, form: 0.035,
  },
  {
    id: 'diesel', name: 'Diesel', color: '#ff4d6d',
    body: { mass: 95, ftp: 320, cda: 0.37 },
    wp: 55, peak: 1.6, tau: 8,
    pace: { flat: 0.965, climb: 0.955, desc: 0.6 },
    cad: { flat: 80, climb: 66, sprint: 100 },
    skill: { sprint: 0.4, flow: 0.3, grind: 0.95 },
    noise: 0.02, form: 0.035,
  },
  {
    id: 'kletterer', name: 'Kletterer', color: '#38f2c4',
    body: { mass: 62, ftp: 255, cda: 0.3 },
    wp: 70, peak: 1.7, tau: 9,
    pace: { flat: 0.94, climb: 0.985, desc: 0.45 },
    cad: { flat: 98, climb: 100, sprint: 108 },
    skill: { sprint: 0.5, flow: 0.95, grind: 0.35 },
    noise: 0.02, form: 0.035,
  },
  {
    id: 'allrounder', name: 'Allrounder', color: '#4cc9f0',
    body: { mass: 75, ftp: 285, cda: 0.32 },
    wp: 80, peak: 1.9, tau: 10,
    pace: { flat: 0.935, climb: 0.955, desc: 0.5 },
    cad: { flat: 90, climb: 82, sprint: 108 },
    skill: { sprint: 0.7, flow: 0.7, grind: 0.7 },
    noise: 0.02, form: 0.035,
  },
  {
    id: 'anfaenger', name: 'Anfänger', color: '#c77dff',
    body: { mass: 78, ftp: 200, cda: 0.34 },
    wp: 70, peak: 1.7, tau: 9,
    pace: { flat: 0.91, climb: 0.91, desc: 0.6 },
    cad: { flat: 82, climb: 72, sprint: 100 },
    skill: { sprint: 0.3, flow: 0.3, grind: 0.3 },
    noise: 0.07, form: 0.08,
  },
]);

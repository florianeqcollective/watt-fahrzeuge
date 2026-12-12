// Bilanz eines Fahrers am Rennende: Strecke, Höhenmeter, aktive Kilokalorien. Ohne Pulsmesser geschätzt aus der getretenen Arbeit:
// Wirkungsgrad des Körpers beim Radfahren rund 24 %, 1 kcal = 4,184 kJ, also etwa 1 kcal je kJ am Pedal.
// Erweitert am 12.12.2026 (Kevin): echte Strecke, Durchschnittsleistung, Zonenverteilung, Anteil am Weg zum Mond.
export const kcalFromKj = kj => kj / 0.24 / 4.184;

// „Echte“ Strecke: Im Spiel fahren die Fahrzeuge viel schneller als ein Rad. Hier wird geschätzt, wie weit man mit derselben Leistung
// auf einem Rennrad in der Ebene ohne Wind gekommen wäre: P = Luftwiderstand + Rollwiderstand, nach dem Tempo aufgelöst.
// Annahmen (Vorschläge von Claude): CdA 0,32 m², Luftdichte 1,2 kg/m³, Rollwiderstand 0,005, Rad 9 kg, 2,5 % Verlust im Antrieb.
export const REAL = { cda: 0.32, rho: 1.2, crr: 0.005, bike: 9, loss: 0.025 };
export function realSpeed(watts, kg = 75, c = REAL) {
  const P = Math.max(0, watts) * (1 - c.loss); if (P <= 0) return 0;
  const a = 0.5 * c.rho * c.cda, b = c.crr * (kg + c.bike) * 9.81; let v = Math.cbrt(P / a);
  for (let i = 0; i < 12; i++) v -= (a * v * v * v + b * v - P) / (3 * a * v * v + b);   // Newton-Verfahren
  return Math.max(0, v);
}

// Zeit in den sieben Leistungszonen (Grenzen wie zoneOf in config.js): Anteile in Prozent, zusammen 100
export const ZONE_NAMES = ['Erholung', 'Grundlage', 'Tempo', 'Schwelle', 'VO₂max', 'Anaerob', 'Sprint'];
export const ZONE_COLORS = ['#9aa3b8', '#2fd5ff', '#3bd16f', '#ffd21f', '#ff9a1f', '#ff4d4d', '#c04aff'];
export function zoneShare(zt) { const t = (zt || []).reduce((a, b) => a + (b || 0), 0); return ZONE_NAMES.map((n, i) => ({ z: i + 1, name: n, secs: (zt && zt[i]) || 0, pct: t > 0 ? ((zt && zt[i]) || 0) / t * 100 : 0 })); }

// Weg zum Mond: mittlere Entfernung Erde–Mond 384.400 km
export const MOON_KM = 384400;
export const moonPct = km => Math.max(0, km) / MOON_KM * 100;
// Wegmarken für die Grafik (Höhe über der Erde in km)
export const MOON_MARKS = [[10, 'Reiseflughöhe'], [100, 'Grenze zum Weltraum'], [408, 'Raumstation ISS'], [35786, 'Fernsehsatelliten'], [MOON_KM, 'Mond']];
// Stelle auf der gestauchten (logarithmischen) Skala von 1 km bis zum Mond, 0 bis 1
export const moonScale = km => Math.min(1, Math.max(0, Math.log10(Math.max(1, km)) / Math.log10(MOON_KM)));

export function summary(race, r) {
  const st = r.stats, secs = st.secs || 0, kj = st.kj || 0;
  return { km: Math.max(0, Math.min(r.s, race.total)) / 1000, realKm: (st.realM || 0) / 1000, up: st.up || 0, kj, kcal: kcalFromKj(kj), secs, avgW: secs > 0 ? kj * 1000 / secs : 0, zones: zoneShare(st.zt) };
}

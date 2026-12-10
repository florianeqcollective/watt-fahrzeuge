// Grand Prix: vier Rennen in fester Reihenfolge, Gesamtwertung über alle vier, das Finale zählt doppelt (Idee I-10, Kevin 08.12.2026).
// Reine Logik ohne Browser (Tests in tests/grandprix.test.js). Die Punkte je Rennen kommen aus race.js (POINTS in config.js).

export const GRANDS_PRIX = [
  { id: 'sonntag', name: 'Grand Prix der Gelassenheit', short: 'Gelassenheit', // Namen von Kevin, 08.12.2026 (vorher „Sonntagsfahrt“) wild: 1, color: '#6fd39a',
    motto: 'Einrollen, Landschaft genießen, niemand ärgert dich.',
    tracks: ['lake', 'tulips', 'vineyard', 'forest'] },
  // Kevin, 09.12.2026: die vier Raumstrecken als Grand Prix (vorher eigener Raumfahrt-Modus)
  { id: 'raumfahrt', name: 'Grand Prix Raumfahrt', short: 'Raumfahrt', color: '#58c8ff',
    motto: 'Raketenstart, Radarfalle, UFO-Alarm: vier Rennen durchs All.',
    tracks: ['space-stadt', 'space-mond', 'space-mine', 'space-pilz'] }
];

export const gpById = id => GRANDS_PRIX.find(g => g.id === id) || null;

// Faktor für ein Rennen: das letzte (Finale) zählt doppelt
export const raceFactor = (gp, i) => (i === gp.tracks.length - 1 ? 2 : 1);

export function createGp(gp) { return { gp, idx: 0, total: {}, races: [] }; }

// Ergebnis eines Rennens eintragen. results: [{ name, points, place }]
export function addRace(st, results) {
  const f = raceFactor(st.gp, st.idx), row = {};
  results.forEach(r => { const p = r.points * f; row[r.name] = { points: p, place: r.place }; st.total[r.name] = (st.total[r.name] || 0) + p; });
  st.races.push(row); st.idx++;
  return row;
}

export const gpDone = st => st.idx >= st.gp.tracks.length;
export const nextTrackId = st => (gpDone(st) ? null : st.gp.tracks[st.idx]);

// Gesamtstand: mehr Punkte vorn; bei Gleichstand zählt die bessere Platzierung im letzten gefahrenen Rennen
export function standings(st) {
  const last = st.races[st.races.length - 1] || {};
  const lastPlace = n => (last[n] ? last[n].place : 99);
  return Object.keys(st.total).map(name => ({ name, points: st.total[name], wins: st.races.filter(r => r[name] && r[name].place === 1).length }))
    .sort((a, b) => b.points - a.points || lastPlace(a.name) - lastPlace(b.name));
}

// Pokal je Platz im Gesamtstand
export const trophy = place => (place === 1 ? 'Gold' : place === 2 ? 'Silber' : place === 3 ? 'Bronze' : null);

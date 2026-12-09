// Ergebnisliste nach dem Rennen mit Gesamtstand über alle Läufe dieser Sitzung.
import { TRACKS } from '../tracks.js';
import { $, esc } from './dom.js';
import { addRace, gpDone, nextTrackId } from '../grandprix.js';
import { gpTable, trackIdx } from './grandprix.js';
import { summary } from '../bilanz.js';

export function renderResults(menu, el, race) {
  const rk = race.ranking(), tr = race.track.def;
  rk.forEach(r => { menu.series[r.name] = (menu.series[r.name] || 0) + r.points; });
  // Grand Prix: Ergebnis einmal eintragen, wenn dieses Rennen das nächste der Serie war
  const L = menu.lobby, G = menu.gpState && !(L && L.online) && nextTrackId(menu.gpState) === tr.id ? menu.gpState : null;
  if (G && !race.gpCounted) { race.gpCounted = true; addRace(G, rk.map((r, i) => ({ name: r.name, points: r.points, place: i + 1 }))); }
  el.classList.add('over');
  const fmt = t => { const m = Math.floor(t / 60); const s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
  // Deine Bilanz (Kevin, 09.12.2026): gefahrene Kilometer, aktive Kilokalorien (ohne Pulsmesser aus der Leistung geschätzt), Höhenmeter
  const me = rk.find(r => r.isPlayer), B = me ? summary(race, me) : null, de = (x, n) => x.toFixed(n).replace('.', ',');
  const bil = B ? `<div class="card bil"><div><b>${de(B.km, 2)} km</b><span>gefahren</span></div><div><b>≈ ${Math.round(B.kcal)} kcal</b><span>aktiv, geschätzt aus ${Math.round(B.kj)} kJ am Pedal (kein Pulsmesser)</span></div><div><b>${Math.round(B.up)} m</b><span>Höhenmeter</span></div></div>` : '';
  el.innerHTML = `<div class="wrap"><h2>Ergebnis · ${tr.name}</h2><p class="sub">${race.laps} Runden · Gesamtstand zählt über alle Läufe dieser Sitzung.</p>
${bil}
<div class="card"><table class="res"><tr><th>#</th><th>Fahrer</th><th>Fahrzeug</th><th>Zeit</th><th>Punkte</th><th>Gesamt</th><th>Überholt</th><th>Aufgaben</th><th>Sog</th></tr>
${rk.map((r, i) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${r.color}"></span>${esc(r.name)}</td><td>${esc(r.veh.name)}</td><td>${r.finished ? (i ? '+' + (r.finishT - rk[0].finishT).toFixed(2) : fmt(r.finishT)) : 'noch unterwegs'}</td><td>${r.points}</td><td>${menu.series[r.name]}</td><td>${r.stats.overtakes}</td><td>${r.stats.goals}/${r.stats.goals + r.stats.fails}</td><td>${r.stats.draftT.toFixed(0)} s</td></tr>`).join('')}</table></div>
${G ? gpTable(G, menu.S.name) : ''}
<div class="row" style="margin-top:16px">${G ? (gpDone(G) ? `<button class="btn main" id="gpAgain">Grand Prix nochmal</button><button class="btn" id="home">Zum Menü</button>`
  : `<button class="btn main" id="gpNext">Weiter: Rennen ${G.idx + 1} · ${esc(TRACKS[trackIdx(nextTrackId(G))].name)}${G.idx === G.gp.tracks.length - 1 ? ' (Finale, Punkte ×2)' : ''} →</button><button class="btn" id="home">Grand Prix abbrechen</button>`)
  : `<button class="btn main" id="again">Nochmal (gleiche Strecke)</button><button class="btn cy" id="other">Andere Strecke</button><button class="btn" id="home">Zum Menü</button>`}</div></div>`;
  const leave = next => { el.classList.remove('over'); menu.api.stopRace(); next(); };
  if (G) {
    const nx = $('#gpNext', el); if (nx) nx.onclick = () => leave(() => { menu.trackIdx = trackIdx(nextTrackId(G)); menu.hide(); menu.api.startRace(L, menu.trackIdx); });
    const ag = $('#gpAgain', el); if (ag) ag.onclick = () => leave(() => menu.startGp(G.gp.id));
    $('#home', el).onclick = () => leave(() => menu.go('start'));
    return;
  }
  $('#again', el).onclick = () => leave(() => menu.go('vehicle'));
  $('#other', el).onclick = () => leave(() => { menu.trackIdx = ((menu.trackIdx || 0) + 1) % TRACKS.length; menu.go('vehicle'); });
  $('#home', el).onclick = () => leave(() => menu.go('start'));
}

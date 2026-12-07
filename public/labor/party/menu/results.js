// Ergebnisliste nach dem Rennen mit Gesamtstand über alle Läufe dieser Sitzung.
import { TRACKS } from '../tracks.js';
import { $, esc } from './dom.js';

export function renderResults(menu, el, race) {
  const rk = race.ranking(), tr = race.track.def;
  rk.forEach(r => { menu.series[r.name] = (menu.series[r.name] || 0) + r.points; });
  el.classList.add('over');
  const fmt = t => { const m = Math.floor(t / 60); const s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
  el.innerHTML = `<div class="wrap"><h2>Ergebnis · ${tr.name}</h2><p class="sub">${race.laps} Runden · Gesamtstand zählt über alle Läufe dieser Sitzung.</p>
<div class="card"><table class="res"><tr><th>#</th><th>Fahrer</th><th>Fahrzeug</th><th>Zeit</th><th>Punkte</th><th>Gesamt</th><th>Überholt</th><th>Aufgaben</th><th>Sog</th></tr>
${rk.map((r, i) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${r.color}"></span>${esc(r.name)}</td><td>${esc(r.veh.name)}</td><td>${r.finished ? (i ? '+' + (r.finishT - rk[0].finishT).toFixed(2) : fmt(r.finishT)) : 'noch unterwegs'}</td><td>${r.points}</td><td>${menu.series[r.name]}</td><td>${r.stats.overtakes}</td><td>${r.stats.goals}/${r.stats.goals + r.stats.fails}</td><td>${r.stats.draftT.toFixed(0)} s</td></tr>`).join('')}</table></div>
<div class="row" style="margin-top:16px"><button class="btn main" id="again">Nochmal (gleiche Strecke)</button><button class="btn cy" id="other">Andere Strecke</button><button class="btn" id="home">Zum Menü</button></div></div>`;
  const leave = next => { el.classList.remove('over'); menu.api.stopRace(); next(); };
  $('#again', el).onclick = () => leave(() => menu.go('vehicle'));
  $('#other', el).onclick = () => leave(() => { menu.trackIdx = ((menu.trackIdx || 0) + 1) % TRACKS.length; menu.go('vehicle'); });
  $('#home', el).onclick = () => leave(() => menu.go('start'));
}

// Grand Prix (Idee I-10, FR-26): Karten in der Streckenwahl, Start der Serie, Zwischen- und Endstand mit Podest.
import { TRACKS } from '../tracks.js';
import { GRANDS_PRIX, gpById, createGp, standings, trophy, raceFactor, gpDone } from '../grandprix.js';
import { esc } from './dom.js';

export const trackIdx = id => TRACKS.findIndex(t => t.id === id);

// Vorschaubild je Strecke (aus dem Spiel gerendert, liegt in party/img/); fehlt es, bleibt die Fläche dunkel
export const trackImg = id => new URL('../img/track-' + id + '.jpg', import.meta.url).href;

// Bildkarte des Grand Prix: die Bilder seiner Strecken nebeneinander, darüber Name, Motto und Startknopf. Klick startet den ganzen Grand Prix.
export function gpBanner(g) {
  return `<div class="gpband" data-gp="${g.id}" role="button" tabindex="0" style="--gpc:${g.color}" title="Ganzen Grand Prix fahren">
<div class="gpimgs">${g.tracks.map(id => `<span style="background-image:url('${trackImg(id)}')"></span>`).join('')}</div>
<div class="gpover"><div class="gptag">GRAND PRIX · ${g.tracks.length} RENNEN · FINALE ×2</div><h3>🏆 ${esc(g.name)}</h3><div class="gpmotto">„${esc(g.motto)}“</div>
<span class="btn main small gpgo">Ganzen Grand Prix fahren →</span></div></div>`;
}

// Serie starten: gleiche Lobby, Fahrzeug einmal wählen, dann vier Rennen hintereinander
export function startGp(menu, id) {
  const gp = gpById(id); if (!gp) return;
  menu.gpState = createGp(gp); menu.trackIdx = trackIdx(gp.tracks[0]);
  if (menu.lobby) menu.lobby.members.forEach(m => { m.vote = null; });
  menu.go('vehicle');
}

// Tabelle mit Punkten je Rennen; nach dem Finale mit Podest
export function gpTable(G, myName) {
  const st = standings(G), n = G.gp.tracks.length, done = gpDone(G);
  const cell = (row, name) => (row && row[name] ? row[name].points : '');
  const head = G.gp.tracks.map((id, k) => `<th title="${esc(TRACKS[trackIdx(id)].name)}">R${k + 1}${raceFactor(G.gp, k) > 1 ? ' ×2' : ''}</th>`).join('');
  const medal = { Gold: '🥇', Silber: '🥈', Bronze: '🥉' };
  const pod = done ? `<div class="row" style="justify-content:center;gap:28px;margin:10px 0 14px">${st.slice(0, 3).map((s, i) => `<div style="text-align:center"><div style="font-size:${i ? 40 : 56}px">${medal[trophy(i + 1)]}</div><b>${esc(s.name)}</b><div class="muted">${s.points} Punkte</div></div>`).join('')}</div>` : '';
  return `<div class="card" style="margin-top:14px;border-color:${G.gp.color}"><h3 style="margin:0 0 6px;color:${G.gp.color}">🏆 ${esc(G.gp.name)} · ${done ? 'Endstand' : 'Zwischenstand nach Rennen ' + G.idx + ' von ' + n}</h3>${pod}
<table class="res"><tr><th>#</th><th>Fahrer</th>${head}<th>Gesamt</th></tr>${st.map((s, i) => `<tr class="${s.name === myName ? 'me' : ''}"><td>${i + 1}</td><td>${esc(s.name)}</td>${G.gp.tracks.map((_, k) => `<td>${cell(G.races[k], s.name)}</td>`).join('')}<td><b>${s.points}</b></td></tr>`).join('')}</table></div>`;
}

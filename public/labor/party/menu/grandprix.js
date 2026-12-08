// Grand Prix (Idee I-10, FR-26): Karten in der Streckenwahl, Start der Serie, Zwischen- und Endstand mit Podest.
import { TRACKS } from '../tracks.js';
import { GRANDS_PRIX, gpById, createGp, standings, trophy, raceFactor, gpDone } from '../grandprix.js';
import { esc } from './dom.js';

export const trackIdx = id => TRACKS.findIndex(t => t.id === id);

// Karten oberhalb der Einzelrennen
export function gpCards() {
  return `<div class="muted" style="margin:4px 0 8px">GRAND PRIX · vier Rennen am Stück, das Finale zählt doppelt</div>
<div class="grid g2" style="margin-bottom:18px">${GRANDS_PRIX.map(g => `<div class="card gpcard" data-gp="${g.id}" style="cursor:pointer;border-color:${g.color}"><div class="in"><h3 style="color:${g.color}">🏆 ${g.name}</h3><div class="muted" style="font-style:italic">„${g.motto}“</div>
<ol style="margin:8px 0 0;padding-left:20px">${g.tracks.map((id, k) => `<li>${esc(TRACKS[trackIdx(id)].name)}${k === g.tracks.length - 1 ? ' <span class="tag">Finale ×2</span>' : ''}</li>`).join('')}</ol></div></div>`).join('')}</div>
<div class="muted" style="margin:4px 0 8px">EINZELRENNEN</div>`;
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

// Streckenwahl: jeder stimmt ab, die Mehrheit gewinnt, bei Gleichstand zählt die eigene Stimme (Bots stimmen nach kurzer Zeit).
import { TRACKS } from '../tracks.js';
import { drawPath } from './trackmap.js';
import { $, esc } from './dom.js';
import { gpCards } from './grandprix.js';

export function renderTrack(menu, el) {
  const L = menu.lobby; L.members.forEach(m => m.vote = null);
  el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Strecke wählen</h2><p class="sub">Jeder stimmt ab. Die Mehrheit gewinnt, bei Gleichstand zählt deine Stimme.</p>
${L.online ? '' : gpCards()}
<div class="grid g2">${TRACKS.map((t, i) => `<div class="card tcard" data-i="${i}"><canvas></canvas><div class="votes"></div><div class="in"><h3>${t.name}</h3><div class="muted">${t.blurb}</div></div></div>`).join('')}</div>
<div class="row" style="margin-top:16px"><button class="btn main" id="nextV" disabled>Weiter zur Fahrzeugwahl →</button><span class="muted" id="tRes">Gib deine Stimme ab.</span></div></div>`;
  const cards = el.querySelectorAll('.tcard');
  const TCOL = ['#2fd5ff', '#5fb046', '#ff8a3a', '#ff2e9a']; cards.forEach((c, i) => drawPath(c.querySelector('canvas'), TRACKS[i], TCOL[i % TCOL.length]));
  const render = () => {
    const cnt = TRACKS.map(() => 0); L.members.forEach(m => { if (m.vote != null) cnt[m.vote]++; });
    cards.forEach((c, i) => { c.querySelector('.votes').innerHTML = L.members.filter(m => m.vote === i).map(m => `<i style="background:${m.color}" title="${esc(m.name)}"></i>`).join(''); c.classList.toggle('sel', L.members[0].vote === i); });
    const all = L.members.every(m => m.vote != null);
    if (L.members[0].vote != null) { const top = Math.max(...cnt), win = cnt[L.members[0].vote] === top ? L.members[0].vote : cnt.indexOf(top); menu.trackIdx = win; $('#tRes', el).textContent = (all ? 'Entscheidung: ' : 'Vorläufig: ') + TRACKS[win].name; $('#nextV', el).disabled = false; }
  };
  cards.forEach((c, i) => c.onclick = () => { menu.gpState = null; L.members[0].vote = i; render(); });
  el.querySelectorAll('.gpcard').forEach(c => c.onclick = () => menu.startGp(c.dataset.gp));
  L.members.forEach((m, k) => { if (k) menu.later(() => { m.vote = Math.random() < 0.55 ? (L.members[0].vote != null ? L.members[0].vote : Math.floor(Math.random() * TRACKS.length)) : Math.floor(Math.random() * TRACKS.length); render(); }, 700 + k * 450); });
  $('#bk', el).onclick = () => menu.go('start'); $('#nextV', el).onclick = () => menu.go('vehicle');
}

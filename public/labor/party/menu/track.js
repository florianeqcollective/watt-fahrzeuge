// Streckenwahl: oben je Grand Prix eine Bildkarte (Klick: ganzer Grand Prix), direkt darunter seine Strecken (Klick: Einzelrennen),
// danach die übrigen Strecken (Kevin, 08.12.2026). Einzelrennen: jeder stimmt ab, die Mehrheit gewinnt, bei Gleichstand zählt die eigene Stimme.
import { TRACKS } from '../tracks.js';
import { GRANDS_PRIX } from '../grandprix.js';
import { drawPath } from './trackmap.js';
import { $, esc } from './dom.js';
import { gpBanner, trackImg, trackIdx } from './grandprix.js';

// Kompakte Karte: Bild mit Name, darunter zwei Zeilen Text (ganzer Text beim Überfahren mit der Maus)
const card = (t, i, g, fin) => `<div class="card tcard" data-i="${i}" data-g="${g ? g.id : 'rest'}" title="${esc(t.blurb)}"><div class="timg" style="background-image:url('${trackImg(t.id)}')"><canvas class="tmap"></canvas>${fin ? '<span class="tag tfin">Finale ×2</span>' : ''}</div><div class="votes"></div><div class="in"><h3>${esc(t.name)}</h3>${g ? `<div class="tgp" style="color:${g.color}">${esc(g.short)}</div>` : ''}<div class="muted tblurb">${t.blurb}</div></div></div>`;

export function renderTrack(menu, el) {
  const L = menu.lobby; L.members.forEach(m => m.vote = null);
  // Übersicht (Kevin, 09.12.2026): oben die Grand Prix nebeneinander, darunter alle Strecken in einem Raster mit Filter, die Auswahl bleibt unten sichtbar
  const gpOf = {}; GRANDS_PRIX.forEach(g => g.tracks.forEach((id, k) => { gpOf[id] = { g, fin: k === g.tracks.length - 1 }; }));
  const order = GRANDS_PRIX.flatMap(g => g.tracks.map(trackIdx)).concat(TRACKS.map((t, i) => i).filter(i => !gpOf[TRACKS[i].id]));
  const hasRest = TRACKS.some(t => !gpOf[t.id]);
  const chips = [['all', 'Alle']].concat(GRANDS_PRIX.map(g => [g.id, g.short]), hasRest ? [['rest', 'Weitere']] : []);
  el.innerHTML = `<div class="wrap twrap"><button class="btn small back" id="bk">← Zurück</button><h2>Strecke wählen</h2>
${L.online ? '' : `<section class="gpsec"><h3 class="sech">Grand Prix · vier Rennen am Stück</h3><div class="gprow">${GRANDS_PRIX.map(gpBanner).join('')}</div></section>`}
<section class="gpsec"><h3 class="sech">Einzelne Strecke</h3><div class="chips">${chips.map(([id, n], k) => `<button class="chip${k ? '' : ' on'}" data-f="${id}">${esc(n)}</button>`).join('')}<span class="muted">Jeder stimmt ab; bei Gleichstand zählt deine Stimme.</span></div>
<div class="grid g4 tgrid">${order.map(i => { const o = gpOf[TRACKS[i].id]; return card(TRACKS[i], i, o && o.g, o && o.fin); }).join('')}</div></section>
<div class="row tfoot"><button class="btn main" id="nextV" disabled>Weiter zur Fahrzeugwahl →</button><span class="muted" id="tRes">Wähle einen Grand Prix oder eine Strecke.</span></div></div>`;
  el.querySelectorAll('.chip').forEach(c => c.onclick = () => { el.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); const f = c.dataset.f; el.querySelectorAll('.tcard').forEach(k => { k.style.display = f === 'all' || k.dataset.g === f ? '' : 'none'; }); });
  const cards = [...el.querySelectorAll('.tcard')], byI = i => cards.filter(c => +c.dataset.i === i);
  const TCOL = ['#2fd5ff', '#5fb046', '#ff8a3a', '#ff2e9a', '#9be7ff', '#ffd21f', '#c8a0ff'];
  cards.forEach(c => { const i = +c.dataset.i; drawPath(c.querySelector('canvas'), TRACKS[i], TCOL[i % TCOL.length]); });
  const render = () => {
    const cnt = TRACKS.map(() => 0); L.members.forEach(m => { if (m.vote != null) cnt[m.vote]++; });
    TRACKS.forEach((t, i) => byI(i).forEach(c => { c.querySelector('.votes').innerHTML = L.members.filter(m => m.vote === i).map(m => `<i style="background:${m.color}" title="${esc(m.name)}"></i>`).join(''); c.classList.toggle('sel', L.members[0].vote === i); }));
    const all = L.members.every(m => m.vote != null);
    if (L.members[0].vote != null) { const top = Math.max(...cnt), win = cnt[L.members[0].vote] === top ? L.members[0].vote : cnt.indexOf(top); menu.trackIdx = win; $('#tRes', el).textContent = (all ? 'Entscheidung: ' : 'Vorläufig: ') + TRACKS[win].name; $('#nextV', el).disabled = false; }
  };
  cards.forEach(c => c.onclick = () => { menu.gpState = null; L.members[0].vote = +c.dataset.i; render(); });
  el.querySelectorAll('.gpband').forEach(b => { b.onclick = () => menu.startGp(b.dataset.gp); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); menu.startGp(b.dataset.gp); } }; });
  L.members.forEach((m, k) => { if (k) menu.later(() => { if (L.members[0].vote == null) return; m.vote = Math.random() < 0.55 ? L.members[0].vote : Math.floor(Math.random() * TRACKS.length); render(); }, 700 + k * 450); });
  $('#bk', el).onclick = () => menu.go('start'); $('#nextV', el).onclick = () => menu.go('vehicle');
}

// Streckenwahl: oben je Grand Prix eine Bildkarte (Klick: ganzer Grand Prix), direkt darunter seine Strecken (Klick: Einzelrennen),
// danach die übrigen Strecken (Kevin, 08.12.2026). Einzelrennen: jeder stimmt ab, die Mehrheit gewinnt, bei Gleichstand zählt die eigene Stimme.
import { TRACKS } from '../tracks.js';
import { GRANDS_PRIX } from '../grandprix.js';
import { drawPath } from './trackmap.js';
import { $, esc } from './dom.js';
import { gpBanner, trackImg, trackIdx } from './grandprix.js';

const card = (t, i, extra) => `<div class="card tcard" data-i="${i}"><div class="timg" style="background-image:url('${trackImg(t.id)}')"><canvas class="tmap"></canvas>${extra || ''}</div><div class="votes"></div><div class="in"><h3>${esc(t.name)}</h3><div class="muted">${t.blurb}</div></div></div>`;

export function renderTrack(menu, el) {
  const L = menu.lobby; L.members.forEach(m => m.vote = null);
  const inGp = new Set(), sections = [];
  GRANDS_PRIX.forEach(g => {
    g.tracks.forEach(id => inGp.add(id));
    const list = g.tracks.map((id, k) => card(TRACKS[trackIdx(id)], trackIdx(id), k === g.tracks.length - 1 ? '<span class="tag tfin">Finale ×2</span>' : '')).join('');
    sections.push(`<section class="gpsec">${L.online ? `<h3 class="sech" style="color:${g.color}">${esc(g.name)}</h3>` : gpBanner(g)}<div class="muted sech2">EINZELN FAHREN</div><div class="grid g4">${list}</div></section>`);
  });
  const rest = TRACKS.map((t, i) => [t, i]).filter(([t]) => !inGp.has(t.id));
  if (rest.length) sections.push(`<section class="gpsec"><h3 class="sech">Weitere Strecken</h3><div class="grid g4">${rest.map(([t, i]) => card(t, i)).join('')}</div></section>`);
  el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Strecke wählen</h2><p class="sub">Grand Prix anklicken für vier Rennen am Stück, oder eine einzelne Strecke wählen. Bei Einzelrennen stimmt jeder ab; bei Gleichstand zählt deine Stimme.</p>
${sections.join('')}
<div class="row" style="margin-top:16px"><button class="btn main" id="nextV" disabled>Weiter zur Fahrzeugwahl →</button><span class="muted" id="tRes">Wähle einen Grand Prix oder eine Strecke.</span></div></div>`;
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

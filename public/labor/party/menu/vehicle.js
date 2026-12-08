// Fahrzeugwahl mit Drehteller-Vorschau; der Start erfolgt, sobald alle (Bots mit kurzer Verzögerung) bereit sind.
import { engineFor } from '../engine.js';
import { COLORS } from '../config.js';
import { VEH } from '../vehicles.js';
import { TRACKS } from '../tracks.js';
import { $, esc, rnd } from './dom.js';

export function renderVehicle(menu, el) {
  const L = menu.lobby, S = menu.S, me = L.members[0]; me.veh = S.veh; me.ready = false; L.members.forEach(m => { if (!m.you) m.ready = false; });
  const ti = menu.trackIdx != null ? menu.trackIdx : 0, tr = TRACKS[ti];
  el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Fahrzeug wählen</h2><p class="sub">${menu.gpState ? `<b>${esc(menu.gpState.gp.name)}</b> · Rennen ${menu.gpState.idx + 1} von ${menu.gpState.gp.tracks.length}: ` : 'Strecke: '}<b>${tr.name}</b>. Stärken unterscheiden sich, jedes Fahrzeug hat andere Werte.</p>
<div id="vprev"></div>
<div class="grid g3" id="vgrid">${VEH.map((v, i) => `<div class="card vcard" data-i="${i}"><canvas width="320" height="200"></canvas><h3>${v.name}</h3><div class="bars">${[['Tempo', v.top / 1.25], ['Antritt', v.acc / 1.45], ['Kurven', v.hand / 1.35], ['Komfort', 1 - v.bumpMul / 1.3]].map(b => `<div class="bar">${b[0]}<b style="width:${Math.round(25 + 75 * Math.max(0, Math.min(1, b[1])))}%"></b></div>`).join('')}</div><p class="muted" style="font-size:.78em;margin-top:6px"><b>Motor:</b> ${engineFor(v.id).tal}</p></div>`).join('')}</div>
<div class="row" style="margin-top:16px"><span class="muted">Farbe:</span>${COLORS.map(c => `<button class="sw${S.color === c ? ' sel' : ''}" style="background:${c}" data-c="${c}"></button>`).join('')}</div>
<div class="card" style="margin-top:14px"><div class="plist" id="plist"></div></div>
<div class="row" style="margin-top:16px"><button class="btn main" id="go">Bereit!</button><span class="muted" id="gm"></span></div></div>`;
  menu.startPreview($('#vprev', el), S.veh, S.color);
  const cards = el.querySelectorAll('.vcard');
  const thumbs = () => menu.api.thumbs(VEH.map((v, i) => cards[i].querySelector('canvas')), S.color);
  thumbs();
  const draw = () => { $('#plist', el).innerHTML = L.members.map(m => `<div class="pl ${m.ready ? 'ready' : ''}"><span class="dot" style="background:${m.color}"></span>${esc(m.name)}<span class="tag" style="margin-left:8px">${esc(VEH[m.veh].name)}</span><span class="st">${m.ready ? 'bereit' : 'wählt …'}</span></div>`).join(''); };
  draw();
  const sel = () => cards.forEach((c, i) => c.classList.toggle('sel', i === S.veh)); sel();
  cards.forEach((c, i) => c.onclick = () => { S.veh = i; me.veh = i; menu.save(); sel(); menu.preview(i, S.color); draw(); });
  el.querySelectorAll('.sw').forEach(b => b.onclick = () => { S.color = b.dataset.c; me.color = S.color; menu.save(); el.querySelectorAll('.sw').forEach(x => x.classList.toggle('sel', x === b)); menu.preview(S.veh, S.color); thumbs(); draw(); });
  const chk = () => { if (me.ready && L.members.every(m => m.ready)) { $('#gm', el).textContent = 'Alle bereit, Start …'; menu.later(() => { menu.hide(); menu.api.startRace(L, ti); }, 700); } else if (me.ready) $('#gm', el).textContent = 'Warte auf die anderen …'; };
  L.members.forEach((m, k) => { if (k) menu.later(() => { m.ready = true; draw(); chk(); }, 900 + k * 500 + rnd(0, 600)); });
  $('#go', el).onclick = () => { me.ready = true; $('#go', el).disabled = true; draw(); chk(); };
  $('#bk', el).onclick = () => menu.go('track');
}

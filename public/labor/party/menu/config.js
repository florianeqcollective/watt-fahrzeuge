// Konfiguration. Alles wird sofort im Browser gespeichert.
import { MINUTES, defaults } from '../config.js';
import { $, esc } from './dom.js';

export function renderConfig(menu, el) {
  const S = menu.S;
  el.innerHTML = `<div class="wrap"><button class="btn small back" id="bk">← Zurück</button><h2>Konfiguration</h2><p class="sub">Alles wird auf diesem Gerät gespeichert.</p>
<div class="grid g2">
<div class="card grid"><label class="f">Dein Name<input type="text" id="cName" maxlength="12" value="${esc(S.name)}"></label>
<label class="f">FTP in Watt (alle Aufgaben sind relativ dazu)<input type="number" id="cFtp" min="80" max="500" value="${S.ftp}"></label>
<label class="f">Gewicht in kg<input type="number" id="cW" min="35" max="160" value="${S.weight}"></label>
<label class="f">Fahrweise<select id="cDrive"><option value="trainer">Smarttrainer (Standard)</option><option value="manual">Manuell (Pfeiltasten)</option><option value="auto">Auto-Fahrer (zum Zuschauen)</option></select></label></div>
<div class="card grid"><div><div class="muted" style="margin-bottom:6px">RENNDAUER</div><div class="chips" id="cMin">${MINUTES.map(m => `<button class="chip${S.minutes === m ? ' sel' : ''}" data-m="${m}">${m} min</button>`).join('')}</div></div>
<label class="f">Bots im Rennen: <span id="cBn">${S.bots}</span><input type="range" id="cB" min="0" max="7" value="${S.bots}"></label>
<label class="f">Tageszeit<select id="cNight"><option value="auto">Wechselt (Start je nach Strecke)</option><option value="day">Immer Tag</option><option value="night">Immer Nacht</option></select></label>
<label class="f">Tageslänge (voller Tag)<select id="cDay"><option value="10">10 Minuten</option><option value="20">20 Minuten</option><option value="40">40 Minuten</option><option value="60">60 Minuten (wie Satisfactory)</option></select></label>
<label class="f">Wetter<select id="cWx"><option value="auto">Wechselnd</option><option value="clear">Immer klar</option><option value="cloudy">Bewölkt</option><option value="rain">Regen</option></select></label>
<label class="f">Grafik<select id="cQ"><option value="auto">Automatisch</option><option value="low">Sparsam</option><option value="high">Hoch</option></select></label></div>
<div class="card grid"><label class="f">Schildgröße im Spiel: <span id="cHn">${Math.round((S.hudScale || 1) * 100)} %</span><input type="range" id="cH" min="60" max="140" value="${Math.round((S.hudScale || 1) * 100)}"></label>
<label class="f">Federung der Fahrzeuge (weich bis straff)<input type="range" id="cSoft" min="0" max="100" value="${Math.round((S.soft != null ? S.soft : 0.15) * 100)}"></label>
<button class="btn small" id="cReset">Zurücksetzen</button></div></div></div>`;
  $('#cDrive', el).value = S.drive; $('#cNight', el).value = S.night == null ? 'auto' : S.night ? 'night' : 'day'; $('#cQ', el).value = S.quality; $('#cDay', el).value = String(S.dayMin || 60); $('#cWx', el).value = S.weather || 'auto';
  const bind = (id, fn, ev) => $(id, el).addEventListener(ev || 'input', fn);
  bind('#cName', e => { S.name = e.target.value.trim() || 'Du'; menu.save(); });
  bind('#cFtp', e => { S.ftp = Math.max(80, Math.min(500, +e.target.value || 250)); menu.save(); });
  bind('#cW', e => { S.weight = +e.target.value || 75; menu.save(); });
  bind('#cDrive', e => { S.drive = e.target.value; menu.save(); }, 'change');
  bind('#cNight', e => { const v = e.target.value; S.night = v === 'auto' ? null : v === 'night'; menu.save(); }, 'change');
  bind('#cDay', e => { S.dayMin = +e.target.value || 60; menu.save(); }, 'change');
  bind('#cWx', e => { S.weather = e.target.value; menu.save(); }, 'change');
  bind('#cQ', e => { S.quality = e.target.value; menu.save(); }, 'change');
  bind('#cB', e => { S.bots = +e.target.value; $('#cBn', el).textContent = S.bots; menu.save(); });
  bind('#cH', e => { S.hudScale = +e.target.value / 100; $('#cHn', el).textContent = e.target.value + ' %'; menu.save(); });
  bind('#cSoft', e => { S.soft = +e.target.value / 100; menu.save(); });
  el.querySelectorAll('#cMin .chip').forEach(b => b.onclick = () => { S.minutes = +b.dataset.m; menu.save(); el.querySelectorAll('#cMin .chip').forEach(x => x.classList.toggle('sel', x === b)); });
  $('#cReset', el).onclick = () => { Object.assign(S, defaults()); menu.save(); menu.go('config'); };
  $('#bk', el).onclick = () => menu.go('start');
}

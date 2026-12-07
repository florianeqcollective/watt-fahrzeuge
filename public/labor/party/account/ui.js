// Oberfläche für Konto und Daten in der Konfiguration, ohne menu.js anzufassen (gleiches Muster wie net/online.js).
// Zeigt: Gast-Konto, Wochenlast, Rennbericht an/aus, Daten exportieren, alle Daten löschen.
import { getAccount, canSignIn } from './account.js';
import { exportAll, deleteAll } from './store.js';
import { loadHistory, load } from './history.js';
import { bandShares, TARGET } from './plan.js';
import { uploadEnabled, setUploadEnabled } from '../telemetry.js';
import { worldProgress, loadSave, fmtPct, fmtKm } from '../../weltreise/progress.js';
import { STAGES } from '../../weltreise/world.js';
import { DE_STAGES } from '../../weltreise/de/index.js';

const pct = x => Math.round(100 * x) + ' %';

// Profil: Fortschritt der Weltreise (Reisen-Modus, Speicherstand wf_weltreise_v1)
function weltText(storage) {
  const sv = loadSave(storage, 'wf_weltreise_v1'), wp = worldProgress(STAGES, sv.done, sv.cur, sv.km), dv = loadSave(storage, 'wf_deutschland_v1'), dp = worldProgress(DE_STAGES, dv.done, dv.cur, dv.km);
  const de = dp.km > 0 ? `<br>🇩🇪 Deutschlandreise: <b>${fmtPct(dp.pct)}</b> <span class="muted">(${fmtKm(dp.km, 1)} von ${fmtKm(dp.total)}, ${dv.done.length} von ${DE_STAGES.length} Etappen)</span>` : '';
  return (wp.km > 0 ? `🌍 Weltumrundung: <b>${fmtPct(wp.pct)}</b> <span class="muted">(${fmtKm(wp.km, 1)} von ${fmtKm(wp.total)}${sv.done.length ? ', ' + sv.done.length + ' Etappe(n) geschafft' : ''})</span>` : '<span class="muted">🌍 Weltumrundung: noch nicht gestartet (Menü „Reisen“).</span>') + de;
}

export function installAccountUi(menu, storage = localStorage) {
  const orig = menu.r_config.bind(menu);
  menu.r_config = function (el) {
    orig(el);
    try {
      const grid = el.querySelector('.grid.g2'); if (!grid) return;
      const acc = getAccount(storage), l = load(loadHistory(storage), Date.now(), 7), s = bandShares(l.share), min = Math.round(l.total / 60);
      const card = document.createElement('div'); card.className = 'card grid'; card.id = 'cAcc';
      card.innerHTML = `<div class="muted">KONTO UND DATEN</div>
<div>Gast-Konto <span class="muted">(${acc.id})</span>. ${canSignIn() ? '' : 'Anmeldung gibt es in der geschlossenen Testphase noch nicht; alles bleibt auf diesem Gerät.'}</div>
<div class="muted" id="cLoad">${min ? `Letzte 7 Tage: ${min} min, ruhig ${pct(s.steady)}, mittel ${pct(s.tempo)}, hart ${pct(s.hard)} (Ziel ${pct(TARGET.steady)} / ${pct(TARGET.tempo)} / ${pct(TARGET.hard)})` : 'Noch kein Verlauf gespeichert.'}</div>
<div id="cWelt">${weltText(storage)}</div>
<label class="f" style="flex-direction:row;gap:8px"><input type="checkbox" id="cUp"> Rennbericht automatisch an die Entwickler senden</label>
<button class="btn small" id="cExp">Meine Daten exportieren</button>
<button class="btn small" id="cDel">Alle meine Daten auf diesem Gerät löschen</button><div class="muted" id="cAccMsg"></div>`;
      grid.insertBefore(card, grid.children[3] || null);
      const $ = q => card.querySelector(q), msg = t => { $('#cAccMsg').textContent = t; };
      $('#cUp').checked = uploadEnabled(); $('#cUp').onchange = e => setUploadEnabled(e.target.checked);
      $('#cExp').onclick = () => {
        const blob = new Blob([JSON.stringify(exportAll(storage), null, 2)], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'whatzzz-up-meine-daten.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); msg('Export erstellt.');
      };
      $('#cDel').onclick = () => {
        if ($('#cDel').dataset.sure !== '1') { $('#cDel').dataset.sure = '1'; $('#cDel').textContent = 'Wirklich alles löschen? Nochmal klicken'; return; }
        const n = deleteAll(storage); msg(n + ' Einträge gelöscht. Seite wird neu geladen.'); setTimeout(() => location.reload(), 900);
      };
    } catch (e) { /* Zusatzkarte darf das Menü nie stören */ }
  };
}

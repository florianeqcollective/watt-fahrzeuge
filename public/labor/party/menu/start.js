// Startseite. Der Online-Raum-Knopf, die Versionsnummer und der Spielname im Text-Logo kommen von außen (net/online.js).
import { $ } from './dom.js';

export function renderStart(menu, el) {
  el.innerHTML = `<div class="wrap"><h1 class="logo"><svg viewBox="0 0 280 150" role="img" aria-label="Wattzzz Up"><text aria-hidden="true" x="140" y="72" font-size="44" textLength="240" lengthAdjust="spacingAndGlyphs">WATTZZZ</text><text aria-hidden="true" class="up" x="140" y="128" font-size="52">UP</text></svg><small>Smarttrainer-Party · Prototyp</small></h1>
<p class="sub">Tritt in die Pedale, dein Fahrzeug fährt. Hinten gibt es mehr Hilfen, vorn nur kleine. Überholen geht von selbst, Windschatten gibt es obendrauf.</p>
<div class="menu">
<button class="btn pink" id="mSolo">Schnellstart: Solo gegen Bots</button>
<button class="btn cy" id="mSpace">Raumfahrt-Modus: vier Strecken (Entwurf)</button>
<button class="btn cy" id="mCfg">Konfiguration</button>
<button class="btn" id="mAbout">Stand und Hinweise</button></div>
<p class="muted" style="margin-top:26px;max-width:60ch">Solo gegen simulierte Bots. Gefahren wird mit deinem Smarttrainer (Bluetooth, nur Chrome oder Edge), mit Tasten oder mit dem Auto-Fahrer.</p>
<div id="about" class="card" style="display:none;margin-top:16px;max-width:640px"><b>Stand:</b> Vier Strecken, sechs Fahrzeuge, Bots mit Kadenz-Kraft-Modell, Windschatten, Aufgaben abhängig vom Rang. Online-Raum für bis zu 4 Fahrer, sobald ein Raum-Server eingetragen ist. <br><br><b>Nicht getestet:</b> ein ganzes Rennen mit echtem Trainer, Bildrate auf schwacher Hardware, ein ganzes Online-Rennen mit mehreren Browsern.</div></div>`;
  $('#mSolo', el).onclick = () => { menu.newLobby(); menu.fillBots(menu.S.bots); menu.go('track'); };
  $('#mSpace', el).onclick = () => { location.href = new URL('../../raumstrecke/', import.meta.url).href; };   // eigener Modus mit eigener Darstellung (labor/raumstrecke), Rennlogik aus race.js
  $('#mCfg', el).onclick = () => menu.go('config');
  $('#mAbout', el).onclick = () => { const a = $('#about', el); a.style.display = a.style.display === 'none' ? 'block' : 'none'; };
}

// Menüs: Startseite, Konfiguration, Streckenwahl, Fahrzeugwahl, Ergebnis. Jeder Bildschirm liegt in einer eigenen Datei unter menu/.
// Gefahren wird solo gegen Bots (Lobby-Modell: menu/lobby.js). Der echte Online-Raum hängt sich von außen ein (net/online.js: r_online, r_start).
import { saveSettings } from './config.js';
import { newLobby, fillBots } from './menu/lobby.js';
import { renderStart } from './menu/start.js';
import { renderConfig } from './menu/config.js';
import { renderTrack } from './menu/track.js';
import { renderVehicle } from './menu/vehicle.js';
import { renderResults } from './menu/results.js';
import { startGp } from './menu/grandprix.js';

export class Menu {
  constructor(root, S, api) {
    this.root = root; this.S = S; this.api = api; this.lobby = null; this.cur = null; this.timers = []; this.series = {}; this.trackIdx = null; this.pv = null; this.gpState = null; // gpState: laufender Grand Prix (menu/grandprix.js)
    this.screens = {}; ['start', 'config', 'track', 'vehicle', 'results'].forEach(n => { const d = document.createElement('div'); d.className = 'screen'; d.id = 'scr-' + n; root.appendChild(d); this.screens[n] = d; });
  }
  clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }
  later(f, ms) { const t = setTimeout(f, ms); this.timers.push(t); }
  go(n, arg) {
    this.clearTimers(); this.stopPreview();
    for (const k in this.screens) this.screens[k].classList.toggle('on', k === n);
    this.cur = n; if (n !== 'results') this.api.menuBg(true); this['r_' + n](this.screens[n], arg);
  }
  hide() { this.clearTimers(); this.stopPreview(); for (const k in this.screens) this.screens[k].classList.remove('on'); this.cur = null; }
  save() { saveSettings(this.S); }

  // Lobby (solo gegen Bots)
  newLobby() { this.lobby = newLobby(this.S); }
  fillBots(n) { fillBots(this.lobby, n); }

  // Bildschirme (r_<name> ist die Schnittstelle, über die net/online.js Bildschirme ergänzt oder umhüllt)
  r_start(el) { this.gpState = null; renderStart(this, el); } // ein laufender Grand Prix endet, sobald man ins Hauptmenü zurückgeht
  r_config(el) { renderConfig(this, el); }
  r_track(el) { renderTrack(this, el); }
  r_vehicle(el) { renderVehicle(this, el); }
  r_results(el, race) { renderResults(this, el, race); }

  // Grand Prix starten (Testzugriff: __party.menu.startGp('sonntag'))
  startGp(id) { startGp(this, id); }

  // Fahrzeug-Vorschau (Drehteller)
  startPreview(host, vi, color) { this.pv = this.api.preview(host); this.preview(vi, color); }
  preview(vi, color) { if (this.pv) this.pv.set(vi, color); }
  stopPreview() { if (this.pv) { this.pv.stop(); this.pv = null; } }
}

// Konstanten, Fahrertypen, Power-Up-Regeln und Einstellungen (alles an einer Stelle, damit Balancing leicht fällt).
export const zoneOf = r => r < 0.55 ? 1 : r < 0.76 ? 2 : r < 0.91 ? 3 : r < 1.06 ? 4 : r < 1.21 ? 5 : r < 1.51 ? 6 : 7;
export const ZCOL = ['', '#9aa3b5', '#38c8ff', '#46d36b', '#ffd21f', '#ff9a1f', '#ff4d4d', '#c04dff'];

// Schaltung: 13 Gänge, Entfaltung (Spielmeter pro Kurbelumdrehung)
export const GEARS = Array.from({ length: 13 }, (_, i) => 3.2 * Math.pow(1.17, i));

// Fahrertypen: ftp in Watt, pace = Anteil der FTP auf der Geraden, wp = W' in kJ, cad = Wunschkadenz,
// sprint = Neigung zu Sprints (0..1), skill = Kurvenmut (0.9..1.1)
export const RIDERS = [
  { id: 'diesel', name: 'Diesel', ftp: 290, pace: 0.86, wp: 16, cad: 86, sprint: 0.15, skill: 1.0, col: '#ff7a1f' },
  { id: 'kletterer', name: 'Zack', ftp: 255, pace: 0.9, wp: 21, cad: 94, sprint: 0.35, skill: 0.97, col: '#2fd5ff' },
  { id: 'sprinter', name: 'Blitzi', ftp: 270, pace: 0.8, wp: 28, cad: 98, sprint: 0.85, skill: 1.03, col: '#ff2e9a' },
  { id: 'allrounder', name: 'Mo', ftp: 260, pace: 0.87, wp: 20, cad: 90, sprint: 0.4, skill: 1.0, col: '#46d36b' },
  { id: 'taktiker', name: 'Lena', ftp: 235, pace: 0.89, wp: 24, cad: 92, sprint: 0.55, skill: 1.05, col: '#c04dff' },
  { id: 'tempo', name: 'Kuno', ftp: 310, pace: 0.82, wp: 14, cad: 82, sprint: 0.2, skill: 0.93, col: '#ffd21f' },
  { id: 'rolli', name: 'Rolli', ftp: 245, pace: 0.84, wp: 18, cad: 90, sprint: 0.3, skill: 1.0, col: '#8d83b5' }
];
export const BOT_NAMES = ['Nova', 'Pixel', 'Turbo', 'Mira', 'Kiko', 'Flash', 'Bolt', 'Luna', 'Rex', 'Zora', 'Chip', 'Nele'];
export const COLORS = ['#ff2e9a', '#ffd21f', '#2fd5ff', '#46d36b', '#ff7a1f', '#c04dff', '#ffffff', '#ff4d4d'];

// Aufgaben (Power-Ups) – Verfügbarkeit hängt von der Position ab (p = 0 vorn … 1 hinten)
import { STEADY_GOALS } from './steady.js';
export const GOALS = {
  sprint: { band: 'hard', id: 'sprint', name: 'Sprint', ico: '⚡', minP: 0.5, win: 14, text: 'Sprinte über 120 % FTP', reward: 'Boost' },
  interval: { band: 'tempo', id: 'interval', name: 'Intervall', ico: '🛡', minP: 0.25, win: 50, text: '30 s in Zone 4 bleiben', reward: 'Schild' },
  cadence: { band: 'tempo', id: 'cadence', name: 'Kadenz', ico: '🌀', minP: 0, win: 34, text: 'Beste Drehzahl halten', reward: 'Sog' },
  ...STEADY_GOALS
};
// Stärke der Belohnung: vorn schwach, hinten stark
export const strength = p => 0.4 + 0.9 * p;
// Entzerrt (Flo, 07.12.2026: „es ist zuviel auf der Strecke passiert … dass es nicht so krass auf einen einprasselt“): Angebote sind seltener,
// kommen nie während eines anderen Ereignisses (Gegenwind, Sprung, Achterbahn-Sprint, Sturm) und nicht in den ersten Sekunden.
// Vorher: alle 13 bis 17 s, Pause nach Fehlschlag 7 s, nach Belohnung 4 s. ALLE Zahlen sind Vorschläge von Claude, nicht mit echten Fahrern geprüft.
export const OFFER_EVERY = [30, 40];   // Sekunden zwischen Angeboten
export const FIRST_OFFER = [28, 38];   // erstes Angebot nach dem Start
export const FAIL_COOLDOWN = 14;
export const REWARD_COOLDOWN = 10;
export const EVENT_GAP = 12;           // Abstand in Sekunden, den ein Angebot zu anderen Ereignissen (Anlauf, Sprint, Sturm) einhält
// Ruhige Aufgaben deutlicher belohnen (Flo, 07.12.2026: „kannst du die stetigen, langsamen Boni deutlicher belohnen?“). Vorher: Gelassenheit 10 s mit
// +3 bis +8 % Tempo, vorn nur 4 s; kaum zu merken. Jetzt: auch vorn eine solide Belohnung (Stärke ab 0,75 statt 0,4), 20 s, +11 bis +20 % Tempo.
export const steadyStrength = p => 0.75 + 0.6 * p;
export const CALM_SECS = 20;
export const CALM_GAIN = 0.15;         // Tempo-Zuschlag = CALM_GAIN × Stärke
export const SOG_SECS_STEADY = 14;     // Sog nach ruhigen Aufgaben (Takt, Konvoi); sonst 8 s
export const POINTS = [10, 7, 5, 4, 3, 2, 1, 1];
export const MINUTES = [5, 7, 10];   // nicht mehr im Menü: seit 0.44.0 feste Distanz
export const LAPS = 3;               // Runden je Rennen
export const LAP_LEN = 3150;         // Rundenlänge aller Strecken in m (Vorgabe Flo: rund 3,15 km)

// Einstellungen (localStorage, wenn möglich)
const KEY = 'watt-fahrzeuge-party-v1';
export const defaults = () => ({ name: 'Du', ftp: 250, weight: 75, minutes: 7, bots: 5, night: null, quality: 'auto', hud: true, sound: false, steady: 1, color: '#ff2e9a', veh: 2, vehSet: 2, track: 0, drive: 'trainer', drive2: 1 });
// drive: 'trainer' (Standard, Kevin 06.12.2026), 'manual' (Pfeiltasten) oder 'auto' (Auto-Fahrer). Alte gespeicherte Einstellungen werden einmal auf den Trainer umgestellt (drive2).
// Stage 0.40.0: Scheibengleiter (8) und Jetboard (9) entfernt, die Raumfahrzeuge rücken von 10..12 auf 8..10.
// Alte Speicherstände ohne vehSet werden umgerechnet; wer eines der beiden entfernten Fahrzeuge hatte, fährt den Wattbuggy.
export function migrateVeh(veh, vehSet) { if (vehSet >= 2 || !(veh >= 8)) return veh; return veh >= 10 && veh <= 12 ? veh - 2 : 2; }
export function loadSettings() { const d = defaults(); try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); const m = Object.assign(d, o); if (!o.drive2) { m.drive = 'trainer'; m.drive2 = 1; } m.veh = migrateVeh(o.veh != null ? o.veh : d.veh, o.vehSet); m.vehSet = 2; return m; } catch (e) { return d; } }
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignorieren */ } }

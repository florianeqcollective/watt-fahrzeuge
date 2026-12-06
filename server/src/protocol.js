// Gemeinsame Festlegungen für Client und Raum-Server (reines JavaScript, ohne Abhängigkeiten).
// Nachrichten sind JSON-Objekte mit Feld "t" (Typ). Client -> Server: hello, set, track, start, lobby, pos, fin, ping.
// Server -> Client: state, start, lobby, pos, fin, error, pong.
export const PROTOCOL = 1;
// Testphase: höchstens vier Fahrer (Beschluss Flo, 06.12.2026, 19:06). Ziel laut Backlog FR-12: sechs.
export const MAX_PLAYERS = 4;
export const POS_HZ = 10;
export const CODE_RE = /^[A-Z]{4}$/;
// Adresse des Raum-Servers (Cloudflare Worker), z. B. 'wss://watt-fahrzeuge-raeume.<konto>.workers.dev'. Leer = Online-Modus aus.
export const SERVER_URL = 'wss://watt-fahrzeuge-raeume.florian-41f.workers.dev';
export const roomUrl = (code) => SERVER_URL.replace(/\/+$/, '') + '/room/' + code;

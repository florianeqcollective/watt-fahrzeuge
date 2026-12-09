// Lobby-Modell für Solo gegen Bots: wer fährt mit, welche Farbe und welches Fahrzeug. Nur Daten, kein DOM, damit testbar.
// Der echte Online-Raum hat sein eigenes Mitgliedermodell (net/).
import { BOT_NAMES, COLORS } from '../config.js';

export const MAX_MEMBERS = 8;
const pick = (a, rand) => a[Math.floor(rand() * a.length)];

export function newLobby(S) {
  return { members: [{ name: S.name, color: S.color, you: true, veh: S.veh, vote: null, ready: false }] };
}

// Fügt einen Bot hinzu, außer die Lobby ist voll oder der Name ist schon vergeben.
export function addBot(L, name, rand = Math.random, vehCount = 11) {   // 11 Fahrzeuge seit Stage 0.40.0 (Jetboard und Scheibengleiter entfernt)
  if (L.members.length >= MAX_MEMBERS || L.members.some(m => m.name === name)) return false;
  const used = L.members.map(m => m.color);
  L.members.push({ name, bot: true, color: pick(COLORS.filter(c => used.indexOf(c) < 0).concat(COLORS), rand), veh: Math.floor(rand() * vehCount), vote: null, ready: false });
  return true;
}

// Ersetzt alle Bots durch n neue (höchstens bis MAX_MEMBERS Mitglieder).
export function fillBots(L, n, rand = Math.random) {
  L.members = L.members.filter(m => !m.bot);
  let versuche = 0;
  while (L.members.length < Math.min(MAX_MEMBERS, 1 + n) && versuche++ < 40) addBot(L, pick(BOT_NAMES, rand), rand);
  return L;
}

import { describe, it, expect } from 'vitest';
import { newLobby, fillBots, addBot, MAX_MEMBERS } from '../public/labor/party/menu/lobby.js';

const S = { name: 'Tester', color: '#ff2e9a', veh: 2 };
// Deterministischer Zufall, damit die Tests stabil bleiben.
const seeded = () => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };

describe('Lobby (solo gegen Bots)', () => {
  it('beginnt mit dem Spieler als erstem Mitglied', () => {
    const L = newLobby(S);
    expect(L.members).toHaveLength(1);
    expect(L.members[0]).toMatchObject({ name: 'Tester', you: true, veh: 2, ready: false, vote: null });
  });
  it('füllt auf die gewünschte Zahl Bots mit eindeutigen Namen', () => {
    const L = fillBots(newLobby(S), 5, seeded());
    expect(L.members).toHaveLength(6);
    expect(L.members.slice(1).every(m => m.bot)).toBe(true);
    expect(new Set(L.members.map(m => m.name)).size).toBe(6);
  });
  it('ersetzt Bots statt sie anzuhäufen', () => {
    const L = newLobby(S); fillBots(L, 5, seeded()); fillBots(L, 2, seeded());
    expect(L.members).toHaveLength(3);
    expect(L.members[0].you).toBe(true);
  });
  it('deckelt bei der Höchstzahl der Mitglieder', () => {
    const L = fillBots(newLobby(S), 20, seeded());
    expect(L.members).toHaveLength(MAX_MEMBERS);
  });
  it('0 Bots lässt nur den Spieler übrig', () => {
    const L = fillBots(newLobby(S), 0, seeded());
    expect(L.members).toHaveLength(1);
  });
  it('lehnt doppelte Namen ab', () => {
    const L = newLobby(S);
    expect(addBot(L, 'Nova', seeded())).toBe(true);
    expect(addBot(L, 'Nova', seeded())).toBe(false);
  });
  it('wählt gültige Fahrzeug-Nummern', () => {
    const L = fillBots(newLobby(S), 7, seeded());
    expect(L.members.slice(1).every(m => m.veh >= 0 && m.veh < 10)).toBe(true);   // 10 Fahrzeuge seit Stage 0.21.0
  });
});

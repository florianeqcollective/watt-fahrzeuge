import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Room } from '../server/src/room.js';
import { MAX_PLAYERS } from '../server/src/protocol.js';

const mk = (id) => { const out = []; return { id, out, send: o => out.push(o), last: t => [...out].reverse().find(m => m.t === t) }; };

describe('Raum', () => {
  it('Erster Fahrer ist Gastgeber, Name wird bereinigt und eindeutig gemacht', () => {
    const r = new Room(), a = mk('a'), b = mk('b');
    r.message(a, { t: 'hello', name: '<Flo>' }); r.message(b, { t: 'hello', name: 'Flo' });
    const st = r.state(); expect(st.host).toBe('a'); expect(st.members.map(m => m.name)).toEqual(['Flo', 'Flo 2']);
    expect(a.out.find(m => m.you).you).toBe('a');
  });
  it('Höchstens MAX_PLAYERS, danach Fehler "voll"', () => {
    const r = new Room(); const cs = Array.from({ length: MAX_PLAYERS + 1 }, (_, i) => mk('c' + i));
    cs.forEach((c, i) => r.message(c, { t: 'hello', name: 'P' + i }));
    expect(r.members.size).toBe(MAX_PLAYERS); expect(cs[MAX_PLAYERS].last('error').code).toBe('voll');
  });
  it('Start nur durch Gastgeber, mit mindestens zwei und wenn alle bereit sind', () => {
    const r = new Room(), a = mk('a'), b = mk('b');
    r.message(a, { t: 'hello', name: 'A' }); r.message(a, { t: 'set', ready: true }); r.message(a, { t: 'start' });
    expect(a.last('error').code).toBe('zuwenig');
    r.message(b, { t: 'hello', name: 'B' }); r.message(a, { t: 'start' }); expect(a.last('error').code).toBe('nichtbereit');
    r.message(b, { t: 'set', ready: true }); r.message(b, { t: 'start' }); expect(r.phase).toBe('lobby');
    r.message(a, { t: 'start' }); expect(r.phase).toBe('race');
    expect(b.last('start').order).toEqual(['a', 'b']);
  });
  it('Positionen gehen an die anderen, nicht an den Absender, und sind begrenzt', () => {
    const r = new Room(), a = mk('a'), b = mk('b');
    r.message(a, { t: 'hello', name: 'A' }); r.message(b, { t: 'hello', name: 'B' }); r.message(a, { t: 'set', ready: true }); r.message(b, { t: 'set', ready: true }); r.message(a, { t: 'start' });
    r.message(a, { t: 'pos', s: 123.4, lat: 99, v: -5, lap: 2 });
    const p = b.last('pos'); expect(p).toMatchObject({ id: 'a', s: 123.4, lat: 30, v: 0, lap: 2 }); expect(a.out.some(m => m.t === 'pos')).toBe(false);
    r.message(b, { t: 'fin', time: 400.5 }); expect(a.last('fin')).toMatchObject({ id: 'b', time: 400.5 });
  });
  it('Gastgeber wechselt beim Verlassen, Spät-Beitritt im Rennen wird abgelehnt', () => {
    const r = new Room(), a = mk('a'), b = mk('b'), c = mk('c');
    r.message(a, { t: 'hello', name: 'A' }); r.message(b, { t: 'hello', name: 'B' }); r.message(a, { t: 'set', ready: true }); r.message(b, { t: 'set', ready: true }); r.message(a, { t: 'start' });
    r.message(c, { t: 'hello', name: 'C' }); expect(c.last('error').code).toBe('laeuft');
    r.leave(a); expect(r.state().host).toBe('b'); r.leave(b); expect(r.members.size).toBe(0); expect(r.phase).toBe('lobby');
  });
  it('Die Kopie von protocol.js im Server gleicht der im Spiel', () => {
    expect(readFileSync('server/src/protocol.js', 'utf8')).toBe(readFileSync('public/labor/party/net/protocol.js', 'utf8'));
  });
});

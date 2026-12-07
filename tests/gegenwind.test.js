import { describe, it, expect } from 'vitest';
import { GW, offerChance, createGW, forceOffer, stepGW, typeById, bandText, pickTargets, pickTargetsWithStart, applyStorm, stormLevel, stormGrade, stormSpeed } from '../public/labor/party/gegenwind.js';
import { makeRng } from '../src/core/rng.js';

const DT = 0.1;
// fährt n Sekunden mit festem Anteil der FTP und sammelt die Ereignisse
function ride(s, secs, rel, rank = 4, n = 4, rng = makeRng(1)) {
  const ev = []; for (let t = 0; t < secs - 1e-9; t += DT) ev.push(...stepGW(s, DT, { rank, n, rel: typeof rel === 'function' ? rel(t) : rel }, rng));
  return ev;
}

describe('Gegenwind: wer bekommt die Challenge', () => {
  it('der Erste nie, der Letzte am häufigsten, die Mitte abgestuft', () => {
    expect(offerChance(1, 4)).toBe(0);
    expect(offerChance(4, 4)).toBe(GW.chanceLast);
    expect(offerChance(2, 4)).toBeLessThan(offerChance(3, 4));
    expect(offerChance(3, 4)).toBeLessThan(offerChance(4, 4));
    expect(offerChance(1, 1)).toBe(0);
  });
  it('kommt zufällig: in 10 Minuten bekommt der Letzte meist ein paar Angebote, der Erste keins', () => {
    const count = (rank, seed) => { const rng = makeRng(seed), s = createGW(rng); return ride(s, 600, 0.9, rank, 4, rng).filter(e => e === 'offer').length; };
    const last = [1, 2, 3, 4, 5].map(seed => count(4, seed)), first = [1, 2, 3].map(seed => count(1, seed));
    expect(Math.max(...first)).toBe(0);
    expect(last.reduce((a, b) => a + b) / last.length).toBeGreaterThan(1);
    expect(new Set(last).size).toBeGreaterThan(1); // nicht jedes Rennen gleich
  });
});

describe('Gegenwind: Challenge 150 % FTP für 30 s', () => {
  it('wer 160 % hält, löst den Sturm nach gut 30 s aus', () => {
    const s = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    const ev = ride(s, 40, 1.6);
    expect(ev).toContain('start'); expect(ev).toContain('success'); expect(ev).not.toContain('fail');
  });
  it('wer nur 140 % fährt, startet nie, das Angebot verfällt', () => {
    const s = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    const ev = ride(s, GW.acceptS + 1, 1.4);
    expect(ev).toEqual(['expire']); expect(s.cooldown).toBeGreaterThan(0);
  });
  it('kurze Einbrüche sind erlaubt, wer zu lange nachlässt, scheitert', () => {
    // 2 s Einbruch in der Mitte: geht noch
    const a = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    expect(ride(a, 45, t => (t > 15 && t < 17 ? 0.8 : 1.7))).toContain('success');
    // nach 10 s komplett aufhören: gescheitert
    const b = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    const ev = ride(b, 45, t => (t < 10 ? 1.7 : 1.0));
    expect(ev).toContain('fail'); expect(ev).not.toContain('success');
  });
  it('relativ zur FTP: dieselbe Rechnung gilt für jede FTP (nur der Anteil zählt)', () => {
    const s = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    expect(ride(s, 40, 380 / 250)).toContain('success');  // 250 W FTP mit 380 W
    const t = forceOffer(createGW(makeRng(1), GW, 999), GW, 'sprint');
    expect(ride(t, 40, 230 / 150)).toContain('success');  // 150 W FTP mit 230 W
  });
  it('nach einer Challenge gibt es eine Pause', () => {
    const rng = makeRng(3), s = forceOffer(createGW(rng, GW, 999), GW, 'sprint');
    ride(s, 40, 1.7, 4, 4, rng);
    expect(ride(s, GW.cooldownS - 5, 0.9, 4, 4, rng)).not.toContain('offer');
  });
});

describe('Gegenwind: ruhige Challenges (75 % und 50 %)', () => {
  const fresh = id => forceOffer(createGW(makeRng(1), GW, 999), GW, id);
  it('75 %: wer im Band 70 bis 85 % bleibt, löst den Sturm aus; zu viel Druck zählt nicht', () => {
    const t = typeById('steady');
    expect(ride(fresh('steady'), t.holdS + 8, 0.78)).toContain('success');
    const over = fresh('steady'); over.relS = 1.0; // fährt schon länger mit 100 %
    expect(ride(over, GW.acceptS + 1, 1.0)).toEqual(['expire']); // wer drüber bleibt, startet nie
    const ev = ride(fresh('steady'), t.holdS + 10, x => (x < 20 ? 0.78 : 1.0)); // nach 20 s zu stark
    expect(ev).toContain('fail'); expect(ev).not.toContain('success');
  });
  it('50 %: locker im Band 50 bis 65 % halten', () => {
    const t = typeById('easy');
    expect(ride(fresh('easy'), t.holdS + 8, 0.57)).toContain('success');
    expect(ride(fresh('easy'), t.holdS + 10, x => (x < 15 ? 0.57 : 0.3))).toContain('fail'); // aufhören zu treten zählt nicht
  });
  it('vom Sprint-Tempo kommend schafft man den Einstieg ins Band rechtzeitig', () => {
    const s = fresh('easy'); s.relS = 0.95; // vorher normal gefahren
    expect(ride(s, typeById('easy').holdS + 15, 0.57)).toContain('success');
  });
  it('alle drei Arten kommen vor, zufällig gezogen', () => {
    const rng = makeRng(7), seen = new Set(); for (let i = 0; i < 60; i++) seen.add(forceOffer(createGW(rng, GW, 999), GW, null, rng).type.id);
    expect([...seen].sort()).toEqual(['easy', 'sprint', 'steady']);
  });
  it('Bandtext für die Anzeige', () => {
    expect(bandText(typeById('sprint'))).toBe('mindestens 150 %'); expect(bandText(typeById('steady'))).toBe('70 bis 85 %');
  });
});

describe('Gegenwind: Sturm', () => {
  it('trifft alle vor dem Auslöser, nicht die dahinter und nicht frisch Getroffene', () => {
    const riders = [{ id: 'du', pos: 100 }, { id: 'a', pos: 300 }, { id: 'b', pos: 200 }, { id: 'c', pos: 50 }, { id: 'd', pos: 400, immuneUntil: 70 }];
    expect(pickTargets(riders, 'du', 60).sort()).toEqual(['a', 'b']);
    expect(pickTargets(riders, 'du', 80).sort()).toEqual(['a', 'b', 'd']);
  });
  it('wer beim Start der Challenge vorn lag, bleibt Ziel, auch wenn er beim Sprint überholt wurde', () => {
    const riders = [{ id: 'du', pos: 500 }, { id: 'a', pos: 450 }, { id: 'b', pos: 600 }, { id: 'c', pos: 300, immuneUntil: 99 }];
    expect(pickTargetsWithStart(riders, 'du', 60, ['a', 'b', 'c']).sort()).toEqual(['a', 'b']); // c ist geschützt
    expect(pickTargetsWithStart(riders, 'du', 60, []).sort()).toEqual(['b']);
  });
  it('Grundlast am Trainer: spürbar, aber deutlich unter dem Sturm', () => {
    expect(GW.baseGrade).toBeGreaterThan(0); expect(GW.baseGrade).toBeLessThan(GW.peakGrade);
  });
  it('Schutzzeit nach einem Treffer', () => {
    const r = applyStorm({ id: 'a', pos: 1 }, 100);
    expect(r.stormEnd).toBe(100 + GW.stormS); expect(r.immuneUntil).toBe(100 + GW.stormS + GW.immuneS);
  });
  it('15 s, weich hoch und runter, auf dem Höhepunkt volle Steigung und weniger Tempo', () => {
    expect(stormLevel(-1)).toBe(0); expect(stormLevel(GW.stormS)).toBe(0);
    expect(stormLevel(GW.rampS / 2)).toBeGreaterThan(0); expect(stormLevel(GW.rampS / 2)).toBeLessThan(1);
    expect(stormGrade(GW.stormS / 2)).toBeCloseTo(GW.peakGrade, 6);
    expect(stormSpeed(GW.stormS / 2)).toBeCloseTo(GW.gameSlow, 6);
    expect(stormSpeed(GW.stormS + 1)).toBe(1);
    // keine Sprünge: zwischen zwei Zehntelsekunden ändert sich die Steigung höchstens um gut 0,5 %
    let max = 0; for (let t = 0; t < GW.stormS; t += 0.1) max = Math.max(max, Math.abs(stormGrade(t + 0.1) - stormGrade(t)));
    expect(max).toBeLessThan(0.6);
  });
});

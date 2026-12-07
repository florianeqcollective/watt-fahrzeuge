import { describe, it, expect } from 'vitest';
import { stormDuration, GW, offerChance, createGW, forceOffer, stepGW, typeById, bandText, pickTargets, pickTargetsWithStart, applyStorm, stormLevel, stormGrade, stormSpeed } from '../public/labor/party/gegenwind.js';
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

// Fahrer, der im Takt von 4 s einen Anteil p der Zeit im Bereich ist und sonst daneben liegt
const pattern = (p, inRel, outRel) => t => ((t % 4) < 4 * p ? inRel : outRel);

describe('Gegenwind: Aufladen (Sprint ab 150 %)', () => {
  const fresh = id => forceOffer(createGW(makeRng(1), GW, 999), GW, id);
  it('wer durchgehend 160 % fährt, lädt in gut 20 s auf und löst den Sturm aus', () => {
    const ev = ride(fresh('sprint'), 30, 1.6);
    expect(ev).toContain('start'); expect(ev).toContain('success'); expect(ev).not.toContain('fail');
  });
  it('wer nur 115 % fährt, kommt nie in den Bereich, das Angebot verfällt', () => {
    const s = fresh('sprint'); const ev = ride(s, GW.acceptS + 1, 1.15);
    expect(ev).toEqual(['expire']); expect(s.cooldown).toBeGreaterThan(0);
  });
  it('rausfallen kostet Ladung, beendet aber nichts', () => {
    const s = fresh('sprint'); ride(s, 10, 1.7); const c1 = s.charge; ride(s, 4, 1.0);
    expect(s.phase).toBe('hold'); expect(s.charge).toBeLessThan(c1); expect(s.charge).toBeGreaterThan(0);
  });
  it('wer nach 10 s aufhört, verpasst es, wenn das Zeitfenster abläuft', () => {
    const ev = ride(fresh('sprint'), 40, t => (t < 10 ? 1.7 : 1.0));
    expect(ev).toContain('fail'); expect(ev).not.toContain('success');
  });
  it('relativ zur FTP: nur der Anteil zählt', () => {
    expect(ride(fresh('sprint'), 30, 380 / 250)).toContain('success');
    expect(ride(fresh('sprint'), 30, 230 / 150)).toContain('success');
  });
  it('nach einer Challenge gibt es eine Pause', () => {
    const rng = makeRng(3), s = forceOffer(createGW(rng, GW, 999), GW, 'sprint');
    ride(s, 30, 1.7, 4, 4, rng);
    expect(ride(s, GW.cooldownS - 5, 0.9, 4, 4, rng)).not.toContain('offer');
  });
});

describe('Gegenwind: schaffbar bei etwa 68 % der Zeit im Bereich (Kevin: „in 70-80% schaffen“, dann 20 % mehr Zeit)', () => {
  const tryIt = (id, p) => { const t = typeById(id), mid = t.hi === Infinity ? 1.65 : (t.lo + t.hi) / 2, out = t.hi === Infinity ? 0.85 : t.hi + 0.15;
    const s = forceOffer(createGW(makeRng(1), GW, 999), GW, id); s.relS = mid; return ride(s, t.chargeS * GW.windowK + 5, pattern(p, mid, out)); };
  for (const id of ['sprint', 'steady', 'easy']) {
    it(id + ': 85 % der Zeit im Bereich reicht, 60 % nicht', () => {
      expect(tryIt(id, 0.85)).toContain('success');
      expect(tryIt(id, 0.6)).toContain('fail');
    });
  }
});

describe('Gegenwind: ruhige Challenges (Räume 70 bis 85 % und 50 bis 65 %)', () => {
  const fresh = id => forceOffer(createGW(makeRng(1), GW, 999), GW, id);
  it('Gleichmäßig: im Bereich aufladen; zu viel Druck zählt nicht', () => {
    const t = typeById('steady');
    expect(ride(fresh('steady'), t.chargeS + 8, 0.78)).toContain('success');
    const over = fresh('steady'); over.relS = 1.0; // fährt schon länger mit 100 %
    expect(ride(over, GW.acceptS + 1, 1.0)).toEqual(['expire']);
    const ev = ride(fresh('steady'), t.chargeS * GW.windowK + 5, x => (x < 10 ? 0.78 : 1.0)); // nach 10 s zu stark
    expect(ev).toContain('fail'); expect(ev).not.toContain('success');
  });
  it('Locker: im Bereich 50 bis 65 %; aufhören zu treten zählt nicht', () => {
    const t = typeById('easy');
    expect(ride(fresh('easy'), t.chargeS + 8, 0.57)).toContain('success');
    expect(ride(fresh('easy'), t.chargeS * GW.windowK + 5, x => (x < 10 ? 0.57 : 0.25))).toContain('fail');
  });
  it('vom normalen Tempo kommend gelingt der Einstieg rechtzeitig', () => {
    const s = fresh('easy'); s.relS = 0.95;
    expect(ride(s, typeById('easy').chargeS + 15, 0.57)).toContain('success');
  });
  it('alle drei Arten kommen vor, zufällig gezogen', () => {
    const rng = makeRng(7), seen = new Set(); for (let i = 0; i < 60; i++) seen.add(forceOffer(createGW(rng, GW, 999), GW, null, rng).type.id);
    expect([...seen].sort()).toEqual(['easy', 'sprint', 'steady']);
  });
  it('Bandtext für die Anzeige', () => {
    expect(bandText(typeById('steady'))).toBe('60 bis 90 %'); expect(bandText(typeById('easy'))).toBe('40 bis 70 %'); expect(bandText(typeById('sprint'))).toBe('mindestens 125 %');
  });
});

describe('Gegenwind: nur wer frei ist, bekommt eine Challenge', () => {
  it('während einer anderen Aufgabe oder dem Achterbahn-Sprint kommt kein Angebot, danach schon', () => {
    const rng = makeRng(5), s = createGW(rng, GW, 1);
    const ev = []; for (let t = 0; t < 120; t += DT) ev.push(...stepGW(s, DT, { rank: 4, n: 4, rel: 0.9, busy: true }, rng));
    expect(ev).not.toContain('offer');
    const ev2 = []; for (let t = 0; t < 300; t += DT) ev2.push(...stepGW(s, DT, { rank: 4, n: 4, rel: 0.9, busy: false }, rng));
    expect(ev2).toContain('offer');
  });
  it('als Letzter mit fast durchgehenden Aufgaben kommt die Challenge trotzdem regelmäßig (sobald man kurz frei ist)', () => {
    const rng = makeRng(7), s = createGW(rng, GW, 1); let offers = 0;
    // 13 s Aufgabe, 4 s frei, immer im Wechsel; wer das Angebot bekommt, lässt es verfallen
    for (let t = 0; t < 600; t += DT) offers += stepGW(s, DT, { rank: 6, n: 6, rel: 0.2, busy: t % 17 < 13 }, rng).filter(e => e === 'offer').length;
    expect(offers).toBeGreaterThanOrEqual(5);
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
  it('je weiter hinten der Auslöser, desto länger der Sturm', () => {
    expect(stormDuration(6, 6)).toBe(GW.stormMaxS); expect(stormDuration(2, 6)).toBe(GW.stormMinS);
    expect(GW.stormMaxS).toBe(26); // Letzter: 30 % länger als die früheren 20 s
    expect(stormDuration(4, 6)).toBeGreaterThan(stormDuration(3, 6)); expect(stormDuration(5, 6)).toBeLessThan(stormDuration(6, 6));
  });
  it('eigene Dauer: Sturm über 20 s läuft länger, Steigung folgt der Dauer', () => {
    const r = applyStorm({ id: 'a' }, 0, GW, 20);
    expect(r.stormEnd).toBe(20); expect(stormLevel(17, GW, 20)).toBeGreaterThan(0.9); expect(stormLevel(17, GW, 15)).toBe(0);
    expect(stormGrade(10, GW, 20)).toBeCloseTo(GW.peakGrade, 6);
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

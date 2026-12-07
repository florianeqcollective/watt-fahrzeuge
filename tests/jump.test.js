import { describe, it, expect } from 'vitest';
import { neededSpeed, flightDistance, takeoffSpeed, jumpFactor, arcHeight } from '../public/labor/party/jump.js';

// Werte wie auf der Shanghai-Strecke: Lücke ca. 63 m, Kante mit 34 % Steigung, Landung 3,1 m tiefer
const GAP = 63, LIP = 0.34, DH = 3.1;
const vNeed = neededSpeed(GAP, DH, LIP);

describe('Sprung über die Lücke', () => {
  it('Mindestgeschwindigkeit trägt genau über die Lücke', () => {
    expect(flightDistance(vNeed, LIP, DH)).toBeCloseTo(GAP, 6);
  });
  it('60 % FTP im Anlauf reichen knapp, 40 % nicht', () => {
    expect(flightDistance(takeoffSpeed(vNeed, 0.6), LIP, DH)).toBeGreaterThanOrEqual(GAP);
    expect(flightDistance(takeoffSpeed(vNeed, 0.4), LIP, DH)).toBeLessThan(GAP);
  });
  it('mehr FTP-Anteil gibt mehr Weite, ab 200 % keine weitere Steigerung', () => {
    const d = r => flightDistance(takeoffSpeed(vNeed, r), LIP, DH);
    expect(d(1.0)).toBeGreaterThan(d(0.8));
    expect(d(1.5)).toBeGreaterThan(d(1.0));
    expect(d(3.0)).toBeCloseTo(d(2.0), 6);
  });
  it('fair: Weite hängt nur vom Anteil der FTP ab, nicht von absoluten Watt', () => {
    // 150 W bei 150 W FTP und 300 W bei 300 W FTP sind beide 100 % FTP
    expect(takeoffSpeed(vNeed, 150 / 150)).toBe(takeoffSpeed(vNeed, 300 / 300));
    expect(jumpFactor(0.6)).toBeCloseTo(1, 6);
  });
  it('Flugbahn startet an der Kante und steigt zuerst', () => {
    expect(arcHeight(vNeed, LIP, 0)).toBe(0);
    expect(arcHeight(vNeed, LIP, 10)).toBeGreaterThan(0);
    expect(arcHeight(vNeed, LIP, GAP)).toBeCloseTo(-DH, 6);
  });
});

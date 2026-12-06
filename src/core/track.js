/**
 * Strecke aus Abschnitten [Länge m, Steigung %]. Punkt-zu-Punkt, Höhe startet bei 0.
 * Die Steigung wird über ±10 Stützstellen (je 10 m) geglättet, damit es keine Knicke gibt.
 */
export function makeTrack(segments) {
  const step = 10;
  const raw = [];
  for (const [len, pct] of segments) for (let i = 0; i < len / step; i++) raw.push(pct / 100);
  const n = raw.length;
  const win = 10;
  const sm = raw.map((_, i) => {
    let a = 0;
    let c = 0;
    for (let k = -win; k <= win; k++) {
      const j = Math.min(n - 1, Math.max(0, i + k));
      a += raw[j];
      c++;
    }
    return a / c;
  });
  const elev = [0];
  for (let i = 0; i < n; i++) elev.push(elev[i] + sm[i] * step);
  const length = n * step;
  const idx = (d) => {
    const x = Math.min(length - 1e-6, Math.max(0, d)) / step;
    const i = Math.floor(x);
    return [i, x - i];
  };
  return {
    length,
    grade(d) {
      const [i, f] = idx(d);
      return sm[i] * (1 - f) + sm[Math.min(n - 1, i + 1)] * f;
    },
    elevation(d) {
      const [i, f] = idx(d);
      return elev[i] * (1 - f) + elev[i + 1] * f;
    },
    minMaxElevation() {
      return [Math.min(...elev), Math.max(...elev)];
    },
  };
}

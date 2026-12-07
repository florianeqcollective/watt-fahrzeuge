import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('route-raw.json', 'utf8'));
const R = 6371000, rad = Math.PI / 180, hav = (a, b) => { const dl = (b[1] - a[1]) * rad, dn = (b[0] - a[0]) * rad; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const d = [0]; for (let i = 1; i < c.length; i++) d.push(d[i - 1] + hav(c[i - 1], c[i]));
const L = d[d.length - 1], STEP = 100, n = Math.floor(L / STEP) + 1, out = []; let j = 0;
for (let k = 0; k < n; k++) { const s = Math.min(k * STEP, L); while (j < d.length - 2 && d[j + 1] < s) j++; const t = (s - d[j]) / ((d[j + 1] - d[j]) || 1), p = c[j], q = c[j + 1]; out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (p[2] ?? 0) + ((q[2] ?? 0) - (p[2] ?? 0)) * t]); }
const e = out.map(p => p[2]), sm = e.map((_, i) => { let s = 0, m = 0; for (let k = -2; k <= 2; k++) { const v = e[i + k]; if (v !== undefined) { s += v; m++; } } return s / m; });
console.log('Gesamt', (L / 1000).toFixed(1), 'km, Punkte', n);
// 40-km-Etappen; letzte unter 20 km wird angehängt
const per = 400, cuts = []; for (let a = 0; a < n - 1; a += per) cuts.push([a, Math.min(n - 1, a + per)]);
if (cuts.length > 1 && cuts[cuts.length - 1][1] - cuts[cuts.length - 1][0] < 200) { const l = cuts.pop(); cuts[cuts.length - 1][1] = l[1]; }
const stages = cuts.map(([a, b], i) => { const lon = out.slice(a, b + 1).map(p => +p[0].toFixed(5)), lat = out.slice(a, b + 1).map(p => +p[1].toFixed(5)), ele = sm.slice(a, b + 1).map(v => Math.round(v));
  let up = 0; for (let k = 1; k < ele.length; k++) up += Math.max(0, ele[k] - ele[k - 1]);
  return { i: i + 1, km0: a / 10, step: 100, length: (b - a) * 100, lon, lat, ele, up: Math.round(up) }; });
stages.forEach(s => console.log('Etappe', s.i, 'ab km', s.km0, (s.length / 1000).toFixed(1), 'km', s.up, 'hm', 'Höhe', Math.min(...s.ele), '-', Math.max(...s.ele)));
fs.writeFileSync('stages.json', JSON.stringify(stages));

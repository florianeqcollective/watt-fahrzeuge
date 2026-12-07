// Baut aus Route (stages.json), OpenStreetMap-Daten (osm-XX.json) und Texten (texts.mjs) die Etappen-Dateien der Deutschlandreise.
import fs from 'node:fs';
import { PLACE, SPOTS, TIPS } from './texts.mjs';
const OUT = process.argv[2];
const stages = JSON.parse(fs.readFileSync('stages.json', 'utf8'));
const peaksAll = fs.existsSync('peaks-all.json') ? JSON.parse(fs.readFileSync('peaks-all.json', 'utf8')) : [];
const counties = fs.existsSync('counties.json') ? JSON.parse(fs.readFileSync('counties.json', 'utf8')) : {};
const rad = Math.PI / 180, dist = (lon1, lat1, lon2, lat2) => { const x = (lon2 - lon1) * Math.cos((lat1 + lat2) / 2 * rad) * 111320, y = (lat2 - lat1) * 110540; return Math.hypot(x, y); };
const WIDTH = { 'Elbe': 380, 'Norderelbe': 300, 'Süderelbe': 250, 'Donau': 120, 'Main': 110, 'Weser': 150, 'Lech': 70, 'Fulda': 45, 'Leine': 30, 'Wertach': 35, 'Wörnitz': 25, 'Tauber': 20, 'Aller': 45, 'Ilmenau': 20, 'Eider': 40, 'Stör': 30, 'Alster': 40, 'Werra': 50, 'Sinn': 18, 'Fränkische Saale': 25, 'Schmutter': 12, 'Paar': 15 };
const nearest = (s, lon, lat) => { let b = 0, bd = 1e18; for (let i = 0; i < s.lon.length; i++) { const d = dist(lon, lat, s.lon[i], s.lat[i]); if (d < bd) { bd = d; b = i; } } return { i: b, d: bd }; };
const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return Math.abs(a / 2) * 111320 * 70000; };
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const thin = (pts, m) => { const o = [pts[0]]; let acc = 0; for (let i = 1; i < pts.length; i++) { acc += dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); if (acc > m || i === pts.length - 1) { o.push(pts[i]); acc = 0; } } return o; };
const index = [], line = []; let prevTo = null;
for (const s of stages) {
  const of = `osm-${String(s.i).padStart(2, '0')}.json`, osm = fs.existsSync(of) ? JSON.parse(fs.readFileSync(of, 'utf8')) : { main: [], peaks: [] }, lenKm = s.length / 1000;
  // Orte an der Route
  let towns = [];
  for (const e of osm.main) { if (e.type !== 'node' || !e.tags || !e.tags.place || !e.tags.name) continue; const pl = e.tags.place, n = nearest(s, e.lon, e.lat), lim = pl === 'city' ? (parseInt(e.tags.population, 10) > 300000 ? 9000 : 4500) : pl === 'town' ? 1500 : 600; if (n.d > lim) continue;
    const pop = parseInt(String(e.tags.population || '').replace(/[^0-9]/g, ''), 10) || null, half = Math.min(6, Math.max(0.3, 0.25 + Math.sqrt(pop || (pl === 'city' ? 80000 : pl === 'town' ? 8000 : 600)) / 190)), km = n.i / 10;
    towns.push({ name: e.tags.name, km, a: Math.max(0, km - half), b: Math.min(lenKm, km + half), type: pl === 'city' ? 'stadt' : pl === 'town' ? 'ort' : 'dorf', pop, osmid: e.id, lon: e.lon, lat: e.lat }); }
  towns.sort((a, b) => a.km - b.km); const rank = t => (t.type === 'stadt' ? 3e7 : t.type === 'ort' ? 2e7 : 1e7) + (t.pop || 0);
  const keep = []; for (const t of towns.sort((a, b) => rank(b) - rank(a))) if (!keep.some(k => t.a < k.b + 0.2 && t.b > k.a - 0.2)) keep.push(t); towns = keep.sort((a, b) => a.km - b.km);
  const TOWNS = towns.map(t => ({ name: t.name, a: +t.a.toFixed(2), b: +t.b.toFixed(2), type: t.type, church: +t.km.toFixed(2), pop: t.pop ? Math.round(t.pop / (t.pop > 20000 ? 1000 : 100)) * (t.pop > 20000 ? 1000 : 100) : null, county: counties[t.osmid] || '', land: 'de' }));
  // Start- und Zielname
  const nameAt = km => { const sc = t => (t.type === 'stadt' ? 6 : t.type === 'ort' ? 3 : 0) + Math.log10(t.pop || 300) - Math.abs(t.km - km) * 0.9; const c = towns.filter(t => Math.abs(t.km - km) < 8).sort((a, b) => sc(b) - sc(a))[0]; return c ? c.name : 'km ' + Math.round(s.km0 + km); };
  // Flüsse
  const RIVERS = []; for (const e of osm.main) { if (e.type !== 'way' || !e.tags || e.tags.waterway !== 'river' || !e.geometry) continue; const pts = thin(e.geometry.map(g => [+g.lon.toFixed(5), +g.lat.toFixed(5)]), 40); if (pts.length < 2) continue;
    const name = e.tags.name, w = parseFloat(e.tags.width) || WIDTH[name] || 18; let r = RIVERS.find(x => x.name === name); if (!r) RIVERS.push(r = { name, w, lines: [] }); r.lines.push(pts); }
  // Seen (benannt, groß genug, nahe der Route, aber nicht über der Straße)
  const LAKES = []; for (const e of osm.main) { if (e.type !== 'way' || !e.tags || e.tags.natural !== 'water' || !e.geometry || !e.tags.name) continue; if (/river|canal|stream|ditch|basin|wastewater/.test(e.tags.water || '')) continue; const p = thin(e.geometry.map(g => [+g.lon.toFixed(5), +g.lat.toFixed(5)]), 25); if (p.length < 4 || area(p) < 40000) continue;
    let md = 1e9, mi = 0, hit = false; for (let i = 0; i < s.lon.length; i += 2) { if (inPoly(p, s.lon[i], s.lat[i])) { hit = true; break; } for (const q of p) { const d = dist(q[0], q[1], s.lon[i], s.lat[i]); if (d < md) { md = d; mi = i; } } } if (hit || md > 2500 || md < 25) continue;
    LAKES.push({ name: e.tags.name, level: s.ele[mi] - 2, poly: p }); }
  // Berge (deutlich höher als die Strecke)
  const maxE = Math.max(...s.ele), PEAKS = (osm.peaks.length ? osm.peaks : peaksAll).filter(e => e.tags && e.tags.ele && e.tags.name).map(e => [e.tags.name, +e.lon.toFixed(4), +e.lat.toFixed(4), parseFloat(String(e.tags.ele).replace(',', '.'))]).filter(p => p[3] > Math.max(maxE + 120, 300) && nearest(s, p[1], p[2]).d < 28000 && nearest(s, p[1], p[2]).d > 1500).sort((a, b) => b[3] - a[3]).reduce((acc, p) => { if (acc.length < 28 && !acc.some(q => dist(p[1], p[2], q[1], q[2]) < 3000)) acc.push(p); return acc; }, []); // Gipfel verteilt: mindestens 3 km Abstand
  // Landschaftszonen aus der Unruhe des Höhenprofils
  const ZONES = []; const lat = s.lat[0]; for (let a = 0; a < lenKm; a += 4) { const seg = s.ele.slice(a * 10, Math.min(s.ele.length, (a + 4) * 10)), mu = seg.reduce((x, y) => x + y, 0) / seg.length, sd = Math.sqrt(seg.reduce((x, y) => x + (y - mu) ** 2, 0) / seg.length);
    ZONES.push({ a, b: Math.min(lenKm, a + 4), kind: sd > 12 ? 'huegel' : 'flach', amp: Math.round(Math.min(26, Math.max(4, sd * 1.4 + (lat < 51 ? 6 : 2)))), forest: +(lat > 53 ? 0.22 : lat > 50.5 ? 0.45 : 0.38).toFixed(2) }); }
  // Info-Tafeln
  const POIS = [{ id: 'start', km: 0.1, cat: 'Etappe', title: `Etappe ${s.i}: ${prevTo || nameAt(0)} → ${s.i === stages.length ? 'Grenze bei Füssen' : nameAt(lenKm)}`, text: `${lenKm.toFixed(0)} km und rund ${Math.round(s.up / 10) * 10} Höhenmeter. ` + (towns.length ? 'Unterwegs: ' + towns.filter(t => t.type !== 'dorf').map(t => t.name).slice(0, 5).join(', ') + '.' : 'Unterwegs viel Landschaft.') }];
  for (const t of towns) { const tx = PLACE[t.name]; if (tx) POIS.push({ id: 'p' + t.osmid, km: +Math.max(0.3, t.km - 0.2).toFixed(2), cat: tx[0], title: tx[1], text: tx[2] }); }
  SPOTS.forEach((sp, k) => { const n = nearest(s, sp[0], sp[1]); if (n.d < 5000) POIS.push({ id: 'spot' + k, km: +Math.max(0.3, n.i / 10).toFixed(2), cat: sp[2], title: sp[3], text: sp[4] }); });
  POIS.push({ id: 'tip', km: +(lenKm / 2).toFixed(1), cat: 'Tipp', title: 'Halbzeit der Etappe', text: TIPS[(s.i - 1) % TIPS.length] });
  POIS.sort((a, b) => a.km - b.km); for (let k = 1; k < POIS.length; k++) if (POIS[k].km <= POIS[k - 1].km + 0.4) POIS[k].km = +(POIS[k - 1].km + 0.4).toFixed(2); const PO = POIS.filter(p => p.km < lenKm - 0.2);
  const from = prevTo || nameAt(0), to = s.i === stages.length ? 'Grenze bei Füssen' : nameAt(lenKm); prevTo = to;
  const STAGE = { id: 'de' + s.i, nr: s.i, name: `${from} → ${to}`, from, to, km0: s.km0, next: '' };
  const ROUTE = { step: 100, length: s.length, lon: s.lon, lat: s.lat, ele: s.ele };
  const nn = String(s.i).padStart(2, '0');
  fs.writeFileSync(`${OUT}/etappe-${nn}.js`, `// Deutschlandreise, Etappe ${s.i}: ${from} -> ${to} (automatisch erzeugt am 07.12.2026, nicht von Hand bearbeiten).\n// Route: BRouter (trekking) auf OpenStreetMap-Daten (ODbL, (c) OpenStreetMap-Mitwirkende), Höhen SRTM, geglättet. Orte, Einwohner, Flüsse, Seen, Gipfel: OpenStreetMap.\n// Info-Texte: Claude. Einwohnerzahlen aus OpenStreetMap (gerundet), nicht amtlich geprüft.\nexport const STAGE = ${JSON.stringify(STAGE)};\nexport const ROUTE = ${JSON.stringify(ROUTE)};\nexport const ZONES = ${JSON.stringify(ZONES)};\nexport const TOWNS = ${JSON.stringify(TOWNS)};\nexport const LAKES = ${JSON.stringify(LAKES)};\nexport const RIVERS = ${JSON.stringify(RIVERS)};\nexport const PEAKS = ${JSON.stringify(PEAKS)};\nexport const POIS = ${JSON.stringify(PO)};\n`);
  index.push({ i: s.i - 1, from, to, km: +lenKm.toFixed(1), mode: 'ride', region: 'de', hi: towns.filter(t => t.type !== 'dorf').map(t => t.name).slice(0, 4).join(', '), built: true });
  for (let k = 0; k < s.lon.length; k += 20) line.push([s.lon[k], s.lat[k]]);
  console.log('Etappe', s.i, from, '->', to, '| Orte', TOWNS.length, 'Flüsse', RIVERS.length, 'Seen', LAKES.length, 'Gipfel', PEAKS.length, 'Tafeln', PO.length);
}
index.forEach((x, k) => { if (index[k + 1]) x.next = index[k + 1].from + ' → ' + index[k + 1].to; });
fs.writeFileSync(`${OUT}/index.js`, `// Deutschlandreise: Etappenliste und vereinfachte Gesamtroute (alle 2 km) für die Karte. Automatisch erzeugt.\nexport const DE_STAGES = ${JSON.stringify(index)};\nexport const DE_LINE = ${JSON.stringify(line)};\n`);
console.log('fertig', index.length, 'Etappen');

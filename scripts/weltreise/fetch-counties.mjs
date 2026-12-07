// Landkreis je Ort über Nominatim (höchstens eine Anfrage pro Sekunde), Ergebnis in counties.json (Schlüssel: OSM-Knoten-ID)
import fs from 'node:fs';
const out = fs.existsSync('counties.json') ? JSON.parse(fs.readFileSync('counties.json', 'utf8')) : {};
const stages = JSON.parse(fs.readFileSync('stages.json', 'utf8')); const rad = Math.PI / 180;
const dist = (lon1, lat1, lon2, lat2) => Math.hypot((lon2 - lon1) * Math.cos((lat1 + lat2) / 2 * rad) * 111320, (lat2 - lat1) * 110540);
for (const s of stages) { const f = `osm-${String(s.i).padStart(2, '0')}.json`; if (!fs.existsSync(f)) continue; const osm = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const e of osm.main) { if (e.type !== 'node' || !e.tags || !e.tags.place || out[e.id] !== undefined) continue; let md = 1e9; for (let i = 0; i < s.lon.length; i += 3) md = Math.min(md, dist(e.lon, e.lat, s.lon[i], s.lat[i])); const lim = e.tags.place === 'city' ? 3500 : e.tags.place === 'town' ? 1500 : 600; if (md > lim) continue;
    try { const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${e.lat}&lon=${e.lon}`, { headers: { 'User-Agent': 'route-draft-client/1.0' } }); const j = await r.json(), a = j.address || {};
      const c = a.county || (a.city && (e.tags.place === 'city') ? 'Kreisfreie Stadt' : '') || a.state || ''; out[e.id] = c; console.log(e.tags.name, '|', c); } catch { console.log('Fehler', e.tags.name); }
    fs.writeFileSync('counties.json', JSON.stringify(out)); await new Promise(r => setTimeout(r, 1100)); } }
console.log('fertig', Object.keys(out).length);

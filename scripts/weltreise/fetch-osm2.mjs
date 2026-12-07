// Orte, Flüsse, Seen je Etappe (zwei Arbeiter, verschiedene Server) und Gipfel einmal für die ganze Strecke
import fs from 'node:fs';
const stages = JSON.parse(fs.readFileSync('stages.json', 'utf8'));
const EP = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function q(query, w) { for (let t = 0; t < 20; t++) { const ep = EP[(t + w) % EP.length]; try { const r = await fetch(ep, { method: 'POST', headers: { 'User-Agent': 'route-draft-client/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query), signal: AbortSignal.timeout(180000) }); const tx = await r.text(); if (tx.startsWith('{')) return JSON.parse(tx); } catch { /* nächster Versuch */ } await new Promise(r => setTimeout(r, Math.min(45000, 4000 * 1.6 ** t))); } throw new Error('Overpass'); }
if (!fs.existsSync('peaks-all.json')) { const p = await q('[out:json][timeout:170];node["natural"="peak"]["name"](if: number(t["ele"]) > 350)(47.15,8.9,55.0,11.6);out;', 0); fs.writeFileSync('peaks-all.json', JSON.stringify(p.elements)); console.log('Gipfel gesamt', p.elements.length); }
const todo = stages.filter(s => !fs.existsSync(`osm-${String(s.i).padStart(2, '0')}.json`));
async function worker(w) { while (todo.length) { const s = todo.shift(); const la0 = Math.min(...s.lat) - 0.04, la1 = Math.max(...s.lat) + 0.04, lo0 = Math.min(...s.lon) - 0.06, lo1 = Math.max(...s.lon) + 0.06, bb = `${la0},${lo0},${la1},${lo1}`;
  try { const r = await q(`[out:json][timeout:170];(node["place"~"^(city|town|village)$"](${bb});way["waterway"="river"]["name"](${bb});way["natural"="water"]["name"](${bb}););out geom;`, w);
    fs.writeFileSync(`osm-${String(s.i).padStart(2, '0')}.json`, JSON.stringify({ main: r.elements, peaks: [] })); console.log('Etappe', s.i, 'Elemente', r.elements.length); } catch { console.log("Etappe", s.i, "FEHLER"); }
  await new Promise(r => setTimeout(r, 2000)); } }
await Promise.all([worker(0), worker(1)]); console.log('fertig');

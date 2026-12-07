// Holt die Radroute Flensburg -> Füssen in Teilstücken von BRouter (Profil trekking)
import fs from 'node:fs';
const WP = [['Flensburg', 9.4321, 54.7836], ['Schleswig', 9.5664, 54.5153], ['Rendsburg', 9.6631, 54.3066], ['Neumünster', 9.9840, 54.0727], ['Hamburg', 9.9937, 53.5511], ['Lüneburg', 10.4115, 53.2464],
  ['Wilsede', 9.9640, 53.1650], ['Celle', 10.0805, 52.6226], ['Hannover', 9.7320, 52.3759], ['Hildesheim', 9.9511, 52.1508], ['Göttingen', 9.9158, 51.5413], ['Kassel', 9.4797, 51.3127],
  ['Fulda', 9.6808, 50.5558], ['Würzburg', 9.9534, 49.7913], ['Rothenburg', 10.1867, 49.3771], ['Dinkelsbühl', 10.3196, 49.0697], ['Nördlingen', 10.4883, 48.8513], ['Donauwörth', 10.7797, 48.7186],
  ['Augsburg', 10.8978, 48.3705], ['Landsberg', 10.8706, 48.0479], ['Schongau', 10.8960, 47.8113], ['Füssen', 10.7004, 47.5696], ['Grenze', 10.6769, 47.5585]];
const all = [];
for (let i = 0; i < WP.length - 1; i++) {
  const a = WP[i], b = WP[i + 1], url = `https://brouter.de/brouter?lonlats=${a[1]},${a[2]}|${b[1]},${b[2]}&profile=trekking&alternativeidx=0&format=geojson`;
  let j = null; for (let t = 0; t < 3 && !j; t++) { try { const r = await fetch(url, { headers: { 'User-Agent': 'route-draft-client/1.0' } }); const tx = await r.text(); j = JSON.parse(tx); } catch { await new Promise(r => setTimeout(r, 2000)); } }
  if (!j) { console.log('FEHLER', a[0], b[0]); process.exit(1); }
  const c = j.features[0].geometry.coordinates; console.log(a[0], '->', b[0], Math.round(j.features[0].properties['track-length'] / 1000), 'km', j.features[0].properties['filtered ascend'], 'hm');
  all.push(...(i ? c.slice(1) : c)); await new Promise(r => setTimeout(r, 1200));
}
fs.writeFileSync('route-raw.json', JSON.stringify(all)); console.log('Punkte', all.length);

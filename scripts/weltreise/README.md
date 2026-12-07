# Deutschlandreise neu erzeugen

Die Etappen in `public/labor/weltreise/de/` entstehen automatisch. Arbeitsordner: ein beliebiger leerer Ordner (Zwischendateien werden dort abgelegt, nicht im Repo).

1. `node fetch-route.mjs` – Radroute Flensburg → Füssen von BRouter (Profil trekking) in Teilstücken, ergibt `route-raw.json`.
2. `node split.mjs` – alle 100 m abtasten, Höhe glätten, in 40-km-Etappen teilen (`stages.json`).
3. `node fetch-osm2.mjs` – Orte, Flüsse, Seen je Etappe und Gipfel für die ganze Strecke von Overpass (OpenStreetMap). Die öffentlichen Server sind oft ausgelastet; das Skript wartet und wechselt den Server.
4. `node fetch-counties.mjs` – Landkreis je Ort über Nominatim (höchstens eine Anfrage pro Sekunde, Nutzungsregeln von Nominatim beachten).
5. `node build-de.mjs <Pfad zu public/labor/weltreise/de>` – schreibt `etappe-XX.js` und `index.js`. Info-Texte stehen in `texts.mjs`.

Quellen und Lizenzen: Route und Ortsdaten © OpenStreetMap-Mitwirkende (ODbL), Routing BRouter, Höhen SRTM. Die Info-Texte sind von Claude geschrieben (allgemein bekannte Fakten, nicht einzeln belegt). Einwohnerzahlen aus OpenStreetMap, gerundet, nicht amtlich geprüft.

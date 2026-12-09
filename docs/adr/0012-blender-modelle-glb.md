# ADR-0012: Modelle aus Blender als GLB-Dateien

Status: vorgeschlagen (Claude-Vorschlag beim Neubau der Schwanensee-Runde, Auftrag Kevin 08.12.2026: „schwanensee strecke … mit blender komplett neu bauen / vollkommen verbessern“) · Datum: 2026-12-08

## Kontext
Bisher entsteht die ganze Landschaft der Stage im Code aus Grundkörpern (Kugeln, Kegel, Quader). Für Schwäne, Bauwerke und Bäume mit erkennbarer Form stößt das an Grenzen: Der Code wird lang, und Formen lassen sich nur schwer prüfen. Blender ist auf dem Rechner der Gründer vorhanden und per MCP aus Claude heraus steuerbar.

## Entscheidung
- Landschaftsmodelle werden in Blender gebaut oder als **CC0-Fotoscans (Poly Haven)** in Blender verkleinert (ohne Normalen- und Rauheitskarten, Diffuse-Textur als JPEG in der GLB), die Quelldatei liegt unter `labor/blender/` (z. B. `schwanensee.blend`), der Export als **GLB ohne Texturen** unter `public/labor/party/modelle/`. Farben sind Materialfarben.
- Geladen wird mit dem **GLTFLoader von three.js r128** (gleiche Version wie Three.js, ADR-0001) aus dem CDN, wie schon in `public/labor/fahrzeuge-entwuerfe/cellcog/`.
- `public/labor/party/modelle.js` wandelt jedes Objekt der Datei in Teile (Geometrie + Lambert-Material) um und setzt sie als Instanzen (viele gleiche Dinge) oder als Gruppe (bewegte Dinge). So passen die Modelle zum Licht der übrigen Welt.
- Plätze werden beim Streckenbau festgelegt (fester Zufall), die Modelle kommen dazu, sobald die Datei geladen ist. Fehlt der Lader oder die Datei, fährt die Strecke ohne sie (Rückfall auf die alten Schwäne, Boote und Tunnelportale).

## Folgen
- Neue Abhängigkeit zur Laufzeit: eine GLB-Datei (Schwanensee: etwa 8,4 MB mit allen fünf Varianten und Fototexturen), Boden- und Fahrbahntexturen (`gras.jpg`, `asphalt.jpg`, `asphalt-schnee.jpg`, zusammen rund 2,9 MB) und das Lader-Skript. Herkunft jeder fremden Datei steht in `modelle/QUELLEN.md`.
- Schattierung (Umgebungsverdeckung) wird in Blender als Vertexfarbe gebacken und im Spiel mit der Materialfarbe multipliziert.
- Modelle können kurz nach dem Streckenbau erscheinen, wenn die Datei langsam lädt.
- Änderungen an Modellen: in Blender ändern, neu exportieren, beide Dateien einchecken.

- Gebaut wird auch ohne geöffnete Blender-Oberfläche: Python-Skripte laufen mit `blender -b schwanensee.blend --python …` (so entstanden Bäume, Häuser, klassisches Modellset und Export der fünf Varianten).

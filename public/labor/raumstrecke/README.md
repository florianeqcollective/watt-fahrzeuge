# Raumfahrt-Modus (Entwurf)

Vier ruhige Raumstrecken mit Raumgleitern. Aufruf: `labor/raumstrecke/` (Streckenwahl) oder `?strecke=1..4`.

| Datei | Inhalt |
|---|---|
| `world.js` | Strecken (`TRACKS`), Fahrbahn mit Portalen und Leitplanken, Himmel, Planeten, Themen: Orbit-Stadt, Asteroidengürtel, Kristallhöhle, Pilzwelten, Orbitalstation, Mondbasis, UFO |
| `ships.js` | vier Raumgleiter (Pfeil, Manta, Falke, Titan), frei einfärbbar |
| `music.js` | Weltraum-Musik, live erzeugt, je Strecke eigene Tonart |
| `funships.js` | fünf Rennmaschinen mit Charakter (Viper, Hornisse, Diskus, Brecher, Komet); daraus entstehen per `export.html` die GLB in `party/models/` |
| `main.js` | Rennen: nutzt `../party/race.js` (Aufgaben, Windschatten, Hilfen nach Position, Leistungsmodell), Anzeige, Kamera, UFO-Jagd, Raketenstart |

Regeln aus dem Party-Spiel gelten unverändert (Sprint, Intervall, Kadenz; Boost, Schild, Sog; Stärke nach Position). Zusätze nur hier:
Raketenstart (Mittel der letzten Sekunde vor LOS ab 50 % FTP, voll bei 70 %) und UFO-Jagd auf der Mondbasis (Teleport-Schein holt unter 100 % FTP auf).

URL-Schalter: `auto` (Auto-Fahrer), `ftp=`, `runden=`, `stumm`, `nohud`, `nostart`, `cam=1..4`, `fps`, `nobloom`, `noshadow`.
Tastatur als Trainer-Ersatz: ↑ ↓ Watt, Leertaste Antritt, 1 2 3 Aufgabe, A Auto-Fahrer, C Kamera, M Musik, H Anzeigen.

## Stand Entwurf 5 (09.12.2026)

- Die Spiellogik kommt direkt aus `../party/` (Rennen, Aufgaben, **Motorkennlinie von Flo** in `engine.js`, ruhige Aufgaben).
- `ships.js`: 50 Fahrzeuge (10 Familien × 5 Ausführungen), jedes mit Fahrer (Pilotin, Alien, Roboter, Katze). `base` nennt den Fahrzeugtyp
  des Spiels, von dem Fahrwerte und Kennlinie kommen.
- Section-Control (`SECTION` in `world.js`, Logik in `main.js`): 10 % der Runde, Limit 70 km/h im Schnitt, Toleranz 3 km/h. Wer geblitzt wird,
  folgt der Polizei in die Parkbucht und wartet dort 5 s. Zahlen sind Vorschläge, nicht ausbalanciert.
- Ein Boost-Streifen je Runde (bei 86 %), Stärke nach Position wie bei den Aufgaben.
- Testtasten: **U** UFO-Jagd auslösen (nochmal U: gefangen), **B** Blitzer auslösen (setzt dich kurz vor den Ausgang der Messstrecke).
- Weitere Tasten: ← → Gang (Drehzahl an die Kennlinie anpassen).

`export.html` schreibt die GLB über einen kleinen lokalen Annahme-Dienst auf Port 5199 (nur für die Entwicklung, nicht im Repo); ohne ihn meldet die Seite einen Fehler beim Speichern.

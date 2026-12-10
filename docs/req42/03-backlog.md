# Backlog: Anforderungen

Status: `geplant`, `später`, `in Arbeit`, `umgesetzt`. Bei `umgesetzt` nennt „Nachweis" die Testdatei (Pfad) oder `manuell: <Beschreibung>`, und „Code" nennt die Quelldateien der Umsetzung. Damit ist die Kette Anforderung → Test → Code lückenlos. `npm run docs:check` prüft IDs, Status und dass alle genannten Dateien existieren, und meldet, welche Nachweise nur manuell sind.

## Funktionale Anforderungen

| ID | Anforderung | Status | Nachweis | Code |
|---|---|---|---|---|
| FR-01 | Leistung und Kadenz werden vom Smarttrainer per Bluetooth (FTMS, ersatzweise Cycling Power) gelesen | umgesetzt | tests/parsers.test.js (Parser); manuell: echter Trainer noch NICHT getestet | src/input/trainer.js, src/core/bluetooth-parsers.js |
| FR-02 | Ohne Trainer lässt sich das Spiel per Simulator (Tastatur, Regler) bedienen | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 | src/input/simulator.js, src/main.js |
| FR-03 | Fair-Modus: Leistung wird relativ zur FTP auf einen Referenzfahrer umgerechnet | umgesetzt | tests/race.test.js | src/core/race.js, src/core/model.js |
| FR-04 | Vier Fahrzeuge mit geringem Einfluss (unter 6 %) auf die Zeit (siehe FR-22: Flo wünscht sechs Fahrzeuge mit deutlich verschiedenen Werten, Zielkonflikt offen) | umgesetzt | tests/balance.test.js | src/core/model.js, src/core/physics.js |
| FR-05 | Drei Challenges von 5 bis 10 Minuten mit Steigungen | umgesetzt | tests/track.test.js | src/core/challenges.js, src/core/track.js |
| FR-06 | Bonus-Tore: Sprint (Nitro), Flow (Windschatten), Grind (Kraft), Schwellen relativ zur FTP | umgesetzt | tests/race.test.js | src/core/challenges.js, src/core/race.js |
| FR-07 | Fünf Testfahrer-Typen als Bots für Demo und Balance | umgesetzt | tests/balance.test.js | src/core/riders.js, src/core/bots.js, src/core/sim.js |
| FR-08 | Demo mit Zeitraffer (×1, ×4, ×16, ×64) und Kamerawechsel | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 | src/main.js |
| FR-09 | Menü ist nur aktiv, solange man in Zone 1 tritt (abschaltbar) | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 | src/main.js, src/ui/menu.js |
| FR-10 | Rennen gegen die Testfahrer mit Rangliste und Ergebnisansicht | umgesetzt | tests/race.test.js | src/core/race.js, src/main.js |
| FR-11 | FTP, Gewicht, Fahrzeug, Modus werden im Browser gespeichert | umgesetzt | manuell: Code-Review | src/main.js |
| FR-12 | Mehrspieler-Rennen online: Eine Sitzung hat höchstens 6 Personen, die Gastgeberin oder der Gastgeber zählt mit (Quelle: Flo, 06.12.2026, 13:54 und 14:00; ersetzt die Grenze von 5 Personen vom 05.12.). **Durchstich ab 06.12.2026, 19:06: Testphase höchstens 4 Fahrer** (Flo), nur echte Fahrer, Raum-Server nach ADR-0010; die Grenze 6 gilt als Ziel | in Arbeit | | |
| FR-13 | Einzelspielermodus für Z2: Ziele, Etappen, Fortschritt, Freischaltungen | geplant | | |
| FR-14 | Konten, Bezahlmodell, Gruppen-Abo (Unterbau: lokales Gast-Konto, Export und Löschen seit 07.12.2026, ADR-0011; Anbieterwahl Issue #22) | geplant | | |
| FR-15 | Geister aufgezeichneter Fahrten | später | | |
| FR-16 | Intervall-Missionen | später | | |
| FR-17 | Trainer-Widerstand passend zur Steigung steuern | später | | |
| FR-18 | Sprachchat: Die Teilnehmenden einer Sitzung können miteinander **sprechen** (Mikrofon, Tonausgabe), auch schon im Menü. Ein reiner Textchat genügt nicht, das Sprechen ist wichtig (Quelle: Flo, 06.12.2026, 13:47 und 13:52) | geplant | | |
| FR-19 | Sitzung als Endlosfolge: Man startet eine Sitzung mit höchstens 6 Personen (siehe FR-12). Nach jeder Challenge folgen Rangliste und Punkte, danach macht jede Person die nächste Challenge mit oder hört auf, jederzeit nach einer Challenge. „Endlos" meint die Dauer, nicht die Personenzahl (Quelle: Flo, 13:47, 13:54 und 14:00) | geplant | | |
| FR-20 | Punkte: Jede Challenge vergibt Punkte, die über die Sitzung gesammelt werden und in der Rangliste stehen (Quelle: Flo, 13:47; Punktelogik offen) | geplant | | |
| FR-21 | Tutorial: erklärt die Steuerung und was Kadenz ist und lässt alles ausprobieren, damit man ein Gefühl für die Spielmechanik bekommt (Quelle: Flo, 13:47) | geplant | | |
| FR-22 | Sechs Fahrzeugmodelle zum Start, die sich deutlich in Aussehen und Werten unterscheiden (Mario-Kart-Prinzip: z. B. schwer mit hoher Endgeschwindigkeit, leicht mit schneller Beschleunigung, ausgeglichen). Quelle: Flo, 06.12.2026, 14:18. Zielkonflikt mit FR-04, ADR-0003 und Fair-Modus offen, siehe [I-06](05-ideenkiste.md). Eine Vorschau liegt in [`labor/`](../../labor/README.md) | geplant | | |
| FR-23 | Belohnungs-Logik: Leistungsziele schalten Boni frei, z. B. Sprint in eine Zone, 30 s in Zone 4 halten, Kadenz im Band halten (Quelle: Flo, 14:18). Welche Ziele, Schwellen und Boni gelten, ist offen, siehe [I-06](05-ideenkiste.md). Verwandt mit FR-06 (Bonus-Tore) und FR-16 (Intervall-Missionen) | geplant | | |
| FR-24 | Wochenlast: Die Belastung eines Durchschnittsspielers wird über mehrere Wochen so kalibriert, dass sie einem Zielmodell (z. B. pyramidal) folgt; dafür mehr „langsam und stetig“-Challenges und eine Auswahl nach Verlauf (Quelle: Flo, 07.12.2026, 10:22; Issue #21). Unterbau steht (Verlauf, Gewichte, Konto-Schnittstelle); seit Stage 0.7.0 wählt das Zielmodell das Band der angebotenen Aufgaben (ruhig, mittel, hart) und es gibt neun ruhige Aufgaben (Flo, 07.12.2026, 10:52). Zahlen sind Vorschläge von Claude, nicht fachlich geprüft, nicht mit echtem Trainer gespielt | in Arbeit | tests/account.test.js, tests/steady.test.js | public/labor/party/account/, public/labor/party/steady.js |
| FR-25 | Gegenwind im Party-Modus auf Yas Marina: Wer hinten liegt, bekommt zufällig eine von drei Challenges (Sprint ab 125 % FTP, Gleichmäßig 60 bis 90 %, Locker 40 bis 70 %; im Bereich lädt sich eine Sturm-Anzeige in 20 bzw. 30 s auf, außerhalb läuft sie halb so schnell leer, Zeitfenster 1,92 × Ladezeit, schaffbar bei etwa 68 % der Zeit im Bereich); wer sie schafft, schickt allen einen Sturm, die beim Start der Challenge oder beim Erfolg vor ihm liegen (12 bis 26 s je nach Platz des Auslösers, im Spiel langsamer, am Trainer +7,8 % Steigung bei Kopplung mit Steuerung). Kein Vorteil für den Auslöser. Bots fahren die Challenges selbst. Nicht online. Quelle: Kevin, 07.12.2026, siehe [I-08](05-ideenkiste.md). Die Räume 50 bis 65 % und 70 bis 85 %, 150 %, 30 s und 15 s sind von Kevin, die übrigen Zahlen Vorschläge von Claude | in Arbeit | tests/gegenwind.test.js; manuell: Browser-Lauf auf Yas Marina mit Auto-Fahrer, nicht mit echtem Trainer | public/labor/party/gegenwind.js, public/labor/party/race.js, public/labor/party/gw-race.js, public/labor/party/gw-card.js, public/labor/party/storm-fx.js, public/labor/party/storm-sfx.js |
| FR-26 | Grand Prix: vier Rennen in fester Reihenfolge mit eigenem Motto, Gesamtwertung über alle vier, Finale zählt doppelt, Siegerpodest. In der Streckenwahl Bildkarte je Grand Prix (Klick: ganzer Grand Prix), darunter seine Strecken einzeln (Stage 0.23.0). Erste Serie „Grand Prix der Gelassenheit“ (friedlich, vorher „Sonntagsfahrt“): Schwanensee-Runde, Tulpenmühle, Weinlese-Kehren, Märchenwald (Quelle: Kevin, 08.12.2026, Idee I-10). Höhepunkt der Serie ist ruhig (Kevin: „keinen sprint bitte“): Jede Strecke hat einen eigenen ruhigen Höhepunkt, der Rückenwind gibt: Ruhezone am Seeufer (gleichmäßig 45 bis 85 % FTP), Mühlentakt in den Tulpenfeldern (Kadenz ±12 um die Wunschkadenz), Weinlese am Weinberg (ruhig klettern 45 bis 85 %, Kehren zählen), Glühwürmchen-Lichtung im Märchenwald (locker 30 bis 65 %); Schwanensee-Runde mit Blender-Modellen neu gestaltet, in fünf Grafik-Varianten (Sommer, Herbst, Solarpunk, Mondnacht, Winter; Taste V oder `?see=1..5`, Stage 0.59.0, ADR-0012, tests/see-varianten.test.js); 10 s im Bereich reichen (Stage 0.22.1, Kevin: „größere range, weniger lange sammeln“); in der Serie nur Kadenz-Aufgaben. Finale ×2, Gleichstandsregel und die Zahlen der Ruhezone sind Vorschläge von Claude | in Arbeit | tests/grandprix.test.js, tests/calm.test.js; manuell: kompletter Grand Prix im Browser mit Auto-Fahrer, nicht mit echtem Trainer | public/labor/party/grandprix.js, public/labor/party/calm.js, public/labor/party/menu.js, public/labor/party/race.js, public/labor/party/tracks.js, public/labor/party/rural-kit.js, public/labor/party/scenery-see.js, public/labor/party/modelle.js, public/labor/party/modelle/schwanensee.glb, public/labor/party/see-varianten.js, public/labor/party/see-wasser.js, public/labor/party/see-gras.js, public/labor/party/scenery-tulpen.js, public/labor/party/scenery-wein.js, public/labor/party/scenery-wald.js |

## Qualitätsanforderungen

| ID | Anforderung | Status | Nachweis | Code |
|---|---|---|---|---|
| QR-01 | Fairness: Jeder erfahrene Typ gewinnt im Schnitt mindestens 10 %, kein Typ über 40 %, Anfänger 2 bis 20 % | umgesetzt | tests/balance.test.js | src/core/race.js, src/core/riders.js, src/core/bots.js |
| QR-02 | Spiellogik läuft ohne Browser und ist automatisch testbar | umgesetzt | tests/race.test.js | src/core/race.js |
| QR-03 | Flüssige Darstellung (30 Bilder pro Sekunde) auf einem Mittelklasse-Laptop | geplant | | |
| QR-04 | Leistungs- und Gewichtsdaten gehen nur an die eigene Annahmestelle der Entwickler (Rennbericht, mit sichtbarem Hinweis) und werden an niemanden sonst gegeben; der Raum-Server erhält keine Wattwerte, nur Position und Tempo (geändert 06.12.2026, 19:06; vorher: verlassen den Browser nicht) | umgesetzt | manuell: Hinweis im Spiel, Code-Review | public/labor/party/telemetry.js |
| QR-05 | Doku ist aktuell: CI prüft Links, Einträge und Doku bei Codeänderungen | umgesetzt | scripts/docs-check.mjs | scripts/docs-check.mjs |
| QR-06 | Reproduzierbare Rennen für Tests (Seed) | umgesetzt | tests/race.test.js | src/core/rng.js, src/core/race.js |
| QR-07 | Verantwortungsvolle Belastung: Keine Challenge verlangt etwas Ungesundes oder Unvernünftiges aus sportlicher Sicht. Die Spielenden sehen davon nichts (abstrahiert), der Kern wählt und begrenzt die Belastungen ([ADR-0008](../adr/0008-verantwortungsvolle-belastung.md); Quelle: Flo, 13:47). Grenzwerte noch offen | geplant | | |
| QR-08 | Eigenständiger Spielcharakter: Spielwelt, Fahrzeuge und Spielmechanik stehen im Vordergrund, Radfahrende sind kaum zu sehen außer im Tutorial; das Spiel unterscheidet sich klar von Radfahr-Plattformen (Quelle: Flo, 13:47) | in Arbeit | | |

## Lücken im Nachweis (Stand 06.12.2026)
Diese Anforderungen sind umgesetzt, aber nicht automatisch getestet. Jede Lücke ist ein Kandidat für einen Test, sobald das Risiko es rechtfertigt (siehe [arc42 Kapitel 11](../arc42/11-risiken-schulden.md)).

| ID | Lücke | Geplanter Schritt |
|---|---|---|
| FR-01 | Parser getestet, Verbindung mit echtem Trainer nie geprüft | Test mit Flos Wahoo Kickr (Baureihe noch klären; die Freunde haben laut Flo ebenfalls einen Kickr), danach Eintrag hier ändern |
| FR-02, FR-08, FR-09 | Nur Headless-Lauf von Hand | Browser-Rauchtest in der CI (R-06) |
| FR-11 | Nur Code-Review | Test der Speicherlogik, sobald sie aus `main.js` in ein Modul wandert |
| QR-04 | Nur Code-Review | Prüfung auf Netzwerkaufrufe in der CI (nur erlaubte Adressen: Annahmestelle, Raum-Server) |

## Offene Punkte Optik gegen die Videovorlage (Stand 09.12.2026, Stage 0.58.0)
In 0.52.0 bis 0.58.0 neue Comic-Fahrer (vier Figuren, Wattbuggy). In 0.51.0 zusätzlich O-03 (Spurrinnen, Kiesrand). In 0.50.0 umgesetzt: O-02, O-04 (Taste V), O-05 teilweise (Sonnenscheibe), O-06, O-07, O-09 (Randunschärfe), O-12; teilweise O-08 (Beschriftung) und O-11 (weniger Instanzen).
Erkenntnisse aus dem Bildvergleich Staubpiste gegen das Wüsten-Video (Flo schätzt rund 20 % des Wegs, Ziel 60 %). Details und Begründung: `claude/wuesten-look-analyse.md` im Projekt. Reihenfolge nach Hebel.

| Nr | Befund | Geplanter Schritt |
|---|---|---|
| O-01 | Gegner (Koloss, Gleiter, Rakete usw.) sind bunte Spielzeugfahrzeuge in einer rauen Welt | zurückgestellt: Die anderen Fahrzeuge bekommen einen anderen Stil (Flo, 09.12.2026), kein Angleichen an die Wüste, keine Überarbeitung jetzt |
| O-02 | Boden zu gesättigt blutrot und gleichmäßig; das Video hat gedämpftes Braunorange mit großen hellen und dunklen Flecken und Dunst zur Ferne | Bodenfarbe entsättigen, Flecken größer und kontrastreicher, Dunstfarbe zur Ferne heller |
| O-03 | Piste zu sauber: gleichbleibend breit, Schotterrand mit gelbem Muster (die weißen Linien im Bild sind die Tempolinien des Spiels, keine Fahrbahnmarkierung; in 0.50.0 Rand dunkler); im Video ist es ein ausgefahrener Weg mit Spurrinnen und ausgefranstem Rand | Leitlinien entfernen, Spurrinnen als Textur und Geometrie, Rand mit Geröll und Büscheln verwischen, Breite variieren |
| O-04 | Fahrzeug im Rennbild klein und von hinten: die meisten Details (Seiten, Motor, Beschriftung) sind nie zu sehen | Silhouette, Farbe und Licht vor Kleinteilen; Foto-Kamera oder Zeitlupe mit Dreiviertelansicht als eigene Kamera (Entscheidung Flo) |
| O-05 | Wolken wirken als runde Blasen; Video: faserige Struktur, Lichtkanten, blaue Lücken; Sonne ohne Glanz | mehrlagige gerichtete Wolken, Sonnenscheibe mit Lichthof und Strahlen |
| O-06 | Berge: gleichmäßige waagerechte Streifen und Zylinderform; Video: senkrechte Erosionsfalten, dunkle Sockel, Geröll | Gesteinstextur mit senkrechten Rinnen und Sockelschatten, Form per Rauschen stärker zerklüften |
| O-07 | Gras als gelbe Karten, sehr einheitlich | Farb- und Größenvariation, Gruppen statt Gleichverteilung, dunkle Dornbüsche mit Schatten |
| O-08 | Fahrzeug-Schmutz nur nach Höhe und Normale im Material; Beschriftung, Aufkleber, Chrom, Lichter fehlen | Ambient-Occlusion pro Teil in Blender backen, Beschriftung als Textur, leuchtende Scheinwerfer mit Lichthof |
| O-09 | Kein Bewegungs- und Tiefenunschärfe, kein Sonnenglühen im Staub | Unschärfe an den Bildrändern in der Nachbearbeitung, Gegenlicht-Glühen auf Staubsprites |
| O-10 | Staub in der Verfolgerkamera: wirkt stark, weil die Kamera in den eigenen Schleiern sitzt (Flo, 09.12.) | in 0.49.1 nahe der Kamera ausgeblendet; im Spiel mit echtem Tempo prüfen, bei Bedarf Dichte nach Kameraabstand und Tempo feiner abstimmen |
| O-11 | Leistung unbekannt: Wattbuggy rund 90k Dreiecke, Wüste mit 14.000 Grasinstanzen, 90 Staubsprites, Schatten, Nachbearbeitung; Messung nur in Software-Rendering | Messung auf echter Grafikkarte, Stufen für Entfernung (LOD) für Fahrzeuge, Instanzen nach Entfernung begrenzen |
| O-12 | Keine automatische Bildprüfung | festes Prüfbild für die Staubpiste (gleiche Kamerapunkte wie die Videobilder) in `tools/pruefbild.py` aufnehmen; Bilder je Stage vergleichen |

Außerdem weiterhin offen (aus früheren Ständen): Texte im HUD, Bots mit stetigen Zielen, Online-Rennen mit mehreren echten Spielern, Test mit echtem Trainer (FR-01), Logo „WATTZZZ UP“ gegen Namen „WHATZZZ UP?“ (Flo), Widerruf des kurzlebigen Cloudflare-Tokens, Datenschutz (R-10), Markenrecherche (R-09).

## Ideen
Noch nicht entschiedene Ideen und offene Fragen stehen in der [Ideenkiste](05-ideenkiste.md).

## Randbedingungen
Siehe [arc42 Kapitel 2](../arc42/02-randbedingungen.md). Glossar: [04-glossar.md](04-glossar.md).

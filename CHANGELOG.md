# Änderungsprotokoll

Format nach [Keep a Changelog](https://keepachangelog.com/de/), Versionen nach [SemVer](https://semver.org/lang/de/) (vor 1.0 ohne Garantie).

## [Unveröffentlicht]
### Hinzugefügt
- **Versionsnummer im Menü, Stage 0.4.0** (Flo, 06.12.2026, 20:18): Die Startseite zeigt unten „Version x.y.z“. Quelle ist `public/labor/party/version.js`, Test `tests/version.test.js`. Schema **Major.Minor.Fix**; **Major wird nur auf ausdrückliche Anforderung von Flo hochgezählt** (bis dahin 0, der Test prüft das), Minor bei neuer sichtbarer Funktion (Fix dann 0), Fix bei Korrekturen; reine Doku zählt nicht. Wer auf `main` zusammenführt, zählt vorher im Branch hoch. Die Startnummer 0.4.0 ist ein Vorschlag von Claude (viele neue Funktionen seit 0.3.0), nicht von Flo vorgegeben. `package.json` (0.3.0) gehört zum älteren Spiel in `src/` und zählt nicht mit. Regel in `AGENTS.md` und `docs/prozess.md`. Noch offen: Die Versionsnummer gehört auch in den Rennbericht (Issue folgt).
- **Zweiter Link für `version2`** (Kevin, 06.12.2026): Der Pages-Bau baut zusätzlich den Branch `version2` und veröffentlicht ihn unter https://florianeqcollective.github.io/watt-fahrzeuge/version2/. Die Stage von `main` bleibt unverändert und online, auch wenn der Bau von `version2` fehlschlägt. Doku in `docs/zusammenarbeit.md`.
- **Mehrspieler-Durchstich, Branch `feature/mehrspieler`** (Flo, 06.12.2026, 19:02 bis 19:06; Claude-Entwurf): Raum-Server (`server/`, Cloudflare Worker mit Durable Object je Raum, Raumlogik `server/src/room.js`), Client `public/labor/party/net/` (Protokoll, Verbindung, Online-Bildschirm mit Lobby, Rennanbindung), ferne Fahrer in `race.js` (`remote`, Hochrechnung), **höchstens 4 Fahrer** (`MAX_PLAYERS`), nur echte Fahrer. Tests `tests/room.test.js`, `tests/net.test.js`. Der Online-Knopf erscheint erst mit Server-Adresse. Geprüft mit Tests und lokal gegen `wrangler dev` mit zwei echten WebSocket-Clients (Beitritt, bereit, Start, Position, Fünfter wird abgewiesen); **seit 06.12.2026, 19:50 auf Cloudflare veröffentlicht (`wss://watt-fahrzeuge-raeume.florian-41f.workers.dev`, Zwei-Client-Test gegen den echten Server erfolgreich); die Verbindung mit einem Freund (zweiter echter Browser) hat geklappt (Flo, 20:06); mit mehreren Browsern ein ganzes Rennen ist noch nicht geprüft (Issue #11)**. Die Deploy-Vorlage liegt in `server/deploy-workflow.yml` (nach `.github/workflows/` muss sie getrennt angelegt werden); veröffentlicht wurde stattdessen per `wrangler deploy`. ADR-0010, arc42 03/04/05/07/08, Backlog FR-12/QR-04 angepasst.
- **Rennbericht mit automatischem Upload** (Wunsch Flo, 06.12.2026, 17:59/18:02; Issue #9): `public/labor/party/telemetry.js` sammelt im Rennen jede Sekunde Leistung, Kadenz, Anteil der FTP, Tempo, Steigung, Rang, Aufgabenstatus, Effekte und ob frische Trainerdaten kamen, dazu Bildrate (Mittel, untere 5 %), Browser, Fenstergröße, Fehler, Ereignisse und das komplette Trainer-Log. Am Rennende, bei Abbruch und beim Schließen der Seite geht der Bericht **ohne Kopieren** per POST an ein Google Apps Script, das eine Zeile in die Google-Tabelle „Watt-Fahrzeuge Rennberichte“ schreibt (große Berichte in Teilen zu 40000 Zeichen). Ein Hinweis erscheint beim Start und nach dem Senden; Abschalten im Browser mit `localStorage.wf_upload = '0'`. Gesendet werden Spielername, Tester-Kennung (Zufall, lokal), Messwerte und Logs, keine weiteren persönlichen Daten. Die Adresse der Annahmestelle steht im öffentlichen Quelltext und ist damit nicht geheim; Testphase, kein Dauerzustand. Der Trainer-Log fasst jetzt 1500 statt 300 Zeilen. Ende-zu-Ende getestet auf der Stage (Testrennen, Zeile kam in der Tabelle an).
- Trainer-Testmodus **„Test: FTMS mit Steuerung“** (Flo, 06.12.2026, 17:23/17:24; Claude-Vorschlag als Test): meldet sich wie Zwift/MyWhoosh per Control Point an (Request Control), setzt Zielwiderstand 0 und eine Simulation mit -3 % Gefälle, damit der Trainer per Hand leicht drehbar ist (Wunsch Flo, 17:24); Antworten des Trainers stehen im Log. **Mit dem Kickr Core getestet (Flo, 17:34): alle Befehle werden bestätigt, der Widerstand sinkt spürbar.** Die Werte (0 und -3 %) sind Vorschläge von Claude.
- Backlog-Regel (Flo, 06.12.2026, 16:39 bis 16:54): Die offenen Issues sind das Backlog; bei „zeig mir das Backlog“ listet die KI und fragt, was umgesetzt werden soll; freigegebene Aufgaben setzt sie selbst um; sie behält das Backlog selbst im Blick, erledigt Verwandtes im selben Zug mit und legt neue Hinweise als Issue ab. Steht in `AGENTS.md` und `docs/pr-warteschlange.md`; Issue-Vorlage „Aufgabe“.
- Trainer-Kopplung: automatische Wiederverbindung (bis zu 6 Versuche) nach Verbindungsabbruch, Statuszeile nennt Paketzahl und Fehlertext (Hinweis von Flo, 06.12.2026, 16:53). **Verbindungs-Log** mit Zeitstempeln und Knopf „Log kopieren“ im Trainer-Bildschirm (Flo, 16:53, Issue #6). Zweiter Knopf **„Alternativ: Cycling Power“** (Cycling Power zuerst statt FTMS) und Liste der Dienste des Geräts im Log (Anlass: Log von Flo, 17:02, Issue #7).
- Party-Prototyp, Runde 2 (Wunsch von Flo, 06.12.2026, 16:23 bis 16:37): **Höhe in den Strecken** (Neon-Stadt bis 6 % Steigung, Märchenwald bis 10 %; Gelände, Fahrzeugneigung, Kamera, Steigung wirkt auf die Geschwindigkeit, Höhenprofil und Steigung im HUD). **Strecken doppelt so lang** (je ca. 3,1 bis 3,2 km, Runde ca. 132 s, dadurch nur noch wenige Runden) und **abwechslungsreicher** (mehr Kurventypen, Zonen mit Hochhaus- und niedrigen Vierteln, dichtem Forst und Lichtungen). **Trainer-Kopplung per Web Bluetooth** (FTMS Indoor Bike Data, ersatzweise Cycling Power): eigener Bildschirm im Menü, echte Leistung und Kadenz treiben das Fahrzeug, Tempo ×1. Läuft nur in Chrome, Edge, Opera (Desktop, Android); Firefox und Safari haben kein Web Bluetooth.
- `public/labor/party/`: Smarttrainer-Party-Prototyp (Wunsch von Flo, 06.12.2026, 14:48). Startseite mit Menü, Konfiguration, simulierte Verbindung (Raum-Code, Freundesliste, Bots), gemeinsame Streckenwahl mit zwei Strecken in verschiedenen Biomen (Neon-Stadt, Märchenwald), Fahrzeugwahl mit Drehteller, gemeinsamer Start, automatisches Überholen, Windschatten, Rundenzähler, Rennen von 5 bis 10 Minuten, Aufgaben abhängig vom Rang (hinten mehr und stärkere, vorn nur schwache), HUD aus hängenden Schildern (Minikarte, Rangliste mit Zeitabständen, sichtbare Power-ups der anderen), detailliertere Comic-Fahrzeuge und Fahrer-Gehirn mit Kadenz-Kraft-Modell (Drehmoment = Leistung / Winkelgeschwindigkeit, 13 Gänge, W'-Haushalt) für simulierte Fahrer und spätere Bots. Nicht Teil des Spiels.

### Geändert
- **Name des Spiels: WHATZZZ UP?** (Flo, 06.12.2026, 20:06; früher Arbeitstitel „Watt-Fahrzeuge“, PR #14): Seitentitel und Menü-Logo der Stage, README und Doku tragen den neuen Namen. Das Repo heißt weiter `watt-fahrzeuge`, damit Adressen (Stage, Raum-Server-Freigabe) gleich bleiben. **Hinweis von Claude, ungeprüft:** Der Name klingt nach bekannten Messenger-Marken, vor einem Domain-Kauf ist eine Markenrecherche nötig (R-09). Altlast: `menu.js` und das Trainer-Log tragen noch den alten Namen; der Menü-Titel wird zur Laufzeit in `net/online.js` ersetzt.
- **Beschlüsse Flo, 06.12.2026, 17:50 bis 17:55:** Der Weg Mac zu Trainer genügt für den technischen Durchstich; langfristig wird ANT+ aus anderen Gründen nötig, deshalb **sicher** ein Wechsel der Technik nach dem Prototyp (Browser-Entscheidung gilt nur für den Prototyp, ADR-0009 ergänzt, Issue #8); Spielmechanik ist das Wichtigste, Spielregeln und Darstellung bleiben getrennt von `input/`. Recherche (Claude, ungeprüft auf Lizenz): ANT+ in Electron ist über USB-Stick und Node-Bibliotheken möglich (Incyclist macht das), unter Windows oft mit WinUSB-Treiber (Zadig); der ANT+-Netzwerkschlüssel setzt die Adopter-Vereinbarung voraus, ob die offenen Bibliotheken in einem bezahlten Produkt genutzt werden dürfen, ist ungeklärt; Garmin hat das ANT+-Zertifizierungsprogramm zum 30.06.2025 beendet.
- **Stage (Flo, 06.12.2026, 16:23 und 16:50):** Der Party-Prototyp ist die Startseite und die **einzige veröffentlichte Seite**: https://florianeqcollective.github.io/watt-fahrzeuge/ (`public/index.html`). Das ältere Spiel 0.3.0 (Einstieg `spiel.html`, Code in `src/`) wird weiter gebaut und getestet, aber nach dem Bau aus `dist` entfernt (Plugin in `vite.config.js`) und nicht mehr veröffentlicht. Das alte `index.html` im Wurzelverzeichnis entfällt.
- Trainer-Wiederverbindung (Log von Flo, 06.12.2026, 17:12): Es läuft immer nur eine Wiederverbindung gleichzeitig, ein erneuter Klick auf „Trainer suchen“ bricht eine laufende ab und entfernt die alten Ereignis-Handler; der erste Versuch startet nach 0,3 s statt 1,2 s; die Dienstliste wird nur beim ersten Verbinden geschrieben. Während der Wiederverbindung gilt der Trainer weiter als verbunden, und Werte gelten bis 7 s statt 3 s als frisch, damit das Fahrzeug bei kurzen Abbrüchen nicht auf den Auto-Fahrer umschaltet (nach 7 s ohne Daten 0 W). „Log kopieren“ bestätigt jeden Klick mit Zeilenzahl und Uhrzeit.
- ESLint ignoriert `public/labor/` (Wegwerf-Prototypen ohne Build, globales three.js).
- `public/labor/party/stand.txt`: Stempel, der den Stand der Stage nennt (löste am 06.12., 17:30 die Veröffentlichung neu aus, nachdem das Pages-Deployment zweimal mit „try again later“ fehlgeschlagen war; am 18:21 erneut nötig).

### Entfernt
- **Alter Knopf „Mit Freunden fahren“** mit simuliertem Verbinden-Dialog (Flo, 06.12.2026, 19:58; PR #13): Anlass war, dass ein Freund diesen simulierten Dialog nutzte und Flo deshalb nicht sah. Sobald eine Server-Adresse gesetzt ist, entfernt `net/online.js` den Knopf; es bleibt nur „Online-Raum (echt, bis 4)“. Der Code der simulierten Verbindung in `menu.js` (`r_connect`) ist noch vorhanden, aber unerreichbar (Aufräumen offen).
- `public/labor/buggy.html` (alte Demo mit sechs Fahrzeugen), nicht mehr veröffentlicht (Flo, 06.12.2026, 16:50: alles auf der Stage, der Rest entfällt).

### Behoben
- Start-/Ziel-Tor und Startlinie standen um 90° gedreht und liegen jetzt quer zur Straße (Hinweis von Flo, 06.12.2026, 16:28).
- Im Märchenwald ragten die Horizont-Hügel in die Strecke, und eine Bodenfläche am Rand lag über der Kamera und wirkte wie grüne Wände; Gelände folgt jetzt weich der Streckenhöhe und reicht bis in den Nebel (Hinweise von Flo, 06.12.2026, 16:30 und 16:36).
- Trainer: Bei erneutem Klick während einer Wiederverbindung liefen zwei Wiederverbindungen parallel (Log von Flo, 17:12).

### Bekannt
- **Trainer-Verbindung (Flo, 06.12.2026, 17:02 bis 17:50, Wahoo Kickr Core):** Am **Windows-Festrechner** trennt die Verbindung alle 3 bis 24 s, in Chrome und in Edge, mit FTMS und mit Cycling Power, auch in `chrome://bluetooth-internals` ohne unseren Code, trotz getrennter Garmin-Uhr und beendetem Zwift/MyWhoosh; die Steuerungsanmeldung ändert nichts. **Zwift und MyWhoosh laufen auf demselben Festrechner einwandfrei** (Flo, 17:23 und 17:43; vermutlich per ANT+, Flo 17:47). Der Kickr lässt sich in Windows nicht koppeln (Flo, 17:50). Am **MacBook (Chrome 158)** läuft dieselbe Seite stabil (67 Pakete in 75 s, keine Trennung, Leistung und Kadenz kommen an). Damit sind kaputter Kickr und unser Code unwahrscheinlich. Wahrscheinlichste Ursache nach Claudes Einschätzung, nicht bewiesen: Bluetooth-Adapter oder -Treiber des Windows-Rechners. Für den technischen Durchstich genügt der Weg Mac zu Trainer (Flo, 17:50). Issue #7.
- Party-Prototyp: keine Bildrate auf echter Grafikkarte gemessen (QR-03; der Rennbericht misst sie ab jetzt bei jedem Tester), Bots erfüllen Aufgaben fast fehlerfrei, Fahrzeugwerte nur grob abgestimmt (Stauchung der Werte ist ein Vorschlag von Claude). Steigungswerte (6 % und 10 % Maximum, Wirkfaktor auf das Tempo) und Streckenlänge sind Vorschläge von Claude. Die Lobby ist online echt (bis 4 Fahrer), die alte simulierte Lobby ist nur noch ohne Server-Adresse erreichbar. Kleinigkeit: In der Online-Lobby steht der Gastgeber doppelt markiert („Du (Gastgeber) (du)“).
- Aufgaben abhängig vom Rang und Fahrzeugwerte stehen im Spannungsverhältnis zum Fair-Modus (ADR-0003, FR-04); Entscheidung offen.

### Dokumentation
- Produktvision erweitert um die Party-Sitzung (Endlosfolge von Challenges, gemeinsame Sitzung, Sprachchat, Punkte, Tutorial) und den eigenständigen Spielcharakter.
- Backlog: FR-18 bis FR-21 (Sprachchat, Sitzung, Punkte, Tutorial), FR-22 (sechs Fahrzeuge mit verschiedenen Werten), FR-23 (Belohnungs-Logik), QR-07 (verantwortungsvolle Belastung), QR-08 (eigenständiger Spielcharakter). Sprachchat ist Sprechen, kein reiner Textchat (FR-18).
- Sitzungsgröße: höchstens 6 Personen einschließlich Gastgeber statt bisher 5 Personen (FR-12, FR-19); „Endlos" meint die Dauer.
- ADR-0008: Verantwortungsvolle Belastung als Kernprinzip (Grenzwerte noch offen).
- ADR-0009: Bei Browser-3D (three.js) bleiben, Unity zurückgestellt (Flo, 06.12.2026, 14:05, bestätigt 14:18).
- Ideenkiste: I-02 (Abstimmung über die nächste Challenge), I-03 (offene Fragen zur Sitzung), I-04 (Stilreferenz mit Standbildern, Fahrer schaltet und bewegt sich sichtbar, weiche Federung), I-05 (Engine, entschieden), I-06 (sechs Fahrzeuge im Mario-Kart-Stil und Belohnungs-Logik, Zielkonflikt mit Fair-Modus offen); I-01 abgegrenzt.
- Risiken R-11 (Sprachchat) und R-12 (Verträglichkeit der heutigen Challenges) neu, R-01 auf den Wahoo Kickr des Gründers angepasst.
- Scope: Sprachchat ist nicht mehr außerhalb des Scopes.

## [0.3.0] - 2026-12-06
### Hinzugefügt
- Eigenes Repository mit Modulstruktur (`src/core`, `render`, `ui`, `input`), Vite, Vitest, ESLint, CI und GitHub-Pages-Deployment.
- Fair-Modus: Leistung zählt relativ zur FTP, Referenzfahrer 75 kg / 250 W (ADR-0002).
- Bonus-Tore: Sprint (Nitro), Flow (Windschatten), Grind (Kraft), alle relativ zur FTP.
- Drei kurze Challenges (ca. 5, 7 und 10 Minuten).
- Fünf Testfahrer (Sprinter, Diesel, Kletterer, Allrounder, Anfänger) mit Balance-Tests.
- Demo mit Zeitraffer (×1 bis ×64) und Kamerawechsel.
- Z1-Pflicht im Menü: Das Menü wird nur beim lockeren Treten aktiv.
- Cyberpunk-Comic-Optik mit Konturen, Neon, Stadt und Bloom.
- Dokumentation nach req42 und arc42, ADRs, AGENTS.md.
- Entwicklungsprozess der Prototypphase (`docs/prozess.md`, ADR-0007: kein Review-Zwang, CI als Tor), Zusammenarbeit über Claude als Bedienoberfläche mit Regel, welche Eingabe wohin gehört (`docs/zusammenarbeit.md`), `SECURITY.md`.
- Ideenkiste (`docs/req42/05-ideenkiste.md`), erster Eintrag: Party-Modus und Race-Modus.
- Backlog mit Spalte „Code“ und Liste der Lücken im Nachweis. Damit ist die Kette Anforderung → Test → Code für alle umgesetzten Anforderungen dokumentiert.
- Dependabot sperrt Major-Updates.

### Geändert
- Fahrzeuge wirken nur noch wenige Prozent (ADR-0003), Kadenzverlust höchstens 3 %.
- `npm run docs:check` verlangt bei umgesetzten Anforderungen einen Code-Verweis, prüft, dass die Dateien existieren, und meldet Anforderungen ohne automatischen Test.
- Vision und Stakeholder enthalten keine Geschäftsziele mehr; diese stehen nur in der Roadmap des privaten Repos `produktlabor`.

### Entfernt
- Verweis auf eine fremde Website: Das Repo ist eigenständig und hat keine Verbindung zu anderen Projekten.

### Bekannt
- Bluetooth-Anbindung ist nicht mit einem echten Trainer getestet.
- Balance nur mit Bots belegt, keine Lizenz, keine automatischen Tests der Darstellung (siehe `docs/prozess.md` und arc42 Kapitel 11).
- `npm audit` zeigt Funde in alten Entwicklungsabhängigkeiten; nicht erneut bewertet.

## [0.2.0] und früher
Frühe Prototypen als einzelne HTML-Datei (nicht mehr gepflegt, nicht Teil dieses Repos).

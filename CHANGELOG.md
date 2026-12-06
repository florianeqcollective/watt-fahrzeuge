# Änderungsprotokoll

Format nach [Keep a Changelog](https://keepachangelog.com/de/), Versionen nach [SemVer](https://semver.org/lang/de/) (vor 1.0 ohne Garantie).

## [Unveröffentlicht]
### Hinzugefügt
- Party-Prototyp, Runde 2 (Wunsch von Flo, 06.12.2026, 16:23 bis 16:30): **Höhe in den Strecken** (Neon-Stadt bis 5 % Steigung, Märchenwald bis 9 %; Gelände, Fahrzeugneigung, Kamera, Steigung wirkt auf die Geschwindigkeit, Höhenprofil und Steigung im HUD). **Trainer-Kopplung per Web Bluetooth** (FTMS Indoor Bike Data, ersatzweise Cycling Power): eigener Bildschirm im Menü, echte Leistung und Kadenz treiben das Fahrzeug, Tempo ×1. Läuft nur in Chrome, Edge, Opera (Desktop, Android); Firefox und Safari haben kein Web Bluetooth. Nur gegen einen simulierten Trainer getestet, nicht mit echtem Wahoo Kickr.
- `public/labor/party/`: Smarttrainer-Party-Prototyp (Wunsch von Flo, 06.12.2026, 14:48). Startseite mit Menü, Konfiguration, simulierte Verbindung (Raum-Code, Freundesliste, Bots), gemeinsame Streckenwahl mit zwei Strecken in verschiedenen Biomen (Neon-Stadt, Märchenwald), Fahrzeugwahl mit Drehteller, gemeinsamer Start, automatisches Überholen, Windschatten, Rundenzähler, Rennen von 5 bis 10 Minuten, Aufgaben abhängig vom Rang (hinten mehr und stärkere, vorn nur schwache), HUD aus hängenden Schildern (Minikarte, Rangliste mit Zeitabständen, sichtbare Power-ups der anderen), detailliertere Comic-Fahrzeuge und Fahrer-Gehirn mit Kadenz-Kraft-Modell (Drehmoment = Leistung / Winkelgeschwindigkeit, 13 Gänge, W'-Haushalt) für simulierte Fahrer und spätere Bots. Nicht Teil des Spiels.
- `public/labor/buggy.html`: Demo mit sechs Fahrzeugen (verschiedene Optik und Werte), Belohnungs-Logik (Sprint, Zone-4-Intervall, Kadenzband), Rundkurs mit festen Gebäuden, Rundenzeiten, gefedertem Fahrer und Auto-Demo. Liegt unter `/labor/buggy.html` auf der Pages-Seite. Nicht Teil des Spiels, nicht getestet auf echter Grafikkarte.

### Geändert
- Die Startseite der Pages-Seite (Wunsch von Flo, 06.12.2026, 16:23: „bleib bitte da dabei") ist jetzt der Party-Prototyp (`public/index.html`, auch weiter unter `/labor/party/`). Das Spiel 0.3.0 liegt unter `/spiel.html`; Vite-Einstieg ist `spiel.html`, das alte `index.html` im Wurzelverzeichnis entfällt. Offen: ob das Spiel dauerhaft unter `/spiel.html` bleibt.
- ESLint ignoriert `public/labor/` (Wegwerf-Prototypen ohne Build, globales three.js).

### Behoben
- Start-/Ziel-Tor und Startlinie standen um 90° gedreht und liegen jetzt quer zur Straße (Hinweis von Flo, 06.12.2026, 16:28).
- Im Märchenwald ragten die Horizont-Hügel in die Strecke und wirkten wie grüne Wände; sie stehen jetzt außerhalb der Strecke (Hinweis von Flo, 06.12.2026, 16:30).

### Bekannt
- Party-Prototyp: nicht mit echtem Trainer (Bluetooth/FTMS) getestet, keine Bildrate auf echter Grafikkarte gemessen (QR-03), Lobby nur simuliert (kein Server), Bots erfüllen Aufgaben fast fehlerfrei, Fahrzeugwerte nur grob abgestimmt (Stauchung der Werte ist ein Vorschlag von Claude). Steigungswerte (5 % und 9 % Maximum, Wirkfaktor auf das Tempo) sind Vorschläge von Claude.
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
- Backlog mit Spalte „Code" und Liste der Lücken im Nachweis. Damit ist die Kette Anforderung → Test → Code für alle umgesetzten Anforderungen dokumentiert.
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

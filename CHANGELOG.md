# Änderungsprotokoll

Format nach [Keep a Changelog](https://keepachangelog.com/de/), Versionen nach [SemVer](https://semver.org/lang/de/) (vor 1.0 ohne Garantie).

## [Unveröffentlicht]
### Dokumentation
- Entwicklungsprozess der Prototypphase (`docs/prozess.md`, ADR-0007: kein Review-Zwang, CI als Tor), Zusammenarbeit über Claude als Bedienoberfläche (`docs/zusammenarbeit.md`), `SECURITY.md`.
- Dependabot sperrt Major-Updates.
- Ideenkiste angelegt (`docs/req42/05-ideenkiste.md`), erster Eintrag: Party-Modus und Race-Modus.
- Verweis auf eine fremde Website entfernt: Das Repo ist eigenständig und hat keine Verbindung zu anderen Projekten.
- Vision und Stakeholder enthalten keine Geschäftsziele mehr; diese stehen nur in der Roadmap des privaten Repos `produktlabor`.
- Backlog: neue Spalte „Code" und Liste der Lücken im Nachweis. Damit ist die Kette Anforderung → Test → Code für alle umgesetzten Anforderungen dokumentiert.

### Geändert
- `npm run docs:check` verlangt bei umgesetzten Anforderungen einen Code-Verweis, prüft, dass die Dateien existieren, und meldet Anforderungen ohne automatischen Test.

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

### Geändert
- Fahrzeuge wirken nur noch wenige Prozent (ADR-0003), Kadenzverlust höchstens 3 %.

### Bekannt
- Bluetooth-Anbindung ist weiterhin nicht mit einem echten Trainer getestet.

## [0.2.0] und früher
Frühe Prototypen als einzelne HTML-Datei (nicht mehr gepflegt, nicht Teil dieses Repos).

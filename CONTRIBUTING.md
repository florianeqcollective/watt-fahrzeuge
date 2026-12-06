# Mitmachen

Jede Änderung läuft über GitHub. In der Prototypphase darf direkt auf `main` gepusht werden, die CI ist das Tor; Pull Requests sind erwünscht, ein Review ist keine Pflicht ([Prozess](docs/prozess.md), [ADR-0007](docs/adr/0007-prototypphase-ohne-review-zwang.md)). Das gilt für Menschen und KI-Werkzeuge gleichermaßen.

## Ablauf
1. **Issue wählen oder anlegen.** Vorlagen für Fehler und Funktionen liegen bereit. Gute Issues nennen das Ziel, die Akzeptanzkriterien und die betroffene Anforderung (z. B. `FR-07`).
2. **Branch** von `main`: `feat/<kurz>`, `fix/<kurz>`, `docs/<kurz>`.
3. **Umsetzen**, mit oder ohne KI. Gib der KI [AGENTS.md](AGENTS.md) als Kontext. Egal welches Werkzeug: Das Ergebnis muss die Definition of Done erfüllen.
4. **Lokal prüfen:** `npm run check` und `npm run docs:check`.
5. **Pull Request** mit der Vorlage. Die CI (Lint, Tests, Build, Doku-Wächter) muss grün sein.
6. **Merge** in `main` (Review nur, wenn du es willst). `main` wird automatisch auf GitHub Pages veröffentlicht.

## Definition of Done
Siehe [AGENTS.md](AGENTS.md). Kurz: grün, getestet, **Doku aktuell**, kleiner PR.

## Doku-Pflege
- Anforderung geändert oder neu: `docs/req42/03-backlog.md` (ID, Status, Test).
- Struktur, Bausteine, Abläufe geändert: `docs/arc42/`.
- Entscheidung mit Folgen: neue Datei in `docs/adr/` (Vorlage dort).
- Nutzersichtbar: `CHANGELOG.md`.

## Commit-Nachrichten
Conventional Commits, z. B. `feat(core): Kraft-Tor für Anstiege` oder `docs: arc42 Kapitel 6 ergänzt`.

## Sicherheit und Datenschutz
Keine Geheimnisse ins Repo. Leistungs- und Gewichtsdaten bleiben im Browser (siehe arc42 Kapitel 8).

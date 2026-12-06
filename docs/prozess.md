# Entwicklungsprozess (Prototypphase)

Stand 06.12.2026. Grundlage: [ADR-0007](adr/0007-prototypphase-ohne-review-zwang.md). Dieser Prozess ist bewusst schlank und trotzdem nachweisbar.

## Grundsatz
Geschwindigkeit vor Review. Direkt auf `main` zu pushen ist erlaubt. Das Tor ist die CI: Wer pusht, schaut auf den Lauf. Ist er rot, wird zuerst repariert. Für riskante Änderungen (Spielregeln, Abhängigkeiten, Architektur) ist ein Pull Request empfohlen.

## Was immer gilt (auditrelevant)
| Pflicht | Wie nachweisbar |
|---|---|
| Anforderungen aktuell | `docs/req42/03-backlog.md`: ID, Status, Nachweis (Test) und Code; `npm run docs:check` prüft Einträge und dass alle genannten Dateien existieren |
| Rückverfolgbarkeit Anforderung → Test → Code | Spalten Nachweis und Code im Backlog; `docs:check` meldet, welche Anforderungen nur manuell belegt sind (Liste „Lücken im Nachweis" im Backlog) |
| Ziele nur an einer Stelle | Geschäfts- und Projektziele nur in `produktlabor/docs/fahrzeugspiel/roadmap.md`; dieses Repo enthält nur Produktanforderungen |
| Architektur aktuell | `docs/arc42/` und neue ADR bei Entscheidungen mit Folgen |
| Tests für Logik | `tests/`, CI-Lauf bei jedem Push |
| Doku mit jeder Codeänderung | CI-Job `docs-guard` bei PRs, bei direkten Pushes Selbstverpflichtung laut Definition of Done |
| Änderungsverlauf | Git-Historie, Conventional Commits, `CHANGELOG.md` |
| Commit-Bezug | Commit-Nachricht nennt die Anforderungs-ID, z. B. `feat(core): Kraft-Tor (FR-06)` |
| Keine Geheimnisse im Repo | Regel in AGENTS.md; `SECURITY.md` |

## Releases
SemVer. Nach grüner CI auf `main` ein Tag `vX.Y.Z` setzen. Der Changelog-Abschnitt trägt Datum und nennt bekannte Mängel. Vor jedem Release: `npm audit` ansehen und das Ergebnis im Changelog festhalten.

## Abhängigkeiten
Dependabot prüft wöchentlich. **Major-Updates sind gesperrt** (Konfiguration in `.github/dependabot.yml`), Minor- und Patch-Updates kommen als PR. Ein Major-Update ist ein eigener Auftrag mit Begründung (bei Three.js zusätzlich ADR-0001).

## Wann dieser Prozess verschärft wird
Sobald eines davon eintritt: externe Nutzer, Konten oder Mehrspieler, Bezahlmodell, Förderantrag, mehr als drei Mitwirkende. Dann: Branch-Schutz mit Pflicht-Check und Review, Lizenz, Datenschutzkonzept (R-10), Browser-Rauchtest in der CI (R-06).

## Ehrlich: was heute fehlt
Kein Review, keine Lizenz, keine automatischen Tests der Darstellung, Bluetooth nie mit echtem Trainer geprüft, Balance nur mit Bots belegt, mehrere Anforderungen nur manuell belegt (siehe Backlog). Siehe [arc42 Kapitel 11](arc42/11-risiken-schulden.md).

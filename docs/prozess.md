# Entwicklungsprozess (Prototypphase)

Stand 06.12.2026, 20:30. Grundlage: [ADR-0007](adr/0007-prototypphase-ohne-review-zwang.md). Dieser Prozess ist bewusst schlank und trotzdem nachweisbar.

## Grundsatz
Geschwindigkeit vor Review, aber **gearbeitet wird in Branches** (Beschluss Flo, 06.12.2026, 19:06), weil zwei Personen parallel arbeiten und `main` die Stage ist.

## Branches
- **Ein Branch pro Aufgabe oder Thema**, Name `feature/<thema>`, `fix/<thema>` oder `docs/<thema>` (z. B. `feature/mehrspieler`, `feature/strecken`). Kurz halten: lieber in kleinen Schritten zusammenführen als lange parallel laufen lassen.
- **Zusammenführen** per Pull Request, sobald die CI grün ist. **Kein Review nötig** (ADR-0007), wer den Branch gebaut hat, darf selbst zusammenführen. Der PR nennt das Issue (`Closes #n` nur, wenn die Abnahme erfüllt ist) und enthält die Doku-Anpassung.
- **Vor dem Zusammenführen `main` in den Branch holen**, wenn der Branch älter als einen Tag ist oder gleiche Dateien berührt wurden (Konflikte dort lösen, nicht auf `main`).
- **Direkt auf `main`** nur für Kleinigkeiten ohne Wirkung auf das Spiel (Doku, Tippfehler, Stand-Stempel `public/labor/party/stand.txt`).
- `main` wird nie umgeschrieben (kein Force-Push). Gemergte Branches werden gelöscht.
- **Die Stage zeigt `main`.** Ein Branch ist dort erst sichtbar, wenn er zusammengeführt ist. Neue, unfertige Funktionen kommen deshalb hinter einen Schalter (aus, bis sie getestet sind), damit man früh zusammenführen kann. Lokal testen: `npm run dev` oder die Dateien aus `public/` mit einem lokalen Webserver ausliefern.
- **Wer gerade woran arbeitet:** Issue sich zuweisen, Branch im Issue nennen. Zwei Branches sollen nicht dieselbe Datei umbauen; bei Bedarf vorher absprechen (Kommentar im Issue).

## Was immer gilt (auditrelevant)
| Pflicht | Wie nachweisbar |
|---|---|
| Anforderungen aktuell | `docs/req42/03-backlog.md`: ID, Status, Nachweis (Test) und Code; `npm run docs:check` prüft Einträge und dass alle genannten Dateien existieren |
| Rückverfolgbarkeit Anforderung → Test → Code | Spalten Nachweis und Code im Backlog; `docs:check` meldet, welche Anforderungen nur manuell belegt sind (Liste „Lücken im Nachweis" im Backlog) |
| Ziele nur an einer Stelle | Geschäfts- und Projektziele nur in `produktlabor/docs/fahrzeugspiel/roadmap.md`; dieses Repo enthält nur Produktanforderungen |
| Architektur aktuell | `docs/arc42/` und neue ADR bei Entscheidungen mit Folgen |
| Tests für Logik | `tests/`, CI-Lauf bei jedem Push und jedem PR |
| Doku mit jeder Codeänderung | CI-Job `docs-guard` bei PRs, bei direkten Pushes Selbstverpflichtung laut Definition of Done; Changelog und Roadmap im selben Zug (Flo, 06.12.2026, 20:10) |
| Änderungsverlauf | Git-Historie, Conventional Commits, `CHANGELOG.md` |
| Version der Stage | `public/labor/party/version.js`, im Menü sichtbar, Test `tests/version.test.js` |
| Commit-Bezug | Commit-Nachricht nennt die Anforderungs-ID, z. B. `feat(core): Kraft-Tor (FR-06)` |
| Keine Geheimnisse im Repo | Regel in AGENTS.md; `SECURITY.md` |

## Releases und Versionsnummer
SemVer, Schema **Major.Minor.Fix** (Beschluss Flo, 06.12.2026, 20:18).
- **Major** nur auf ausdrückliche Anforderung von Flo. Bis dahin bleibt die erste Stelle 0 (der Test prüft das).
- **Minor** bei jeder neuen, sichtbaren Funktion der Stage (Fix wird 0). **Fix** bei Korrekturen und kleinen Änderungen. Reine Doku-Änderungen zählen nicht.
- Die Nummer der **Stage** steht in `public/labor/party/version.js` und im Menü. Wer auf `main` zusammenführt, zählt vorher im Branch hoch (nach dem Holen von `main`) und trägt sie im Changelog ein. Erste Stage-Nummer: 0.4.0 (Vorschlag von Claude, weil seit dem Spiel 0.3.0 viele Funktionen dazukamen; nicht von Flo vorgegeben).
- `package.json` (0.3.0) gehört zum älteren Spiel in `src/` und zählt nicht mit. Der Tag `vX.Y.Z` und der Changelog-Abschnitt (Datum, bekannte Mängel) werden gesetzt, wenn Flo ein Release anfordert; vorher `npm audit` ansehen und das Ergebnis im Changelog festhalten.

## Abhängigkeiten
Dependabot prüft wöchentlich. **Major-Updates sind gesperrt** (Konfiguration in `.github/dependabot.yml`), Minor- und Patch-Updates kommen als PR. Ein Major-Update ist ein eigener Auftrag mit Begründung (bei Three.js zusätzlich ADR-0001).

## Wann dieser Prozess verschärft wird
Sobald eines davon eintritt: externe Nutzer, Konten, Bezahlmodell, Förderantrag, mehr als drei Mitwirkende. Dann: Branch-Schutz mit Pflicht-Check und Review, Lizenz, Datenschutzkonzept (R-10), Browser-Rauchtest in der CI (R-06). **Mehrspieler** ist mit dem Beschluss vom 06.12.2026, 19:06 ausdrücklich *kein* Auslöser mehr, solange nur die Gründer und Freunde testen; vor Tests mit Fremden wird neu entschieden.

## Ehrlich: was heute fehlt
Kein Review, keine Lizenz, keine automatischen Tests der Darstellung, Bluetooth nur am MacBook mit echtem Trainer geprüft, Balance nur mit Bots belegt, mehrere Anforderungen nur manuell belegt (siehe Backlog). Siehe [arc42 Kapitel 11](arc42/11-risiken-schulden.md).

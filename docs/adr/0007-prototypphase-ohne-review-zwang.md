# ADR-0007: Prototypphase ohne Review-Zwang

Status: angenommen, ergänzt am 2026-12-06, 19:06 (Feature-Branches) · Datum: 2026-12-06 · Entscheider: Gründer

## Kontext
Das Produkt ist ein Prototyp mit einem sehr kleinen Team. Geschwindigkeit ist wichtiger als Vier-Augen-Prinzip. Gleichzeitig soll die Entwicklung nach dem Stand der Technik nachvollziehbar bleiben (Anforderungen, Architektur, Tests, Änderungsverlauf).

## Entscheidung
- `main` ist **nicht** durch Branch-Schutz gesperrt. Ein Review ist keine Pflicht.
- **Ab 06.12.2026, 19:06 (Flo): Es wird in Feature-Branches gearbeitet und dann zusammengeführt.** Grund: Zwei Personen arbeiten parallel (Strecken, Mehrspieler-Unterbau), `main` ist die Stage und soll nicht wegen halbfertiger Arbeit kaputtgehen. Direkte Pushes auf `main` bleiben erlaubt für Kleinigkeiten (Doku, Tippfehler, Stand-Stempel). Details: [docs/prozess.md](../prozess.md).
- Die Qualitätssicherung ruht auf der **CI** (Lint, Tests, Build, Doku-Prüfung) und auf der **Definition of Done** in [AGENTS.md](../../AGENTS.md). Ein roter Lauf auf `main` wird vor allem anderen repariert.
- Änderungsverlauf (Git), CI-Laeufe, ADRs, Backlog und Changelog bleiben Pflicht und sind der Nachweis.

## Folgen
- Risiko R-07 (ungeprüfte Änderungen) ist **bewusst akzeptiert**, nicht offen. Ein Branch ist keine Prüfung; wer zusammenführt, tut es nach grüner CI und ohne Review.
- **Auslöser zur Überprüfung** dieser ADR: erste externe Nutzer, Konten, Bezahlmodell, Förderantrag oder Due Diligence, mehr als drei aktiv Mitwirkende. Dann gelten Branch-Schutz, Review-Pflicht, Lizenz und Datenschutzkonzept. **Mehrspieler** war bisher ebenfalls ein Auslöser; Flo hat am 06.12.2026, 19:06 entschieden, mit dem Mehrspieler-Durchstich trotzdem unter diesen Regeln zu starten (nur Gründer und Freunde als Tester, kein Branch-Schutz, kein Review). Vor Tests mit Fremden wird die ADR erneut geprüft.

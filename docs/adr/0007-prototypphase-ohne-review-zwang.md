# ADR-0007: Prototypphase ohne Review-Zwang

Status: angenommen · Datum: 2026-12-06 · Entscheider: Gründer

## Kontext
Das Produkt ist ein Prototyp mit einem sehr kleinen Team. Geschwindigkeit ist wichtiger als Vier-Augen-Prinzip. Gleichzeitig soll die Entwicklung nach dem Stand der Technik nachvollziehbar bleiben (Anforderungen, Architektur, Tests, Änderungsverlauf).

## Entscheidung
- `main` ist **nicht** durch Branch-Schutz gesperrt. Direkte Pushes sind erlaubt, Pull Requests sind erwünscht, aber nicht verpflichtend. Ein Review ist keine Pflicht.
- Die Qualitätssicherung ruht auf der **CI** (Lint, Tests, Build, Doku-Prüfung) und auf der **Definition of Done** in [AGENTS.md](../../AGENTS.md). Ein roter Lauf auf `main` wird vor allem anderen repariert.
- Änderungsverlauf (Git), CI-Läufe, ADRs, Backlog und Changelog bleiben Pflicht und sind der Nachweis.
- Details: [docs/prozess.md](../prozess.md).

## Folgen
- Risiko R-07 (ungeprüfte Änderungen) ist **bewusst akzeptiert**, nicht offen.
- **Auslöser zur Überprüfung** dieser ADR: erste externe Nutzer, Konten oder Mehrspieler (Datenschutz), Bezahlmodell, Förderantrag oder Due Diligence, mehr als drei aktiv Mitwirkende. Dann gelten Branch-Schutz, Review-Pflicht, Lizenz und Datenschutzkonzept.

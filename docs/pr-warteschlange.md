# PR-Warteschlange

Stand 06.12.2026. Auftrag von Flo, 06.12.2026, 16:39: „wir brauchen ein PR-System. Nicht, dass du immer wieder auf Zuruf losrennst, sondern dass wir alles, was zu tun ist, in sauberen PRs vorliegen haben und du quasi „unendlich“ abarbeiten kannst, wenn Tokens frei sind.“

Die Ausgestaltung unten ist ein **Vorschlag von Claude**. Flo hat sie noch nicht bestätigt.

## Idee
Jede Aufgabe ist ein GitHub-Issue (Vorlage „Aufgabe“, Label `warteschlange`). Eine KI nimmt sich die oberste freie Aufgabe, setzt sie auf einem eigenen Branch um und öffnet dafür genau einen PR (Vorlage in `.github/PULL_REQUEST_TEMPLATE.md`). Gründer und Claude als Bedienoberfläche füllen die Warteschlange; das Abarbeiten läuft ohne Zuruf.

## Ablauf
1. **Einreihen:** Eingabe eines Gründers wird nach den Ebenen aus [zusammenarbeit.md](zusammenarbeit.md) einsortiert. Ebene 2 bis 4 (Produkt, Entscheidung, Umsetzung) werden Aufgaben-Issues; Strategie bleibt in `produktlabor`.
2. **Schneiden:** Eine Aufgabe ist Größe S oder M. Größe L wird in Teilaufgaben zerlegt.
3. **Reihenfolge:** Label `prio-1` (zuerst), `prio-2`, `prio-3`; innerhalb gleicher Prio die älteste zuerst. Aufgaben mit offener Entscheidung (Feld „Braucht es eine Entscheidung?“ = Ja) tragen `entscheidung-offen` und werden **nicht** abgearbeitet, bis ein Gründer entschieden hat; der Beschluss wird im Issue mit Datum und Uhrzeit festgehalten.
4. **Abarbeiten:** Branch `ki/<issue-nr>-<kurzname>`, Conventional Commits, PR mit „Closes #nr“. Ein Issue, ein PR. CI (lint, test, build, docs:check) ist das Tor.
5. **Zusammenführen:** Kein Review-Zwang (ADR-0007). Grüner PR ohne offene Entscheidung darf von der KI selbst zusammengeführt werden; Ausnahmen (Gründer-Sicht nötig, z. B. große Optikänderung) tragen das Label `abnahme-gruender` und bleiben offen.
6. **Nachziehen:** Changelog, Backlog, ADR und diese Datei werden im selben PR aktualisiert.

## Regeln für das Abarbeiten ohne Zuruf
- Nur Aufgaben ohne `entscheidung-offen`; nie mehr als ein PR gleichzeitig pro KI-Instanz.
- Nichts erfinden: Ungetestetes und Vorschläge der KI stehen als solche im PR.
- Stoppen, wenn CI rot bleibt oder die Abnahme nicht prüfbar ist; dann Kommentar im Issue statt Raten.
- Pro Lauf kurzer Bericht an die Gründer: welche PRs, was ist offen.

## Labels (anzulegen)
`warteschlange`, `prio-1`, `prio-2`, `prio-3`, `entscheidung-offen`, `abnahme-gruender`, `in-arbeit`.

## Offen (Entscheidung der Gründer)
- Soll die KI grüne PRs selbst zusammenführen oder warten Gründer bei jedem PR?
- Branch-Schutz weiter aus (ADR-0007) oder für die Warteschlange einschalten?
- Soll ein geplanter Lauf die Warteschlange regelmäßig abarbeiten (Zeitplan, Token-Budget)?

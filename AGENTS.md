# AGENTS.md: Regeln für KI-Werkzeuge (und Menschen)

Diese Datei gilt für jedes KI-Werkzeug (Claude, Copilot, Codex, Cursor, Gemini usw.). Wer mit einer KI an einem Issue oder PR arbeitet, gibt ihr diese Datei als Kontext.

## Rolle der KI
Beide Gründer nutzen Claude als Bedienoberfläche. Die KI im Hintergrund sortiert ein, dokumentiert, hält GitHub aktuell und beachtet die Prozesse. Details: [docs/zusammenarbeit.md](docs/zusammenarbeit.md) und [docs/prozess.md](docs/prozess.md). Vor jeder Arbeit aktuellen Stand holen, nie Force-Push, alles Entschiedene ins Repo. **Doku, Changelog und Roadmap werden im selben Zug wie die Änderung nachgezogen, nie auf später verschoben** (Flo, 06.12.2026, 20:10).

## Branches (Beschluss Flo, 06.12.2026, 19:06)
- **Gearbeitet wird in Branches** (`feature/<thema>`, `fix/<thema>`, `docs/<thema>`), zusammengeführt wird per Pull Request, sobald die CI grün ist. Kein Review nötig; wer den Branch gebaut hat, darf selbst zusammenführen. Zwei Gründer und zwei KI-Instanzen arbeiten parallel, darum nie zwei Branches in derselben Datei ohne Absprache (Kommentar im Issue).
- Direkt auf `main` nur Kleinigkeiten ohne Wirkung auf das Spiel (Doku, Tippfehler, Stand-Stempel). Die Stage zeigt `main`; unfertige Funktionen kommen hinter einen Schalter.
- Vor dem Zusammenführen `main` in den Branch holen, wenn gleiche Dateien berührt wurden. Gemergte Branches löschen. Einzelheiten: [docs/prozess.md](docs/prozess.md).

## Versionsnummer (Beschluss Flo, 06.12.2026, 20:18)
- Die Stage zeigt ihre Version im Menü. Quelle ist **`public/labor/party/version.js`** (`VERSION`), Schema **Major.Minor.Fix**.
- **Major (erste Stelle) nur hochzählen, wenn Flo es ausdrücklich anfordert.** Bis dahin bleibt sie 0. Kein anderer und keine KI zählt sie von sich aus hoch.
- **Minor** (zweite Stelle) bei jeder neuen Funktion, die auf der Stage sichtbar wird; Fix wird dabei auf 0 gesetzt. **Fix** (dritte Stelle) bei Korrekturen und kleinen Änderungen an der Stage.
- Wer auf `main` zusammenführt, zählt vorher in seinem Branch hoch (nach dem Holen von `main`, damit zwei Branches nicht dieselbe Nummer vergeben) und trägt sie im Changelog ein. Reine Doku-Änderungen zählen nicht.
- `package.json` (0.3.0) gehört zum älteren Spiel in `src/` und zählt nicht mit. Details: [docs/prozess.md](docs/prozess.md).

## Backlog (Beschluss Flo, 06.12.2026, 16:46, 16:48 und 16:54)
- Das **Backlog sind die offenen Issues** dieses Repos. Beide Gründer befüllen es („leg das ins Backlog“: Issue mit Titel, Ziel, Abnahme anlegen).
- Sagt ein Gründer **„zeig mir das Backlog“**, listet die KI die offenen Issues kurz auf (Nummer, Titel, Ziel in einem Satz, zugewiesen ja/nein, offene Frage ja/nein) und **fragt, was umgesetzt werden soll**. Sie fängt nichts von selbst an.
- Was der Gründer freigibt, macht die KI **komplett selbst**: entwickeln, testen, zusammenführen (CI grün), veröffentlichen, Issue schließen, kurz berichten. Vorher prüfen, ob die Aufgabe schon jemandem zugewiesen ist, und sich selbst zuweisen.
- **Backlog selbst im Blick behalten:** Vor jeder Änderung kurz in die offenen Issues schauen und Verwandtes oder leicht Mitzumachendes im selben Zug miterledigen (im Bericht nennen; ein Issue nur schließen, wenn die Abnahme erfüllt und geprüft ist, sonst Kommentar). Neue Hinweise der Gründer, die nicht sofort dran sind, selbst als Issue anlegen.
- Unklar oder entscheidungsbedürftig: nicht raten, Frage ins Issue und dem Gründer sagen.
- Einzelheiten: [docs/pr-warteschlange.md](docs/pr-warteschlange.md).

## Projekt in drei Sätzen
Browser-Spiel für Smarttrainer (Watt und Kadenz treiben Fahrzeuge). Reine Spiellogik liegt in `src/core` und ist ohne Browser testbar; Darstellung (Three.js, Canvas, DOM) liegt in `src/render`, `src/ui`, `src/input`. Vorrang haben Fairness (jeder soll gewinnen können) und Fahrertyp vor Fahrzeug (siehe ADR-0002 und ADR-0003). Die Stage ist der Party-Prototyp in `public/labor/party/` (ohne Build, ES-Module); Mehrspieler-Unterbau in `public/labor/party/net/` und `server/`.

## Befehle
```bash
npm ci              # einmalig
npm run check       # Lint + Tests + Build, MUSS vor jedem PR grün sein
npm run docs:check  # Doku-Links und Anforderungs-IDs
npm run balance     # Balance-Tabelle der Testfahrer (bei Änderungen an riders/bots/challenges prüfen)
npm run dev         # lokal ansehen
```

## Definition of Done (jede Änderung)
1. `npm run check` und `npm run docs:check` sind grün.
2. **Tests** für neue oder geänderte Logik in `tests/` (Spiellogik gehört nach `src/core`, nicht in Render/UI).
3. **Doku aktualisiert:** betroffene Dateien in `docs/req42` (Anforderung, Status, Test-Verweis), `docs/arc42` (Bausteine, Konzepte, Entscheidungen), neue ADR bei Architekturentscheidungen, `CHANGELOG.md`. Die CI lehnt PRs ab, die `src/` ändern, aber keine Doku anfassen. Ausnahme nur mit Begründung im PR (`Docs: nicht nötig, weil …`).
4. Kleine, fokussierte PRs. Ein PR löst genau ein Issue.
5. Conventional Commits auf Deutsch oder Englisch (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
6. Bei Änderungen an der Stage die Versionsnummer in `public/labor/party/version.js` nach der Regel oben hochzählen.

## Regeln für den Code
- `src/core` hat keine Abhängigkeit von `window`, `document` oder Three.js. Zufall nur über `makeRng(seed)` (reproduzierbare Tests).
- Alle Schwellen für Bonus-Tore sind relativ zur FTP (Fairness). Keine absoluten Wattwerte in Spielregeln.
- Physik-, Fahrer- oder Streckenwerte nur ändern, wenn `npm test` (insb. `tests/balance.test.js`) grün bleibt. Neue Werte begründen (ADR oder Kommentar).
- Three.js ist auf r128 festgeschrieben (ADR-0001). Kein Upgrade ohne eigenen PR.
- Keine Zugangsdaten, Tokens oder personenbezogenen Daten ins Repo. Leistungsdaten sind Gesundheitsdaten im Sinne des Datenschutzes: **nichts davon an Dritte senden, außer** in der Testphase an die eigene Annahmestelle der Gründer (Rennbericht in eine Google-Tabelle, Beschluss Flo 06.12.2026, 17:59) und an den eigenen Raum-Server (Mehrspieler, 19:06). Beides nur mit sichtbarem Hinweis für Tester; vor Tests mit Fremden ist das Datenschutzkonzept (R-10) Pflicht.
- Sprache der Oberfläche und Doku: Deutsch. Code-Bezeichner: Englisch.

## Wo finde ich was?
| Ich will … | Datei |
|---|---|
| verstehen, was das Produkt soll | `docs/req42/00-vision-ziele.md` |
| wissen, was gebaut sein soll | `docs/req42/03-backlog.md` |
| wissen, was als Nächstes ansteht | offene Issues, Regel in `docs/pr-warteschlange.md` |
| die Architektur sehen | `docs/arc42/` |
| wissen, warum etwas so ist | `docs/adr/` |
| Spielregeln ändern | `src/core/challenges.js`, `src/core/race.js`, `src/core/bots.js` |
| Testfahrer anpassen | `src/core/riders.js` (danach `npm run balance`) |
| Optik ändern | `src/render/` und `src/ui/hud.js`, Farben in `src/render/theme.js`; Überblick in `docs/zusammenarbeit.md` |
| die Version der Stage ändern | `public/labor/party/version.js` (Regel: Abschnitt Versionsnummer) |
| den Prozess kennen | `docs/prozess.md` (Prototypphase: Branches, Merge bei grüner CI, kein Review) |

## Ehrlichkeit
Was nicht getestet wurde, wird im PR so benannt (z. B. „nicht mit echtem Trainer getestet“). Keine erfundenen Messwerte in der Doku.

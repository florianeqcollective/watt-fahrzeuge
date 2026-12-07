# Zusammenarbeit: Claude als Bedienoberfläche

Stand 07.12.2026. Beide Gründer arbeiten über ihr eigenes Claude (die Bedienoberfläche). Das Claude im Hintergrund ist der Verwalter: Es sortiert ein, dokumentiert, hält GitHub aktuell und beachtet die Prozesse. Die Arbeit selbst läuft dadurch für beide gleich.

## Rollen
| Wer | Aufgabe |
|---|---|
| Gründerin oder Gründer | sagt im Gespräch, was entschieden wird oder was gebraucht wird |
| Claude (jede Instanz) | setzt um, legt alles an der richtigen Stelle ab, zieht Anforderungen, Architektur, ADRs, Changelog und Doku nach, pusht, hält sich an [Prozess](prozess.md) und [AGENTS.md](../AGENTS.md) |
| GitHub | einzige Quelle der Wahrheit; Chats und Projektordner sind nur Arbeitsflächen |

## Regeln für jede Claude-Instanz
1. **Vor der Arbeit aktuellen Stand holen** (`git pull` oder aktuelle Dateien lesen). Zwei Instanzen arbeiten parallel, ohne Review: Wer zuerst pusht, gewinnt, der andere holt neu und führt zusammen.
2. **Kleine Commits, oft pushen.** Konflikt oder roter CI-Lauf wird sofort geklärt, nie überschrieben. Nie Force-Push.
3. **Alles Entschiedene landet im Repo**, nicht nur im Chat: Entscheidungen des Gründers in Vision/Backlog/ADR, Ideen in die Ideenkiste, Ergebnisse in die passenden Dokumente. Jeder Gründer-Beschluss wird mit Datum und Quelle festgehalten (z. B. „Flo, 06.12., 12:22").
4. **Doku und Code zusammen ändern** (Definition of Done in AGENTS.md). Querverweise und Indizes mitpflegen, `npm run docs:check` ausführen.
5. **Nichts erfinden.** Was ungetestet oder unentschieden ist, wird so benannt.
6. **Gründern am Ende kurz berichten:** was geändert wurde, wo es liegt, was offen ist. Keine Prozessdetails, solange alles seinen Gang geht.
7. Ändert eine Instanz Regeln oder Prozesse, steht das im Repo (ADR oder `docs/prozess.md`), damit die andere Instanz es beim nächsten Lesen findet.
8. **Backlog:** Die offenen Issues sind das Backlog; bei „zeig mir das Backlog“ listen und fragen, nichts von selbst anfangen (siehe [AGENTS.md](../AGENTS.md) und [pr-warteschlange.md](pr-warteschlange.md)).

## Wohin gehört eine Eingabe?
Auftrag von Flo am 06.12.2026, 12:54 („du musst jetzt entscheiden, auf welcher Flugebene Eingaben von uns einzusortieren sind"). Die Ebenen unten hat Claude festgelegt; Flo hat sie am 06.12.2026, 13:41 bestätigt („perfekt, so machen wir es").

Gründer sprechen in einem Gespräch, ohne eine Ablage zu nennen. Die KI ordnet jede Eingabe einer Ebene zu. Die Ebenen gehen von oben (Strategie) nach unten (Code). Die Ebene entscheidet über den Ort.

| Ebene | Worum es geht | Ort |
|---|---|---|
| 1 Strategie und Geschäft | Ziele, Termine, Entscheidungstore, Markt, Geld, Preise, Förderung, Name und Marke, Team | Repo `produktlabor`: Entscheidungen mit Datum, Uhrzeit und Person in `docs/fahrzeugspiel/roadmap.md`, Details im passenden Fachdokument. **Nie ins öffentliche Spiel-Repo.** |
| 2 Produktverhalten | Was das Spiel können oder wie gut es sein muss | `docs/req42/03-backlog.md` (FR oder QR). Noch nicht Entschiedenes in die [Ideenkiste](req42/05-ideenkiste.md). |
| 3 Entscheidung mit Folgen | Technik, Architektur, Spielmechanik mit langer Wirkung, Abhängigkeiten | neue ADR unter `docs/adr/` und Eintrag in `docs/arc42/09-entscheidungen.md` |
| 4 Umsetzung | Code, Tests, Werte, Optik | `src/`, `tests/`; danach Backlog (Status, Nachweis, Code) und `CHANGELOG.md` |
| 5 Zusammenarbeit und Prozess | Rollen, Regeln, Ablauf | `docs/prozess.md`, diese Datei, `AGENTS.md` |

Regeln beim Einsortieren:
- **Eine Eingabe kann mehrere Ebenen betreffen.** Dann wird sie aufgeteilt: Jede Ebene bekommt ihren Teil, die Teile verweisen per ID oder Link aufeinander. Beispiel: „Party-Modus mit Mario-Kart-Logik" ist eine Idee (Ebene 2, Ideenkiste), die Entscheidung darüber, wann sie getestet wird, ist Ebene 1 (Roadmap).
- **Im Zweifel die höhere, vertraulichere Ebene.** Wer unsicher ist, ob etwas Geschäft oder Produkt ist, legt es in `produktlabor` ab. Von dort lässt es sich später ins Spiel-Repo übernehmen, umgekehrt nicht ungeschehen machen.
- **Unentschieden bleibt unentschieden.** Es kommt in die Ideenkiste oder unter „Offen" in der Roadmap, nie als Anforderung.
- **Jeder Beschluss eines Gründers wird festgehalten**, mit Datum, Uhrzeit und Person, an dem Ort seiner Ebene.
- Hat die KI die Ebene falsch gewählt, verschiebt sie die Einträge im nächsten Commit und zieht Verweise nach.

## Zwei Repositories
| Repo | Inhalt | Sichtbarkeit |
|---|---|---|
| `watt-fahrzeuge` | Spiel: Code, Tests, CI, Anforderungen (req42), Architektur (arc42), ADRs | öffentlich |
| `produktlabor` | Markt, Geschäftsmodell, Roadmap, Ideenfindung, Recherchen, Archiv | privat |

Faustregel: Was das Spiel baut oder prüft, gehört nach `watt-fahrzeuge`; Markt, Geld, Strategie und Recherche nach `produktlabor`. Ziele und Rahmenentscheidungen stehen nur an einer Stelle (`produktlabor/docs/fahrzeugspiel/roadmap.md`), das Spiel-Repo verweist darauf und enthält nur, was für die Entwicklung gilt.

## Wo liegt die Darstellung im Code?
Für Arbeit an Optik und Bedienung: `src/render/` (Szene, Farben in `theme.js`), `src/ui/` (Anzeige im Rennen, Menü), `src/styles.css`, `spiel.html`, `src/main.js`. Spielregeln und Fairness liegen in `src/core/` und werden nur mit Test geändert.

**Die Stage** ist die einzige veröffentlichte Seite: https://florianeqcollective.github.io/watt-fahrzeuge/ (Beschluss Flo, 06.12.2026, 16:50). Sie ist der Party-Prototyp (`public/index.html` und `public/labor/party/`). Das ältere Spiel 0.3.0 (`spiel.html`, `src/`) wird gebaut und getestet, aber nicht veröffentlicht.

**Zweiter Link für den Branch `version2`** (Kevin, 06.12.2026): https://florianeqcollective.github.io/watt-fahrzeuge/version2/ zeigt den Stand von `version2` (gleicher Aufbau, Startseite `public/index.html`). Der Pages-Bau (`.github/workflows/pages.yml` auf `main`) baut `version2` mit und legt es unter `/version2/` ab; ein Push auf `version2` stößt den Bau über `.github/workflows/stage-version2.yml` (liegt auf `version2`) an. Schlägt der Bau von `version2` fehl, bleibt die Stage von `main` online, nur ohne `/version2/`.

**`version2` in `main` zusammenführen** (Flo, 07.12.2026, 09:53, erste Zusammenführung in PR #18): Kevins Branch `version2` hatte keinen PR und wurde seit dem 06.12. nicht mit `main` abgeglichen; Konflikte entstehen vor allem in `CHANGELOG.md` und `public/labor/party/net/online.js`. Wer zusammenführt, prüft den Merge vorab lokal (`npm run check`, `npm run docs:check`), löst Konflikte so, dass beide Seiten erhalten bleiben (Changelog-Einträge beider Seiten, Versionsanzeige und Namens-Fix in `online.js`), zählt die Versionsnummer in `public/labor/party/version.js` nach der Regel in [prozess.md](prozess.md) hoch (hier Minor, 0.5.0) und trägt das im Changelog ein. Kevin holt danach `main` in `version2`, bevor er weiterbaut, damit es nicht wieder auseinanderläuft; künftig am besten kleine PRs statt eines langen Branches.

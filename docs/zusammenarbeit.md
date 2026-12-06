# Zusammenarbeit: Claude als Bedienoberfläche

Stand 06.12.2026. Beide Gründer arbeiten über ihr eigenes Claude (die Bedienoberfläche). Das Claude im Hintergrund ist der Verwalter: Es sortiert ein, dokumentiert, hält GitHub aktuell und beachtet die Prozesse. Die Arbeit selbst läuft dadurch für beide gleich.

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

## Zwei Repositories
| Repo | Inhalt | Sichtbarkeit |
|---|---|---|
| `watt-fahrzeuge` | Spiel: Code, Tests, CI, Anforderungen (req42), Architektur (arc42), ADRs | öffentlich |
| `produktlabor` | Markt, Geschäftsmodell, Roadmap, Ideenfindung, Recherchen, Archiv | privat |

Faustregel: Was das Spiel baut oder prüft, gehört nach `watt-fahrzeuge`; Markt, Geld, Strategie und Recherche nach `produktlabor`. Ziele und Rahmenentscheidungen stehen nur an einer Stelle (`produktlabor/docs/fahrzeugspiel/roadmap.md`), das Spiel-Repo verweist darauf und enthält nur, was für die Entwicklung gilt.

## Wo liegt die Darstellung im Code?
Für Arbeit an Optik und Bedienung: `src/render/` (Szene, Farben in `theme.js`), `src/ui/` (Anzeige im Rennen, Menü), `src/styles.css`, `index.html`, `src/main.js`. Spielregeln und Fairness liegen in `src/core/` und werden nur mit Test geändert.

# Backlog und Abarbeiten durch die KI

Stand 06.12.2026. Auftrag von Flo, 06.12.2026, 16:39 (PR-System, abarbeiten, wenn Tokens frei sind), vereinfacht am 06.12.2026, 16:46: „mir geht es nur darum, dass wir ein Backlog haben an Dingen, die noch angegangen werden müssen. Dann können wir unsere KIs dadrauf los lassen. Die machen dann alles selber: entwickeln, testen, mergen, veröffentlichen. Das Backlog befüllen wir beide.“

## Regel
- **Das Backlog sind die offenen Issues** in `florianeqcollective/watt-fahrzeuge` (Link: https://github.com/florianeqcollective/watt-fahrzeuge/issues). Beide Gründer befüllen es, jeweils über ihre Claude-Instanz („leg das ins Backlog“). Ein Issue besteht aus Titel, Ziel in ein bis drei Sätzen und der Abnahme (woran man erkennt, dass es fertig ist).
- **Jede KI nimmt sich eine Aufgabe**, weist sie sich zu (Assignee), entwickelt, testet, führt zusammen, sobald die CI grün ist, und schließt das Issue. Die Pages-Seite veröffentlicht automatisch nach dem Merge.
- **Reihenfolge:** die älteste freie Aufgabe zuerst. Wer eine Aufgabe zugewiesen hat, ist dafür zuständig; die andere KI nimmt eine andere.
- **Unklar oder entscheidungsbedürftig:** nicht raten. Die KI schreibt eine Frage ins Issue und nimmt die nächste Aufgabe. Entscheidungen der Gründer stehen mit Datum und Uhrzeit im Issue.
- **Weiter wie bisher:** Doku, Changelog und Backlog (req42) im selben Zug nachziehen, Ungetestetes und Vorschläge der KI als solche benennen (siehe `AGENTS.md`, `docs/prozess.md`). Ein roter CI-Lauf wird sofort behoben.

## Offen
- Soll ein geplanter Lauf die Aufgaben automatisch abarbeiten (Zeitplan, Budget), oder starten die Gründer es selbst?

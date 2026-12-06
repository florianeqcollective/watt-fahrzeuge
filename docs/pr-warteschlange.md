# Backlog und Abarbeiten durch die KI

Stand 06.12.2026. Auftrag von Flo, 06.12.2026, 16:39 (PR-System, abarbeiten, wenn Tokens frei sind), vereinfacht um 16:46 („mir geht es nur darum, dass wir ein Backlog haben an Dingen, die noch angegangen werden müssen … Das Backlog befüllen wir beide“) und festgelegt um 16:48: Die Gründer entscheiden, was umgesetzt wird; angestoßen wird es von den Gründern selbst, nicht automatisch.

## Regel (gilt für beide Gründer und beide KI-Instanzen)
- **Das Backlog sind die offenen Issues** in `florianeqcollective/watt-fahrzeuge` (https://github.com/florianeqcollective/watt-fahrzeuge/issues). Beide Gründer befüllen es über ihre Claude-Instanz („leg das ins Backlog“). Ein Issue besteht aus Titel, Ziel in ein bis drei Sätzen und Abnahme.
- **„Zeig mir das Backlog“:** Die KI listet alle offenen Issues kurz auf (Nummer, Titel, Ziel in einem Satz, ob schon jemand daran arbeitet, ob eine Frage offen ist) und **fragt, was umgesetzt werden soll**. Sie fängt nichts von selbst an.
- **Was der Gründer freigibt, setzt die KI selbst um:** entwickeln, testen, zusammenführen, sobald die CI grün ist, veröffentlichen (Pages läuft nach dem Merge automatisch), Issue schließen, kurzer Bericht. Vorher Assignee setzen, damit die andere Instanz nicht dasselbe nimmt; vor dem Start prüfen, ob schon jemand zugewiesen ist.
- **Unklar oder entscheidungsbedürftig:** nicht raten, Frage ins Issue schreiben und dem Gründer sagen. Entscheidungen stehen mit Datum, Uhrzeit und Person im Issue.
- **Weiter wie bisher:** Doku, Changelog und Backlog (req42) im selben Zug nachziehen, Ungetestetes und Vorschläge der KI als solche benennen (siehe `AGENTS.md`, `docs/prozess.md`). Ein roter CI-Lauf wird sofort behoben.

## Offen
- Soll später ein geplanter Lauf Aufgaben automatisch abarbeiten? Bisher nein, die Gründer stoßen es an (Flo, 16:48).

# Backlog: Anforderungen

Status: `geplant`, `später`, `in Arbeit`, `umgesetzt`. Bei `umgesetzt` nennt „Nachweis" die Testdatei (Pfad) oder `manuell: <Beschreibung>`. `npm run docs:check` prüft IDs, Status und dass genannte Dateien existieren.

## Funktionale Anforderungen

| ID | Anforderung | Status | Nachweis |
|---|---|---|---|
| FR-01 | Leistung und Kadenz werden vom Smarttrainer per Bluetooth (FTMS, ersatzweise Cycling Power) gelesen | umgesetzt | tests/parsers.test.js (Parser); manuell: echter Trainer noch NICHT getestet |
| FR-02 | Ohne Trainer lässt sich das Spiel per Simulator (Tastatur, Regler) bedienen | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 |
| FR-03 | Fair-Modus: Leistung wird relativ zur FTP auf einen Referenzfahrer umgerechnet | umgesetzt | tests/race.test.js |
| FR-04 | Vier Fahrzeuge mit geringem Einfluss (unter 6 %) auf die Zeit | umgesetzt | tests/balance.test.js |
| FR-05 | Drei Challenges von 5 bis 10 Minuten mit Steigungen | umgesetzt | tests/track.test.js |
| FR-06 | Bonus-Tore: Sprint (Nitro), Flow (Windschatten), Grind (Kraft), Schwellen relativ zur FTP | umgesetzt | tests/race.test.js |
| FR-07 | Fünf Testfahrer-Typen als Bots für Demo und Balance | umgesetzt | tests/balance.test.js |
| FR-08 | Demo mit Zeitraffer (×1, ×4, ×16, ×64) und Kamerawechsel | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 |
| FR-09 | Menü ist nur aktiv, solange man in Zone 1 tritt (abschaltbar) | umgesetzt | manuell: Headless-Browser-Lauf 06.12.2026 |
| FR-10 | Rennen gegen die Testfahrer mit Rangliste und Ergebnisansicht | umgesetzt | tests/race.test.js |
| FR-11 | FTP, Gewicht, Fahrzeug, Modus werden im Browser gespeichert | umgesetzt | manuell: Code-Review |
| FR-12 | Mehrspieler-Rennen (bis 5 Personen) online | geplant | |
| FR-13 | Einzelspielermodus für Z2: Ziele, Etappen, Fortschritt, Freischaltungen | geplant | |
| FR-14 | Konten, Bezahlmodell, Gruppen-Abo | geplant | |
| FR-15 | Geister aufgezeichneter Fahrten | später | |
| FR-16 | Intervall-Missionen | später | |
| FR-17 | Trainer-Widerstand passend zur Steigung steuern | später | |

## Qualitätsanforderungen

| ID | Anforderung | Status | Nachweis |
|---|---|---|---|
| QR-01 | Fairness: Jeder erfahrene Typ gewinnt im Schnitt mindestens 10 %, kein Typ über 40 %, Anfänger 2 bis 20 % | umgesetzt | tests/balance.test.js |
| QR-02 | Spiellogik läuft ohne Browser und ist automatisch testbar | umgesetzt | tests/race.test.js |
| QR-03 | Flüssige Darstellung (30 Bilder pro Sekunde) auf einem Mittelklasse-Laptop | geplant | |
| QR-04 | Leistungs- und Gewichtsdaten verlassen den Browser nicht | umgesetzt | manuell: kein Netzwerkzugriff im Code (Code-Review) |
| QR-05 | Doku ist aktuell: CI prüft Links, Einträge und Doku bei Codeänderungen | umgesetzt | scripts/docs-check.mjs |
| QR-06 | Reproduzierbare Rennen für Tests (Seed) | umgesetzt | tests/race.test.js |

## Ideen
Noch nicht entschiedene Ideen stehen in der [Ideenkiste](05-ideenkiste.md).

## Randbedingungen
Siehe [arc42 Kapitel 2](../arc42/02-randbedingungen.md). Glossar: [04-glossar.md](04-glossar.md).

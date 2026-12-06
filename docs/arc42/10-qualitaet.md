# 10 Qualitätsanforderungen

Qualitätsbaum und Szenarien stehen im [Backlog (QR-Einträge)](../req42/03-backlog.md).

| Qualität | Szenario | Prüfung |
|---|---|---|
| Fairness | 60 Testrennen je Strecke: jeder erfahrene Typ gewinnt mindestens 10 %, kein Typ über 40 % | `tests/balance.test.js` |
| Fahrzeug-Einfluss | Fahrzeugwechsel ändert die Zeit um unter 6 % | `tests/balance.test.js` |
| Testbarkeit | Ganzes Rennen läuft ohne Browser | `tests/race.test.js` |
| Wartbarkeit | PR mit Codeänderung ohne Doku wird von der CI abgelehnt | CI-Job `docs-guard` |
| Leistung | 30 Bilder pro Sekunde auf Mittelklasse-Laptop | noch nicht gemessen (QR-03) |

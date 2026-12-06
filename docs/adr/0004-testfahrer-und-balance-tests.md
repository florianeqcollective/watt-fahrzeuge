# ADR-0004: Testfahrer und Balance-Tests

Status: angenommen · Datum: 2026-12-06

## Kontext
Das Spiel ist für Menschen gebaut, Tester stehen anfangs nur begrenzt zur Verfügung. Die Balance muss trotzdem laufend prüfbar sein.

## Entscheidung
Fünf simulierte Testfahrer (Sprinter, Diesel, Kletterer, Allrounder, Anfänger) fahren mit festem Zeitschritt und Seed. Sie unterscheiden sich in Taktik, Kadenz, Reserve und Tor-Geschick; alle Leistungswerte sind relativ zur FTP. Tests prüfen die Siegerquote über viele Rennen.

## Folgen
Balance ist automatisch absicherbar und dient der Demo. Die Werte sind abgestimmt, nicht gemessen (R-04) und müssen nach Tests mit Menschen neu kalibriert werden.

# 8 Querschnittliche Konzepte

## Fair-Modus (ADR-0002)
Virtuelle Leistung = `250 W × (Watt / eigene FTP)`, Masse und CdA des Referenzfahrers. Dadurch zählen Pacing, Sprints und Bonus-Tore, nicht die absolute Kraft. FTP und Gewicht müssen stimmen: FTP für die Umrechnung, Gewicht für den realistischen Modus und die Anzeige (W/kg). Im realistischen Modus gehen echte Werte in die Physik.

## Physik
`stepMove`: Gesamtmasse (Fahrer + 10 kg Rad + Fahrzeugzusatz), Rollwiderstand (0,004 × Fahrzeugfaktor), Hangabtrieb, Luftwiderstand (0,5 · ρ · CdA · v²). Vortrieb = Leistung · 0,975 / max(v; 1 m/s). Wirkungsgrad und Trägheit der Räder (+1,5 kg) sind Spielwerte.

## Bonus-Tore (ADR-0002)
Alle Schwellen relativ zur FTP: Sprint (über 130 % FTP und über 100 rpm, 4 s), Flow (70 bis 105 % FTP bei über 95 rpm, 8 s), Grind (über 95 % FTP bei höchstens 72 rpm, 8 s). Boni: Nitro (+15 % Leistung, 8 s), Windschatten (−20 % Luftwiderstand, 12 s), Kraft (−12 % Masse, 12 s). Kombination aus Leistung und Kadenz nutzt das Schalten am Rad.

## Testfahrer und Reserve (ADR-0004)
Bots haben eine anaerobe Reserve in FTP-Sekunden und eine abklingende Spitzenleistung. Menschen werden nicht begrenzt (ihre Beine sind das Limit); ihre Reserve wird nur geschätzt angezeigt.

## Determinismus
Fester Zeitschritt 0,05 s, Zufall nur über `makeRng(seed)`: gleiche Eingaben und Seeds ergeben gleiche Rennen (QR-06).

## Datenschutz
Leistungs- und Gewichtsdaten gehen in der Testphase nur an die eigene Annahmestelle (Rennbericht) und nie an den Raum-Server; dieser sieht nur Position und Tempo (QR-04, ADR-0010). Beim Einbau eines Backends (Mehrspieler, Konten) braucht es vorher ein Datenschutzkonzept, Einwilligung und Löschfunktion.

## Test- und Qualitätskonzept
Vitest für `core` (Physik, Strecke, Rennen, Parser, Balance), ESLint, CI bei jedem Push und PR. Darstellung wird bisher manuell im Browser geprüft (siehe Kapitel 11).

## Doku-Konzept
Doku liegt im Repo, wird im selben PR wie der Code geändert; `docs:check` und der Doku-Wächter der CI erzwingen das.

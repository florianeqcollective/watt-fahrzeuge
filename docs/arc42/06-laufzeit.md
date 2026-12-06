# 6 Laufzeitsicht

## Rennschleife (pro Bild)

```mermaid
sequenceDiagram
  participant Frame as Spielschleife (main.js)
  participant In as Eingabe (Trainer / Simulator)
  participant Race as core/Race
  participant View as Welt, Fahrzeuge, HUD
  Frame->>In: read(dt)
  In-->>Frame: {Leistung, Kadenz}
  loop Zeitschritte à 0,05 s (Zeitraffer = mehr Schritte)
    Frame->>Race: step(dt, Eingaben)
    Race->>Race: Bots entscheiden, Fair-Umrechnung, Boni, Physik, Tore, Ziel
  end
  Frame->>View: Positionen, Effekte, Ereignisse (Popups)
```

## Ablauf eines Spiels
1. **Menü:** Z1-Ladung steigt beim lockeren Treten (20 bis 55 % FTP); erst dann ist das Menü bedienbar (FR-09).
2. **Countdown** (5 s, Demo 1,5 s), dann Rennen.
3. **Rennen:** Tore in der Zone mit passender Leistung und Kadenz halten (Sprint 4 s, Flow 8 s, Grind 8 s) und der Bonus wirkt für 8 bis 12 s.
4. **Ziel:** Ergebnisansicht mit Rangliste und Boni; Wiederholen oder zurück ins Menü.

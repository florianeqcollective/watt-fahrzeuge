# Scope und Kontext

## Im Scope
Browser-Spiel mit Spiellogik, Darstellung, Eingabe über Smarttrainer (Web Bluetooth) oder Simulator, Challenges, Bonus-Tore, Testfahrer, Demo. Später: Einzelspielermodus für Z2, Mehrspieler, Konten.

## Außerhalb des Scopes (vorerst)
Trainersteuerung (Widerstand setzen), Strava/Garmin-Anbindung, Mobile-Apps, iOS/Safari (kein Web Bluetooth), Voice-Chat, Streaming.

## Kontext

```mermaid
flowchart LR
  Fahrer([Fahrerin / Fahrer]) -->|tritt| Trainer[Smarttrainer]
  Trainer -->|Bluetooth FTMS / Cycling Power| Spiel[Watt-Fahrzeuge im Browser]
  Fahrer -->|Tastatur / Maus| Spiel
  Spiel -->|HTTPS, statisch| Pages[GitHub Pages]
  Dev([Team + KI]) -->|PR| GitHub[(GitHub Repo)]
  GitHub -->|CI, Deploy| Pages
```

Nachbarsysteme: Smarttrainer (liefert Leistung und Kadenz), Browser (Web Bluetooth, WebGL), GitHub (Quelltext, CI, Hosting). Später: Server für Mehrspieler und Konten.

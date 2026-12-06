# Scope und Kontext

## Im Scope
Browser-Spiel mit Spiellogik, Darstellung, Eingabe über Smarttrainer (Web Bluetooth) oder Simulator, Challenges, Bonus-Tore, Testfahrer, Demo. Später: Einzelspielermodus für Z2, gemeinsame Party-Sitzung mit Mehrspieler und Sprachchat, Tutorial, Punkte und Ranglisten, Konten.

## Außerhalb des Scopes (vorerst)
Trainersteuerung (Widerstand setzen), Strava/Garmin-Anbindung, Mobile-Apps, iOS/Safari (kein Web Bluetooth), Streaming. Der Sprachchat war bis 06.12.2026, 13:47 außerhalb des Scopes und ist seitdem geplant (FR-18).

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

Nachbarsysteme: Smarttrainer (liefert Leistung und Kadenz), Browser (Web Bluetooth, WebGL), GitHub (Quelltext, CI, Hosting). Später: Server für Mehrspieler, Sitzungen und Konten, eine Sprachverbindung zwischen den Teilnehmenden (Technik offen, siehe [Ideenkiste](05-ideenkiste.md)).

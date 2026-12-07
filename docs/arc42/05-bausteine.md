# 5 Bausteinsicht

## Ebene 1

```mermaid
flowchart TB
  subgraph Browser
    main[main.js: Zusammenspiel, Spielschleife]
    subgraph core[src/core: Spiellogik]
      race[race.js: Rennen]
      bots[bots.js: Testfahrer-Taktik]
      riders[riders.js: Fahrertypen]
      phys[physics.js]
      track[track.js]
      chal[challenges.js: Strecken und Tore]
      model[model.js: Konstanten, Fahrzeuge, Zonen]
      sim[sim.js: Simulation für Tests und Demo]
      bt[bluetooth-parsers.js]
    end
    subgraph render[src/render]
      world[world.js: Welt, Straße, Stadt, Tore]
      veh[vehicles.js: Fahrzeuge mit Konturen]
      theme[theme.js]
    end
    subgraph ui[src/ui]
      hud[hud.js: Canvas-Anzeige]
      menu[menu.js: DOM-Menü]
    end
    subgraph input[src/input]
      simk[simulator.js]
      trainer[trainer.js: Web Bluetooth]
    end
  end
  main --> race & world & veh & hud & menu & simk & trainer
  race --> bots & phys & chal & model
  bots --> chal
  chal --> track
  trainer --> bt
  sim --> race & riders
```

## Verantwortlichkeiten
| Baustein | Aufgabe | Abhängigkeiten |
|---|---|---|
| `core/race.js` | Rennzustand, Schritt der Simulation, Fair-/Realmodus, Bonus-Tore, Rangliste | physics, bots, challenges, model |
| `core/bots.js` | Entscheidung der Testfahrer (Leistung, Kadenz) je Gelände und Tor | challenges |
| `core/riders.js` | Fünf Fahrertypen mit relativen Werten | – |
| `core/challenges.js` | Strecken, Tore, Tor-Regeln (`GATE_TYPES`) | track |
| `core/physics.js` | Längsdynamik mit Steigung, Luft- und Rollwiderstand | model |
| `core/sim.js` | Rennen ohne Oberfläche, Balance-Simulation | race, riders |
| `render/world.js` | Himmel, Straße, Stadt, Tore als 3D-Objekte | core, theme |
| `ui/hud.js` | Anzeige im Comic-Stil (Canvas 2D) | core |
| `input/*` | Trainer- oder Tastatureingabe | core/bluetooth-parsers |

**Regel:** `core` kennt weder `render`, `ui` noch `input`. Pfeile zeigen nur nach unten.

## Online-Raum (Party-Prototyp, ADR-0010)
```mermaid
flowchart LR
  subgraph Browser[public/labor/party]
    online[net/online.js: Bildschirm Raum und Lobby]
    bind[net/race-bind.js: Positionen senden und eintragen]
    client[net/client.js: WebSocket, Nachrichten]
    proto[net/protocol.js: Nachrichten, MAX_PLAYERS]
    race[race.js: Racer mit remote-Flag]
  end
  subgraph Server[server/]
    worker[src/worker.js: Worker und Durable Object]
    room[src/room.js: Raumlogik ohne Cloudflare]
  end
  online --> client
  bind --> client & race
  client --> proto
  client <-->|WebSocket| worker --> room
```
Der Raum-Server rechnet kein Rennen. Ferne Fahrer (`remote`) übernehmen Strecke, Spur und Tempo aus den Meldungen. Der Server nimmt höchstens `MAX_PLAYERS` (Testphase 4) auf.

## Menü (Party-Prototyp)
```mermaid
flowchart LR
  menu[menu.js: Navigation, Zeitgeber, Vorschau]
  subgraph screens[menu/: ein Bildschirm je Datei]
    start[start.js]
    config[config.js]
    track[track.js]
    vehicle[vehicle.js]
    results[results.js]
  end
  lobby[menu/lobby.js: Lobby-Modell ohne DOM]
  helper[menu/dom.js, menu/trackmap.js]
  ext[net/online.js, trainer-screen.js, account/ui.js]
  menu --> screens
  menu --> lobby
  screens --> helper
  ext -.->|hängen r_name ein oder umhüllen es| menu
```
Jeder Bildschirm ist eine Funktion `render…(menu, el)`. `menu.js` bietet sie unter `r_<name>` an; so können Online-Raum, Trainer-Kopplung und Konto-Oberfläche Bildschirme ergänzen oder umhüllen, ohne `menu.js` zu ändern. Die Lobby (wer fährt mit) ist reine Daten und in `tests/lobby.test.js` getestet. Gefahren wird solo gegen Bots; der echte Online-Raum hat ein eigenes Mitgliedermodell (`net/`).

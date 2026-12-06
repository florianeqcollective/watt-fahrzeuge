# WHATZZZ UP? (Arbeitstitel, früher „Watt-Fahrzeuge“; das Repo heißt weiter `watt-fahrzeuge`, damit die Adressen bleiben)

Browser-Spiel für Smarttrainer: **Leistung (Watt) und Kadenz** der Fahrerin oder des Fahrers treiben ein Fahrzeug durch eine Cyberpunk-Stadt im Comic-Look. Kurze Challenges (5 bis 10 Minuten), Bonus-Tore für Sprints und Kadenz, Rennen gegen andere. Schon im Menü muss man in Zone 1 treten.

**Spielen (Prototyp):** https://florianeqcollective.github.io/watt-fahrzeuge/ (Chrome oder Edge; Bluetooth-Trainer nur dort)

## Schnellstart für Entwickler

```bash
npm ci          # Abhängigkeiten
npm run dev     # Entwicklungsserver (Vite)
npm run check   # Lint + Tests + Build (muss vor jedem PR grün sein)
```

| Befehl | Zweck |
|---|---|
| `npm test` | Unit-Tests (Vitest), inkl. Balance-Regeln |
| `npm run lint` | ESLint |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run balance` | Siegerquote der Testfahrer je Challenge (`node scripts/balance.mjs 300 fair`) |
| `npm run docs:check` | Prüft Doku-Links und Anforderungs-IDs |

## Aufbau

```
src/core/     Spiellogik ohne Browser (Physik, Strecke, Rennen, Testfahrer, Bluetooth-Parser). Gut getestet.
src/render/   Three.js: Welt, Fahrzeuge, Theme (Cyberpunk/Comic)
src/ui/       HUD (Canvas) und Menü (DOM)
src/input/    Simulator (Tastatur) und Trainer (Web Bluetooth)
tests/        Vitest
docs/         req42 (Anforderungen), arc42 (Architektur), ADRs, Betrieb
```

## Dokumentation

Einstieg: [docs/README.md](docs/README.md). Anforderungen nach req42: [docs/req42](docs/req42/00-vision-ziele.md). Architektur nach arc42: [docs/arc42](docs/arc42/README.md). Entscheidungen: [docs/adr](docs/adr/README.md).

**Die Doku wird mit jeder Änderung aktualisiert** (siehe [CONTRIBUTING.md](CONTRIBUTING.md)); die CI prüft das.

## Mitmachen, auch mit KI

Jede Person im Team kann sich einen Issue oder PR nehmen und mit einer KI ihrer Wahl lösen. Alles Nötige steht im Repo: [AGENTS.md](AGENTS.md) (Regeln für KI-Werkzeuge) und [CONTRIBUTING.md](CONTRIBUTING.md) (Ablauf).

## Lizenz

Vorläufig alle Rechte vorbehalten (noch keine Lizenzentscheidung, siehe docs/arc42/11-risiken-schulden.md).

# 7 Verteilungssicht

```mermaid
flowchart LR
  Repo[(GitHub Repo)] -->|Push auf main| CI[GitHub Actions: Lint, Test, Build]
  CI -->|Artefakt dist| Pages[GitHub Pages]
  Pages -->|HTTPS| Browser[Browser der Spielenden]
  Browser -->|Bluetooth| Trainer[Smarttrainer]
  Browser <-->|WebSocket, nur Online-Raum| Raum[Cloudflare Worker + Durable Object je Raum]
  CI -->|server.yml, nur mit Zugangsdaten| Raum
```

Das Spiel selbst ist statisch. Einziges Backend ist der **Raum-Server** für den Online-Modus ([ADR-0010](../adr/0010-raum-server-cloudflare.md), Quelltext `server/`, Anleitung `server/README.md`). Er speichert nichts dauerhaft. Einstellungen liegen im `localStorage` des Browsers. Betrieb: [betrieb.md](../betrieb.md).

# 7 Verteilungssicht

```mermaid
flowchart LR
  Repo[(GitHub Repo)] -->|Push auf main| CI[GitHub Actions: Lint, Test, Build]
  CI -->|Artefakt dist| Pages[GitHub Pages]
  Pages -->|HTTPS| Browser[Browser der Spielenden]
  Browser -->|Bluetooth| Trainer[Smarttrainer]
```

Es gibt kein Backend. Einstellungen liegen im `localStorage` des Browsers. Betrieb: [betrieb.md](../betrieb.md).

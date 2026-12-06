# Betrieb

## Build und Veröffentlichung
- `npm run build` erzeugt `dist/` (statische Dateien, Vite, `base: './'`).
- Jeder Push auf `main` löst den Workflow `pages.yml` aus: Tests laufen, dann wird `dist/` auf GitHub Pages veröffentlicht: https://florianeqcollective.github.io/watt-fahrzeuge/
- Die Seite trägt `noindex,nofollow`, bis Produkt und SEO-Plan stehen (ADR-0006).

## Einstellungen im Repository (einmalig, nicht per Code änderbar)
- Pages: Quelle „GitHub Actions".
- Branch-Schutz für `main`: bewusst **nicht** gesetzt in der Prototypphase ([ADR-0007](adr/0007-prototypphase-ohne-review-zwang.md)). Prozess: [prozess.md](prozess.md).

## Wichtige Hinweise
- Web Bluetooth funktioniert nur in Chrome und Edge (Desktop, Android), nicht in Safari oder Firefox, und nur über HTTPS.
- Leistungs- und Gewichtsdaten bleiben im Browser (localStorage), es gibt noch kein Backend.

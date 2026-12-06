# 4 Lösungsstrategie

| Ziel | Ansatz |
|---|---|
| Testbare Regeln | Alle Spielregeln in `src/core` ohne DOM/Three.js, fester Zeitschritt (0,05 s), Zufall nur per Seed |
| Fairness | Fair-Modus normiert auf Referenzfahrer; Bonus-Schwellen relativ zur FTP; Balance-Tests mit Testfahrern (ADR-0002, ADR-0004) |
| Fahrertyp vor Fahrzeug | Fahrzeuge nur wenige Prozent Einfluss (ADR-0003) |
| Schnell zu bauen | Vanilla JavaScript (ES-Module), Vite, Three.js; kein Framework |
| Viele Hände | GitHub-only, AGENTS.md, CI-Wächter, kleine PRs (ADR-0005) |
| Günstiger Betrieb | Statische Auslieferung über GitHub Pages (ADR-0006); für Online-Räume nur ein kleiner Raum-Server (ADR-0010) |

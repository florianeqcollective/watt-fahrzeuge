# ADR-0005: Alles über GitHub, KI-unabhängig

Status: angenommen · Datum: 2026-12-06

## Kontext
Langfristig sollen Teammitglieder Issues und PRs mit einer KI ihrer Wahl lösen können.

## Entscheidung
Alles liegt in GitHub: Code, Doku, Issues, CI, Hosting. Regeln stehen in AGENTS.md (werkzeugneutral; CLAUDE.md und Copilot-Anweisungen verweisen darauf). Jede Änderung läuft über PR mit CI und Doku-Wächter; Definition of Done ist in AGENTS.md und CONTRIBUTING.md festgelegt.

## Folgen
Niedrige Einstiegshürde, nachvollziehbare Qualität. Branch-Schutz und eine Lizenzentscheidung stehen noch aus (R-07, R-08).

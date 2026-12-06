# Onboarding für Beitragende (Menschen und KI)

Ziel: In 15 Minuten von „Einladung angenommen" zum ersten PR.

## Was du brauchst
| Was | Woher |
|---|---|
| GitHub-Konto | github.com |
| Zugriff auf `florianeqcollective/watt-fahrzeuge` | Einladung der Eigentümerin oder des Eigentümers (Schreibrechte als „Collaborator"); alternativ Fork + PR |
| Node.js 20 oder neuer | nodejs.org |
| Chrome oder Edge zum Ausprobieren | Bluetooth-Trainer nur dort |
| Eine KI deiner Wahl (optional) | beliebig; sie bekommt [AGENTS.md](../AGENTS.md) als Kontext |

## Schritte
1. Repo klonen: `git clone https://github.com/florianeqcollective/watt-fahrzeuge.git && cd watt-fahrzeuge`
2. `npm ci`, dann `npm run dev` und das Spiel im Browser ansehen (Demo-Knopf zeigt alles ohne Trainer).
3. Ein Issue aussuchen (Label `good first issue` oder von Hand zugewiesen) und kommentieren „übernehme ich".
4. Branch anlegen (`feat/…`, `fix/…`, `docs/…`).
5. Umsetzen, mit oder ohne KI. Der KI sagen: „Lies AGENTS.md und halte dich daran. Erfülle die Definition of Done."
6. `npm run check && npm run docs:check` müssen grün sein.
7. PR öffnen, Vorlage ausfüllen (Doku-Zeile nicht vergessen), auf CI und Review warten.

## Für die Eigentümerin oder den Eigentümer: einmalige Einstellungen
Diese Schritte gehen nur auf github.com mit Admin-Rechten:
1. **Personen einladen:** Repo → Settings → Collaborators → Add people (Rolle „Write").
2. **Pages aktivieren:** Settings → Pages → Source: „GitHub Actions".
3. **Branch-Schutz für `main`:** Settings → Branches → Add rule: Pull Request erforderlich, 1 Freigabe, Status-Check `check` erforderlich, Force-Push verbieten.
4. **Actions:** Settings → Actions → General → Workflow permissions: „Read repository contents"; erlaubte Actions: nur GitHub-eigene.
5. **Labels anlegen:** `good first issue`, `enhancement`, `bug`, `docs`.
6. **Lizenz entscheiden** (siehe Risiko R-08), bevor Externe mitarbeiten.
7. Optional: Dependabot-Alerts und Secret Scanning aktivieren (Settings → Code security).

## Wenn etwas hakt
- CI rot wegen Doku: `npm run docs:check` lokal ausführen, die Meldung nennt die Datei.
- Balance-Test rot: `npm run balance` zeigt die Siegerquoten; Fahrerwerte in `src/core/riders.js` anpassen und in ADR-0004 begründen.
- Frage zur Architektur: [docs/arc42](arc42/README.md), Entscheidungen: [docs/adr](adr/README.md).

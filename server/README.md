# Raum-Server (Mehrspieler-Durchstich)

Kleiner Cloudflare Worker mit einem Durable Object je Raum-Code. Er verbindet höchstens vier Fahrer per WebSocket, verwaltet Lobby (Fahrzeug, Farbe, bereit, Strecke) und verteilt Startsignal, Positionen und Zielzeiten. Er rechnet das Rennen nicht (ADR-0010).

- Logik ohne Cloudflare-Bezug: `src/room.js` (getestet in `tests/room.test.js`).
- Nachrichten und Grenzen: `src/protocol.js`, **Kopie** von `public/labor/party/net/protocol.js` (beide Dateien gleich halten; ein Test prüft das).
- Veröffentlichen: Vorlage `server/deploy-workflow.yml` einmal nach `.github/workflows/server.yml` kopieren (die KI-Anbindung darf dort nicht schreiben, das macht ein Gründer in GitHub: Datei anlegen). Der Workflow läuft bei Änderungen in `server/`. Dafür braucht das Repo die Geheimnisse `CLOUDFLARE_API_TOKEN` (Vorlage „Workers bearbeiten“) und `CLOUDFLARE_ACCOUNT_ID` unter Settings → Secrets and variables → Actions. **Nie ins Repo schreiben.**
- Danach die Adresse (`wss://watt-fahrzeuge-raeume.<konto>.workers.dev`) in `public/labor/party/net/protocol.js` als `SERVER_URL` eintragen (und die Kopie hier anpassen).
- Erlaubte Herkunft: Stage und lokale Testadressen (`ERLAUBT` in `src/worker.js`).
- Lokal ausprobieren: `npx wrangler dev` im Ordner `server/` (mit `?server=ws://localhost:8787` an der Spiel-Adresse; am 06.12.2026 mit zwei echten WebSocket-Clients erfolgreich geprüft).

Kosten: Der Gratis-Tarif von Cloudflare Workers reicht für die Testphase (laut Cloudflare mit Tageslimit); bei vielen Spielern wird der bezahlte Tarif nötig.

# Raum-Server (Mehrspieler-Durchstich)

Kleiner Cloudflare Worker mit einem Durable Object je Raum-Code. Er verbindet höchstens vier Fahrer per WebSocket, verwaltet Lobby (Fahrzeug, Farbe, bereit, Strecke) und verteilt Startsignal, Positionen und Zielzeiten. Er rechnet das Rennen nicht (ADR-0010).

- Logik ohne Cloudflare-Bezug: `src/room.js` (getestet in `tests/room.test.js`).
- Nachrichten und Grenzen: `src/protocol.js`, **Kopie** von `public/labor/party/net/protocol.js` (beide Dateien gleich halten; ein Test prüft das).
- Veröffentlichen: `npx wrangler@3 deploy` im Ordner `server/` mit den Umgebungsvariablen `CLOUDFLARE_API_TOKEN` (Vorlage „Edit Cloudflare Workers“) und `CLOUDFLARE_ACCOUNT_ID`; die Anbindung `ROOMS` und die Migration kommen aus `wrangler.toml` (das Dashboard kann keine Durable-Object-Klasse anlegen). Der Token liegt **nie im Repo**; er wird nur für den Lauf gesetzt und danach widerrufen. Läuft seit 06.12.2026, 19:50 unter `wss://watt-fahrzeuge-raeume.florian-41f.workers.dev` (Adresse steht als `SERVER_URL` in `protocol.js`, beide Kopien gleich halten). Die Vorlage `server/deploy-workflow.yml` für automatische Veröffentlichung per GitHub Actions ist unbenutzt und bleibt als Option.
- Erlaubte Herkunft: Stage und lokale Testadressen (`ERLAUBT` in `src/worker.js`).
- Lokal ausprobieren: `npx wrangler dev` im Ordner `server/` (mit `?server=ws://localhost:8787` an der Spiel-Adresse; am 06.12.2026 mit zwei echten WebSocket-Clients erfolgreich geprüft, ebenso gegen den veröffentlichten Server).

Kosten: Der Gratis-Tarif von Cloudflare Workers reicht für die Testphase (laut Cloudflare mit Tageslimit); bei vielen Spielern wird der bezahlte Tarif nötig.

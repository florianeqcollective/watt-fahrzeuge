# ADR-0010: Mehrspieler über einen Raum-Server (Cloudflare Workers und Durable Objects)

Status: angenommen als Durchstich (Claude-Vorschlag, von Flo am 2026-12-06, 19:06 freigegeben: „starten wir mal einfach … pass gerne alles so an, wie gedacht“) · Datum: 2026-12-06 · Entscheider: Gründer

## Kontext
Die Stage liegt auf GitHub Pages und ist statisch (ADR-0006). Echte Mitfahrer brauchen eine Stelle, über die sich die Browser finden und Daten austauschen. Browser können sich nicht ohne Vermittler verbinden. Flo will zuerst prüfen, ob das **prinzipiell** klappt, und danach nachschärfen. Testphase: höchstens **vier** Fahrer gleichzeitig (Flo, 19:06: „soviele Tester bekomm ich zusammen“; Ziel in FR-12 bleibt sechs).

## Entscheidung
- Ein kleiner **Raum-Server** auf Cloudflare Workers mit je einem Durable Object pro Raum-Code (vier Buchstaben). Verbindung per WebSocket. Der Gratis-Tarif genügt für die Testphase.
- **Durchstich-Prinzip:** Jeder Client rechnet sein eigenes Fahrzeug und meldet etwa 10 Mal pro Sekunde Strecke, Spur, Tempo und Runde. Die anderen zeigen die Meldungen an (mit Hochrechnung und weichem Nachziehen). Der Server rechnet kein Rennen und ist nicht „maßgebend“. Das ist angreifbar (Schummeln) und reicht für Freunde.
- **Nur echte Fahrer** online, keine Bots (Bots nutzen `Math.random` je Client und liefen auseinander).
- Der Server kennt **keine Wattwerte**, nur Name, Farbe, Fahrzeug, Bereit und die Positionsmeldungen.
- **Trennung:** Netz (`public/labor/party/net/`), Spiellogik (`race.js` mit „fernen Fahrern“) und Darstellung bleiben getrennt. Nachrichten und Grenzen stehen in `net/protocol.js` (Kopie für den Server in `server/src/`, ein Test hält beide gleich). Wird später die Eingabetechnik gewechselt (ANT+, Issue #8), bleiben Server und Protokoll bestehen.
- Der Online-Knopf erscheint nur, wenn eine Server-Adresse bekannt ist (`SERVER_URL` oder `?server=…`). Bis dahin ist die Funktion aus.
- Veröffentlichung per `wrangler deploy` mit kurzlebigem Token (nur für den Lauf, nie im Repo, danach widerrufen); automatische Veröffentlichung per GitHub Actions (Vorlage `server/deploy-workflow.yml`) bleibt Option. Adresse: `wss://watt-fahrzeuge-raeume.florian-41f.workers.dev` (06.12.2026, 19:50). Das Cloudflare-Dashboard kann keine Durable-Object-Klasse anlegen, deshalb der Weg über wrangler.

## Folgen
- Neue Betriebsstelle (Cloudflare-Konto). Das Gratis-Limit gilt pro Tag; bei vielen Spielern ist der bezahlte Tarif nötig.
- Datenschutz: Positionsdaten und Namen laufen über den Server der Entwickler. Für Gründer und Freunde als Tester mit Hinweis akzeptabel; **vor Tests mit Fremden** Datenschutzkonzept (R-10) und erneute Prüfung von ADR-0007.
- Offen für später: maßgebender Server (Anti-Schummeln), gleiche Zufallszahlen für alle, Wiederverbindung, Revanche im selben Raum, Sprachchat (WebRTC, Server nur zum Verbinden, FR-18), Raum-Code-Missbrauch, Anmeldung.
- Alternativen: Peer-to-Peer (WebRTC) ohne Server (weiterhin Vermittler nötig, NAT-Probleme), Firebase/Supabase Realtime (Fremddienst mit Konto, weniger Kontrolle), eigener Server (Betriebsaufwand).

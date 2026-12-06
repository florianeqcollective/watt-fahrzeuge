# Labor

Vorschauen und Versuche, die **nicht** Teil des Spiels sind und nicht gebaut werden. Hier probieren wir Look und Gefühl aus, bevor etwas in `src/` wandert.

## buggy.html
Gefederter Buggy mit beweglichem Fahrer (Idee I-04 der [Ideenkiste](../docs/req42/05-ideenkiste.md), Entscheidung [ADR-0009](../docs/adr/0009-browser-3d-bleibt.md)). Eigener Entwurf zur Orientierung am Stil, kein Nachbau.

- Einzelne HTML-Datei, lädt three.js r128 von einem CDN. Direkt im Browser öffnen oder über einen lokalen Server.
- Bedienung: Auto-Demo läuft sofort; Regler für Leistung, Kadenz, Federung (weich bis hart) und Fahrer-Ausschlag; Tasten ←/→ lenken, ↑/↓ Leistung, Leertaste Nitro, B bremsen, E schalten, C Kamera, N Tag/Nacht.
- Federung: vier Ecken mit Feder und Dämpfer, Nick- und Wankbewegung bei Beschleunigen, Bremsen und Kurven, Bodenwellen auf der Strecke.
- Fahrer: Oberkörper und Kopf reagieren träge auf Beschleunigung, Kurven und Stöße; Arme greifen das Lenkrad; bei Kadenz-Wechsel (Gangwechsel) greift die rechte Hand zum Schalthebel (Idee, nicht entschieden: I-04).
- Alles ist reine Optik und Gefühl. Die Fahrphysik aus `src/core` wird hier nicht benutzt; Leistung wird nur grob auf Tempo abgebildet.
- Nicht getestet: echte Grafikkarte und Bildrate (QR-03). Geprüft wurde nur der Lauf ohne Fehler im Headless-Browser.

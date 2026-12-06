# Labor

Vorschauen und Versuche, die **nicht** Teil des Spiels sind. Hier probieren wir Look und Gefühl aus, bevor etwas in `src/` wandert.

## Demo: sechs Fahrzeuge, Belohnungen, Rundkurs
Datei: [`public/labor/buggy.html`](../public/labor/buggy.html). Sie liegt in `public/`, damit der Build sie unverändert mit auf die Pages-Seite legt: <https://florianeqcollective.github.io/watt-fahrzeuge/labor/buggy.html>. Das Spiel selbst (0.3.0) bleibt unter <https://florianeqcollective.github.io/watt-fahrzeuge/>.

Bezug: Idee I-04 und I-06 der [Ideenkiste](../docs/req42/05-ideenkiste.md), Entscheidung [ADR-0009](../docs/adr/0009-browser-3d-bleibt.md). Eigener Entwurf zur Orientierung am Stil, kein Nachbau.

- Einzelne HTML-Datei, lädt three.js r128 von einem CDN. Direkt im Browser öffnen.
- **Sechs Fahrzeuge** (Taste 1 bis 6) mit deutlich verschiedenem Aussehen und unterschiedlichen Werten (Tempo, Beschleunigung, Lenkung, Gewicht) und je einem kleinen Talent: Koloss (Schwergewicht), Blitz (Startrakete), Wattbuggy (ausgeglichen), Gleiter (schwebend), Gipfelstürmer (Kletterer), Pfeil (windschnittig). Die Werte sind eine erste Schätzung, nicht ausbalanciert.
- **Belohnungen** (Idee I-06, nicht entschieden), alle relativ zur FTP: Sprint (4 s über 120 % FTP, beim Blitz 3 s) schaltet Nitro frei; 30 s in Zone 4 schalten ein Schild frei; 20 s Kadenz zwischen 85 und 95 schalten Windschatten frei. Jede Belohnung hat eine Pause, Punkte werden gezählt.
- **Rundkurs** mit Start/Ziel, Rundenzeit und Bestzeit je Fahrzeug, Bodenwellen, fest stehenden Gebäuden und Laternen (nichts erscheint oder verschwindet). Ein Autopilot fährt den Kurs, mit ←/→ wechselt man die Spur.
- Auto-Demo läuft sofort und spielt Sprint, Zone 4 und Kadenzband durch. Regler für Leistung, Kadenz, FTP, Federung und Fahrer-Ausschlag; Tasten ↑/↓ Leistung, Leertaste Nitro, B bremsen, E schalten, C Kamera, N Tag/Nacht.
- Federung mit vier Ecken, Fahrer mit bewegtem Oberkörper und Kopf, Arme am Lenkrad, Schalthebel bei Kadenzwechsel.
- Alles ist Optik und Gefühl. Die Fahrphysik aus `src/core` wird nicht benutzt; Leistung wird nur grob auf Tempo abgebildet.
- Nicht getestet: echte Grafikkarte und Bildrate (QR-03). Geprüft wurde nur der Lauf ohne Fehler im Headless-Browser, mit Rundenzählung und Auslösen des Nitro.

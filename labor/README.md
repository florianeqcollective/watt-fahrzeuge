# Labor

Vorschauen und Versuche, die **nicht** Teil des Spiels sind. Hier probieren wir Look und Gefühl aus, bevor etwas in `src/` wandert. ESLint ignoriert `public/labor/`.

## Smarttrainer-Party-Prototyp
Ordner: [`public/labor/party/`](../public/labor/party/). Live: <https://florianeqcollective.github.io/watt-fahrzeuge/labor/party/>

Wunsch von Flo, 06.12.2026, 14:48. Der komplette Ablauf in einem Prototyp, ohne Build (ES-Module, three.js r128 von einem CDN):

1. **Startseite** mit Menü, **Konfiguration** (Name, FTP, Renndauer 5/7/10 Minuten, Bots, Tageszeit, Grafik, Freundesliste, Schildgröße, Federung).
2. **Verbinden** über Raum-Code, Code eingeben oder Freundesliste, Bots hinzufügen. **Nur simuliert**, es gibt keinen Server; die Mitspieler verhalten sich wie echte.
3. **Streckenwahl** mit Abstimmung (Mehrheit, bei Gleichstand zählt der Gastgeber): Neon-Stadt und Märchenwald.
4. **Fahrzeugwahl** mit Drehteller, sechs Fahrzeuge mit eigenen Werten und Talent, Farbe wählbar, alle melden sich bereit.
5. **Gemeinsamer Start**, Countdown, Rundenzähler, 5 bis 10 Minuten. Überholen geschieht von selbst (Vorbeifahren mit Spurwechsel), Windschatten gibt mehr Tempo bei gleicher Leistung.
6. **Aufgaben** (Sprint, Zone-4-Intervall, Kadenzband) hängen vom Rang ab: Wer hinten liegt, bekommt alle Aufgaben und starke Belohnungen; wer vorn liegt, nur Kadenz und nur schwache Belohnung.
7. **HUD** als hängende Schilder, die bei Beschleunigung, Kurven und Bodenwellen schwingen und sich um die Achse drehen: Minikarte mit Punkten, Rangliste mit Zeitabständen, Aufgabenschild, Leistungsanzeige, Rennmeldungen. Power-ups der anderen erscheinen in der Rangliste und über den Fahrzeugen.
8. **Ergebnis** mit Punkten und Gesamtstand der Sitzung.

### Realistisches Kadenz-Kraft-Modell (für simulierte Fahrer und spätere Bots)
`bots.js`: Leistung folgt einem Zielwert (Anteil der FTP) mit Trägheit und Rauschen; Kadenz ergibt sich aus Geschwindigkeit und gewähltem Gang (13 Gänge), Wunschkadenz steigt mit der Leistung; Schalten kostet kurz Leistung; Drehmoment = Leistung / Winkelgeschwindigkeit, Kraft am Pedal bei 17,5 cm Kurbel; W'-Haushalt (über FTP leert, darunter füllt sich langsam). Der gleiche Code treibt Bots und den Auto-Fahrer des Spielers; später kann hier ein echtes Trainer-Signal eingehängt werden.

### Steuerung
Pfeil hoch/runter oder W/S Leistung, Leertaste Sprint, A Auto-Fahrer, 1/2/3 Aufgabe wählen, P Pause; Knöpfe für Tempo ×1/×2/×4 zum Zuschauen. Testzugriff im Browser: `window.__party` (`quick(strecke, bots)`, `step(n)`).

### Nicht getestet / offen
- Echter Trainer (Bluetooth/FTMS), Bildrate auf echter Grafikkarte (QR-03), Mehrspieler über Netzwerk.
- Bots erfüllen Aufgaben fast fehlerfrei; Fahrzeugwerte sind nur grob abgestimmt (die Stauchung 0,45/0,6/0,6 ist ein Vorschlag von Claude).
- Rangabhängige Aufgaben und Fahrzeugwerte widersprechen dem Fair-Modus (ADR-0003, FR-04); Entscheidung offen.
- Geprüft nur im Headless-Browser: Menüablauf, Rennen auf beiden Strecken, keine Konsolenfehler.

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

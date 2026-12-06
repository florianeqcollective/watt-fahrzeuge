# Labor

Versuche, die **nicht** Teil des Spiels in `src/` sind. Hier probieren wir Look und Gefühl aus, bevor etwas in `src/` wandert. ESLint ignoriert `public/labor/`.

## Die Stage: Smarttrainer-Party-Prototyp
Ordner: [`public/labor/party/`](../public/labor/party/). **Das ist die einzige veröffentlichte Seite, die Stage: <https://florianeqcollective.github.io/watt-fahrzeuge/>** (Beschluss Flo, 06.12.2026, 16:50: alles dort, der Rest wird nicht mehr veröffentlicht). `public/index.html` lädt den Prototyp aus `labor/party/`; die Adresse `/labor/party/` liefert dieselben Dateien, ist aber nicht die Stage. Das ältere Spiel 0.3.0 (`spiel.html`, Code in `src/`) wird weiter gebaut und getestet, aber nicht mehr veröffentlicht (Plugin in `vite.config.js`); die alte Demo `buggy.html` ist entfallen.

Wunsch von Flo, 06.12.2026, 14:48. Der komplette Ablauf in einem Prototyp, ohne Build (ES-Module, three.js r128 von einem CDN):

1. **Startseite** mit Menü, **Konfiguration** (Name, FTP, Renndauer 5/7/10 Minuten, Bots, Tageszeit, Grafik, Freundesliste, Schildgröße, Federung).
2. **Verbinden** über Raum-Code, Code eingeben oder Freundesliste, Bots hinzufügen. **Nur simuliert**, es gibt keinen Server; die Mitspieler verhalten sich wie echte.
3. **Streckenwahl** mit Abstimmung (Mehrheit, bei Gleichstand zählt der Gastgeber): Neon-Stadt und Märchenwald. Beide Strecken sind rund 3,1 bis 3,2 km lang (Runde ca. 132 s, Beschluss Flo, 06.12.2026, 16:37), haben ein Höhenprofil (Stadt bis 6 %, Wald bis 10 % Steigung; Werte sind Vorschläge von Claude) und wechselnde Zonen (Hochhausviertel, Lichtungen). Bergauf fährt man langsamer, bergab schneller; die Minikarte zeigt ein Höhenprofil.
4. **Fahrzeugwahl** mit Drehteller, sechs Fahrzeuge mit eigenen Werten und Talent, Farbe wählbar, alle melden sich bereit.
5. **Gemeinsamer Start**, Countdown, Rundenzähler, 5 bis 10 Minuten (nur noch wenige Runden). Überholen geschieht von selbst (Vorbeifahren mit Spurwechsel), Windschatten gibt mehr Tempo bei gleicher Leistung.
6. **Aufgaben** (Sprint, Zone-4-Intervall, Kadenzband) hängen vom Rang ab: Wer hinten liegt, bekommt alle Aufgaben und starke Belohnungen; wer vorn liegt, nur Kadenz und nur schwache Belohnung.
7. **HUD** als hängende Schilder, die bei Beschleunigung, Kurven und Bodenwellen schwingen und sich um die Achse drehen: Minikarte mit Punkten, Rangliste mit Zeitabständen, Aufgabenschild, Leistungsanzeige, Rennmeldungen. Power-ups der anderen erscheinen in der Rangliste und über den Fahrzeugen.
8. **Ergebnis** mit Punkten und Gesamtstand der Sitzung.
9. **Trainer koppeln** (Bluetooth, Wunsch Flo, 06.12.2026, 16:23): Knopf auf der Startseite, eigener Bildschirm mit Live-Anzeige von Leistung, Kadenz und Paketen. Web Bluetooth mit FTMS (Indoor Bike Data), ersatzweise Cycling Power; ein zweiter Knopf „Alternativ: Cycling Power“ nimmt Cycling Power zuerst, ein dritter „Test: FTMS mit Steuerung“ meldet sich wie Zwift am Control Point an und senkt den Widerstand (Zielwiderstand 0, Gefälle -3 %), damit man den Trainer per Hand drehen kann (Wunsch Flo, 06.12.2026, 17:24). Bei Verbindungsabbruch versucht die Seite bis zu sechsmal neu zu verbinden. Ein **Verbindungs-Log** mit Zeitstempeln und der Knopf „Log kopieren“ helfen bei der Fehlersuche. Läuft nur in Chrome, Edge, Opera (Windows, macOS, Linux, Android); Firefox und Safari/iOS haben kein Web Bluetooth. Mit Trainer fährt das Fahrzeug mit der echten Leistung (relativ zur FTP), Tempo ×1, Aufgaben wählt man selbst.

### Realistisches Kadenz-Kraft-Modell (für simulierte Fahrer und spätere Bots)
`bots.js`: Leistung folgt einem Zielwert (Anteil der FTP) mit Trägheit und Rauschen; Kadenz ergibt sich aus Geschwindigkeit und gewähltem Gang (13 Gänge), Wunschkadenz steigt mit der Leistung; Schalten kostet kurz Leistung; Drehmoment = Leistung / Winkelgeschwindigkeit, Kraft am Pedal bei 17,5 cm Kurbel; W'-Haushalt (über FTP leert, darunter füllt sich langsam). Der gleiche Code treibt Bots und den Auto-Fahrer des Spielers; mit gekoppeltem Trainer kommen Leistung und Kadenz vom Gerät (`ctx.real`).

### Steuerung
Pfeil hoch/runter oder W/S Leistung, Leertaste Sprint, A Auto-Fahrer, 1/2/3 Aufgabe wählen, P Pause; Knöpfe für Tempo ×1/×2/×4 zum Zuschauen. Testzugriff im Browser: `window.__party` (`quick(strecke, bots)`, `step(n)`).

### Nicht getestet / offen
- **Trainer-Verbindung (Stand 06.12.2026, 17:43), Wahoo Kickr Core, Chrome 158:** Am **Windows-Festrechner** trennt die Verbindung alle 3 bis 24 s (Chrome und Edge, FTMS und Cycling Power, auch in `chrome://bluetooth-internals` ohne unseren Code; Garmin-Uhr getrennt, Zwift/MyWhoosh beendet). **Zwift und MyWhoosh laufen auf demselben Rechner einwandfrei** (Flo). Am **MacBook** läuft dieselbe Seite stabil (67 Pakete in 75 s ohne Trennung, Leistung und Kadenz kommen an). Damit sind Kickr und unser Code unwahrscheinlich als Ursache; offen ist, warum nur Chrome/Edge am Festrechner abbrechen. Hypothesen von Claude, ungeprüft: Zwift/MyWhoosh nutzen dort ANT+ oder eine eigene Bluetooth-Anbindung; der Windows-Web-Bluetooth-Weg verhält sich mit diesem Adapter/Treiber anders; Kopplungszustand des Kickr in Windows. Offene Tests: Kickr in den Windows-Bluetooth-Einstellungen entfernen bzw. dort koppeln, WLAN aus, Treiber-Update, anderer USB-Bluetooth-Adapter, Android. Der Test „FTMS mit Steuerung“ funktioniert: Anmeldung, Zielwiderstand und Gefälle werden bestätigt, der Widerstand sinkt (Flo, 17:34). Siehe Issue #7. Noch offen: Bildrate auf echter Grafikkarte (QR-03), Mehrspieler über Netzwerk, Fahren im Rennen mit echtem Trainer (bisher nur die Kopplung getestet).
- Bots erfüllen Aufgaben fast fehlerfrei; Fahrzeugwerte sind nur grob abgestimmt (die Stauchung 0,45/0,6/0,6 ist ein Vorschlag von Claude).
- Rangabhängige Aufgaben und Fahrzeugwerte widersprechen dem Fair-Modus (ADR-0003, FR-04); Entscheidung offen.
- Geprüft nur im Headless-Browser: Menüablauf, Rennen auf beiden Strecken, keine Konsolenfehler.

Bezug: Idee I-04 und I-06 der [Ideenkiste](../docs/req42/05-ideenkiste.md), Entscheidung [ADR-0009](../docs/adr/0009-browser-3d-bleibt.md). Eigener Entwurf zur Orientierung am Stil, kein Nachbau.

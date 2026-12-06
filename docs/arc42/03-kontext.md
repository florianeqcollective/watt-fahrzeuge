# 3 Kontextabgrenzung

Fachlicher und technischer Kontext sind in [req42/02-scope-kontext.md](../req42/02-scope-kontext.md) als Diagramm dargestellt.

| Nachbar | Schnittstelle | Daten |
|---|---|---|
| Smarttrainer | Web Bluetooth: FTMS Indoor Bike Data (0x2AD2) oder Cycling Power Measurement (0x2A63) | Leistung (W), Kadenz (rpm) |
| Fahrerin / Fahrer | Tastatur, Maus, Anzeige | Eingaben, Darstellung |
| GitHub Pages | HTTPS, statische Dateien | Spiel-Code |
| Raum-Server (Durchstich, ADR-0010) | WebSocket | Positionen, Bereit, Start, Ziel; keine Wattwerte |

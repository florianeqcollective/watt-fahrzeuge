# Fünf Raumfahrzeuge für das bestehende Spiel (Entwurf 3: Rennmaschinen mit Charakter)

Fertige Modelle im selben Format wie `party/models/raumrenner.glb` usw. Ansehen: `labor/raumfahrzeuge-neu/` (einzeln: `?i=0` bis `?i=4`, Drehung `&a=1.15`).
Sie stehen in der Fahrzeugwahl des Spiels.

| Datei | Name | Idee | Fahrwerte und Kennlinie wie | Größe |
|---|---|---|---|---|
| `viper.glb` | Viper | flacher Hot-Rod mit offenem Chrom-Motor, Krümmern und Seitenrohren | pfeil | 581 kB |
| `hornisse.glb` | Hornisse | Insektenjäger mit Facettenaugen, gestreiftem Hinterleib und gepfeilten Flügeln | blitz | 508 kB |
| `diskus.glb` | Diskus | Rennscheibe mit Turbinenring, Lichtbalken und Seitenfinnen | gleiter | 402 kB |
| `brecher.glb` | Brecher | schwerer Truck mit Rammbügel, Dachscheinwerfern und vier Auspufftürmen | koloss | 501 kB |
| `komet.glb` | Komet | Schwebe-Motorrad mit großer Turbine, der Fahrer liegt nach vorn | wattbuggy | 326 kB |

## Aufbau der Modelle

- Nase zeigt nach +z, Boden bei y = 0, Maße in denselben Einheiten wie die vorhandenen Raumfahrzeuge (das Spiel skaliert mit 1,35).
- Materialnamen: `akzent` (bekommt im Spiel die Spielerfarbe), `weiss`, `dunkel`, `grau`, `gummi`, `metall`, `chrom`, `licht_*` (leuchten), `pilot_*`.
- Der Fahrer ist ein eigener Knoten `Pilot` (neigt sich im Spiel in Kurven mit). Keine Flammen: die setzt das Spiel selbst.

## Einbau

Seit Stage 0.42.0 eingebaut: Die fünf `.glb` liegen in `public/labor/party/models/`, die Einträge stehen in `party/vehicles.js` (Liste `VEH`), die Kennlinien in `party/engine.js`, der Zustand in `party/feinheiten.js`.

Die Zahlen für Flammen, Kennzeichen und Rücklichter sind aus den Modellen berechnet und in einem Testrennen (Viper, Neon-Stadt, Auto-Fahrer) angesehen; die anderen vier nur in der Fahrzeugwahl.
Quelle der Formen: `funships.js` in diesem Ordner, erzeugt mit `export.html` (braucht zum Speichern einen kleinen lokalen Annahme-Dienst auf Port 5199, nicht im Repo).

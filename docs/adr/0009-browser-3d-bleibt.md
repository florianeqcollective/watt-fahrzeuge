# ADR-0009: Bei Browser-3D (three.js) bleiben, Unity zurückgestellt

Status: angenommen (Flo, 06.12.2026, 14:05: „dann starten wir mit der WebGL"; 14:18 nach Ansicht der Vorschau: „das sieht ja richtig gut aus, bleiben wir dabei"). Ändert [ADR-0001](0001-browser-vite-three.md) nicht, sondern bestätigt es nach Prüfung einer Alternative.

## Kontext
Am 06.12.2026, 14:00 fragte Flo, ob Browser-3D reicht oder ob Unity besser wäre. Anlass war der Stil aus [I-04](../req42/05-ideenkiste.md): weich gefederter Buggy, Fahrer, der sich passend zur Fahrsituation bewegt. Der Beitrag, an dem sich der Stil orientiert, ist laut Standbild mit Unity entstanden.

Einordnung (Claude): Der Look entsteht vor allem aus Kunst und Bewegung, nicht aus der Engine. Das Spiel läuft heute als Link ohne Installation, mit Web Bluetooth zum Trainer; der Sprachchat soll ebenfalls im Browser laufen. Der heutige Prozess (Text-Code, Tests, CI, Doku im Repo, ADR-0007) hängt an textbasiertem Code.

## Entscheidung
Wir bleiben bei Browser-3D mit three.js (ADR-0001). Die Optik wird über Kunst und Bewegung verbessert. Als Prüfstein dient die Vorschau [`labor/`](../../labor/README.md): Fahrzeuge mit Federung und beweglichem Fahrer, im Browser, mit eigenem Entwurf. Flo hat sie am 06.12.2026, 14:18 angesehen und für gut befunden.

## Folgen
- Positiv: Link ohne Installation, Web Bluetooth und Sprachchat im Browser möglich, Prozess und Tests bleiben unverändert.
- Negativ: Mehr Handarbeit für Animation und Effekte als in einem Editor. three.js r128 ist alt (ADR-0001); ein Update wäre eine eigene Entscheidung. Fahrzeugmodelle und Fahrerfigur müssen weiterhin entstehen (offen, wer).
- Die Entscheidung wird neu bewertet, wenn der Look nach der Vorschau nicht ausreicht oder die Darstellung die Grenze aus QR-03 (30 Bilder pro Sekunde auf einem Mittelklasse-Laptop) nicht hält.
- Nicht gewählt: Unity mit Web-Export, Unity als Desktop-App, andere Engines (nicht geprüft). Die Lizenzbedingungen von Unity wurden nicht geprüft.

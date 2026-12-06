# ADR-0009: Bei Browser-3D (three.js) bleiben, Unity zurückgestellt

Status: angenommen (Flo, 06.12.2026, 14:05: „dann starten wir mit der WebGL“; 14:18 nach Ansicht der Vorschau: „das sieht ja richtig gut aus, bleiben wir dabei“). Ändert [ADR-0001](0001-browser-vite-three.md) nicht, sondern bestätigt es nach Prüfung einer Alternative. **Ab 06.12.2026, 17:51 gilt die Entscheidung nur für den Prototyp, siehe Ergänzung unten.**

## Kontext
Am 06.12.2026, 14:00 fragte Flo, ob Browser-3D reicht oder ob Unity besser wäre. Anlass war der Stil aus [I-04](../req42/05-ideenkiste.md): weich gefederter Buggy, Fahrer, der sich passend zur Fahrsituation bewegt. Der Beitrag, an dem sich der Stil orientiert, ist laut Standbild mit Unity entstanden.

Einordnung (Claude): Der Look entsteht vor allem aus Kunst und Bewegung, nicht aus der Engine. Das Spiel läuft heute als Link ohne Installation, mit Web Bluetooth zum Trainer; der Sprachchat soll ebenfalls im Browser laufen. Der heutige Prozess (Text-Code, Tests, CI, Doku im Repo, ADR-0007) hängt an textbasiertem Code.

## Entscheidung
Wir bleiben bei Browser-3D mit three.js (ADR-0001). Die Optik wird über Kunst und Bewegung verbessert. Als Prüfstein dient die Vorschau [`labor/`](../../labor/README.md): Fahrzeuge mit Federung und beweglichem Fahrer, im Browser, mit eigenem Entwurf. Flo hat sie am 06.12.2026, 14:18 angesehen und für gut befunden.

## Ergänzung (Flo, 06.12.2026, 17:51)
Anlass: Der echte Trainertest zeigte, dass Web Bluetooth auf einem Windows-Rechner abbrach ([Issue #7](https://github.com/florianeqcollective/watt-fahrzeuge/issues/7)); Flos Zwift und MyWhoosh laufen dort per ANT+. Flo: „langfristig sehe ich aber durchaus, dass wir ANT+ aus anderen Gründen anbieten müssen. das wird nach unserem Prototypen also SICHER dazu führen, auf eine andere Technologie umzusteigen“.

Folge: Der Browser mit Web Bluetooth bleibt die Technik für den **Prototyp** (technischer Durchstich über das MacBook, Entscheidung 17:50). **Nach dem Prototyp wird auf eine andere Technologie umgestiegen**, die ANT+ anbieten kann (Browser ohne Zusatz-App kann das praktisch nicht). **Welche Technologie, ist nicht entschieden.** Denkbar (Einordnung Claude, ungeprüft): Desktop-App mit Web-Technik (z. B. Electron), Unity als Desktop-App, native App. Der Vorteil „Link ohne Installation“ aus den Folgen unten fällt dann weg; die Abwägung Browser gegen Desktop-App (inklusive Steam, ANT+-USB-Stick, Sprachchat) wird neu geöffnet. Bis dahin entsteht kein Code, der den Umstieg erschwert: Spiellogik und Darstellung bleiben getrennt von der Trainer-Anbindung (`input/`).

## Folgen
- Positiv: Link ohne Installation, Web Bluetooth und Sprachchat im Browser möglich, Prozess und Tests bleiben unverändert.
- Negativ: Mehr Handarbeit für Animation und Effekte als in einem Editor. three.js r128 ist alt (ADR-0001); ein Update wäre eine eigene Entscheidung. Fahrzeugmodelle und Fahrerfigur müssen weiterhin entstehen (offen, wer). Web Bluetooth ist auf Windows vom Bluetooth-Adapter abhängig (Issue #7) und kann kein ANT+.
- Die Entscheidung wird neu bewertet, wenn der Look nach der Vorschau nicht ausreicht oder die Darstellung die Grenze aus QR-03 (30 Bilder pro Sekunde auf einem Mittelklasse-Laptop) nicht hält; **sie wird nach dem Prototyp wegen ANT+ ohnehin neu bewertet** (siehe Ergänzung).
- Nicht gewählt: Unity mit Web-Export, Unity als Desktop-App, andere Engines (nicht geprüft). Die Lizenzbedingungen von Unity wurden nicht geprüft.

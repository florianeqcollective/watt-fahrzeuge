# Ideenkiste

Hier landen Ideen, **bevor** sie zu Anforderungen werden. Nichts hier ist entschieden. Wird eine Idee übernommen, bekommt sie eine ID im [Backlog](03-backlog.md) und verschwindet hier (oder wird als verworfen markiert).

## I-01 Party-Modus (Mario-Kart-Logik) und Race-Modus
Quelle: Flo, 06.12.2026.

**Idee:** Zwei Spielmodi.
- **Party-Modus:** Der Letzte bekommt bessere Gimmicks (stärkere Boosts, mehr Windschatten) und Gegenstände gegen die Führenden (Schildkrötenpanzer-Prinzip, Waffen, die andere bremsen). Wer hinten liegt, kann schnell aufholen. Spaß vor Fairness.
- **Race-Modus:** Wer wirklich schneller ist, gewinnt. Keine Aufholhilfen, keine Waffen.

**Einordnung (Vorschlag, nicht entschieden):**
- Der heutige Fair-Modus (ADR-0002) bleibt die Grundlage beider Modi: Leistung relativ zur FTP, damit jede und jeder gewinnen *kann*. Er ist näher am Race-Modus, die Bonus-Tore sind dort Skill-Elemente.
- Der Party-Modus würde zusätzlich eine Aufholmechanik („Gummiband") und Gegenstände einführen. Das ist ein eigener Regelsatz im Spielkern (`src/core`) und braucht eigene Balance-Tests (z. B. Abstand Erster/Letzter, Gewinnchance je Platz).
- Zielkonflikt: Gummiband verwässert, dass Training zählt. Deshalb getrennte Modi, klar benannt.
- Abgrenzung (Einordnung Claude, 06.12.2026, 13:47): Flo nennt das Gesamterlebnis ebenfalls „Party" (gemeinsame Sitzung mit Sprachchat, FR-18 und FR-19). Das ist etwas anderes als der Party-Modus hier (Regelsatz mit Aufholhilfen). Ob beides zusammengehört, ist offen.

**Offene Fragen:**
- Wie stark darf der Letzte aufholen (Zeitabstand, den er maximal aufholen kann)?
- Gegenstände: Wie kommt man an sie (Bonus-Tore, Zufallsboxen, Wattziel)? Wie wirken sie (Gegner bremsen, Nitro, Schild)?
- Wirken Gegenstände auf echte Beine (Trainer-Widerstand, später FR-17) oder nur im Spiel?
- Rangliste und Bestzeiten: getrennt je Modus?
- Ab wann relevant: erst bei Mehrspieler (FR-12) oder schon gegen Testfahrer?

## I-02 Abstimmung über die nächste Challenge
Quelle: Flo, 06.12.2026, 13:47 („vielleicht durch Abstimmung im Menü").

**Idee:** In der gemeinsamen Sitzung (FR-19) wählen die Teilnehmenden die nächste Challenge durch Abstimmung im Menü. Ob es eine Abstimmung, eine feste Reihenfolge oder eine Zufallswahl gibt, ist nicht entschieden.

## I-03 Offene Fragen zur Party-Sitzung (von Claude gesammelt)
Diese Fragen ergeben sich aus FR-18 bis FR-21 und müssen vor der Umsetzung geklärt werden. Sie sind keine Entscheidungen.
- **Gruppengröße:** Entschieden ist höchstens 6 Personen pro Sitzung, die Gastgeberin oder der Gastgeber zählt mit (Flo, 13:54 und 14:00, siehe FR-12 und FR-19). Offen: Kann man mitten in der Sitzung dazustoßen?
- **Sprachchat, Technik:** Direkte Verbindung zwischen den Teilnehmenden oder ein Dienst dazwischen? Welche Kosten, welche Last auf dem Server?
- **Sprachchat, Datenschutz und Umgang:** Stimme ist ein personenbezogenes Datum. Wer darf mithören, wird etwas aufgezeichnet, wie lässt sich jemand stummschalten oder entfernen? Siehe R-11.
- **Unterschiedliche Stärke:** Wie werden Punkte vergeben, damit schwache und starke Fahrende gleich viel Spaß haben (Fair-Modus, ADR-0002)?
- **Ausstieg und Einstieg:** Was passiert mit den Punkten, wenn jemand nach einer Challenge aufhört oder später dazukommt?
- **Gesamtbelastung:** Wie viele Challenges hintereinander sind vertretbar, und wie sorgt der Kern dafür, dass die Endlosfolge nicht überlastet (ADR-0008)?
- **Tutorial:** Pflicht beim ersten Start, jederzeit wiederholbar?
- **Trainer der Freunde:** Alle Freunde haben laut Flo (14:00) einen Wahoo Kickr. Offen: welche Baureihen, und ob jede davon FTMS per Bluetooth anbietet.

## I-04 Stilreferenz, Fahrer schaltet sichtbar mit, weiche Federung
Quelle: Flo, 06.12.2026, 13:50, 13:58 und 13:59. Flo verweist auf einen Reddit-Beitrag eines Dritten (https://www.reddit.com/r/ClaudeAI/s/UKSbfZKZbY). Die Seite ist für Claude gesperrt; Flo hat deshalb um 13:58 drei Standbilder aus dem Video geschickt. Was hier steht, beschreibt nur die Stilmerkmale in eigenen Worten. Es ist eine Orientierung, **keine Vorlage zum Nachbauen**.

**Richtung (Flo):** Der Stil der Fahrzeuge und ihr Verhalten in dem Beitrag gefällt ihm sehr. Das Spiel orientiert sich nur daran und baut es **nicht nach**: eigene Fahrzeuge, eigene Gestaltung.

**Stilmerkmale aus den Standbildern (Beobachtung Claude, zur Orientierung):**
- Gezeichnete, leicht comichafte 3D-Optik mit dunklen Konturen statt Fotorealismus; das passt zur Cyberpunk-Comic-Richtung des Spiels.
- Offenes, zusammengebasteltes Gefährt mit dicken Reifen und sichtbar gefederten Rädern, die Fahrerfigur sitzt sichtbar im Fahrzeug.
- Boost mit Flammen am Heck, Lichtstreifen an der Seite und leuchtenden Partikeln; eine kleine Anzeige oben links mit Geschwindigkeit und Boost-Hinweis.
- Große, einfache Fläche als Bühne, Tag und Nacht mit Laternen und Sternenhimmel. Die Kamera hängt dicht hinter oder neben dem Fahrzeug, das Fahrzeug steht im Mittelpunkt (nicht die Strecke).
- Nicht übernehmen: die konkrete Fahrzeugform, Figur, Farben, Anbauteile und alles, was als Marke oder Name des Dritten zu sehen ist.

**Beobachtung aus dem Video (Flo, 13:59):** Der Buggy ist weich gefedert, und der Fahrer bewegt sich sehr natürlich passend zur jeweiligen Fahrsituation. Das Bewegungsverhalten ist es, was Flo am meisten gefällt. Claude hat das Video nicht gesehen, das ist Flos Beschreibung.

**Ideen (Flo, noch nicht entschieden):**
- Beim Schalten schaltet auch der Fahrer im Fahrzeug sichtbar mit („witzig").
- Eine weiche Federung lässt die Fahrzeuge schön anzusehen wirken und macht das Verhalten zu etwas komplett anderem als ein Fahrrad. Das stützt QR-08 (eigenständiger Spielcharakter).
- Der Fahrer reagiert sichtbar auf die Fahrsituation (Beschleunigen, Bremsen, Kurven, Anstiege, Boost) statt starr zu sitzen.

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Betrifft Darstellung und Gefühl (`src/render/vehicles.js`), nicht die Spielregeln. Die Fahrphysik in `src/core` bleibt davon unberührt; Federung und Fahrerbewegung wären reine Optik.
- Fahrer und Federung bräuchten Signale vom Spielkern (Beschleunigung, Steigung, Boost, Schalten). Welche davon heute schon vorliegen, ist zu prüfen. Heute kennt das Spiel nur Leistung und Kadenz, keine Gangwahl. Was „Schalten" im Spiel ist (zum Beispiel ein Wechsel der Kadenz oder ein Wechsel zwischen Bonus-Tor-Arten), müsste zuerst geklärt werden.
- Das Boost-Gefühl (Flammen, Lichtstreifen) passt zu den Bonus-Toren (Sprint = Nitro), ist aber reine Optik.
- Wichtig: kein Nachbau von Figuren, Fahrzeugen oder Gestaltung des Beitrags. Eigene Entwürfe.

**Offene Fragen:**
- Was bedeutet Schalten im Spiel: echte Gangwahl, Kadenzwechsel, Sprint?
- Wie sieht der Fahrer aus, ohne wie ein Radfahrer zu wirken (QR-08)?
- Welche Fahrzeuge bekommen eine Federung, alle vier?
- Wie aufwändig darf die Fahrerbewegung sein, ohne QR-03 (30 Bilder pro Sekunde auf einem Mittelklasse-Laptop) zu gefährden?

## I-05 Engine: bei Browser-3D (three.js) bleiben oder Unity?
Quelle: Flo, 06.12.2026, 14:00 („brauchen wir vielleicht doch was Besseres als WebGL? doch eher Unity?"). **Nicht entschieden.** Fiele die Entscheidung für einen Wechsel, wäre sie ein ADR (ändert ADR-0001).

**Anlass:** Der Stil aus I-04 gefällt Flo. Laut dem Text in einem Standbild ist der Beitrag mit Unity entstanden.

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Den Look dort tragen vor allem Kunst und Bewegung: gezeichnete Fahrzeugmodelle, eine bewegte Fahrerfigur, Federung, Licht und Effekte. Das sind Inhalte, keine Eigenschaft der Engine. Browser-3D kann das im Kern auch (Modelle mit Skelett, Federn per Berechnung, Partikel, Nachbearbeitung der Bilder), mit mehr Handarbeit im Code.
- Gegen Unity spricht für dieses Projekt: Das Spiel läuft heute als Link ohne Installation (Freunde klicken und fahren), mit Web Bluetooth für den Kickr; das gleiche wollen wir für den Sprachchat. Ein Unity-Web-Export ist größer und lädt langsamer und bräuchte für Bluetooth und Sprache jeweils eine Brücke zu JavaScript; eine Unity-Desktop-App bräuchte Installation und ein Bluetooth-Plugin. Der heutige Prozess (Text-Code, Tests und CI, Doku im Repo, Claude als Bedienoberfläche, ADR-0007) hängt an textbasiertem Code; Unity arbeitet viel im Editor und mit Szenendateien. Lizenzbedingungen von Unity wären zu prüfen (nicht geprüft).
- Für Unity spricht: Editor mit Animation, Federung und Effekten zum Ausprobieren, viele fertige Bausteine, gutes Gefühl für Fahrverhalten schnell testbar.
- Der eingesetzte three.js ist mit Version 0.128.0 alt (ADR-0001, fest gepinnt). Ein Update würde Effekte erleichtern und wäre eine eigene, kleine Entscheidung.

**Optionen:**
- A: bei Browser-3D bleiben, Optik über Kunst und Bewegung verbessern.
- B: Unity mit Web-Export.
- C: Unity als Desktop-App.
- D: andere Engine (z. B. Godot, PlayCanvas, Babylon.js); nicht geprüft.

**Vorschlag zum Vorgehen:** Vor einer Entscheidung ein kurzer, zeitlich begrenzter Test: ein Fahrzeug mit weicher Federung und bewegtem Fahrer in der bestehenden Browser-Fassung bauen und beurteilen, ob der Look ausreicht. Ergebnis und Entscheidung dann als ADR.

**Offene Fragen:**
- Wie wichtig ist der Link ohne Installation gegenüber der Optik?
- Wie viel Zeit darf der Test kosten (Zeitbudget 10 bis 20 Stunden pro Woche)?
- Wer erstellt die Fahrzeugmodelle und die Fahrerfigur (selbst, Zukauf, Auftrag)? Das ist für jede Engine der größte Aufwand.

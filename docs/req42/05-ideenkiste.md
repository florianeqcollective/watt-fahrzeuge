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

**Stand 14:18:** Eine Vorschau (eigener Entwurf, Federung, bewegter Fahrer, Schalthebel) liegt in [`labor/`](../../labor/README.md). Flo hat sie angesehen: „das sieht ja richtig gut aus, bleiben wir dabei" und „die Optik ist super" (14:18). Die einzelnen Ideen unten bleiben unentschieden.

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
- Fahrer und Federung bräuchten Signale vom Spielkern (Beschleunigung, Steigung, Boost, Schalten). Welche davon heute schon vorliegen, ist zu prüfen. Heute kennt das Spiel nur Leistung und Kadenz, keine Gangwahl. Was „Schalten" im Spiel ist (zum Beispiel ein Wechsel der Kadenz oder ein Wechsel zwischen Bonus-Tor-Arten), müsste zuerst geklärt werden. Die Vorschau löst den Schalthebel bei einem Kadenz-Stufenwechsel aus, als Beispiel.
- Das Boost-Gefühl (Flammen, Lichtstreifen) passt zu den Bonus-Toren (Sprint = Nitro), ist aber reine Optik.
- Wichtig: kein Nachbau von Figuren, Fahrzeugen oder Gestaltung des Beitrags. Eigene Entwürfe.

**Offene Fragen:**
- Was bedeutet Schalten im Spiel: echte Gangwahl, Kadenzwechsel, Sprint?
- Wie sieht der Fahrer aus, ohne wie ein Radfahrer zu wirken (QR-08)?
- Welche Fahrzeuge bekommen eine Federung, alle vier?
- Wie aufwändig darf die Fahrerbewegung sein, ohne QR-03 (30 Bilder pro Sekunde auf einem Mittelklasse-Laptop) zu gefährden?

## I-05 Engine: entschieden, siehe ADR-0009
Flo, 06.12.2026, 14:05: „dann starten wir mit der WebGL"; 14:18 nach Ansicht der Vorschau: „bleiben wir dabei". Wir bleiben bei Browser-3D (three.js), Unity ist zurückgestellt. Begründung, Alternativen und Anlass zur Neubewertung stehen in [ADR-0009](../adr/0009-browser-3d-bleibt.md).

**Offen bleibt:**
- Wer erstellt die Fahrzeugmodelle und die Fahrerfigur (selbst, Zukauf, Auftrag)? Das ist für jede Engine der größte Aufwand. Die Vorschau zeigt, dass sich aus einfachen Körpern schon ein guter Look bauen lässt.

## I-06 Sechs Fahrzeuge im Mario-Kart-Stil und Belohnungs-Logik
Quelle: Flo, 06.12.2026, 14:18 und 14:19. Aus der Anforderung wurden FR-22 und FR-23 (Status geplant). Die Details unten sind offen.

**Wunsch (Flo, 14:18):** Zum Start sechs Fahrzeugmodelle, die sich wie bei Mario Kart unterscheiden: ein fetter Bowser mit großer Höchstgeschwindigkeit, einer, der schnell beschleunigt und wenig Höchstgeschwindigkeit hat, etwas Ausgeglichenes und so weiter. Sie müssen auch sehr unterschiedlich aussehen. Dazu eine Logik, wie sich die „Goodies" auswirken: Sprint in eine Zone schaltet etwas frei; ein bestimmtes Intervall (z. B. 30 s in Zone 4) bringt Boni; die Kadenz im Bereich zu halten bringt etwas; weitere Ziele („usw."). Die Demo soll einen Rundkurs haben und keine Gebäude, die auftauchen und verschwinden.

**Stand der Vorschau (Claude, 14:20):** In [`labor/`](../../labor/README.md) liegen sechs Entwürfe (Koloss, Blitz, Wattbuggy, Gleiter, Gipfelstürmer, Pfeil) mit je eigenen Werten und einem Talent sowie die Belohnungen Sprint, Zone-4-Intervall und Kadenzband. Namen, Werte und Schwellen (Sprint ab 120 % FTP, Zone 4, Kadenz 85 bis 95, Zeiten und Pausen) sind **Vorschläge von Claude**, nicht entschieden, und nicht ausbalanciert.

**Zielkonflikt (Einordnung Claude, nicht entschieden):** Heute gilt der Fair-Modus mit Fahrzeugen, die nur wenige Prozent ausmachen (FR-04, [ADR-0003](../adr/0003-fahrer-vor-fahrzeug.md)), damit Training zählt. Fahrzeuge mit deutlich verschiedenen Stärken wie bei Mario Kart widersprechen dem, wenn sie die Zeit stark verändern. Vorschlag zur Entscheidung durch Flo: Stärken und Schwächen so mischen, dass die Rundenzeiten ähnlich bleiben (schwer: schnell auf der Geraden, schlecht in Kurven und am Start), oder einen eigenen Modus mit starken Unterschieden neben dem Fair-Modus (siehe I-01).

**Offene Fragen:**
- Soll jedes Fahrzeug nur andere Stärken haben (Zeit ähnlich) oder echte Vor- und Nachteile (Modus)?
- Welche weiteren Ziele und Belohnungen gibt es neben Nitro, Schild und Windschatten?
- Sind die Schwellen fest oder relativ zur FTP (Vorschlag: relativ, wie bei den Bonus-Toren)? Welche Zonen-Einteilung?
- Wirken Belohnungen nur im Spiel oder auch auf den Trainer-Widerstand (FR-17)?
- Wer erstellt die endgültigen Modelle (siehe I-05)?

## I-07 Around-the-World-Modus (Einzelspieler)
Quelle: Kevin, 07.12.2026, 10:31 („around the world-modus sozusagen. pack das mal in die ideenkiste“). Gehört zu FR-13 (Einzelspielermodus für Z2, geplant).

**Stand 07.12.2026, 11:10 (Kevin: „erstelle mal auf main einen All-around-the-World-Modus, wir beginnen mit Rosenheim–Salzburg“):** Ein spielbarer Entwurf liegt in [`public/labor/weltreise/`](../../public/labor/weltreise/), erreichbar über den Menüknopf „Reisen“ (Stage 0.7.0). Er enthält:
- Etappe 1 Rosenheim → Salzburg mit echter Route und echtem Höhenprofil (BRouter auf OpenStreetMap-Daten, Höhen aus SRTM; 96,9 km, rund 610 Höhenmeter, bis 9 %). Landschaft prozedural aus Zonen, echten Seen (Chiemsee mit Inseln, Simssee), Flüssen mit Brücken, echten Gipfeln an ihrer Lage und der Festung Hohensalzburg.
- Fortschritt der Weltumrundung immer sichtbar (Prozent, Kilometer, Weltkarte), dazu Etappenfortschritt mit Höhenprofil. Speicherstand im Browser.
- 22 Info-Tafeln zu Landschaft, Geschichte, Natur und Kultur (Texte von Claude, Fakten aus allgemein bekannten Angaben), auf Wunsch vorgelesen.
- Ortstafeln mit Landkreis und Einwohnerzahl (Wunsch Kevin, 11:00). Ortsnamen mit OpenStreetMap abgeglichen; die Einwohnerzahlen sind gerundet und **nicht amtlich geprüft**.
- Reisetempo ×1 bis ×8 (1 km auf dem Trainer = k km Reise, Steigungen bleiben echt), Zone-2-Anzeige, Fahrzeit in Zone 2.
- Untermenü mit drei Reisen: Welt (spielbar), Quer durch Deutschland und Durch Afrika (angekündigt; Kevin, 11:08: „die Strecken dazu entwickeln wir später“).
- Routenvorschlag um die Welt (58 gefahrene Abschnitte, rund 41.200 km, Kilometer geschätzt) in `world.js`; ein zweiter Vorschlag mit Afrika- und Japan-Variante kam aus einer eigenen Sitzung im Chat.

**Nachträge 11:15 bis 11:40 (Kevin):** Testfahrt mit Pfeiltasten (bis 700 km/h, rückwärts), „Speichern & beenden“, Weltumrundung im Profil (Konfiguration → Konto und Daten), Ortsleben (Läden, Tankstellen, Supermärkte, Maibäume, Autos), echte Flussverläufe mit Brücken. **Weltroute (Stand Kevin, 07.12.2026, 13:40):** über Land bis China, weiter durch Südostasien, Java und Bali, Australien bis Sydney, Neustart in Alaska, Kanada, USA, Heimweg über Iberien und die Alpen; 74 Abschnitte, 38.762 km (rund 97 % des Äquators, Kilometer geschätzt). **Afrika wird eine eigene Reise** (im Menü angekündigt; die Afrika-Abschnitte der früheren Variante A, Nairobi bis Kap der Guten Hoffnung, können dafür die Grundlage sein). Über Land nach China führt jeder Weg durch Xinjiang; dort gibt es nach Einschätzung von Claude strenge Polizeikontrollen für Radreisende (keine geprüfte Reisewarnung). Früherer Stand: Variante A über Afrika, 87 Abschnitte, 40.232 km. Gemieden werden Russland/Ukraine (Krieg), Iran (Gefahr von Festnahmen), Afghanistan/Pakistan/Myanmar (Bürgerkrieg, Terror), Xinjiang (Polizeikontrollen), Darién-Lücke und Mexiko (keine Straße, Kartelle), Sahel und Nord-Kenia (Terror), Cabo Delgado (Aufstand). Begründungen sind Einschätzungen von Claude, keine geprüften Reisewarnungen.

Offen: Widerstand am Trainer nach Steigung (FTMS-Simulation), weitere Etappen (bei rund 400 Etappen nur automatisiert machbar), Gesamtdauer der Reise für Spieler, Rennrad „Weltenbummler“ als Fahrzeug der Reise.

**Idee:** Ein Einzelspielermodus, in dem man einmal um die Welt fährt oder durch Länder, Landschaften, Gebirge und Kontinente. Der Fortschritt sammelt sich über viele Fahrten.

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Passt zu Z2-Training: lange, gleichmäßige Fahrten bekommen ein Ziel („heute über die Alpen“). Das wäre die Rahmenhandlung für FR-13 (Etappen, Fortschritt, Freischaltungen); neue Landschaften wären die Freischaltungen.
- Fairness (ADR-0002, ADR-0003) spielt allein keine Rolle, es gibt keinen Gegner.
- **Maßstab nötig:** Der Äquator misst rund 40.075 km, bei 30 km/h wären das etwa 1.300 Stunden. Also entweder ein Maßstab (z. B. 1 gefahrener km = 10 bis 50 km Reise) oder Etappen mit festen Längen.
- **Größter Aufwand ist die Grafik:** Heute gibt es Neon-Stadt, Märchenwald, Yas Marina und Shanghai. Gebirge, Wüste, Küste oder Eis wären neue Landschaften. Klein anfangen mit 2 bis 3 Gebieten.
- **Steigungen spürbar machen:** Mit Trainer-Steuerung (FTMS-Simulation, siehe Testmodus „FTMS mit Steuerung“ und FR-17) fühlt sich ein Gebirge wie ein Gebirge an.
- **Fortschritt speichern:** zuerst lokal im Browser, mit Konten (FR-14) später auf dem Server.
- **Möglicher erster Schritt:** Weltkarte mit Fortschrittslinie, 3 Etappen mit festen Längen (z. B. Stadt → Küste → Pass), Fortschritt lokal gespeichert, hinter einem Schalter.

**Offene Fragen:**
- Echte Route (reale Länder und Orte) oder erfundene Welt?
- Welcher Maßstab, oder lieber feste Etappen?
- Fährt man allein, oder mit Geistern (FR-15) bzw. Freunden auf derselben Etappe?
- Welche Freischaltungen gibt es (Landschaften, Fahrzeuge, Abzeichen)?
- Wie verträgt sich das mit den Belastungsgrenzen (ADR-0008, QR-07)?

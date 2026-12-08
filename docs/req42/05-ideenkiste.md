# Ideenkiste

Hier landen Ideen, **bevor** sie zu Anforderungen werden. Nichts hier ist entschieden. Wird eine Idee übernommen, bekommt sie eine ID im [Backlog](03-backlog.md) und verschwindet hier (oder wird als verworfen markiert).

## I-01 Party-Modus (Mario-Kart-Logik) und Race-Modus
Quelle: Flo, 06.12.2026.

**Idee:** Zwei Spielmodi.
- **Party-Modus:** Der Letzte bekommt bessere Gimmicks (stärkere Boosts, mehr Windschatten) und Gegenstände gegen die Führenden (Schildkrötenpanzer-Prinzip, Waffen, die andere bremsen). Wer hinten liegt, kann schnell aufholen. Spaß vor Fairness.
- **Race-Modus:** Wer wirklich schneller ist, gewinnt. Keine Aufholhilfen, keine Waffen.

**Einordnung (Vorschlag, nicht entschieden):**
- Der heutige Fair-Modus (ADR-0002) bleibt die Grundlage beider Modi: Leistung relativ zur FTP, damit jede und jeder gewinnen *kann*. Er ist näher am Race-Modus, die Bonus-Tore sind dort Skill-Elemente.
- Der Party-Modus würde zusätzlich eine Aufholmechanik („Gummiband“) und Gegenstände einführen. Das ist ein eigener Regelsatz im Spielkern (`src/core`) und braucht eigene Balance-Tests (z. B. Abstand Erster/Letzter, Gewinnchance je Platz).
- Zielkonflikt: Gummiband verwässert, dass Training zählt. Deshalb getrennte Modi, klar benannt.
- Abgrenzung (Einordnung Claude, 06.12.2026, 13:47): Flo nennt das Gesamterlebnis ebenfalls „Party“ (gemeinsame Sitzung mit Sprachchat, FR-18 und FR-19). Das ist etwas anderes als der Party-Modus hier (Regelsatz mit Aufholhilfen). Ob beides zusammengehört, ist offen.

**Offene Fragen:**
- Wie stark darf der Letzte aufholen (Zeitabstand, den er maximal aufholen kann)?
- Gegenstände: Wie kommt man an sie (Bonus-Tore, Zufallsboxen, Wattziel)? Wie wirken sie (Gegner bremsen, Nitro, Schild)?
- Wirken Gegenstände auf echte Beine (Trainer-Widerstand, später FR-17) oder nur im Spiel?
- Rangliste und Bestzeiten: getrennt je Modus?
- Ab wann relevant: erst bei Mehrspieler (FR-12) oder schon gegen Testfahrer?

## I-02 Abstimmung über die nächste Challenge
Quelle: Flo, 06.12.2026, 13:47 („vielleicht durch Abstimmung im Menü“).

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

**Stand 14:18:** Eine Vorschau (eigener Entwurf, Federung, bewegter Fahrer, Schalthebel) liegt in [`labor/`](../../labor/README.md). Flo hat sie angesehen: „das sieht ja richtig gut aus, bleiben wir dabei“ und „die Optik ist super“ (14:18). Die einzelnen Ideen unten bleiben unentschieden.

**Richtung (Flo):** Der Stil der Fahrzeuge und ihr Verhalten in dem Beitrag gefällt ihm sehr. Das Spiel orientiert sich nur daran und baut es **nicht nach**: eigene Fahrzeuge, eigene Gestaltung.

**Stilmerkmale aus den Standbildern (Beobachtung Claude, zur Orientierung):**
- Gezeichnete, leicht comichafte 3D-Optik mit dunklen Konturen statt Fotorealismus; das passt zur Cyberpunk-Comic-Richtung des Spiels.
- Offenes, zusammengebasteltes Gefährt mit dicken Reifen und sichtbar gefederten Rädern, die Fahrerfigur sitzt sichtbar im Fahrzeug.
- Boost mit Flammen am Heck, Lichtstreifen an der Seite und leuchtenden Partikeln; eine kleine Anzeige oben links mit Geschwindigkeit und Boost-Hinweis.
- Große, einfache Fläche als Bühne, Tag und Nacht mit Laternen und Sternenhimmel. Die Kamera hängt dicht hinter oder neben dem Fahrzeug, das Fahrzeug steht im Mittelpunkt (nicht die Strecke).
- Nicht übernehmen: die konkrete Fahrzeugform, Figur, Farben, Anbauteile und alles, was als Marke oder Name des Dritten zu sehen ist.

**Beobachtung aus dem Video (Flo, 13:59):** Der Buggy ist weich gefedert, und der Fahrer bewegt sich sehr natürlich passend zur jeweiligen Fahrsituation. Das Bewegungsverhalten ist es, was Flo am meisten gefällt. Claude hat das Video nicht gesehen, das ist Flos Beschreibung.

**Ideen (Flo, noch nicht entschieden):**
- Beim Schalten schaltet auch der Fahrer im Fahrzeug sichtbar mit („witzig“).
- Eine weiche Federung lässt die Fahrzeuge schön anzusehen wirken und macht das Verhalten zu etwas komplett anderem als ein Fahrrad. Das stützt QR-08 (eigenständiger Spielcharakter).
- Der Fahrer reagiert sichtbar auf die Fahrsituation (Beschleunigen, Bremsen, Kurven, Anstiege, Boost) statt starr zu sitzen.

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Betrifft Darstellung und Gefühl (`src/render/vehicles.js`), nicht die Spielregeln. Die Fahrphysik in `src/core` bleibt davon unberührt; Federung und Fahrerbewegung wären reine Optik.
- Fahrer und Federung bräuchten Signale vom Spielkern (Beschleunigung, Steigung, Boost, Schalten). Welche davon heute schon vorliegen, ist zu prüfen. Heute kennt das Spiel nur Leistung und Kadenz, keine Gangwahl. Was „Schalten“ im Spiel ist (zum Beispiel ein Wechsel der Kadenz oder ein Wechsel zwischen Bonus-Tor-Arten), müsste zuerst geklärt werden. Die Vorschau löst den Schalthebel bei einem Kadenz-Stufenwechsel aus, als Beispiel.
- Das Boost-Gefühl (Flammen, Lichtstreifen) passt zu den Bonus-Toren (Sprint = Nitro), ist aber reine Optik.
- Wichtig: kein Nachbau von Figuren, Fahrzeugen oder Gestaltung des Beitrags. Eigene Entwürfe.

**Offene Fragen:**
- Was bedeutet Schalten im Spiel: echte Gangwahl, Kadenzwechsel, Sprint?
- Wie sieht der Fahrer aus, ohne wie ein Radfahrer zu wirken (QR-08)?
- Welche Fahrzeuge bekommen eine Federung, alle vier?
- Wie aufwändig darf die Fahrerbewegung sein, ohne QR-03 (30 Bilder pro Sekunde auf einem Mittelklasse-Laptop) zu gefährden?

## I-05 Engine: entschieden, siehe ADR-0009
Flo, 06.12.2026, 14:05: „dann starten wir mit der WebGL“; 14:18 nach Ansicht der Vorschau: „bleiben wir dabei“. Wir bleiben bei Browser-3D (three.js), Unity ist zurückgestellt. Begründung, Alternativen und Anlass zur Neubewertung stehen in [ADR-0009](../adr/0009-browser-3d-bleibt.md).

**Offen bleibt:**
- Wer erstellt die Fahrzeugmodelle und die Fahrerfigur (selbst, Zukauf, Auftrag)? Das ist für jede Engine der größte Aufwand. Die Vorschau zeigt, dass sich aus einfachen Körpern schon ein guter Look bauen lässt.

## I-06 Sechs Fahrzeuge im Mario-Kart-Stil und Belohnungs-Logik
Quelle: Flo, 06.12.2026, 14:18 und 14:19. Aus der Anforderung wurden FR-22 und FR-23 (Status geplant). Die Details unten sind offen.

**Wunsch (Flo, 14:18):** Zum Start sechs Fahrzeugmodelle, die sich wie bei Mario Kart unterscheiden: ein fetter Bowser mit großer Höchstgeschwindigkeit, einer, der schnell beschleunigt und wenig Höchstgeschwindigkeit hat, etwas Ausgeglichenes und so weiter. Sie müssen auch sehr unterschiedlich aussehen. Dazu eine Logik, wie sich die „Goodies“ auswirken: Sprint in eine Zone schaltet etwas frei; ein bestimmtes Intervall (z. B. 30 s in Zone 4) bringt Boni; die Kadenz im Bereich zu halten bringt etwas; weitere Ziele („usw.“). Die Demo soll einen Rundkurs haben und keine Gebäude, die auftauchen und verschwinden.

**Stand der Vorschau (Claude, 14:20):** In [`labor/`](../../labor/README.md) liegen sechs Entwürfe (Koloss, Blitz, Wattbuggy, Gleiter, Gipfelstürmer, Pfeil) mit je eigenen Werten und einem Talent sowie die Belohnungen Sprint, Zone-4-Intervall und Kadenzband. Namen, Werte und Schwellen (Sprint ab 120 % FTP, Zone 4, Kadenz 85 bis 95, Zeiten und Pausen) sind **Vorschläge von Claude**, nicht entschieden, und nicht ausbalanciert.

**Zielkonflikt (Einordnung Claude, nicht entschieden):** Heute gilt der Fair-Modus mit Fahrzeugen, die nur wenige Prozent ausmachen (FR-04, [ADR-0003](../adr/0003-fahrer-vor-fahrzeug.md)), damit Training zählt. Fahrzeuge mit deutlich verschiedenen Stärken wie bei Mario Kart widersprechen dem, wenn sie die Zeit stark verändern. Vorschlag zur Entscheidung durch Flo: Stärken und Schwächen so mischen, dass die Rundenzeiten ähnlich bleiben (schwer: schnell auf der Geraden, schlecht in Kurven und am Start), oder einen eigenen Modus mit starken Unterschieden neben dem Fair-Modus (siehe I-01).

**Offene Fragen:**
- Soll jedes Fahrzeug nur andere Stärken haben (Zeit ähnlich) oder echte Vor- und Nachteile (Modus)?
- Welche weiteren Ziele und Belohnungen gibt es neben Nitro, Schild und Windschatten?
- Sind die Schwellen fest oder relativ zur FTP (Vorschlag: relativ, wie bei den Bonus-Toren)? Welche Zonen-Einteilung?
- Wirken Belohnungen nur im Spiel oder auch auf den Trainer-Widerstand (FR-17)?
- Wer erstellt die endgültigen Modelle (siehe I-05)?

## I-07 Neun „langsam und stetig“-Aufgaben (umgesetzt in Stage 0.7.0)
Quelle: Flo, 07.12.2026, 10:41 (Frage) und 10:52 („mir gefallen alle, nicht alles gleichzeitig“). Alle Werte relativ zur FTP, **Vorschläge von Claude, fachlich nicht geprüft** (ADR-0008).
- Wassertransport 💧: 60 bis 70 % FTP halten, sonst schwappt es. Takt 🥁: Kadenz 85 bis 95 bei unter 78 % FTP. Schleicher 🤫: gleichmäßige Leistung (Schwankung unter 4 %). Gleitflug 🪂: enges Band (±3,5 %) um ein zufälliges Ziel von 58 bis 72 %.
- Warmfahren 🔧: unter 62 % bei mindestens 60 rpm, nur zu Rennbeginn. Garten 🌱: Zone 2 (55 bis 75 %), Pausen schaden nicht. Erkundung 🧭: 700 m ruhig fahren (unter 85 %).
- Konvoi 🚐: höchstens 30 m neben einem anderen Fahrer (mindestens drei im Rennen). Gruppenpuls 💓: im Gleichschritt (±7 %) mit dem Mittel der anderen.
- Belohnung: Gelassenheit 🍃 (kurzer Tempobonus, stärker für Zurückliegende) oder Sog. Nicht gleichzeitig: ein aktives Ziel, Abklingzeit, und das Zielmodell wählt das Band (Grundverteilung ruhig 60 %, mittel 28 %, hart 12 %; mit Verlauf nach Wochenlast).

## I-08 Gegenwind gegen Mitspieler (Party-Modus)
Quelle: Kevin, 07.12.2026 („gegenwind gegen andere mitspieler einsetzen, der den widerstand des trainers erhöht. der letzte bekommt häufiger die möglichkeit es gegen andere spieler einzusetzen“). Gehört zu I-01 (Party-Modus).

**Idee:** Ein Gegenstand „Gegenwind“, den man gegen andere Mitspielende einsetzt. Er erhöht bei ihnen den echten Widerstand am Trainer. Wer hinten liegt, bekommt ihn häufiger.

**Nachtrag Kevin, 07.12.2026, wie man ihn bekommt:** Über eine Challenge, die eingeblendet wird, „aber das sollte etwas random bleiben“, zum Beispiel „halte 150 % deiner FTP für 30 Sekunden“. Dann wird den anderen ein Sturm mit fiesem Lachen eingeblendet (Bild und Ton), und ihr Widerstand steigt für 15 Sekunden recht stark.

**Aufladen statt Durchhalten (Stage 0.14.0, Kevin, 07.12.2026):** „es ist zu schwer den gegenwind auszulösen“, „aufladen aber man kann auch rausfallen. man sollte es so in 70-80% schaffen können“. Im Bereich füllt sich die Sturm-Anzeige, außerhalb läuft sie halb so schnell leer, Zeitfenster 1,6 × Ladezeit; gelingt bei etwa 75 % der Zeit im Bereich. Die Angaben zu „halten“ und „Puffer“ weiter unten sind damit überholt.

**Leichter (Stage 0.14.1, Kevin, 07.12.2026: „mach den grünen bereich doppelt so groß und gib 20% mehr zeit es zu schaffen“):** Gleichmäßig 60 bis 90 %, Locker 40 bis 70 %, Sprint ab 125 %, Zeitfenster 1,92 × Ladezeit (schaffbar bei etwa 68 % der Zeit im Bereich). Ältere Zahlen weiter unten sind überholt.

**Stand: auf der Stage auf Yas Marina eingebaut (Kevin, 07.12.2026: „bau den gegenwind bitte in yas marina ein“), jetzt FR-25 im [Backlog](03-backlog.md).** Die offenen Fragen unten gelten weiter.

**Entwurf (Claude, 07.12.2026):** Spielbare Vorschau in [`public/labor/gegenwind/`](../../public/labor/gegenwind/) (nicht auf der Stage verlinkt), Regeln in `gegenwind.js`, Tests in `tests/gegenwind.test.js`. Ablauf im Entwurf, **alle Zahlen außer 150 %, 30 s und 15 s sind Vorschläge von Claude:**
- Zufall: alle 15 bis 35 s (zufällig) ein Wurf; der Letzte hat pro Wurf 35 %, die Mitte bis 12 % (abgestuft), der Erste nie.
- **Drei Arten, zufällig gezogen** (Kevin, 07.12.2026: „auch … wenn man über einen bestimmten zeitraum nur 75% seiner ftp hält oder 50%. dann ist nicht alles nur auf power ausgelegt“): Sprint mindestens 150 % für 30 s (4 s Puffer), Gleichmäßig 70 bis 85 % für 60 s, Locker 50 bis 65 % für 45 s (je 5 s Puffer). Die Räume 50 bis 65 % und 70 bis 85 % hat Kevin festgelegt (07.12.2026: „nicht genau mit den prozentzahlen sondern in räumen also 50-65 70-85“), die Dauer ist ein Vorschlag von Claude. Wer zu stark tritt, fällt genauso raus wie wer nachlässt. 12 s Zeit zum Einsteigen, Leistung leicht geglättet.
- **Kein Vorteil für den Auslöser** (Kevin, 07.12.2026: „derjenige der die challenge schafft soll keinen rückenwind bekommen. nur die die vor ihm sind“): kein Rückenwind, kein Boost, getroffen werden nur die vor ihm.
- Sturm: trifft alle, die beim Erfolg vor dem Auslöser liegen und fliegt sichtbar zu ihnen. Gewitterwolke mit Gesicht lacht fies („MUAHAHA!“) und pustet dann; Comic-Windlinien und Papierfetzen fliegen auf den Fahrer zu, das Fahrzeug wird sichtbar ein Stück zurückgedrückt und fährt dabei weiter; Regen nur angedeutet, Blitze (Kevin, 07.12.2026: „regen nur angedeutet dafür mehr wind. die wolke soll einen zurückblasen“). Über getroffenen Fahrern hängt für die anderen eine kleine Regenwolke. Am Trainer +6 % Steigung (FTMS-Simulation 0x11), in 2 s weich hoch und runter. Im Spiel auf dem Höhepunkt 20 % langsamer bei gleicher Leistung (sonst würde mehr Widerstand im Spiel schneller machen, weil das Tempo aus der Leistung kommt).
- Schutz: 45 s nach einem Treffer, 60 s Pause nach einer Challenge.
- Mit gekoppeltem Trainer lässt sich der Sturm auf sich selbst auslösen und spüren. **Nicht mit echtem Trainer getestet.**

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Beantwortet für diesen Gegenstand die offene Frage aus I-01, ob Gegenstände auf echte Beine wirken: hier ja, über die Trainer-Steuerung (FTMS-Simulation, FR-17). Der Testmodus „FTMS mit Steuerung“ zeigt, dass der Kickr Simulationsbefehle annimmt; mehr Steigung oder Windwiderstand per Befehl wäre der Weg.
- Die häufigere Vergabe an den Letzten ist die Aufholmechanik aus I-01 (Gummiband), passt also nur in den Party-Modus, nicht in den Race-Modus.
- Belastung (ADR-0008, QR-07): Fremde erhöhen den Widerstand. Es braucht Obergrenzen (Stärke, Dauer, wie oft hintereinander dieselbe Person getroffen werden darf) und einen Weg, das abzuschalten.
- Fairness: Bei gleichem Gegenwind trifft es schwache Fahrende in Watt gleich, relativ zur FTP aber stärker. Vorschlag: Stärke relativ zur FTP oder als Steigung statt in festen Watt.
- Ohne steuerbaren Trainer (Tasten, Auto-Fahrer, nur Cycling Power) bräuchte es eine Ersatzwirkung im Spiel (z. B. weniger Tempo).

**Offene Fragen:**
- Wie stark wirkt der Gegenwind (Entwurf: +6 % Steigung für 15 s)? Fühlt sich das „recht stark“ an, ohne zu überfordern?
- Wer 30 s mit 150 % sprintet, überholt dabei oft jemanden. Zählen die Ziele beim Erfolg (Entwurf) oder beim Einblenden?
- Ist 150 % FTP für 30 s für alle machbar, oder braucht es eine leichtere Stufe (z. B. abhängig vom Rückstand)?
- Trifft er einen gezielt gewählten Mitspieler, den Führenden oder alle vor einem?
- Wie häufig bekommt ihn der Letzte im Vergleich zu den anderen (Entwurf: 35 % pro Wurf gegen bis 12 %, der Führende nie)?
- Gibt es eine Abwehr (Schild, Windschatten)?
- Wie sieht man ihn im Spiel (Windlinien, Anzeige beim Getroffenen)?

## I-09 Temporäre Baustellen mit Umleitung (Party-Modus)
Quelle: Kevin, 07.12.2026 („temporäre baustellen. sodass z.B. ein Fahrer der zu stark führt die strecke gesperrt dargestellt bekommt und eine umleitung fahren muss (die einen anstieg beinhaltet), sodass die anderen wieder aufholen können“). Gehört zu I-01 (Aufholmechanik).

**Idee:** Wer zu weit vorn liegt, sieht vor sich eine gesperrte Strecke (Baustelle) und muss eine Umleitung fahren. Die Umleitung hat einen Anstieg, die anderen holen dadurch auf.

**Einordnung (Vorschlag Claude, nicht entschieden):**
- Gegenstück zu I-08: Gegenwind gibt den Hinteren ein Werkzeug, die Baustelle bremst den Führenden ohne Zutun der anderen. Beides ist Gummiband aus I-01 und gehört nur in den Party-Modus.
- Der Anstieg wirkt über die Trainer-Steuerung (FTMS-Simulation) und über die Steigung im Spiel, genauso wie die Höhenprofile der Strecken heute.
- Darstellung: Absperrung, Bagger, Warnbaken, Pfeil auf die Umleitung; die Umleitung ist ein eigenes Streckenstück, das von der Hauptstrecke abzweigt und wieder einmündet. Das ist in der 3D-Strecke (`party/tracks.js`) der größere Aufwand.
- Damit es sich nicht wie Strafe für gutes Fahren anfühlt: nur ab einem deutlichen Vorsprung, kurz, und angekündigt.

**Offene Fragen:**
- Ab welchem Vorsprung (Sekunden oder Meter) kommt eine Baustelle, und wie oft?
- Wie lang und wie steil ist die Umleitung? Fester Umweg oder nur Anstieg auf gleicher Länge?
- Sehen die anderen die Baustelle auch (für sie offen), oder nur der Führende?
- Wie verträgt sich das mit den Belastungsgrenzen (ADR-0008), wenn der Führende schon am Limit fährt?

## I-10 Grand Prix: vier Serien zu je vier Strecken (Party-Modus)
Quelle: Kevin, 08.12.2026 („pro grand prix 4 strecken … jeder grand prix sollte ein bisschen ein eigenes motto haben von friedlich bis wild“). Entwurf: [`public/labor/grand-prix-entwurf/`](../../public/labor/grand-prix-entwurf/index.html).

**Idee:** Ein Grand Prix besteht aus vier Rennen in fester Reihenfolge mit eigenem Motto. Die Serien werden von friedlich bis wild immer lebhafter, auch innerhalb einer Serie steigt es zum Finale hin an.

**Vorschlag Claude (nicht entschieden):**
- Sonntagsfahrt (friedlich): Seeufer im Morgennebel, Tulpenfelder, Weinberg-Runde, Märchenwald. Keine Störer, Aufgaben nur Kadenz.
- Lichter (lebhaft): Neon-Stadt, Riviera-Hafen (neu), Shanghai bei Nacht, Yas Marina. Drei Strecken gibt es schon.
- Naturgewalten (stürmisch): Dünenmeer, Monsun-Dschungel, Gletscherpass, Vulkaninsel. Gegenwind, Wetter, Schanzen.
- Chaos-Cup (wild): Kirmes-Achterbahn, Baustellen-Metropole (I-09), Gewitter-Schrottplatz, Raketenbasis. Alle Störer, stärkstes Aufholen.
- „Wild“ heißt mehr Ereignisse und Aufholmechanik, nicht mehr Watt: Steigungen in den Belastungsgrenzen (ADR-0008), Störer treffen vor allem die Führenden.
- Alle Strecken rund 3,15 km (Runde ca. 132 s). Ablauf je Strecke: Steckbrief, Skizze (`ctrl`-Liste), 3D-Probefahrt im Labor, Übernahme in `party/tracks.js`.
- Reihenfolge: zuerst die Serie Lichter samt Grand-Prix-Rahmen (Seriewahl, Gesamtwertung, Pokal), dann Sonntagsfahrt, Naturgewalten, Chaos-Cup.

**Namen (Kevin, 08.12.2026):** Die Serie heißt jetzt Grand Prix der Gelassenheit, die Strecken Schwanensee-Runde, Tulpenmühle und Weinlese-Kehren (Stage 0.22.2).

**Stand 08.12.2026:** Die Serie Sonntagsfahrt ist auf der Stage gebaut (FR-26, Stage 0.22.0, Kevin: „bau mal den ersten Grand Prix bitte“). Der Märchenwald bleibt vorerst unverändert das Finale. Nach Kevins Kritik (Verlauf zu brav, kein Höhepunkt, Grafik schwach) ist das Seeufer als Muster neu gebaut, mit ruhigem Höhepunkt (Ruhezone, Rückenwind für gleichmäßiges Fahren). Danach (Kevin: „Ja, umsetzen“) auch Tulpenfelder und Weinberg neu, jede Strecke mit eigenem ruhigem Höhepunkt: Mühlentakt, Weinlese, Glühwürmchen-Lichtung im Märchenwald.

**Offene Fragen:**
- Passen die Mottos? Gehört der Märchenwald (bis 10 %) in die friedliche Serie, oder braucht es eine sanftere Variante?
- Freischalten der Serien oder alle sofort wählbar? Bleiben Einzelrennen mit freier Streckenwahl?
- Wie stark darf der Chaos-Cup am echten Trainer wirken, und gibt es einen Schalter „nur im Spiel“?

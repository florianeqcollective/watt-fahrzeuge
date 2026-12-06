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

## I-03 Offene Fragen zur Party-Sitzung (von Claude gesammelt, nicht entschieden)
Diese Fragen ergeben sich aus FR-18 bis FR-21 und müssen vor der Umsetzung geklärt werden. Sie sind keine Entscheidungen.
- **Gruppengröße:** Gilt weiter höchstens 5 Personen (Entscheidung 05.12.2026, FR-12), oder soll die Sitzung größer sein? Flo spricht von einer „großen Sitzung".
- **Sprachchat, Technik:** Direkte Verbindung zwischen den Teilnehmenden oder ein Dienst dazwischen? Welche Kosten, welche Last auf dem Server?
- **Sprachchat, Datenschutz und Umgang:** Stimme ist ein personenbezogenes Datum. Wer darf mithören, wird etwas aufgezeichnet, wie lässt sich jemand stummschalten oder entfernen? Siehe R-11.
- **Unterschiedliche Stärke:** Wie werden Punkte vergeben, damit schwache und starke Fahrende gleich viel Spaß haben (Fair-Modus, ADR-0002)?
- **Ausstieg und Einstieg:** Was passiert mit den Punkten, wenn jemand nach einer Challenge aufhört oder später dazukommt?
- **Gesamtbelastung:** Wie viele Challenges hintereinander sind vertretbar, und wie sorgt der Kern dafür, dass die Endlosfolge nicht überlastet (ADR-0008)?
- **Tutorial:** Pflicht beim ersten Start, jederzeit wiederholbar?

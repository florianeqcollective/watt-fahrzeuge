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

**Offene Fragen:**
- Wie stark darf der Letzte aufholen (Zeitabstand, den er maximal aufholen kann)?
- Gegenstände: Wie kommt man an sie (Bonus-Tore, Zufallsboxen, Wattziel)? Wie wirken sie (Gegner bremsen, Nitro, Schild)?
- Wirken Gegenstände auf echte Beine (Trainer-Widerstand, später FR-17) oder nur im Spiel?
- Rangliste und Bestzeiten: getrennt je Modus?
- Ab wann relevant: erst bei Mehrspieler (FR-12) oder schon gegen Testfahrer?

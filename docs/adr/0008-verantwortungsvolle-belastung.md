# ADR-0008: Verantwortungsvolle Belastung als Kernprinzip

Status: angenommen (Prinzip), Grenzwerte offen · Datum: 2026-12-06 · Entscheider: Gründer (Flo, 13:47)

## Kontext
Das Spiel besteht aus einer Endlosfolge kurzer Challenges mit Rangliste und Punkten (FR-19, FR-20). Wettbewerb verleitet dazu, sich zu übernehmen. Die Spielenden sind Sportlerinnen und Sportler mit sehr unterschiedlicher Fitness. Sie sehen im Spiel keine Trainingsfachbegriffe, sondern Spielziele.

## Entscheidung (Flo, 06.12.2026, 13:47)
- Challenges sind so gestaltet, dass niemand etwas Ungesundes oder Unvernünftiges aus sportlicher Sicht tun muss.
- Das ist vor den Spielenden abstrahiert: Sie sehen Spielziele, keine Belastungsvorgaben in Trainingssprache.
- Der technische Kern achtet darauf und wählt die Belastungen verantwortungsvoll aus.

## Folgen (Vorschlag von Claude, nicht entschieden)
- Belastungsgrenzen gehören in den Spielkern (`src/core`) und sind automatisch prüfbar: Ein Test stellt sicher, dass jede Challenge innerhalb der Grenzen liegt.
- Die Grenzwerte (Intensität, Dauer, Erholung, Gesamtbelastung einer Sitzung) sind **noch nicht festgelegt**. Sie müssen fachlich begründet und mit Quellen dokumentiert werden, bevor Fremde das Spiel nutzen. Claude erfindet dazu keine Zahlen.
- Die heutigen Schwellen der Bonus-Tore sind nur geschätzt (R-03) und nicht auf Verträglichkeit geprüft (R-12).
- Die Endlosfolge braucht eine Sicht auf die Gesamtbelastung über mehrere Challenges, nicht nur auf die einzelne.
- Das Spiel gibt keinen medizinischen Rat. Ob und welche Hinweistexte nötig sind, ist offen.

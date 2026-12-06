# Vision und Ziele

Gliederung angelehnt an das req42-Framework (Vision und Ziele, Stakeholder, Scope, Backlog, Glossar); die Tiefe wächst mit dem Produkt.

## Vision
Wer drinnen auf dem Smarttrainer fährt, soll sich auf die nächste Einheit freuen. Watt und Kadenz steuern ein Fahrzeug in einer Spielwelt; kurze Challenges, Bonus-Tore und Rennen gegen Freunde machen auch lockere Einheiten (Zone 1 und 2) abwechslungsreich. Jede und jeder kann gewinnen, nicht nur der Stärkste.

## Das Erlebnis: eine Party-Sitzung (Flo, 06.12.2026, 13:47)
Das Spiel soll sich wie eine Party anfühlen. Freunde sind in einer gemeinsamen Sitzung und können schon im Menü per Mikrofon und Ton miteinander sprechen. Das Sprechen miteinander ist wichtig; ein reiner Textchat genügt nicht (Flo, 13:52). Gemeinsam wird die nächste Challenge gewählt (vielleicht per Abstimmung, noch offen). Dann folgt eine Challenge von 5 bis 10 Minuten, danach Rangliste und Punkte. Nach jeder Challenge kann jede Person aufhören oder die nächste mitmachen. Diese Endlosfolge ist der Kern des Spiels.

Das Spiel ist ein Spiel und keine Radfahr-Simulation. Es soll sich klar von Plattformen wie Zwift unterscheiden: Spielwelt, Fahrzeuge und Spielmechanik stehen im Vordergrund, man sieht möglichst wenig Radfahren. Ausnahme ist das Tutorial: Dort wird erklärt, wie man steuert und was Kadenz ist, und man kann es ausprobieren, um ein Gefühl für die Mechanik zu bekommen.

Challenges verlangen nichts Ungesundes oder Unvernünftiges aus sportlicher Sicht. Das ist vor den Spielenden abstrahiert; der technische Kern wählt die Belastungen verantwortungsvoll aus ([ADR-0008](../adr/0008-verantwortungsvolle-belastung.md)).

## Wo die Ziele stehen
Geschäfts- und Projektziele, Termine, Entscheidungstore und Entscheidungen des Gründers stehen **nur** in der Roadmap im privaten Repo `florianeqcollective/produktlabor` (`docs/fahrzeugspiel/roadmap.md`). Sie werden hier bewusst nicht wiederholt, damit es keine zwei Wahrheiten gibt und im öffentlichen Repo nichts Vertrauliches steht.

In diesem Repo stehen nur die **Produktanforderungen**: Was das Spiel können muss (FR) und welche Qualität es haben muss (QR), siehe [Backlog](03-backlog.md).

## Produktentscheidungen, die den Entwurf bestimmen
- Erst ohne Schnittstellen testen (Simulator), Trainer später.
- 3D, Cyberpunk mit leichtem Comic-Look.
- Fairness vor Beinkraft: Leistung zählt relativ zur FTP, Bonus-Tore für Sprints und Kadenz ([ADR-0002](../adr/0002-fair-modus-und-boni.md)).
- Verantwortungsvolle Belastung vor Wettbewerb ([ADR-0008](../adr/0008-verantwortungsvolle-belastung.md)).
- Alles in GitHub, jede Person und jede KI kann mitarbeiten ([Zusammenarbeit](../zusammenarbeit.md)).

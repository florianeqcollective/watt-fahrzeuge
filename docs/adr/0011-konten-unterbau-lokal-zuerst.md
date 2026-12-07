# ADR-0011: Konten-Unterbau lokal zuerst, Anbieter später einstecken

Status: angenommen als Unterbau (Claude-Vorschlag, von Flo am 2026-12-07, 10:31 freigegeben: „baue alles ein, was wir schon als Unterbau machen können“; „Deine Vorschläge sind super“) · Datum: 2026-12-07

## Kontext
Flo will die Belastung über Wochen kalibrieren (Issue #21). Dafür braucht das Spiel einen Verlauf je Person und langfristig Konten (Anmeldung auf mehreren Geräten, Freundeslisten überall, Issue #22). Das Spiel ist noch geschlossen (nur Gründer und Freunde als Tester); Anbieterwahl und Datenschutzkonzept müssen erst vor dem Öffnen stehen.

## Entscheidung
- **Konto-Schnittstelle** (`public/labor/party/account/account.js`) liefert `{id, kind, name}`. Heute ist das ein lokales Gast-Konto. Ein Anmeldeanbieter (Supabase Auth, Auth0 oder ähnlich, Auswahl offen, Issue #22) wird später dort eingesteckt; kein anderer Code spricht direkt mit dem Anbieter.
- **Verlauf und Wochenlast** (`history.js`, `plan.js`) rechnen nur mit Sekunden je Zone und liegen lokal im Browser. Spiellogik bleibt getrennt von Anbindung und Darstellung (wie ADR-0009 und 0010).
- **Datensparsamkeit von Anfang an:** keine Wattwerte und keine Namen im Verlauf, Aufbewahrung höchstens 90 Tage, höchstens 300 Einträge.
- **Betroffenenrechte schon jetzt:** Export (Auskunft, Datenübertragbarkeit) und Löschen aller eigenen Daten auf dem Gerät (`store.js`, Knopf in der Konfiguration). Beim späteren Konto kommen Export und Löschen auf dem Server dazu.
- **Zielmodell pyramidal** mit Zahlen als Platzhalter (75/20/5 Prozent, 36-Stunden-Sperre für Hartes). Fachliche Prüfung steht aus (ADR-0008).

## Folgen
- Offen vor dem Öffnen für Fremde: Anbieter wählen und AV-Vertrag, EU-Standort, Datenschutzerklärung, Altersgrenze, Konto-Löschung und Export auf dem Server, Verzeichnis der Verarbeitungstätigkeiten (Issue #22, R-10).
- Beim Umzug auf Konten muss der Gast-Verlauf ins Konto wandern können (Einwilligung nötig).
- Die Auswahl ist noch nicht an die Challenges im Rennen angeschlossen; es braucht „langsam und stetig“-Challenges (Issue #21).

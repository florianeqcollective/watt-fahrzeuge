# 11 Risiken und technische Schulden

| Nr. | Risiko / Schuld | Folge | Maßnahme |
|---|---|---|---|
| R-01 | Bluetooth nie mit echtem Trainer getestet | Anbindung evtl. fehlerhaft | Test mit FTMS-Trainer der Freunde, Rückmeldung einholen |
| R-02 | Fair-Modus ist eine Designannahme (Referenzfahrer, Gewicht nur in W/kg-Anzeige) | Spielgefühl unklar | Test mit der Gruppe; Option „Gewicht zählt" prüfen |
| R-03 | Bonus-Schwellen (130 %, 100 rpm, 72 rpm) sind geschätzt | Zu leicht oder zu schwer | Messen mit realen Fahrten, anpassen |
| R-04 | Testfahrer-Werte sind abgestimmt, nicht gemessen | Balance gilt nur für Bots | Nach Tests mit Menschen neu kalibrieren |
| R-05 | Three.js r128 ist alt | Sicherheits-/Kompatibilitätsrisiko | Upgrade als eigener PR planen (ADR-0001) |
| R-06 | Darstellung hat keine automatischen Tests | Regressionen unbemerkt | Browser-Rauchtest (Playwright) in CI ergänzen |
| R-07 | Kein Branch-Schutz und kein Review-Zwang auf `main` (bewusst akzeptiert, [ADR-0007](../adr/0007-prototypphase-ohne-review-zwang.md)) | Ungeprüfte Änderungen | CI als Tor; Überprüfung bei Auslösern laut ADR-0007 |
| R-08 | Keine Lizenz festgelegt | Rechtslage für Beitragende unklar | Entscheidung treffen, bevor Externe mitarbeiten |
| R-09 | Name „Watt-Fahrzeuge" nur Arbeitstitel, keine Markenrecherche | Umbenennung nötig | Recherche vor Domain-Kauf |
| R-10 | Leistungsdaten sind Gesundheitsdaten (DSGVO) | Aufwand ab Backend | Datenschutzkonzept vor Konten und Mehrspieler |

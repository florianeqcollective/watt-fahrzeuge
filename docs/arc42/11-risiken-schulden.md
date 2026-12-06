# 11 Risiken und technische Schulden

| Nr. | Risiko / Schuld | Folge | Maßnahme |
|---|---|---|---|
| R-01 | Bluetooth nie mit echtem Trainer getestet | Anbindung evtl. fehlerhaft | Test mit dem Wahoo Kickr des Gründers (Baureihe klären), danach mit Geräten der Freunde, Rückmeldung einholen |
| R-02 | Fair-Modus ist eine Designannahme (Referenzfahrer, Gewicht nur in W/kg-Anzeige) | Spielgefühl unklar | Test mit der Gruppe; Option „Gewicht zählt“ prüfen |
| R-03 | Bonus-Schwellen (130 %, 100 rpm, 72 rpm) sind geschätzt | Zu leicht oder zu schwer | Messen mit realen Fahrten, anpassen |
| R-04 | Testfahrer-Werte sind abgestimmt, nicht gemessen | Balance gilt nur für Bots | Nach Tests mit Menschen neu kalibrieren |
| R-05 | Three.js r128 ist alt | Sicherheits-/Kompatibilitätsrisiko | Upgrade als eigener PR planen (ADR-0001) |
| R-06 | Darstellung hat keine automatischen Tests | Regressionen unbemerkt | Browser-Rauchtest (Playwright) in CI ergänzen |
| R-07 | Kein Branch-Schutz und kein Review-Zwang auf `main` (bewusst akzeptiert, [ADR-0007](../adr/0007-prototypphase-ohne-review-zwang.md)) | Ungeprüfte Änderungen | CI als Tor; Überprüfung bei Auslösern laut ADR-0007 |
| R-08 | Keine Lizenz festgelegt | Rechtslage für Beitragende unklar | Entscheidung treffen, bevor Externe mitarbeiten |
| R-09 | Name „WHATZZZ UP?“ (Flo, 06.12.2026, 20:06; früher „Watt-Fahrzeuge“) nur Arbeitstitel, keine Markenrecherche (Klang nahe an bekannten Messenger-Marken, prüfen) | Umbenennung nötig | Recherche vor Domain-Kauf |
| R-10 | Leistungsdaten sind Gesundheitsdaten (DSGVO) | Aufwand ab Backend | Datenschutzkonzept vor Konten und Mehrspieler |
| R-11 | Sprachchat (FR-18): Stimme ist ein personenbezogenes Datum, dazu Kosten, Serverlast und der Umgang mit Fehlverhalten (Stummschalten, Entfernen) | Datenschutz- und Betriebsaufwand, Missbrauch | Technik und Regeln klären, bevor der Sprachchat gebaut wird (Fragen in der Ideenkiste I-03); in das Datenschutzkonzept (R-10) aufnehmen |
| R-12 | Heutige Challenges und Bonus-Tore sind nicht auf Verträglichkeit geprüft (Sprint-Tor verlangt 130 % FTP bei mindestens 100 rpm, Kraft-Tor mindestens 95 % FTP bei höchstens 72 rpm, je mehrere Sekunden); Grenzwerte nach [ADR-0008](../adr/0008-verantwortungsvolle-belastung.md) sind noch nicht festgelegt | Das Spiel könnte Belastungen nahelegen, die nicht vernünftig sind | Grenzwerte fachlich begründen und im Kern prüfen, vor Tests mit Fremden |

# ADR-0001: Browser, Vanilla JS, Vite, Three.js r128

Status: angenommen · Datum: 2026-12-06

## Kontext
Das Spiel soll ohne Installation laufen, Smarttrainer per Web Bluetooth anbinden und in 3D aussehen. Ein Gründer baut es mit KI-Hilfe in wenigen Wochenstunden.

## Entscheidung
Browser-Anwendung in JavaScript (ES-Module) ohne UI-Framework, gebaut mit Vite, 3D mit Three.js, festgeschrieben auf Version r128 (der Prototyp entstand dagegen).

## Folgen
Kein Installationsaufwand, Web Bluetooth nur in Chrome und Edge. Three.js r128 ist alt (Risiko R-05); ein Upgrade ändert Farbverwaltung und Beleuchtung und wird als eigener PR gemacht. Dependabot ignoriert Three-Updates.

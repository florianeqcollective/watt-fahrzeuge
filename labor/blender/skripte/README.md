# Blender-Skripte der Schwanensee-Modelle

Laufen ohne Oberfläche gegen `labor/blender/schwanensee.blend`:

```
blender -b labor/blender/schwanensee.blend --python labor/blender/skripte/<skript>.py
```

| Skript | Inhalt |
|---|---|
| `swlib.py` | Hilfsfunktionen (Materialien, Grundkörper, Umgebungsverdeckung backen); Pfade oben in der Datei anpassen |
| `trees.py` | Laubbaum, kahler Winterbaum, Birke, Fichte, Schneefichte mit Blatt- und Nadelkarten |
| `willow.py` | Trauerweide mit hängenden Ruten |
| `classic.py` | klassisches Set: Ruderboote, Segeljolle, Schwanen-Tretboot, Pavillon, Laterne, Bootshaus, Steinportal |
| `houses.py` | Chalets (`c_house_*`) |
| `villas.py` | futuristische Villen (`f_house_*`) |
| `colors.py` | Holz-, Dach- und Putzfarben |
| `export.py` | Export aller Modelle nach `public/labor/party/modelle/schwanensee.glb` |
| `shot.py` | Kontrollbild einzelner Modelle (`-- name1,name2 datei.png`) |

Schwäne, Bauten der Futur-Fassung, Turm und Felsen (Poly Haven) wurden live über die Blender-Anbindung gebaut; sie liegen fertig in der `.blend`.

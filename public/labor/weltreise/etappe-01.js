// Etappe 1: Rosenheim -> Salzburg. Landschaft, Orte, Seen, Flüsse, Berge und Info-Tafeln.
// Koordinaten [Längengrad, Breitengrad] sind grob von Hand gesetzt (Orientierung, keine Vermessung).
// km bezieht sich auf die Route in route-rosenheim-salzburg.js (gemessen, 96,97 km).

export const STAGE = { id: 'e01', name: 'Rosenheim → Salzburg', from: 'Rosenheim', to: 'Salzburg', next: 'Salzburg → Linz' };

// Landschaftszonen entlang der Strecke: amp = Hügelhöhe (m), forest = Waldanteil (0..1), kind für Farben
export const ZONES = [
  { a: 0, b: 3.5, kind: 'stadt', amp: 4, forest: 0.05 },
  { a: 3.5, b: 20, kind: 'huegel', amp: 15, forest: 0.4 },
  { a: 20, b: 24, kind: 'ort', amp: 6, forest: 0.15 },
  { a: 24, b: 46, kind: 'moor', amp: 7, forest: 0.3 },
  { a: 46, b: 52, kind: 'huegel', amp: 13, forest: 0.35 },
  { a: 52, b: 57, kind: 'stadt', amp: 8, forest: 0.1 },
  { a: 57, b: 85, kind: 'huegel', amp: 18, forest: 0.45 },
  { a: 85, b: 88, kind: 'ort', amp: 3, forest: 0.1 },
  { a: 88, b: 98, kind: 'stadt', amp: 5, forest: 0.05 }
];

// Orte: km-Bereich an der Strecke, Art (stadt = mehrstöckig, dorf = Bauernhäuser), Kirche mit Zwiebelturm bei km
// Ortstafeln: Namen an der echten Route mit OpenStreetMap (Nominatim) abgeglichen, 07.12.2026.
// pop = Einwohnerzahl der Gemeinde, gerundet aus allgemeinem Wissen (nicht amtlich, vor Veröffentlichung prüfen); null = Ortsteil ohne eigene Zahl.
// county = Zeile unter dem Namen wie auf deutschen Ortstafeln; at = Land der Tafel (de gelb, at weiß, vereinfacht).
export const TOWNS = [
  { name: 'Rosenheim', a: 0, b: 3.4, type: 'stadt', church: 0.5, pop: 64000, county: 'Kreisfreie Stadt', land: 'de' },
  { name: 'Stephanskirchen', a: 4.5, b: 5.6, type: 'dorf', church: 5.0, pop: 10500, county: 'Landkreis Rosenheim', land: 'de' },
  { name: 'Söllhuben', a: 8.6, b: 9.4, type: 'dorf', church: 9.0, pop: null, county: 'Landkreis Rosenheim', land: 'de' },
  { name: 'Prien a. Chiemsee', a: 20.8, b: 23.6, type: 'ort', church: 22.3, pop: 10800, county: 'Landkreis Rosenheim', land: 'de' },
  { name: 'Bernau a. Chiemsee', a: 27.6, b: 29.4, type: 'dorf', church: 28.5, pop: 7300, county: 'Landkreis Rosenheim', land: 'de' },
  { name: 'Übersee', a: 36.3, b: 38.0, type: 'dorf', church: 37.2, pop: 5200, county: 'Landkreis Traunstein', land: 'de' },
  { name: 'Grabenstätt', a: 44.8, b: 46.2, type: 'dorf', church: 45.5, pop: 4600, county: 'Landkreis Traunstein', land: 'de' },
  { name: 'Traunstein', a: 52.6, b: 56.6, type: 'stadt', church: 54.6, pop: 21000, county: 'Große Kreisstadt', land: 'de' },
  { name: 'Lauter', a: 63.0, b: 63.7, type: 'dorf', church: 63.3, pop: null, county: 'Landkreis Traunstein', land: 'de' },
  { name: 'Teisendorf', a: 71.0, b: 72.7, type: 'ort', church: 71.8, pop: 9300, county: 'Landkreis Berchtesgadener Land', land: 'de' },
  { name: 'Sillersdorf', a: 80.2, b: 81.0, type: 'dorf', church: 80.6, pop: null, county: 'Gemeinde Saaldorf-Surheim', land: 'de' },
  { name: 'Freilassing', a: 85.0, b: 87.3, type: 'ort', church: 86.4, pop: 17500, county: 'Landkreis Berchtesgadener Land', land: 'de' },
  { name: 'Salzburg', a: 88.4, b: 97.5, type: 'stadt', church: 95.8, pop: 156000, county: 'Land Salzburg · Österreich', land: 'at' }
];

// Seen: Umriss [lon, lat], Wasserspiegel in m ü. NN (Chiemsee 518 m, Simssee 470 m)
export const LAKES = [
  { name: 'Chiemsee', level: 518, poly: [[12.355, 47.865], [12.37, 47.885], [12.40, 47.895], [12.43, 47.89], [12.445, 47.905], [12.47, 47.93], [12.50, 47.94], [12.52, 47.925], [12.535, 47.90], [12.545, 47.875], [12.535, 47.855], [12.51, 47.845], [12.475, 47.84], [12.44, 47.838], [12.41, 47.842], [12.385, 47.845], [12.36, 47.852]] },
  { name: 'Simssee', level: 470, poly: [[12.195, 47.862], [12.215, 47.872], [12.245, 47.885], [12.265, 47.89], [12.27, 47.882], [12.245, 47.872], [12.22, 47.86], [12.20, 47.855]] }
];
// Inseln im Chiemsee
export const ISLANDS = [
  { name: 'Herreninsel', h: 14, poly: [[12.385, 47.866], [12.395, 47.872], [12.41, 47.87], [12.418, 47.862], [12.408, 47.855], [12.39, 47.857]], palace: [12.402, 47.861] },
  { name: 'Fraueninsel', h: 5, poly: [[12.421, 47.8745], [12.426, 47.8755], [12.430, 47.874], [12.426, 47.8725]], church: [12.4255, 47.8743] }
];
// Flüsse als Linienzug [lon, lat] mit Breite (m); kreuzt die Straße, entsteht eine Brücke
export const RIVERS = [
  { name: 'Inn', w: 110, line: [[12.137, 47.83], [12.140, 47.86], [12.142, 47.89]] },
  { name: 'Tiroler Achen', w: 40, line: [[12.475, 47.79], [12.49, 47.82], [12.50, 47.85]] },
  { name: 'Traun', w: 30, line: [[12.645, 47.84], [12.648, 47.87], [12.655, 47.90]] },
  { name: 'Saalach', w: 50, line: [[12.965, 47.79], [12.975, 47.82], [12.99, 47.86]] },
  { name: 'Salzach', w: 80, line: [[13.06, 47.78], [13.05, 47.80], [13.04, 47.815], [13.02, 47.84]] }
];
// Berge (Gipfelhöhe in m), echte Lage grob; dazu füllt der Code Vorberge entlang der Kette auf
export const PEAKS = [
  ['Heuberg', 12.133, 47.718, 1338], ['Wendelstein', 12.014, 47.704, 1838], ['Hochries', 12.250, 47.746, 1569], ['Kampenwand', 12.359, 47.755, 1669],
  ['Geigelstein', 12.401, 47.707, 1808], ['Hochgern', 12.511, 47.737, 1748], ['Hochfelln', 12.562, 47.762, 1674], ['Rauschberg', 12.696, 47.718, 1671],
  ['Sonntagshorn', 12.726, 47.677, 1961], ['Zwiesel', 12.790, 47.745, 1782], ['Hochstaufen', 12.826, 47.765, 1771], ['Predigtstuhl', 12.887, 47.703, 1613],
  ['Untersberg', 12.997, 47.708, 1973], ['Salzburger Hochthron', 13.010, 47.720, 1853], ['Gaisberg', 13.110, 47.805, 1287], ['Watzmann', 12.921, 47.555, 2713],
  ['Hoher Göll', 13.066, 47.594, 2522], ['Stadelhorn', 12.790, 47.620, 2286], ['Loferer Steinberge', 12.630, 47.580, 2512], ['Wilder Kaiser', 12.300, 47.567, 2344],
  ['Zahmer Kaiser', 12.212, 47.616, 1997]
];
// Festung Hohensalzburg auf dem Festungsberg
export const FORTRESS = { lon: 13.0475, lat: 47.7948, top: 542 };

// Info-Tafeln. cat: Etappe, Geschichte, Landschaft, Natur, Kultur, Tipp. Texte von Claude, Fakten aus allgemein bekannten Angaben.
export const POIS = [
  { id: 'start', km: 0.1, cat: 'Etappe', title: 'Etappe 1: Rosenheim → Salzburg', text: '97 km und rund 610 Höhenmeter. Vor dir liegen der Chiemsee, die Chiemgauer Alpen, die Salzstadt Traunstein und die Grenze nach Österreich.' },
  { id: 'rosenheim', km: 0.6, cat: 'Geschichte', title: 'Rosenheim', text: 'Hier mündet die Mangfall in den Inn. Reich wurde die Stadt durch den Salzhandel und die Schifffahrt auf dem Inn. Ab 1810 floss Sole aus Bad Reichenhall in einer Leitung bis in die Saline von Rosenheim.' },
  { id: 'inn', km: 1.4, cat: 'Natur', title: 'Der Inn', text: 'Der Inn entspringt im Engadin in der Schweiz und fließt durch Tirol nach Bayern. In Passau mündet er in die Donau und bringt dort im Mittel mehr Wasser mit als die Donau selbst.' },
  { id: 'eiszeit', km: 5.5, cat: 'Landschaft', title: 'Vom Gletscher geformt', text: 'Die Hügel, Moore und Seen um dich herum hat der Inn-Chiemsee-Gletscher hinterlassen. In der letzten Eiszeit schob er sich aus den Alpen weit ins Vorland; beim Abschmelzen blieben Moränen und Seebecken zurück.' },
  { id: 'simssee', km: 9.3, cat: 'Natur', title: 'Simssee', text: 'Links liegt der Simssee, ebenfalls ein Erbe des Gletschers. Er ist viel kleiner als der Chiemsee und ein beliebter Badesee der Rosenheimer.' },
  { id: 'wendelstein', km: 15.5, cat: 'Landschaft', title: 'Alpenblick', text: 'Rechts im Süden reihen sich die Chiemgauer Alpen. Weit hinten rechts steht der Wendelstein (1.838 m) mit Zahnradbahn und Sternwarte auf dem Gipfel.' },
  { id: 'chiemsee', km: 21.4, cat: 'Landschaft', title: 'Das „Bayerische Meer“', text: 'Der Chiemsee ist mit rund 80 km² der größte See, der ganz in Bayern liegt, und bis zu 73 m tief.' },
  { id: 'herren', km: 23.2, cat: 'Geschichte', title: 'Herrenchiemsee', text: 'Auf der Herreninsel ließ König Ludwig II. ab 1878 ein Schloss nach dem Vorbild von Versailles bauen. Fertig wurde es nie: Nach seinem Tod 1886 wurden die Arbeiten eingestellt.' },
  { id: 'frauen', km: 25.6, cat: 'Kultur', title: 'Fraueninsel', text: 'Auf der kleinen Fraueninsel steht das Kloster Frauenwörth, gegründet im 8. Jahrhundert. Bis heute leben dort Benediktinerinnen. Autos gibt es auf der Insel nicht.' },
  { id: 'kampenwand', km: 28.8, cat: 'Landschaft', title: 'Kampenwand', text: 'Über Bernau thront die Kampenwand (1.669 m), der Hausberg des Chiemgaus. Ihr Gipfelkreuz gehört zu den größten in den bayerischen Alpen.' },
  { id: 'moor', km: 33.0, cat: 'Natur', title: 'Hochmoore', text: 'Südlich des Sees liegen große Hochmoore wie die Kendlmühlfilzen. Ein Moor wächst nur etwa einen Millimeter im Jahr und speichert dabei viel Kohlenstoff.' },
  { id: 'achen', km: 40.2, cat: 'Natur', title: 'Tiroler Achen', text: 'Die Tiroler Achen bringt Geröll aus den Bergen in den Chiemsee. Ihr Delta wächst dadurch Jahr für Jahr weiter in den See und ist ein Schutzgebiet für Wasservögel.' },
  { id: 'halbzeit', km: 48.5, cat: 'Tipp', title: 'Halbzeit!', text: 'Die Hälfte der Etappe ist geschafft. In Zone 2 trainierst du vor allem deine Ausdauer: Das Herz wird kräftiger, die Muskeln lernen, Fett zu verbrennen. Trink einen Schluck.' },
  { id: 'sole', km: 54.0, cat: 'Geschichte', title: 'Salzstadt Traunstein', text: 'Von 1617 bis 1619 wurde eine Soleleitung von Bad Reichenhall nach Traunstein gebaut, rund 30 km lang, mit Pumpwerken über die Hügel. Sie gilt als eine der ältesten Pipelines der Welt.' },
  { id: 'georgi', km: 55.6, cat: 'Kultur', title: 'Georgiritt', text: 'Jedes Jahr am Ostermontag ziehen in Traunstein Hunderte geschmückte Pferde beim Georgiritt hinauf zur Kirche in Ettendorf.' },
  { id: 'ruperti', km: 62.0, cat: 'Geschichte', title: 'Rupertiwinkel', text: 'Du fährst in den Rupertiwinkel, benannt nach dem heiligen Rupert, dem ersten Bischof von Salzburg. Jahrhundertelang gehörte die Gegend zu Salzburg und kam erst Anfang des 19. Jahrhunderts zu Bayern.' },
  { id: 'staufen', km: 69.0, cat: 'Landschaft', title: 'Hochstaufen', text: 'Rechts vorn steht der Hochstaufen (1.771 m) über Bad Reichenhall, dahinter Lattengebirge und Untersberg.' },
  { id: 'zwiebel', km: 76.0, cat: 'Kultur', title: 'Zwiebeltürme', text: 'Die Zwiebeltürme der Dorfkirchen sind typisch für Bayern und Österreich. Die meisten stammen aus der Barockzeit.' },
  { id: 'grenze', km: 87.7, cat: 'Geschichte', title: 'Grenze an der Saalach', text: 'Die Saalach ist hier die Grenze: Willkommen in Österreich! Kurz hinter Salzburg mündet sie in die Salzach.' },
  { id: 'untersberg', km: 90.2, cat: 'Kultur', title: 'Sagenberg Untersberg', text: 'Der Untersberg (bis 1.973 m) ist der Sagenberg der Region. Der Legende nach schläft ein Kaiser im Berg, je nach Erzählung Karl der Große oder Friedrich Barbarossa, und wartet auf seine Rückkehr.' },
  { id: 'salz', km: 93.5, cat: 'Geschichte', title: 'Salz gab den Namen', text: 'Salzburg verdankt seinen Namen dem Salz: Schiffe brachten es auf der Salzach aus dem Süden, und die Stadt verdiente am Zoll. Die Altstadt ist seit 1996 UNESCO-Welterbe.' },
  { id: 'mozart', km: 95.6, cat: 'Kultur', title: 'Mozart und die Festung', text: '1756 wurde hier Wolfgang Amadeus Mozart geboren. Über der Altstadt wacht die Festung Hohensalzburg, begonnen 1077 und eine der größten erhaltenen Burgen Mitteleuropas.' }
];

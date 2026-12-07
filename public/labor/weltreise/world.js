// Weltreise: einmal um die Welt über Land nach China und weiter bis Sydney, Neustart in Alaska (Kevin, 07.12.2026, 13:40). Afrika wird eine eigene Reise.
// Gemieden: Russland/Ukraine, Iran, Afghanistan/Pakistan, Myanmar. Über Land nach China führt jeder Weg durch Xinjiang (Hinweis in I-07).
// Orte mit ungefähren Koordinaten [Längengrad, Breitengrad]. Die Kilometer sind grobe Schätzungen für Radstraßen,
// nicht nachgemessen; nur Etappe 1 (Rosenheim -> Salzburg) ist echt vermessen.
// mode: 'ride' = wird gefahren und zählt, 'ferry' = Fähre, 'flight' = Flug (beide zählen nicht, werden gestrichelt gezeichnet).

export const PLACES = {
  jakarta: ['Jakarta', 106.85, -6.21], yogyakarta: ['Yogyakarta', 110.37, -7.80], surabaya: ['Surabaya', 112.75, -7.25], bali: ['Bali', 115.22, -8.65],
  darwin: ['Darwin', 130.84, -12.46], katherine: ['Katherine', 132.26, -14.47], alicesprings: ['Alice Springs', 133.88, -23.70], uluru: ['Uluru', 131.04, -25.34], cooberpedy: ['Coober Pedy', 134.75, -29.01],
  cluj: ['Cluj-Napoca', 23.594, 46.770], sibiu: ['Sibiu', 24.152, 45.793], curtea: ['Curtea de Argeș', 24.68, 45.14], bukarest: ['Bukarest', 26.10, 44.43],
  tarnowo: ['Weliko Tarnowo', 25.63, 43.08], kasanlak: ['Kasanlak', 25.40, 42.62], edirne: ['Edirne', 26.555, 41.677], batumi: ['Batumi', 41.64, 41.64],
  mestia: ['Mestia', 42.73, 43.05], kutaissi: ['Kutaissi', 42.70, 42.27], nairobi: ['Nairobi', 36.82, -1.29], arusha: ['Arusha', 36.68, -3.37],
  dodoma: ['Dodoma', 35.74, -6.16], mbeya: ['Mbeya', 33.46, -8.90], lilongwe: ['Lilongwe', 33.79, -13.96], lusaka: ['Lusaka', 28.32, -15.39],
  livingstone: ['Livingstone', 25.85, -17.85], kasane: ['Kasane', 25.15, -17.80], maun: ['Maun', 23.42, -19.98], windhoek: ['Windhoek', 17.08, -22.56],
  sossusvlei: ['Sossusvlei', 15.29, -24.73], keetmanshoop: ['Keetmanshoop', 18.13, -26.58], kapstadt: ['Kapstadt', 18.42, -33.92], kap: ['Kap der Guten Hoffnung', 18.47, -34.36],
  franzjosef: ['Franz Josef', 170.18, -43.39], milford: ['Milford Sound', 167.93, -44.67], ushuaia: ['Ushuaia', -68.30, -54.80], torres: ['Torres del Paine', -72.99, -51.0],
  chalten: ['El Chaltén', -72.89, -49.33], villaohiggins: ["Villa O'Higgins", -72.56, -48.47], cochrane: ['Cochrane', -72.57, -47.25], coyhaique: ['Coyhaique', -72.07, -45.57],
  futaleufu: ['Futaleufú', -71.87, -43.18], anchorage: ['Anchorage', -149.90, 61.22], whitehorse: ['Whitehorse', -135.06, 60.72], dawsoncreek: ['Dawson Creek', -120.24, 55.76],
  yosemite: ['Yosemite', -119.54, 37.75], lasvegas: ['Las Vegas', -115.14, 36.17], grandcanyon: ['Grand Canyon', -112.11, 36.06], moab: ['Moab', -109.55, 38.57], brixen: ['Brixen', 11.66, 46.72],
  rosenheim: ['Rosenheim', 12.129, 47.856], salzburg: ['Salzburg', 13.045, 47.80], linz: ['Linz', 14.286, 48.306], wien: ['Wien', 16.373, 48.208],
  budapest: ['Budapest', 19.040, 47.498], belgrad: ['Belgrad', 20.457, 44.787], sofia: ['Sofia', 23.322, 42.698], istanbul: ['Istanbul', 28.978, 41.008],
  ankara: ['Ankara', 32.860, 39.934], goereme: ['Kappadokien', 34.829, 38.643], trabzon: ['Trabzon', 39.717, 41.002], tiflis: ['Tiflis', 44.783, 41.716],
  baku: ['Baku', 49.867, 40.409], aktau: ['Aktau', 51.17, 43.65], chiwa: ['Chiwa', 60.364, 41.378], buchara: ['Buchara', 64.429, 39.775],
  samarkand: ['Samarkand', 66.959, 39.654], taschkent: ['Taschkent', 69.240, 41.299], bischkek: ['Bischkek', 74.570, 42.874], almaty: ['Almaty', 76.946, 43.238],
  uerumqi: ['Ürümqi', 87.617, 43.825], dunhuang: ['Dunhuang', 94.662, 40.142], xian: ["Xi'an", 108.940, 34.341], chengdu: ['Chengdu', 104.066, 30.573],
  kunming: ['Kunming', 102.718, 25.038], luang: ['Luang Prabang', 102.135, 19.886], bangkok: ['Bangkok', 100.502, 13.756], kl: ['Kuala Lumpur', 101.687, 3.139],
  singapur: ['Singapur', 103.820, 1.352], perth: ['Perth', 115.861, -31.952], adelaide: ['Adelaide', 138.601, -34.929], melbourne: ['Melbourne', 144.963, -37.814],
  sydney: ['Sydney', 151.209, -33.869], auckland: ['Auckland', 174.763, -36.848], wellington: ['Wellington', 174.776, -41.287], picton: ['Picton', 174.0, -41.29],
  queenstown: ['Queenstown', 168.663, -45.031], puntaarenas: ['Punta Arenas', -70.917, -53.163], calafate: ['El Calafate', -72.265, -50.338], bariloche: ['Bariloche', -71.31, -41.133],
  santiago: ['Santiago de Chile', -70.669, -33.449], mendoza: ['Mendoza', -68.845, -32.889], salta: ['Salta', -65.423, -24.782], uyuni: ['Uyuni', -66.825, -20.460],
  lapaz: ['La Paz', -68.119, -16.490], cusco: ['Cusco', -71.967, -13.532], lima: ['Lima', -77.043, -12.046], jasper: ['Jasper', -118.082, 52.873],
  banff: ['Banff', -115.571, 51.178], vancouver: ['Vancouver', -123.121, 49.283], seattle: ['Seattle', -122.332, 47.606], sanfrancisco: ['San Francisco', -122.419, 37.775],
  saltlake: ['Salt Lake City', -111.891, 40.761], denver: ['Denver', -104.990, 39.739], chicago: ['Chicago', -87.630, 41.878], niagara: ['Niagarafälle', -79.038, 43.096],
  newyork: ['New York', -74.006, 40.713], lissabon: ['Lissabon', -9.139, 38.722], madrid: ['Madrid', -3.704, 40.417], barcelona: ['Barcelona', 2.173, 41.385],
  nizza: ['Nizza', 7.262, 43.710], mailand: ['Mailand', 9.190, 45.464], stelvio: ['Stilfser Joch', 10.453, 46.529], meran: ['Meran', 11.159, 46.669], innsbruck: ['Innsbruck', 11.404, 47.269]
};

// Abschnitte der Reise (Region, Highlight in einem Satz)
export const REGIONS = [
  { id: 'europa', name: 'Europa: Alpen, Donau, Karpaten, Balkan', col: '#2fd5ff' },
  { id: 'kaukasus', name: 'Anatolien und Kaukasus', col: '#ffd21f' },
  { id: 'seide', name: 'Seidenstraße und Zentralasien', col: '#ff9a1f' },
  { id: 'china', name: 'China', col: '#ff4d4d' },
  { id: 'suedost', name: 'Südostasien und Indonesien', col: '#46d36b' },
  { id: 'australien', name: 'Australien bis Sydney', col: '#c04dff' },
  { id: 'nord', name: 'Alaska und Kanada', col: '#9be7ff' },
  { id: 'usa', name: 'USA: Pazifik bis New York', col: '#ff2e9a' },
  { id: 'heim', name: 'Heimweg: Iberien, Riviera, Dolomiten', col: '#ffb3c7' }
];

// [von, nach, km, mode, region, Highlight]
const S = [
  ['rosenheim', 'salzburg', 97, 'ride', 'europa', 'Chiemsee, Chiemgauer Alpen, Grenze an der Saalach'],
  ['salzburg', 'linz', 135, 'ride', 'europa', 'Salzkammergut-Vorland, Mondsee und Attersee'],
  ['linz', 'wien', 190, 'ride', 'europa', 'Wachau mit Stift Melk und Weinbergen'],
  ['wien', 'budapest', 250, 'ride', 'europa', 'Donau über Bratislava zum Donauknie'],
  ['budapest', 'cluj', 450, 'ride', 'europa', 'Puszta, dann hinauf nach Siebenbürgen'],
  ['cluj', 'sibiu', 180, 'ride', 'europa', 'Siebenbürger Hügel und Kirchenburgen'],
  ['sibiu', 'curtea', 150, 'ride', 'europa', 'Transfogarascher Hochstraße bis auf 2.042 m'],
  ['curtea', 'bukarest', 150, 'ride', 'europa', 'Karpatenvorland in die Walachei'],
  ['bukarest', 'tarnowo', 230, 'ride', 'europa', 'Über die Donau zur Zarenstadt Weliko Tarnowo'],
  ['tarnowo', 'kasanlak', 100, 'ride', 'europa', 'Schipka-Pass im Balkangebirge, Rosental'],
  ['kasanlak', 'edirne', 220, 'ride', 'europa', 'Thrakische Ebene'],
  ['edirne', 'istanbul', 240, 'ride', 'europa', 'Nach Istanbul, mit der Fähre über den Bosporus nach Asien'],
  ['istanbul', 'ankara', 450, 'ride', 'kaukasus', 'Anatolisches Hochland'],
  ['ankara', 'goereme', 300, 'ride', 'kaukasus', 'Feenkamine und Höhlenstädte in Kappadokien'],
  ['goereme', 'trabzon', 700, 'ride', 'kaukasus', 'Pontisches Gebirge, hinunter ans Schwarze Meer'],
  ['trabzon', 'batumi', 200, 'ride', 'kaukasus', 'Teegärten an der Schwarzmeerküste'],
  ['batumi', 'mestia', 230, 'ride', 'kaukasus', 'In den Großen Kaukasus nach Swanetien'],
  ['mestia', 'kutaissi', 180, 'ride', 'kaukasus', 'Wehrtürme und Enguri-Schlucht'],
  ['kutaissi', 'tiflis', 230, 'ride', 'kaukasus', 'Über den Rikoti-Pass nach Tiflis'],
  ['tiflis', 'baku', 550, 'ride', 'kaukasus', 'Weinland Kachetien, Halbwüste am Kaspischen Meer'],
  ['baku', 'aktau', 0, 'ferry', 'seide', 'Fähre über das Kaspische Meer'],
  ['aktau', 'chiwa', 1100, 'ride', 'seide', 'Ustjurt-Plateau, Steppe ohne Ende'],
  ['chiwa', 'buchara', 450, 'ride', 'seide', 'Kysylkum-Wüste zwischen zwei Oasenstädten'],
  ['buchara', 'samarkand', 280, 'ride', 'seide', 'Registan in Samarkand'],
  ['samarkand', 'taschkent', 300, 'ride', 'seide', 'Baumwollland im Syrdarja-Tal'],
  ['taschkent', 'bischkek', 600, 'ride', 'seide', 'Am Rand des Tian Shan'],
  ['bischkek', 'almaty', 240, 'ride', 'seide', 'Schneeberge des Transili-Alatau'],
  ['almaty', 'uerumqi', 1050, 'ride', 'china', 'Grenze bei Chorgos, Sayram-See'],
  ['uerumqi', 'dunhuang', 1150, 'ride', 'china', 'Turpan-Senke und Gobi'],
  ['dunhuang', 'xian', 1750, 'ride', 'china', 'Hexi-Korridor, Ende der Großen Mauer bei Jiayuguan'],
  ['xian', 'chengdu', 750, 'ride', 'china', 'Qinling-Gebirge, Land der Pandas'],
  ['chengdu', 'kunming', 1100, 'ride', 'china', 'Yunnan-Hochland'],
  ['kunming', 'luang', 1000, 'ride', 'suedost', 'Regenwaldberge nach Laos'],
  ['luang', 'bangkok', 1000, 'ride', 'suedost', 'Mekong und Reisfelder'],
  ['bangkok', 'kl', 1450, 'ride', 'suedost', 'Malaiische Halbinsel'],
  ['kl', 'singapur', 350, 'ride', 'suedost', 'Bis an die Südspitze des Festlands'],
  ['singapur', 'jakarta', 0, 'ferry', 'suedost', 'Schiff nach Java'],
  ['jakarta', 'yogyakarta', 560, 'ride', 'suedost', 'Vulkane und Reisterrassen auf Java, Borobudur'],
  ['yogyakarta', 'surabaya', 330, 'ride', 'suedost', 'Am Merapi vorbei nach Ostjava'],
  ['surabaya', 'bali', 420, 'ride', 'suedost', 'Ijen-Krater, kurze Fähre nach Bali'],
  ['bali', 'darwin', 0, 'flight', 'australien', 'Flug nach Nordaustralien'],
  ['darwin', 'katherine', 320, 'ride', 'australien', 'Tropisches Top End'],
  ['katherine', 'alicesprings', 1180, 'ride', 'australien', 'Stuart Highway durchs Outback'],
  ['alicesprings', 'uluru', 450, 'ride', 'australien', 'Roter Sand bis zum Uluru'],
  ['uluru', 'cooberpedy', 740, 'ride', 'australien', 'Opalstadt mit Häusern unter der Erde'],
  ['cooberpedy', 'adelaide', 850, 'ride', 'australien', 'Salzseen und Flinders Ranges'],
  ['adelaide', 'melbourne', 900, 'ride', 'australien', 'Great Ocean Road, Twelve Apostles'],
  ['melbourne', 'sydney', 950, 'ride', 'australien', 'Küste von Victoria und New South Wales, Ziel Sydney'],
  ['sydney', 'anchorage', 0, 'flight', 'nord', 'Flug über den Pazifik, Neustart in Alaska'],
  ['anchorage', 'whitehorse', 1150, 'ride', 'nord', 'Tundra, Elche, Wrangell-Berge'],
  ['whitehorse', 'dawsoncreek', 1450, 'ride', 'nord', 'Alaska Highway'],
  ['dawsoncreek', 'jasper', 420, 'ride', 'nord', 'In die Rocky Mountains'],
  ['jasper', 'banff', 290, 'ride', 'nord', 'Icefields Parkway mit Gletschern'],
  ['banff', 'vancouver', 850, 'ride', 'nord', 'Durch die Rockies an den Pazifik'],
  ['vancouver', 'seattle', 230, 'ride', 'usa', 'Grenze zwischen Kanada und USA'],
  ['seattle', 'sanfrancisco', 1350, 'ride', 'usa', 'Pazifikküste mit Mammutbäumen, Golden Gate'],
  ['sanfrancisco', 'yosemite', 300, 'ride', 'usa', 'Granitwände im Yosemite-Tal'],
  ['yosemite', 'lasvegas', 650, 'ride', 'usa', 'Tioga-Pass und Death Valley'],
  ['lasvegas', 'grandcanyon', 450, 'ride', 'usa', 'Zion und Grand Canyon'],
  ['grandcanyon', 'moab', 550, 'ride', 'usa', 'Monument Valley, Arches'],
  ['moab', 'denver', 600, 'ride', 'usa', 'Independence Pass auf 3.687 m'],
  ['denver', 'chicago', 1600, 'ride', 'usa', 'Great Plains'],
  ['chicago', 'niagara', 850, 'ride', 'usa', 'Große Seen bis zu den Niagarafällen'],
  ['niagara', 'newyork', 650, 'ride', 'usa', 'Hudson-Tal nach Manhattan'],
  ['newyork', 'lissabon', 0, 'flight', 'heim', 'Flug über den Atlantik'],
  ['lissabon', 'madrid', 630, 'ride', 'heim', 'Alentejo und Meseta'],
  ['madrid', 'barcelona', 620, 'ride', 'heim', 'Aragonien ans Mittelmeer'],
  ['barcelona', 'nizza', 650, 'ride', 'heim', 'Pyrenäen-Ausläufer, Camargue, Côte d’Azur'],
  ['nizza', 'mailand', 320, 'ride', 'heim', 'Ligurische Riviera'],
  ['mailand', 'stelvio', 220, 'ride', 'heim', 'Comer See und Auffahrt zum Stilfser Joch (2.757 m)'],
  ['stelvio', 'meran', 80, 'ride', 'heim', 'Abfahrt durch den Vinschgau'],
  ['meran', 'brixen', 160, 'ride', 'heim', 'Über das Sellajoch durch die Dolomiten'],
  ['brixen', 'innsbruck', 80, 'ride', 'heim', 'Über den Brenner'],
  ['innsbruck', 'rosenheim', 110, 'ride', 'heim', 'Inntal heim nach Rosenheim, Weltumrundung geschafft']
];

export const STAGES = S.map(([from, to, km, mode, region, hi], i) => ({ i, from, to, km, mode, region, hi, built: i === 0 }));

// Vereinfachte Umrisse der Kontinente (eigene, grobe Zeichnung für die Spielkarte, kein Kartenmaterial Dritter)
export const LAND = [
  // Nordamerika
  [[-168, 66], [-162, 70], [-140, 70], [-125, 70], [-95, 72], [-80, 73], [-62, 66], [-55, 52], [-66, 45], [-70, 42], [-76, 38], [-81, 31], [-80, 25], [-82, 27], [-85, 30], [-90, 29], [-97, 27], [-97, 22], [-94, 18], [-88, 21], [-87, 15], [-83, 10], [-79, 9], [-80, 7], [-85, 10], [-92, 15], [-105, 20], [-110, 24], [-114, 31], [-117, 32], [-121, 35], [-124, 40], [-124, 46], [-130, 54], [-140, 60], [-152, 59], [-160, 56], [-165, 60]],
  // Grönland
  [[-55, 60], [-43, 60], [-22, 70], [-18, 77], [-30, 83], [-60, 82], [-72, 78], [-58, 70]],
  // Südamerika
  [[-79, 9], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-35, -5], [-39, -15], [-48, -26], [-58, -35], [-63, -42], [-66, -50], [-69, -55], [-74, -52], [-75, -45], [-73, -35], [-71, -25], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-77, 7]],
  // Afrika
  [[-17, 21], [-16, 28], [-9, 32], [-6, 36], [10, 37], [20, 32], [32, 31], [34, 28], [43, 12], [51, 12], [45, 2], [40, -5], [40, -15], [35, -24], [32, -29], [27, -34], [19, -35], [17, -29], [12, -17], [13, -6], [9, 0], [9, 4], [3, 6], [-8, 5], [-13, 8], [-17, 14]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // Eurasien
  [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [45, 68], [60, 70], [70, 73], [80, 73], [100, 78], [115, 73], [140, 72], [160, 70], [180, 68], [180, 65], [170, 60], [163, 58], [156, 51], [143, 59], [137, 54], [140, 48], [132, 43], [129, 35], [127, 39], [121, 39], [122, 31], [119, 25], [110, 21], [106, 18], [109, 12], [105, 9], [100, 13], [100, 6], [103, 1], [98, 8], [98, 16], [94, 17], [91, 23], [87, 21], [80, 15], [77, 8], [73, 17], [70, 22], [67, 25], [57, 25], [56, 27], [52, 27], [48, 30], [50, 26], [56, 24], [59, 22], [55, 17], [43, 13], [39, 21], [35, 28], [34, 31], [36, 36], [30, 36], [27, 37], [26, 40], [23, 40], [24, 37], [22, 37], [19, 40], [13, 45], [12, 44], [16, 41], [16, 38], [12, 38], [8, 44], [3, 43], [0, 39], [-2, 37], [-6, 36]],
  [[-5, 50], [1, 51], [2, 53], [-2, 56], [-3, 58.6], [-6, 58], [-5, 55], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55]],
  [[-24, 64], [-14, 64], [-15, 66], [-22, 66.5]],
  [[130, 31], [132, 34], [135, 34], [140, 35], [141, 38], [142, 40], [140, 41], [141, 43], [145, 44], [141, 45.5], [139, 42], [139, 39], [136, 36], [133, 35], [130, 34]],
  [[95, 5], [98, 4], [104, -2], [106, -6], [102, -4], [96, 2]],
  [[109, 1], [111, -3], [116, -4], [119, 1], [117, 7], [113, 3]],
  [[105, -6], [114, -7], [114, -8.5], [106, -7]],
  [[131, -1], [141, -2], [150, -10], [141, -9], [137, -5]],
  [[120, 18], [122, 18], [126, 7], [122, 7]],
  // Australien, Tasmanien, Neuseeland
  [[114, -22], [114, -34], [118, -35], [123, -34], [131, -31], [135, -35], [138, -35], [140, -38], [146, -39], [150, -37], [153, -32], [153, -25], [146, -19], [142, -11], [136, -12], [131, -11], [126, -14], [122, -18]],
  [[145, -41], [148, -41], [148, -43], [146, -43.5]],
  [[173, -35], [175, -37], [178, -38], [175, -41.5], [174, -39]],
  [[172, -41], [174, -41.5], [171, -44], [169, -46.5], [166.5, -46], [168, -44]]
];
// Binnenmeere, die über das Land gezeichnet werden
export const WATER = [
  [[28, 41], [28, 44], [30, 46], [33, 46], [37, 47], [39, 47], [38, 45], [41, 42], [36, 41.5], [31, 41.2]],
  [[47, 45], [50, 47], [53, 47], [53, 42], [54, 38], [53, 37], [49, 38], [50, 40.5], [47, 43]],
  [[10, 54], [14, 54], [21, 55], [21, 57], [24, 57], [24, 59], [30, 60], [23, 60], [21, 62], [25, 65], [22, 66], [17, 62], [19, 59], [16, 56], [12, 56]]
];

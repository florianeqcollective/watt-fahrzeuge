// Info-Tafeln für die Deutschlandreise (Texte von Claude, Fakten aus allgemein bekannten Angaben).
// PLACE: Schlüssel = Ortsname wie in OpenStreetMap; erscheint am Kilometer des Ortes, wenn er an der Route liegt.
// SPOTS: feste Stellen [lon, lat]; erscheinen am nächsten Routenpunkt, wenn er höchstens 5 km entfernt ist.
export const PLACE = {
  'Flensburg': ['Geschichte', 'Flensburg', 'Flensburg ist die nördlichste Stadt Deutschlands, mit Hafen an der Flensburger Förde. Durch den Handel mit Westindien wurde sie zur Rumstadt; bekannt ist sie heute auch für das Kraftfahrt-Bundesamt.'],
  'Schleswig': ['Geschichte', 'Wikinger in Haithabu', 'Am Rand von Schleswig lag Haithabu, im frühen Mittelalter einer der wichtigsten Handelsplätze der Wikinger. Seit 2018 ist es zusammen mit dem Danewerk UNESCO-Welterbe.'],
  'Rendsburg': ['Geschichte', 'Nord-Ostsee-Kanal', 'In Rendsburg quert der Nord-Ostsee-Kanal, die meistbefahrene künstliche Seewasserstraße der Welt. Unter der Eisenbahn-Hochbrücke gleitet eine der wenigen Schwebefähren der Welt über den Kanal.'],
  'Neumünster': ['Geschichte', 'Neumünster', 'Neumünster war lange eine Stadt der Tuchmacher und Lederfabriken. Heute liegt sie mitten im Land zwischen Nord- und Ostsee.'],
  'Hamburg': ['Kultur', 'Hamburg', 'Hamburg ist mit rund 1,9 Millionen Menschen die zweitgrößte Stadt Deutschlands. Der Hafen an der Elbe gehört zu den größten Europas, die Speicherstadt ist UNESCO-Welterbe.'],
  'Lüneburg': ['Geschichte', 'Salz aus Lüneburg', 'Lüneburg wurde mit Salz reich: Die Saline lieferte rund tausend Jahre lang das „weiße Gold“. Weil darunter Salz abgebaut wurde, senkt sich in Teilen der Altstadt bis heute der Boden.'],
  'Wilsede': ['Natur', 'Lüneburger Heide', 'Die Heide ist eine vom Menschen geschaffene Landschaft: Jahrhundertelang hielten Heidschnucken die Flächen frei. Im August blüht die Besenheide lila.'],
  'Celle': ['Kultur', 'Fachwerk in Celle', 'Celle hat eine der größten geschlossenen Fachwerk-Altstädte Europas mit rund 500 Häusern. Das Schloss war Residenz der Herzöge von Braunschweig-Lüneburg.'],
  'Hannover': ['Kultur', 'Hannover', 'Hannover ist die Landeshauptstadt Niedersachsens. Die Herrenhäuser Gärten gehören zu den bedeutendsten Barockgärten Europas.'],
  'Hildesheim': ['Kultur', 'Tausendjähriger Rosenstock', 'Dom und Michaeliskirche in Hildesheim sind UNESCO-Welterbe. Am Dom wächst der „Tausendjährige Rosenstock“, der als ältester Rosenstock der Welt gilt.'],
  'Göttingen': ['Kultur', 'Gänseliesel', 'Göttingen ist eine Universitätsstadt, an der mehr als 40 Nobelpreisträger studiert oder gelehrt haben. Frisch gebackene Doktoren küssen das Gänseliesel auf dem Marktbrunnen.'],
  'Kassel': ['Kultur', 'Brüder Grimm und Herkules', 'In Kassel sammelten die Brüder Grimm viele ihrer Märchen. Über der Stadt thront der Herkules im Bergpark Wilhelmshöhe, seit 2013 UNESCO-Welterbe; alle fünf Jahre findet die documenta statt.'],
  'Fulda': ['Geschichte', 'Fulda und Bonifatius', 'Fulda geht auf ein Kloster zurück, das 744 gegründet wurde. Im Dom liegt der heilige Bonifatius begraben, der „Apostel der Deutschen“.'],
  'Würzburg': ['Kultur', 'Würzburger Residenz', 'Die Residenz ist UNESCO-Welterbe. Über ihrem Treppenhaus spannt sich eines der größten Deckenfresken der Welt, gemalt von Giovanni Battista Tiepolo.'],
  'Rothenburg ob der Tauber': ['Geschichte', 'Rothenburg', 'Rothenburg gilt als Inbegriff einer mittelalterlichen Stadt. Auf der fast vollständig erhaltenen Stadtmauer kann man rund um die Altstadt gehen.'],
  'Dinkelsbühl': ['Geschichte', 'Dinkelsbühl', 'Dinkelsbühl blieb im Zweiten Weltkrieg nahezu unzerstört. Jedes Jahr erinnert die „Kinderzeche“ an eine Sage aus dem Dreißigjährigen Krieg.'],
  'Nördlingen': ['Natur', 'Ein Krater aus dem All', 'Nördlingen liegt mitten im Ries, einem Krater, den ein Asteroid vor etwa 15 Millionen Jahren schlug. Die Kirche St. Georg ist aus Suevit gebaut, einem Gestein aus dem Einschlag mit winzigen Diamanten.'],
  'Donauwörth': ['Natur', 'An der Donau', 'In Donauwörth mündet die Wörnitz in die Donau. Die Donau fließt durch zehn Länder bis ins Schwarze Meer.'],
  'Augsburg': ['Geschichte', 'Fuggerei', 'Augsburg wurde vor über 2.000 Jahren von den Römern gegründet. Die Fuggerei ist die älteste bestehende Sozialsiedlung der Welt; die Jahresmiete beträgt bis heute 0,88 Euro.'],
  'Landsberg am Lech': ['Kultur', 'Landsberg am Lech', 'Mitten in der Altstadt rauscht das Lechwehr. Das Bayertor gilt als eines der schönsten gotischen Stadttore Süddeutschlands.'],
  'Schongau': ['Geschichte', 'Schongau', 'Schongau liegt auf einem Hügel über dem Lech und ist noch von einer weitgehend erhaltenen Stadtmauer umgeben.'],
  'Steingaden': ['Kultur', 'Wieskirche', 'Nahe Steingaden steht die Wieskirche, eine Wallfahrtskirche im Rokoko-Stil und UNESCO-Welterbe.'],
  'Füssen': ['Kultur', 'Füssen und die Königsschlösser', 'Füssen gilt als höchstgelegene Stadt Bayerns. Ganz in der Nähe stehen die Schlösser Neuschwanstein und Hohenschwangau.']
};
export const SPOTS = [
  [9.70, 54.55, 'Natur', 'Die Schlei', 'Die Schlei ist ein schmaler Meeresarm der Ostsee, der sich rund 40 km tief ins Land zieht.'],
  [9.75, 54.20, 'Landschaft', 'Knicks', 'Die Wallhecken heißen hier Knicks. Sie schützen die Felder vor dem Wind; in Schleswig-Holstein gibt es Zehntausende Kilometer davon.'],
  [10.00, 53.53, 'Natur', 'Die Elbe', 'Die Elbe entspringt im Riesengebirge in Tschechien und fließt nach gut 1.090 km in die Nordsee.'],
  [9.90, 51.95, 'Landschaft', 'Leinebergland', 'Zwischen Hildesheim und Göttingen folgt die Strecke dem Leinetal; links und rechts steigen bewaldete Höhenzüge auf.'],
  [9.95, 50.45, 'Landschaft', 'Rhön', 'Die Rhön heißt „Land der offenen Fernen“. Auf der Wasserkuppe, mit 950 m der höchste Berg Hessens, begann in den 1920er-Jahren der Segelflug.'],
  [10.05, 49.90, 'Kultur', 'Frankenwein', 'Am Main wächst Frankenwein. Typisch ist der Bocksbeutel, eine bauchige, flache Flasche.'],
  [10.20, 49.35, 'Kultur', 'Romantische Straße', 'Die Romantische Straße führt von Würzburg nach Füssen. Als Ferienstraße gibt es sie seit 1950.'],
  [10.88, 48.25, 'Geschichte', 'Lechfeld', 'Südlich von Augsburg liegt das Lechfeld. Hier besiegte König Otto I. im Jahr 955 die Ungarn.'],
  [10.89, 47.75, 'Landschaft', 'Alpenblick', 'Bei klarer Sicht siehst du jetzt die Ammergauer und Allgäuer Alpen am Horizont.'],
  [10.70, 47.60, 'Natur', 'Forggensee', 'Der Forggensee bei Füssen ist ein Stausee des Lechs. Im Winter wird er abgelassen, im Sommer gefüllt.']
];
// Kurze Tipps zur Halbzeit jeder Etappe (Zone 2)
export const TIPS = [
  'In Zone 2 lernt der Körper, Fett als Brennstoff zu nutzen. Gleichmäßig bleiben lohnt sich mehr als kurze Spitzen.',
  'Trink alle 15 bis 20 Minuten ein paar Schlucke, auch wenn du noch keinen Durst hast.',
  'Locker bleiben: Wenn du dich noch unterhalten könntest, bist du genau richtig.',
  'Eine runde Kadenz um 85 bis 95 schont die Knie und hält die Beine frisch.',
  'Halbzeit! Schultern lockern, Hände entspannen, weiter gleichmäßig treten.',
  'Lange ruhige Fahrten bauen die Ausdauer auf, auf der später jede schnelle Einheit steht.'
];

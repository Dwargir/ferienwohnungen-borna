/*
  Orte für die Karte „Umgebung“.
  Im Betrieb kommen sie aus inhalt.json (Admin, Reiter „Umgebung“); hier stehen die Standardwerte.
  Entfernungen: Wegstrecke ab Robert-Koch-Straße 26 (OpenStreetMap-Routing, Dezember 2026), gerundet.
*/
export interface Ort {
  art: string;
  name: string;
  text: string;
  weg: string;
  lat: number;
  lon: number;
}

type Roh = { art: string; name: string; text: string; weg: string; lage: string };

const NAH: Roh[] = [
  {"art": "Einkaufen", "name": "Netto mit Bäcker", "text": "Lebensmittel und frische Brötchen", "weg": "600 m · 8 Min. zu Fuß", "lage": "51.13361, 12.49971"},
  {"art": "Einkaufen", "name": "EDEKA", "text": "Großer Supermarkt mit Bäcker", "weg": "1,3 km · 18 Min. zu Fuß", "lage": "51.12540, 12.49539"},
  {"art": "Einkaufen", "name": "Tankstelle", "text": "An der Leipziger Straße", "weg": "200 m · 3 Min. zu Fuß", "lage": "51.13241, 12.50576"},
  {"art": "Essen und Trinken", "name": "Café 1880 bei Schusters", "text": "Kuchen, Eis und Kaffee", "weg": "350 m · 5 Min. zu Fuß", "lage": "51.13144, 12.49900"},
  {"art": "Essen und Trinken", "name": "Inari", "text": "Vietnamesisches Restaurant am Königsplatz", "weg": "1,3 km · 18 Min. zu Fuß", "lage": "51.12374, 12.50238"},
  {"art": "Essen und Trinken", "name": "Athos", "text": "Griechisches Restaurant am Markt", "weg": "1,4 km · 18 Min. zu Fuß", "lage": "51.12385, 12.49755"},
  {"art": "Essen und Trinken", "name": "Toscana", "text": "Italienisches Restaurant, Bahnhofstraße", "weg": "2,0 km · 27 Min. zu Fuß", "lage": "51.12050, 12.49100"},
  {"art": "Ansehen", "name": "Breiter Teich", "text": "Spazierweg am Wasser, Park und Spielplatz", "weg": "1,0 km · 13 Min. zu Fuß", "lage": "51.12700, 12.49598"},
  {"art": "Ansehen", "name": "Emmauskirche", "text": "Romanische Kirche, 2007 von Heuersdorf nach Borna versetzt", "weg": "1,3 km · 18 Min. zu Fuß", "lage": "51.12528, 12.49712"},
  {"art": "Ansehen", "name": "Markt und Altstadt", "text": "Geschäfte, Stadtmuseum und Apotheke", "weg": "1,4 km · 19 Min. zu Fuß", "lage": "51.12305, 12.49660"},
  {"art": "Praktisch", "name": "Klinikum und Ärztehaus", "text": "Mit Apotheke", "weg": "800 m · 11 Min. zu Fuß", "lage": "51.13413, 12.50365"},
  {"art": "Praktisch", "name": "Schwimmhalle Jahnbad", "text": "Hallenbad", "weg": "2,6 km · 5 Min. mit dem Auto", "lage": "51.12287, 12.48449"},
  {"art": "Praktisch", "name": "Bahnhof Borna", "text": "S-Bahn nach Leipzig", "weg": "2,7 km · 5 Min. mit dem Auto", "lage": "51.11798, 12.48634"},
];

const AUSFLUEGE: Roh[] = [
  {"art": "Seen", "name": "Harthsee", "text": "Badestrand in Neukirchen", "weg": "7 km · 13 Min.", "lage": "51.09016, 12.53675"},
  {"art": "Seen", "name": "Hainer See", "text": "Sandstrand an der Lagune Kahnsdorf", "weg": "10 km · 15 Min.", "lage": "51.16880, 12.43859"},
  {"art": "Seen", "name": "Haselbacher See", "text": "Baden und Spazieren bei Regis-Breitingen", "weg": "13 km · 18 Min.", "lage": "51.08712, 12.39184"},
  {"art": "Seen", "name": "Störmthaler See", "text": "Sandstrand und Radweg rund um den See", "weg": "16 km · 16 Min.", "lage": "51.22223, 12.44149"},
  {"art": "Ausflugsziele", "name": "Burg Gnandstein", "text": "Mittelalterliche Burg mit Museum", "weg": "17 km · 22 Min.", "lage": "51.01832, 12.57583"},
  {"art": "Ausflugsziele", "name": "Schloss Altenburg", "text": "Residenzschloss in der Skatstadt", "weg": "19 km · 24 Min.", "lage": "50.98837, 12.43891"},
  {"art": "Ausflugsziele", "name": "Bergbau-Technik-Park", "text": "Riesige Bagger aus dem Tagebau", "weg": "22 km · 27 Min.", "lage": "51.24652, 12.42109"},
  {"art": "Ausflugsziele", "name": "Kanupark Markkleeberg", "text": "Wildwasseranlage am Markkleeberger See", "weg": "25 km · 25 Min.", "lage": "51.25780, 12.42677"},
  {"art": "Ausflugsziele", "name": "Belantis", "text": "Freizeitpark mit Achterbahnen", "weg": "26 km · 25 Min.", "lage": "51.25174, 12.31532"},
  {"art": "Leipzig", "name": "Völkerschlachtdenkmal", "text": "Aussicht über die ganze Stadt", "weg": "28 km · 29 Min.", "lage": "51.31237, 12.41327"},
  {"art": "Leipzig", "name": "Leipzig Innenstadt", "text": "Altstadt, Museen, Geschäfte und der Zoo", "weg": "31 km · 33 Min.", "lage": "51.34050, 12.37470"},
];

// „51.13211, 12.50390“ -> [51.13211, 12.5039]; alles andere wird übergangen
function leseLage(v: unknown): [number, number] | null {
  const m = typeof v === 'string' ? v.trim().match(/^(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)$/) : null;
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function zuOrt(x: unknown): Ort | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  const lage = leseLage(r.lage);
  const t = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (!lage || !t(r.name)) return null;
  return { art: t(r.art) || 'Weitere Orte', name: t(r.name), text: t(r.text), weg: t(r.weg), lat: lage[0], lon: lage[1] };
}

const orte = (liste: unknown[]) => liste.map(zuOrt).filter((o): o is Ort => o !== null);

export const umgebung = {
  titel: "Umgebung",
  einleitung: "Tippen Sie auf eine Nummer in der Karte oder auf einen Ort in der Liste. Dann sehen Sie, was dort ist und wie weit es von den Wohnungen entfernt ist.",
  bild: { src: '/bilder/haus-borna-stadtpark.jpg', titel: 'Fontäne am Breiten Teich in Borna' } as { src: string; titel: string } | null,
  haus: [51.13211, 12.5039] as [number, number],
  nah: orte(NAH),
  ausfluege: orte(AUSFLUEGE),
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function uebernehmeUmgebung(u: any) {
  if (!u || typeof u !== 'object') return;
  if (typeof u.titel === 'string' && u.titel.trim()) umgebung.titel = u.titel.trim();
  if (typeof u.einleitung === 'string' && u.einleitung.trim()) umgebung.einleitung = u.einleitung.trim();
  umgebung.haus = leseLage(u.haus_lage) ?? umgebung.haus;
  if (Array.isArray(u.bild)) {
    const b = u.bild[0];
    umgebung.bild = b && typeof b.datei === 'string' && /^[a-z0-9._-]+$/i.test(b.datei) ? { src: `/bilder/${b.datei}`, titel: typeof b.text === 'string' ? b.text : '' } : null;
  }
  if (Array.isArray(u.nah)) umgebung.nah = orte(u.nah);
  if (Array.isArray(u.ausfluege)) umgebung.ausfluege = orte(u.ausfluege);
}

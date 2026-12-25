import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import KontaktWege from '../components/KontaktWege';
import { KONTAKT } from '../data/wohnungen';
import { umgebung } from '../data/umgebung';
import type { Ort } from '../data/umgebung';

// Die Kartentechnik wird nur auf dieser Seite geladen
const Karte = lazy(() => import('../components/Karte'));

const FARBEN = ['#2f6f7e', '#a4502f', '#566438', '#5b4a7a', '#7a5a14', '#1f3d3a'];

const BEREICHE = [
  { id: 'nah', name: 'In Borna' },
  { id: 'ausfluege', name: 'Ausflüge' },
] as const;

function route(o: Ort) {
  const start = encodeURIComponent(`${KONTAKT.strasse}, ${KONTAKT.ort}`);
  return `https://www.google.com/maps/dir/?api=1&origin=${start}&destination=${o.lat},${o.lon}`;
}

export default function UmgebungPage() {
  const [bereich, setBereich] = useState<'nah' | 'ausfluege'>('nah');
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const kartenFeld = useRef<HTMLDivElement>(null);

  // Orte nach Gruppen ordnen und durchnummerieren – die Nummern stehen auch in der Karte
  const gruppen = useMemo(() => {
    const arten = [...new Set(umgebung[bereich].map((o) => o.art))];
    let nr = 0;
    return arten.map((art, i) => ({
      art,
      farbe: FARBEN[i % FARBEN.length],
      orte: umgebung[bereich].filter((o) => o.art === art).map((o) => ({ ...o, nr: ++nr, farbe: FARBEN[i % FARBEN.length] })),
    }));
  }, [bereich]);
  const orte = useMemo(() => gruppen.flatMap((g) => g.orte), [gruppen]);

  const ausListe = (nr: number) => {
    setGewaehlt(nr === gewaehlt ? null : nr);
    // Am Handy steht die Karte über der Liste: wieder ins Bild holen
    if (window.matchMedia('(max-width: 1023px)').matches) kartenFeld.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12">
      <h1 className="text-4xl sm:text-5xl">{umgebung.titel}</h1>
      <p className="mt-4 max-w-[38rem] text-lg">{umgebung.einleitung}</p>

      <div className="mt-8 inline-flex rounded-md border border-see overflow-hidden font-sans" role="group" aria-label="Kartenausschnitt">
        {BEREICHE.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={bereich === b.id}
            onClick={() => {
              setGewaehlt(null);
              setBereich(b.id);
            }}
            className={`px-5 py-2.5 font-semibold ${bereich === b.id ? 'bg-see text-white' : 'hover:bg-papier'}`}
          >
            {b.name}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <div ref={kartenFeld} className="scroll-mt-28 lg:sticky lg:top-24 min-w-0 lg:h-[calc(100vh-7.5rem)] lg:min-h-[34rem] lg:max-h-[60rem] lg:flex lg:flex-col">
          <Suspense fallback={<div className="h-[26rem] sm:h-[32rem] lg:h-auto lg:flex-[3] rounded-md bg-linie/50" />}>
            <Karte orte={orte} haus={umgebung.haus} gewaehlt={gewaehlt} onWaehlen={setGewaehlt} route={route} />
          </Suspense>
          <p className="mt-2 klein text-see/75">
            Entfernungen ab {KONTAKT.strasse}, gerundet{bereich === 'ausfluege' ? '. Fahrzeiten mit dem Auto.' : '.'}
          </p>
          {umgebung.bild && (
            <figure className="hidden lg:block relative mt-4 flex-[2] min-h-0">
              <img src={umgebung.bild.src} alt={umgebung.bild.titel} className="absolute inset-0 w-full h-full object-cover rounded-md" />
            </figure>
          )}
        </div>

        <div className="space-y-7">
          {gruppen.map((g) => (
            <section key={g.art}>
              <h2 className="text-xl">{g.art}</h2>
              <ul className="mt-2 divide-y divide-linie border-y border-linie">
                {g.orte.map((o) => (
                  <li key={o.nr}>
                    <button
                      type="button"
                      onClick={() => ausListe(o.nr)}
                      aria-pressed={gewaehlt === o.nr}
                      className={`w-full text-left flex items-start gap-3 py-2.5 px-2 ${gewaehlt === o.nr ? 'bg-sonne/25' : 'hover:bg-papier'}`}
                    >
                      <span className="nadel shrink-0 mt-0.5" style={{ background: g.farbe }}>{o.nr}</span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{o.name}</span>
                        <span className="block klein text-see/75">{o.text}</span>
                        <span className="block klein font-semibold">{o.weg}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {umgebung.bild && <img src={umgebung.bild.src} alt={umgebung.bild.titel} loading="lazy" className="lg:hidden w-full rounded-md" />}
        </div>
      </div>

      <div className="mt-20">
        <KontaktWege />
      </div>
    </div>
  );
}

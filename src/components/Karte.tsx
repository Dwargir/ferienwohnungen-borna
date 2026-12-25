import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Ort } from '../data/umgebung';

/*
  Karte mit nummerierten Orten.
  Die Kartenbilder liegen auf dem eigenen Server (public/karte/) – es werden keine Daten an Kartendienste übertragen.
  Kartendaten: OpenStreetMap (Lizenz ODbL, Quellenangabe in der Karte).
*/

const REGION = L.latLngBounds([50.945, 11.98], [51.4, 12.96]);
const BORNA = L.latLngBounds([51.1125, 12.452], [51.1405, 12.538]);
// Je nach Zoom das passende Bild, damit Straßennamen lesbar bleiben
const BILDER = [
  { datei: 'region-klein.webp', grenzen: REGION, von: 0, bis: 99 },
  { datei: 'region.webp', grenzen: REGION, von: 10.6, bis: 99 },
  { datei: 'borna-klein.webp', grenzen: BORNA, von: 13, bis: 15 },
  { datei: 'borna.webp', grenzen: BORNA, von: 15, bis: 99 },
];

export interface KartenOrt extends Ort {
  nr: number;
  farbe: string;
}

interface Props {
  orte: KartenOrt[];
  haus: [number, number];
  gewaehlt: number | null;
  onWaehlen: (nr: number | null) => void;
  route: (o: Ort) => string;
}

type Versatz = [number, number];

// Nadeln, die sich verdecken würden, werden ein paar Pixel auseinandergeschoben
function versatzBerechnen(k: L.Map, orte: KartenOrt[], haus: [number, number]) {
  const punkte = [{ nr: 0, lage: haus }, ...orte.map((o) => ({ nr: o.nr, lage: [o.lat, o.lon] as [number, number] }))].map((o) => {
    const p = k.latLngToLayerPoint(o.lage);
    return { nr: o.nr, x: p.x, y: p.y, x0: p.x, y0: p.y };
  });
  for (let runde = 0; runde < 12; runde++) {
    for (let i = 0; i < punkte.length; i++) {
      for (let j = i + 1; j < punkte.length; j++) {
        const a = punkte[i];
        const b = punkte[j];
        const soll = a.nr === 0 ? 35 : 29;
        const dx = b.x - a.x || 0.1;
        const dy = b.y - a.y || 0.1;
        const abstand = Math.hypot(dx, dy);
        if (abstand >= soll) continue;
        const schub = (soll - abstand) / abstand;
        const anteilA = a.nr === 0 ? 0 : 0.5; // das Haus bleibt stehen
        a.x -= dx * schub * anteilA;
        a.y -= dy * schub * anteilA;
        b.x += dx * schub * (1 - anteilA);
        b.y += dy * schub * (1 - anteilA);
      }
    }
  }
  return new Map<number, Versatz>(punkte.map((p) => [p.nr, [Math.round(p.x - p.x0), Math.round(p.y - p.y0)]]));
}

function nadel(o: KartenOrt, aktiv: boolean, [x, y]: Versatz = [0, 0]) {
  const g = aktiv ? 38 : 28;
  return L.divIcon({
    className: '',
    iconSize: [g, g],
    iconAnchor: [g / 2 - x, g / 2 - y],
    popupAnchor: [x, y],
    html: `<span class="nadel${aktiv ? ' nadel-aktiv' : ''}" style="background:${o.farbe}">${o.nr}</span>`,
  });
}

const HAUS = L.divIcon({
  className: '',
  iconSize: [40, 40],
  html: '<span class="nadel-haus"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg></span>',
});

export default function Karte({ orte, haus, gewaehlt, onWaehlen, route }: Props) {
  const feld = useRef<HTMLDivElement>(null);
  const karte = useRef<L.Map | null>(null);
  const nadeln = useRef(new Map<number, L.Marker>());
  const waehlen = useRef(onWaehlen);
  waehlen.current = onWaehlen;
  const versatz = useRef(new Map<number, Versatz>());
  const aktiv = useRef(gewaehlt);
  aktiv.current = gewaehlt;
  const auseinander = useRef(() => {});
  auseinander.current = () => {
    const k = karte.current;
    if (!k) return;
    versatz.current = versatzBerechnen(k, orte, haus);
    for (const o of orte) nadeln.current.get(o.nr)?.setIcon(nadel(o, o.nr === aktiv.current, versatz.current.get(o.nr)));
  };

  useEffect(() => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = L.map(feld.current!, {
      maxBounds: REGION,
      maxBoundsViscosity: 1,
      minZoom: 9,
      maxZoom: 17,
      zoomSnap: 0.25,
      zoomDelta: 1,
      scrollWheelZoom: false,
      dragging: !touch, // am Handy erst nach dem Antippen, damit man an der Karte vorbeiscrollen kann
      zoomAnimation: !ruhig,
      fadeAnimation: !ruhig,
      markerZoomAnimation: !ruhig,
      zoomControl: false,
    });
    L.control.zoom({ zoomInTitle: 'Vergrößern', zoomOutTitle: 'Verkleinern' }).addTo(k);
    k.attributionControl.setPrefix(false);
    k.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>-Mitwirkende');
    const bilder = BILDER.map((b, i) => ({ ...b, ebene: L.imageOverlay(`/karte/${b.datei}`, b.grenzen, { zIndex: i + 1 }) }));
    k.on('zoomend', () => {
      for (const b of bilder) {
        if (k.getZoom() >= b.von && k.getZoom() < b.bis) b.ebene.addTo(k);
        else b.ebene.remove();
      }
      auseinander.current();
    });
    k.on('click', () => {
      k.dragging.enable();
      k.scrollWheelZoom.enable();
    });
    k.on('mouseout', () => k.scrollWheelZoom.disable());
    karte.current = k;
    const beobachter = new ResizeObserver(() => k.invalidateSize());
    beobachter.observe(feld.current!);
    return () => {
      beobachter.disconnect();
      k.remove();
      karte.current = null;
    };
  }, []);

  // Orte einzeichnen und den Ausschnitt anpassen
  useEffect(() => {
    const k = karte.current!;
    const ebene = L.layerGroup().addTo(k);
    const alle = nadeln.current;
    alle.clear();
    L.marker(haus, { icon: HAUS, title: 'Ferienwohnungen Borna', alt: 'Ferienwohnungen Borna', zIndexOffset: 500 })
      .bindPopup('<strong>Ferienwohnungen Borna</strong><br>Hier wohnen Sie.', { offset: [0, -14] })
      .addTo(ebene);
    for (const o of orte) {
      const inhalt = document.createElement('div');
      const titel = document.createElement('strong');
      titel.textContent = o.name;
      const text = document.createElement('div');
      text.textContent = o.text;
      const weg = document.createElement('div');
      weg.className = 'karte-weg';
      weg.textContent = o.weg;
      const link = document.createElement('a');
      link.href = route(o);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Route in Google Maps';
      inhalt.append(titel, text, weg, link);
      const m = L.marker([o.lat, o.lon], { icon: nadel(o, false), title: o.name, alt: `${o.nr}: ${o.name}, ${o.weg}` })
        .bindPopup(inhalt, { offset: [0, -10], autoPanPadding: [30, 30], maxWidth: 240 })
        .on('popupopen', () => waehlen.current(o.nr))
        .on('popupclose', () => waehlen.current(null))
        .addTo(ebene);
      alle.set(o.nr, m);
    }
    const grenzen = L.latLngBounds([haus, ...orte.map((o) => [o.lat, o.lon] as [number, number])]);
    k.fitBounds(grenzen, { padding: [28, 28], animate: false });
    auseinander.current();
    return () => {
      ebene.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orte]);

  useEffect(() => {
    for (const o of orte) {
      const m = nadeln.current.get(o.nr);
      m?.setIcon(nadel(o, o.nr === gewaehlt, versatz.current.get(o.nr)));
      m?.setZIndexOffset(o.nr === gewaehlt ? 1000 : 0);
    }
    const m = gewaehlt === null ? null : nadeln.current.get(gewaehlt);
    if (m && !m.isPopupOpen()) m.openPopup();
    if (gewaehlt === null) karte.current?.closePopup();
  }, [gewaehlt, orte]);

  return <div ref={feld} className="karte h-[26rem] sm:h-[32rem] lg:h-auto lg:flex-[3] lg:min-h-0 rounded-md border border-linie" role="region" aria-label="Karte der Umgebung" />;
}

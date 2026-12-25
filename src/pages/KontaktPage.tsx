import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Brief, Sprechblase } from '../components/Icons';
import { KONTAKT, wohnungen, euro, DIREKT_VORTEIL, MINDESTAUFENTHALT, KAMINHOLZ_PRO_KORB, BABYBETT_PRO_AUFENTHALT } from '../data/wohnungen';
import DatumsAuswahl, { datumLang } from '../components/DatumsAuswahl';
import { useBelegung, statusFuer } from '../data/belegung';
import { berechne, naechte } from '../data/preisrechner';

/*
  Die Anfrage geht über /api/anfrage direkt per E-Mail an die Gastgeberin.
  Wer lieber WhatsApp nutzt, bekommt dort den fertigen Text.
*/

const auswahl = [
  ...wohnungen.map((w) => ({ wert: w.id, text: `${w.name} (${w.etage})` })),
  { wert: 'egal', text: 'Egal, Hauptsache frei' },
];

function datumDeutsch(iso: string) {
  if (!iso) return '';
  const [j, m, t] = iso.split('-');
  return `${t}.${m}.${j}`;
}

export default function KontaktPage() {
  const { search } = useLocation();
  const vorauswahl = new URLSearchParams(search).get('wohnung');
  const [f, setF] = useState({
    wohnung: auswahl.some((a) => a.wert === vorauswahl) ? vorauswahl! : 'simply-good',
    anreise: '',
    abreise: '',
    erwachsene: '2',
    kinder: '0',
    kaminholz: false,
    koerbe: '1',
    babybett: false,
    aufbettung: false,
    name: '',
    email: '',
    website: '', // unsichtbar, nur gegen Spam
    telefon: '',
    nachricht: '',
  });
  const [fehler, setFehler] = useState('');
  const [stand, setStand] = useState<'offen' | 'sendet' | 'fertig'>('offen');
  const [vorschau, setVorschau] = useState(false);
  const oben = useRef<HTMLDivElement>(null);

  const setze = (feld: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const t = e.target as HTMLInputElement;
    setFehler('');
    setF({ ...f, [feld]: t.type === 'checkbox' ? t.checked : t.value });
  };

  const zustand = useBelegung();
  const { belegungen } = zustand;
  const gewaehlte = wohnungen.filter((w) => f.wohnung === 'egal' || w.id === f.wohnung);
  const belegtFuer = (id: string) => (iso: string) => belegungen.some((b) => b.wohnung === id && b.von <= iso && iso < b.bis);
  // Welche der gewählten Wohnungen sind im ganzen Zeitraum frei?
  const zeitraumNaechte = f.anreise && f.abreise ? naechte(f.anreise, f.abreise) : [];
  const freieWohnungen = gewaehlte.filter((w) => zeitraumNaechte.every((n) => !belegtFuer(w.id)(n)));
  const kaminholzMoeglich = (zeitraumNaechte.length ? freieWohnungen : gewaehlte).some((w) => w.kaminholz);
  const preise = f.anreise && f.abreise ? freieWohnungen.map((w) => ({ w, r: berechne(w, f.anreise, f.abreise, { koerbeKaminholz: kaminholzMoeglich && f.kaminholz ? Number(f.koerbe) : 0, babybett: f.babybett }) })) : [];
  const wohnungText =
    f.wohnung === 'egal' && zeitraumNaechte.length && freieWohnungen.length
      ? `Egal, Hauptsache frei (frei: ${freieWohnungen.map((w) => w.name).join(' oder ')})`
      : auswahl.find((a) => a.wert === f.wohnung)?.text ?? '';
  const extras = [kaminholzMoeglich && f.kaminholz && `Kaminholz (${f.koerbe} ${f.koerbe === '1' ? 'Korb' : 'Körbe'})`, f.babybett && 'Babybett', f.aufbettung && 'Aufbettung'].filter(Boolean).join(', ');

  const text = [
    `Hallo Frau Finke,`,
    ``,
    `ich möchte gern eine Ferienwohnung anfragen.`,
    ``,
    `Wohnung: ${wohnungText}`,
    `Anreise: ${datumDeutsch(f.anreise)}`,
    `Abreise: ${datumDeutsch(f.abreise)}`,
    `Personen: ${f.erwachsene} Erwachsene${f.kinder !== '0' ? `, ${f.kinder} ${f.kinder === '1' ? 'Kind' : 'Kinder'}` : ''}`,
    ...preise.map(({ w, r }) => `Preis laut Website (${w.name}): ${euro(r.gesamt)} für ${r.anzahl} Nächte inkl. Endreinigung`),
    extras ? `Zusätzlich: ${extras}` : null,
    f.nachricht.trim() ? `\n${f.nachricht.trim()}` : null,
    ``,
    `Viele Grüße`,
    f.name,
    f.telefon.trim() ? `Telefon: ${f.telefon.trim()}` : null,
    f.email.trim() ? `E-Mail: ${f.email.trim()}` : null,
  ]
    .filter((z) => z !== null)
    .join('\n');

  const pruefen = (weg: 'mail' | 'whatsapp') => {
    if (!f.anreise || !f.abreise) return 'Bitte wählen Sie im Kalender An- und Abreisetag.';
    if (f.abreise <= f.anreise) return 'Der Abreisetag muss nach dem Anreisetag liegen.';
    if (naechte(f.anreise, f.abreise).length < MINDESTAUFENTHALT) return `Eine Buchung ist erst ab ${MINDESTAUFENTHALT} Nächten möglich.`;
    if (freieWohnungen.length === 0) return 'In diesem Zeitraum ist keine passende Wohnung frei. Bitte wählen Sie andere Tage.';
    if (!f.name.trim()) return 'Bitte geben Sie Ihren Namen an.';
    if (weg === 'mail' && !/^\S+@\S+\.\S{2,}$/.test(f.email.trim())) return 'Bitte geben Sie eine gültige E-Mail-Adresse an, damit wir Ihnen antworten können.';
    return '';
  };

  const senden = async () => {
    if (stand === 'sendet') return;
    const problem = pruefen('mail');
    setFehler(problem);
    if (problem) return;
    setStand('sendet');
    try {
      const antwort = await fetch('/api/anfrage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wohnung: f.wohnung,
          frei: freieWohnungen.map((w) => w.id),
          anreise: f.anreise,
          abreise: f.abreise,
          erwachsene: Number(f.erwachsene),
          kinder: Number(f.kinder),
          koerbe: kaminholzMoeglich && f.kaminholz ? Number(f.koerbe) : 0,
          babybett: f.babybett,
          aufbettung: f.aufbettung,
          name: f.name,
          email: f.email.trim(),
          telefon: f.telefon,
          nachricht: f.nachricht,
          website: f.website,
        }),
      });
      const j = await antwort.json().catch(() => null);
      if (!antwort.ok || !j?.ok) throw new Error(j?.fehler || '');
      setVorschau(!!j.vorschau);
      setStand('fertig');
      requestAnimationFrame(() => oben.current?.scrollIntoView({ block: 'start' }));
    } catch (e) {
      setStand('offen');
      const grund = e instanceof Error && e.message && !/fetch|load|network/i.test(e.message) ? e.message : 'Die Anfrage konnte gerade nicht verschickt werden.';
      setFehler(`${grund} Sie erreichen uns auch telefonisch oder per WhatsApp unter ${KONTAKT.telefon}.`);
    }
  };

  const perWhatsApp = () => {
    const problem = pruefen('whatsapp');
    setFehler(problem);
    if (problem) return;
    // Über einen echten Link öffnen – das klappt auf Handys zuverlässiger
    const a = document.createElement('a');
    a.href = `https://wa.me/${KONTAKT.whatsapp}?text=${encodeURIComponent(text)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const beschriftung = 'block klein font-semibold mb-1.5';

  if (stand === 'fertig') {
    return (
      <div ref={oben} className="max-w-3xl mx-auto px-5 sm:px-8 pt-12 scroll-mt-24" role="status">
        {vorschau && <p className="klein mb-6 bg-sonne/25 rounded-sm px-3 py-2">Vorschau: So sieht es nach dem Absenden aus. Es wurde nichts verschickt.</p>}
        <h1 className="text-4xl sm:text-5xl">Danke, Ihre Anfrage ist unterwegs</h1>
        <p className="mt-4 text-lg">
          {KONTAKT.name} meldet sich bei Ihnen unter {f.email.trim()}. Die Buchung ist erst nach Bestätigung verbindlich.
        </p>
        <dl className="mt-8 divide-y divide-linie border-y border-linie">
          {[
            ['Wohnung', wohnungText],
            ['Anreise', datumLang(f.anreise)],
            ['Abreise', datumLang(f.abreise)],
            ...preise.map(({ w, r }) => [preise.length > 1 ? `Preis ${w.name}` : 'Preis', `${euro(r.gesamt)} inkl. Endreinigung`]),
          ].map(([k, v]) => (
            <div key={k} className="py-3 sm:grid sm:grid-cols-[10rem_1fr] gap-4">
              <dt className="font-semibold">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6">
          Noch etwas vergessen? Rufen Sie einfach an: <a className="verweis" href={KONTAKT.telefonLink}>{KONTAKT.telefon}</a>
        </p>
        <Link to="/umgebung" className="knopf mt-8">Umgebung entdecken</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12">
      <h1 className="text-4xl sm:text-5xl">Anfrage</h1>
      <p className="mt-4 max-w-[38rem] text-lg">
        Wählen Sie Ihren Wunschtermin, sehen Sie sofort den Preis und schicken Sie die Anfrage direkt ab.
        Wir antworten Ihnen per E-Mail oder Telefon.
      </p>

      <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_300px]">
        <form className="space-y-6 max-w-2xl" onSubmit={(e) => { e.preventDefault(); void senden(); }} noValidate>
          <div>
            <label htmlFor="wohnung" className={beschriftung}>Wohnung</label>
            <select id="wohnung" className="feld" value={f.wohnung} onChange={(e) => setF({ ...f, wohnung: e.target.value, anreise: '', abreise: '' })}>
              {auswahl.map((a) => <option key={a.wert} value={a.wert}>{a.text}</option>)}
            </select>
          </div>

          <fieldset>
            <legend className={beschriftung}>Anreise und Abreise</legend>
            <DatumsAuswahl
              von={f.anreise}
              bis={f.abreise}
              onChange={(anreise, abreise) => setF({ ...f, anreise, abreise })}
              wohnungen={gewaehlte.map((w) => ({ name: w.name, belegt: belegtFuer(w.id) }))}
              belegungBekannt={statusFuer(zustand, gewaehlte.map((w) => w.id)) === 'ok'}
            />
            {f.anreise && (
              <p className="mt-3 klein">
                <strong>Anreise:</strong> {datumLang(f.anreise)}
                {f.abreise && <><br /><strong>Abreise:</strong> {datumLang(f.abreise)}</>}
              </p>
            )}
          </fieldset>

          {f.wohnung === 'egal' && zeitraumNaechte.length > 0 && (
            <p className={`klein rounded-sm px-3 py-2 ${freieWohnungen.length ? 'bg-wasser/15' : 'bg-[#9b2c1f] text-white font-semibold'}`} role="status">
              {freieWohnungen.length === 0
                ? 'In diesem Zeitraum ist keine Wohnung durchgehend frei. Bitte wählen Sie andere Tage.'
                : freieWohnungen.length === 1
                  ? `In Ihrem Zeitraum ist nur ${freieWohnungen[0].name} (${freieWohnungen[0].etage}) frei.`
                  : 'In Ihrem Zeitraum sind beide Wohnungen frei.'}
            </p>
          )}

          {preise.length > 0 && (
            <div className="bg-papier border border-linie rounded-md p-5" aria-live="polite">
              <div className="font-semibold text-lg">Ihr Preis</div>
              {preise.map(({ w, r }) => (
                <div key={w.id} className="mt-4">
                  {preise.length > 1 && <div className="font-semibold">{w.name}</div>}
                  <dl className="klein divide-y divide-linie">
                    {r.zeilen.map((z) => (
                      <div key={z.stufe} className="flex justify-between gap-4 py-1.5">
                        <dt>
                          {z.anzahl} {z.anzahl === 1 ? 'Nacht' : 'Nächte'} × {euro(z.einzel)}
                          <span className="text-schilf"> ({z.stufe === 'werktags' ? 'So–Do' : z.stufe === 'wochenende' ? 'Fr und Sa' : 'Weihnachten'})</span>
                        </dt>
                        <dd className="tabular-nums">{euro(z.summe)}</dd>
                      </div>
                    ))}
                    {r.zusatz.map((z) => (
                      <div key={z.text} className="flex justify-between gap-4 py-1.5">
                        <dt>{z.text}</dt>
                        <dd className="tabular-nums">{euro(z.betrag)}</dd>
                      </div>
                    ))}
                    <div className="flex justify-between gap-4 py-1.5">
                      <dt>Endreinigung</dt>
                      <dd className="tabular-nums">{euro(r.reinigung)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 pt-2 text-base font-semibold border-t-2 border-see">
                      <dt>Gesamt für {r.anzahl} Nächte</dt>
                      <dd className="tabular-nums">{euro(r.gesamt)}</dd>
                    </div>
                  </dl>
                  {r.ersparnis > 0 && (
                    <div className="mt-3 bg-sonne/25 rounded-sm px-3 py-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className="font-semibold">Sie sparen {euro(r.ersparnis)}</span>
                      <span className="klein">Vergleichspreis auf Booking.com: <span className="tabular-nums">{euro(r.gesamt + r.ersparnis)}</span></span>
                    </div>
                  )}
                </div>
              ))}
              <p className="klein mt-3 text-wasser font-semibold">{DIREKT_VORTEIL}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="erwachsene" className={beschriftung}>Erwachsene</label>
              <select id="erwachsene" className="feld" value={f.erwachsene} onChange={setze('erwachsene')}>
                {['1', '2', '3'].map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="kinder" className={beschriftung}>Kinder</label>
              <select id="kinder" className="feld" value={f.kinder} onChange={setze('kinder')}>
                {['0', '1', '2', '3'].map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>

          <fieldset>
            <legend className={beschriftung}>Zusätzlich gewünscht</legend>
            <div className="space-y-3">
              {kaminholzMoeglich && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-see" checked={f.kaminholz} onChange={setze('kaminholz')} />
                    Kaminholz <span className="klein text-schilf">({KAMINHOLZ_PRO_KORB} € pro Korb{f.wohnung === 'egal' ? ', nur Simply Good' : ''})</span>
                  </label>
                  {f.kaminholz && (
                    <label className="flex items-center gap-2 klein">
                      Anzahl Körbe
                      <select className="feld !w-20 !py-1" value={f.koerbe} onChange={setze('koerbe')}>
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((n) => <option key={n}>{n}</option>)}
                      </select>
                    </label>
                  )}
                </div>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-see" checked={f.babybett} onChange={setze('babybett')} />
                Babybett <span className="klein text-schilf">({BABYBETT_PRO_AUFENTHALT} € für den ganzen Aufenthalt)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-see" checked={f.aufbettung} onChange={setze('aufbettung')} />
                Aufbettung <span className="klein text-schilf">(auf Anfrage)</span>
              </label>
            </div>
          </fieldset>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className={beschriftung}>Ihr Name</label>
              <input id="name" className="feld" autoComplete="name" value={f.name} onChange={setze('name')} required />
            </div>
            <div>
              <label htmlFor="email" className={beschriftung}>Ihre E-Mail-Adresse</label>
              <input id="email" type="email" className="feld" autoComplete="email" value={f.email} onChange={setze('email')} required />
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={setze('website')} />
            </div>
            <div>
              <label htmlFor="telefon" className={beschriftung}>Telefon <span className="font-normal text-schilf">(freiwillig)</span></label>
              <input id="telefon" type="tel" className="feld" autoComplete="tel" value={f.telefon} onChange={setze('telefon')} />
            </div>
          </div>

          <div>
            <label htmlFor="nachricht" className={beschriftung}>Nachricht <span className="font-normal text-schilf">(freiwillig)</span></label>
            <textarea id="nachricht" rows={4} className="feld" value={f.nachricht} onChange={setze('nachricht')} placeholder="Fragen oder besondere Wünsche" />
          </div>

          {fehler && <p role="alert" className="klein font-semibold text-[#9b2c1f]">{fehler}</p>}

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" className="knopf disabled:opacity-60" disabled={stand === 'sendet'}>
              <Brief className="w-4 h-4" /> {stand === 'sendet' ? 'Wird gesendet …' : 'Anfrage senden'}
            </button>
            <button type="button" className="knopf knopf-hell" onClick={perWhatsApp}><Sprechblase className="w-4 h-4" /> Lieber per WhatsApp</button>
          </div>

          <p className="klein text-schilf">Die Anfrage ist unverbindlich. Wir nutzen Ihre Angaben nur, um sie zu beantworten. Mehr dazu in der <Link to="/datenschutz" className="verweis">Datenschutzerklärung</Link>.</p>
        </form>

        <aside className="klein space-y-6">
          <div>
            <div className="font-semibold">So läuft die Buchung</div>
            <ol className="mt-2 space-y-1 list-decimal pl-5">
              <li>Anfrage schicken</li>
              <li>Bestätigung von {KONTAKT.name} abwarten – erst dann ist die Buchung verbindlich</li>
              <li>Bei Ankunft den Schlüssel aus dem Schlüsselsafe nehmen</li>
            </ol>
          </div>
          <div>
            <div className="font-semibold">Telefon und WhatsApp</div>
            <a className="verweis text-lg" href={KONTAKT.telefonLink}>{KONTAKT.telefon}</a>
          </div>
          <div>
            <div className="font-semibold">E-Mail</div>
            <a className="verweis" href={`mailto:${KONTAKT.email}`}>{KONTAKT.email}</a>
          </div>
          <div>
            <div className="font-semibold">Adresse</div>
            <p>{KONTAKT.strasse}<br />{KONTAKT.ort}</p>
            <Link className="verweis" to="/umgebung">Karte und Umgebung</Link>
            <br />
            <a className="verweis" href={KONTAKT.karte} target="_blank" rel="noopener noreferrer">In Google Maps öffnen</a>
          </div>
        </aside>
      </div>
    </div>
  );
}

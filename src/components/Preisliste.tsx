import { PREISSTUFEN, preisstufeName, euro } from '../data/wohnungen';
import type { Wohnung } from '../data/wohnungen';

// Preise pro Nacht für eine Wohnung, daneben zum Vergleich der eigene Preis auf Booking.com
export default function Preisliste({ w }: { w: Wohnung }) {
  const vergleich = PREISSTUFEN.some((p) => w.bookingPreise[p.key] > w.preise[p.key]);
  return (
    <table className="w-full text-left">
      {vergleich && (
        <thead>
          <tr className="klein text-see/75">
            <th className="font-normal pb-1"><span className="sr-only">Zeitraum</span></th>
            <th className="font-normal pb-1 pl-2 text-right">Booking</th>
            <th className="font-semibold pb-1 pl-3 text-right text-wasser">Direkt</th>
          </tr>
        </thead>
      )}
      <tbody className="divide-y divide-linie">
        {PREISSTUFEN.map((p) => (
          <tr key={p.key}>
            <th scope="row" className="klein font-normal py-2">{preisstufeName(p.key)}</th>
            {vergleich && (
              <td className="klein py-2 pl-2 text-right tabular-nums whitespace-nowrap text-see/75">
                {w.bookingPreise[p.key] > w.preise[p.key] ? euro(w.bookingPreise[p.key]) : ''}
              </td>
            )}
            <td className="font-semibold py-2 pl-3 text-right tabular-nums whitespace-nowrap">{euro(w.preise[p.key])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

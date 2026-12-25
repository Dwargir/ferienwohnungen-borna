import { RechtsSeite } from './ImpressumPage';
import { KONTAKT } from '../data/wohnungen';

export default function DatenschutzPage() {
  return (
    <RechtsSeite titel="Datenschutzerklärung">
      <section>
        <h2>Verantwortlich</h2>
        <p>
          {KONTAKT.name}, {KONTAKT.strasse}, {KONTAKT.ort}
          <br />
          Telefon: {KONTAKT.telefon}, E-Mail: <a className="verweis" href={`mailto:${KONTAKT.email}`}>{KONTAKT.email}</a>
        </p>
      </section>

      <section>
        <h2>Kurz zusammengefasst</h2>
        <p>
          Diese Website setzt keine Cookies, verwendet keine Analyse- oder Werbedienste und lädt keine Schriften oder
          Inhalte von fremden Servern. Personenbezogene Daten erhalten wir nur, wenn Sie uns selbst schreiben oder anrufen.
          Nur im passwortgeschützten Verwaltungsbereich der Gastgeberin wird ein technisch notwendiges Sitzungs-Cookie gesetzt.
        </p>
      </section>

      <section>
        <h2>Hosting und Server-Logdateien</h2>
        <p>
          Die Website wird bei der Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, auf Servern in Deutschland gehostet. Beim Aufruf
          der Seiten werden technisch notwendige Daten verarbeitet: IP-Adresse, Datum und Uhrzeit, aufgerufene Seite,
          Browsertyp und Betriebssystem. Das ist nötig, um die Website sicher auszuliefern (Art. 6 Abs. 1 lit. f DSGVO).
          Mit Hetzner besteht ein Vertrag zur Auftragsverarbeitung.
        </p>
      </section>

      <section>
        <h2>Anfragen per E-Mail, WhatsApp oder Telefon</h2>
        <p>
          Wenn Sie das Anfrageformular absenden, übertragen wir Ihre Angaben (Reisedaten, Personenzahl, Name,
          E-Mail-Adresse und freiwillig Telefonnummer und Nachricht) verschlüsselt an unseren Server und von dort per
          E-Mail an uns. Unser E-Mail-Postfach liegt bei WEB.DE (1&amp;1 Mail &amp; Media GmbH, Karlsruhe). Wir verwenden die
          Angaben ausschließlich, um Ihre Anfrage zu beantworten und eine Buchung abzuwickeln (Art. 6 Abs. 1 lit. b DSGVO).
          Auf dem Server bleibt eine Kopie, die in der Regel nach 90 Tagen automatisch gelöscht wird. E-Mails löschen
          wir, sobald sie nicht mehr benötigt werden und keine gesetzlichen Aufbewahrungsfristen bestehen.
        </p>
        <p>
          Zum Schutz vor Missbrauch zählen wir kurzzeitig, wie viele Anfragen von einem Anschluss kommen. Dafür speichern
          wir einen aus der IP-Adresse berechneten Prüfwert, in der Regel für 24 Stunden (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <p>
          WhatsApp wird von WhatsApp Ireland Ltd. betrieben. Wenn Sie uns über WhatsApp schreiben, gelten zusätzlich
          deren Datenschutzbestimmungen.
        </p>
      </section>

      <section>
        <h2>Belegungskalender</h2>
        <p>
          Die Belegung der Wohnungen wird von unserem Server bei Booking.com abgefragt. Dabei werden keine Daten von
          Ihnen an Booking.com übertragen.
        </p>
      </section>

      <section>
        <h2>Karten</h2>
        <p>
          Die Karte auf der Seite „Umgebung“ liegt auf unserem eigenen Server. Beim Ansehen werden keine Daten an
          Kartendienste übertragen. Zusätzlich gibt es Links zu Google Maps. Erst wenn Sie einen davon anklicken, wird
          Google Maps geöffnet und es gelten die Datenschutzbestimmungen von Google.
        </p>
      </section>

      <section>
        <h2>Ihre Rechte</h2>
        <p>
          Sie haben jederzeit das Recht auf Auskunft über Ihre gespeicherten Daten sowie auf Berichtigung, Löschung,
          Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Wenden Sie sich dafür einfach an{' '}
          <a className="verweis" href={`mailto:${KONTAKT.email}`}>{KONTAKT.email}</a>.
        </p>
        <p>
          Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Sächsischen
          Datenschutz- und Transparenzbeauftragten in Dresden.
        </p>
      </section>

      <p className="klein text-schilf">Stand: Dezember 2026</p>
    </RechtsSeite>
  );
}

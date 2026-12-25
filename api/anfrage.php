<?php
/*
 * Nimmt Anfragen vom Formular entgegen und schickt sie per E-Mail an die Gastgeberin.
 * Empfänger ist die E-Mail-Adresse aus dem Admin (Reiter „Preise & Kontakt“).
 * Zur Sicherheit steht jede Anfrage zusätzlich 90 Tage lang im Admin (Reiter „Anfragen“).
 */
declare(strict_types=1);

const ABSENDER = 'anfrage@borna-fewo.de'; // muss zur eigenen Domain gehören, sonst landet die Mail im Spam
const HOECHSTENS_JE_STUNDE = 5;           // je Besucher
const HOECHSTENS_JE_TAG = 100;            // insgesamt
const AUFBEWAHREN_TAGE = 90;

date_default_timezone_set('Europe/Berlin');
$DATEN = dirname(__DIR__) . '/admin/daten';

function antwort(int $status, array $daten): never {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($daten, JSON_UNESCAPED_UNICODE);
  exit;
}

function text($v, int $max, bool $zeilen = false): string {
  if (!is_string($v)) return '';
  $v = str_replace(["\r\n", "\r"], "\n", $v);
  $v = preg_replace($zeilen ? '/[\x00-\x09\x0B-\x1F\x7F]/u' : '/[\x00-\x1F\x7F]/u', ' ', $v) ?? '';
  $v = trim($v);
  return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}

function datum($v): ?DateTimeImmutable {
  if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) return null;
  return new DateTimeImmutable($v . ' 12:00:00');
}

function euro(float $b): string {
  return number_format($b, 2, ',', '.') . ' €';
}

// Vertrauliche Daten liegen in PHP-Dateien mit dieser ersten Zeile: Ruft jemand sie direkt auf, kommt nichts heraus.
// Das schützt auch dann, wenn der Server (z. B. nginx vor Apache) die .htaccess übergeht.
const SCHUTZ = "<?php exit; ?>\n";

// Datei unter Sperre lesen, ändern und zurückschreiben
function aendere_json(string $datei, callable $aendern): bool {
  $h = @fopen($datei, 'c+');
  if (!$h) return false;
  flock($h, LOCK_EX);
  $roh = (string) stream_get_contents($h);
  $alt = json_decode(str_starts_with($roh, SCHUTZ) ? substr($roh, strlen(SCHUTZ)) : $roh, true);
  $neu = json_encode($aendern(is_array($alt) ? $alt : []), JSON_UNESCAPED_UNICODE);
  $ok = $neu !== false;
  if ($ok) {
    ftruncate($h, 0);
    rewind($h);
    $ok = fwrite($h, SCHUTZ . $neu) !== false;
  }
  fflush($h);
  flock($h, LOCK_UN);
  fclose($h);
  return $ok;
}

/* ---------- Prüfen ---------- */

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') antwort(405, ['fehler' => 'Nur POST erlaubt.']);
$herkunft = parse_url((string) ($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST);
$eigen = preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''));
if ($herkunft !== $eigen) antwort(403, ['fehler' => 'Anfrage nicht erlaubt.']);
if (!str_starts_with((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) antwort(415, ['fehler' => 'Ungültige Daten.']);
$roh = (string) file_get_contents('php://input', false, null, 0, 20001);
$d = strlen($roh) <= 20000 ? json_decode($roh, true) : null;
if (!is_array($d)) antwort(400, ['fehler' => 'Ungültige Daten.']);

// Unsichtbares Feld: füllen nur Spam-Programme aus
if (text($d['website'] ?? '', 200) !== '') antwort(200, ['ok' => true]);

$inhalt = json_decode((string) @file_get_contents(dirname(__DIR__) . '/inhalt.json'), true) ?: [];
$allgemein = $inhalt['allgemein'] ?? [];
$empfaenger = filter_var(trim((string) ($inhalt['kontakt']['email'] ?? '')), FILTER_VALIDATE_EMAIL);
if (!$empfaenger) antwort(500, ['fehler' => 'Die Anfrage konnte nicht verschickt werden.']);

$name = text($d['name'] ?? '', 80);
$email = filter_var(text($d['email'] ?? '', 150), FILTER_VALIDATE_EMAIL);
$telefon = text($d['telefon'] ?? '', 40);
$nachricht = text($d['nachricht'] ?? '', 2000, true);
$anreise = datum($d['anreise'] ?? null);
$abreise = datum($d['abreise'] ?? null);
$erwachsene = max(1, min(10, (int) ($d['erwachsene'] ?? 1)));
$kinder = max(0, min(10, (int) ($d['kinder'] ?? 0)));
$koerbe = max(0, min(10, (int) ($d['koerbe'] ?? 0)));
$babybett = !empty($d['babybett']);
$aufbettung = !empty($d['aufbettung']);

if ($name === '') antwort(400, ['fehler' => 'Bitte geben Sie Ihren Namen an.']);
if (!$email) antwort(400, ['fehler' => 'Bitte geben Sie eine gültige E-Mail-Adresse an.']);
if (!$anreise || !$abreise || $abreise <= $anreise || $anreise->format('Y-m-d') < date('Y-m-d')) antwort(400, ['fehler' => 'Bitte wählen Sie im Kalender An- und Abreisetag.']);
$anzahl = (int) $anreise->diff($abreise)->days;
$mindest = max(1, (int) ($allgemein['mindestaufenthalt'] ?? 1));
if ($anzahl < $mindest) antwort(400, ['fehler' => "Eine Buchung ist erst ab $mindest Nächten möglich."]);
if ($anzahl > 365) antwort(400, ['fehler' => 'Bitte wählen Sie einen kürzeren Zeitraum.']);

$egal = ($d['wohnung'] ?? '') === 'egal';
$frei = array_filter((array) ($d['frei'] ?? []), 'is_string');
$wohnungen = array_values(array_filter($inhalt['wohnungen'] ?? [], fn($w) => is_array($w) && ($egal ? in_array($w['_id'] ?? '', $frei, true) : ($w['_id'] ?? '') === ($d['wohnung'] ?? ''))));
if (!$wohnungen) antwort(400, ['fehler' => 'Bitte wählen Sie eine Wohnung.']);

/* ---------- Missbrauch bremsen ---------- */

if (!is_dir($DATEN)) @mkdir($DATEN, 0750, true);
if (!file_exists($DATEN . '/.htaccess')) @file_put_contents($DATEN . '/.htaccess', "Require all denied\nDeny from all\n");
$wer = hash('sha256', date('Y-m-d') . ($_SERVER['REMOTE_ADDR'] ?? '') . __DIR__);
$zuViele = false;
aendere_json($DATEN . '/anfragen-bremse.php', function (array $z) use ($wer, &$zuViele) {
  $z = array_values(array_filter($z, fn($e) => is_array($e) && ($e[1] ?? 0) > time() - 86400));
  $meine = count(array_filter($z, fn($e) => $e[0] === $wer && $e[1] > time() - 3600));
  $zuViele = $meine >= HOECHSTENS_JE_STUNDE || count($z) >= HOECHSTENS_JE_TAG;
  if (!$zuViele) $z[] = [$wer, time()];
  return $z;
});
if ($zuViele) antwort(429, ['fehler' => 'Es wurden gerade sehr viele Anfragen verschickt. Bitte versuchen Sie es später noch einmal.']);

/* ---------- Preis ausrechnen (gleich wie auf der Website) ---------- */

function preis(array $w, DateTimeImmutable $von, int $anzahl, array $allgemein, int $koerbe, bool $babybett): float {
  $summe = 0.0;
  for ($i = 0; $i < $anzahl; $i++) {
    $nacht = $von->modify("+$i days");
    $stufe = in_array($nacht->format('Y-m-d'), (array) ($allgemein['weihnachts_naechte'] ?? []), true)
      ? 'weihnachten' : (in_array($nacht->format('N'), ['5', '6'], true) ? 'wochenende' : 'werktags');
    $summe += (float) ($w["preis_$stufe"] ?? 0);
  }
  if (($w['_id'] ?? '') === 'simply-good') $summe += $koerbe * (float) ($allgemein['kaminholz_pro_korb'] ?? 0);
  if ($babybett) $summe += (float) ($allgemein['babybett'] ?? 0);
  return $summe + (float) ($allgemein['endreinigung'] ?? 0);
}

$TAGE = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
$tag = fn(DateTimeImmutable $t) => $TAGE[(int) $t->format('w')] . ' ' . $t->format('d.m.Y');
$namen = implode(' oder ', array_map(fn($w) => text($w['name'] ?? '', 60), $wohnungen));
$extras = array_filter([
  $koerbe > 0 ? "Kaminholz ($koerbe " . ($koerbe === 1 ? 'Korb' : 'Körbe') . ')' : '',
  $babybett ? 'Babybett' : '',
  $aufbettung ? 'Aufbettung' : '',
]);
$preise = array_map(fn($w) => text($w['name'] ?? '', 60) . ': ' . euro(preis($w, $anreise, $anzahl, $allgemein, $koerbe, $babybett)), $wohnungen);

$zeilen = array_filter([
  "Neue Anfrage über die Website",
  "",
  "Wohnung: $namen" . ($egal ? ' (dem Gast ist es egal)' : ''),
  "Anreise: " . $tag($anreise),
  "Abreise: " . $tag($abreise) . " ($anzahl Nächte)",
  "Personen: $erwachsene Erwachsene" . ($kinder ? ", $kinder " . ($kinder === 1 ? 'Kind' : 'Kinder') : ''),
  $extras ? 'Zusätzlich: ' . implode(', ', $extras) : null,
  "Preis inkl. Endreinigung: " . implode(' / ', $preise),
  "",
  "Name: $name",
  "E-Mail: $email",
  $telefon !== '' ? "Telefon: $telefon" : null,
  $nachricht !== '' ? "\nNachricht:\n$nachricht" : null,
  "",
  "--",
  "Zum Antworten einfach auf „Antworten“ tippen, die Antwort geht direkt an den Gast.",
  "Nach der Zusage bitte die Nächte im Admin sperren.",
], fn($z) => $z !== null);

/* ---------- Verschicken und sichern ---------- */

$betreff = "Anfrage $namen: " . $anreise->format('d.m.') . ' bis ' . $abreise->format('d.m.Y');
$kopf = implode("\r\n", [
  'From: =?UTF-8?B?' . base64_encode('Ferienwohnungen Borna') . '?= <' . ABSENDER . '>',
  'Reply-To: ' . $email,
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: base64',
]);
$verschickt = @mail($empfaenger, '=?UTF-8?B?' . base64_encode($betreff) . '?=', chunk_split(base64_encode(implode("\n", $zeilen))), $kopf, '-f ' . ABSENDER);

aendere_json($DATEN . '/anfragen.php', function (array $liste) use ($wohnungen, $namen, $anreise, $abreise, $anzahl, $erwachsene, $kinder, $extras, $preise, $name, $email, $telefon, $nachricht, $verschickt) {
  $liste = array_values(array_filter($liste, fn($a) => is_array($a) && ($a['zeit'] ?? 0) > time() - AUFBEWAHREN_TAGE * 86400));
  array_unshift($liste, [
    'id' => bin2hex(random_bytes(8)), 'zeit' => time(), 'verschickt' => $verschickt,
    'wohnungen' => array_map(fn($w) => $w['_id'], $wohnungen), 'wohnung' => $namen,
    'anreise' => $anreise->format('Y-m-d'), 'abreise' => $abreise->format('Y-m-d'), 'naechte' => $anzahl,
    'personen' => "$erwachsene Erwachsene" . ($kinder ? ", $kinder " . ($kinder === 1 ? 'Kind' : 'Kinder') : ''),
    'extras' => implode(', ', $extras), 'preis' => implode(' / ', $preise),
    'name' => $name, 'email' => $email, 'telefon' => $telefon, 'nachricht' => $nachricht,
  ]);
  return array_slice($liste, 0, 500);
});

if (!$verschickt) antwort(502, ['fehler' => 'Die Anfrage konnte gerade nicht verschickt werden.']);
antwort(200, ['ok' => true]);

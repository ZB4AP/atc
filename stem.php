<?php
/**
 * Natuurlijke Engelse stemmen van Azure. POST met JSON: tekst, accent (GB, US, ...) en nr. Het antwoord is een mp3.
 * De sleutel staat in config.lokaal.php (stem_sleutel en stem_regio). Zonder sleutel gebruikt het spel de stemmen van het toestel.
 */
declare(strict_types=1);
require __DIR__ . '/inc/db.php';

const STEMMEN = [
    'GB' => ['Ryan', 'Sonia', 'Thomas', 'Oliver', 'Noah', 'Alfie', 'Elliot', 'Ethan', 'Libby', 'Hollie'],
    'US' => ['Guy', 'Andrew', 'Brian', 'Christopher', 'Eric', 'Jacob', 'Jenny', 'Michelle', 'Roger', 'Steffan'],
    'IE' => ['Connor', 'Emily'], 'IN' => ['Prabhat', 'Neerja'], 'SG' => ['Wayne', 'Luna'], 'HK' => ['Sam', 'Yan'], 'AU' => ['William', 'Natasha', 'Darren', 'Duncan'], 'KE' => ['Chilemba', 'Asilia'], 'CA' => ['Liam', 'Clara'],
];
const PER_MAAND = 480_000;    // tekens; gratis is 500.000 per maand
const PER_DAG = 40_000;       // tekens per speler of adres
const BEWAAR_MB = 300;

function klaar(int $code, string $fout): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    exit(json_encode(['fout' => $fout]));
}
set_exception_handler(function (Throwable $e) {
    error_log('ATC stemmen: ' . $e->getMessage());
    klaar(503, 'server');
});
$c = config();
$sleutel = trim((string) ($c['stem_sleutel'] ?? ''));
$regio = strtolower(trim((string) ($c['stem_regio'] ?? 'westeurope')));
if ($sleutel === '' || !preg_match('/^[a-z0-9]{3,30}$/', $regio)) {
    klaar(404, 'Er is geen sleutel ingesteld.');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !isset($_SERVER['HTTP_X_ATC'])) {
    klaar(405, 'verzoek');
}
$d = json_decode((string) file_get_contents('php://input', length: 2000), true);
$tekst = is_array($d) && is_string($d['tekst'] ?? null) ? trim(preg_replace('/\s+/', ' ', $d['tekst'])) : '';
$l = STEMMEN[is_string($d['accent'] ?? null) ? $d['accent'] : ''] ?? null;
if (!$l || $tekst === '' || strlen($tekst) > 320 || !preg_match('/^[\x20-\x7e]+$/', $tekst)) {
    klaar(400, 'tekst');
}
$accent = $d['accent'];
$stem = "en-$accent-" . $l[abs((int) ($d['nr'] ?? 0)) % count($l)] . 'Neural';

$geluid = function (string $mp3): never {
    header('Content-Type: audio/mpeg');
    header('Cache-Control: private, max-age=86400');
    header('Content-Length: ' . strlen($mp3));
    exit($mp3);
};
$map = __DIR__ . '/data/stemmen';
$bewaren = is_dir($map) || @mkdir($map, 0775, true);
$f = "$map/" . hash('sha256', "$stem|$tekst") . '.mp3';
if (is_file($f)) {
    $geluid(file_get_contents($f));
}
db()->exec('CREATE TABLE IF NOT EXISTS atc_teller (wat VARCHAR(80) PRIMARY KEY, n INT UNSIGNED NOT NULL)');
$koek = $_COOKIE['atc'] ?? '';
$wie = is_string($koek) && $koek !== '' ? vraag('SELECT speler FROM atc_sessies WHERE sleutel = ? AND tot > UTC_TIMESTAMP()', [hash('sha256', $koek)])->fetchColumn() : false;
$wie = $wie ? "s$wie" : 'a' . substr(hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''), 0, 24);
$n = strlen($tekst);
$tel = [['stem-' . gmdate('Y-m'), PER_MAAND], ['stem-' . gmdate('Y-m-d') . "-$wie", PER_DAG]];
foreach ($tel as [$wat, $max]) {
    if ((int) vraag('SELECT n FROM atc_teller WHERE wat = ?', [$wat])->fetchColumn() + $n > $max) {
        klaar(429, 'De limiet voor stemmen is bereikt.');
    }
}
foreach ($tel as [$wat]) {
    vraag('INSERT INTO atc_teller VALUES (?, ?) ON DUPLICATE KEY UPDATE n = n + ?', [$wat, $n, $n]);
}
$h = curl_init(getenv('ATC_STEM_ADRES') ?: "https://$regio.tts.speech.microsoft.com/cognitiveservices/v1");
curl_setopt_array($h, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_USERAGENT => 'ATC-Tower-Simulator', CURLOPT_HTTPHEADER => ["Ocp-Apim-Subscription-Key: $sleutel", 'Content-Type: application/ssml+xml', 'X-Microsoft-OutputFormat: audio-24khz-48kbitrate-mono-mp3'],
    CURLOPT_POSTFIELDS => "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-$accent'><voice name='$stem'><prosody rate='+14%'>" . htmlspecialchars($tekst, ENT_XML1 | ENT_QUOTES) . '</prosody></voice></speak>']);
$mp3 = curl_exec($h);
$code = curl_getinfo($h, CURLINFO_RESPONSE_CODE);
if ($code !== 200 || strlen((string) $mp3) < 200) {
    foreach ($tel as [$wat]) {
        vraag('UPDATE atc_teller SET n = GREATEST(n, ?) - ? WHERE wat = ?', [$n, $n, $wat]);
    }
    error_log("ATC stemmen: Azure gaf code $code voor $stem");
    klaar(in_array($code, [401, 403], true) ? 404 : 502, 'Azure geeft geen geluid.');
}
if ($bewaren) {
    $t = "$f." . bin2hex(random_bytes(4));
    if (@file_put_contents($t, $mp3) === strlen($mp3)) {
        @rename($t, $f);
    } else {
        @unlink($t);
    }
    if (random_int(1, 200) === 1) {
        vraag('DELETE FROM atc_teller WHERE wat LIKE "stem-____-__-__-%" AND wat NOT LIKE ?', ['stem-' . gmdate('Y-m-d') . '-%']);
        $oud = glob("$map/*.mp3") ?: [];
        usort($oud, fn($a, $b) => filemtime($b) <=> filemtime($a));
        $som = 0;
        foreach ($oud as $q) {
            if (($som += filesize($q)) > BEWAAR_MB * 1_000_000) {
                @unlink($q);
            }
        }
    }
}
$geluid($mp3);

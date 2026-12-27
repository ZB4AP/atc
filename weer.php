<?php
/** Actuele METAR van een vliegveld uit het spel, van aviationweather.gov (NOAA). Tien minuten bewaard. */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$veld = strtoupper((string) ($_GET['veld'] ?? ''));
if (!in_array($veld, ['EHAM', 'EDDF', 'EGLL', 'KJFK', 'EBBR', 'EDDL', 'EGCC', 'KSAN', 'EHBK', 'EDDG', 'EGLC', 'KBTV'], true)) {
    http_response_code(404);
    exit('{"fout":"onbekend veld"}');
}
$map = __DIR__ . '/data/weer';
is_dir($map) || @mkdir($map, 0775, true);
$f = "$map/$veld.json";
$oud = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
if (!$oud || $oud['t'] < time() - 600) {
    $ruw = @file_get_contents("https://aviationweather.gov/api/data/metar?ids=$veld&format=raw", false, stream_context_create(['http' => ['timeout' => 5, 'user_agent' => 'atc.skln.nl']]));
    $regel = trim(preg_replace('/^(METAR|SPECI)\s+/', '', trim(strtok((string) $ruw, "\n") ?: '')) ?? '');
    if (preg_match('/^' . $veld . ' \d{6}Z [ -~]{5,300}$/', $regel)) {
        $oud = ['metar' => $regel, 't' => time()];
        @file_put_contents($f, json_encode($oud), LOCK_EX);
    }
}
// Ouder dan drie uur is geen actueel weer meer
if (!$oud || $oud['t'] < time() - 10800) {
    http_response_code(503);
    exit('{"fout":"geen actuele METAR"}');
}
echo json_encode(['metar' => $oud['metar']]);

<?php
/**
 * Haalt het spraakmodel (Whisper base.en, MIT) één keer op en zet het in model/. Het spel vraagt hier zelf om als het er nog niet staat.
 * De adressen liggen vast; een bezoeker kan niets anders laten ophalen. Is het afgebroken, dan gaat het de volgende keer verder.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
const BRON = 'https://huggingface.co/Xenova/whisper-base.en/resolve/main/';
const BESTANDEN = ['config.json' => 500, 'generation_config.json' => 100, 'preprocessor_config.json' => 100, 'tokenizer.json' => 500_000, 'tokenizer_config.json' => 100,
    'onnx/encoder_model_quantized.onnx' => 10_000_000, 'onnx/decoder_model_merged_quantized.onnx' => 20_000_000];   // bestand => kleinste grootte die kan kloppen
function klaar(string $stand, int $code = 200): never
{
    http_response_code($code);
    exit(json_encode(['stand' => $stand]));
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    klaar('alleen POST', 405);
}
$map = __DIR__ . '/model/whisper-base.en';
if (is_file("$map/klaar.json")) {
    klaar('klaar');
}
if (!is_dir("$map/onnx") && !@mkdir("$map/onnx", 0775, true) && !is_dir("$map/onnx")) {
    klaar('de map model is niet schrijfbaar', 500);
}
$slot = fopen("$map/bezig.lock", 'c+');
if (!$slot || !flock($slot, LOCK_EX | LOCK_NB)) {
    klaar('bezig');
}
// Na een mislukte poging tien minuten wachten
if (time() - (int) stream_get_contents($slot) < 600) {
    klaar('later', 503);
}
ignore_user_abort(true);
set_time_limit(0);
foreach (BESTANDEN as $naam => $min) {
    $f = "$map/$naam";
    if (is_file($f) && filesize($f) >= $min) {
        continue;
    }
    $h = fopen("$f.deel", 'w');
    $c = curl_init(BRON . $naam);
    curl_setopt_array($c, [CURLOPT_FILE => $h, CURLOPT_FOLLOWLOCATION => true, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_FAILONERROR => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_LOW_SPEED_LIMIT => 1000, CURLOPT_LOW_SPEED_TIME => 60, CURLOPT_USERAGENT => 'atc.skln.nl']);
    $ok = curl_exec($c);
    fclose($h);
    clearstatcache();
    if (!$ok || filesize("$f.deel") < $min || !rename("$f.deel", $f)) {
        @unlink("$f.deel");
        error_log('ATC spraakmodel: ' . $naam . ' niet opgehaald: ' . curl_error($c));
        ftruncate($slot, 0);
        rewind($slot);
        fwrite($slot, (string) time());
        klaar('ophalen is niet gelukt', 502);
    }
}
file_put_contents("$map/klaar.json", json_encode(['model' => 'whisper-base.en', 'op' => gmdate('c')]));
klaar('klaar');

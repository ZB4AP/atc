<?php
/**
 * Samen spelen. De gastheer draait het spel en stuurt elke seconde de stand; de gast haalt die op en stuurt zijn opdrachten.
 * Wordt alleen vanuit api.php gebruikt ($a, $in, $tekst, $getal en $stand komen daarvandaan).
 */
declare(strict_types=1);
if (!function_exists('speler')) {
    http_response_code(404);
    exit;
}
$p = speler();
$nu = (int) (microtime(true) * 1000);
$code = strtoupper($tekst('code', 6));
$kamer = function (string $wie) use ($code, $p): array {
    $k = vraag('SELECT code, gastheer, gast, rol, kop, nr, gezien_g, gezien_m FROM atc_kamers WHERE code = ?', [$code])->fetch();
    return $k && (int) $k[$wie] === (int) $p['id'] ? $k : fout('kamer', 404);
};
/** Berichten versturen en ophalen; wat de ander bevestigd heeft, gaat weg. */
$post = function (string $aan, string $voor) use ($code, $in, $getal): array {
    foreach (array_slice(is_array($in['berichten'] ?? null) ? $in['berichten'] : [], 0, 50) as $b) {
        $t = json_encode($b, JSON_UNESCAPED_UNICODE);
        if (strlen($t) < 4000) {
            vraag('INSERT INTO atc_berichten (code, naar, inhoud) VALUES (?, ?, ?)', [$code, $aan, $t]);
        }
    }
    $laatste = $getal('laatste', 0, PHP_INT_MAX);
    vraag('DELETE FROM atc_berichten WHERE code = ? AND naar = ? AND id <= ?', [$code, $voor, $laatste]);
    return array_map(fn($r) => ['nr' => (int) $r['id'], 'b' => json_decode($r['inhoud'])], vraag('SELECT id, inhoud FROM atc_berichten WHERE code = ? AND naar = ? ORDER BY id LIMIT 100', [$code, $voor])->fetchAll());
};
$naam = fn($id) => $id ? vraag('SELECT naam FROM atc_spelers WHERE id = ?', [$id])->fetchColumn() : null;

switch ($a) {
    case 'kamer_maak':
        $rol = $tekst('rol', 3) === 'gnd' ? 'gnd' : 'twr';
        $kop = json_encode($in['kop'] ?? [], JSON_UNESCAPED_UNICODE);
        if (strlen($kop) > 2000) {
            fout('kop');
        }
        vraag('DELETE FROM atc_kamers WHERE gastheer = ? OR op < UTC_TIMESTAMP() - INTERVAL 1 DAY', [$p['id']]);
        for ($i = 0; $i < 20; $i++) {
            $c = '';
            for ($j = 0; $j < 5; $j++) {
                $c .= 'ABCDEFGHJKLMNPQRSTUVWXYZ'[random_int(0, 23)];
            }
            if (vraag('INSERT IGNORE INTO atc_kamers (code, gastheer, rol, kop, stand, nr, gezien_g, op) VALUES (?, ?, ?, ?, ?, 1, ?, UTC_TIMESTAMP())', [$c, $p['id'], $rol, $kop, $stand(), $nu])->rowCount()) {
                uit(['code' => $c]);
            }
        }
        fout('server', 500);

    case 'kamer_in':
        $r = rem('kamer', $p['naam'], 20);
        $k = vraag('SELECT * FROM atc_kamers WHERE code = ?', [$code])->fetch();
        if (!$k || (int) $k['gastheer'] === (int) $p['id'] || $nu - (int) $k['gezien_g'] > 60_000) {
            $mis($r);
            fout('kamer', 404);
        }
        if (!vraag('UPDATE atc_kamers SET gast = ?, gezien_m = ? WHERE code = ? AND (gast IS NULL OR gast = ? OR gezien_m < ?)', [$p['id'], $nu, $code, $p['id'], $nu - 60_000])->rowCount()) {
            fout('vol', 409);
        }
        vraag('DELETE FROM atc_berichten WHERE code = ?', [$code]);
        uit(['rol' => $k['rol'] === 'gnd' ? 'twr' : 'gnd', 'kop' => json_decode($k['kop']), 'stand' => $k['stand'], 'nr' => (int) $k['nr'], 'ander' => $naam($k['gastheer'])]);

    case 'kamer_host':
        $k = $kamer('gastheer');
        vraag('UPDATE atc_kamers SET stand = ?, nr = nr + 1, gezien_g = ? WHERE code = ?', [$stand(), $nu, $code]);
        uit(['berichten' => $post('m', 'g'), 'ander' => $naam($k['gast']), 'stil' => $k['gast'] ? $nu - (int) $k['gezien_m'] : null]);

    case 'kamer_gast':
        $k = $kamer('gast');
        vraag('UPDATE atc_kamers SET gezien_m = ? WHERE code = ?', [$nu, $code]);
        $s = (int) $k['nr'] !== $getal('nr', 0, PHP_INT_MAX) ? vraag('SELECT stand, nr FROM atc_kamers WHERE code = ?', [$code])->fetch() : null;
        uit(['berichten' => $post('g', 'm'), 'ander' => $naam($k['gastheer']), 'stil' => $nu - (int) $k['gezien_g']] + ($s ? ['stand' => $s['stand'], 'nr' => (int) $s['nr']] : []));

    case 'kamer_weg':
        vraag('UPDATE atc_kamers SET gast = NULL WHERE code = ? AND gast = ?', [$code, $p['id']]);
        vraag('DELETE FROM atc_kamers WHERE code = ? AND gastheer = ?', [$code, $p['id']]);
        uit(['ok' => true]);
}

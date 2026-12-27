<?php
/**
 * Accounts, bewaarde diensten, levels, badges en samen spelen. Antwoordt altijd met JSON.
 * Een verzoek is api.php?a=naam met JSON als inhoud. De kop X-ATC is verplicht: een vreemde site kan die niet meesturen.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
require __DIR__ . '/inc/db.php';

function uit(array $d, int $code = 200): never
{
    http_response_code($code);
    exit(json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}
function fout(string $wat, int $code = 400): never
{
    uit(['fout' => $wat], $code);
}
set_exception_handler(function (Throwable $e) {
    error_log('ATC api: ' . $e->getMessage() . ' in ' . basename($e->getFile()) . ':' . $e->getLine());
    fout('server', 500);
});

if (!config()) {
    uit(['stand' => 'geen']);          // geen database ingesteld: spelen zonder account
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !isset($_SERVER['HTTP_X_ATC'])) {
    fout('verzoek', 405);
}
$ruw = file_get_contents('php://input', length: 3_000_000);
$in = json_decode($ruw ?: '{}', true);
if (!is_array($in)) {
    fout('verzoek');
}
$a = (string) ($_GET['a'] ?? '');
const KOEK = 'atc';
const DAGEN = 60;

$tekst = fn(string $k, int $max = 200): string => mb_substr(trim(is_string($in[$k] ?? null) ? $in[$k] : ''), 0, $max);
$getal = fn(string $k, int $min, int $max): int => max($min, min($max, (int) (is_numeric($in[$k] ?? null) ? $in[$k] : 0)));

function koek(string $w, int $tot): void
{
    setcookie(KOEK, $w, ['expires' => $tot, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https']);
}
function inloggen(int $id): void
{
    $s = bin2hex(random_bytes(32));
    vraag('INSERT INTO atc_sessies VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ' . DAGEN . ' DAY)', [hash('sha256', $s), $id]);
    vraag('DELETE FROM atc_sessies WHERE tot < UTC_TIMESTAMP()');
    vraag('UPDATE atc_spelers SET laatst = UTC_TIMESTAMP() WHERE id = ?', [$id]);
    koek($s, time() + DAGEN * 86400);
}
/** De speler die bij dit verzoek hoort, of null. */
function ik(): ?array
{
    $s = $_COOKIE[KOEK] ?? '';
    if (!is_string($s) || strlen($s) !== 64) {
        return null;
    }
    return vraag('SELECT p.* FROM atc_sessies s JOIN atc_spelers p ON p.id = s.speler WHERE s.sleutel = ? AND s.tot > UTC_TIMESTAMP()', [hash('sha256', $s)])->fetch() ?: null;
}
function speler(): array
{
    $p = ik();
    if (!$p) {
        fout('uit', 401);
    }
    if ($p['stand'] !== 'ok') {
        fout('wacht', 403);
    }
    return $p;
}
function beheerder(): array
{
    $p = speler();
    if (!$p['beheer']) {
        fout('geen beheer', 403);
    }
    return $p;
}
/** Rem op raden: na te veel mislukte pogingen een kwartier wachten. */
function rem(string $soort, string $naam = '', int $max = 10): string
{
    $wie = hash('sha256', $soort . '|' . mb_strtolower($naam) . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
    vraag('DELETE FROM atc_pogingen WHERE op < UTC_TIMESTAMP() - INTERVAL 1 DAY');
    if ((int) vraag('SELECT COUNT(*) FROM atc_pogingen WHERE wie = ? AND op > UTC_TIMESTAMP() - INTERVAL 15 MINUTE', [$wie])->fetchColumn() >= $max) {
        fout('teveel', 429);
    }
    return $wie;
}
$mis = fn(string ...$wie) => array_map(fn($w) => vraag('INSERT INTO atc_pogingen (wie, op) VALUES (?, UTC_TIMESTAMP())', [$w]), $wie);

/* ── levels en badges ── */
const FACTOR = ['beginner' => 1, 'geoefend' => 1.5, 'prof' => 2, 'expert' => 3];
const VELDEN = ['eham', 'eddf', 'egll', 'kjfk', 'ebbr', 'eddl', 'egcc', 'ksan', 'ehbk', 'eddg', 'eglc', 'kbtv'];
/** Level n begint bij 100 × n × (n − 1) punten: 2 bij 200, 3 bij 600, 4 bij 1200. */
function level(int $xp): int
{
    return (int) floor((1 + sqrt(1 + $xp / 25)) / 2);
}
function profiel(array $p): array
{
    $l = level((int) $p['xp']);
    return ['naam' => $p['naam'], 'stand' => $p['stand'], 'beheer' => (bool) $p['beheer'], 'tijdelijk' => (bool) $p['tijdelijk'], 'xp' => (int) $p['xp'], 'level' => $l, 'van' => 100 * $l * ($l - 1), 'tot' => 100 * $l * ($l + 1), 'geoefend' => json_decode($p['geoefend'] ?? '[]', true) ?: [],
        'badges' => vraag('SELECT badge FROM atc_badges WHERE speler = ? ORDER BY op', [$p['id']])->fetchAll(PDO::FETCH_COLUMN)];
}
/** Kijkt welke badges de speler verdient en geeft de nieuwe terug. */
function badges(int $id): array
{
    $d = vraag('SELECT COUNT(*) n, COALESCE(SUM(starts + landingen), 0) vluchten, COUNT(DISTINCT veld) velden, COUNT(DISTINCT IF(positie = "app", 1, NULL)) radar, MAX(starts + landingen) meeste, MAX(IF(incidenten = 0 AND doorstarts = 0 AND minuten >= 30, 1, 0)) schoon, MAX(IF(niveau = "prof" AND score >= 200, 1, 0)) prof, MAX(IF(niveau = "expert" AND score >= 200, 1, 0)) expert, MAX(samen) samen FROM atc_diensten WHERE speler = ? AND score > 0', [$id])->fetch();
    $p = vraag('SELECT geoefend FROM atc_spelers WHERE id = ?', [$id])->fetchColumn();
    $heeft = ['eerste' => $d['n'] >= 1, 'geoefend' => count(json_decode($p ?: '[]', true) ?: []) >= 13, 'vluchten50' => $d['vluchten'] >= 50, 'vluchten500' => $d['vluchten'] >= 500, 'druk' => $d['meeste'] >= 40, 'schoon' => (bool) $d['schoon'], 'velden4' => $d['velden'] >= 4, 'velden12' => $d['velden'] >= 12, 'radar' => $d['radar'] >= 1, 'prof' => (bool) $d['prof'], 'expert' => (bool) $d['expert'], 'samen' => (bool) $d['samen']];
    $nieuw = [];
    foreach (array_keys(array_filter($heeft)) as $b) {
        if (vraag('INSERT IGNORE INTO atc_badges VALUES (?, ?, UTC_TIMESTAMP())', [$id, $b])->rowCount()) {
            $nieuw[] = $b;
        }
    }
    return $nieuw;
}
$wachtwoordOk = fn(string $w): bool => mb_strlen($w) >= 10 && strlen($w) <= 200;
$ww = fn(string $k): string => is_string($in[$k] ?? null) ? $in[$k] : '';
$sid = function () use ($tekst): string {
    $s = $tekst('id', 20);
    return preg_match('/^[a-z0-9]{4,20}$/', $s) ? $s : fout('id');
};

/** De stand van een spel komt en gaat als tekst: de server hoeft hem niet te begrijpen, en zo blijft hij precies gelijk. */
$stand = function () use ($in): string {
    $s = $in['stand'] ?? null;
    return is_string($s) && strlen($s) < 2_500_000 && str_starts_with($s, '{') && json_validate_($s) ? $s : fout('stand');
};
function json_validate_(string $s): bool
{
    return is_object(json_decode($s));
}

switch ($a) {
    case 'ik':
        $p = ik();
        uit($p ? ['stand' => $p['stand'] === 'ok' ? 'in' : $p['stand']] + ['speler' => profiel($p)] : ['stand' => 'uit']);

    case 'nieuw':
        $r = rem('nieuw', '', 5);
        $naam = $tekst('naam', 24);
        $email = mb_strtolower($tekst('email', 190));
        if (!preg_match('/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,23}$/u', $naam)) {
            fout('naam');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            fout('email');
        }
        if (!$wachtwoordOk($ww('wachtwoord'))) {
            fout('wachtwoord');
        }
        $mis($r);
        try {
            vraag('INSERT INTO atc_spelers (naam, email, wachtwoord, taal, gemaakt) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())', [$naam, $email, password_hash($ww('wachtwoord'), PASSWORD_DEFAULT), $tekst('taal', 2) === 'nl' ? 'nl' : 'en']);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fout('bestaat', 409);
            }
            throw $e;
        }
        inloggen((int) db()->lastInsertId());
        if ($naar = filter_var(config()['meld_aan'] ?? '', FILTER_VALIDATE_EMAIL)) {
            @mail($naar, 'ATC Tower Simulator: nieuw account', "$naam ($email) vraagt een account aan.\n\nGoedkeuren: https://" . preg_replace('/[^a-z0-9.:-]/i', '', $_SERVER['HTTP_HOST'] ?? '') . '/beheer/', ['Content-Type' => 'text/plain; charset=utf-8']);
        }
        uit(['stand' => 'wacht']);

    case 'in':
        $wie = $tekst('naam', 190);
        $r = rem('in', '', 30);
        $q = rem('in', $wie);
        $p = vraag('SELECT * FROM atc_spelers WHERE naam = ? OR email = ?', [$wie, mb_strtolower($wie)])->fetch();
        // Ook zonder account even lang rekenen, zodat de tijd niets verraadt
        if (!password_verify($ww('wachtwoord'), $p['wachtwoord'] ?? '$2y$12$abcdefghijklmnopqrstuuGd6m8o5YwYhYk5yq2l3m4n5o6p7q8r9s') || !$p) {
            $mis($r, $q);
            fout('login', 401);
        }
        inloggen((int) $p['id']);
        uit(['stand' => $p['stand'] === 'ok' ? 'in' : $p['stand'], 'speler' => profiel($p)]);

    case 'uit':
        vraag('DELETE FROM atc_sessies WHERE sleutel = ?', [hash('sha256', (string) ($_COOKIE[KOEK] ?? ''))]);
        koek('', 1);
        uit(['stand' => 'uit']);

    case 'wachtwoord':
        $p = speler();
        $q = rem('ww', $p['naam']);
        if (!password_verify($ww('oud'), $p['wachtwoord'])) {
            $mis($q);
            fout('login', 401);
        }
        if (!$wachtwoordOk($ww('nieuw'))) {
            fout('wachtwoord');
        }
        vraag('UPDATE atc_spelers SET wachtwoord = ?, tijdelijk = 0 WHERE id = ?', [password_hash($ww('nieuw'), PASSWORD_DEFAULT), $p['id']]);
        vraag('DELETE FROM atc_sessies WHERE speler = ?', [$p['id']]);
        inloggen((int) $p['id']);
        uit(['ok' => true]);

    case 'weg':
        $p = speler();
        $q = rem('ww', $p['naam']);
        if (!password_verify($ww('wachtwoord'), $p['wachtwoord'])) {
            $mis($q);
            fout('login', 401);
        }
        vraag('DELETE FROM atc_spelers WHERE id = ?', [$p['id']]);
        koek('', 1);
        uit(['stand' => 'uit']);

    case 'geoefend':
        $p = speler();
        $l = array_values(array_unique(array_filter(is_array($in['lijst'] ?? null) ? $in['lijst'] : [], fn($q) => is_string($q) && preg_match('/^[a-z]{2,12}$/', $q))));
        $l = array_slice(array_values(array_unique([...(json_decode($p['geoefend'] ?? '[]', true) ?: []), ...$l])), 0, 40);
        vraag('UPDATE atc_spelers SET geoefend = ? WHERE id = ?', [json_encode($l), $p['id']]);
        uit(['nieuw' => badges((int) $p['id'])]);

    case 'saves':
        $p = speler();
        uit(['saves' => array_map(fn($r) => (json_decode($r['kop'], true) ?: []) + ['id' => $r['sid'], 'op' => (int) $r['op']], vraag('SELECT sid, kop, op FROM atc_saves WHERE speler = ? ORDER BY op DESC', [$p['id']])->fetchAll())]);

    case 'save':
        $p = speler();
        $s = vraag('SELECT stand FROM atc_saves WHERE speler = ? AND sid = ?', [$p['id'], $sid()])->fetchColumn();
        uit($s === false ? ['fout' => 'weg'] : ['stand' => $s], $s === false ? 404 : 200);

    case 'bewaar':
        $p = speler();
        if (!is_array($in['kop'] ?? null)) {
            fout('kop');
        }
        $kop = json_encode($in['kop'], JSON_UNESCAPED_UNICODE);
        if (strlen($kop) > 2000) {
            fout('kop');
        }
        vraag('REPLACE INTO atc_saves VALUES (?, ?, ?, ?, ?)', [$p['id'], $sid(), $kop, $stand(), $getal('op', 0, 9_999_999_999_999)]);
        foreach (vraag('SELECT sid FROM atc_saves WHERE speler = ? ORDER BY op DESC LIMIT 50 OFFSET 8', [$p['id']])->fetchAll(PDO::FETCH_COLUMN) as $oud) {
            vraag('DELETE FROM atc_saves WHERE speler = ? AND sid = ?', [$p['id'], $oud]);
        }
        uit(['ok' => true]);

    case 'wis':
        $p = speler();
        vraag('DELETE FROM atc_saves WHERE speler = ? AND sid = ?', [$p['id'], $sid()]);
        uit(['ok' => true]);

    case 'klaar':   // dienst afgerond: punten, level en badges
        $p = speler();
        $s = $sid();
        $min = $getal('minuten', 0, 1440);
        $n = $tekst('niveau', 10);
        $veld = $tekst('veld', 4);
        if (!isset(FACTOR[$n]) || !in_array($veld, VELDEN, true) || !in_array($tekst('positie', 5), ['beide', 'gnd', 'twr', 'app'], true)) {
            fout('dienst');
        }
        // Meer dan ongeveer 40 punten per minuut kan niet, ook niet als er versneld is
        $score = $getal('score', -5000, 40 * ($min + 1));
        $starts = $getal('starts', 0, $min + 2);
        $land = $getal('landingen', 0, $min + 2);
        $samen = (int) (bool) vraag('SELECT 1 FROM atc_kamers WHERE code = ? AND (gastheer = ? OR gast = ?) AND gast IS NOT NULL', [$tekst('kamer', 6), $p['id'], $p['id']])->fetchColumn();
        $xp = (int) round(max(0, $score) * FACTOR[$n]);
        $voor = level((int) $p['xp']);
        if (vraag('INSERT IGNORE INTO atc_diensten VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())', [$p['id'], $s, $veld, $tekst('positie', 5), $n, $score, $min, $starts, $land, $getal('incidenten', 0, 999), $getal('doorstarts', 0, 999), $samen, $xp])->rowCount()) {
            vraag('UPDATE atc_spelers SET xp = xp + ? WHERE id = ?', [$xp, $p['id']]);
        } else {
            $xp = 0;
        }
        vraag('DELETE FROM atc_saves WHERE speler = ? AND sid = ?', [$p['id'], $s]);
        $nieuw = badges((int) $p['id']);
        $na = profiel(speler());
        uit(['xp' => $xp, 'hoger' => $na['level'] > $voor, 'nieuw' => $nieuw, 'speler' => $na]);

    case 'overzicht':   // eigen laatste diensten
        $p = speler();
        uit(['diensten' => vraag('SELECT veld, positie, niveau, score, minuten, starts, landingen, xp, op FROM atc_diensten WHERE speler = ? ORDER BY op DESC LIMIT 20', [$p['id']])->fetchAll()]);

    /* ── beheer ── */
    case 'beheer_eerste':
        $p = ik() ?? fout('uit', 401);
        $r = rem('beheer', '', 5);
        $code = (string) (config()['beheercode'] ?? '');
        if (strlen($code) < 12) {
            fout('geencode', 409);
        }
        if (vraag('SELECT 1 FROM atc_spelers WHERE beheer = 1 LIMIT 1')->fetchColumn()) {
            fout('aleen', 409);
        }
        if (!hash_equals($code, $ww('code'))) {
            $mis($r);
            fout('code', 401);
        }
        vraag('UPDATE atc_spelers SET beheer = 1, stand = "ok" WHERE id = ?', [$p['id']]);
        uit(['ok' => true]);

    case 'beheer_lijst':
        beheerder();
        uit(['spelers' => vraag('SELECT p.id, p.naam, p.email, p.stand, p.beheer, p.xp, p.gemaakt, p.laatst, COUNT(d.sid) diensten, COALESCE(SUM(d.minuten), 0) minuten FROM atc_spelers p LEFT JOIN atc_diensten d ON d.speler = p.id GROUP BY p.id ORDER BY p.stand = "wacht" DESC, p.gemaakt DESC LIMIT 1000')->fetchAll()]);

    case 'beheer_doe':
        $b = beheerder();
        $id = $getal('speler', 1, PHP_INT_MAX);
        if ($id === (int) $b['id']) {
            fout('jezelf', 409);
        }
        $q = vraag('SELECT * FROM atc_spelers WHERE id = ?', [$id])->fetch() ?: fout('weg', 404);
        switch ($tekst('wat', 20)) {
            case 'goed':
                vraag('UPDATE atc_spelers SET stand = "ok" WHERE id = ?', [$id]);
                if ($q['stand'] === 'wacht') {
                    $nl = $q['taal'] === 'nl';
                    @mail($q['email'], $nl ? 'Je account is goedgekeurd' : 'Your account is approved', ($nl ? "Hallo {$q['naam']},\n\nJe kunt nu spelen: " : "Hi {$q['naam']},\n\nYou can start playing: ") . 'https://' . preg_replace('/[^a-z0-9.:-]/i', '', $_SERVER['HTTP_HOST'] ?? '') . "/\n\nATC Tower Simulator", ['Content-Type' => 'text/plain; charset=utf-8']);
                }
                break;
            case 'dicht':
                vraag('UPDATE atc_spelers SET stand = "dicht" WHERE id = ?', [$id]);
                vraag('DELETE FROM atc_sessies WHERE speler = ?', [$id]);
                break;
            case 'weg':
                vraag('DELETE FROM atc_spelers WHERE id = ?', [$id]);
                break;
            case 'wachtwoord':
                $nieuw = implode('-', str_split(substr(str_replace(['+', '/', '=', '0', 'O', 'l', 'I', '1'], '', base64_encode(random_bytes(40))), 0, 12), 4));
                vraag('UPDATE atc_spelers SET wachtwoord = ?, tijdelijk = 1 WHERE id = ?', [password_hash($nieuw, PASSWORD_DEFAULT), $id]);
                vraag('DELETE FROM atc_sessies WHERE speler = ?', [$id]);
                uit(['ok' => true, 'nieuw' => $nieuw]);
            default:
                fout('wat');
        }
        uit(['ok' => true]);

    default:
        if (str_starts_with($a, 'kamer_')) {
            require __DIR__ . '/inc/kamers.php';
        }
        fout('onbekend', 404);
}

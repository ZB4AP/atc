<?php
/** Verbinding met de database, en de tabellen. Die maakt het spel zelf aan. */
declare(strict_types=1);

function config(): ?array
{
    static $c = false;
    if ($c === false) {
        $f = getenv('ATC_CONFIG') ?: dirname(__DIR__) . '/config.lokaal.php';
        $c = is_file($f) ? require $f : null;
        if (!is_array($c) || ($c['database'] ?? '') === '') {
            $c = null;
        }
    }
    return $c;
}

const SCHEMA = 2;
const TABELLEN = [
    'CREATE TABLE IF NOT EXISTS atc_spelers (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, naam VARCHAR(24) NOT NULL UNIQUE, email VARCHAR(190) NOT NULL UNIQUE, wachtwoord VARCHAR(255) NOT NULL, stand ENUM("wacht","ok","dicht") NOT NULL DEFAULT "wacht", beheer TINYINT NOT NULL DEFAULT 0, tijdelijk TINYINT NOT NULL DEFAULT 0, xp INT UNSIGNED NOT NULL DEFAULT 0, taal CHAR(2) NOT NULL DEFAULT "en", geoefend TEXT NULL, gemaakt DATETIME NOT NULL, laatst DATETIME NULL)',
    'CREATE TABLE IF NOT EXISTS atc_sessies (sleutel CHAR(64) PRIMARY KEY, speler INT UNSIGNED NOT NULL, tot DATETIME NOT NULL, INDEX (speler), INDEX (tot), FOREIGN KEY (speler) REFERENCES atc_spelers (id) ON DELETE CASCADE)',
    'CREATE TABLE IF NOT EXISTS atc_saves (speler INT UNSIGNED NOT NULL, sid VARCHAR(20) NOT NULL, kop TEXT NOT NULL, stand MEDIUMTEXT NOT NULL, op BIGINT NOT NULL, PRIMARY KEY (speler, sid), FOREIGN KEY (speler) REFERENCES atc_spelers (id) ON DELETE CASCADE)',
    'CREATE TABLE IF NOT EXISTS atc_diensten (speler INT UNSIGNED NOT NULL, sid VARCHAR(20) NOT NULL, veld CHAR(4) NOT NULL, positie VARCHAR(5) NOT NULL, niveau VARCHAR(10) NOT NULL, score INT NOT NULL, minuten INT NOT NULL, starts INT NOT NULL, landingen INT NOT NULL, incidenten INT NOT NULL, doorstarts INT NOT NULL, samen TINYINT NOT NULL DEFAULT 0, xp INT NOT NULL, op DATETIME NOT NULL, PRIMARY KEY (speler, sid), FOREIGN KEY (speler) REFERENCES atc_spelers (id) ON DELETE CASCADE)',
    'CREATE TABLE IF NOT EXISTS atc_badges (speler INT UNSIGNED NOT NULL, badge VARCHAR(20) NOT NULL, op DATETIME NOT NULL, PRIMARY KEY (speler, badge), FOREIGN KEY (speler) REFERENCES atc_spelers (id) ON DELETE CASCADE)',
    'CREATE TABLE IF NOT EXISTS atc_pogingen (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, wie CHAR(64) NOT NULL, op DATETIME NOT NULL, INDEX (wie, op))',
    'CREATE TABLE IF NOT EXISTS atc_kamers (code CHAR(6) PRIMARY KEY, gastheer INT UNSIGNED NOT NULL, gast INT UNSIGNED NULL, rol CHAR(3) NOT NULL, kop TEXT NOT NULL, stand MEDIUMTEXT NULL, nr INT UNSIGNED NOT NULL DEFAULT 0, gezien_g BIGINT NOT NULL DEFAULT 0, gezien_m BIGINT NOT NULL DEFAULT 0, op DATETIME NOT NULL, FOREIGN KEY (gastheer) REFERENCES atc_spelers (id) ON DELETE CASCADE, FOREIGN KEY (gast) REFERENCES atc_spelers (id) ON DELETE CASCADE)',
    'CREATE TABLE IF NOT EXISTS atc_berichten (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code CHAR(6) NOT NULL, naar CHAR(1) NOT NULL, inhoud TEXT NOT NULL, INDEX (code, naar, id), FOREIGN KEY (code) REFERENCES atc_kamers (code) ON DELETE CASCADE)',
];

function db(): PDO
{
    static $db = null;
    if ($db) {
        return $db;
    }
    $c = config();
    $db = new PDO("mysql:host={$c['host']};dbname={$c['database']};charset=utf8mb4", $c['gebruiker'], $c['wachtwoord'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
    $db->exec("SET time_zone = '+00:00'");
    try {
        $v = (int) $db->query('SELECT versie FROM atc_schema')->fetchColumn();
    } catch (PDOException) {
        $v = 0;
    }
    if ($v < SCHEMA) {
        foreach (TABELLEN as $t) {
            $db->exec($t . ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        }
        $db->exec('CREATE TABLE IF NOT EXISTS atc_schema (versie INT PRIMARY KEY)');
        $db->exec('DELETE FROM atc_schema');
        $db->exec('INSERT INTO atc_schema VALUES (' . SCHEMA . ')');
    }
    return $db;
}

/** Vraag met waarden; geeft het statement terug. */
function vraag(string $sql, array $w = []): PDOStatement
{
    $s = db()->prepare($sql);
    $s->execute($w);
    return $s;
}

/** Stuurt een mail uit naam van het spel. Zonder afzender vult de server zelf een adres van het hostingaccount in. */
function mail_uit(string $naar, string $onderwerp, string $tekst): bool
{
    $van = config()['afzender'] ?? '';
    if (!filter_var($van, FILTER_VALIDATE_EMAIL)) {
        // Het hoofddomein, dus skln.nl en niet atc.skln.nl: alleen daarvoor staat in de DNS dat deze server mag mailen
        $host = preg_replace('/:\d+$|[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? '') ?: 'localhost';
        $van = 'noreply@' . implode('.', array_slice(explode('.', $host), -2));
    }
    // -f zet ook het adres op de envelop goed, want daar kijkt de ontvanger naar bij de spamcontrole
    return @mail($naar, $onderwerp, $tekst, ['From' => "ATC Tower Simulator <$van>", 'Content-Type' => 'text/plain; charset=utf-8'], '-f' . escapeshellarg($van));
}

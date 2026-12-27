<?php
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
require dirname(__DIR__) . '/inc/versie.php';
?>
<!DOCTYPE html>
<html lang="en" data-versie="<?= $versie ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manual – ATC Tower Simulator</title>
<base href="../">
<meta name="description" content="How to talk to pilots, every instruction with an example, all airline callsigns and a practice session for each function.">
<meta name="theme-color" content="#0a1a2b">
<link rel="icon" href="beeld/icoon.svg" type="image/svg+xml">
<link rel="stylesheet" href="css/app.css?v=<?= $versie ?>">
<link rel="stylesheet" href="css/help.css?v=<?= $versie ?>">
<script type="importmap"><?= json_encode(['imports' => array_combine(array_map(fn($k) => $k, array_keys($map)), $map)], JSON_UNESCAPED_SLASHES) ?></script>
</head>
<body class="hulp">
<nav id="hulpnav"></nav>
<main id="hulp"></main>
<script type="module" src="<?= $map['./js/help.js'] ?? 'js/help.js' ?>"></script>
</body>
</html>

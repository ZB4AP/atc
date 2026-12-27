<?php
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
require dirname(__DIR__) . '/inc/versie.php';
?>
<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Accounts – ATC Tower Simulator</title>
<base href="../">
<link rel="icon" href="beeld/icoon.svg" type="image/svg+xml">
<link rel="stylesheet" href="css/app.css?v=<?= $versie ?>">
<link rel="stylesheet" href="css/beheer.css?v=<?= $versie ?>">
<script type="importmap"><?= json_encode(['imports' => $map], JSON_UNESCAPED_SLASHES) ?></script>
</head>
<body class="beheer">
<main id="beheer"></main>
<script type="module" src="<?= $map['./js/beheer.js'] ?? 'js/beheer.js' ?>"></script>
</body>
</html>

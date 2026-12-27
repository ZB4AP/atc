<?php
/** Geeft elk script zijn versie in het adres (importmap), zodat een browser na een update nooit oude en nieuwe bestanden mengt. */
$wortel = dirname(__DIR__);
$map = [];
foreach (glob("$wortel/js/*.js") ?: [] as $f) {
    $n = 'js/' . basename($f);
    $map["./$n"] = "./$n?v=" . substr(md5_file($f), 0, 10);
}
$versie = substr(md5(implode('', $map) . implode('', array_map('md5_file', glob("$wortel/{data/*.json,css/*.css,js/lib/*}", GLOB_BRACE) ?: []))), 0, 10);

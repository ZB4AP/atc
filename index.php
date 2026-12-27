<?php
/**
 * De pagina van het spel. Elk script krijgt zijn versie in het adres (importmap), zodat een browser na een update nooit oude en nieuwe bestanden mengt.
 */
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
require __DIR__ . '/inc/versie.php';
?>
<!DOCTYPE html>
<html lang="en" data-versie="<?= $versie ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ATC Tower Simulator</title>
<meta name="description" content="Air traffic control simulator: run the tower at Amsterdam Schiphol with your voice, the buttons or the keyboard.">
<meta name="theme-color" content="#0a1a2b">
<link rel="manifest" href="manifest.webmanifest">
<meta property="og:title" content="ATC Tower Simulator">
<meta property="og:description" content="Run the traffic at a real airport. Talk to the pilots, or use the buttons.">
<meta property="og:image" content="https://atc.skln.nl/beeld/deel.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="beeld/icoon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="beeld/icoon-192.png">
<link rel="stylesheet" href="css/app.css?v=<?= $versie ?>">
<script type="importmap"><?= json_encode(['imports' => $map], JSON_UNESCAPED_SLASHES) ?></script>
</head>
<body>

<main id="start" data-menu>
  <div id="paneel">
    <div class="taalkeus" role="group" data-t-label="taal"><button type="button" data-taal="en">English</button><button type="button" data-taal="nl">Nederlands</button></div>
    <h1><span data-t="titel"></span><small data-t="intro"></small></h1>

    <section id="account" hidden></section>

    <section id="menu" hidden>
      <div id="ikben" hidden></div>
      <h2 data-t="opgeslagen"></h2>
      <div id="saves"></div>
      <h2 data-t="nieuwSpel"></h2>
      <button type="button" class="groot" id="single"><b data-t="single"></b><i data-t="single_u"></i></button>
      <button type="button" class="groot" id="multi"><b data-t="multi"></b><i data-t="multi_u"></i></button>
      <a class="groot" href="help/"><b data-t="hulp"></b><i data-t="hulp_u"></i></a>
      <button type="button" class="link" data-open="toetsen" data-t="instellingen"></button>
    </section>

    <section id="samen" hidden>
      <button type="button" class="link" data-terug data-t="terug"></button>
      <form id="meedoen"><h2 data-t="sa_mee"></h2><label class="veld"><span data-t="sa_code"></span><input name="code" required minlength="5" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" pattern="[A-Za-z]{5}"></label><button class="hoofdknop" type="submit" data-t="sa_doemee"></button><p class="formfout" role="alert"></p></form>
      <div class="zelf"><h2 data-t="sa_maak"></h2><fieldset><legend data-t="sa_rol"></legend><div class="keus velden">
        <label><input type="radio" name="rol" value="twr" checked><span><b>Tower</b><i data-t="towerUitleg"></i></span></label>
        <label><input type="radio" name="rol" value="gnd"><span><b>Ground</b><i data-t="groundUitleg"></i></span></label>
      </div></fieldset><button type="button" class="hoofdknop" id="samenverder" data-t="sa_kies"></button></div>
    </section>

    <form id="startform" hidden>
    <button type="button" class="link" id="terug" data-t="terug"></button>
    <fieldset>
      <legend data-t="niveau"></legend>
      <div class="keus velden" id="niveaus"></div>
    </fieldset>

    <fieldset>
      <legend data-t="veld"></legend>
      <p class="maat" data-t="v_groot"></p><div class="keus velden">
        <label><input type="radio" name="veld" value="eham" checked><span><b>Amsterdam Schiphol</b><i>EHAM</i></span></label>
        <label><input type="radio" name="veld" value="eddf"><span><b>Frankfurt</b><i>EDDF</i></span></label>
        <label><input type="radio" name="veld" value="egll"><span><b>London Heathrow</b><i>EGLL</i></span></label>
        <label><input type="radio" name="veld" value="kjfk"><span><b>New York Kennedy</b><i>KJFK</i></span></label>
      </div><p class="maat" data-t="v_middel"></p><div class="keus velden">
        <label><input type="radio" name="veld" value="ebbr"><span><b>Brussels</b><i>EBBR</i></span></label>
        <label><input type="radio" name="veld" value="eddl"><span><b>Düsseldorf</b><i>EDDL</i></span></label>
        <label><input type="radio" name="veld" value="egcc"><span><b>Manchester</b><i>EGCC</i></span></label>
        <label><input type="radio" name="veld" value="ksan"><span><b>San Diego</b><i>KSAN</i></span></label>
      </div><p class="maat" data-t="v_klein"></p><div class="keus velden">
        <label><input type="radio" name="veld" value="ehbk"><span><b>Maastricht</b><i>EHBK</i></span></label>
        <label><input type="radio" name="veld" value="eddg"><span><b>Münster Osnabrück</b><i>EDDG</i></span></label>
        <label><input type="radio" name="veld" value="eglc"><span><b>London City</b><i>EGLC</i></span></label>
        <label><input type="radio" name="veld" value="kbtv"><span><b>Burlington</b><i>KBTV</i></span></label>
      </div>
    </fieldset>

    <fieldset id="positieveld">
      <legend data-t="positie"></legend>
      <div class="keus velden">
        <label><input type="radio" name="positie" value="beide" checked><span><b>Ground + Tower</b><i data-t="beideUitleg"></i></span></label>
        <label><input type="radio" name="positie" value="gnd"><span><b>Ground</b><i data-t="groundUitleg"></i></span></label>
        <label><input type="radio" name="positie" value="twr"><span><b>Tower</b><i data-t="towerUitleg"></i></span></label>
        <label><input type="radio" name="positie" value="app"><span><b>Radar</b><i data-t="radarUitleg"></i></span></label>
      </div>
    </fieldset>

    <fieldset class="schuiven">
      <legend data-t="verkeer"></legend>
      <label><span data-t="aankomsten"></span><input type="range" name="aankomst" min="0" max="40" step="2"><output></output></label>
      <label><span data-t="vertrekken"></span><input type="range" name="vertrek" min="0" max="40" step="2"><output></output></label>
    </fieldset>

    <fieldset>
      <legend data-t="weer"></legend>
      <div class="keus rij">
        <label><input type="radio" name="weer" value="nu" checked><span><b data-t="w_nu"></b></span></label>
        <label><input type="radio" name="weer" value="mooi"><span><b data-t="w_mooi"></b></span></label>
        <label><input type="radio" name="weer" value="eigen"><span><b data-t="w_eigen"></b></span></label>
      </div>
      <input id="metarveld" name="metar" hidden aria-label="METAR" value="EHAM 271225Z 24015G25KT 6000 -RA BKN012 08/06 Q0998" spellcheck="false">
    </fieldset>

    <fieldset>
      <legend data-t="tijdstip"></legend>
      <div class="keus rij">
        <label><input type="radio" name="tijd" value="dag" checked><span><b data-t="d_dag"></b></span></label>
        <label><input type="radio" name="tijd" value="nu"><span><b data-t="d_nu"></b></span></label>
        <label><input type="radio" name="tijd" value="nacht"><span><b data-t="d_nacht"></b></span></label>
      </div>
    </fieldset>

    <button class="hoofdknop" type="submit" data-t="beginnen"></button>
    </form>
  </div>
  <aside><canvas id="voorbeeld" aria-hidden="true"></canvas><p id="voorbeeldtekst"></p></aside>
</main>

<div id="werk" hidden>
  <div id="vlak" data-tab="lijst">
    <div id="kaart" data-t-label="grondradar"><canvas id="radar"></canvas></div>
    <header id="kop">
      <output id="klok" data-t-title="klokT"></output>
      <span id="frequentie"></span>
      <output id="windkort" data-t-title="windT"></output>
      <span class="banen" id="banen"></span>
      <span id="maat" hidden></span>
      <div class="rechts">
        <span class="scorevak">SCORE <output id="score" data-t-title="scoreT">0</output></span>
        <button type="button" id="schermen" aria-haspopup="true" aria-expanded="false"><kbd>F1</kbd>Windows</button>
        <button type="button" id="pauze" aria-pressed="false"><kbd>F2</kbd><span data-t="pauze"></span></button>
        <button type="button" id="snelheid" data-t-title="snelT"><kbd>F3</kbd><span>1×</span></button>
        <button type="button" id="hulp"><kbd>F4</kbd><span data-t="instellingen"></span></button>
        <button type="button" id="einde" data-t="einde"></button>
      </div>
    </header>
    <div id="schermkeuze" hidden></div>
    <nav id="tabs"><button type="button" data-tab="lijst" aria-pressed="true" data-t="lijst"></button><button type="button" data-tab="radio" data-t="radio"></button><button type="button" data-tab="nadering" data-t="nadering"></button><button type="button" data-tab="vlucht" data-t="vluchtpaneel"></button></nav>
    <div class="hoek"><button type="button" id="zoomin" data-t-title="inzoomen">+</button><button type="button" id="zoomuit" data-t-title="uitzoomen">−</button><button type="button" id="zoomveld" data-t="helVeld"></button></div>
    <div id="oefening" hidden></div>
    <div id="melding" role="alert" hidden></div>
    <div id="regel"><div id="tip" aria-live="polite"></div><div id="verstaan" aria-live="polite"></div></div>
  </div>

  <div id="lijst" hidden></div>
  <div id="inzet" data-t-label="nadering" hidden><canvas id="lucht"></canvas></div>
  <div id="radio" data-t-label="radio" aria-live="polite" hidden><p class="leeg" data-t="radioLeeg"></p></div>
  <div id="strippen" data-t-label="strippen" hidden></div>
  <div id="banenpaneel" hidden><canvas id="banenbeeld"></canvas></div>
  <div id="vlucht" hidden></div>
  <div id="weer" hidden><code id="metar"></code><dl id="windbanen"></dl></div>

  <footer id="balk">
    <div id="gekozen"></div>
    <div id="invoervak"><span id="aanvulling" aria-hidden="true"></span><input id="invoer" autocomplete="off" spellcheck="false" autocapitalize="off" data-t-label="typT"></div>
    <div id="knoppen"></div>
    <button type="button" id="ptt" data-t-title="pratenT"><i></i><kbd>Ctrl</kbd><span data-t="praten"></span></button>
  </footer>
</div>

<dialog id="toetsen" data-menu>
  <h2 data-t="taal"></h2>
  <div class="taalkeus"><button type="button" data-taal="en">English</button><button type="button" data-taal="nl">Nederlands</button></div>
  <div id="niveauvak" hidden><h2 data-t="niveau"></h2><select id="niveaunu" data-t-label="niveau"></select><p class="t-dof" data-t="niveauUitleg"></p></div>
  <button type="button" id="indeling" class="link" data-t="indeling" data-t-title="indelingT" hidden></button>
  <h2 data-t="spraak"></h2>
  <label><input type="radio" name="motor" value="auto" checked> <span data-t="m_auto"></span></label>
  <label><input type="radio" name="motor" value="model"> <span data-t="m_model"></span></label>
  <label><input type="radio" name="motor" value="browser"> <span data-t="m_browser"></span></label>
  <p id="spraakstand" class="t-dof" role="status"></p>
  <h2 data-t="mic"></h2>
  <div class="mic"><select id="mic" data-t-label="mic"></select><button type="button" id="mictest" data-t="mic_test"></button></div>
  <div id="micbalk" hidden><i></i></div>
  <p id="micstand" class="t-dof" role="status"></p>
  <label><input type="checkbox" id="geluid" checked> <span data-t="geluid"></span></label>
  <h2 data-t="toetsen"></h2>
  <dl>
    <dt><kbd>Ctrl</kbd> <span data-t="ingedrukt"></span></dt><dd data-t="k_spatie"></dd>
    <dt><kbd>1</kbd> – <kbd>4</kbd></dt><dd data-t="k_cijfer"></dd>
    <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd data-t="k_pijl"></dd>
    <dt><kbd>Enter</kbd></dt><dd data-t="k_enter"></dd>
    <dt><kbd>Esc</kbd></dt><dd data-t="k_esc"></dd>
    <dt><kbd>F1</kbd> – <kbd>F4</kbd></dt><dd data-t="k_p"></dd>
    <dt data-t="muis"></dt><dd data-t="k_muis"></dd>
  </dl>
  <div class="knoppen"><a href="help/" target="_blank" data-t="hulp"></a><button type="button" class="hoofd" data-sluit data-t="sluiten"></button></div>
</dialog>

<dialog id="profiel" data-menu></dialog>

<dialog id="uitslag">
  <h2 data-t="einde"></h2>
  <table id="uitslagtabel"></table>
  <div id="winst"></div>
  <div class="knoppen"><button type="button" data-sluit data-t="verderSpelen"></button><button type="button" id="opslaan" data-t="opslaan"></button><button type="button" class="hoofd" id="afronden" data-t="afronden"></button></div>
</dialog>

<script type="module" src="<?= $map['./js/main.js'] ?>"></script>
</body>
</html>

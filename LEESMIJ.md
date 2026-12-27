# ATC Tower Simulator

Verkeersleidingssimulator op atc.skln.nl. Speelbaar op twaalf vliegvelden, als Ground en Tower samen (standaard), Ground, Tower of Radar. De handleiding met film en oefeningen staat op `/help/`. Het ontwerp en de volgorde staan in `docs/ontwerp/`.

## Installatie

1. PHP 8 met curl. De mappen `data/` en de hoofdmap moeten schrijfbaar zijn voor PHP.
2. Open de site. De eerste keer haalt de server zelf het spraakmodel op (ongeveer 77 MB, naar `model/`). Tot dat klaar is, gebruikt het spel de spraakherkenning van de browser.
3. De microfoon werkt alleen via https.

Lukt het ophalen niet, dan probeert de server het na tien minuten opnieuw. Opnieuw beginnen: verwijder de map `model/`.

## Accounts instellen

Zonder deze stap speelt iedereen zonder account.

1. Kopieer op de server `config.voorbeeld.php` naar `config.lokaal.php`, in dezelfde map.
2. Vul de database, de gebruiker en het wachtwoord in, en verzin bij `beheercode` zelf een code van minstens 12 tekens. De tabellen maakt het spel zelf aan.
3. Maak in het spel een account aan en ga daarna naar `/beheer/`. Vul daar de beheercode in: je account is dan goedgekeurd en beheerder.
4. Nieuwe aanvragen keur je goed op `/beheer/`. Staat er een adres bij `meld_aan`, dan krijg je bij elke aanvraag een e-mail.

Voor natuurlijke stemmen vul je bij `stem_sleutel` een sleutel van Azure Speech in. Zonder sleutel gebruikt het spel de stem van het toestel.

## Aanpassen

| Wat | Waar |
| --- | --- |
| Baancombinaties, frequenties en maatschappijen per veld | Schiphol: `tools/velden/eham.json`; de andere: `tools/maak-velden.py`. Daarna `tools/bouw-veld.py` en `node tools/keur-velden.mjs` |
| Wat elk niveau aan en uit zet | `js/niveaus.js` |
| Teksten van menu en scherm | `js/taal.js` |
| Zinnen op de radio | `js/tekst.js` |
| Welke zinnen het spel verstaat | `js/vertaler.js` |
| Verkeer, regels en score | `js/sim.js` (Ground en Tower), `js/nadering.js` (Radar) |
| Handleiding en film | `js/help.js`, `js/demo.js` |
| Oefeningen | `js/oefenen.js` |
| Accounts, levels en badges | `api.php`, `inc/db.php`, `js/account.js`, `js/accountscherm.js` |
| Samen spelen | `inc/kamers.php`, `js/samen.js` |
| Stemmen | `stem.php`, `js/stem.js` |
| Grondradar en naderingsradar | `js/grondradar.js` |
| Vensters | `js/vensters.js` |

Tests: `npm test`.

## Bronnen

- Banen: OurAirports (vrij). Weer: aviationweather.gov (NOAA).
- SID's, maatschappijen en vloten: openScope (MIT).
- Taxibanen en gates: FlightGear (GPL). Vóór een betaalde versie vervangen door OpenStreetMap.
- Transformers.js (Apache 2.0), ONNX Runtime (MIT), Whisper (MIT), lettertype B612 (OFL).

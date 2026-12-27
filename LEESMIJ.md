# ATC-simulator

Verkeersleidingssimulator op atc.skln.nl. Speelbaar op twaalf vliegvelden, als Ground en Tower samen (standaard), Ground, Tower of Radar. De handleiding met film en oefeningen staat op `/help/`. Het ontwerp en de volgorde staan in `docs/ontwerp/`.

## Installatie

1. PHP 8 met curl. De mappen `data/` en de hoofdmap moeten schrijfbaar zijn voor PHP.
2. Open de site. De eerste keer haalt de server zelf het spraakmodel op (ongeveer 77 MB, naar `model/`). Tot dat klaar is, gebruikt het spel de spraakherkenning van de browser.
3. De microfoon werkt alleen via https.

Lukt het ophalen niet, dan probeert de server het na tien minuten opnieuw. Opnieuw beginnen: verwijder de map `model/`.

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
| Grondradar en naderingsradar | `js/grondradar.js` |
| Vensters | `js/vensters.js` |

Tests: `npm test`.

## Bronnen

- Banen: OurAirports (vrij). Weer: aviationweather.gov (NOAA).
- SID's, maatschappijen en vloten: openScope (MIT).
- Taxibanen en gates: FlightGear (GPL). Vóór een betaalde versie vervangen door OpenStreetMap.
- Transformers.js (Apache 2.0), ONNX Runtime (MIT), Whisper (MIT), lettertype B612 (OFL).

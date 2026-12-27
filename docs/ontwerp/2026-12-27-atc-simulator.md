# ATC-simulator: ontwerp

Datum: 27 december 2026. Status: goedgekeurd op 27 december 2026.

## Doel

Een verkeersleidingssimulator op atc.skln.nl, in de browser en als programma voor Windows (.exe) en Mac (.dmg). De speler is ground, tower of radar op een echt vliegveld, praat zelf tegen de vliegtuigen en hoort de piloten terug. Het moet zo echt mogelijk voelen maar speelbaar blijven, en goed genoeg zijn om later een betaalde versie van te verkopen. Voorbeeld voor het spelgevoel: Tower! Simulator 3.

## Wat het wel en niet is

Wel:
- Echte banen, baancombinaties, taxibanen, gates, frequenties, SID's en STAR's, echte maatschappijen met hun roepnaam.
- Fraseologie per land: ICAO/EU (NL, DE, BE), CAP 413 (VK), FAA (VS).
- Elke opdracht kan met de stem, met knoppen en met het toetsenbord.
- Accounts met voortgang, niveaus en badges.
- Uitgebreide hulp: geanimeerde uitleg, handleiding en een oefensessie per functie.

Niet (nu):
- Ranglijsten, VFR-verkeer, helikopters, noodgevallen, eigen scenario-editor.
- Betalen zelf. Wel staat per account klaar of het de volledige versie heeft, zodat betalen later kan worden aangesloten.
- Geen Regge IT-project: geen licentiecontrole en geen voettekst.

Mislukt is het als: de spraak vaak verkeerd verstaat zonder dat de speler kan herstellen, het er als een hobbyproject uitziet, of een beginner na tien minuten afhaakt.

## Vliegvelden

| Groot | Middelgroot | Klein |
|---|---|---|
| Amsterdam Schiphol (EHAM) | Brussel (EBBR) | Maastricht (EHBK) |
| Frankfurt (EDDF) | Düsseldorf (EDDL) | Münster/Osnabrück (EDDG) |
| London Heathrow (EGLL) | Manchester (EGCC) | London City (EGLC) |
| New York JFK (KJFK) | San Diego (KSAN) | Burlington (KBTV) |

Schiphol wordt als eerste helemaal afgebouwd. Daarna volgen de andere elf op dezelfde motor; een vliegveld is dan alleen een gegevensbestand.

## Posities

- **Ground** (met delivery): klaring, startup, pushback, taxi naar de baan en naar de gate.
- **Tower**: oplijnen, starten, landen, baan kruisen, doorstart.
- **Radar** (approach en departure): vertrekkers omhoog en weg, aankomers van de STAR naar de ILS.

De speler kiest één positie of meerdere tegelijk. Wat hij niet speelt, doet de computer, met een echte overdracht ("contact tower 118.105").

## Schermen

Eén werkplek met panelen die de speler kan verschuiven en bewaren:

1. **Strippen**: elektronische strips per vlucht, in bakken per fase (klaring, pushback, taxi, wachtpunt, baan, vertrokken; nadering, final, geland, taxi in). Blauw voor vertrek, geel voor aankomst. Klikken kiest het vliegtuig; slepen zet het in een andere bak.
2. **Grondradar**: plattegrond met banen, taxibanen met naam, gates, stopbars en labels per vliegtuig.
3. **Radar**: naderingsbeeld met fixes, routes, ILS-lijnen, afstandsringen, labels met hoogte en snelheid, spoor achter het vliegtuig.
4. **Buitenbeeld (3D)**: uit het raam van de toren, plus vaste camerapunten (baankoppen, platform, final) en meekijken met een vliegtuig. Tijd van de dag en weer zijn zichtbaar (zicht, wolken, regen, nacht met baanverlichting). Eenvoudige, strakke 3D-modellen, geen fotorealisme.
5. **Radio**: wat er gezegd is, wie er wacht op antwoord, de frequentie, de spreektoets.
6. **Weer**: METAR, ATIS-letter, wind per baan, actieve baancombinatie.
7. **Opdrachtbalk**: bij het gekozen vliegtuig alleen de knoppen die nu kunnen, met sneltoets.

Stijl: donker, rustig en zakelijk, zoals een echte werkplek. Lettertype B612 (ontworpen voor cockpitschermen) en B612 Mono voor strips en labels. Kleur heeft alleen betekenis: blauw vertrek, geel aankomst, groen vrijgegeven, amber let op, rood conflict.

## Praten

- Spreektoets (spatie of knop) ingedrukt houden, zeggen, loslaten.
- De herkende zin en de opdracht die het spel eruit haalt staan direct in beeld. Is een deel niet begrepen, dan zegt de piloot "say again" en blijft de rest staan om te verbeteren.
- De piloot leest terug met stem en radio-effect. Een foute readback komt af en toe voor en moet de speler verbeteren (instelbaar).
- Verwachte woordvolgorde: roepnaam, opdracht, waarde. Meerdere opdrachten in één zin kan.

## Echtheid

- Weer: actuele METAR van het veld via de server, of zelf gekozen weer. De baancombinatie volgt uit de wind en de voorkeursvolgorde van het veld; de speler mag afwijken.
- Regels: 3 NM of 1000 ft, zogturbulentie per categorie, baan vrij voor start en landing, snelheidsgrenzen in de TMA, overgangshoogte per land.
- Verkeer: echte maatschappijen en typen per veld, vluchtnummers en bestemmingen passend maar verzonnen. Drukte instelbaar.
- Piloten gedragen zich echt: readback, wachten bij een stopbar, doorstart bij een bezette baan, vragen als ze te lang wachten.
- Score per dienst: afgehandelde vluchten, vertraging, separatieverlies, baanincidenten, fraseologie.

## Accounts en voortgang

- Account aanvragen met e-mail en wachtwoord. Voorlopig keurt de beheerder elk account goed, zoals bij OC-SIM; later kan dat open.
- Per dienst ervaringspunten. Niveaus van leerling tot supervisor. Kleine velden zijn direct open, middelgrote en grote komen vrij met niveau.
- Badges voor mijlpalen (eerste dienst, 100 landingen, een uur zonder separatieverlies, alle posities op één veld, slecht weer, nacht).
- Instellingen, indeling en voortgang horen bij het account en gaan mee naar elk apparaat en het programma.

## Hulp

- `/help`: geanimeerde uitleg zoals bij OC-SIM. Een camera beweegt over echte schermbeelden, licht een onderdeel uit, klikt en typt voor, met geluid.
- Handleiding: alle opdrachten per positie met de woordvolgorde en een voorbeeld per land, alle maatschappijen met roepnaam voluit, het spelalfabet en de cijfers, uitleg van strip, label en METAR.
- Oefenen: per functie een korte begeleide les waarin verder niets binnenkomt (pushback, taxi met route, oplijnen en starten, landen, baan kruisen, koers en hoogte, ILS, overdracht).

## Aanpak

Drie manieren voor de spraak zijn afgewogen:

1. **Eigen spraakmodel op de computer van de speler** (Whisper in de browser). Werkt hetzelfde in browser, .exe en .dmg, kost niets per speler, de stem blijft lokaal. Eenmalig ongeveer 40 tot 75 MB laden. Gekozen.
2. **Azure-spraakherkenning**. Nauwkeurig, maar kost geld per gesproken uur en de stem gaat naar Microsoft. Kan later als extra.
3. **De spraak van de browser zelf**. Gratis, maar werkt niet in het programma en niet in elke browser. Alleen als noodoplossing.

Bovenop de herkenning komt een eigen vertaler die de tekst naast de vliegtuigen op de frequentie en de geldige opdrachten legt. Daardoor wordt "kay el em one too tree" toch KLM123.

Techniek, mijn keuzes:
- Zelfde opzet als OC-SIM: gewone JavaScript-modules zonder bouwstap, PHP 8 met SQLite voor accounts, Git-deploy via Plesk.
- 3D met three.js, meegeleverd in de repo.
- Stemmen van piloten: Azure als er een sleutel op de server staat (Engelse stemmen met verschillende accenten), anders de stemmen van de browser. Altijd met radio-effect.
- Programma: een venster rond de site, zoals bij OC-SIM, met eigen updates. Ook installeerbaar als PWA.
- Teksten in een taalbestand: Nederlands nu, Engels later zonder ombouw.
- Tests voor de spraakvertaler en de simulatie draaien zonder browser.

Gegevens:
- Banen en frequenties: OurAirports (vrij).
- Fixes, SID's, STAR's, maatschappijen en typen: openScope (MIT). Voor Maastricht, Münster en Burlington maak ik de routes zelf.
- Taxibanen en gates: nu de netwerken van FlightGear (GPL), zodat er snel iets speelbaars is. Vóór de betaalde versie over op OpenStreetMap, dat de server bij de eerste start zelf ophaalt.

## Volgorde

Elke stap is speelbaar en staat op de site:

1. Motor en Schiphol Tower: grondradar, strippen, knoppen en typen, piloten die terugpraten.
2. Spraakherkenning.
3. Ground en Radar op Schiphol.
4. Buitenbeeld met camera's.
5. Accounts, niveaus en badges.
6. Hulp, handleiding en lessen.
7. De andere elf vliegvelden.
8. Programma voor Windows en Mac, en PWA.
9. Samen spelen: meerdere spelers op één veld, ieder een eigen positie (jij ground, je maatje tower), met overdracht tussen spelers.
10. Logo en reclamemateriaal: logo's, mockups en screenshots, afbeeldingen en reels voor social media en TikTok. Teksten noemen functies, geen reclametaal.

## Wat ik niet zelf kan

- Het spraakmodel en de echte microfoon kan ik in mijn werkomgeving niet testen. De vertaler test ik met tekst; de herkenning zelf test Damian in de browser.
- Het spraakmodel moet één keer op de server komen te staan (een script haalt het op).
- Azure-sleutel voor de stemmen, en later Apple- en Windows-ondertekening voor het programma, regelt Damian.

## Aanvullingen van 27 december 2026

- **Taal:** het hele spel is Engels. Alleen het menu en de instellingen kunnen ook in het Nederlands.
- **Niveaus:** Beginner, Geoefend, Professional en Geavanceerd. De eerste twee blijven eenvoudig. Aankomsten en vertrekken per uur zijn apart in te stellen.
- **Menu na het inloggen:** bewaarde diensten om mee verder te gaan, of een nieuw spel: alleen of samen.
- **Werkplek:** de speler begint in de toren (of zijn andere werkplek) en opent schermen als vensters, die hij zelf plaatst en vergroot. De indeling wordt onthouden.
- **Realisme:** schermen zo dicht mogelijk bij de echte systemen op Schiphol: groene grondradar met inzet, lila strippenbord, grijze lijst met gele tekst, oranje banenpaneel. Geen logo's van LVNL. De radarwerkplek volgt een echte ATC-console.
- **Roepnamen:** op het scherm KLM94X; alleen de stem spreekt het voluit uit.
- **Spreektoets:** Ctrl links of rechts.
- **Accounts:** in MySQL of MariaDB, met goedkeuring door de beheerder.
- **Geen 3D-beeld:** het uitzicht uit de toren en de camera's vervallen. De grondradar is het basisscherm; naderingsradar, strippen, radio, lijst, weer en banen liggen er als vensters overheen.
- **Losse vensters:** elk scherm kan een eigen browservenster worden, ook op een tweede beeldscherm. Alle toetsen, ook de spreektoets, werken in elk venster. Sluiten zet het scherm terug in het hoofdvenster.

## Aanvulling: richting 4, Ground en Tower samen, twaalf velden

- Ontwerp: alles staat op één donker radarscherm, met lijsten in vaste letter en een opdrachtregel onderin. Panelen hebben geen kader tot je ze aanwijst en kunnen elk als browservenster los.
- Werking naar Tower! Simulator (handleidingen van FeelThere en de forums op Steam): klikken kiest, de opdrachtregel vult aan, dubbelklikken op een toestel opent de opdrachten daar, labels zijn te verslepen, de gate van een gekozen aankomst licht op.
- De speler is standaard Ground en Tower tegelijk: van push en start tot "contact departure".
- Klachten van spelers die hier opgelost zijn: "give way" bestaat, kruisen mag in één adem met de taxiopdracht, "taxi via" wordt verstaan, en geen toestel blijft voorgoed vaststaan.
- Schiphol en Brussel hebben in de bron geen taxibaannamen; daar kiest de piloot zelf de route. De gatenummers van Brussel zijn niet de echte. Frankfurt landt alleen op 25R of 07L, omdat de bron geen afritten van 25L heeft.

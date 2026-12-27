# ATC Tower Simulator voor Windows en Mac

Het programma opent https://atc.skln.nl in een eigen venster. Het spel zelf staat op de website, dus na een nieuwe versie hoeft niemand opnieuw te downloaden. Alleen als er in deze map iets verandert, is er een nieuw programma nodig.

## Nieuwe versie uitgeven

1. Verhoog `version` in `package.json`.
2. Maak op GitHub een release-tag die begint met `programma-v`, bijvoorbeeld `programma-v1.0.1`.
3. Na ongeveer een kwartier staan de bestanden bij Releases.
4. Zet ze op de server in de map `data/programma/`. Doe eerst de `.exe`, `.dmg` en `.zip`, en als laatste `latest.yml` en `latest-mac.yml`.

Spelers downloaden het programma dan van https://atc.skln.nl/data/programma/ATC-Tower-Simulator-Windows.exe of https://atc.skln.nl/data/programma/ATC-Tower-Simulator-Mac.dmg. Wie het al heeft, krijgt vanzelf de vraag om bij te werken: bij het starten en daarna elke 4 uur, maar niet tijdens een dienst. Zelf zoeken kan via het menu View (op Windows: druk op Alt).

Zet de Mac-bestanden alleen op de server als ze ondertekend zijn. Zonder handtekening van Apple kan de Mac-versie zichzelf niet bijwerken.

Alleen proberen kan ook: Actions > Programma bouwen > Run workflow. De bestanden staan dan onderaan die pagina.

## Mac-versie ondertekenen

Hiervoor is het betaalde Apple Developer Program nodig. Zet deze vijf waarden in GitHub bij Settings > Secrets and variables > Actions. Zonder deze waarden wordt de .dmg niet ondertekend.

| Naam | Waarde |
|---|---|
| `MAC_CERTIFICAAT` | Het .p12-bestand als base64 |
| `MAC_CERTIFICAAT_WACHTWOORD` | Het wachtwoord dat je bij het exporteren koos |
| `APPLE_ID` | Het e-mailadres van je Apple-account |
| `APPLE_APP_WACHTWOORD` | Een app-specifiek wachtwoord van account.apple.com |
| `APPLE_TEAM_ID` | De code van 10 tekens bij Membership op developer.apple.com |

Zo maak je het certificaat op een Mac:

1. Open Xcode > Settings > Accounts, kies je team en klik op Manage Certificates.
2. Klik op + en kies Developer ID Application.
3. Open Sleutelhangertoegang, zoek het certificaat bij Mijn certificaten, klik er met rechts op en kies Exporteer. Bewaar het als .p12 met een wachtwoord.
4. Kopieer het als base64 met `base64 -i certificaat.p12 | pbcopy` en plak dat bij `MAC_CERTIFICAAT`.

Bewaar het .p12-bestand op een veilige plek en zet het niet in deze map.

<?php
/**
 * Kopieer dit bestand op de server naar config.lokaal.php en vul het daar in. Dat bestand komt nooit in Git.
 * Zonder config.lokaal.php werkt het spel gewoon, maar dan zonder accounts.
 */
return [
    'host'        => 'localhost',
    'database'    => '',
    'gebruiker'   => '',
    'wachtwoord'  => '',
    // Verzin zelf een code van minstens 12 tekens. Je hebt hem één keer nodig, om je eigen account beheerder te maken op /beheer/.
    'beheercode'  => '',
    // Hier komt bericht als iemand een account aanvraagt. Leeg is geen bericht.
    'meld_aan'    => '',
    // Afzender van de mails. Leeg is noreply@ het hoofddomein, zoals noreply@skln.nl.
    'afzender'    => '',
    // Natuurlijke stemmen voor de piloten: een sleutel van Azure Speech (gratis laag F0). Dezelfde als in stem-sleutel.php van OC-SIM mag, dan delen ze het gratis tegoed.
    'stem_sleutel' => '',
    'stem_regio'   => 'westeurope',
];

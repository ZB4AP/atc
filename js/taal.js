/* Teksten van het scherm. Het spel zelf is altijd Engels: t(). Alleen het menu en de instellingen kunnen ook in het Nederlands: tm().
 * De zinnen op de radio staan in tekst.js. */
const T = {
  titel: ['ATC Tower Simulator', 'ATC Tower Simulator'],
  intro: ['Run the traffic at a real airport. Talk to the pilots, or use the buttons.', 'Regel het verkeer op een echt vliegveld. Praat tegen de piloten, of gebruik de knoppen.'],
  veld: ['Airport', 'Vliegveld'], v_groot: ['Large', 'Groot'], v_middel: ['Medium', 'Middelgroot'], v_klein: ['Small', 'Klein'], positie: ['Position', 'Positie'], volgt: ['coming later', 'volgt later'],
  banenN: ['{n} runways', '{n} banen'], towerUitleg: ['take-offs and landings', 'starten en landen'], groundUitleg: ['pushback and taxi', 'pushback en taxiën'], beideUitleg: ['from push and start to contact departure', 'van push en start tot contact departure'],
  niveau: ['Level', 'Niveau'], niveauUitleg: ['Changes tips, buttons and rules right away. Runways and traffic stay the same in this shift. Your points count for the lowest level you played.', 'Wijzigt meteen de tips, knoppen en regels. De banen en de drukte blijven gelijk in deze dienst. Je punten tellen voor het laagste niveau dat je speelde.'],
  n_beginner: ['Beginner', 'Beginner'], n_beginner_u: ['One runway each, tips on what to do', 'Eén baan per soort, tips wat je doet'],
  n_geoefend: ['Intermediate', 'Geoefend'], n_geoefend_u: ['More runways and crossings', 'Meer banen en kruisend verkeer'],
  n_prof: ['Professional', 'Professional'], n_prof_u: ['METAR, wake turbulence, delays', 'METAR, zogturbulentie, vertraging'],
  n_expert: ['Advanced', 'Geavanceerd'], n_expert_u: ['No buttons, readback errors', 'Zonder knoppen, foute readbacks'],
  verkeer: ['Traffic per hour', 'Verkeer per uur'], aankomsten: ['Arrivals', 'Aankomsten'], vertrekken: ['Departures', 'Vertrekken'],
  weer: ['Weather', 'Weer'], w_nu: ['Live', 'Actueel'], w_mooi: ['Calm', 'Rustig'], w_eigen: ['Your METAR', 'Eigen METAR'],
  opgeslagen: ['Saved shifts', 'Bewaarde diensten'], geenSaves: ['No saved shifts yet. Start a new game below.', 'Nog geen bewaarde diensten. Begin hieronder een nieuw spel.'],
  doorgaan: ['Continue', 'Verder'], wissen: ['Delete', 'Wissen'], wissenZeker: ['Delete?', 'Echt wissen?'], saveRegel: ['{niveau}, {min} min played, score {score}', '{niveau}, {min} min gespeeld, score {score}'],
  nieuwSpel: ['New game', 'Nieuw spel'], single: ['Single player', 'Alleen spelen'], single_u: ['You run the position, the computer does the rest', 'Jij doet je positie, de computer de rest'], multi: ['Multiplayer', 'Samen spelen'], multi_u: ['One of you is Ground, the other is Tower', 'De een is Ground, de ander is Tower'], multi_dicht: ['Works as soon as accounts are switched on', 'Kan zodra accounts aan staan'],
  terug: ['Back to menu', 'Terug naar menu'], opslaan: ['Save and exit to menu', 'Opslaan en naar menu'], afronden: ['Finish shift', 'Dienst afronden'],
  hervat: ['Shift resumed as {roep}.', 'Dienst hervat als {roep} Tower.'],
  beginnen: ['Start shift', 'Dienst beginnen'],
  voorbeeld: ['{veld}: {banen} runways, {gates} gates, {mij} airlines', '{veld}: {banen} banen, {gates} gates, {mij} maatschappijen'],
  pauze: ['Pause', 'Pauze'], verder: ['Resume', 'Verder'], geluid: ['Pilots speak out loud', 'Piloten praten hardop'], instellingen: ['Settings', 'Instellingen'], einde: ['End shift', 'Dienst beëindigen'],
  klokT: ['Time in UTC', 'Tijd in UTC'], windT: ['Wind', 'Wind'], scoreT: ['Score for this shift', 'Score van deze dienst'], snelT: ['Speed of time', 'Snelheid van de tijd'], banenT: ['Runways in use', 'Banen in gebruik'],
  landingsbanen: ['Landing runways', 'Landingsbanen'], startbanen: ['Departure runways', 'Startbanen'],
  strippen: ['Flight strips', 'Strippen'], grondradar: ['Ground radar', 'Grondradar'], radio: ['Radio', 'Radio'],
  inzoomen: ['Zoom in', 'Inzoomen'], uitzoomen: ['Zoom out', 'Uitzoomen'], helVeld: ['Whole airport', 'Hele veld'], metLucht: ['Airport and approach', 'Veld met nadering'],
  alleslos: ['Separate windows', 'Losse vensters'], alleslosT: ['Open every screen as its own browser window, for example on a second monitor', 'Elk scherm in een eigen browservenster'], allesterug: ['Bring windows back', 'Vensters terug'], popup: ['Your browser blocks the windows. Allow pop-ups for this site in the address bar and try again.', 'Je browser houdt de vensters tegen. Sta pop-ups voor deze site toe in de adresbalk en probeer het opnieuw.'],
  lijst: ['Traffic', 'Verkeer'], vluchtpaneel: ['Flight', 'Vlucht'], banenpaneel: ['Runways', 'Banen'], l_arr: ['ARR {b}', 'ARR {b}'], l_dep: ['DEP {b}', 'DEP {b}'],
  nadering: ['Approach', 'Nadering'], indeling: ['Reset layout', 'Indeling herstellen'], indelingT: ['Put all windows back in their original place', 'Zet alle vensters terug op hun plek'], tijdstip: ['Time of day', 'Tijdstip'], d_dag: ['Day', 'Dag'], d_nu: ['Live', 'Actueel'], d_nacht: ['Night', 'Nacht'],
  radioLeeg: ['Nobody on your frequency yet. Aircraft call in by themselves.', 'Nog niemand op de frequentie. Vliegtuigen melden zich vanzelf.'],
  weerAtis: ['Weather and ATIS', 'Weer en ATIS'], verzonnen: [' (no live METAR, this weather is made up)', ' (geen actuele METAR, dit weer is verzonnen)'],
  baan: ['Runway {b}', 'Baan {b}'], tegen: ['headwind {n}', 'tegen {n}'], rug: ['tailwind {n}', 'rug {n}'], dwars: ['crosswind {n} kt', 'dwars {n} kt'],
  geenKeuze: ['No flight selected', 'Geen vlucht gekozen'], kiesUitleg: ['Click an aircraft or a line in the list', 'Klik op een vliegtuig of een regel in de lijst'], tikEnter: ['type a callsign', 'typ een roepnaam'],
  vluchtV: ['{roep}, {type}, departing runway {baan}', '{roep}, {type}, vertrek baan {baan}'], vluchtA: ['{roep}, {type}, landing runway {baan}', '{roep}, {type}, aankomst baan {baan}'],
  nietsTeDoen: ['Nothing to do for this flight right now.', 'Voor deze vlucht is nu niets te doen.'], nietOpFreq: ['This flight is not on your frequency.', 'Deze vlucht zit niet op je frequentie.'],
  zelfPraten: ['Say or type the instruction.', 'Zeg of typ de opdracht.'],
  typ: ['Type: KLM123 cleared to land', 'Typ: KLM123 cleared to land'], typT: ['Type an instruction', 'Opdracht typen'], praten: ['Talk', 'Praten'], pratenT: ['Hold to talk', 'Houd ingedrukt om te praten'],
  verstaan: ['Heard: {z}', 'Verstaan: {z}'], verstuurd: ['Sent: {z}', 'Verstuurd: {z}'],
  nietGehoord: ['Heard nothing. Hold Ctrl, wait for "Talk now", then speak. You can test the microphone under Settings.', 'Niets gehoord.'],
  geenRoep: ['Not understood: "{z}". Start with the callsign of a flight on your frequency.', 'Niet verstaan: "{z}". Begin met de roepnaam van een vlucht op je frequentie.'],
  geenOpdracht: ['Callsign understood, instruction not: "{z}".', 'Roepnaam verstaan, opdracht niet: "{z}".'],
  herkennen: ['Working out what you said…', 'Bezig met verstaan…'],
  begonnen: ['Shift started as {roep}. Landing {landen}, departing {starten}.', 'Dienst begonnen als {roep} Tower. Landen op {landen}, starten van {starten}.'], en: [' and ', ' en '],
  b_kruisen: ['Wants to cross a runway', 'Wil een baan kruisen'], b_nadering: ['On approach', 'Nadering'], b_baan: ['At the runway', 'Bij de baan'], b_geland: ['Landed', 'Geland'], b_vertrokken: ['Departed', 'Vertrokken'], b_onderweg: ['Taxiing out', 'Onderweg naar de baan'],
  f_push: ['Pushback', 'Pushback'], f_taxi: ['Taxiing', 'Taxi'], f_wachtpunt: ['Holding', 'Wacht'], f_oplijnen: ['Lining up', 'Lijnt op'], f_opbaan: ['On runway', 'Op de baan'], f_startrol: ['Take-off roll', 'Startrol'], f_klim: ['Climbing', 'Klimt'],
  f_nadering: ['Approach', 'Nadering'], f_landing: ['Landed', 'Geland'], f_afrit: ['Vacating', 'Baan af'], f_taxiin: ['Taxi in', 'Taxi in'], f_doorstart: ['Going around', 'Doorstart'],
  kruist: ['crosses {b}', 'kruist {b}'], roept: ['CALLING', 'ROEPT'], gate: ['gate {g}', 'gate {g}'],
  t_landen: ['The runway is clear. Give {id} permission to land.', 'De baan is vrij. Geef {id} toestemming om te landen.'],
  t_landweg: ['{o} is leaving the runway. Give {id} permission to land.', '{o} gaat van de baan af. Geef {id} toestemming om te landen.'],
  t_landwacht: ['{o} is still on the runway. Let {id} continue the approach.', '{o} is nog op de baan. Laat {id} doorvliegen met "Continue approach".'],
  t_landwacht2: ['{o} is still on the runway. Clear {id} to land as soon as it is clear.', '{o} is nog op de baan. Geef {id} de landing zodra de baan vrij is.'],
  t_landna: ['{o} lands first. Let {id} continue the approach.', '{o} landt eerst. Laat {id} doorvliegen met "Continue approach".'],
  t_landna2: ['{o} lands first. Clear {id} to land when the runway is empty again.', '{o} landt eerst. Geef {id} de landing als de baan weer vrij is.'],
  t_doorstart: ['The runway is not clear in time. Send {id} around.', 'De baan is niet op tijd vrij. Laat {id} doorstarten.'],
  t_start: ['The runway is clear and nobody is about to land. Let {id} take off.', 'De baan is vrij en er landt zo niemand. Laat {id} starten.'],
  t_startwacht: ['{o} comes first. Let {id} wait.', '{o} gaat voor. Laat {id} wachten.'],
  t_kruisen: ['No traffic on this runway. {id} may cross.', 'Geen verkeer op deze baan. {id} mag kruisen.'],
  t_push: ['{id} wants to leave the gate and nobody is taxiing behind it. Approve push and start.', '{id} wil van de gate en er rijdt niemand achterlangs. Keur de pushback goed.'], t_pushwacht: ['{o} is taxiing close to {id}. Wait until it has passed.', '{o} rijdt vlak bij {id}. Wacht tot hij voorbij is.'],
  t_taxi: ['{id} is ready to go. Let it taxi to runway {b}.', '{id} is klaar. Laat hem naar baan {b} rijden.'], t_binnen: ['{id} has landed. Send it to gate {g}.', '{id} is geland. Stuur hem naar gate {g}.'], t_rijdt: ['{id} is taxiing. Pick another flight.', '{id} rijdt. Kies een andere vlucht.'], t_toren: ['{id} is at the runway. Hand it over to the tower.', '{id} staat bij de baan. Draag hem over aan de toren.'],
  r_uit: ['Taxied to the runway', 'Naar de baan gereden'], r_binnen: ['Taxied to the gate', 'Naar de gate gereden'],
  t_over: ['{id} is safely in the air. Hand it over: contact departure.', '{id} is veilig los. Draag hem over: contact departure.'], r_over: ['Handed over to departure', 'Overgedragen aan departure'], r_vergeten: ['{id} left your area without "contact departure"', '{id} vloog weg zonder "contact departure"'],
  t_koers: ['Turn {id} to heading {n}, towards the approach of runway {b}.', 'Laat {id} naar koers {n} draaien, richting de nadering van baan {b}.'], t_hoogte: ['Let {id} descend to {n} feet.', 'Laat {id} dalen naar {n} voet.'], t_snelheid: ['Slow {id} down to {n} knots.', 'Laat {id} afremmen naar {n} knopen.'], t_ils: ['{id} flies towards the line. Clear it for the ILS approach.', '{id} vliegt naar de lijn toe. Geef de klaring voor het ILS.'], t_naarils: ['{id} will turn onto the line by itself.', '{id} draait vanzelf de lijn op.'], t_opils: ['{id} is on the ILS. Hand it over when it is closer.', '{id} zit op het ILS. Draag hem over als hij dichterbij is.'], t_naartoren: ['{id} is lined up for landing. Hand it over to the tower.', '{id} ligt klaar om te landen. Draag hem over aan de toren.'], t_onderweg: ['{id} is on its way. Pick another flight.', '{id} is onderweg. Kies een andere vlucht.'],
  r_over_twr: ['Lined up and handed over to the tower', 'Netjes overgedragen aan de toren'], r_nietovertwr: ['{id} was not handed over to the tower', '{id} is niet overgedragen aan de toren'], r_binnenilss: ['Landed', 'Geland'], r_uitgebied: ['{id} left your area', '{id} vloog je gebied uit'], r_separatie: ['{id} and {o} came closer than 3 miles', '{id} en {o} kwamen dichter bij elkaar dan 3 mijl'],
  radarUitleg: ['guide arrivals to the ILS', 'aankomsten naar het ILS leiden'],
  t_draagover: ['{id} now belongs to the other controller. Contact {o}.', '{id} hoort nu bij de ander. Contact {o}.'],
  /* account */
  a_in: ['Sign in', 'Inloggen'], a_nieuw: ['Create an account', 'Account aanmaken'], a_naam: ['Name', 'Naam'], a_naamofmail: ['Name or e-mail', 'Naam of e-mailadres'], a_mail: ['E-mail', 'E-mailadres'], a_ww: ['Password', 'Wachtwoord'], a_wwu: ['At least 10 characters', 'Minstens 10 tekens'],
  a_heb: ['I already have an account', 'Ik heb al een account'], a_geen: ['No account yet? Create one', 'Nog geen account? Maak er een'], a_oefen: ['Try a practice session without an account', 'Probeer een oefening zonder account'],
  a_bewaart: ['We keep your name, e-mail address and shifts. You can delete your account yourself at any time.', 'We bewaren je naam, e-mailadres en diensten. Je kunt je account altijd zelf verwijderen.'],
  a_vergeten: ['Forgot your password? Ask the administrator for a new one.', 'Wachtwoord vergeten? Vraag de beheerder om een nieuw.'],
  a_wacht: ['Your account is waiting for approval. You get an e-mail when you can start.', 'Je account wacht op goedkeuring. Je krijgt een e-mail zodra je kunt beginnen.'], a_dicht: ['This account has been closed.', 'Dit account is afgesloten.'], a_kijk: ['Check again', 'Opnieuw kijken'],
  a_uit: ['Sign out', 'Uitloggen'], a_profiel: ['Badges and account', 'Badges en account'], a_beheer: ['Accounts', 'Accounts beheren'], a_level: ['Level {n}, {titel}', 'Level {n}, {titel}'], a_punten: ['{n} points to level {l}', 'Nog {n} punten tot level {l}'],
  a_badges: ['Badges', 'Badges'], a_laatste: ['Your last shifts', 'Je laatste diensten'], a_geendienst: ['No finished shifts yet.', 'Nog geen afgeronde diensten.'], a_wijzig: ['Change password', 'Wachtwoord wijzigen'], a_oud: ['Current password', 'Huidig wachtwoord'], a_nieuwww: ['New password', 'Nieuw wachtwoord'], a_gewijzigd: ['Your password has been changed.', 'Je wachtwoord is gewijzigd.'], a_tijdelijk: ['You signed in with a temporary password. Choose your own.', 'Je bent ingelogd met een tijdelijk wachtwoord. Kies er zelf een.'],
  a_verwijder: ['Delete account', 'Account verwijderen'], a_verwijderu: ['This deletes your name, shifts, points and badges for good.', 'Dit wist je naam, diensten, punten en badges voorgoed.'],
  a_erbij: ['+{n} points', '+{n} punten'], a_hoger: ['You reached level {n}, {titel}.', 'Je bent nu level {n}, {titel}.'], a_badge: ['New badge: {b}', 'Nieuwe badge: {b}'], a_nietbewaard: ['The server cannot be reached, so your points are not saved yet. Try again.', 'De server is niet bereikbaar, dus je punten zijn nog niet bewaard. Probeer het opnieuw.'], a_naarmenu: ['To the menu', 'Naar het menu'],
  af_login: ['Name or password is not correct.', 'Naam of wachtwoord klopt niet.'], af_teveel: ['Too many attempts. Wait 15 minutes.', 'Te veel pogingen. Wacht 15 minuten.'], af_naam: ['Choose a name of 2 to 24 letters or numbers.', 'Kies een naam van 2 tot 24 letters of cijfers.'], af_email: ['This is not a valid e-mail address.', 'Dit is geen geldig e-mailadres.'], af_wachtwoord: ['Use at least 10 characters.', 'Gebruik minstens 10 tekens.'], af_bestaat: ['This name or e-mail address is already in use.', 'Deze naam of dit e-mailadres is al in gebruik.'], af_server: ['The server cannot be reached. Try again.', 'De server is niet bereikbaar. Probeer het opnieuw.'], af_kamer: ['No game with this code is running.', 'Er loopt geen spel met deze code.'], af_vol: ['Somebody else is already playing in this game.', 'In dit spel speelt al iemand mee.'],
  /* samen spelen */
  sa_mee: ['Join a game', 'Meedoen met een spel'], sa_code: ['Code from your friend', 'Code van je maatje'], sa_doemee: ['Join', 'Meedoen'], sa_maak: ['Start a game yourself', 'Zelf een spel beginnen'], sa_rol: ['You are', 'Jij bent'], sa_kies: ['Choose airport and traffic', 'Kies vliegveld en verkeer'],
  sa_geef: ['Give this code to your friend. The shift starts as soon as he or she has joined.', 'Geef deze code aan je maatje. De dienst begint zodra hij of zij meedoet.'], sa_met: ['{naam} on {pos}', '{naam} op {pos}'], sa_wacht: ['Waiting for {naam}', 'Wachten op {naam}'], sa_erbij: ['{naam} is on {pos}.', '{naam} zit op {pos}.'], sa_weg: ['{naam} lost the connection. You now do both positions.', '{naam} is de verbinding kwijt. Je doet nu beide posities.'], sa_gastweg: ['The connection with {naam} is lost. Trying again.', 'De verbinding met {naam} is weg. We proberen het opnieuw.'], sa_over: ['{naam} ended the shift.', '{naam} heeft de dienst beëindigd.'],
  t_klaar: ['{id} has its clearance. Pick another flight.', '{id} heeft zijn klaring. Kies een andere vlucht.'],
  r_vertrek: ['Departed', 'Vertrokken'], r_landing: ['Landed and clear of the runway', 'Geland en de baan af'],
  r_geenklaring: ['Go-around: {id} had no landing clearance', 'Doorstart: {id} had geen landingsklaring'], r_bezet: ['Go-around: the runway was occupied for {id}', 'Doorstart: de baan was bezet voor {id}'],
  r_zog: ['{id} departed too soon behind a heavy aircraft', '{id} startte te kort na een zwaar toestel'], r_tekort: ['{id} departed too soon after the previous take-off', '{id} startte te kort na de vorige start'],
  r_wachten: ['{id} has been waiting for you for a long time', '{id} wacht al lang op je'], r_incident: ['Runway incident on {b}: {ids}', 'Baanincident op {b}: {ids}'],
  r_wind: ['Wind given with the clearance', 'Wind genoemd bij de klaring'], r_hersteld: ['Wrong readback corrected', 'Foute readback verbeterd'],
  toetsen: ['Keys', 'Toetsen'], k_spatie: ['Talk. Say the callsign, then the instruction.', 'Praten. Zeg de roepnaam en dan de opdracht.'], k_cijfer: ['The buttons for the selected flight.', 'De knoppen bij de gekozen vlucht.'],
  k_pijl: ['Next or previous flight on your frequency.', 'Volgende of vorige vlucht op je frequentie.'], k_enter: ['Sends the instruction on the command line. Just start typing; → or Tab completes it.', 'Verstuurt de opdracht op de regel onderin. Begin gewoon te typen; → of Tab vult aan.'], k_esc: ['Clear the selection, or leave the text field.', 'Keuze opheffen, of het typveld verlaten.'],
  k_p: ['Windows, pause, speed and settings.', 'Vensters, pauze, snelheid en instellingen.'], muis: ['Mouse', 'Muis'], k_muis: ['Click an aircraft or a line in the list to select it. Double-click or right-click an aircraft for its instructions. Drag a label to move it. Drag the picture to move it, scroll to zoom.', 'Klik op een vliegtuig of een regel in de lijst om het te kiezen. Dubbelklik of klik rechts op een vliegtuig voor de opdrachten. Sleep een label om het te verplaatsen. Sleep het beeld om het te verschuiven, het wiel zoomt.'], ingedrukt: ['held', 'ingedrukt'],
  spraak: ['Speech', 'Spraak'], m_auto: ['Pick the best one automatically', 'Vanzelf de beste kiezen'], m_model: ['Speech model on this computer', 'Spraakmodel op deze computer'], m_browser: ['Speech recognition of the browser', 'Spraakherkenning van de browser'], taal: ['Language', 'Taal'], sluiten: ['Close', 'Sluiten'],
  s_model: ['The speech model on this computer is used. Your voice stays here.', 'Het spraakmodel op deze computer wordt gebruikt. Je stem blijft hier.'], s_browser: ['The speech recognition of the browser is used.', 'De spraakherkenning van de browser wordt gebruikt.'],
  s_mist: ['The speech model is not on the server yet.', 'Het spraakmodel staat nog niet op de server.'], s_geen: ['This browser cannot recognise speech. Use Chrome or Edge, or the buttons and the text field.', 'Deze browser kan geen spraak herkennen. Gebruik Chrome of Edge, of de knoppen en het typveld.'],
  s_wissel: ['This browser has no speech service. The game now loads its own speech model. Say it again in a moment.', 'Deze browser heeft geen spraakdienst. Het spel laadt nu het eigen spraakmodel. Zeg het zo nog een keer.'],
  s_onzeker: ['Not an instruction I know. I heard: "{z}"', 'Geen opdracht die ik ken. Ik hoorde: "{z}"'], s_stil: ['No sound from the microphone. Pick another microphone under Settings and test it.', 'Er komt geen geluid uit de microfoon. Kies bij Instellingen een andere microfoon en test hem.'],
  s_laden: ['Loading the speech model: {n}%', 'Het spraakmodel wordt geladen: {n}%'], s_klaar: ['The speech model is ready.', 'Het spraakmodel is geladen.'], s_mic: ['The microphone is blocked. Allow it in the address bar, and in the privacy settings of your computer.', 'De microfoon is geblokkeerd. Sta hem toe in de adresbalk, en in de privacy-instellingen van je computer.'],
  s_geenmic: ['No microphone found. Connect one and try again.', 'Geen microfoon gevonden. Sluit er een aan en probeer het opnieuw.'], s_bezet: ['Another program is using the microphone. Close it and try again.', 'Een ander programma gebruikt de microfoon. Sluit dat en probeer het opnieuw.'],
  s_dienst: ['This browser cannot reach its speech service. Use Chrome or Edge.', 'Deze browser kan zijn spraakdienst niet bereiken. Gebruik Chrome of Edge.'], s_traag: ['The speech service did not answer. Try again.', 'De spraakdienst gaf geen antwoord. Probeer het opnieuw.'],
  s_praat: ['Talk now…', 'Praat nu…'], s_start: ['Opening the microphone…', 'Microfoon wordt geopend…'],
  mic: ['Microphone', 'Microfoon'], mic_std: ['Microphone of the computer', 'Microfoon van de computer'], mic_test: ['Test microphone', 'Microfoon testen'], mic_stop: ['Stop test', 'Test stoppen'],
  mic_praat: ['Say something. The bar should move. Listening to: {n}', 'Zeg iets. De balk moet bewegen. Luistert naar: {n}'], mic_goed: ['The microphone works: {n}', 'De microfoon werkt: {n}'], mic_stil: ['No sound from "{n}". Choose another microphone, or check whether it is muted.', 'Geen geluid van "{n}". Kies een andere microfoon, of kijk of hij gedempt is.'],
  s_fout: ['Speech recognition failed: {f}', 'Herkennen is niet gelukt: {f}'],
  hulp: ['Manual and practice', 'Handleiding en oefenen'], hulp_u: ['Learn every instruction step by step', 'Leer elke opdracht stap voor stap'],
  o_goed: ['Done. That is how it works.', 'Gelukt. Zo werkt het.'], o_mis: ['That went wrong. Try it again.', 'Dat ging mis. Probeer het opnieuw.'], o_volgende: ['Next exercise', 'Volgende oefening'], o_opnieuw: ['Try again', 'Opnieuw'], o_terug: ['Back to the manual', 'Terug naar de handleiding'], o_spelen: ['Start a shift', 'Dienst beginnen'],
  afgelopen: ['Shift finished', 'Dienst afgelopen'], duur: ['Length of the shift', 'Duur van de dienst'], min: ['{n} min', '{n} min'], score: ['Score', 'Score'], verderSpelen: ['Keep playing', 'Verder spelen'], nieuw: ['New shift', 'Nieuwe dienst'],
  startfout: ['Something went wrong: {f}.', 'Er ging iets mis: {f}.'], verversen: ['Refresh', 'Verversen']
};
export const SLEUTELS = Object.keys(T);

let taal = 0;
export const zetTaal = t => { taal = t === 'nl' ? 1 : 0; };
export const welkeTaal = () => taal ? 'nl' : 'en';
const vul = (tekst, w) => tekst.replace(/\{(\w+)\}/g, (_, n) => w[n] ?? '');
/** Tekst in het spel: altijd Engels. */
export const t = (k, w = {}) => vul(T[k]?.[0] ?? k, w);
/** Tekst in het menu en de instellingen: in de gekozen taal. */
export const tm = (k, w = {}) => vul(T[k]?.[taal] ?? k, w);
/** Vult alle teksten in de pagina: data-t (tekst), data-t-title, data-t-placeholder, data-t-label. Binnen [data-menu] in de gekozen taal. */
export function vulPagina(el = document) {
  const zeg = (e, k) => (e.closest('[data-menu]') ? tm : t)(k, e.dataset);
  for (const e of el.querySelectorAll('[data-t]')) e.textContent = zeg(e, e.dataset.t);
  for (const [d, a] of [['tTitle', 'title'], ['tPlaceholder', 'placeholder'], ['tLabel', 'aria-label']]) for (const e of el.querySelectorAll(`[data-t-${d.slice(1).toLowerCase()}]`)) e.setAttribute(a, zeg(e, e.dataset[d]));
  for (const e of el.querySelectorAll('[data-menu]')) e.lang = welkeTaal();
}

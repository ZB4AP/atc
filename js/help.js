/* De handleiding: film, woordvolgorde, alle opdrachten, roepnamen, oefeningen, schermen, weer en score. In het Engels of Nederlands; wat je zegt, staat altijd in het Engels. */
import { Veld } from './veld.js';
import { Demo } from './demo.js';
import { OEFENINGEN } from './oefenen.js';
import { ALFABET, CIJFER, spel, schrijf, spreek, roep } from './tekst.js';
import { PUNTEN } from './sim.js';
import { zetTaal, welkeTaal } from './taal.js';
import { api } from './account.js';
import { gewoneStemmen } from './stem.js';

const lees = (k, anders) => { try { return JSON.parse(localStorage.getItem('atc-' + k)) ?? anders; } catch { return anders; } };
const VERSIE = document.documentElement.dataset.versie, haal = async f => (await fetch(`${f}?v=${VERSIE}`)).json();
const $ = s => document.querySelector(s), veilig = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), L = (en, nl) => welkeTaal() === 'nl' ? nl : en;
zetTaal(lees('taal', 'en'));

/* Elke opdracht: naam, wanneer, zeggen, typen, antwoord, oefening */
const OPDRACHTEN = () => [
  [L('On the ground', 'Op de grond'), [
    ['Push and start', L('The aircraft leaves the gate and starts its engines. Look first whether somebody is taxiing behind it.', 'Het toestel gaat van de gate en start de motoren. Kijk eerst of er iemand achterlangs rijdt.'), 'KLM94X, push and start approved', 'push'],
    ['Expect runway', L('Choose the departure runway yourself. The pilot refuses a runway with too much tailwind or one that is too short. You can also name the runway in the taxi instruction.', 'Kies zelf de startbaan. De piloot weigert een baan met te veel rugwind of een die te kort is. Je kunt de baan ook in de taxiopdracht noemen.'), 'KLM94X, push and start approved, expect runway 27R', null],
    ['Taxi', L('After push and start the pilot asks for taxi. Without "via" he takes the shortest route.', 'Na push en start vraagt de piloot om te taxiën. Zonder "via" neemt hij de kortste route.'), 'KLM94X, taxi to holding point runway 27R via A, B', 'taxi'],
    ['Hold position', L('Stops a taxiing aircraft. "Continue taxi" lets it go on.', 'Laat een rijdend toestel stoppen. Met "Continue taxi" rijdt het verder.'), 'KLM94X, hold position', 'wacht'],
    ['Hold short of', L('The aircraft stops before a runway or taxiway. For a runway it waits for "cross runway", for a taxiway for "continue taxi". You can also add it to the taxi instruction.', 'Het toestel stopt voor een baan of taxibaan. Bij een baan wacht het op "cross runway", bij een taxibaan op "continue taxi". Je kunt het ook meteen bij de taxiopdracht zeggen.'), 'KLM94X, hold short of runway 27L', null],
    ['Give way', L('Waits for another aircraft and goes on by itself when that one has passed.', 'Wacht op een ander toestel en rijdt vanzelf verder als dat voorbij is.'), 'KLM94X, give way to BAW12', 'voorrang'],
    ['Cross runway', L('An aircraft never crosses a runway in use without permission. You can also add it to the taxi instruction.', 'Een toestel kruist nooit zonder toestemming een baan die in gebruik is. Je kunt het ook meteen bij de taxiopdracht zeggen.'), 'KLM94X, cross runway 27L', 'kruisen'],
    ['Taxi to gate', L('After landing the pilot leaves the runway and asks for his gate.', 'Na de landing gaat de piloot van de baan en vraagt om zijn gate.'), 'KLM94X, taxi to gate D12', 'gate']]],
  [L('On the runway and in the air', 'Op de baan en in de lucht'), [
    ['Line up and wait', L('The aircraft goes onto the runway and waits there. Handy while another one is still leaving the runway.', 'Het toestel gaat de baan op en wacht daar. Handig als een ander nog van de baan af gaat.'), 'KLM94X, runway 24, line up and wait', 'oplijnen'],
    ['Cleared for take-off', L('Only when the runway is empty and nobody is about to land.', 'Alleen als de baan leeg is en er niet zo iemand landt.'), 'KLM94X, wind 240 degrees 8 knots, runway 24, cleared for take-off', 'start'],
    ['Stop immediately', L('Stops an aircraft that has just started its take-off. In the United States: "cancel take-off clearance".', 'Stopt een toestel dat net met de start bezig is. In de Verenigde Staten: "cancel take-off clearance".'), 'KLM94X, stop immediately', null],
    ['Contact departure', L('Once the aircraft is safely in the air, you hand it over. Your work for this flight is done.', 'Zodra het toestel veilig vliegt, draag je het over. Dan ben je klaar met deze vlucht.'), 'KLM94X, contact departure 121.205', 'departure'],
    ['Cleared to land', L('Give it before the aircraft is half a mile from the runway, otherwise it goes around by itself.', 'Geef hem voor het toestel een halve mijl voor de baan is, anders start het vanzelf door.'), 'KLM94X, wind 240 degrees 8 knots, runway 18R, cleared to land', 'landen'],
    ['Continue approach', L('For the second aircraft on final, while the first one still has to land or leave the runway. Clear it to land as soon as the first one leaves the runway.', 'Voor het tweede toestel op de nadering, als het eerste nog moet landen of van de baan af moet. Geef de landing zodra het eerste van de baan af gaat.'), 'KLM94X, continue approach', null],
    ['Go around', L('Breaks off the landing. The aircraft comes back a few minutes later.', 'Breekt de landing af. Het toestel komt een paar minuten later terug.'), 'KLM94X, go around', 'doorstart']]],
  [L('On the radar', 'Op de radar'), [
    ['Heading', L('The direction to fly. Drag from the aircraft on the radar, use − and + at the bottom, or say it. 360 is north, 090 is east.', 'De richting om te vliegen. Sleep op de radar vanaf het toestel, gebruik − en + onderin, of zeg het. 360 is noord, 090 is oost.'), 'KLM94X, turn left heading 240', null],
    ['Descend', L('Bring arrivals down to about 3000 feet before they join the ILS. Too high means a new round.', 'Breng aankomsten naar zo\'n 3000 voet voor ze het ILS oppikken. Te hoog betekent een nieuw rondje.'), 'KLM94X, descend to 3000 feet', null],
    ['Speed', L('Slower behind somebody, faster if there is room. Around 180 knots near the ILS.', 'Langzamer achter een ander, sneller als er ruimte is. Rond 180 knopen bij het ILS.'), 'KLM94X, reduce speed 180 knots', null],
    ['Cleared ILS', L('Give it while the aircraft flies towards the dotted line at an angle of about 30 degrees. It turns onto the line by itself.', 'Geef hem als het toestel onder ongeveer 30 graden naar de stippellijn vliegt. Het draait dan zelf de lijn op.'), 'KLM94X, cleared ILS approach runway 18R', null],
    ['Contact tower', L('Once it is on the ILS, hand it over before it is 4 miles out.', 'Zit het op het ILS, draag het dan over voor het op 4 mijl is.'), 'KLM94X, contact tower 118.105', null]]]
];
const DELEN = () => [['film', L('How a flight goes', 'Zo gaat een vlucht')], ['oefenen', L('Practice', 'Oefenen')], ['volgorde', L('What to say', 'Wat je zegt')], ['opdrachten', L('All instructions', 'Alle opdrachten')], ['alfabet', L('Letters and numbers', 'Letters en cijfers')], ['roepnamen', L('Callsigns', 'Roepnamen')], ['scherm', L('The screen', 'Het scherm')], ['wind', L('Wind and weather', 'Wind en weer')], ['afstand', L('Safe distance', 'Veilige afstand')], ['punten', L('Score and levels', 'Score en niveaus')]];
const zeg = (tekst, wat = tekst) => `<button type="button" class="zeg" data-zeg="${veilig(tekst)}" aria-label="${L('Listen to', 'Luister naar')} ${veilig(wat)}">▶</button>`;
/** De geschreven zin zoals hij klinkt: roepnaam, banen, wind en taxibanen voluit. */
const klinkt = z => spreek(z).replace(/\b([A-Z]{3})(\d+[A-Z]*)\b/g, (_, m, n) => `${{ KLM: 'K L M', BAW: 'Speedbird' }[m] ?? m} ${spel(n)}`).replace(/runway (\d+)([LRC]?)/g, (_, n, z2) => `runway ${spel(n)}${{ L: ' left', R: ' right', C: ' center' }[z2] ?? ''}`).replace(/\b([A-Z])(\d+)\b/g, (_, a, n) => spel(a + n)).replace(/via A, B/, 'via alfa, bravo').replace(/(\d+)\.(\d+)/g, (_, a, b) => `${spel(a)} decimal ${spel(b)}`).replace(/\d+/g, n => spel(n));

function pagina(mij) {
  const klaar = lees('geoefend', []); if (klaar.length) api('geoefend', { lijst: klaar }).catch(() => {});
  $('#hulpnav').innerHTML = `<a class="terug" href="./">${L('Back to the game', 'Terug naar het spel')}</a>${DELEN().map(([i, n]) => `<a href="help/#${i}">${n}</a>`).join('')}<div class="taalkeus"><button type="button" data-taal="en" aria-pressed="${welkeTaal() === 'en'}">English</button><button type="button" data-taal="nl" aria-pressed="${welkeTaal() === 'nl'}">Nederlands</button></div>`;
  document.documentElement.lang = welkeTaal(); document.title = `${L('Manual', 'Handleiding')} – ATC Tower Simulator`;
  const kop = i => `<h2 id="${i}">${DELEN().find(d => d[0] === i)[1]}</h2>`;
  $('#hulp').innerHTML = `
  <h1>${L('Manual', 'Handleiding')}</h1>
  <p class="intro">${L('You are Ground and Tower at the same time. You guide every flight from push and start until "contact departure", and every arrival from the approach to its gate.', 'Je bent Ground en Tower tegelijk. Je begeleidt elke vlucht van push en start tot "contact departure", en elke aankomst van de nadering tot de gate.')}</p>
  ${kop('film')}
  <div class="film"><div class="keuze" role="group"><button type="button" data-film="vertrek" aria-pressed="true">${L('Departure', 'Vertrek')}</button><button type="button" data-film="aankomst" aria-pressed="false">${L('Arrival', 'Aankomst')}</button><button type="button" id="speel">${L('Play', 'Afspelen')}</button></div>
    <canvas id="demo" role="img" aria-label="${L('Ground radar that shows a flight step by step', 'Grondradar die een vlucht stap voor stap laat zien')}"></canvas><ol id="stappen"></ol></div>
  ${kop('oefenen')}
  <p>${L('Each practice session has one situation and one goal. Nothing can go wrong that you cannot try again.', 'Elke oefening heeft één situatie en één doel. Gaat het mis, dan probeer je het gewoon opnieuw.')}</p>
  <ul class="oefenlijst">${OEFENINGEN.map(o => `<li><a href="./?oefen=${o.id}"><b>${o.titel[welkeTaal() === 'nl' ? 1 : 0]}</b><span>${klaar.includes(o.id) ? L('done', 'gedaan') : L('start', 'begin')}</span></a></li>`).join('')}</ul>
  ${kop('volgorde')}
  <p>${L('Always in this order. The pilot repeats what you said, so you can hear whether he understood it.', 'Altijd in deze volgorde. De piloot herhaalt wat je zei, zodat je hoort of hij het goed begrepen heeft.')}</p>
  <div class="zin"><div><b>KLM94X</b><span>${L('who', 'wie')}</span></div><div><b>wind 240 degrees 8 knots</b><span>${L('wind, if you like', 'wind, als je wilt')}</span></div><div><b>runway 24</b><span>${L('where', 'waar')}</span></div><div><b>cleared for take-off</b><span>${L('what', 'wat')}</span></div>${zeg(klinkt('KLM94X, wind 240 degrees 8 knots, runway 24, cleared for take-off'), 'KLM94X')}</div>
  <p>${L('Aloud it is: "K L M niner four x-ray, wind two four zero degrees eight knots, runway two four, cleared for take-off". The wind gives an extra point. You may combine instructions, for example "taxi to holding point runway 27R, cross runway 27L".', 'Hardop is dat: "K L M niner four x-ray, wind two four zero degrees eight knots, runway two four, cleared for take-off". De wind levert een extra punt op. Je mag opdrachten combineren, bijvoorbeeld "taxi to holding point runway 27R, cross runway 27L".')}</p>
  <h3>${L('Three ways to give an instruction', 'Drie manieren om een opdracht te geven')}</h3>
  <dl class="paren"><dt>${L('Talk', 'Praten')}</dt><dd>${L('Hold the left or right Ctrl key, wait for "Talk now", speak, and release. With a flight selected you may leave out the callsign. Test your microphone under Settings.', 'Houd de linker- of rechter-Ctrl ingedrukt, wacht op "Talk now", praat en laat los. Heb je een vlucht gekozen, dan mag de roepnaam weg. Test je microfoon bij Instellingen.')} <small>${L('Speech model', 'Spraakmodel')}: NVIDIA NeMo (CC BY 4.0)</small></dd>
  <dt>${L('Click', 'Klikken')}</dt><dd>${L('Select a flight and click the instruction at the bottom, or press 1 to 6. Double-click an aircraft to get the instructions right there.', 'Kies een vlucht en klik onderin op de opdracht, of druk op 1 tot 6. Dubbelklik op een vliegtuig om de opdrachten daar te krijgen.')}</dd>
  <dt>${L('Type', 'Typen')}</dt><dd>${L('Start typing. Tab or → completes the instruction, Enter sends it. Without a selected flight you begin with the callsign. Works from Professional up.', 'Begin te typen. Tab of → vult de opdracht aan, Enter verstuurt hem. Zonder gekozen vlucht begin je met de roepnaam. Kan vanaf Professional.')}</dd></dl>
  ${kop('opdrachten')}
  ${OPDRACHTEN().map(([t, l]) => `<h3>${t}</h3><div class="opdrachten">${l.map(([n, w, z, o]) => `<section><h4>${n}</h4><p>${w}</p><p class="voorbeeld">${zeg(klinkt(z), z)}<code>${z}</code></p>${o ? `<a href="./?oefen=${o}">${L('Practise this', 'Oefen dit')}</a>` : ''}</section>`).join('')}</div>`).join('')}
  ${kop('alfabet')}
  <p>${L('Every letter and number is said separately. Nine is "niner" and three may sound like "tree", so nobody mishears it on a noisy radio.', 'Elke letter en elk cijfer zeg je los. Negen is "niner" en drie mag klinken als "tree", zodat niemand het verkeerd hoort op een radio met ruis.')}</p>
  <div class="letters">${[...Object.entries(ALFABET), ...CIJFER.map((w, i) => [i, w])].map(([a, w]) => `<button type="button" data-zeg="${w}"><b>${a}</b>${w}</button>`).join('')}</div>
  ${kop('roepnamen')}
  <p>${L('On the screen you see the short code, such as BAW12. On the radio you use the name, here "Speedbird one two".', 'Op het scherm zie je de korte code, zoals BAW12. Op de radio gebruik je de naam, hier "Speedbird one two".')}</p>
  <input id="zoek" type="search" placeholder="${L('Search an airline or callsign', 'Zoek een maatschappij of roepnaam')}" aria-label="${L('Search an airline or callsign', 'Zoek een maatschappij of roepnaam')}">
  <table class="roep"><thead><tr><th>${L('Code', 'Code')}</th><th>${L('You say', 'Je zegt')}</th><th>${L('Airline', 'Maatschappij')}</th><th>${L('Example', 'Voorbeeld')}</th></tr></thead><tbody>${Object.entries(mij).sort().map(([c, m], i) => { const nr = ['12', '94X', '731', '6R', '405'][i % 5], v = { id: c + nr, nr, roep: m.roep }; return `<tr data-z="${veilig((c + ' ' + m.roep + ' ' + m.naam).toLowerCase())}"><td><code>${c}</code></td><td><b>${veilig(m.roep)}</b></td><td>${veilig(m.naam)}</td><td>${zeg(spreek(roep(v)), v.id)}<code>${c}${nr}</code> ${veilig(m.roep)} ${spel(nr)}</td></tr>`; }).join('')}</tbody></table>
  ${kop('scherm')}
  <dl class="paren"><dt>Traffic</dt><dd>${L('All flights. Yellow arrives, green departs. An orange edge means the pilot is calling you. Dimmed flights are not on your frequency yet.', 'Alle vluchten. Geel komt aan, groen vertrekt. Een oranje rand betekent dat de piloot je roept. Gedimde vluchten zitten nog niet op je frequentie.')}</dd>
  <dt>${L('Status', 'Stand')}</dt><dd><code>REQ</code> ${L('asks something', 'vraagt iets')}, <code>PUSH</code> pushback, <code>TAX</code> ${L('taxiing', 'taxiet')}, <code>HLD</code> ${L('told to hold', 'moet wachten van jou')}, <code>X27L</code> ${L('waits to cross 27L', 'wacht om 27L te kruisen')}, <code>RDY</code> ${L('ready at the runway', 'klaar bij de baan')}, <code>LUP</code> ${L('lining up', 'lijnt op')}, <code>RWY</code> ${L('on the runway', 'op de baan')}, <code>ROL</code> ${L('take-off roll', 'bezig met de start')}, <code>AIR</code> ${L('airborne', 'in de lucht')}. ${L('Behind it: ', 'Daarachter: ')}<code>LDG</code>, <code>LUW</code>, <code>T/O</code> ${L('is the clearance you gave.', 'is de klaring die je gaf.')}</dd>
  <dt>${L('Ground radar', 'Grondradar')}</dt><dd>${L('Runways in use are white, an occupied runway is red. Drag to move, scroll to zoom. You can drag a label out of the way.', 'Banen in gebruik zijn wit, een bezette baan is rood. Slepen verschuift, scrollen zoomt. Een label kun je opzij slepen.')}</dd>
  <dt>Approach</dt><dd>${L('Everybody who flies, with height in hundreds of feet and speed. Every dash on the line is one mile.', 'Iedereen die vliegt, met de hoogte in honderden voet en de snelheid. Elk streepje op de lijn is een mijl.')}</dd>
  <dt>Flight</dt><dd>${L('Everything about the selected flight: origin, destination, squawk, flight rules, cruise level, aircraft and how to say the callsign.', 'Alles over de gekozen vlucht: herkomst, bestemming, squawk, vliegregels, vlieghoogte, toestel en hoe je de roepnaam uitspreekt.')} <small>${L('Route data', 'Routegegevens')}: OpenFlights (ODbL)</small></dd>
  <dt>${L('Separate windows', 'Losse vensters')}</dt><dd>${L('Press F1 and choose "Pop out", for one screen or for all of them. Put them on any monitor. The game remembers the place. Allow pop-ups for this site once.', 'Druk op F1 en kies "Pop out", voor één scherm of voor allemaal. Zet ze op elk beeldscherm dat je wilt. Het spel onthoudt de plek. Sta pop-ups voor deze site één keer toe.')}</dd>
  <dt>${L('Keys', 'Toetsen')}</dt><dd><kbd>Ctrl</kbd> ${L('talk', 'praten')}, <kbd>1</kbd>–<kbd>6</kbd> ${L('instruction', 'opdracht')}, <kbd>↑</kbd> <kbd>↓</kbd> ${L('other flight', 'andere vlucht')}, <kbd>F1</kbd> ${L('windows', 'vensters')}, <kbd>F2</kbd> ${L('pause', 'pauze')}, <kbd>F3</kbd> ${L('speed', 'snelheid')}, <kbd>F4</kbd> ${L('settings', 'instellingen')}, <kbd>Esc</kbd> ${L('clear selection', 'keuze opheffen')}</dd></dl>
  ${kop('wind')}
  <p>${L('Aircraft take off and land into the wind. The game picks the runways that fit the wind, in the order the real airport prefers.', 'Vliegtuigen starten en landen tegen de wind in. Het spel kiest de banen die bij de wind passen, in de volgorde die het echte vliegveld aanhoudt.')}</p>
  <div class="metar"><div><b>EHAM</b><span>${L('airport', 'vliegveld')}</span></div><div><b>271225Z</b><span>${L('27th, 12:25 UTC', '27e, 12:25 UTC')}</span></div><div><b>24015G25KT</b><span>${L('wind from 240°, 15 knots, gusts 25', 'wind uit 240°, 15 knopen, stoten 25')}</span></div><div><b>6000</b><span>${L('visibility 6 km', 'zicht 6 km')}</span></div><div><b>-RA</b><span>${L('light rain', 'lichte regen')}</span></div><div><b>BKN012</b><span>${L('broken cloud at 1200 feet', 'veel wolken op 1200 voet')}</span></div><div><b>08/06</b><span>${L('8 °C, dew point 6', '8 °C, dauwpunt 6')}</span></div><div><b>Q0998</b><span>${L('air pressure 998', 'luchtdruk 998')}</span></div></div>
  ${kop('afstand')}
  <dl class="paren"><dt>${L('One at a time', 'Eén tegelijk')}</dt><dd>${L('Never two aircraft on one runway while one of them is taking off or landing. Lining up behind a departing aircraft is fine.', 'Nooit twee toestellen op één baan terwijl er een start of landt. Oplijnen achter een vertrekkend toestel mag wel.')}</dd>
  <dt>${L('After a heavy', 'Na een zwaar toestel')}</dt><dd>${L('A large aircraft leaves wake turbulence. Wait two minutes before a smaller one takes off behind it, otherwise one minute. In the list you see the H behind the type.', 'Een groot toestel laat wervelingen achter. Wacht twee minuten voor er een kleiner toestel achter start, anders één minuut. In de lijst staat een H achter het type.')}</dd>
  <dt>${L('Before a landing', 'Voor een landing')}</dt><dd>${L('Let nobody take off or cross when an arrival is closer than about four miles.', 'Laat niemand starten of kruisen als er een aankomst dichterbij is dan ongeveer vier mijl.')}</dd></dl>
  ${kop('punten')}
  <table class="punten"><tbody>${[['overgedragen', L('Lined up on the ILS and handed over (radar)', 'Op het ILS gezet en overgedragen (radar)')], ['separatie', L('Two aircraft closer than 3 miles and 1000 feet (radar)', 'Twee toestellen dichter dan 3 mijl en 1000 voet (radar)')], ['vertrek', L('Departure', 'Vertrek')], ['landing', L('Landing', 'Landing')], ['uit', L('Taxied to the runway', 'Naar de baan gereden')], ['binnen', L('Taxied to the gate', 'Naar de gate gereden')], ['over', L('Handed over to departure', 'Overgedragen aan departure')], ['fraseologie', L('Wind given with the clearance', 'Wind genoemd bij de klaring')], ['hersteld', L('Wrong readback corrected', 'Fout antwoord van de piloot verbeterd')], ['wachten', L('Every half minute a pilot waits too long', 'Elke halve minuut dat een piloot te lang wacht')], ['vergeten', L('Left without "contact departure"', 'Weggevlogen zonder "contact departure"')], ['zog', L('Too soon behind the previous take-off', 'Te kort na de vorige start')], ['doorstart', L('Go-around by itself', 'Doorstart uit zichzelf')], ['incident', L('Runway incident', 'Baanincident')]].map(([k, n]) => `<tr><td>${n}</td><td class="${PUNTEN[k] < 0 ? 'min' : 'plus'}">${PUNTEN[k] > 0 ? '+' : '−'}${Math.abs(PUNTEN[k])}</td></tr>`).join('')}</tbody></table>
  <dl class="paren"><dt>Beginner</dt><dd>${L('One runway for landing and one for take-off, with a tip for every flight.', 'Eén baan om te landen en één om te starten, met een tip bij elke vlucht.')}</dd><dt>Intermediate</dt><dd>${L('More runways, and aircraft that cross them. No tips.', 'Meer banen, en toestellen die ze kruisen. Geen tips.')}</dd><dt>Professional</dt><dd>${L('METAR, wake turbulence and penalties for waiting. You can also type.', 'METAR, zogturbulentie en strafpunten voor wachten. Je kunt ook typen.')}</dd><dt>Advanced</dt><dd>${L('No buttons: talk or type. Pilots sometimes repeat the wrong runway. Correct them.', 'Zonder knoppen: praten of typen. Piloten herhalen soms de verkeerde baan. Verbeter ze.')}</dd></dl>`;
}

let demo, vorige = 0;
const STAP = () => ({
  vertrek: [[L('The pilot is at the gate and asks for push and start.', 'De piloot staat aan de gate en vraagt om push en start.')], [L('The engines run. He wants to taxi.', 'De motoren draaien. Hij wil taxiën.')], [L('He waits at the runway. It is empty, so he may go.', 'Hij wacht bij de baan. Die is leeg, dus hij mag weg.')], [L('He is in the air. Hand him over.', 'Hij vliegt. Draag hem over.')]].flat(),
  aankomst: [L('The pilot reports on approach. The runway is empty.', 'De piloot meldt zich op de nadering. De baan is leeg.'), L('He has left the runway and wants to go to his gate.', 'Hij is van de baan af en wil naar zijn gate.')]
});
const zinnen = {};
function tekenStappen(nr, z) {
  if (nr === -1) for (const k in zinnen) delete zinnen[k]; if (z?.vraag || z?.zegt) zinnen[nr] = z;
  $('#stappen').innerHTML = STAP()[demo?.film ?? 'vertrek'].map((t, i) => { const q = zinnen[i]; return `<li class="${i === nr ? 'nu' : i < nr ? 'af' : ''}"><p>${t}</p>${q?.vraag ? `<p class="piloot">${veilig(q.vraag)}</p>` : ''}${q?.zegt ? `<p class="jij">${veilig(q.zegt)}</p><p class="piloot">${veilig(q.antwoord)}</p>` : ''}</li>`; }).join('');
  if (demo) $('#speel').textContent = demo.loopt ? L('Pause', 'Pauze') : nr >= STAP()[demo.film].length ? L('Play again', 'Nog een keer') : L('Play', 'Afspelen');
}
function spreekUit(s) { if (!globalThis.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'en-GB'; u.rate = .95; const st = gewoneStemmen()[0]; if (st) u.voice = st; speechSynthesis.speak(u); }

const [veld, mij] = await Promise.all([haal('data/ehbk.json').then(d => new Veld(d)), haal('data/maatschappijen.json')]);
function bouw() {
  pagina(mij); demo = null; tekenStappen(-1); demo = new Demo($('#demo'), veld, mij, tekenStappen);
  $('#speel').onclick = () => { if (demo.fase === 'klaar') demo.zet(demo.film); demo.loopt = !demo.loopt; $('#speel').textContent = demo.loopt ? L('Pause', 'Pauze') : L('Play', 'Afspelen'); };
  $('#zoek').oninput = e => { const z = e.target.value.trim().toLowerCase(); for (const r of document.querySelectorAll('.roep tbody tr')) r.hidden = !r.dataset.z.includes(z); };
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) new IntersectionObserver((l, o) => { if (l[0].isIntersecting && demo.stap === -1) { demo.loopt = true; $('#speel').textContent = L('Pause', 'Pauze'); o.disconnect(); } }, { threshold: .5 }).observe($('#demo'));
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-taal]'), f = e.target.closest('[data-film]'), z = e.target.closest('[data-zeg]');
  if (t) { zetTaal(t.dataset.taal); try { localStorage.setItem('atc-taal', JSON.stringify(welkeTaal())); } catch { /* geen opslag */ } bouw(); }
  if (f) { demo.zet(f.dataset.film); demo.loopt = true; for (const k of document.querySelectorAll('[data-film]')) k.setAttribute('aria-pressed', k === f); $('#speel').textContent = L('Pause', 'Pauze'); }
  if (z) spreekUit(z.dataset.zeg);
});
bouw(); if (location.hash) $(location.hash.replace(/[^#\w]/g, ''))?.scrollIntoView();
const wijs = new IntersectionObserver(l => { for (const q of l) if (q.isIntersecting) for (const a of document.querySelectorAll('#hulpnav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === 'help/#' + q.target.id); }, { rootMargin: '0px 0px -75% 0px' });
const kijk = () => { for (const h of document.querySelectorAll('#hulp h2')) wijs.observe(h); }; kijk(); new MutationObserver(() => { wijs.disconnect(); kijk(); }).observe($('#hulp'), { childList: true });
requestAnimationFrame(function elk(nu) { const dt = Math.min(.1, (nu - vorige) / 1000); vorige = nu; const r = $('#demo').getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) demo.tik(dt); requestAnimationFrame(elk); });

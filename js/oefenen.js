/* Oefeningen: per functie één situatie met één doel. Kent geen scherm; de testen lopen ze allemaal na. Teksten: [Engels, Nederlands]. */
import { NM } from './veld.js';

const loop = (sim, tot, max = 4000) => { for (let i = 0; i < max * 2; i++) { if (tot()) return true; sim.stap(.5); } return false; };
/** Een vertrekker in de gevraagde stand, door het spel zelf vooruit te laten lopen. */
function tot(sim, stand, eis = () => true) {
  let v; for (let i = 0; i < 60; i++) { v = sim.vertrek(); if (v && eis(v)) break; if (v) sim.vluchten.pop(); } v.klaarOm = sim.tijd + 1;
  loop(sim, () => v.vraagt === 'push'); if (stand === 'push') return v;
  sim.opdracht(v, { soort: 'push' }); loop(sim, () => v.vraagt === 'taxi'); if (stand === 'taxi') return v;
  sim.opdracht(v, { soort: 'taxi' }); if (stand === 'rijdt') { loop(sim, () => v.snelheid > 5); return v; }
  loop(sim, () => v.wachtOp != null || v.fase === 'wachtpunt'); if (stand === 'kruisen') return v;
  while (v.wachtOp != null) { sim.opdracht(v, { soort: 'kruisen' }); loop(sim, () => v.wachtOp != null || v.fase === 'wachtpunt'); } if (stand === 'wachtpunt') return v;
  sim.opdracht(v, { soort: 'start' }); loop(sim, () => v.fase === 'klim' && v.hoogte > 1200); return v;
}
const kruist = sim => v => v.route.some(n => { const b = sim.veld.baanVan(n); return b >= 0 && sim.actief.has(b); });
const EHBK = { veld: 'ehbk', metar: 'EHBK 271225Z 21006KT CAVOK 12/06 Q1018', banen: { landing: ['21'], start: ['21'] } };
const EGLL = { veld: 'egll', metar: 'EGLL 271220Z 27006KT CAVOK 12/06 Q1018', banen: { landing: ['27L'], start: ['27R'] } };

export const OEFENINGEN = [
  { id: 'push', ...EHBK, titel: ['Push and start', 'Push en start'], doe: ['{id} asks for push and start. Click "Push and start approved", or press 1.', '{id} vraagt om push en start. Klik op "Push and start approved", of druk op 1.'], maak: sim => tot(sim, 'push'), klaar: (sim, v) => v.fase === 'push' && !v.vraagt },
  { id: 'taxi', ...EGLL, titel: ['Taxi to the runway', 'Naar de baan taxiën'], doe: ['{id} is ready to taxi. Send it to its runway. The dotted line shows the route.', '{id} is klaar om te rijden. Stuur hem naar zijn baan. De stippellijn is de route.'], maak: sim => tot(sim, 'taxi'), klaar: (sim, v) => v.fase === 'taxi' },
  { id: 'wacht', ...EGLL, titel: ['Hold position and continue', 'Stoppen en doorrijden'], doe: ['Stop {id} with "Hold position". Then let it go on with "Continue taxi".', 'Laat {id} stoppen met "Hold position". Laat hem daarna doorrijden met "Continue taxi".'], maak: sim => tot(sim, 'rijdt'), klaar: (sim, v, st) => { if (v.houd) st.stond = true; return st.stond && !v.houd; } },
  { id: 'voorrang', ...EGLL, titel: ['Give way', 'Voorrang geven'], doe: ['Another aircraft is taxiing near {id}. Tell {id} to give way to it.', 'Vlak bij {id} rijdt nog een toestel. Laat {id} voorrang geven.'],
    maak: sim => { const v = tot(sim, 'rijdt'); for (let i = 0; i < 80 && !sim.buur(v); i++) { const q = sim.vertrek(.05 + (i % 18) * .05); if (q && Math.hypot(q.x - v.x, q.y - v.y) > 650) sim.vluchten.pop(); } return v; }, klaar: (sim, v) => !!v.voorrang },
  { id: 'kruisen', ...EGLL, titel: ['Crossing a runway', 'Een baan kruisen'], doe: ['{id} waits at runway 27L, which is used for landings. Check that nobody is close, then let it cross.', '{id} wacht voor baan 27L, waarop geland wordt. Kijk of er niemand aankomt en laat hem dan kruisen.'], maak: sim => { const v = tot(sim, 'kruisen', kruist(sim)); sim.aankomst('27L', 11 * NM); return v; }, klaar: (sim, v, st) => { if (v.opBaan != null) st.op = true; return st.op && v.opBaan == null && v.fase === 'taxi'; } },
  { id: 'start', ...EHBK, titel: ['Take-off', 'Starten'], doe: ['{id} waits at the runway and nobody is landing. Give the take-off clearance.', '{id} staat bij de baan en er landt niemand. Geef de startklaring.'], maak: sim => tot(sim, 'wachtpunt'), klaar: (sim, v) => v.fase === 'startrol' || v.fase === 'klim' },
  { id: 'oplijnen', ...EHBK, titel: ['Line up and wait', 'Oplijnen en wachten'], doe: ['Another aircraft has just landed and is still on the runway. Let {id} line up and wait. Clear it for take-off when the runway is empty.', 'Er is net iemand geland, die staat nog op de baan. Laat {id} vast oplijnen. Geef de startklaring zodra de baan leeg is.'],
    maak: sim => { sim.regel.tips = false; const v = tot(sim, 'wachtpunt'), a = sim.aankomst('21', 800); a.vrij.landen = true; a.geroepen = a.kort = true; loop(sim, () => a.fase === 'landing' && a.snelheid < 60); return v; }, klaar: (sim, v, st) => { if (v.fase === 'opbaan' && !v.vrij.start) st.op = true; return st.op && v.fase === 'startrol' && !sim.teller.incident; }, mis: (sim, v) => sim.teller.incident > 0 || v.fase === 'klim' },
  { id: 'departure', ...EHBK, titel: ['Contact departure', 'Overdragen aan departure'], doe: ['{id} is in the air and leaves your area. Hand it over to departure.', '{id} vliegt en verlaat je gebied. Draag hem over aan departure.'], maak: sim => tot(sim, 'klim'), klaar: (sim, v) => !v.opFreq },
  { id: 'landen', ...EHBK, titel: ['Clear to land', 'Laten landen'], doe: ['{id} is on approach and the runway is empty. Give the landing clearance.', '{id} komt binnen en de baan is leeg. Geef de landingsklaring.'], maak: sim => { const v = sim.aankomst('21', 9.2 * NM); loop(sim, () => v.opFreq); return v; }, klaar: (sim, v) => v.vrij.landen },
  { id: 'doorstart', ...EHBK, titel: ['Go around', 'Doorstarten'], doe: ['An aircraft has broken down on the runway. {id} is about to land there. Send it around in time.', 'Er staat een toestel met pech op de baan. {id} wil daar zo landen. Laat hem op tijd doorstarten.'],
    maak: sim => { sim.regel.tips = false; const q = tot(sim, 'wachtpunt'); sim.opdracht(q, { soort: 'oplijnen' }); loop(sim, () => q.fase === 'opbaan'); q.opFreq = false; const v = sim.aankomst('21', 5.5 * NM); v.geroepen = v.opFreq = true; v.vrij.landen = true; return v; }, klaar: (sim, v) => v.fase === 'doorstart' && !sim.teller.doorstart, mis: sim => sim.teller.doorstart > 0 },
  { id: 'gate', ...EGLL, titel: ['Taxi to the gate', 'Naar de gate'], doe: ['{id} has landed and left the runway. Send it to its gate.', '{id} is geland en van de baan af. Stuur hem naar zijn gate.'], maak: sim => { const v = sim.aankomst('27L', 2 * NM); v.vrij.landen = v.geroepen = v.kort = true; v.opFreq = true; loop(sim, () => v.vraagt === 'gate'); return v; }, klaar: (sim, v) => v.fase === 'taxiin' && !v.vraagt },
  { id: 'typen', ...EHBK, titel: ['The command line', 'De opdrachtregel'], doe: ['Type the first letters of "cleared for take-off". Press Tab to complete it and Enter to send it to {id}.', 'Typ de eerste letters van "cleared for take-off". Druk op Tab om aan te vullen en op Enter om het naar {id} te sturen.'], maak: sim => tot(sim, 'wachtpunt'), klaar: (sim, v, st) => !!st.getypt },
  { id: 'praten', ...EHBK, titel: ['Talk to the pilot', 'Praten met de piloot'], doe: ['Hold Ctrl and wait for "Talk now". Say the callsign of {id}, then "runway two one, cleared to land". Release Ctrl.', 'Houd Ctrl ingedrukt en wacht op "Talk now". Zeg de roepnaam van {id} en dan "runway two one, cleared to land". Laat Ctrl los.'], maak: sim => { const v = sim.aankomst('21', 9.2 * NM); loop(sim, () => v.opFreq); return v; }, klaar: (sim, v, st) => !!st.gesproken }
];
/** Zet de situatie klaar en geeft de vlucht waar het om gaat. */
export function zetKlaar(sim, o) { const v = o.maak(sim); v.roept = true; sim.score = 0; sim.regels = []; sim.teller = { vertrek: 0, landing: 0, incident: 0, doorstart: 0 }; return v; }

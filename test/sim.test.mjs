import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Veld, NM } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { leesMetar, kiesCombinatie, windOpBaan, maakMetar, atisLetter } from '../js/weer.js';

const data = JSON.parse(readFileSync(new URL('../data/eham.json', import.meta.url))), maatschappijen = JSON.parse(readFileSync(new URL('../data/maatschappijen.json', import.meta.url)));
const veld = new Veld(data);
function maak(metar = 'EHAM 271225Z 21010KT 9999 FEW035 08/05 Q1015 NOSIG', extra = {}) {
  const weer = leesMetar(metar), combinatie = kiesCombinatie(veld.combinaties, weer.wind, b => veld.kop(b).koers), radio = [];
  const sim = new Sim({ veld, maatschappijen, weer, combinatie, drukte: 'rustig', kans: reeks(7), onRadio: r => radio.push(r), ...extra });
  sim.volgendVertrek = 1e9; for (const b in sim.volgendeAankomst) sim.volgendeAankomst[b] = 1e9;  // de test bepaalt zelf het verkeer
  return { sim, radio };
}
const loop = (sim, sec, tot) => { for (let t = 0; t < sec; t += .5) { sim.stap(.5); if (tot?.()) return true; } return false; };

test('METAR lezen', () => {
  const m = leesMetar('EHAM 271225Z 24015G27KT 6000 -RA BKN012 OVC030 08/06 Q0998 TEMPO 3000');
  assert.deepEqual(m.wind, { richting: 240, kt: 15, vrb: false, vlaag: 27 }); assert.equal(m.zicht, 6000); assert.equal(m.qnh, 998);
  assert.deepEqual(m.wolken[0], { soort: 'BKN', voet: 1200 }); assert.deepEqual(m.verschijnsel, ['-RA']); assert.equal(m.temp, 8);
  assert.equal(leesMetar('KJFK 271251Z VRB03KT 10SM FEW250 M02/M11 A3012').qnh, 1020);
  assert.equal(leesMetar(maakMetar('EHAM', new Date(), reeks(1))).zicht, 9999);
  assert.match(atisLetter(new Date()), /^[A-Z]$/);
});

test('baancombinatie volgt de wind', () => {
  const kies = w => { const c = kiesCombinatie(veld.combinaties, leesMetar('X ' + w).wind, b => veld.kop(b).koers); return c.landing.join('+') + ' / ' + c.start.join('+'); };
  assert.equal(kies('02008KT'), '06+36R / 36L+36C', 'noordenwind: eerste voorkeur');
  assert.equal(kies('21012KT'), '18R+18C / 24+18L', 'zuidwestenwind');
  assert.equal(kies('27025KT'), '27 / 24', 'harde westenwind: de noord-zuidbanen vallen af');
  assert.deepEqual(windOpBaan({ richting: 240, kt: 20 }, 238), { tegen: 20, dwars: 1 });
});

test('routes: elke gate bereikt elke startbaan', () => {
  for (const b of ['24', '18L', '36L', '36C', '09']) for (const g of veld.gates.filter((_, i) => i % 9 === 0)) assert.ok(veld.route(g.n, veld.oprit(b).n), `${g.naam} naar ${b}`);
  assert.ok(veld.afritten('18R').length >= 2); assert.ok(veld.afritten('27').every((a, i, l) => !i || a.d >= l[i - 1].d));
});

test('een vertrek van gate tot weg', () => {
  const { sim, radio } = maak(), v = sim.vertrek();
  assert.equal(v.fase, 'gate'); assert.equal(sim.kan(v).length, 0, 'nog niet op de frequentie');
  assert.ok(loop(sim, 1800, () => v.fase === 'wachtpunt' || v.wachtOp != null), 'komt bij de baan of een kruising');
  while (v.wachtOp != null) { assert.ok(sim.opdracht(v, { soort: 'kruisen' }).ok); loop(sim, 1800, () => v.fase === 'wachtpunt' || v.wachtOp != null); }
  assert.match(radio.at(-1).tekst, /holding point runway .* ready for departure/);
  assert.deepEqual(sim.kan(v), ['oplijnen', 'start']);
  assert.equal(sim.opdracht(v, { soort: 'start', baan: '36L' }).zin.startsWith('Confirm runway'), true, 'verkeerde baan wordt niet uitgevoerd');
  assert.equal(v.fase, 'wachtpunt');
  assert.match(sim.opdracht(v, { soort: 'oplijnen', baan: v.baan }).zin, /^Line up and wait runway/);
  assert.ok(loop(sim, 120, () => v.fase === 'opbaan')); loop(sim, 20); assert.equal(v.fase, 'opbaan', 'wacht op de baan zonder startklaring');
  assert.ok(sim.opdracht(v, { soort: 'start', metWind: true }).ok);
  assert.ok(loop(sim, 120, () => v.fase === 'klim'), 'komt los');
  assert.ok(loop(sim, 300, () => !sim.vluchten.includes(v)), 'verdwijnt uit beeld');
  assert.equal(sim.teller.vertrek, 1); assert.ok(sim.score >= 10);
});

test('een landing tot de gate', () => {
  const { sim, radio } = maak(), baan = sim.combinatie.landing[0], v = sim.aankomst(baan, 10 * NM);
  assert.ok(loop(sim, 60, () => v.opFreq)); assert.match(radio.at(-1).tekst, /Schiphol Tower, .*, ILS runway/);
  assert.match(sim.opdracht(v, { soort: 'landen', baan }).zin, /^Cleared to land runway/);
  assert.ok(loop(sim, 400, () => v.fase === 'landing'), 'landt');
  assert.ok(loop(sim, 200, () => v.fase === 'taxiin'), 'gaat de baan af'); assert.equal(v.opBaan, null); assert.equal(sim.teller.landing, 1);
  assert.equal(v.opFreq, false, 'op Schiphol gaat de piloot zelf naar ground');
});

test('zonder landingsklaring volgt een doorstart, en de vlucht komt terug', () => {
  const { sim, radio } = maak(), v = sim.aankomst(sim.combinatie.landing[0], 3 * NM);
  assert.ok(loop(sim, 200, () => v.fase === 'doorstart')); assert.match(radio.at(-1).tekst, /^Going around/); assert.equal(sim.teller.doorstart, 1);
  assert.ok(loop(sim, 600, () => v.fase === 'nadering' && sim.vluchten.includes(v)), 'komt opnieuw binnen');
});

test('landingsklaring met een toestel op de baan: doorstart en strafpunten', () => {
  const { sim } = maak(undefined, { combinatie: { landing: ['24'], start: ['24'] } });   // één baan voor start en landing
  const c = sim.combinatie; const gedeeld = c.landing.find(b => c.start.includes(b)); assert.ok(gedeeld, 'er is een baan voor start en landing');
  const d = sim.vertrek(); d.baan = gedeeld; d.oprit = veld.oprit(gedeeld); d.route = veld.route(veld.gates.find(g => g.naam === d.gate).n, d.oprit.n);
  d.fase = 'wachtpunt'; d.opFreq = true; [d.x, d.y] = veld.punten[d.oprit.n];
  sim.opdracht(d, { soort: 'oplijnen' }); loop(sim, 60, () => d.fase === 'opbaan');
  const a = sim.aankomst(gedeeld, 2 * NM); loop(sim, 5); sim.opdracht(a, { soort: 'landen' });
  assert.ok(loop(sim, 120, () => a.fase === 'doorstart')); assert.match(sim.regels.at(-1).uitleg, /baan bezet/);
});

test('twee toestellen op één baan waarvan er één start: baanincident', () => {
  const { sim } = maak(), baan = sim.combinatie.start[0], a = sim.vertrek(), b = sim.vertrek();
  for (const [i, v] of [a, b].entries()) { v.baan = baan; v.oprit = veld.oprit(baan); v.fase = 'opbaan'; v.opFreq = true; v.opBaan = veld.kop(baan).baan; const k = veld.kop(baan); v.x = k.drempel[0] + k.dx * (100 + i * 900); v.y = k.drempel[1] + k.dy * (100 + i * 900); v.koers = k.koers; }
  sim.opdracht(a, { soort: 'start' }); loop(sim, 30);
  assert.equal(sim.teller.incident, 1); assert.ok(sim.score <= -50);
});

test('opdrachten die niet kunnen worden geweigerd', () => {
  const { sim } = maak(), v = sim.aankomst(sim.combinatie.landing[0], 6 * NM); loop(sim, 2);
  assert.equal(sim.opdracht(v, { soort: 'start' }).ok, false); assert.match(sim.opdracht(v, { soort: 'oplijnen' }).zin, /^Unable/);
});

test('een half uur druk verkeer zonder speler loopt niet vast', () => {
  const { sim } = maak(undefined, { drukte: 'druk' }); sim.volgendVertrek = 0; for (const b in sim.volgendeAankomst) sim.volgendeAankomst[b] = 10;
  loop(sim, 1800); assert.ok(sim.vluchten.length > 5 && sim.vluchten.length < 80, `${sim.vluchten.length} vluchten`);
  assert.ok(sim.vluchten.every(v => Number.isFinite(v.x) && Number.isFinite(v.y)));
  assert.ok(sim.vluchten.some(v => v.fase === 'wachtpunt'), 'vertrekkers halen de baan');
});

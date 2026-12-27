import test from 'node:test';
import assert from 'node:assert/strict';
import { vertaal, vindVlucht, woorden } from '../js/vertaler.js';
import { spel, baanVoluit, roepVoluit, windVoluit, freqVoluit } from '../js/tekst.js';

const V = [
  { id: 'KLM1234', maat: 'KLM', nr: '1234', roep: 'KLM' }, { id: 'KLM605', maat: 'KLM', nr: '605', roep: 'KLM' },
  { id: 'TRA5432', maat: 'TRA', nr: '5432', roep: 'Transavia' }, { id: 'BAW43K', maat: 'BAW', nr: '43K', roep: 'Speedbird' },
  { id: 'EZY7812', maat: 'EZY', nr: '7812', roep: 'Easy' }, { id: 'DAL47', maat: 'DAL', nr: '47', roep: 'Delta' }
];
const B = ['04', '22', '06', '24', '09', '27', '18C', '36C', '18L', '36R', '18R', '36L'];
const s = z => { const r = vertaal(z, V, B); return r.fout ? 'FOUT ' + r.fout : r.vlucht.id + ' ' + r.opdrachten.map(o => o.soort + (o.baan ? ':' + o.baan : '') + (o.naar ? ':' + o.naar : '')).join(' '); };

test('getypt en kort', () => {
  assert.equal(s('KLM1234 cto'), 'KLM1234 start');
  assert.equal(s('klm1234 luaw'), 'KLM1234 oplijnen');
  assert.equal(s('TRA5 ctl'), 'TRA5432 landen');
  assert.equal(s('KLM605 ga'), 'KLM605 doorstart');
});

test('volledige zinnen', () => {
  assert.equal(s('KLM one two three four, wind two three zero degrees eight knots, runway two four, cleared for take-off'), 'KLM1234 start:24');
  assert.equal(s('Transavia five four three two runway one eight right cleared to land'), 'TRA5432 landen:18R');
  assert.equal(s('Speedbird four three kilo, line up and wait runway three six left'), 'BAW43K oplijnen:36L');
  assert.equal(s('Easy seven eight one two cross runway one eight center'), 'EZY7812 kruisen:18C');
  assert.equal(s('KLM six zero five go around'), 'KLM605 doorstart');
  assert.equal(s('KLM six zero five continue approach'), 'KLM605 door');
  assert.equal(s('KLM 1234 hold position'), 'KLM1234 wacht');
  assert.equal(s('KLM 1234 contact departure one two one decimal two zero five'), 'KLM1234 over:departure');
  assert.equal(s('KLM one two three four cancel take-off clearance'), 'KLM1234 stop');
});

test('zoals een spraakherkenner het opschrijft', () => {
  assert.equal(s('K L M won too tree for cleared for takeoff runway to four'), 'KLM1234 start:24');
  assert.equal(s('kilo lima mike six oh five cleared to land runway 18 right'), 'KLM605 landen:18R');
  assert.equal(s('trans avia 5432 clear to land runway one eight right'), 'TRA5432 landen:18R');
  assert.equal(s('speed bird 43 kilo line up and wait'), 'BAW43K oplijnen');
  assert.equal(s('Easy 7812, lineup and wait runway 24.'), 'EZY7812 oplijnen:24');
  assert.equal(s('delta four seven cleared for take off'), 'DAL47 start');
  assert.equal(s('KLM twelve thirty four cleared for takeoff'), 'KLM1234 start');
  assert.equal(s('uh KLM 1234 line up and wait'), 'KLM1234 oplijnen');
});

test('"to" en "for" blijven woorden als er geen cijfer naast staat', () => {
  assert.equal(s('KLM 605 cleared to land'), 'KLM605 landen');
  assert.equal(s('KLM 1234 cleared for takeoff'), 'KLM1234 start');
});

test('meer opdrachten in één zin, in de volgorde waarin ze gezegd zijn', () => {
  assert.equal(s('KLM 1234 line up and wait runway 24, cleared for takeoff'), 'KLM1234 oplijnen:24 start:24');
});

test('niet verstaan voert niets uit', () => {
  assert.equal(s('good morning everybody'), 'FOUT roepnaam');
  assert.equal(s('Lufthansa four five six cleared to land'), 'FOUT roepnaam');
  assert.equal(s('KLM 1234 what a lovely day'), 'FOUT opdracht');
  assert.equal(s(''), 'FOUT roepnaam');
  assert.equal(s('KLM cleared to land'), 'FOUT roepnaam', 'twee KLM-vluchten: zonder nummer onduidelijk');
});

test('alleen het nummer verstaan is genoeg als het bij één vlucht hoort', () => {
  assert.equal(s('something 5432 cleared to land'), 'TRA5432 landen');
});

test('een cijfer ernaast is alleen goed bij een lang nummer', () => {
  assert.equal(vindVlucht(woorden('KLM 1235 cleared'), V)?.vlucht.id, 'KLM1234');
  assert.equal(vindVlucht(woorden('delta 48 cleared'), V), null);
});

test('teksten voor de radio', () => {
  assert.equal(spel('43K'), 'four three kilo');
  assert.equal(baanVoluit('18R'), 'one eight right');
  assert.equal(roepVoluit(V[3]), 'Speedbird four three kilo');
  assert.equal(windVoluit({ richting: 233, kt: 8 }), 'wind two three zero degrees eight knots');
  assert.equal(windVoluit({ richting: 0, kt: 2 }), 'wind calm');
  assert.equal(freqVoluit('121.205'), 'one two one decimal two zero five');
  assert.equal(freqVoluit('118.300', 'us'), 'one one eight point three');
});

test('ground: pushback, taxi, voorrang en kruisen', () => {
  const V = [{ id: 'KLM1234', maat: 'KLM', nr: '1234', roep: 'KLM' }, { id: 'EZY52', maat: 'EZY', nr: '52', roep: 'Easy' }], B = ['36L', '18C', '36C', '24'];
  const lees = z => vertaal(z, V, B).opdrachten?.map(o => [o.soort, o.baan ?? o.id ?? o.naar].filter(Boolean).join(' '));
  assert.deepEqual(lees('KLM one two three four push back approved'), ['push']);
  assert.deepEqual(lees('KLM1234 taxi to holding point runway three six left cross runway one eight center'), ['taxi 36L', 'kruisen 18C']);
  assert.deepEqual(lees('KLM1234 taxi to runway 24 hold short'), ['taxi 24']);
  assert.deepEqual(lees('KLM1234 give way to easy five two'), ['voorrang EZY52']);
  assert.deepEqual(lees('KLM1234 taxi to the gate'), ['binnen']); assert.deepEqual(lees('KLM1234 continue taxi'), ['verder']); assert.deepEqual(lees('KLM1234 contact tower'), ['over tower']);
});

test('taxi via: alleen namen die het veld kent', () => {
  const V = [{ id: 'BAW12', maat: 'BAW', nr: '12', roep: 'Speedbird' }], o = vertaal('Speedbird one two taxi to holding point runway two seven left via alfa bravo five cross runway two seven right', V, ['27L', '27R'], ['A', 'B', 'B5']).opdrachten;
  assert.deepEqual(o, [{ soort: 'taxi', baan: '27L', via: ['A', 'B5'] }, { soort: 'kruisen', baan: '27R' }]);
});

test('radar: koers, hoogte, snelheid en ILS in één zin', () => {
  const V = [{ id: 'KLM94X', maat: 'KLM', nr: '94X', roep: 'KLM' }], lees = z => vertaal(z, V, ['18R', '06']).opdrachten;
  assert.deepEqual(lees('KLM niner four x-ray turn left heading two four zero descend to three thousand feet reduce speed one eight zero knots'), [{ soort: 'koers', graden: 240, kant: 'left' }, { soort: 'hoogte', voet: 3000 }, { soort: 'snelheid', knopen: 180 }]);
  assert.deepEqual(lees('KLM94X heading 060 cleared ILS approach runway 18R'), [{ soort: 'koers', graden: 60 }, { soort: 'ils', baan: '18R' }]);
  assert.deepEqual(lees('KLM94X descend and maintain two thousand five hundred'), [{ soort: 'hoogte', voet: 2500 }]);
  assert.deepEqual(lees('KLM94X contact tower'), [{ soort: 'over', naar: 'tower' }]);
});

test('hold short of een baan of taxibaan, los en in de taxiklaring', () => {
  const N = ['A', 'B', 'B5', 'C'], h = z => { const r = vertaal(z, V, B, N); return r.fout ? 'FOUT ' + r.fout : r.opdrachten.map(o => [o.soort, o.baan, o.tb, o.via?.join('')].filter(Boolean).join(':')).join(' '); };
  assert.equal(h('KLM1234 hold short of runway 27'), 'kortvoor:27');
  assert.equal(h('KLM 1234 hold short runway two seven'), 'kortvoor:27');
  assert.equal(h('KLM1234, hold short of 18C'), 'kortvoor:18C');
  assert.equal(h('KLM one two three four hold short of taxiway bravo five'), 'kortvoor:B5');
  assert.equal(h('KLM1234 hold short of B'), 'kortvoor:B');
  assert.equal(h('KLM1234 taxi to holding point runway 24 via alfa bravo hold short of runway 18 center'), 'taxi:24:AB kortvoor:18C');
  assert.equal(h('KLM1234 taxi via alfa, hold short of runway 27'), 'taxi:A kortvoor:27');
  assert.equal(h('KLM1234 taxi to runway 24, cross runway 27'), 'taxi:24 kruisen:27');
  assert.equal(h('KLM1234 taxi to runway 24 hold short'), 'taxi:24');
  assert.equal(h('KLM1234 hold short'), 'wacht'); assert.equal(h('KLM1234 hold position'), 'wacht');
});

test('zelf een startbaan aanwijzen', () => {
  assert.equal(s('KLM1234 push and start approved, expect runway 36L'), 'KLM1234 push verwacht:36L');
  assert.equal(s('KLM one two three four push and start approved expect runway two four'), 'KLM1234 push verwacht:24');
  assert.equal(s('KLM1234 expect runway 18 left'), 'KLM1234 verwacht:18L');
  assert.equal(s('KLM1234 taxi to holding point runway 24'), 'KLM1234 taxi:24');
});

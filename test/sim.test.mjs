import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Veld, NM } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { schrijf, spreek } from '../js/tekst.js';
import { NIVEAU } from '../js/niveaus.js';
import { SLEUTELS, t as tekst, tm, zetTaal } from '../js/taal.js';
import { openBanen, leesMetar, kiesCombinatie, windOpBaan, maakMetar, atisLetter } from '../js/weer.js';

const data = JSON.parse(readFileSync(new URL('../data/eham.json', import.meta.url))), maatschappijen = JSON.parse(readFileSync(new URL('../data/maatschappijen.json', import.meta.url)));
const veld = new Veld(data);
function maak(metar = 'EHAM 271225Z 21010KT 9999 FEW035 08/05 Q1015 NOSIG', extra = {}) {
  const weer = leesMetar(metar), combinatie = kiesCombinatie(veld.combinaties, weer.wind, b => veld.kop(b).koers), radio = [];
  const sim = new Sim({ veld, maatschappijen, weer, combinatie, kans: reeks(7), positie: 'twr', onRadio: r => radio.push({ ...r, tekst: schrijf(r.tekst) }), ...extra });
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
  assert.ok(sim.opdracht(v, { soort: 'over', naar: 'departure' }).ok);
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
  assert.ok(loop(sim, 120, () => a.fase === 'doorstart')); assert.match(sim.regels.at(-1).tekst, /r_bezet/);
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
  const { sim } = maak(undefined, { perUurA: 40, perUurV: 40 }); sim.volgendVertrek = 0; for (const b in sim.volgendeAankomst) sim.volgendeAankomst[b] = 10;
  loop(sim, 1800); assert.ok(sim.vluchten.length > 5 && sim.vluchten.length < 80, `${sim.vluchten.length} vluchten`);
  assert.ok(sim.vluchten.every(v => Number.isFinite(v.x) && Number.isFinite(v.y)));
  assert.ok(sim.vluchten.some(v => v.fase === 'wachtpunt'), 'vertrekkers halen de baan');
});

test('beginner: zelf kruisen, geen strafpunten voor zog, en het advies volgen levert geen incidenten op', () => {
  const combinatie = { landing: ['06'], start: ['36L'] };
  const sim = new Sim({ veld, maatschappijen, weer: leesMetar('X 02008KT'), combinatie, perUurA: 12, perUurV: 12, regel: NIVEAU.beginner, kans: reeks(5) });
  let gevraagd = 0; sim.onRadio = r => { if (/crossing/.test(r.tekst)) gevraagd++; };
  loop(sim, 3600, () => { for (const v of sim.opFreq) { const a = sim.advies(v); assert.ok(!a || SLEUTELS.includes(a.tekst)); if (a?.o) sim.opdracht(v, { soort: a.o }); } });
  assert.equal(gevraagd, 0); assert.equal(sim.teller.incident, 0); assert.ok(sim.teller.vertrek >= 6 && sim.teller.landing >= 6, JSON.stringify(sim.teller));
  for (const r of sim.regels) assert.ok(SLEUTELS.includes(r.tekst), r.tekst);
});

test('geen vertrekkers of aankomers als die op nul staan', () => {
  const sim = new Sim({ veld, maatschappijen, weer: leesMetar('X 02008KT'), combinatie: veld.combinaties[0], perUurA: 0, perUurV: 10, kans: reeks(2) });
  loop(sim, 1200); assert.ok(sim.vluchten.length && sim.vluchten.every(v => v.soort === 'V'));
});

test('geavanceerd: na een foute readback geldt de klaring niet, na herhalen wel', () => {
  const { sim } = maak(undefined, { regel: { ...NIVEAU.expert, leesfout: 1 } }), v = sim.aankomst(sim.combinatie.landing[0], 8 * NM); loop(sim, 2);
  const r = sim.opdracht(v, { soort: 'landen' }); assert.ok(r.leesfout && !r.ok); assert.ok(!v.vrij.landen);
  assert.ok(sim.opdracht(v, { soort: 'landen' }).ok); assert.ok(v.vrij.landen); assert.equal(sim.regels.at(-1).tekst, 'r_hersteld');
});

test('het spel is altijd Engels, het menu kan Nederlands', () => { zetTaal('nl'); assert.equal(tm('beginnen'), 'Dienst beginnen'); assert.equal(tekst('beginnen'), 'Start shift'); zetTaal('en'); assert.equal(tekst('beginnen'), 'Start shift'); assert.equal(tekst('r_wachten', { id: 'KLM1' }), 'KLM1 has been waiting for you for a long time'); });

test('op het scherm staat KLM94X, alleen de stem spreekt het voluit uit', () => {
  const { sim } = maak(), v = Object.assign(sim.aankomst('18R', 8 * NM), { id: 'KLM94X', maat: 'KLM', nr: '94X', roep: 'KLM' }); loop(sim, 2);
  const { zin } = sim.opdracht(v, { soort: 'landen' });
  assert.equal(schrijf(zin), 'Cleared to land runway 18R, KLM94X');
  assert.equal(spreek(zin), 'Cleared to land runway one eight right, K L M niner four x-ray');
});

test('bewaren en hervatten geeft precies hetzelfde vervolg', () => {
  const begin = { veld, maatschappijen, weer: leesMetar('X 02008KT'), combinatie: veld.combinaties[0], perUurA: 30, perUurV: 0 };
  const a = new Sim({ ...begin, kans: reeks(11) }); for (let i = 0; i < 4; i++) a.vertrek(.3 + i * .15); loop(a, 700);
  const b = Sim.herstel(JSON.parse(JSON.stringify(a.bewaar())), { veld, maatschappijen, kans: reeks(12) }); a.kans = reeks(12);
  assert.equal(b.volgendVertrek, Infinity); loop(a, 300); loop(b, 300);
  assert.deepEqual(b.vluchten.map(v => [v.id, v.fase, Math.round(v.x), Math.round(v.y)]), a.vluchten.map(v => [v.id, v.fase, Math.round(v.x), Math.round(v.y)])); assert.equal(a.score, b.score);
});

test('aantal banen: nacht en daluren twee, piek drie', () => {
  const c = { landing: ['06', '36R'], start: ['36L', '36C'] }, n = (...a) => { const o = openBanen(c, ...a); return `${o.landing.length}+${o.start.length}`; };
  assert.equal(n(30, 30, 2), '1+1'); assert.equal(n(8, 8, 12), '1+1'); assert.equal(n(24, 14, 12), '2+1'); assert.equal(n(14, 24, 12), '1+2');
});

test('ground: van gate naar baan en overdracht, landing naar de gate', () => {
  const { sim, radio } = maak(undefined, { positie: 'gnd' }), v = sim.vertrek();
  assert.ok(loop(sim, 100, () => v.vraagt === 'push')); assert.match(radio.at(-1).tekst, /Ground, .* request push and start/); assert.deepEqual(sim.kan(v), ['push']);
  assert.ok(sim.opdracht(v, { soort: 'push' }).ok); assert.ok(loop(sim, 400, () => v.vraagt === 'taxi'), 'vraagt na de pushback om te taxiën');
  assert.match(schrijf(sim.opdracht(v, { soort: 'taxi', baan: v.baan }).zin), /^Taxi to holding point runway/); loop(sim, 30); assert.ok(v.snelheid > 0);
  assert.ok(sim.opdracht(v, { soort: 'wacht' }).ok); loop(sim, 10); assert.equal(v.snelheid, 0); assert.ok(sim.kan(v).includes('verder')); assert.ok(sim.opdracht(v, { soort: 'door' }).ok);
  assert.ok(loop(sim, 2400, () => v.fase === 'wachtpunt')); assert.deepEqual(sim.kan(v), ['over']); assert.ok(sim.opdracht(v, { soort: 'over', naar: 'tower' }).ok);
  assert.ok(loop(sim, 600, () => v.hoogte > 0), 'de toren laat hem starten');
  const a = sim.aankomst(sim.combinatie.landing[0], 6 * NM); assert.ok(loop(sim, 900, () => a.vraagt === 'gate'), 'landt zonder hulp en vraagt de gate');
  assert.ok(sim.opdracht(a, { soort: 'binnen' }).ok); assert.ok(loop(sim, 2400, () => !sim.vluchten.includes(a))); assert.equal(sim.score, 10); assert.equal(sim.teller.incident, 0);
});

test('ground en tower samen, voorrang en vooraf kruisen', () => {
  const { sim } = maak(undefined, { positie: 'beide' }), v = sim.vertrek(.3), q = sim.vertrek(.5);
  assert.ok(v.opFreq); const r = sim.opdracht(v, { soort: 'voorrang', id: q.id });
  if (Math.hypot(v.x - q.x, v.y - q.y) < 700) { assert.ok(r.ok); loop(sim, 5); assert.equal(v.snelheid, 0); }
  assert.ok(loop(sim, 1500, () => !v.voorrang), 'rijdt vanzelf verder');
  const s = Sim.herstel(JSON.parse(JSON.stringify(sim.bewaar())), { veld, maatschappijen }); assert.equal(s.positie, 'beide'); assert.ok(s.ground && s.tower);
});

test('ground: een uur druk verkeer loopt niet vast', () => {
  for (const zaad of [3, 11]) {
    const weer = leesMetar('EHAM 271225Z 21010KT 9999 FEW035 08/05 Q1015'), sim = new Sim({ veld, maatschappijen, weer, combinatie: { landing: ['18R'], start: ['24'] }, kans: reeks(zaad), positie: 'gnd', perUurA: 20, perUurV: 20 }), stil = new Map(); let max = 0;
    for (let i = 0; i < 7200 * 2; i++) {
      sim.stap(.5);
      if (i % 10 === 0) for (const v of sim.opFreq) { const k = sim.kan(v); if (v.vraagt) sim.opdracht(v, { soort: k[0] }); else if (v.fase === 'wachtpunt') sim.opdracht(v, { soort: 'over', naar: 'tower' }); }
      for (const v of sim.vluchten) if (['taxi', 'taxiin'].includes(v.fase) && !v.snelheid) { stil.set(v.id, (stil.get(v.id) ?? 0) + .5); max = Math.max(max, stil.get(v.id)); } else stil.delete(v.id);
    }
    assert.ok(max < 420, `langst stil: ${max} s`); assert.equal(sim.teller.incident, 0); assert.ok(sim.score > 100, `score ${sim.score}`);
  }
});

test('de speler draagt een vertrekker over aan departure', () => {
  const { sim } = maak(undefined, { positie: 'beide' }), v = sim.vertrek(.98); assert.ok(loop(sim, 900, () => v.fase === 'wachtpunt' || v.wachtOp != null)); if (v.wachtOp != null) { sim.opdracht(v, { soort: 'kruisen' }); loop(sim, 900, () => v.fase === 'wachtpunt'); }
  sim.opdracht(v, { soort: 'start' }); assert.ok(loop(sim, 300, () => v.fase === 'klim')); assert.deepEqual(sim.kan(v), ['over']); assert.equal(sim.naar(v), 'departure');
  assert.match(schrijf(sim.opdracht(v, { soort: 'over', naar: 'departure' }).zin), /^Departure 121.205/); assert.ok(!v.opFreq); assert.ok(sim.regels.some(r => r.soort === 'over'));
});

test('elke oefening staat klaar en is te halen', async () => {
  const { OEFENINGEN, zetKlaar } = await import('../js/oefenen.js'); const velden = {};
  for (const o of OEFENINGEN) for (const zaad of [1, 2, 3, 4, 5, 6]) {
    const V = velden[o.veld] ??= new Veld(JSON.parse(readFileSync(new URL(`../data/${o.veld}.json`, import.meta.url)))), sim = new Sim({ veld: V, maatschappijen, weer: leesMetar(o.metar), combinatie: o.banen, regel: { ...NIVEAU.beginner, zelfKruisen: false }, perUurA: 0, perUurV: 0, kans: reeks(zaad) });
    const v = zetKlaar(sim, o), st = { v }; assert.ok(sim.vluchten.includes(v) && v.opFreq, `${o.id}: vlucht op de frequentie`); assert.ok(!o.klaar(sim, v, st), `${o.id}: nog niet klaar`);
    const doe = { push: ['push'], taxi: ['taxi'], wacht: ['wacht', 'verder'], voorrang: ['voorrang'], kruisen: ['kruisen'], start: ['start'], oplijnen: ['oplijnen', 'start'], departure: ['over'], landen: ['landen'], doorstart: ['doorstart'], gate: ['binnen'] }[o.id]; if (!doe) continue;
    let af = false; for (const s of doe) { const r = sim.opdracht(v, { soort: s, naar: sim.naar(v) }); assert.ok(r.ok, `${o.id}/${zaad}: ${s} ${schrijf(r.zin)}`); af = loop(sim, s === 'oplijnen' ? 90 : s === 'wacht' ? 3 : 200, () => o.klaar(sim, v, st) || (assert.ok(!o.mis?.(sim, v), o.id + ' gaat mis'), false)); }
    assert.ok(af, `${o.id} is te halen`);
  }
});

test('radar: met de adviezen komt elke aankomst op het ILS', async () => {
  const { Nadering } = await import('../js/nadering.js');
  for (const id of ['eham', 'kjfk', 'eglc']) for (let poort = 0; poort < 6; poort++) {
    const V = new Veld(JSON.parse(readFileSync(new URL(`../data/${id}.json`, import.meta.url)))), sim = new Nadering({ veld: V, maatschappijen, weer: leesMetar('X 27010KT CAVOK 10/05 Q1015'), combinatie: V.combinaties[0], perUurA: 0, perUurV: 0, kans: reeks(poort + 3) }), v = sim.binnen(poort); let n = 0;
    assert.ok(loop(sim, 2700, () => { if (Math.round(sim.tijd * 2) % 10 === 0) { const a = sim.advies(v); if (a?.o) { const r = sim.opdracht(v, { soort: a.o, ...a }); assert.ok(r.ok, schrijf(r.zin)); n++; } } return !sim.vluchten.includes(v); }), `${id} poort ${poort}: ${v.fase} ils ${v.ils} ${Math.round(v.hoogte)}`);
    assert.equal(sim.teller.landing, 1, `${id} poort ${poort} geland`); assert.equal(sim.score, 20); assert.ok(n < 25, `${n} opdrachten`);
  }
});

test('een maatschappij vliegt alleen met de toestellen die ze op dat veld inzet', () => {
  const ehbk = new Veld(JSON.parse(readFileSync(new URL('../data/ehbk.json', import.meta.url)))), mag = new Map(ehbk.verkeer.filter(q => q[2]).map(q => [q[0], q[2]]));
  const { sim } = maak(undefined); sim.veld = ehbk; let n = 0;
  for (let i = 0; i < 800; i++) { const v = sim.nieuw('A'); if (mag.has(v.maat)) { n++; assert.ok(mag.get(v.maat).includes(v.type), v.maat + ' ' + v.type); if (v.type === 'B77L') assert.equal(v.zog, 'H'); } }
  assert.ok(n > 20);
});

test('tweede toestel op de nadering: continue approach, number two, en daarna de landing', async () => {
  const { keuzes } = await import('../js/balk.js'), { vertaal } = await import('../js/vertaler.js');
  const { sim, radio } = maak(undefined, { regel: NIVEAU.beginner }); const b = sim.combinatie.landing[0];
  sim.aankomst(b, 4 * NM); sim.aankomst(b, 7 * NM); const [een, twee] = sim.vluchten.slice(-2); een.opFreq = twee.opFreq = true;
  assert.equal(sim.advies(een).o, 'landen'); assert.equal(sim.advies(twee).o, 'door'); assert.equal(sim.advies(twee).tekst, 't_landna');
  assert.deepEqual(keuzes(twee, sim).map(q => [q.k, q.goed]), [['landen', false], ['door', true], ['doorstart', false]]);
  assert.ok(!keuzes(een, sim).some(q => q.k === 'door'));
  const w = vertaal(`${twee.id} continue approach number two`, sim.opFreq, veld.baannamen); assert.equal(w.vlucht, twee); assert.deepEqual(w.opdrachten.map(o => o.soort), ['door']);
  const r = sim.opdracht(twee, { soort: 'door' }); assert.ok(r.ok); assert.match(schrijf(r.zin), /^Continue approach, number (two|2), /); assert.equal(sim.advies(twee).o, null); assert.equal(twee.vrij.landen, undefined);
  sim.opdracht(een, { soort: 'landen' }); assert.ok(loop(sim, 400, () => sim.advies(twee)?.o === 'landen')); assert.ok(sim.opdracht(twee, { soort: 'landen' }).ok); assert.ok(loop(sim, 200, () => twee.fase === 'taxiin' || twee.fase === 'afrit')); assert.equal(sim.teller.doorstart + sim.teller.incident, 0); void radio;
});

test('hold short of: stopt voor de baan tot "cross", en voor een taxibaan tot "continue taxi"', async () => {
  const { keuzes: knoppen } = await import('../js/balk.js');
  const egll = new Veld(JSON.parse(readFileSync(new URL('../data/egll.json', import.meta.url)))), combinatie = { landing: ['27R'], start: ['27L'] };
  const nieuw = () => { const radio = [], sim = new Sim({ veld: egll, maatschappijen, weer: leesMetar('EGLL 271220Z 27010KT 9999 FEW035 08/05 Q1015'), combinatie, regel: NIVEAU.geoefend, kans: reeks(5), positie: 'beide', onRadio: r => radio.push(schrijf(r.tekst)) }); sim.volgendVertrek = 1e9; for (const b in sim.volgendeAankomst) sim.volgendeAankomst[b] = 1e9; return { sim, radio }; };
  let gedaan = 0, tax = 0;
  for (let i = 0; i < 12 && (!gedaan || !tax); i++) {
    const { sim, radio } = nieuw(); let v; for (let n = 0; n <= i; n++) v = sim.vertrek(); if (!v) continue; sim.vluchten = [v]; v.klaarOm = 0;
    loop(sim, 60, () => v.vraagt); if (v.vraagt === 'push') { sim.opdracht(v, { soort: 'push' }); loop(sim, 400, () => v.vraagt === 'taxi'); } sim.opdracht(v, { soort: 'taxi' });
    // taxibaan die pas verderop komt
    const namen = sim.via(v), tb = namen[namen.length - 1];
    if (namen.length > 1 && !tax) {
      const r = sim.opdracht(v, { soort: 'kortvoor', tb }); assert.ok(r.ok, r.zin); assert.match(schrijf(r.zin), new RegExp(`^Hold short of taxiway ${tb}, `));
      if (loop(sim, 1500, () => v.houd || v.wachtOp != null) && v.houd) { assert.equal(v.snelheid, 0); assert.ok(radio.at(-1).includes(`holding short of taxiway ${tb}`)); loop(sim, 60); assert.ok(v.houd); assert.ok(sim.kan(v).includes('verder')); sim.opdracht(v, { soort: 'verder' }); const x = v.x, y = v.y; loop(sim, 30); assert.ok(Math.hypot(v.x - x, v.y - y) > 20); tax++; }
    }
    // baan: ook als de kruising al vrijgegeven was
    const b = sim.kruistNog(v); if (b < 0) continue; const naam = egll.banen[b].a;
    const knop = knoppen(v, sim).find(q => q.k === 'kortvoor'); assert.equal(knop.naam, 'Hold short ' + egll.baanNaam(b)); assert.match(knop.zin, /^hold short of runway/);
    assert.ok(sim.opdracht(v, { soort: 'kruisen', baan: naam }).ok); const r = sim.opdracht(v, { soort: 'kortvoor', baan: naam }); assert.ok(r.ok, r.zin); assert.equal(sim.kruistNog(v), -1);
    assert.ok(loop(sim, 2500, () => v.wachtOp === b)); assert.ok(sim.opdracht(v, { soort: 'kruisen' }).ok); assert.equal(v.vastVoor, null); assert.ok(loop(sim, 400, () => v.opBaan === b)); gedaan++;
    assert.equal(sim.opdracht(v, { soort: 'kortvoor', tb: 'ZZ' }).ok, false);
  }
  assert.ok(gedaan, 'geen kruising gevonden'); assert.ok(tax, 'geen taxibaan gevonden');
});

test('de speler wijst zelf een startbaan aan', async () => {
  const { keuzes } = await import('../js/balk.js'), egll = new Veld(JSON.parse(readFileSync(new URL('../data/egll.json', import.meta.url))));
  const sim = new Sim({ veld: egll, maatschappijen, weer: leesMetar('EGLL 271220Z 27015KT 9999 FEW035 08/05 Q1015'), combinatie: { landing: ['27L'], start: ['27L'] }, regel: NIVEAU.geoefend, kans: reeks(5), positie: 'beide', onRadio() {} }); sim.volgendVertrek = 1e9; for (const b in sim.volgendeAankomst) sim.volgendeAankomst[b] = 1e9;
  const v = sim.vertrek(); v.klaarOm = 0; loop(sim, 60, () => v.vraagt); assert.equal(v.baan, '27L');
  assert.ok(keuzes(v, sim).some(q => q.k === 'verwacht' && q.naam === 'Expect 27R')); assert.ok(!keuzes(v, sim).some(q => q.baan === '09L'));
  assert.match(schrijf(sim.opdracht(v, { soort: 'verwacht', baan: '09L' }).zin), /^Negative, too much tailwind on runway 09L/); assert.equal(v.baan, '27L');
  if (v.vraagt === 'push') assert.ok(sim.opdracht(v, { soort: 'push' }).ok);
  const r = sim.opdracht(v, { soort: 'verwacht', baan: '27R' }); assert.ok(r.ok, r.zin); assert.match(schrijf(r.zin), /^Expecting runway 27R/);
  assert.ok(loop(sim, 400, () => v.vraagt === 'taxi')); assert.ok(sim.opdracht(v, { soort: 'taxi', baan: '27R' }).ok);
  assert.ok(loop(sim, 3000, () => { if (v.wachtOp != null) sim.opdracht(v, { soort: 'kruisen' }); return v.fase === 'wachtpunt'; })); assert.equal(v.baan, '27R');
  const p = egll.punten[egll.oprit('27R').n]; assert.ok(Math.hypot(v.x - p[0], v.y - p[1]) < 5);
  assert.ok(sim.opdracht(v, { soort: 'start' }).ok); assert.ok(loop(sim, 400, () => v.fase === 'klim')); assert.ok(Math.abs(((v.koers - egll.kop('27R').koers + 540) % 360) - 180) < 5);
  // Pas tijdens het taxiën een andere baan
  const w = sim.vertrek(); w.klaarOm = 0; loop(sim, 60, () => w.vraagt); if (w.vraagt === 'push') { sim.opdracht(w, { soort: 'push' }); loop(sim, 400, () => w.vraagt === 'taxi'); } sim.opdracht(w, { soort: 'taxi' }); loop(sim, 40);
  assert.ok(sim.opdracht(w, { soort: 'verwacht', baan: '27R' }).ok); assert.ok(loop(sim, 3000, () => { if (w.wachtOp != null) sim.opdracht(w, { soort: 'kruisen' }); return w.fase === 'wachtpunt'; })); assert.equal(w.oprit, egll.oprit('27R'));
  const terug = Sim.herstel(JSON.parse(JSON.stringify(sim.bewaar())), { veld: egll, maatschappijen, onRadio() {} }); assert.ok(terug.actief.has(egll.kop('27R').baan));
});

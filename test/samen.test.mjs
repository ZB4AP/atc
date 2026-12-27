import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Veld } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { Samen } from '../js/samen.js';
import { leesMetar } from '../js/weer.js';
import { schrijf } from '../js/tekst.js';
const lees = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), veld = new Veld(lees('ehbk.json')), maatschappijen = lees('maatschappijen.json');
test('samen: vertrek gaat van ground naar tower, aankomst van tower naar ground', async () => {
  const radio = [], sim = new Sim({ samen: true, ik: null, positie: 'beide', veld, maatschappijen, weer: leesMetar('X 21006KT CAVOK 10/05 Q1015'), combinatie: { landing: ['21'], start: ['21'] }, perUurA: 0, perUurV: 0, kans: reeks(4), onRadio: r => radio.push([r.vlucht.bij, schrijf(r.tekst)]) });
  const loop = tot => { for (let i = 0; i < 8000; i++) { if (tot()) return true; sim.stap(.5); } return false; }, als = (ik, v, o) => { sim.ik = ik; const r = sim.opdracht(v, o); sim.ik = null; return r; };
  const v = sim.vertrek(); assert.ok(loop(() => v.vraagt === 'push')); assert.equal(als('twr', v, { soort: 'push' }).ok, false, 'tower kan geen push geven'); assert.ok(als('gnd', v, { soort: 'push' }).ok);
  assert.ok(loop(() => v.vraagt === 'taxi')); assert.ok(als('gnd', v, { soort: 'taxi' }).ok); assert.ok(loop(() => v.fase === 'wachtpunt' || v.wachtOp != null)); while (v.wachtOp != null) { als('gnd', v, { soort: 'kruisen' }); loop(() => v.fase === 'wachtpunt'); }
  assert.equal(als('twr', v, { soort: 'start' }).ok, false); assert.ok(als('gnd', v, { soort: 'over', naar: 'tower' }).ok); assert.equal(v.bij, 'twr'); assert.ok(loop(() => /Tower.*ready for departure/.test(radio.at(-1)[1])));
  assert.ok(als('twr', v, { soort: 'start' }).ok); assert.ok(loop(() => v.hoogte > 1000)); assert.ok(als('twr', v, { soort: 'over', naar: 'departure' }).ok);
  const a = sim.aankomst('21', 8 * 1852); loop(() => a.geroepen); assert.ok(als('twr', a, { soort: 'landen' }).ok); assert.ok(loop(() => a.vraagt === 'gate')); assert.equal(als('gnd', a, { soort: 'binnen' }).ok, false);
  sim.ik = 'twr'; assert.deepEqual(sim.kan(a), ['over']); assert.equal(sim.naar(a), 'ground'); sim.ik = null; assert.ok(als('twr', a, { soort: 'over', naar: 'ground' }).ok); assert.ok(loop(() => /Ground.*request taxi to gate/.test(radio.at(-1)[1]))); assert.ok(als('gnd', a, { soort: 'binnen' }).ok);
  // De gast neemt de stand over en maakt zelf geen verkeer
  const gast = Sim.herstel(JSON.parse(JSON.stringify(sim.bewaar())), { veld, maatschappijen }), s = new Samen({ api: null, code: 'X', rol: 'gnd', sim: () => gast, opMaat() {}, opBericht() {} }); gast.ik = 'gnd'; s.neem(JSON.parse(JSON.stringify(sim.bewaar())));
  assert.equal(gast.vluchten.length, sim.vluchten.length); assert.ok(gast.samen); for (let i = 0; i < 2000; i++) gast.stap(.5); assert.ok(gast.vluchten.length <= sim.vluchten.length);
});

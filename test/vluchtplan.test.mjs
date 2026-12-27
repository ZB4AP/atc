import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Veld } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { vluchtplan, afstand, typeNaam } from '../js/vluchtplan.js';
import { leesMetar } from '../js/weer.js';
const j = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), mij = j('maatschappijen.json'), bron = j('bestemmingen.json');

test('elk toestel heeft een naam', () => { for (const m of Object.values(mij)) for (const [t] of m.vloot) assert.notEqual(typeNaam(t), t, t); });
test('afstand Schiphol - Heathrow', () => { const a = afstand([52.31, 4.76], [51.47, -.46]); assert.ok(Math.abs(a.km - 370) < 10); assert.ok(a.koers > 240 && a.koers < 270); });
test('elke vlucht op elk veld heeft een kloppend vliegplan', () => {
  for (const f of readdirSync(new URL('../data/', import.meta.url)).filter(f => /^[a-z]{4}\.json$/.test(f))) {
    const veld = new Veld(j(f)), sim = new Sim({ veld, maatschappijen: mij, weer: leesMetar('EHAM 271225Z 21010KT 9999 FEW035 08/05 Q1015'), combinatie: veld.combinaties[0], kans: reeks(3), positie: 'beide', onRadio() {} });
    for (let i = 0; i < 400; i++) {
      const v = sim.nieuw(i % 2 ? 'A' : 'V'), p = vluchtplan(v, veld, mij, bron), w = `${veld.icao} ${v.id} ${v.type}`;
      assert.ok(p.van && p.naar, w); assert.notEqual(p.van.icao, p.naar.icao, w); assert.equal((i % 2 ? p.naar : p.van).icao, veld.icao);
      assert.match(p.squawk, /^[0-7]{4}$/); assert.ok(!/^(7[567]00|1200|2000|7000)$/.test(p.squawk)); assert.ok(p.fl >= 60 && p.fl <= 410 && p.fl % 10 === 0, w + p.fl); assert.ok(p.min > 0 && p.min < 1100, w + p.min);
      assert.deepEqual(vluchtplan(v, veld, mij, bron), p, 'steeds hetzelfde');
    }
  }
});

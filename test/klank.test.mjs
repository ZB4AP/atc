import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Stukjes, versta, letterlijk, kenmerken } from '../js/klank.js';
import { spreektaal } from '../js/spreektaal.js';
import { naar16k } from '../js/opname.js';
import { vertaal } from '../js/vertaler.js';
import { Veld } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { atcZin, roep, spreek } from '../js/tekst.js';
import { NIVEAU } from '../js/niveaus.js';
import { leesMetar } from '../js/weer.js';
const j = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), S = new Stukjes(readFileSync(new URL('../spraak/stukjes.txt', import.meta.url), 'utf8')), C = S.naam.length;
/** Doet alsof het model deze woorden hoorde. */
function gehoord(zin) {
  const l = []; for (const w of zin.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, ' ').split(/ +/).filter(Boolean)) { let s = '▁' + w; while (s) { let n = S.maat; while (n && !S.nr.has(s.slice(0, n))) n--; if (!n) break; l.push(S.nr.get(s.slice(0, n)), S.stil); s = s.slice(n); } }
  const k = new Float32Array(l.length * C).fill(-9); l.forEach((t, f) => { k[f * C + t] = -.05; }); return [k, l.length, C];
}
test('elke opdracht aan elke vlucht wordt verstaan zoals hij gezegd is', () => {
  for (const f of ['eham', 'egll', 'ehbk', 'kjfk']) {
    const veld = new Veld(j(f + '.json')), c = veld.combinaties[0], sim = new Sim({ veld, maatschappijen: j('maatschappijen.json'), weer: leesMetar('EHAM 271225Z 21010KT 9999 FEW035 08/05 Q1015'), combinatie: c, regel: NIVEAU.prof, kans: reeks(4), positie: 'beide', onRadio() {} });
    for (let i = 0; i < 4; i++) { const a = sim.aankomst(c.landing[0], 9000 + i * 6000), v = sim.vertrek(); a.opFreq = true; if (v) { v.opFreq = true; v.vraagt = i % 2 ? 'push' : 'taxi'; v.fase = i % 2 ? 'gate' : 'push'; } }
    for (const v of sim.opFreq) for (const o of v.soort === 'A' ? [{ soort: 'landen' }, { soort: 'door' }, { soort: 'doorstart' }] : [{ soort: v.vraagt }, { soort: 'verwacht', baan: c.start[0] }, { soort: 'kortvoor', baan: c.landing[0] }, { soort: 'kruisen', baan: c.landing[0] }, { soort: 'wacht' }]) {
      const zin = spreek(roep(v) + ', ' + atcZin(o, v, sim)), r = versta(spreektaal, sim, null, S, ...gehoord(zin)); assert.ok(r, zin); const w = vertaal(r.tekst, sim.opFreq, veld.baannamen, veld.namen);
      assert.equal(w.vlucht, v, `${zin} > ${r.tekst}`); assert.equal(w.opdrachten?.[0].soort, o.soort, `${zin} > ${r.tekst}`); if (o.baan) assert.equal(w.opdrachten[0].baan, o.baan, `${zin} > ${r.tekst}`); assert.ok(r.zeker > .5, `${zin} ${r.zeker}`);
    }
    assert.ok((versta(spreektaal, sim, sim.opFreq[0].id, S, ...gehoord('can you hand me the keys from the kitchen table'))?.zeker ?? 0) < .36, 'gewoon gepraat is geen opdracht');
  }
});
test('letterlijk en geluid', () => {
  assert.equal(letterlijk(S, ...gehoord('hello tower')), 'hello tower');
  const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * 440 * i / 48000)), y = naar16k(x, 48000); assert.equal(y.length, 16000); assert.ok(Math.abs(y[8000 + 9] - Math.sin(2 * Math.PI * 440 * 8009 / 16000)) < .02);
  const hoog = naar16k(Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * 12000 * i / 48000)), 48000); assert.ok(Math.max(...hoog.slice(100, 15000)) < .05, 'boven 8 kHz weg');
  const k = kenmerken(y); assert.equal(k.frames, 101); assert.ok(k.data.every(Number.isFinite));
});

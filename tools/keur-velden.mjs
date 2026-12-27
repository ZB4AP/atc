/* Keurt elk veld: is elke gate en elke baan bereikbaar, en loopt een drukke dienst zonder vastlopers? Gebruik: node tools/keur-velden.mjs [icao…] */
import { readFileSync, readdirSync } from 'node:fs';
import { Veld } from '../js/veld.js';
import { Sim, reeks } from '../js/sim.js';
import { leesMetar } from '../js/weer.js';
const map = new URL('../data/', import.meta.url), lees = f => JSON.parse(readFileSync(new URL(f, map))), mij = lees('maatschappijen.json');
const velden = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(map).filter(f => /^[a-z]{4}\.json$/.test(f)).map(f => f.slice(0, 4));
for (const id of velden) {
  const veld = new Veld(lees(id + '.json')), mis = new Set(); let geen = 0;
  for (const c of veld.combinaties) {
    for (const b of c.start) { if (!veld.kop(b) || !veld.oprit(b)) { mis.add('geen oprit ' + b); continue; } for (const g of veld.gates) if (!veld.route(g.n, veld.oprit(b).n)) { geen++; mis.add(`${g.naam}→${b}`); } }
    for (const b of c.landing) { const a = veld.kop(b) ? veld.afritten(b) : []; if (!a.length) mis.add('geen afrit ' + b); else for (const g of veld.gates) if (!veld.route(a.at(-1).n, g.n)) mis.add(`${b}→${g.naam}`); }
  }
  console.log(`${veld.icao}: ${veld.gates.length} gates, ${mis.size} onbereikbaar ${[...mis].slice(0, 8).join(' ')}`);
  for (const c of veld.combinaties) {
    const sim = new Sim({ veld, maatschappijen: mij, weer: leesMetar('XXXX 271225Z 00000KT CAVOK 10/05 Q1015'), combinatie: c, kans: reeks(5), positie: 'beide', perUurA: 14, perUurV: 14 }), stil = new Map(); let max = 0, wie = '', fout = 0;
    for (let i = 0; i < 10800; i++) {
      sim.stap(.5);
      if (i % 8 === 0) for (const v of sim.opFreq) {
        const k = sim.kan(v)[0], a = sim.advies(v); if (v.fase === 'nadering' && a?.o === 'landen' || ['push', 'taxi', 'binnen', 'kruisen', 'over'].includes(k) && (k !== 'kruisen' || a) || a?.o === 'start') { const r = sim.opdracht(v, { soort: a?.o ?? k, naar: sim.naar(v) }); if (!r.ok) fout++; }
      }
      for (const v of sim.vluchten) if (v.x !== v.x) throw new Error('NaN ' + v.id + v.fase); else if (['taxi', 'taxiin', 'afrit', 'push'].includes(v.fase) && !v.snelheid && v.wachtOp == null && !v.vraagt) { const n = (stil.get(v.id) ?? 0) + .5; stil.set(v.id, n); if (n > max) { max = n; wie = `${v.id} ${v.fase}`; } } else stil.delete(v.id);
    }
    console.log(`   landen ${c.landing.join('+').padEnd(8)} starten ${c.start.join('+').padEnd(8)} ${sim.teller.vertrek} weg, ${sim.teller.landing} geland, ${sim.teller.doorstart} doorstart, ${sim.teller.incident} incident, langst stil ${max}s ${wie}${fout ? ` geweigerd ${fout}` : ''}`);
  }
}

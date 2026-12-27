/* Samen spelen: de gastheer draait het spel, de gast kijkt en praat mee. Elke seconde gaat de stand over de server, met de berichten over en weer.
 * Kent geen scherm; api wordt meegegeven, zodat een test er een namaakserver voor kan zetten. */
import { Sim } from './sim.js';

export class Samen {
  /** o: { api, code, gastheer (waar of niet), rol ('gnd' of 'twr'), sim (functie die het spel geeft), opBericht, opMaat({ naam, weg }), opStand(extra) } */
  constructor(o) { Object.assign(this, { uit: [], laatste: 0, nr: 0, maat: null, weg: true, mis: 0, klaar: false }, o); this.ander = this.rol === 'gnd' ? 'twr' : 'gnd'; }
  stuur(b) { this.uit.push(b); }
  /** Eén keer heen en terug. extra: wat er naast het spel mee moet, zoals of het stilstaat. */
  async tik(extra = {}) {
    const berichten = this.uit.splice(0, 40);
    let r;
    try {
      r = this.gastheer ? await this.api('kamer_host', { code: this.code, laatste: this.laatste, berichten, stand: JSON.stringify({ ...this.sim().bewaar(), regels: [], ...extra }) }) : await this.api('kamer_gast', { code: this.code, laatste: this.laatste, nr: this.nr, berichten });
      this.mis = 0;
    } catch (f) { this.uit.unshift(...berichten); if (++this.mis > 4 || f.code === 'kamer') this.#maat(this.maat, true); if (f.code === 'kamer') this.klaar = true; return false; }
    for (const { nr, b } of r.berichten) if (nr > this.laatste) { this.laatste = nr; this.opBericht(b); }
    if (r.stand) { this.nr = r.nr; this.neem(JSON.parse(r.stand)); }
    this.#maat(r.ander, r.stil == null || r.stil > 12000);
    return true;
  }
  #maat(naam, weg) { if (naam !== this.maat || weg !== this.weg) { this.maat = naam; this.weg = weg; this.opMaat({ naam, weg }); } }
  /** De gast neemt de stand over in zijn eigen spel, dat tot de volgende stand zelf doorrekent maar geen nieuw verkeer maakt. */
  neem(s) {
    const sim = this.sim(), v = Sim.herstel(s, { veld: sim.veld, maatschappijen: sim.maatschappijen });
    Object.assign(sim, { tijd: v.tijd, score: v.score, teller: v.teller, laatsteStart: v.laatsteStart, vluchten: v.vluchten, terug: [], volgendVertrek: Infinity, volgendeAankomst: {} }); this.opStand?.(s);
  }
}

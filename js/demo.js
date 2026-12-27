/* De film in de handleiding: het echte spel speelt een vlucht voor, met per stap wat je zegt en wat de piloot antwoordt. */
import { NM } from './veld.js';
import { Sim, reeks } from './sim.js';
import { Grondradar } from './grondradar.js';
import { atcZin, schrijf } from './tekst.js';
import { leesMetar } from './weer.js';

const METAR = 'EHBK 271225Z 21006KT CAVOK 12/06 Q1018', BANEN = { landing: ['21'], start: ['21'] };
/** Per film de stappen: wanneer is het zover, en welke opdracht hoort erbij. */
const FILM = {
  vertrek: [['push', v => v.vraagt === 'push'], ['taxi', v => v.vraagt === 'taxi'], ['start', v => v.fase === 'wachtpunt'], ['over', v => v.fase === 'klim' && v.hoogte > 1500]],
  aankomst: [['landen', v => v.fase === 'nadering' && v.opFreq], ['binnen', v => v.vraagt === 'gate']]
};

export class Demo {
  /** opStap(nr, { zegt, antwoord, vraag }) bij elke stap; nr is de lengte van de film als hij klaar is. */
  constructor(canvas, veld, maatschappijen, opStap) { Object.assign(this, { canvas, veld, maatschappijen, opStap, loopt: false }); this.radar = new Grondradar(canvas, veld, { vast: true, soort: 'grond' }); Object.assign(this.radar, BANEN, { kader: this.radar.kader }); this.zet('vertrek'); }
  zet(film) {
    this.film = film; this.stap = -1; this.wacht = 0; this.fase = 'loop'; const laatste = { t: '' };
    this.sim = new Sim({ veld: this.veld, maatschappijen: this.maatschappijen, weer: leesMetar(METAR), combinatie: BANEN, perUurA: 0, perUurV: 0, kans: reeks(film === 'vertrek' ? 8 : 4), begin: new Date(Date.UTC(2026, 0, 1, 11)), onRadio: r => { laatste.t = schrijf(r.tekst); } });
    this.laatste = laatste; if (film === 'vertrek') { this.v = this.sim.vertrek(); this.v.klaarOm = 1; } else this.v = this.sim.aankomst('21', 9.3 * NM);
    this.radar.stand = 'eigen'; this.radar.label.clear(); this.s = null; this.opStap(-1, {}); this.teken(0);
  }
  /** Volgt het toestel: dichtbij op de grond, ruimer in de lucht. */
  #camera(dt) {
    const { v, radar } = this, h = radar.h || 400, b = radar.b || 700, k = this.veld.kop('21'); let x, y, s;
    if (v.hoogte > 0) { const m = [k.drempel[0] + k.dx * k.lengte / 2, k.drempel[1] + k.dy * k.lengte / 2], w = Math.abs(v.x - m[0]) + 3200, z = Math.abs(v.y - m[1]) + 3200; x = (v.x + m[0]) / 2; y = (v.y + m[1]) / 2; s = Math.min(b / w, h / z) * .8; }
    else { x = v.x; y = v.y; s = Math.min(b / 2600, h / 1500); }
    if (!this.s || !dt) { this.s = s; radar.cx = x; radar.cy = y; } else { const f = 1 - Math.exp(-dt * 2); this.s += (s - this.s) * f; radar.cx += (x - radar.cx) * f; radar.cy += (y - radar.cy) * f; }
    radar.s = this.s;
  }
  teken(dt) { this.radar.gekozen = this.v.id; this.radar.stand = null; this.#camera(dt); this.radar.teken(this.sim.vluchten, new Set(this.sim.vluchten.map(q => q.opBaan).filter(q => q != null))); }
  /** dt in echte seconden. */
  tik(dt) {
    const f = FILM[this.film], { sim, v } = this; if (!this.loopt) return this.teken(dt);
    if (this.fase === 'vraag') { if ((this.wacht -= dt) <= 0) { const [soort] = f[this.stap], o = { soort, naar: sim.naar(v) }, zegt = `${v.id}, ${schrijf(atcZin(o, v, sim))}`, r = sim.opdracht(v, o); v.roept = false; this.fase = 'antwoord'; this.wacht = 4; this.zin = { ...this.zin, zegt, antwoord: schrijf(r.zin) }; this.opStap(this.stap, this.zin); } }
    else if (this.fase === 'antwoord') { sim.stap(Math.min(.25, dt)); if ((this.wacht -= dt) <= 0) this.fase = 'loop'; }
    else if (this.fase === 'loop') {
      const snel = v.vraagt ? 1 : v.fase === 'taxi' || v.fase === 'taxiin' ? 26 : v.fase === 'push' ? 20 : 12; for (let t = dt * snel; t > 0; t -= .25) { sim.stap(Math.min(.25, t)); if (f[this.stap + 1]?.[1](v)) { this.stap++; this.fase = 'vraag'; this.wacht = 3; v.roept = true; this.zin = { vraag: this.laatste.t }; this.laatste.t = ''; this.opStap(this.stap, this.zin); break; } }
      if (this.stap === f.length - 1 && this.fase === 'loop') { this.eind = (this.eind ?? 0) + dt; if (this.eind > 5 || !sim.vluchten.includes(v)) { this.eind = 0; this.fase = 'klaar'; this.loopt = false; this.opStap(f.length, {}); } }
    }
    this.teken(dt);
  }
}

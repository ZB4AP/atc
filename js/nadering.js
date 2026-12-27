/* De positie Radar (approach): aankomsten van 35 mijl ver naar het ILS leiden met koers, hoogte en snelheid. Kent geen scherm en draait ook in Node.
 * Heeft dezelfde ingangen als Sim, zodat het scherm geen verschil hoeft te maken. */
import { NM } from './veld.js';
import { Sim } from './sim.js';
import { roep, baanTekst, atcZin, pilootZin } from './tekst.js';

const KT = 0.5144, GLIJ = 318, IN = 36 * NM;
const hoek = h => ((h + 540) % 360) - 180, rond = h => (Math.round(h / 5) * 5 + 360) % 360 || 360;

export class Nadering extends Sim {
  constructor(o) { super({ ...o, positie: 'app' }); this.ground = false; this.tower = false; this.volgendVertrek = Infinity; this.volgende = 0; this.teDicht = new Map(); this.poort = Math.floor(this.kans() * 6); }
  static herstel(s, rest) { const v = q => ({ ...q, kruisVrij: new Set() }), z = new Nadering({ ...rest, combinatie: s.combinatie, weer: s.weer, perUurA: s.perUurA, perUurV: s.perUurV, regel: s.regel, geparkeerd: s.geparkeerd, begin: new Date(s.begin) }); Object.assign(z, { tijd: s.tijd, score: s.score, regels: s.regels, teller: s.teller, vluchten: s.vluchten.map(v), volgende: s.volgende ?? s.tijd }); return z; }
  bewaar() { return { ...super.bewaar(), volgende: this.volgende }; }
  naar() { return 'tower'; }
  buur() { return null; }
  via() { return []; }

  /** Afstand langs (positief is voor de drempel) en naast de verlengde baanas, in meters. */
  as(v) { const k = this.veld.kop(v.baan), x = v.x - k.drempel[0], y = v.y - k.drempel[1]; return { k, langs: -(x * k.dx + y * k.dy), naast: x * k.dy - y * k.dx }; }
  /** Nieuwe aankomst aan de rand van het gebied, uit steeds een andere hoek. */
  binnen(poort = this.poort++) {
    const v = this.nieuw('A'), l = this.combinatie.landing; v.baan = l[Math.floor(this.kans() * l.length)]; const k = this.veld.kop(v.baan);
    const r = (k.koers + 180 + [-80, 35, 120, -30, 75, -125][poort % 6] + this.kans() * 16) * Math.PI / 180, h = 7000 + Math.floor(this.kans() * 3) * 1000;
    Object.assign(v, { x: Math.sin(r) * IN, y: Math.cos(r) * IN, hoogte: h, doelH: h, snelheid: 250 * KT, doelV: 250, koers: rond(r * 180 / Math.PI + 180 + this.kans() * 20 - 10), fase: 'radar', opFreq: true, sinds: this.tijd, d: IN }); v.doelK = v.koers; v.gate = null;
    this.vluchten.push(v); this.zeg(v, `${this.veld.roep} Approach, ${roep(v)}, ${v.type}, altitude ${v.hoogte} feet, heading ${String(v.koers).padStart(3, '0')}`); return v;
  }

  kan(v) { if (!v?.opFreq) return []; return v.ils === 'vast' ? ['snelheid', 'over', 'doorstart'] : ['koers', 'hoogte', 'snelheid', 'ils']; }

  opdracht(v, o) {
    const ik = roep(v); if (o.soort === 'landen') o = { ...o, soort: 'ils' };
    if (!this.kan(v).includes(o.soort)) return { ok: false, zin: `Unable, ${ik}` };
    if (o.baan && !this.veld.kop(o.baan)) return { ok: false, zin: `Say again the runway, ${ik}` };
    const nee = z => ({ ok: false, zin: `Unable, ${z}, ${ik}` });
    switch (o.soort) {
      case 'koers': { if (!(o.graden >= 1 && o.graden <= 360)) return { ok: false, zin: `Say again the heading, ${ik}` }; const d = hoek(o.graden - v.koers); o = { ...o, kant: o.kant ?? (d < 0 ? 'left' : 'right') }; v.doelK = o.graden; v.kant = o.kant; v.ils = null; break; }
      case 'hoogte': if (!(o.voet >= 1500 && o.voet <= 15000)) return nee('that altitude is not possible'); o = { ...o, op: o.voet > v.hoogte }; v.doelH = o.voet; break;
      case 'snelheid': if (!(o.knopen >= 130 && o.knopen <= 280)) return nee('that speed is not possible'); if (o.knopen > 250 && v.hoogte < 10000) return nee('maximum two five zero below ten thousand'); o = { ...o, op: o.knopen > v.snelheid / KT }; v.doelV = o.knopen; break;
      case 'ils': if (o.baan) v.baan = o.baan; v.ils = 'mag'; break;
      case 'over': if (o.naar && o.naar !== 'tower') return { ok: false, zin: `Say again, ${ik}` }; v.opFreq = false; this.telt('overgedragen', v, 'r_over_twr'); break;
      case 'doorstart': this.#terug(v); break;
    }
    return { ok: true, zin: pilootZin({ ...o, naar: 'tower' }, v, this) };
  }
  #terug(v) { v.ils = null; v.doelH = 3000; v.doelV = 200; v.doelK = Math.round(this.veld.kop(v.baan).koers) || 360; v.kant = null; }

  /** Advies, ook met de waarde: zo rijgt een beginner de aankomsten aan elkaar. */
  advies(v) {
    if (!v.opFreq) return null; const w = { id: v.id, b: v.baan }, { k, langs, naast } = this.as(v), kant = naast < 0 ? -1 : 1;
    if (v.ils === 'vast') return langs < 12 * NM ? { o: 'over', tekst: 't_naartoren', waarden: w } : { o: null, tekst: 't_opils', waarden: w };
    if (v.ils === 'mag') return { o: null, tekst: 't_naarils', waarden: w };
    const dichtbij = langs > 9 * NM && Math.abs(naast) < Math.min(9 * NM, (langs - 7 * NM) * .62);
    // Eerst naar een punt naast de baanas op 15 mijl, dan er onder 30 graden naartoe
    const px = k.drempel[0] - k.dx * 16 * NM + k.dy * kant * 4 * NM, py = k.drempel[1] - k.dy * 16 * NM - k.dx * kant * 4 * NM, voorbij = langs < 9 * NM && Math.abs(naast) < 5 * NM;
    const g = dichtbij ? rond(k.koers - kant * 30) : voorbij ? rond(k.koers + 180 + kant * -25) : rond(Math.atan2(px - v.x, py - v.y) * 180 / Math.PI);
    if (Math.abs(hoek(g - v.doelK)) > 6) return { o: 'koers', graden: g, tekst: 't_koers', waarden: { ...w, n: String(g).padStart(3, '0') } };
    const h = dichtbij || langs < 20 * NM && Math.abs(naast) < 12 * NM ? 3000 : 5000; if (v.doelH > h) return { o: 'hoogte', voet: h, tekst: 't_hoogte', waarden: { ...w, n: h } };
    if (dichtbij && v.doelV > 180) return { o: 'snelheid', knopen: 180, tekst: 't_snelheid', waarden: { ...w, n: 180 } };
    return dichtbij ? { o: 'ils', tekst: 't_ils', waarden: w } : { o: null, tekst: 't_onderweg', waarden: w };
  }

  stap(dt) {
    this.tijd += dt;
    if (this.perUurA > 0 && this.tijd >= this.volgende) { const weg = this.vluchten.some(v => this.vluchten.length > 14); if (!weg) this.binnen(); this.volgende = this.tijd + 3600 / this.perUurA * (.7 + this.kans() * .6); }
    for (const v of [...this.vluchten]) this.#vlieg(v, dt);
    this.#afstand();
  }
  #vlieg(v, dt) {
    let { k, langs, naast } = this.as(v); v.d = langs > 0 && v.ils === 'vast' ? langs : Math.hypot(v.x - k.drempel[0], v.y - k.drempel[1]);
    if (v.ils === 'mag') {
      const afwijking = Math.abs(Math.atan2(naast, langs)) * 180 / Math.PI, glij = langs / NM * GLIJ + 50;
      if (langs > 3 * NM && langs < 25 * NM && afwijking < 2.2 && Math.abs(hoek(k.koers - v.koers)) < 50) {
        if (v.hoogte > glij + 350) { this.zeg(v, `${roep(v)}, we are too high for the ILS, request vectors`); this.#terug(v); v.doelH = 3000; } else { v.ils = 'vast'; this.zeg(v, `${roep(v)}, established ILS ${baanTekst(v.baan)}`); }
      }
    }
    if (v.ils === 'vast') {
      v.doelK = k.koers - Math.max(-25, Math.min(25, naast / 45)); v.hoogte = Math.min(v.hoogte, Math.max(50, langs / NM * GLIJ + 50)); v.doelH = v.hoogte; if (langs < 5 * NM) v.doelV = Math.min(v.doelV, 140);
      if (langs < 4 * NM && v.opFreq && !v.vergeten) { v.vergeten = true; this.telt('vergeten', v, 'r_nietovertwr'); v.opFreq = false; }
      if (langs < 300) { this.telt('landing', v, 'r_binnenilss'); this.#weg(v); return; }
    }
    const d = hoek(v.doelK - v.koers), draai = (v.ils === 'vast' ? 4 : 2.6) * dt;
    if (Math.abs(d) <= draai || v.ils === 'vast' && Math.abs(d) < 3) { v.koers = (v.doelK + 360) % 360; v.kant = null; } else { const kant = v.kant === 'left' ? -1 : v.kant === 'right' ? 1 : Math.sign(d); v.koers = (v.koers + kant * draai + 360) % 360; }
    const h = v.doelH - v.hoogte; v.hoogte += Math.sign(h) * Math.min(Math.abs(h), 1700 / 60 * dt); const s = v.doelV * KT - v.snelheid; v.snelheid += Math.sign(s) * Math.min(Math.abs(s), .45 * dt);
    const r = v.koers * Math.PI / 180, w = this.weer.wind, waait = w.vrb ? 0 : w.kt * KT * 1.5, wr = (w.richting + 180) * Math.PI / 180;
    v.x += (Math.sin(r) * v.snelheid + (v.ils === 'vast' ? 0 : Math.sin(wr) * waait)) * dt; v.y += (Math.cos(r) * v.snelheid + (v.ils === 'vast' ? 0 : Math.cos(wr) * waait)) * dt;
    if (Math.hypot(v.x, v.y) > IN + 8 * NM) { this.telt('vergeten', v, 'r_uitgebied'); this.#weg(v); }
  }
  /** Minder dan 3 mijl én minder dan 1000 voet uit elkaar is te dicht. */
  #afstand() {
    for (const v of this.vluchten) v.dicht = null;
    for (let i = 0; i < this.vluchten.length; i++) for (let j = i + 1; j < this.vluchten.length; j++) {
      const a = this.vluchten[i], b = this.vluchten[j], d = Math.hypot(a.x - b.x, a.y - b.y), los = a.ils === 'vast' && b.ils === 'vast' && a.baan !== b.baan; if (los || Math.abs(a.hoogte - b.hoogte) >= 950) continue;
      const s = a.id + '+' + b.id; if (d < 5 * NM) { a.dicht = b.dicht = d < 3 * NM ? 'fout' : 'let'; } if (d < 3 * NM && !this.teDicht.has(s)) { this.teDicht.set(s, 1); this.telt('separatie', a, 'r_separatie', { o: b.id }); }
    }
  }
  #weg(v) { const i = this.vluchten.indexOf(v); if (i >= 0) this.vluchten.splice(i, 1); }
}
export { atcZin };

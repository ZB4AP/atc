/* De simulatie voor de positie Tower: verkeer, fasen per vlucht, opdrachten en score. Kent geen scherm en draait ook in Node.
 * Eenheden: meters, seconden, m/s; hoogte in voet boven het veld. */
import { NM } from './veld.js';
import { roepVoluit, baanVoluit, pilootZin } from './tekst.js';

const KT = 0.5144, TAXI = 9, PUSH = 1.6, GLIJ = 318;        // voet per NM op een glijpad van 3 graden
const DRUKTE = { rustig: 14, normaal: 26, druk: 40 };        // vertrekkers en aankomers per uur, elk
export const FASE = { gate: 'Gate', push: 'Pushback', taxi: 'Taxi', wachtpunt: 'Wachtpunt', oplijnen: 'Oplijnen', opbaan: 'Op de baan', startrol: 'Start', klim: 'Vertrokken',
  nadering: 'Nadering', landing: 'Geland', afrit: 'Baan af', taxiin: 'Taxi in', doorstart: 'Doorstart' };
export const PUNTEN = { vertrek: 10, landing: 10, incident: -50, doorstart: -20, zog: -15, wachten: -1, fraseologie: 1 };

/** Vaste reeks toevalsgetallen, zodat een test steeds hetzelfde verkeer krijgt. */
export function reeks(zaad) { let a = zaad >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Sim {
  /** opties: { veld, maatschappijen, weer (gelezen METAR), combinatie, drukte, kans, begin (Date) } */
  constructor(o) {
    Object.assign(this, { tijd: 0, vluchten: [], score: 0, regels: [], teller: { vertrek: 0, landing: 0, incident: 0, doorstart: 0 }, laatsteStart: {}, gemeld: new Set(), terug: [] }, o);
    this.kans ??= Math.random; this.regio = this.veld.regio; this.begin ??= new Date();
    this.onRadio ??= () => {}; this.onGebeurd ??= () => {};
    this.actief = new Set([...this.combinatie.landing, ...this.combinatie.start].map(b => this.veld.kop(b).baan));
    const perUur = DRUKTE[this.drukte ?? 'normaal'];
    this.tussen = 3600 / perUur;
    this.volgendVertrek = 5; this.volgendeAankomst = Object.fromEntries(this.combinatie.landing.map((b, i) => [b, 20 + i * 45]));
  }

  get klok() { return new Date(this.begin.getTime() + this.tijd * 1000); }
  /** Vluchten die op de frequentie van de speler zitten. */
  get opFreq() { return this.vluchten.filter(v => v.opFreq); }
  vlucht(id) { return this.vluchten.find(v => v.id === id); }

  /* ── verkeer maken ── */
  #kies(l, gewicht) { let r = this.kans() * l.reduce((s, q) => s + gewicht(q), 0); for (const q of l) if ((r -= gewicht(q)) <= 0) return q; return l[l.length - 1]; }
  #nieuw(soort) {
    const lijst = this.veld.verkeer.filter(([m]) => this.maatschappijen[m]), [maat] = this.#kies(lijst, q => q[1]), m = this.maatschappijen[maat];
    const [type, , zog] = this.#kies(m.vloot, q => q[1]);
    let nr; do nr = this.#kies(m.vorm, () => 1).replace(/#/g, (_, i) => String(Math.floor(this.kans() * (i ? 10 : 9)) + (i ? 0 : 1))).replace(/@/g, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(this.kans() * 23)]); while (this.vlucht(maat + nr));
    return { id: maat + nr, maat, nr, roep: m.roep, type, zog, soort, x: 0, y: 0, koers: 0, snelheid: 0, hoogte: 0, opFreq: false, vrij: {}, kruisVrij: new Set(), opBaan: null, sinds: this.tijd, stil: 0 };
  }
  #gate(v) {
    const bezet = new Set(this.vluchten.map(q => q.gate)), groot = v.zog === 'H' ? 30 : 0;
    const vrij = this.veld.gates.filter(g => !bezet.has(g.naam) && !g.vracht && g.r >= groot);
    const eigen = vrij.filter(g => g.wie.includes(v.maat));
    return this.#kies(eigen.length ? eigen : vrij.filter(g => !g.wie.length).length ? vrij.filter(g => !g.wie.length) : vrij, () => 1);
  }

  /** Nieuwe vertrekker aan de gate. opweg (0 tot 1) zet hem alvast een eind op de route. */
  vertrek(opweg = 0) {
    const v = this.#nieuw('V'), g = this.#gate(v); if (!g) return null;
    const banen = this.combinatie.start; v.baan = banen[this.kans() < .6 || banen.length < 2 ? 0 : 1];
    const sids = this.veld.sids[v.baan] ?? []; v.sid = sids.length ? sids[Math.floor(this.kans() * sids.length)] : '';
    v.gate = g.naam; v.oprit = this.veld.oprit(v.baan); v.route = this.veld.route(g.n, v.oprit.n); if (!v.route) return null;
    [v.x, v.y] = this.veld.punten[g.n]; v.koers = g.koers; v.ri = 1; v.fase = 'gate'; v.klaarOm = this.tijd + 20 + this.kans() * 40;
    if (opweg > 0) { v.ri = Math.max(1, Math.floor(v.route.length * opweg)); [v.x, v.y] = this.veld.punten[v.route[v.ri - 1]]; v.fase = 'taxi'; }
    this.vluchten.push(v); return v;
  }

  /** Nieuwe aankomer op de eindnadering, d meter voor de drempel. */
  aankomst(baan, d = 12 * NM, bestaand) {
    const v = bestaand ?? this.#nieuw('A'), k = this.veld.kop(baan);
    Object.assign(v, { soort: 'A', baan, fase: 'nadering', d, vrij: {}, opFreq: false, opBaan: null, koers: k.koers, sinds: this.tijd, geroepen: false, kort: false, beslist: false, afrit: null, hoogte: 0 });
    v.gate ??= this.#gate(v)?.naam; this.#opNadering(v, k);
    if (!bestaand) this.vluchten.push(v);
    return v;
  }
  #opNadering(v, k) { v.x = k.drempel[0] - k.dx * v.d; v.y = k.drempel[1] - k.dy * v.d; v.hoogte = Math.max(0, v.d / NM * GLIJ + 50); v.snelheid = (v.d > 4 * NM ? 160 : 140) * KT; }

  /* ── radio en score ── */
  zeg(v, tekst) { this.onRadio({ wie: 'piloot', vlucht: v, tekst, t: this.tijd }); }
  #telt(soort, v, uitleg) { const p = PUNTEN[soort]; this.score += p; if (soort in this.teller) this.teller[soort]++; const r = { soort, p, id: v?.id, uitleg, t: this.tijd }; this.regels.push(r); this.onGebeurd(r); }
  #station() { return `${this.veld.roep} Tower`; }

  /* ── opdrachten van de speler ── */
  /** Wat kan de speler nu tegen deze vlucht zeggen? */
  kan(v) {
    if (!v?.opFreq) return [];
    if (v.wachtOp != null) return ['kruisen'];
    switch (v.fase) {
      case 'wachtpunt': return v.vrij.oplijnen ? ['start', 'wacht'] : ['oplijnen', 'start'];
      case 'oplijnen': case 'opbaan': return v.vrij.start ? ['wacht'] : ['start'];
      case 'startrol': return v.snelheid < 45 ? ['stop'] : [];
      case 'nadering': return v.vrij.landen ? ['doorstart'] : ['landen', 'door', 'doorstart'];
      case 'klim': return this.veld.zelfOver ? [] : ['over'];
    }
    return [];
  }

  /** Voert een opdracht uit. Geeft { ok, zin }: zin is wat de piloot antwoordt. */
  opdracht(v, o) {
    const ik = roepVoluit(v), mag = this.kan(v);
    if (!mag.includes(o.soort)) return { ok: false, zin: `Unable, ${ik}` };
    const verwacht = v.wachtOp != null ? [this.veld.banen[v.wachtOp].a, this.veld.banen[v.wachtOp].b] : [v.baan];
    if (o.baan && !verwacht.includes(o.baan)) return { ok: false, zin: `Confirm runway ${baanVoluit(verwacht[0])}, ${ik}` };
    switch (o.soort) {
      case 'oplijnen': v.vrij.oplijnen = true; break;
      case 'start':
        v.vrij.oplijnen = v.vrij.start = true; break;
      case 'wacht': if (v.fase === 'wachtpunt') v.vrij.oplijnen = false; v.vrij.start = false; break;
      case 'stop': v.afgebroken = true; break;
      case 'landen': v.vrij.landen = true; break;
      case 'door': break;
      case 'doorstart': this.#doorstart(v, false); break;
      case 'kruisen': v.kruisVrij.add(v.wachtOp); v.wachtOp = null; break;
      case 'over': if (o.naar !== 'departure') return { ok: false, zin: `Say again, ${ik}` }; v.opFreq = false; break;
    }
    if (o.metWind && (o.soort === 'start' || o.soort === 'landen')) this.#telt('fraseologie', v, 'Wind genoemd bij de klaring');
    return { ok: true, zin: pilootZin({ ...o, baan: o.soort === 'kruisen' ? verwacht[0] : o.baan }, v, this) };
  }

  /* ── banen ── */
  #bezet(baan, behalve) { return this.vluchten.some(q => q !== behalve && q.opBaan === baan); }

  #doorstart(v, vanzelf, reden) {
    v.fase = 'doorstart'; v.vrij = {}; v.opBaan = null;
    if (vanzelf) { this.zeg(v, `Going around, ${roepVoluit(v)}`); this.#telt('doorstart', v, reden); }
  }

  /* ── de klok ── */
  stap(dt) {
    this.tijd += dt;
    if (this.tijd >= this.volgendVertrek) { this.vertrek(); this.volgendVertrek = this.tijd + this.tussen * (.6 + this.kans() * .8); }
    for (const [baan, t] of Object.entries(this.volgendeAankomst)) if (this.tijd >= t) {
      const dicht = this.vluchten.some(q => q.fase === 'nadering' && q.baan === baan && q.d > 8 * NM);
      if (!dicht) this.aankomst(baan);
      this.volgendeAankomst[baan] = this.tijd + (dicht ? 30 : this.tussen * this.combinatie.landing.length * (.6 + this.kans() * .8));
    }
    for (const [i, q] of this.terug.entries()) if (this.tijd >= q.om) { this.terug.splice(i, 1); this.vluchten.push(q.v); this.aankomst(q.v.baan, 12 * NM, q.v); break; }
    for (const v of [...this.vluchten]) this.#beweeg(v, dt);
    this.#bewaak();
  }

  #beweeg(v, dt) {
    const veld = this.veld, k = v.baan && veld.kop(v.baan);
    switch (v.fase) {
      case 'gate': if (v.soort === 'V' && this.tijd >= v.klaarOm) v.fase = 'push'; break;
      case 'push': {
        const stuk = veld.lijn(v.route[v.ri - 1], v.route[v.ri]);
        if (stuk?.push && v.ri < v.route.length - 1) this.#rijd(v, dt, PUSH, true);
        else { v.snelheid = 0; v.motoren ??= this.tijd + 45; if (this.tijd >= v.motoren) v.fase = 'taxi'; }
        break;
      }
      case 'taxi': case 'taxiin': case 'afrit': {
        if (this.#rijd(v, dt, TAXI)) {
          if (v.fase === 'taxi') { v.fase = 'wachtpunt'; v.opFreq = true; v.sinds = this.tijd; v.snelheid = 0; this.zeg(v, `${this.#station()}, ${roepVoluit(v)}, holding point runway ${baanVoluit(v.baan)}, ready for departure`); }
          else if (v.fase === 'afrit') { v.opBaan = null; v.fase = 'taxiin'; v.opFreq = false; this.#telt('landing', v, 'Geland en de baan af'); const g = veld.gates.find(q => q.naam === v.gate); v.route = g && veld.route(v.route[v.route.length - 1], g.n); v.ri = 1; if (!v.route) this.#weg(v); }
          else this.#weg(v);
        }
        break;
      }
      case 'wachtpunt':
        if (v.vrij.oplijnen) { v.fase = 'oplijnen'; v.opBaan = k.baan; v.lijn = [veld.punten[v.oprit.op].slice(0, 2), this.#opAs(k, v.oprit, 60)]; v.li = 0; }
        else if (Math.floor((this.tijd - v.sinds) / 30) > (v.gewacht ?? 5)) { v.gewacht = Math.floor((this.tijd - v.sinds) / 30); this.#telt('wachten', v, 'Wacht lang bij de baan'); }
        break;
      case 'oplijnen': {
        const [tx, ty] = v.lijn[v.li], d = Math.hypot(tx - v.x, ty - v.y), s = 6 * dt;
        if (d <= s) { v.x = tx; v.y = ty; if (++v.li >= v.lijn.length) { v.fase = 'opbaan'; v.koers = k.koers; v.snelheid = 0; } }
        else { v.koers = Math.atan2(tx - v.x, ty - v.y) * 180 / Math.PI; v.x += (tx - v.x) / d * s; v.y += (ty - v.y) / d * s; v.snelheid = 6; }
        break;
      }
      case 'opbaan':
        if (v.vrij.start) {
          v.fase = 'startrol'; const vorig = this.laatsteStart[k.baan];
          if (vorig && this.tijd - vorig.t < (vorig.zog === 'H' && v.zog !== 'H' ? 120 : 60)) this.#telt('zog', v, vorig.zog === 'H' && v.zog !== 'H' ? 'Te kort na een zwaar toestel gestart' : 'Te kort na de vorige start');
          this.laatsteStart[k.baan] = { t: this.tijd, zog: v.zog };
        }
        break;
      case 'startrol': {
        const vr = (v.zog === 'H' ? 165 : 145) * KT;
        if (v.afgebroken) { v.snelheid = Math.max(0, v.snelheid - 3 * dt); if (v.snelheid < 12) this.#baanAf(v, k); }
        else { v.snelheid += (v.zog === 'H' ? 1.7 : 2.3) * dt; if (v.snelheid >= vr) v.fase = 'klim'; }
        v.x += k.dx * v.snelheid * dt; v.y += k.dy * v.snelheid * dt;
        break;
      }
      case 'klim': case 'doorstart': {
        v.snelheid = Math.min(v.snelheid + 1.2 * dt, 210 * KT); v.hoogte += (v.fase === 'klim' ? 2600 : 2000) / 60 * dt;
        v.x += k.dx * v.snelheid * dt; v.y += k.dy * v.snelheid * dt;
        if (v.opBaan != null && (v.hoogte > 300 || this.#langs(v, k) > k.lengte)) { v.opBaan = null; if (v.fase === 'klim') this.#telt('vertrek', v, 'Vertrokken'); }
        if (v.fase === 'klim' && v.hoogte > 2000 && v.opFreq && this.veld.zelfOver) v.opFreq = false;
        if (v.fase === 'klim' && v.hoogte > 4500 && v.opFreq && !v.gevraagd) { v.gevraagd = true; this.zeg(v, `${roepVoluit(v)}, passing four thousand five hundred`); }
        if (v.fase === 'doorstart' && v.hoogte > 2500) { this.#weg(v); this.terug.push({ om: this.tijd + 240, v }); }
        else if (this.#langs(v, k) > k.lengte + 12 * NM) this.#weg(v);
        break;
      }
      case 'nadering': {
        v.d -= v.snelheid * dt; this.#opNadering(v, k);
        if (!v.geroepen && v.d < 9 * NM) { v.geroepen = v.opFreq = true; this.zeg(v, `${this.#station()}, ${roepVoluit(v)}, ILS runway ${baanVoluit(v.baan)}`); }
        if (!v.kort && v.d < 2 * NM && !v.vrij.landen) { v.kort = true; this.zeg(v, `${roepVoluit(v)}, short final runway ${baanVoluit(v.baan)}`); }
        if (v.d < .5 * NM && !v.beslist) {
          if (!v.vrij.landen) this.#doorstart(v, true, 'Geen landingsklaring gekregen');
          else if (this.#bezet(k.baan, v)) this.#doorstart(v, true, 'Landingsklaring gegeven terwijl de baan bezet was');
          else v.beslist = true;
        }
        if (v.fase === 'nadering' && v.d <= 0) { v.fase = 'landing'; v.opBaan = k.baan; v.hoogte = 0; v.snelheid = 135 * KT; v.afrit = null; }
        break;
      }
      case 'landing': {
        const s = this.#langs(v, k);
        v.afrit ??= veld.afritten(v.baan).find(a => a.d > s + (v.snelheid ** 2 - 15 ** 2) / (2 * 1.8) + 150) ?? veld.afritten(v.baan).at(-1);
        v.snelheid = Math.max(15, v.snelheid - 1.8 * dt); v.x += k.dx * v.snelheid * dt; v.y += k.dy * v.snelheid * dt;
        if (!v.afrit || s >= v.afrit.d - 30) this.#baanAf(v, k);
        break;
      }
    }
  }

  /** Afstand langs de baan vanaf de drempel. */
  #langs(v, k) { return (v.x - k.drempel[0]) * k.dx + (v.y - k.drempel[1]) * k.dy; }
  /** Punt op de as van de baan ter hoogte van een oprit, een stuk verder in de startrichting. */
  #opAs(k, o, verder) { const d = (o.s - k.s0) * k.kant + verder; return [k.drempel[0] + k.dx * d, k.drempel[1] + k.dy * d]; }

  /** Van de baan af via de afrit, of de eerstvolgende als er geen gekozen is. */
  #baanAf(v, k) {
    const s = this.#langs(v, k), a = v.afrit ?? this.veld.afritten(v.baan).find(q => q.d > s) ?? this.veld.afritten(v.baan).at(-1);
    if (!a) return this.#weg(v);
    v.fase = 'afrit'; v.route = [a.op, a.op, a.n]; v.ri = 1; v.vrij = {};
    if (v.afgebroken) { v.afgebroken = false; v.soort = 'A'; v.gate ??= this.#gate(v)?.naam; }
  }

  /**
   * Rijdt over de route. Geeft true als het eind bereikt is.
   * Stopt voor een ander toestel dat dicht voor de neus staat, en voor een baan waar nog geen toestemming voor is.
   */
  #rijd(v, dt, max, achteruit = false) {
    const veld = this.veld;
    if (v.ri >= v.route.length) return true;
    const doel = v.route[v.ri], baan = veld.baanVan(doel);
    // Een baan kruisen: alleen met toestemming als de baan in gebruik is
    if (baan >= 0 && v.fase !== 'afrit' && v.opBaan !== baan) {
      if (this.actief.has(baan) && !v.kruisVrij.has(baan)) {
        v.snelheid = 0;
        if (v.wachtOp !== baan) { v.wachtOp = baan; v.opFreq = true; v.sinds = this.tijd; this.zeg(v, `${this.#station()}, ${roepVoluit(v)}, holding short runway ${baanVoluit(veld.banen[baan].a)}, request crossing`); }
        return false;
      }
      v.opBaan = baan; v.kruist = true;
    }
    const [tx, ty] = veld.punten[doel], dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
    const richting = Math.atan2(dx, dy) * 180 / Math.PI;
    if (d > 1) v.koers = achteruit ? (richting + 180) % 360 : richting;
    // Staat er iemand in de weg?
    if (!achteruit && this.#inDeWeg(v, richting)) { v.snelheid = 0; v.stil += dt; if (v.stil < 75) return false; } else v.stil = Math.max(0, v.stil - dt * 3);
    v.snelheid = Math.min(max, v.snelheid + 1.2 * dt);
    const s = v.snelheid * dt;
    if (d <= s) {
      v.x = tx; v.y = ty; v.ri++;
      if (v.kruist && veld.baanVan(doel) < 0) { v.kruisVrij.delete(v.opBaan); v.opBaan = null; v.kruist = false; if (v.fase !== 'afrit') v.opFreq = false; }
      return v.ri >= v.route.length;
    }
    v.x += dx / d * s; v.y += dy / d * s;
    return false;
  }
  #inDeWeg(v, richting) {
    for (const q of this.vluchten) {
      if (q === v || q.hoogte > 0 || q.fase === 'gate') continue;
      const dx = q.x - v.x, dy = q.y - v.y, d = Math.hypot(dx, dy); if (d > 75 || d < .1) continue;
      let h = Math.atan2(dx, dy) * 180 / Math.PI - richting; h = ((h + 540) % 360) - 180;
      if (Math.abs(h) < 50) return true;
    }
    return false;
  }
  #weg(v) { const i = this.vluchten.indexOf(v); if (i >= 0) this.vluchten.splice(i, 1); }

  /** Twee toestellen tegelijk op één baan waarvan er één hard gaat: een baanincident. */
  #bewaak() {
    const per = new Map();
    for (const v of this.vluchten) if (v.opBaan != null) (per.get(v.opBaan) ?? per.set(v.opBaan, []).get(v.opBaan)).push(v);
    for (const [baan, l] of per) {
      if (l.length < 2 || !l.some(v => v.snelheid > 25 && (v.fase === 'startrol' || v.fase === 'landing' || v.fase === 'klim'))) continue;
      const sleutel = l.map(v => v.id).sort().join('+'); if (this.gemeld.has(sleutel)) continue;
      this.gemeld.add(sleutel); this.#telt('incident', l[0], `Twee toestellen tegelijk op baan ${this.veld.baanNaam(baan)}: ${l.map(v => v.id).join(' en ')}`);
    }
  }
}

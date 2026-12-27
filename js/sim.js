/* De simulatie voor de posities Ground, Tower of allebei; wat de speler niet doet, doet de computer: verkeer, fasen per vlucht, opdrachten en score. Kent geen scherm en draait ook in Node.
 * Eenheden: meters, seconden, m/s; hoogte in voet boven het veld. */
import { windOpBaan } from './weer.js';
import { NM } from './veld.js';
import { roep, baanTekst, gateTekst, pilootZin, taxibaanTekst } from './tekst.js';

const KT = 0.5144, TAXI = 9, PUSH = 1.6, GLIJ = 318;        // voet per NM op een glijpad van 3 graden
export const PUNTEN = { vertrek: 10, landing: 10, incident: -50, doorstart: -20, zog: -15, wachten: -1, fraseologie: 1, hersteld: 2, uit: 5, binnen: 5, over: 5, vergeten: -10, overgedragen: 10, separatie: -50 };

/** Vaste reeks toevalsgetallen, zodat een test steeds hetzelfde verkeer krijgt. */
export function reeks(zaad) { let a = zaad >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Sim {
  /** opties: { veld, maatschappijen, weer (gelezen METAR), combinatie, aankomst en vertrek (per uur), regel (uit niveaus.js), kans, begin (Date) } */
  constructor(o) {
    Object.assign(this, { tijd: 0, vluchten: [], score: 0, regels: [], teller: { vertrek: 0, landing: 0, incident: 0, doorstart: 0 }, laatsteStart: {}, gemeld: new Set(), terug: [] }, o);
    this.kans ??= Math.random; this.regio = this.veld.regio; this.begin ??= new Date();
    this.onRadio ??= () => {}; this.onGebeurd ??= () => {};
    // Een deel van de gates is bezet door toestellen die de hele dienst blijven staan
    this.geparkeerd ??= this.veld.gates.filter(g => !g.vracht && this.kans() < (this.veld.gates.length < 12 ? 0 : this.veld.gates.length < 40 ? .25 : .5)).map(g => { const kan = g.wie.filter(m => this.maatschappijen[m]), maat = kan.length ? kan[Math.floor(this.kans() * kan.length)] : this.#kies(this.veld.verkeer.filter(([m]) => this.maatschappijen[m]), q => q[1])[0], l = this.maatschappijen[maat].vloot.filter(q => g.r < 30 ? q[2] === 'M' : true); return { gate: g.naam, maat, type: (l.length ? this.#kies(l, q => q[1]) : ['B738'])[0] }; });
    this.vast = new Set(this.geparkeerd.map(q => q.gate));
    this.actief = new Set([...this.combinatie.landing, ...this.combinatie.start].map(b => this.veld.kop(b).baan));
    this.positie ??= 'beide'; this.ground = this.positie !== 'twr'; this.tower = this.positie !== 'gnd';
    this.regel ??= { zog: true, wachten: true, leesfout: 0 };
    const elke = n => n > 0 ? 3600 / n : Infinity; this.tussenV = elke(this.perUurV ?? 14); this.tussenA = elke(this.perUurA ?? 14);
    this.volgendVertrek = this.tussenV < Infinity ? 5 : Infinity; this.volgendeAankomst = Object.fromEntries(this.combinatie.landing.map((b, i) => [b, this.tussenA < Infinity ? 20 + i * 45 : Infinity]));
  }

  /** De hele stand als gewone gegevens, om te bewaren. */
  bewaar() {
    const v = q => ({ ...q, kruisVrij: [...q.kruisVrij] });
    const { tijd, score, regels, teller, laatsteStart, combinatie, weer, perUurA, perUurV, regel, volgendVertrek, volgendeAankomst, geparkeerd, positie, samen } = this;
    return { tijd, score, regels, teller, laatsteStart, combinatie, weer, perUurA, perUurV, regel, volgendVertrek, volgendeAankomst, geparkeerd, positie, samen, begin: this.begin.getTime(), gemeld: [...this.gemeld], vluchten: this.vluchten.map(v), terug: this.terug.map(q => ({ om: q.om, v: v(q.v) })) };
  }
  /** Maakt een simulatie uit een bewaarde stand. rest: veld, maatschappijen, onRadio en onGebeurd. */
  static herstel(s, rest) {
    const v = q => ({ ...q, kruisVrij: new Set(q.kruisVrij) }), z = new Sim({ ...rest, combinatie: s.combinatie, weer: s.weer, perUurA: s.perUurA, perUurV: s.perUurV, regel: s.regel, positie: s.positie, samen: s.samen, geparkeerd: s.geparkeerd, begin: new Date(s.begin) });
    for (const q of s.vluchten) if (q.soort === 'V' && q.baan) z.actief.add(z.veld.kop(q.baan).baan); // ook banen die de speler zelf aanwees
    Object.assign(z, { tijd: s.tijd, score: s.score, regels: s.regels, teller: s.teller, laatsteStart: s.laatsteStart, gemeld: new Set(s.gemeld), vluchten: s.vluchten.map(v), terug: s.terug.map(q => ({ om: q.om, v: v(q.v) })) });
    z.volgendVertrek = s.volgendVertrek ?? Infinity; z.volgendeAankomst = Object.fromEntries(Object.entries(s.volgendeAankomst).map(([b, t]) => [b, t ?? Infinity])); // JSON kent geen oneindig
    return z;
  }

  get klok() { return new Date(this.begin.getTime() + this.tijd * 1000); }
  /** Vluchten die op de frequentie van de speler zitten. */
  get opFreq() { return this.vluchten.filter(v => this.mijn(v)); }
  /** Praat deze vlucht met deze speler? Bij samen spelen heeft elk zijn eigen frequentie: ik is 'gnd' of 'twr', v.bij waar de vlucht op zit. */
  mijn(v) { return v.opFreq && (!this.samen || !this.ik || v.bij === this.ik); }
  vlucht(id) { return this.vluchten.find(v => v.id === id); }

  /* ── verkeer maken ── */
  #kies(l, gewicht) { let r = this.kans() * l.reduce((s, q) => s + gewicht(q), 0); for (const q of l) if ((r -= gewicht(q)) <= 0) return q; return l[l.length - 1]; }
  nieuw(soort) {
    const lijst = this.veld.verkeer.filter(([m]) => this.maatschappijen[m]), [maat, , types] = this.#kies(lijst, q => q[1]), m = this.maatschappijen[maat];
    // Staat bij het vliegveld welke toestellen deze maatschappij daar inzet, dan komen alleen die
    const vast = types?.map(t => m.vloot.find(q => q[0] === t) ?? [t, 1, /^(A3[3-8]|B7[4678])/.test(t) ? 'H' : 'M']);
    const ver = m.deel && m.deel !== this.veld.deel ? m.vloot.filter(q => q[2] === 'H' || q[0] === 'B752') : [], [type, , zog] = this.#kies(vast ?? (ver.length ? ver : m.vloot), q => q[1]); // over de oceaan komt geen A320
    let nr; do nr = this.#kies(m.vorm, () => 1).replace(/#/g, (_, i) => String(Math.floor(this.kans() * (i ? 10 : 9)) + (i ? 0 : 1))).replace(/@/g, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(this.kans() * 23)]); while (this.vlucht(maat + nr));
    return { id: maat + nr, maat, nr, roep: m.roep, type, zog, soort, bij: soort === 'V' ? 'gnd' : 'twr', x: 0, y: 0, koers: 0, snelheid: 0, hoogte: 0, opFreq: false, vrij: {}, kruisVrij: new Set(), opBaan: null, sinds: this.tijd, stil: 0 };
  }
  #gate(v) {
    const bezet = new Set(this.vluchten.map(q => q.gate)), groot = v.zog === 'H' ? 30 : 0;
    const kan = this.veld.gates.filter(g => !bezet.has(g.naam) && !this.vast.has(g.naam) && !g.vracht), past = kan.filter(g => g.r >= groot), vrij = past.length ? past : kan; if (!vrij.length) return null;
    const eigen = vrij.filter(g => g.wie.includes(v.maat));
    return this.#kies(eigen.length ? eigen : vrij.filter(g => !g.wie.length).length ? vrij.filter(g => !g.wie.length) : vrij, () => 1);
  }

  /** Nieuwe vertrekker aan de gate. opweg (0 tot 1) zet hem alvast een eind op de route. */
  vertrek(opweg = 0) {
    const v = this.nieuw('V'), g = this.#gate(v); if (!g) return null;
    const banen = this.combinatie.start; v.baan = banen[this.kans() < .6 || banen.length < 2 ? 0 : 1];
    const sids = this.veld.sids[v.baan] ?? []; v.sid = sids.length ? sids[Math.floor(this.kans() * sids.length)] : '';
    v.gate = g.naam; v.oprit = this.veld.oprit(v.baan); v.route = this.veld.route(g.n, v.oprit.n); if (!v.route) return null;
    [v.x, v.y] = this.veld.punten[g.n]; v.koers = g.koers; v.ri = 1; v.fase = 'gate'; v.klaarOm = this.tijd + 20 + this.kans() * 40;
    if (opweg > 0) { v.ri = Math.max(1, Math.floor(v.route.length * opweg)); [v.x, v.y] = this.veld.punten[v.route[v.ri - 1]]; v.fase = 'taxi'; v.opFreq = this.ground; }
    this.vluchten.push(v); return v;
  }

  /** Nieuwe aankomer op de eindnadering, d meter voor de drempel. */
  aankomst(baan, d = 12 * NM, bestaand) {
    const v = bestaand ?? this.nieuw('A'), k = this.veld.kop(baan);
    Object.assign(v, { soort: 'A', baan, fase: 'nadering', d, vrij: {}, opFreq: false, opBaan: null, koers: k.koers, sinds: this.tijd, geroepen: false, kort: false, beslist: false, afrit: null, hoogte: 0 });
    v.gate ??= this.#gate(v)?.naam; this.#opNadering(v, k);
    if (!bestaand) this.vluchten.push(v);
    return v;
  }
  #opNadering(v, k) { v.x = k.drempel[0] - k.dx * v.d; v.y = k.drempel[1] - k.dy * v.d; v.hoogte = Math.max(0, v.d / NM * GLIJ + 50); v.snelheid = (v.d > 4 * NM ? 160 : 140) * KT; }

  /* ── radio en score ── */
  zeg(v, tekst) { if (v.opFreq) this.onRadio({ wie: 'piloot', vlucht: v, tekst, t: this.tijd }); }
  telt(soort, v, tekst, waarden = {}) {
    if (this.positie === 'gnd' && ['vertrek', 'landing', 'zog'].includes(soort)) return; // dat is het werk van de toren
    const p = PUNTEN[soort]; this.score += p; if (soort in this.teller) this.teller[soort]++; const r = { soort, p, id: v?.id, tekst, waarden: { id: v?.id, ...waarden }, t: this.tijd }; this.regels.push(r); this.onGebeurd(r); }
  #station(wie = 'Tower') { return `${this.veld.roep} ${wie}`; }
  /** De speler heeft gehoord wat deze vlucht wil: het wachten begint opnieuw. */
  #klaar(v) { v.vraagt = null; v.sinds = this.tijd; delete v.gewacht; }
  #vraag(v, wat, tekst) { v.vraagt = wat; v.opFreq = true; v.sinds = this.tijd; v.snelheid = 0; this.zeg(v, tekst); }
  #duurt(v) { if (this.regel.wachten && Math.floor((this.tijd - v.sinds) / 30) > (v.gewacht ?? 5)) { v.gewacht = Math.floor((this.tijd - v.sinds) / 30); this.telt('wachten', v, 'r_wachten'); } }
  /** De taxibanen die deze vlucht nog gaat volgen. */
  via(v) { return v.route ? this.veld.langsNamen(v.route, Math.max(0, v.ri - 1)) : []; }
  /** Naar wie gaat een vlucht als de speler hem overdraagt? */
  naar(v) { return v.fase === 'klim' ? 'departure' : this.samen && v.bij === 'twr' ? 'ground' : 'tower'; }
  /** De dichtstbijzijnde andere vlucht die rijdt, om voor te laten gaan. */
  buur(v) { let best = null, min = 700; for (const q of this.vluchten) { if (q === v || q.hoogte > 0 || !['taxi', 'taxiin', 'push', 'afrit'].includes(q.fase) || q.vraagt || q.voorrang === v.id) continue; const d = Math.hypot(q.x - v.x, q.y - v.y); if (d < min) { min = d; best = q; } } return best; }

  /** De volgende baan die deze vlucht op zijn route kruist en waar hij nog niet voor moet stoppen, of -1. */
  kruistNog(v) { if (!v.route) return -1; for (let i = v.ri; i < v.route.length; i++) { const b = this.veld.baanVan(v.route[i]); if (b >= 0 && b !== v.opBaan) return v.vastVoor?.baan === b ? -1 : b; } return -1; }
  /** Raakt dit punt een taxibaan met deze naam? */
  #aanTaxibaan(n, naam) { return this.veld.buren[n].some(b => b.naam === naam); }

  /* ── opdrachten van de speler ── */
  /** Wat kan de speler nu tegen deze vlucht zeggen? */
  kan(v) {
    if (!v || !this.mijn(v) || this.onderweg?.has(v.id)) return []; // onderweg: de opdracht van de gast is nog niet beantwoord
    if (this.samen && (v.vraagt === 'gate' && v.bij === 'twr' || v.fase === 'wachtpunt' && v.bij === 'gnd')) return ['over']; // eerst naar de ander
    if (v.wachtOp != null) return ['kruisen'];
    if (v.vraagt) return [{ push: 'push', taxi: 'taxi', gate: 'binnen' }[v.vraagt]];
    if (this.ground && ['taxi', 'taxiin'].includes(v.fase)) return [v.houd || v.voorrang ? 'verder' : 'wacht', ...(!this.regel.zelfKruisen && this.kruistNog(v) >= 0 ? ['kortvoor'] : []), ...(!v.voorrang && this.buur(v) ? ['voorrang'] : []), ...((this.samen ? v.bij === 'gnd' : !this.tower) && v.fase === 'taxi' ? ['over'] : [])];
    if (!this.tower) return v.fase === 'wachtpunt' ? ['over'] : [];
    switch (v.fase) {
      case 'wachtpunt': return v.vrij.oplijnen ? ['start', 'wacht'] : ['oplijnen', 'start'];
      case 'oplijnen': case 'opbaan': return v.vrij.start ? ['wacht'] : ['start'];
      case 'startrol': return v.snelheid < 45 ? ['stop'] : [];
      case 'nadering': return v.vrij.landen ? ['doorstart'] : ['landen', 'door', 'doorstart'];
      case 'klim': return ['over'];
    }
    return [];
  }

  /** Voert een opdracht uit. Geeft { ok, zin }: zin is wat de piloot antwoordt. */
  opdracht(v, o) {
    const ik = roep(v), mag = this.kan(v); if (o.soort === 'door' && mag.includes('verder')) o = { ...o, soort: 'verder' };
    // Kruisen mag ook vooraf, in één adem met de taxiklaring
    if (o.soort === 'kruisen' && this.ground && v.wachtOp == null && v.soort && ['push', 'taxi', 'taxiin'].includes(v.fase) && this.veld.kop(o.baan)) { const b = this.veld.kop(o.baan).baan; if (!v.route.slice(v.ri).some(n => this.veld.baanVan(n) === b)) return { ok: false, zin: `Negative, ${baanTekst(o.baan)} is not on our route, ${ik}` }; v.kruisVrij.add(b); if (v.vastVoor?.baan === b) v.vastVoor = null; return { ok: true, zin: pilootZin(o, v, this) }; }
    if (o.soort === 'kortvoor') return this.#kortvoor(v, o, ik);
    // Een andere startbaan: "expect runway 27R", of meteen in de push- of taxiklaring
    if (o.soort === 'verwacht' || ['push', 'taxi'].includes(o.soort) && o.baan && o.baan !== v.baan && mag.includes(o.soort)) {
      const niet = this.#naarBaan(v, o.baan); if (niet) return { ok: false, zin: niet === 'unable' ? `Unable, ${ik}` : niet.startsWith('say') ? `Say again the runway, ${ik}` : `Negative, ${niet}, ${ik}` };
      if (o.soort === 'verwacht') return { ok: true, zin: pilootZin(o, v, this) };
    }
    if (!mag.includes(o.soort)) return { ok: false, zin: `Unable, ${ik}` };
    const verwacht = v.wachtOp != null ? [this.veld.banen[v.wachtOp].a, this.veld.banen[v.wachtOp].b] : [v.baan];
    if (o.baan && !['wacht', 'verder', 'voorrang', 'binnen', 'push', 'over'].includes(o.soort) && !verwacht.includes(o.baan)) return { ok: false, zin: `Confirm ${baanTekst(verwacht[0])}, ${ik}` };
    // Een piloot die een andere baan terugleest, heeft de klaring niet: de speler moet hem herhalen
    if (['landen', 'start', 'oplijnen'].includes(o.soort)) {
      if (!v.leesfout && this.kans() < this.regel.leesfout) { v.leesfout = o.soort; const anders = this.veld.baannamen.filter(b => b !== v.baan); return { ok: false, leesfout: true, zin: pilootZin({ ...o, baan: anders[Math.floor(this.kans() * anders.length)] }, v, this) }; }
      if (v.leesfout === o.soort) { v.leesfout = 'hersteld'; this.telt('hersteld', v, 'r_hersteld'); }
    }
    switch (o.soort) {
      case 'oplijnen': v.vrij.oplijnen = true; break;
      case 'start':
        v.vrij.oplijnen = v.vrij.start = true; break;
      case 'push': this.#klaar(v); v.fase = 'push'; break;
      case 'taxi': case 'binnen': if (o.via?.length) { const van = v.route[Math.max(0, v.ri - 1)], r = this.veld.route(van, v.route.at(-1), o.via); if (r) { v.route = r; v.ri = 1; } } this.#klaar(v); v.fase = o.soort === 'taxi' ? 'taxi' : 'taxiin'; break;
      case 'verder': v.houd = false; v.voorrang = null; break;
      case 'voorrang': { const q = (o.id && this.vlucht(o.id)) ?? this.buur(v); if (!q || q === v) return { ok: false, zin: `Say again, ${ik}` }; v.voorrang = q.id; v.dichtst = Infinity; o = { ...o, id: q.id }; break; }
      case 'wacht': if (['taxi', 'taxiin'].includes(v.fase)) { v.houd = true; break; } if (v.fase === 'wachtpunt') v.vrij.oplijnen = false; v.vrij.start = false; break;
      case 'stop': v.afgebroken = true; break;
      case 'landen': v.vrij.landen = true; break;
      case 'door': v.door = true; break;
      case 'doorstart': this.#doorstart(v, false); break;
      case 'kruisen': v.kruisVrij.add(v.wachtOp); v.wachtOp = null; v.vastVoor = null; break;
      case 'over': if (o.naar !== this.naar(v)) return { ok: false, zin: `Say again, ${ik}` };
        if (this.samen && v.fase !== 'klim') {
          const zin = pilootZin(o, v, this); v.bij = v.bij === 'gnd' ? 'twr' : 'gnd'; v.sinds = this.tijd; delete v.gewacht; v.meldt = this.tijd + 4; return { ok: true, zin };
        }
        v.opFreq = false; if (v.fase === 'klim') this.telt('over', v, 'r_over'); v.toren = true; v.houd = false; v.voorrang = null; break;
    }
    if (o.metWind && (o.soort === 'start' || o.soort === 'landen')) this.telt('fraseologie', v, 'r_wind');
    return { ok: true, zin: pilootZin({ ...o, baan: o.soort === 'kruisen' ? verwacht[0] : o.baan }, v, this) };
  }

  /** Waarom deze vlucht niet van deze baan kan starten, of null als het wel kan. */
  #startNiet(v, naam) {
    const k = this.veld.kop(naam); if (!k || !this.veld.oprit(naam)) return 'say again the runway';
    if ((this.veld.alleenLanding ?? []).includes(naam)) return `${baanTekst(naam)} is for landing only`;
    if (this.weer.wind && windOpBaan(this.weer.wind, k.koers).tegen < -10) return `too much tailwind on ${baanTekst(naam)}`;
    return k.lengte < Math.min(v.zog === 'H' ? 2200 : 1500, this.veld.kop(v.baan).lengte) ? `${baanTekst(naam)} is too short for us` : null;
  }
  /** Andere banen waar deze vertrekker heen kan, de meeste wind tegen eerst. */
  andereBanen(v) {
    if (v.soort !== 'V' || !['gate', 'push', 'taxi'].includes(v.fase)) return []; const w = this.weer.wind, tegen = b => (this.combinatie.start.includes(b) ? 100 : 0) + (w ? windOpBaan(w, this.veld.kop(b).koers).tegen : 0);
    return this.veld.baannamen.filter(b => b !== v.baan && tegen(b) >= 0 && !this.#startNiet(v, b)).sort((a, b) => tegen(b) - tegen(a)).slice(0, 3);
  }
  /** De speler wijst zelf een startbaan aan. Geeft null als het gelukt is, anders de reden. */
  #naarBaan(v, naam) {
    if (naam === v.baan) return null; if (v.soort !== 'V' || !this.ground || !['gate', 'push', 'taxi'].includes(v.fase) || v.wachtOp != null || v.opBaan != null) return 'unable';
    const niet = this.#startNiet(v, naam); if (niet) return niet;
    const oprit = this.veld.oprit(naam), rijdt = v.fase === 'taxi' && v.ri < v.route.length, van = v.route[rijdt ? v.ri : Math.max(0, v.ri - 1)], pad = this.veld.route(van, oprit.n); if (!pad) return 'unable';
    v.route = rijdt ? [v.route[v.ri - 1], ...pad] : pad; v.ri = 1; v.oprit = oprit; v.baan = naam; v.vastVoor = null; v.kruisVrij.clear();
    const sids = this.veld.sids[naam] ?? []; v.sid = sids.length ? sids[Math.floor(this.kans() * sids.length)] : ''; this.actief.add(this.veld.kop(naam).baan); return null;
  }
  /** "Hold short of": stoppen voor een baan (tot "cross") of voor een taxibaan (tot "continue taxi"). */
  #kortvoor(v, o, ik) {
    if (!this.mijn(v) || !v.route) return { ok: false, zin: `Unable, ${ik}` };
    const zin = pilootZin(o, v, this);
    if (o.tb) {
      if (!this.ground || !['push', 'taxi', 'taxiin'].includes(v.fase)) return { ok: false, zin: `Unable, ${ik}` };
      if (!v.route.slice(v.ri).some(n => this.#aanTaxibaan(n, o.tb))) return { ok: false, zin: `Negative, ${taxibaanTekst(o.tb)} is not on our route, ${ik}` };
      v.vastVoor = { tb: o.tb }; return { ok: true, zin };
    }
    if (o.baan && o.baan === v.baan && v.soort === 'V' && ['push', 'taxi', 'wachtpunt'].includes(v.fase)) { v.vrij.oplijnen = v.vrij.start = false; return { ok: true, zin }; } // daar wacht hij toch al
    if (!this.ground || !['push', 'taxi', 'taxiin'].includes(v.fase)) return { ok: false, zin: `Unable, ${ik}` };
    const b = o.baan ? this.veld.kop(o.baan)?.baan ?? -1 : this.kruistNog(v);
    if (b < 0 || !v.route.slice(v.ri).some(n => this.veld.baanVan(n) === b)) return { ok: false, zin: `Negative, ${o.baan ? baanTekst(o.baan) : 'that runway'} is not on our route, ${ik}` };
    v.kruisVrij.delete(b); v.vastVoor = { baan: b }; return { ok: true, zin };
  }

  /* ── banen ── */
  /** Hoeveel meter rijdt deze vlucht over de baan waar hij voor staat? */
  overBaan(v, baan) { let m = 0; for (let i = v.ri; i < v.route.length - 1; i++) { if (this.veld.baanVan(v.route[i]) !== baan) break; const a = this.veld.punten[v.route[i]], b = this.veld.punten[v.route[i + 1]]; m += Math.hypot(a[0] - b[0], a[1] - b[1]); } return m; }
  /** Niemand op deze baan en geen aankomer binnen 3 NM, of verder weg als er een eind over de baan gereden wordt. */
  #rustigOp(baan, v) { const ruim = v ? Math.max(3 * NM, (this.overBaan(v, baan) / 7 + 40) * 75) : 3 * NM; return !this.vluchten.some(q => q.opBaan === baan || (q.fase === 'nadering' && this.veld.kop(q.baan).baan === baan && q.d < ruim) || (q !== v && q.fase === 'wachtpunt' && q.vrij.oplijnen && this.veld.kop(q.baan).baan === baan)); }

  /** Advies voor beginners: welke opdracht past nu, met de uitleg. { o: soort of null, tekst, waarden } */
  advies(v) {
    const kan = this.kan(v); if (!kan.length) return null; const w = { id: v.id };
    if (this.samen && kan[0] === 'over' && v.fase !== 'klim') return { o: 'over', tekst: 't_draagover', waarden: { ...w, o: this.naar(v) } };
    if (v.vraagt || (this.ground && !['nadering', 'wachtpunt', 'oplijnen', 'opbaan', 'startrol', 'klim'].includes(v.fase) && v.wachtOp == null)) {
      if (v.vraagt === 'push') { const q = this.vluchten.find(q => q !== v && !q.vraagt && ['taxi', 'taxiin'].includes(q.fase) && Math.hypot(q.x - v.x, q.y - v.y) < 260); return q ? { o: null, tekst: 't_pushwacht', waarden: { ...w, o: q.id } } : { o: 'push', tekst: 't_push', waarden: w }; }
      if (v.vraagt) return { o: v.vraagt === 'taxi' ? 'taxi' : 'binnen', tekst: v.vraagt === 'taxi' ? 't_taxi' : 't_binnen', waarden: { ...w, b: v.baan, g: v.gate } };
      return { o: null, tekst: 't_rijdt', waarden: w };
    }
    if (!this.tower) return { o: 'over', tekst: 't_toren', waarden: w };
    if (v.wachtOp != null) return this.#rustigOp(v.wachtOp, v) ? { o: 'kruisen', tekst: 't_kruisen', waarden: w } : null;
    const baan = this.veld.kop(v.baan).baan, op = this.vluchten.find(q => q !== v && (q.opBaan === baan || q.kruisVrij.has(baan) && q.wachtOp == null && q.route?.slice(q.ri, q.ri + 3).some(n => this.veld.baanVan(n) === baan)));
    if (v.fase === 'nadering') {
      if (v.vrij.landen) return op && v.d < NM ? { o: 'doorstart', tekst: 't_doorstart', waarden: w } : { o: null, tekst: 't_klaar', waarden: w };
      const voor = op ?? this.vluchten.find(q => q !== v && q.fase === 'nadering' && q.baan === v.baan && q.d < v.d);
      if (op?.fase === 'afrit' && op.opBaan === baan) return { o: 'landen', tekst: 't_landweg', waarden: { ...w, o: op.id } }; // hij is van de baan af voor dit toestel er is
      return !voor ? { o: 'landen', tekst: 't_landen', waarden: w } : v.d < NM ? { o: 'doorstart', tekst: 't_doorstart', waarden: w } : { o: v.door ? null : 'door', tekst: (voor.fase === 'nadering' ? 't_landna' : 't_landwacht') + (v.door ? '2' : ''), waarden: { ...w, o: voor.id } };
    }
    if (v.fase === 'klim') return { o: 'over', tekst: 't_over', waarden: w };
    if (v.vrij.start) return { o: null, tekst: 't_klaar', waarden: w };
    const komt = op ?? this.vluchten.find(q => q.fase === 'nadering' && this.veld.kop(q.baan).baan === baan && q.d < 4 * NM);
    return komt ? { o: null, tekst: 't_startwacht', waarden: { ...w, o: komt.id } } : { o: 'start', tekst: 't_start', waarden: w };
  }
  /** De hoeveelste is dit toestel om op zijn baan te landen? */
  nummer(v) { return 1 + this.vluchten.filter(q => q !== v && q.fase === 'nadering' && q.baan === v.baan && q.d < v.d).length; }
  #bezet(baan, behalve) { return this.vluchten.some(q => q !== behalve && q.opBaan === baan); }

  #doorstart(v, vanzelf, reden) {
    v.fase = 'doorstart'; v.vrij = {}; v.opBaan = null; v.door = false;
    if (vanzelf) { this.zeg(v, `Going around, ${roep(v)}`); this.telt('doorstart', v, reden); }
  }

  /* ── de klok ── */
  stap(dt) {
    this.tijd += dt;
    if (this.tijd >= this.volgendVertrek) { this.vertrek(); this.volgendVertrek = this.tijd + this.tussenV * (.6 + this.kans() * .8); }
    for (const [baan, t] of Object.entries(this.volgendeAankomst)) if (this.tijd >= t) {
      const dicht = this.vluchten.some(q => q.fase === 'nadering' && q.baan === baan && q.d > 8 * NM);
      if (!dicht) this.aankomst(baan);
      this.volgendeAankomst[baan] = this.tijd + (dicht ? 30 : this.tussenA * this.combinatie.landing.length * (.6 + this.kans() * .8));
    }
    for (const [i, q] of this.terug.entries()) if (this.tijd >= q.om) { this.terug.splice(i, 1); this.vluchten.push(q.v); this.aankomst(q.v.baan, 12 * NM, q.v); break; }
    if (!this.tower) this.#torenDoet();
    for (const v of [...this.vluchten]) { this.#beweeg(v, dt); if (v.vraagt) this.#duurt(v); if (v.meldt && this.tijd >= v.meldt) this.#meldtZich(v); }
    this.#bewaak();
  }

  /** Na een overdracht meldt de piloot zich op de nieuwe frequentie. */
  #meldtZich(v) {
    v.meldt = null; const ik = `${this.#station(v.bij === 'gnd' ? 'Ground' : 'Tower')}, ${roep(v)}`;
    this.zeg(v, v.vraagt === 'gate' ? `${ik}, request taxi to gate ${gateTekst(v.gate)}` : v.fase === 'wachtpunt' ? `${ik}, holding point ${baanTekst(v.baan)}, ready for departure` : `${ik}, taxiing to ${baanTekst(v.baan)}`);
  }

  /** Speelt de speler Ground, dan doet de computer de toren. */
  #torenDoet() {
    for (const v of this.vluchten) {
      if (!v.baan) continue; const baan = this.veld.kop(v.baan).baan;
      if (v.fase === 'nadering' && !v.vrij.landen && v.d < 4 * NM && !this.#bezet(baan, v)) v.vrij.landen = true;
      const vorig = this.laatsteStart[baan];
      if (v.fase === 'wachtpunt' && v.toren && !v.vrij.start && this.#rustigOp(baan) && (!vorig || this.tijd - vorig.t > (vorig.zog === 'H' ? 125 : 75))) v.vrij = { oplijnen: true, start: true };
    }
  }

  #beweeg(v, dt) {
    const veld = this.veld, k = v.baan && veld.kop(v.baan);
    switch (v.fase) {
      case 'gate': if (v.soort === 'V' && this.tijd >= v.klaarOm && !v.vraagt) { if (!this.ground) v.fase = 'push'; else if (veld.lijn(v.route[0], v.route[1])?.push) this.#vraag(v, 'push', `${this.#station('Ground')}, ${roep(v)}, gate ${gateTekst(v.gate)}, request push and start`); else this.#vraag(v, 'taxi', `${this.#station('Ground')}, ${roep(v)}, stand ${gateTekst(v.gate)}, request taxi`); } break;
      case 'push': {
        const stuk = veld.lijn(v.route[v.ri - 1], v.route[v.ri]);
        if (stuk?.push && v.ri < v.route.length - 1) this.#rijd(v, dt, PUSH, true);
        else { v.snelheid = 0; v.motoren ??= this.tijd + 45; if (this.tijd >= v.motoren && !v.vraagt) { if (this.ground) this.#vraag(v, 'taxi', `${roep(v)}, request taxi`); else v.fase = 'taxi'; } }
        break;
      }
      case 'taxi': case 'taxiin': case 'afrit': {
        if (v.vraagt || v.houd) { v.snelheid = 0; break; }
        if (v.voorrang) { const q = this.vlucht(v.voorrang), d = q ? Math.hypot(q.x - v.x, q.y - v.y) : Infinity; v.dichtst = Math.min(v.dichtst, d); if (d > Math.max(110, v.dichtst + 60) || (q?.vraagt)) v.voorrang = null; else { v.snelheid = 0; break; } }
        if (this.#rijd(v, dt, TAXI)) {
          if (v.fase === 'taxi') { v.fase = 'wachtpunt'; v.opFreq = this.tower || !v.toren; v.sinds = this.tijd; v.snelheid = 0; if (this.ground) this.telt('uit', v, 'r_uit'); this.zeg(v, `${this.positie === 'twr' ? this.#station() + ', ' : ''}${roep(v)}, holding point ${baanTekst(v.baan)}${this.tower && !(this.samen && v.bij === 'gnd') ? ', ready for departure' : ''}`); }
          else if (v.fase === 'afrit') { v.opBaan = null; v.fase = 'taxiin'; v.opFreq = this.ground; this.telt('landing', v, 'r_landing'); const g = veld.gates.find(q => q.naam === v.gate); v.route = g && veld.route(v.route[v.route.length - 1], g.n); v.ri = 1; if (!v.route) this.#weg(v); else if (this.ground) this.#vraag(v, 'gate', `${this.positie === 'gnd' ? this.#station('Ground') + ', ' : ''}${roep(v)}, ${baanTekst(v.baan)} vacated${this.samen && v.bij === 'twr' ? '' : `, request taxi to gate ${gateTekst(v.gate)}`}`); }
          else { if (this.ground) this.telt('binnen', v, 'r_binnen'); this.#weg(v); }
        }
        break;
      }
      case 'wachtpunt':
        if (v.vrij.oplijnen) { v.fase = 'oplijnen'; v.opBaan = k.baan; v.lijn = [veld.punten[v.oprit.op].slice(0, 2), this.#opAs(k, v.oprit, 60)]; v.li = 0; }
        else if (this.tower || !v.toren) this.#duurt(v);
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
          if (this.regel.zog && vorig && this.tijd - vorig.t < (vorig.zog === 'H' && v.zog !== 'H' ? 120 : 60)) this.telt('zog', v, vorig.zog === 'H' && v.zog !== 'H' ? 'r_zog' : 'r_tekort');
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
        if (v.opBaan != null && (v.hoogte > 300 || this.#langs(v, k) > k.lengte)) { v.opBaan = null; if (v.fase === 'klim') this.telt('vertrek', v, 'r_vertrek'); }
        if (v.fase === 'klim' && v.hoogte > 2000 && v.opFreq && !v.gevraagd) { v.gevraagd = true; this.zeg(v, `${roep(v)}, passing two thousand feet`); }
        if (v.fase === 'doorstart' && v.hoogte > 2500) { this.#weg(v); this.terug.push({ om: this.tijd + 240, v }); }
        else if (this.#langs(v, k) > k.lengte + 12 * NM) { if (v.fase === 'klim' && v.opFreq && this.tower) this.telt('vergeten', v, 'r_vergeten'); this.#weg(v); }
        break;
      }
      case 'nadering': {
        v.d -= v.snelheid * dt; this.#opNadering(v, k);
        if (!v.geroepen && v.d < 9 * NM) { v.geroepen = true; v.opFreq = this.tower; this.zeg(v, `${this.#station()}, ${roep(v)}, ILS ${baanTekst(v.baan)}`); }
        if (!v.kort && v.d < 2 * NM && !v.vrij.landen) { v.kort = true; this.zeg(v, `${roep(v)}, short final ${baanTekst(v.baan)}`); }
        // Draait de voorste net van de baan af, dan vliegt de piloot door en beslist hij vlak voor de drempel
        const bijnaVrij = v.vrij.landen && this.vluchten.some(q => q !== v && q.opBaan === k.baan && q.fase === 'afrit');
        if (v.d < (bijnaVrij ? .15 : .5) * NM && !v.beslist) {
          if (!v.vrij.landen) this.#doorstart(v, true, 'r_geenklaring');
          else if (this.#bezet(k.baan, v)) this.#doorstart(v, true, 'r_bezet');
          else v.beslist = true;
        }
        if (v.fase === 'nadering' && v.d <= 0) { v.fase = 'landing'; v.opBaan = k.baan; v.hoogte = 0; v.snelheid = 135 * KT; v.afrit = null; }
        break;
      }
      case 'landing': {
        const s = this.#langs(v, k);
        v.afrit ??= veld.afritten(v.baan).find(a => a.d > s + (v.snelheid ** 2 - 15 ** 2) / (2 * 1.8) + 150) ?? veld.afritten(v.baan).at(-1);
        v.snelheid = Math.max(15, Math.min(v.snelheid, v.afrit ? Math.max(24, Math.sqrt(225 + 3 * Math.max(0, v.afrit.d - 30 - s))) : Infinity), v.snelheid - 1.8 * dt); if (v.afrit && v.afrit.d - s < 130) v.snelheid = Math.max(15, v.snelheid - 1.8 * dt); v.x += k.dx * v.snelheid * dt; v.y += k.dy * v.snelheid * dt;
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
      const vast = v.vastVoor?.baan === baan;
      if (!vast && this.actief.has(baan) && !v.kruisVrij.has(baan) && (this.regel.zelfKruisen || !this.tower)) { if (!this.#rustigOp(baan, v)) { v.snelheid = 0; return false; } }
      else if ((vast || this.actief.has(baan)) && !v.kruisVrij.has(baan)) {
        v.snelheid = 0;
        if (v.wachtOp !== baan) { v.wachtOp = baan; v.opFreq = true; v.sinds = this.tijd; v.terugrij = this.overBaan(v, baan) > 350; this.zeg(v, `${this.positie === 'twr' ? this.#station() + ', ' : ''}${roep(v)}, holding short ${baanTekst(veld.banen[baan].a)}, request ${v.terugrij ? 'backtrack' : 'crossing'}`); }
        return false;
      }
      v.opBaan = baan; v.kruist = true;
    }
    const [tx, ty] = veld.punten[doel], dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
    // Stoppen voor een taxibaan, een stuk voor het kruispunt
    if (v.vastVoor?.tb && d < 60 && this.#aanTaxibaan(doel, v.vastVoor.tb) && veld.lijn(v.route[v.ri - 1], doel)?.naam !== v.vastVoor.tb) { const tb = v.vastVoor.tb; v.vastVoor = null; v.houd = true; v.snelheid = 0; this.zeg(v, `${roep(v)}, holding short of ${taxibaanTekst(tb)}`); return false; }
    const richting = Math.atan2(dx, dy) * 180 / Math.PI;
    if (d > 1) v.koers = achteruit ? (richting + 180) % 360 : richting;
    // Staat er iemand in de weg?
    // In de rij achter iemand wacht hij gewoon. Tegenliggers en kruisend verkeer op een smalle baan laten elkaar na even wachten door, zodat niets vastloopt
    const weg = !achteruit && this.#inDeWeg(v, richting);
    if (weg) { v.stil += dt; const h = Math.abs(((weg.koers - richting + 540) % 360) - 180); if (v.stil < Math.min(v.fase === 'afrit' ? 12 : Infinity, h > 120 ? 15 : h < 50 && (weg.vraagt || weg.houd || weg.voorrang || weg.wachtOp != null || weg.fase === 'wachtpunt') ? 600 : h < 50 ? 90 : 60)) { v.snelheid = 0; return false; } v.snelheid = Math.max(v.snelheid, 4); } else v.stil = Math.max(0, v.stil - dt * 3);
    v.snelheid = Math.min(max, v.snelheid + 1.2 * dt);
    const s = v.snelheid * dt;
    if (d <= s) {
      v.x = tx; v.y = ty; v.ri++;
      if (v.kruist && veld.baanVan(doel) < 0) { v.kruisVrij.delete(v.opBaan); v.opBaan = null; v.kruist = false; if (v.fase !== 'afrit') v.opFreq = this.ground && !v.toren; }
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
      if (Math.abs(h) < 50) return q;
    }
    return null;
  }
  #weg(v) { const i = this.vluchten.indexOf(v); if (i >= 0) this.vluchten.splice(i, 1); }

  /** Twee toestellen tegelijk op één baan waarvan er één hard gaat: een baanincident. */
  #bewaak() {
    const per = new Map();
    for (const v of this.vluchten) if (v.opBaan != null) (per.get(v.opBaan) ?? per.set(v.opBaan, []).get(v.opBaan)).push(v);
    for (const [baan, l] of per) {
      // Alleen gevaarlijk als er iemand vóór het snelle toestel op de baan is; erachter oplijnen mag
      const hard = l.filter(v => v.snelheid > 25 && ['startrol', 'landing', 'klim'].includes(v.fase)); if (!hard.some(v => { const k = this.veld.kop(v.baan), s = this.#langs(v, k); return l.some(q => q !== v && q.hoogte < 300 && this.#langs(q, k) > s - 30); })) continue;
      const sleutel = l.map(v => v.id).sort().join('+'); if (this.gemeld.has(sleutel)) continue;
      this.gemeld.add(sleutel); this.telt('incident', l[0], 'r_incident', { b: this.veld.baanNaam(baan), ids: l.map(v => v.id).join(', ') });
    }
  }
}

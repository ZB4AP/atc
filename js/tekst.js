/* Cijfers, spelalfabet, roepnamen en zinnen voor de radio. Kent geen scherm en draait ook in Node. */

export const CIJFER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'];
export const ALFABET = { A: 'alfa', B: 'bravo', C: 'charlie', D: 'delta', E: 'echo', F: 'foxtrot', G: 'golf', H: 'hotel', I: 'india', J: 'juliett', K: 'kilo', L: 'lima', M: 'mike',
  N: 'november', O: 'oscar', P: 'papa', Q: 'quebec', R: 'romeo', S: 'sierra', T: 'tango', U: 'uniform', V: 'victor', W: 'whiskey', X: 'x-ray', Y: 'yankee', Z: 'zulu' };
const ZIJDE = { L: 'left', R: 'right', C: 'center' };

/** "1234" of "12A" voluit: "one two three four", "one two alfa". */
export const spel = s => [...String(s).toUpperCase().replace(/-/g, '')].map(c => CIJFER[c] ?? ALFABET[c] ?? c).join(' ');

/** "18R" → "one eight right" */
export const baanVoluit = b => { const m = /^(\d+)([LRC]?)$/.exec(b); return m ? spel(m[1]) + (m[2] ? ' ' + ZIJDE[m[2]] : '') : b; };

/** Roepnaam zoals hij klinkt: "KLM one two three four" */
export const roepVoluit = v => `${v.roep} ${spel(v.nr)}`;

/** Wind voor de radio. Onder 3 knopen is het "calm". */
export function windVoluit(w) {
  if (!w || w.kt < 3) return 'wind calm';
  const r = w.vrb ? 'variable' : spel(String(Math.round(w.richting / 10) * 10 % 360 || 360).padStart(3, '0')) + ' degrees';
  return `wind ${r} ${spel(w.kt)} knots` + (w.vlaag ? ` gusting ${spel(w.vlaag)}` : '');
}

/** Frequentie: "121.205" → "one two one decimal two zero five" (VS: "point"). */
export const freqVoluit = (f, regio = 'eu') => String(f).replace(/0+$/, '').replace(/\.$/, '.0').split('.').map(spel).join(regio === 'us' ? ' point ' : ' decimal ');

/* Radiozinnen hebben twee vormen: geschreven ("KLM94X, runway 06") en gesproken ("KLM niner four x-ray, runway zero six").
 * Ze zitten samen in één tekst; schrijf() en spreek() halen de goede vorm eruit. */
const dubbel = (geschreven, gesproken) => `\u0001${geschreven}\u0002${gesproken}\u0003`;
export const schrijf = z => z.replace(/\u0001(.*?)\u0002.*?\u0003/g, '$1');
export const spreek = z => z.replace(/\u0001.*?\u0002(.*?)\u0003/g, '$1').replace(/\bKLM\b/g, 'K L M').replace(/\bILS\b/g, 'I L S');

export const roep = v => dubbel(v.id, roepVoluit(v));
export const baanTekst = b => 'runway ' + dubbel(b, baanVoluit(b));
export const gateTekst = g => g ? dubbel(g, spel(g)) : 'the apron';
export const windTekst = w => !w || w.kt < 3 ? 'wind calm' : dubbel(`wind ${w.vrb ? 'variable' : String(w.richting).padStart(3, '0') + '°'} ${w.kt} kt${w.vlaag ? ' gusting ' + w.vlaag : ''}`, windVoluit(w));
/** Een taxibaan: geschreven als B5, uitgesproken als "bravo five". */
export const taxibaanTekst = tb => 'taxiway ' + dubbel(tb, spel(tb));
const kortTekst = (o, v, w) => o.tb ? taxibaanTekst(o.tb) : baanTekst(o.baan ?? w.veld?.banen[w.kruistNog?.(v)]?.a ?? v.baan);
const viaTekst = (v, w) => { const l = w.via?.(v) ?? []; return l.length ? ' via ' + dubbel(l.join(', '), l.map(spel).join(', ')) : ''; };
/** Hoogte en koers: geschreven als getal, uitgesproken zoals op de radio. */
export const voetTekst = n => { const d = Math.floor(n / 1000), h = Math.round(n % 1000 / 100); return dubbel(`${n} feet`, `${[d && spel(d) + ' thousand', h && spel(h) + ' hundred'].filter(Boolean).join(' ')} feet`); };
export const koersTekst = g => { const s = String(g).padStart(3, '0'); return 'heading ' + dubbel(s, spel(s)); };
export const knopenTekst = n => dubbel(`${n} knots`, `${spel(n)} knots`);
const stationFreq = (o, wereld) => { const f = wereld.veld.freq[{ departure: 'dep', tower: 'twr', ground: 'gnd', approach: 'app' }[o.naar]] ?? ''; return dubbel(f, freqVoluit(f, wereld.regio)); };

/** ", number two" als er nog iemand voor hem landt. */
const nummerTekst = (v, wereld) => { const n = wereld.nummer?.(v) ?? 1; return n > 1 ? `, number ${CIJFER[n] ?? n}` : ''; };
/** Wat de verkeersleider zegt bij een opdracht. */
export function atcZin(o, v, wereld) {
  const baan = baanTekst(o.baan ?? v.baan), wind = windTekst(wereld.weer.wind);
  switch (o.soort) {
    case 'oplijnen': return `${baan}, line up and wait`;
    case 'start': return `${wind}, ${baan}, cleared for take-off`;
    case 'landen': return `${wind}, ${baan}, cleared to land`;
    case 'door': return `continue approach${nummerTekst(v, wereld)}`;
    case 'koers': return `${o.kant ? `turn ${o.kant} ` : 'fly '}${koersTekst(o.graden)}`;
    case 'hoogte': return `${o.voet > v.hoogte ? 'climb' : 'descend'} ${wereld.regio === 'us' ? 'and maintain' : 'to'} ${voetTekst(o.voet)}`;
    case 'snelheid': return `${o.knopen > v.snelheid / .5144 ? 'increase' : 'reduce'} speed ${knopenTekst(o.knopen)}`;
    case 'ils': return `cleared ILS approach ${baan}`;
    case 'doorstart': return 'go around';
    case 'push': return `push and start approved${o.baan && o.baan !== v.baan ? `, expect ${baan}` : ''}`;
    case 'verwacht': return `expect ${baan}`;
    case 'taxi': return `taxi to holding point ${baan}${o.baan && o.baan !== v.baan ? '' : viaTekst(v, wereld)}`;
    case 'binnen': return `taxi to gate ${gateTekst(v.gate)}${viaTekst(v, wereld)}`;
    case 'verder': return 'continue taxi';
    case 'voorrang': { const q = wereld.vlucht?.(o.id) ?? wereld.buur?.(v); return q ? `give way to ${roep(q)}` : 'give way'; }
    case 'kruisen': return v.terugrij ? `backtrack ${baan} approved` : `cross ${baan}`;
    case 'wacht': return 'hold position';
    case 'kortvoor': return `hold short of ${kortTekst(o, v, wereld)}`;
    case 'stop': return wereld.regio === 'us' ? 'cancel take-off clearance' : 'stop immediately';
    case 'over': return `contact ${o.naar} ${stationFreq(o, wereld)}`;
  }
  return '';
}

/** Wat de piloot teruglezt. */
export function pilootZin(o, v, wereld) {
  const baan = baanTekst(o.baan ?? v.baan), ik = roep(v);
  switch (o.soort) {
    case 'oplijnen': return `Line up and wait ${baan}, ${ik}`;
    case 'start': return `Cleared for take-off ${baan}, ${ik}`;
    case 'landen': return `Cleared to land ${baan}, ${ik}`;
    case 'door': return `Continue approach${nummerTekst(v, wereld)}, ${ik}`;
    case 'koers': return `${o.kant ? o.kant[0].toUpperCase() + o.kant.slice(1) + ' ' : ''}${koersTekst(o.graden)}, ${ik}`;
    case 'hoogte': return `${o.op ? 'Climb' : 'Descend'} ${voetTekst(o.voet)}, ${ik}`;
    case 'snelheid': return `Speed ${knopenTekst(o.knopen)}, ${ik}`;
    case 'ils': return `Cleared ILS ${baan}, ${ik}`;
    case 'doorstart': return `Going around, ${ik}`;
    case 'push': return `Push and start approved, ${ik}`;
    case 'verwacht': return `Expecting ${baan}, ${ik}`;
    case 'taxi': return `Taxi to holding point ${baan}${viaTekst(v, wereld)}, ${ik}`;
    case 'binnen': return `Taxi to gate ${gateTekst(v.gate)}${viaTekst(v, wereld)}, ${ik}`;
    case 'verder': return `Continue taxi, ${ik}`;
    case 'voorrang': { const q = wereld.vlucht?.(o.id); return `Giving way${q ? ` to ${roep(q)}` : ''}, ${ik}`; }
    case 'kruisen': return `${v.terugrij ? 'Backtracking' : 'Crossing'} ${baan}, ${ik}`;
    case 'wacht': return `Holding position, ${ik}`;
    case 'kortvoor': return `Hold short of ${kortTekst(o, v, wereld)}, ${ik}`;
    case 'stop': return `Stopping, ${ik}`;
    case 'over': return `${o.naar[0].toUpperCase() + o.naar.slice(1)} ${stationFreq(o, wereld)}, ${ik}, bye`;
  }
  return `Say again, ${ik}`;
}

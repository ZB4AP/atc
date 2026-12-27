/* Cijfers, spelalfabet, roepnamen en zinnen voor de radio. Kent geen scherm en draait ook in Node. */

export const CIJFER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'];
export const ALFABET = { A: 'alfa', B: 'bravo', C: 'charlie', D: 'delta', E: 'echo', F: 'foxtrot', G: 'golf', H: 'hotel', I: 'india', J: 'juliett', K: 'kilo', L: 'lima', M: 'mike',
  N: 'november', O: 'oscar', P: 'papa', Q: 'quebec', R: 'romeo', S: 'sierra', T: 'tango', U: 'uniform', V: 'victor', W: 'whiskey', X: 'x-ray', Y: 'yankee', Z: 'zulu' };
const ZIJDE = { L: 'left', R: 'right', C: 'center' };

/** "1234" of "12A" voluit: "one two three four", "one two alfa". */
export const spel = s => [...String(s).toUpperCase()].map(c => CIJFER[c] ?? ALFABET[c] ?? c).join(' ');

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

/** Wat de verkeersleider zegt bij een opdracht, per regio. De speler ziet dit als voorbeeld en bij een knop. */
export function atcZin(o, v, wereld) {
  const r = wereld.regio, baan = 'runway ' + baanVoluit(o.baan ?? v.baan), wind = windVoluit(wereld.weer.wind);
  switch (o.soort) {
    case 'oplijnen': return `${baan}, line up and wait`;
    case 'start': return `${wind}, ${baan}, cleared for take-off`;
    case 'landen': return `${wind}, ${baan}, cleared to land`;
    case 'door': return 'continue approach';
    case 'doorstart': return 'go around';
    case 'kruisen': return `cross ${baan}`;
    case 'wacht': return 'hold position';
    case 'stop': return r === 'us' ? 'cancel take-off clearance' : 'stop immediately';
    case 'over': return `contact ${o.naar} ${freqVoluit(wereld.veld.freq[{ departure: 'dep', ground: 'gnd', approach: 'app' }[o.naar]] ?? '', r)}`;
  }
  return '';
}

/** Wat de piloot teruglezt. */
export function pilootZin(o, v, wereld) {
  const baan = 'runway ' + baanVoluit(o.baan ?? v.baan), ik = roepVoluit(v);
  switch (o.soort) {
    case 'oplijnen': return `Line up and wait ${baan}, ${ik}`;
    case 'start': return `Cleared for take-off ${baan}, ${ik}`;
    case 'landen': return `Cleared to land ${baan}, ${ik}`;
    case 'door': return `Continue approach, ${ik}`;
    case 'doorstart': return `Going around, ${ik}`;
    case 'kruisen': return `Crossing ${baan}, ${ik}`;
    case 'wacht': return `Holding position, ${ik}`;
    case 'stop': return `Stopping, ${ik}`;
    case 'over': return `${o.naar[0].toUpperCase() + o.naar.slice(1)} ${freqVoluit(wereld.veld.freq[{ departure: 'dep', ground: 'gnd', approach: 'app' }[o.naar]] ?? '', wereld.regio)}, ${ik}, bye`;
  }
  return `Say again, ${ik}`;
}

/** Zin voor de stem: afkortingen die een stem verkeerd uitspreekt voluit. */
export const voorStem = t => t.replace(/\bKLM\b/g, 'K L M').replace(/\bILS\b/g, 'I L S').replace(/\bniner\b/g, 'niner');

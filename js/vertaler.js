/* Vertaalt een getypte of gesproken zin naar een vlucht en opdrachten. Kent geen scherm en draait ook in Node.
 * Een spraakherkenner schrijft cijfers en roepnamen op allerlei manieren ("kay el em won too tree"); dit legt de zin
 * naast de vluchten die nu op de frequentie zitten en naast de opdrachten die bestaan. */

const GETAL = { zero: 0, oh: 0, o: 0, one: 1, won: 1, wan: 1, two: 2, to: 2, too: 2, tu: 2, three: 3, tree: 3, free: 3, four: 4, for: 4, fower: 4, fore: 4, five: 5, fife: 5,
  six: 6, sicks: 6, seven: 7, eight: 8, ate: 8, ait: 8, nine: 9, niner: 9, nina: 9, miner: 9 };
/* Deze woorden zijn alleen een cijfer als er een cijfer naast staat: "cleared to land" blijft staan, "two to four" niet. */
const TWIJFEL = new Set(['to', 'too', 'tu', 'for', 'fore', 'oh', 'o', 'won', 'wan', 'ate', 'ait', 'free', 'tree', 'miner', 'nina', 'sicks']);
const TIENTAL = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const LETTER = { alfa: 'A', alpha: 'A', bravo: 'B', charlie: 'C', delta: 'D', echo: 'E', foxtrot: 'F', golf: 'G', hotel: 'H', india: 'I', juliett: 'J', juliet: 'J', kilo: 'K', lima: 'L',
  mike: 'M', november: 'N', oscar: 'O', papa: 'P', quebec: 'Q', romeo: 'R', sierra: 'S', tango: 'T', uniform: 'U', victor: 'V', whiskey: 'W', whisky: 'W', xray: 'X', yankee: 'Y', zulu: 'Z' };

/** Kleine letters, geen leestekens, losse woorden. "KLM1234" en "24R" blijven één woord. */
export const woorden = zin => zin.toLowerCase().replace(/x-ray/g, 'xray').replace(/take[\s-]+off/g, 'takeoff').replace(/line[\s-]+up/g, 'lineup').replace(/push[\s-]+back/g, 'pushback').replace(/\b(taxi|taxe|taxy|texi)\b/g, 'taxi').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

/** Zet getalwoorden om in cijfers. Geeft per woord { w, c }: c is het cijfer of de cijfers als tekst, of null. */
export function cijfers(l) {
  const zeker = l.map(w => /^\d+$/.test(w) || (w in GETAL && !TWIJFEL.has(w)) || w in TIENTAL);
  return l.map((w, i) => {
    if (/^\d+$/.test(w)) return { w, c: w };
    if (w in TIENTAL) return { w, c: String(TIENTAL[w]) };
    if (w in GETAL && (!TWIJFEL.has(w) || zeker[i - 1] || zeker[i + 1])) return { w, c: String(GETAL[w]) };
    return { w, c: null };
  });
}

/** Aantal bewerkingen om a in b te veranderen. */
export function afstand(a, b) {
  let rij = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const nu = [i]; for (let j = 1; j <= b.length; j++) nu[j] = Math.min(rij[j] + 1, nu[j - 1] + 1, rij[j - 1] + (a[i - 1] !== b[j - 1])); rij = nu; }
  return rij[b.length];
}

/** Leest vanaf plek i het nummerdeel van een roepnaam: cijfers en letters van het spelalfabet. Geeft [tekst, volgende plek]. */
function nummer(t, i, ruim = false) {
  let s = '';
  for (; i < t.length; i++) {
    const w = t[i].w, c = t[i].c ?? (ruim && w in GETAL ? String(GETAL[w]) : null);
    if (c !== null) {
      // "twenty" gevolgd door "four" is 24
      if (w in TIENTAL && TIENTAL[w] >= 20 && t[i + 1]?.c?.length === 1 && !(t[i + 1].w in TIENTAL) && !/^\d+$/.test(t[i + 1].w)) { s += String(TIENTAL[w] + +t[i + 1].c); i++; } else s += c;
    } else if (w in LETTER && s) s += LETTER[w];
    else if (/^[a-z]$/.test(w) && s && w !== 'a') s += w.toUpperCase();
    else break;
  }
  return [s, i];
}

/**
 * Zoekt de vlucht waar de zin mee begint.
 * vluchten: [{ id: 'KLM1234', maat: 'KLM', nr: '1234', roep: 'KLM' }]
 * Geeft { vlucht, na, zeker } of null. na = plek van het eerste woord na de roepnaam.
 */
export function vindVlucht(l, vluchten) {
  if (!l.length) return null;
  // Getypt: "klm1234" of het begin ervan, mits dat maar bij één vlucht past
  const eerst = l[0].toUpperCase(), precies = vluchten.find(v => v.id === eerst);
  if (precies) return { vlucht: precies, na: 1, zeker: 1 };
  if (/^[A-Z]{2,3}\d/.test(eerst)) { const p = vluchten.filter(v => v.id.startsWith(eerst)); if (p.length === 1) return { vlucht: p[0], na: 1, zeker: .9 }; }

  const t = cijfers(l); let best = null;
  for (const v of vluchten) {
    const naam = woorden(v.roep), kort = v.maat.toLowerCase();
    // Waar begint het nummer als de naam klopt? Probeer: de naam voluit, de drie letters los, de drie letters aaneen.
    const kansen = [];
    for (let p = 0; p <= Math.min(2, l.length - 1); p++) {
      const stuk = l.slice(p, p + naam.length).join('');
      const fout = afstand(stuk, naam.join(''));
      if (stuk && fout <= Math.max(1, Math.floor(naam.join('').length / 4))) kansen.push([p + naam.length, 1 - fout * .15]);
      if (l[p] === kort) kansen.push([p + 1, 1]);
      const los = l.slice(p, p + kort.length).map(w => LETTER[w] ?? (w.length === 1 ? w.toUpperCase() : '?')).join('');
      if (los === v.maat) kansen.push([p + kort.length, 1]);
    }
    for (const [vanaf, w] of kansen) {
      // Direct na de naam is "won too tree for" een nummer, ook zonder zeker cijfer ernaast
      let eind = -1;
      for (let j = vanaf + 1; j <= t.length && eind < 0; j++) { const s = nummer(t.slice(0, j), vanaf, true); if (s[1] < j) break; if (s[0] === v.nr) eind = j; }
      const [nr, na] = eind > 0 ? [v.nr, eind] : nummer(t, vanaf);
      if (!nr) continue;
      const f = afstand(nr, v.nr), s = nr === v.nr ? w : f === 1 && v.nr.length >= 3 ? w * .6 : 0;
      if (s > (best?.zeker ?? 0)) best = { vlucht: v, na, zeker: s };
    }
  }
  if (best) {
    // Twee vluchten die even goed passen: dan is het onduidelijk
    return best.zeker >= .5 ? best : null;
  }
  // Naam niet verstaan, nummer wel: goed als het maar bij één vlucht hoort
  for (let p = 0; p <= Math.min(3, l.length - 1); p++) {
    const [nr, na] = nummer(t, p);
    if (nr.length >= 2) { const m = vluchten.filter(v => v.nr === nr); return m.length === 1 ? { vlucht: m[0], na, zeker: .7 } : null; }
  }
  return null;
}

/** Getal in een stuk zin: "three thousand five hundred", "two four zero", "3000". */
export function getal(l) {
  let som = 0, deel = '', iets = false;
  for (const { w, c } of cijfers(l)) {
    if (w === 'thousand' || w === 'hundred') { som += +(deel || 1) * (w === 'thousand' ? 1000 : 100); deel = ''; iets = true; } else if (c !== null) { deel += c; iets = true; } else if (iets) break;
  }
  return iets ? som + +(deel || 0) : null;
}

/** Opdrachten: [soort, patroon]. De volgorde telt: "cancel take-off" moet vóór "take-off". */
const PATROON = [
  ['ils', /\bclear(ed)?( for| to| 4| 2)?( the)? (i ?l ?s|ils|approach)( approach)?( runway)?\b/],
  ['koers', /\b((turn |fly |continue )?(left |right )?(to )?(present )?heading|turn (left|right))\b/],
  ['hoogte', /\b(descend|climb|maintain)( and maintain)?( to| 2)?( altitude)?\b/],
  ['snelheid', /\b(reduce|increase|maintain)?( to)? ?speed( to)?\b/],
  ['stop', /\b(cancel (the )?takeoff( clearance)?|stop immediately|abort( takeoff)?|reject takeoff)\b/],
  ['start', /\b(clear(ed)?( for| 4)?( immediate)? takeoff|cleared takeoff|cto)\b/],
  ['oplijnen', /\b(lineup( and wait)?|line a pen wait|luaw|lu)\b/],
  ['landen', /\b(clear(ed)?( to| 2| too)? land(ing)?|clear the land|ctl)\b/],
  ['doorstart', /\b(go around|go round|goaround|ga)\b/],
  ['push', /\b(push(back)?( and)?( start( ?up)?)? (is )?approved|approved( for)? push(back)?|clear(ed)? (for|4|to|2) push(back)?|pb)\b/],
  ['verder', /\b(continue taxi(ing)?|resume taxi(ing)?)\b/],
  ['voorrang', /\b(give way|yield)( (to|2|too))?\b/],
  ['binnen', /\btaxi (to|2|too) (the |your )?(gate|stand|terminal|ramp|apron|parking)\b/],
  ['taxi', /\btaxi\b/],
  ['door', /\b(continue( approach)?|ca)\b/],
  ['kruisen', /\b(cross(ing)?|x|back ?track(ing)?)\b/],
  ['verwacht', /\b(expect(ing)?|plan for|departure from|departing from)\b/],
  ['kortvoor', /\b(hold|holding|whole|old) short( of)?\b/],
  ['wacht', /\b(hold position|hold|hp)\b/],
  ['over', /\b(contact|monitor)\s+(departure|ground|approach|arrival|radar|tower)\b/]
];

/** Baan in de zin: "runway two four", "runway 18 right", "runway 6". Geeft de naam zoals in het veld, of null. */
export function vindBaan(t, banen) {
  for (let i = 0; i < t.length; i++) {
    if (t[i].w !== 'runway' && t[i].w !== 'rwy') { const m = /^(\d{1,2})([lrc])$/.exec(t[i].w); if (m && i && ['runway', 'rwy'].includes(t[i - 1].w)) continue; if (!m) continue; }
    let j = t[i].w === 'runway' || t[i].w === 'rwy' ? i + 1 : i, nr = '', zij = '';
    const heel = /^(\d{1,2})([lrc])$/.exec(t[j]?.w ?? '');
    if (heel) { nr = heel[1]; zij = heel[2].toUpperCase(); }
    else {
      while (t[j]?.c != null && nr.length < 2) { nr += t[j].c; j++; }
      const z = t[j]?.w; zij = { left: 'L', right: 'R', center: 'C', centre: 'C', l: 'L', r: 'R', c: 'C', lima: 'L', romeo: 'R', charlie: 'C' }[z] ?? '';
    }
    if (!nr) continue;
    const naam = nr.slice(0, 2).padStart(2, '0') + zij;
    return banen.includes(naam) ? naam : banen.find(b => b === naam.replace(/^0/, '')) ?? naam;
  }
  return null;
}

/** De taxibanen na "via": "via alfa bravo five" wordt A en B5, als het veld die namen kent. */
export function vindVia(l, namen) {
  const i = l.indexOf('via'); if (i < 0 || !namen.length) return [];
  let s = ''; for (const w of l.slice(i + 1)) { if (['cross', 'crossing', 'hold', 'runway', 'then', 'give', 'gate', 'to'].includes(w)) break; const q = LETTER[w] ?? (w in GETAL ? String(GETAL[w]) : w in TIENTAL ? String(TIENTAL[w]) : /^[a-z]{1,2}\d{0,2}$|^\d{1,2}$/.test(w) ? w.toUpperCase() : ''); s += q; }
  const uit = []; for (let p = 0; p < s.length;) { const n = [4, 3, 2, 1].map(k => s.slice(p, p + k)).find(q => namen.includes(q)); if (n) { uit.push(n); p += n.length; } else p++; }
  return uit;
}

/**
 * Vertaalt een zin.
 * Geeft { vlucht, opdrachten: [{ soort, baan?, naar? }], wind, tekst } of { fout: 'roepnaam' | 'opdracht', vlucht?, tekst }.
 */
export function vertaal(zin, vluchten, banen = [], namen = []) {
  const l = woorden(zin), tekst = l.join(' ');
  const v = vindVlucht(l, vluchten);
  if (!v) return { fout: 'roepnaam', tekst };
  const rest = l.slice(v.na), t = cijfers(rest), plat = t.map(q => q.c !== null && TWIJFEL.has(q.w) ? q.c : q.w).join(' ');
  // De baan van de klaring zelf, dus niet die na "cross" of "hold short of"
  const baan = vindBaan(cijfers(plat.replace(/\b(cross(ing)?|expect(ing)?|plan for|(hold|holding|whole|old) short)\b.*?(?=\b(taxi|contact|lineup|line|cleared?|then)\b|$)/g, ' ').split(' ').filter(Boolean)), banen), gevonden = [];
  let over = plat;
  for (const [soort, re] of PATROON) {
    const m = re.exec(over); if (!m) continue;
    const o = { soort, plek: plat.indexOf(m[0]) };
    if (soort === 'kortvoor') {
      const na = plat.slice(o.plek + m[0].length).trim().split(' ').filter(w => !['of', 'the', 'taxiway', 'taxi', 'way'].includes(w)), b = vindBaan(cijfers(/^\d/.test(na[0]) ? ['runway', ...na] : na.slice(0, 5)), banen), tb = na[0] === 'runway' || na[0] === 'rwy' || b ? null : vindVia(['via', ...na], namen)[0] ?? (LETTER[na[0]] || null);
      if (b) o.baan = b; else if (tb) o.tb = tb; else o.soort = 'wacht'; const dubbelop = o.soort === 'wacht' && gevonden.some(q => q.soort === 'taxi'); // "taxi to runway 24, hold short" is één klaring
      if (!dubbelop) gevonden.push(o); over = over.replace(m[0], ' '.repeat(m[0].length)); continue;
    }
    if (['koers', 'hoogte', 'snelheid'].includes(soort)) {
      const eind = o.plek + m[0].length, n = getal(plat.slice(eind).trim().split(' ')); if (n === null) continue;
      if (soort === 'koers') { o.graden = n; const k = /left|right/.exec(m[0]); if (k) o.kant = k[0]; } else if (soort === 'hoogte') o.voet = n < 200 ? n * 100 : n; else o.knopen = n;
    }
    if (soort === 'voorrang') { const w = plat.slice(o.plek + m[0].length).trim().split(' '), q = vindVlucht(w, vluchten.filter(q => q !== v.vlucht)); if (q) o.id = q.vlucht.id; } if (soort === 'over') o.naar = m[2] === 'radar' || m[2] === 'arrival' ? 'approach' : m[2];
    if (soort === 'verwacht') { o.baan = vindBaan(cijfers(plat.slice(o.plek).split(' ')), banen); if (!o.baan) continue; }
    if (soort === 'kruisen') { const b = vindBaan(cijfers(plat.slice(o.plek).split(' ')), banen); if (b) o.baan = b; }
    if (baan && !o.baan && !['koers', 'hoogte', 'snelheid'].includes(soort) && soort !== 'over' && soort !== 'door' && soort !== 'doorstart') o.baan = baan;
    if (soort === 'taxi' || soort === 'binnen') { const via = vindVia(rest, namen); if (via.length) o.via = via; }
    gevonden.push(o); over = over.replace(m[0], ' '.repeat(m[0].length));
  }
  if (!gevonden.length) return { fout: 'opdracht', vlucht: v.vlucht, tekst };
  gevonden.sort((a, b) => a.plek - b.plek);
  return { vlucht: v.vlucht, zeker: v.zeker, meteen: gevonden[0].plek === 0, opdrachten: gevonden.map(({ plek, ...o }) => o), wind: /\bwind\b/.test(plat), tekst };
}

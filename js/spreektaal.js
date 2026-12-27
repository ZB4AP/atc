/* Alles wat de verkeersleider op dit moment kan zeggen, als net voor klank.js: de roepnamen van de vluchten op de frequentie,
 * de banen, gates en taxibanen van dit veld, en de vaste woorden voor elke opdracht. Wat eruit komt is gewone tekst voor vertaler.js. */
const CIJFER = [['zero', 'oh'], ['one'], ['two'], ['three', 'tree'], ['four'], ['five', 'fife'], ['six'], ['seven'], ['eight'], ['niner', 'nine']];
const LETTER = { A: ['alfa', 'alpha'], B: ['bravo'], C: ['charlie'], D: ['delta'], E: ['echo'], F: ['foxtrot'], G: ['golf'], H: ['hotel'], I: ['india'], J: ['juliet', 'juliett'], K: ['kilo'], L: ['lima'], M: ['mike'], N: ['november'], O: ['oscar'], P: ['papa'], Q: ['quebec'], R: ['romeo'], S: ['sierra'], T: ['tango'], U: ['uniform'], V: ['victor'], W: ['whiskey', 'whisky'], X: ['x ray', 'xray'], Y: ['yankee'], Z: ['zulu'] };
const TIEN = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TIENTAL = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const schoon = s => s.toLowerCase().normalize('NFD').replace(/[^a-z' ]+/g, ' ').replace(/ +/g, ' ').trim();

/* Namen die het model liever als twee woorden hoort */
const LOS = [['wizzair', 'wizz air'], ['wizzair', 'whiz air'], ['ryanair', 'ryan air'], ['transavia', 'trans avia'], ['speedbird', 'speed bird'], ['eurowings', 'euro wings'], ['lufthansa', 'luft hansa'], ['martinair', 'martin air'], ['jetblue', 'jet blue'], ['channex', 'chan ex'], ['swiss', 'swiss air'], ['easy', 'easy jet'], ['iceair', 'ice air'], ['finnair', 'finn air'], ['beeline', 'bee line'], ['execjet', 'exec jet'], ['fedex', 'fed ex'], ['vueling', 'welling'], ['eurotrans', 'euro trans'], ['german cargo', 'german cargo']];

/* Vaste zinnen: [tekst voor de vertaler, manieren om het te zeggen] */
const GROND = [
  ['push and start approved', ['push and start approved', 'push and start is approved', 'push and startup approved', 'push and start up approved', 'pushback approved', 'push back approved', 'push approved', 'pushback and start approved', 'push back and start approved', 'startup and push approved', 'start and push approved', 'cleared to push', 'cleared for push and start', 'cleared push and start']],
  ['taxi to', ['taxi', 'taxi to', 'taxi to holding point', 'taxi to the holding point', 'taxi holding point', 'continue taxi to']],
  ['continue taxi', ['continue taxi', 'continue taxiing', 'resume taxi', 'continue']]
], TOREN = [
  ['line up and wait', ['line up and wait', 'line up', 'lineup and wait', 'line up runway', 'behind the landing aircraft line up and wait']],
  ['cleared for take-off', ['cleared for takeoff', 'cleared for take off', 'cleared take off', 'cleared takeoff', 'clear for take off', 'clear for takeoff', 'cleared for immediate take off']],
  ['cleared to land', ['cleared to land', 'clear to land', 'cleared land', 'cleared for landing', 'cleared landing']],
  ['continue approach', ['continue approach', 'continue the approach', 'continue your approach']],
  ['go around', ['go around', 'going around', 'go around i say again go around']],
  ['stop immediately', ['stop immediately', 'cancel take off clearance', 'cancel takeoff clearance', 'cancel take off', 'abort take off', 'reject take off']]
], ALTIJD = [['hold position', ['hold position', 'hold your position', 'stop', 'hold']]], VULLING = ['hello', 'good day', 'good morning', 'good afternoon', 'good evening', 'please', 'thank you', 'and', 'then', 'bye', 'uh', 'okay', 'roger', 'sir', 'correction', 'number one', 'number two', 'number three', 'number four', 'number five', 'traffic on final', 'traffic on the runway', 'report vacated', 'caution wake turbulence'];

class Net {
  constructor() { this.knopen = 2; this.paden = []; this.einden = []; this.begin = [[0, 0]]; }
  knoop() { return this.knopen++; }
  pad(van, tot, zinnen, tekst = '', kosten = 0) { for (const z of Array.isArray(zinnen) ? zinnen : [zinnen]) if (z) this.paden.push([van, tot, z, tekst, kosten]); }
  /** Cijfers en letters een voor een, of twee cijfers samen ("forty seven"). De tekst komt bij het laatste teken. */
  reeks(van, tot, tekens, tekst = '', kosten = 0) {
    const l = [...tekens.toUpperCase()], k = l.map((_, i) => i ? this.knoop() : van).concat(tot);
    l.forEach((c, i) => {
      const w = i === l.length - 1 ? tekst : '', q = i ? 0 : kosten; this.pad(k[i], k[i + 1], /\d/.test(c) ? CIJFER[c] : LETTER[c], w, q);
      const d = l[i + 1]; if (/\d/.test(c) && /\d/.test(d ?? '') && +c) this.pad(k[i], k[i + 2], +c === 1 ? TIEN[d] : +d ? `${TIENTAL[c]} ${CIJFER[d].at(-1)}` : TIENTAL[c], i + 2 === l.length ? tekst : '', q + 1);
      if (/\d/.test(c) && c === d) this.pad(k[i], k[i + 2], `double ${CIJFER[c][0]}`, i + 2 === l.length ? tekst : '', q + 1);
    });
  }
}

/* Welke opdracht hoort bij welke tekst. Kan die nu niet bij deze vlucht, dan moet hij duidelijker verstaan zijn. */
const SOORT = { 'push and start approved': 'push', 'taxi to': 'taxi', 'continue taxi': 'verder', 'line up and wait': 'oplijnen', 'cleared for take-off': 'start', 'cleared to land': 'landen', 'continue approach': 'door', 'go around': 'doorstart', 'stop immediately': 'stop', 'hold position': 'wacht', cross: 'kruisen', expect: 'verwacht', 'hold short of': 'kortvoor', 'hold short': 'kortvoor', 'taxi to gate': 'binnen', 'give way to': 'voorrang', 'give way': 'voorrang' };

/** sim: de simulatie; gekozen: de aangeklikte vlucht, die mag je aanspreken zonder roepnaam; over: de vlucht waar de zin over gaat, als die al bekend is. */
export function spreektaal(sim, gekozen = null, over = null) {
  const kan = over && new Set(sim.kan(over)); if (kan) { if (kan.has('push') || kan.has('taxi') || over.fase === 'push' || over.fase === 'taxi') kan.add('verwacht'); if (over.fase === 'taxi' || over.fase === 'taxiin' || over.vraagt) { kan.add('kortvoor'); kan.add('kruisen'); } }
  const extra = tekst => !kan || !SOORT[tekst] || kan.has(SOORT[tekst]) ? 0 : 7, vreemd = b => !over ? 0 : b === over.baan ? 0 : sim.combinatie?.start.includes(b) || sim.combinatie?.landing.includes(b) ? 1.5 : 4;
  const net = new Net(), K = net.knoop(), veld = sim.veld, vluchten = over ? [over] : sim.opFreq, us = veld.regio === 'us'; net.einden.push(K);
  const roepnaam = (van, tot, wie = vluchten) => {
    const nummers = new Map(); for (const v of wie) nummers.set(v.nr, (nummers.get(v.nr) ?? 0) + 1);
    for (const v of wie) {
      const C = net.knoop(), namen = new Set([schoon(v.roep), [...v.maat].map(c => c.toLowerCase()).join(' '), schoon(sim.maatschappijen?.[v.maat]?.naam ?? '')].filter(n => n && n.length > 2));
      for (const [heel, los] of LOS) if (namen.has(heel)) namen.add(los);
      if (v.maat === 'KLM') { namen.add('k l m'); namen.add('kay l m'); }
      for (const n of namen) net.pad(van, C, n, '', n === schoon(v.roep) ? 0 : 1);
      net.pad(van, C, [...v.maat].map(c => LETTER[c][0]).join(' '), '', 1); net.reeks(C, tot, v.nr, v.id);
      if (nummers.get(v.nr) === 1 && v.nr.length > 1) net.reeks(van, tot, v.nr, v.id, 5);
    }
  };
  const K0 = over ? net.knoop() : K; roepnaam(0, K0); if (vluchten.some(v => v.id === gekozen)) net.begin.push([K, 14]);
  const baan = (van, tot) => {
    const R = net.knoop(); net.pad(van, R, 'runway'); net.pad(van, R, 'the runway', '', 1);
    for (const b of veld.baannamen) { const nr = b.replace(/\D/g, ''), zij = { L: 'left', R: 'right', C: 'center' }[b.at(-1)]; for (const q of new Set(us ? [nr] : [nr.padStart(2, '0'), nr])) for (const [a, kosten] of [[R, 0], [van, 3]]) if (zij) { const Z = net.knoop(); net.reeks(a, Z, q, '', kosten + vreemd(b)); net.pad(Z, tot, zij, `runway ${b}`); } else net.reeks(a, tot, q, `runway ${b}`, kosten + vreemd(b)); }
  };
  const taxibaan = (van, tot, voor = '') => { for (const n of veld.namen) if (/^[A-Z]{1,2}\d{0,2}$/.test(n)) net.reeks(van, tot, n, voor + n, .5); };
  for (const [tekst, zinnen] of [...(sim.ground ? GROND : []), ...(sim.tower ? TOREN : []), ...ALTIJD]) zinnen.forEach((z, i) => net.pad(K, K, z, tekst, (i ? 1 : .5) + extra(tekst)));
  net.pad(K, K, VULLING, '', 3); baan(K, K);
  const W = net.knoop(), W1 = net.knoop(), W2 = net.knoop(), W3 = net.knoop(), W4 = net.knoop(), cijfers = CIJFER.flat();
  net.pad(K, W, ['wind', 'wind is'], 'wind', .5); net.pad(W, K, 'calm'); net.pad(K, K, 'wind calm', 'wind', .5); net.pad(W, W1, cijfers); net.pad(W1, W2, cijfers); net.pad(W2, W3, cijfers); net.pad(W, W3, 'variable'); net.pad(W3, W3, ['degrees', 'at']); net.pad(W3, W4, [...cijfers, ...TIEN, ...TIENTAL.filter(Boolean)]); net.pad(W4, W4, cijfers); net.pad(W4, K, ['knots', 'knot']);
  if (sim.ground) {
    const X = net.knoop(), Q = net.knoop(), H = net.knoop(), V = net.knoop(), G = net.knoop(), J = net.knoop();
    net.pad(K, X, ['cross', 'you may cross', 'cleared to cross', 'crossing'], 'cross', .5 + extra('cross')); net.pad(K, K, ['cross', 'crossing approved', 'cross the runway', 'backtrack approved'], 'cross', 2 + extra('cross')); net.pad(K, Q, ['expect', 'expect departure', 'plan for'], 'expect', .5 + extra('expect')); net.pad(K, H, ['hold short of', 'hold short', 'holding short of'], 'hold short of', .5 + extra('hold short')); net.pad(K, K, 'hold short', 'hold short', 2 + extra('hold short'));
    baan(X, K); baan(Q, K); baan(H, K); taxibaan(H, K, 'taxiway '); const HT = net.knoop(); net.pad(H, HT, 'taxiway'); taxibaan(HT, K, 'taxiway ');
    net.pad(K, V, 'via', 'via', 4); net.pad(V, V, ['taxiway', 'and'], '', 1); taxibaan(V, V); taxibaan(V, K);
    net.pad(K, G, ['taxi to gate', 'taxi to the gate', 'taxi gate', 'taxi to stand', 'taxi to your gate', 'continue taxi to gate'], 'taxi to gate', .5 + extra('taxi to gate')); net.pad(K, K, ['taxi to gate', 'taxi to the gate', 'taxi to your gate', 'taxi to stand'], 'taxi to gate', 2 + extra('taxi to gate')); for (const v of vluchten) if (v.gate && v.soort === 'A') net.reeks(G, K, v.gate.replace(/[^A-Za-z0-9]/g, '')); net.pad(G, G, [...cijfers, ...Object.values(LETTER).flat()], '', 2); net.einden.push(G);
    net.pad(K, J, ['give way to', 'give way to the'], 'give way to', .5 + extra('give way')); net.pad(K, K, ['give way', 'yield'], 'give way', 2 + extra('give way')); roepnaam(J, K, sim.opFreq.filter(v => v !== over));
  }
  const F = net.knoop(); net.einden.push(F); for (const s of ['departure', 'ground', 'tower', 'approach', 'radar']) net.pad(K, F, [`contact ${s}`, `monitor ${s}`, `contact ${schoon(veld.roep)} ${s}`, `contact ${s} on`], `contact ${s}`, .5 + (kan && (!kan.has('over') || sim.naar?.(over) !== s) ? 7 : 0));
  net.pad(F, F, [...cijfers, 'decimal', 'point', 'on', 'bye', 'good day', 'good flight', 'goodbye', ...TIEN, ...TIENTAL.filter(Boolean)]);
  if (sim.positie === 'app') {
    const drie = (van, tot, tekst) => { const a = net.knoop(), b = net.knoop(); for (let i = 0; i < 10; i++) { net.pad(van, a, CIJFER[i], tekst + ' ' + i); net.pad(a, b, CIJFER[i], String(i)); net.pad(b, tot, CIJFER[i], String(i)); } };
    for (const [z, t] of [['turn left heading', 'turn left heading'], ['turn right heading', 'turn right heading'], ['fly heading', 'fly heading'], ['heading', 'heading']]) { const a = net.knoop(); net.pad(K, a, z, '', .5); drie(a, K, t); }
    for (const z of ['reduce speed to', 'reduce speed', 'increase speed to', 'increase speed', 'speed', 'maintain speed']) { const a = net.knoop(); net.pad(K, a, z, '', .5); drie(a, K, 'speed'); } net.pad(K, K, ['knots', 'feet'], '', .5);
    const a = net.knoop(), d = net.knoop(); net.pad(K, a, ['descend to', 'descend', 'descend and maintain', 'climb to', 'climb', 'climb and maintain', 'maintain', 'descend to altitude'], 'descend to', .5);
    for (let i = 1; i <= 12; i++) { const w = i < 10 ? CIJFER[i] : [TIEN[i - 10], `one ${CIJFER[i - 10][0]}`]; for (const q of w) { net.pad(a, K, `${q} thousand`, `${i}000 feet`); net.pad(a, K, `${q} thousand five hundred`, `${i}500 feet`); } } void d;
    const I = net.knoop(); net.pad(K, I, ['cleared i l s', 'cleared i l s approach', 'cleared for the i l s', 'cleared approach', 'cleared i l s approach runway'], 'cleared ILS approach', .5); baan(I, K); net.einden.push(I);
  }
  // Is de vlucht bekend, dan hoort er na de roepnaam een opdracht te komen
  if (over) for (const p of [...net.paden]) if (p[0] === K) net.paden.push([K0, p[1] === K && !p[3] ? K0 : p[1], p[2], p[3], p[4]]);
  return { knopen: net.knopen, paden: net.paden, einden: net.einden, begin: net.begin };
}

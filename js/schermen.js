/* Twee panelen op het radarscherm: de lijst met het verkeer en het banenpaneel. */
import { NM } from './veld.js';

const STAND = { gate: 'GATE', push: 'PUSH', taxi: 'TAX', wachtpunt: 'RDY', oplijnen: 'LUP', opbaan: 'RWY', startrol: 'ROL', klim: 'AIR', landing: 'RWY', afrit: 'VAC', taxiin: 'TAX', doorstart: 'G/A' };
const rij = (v, sim, gekozen) => {
  const wacht = v.fase === 'wachtpunt' || v.wachtOp != null || v.vraagt ? Math.round(sim.tijd - v.sinds) : 0;
  const stand = v.wachtOp != null ? 'X' + sim.veld.banen[v.wachtOp].a : v.fase === 'nadering' ? (v.d / NM).toFixed(1).padStart(4) : v.vraagt ? 'REQ' : v.houd ? 'HLD' : STAND[v.fase] ?? '';
  const eind = v.vrij.landen ? 'LDG' : v.vrij.start ? 'T/O' : v.vrij.oplijnen ? 'LUW' : wacht > 45 ? `${Math.floor(wacht / 60)}:${String(wacht % 60).padStart(2, '0')}` : '';
  return `<li><button type="button" data-id="${v.id}" class="${v.soort}${v.id === gekozen ? ' gekozen' : ''}${v.roept && sim.mijn(v) ? ' roept' : ''}${sim.mijn(v) ? '' : ' stil'}">${v.id.padEnd(9)}${(v.type + (v.zog === 'H' ? 'H' : '')).padEnd(6)}${(v.soort === 'A' && !v.hoogte && v.gate ? v.gate : v.baan ?? '').padEnd(5)}${stand.padEnd(5)}<em>${eind}</em></button></li>`;
};
const OP_WEG = { klim: 9, startrol: 8, opbaan: 7, oplijnen: 6, wachtpunt: 5, taxi: 2, push: 1, gate: 0 };

/** Het verkeer als twee lijsten op het radarbeeld: aankomsten en vertrekken, wie het eerst komt bovenaan. */
export function tekenLijst(el, sim, gekozen) {
  const l = sim.vluchten.filter(v => v.fase !== 'gate' || v.vraagt), A = l.filter(v => v.soort === 'A' && (v.fase !== 'taxiin' || v.opFreq)).sort((a, b) => (a.hoogte ? a.d ?? 0 : -1) - (b.hoogte ? b.d ?? 0 : -1)), V = l.filter(v => v.soort === 'V').sort((a, b) => OP_WEG[b.fase] - OP_WEG[a.fase] || (b.fase === 'taxi' ? b.ri / b.route.length - a.ri / a.route.length : a.sinds - b.sinds));
  if (sim.positie === 'app') {
    const r = v => `<li><button type="button" data-id="${v.id}" class="A${v.id === gekozen ? ' gekozen' : ''}${v.roept ? ' roept' : ''}${v.opFreq ? '' : ' stil'}">${v.id.padEnd(9)}${(v.type + (v.zog === 'H' ? 'H' : '')).padEnd(6)}${v.baan.padEnd(4)}${String(Math.round(v.hoogte / 100)).padStart(3, '0')} ${String(Math.round(v.snelheid / .5144)).padEnd(4)}${(v.d / NM).toFixed(0).padStart(2)} <em>${v.ils === 'vast' ? 'ILS' : v.ils ? 'CLR' : ''}</em></button></li>`;
    const h = `<section><h3>${'Arrivals'.padEnd(20)}ALT SPD  NM</h3><ul>${[...sim.vluchten].sort((a, b) => a.d - b.d).map(r).join('') || '<li class="leeg">none</li>'}</ul></section>`;
    if (el.dataset.html !== h) { el.dataset.html = h; el.innerHTML = h; } return;
  }
  const vak = (naam, q) => `<section><h3>${naam}</h3><ul>${q.map(v => rij(v, sim, gekozen)).join('') || '<li class="leeg">none</li>'}</ul></section>`;
  const html = vak('Arrivals', A) + vak('Departures', V);
  if (el.dataset.html !== html) { const top = el.scrollTop; el.dataset.html = html; el.innerHTML = html; el.scrollTop = top; }
}

/** Alle banen als lijnen; in gebruik is fel, bezet is rood, met een pijl in de richting van het gebruik. */
export function tekenBanen(canvas, veld, sim, bezet) {
  const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1; if (!r.width) return; if (canvas.width !== Math.round(r.width * d)) { canvas.width = Math.round(r.width * d); } if (canvas.height !== Math.round(r.height * d)) canvas.height = Math.round(r.height * d);
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
  const p = veld.banen.flatMap(b => [b.pa, b.pb]), x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1])), s = Math.min((r.width - 70) / (x1 - x0), (r.height - 60) / (y1 - y0)), op = ([x, y]) => [r.width / 2 + (x - (x0 + x1) / 2) * s, r.height / 2 - (y - (y0 + y1) / 2) * s];
  c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [i, b] of veld.banen.entries()) {
    const [ax, ay] = op(b.pa), [bx, by] = op(b.pb), aan = sim.actief.has(i); c.strokeStyle = bezet.has(i) ? '#ff6b6b' : aan ? '#c5d6e4' : '#2f5470'; c.lineWidth = aan ? 5 : 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    for (const n of [b.a, b.b]) { const k = veld.kop(n), L = sim.combinatie.landing.includes(n), S = sim.combinatie.start.includes(n); if (!L && !S && aan) continue; const [x, y] = op(k.drempel); c.font = `${L || S ? '700 13' : '11'}px "B612 Mono", monospace`; c.fillStyle = L && S ? '#ffffff' : L ? '#ffd34e' : S ? '#7ef0c2' : '#6f94b0'; c.fillText(n + (L ? '↓' : '') + (S ? '↑' : ''), Math.max(24, Math.min(r.width - 24, x - k.dx * 18)), Math.max(10, Math.min(r.height - 10, y + k.dy * 18))); }
  }
}

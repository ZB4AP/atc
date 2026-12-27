/* Twee schermen naar de werkplek in de toren: de verkeerslijst (grijs met gele tekst) en het banenpaneel (oranje lijnen). */
import { NM } from './veld.js';
import { t } from './taal.js';

const rij = (v, sim) => `<li data-id="${v.id}"${v.roept ? ' class="roept"' : ''}>${v.id.padEnd(8)}${v.type.padEnd(5)}${v.fase === 'nadering' ? (v.d / NM).toFixed(1).padStart(4) : v.fase === 'taxi' || v.fase === 'push' ? '  --' : v.fase === 'wachtpunt' ? ' RDY' : ' RWY'}${v.vrij.landen ? ' LDG' : v.vrij.start ? ' T/O' : ''}</li>`;

/** Kolom per baan: boven de aankomsten, onder de vertrekken. */
export function tekenLijst(el, sim) {
  const w = sim.weer.wind, wind = w.kt < 3 ? 'CALM' : `${w.vrb ? 'VRB' : String(w.richting).padStart(3, '0')}/${String(w.kt).padStart(2, '0')}${w.vlaag ? 'G' + w.vlaag : ''}`;
  const vak = (b, soort) => `<section><h3>${t(soort === 'A' ? 'l_arr' : 'l_dep', { b })}</h3><ul>${sim.vluchten.filter(v => v.baan === b && (soort === 'A' ? v.fase === 'nadering' || v.fase === 'landing' : v.soort === 'V' && ['push', 'taxi', 'wachtpunt', 'oplijnen', 'opbaan', 'startrol'].includes(v.fase))).sort((a, c) => soort === 'A' ? a.d - c.d : (c.ri / c.route.length) - (a.ri / a.route.length)).slice(0, 9).map(v => rij(v, sim)).join('')}</ul></section>`;
  const html = `<header><b>${sim.klok.toISOString().slice(11, 16)}</b><pre>WIND ${wind}\nQNH  ${sim.weer.qnh}\nVIS  ${sim.weer.zicht >= 9999 ? '10KM' : sim.weer.zicht + 'M'}</pre></header><div>${sim.combinatie.landing.map(b => vak(b, 'A')).join('')}${sim.combinatie.start.map(b => vak(b, 'V')).join('')}</div>`;
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}

/** Alle banen als lijnen; in gebruik is fel, bezet is rood, met een pijl in de richting van het gebruik. */
export function tekenBanen(canvas, veld, sim, bezet) {
  const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1; if (!r.width) return; if (canvas.width !== Math.round(r.width * d)) { canvas.width = Math.round(r.width * d); } if (canvas.height !== Math.round(r.height * d)) canvas.height = Math.round(r.height * d);
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#2a1f17'; c.fillRect(0, 0, r.width, r.height);
  const p = veld.banen.flatMap(b => [b.pa, b.pb]), x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1])), s = Math.min((r.width - 70) / (x1 - x0), (r.height - 60) / (y1 - y0)), op = ([x, y]) => [r.width / 2 + (x - (x0 + x1) / 2) * s, r.height / 2 - (y - (y0 + y1) / 2) * s];
  c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [i, b] of veld.banen.entries()) {
    const [ax, ay] = op(b.pa), [bx, by] = op(b.pb), aan = sim.actief.has(i); c.strokeStyle = bezet.has(i) ? '#ff5b4d' : aan ? '#ffab3d' : '#7a5a35'; c.lineWidth = aan ? 5 : 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    for (const n of [b.a, b.b]) { const k = veld.kop(n), L = sim.combinatie.landing.includes(n), S = sim.combinatie.start.includes(n); if (!L && !S && aan) continue; const [x, y] = op(k.drempel); c.font = `${L || S ? '700 13' : '11'}px "B612 Mono", monospace`; c.fillStyle = L || S ? '#ffd08a' : '#7a5a35'; c.fillText(n + (L ? '↓' : '') + (S ? '↑' : ''), Math.max(24, Math.min(r.width - 24, x - k.dx * 18)), Math.max(10, Math.min(r.height - 10, y + k.dy * 18))); }
  }
}

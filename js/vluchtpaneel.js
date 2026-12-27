/* Het paneel met alles over de gekozen vlucht. In het Engels, zoals alle schermen van de werkplek. */
import { vluchtplan } from './vluchtplan.js';
const veilig = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), tijd = m => m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
const plek = (kop, q) => `<div><i>${kop}</i>${q ? `<b>${veilig(q.icao)}</b>${veilig(q.naam)}` : '–'}</div>`;

export function tekenVlucht(el, v, sim, bron) {
  let html = '<p class="leeg">Select a flight to see its flight plan.</p>';
  if (v && bron) {
    const p = vluchtplan(v, sim.veld, sim.maatschappijen, bron), rijen = [['Aircraft', `${p.type}, ${v.zog === 'H' ? 'heavy' : 'medium'}`], ['Squawk', p.squawk], ['Rules', p.regels], ['Cruise', p.fl ? `FL${p.fl}` : ''], ['Speed', `${p.kt} kt`], ['Distance', p.nm ? `${p.nm} NM` : ''], ['Time', p.nm ? tijd(p.min) : ''], ['Runway', v.baan ?? ''], ['Gate', v.gate ?? ''], ['SID', v.soort === 'V' ? v.sid : '']];
    html = `<h3 class="${v.soort}">${v.id}<span>${veilig(p.roep)}</span></h3><p>${veilig(p.maat)}</p><div class="route">${plek('From', p.van)}${plek('To', p.naar)}</div><dl>${rijen.filter(q => q[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  }
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}

/* Strippen: per vlucht een strip, in bakken per fase. Lila is vertrek, roze is aankomst, zoals op het scherm in de toren. */
import { NM } from './veld.js';
import { t } from './taal.js';

const BAKKEN = [
  ['b_kruisen', v => v.wachtOp != null],
  ['b_nadering', v => v.fase === 'nadering' || v.fase === 'doorstart', (a, b) => a.d - b.d],
  ['b_baan', v => ['wachtpunt', 'oplijnen', 'opbaan', 'startrol'].includes(v.fase), (a, b) => a.sinds - b.sinds],
  ['b_geland', v => v.fase === 'landing' || v.fase === 'afrit'],
  ['b_vertrokken', v => v.fase === 'klim'],
  ['b_onderweg', v => v.fase === 'taxi' || v.fase === 'push', (a, b) => (b.ri / b.route.length) - (a.ri / a.route.length)]
];

function strip(v, sim, gekozen) {
  const wacht = v.fase === 'wachtpunt' || v.wachtOp != null ? Math.round(sim.tijd - v.sinds) : 0;
  const stand = v.wachtOp != null ? t('kruist', { b: sim.veld.baanNaam(v.wachtOp) }) : v.fase === 'nadering' ? `${(v.d / NM).toFixed(1)} NM` : t('f_' + v.fase);
  const merk = v.vrij.landen ? 'LAND' : v.vrij.start ? 'T/O' : v.vrij.oplijnen ? 'LUAW' : '';
  return `<button type="button" class="strip ${v.soort}${sim.mijn(v) ? "" : " stil"}${v.roept && sim.mijn(v) ? ' roept' : ''}${v.id === gekozen ? ' gekozen' : ''}" data-id="${v.id}">
    <span class="id">${v.id}</span><span>${v.type}${v.zog === 'H' ? ' H' : ''}</span><span class="baan">${v.baan ?? ''}</span>
    <span class="onder"><span>${v.soort === 'V' ? v.sid || v.gate : t('gate', { g: v.gate ?? '?' })}</span><span>${stand}${wacht > 45 ? ` ${Math.floor(wacht / 60)}:${String(wacht % 60).padStart(2, '0')}` : ''}</span>${merk ? `<span class="merk">${merk}</span>` : v.roept ? '<span class="merk wacht">CALL</span>' : ''}</span></button>`;
}

export function tekenStrippen(el, sim, gekozen) {
  const over = new Set(sim.vluchten); let html = '';
  for (const [naam, hoort, volgorde] of BAKKEN) {
    const l = [...over].filter(hoort); l.forEach(v => over.delete(v)); if (volgorde) l.sort(volgorde);
    if (!l.length && naam !== 'b_nadering' && naam !== 'b_baan') continue;
    html += `<div class="bak"><h2>${t(naam)}<span>${l.length}</span></h2>${l.map(v => strip(v, sim, gekozen)).join('')}</div>`;
  }
  html = `<div class="bord">${html}</div>`;
  if (el.dataset.html !== html) { const top = el.scrollTop; el.innerHTML = html; el.dataset.html = html; el.scrollTop = top; }
}

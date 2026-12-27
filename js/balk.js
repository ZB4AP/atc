/* Opdrachtbalk: bij de gekozen vlucht alleen de knoppen die nu kunnen, met een cijfertoets. Op het laagste niveau met een tip. */
import { atcZin, schrijf } from './tekst.js';
import { t } from './taal.js';

/* De opdrachten staan in elke taal in het Engels, want zo zeg je ze ook. */
export const KNOP = { oplijnen: 'Line up and wait', start: 'Cleared for take-off', landen: 'Cleared to land', door: 'Continue approach', doorstart: 'Go around',
  kruisen: 'Cross runway', wacht: 'Hold position', stop: 'Stop immediately', over: 'Contact departure' };

const zet = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };

export function tekenBalk(elNaam, elKnoppen, elTip, v, sim) {
  if (!v) { zet(elNaam, `${t('geenKeuze')}<small>${t('kiesUitleg')}</small>`); zet(elKnoppen, ''); zet(elTip, ''); return; }
  zet(elNaam, `${v.id}<small>${t('vlucht' + v.soort, { roep: v.roep, type: v.type, baan: v.baan ?? '' })}</small>`);
  const kan = sim.kan(v), adv = sim.regel.tips ? sim.advies(v) : null;
  zet(elTip, adv ? t(adv.tekst, adv.waarden) : '');
  if (!kan.length) return zet(elKnoppen, `<span class="tip">${t(v.opFreq ? 'nietsTeDoen' : 'nietOpFreq')}</span>`);
  if (!sim.regel.knoppen) return zet(elKnoppen, `<span class="tip">${t('zelfPraten')}</span>`);
  // Beginners krijgen alleen wat ze nodig hebben
  const toon = sim.regel.tips ? kan.filter(k => !['door', 'oplijnen'].includes(k)) : kan;
  zet(elKnoppen, toon.map((k, i) => {
    const zin = schrijf(atcZin(k === 'over' ? { soort: k, naar: 'departure' } : { soort: k, baan: v.wachtOp != null ? sim.veld.banen[v.wachtOp].a : v.baan }, v, sim));
    return `<button type="button" data-o="${k}" class="${k === 'stop' || k === 'doorstart' ? 'gevaar' : ''}${adv?.o === k ? ' goed' : ''}" title="${zin}"><kbd>${i + 1}</kbd>${KNOP[k]}</button>`;
  }).join(''));
}

/* Opdrachtbalk: bij de gekozen vlucht alleen de knoppen die nu kunnen, met een cijfertoets. Op het laagste niveau met een tip. */
import { atcZin, schrijf } from './tekst.js';
import { t } from './taal.js';

/* De opdrachten staan in elke taal in het Engels, want zo zeg je ze ook. */
export const KNOP = { oplijnen: 'Line up and wait', start: 'Cleared for take-off', ils: 'Cleared ILS', koers: 'Turn left heading', hoogte: 'Descend to', snelheid: 'Reduce speed', landen: 'Cleared to land', door: 'Continue approach', doorstart: 'Go around',
  kruisen: 'Cross runway', wacht: 'Hold position', kortvoor: 'Hold short', stop: 'Stop immediately', over: 'Contact departure', push: 'Push and start approved', taxi: 'Taxi to runway', binnen: 'Taxi to gate', verder: 'Continue taxi', voorrang: 'Give way' };
/** Tekst op de knop, met de baan, de gate of de ander erbij. */
const naamVan = (k, v, sim) => k === 'ils' ? `Cleared ILS ${v.baan}` : k === 'kruisen' && v.terugrij ? 'Backtrack approved' : k === 'over' ? `Contact ${sim.naar(v)}` : k === 'taxi' ? `${KNOP.taxi} ${v.baan}` : k === 'binnen' ? `${KNOP.binnen} ${v.gate}` : k === 'kortvoor' ? `Hold short ${sim.veld.baanNaam(sim.kruistNog(v))}` : k === 'voorrang' ? `Give way to ${sim.buur(v)?.id}` : KNOP[k];

const zet = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
/** De opdrachten die nu kunnen, met de volledige zin als uitleg. Beginners krijgen alleen wat ze nodig hebben. */
export function keuzes(v, sim) {
  const adv = sim.regel.tips ? sim.advies(v) : null, kan = sim.kan(v).filter(k => !WAARDE[k] && (sim.positie !== 'app' || !sim.regel.tips || k !== 'ils' || adv?.o === 'ils')).filter(k => !sim.regel.tips || k !== 'oplijnen' && (k !== 'door' || adv?.o === 'door'));
  // Een andere startbaan aanwijzen, zolang het toestel nog aan de gate staat of net op taxi wacht
  const banen = !sim.regel.tips && sim.ground && ['push', 'taxi'].includes(v?.vraagt) && sim.mijn(v) ? sim.andereBanen(v).map(b => ({ k: 'verwacht', baan: b, naam: `Expect ${b}`, goed: false, zin: schrijf(atcZin({ soort: 'verwacht', baan: b }, v, sim)) })) : [];
  return kan.map(k => ({ k, naam: naamVan(k, v, sim), goed: adv?.o === k, zin: schrijf(atcZin({ soort: k, naar: sim.naar(v), baan: k === 'kortvoor' ? undefined : v.wachtOp != null ? sim.veld.banen[v.wachtOp].a : v.baan }, v, sim)) })).concat(banen);
}
/* Radar: opdrachten met een waarde. stap, laagste, hoogste, kopje */
export const WAARDE = { koers: [10, 10, 360, 'HDG', 'doelK'], hoogte: [500, 1500, 12000, 'ALT', 'doelH'], snelheid: [10, 130, 280, 'SPD', 'doelV'] };
/** De waarde die nu geldt, of die de speler aan het instellen is. */
export const wensVan = (v, wens, k) => wens.id === v.id && wens[k] != null ? wens[k] : Math.round(v[WAARDE[k][4]] / (k === 'koers' ? 5 : 10)) * (k === 'koers' ? 5 : 10);
const knop = (q, i) => `<button type="button" data-o="${q.k}"${q.baan ? ` data-baan="${q.baan}"` : ''} class="${q.k === 'stop' || q.k === 'doorstart' ? 'gevaar' : ''}${q.goed ? ' goed' : ''}" title="${q.zin}"><kbd>${i + 1}</kbd>${q.naam}</button>`;

export function tekenBalk(elNaam, elKnoppen, elTip, v, sim, wens = {}) {
  if (!v) { zet(elNaam, `<small>${t('kiesUitleg')}</small>`); zet(elKnoppen, ''); zet(elTip, ''); return; }
  zet(elNaam, `${v.id}<small>${v.type} ${v.soort === 'A' && !v.hoogte ? v.gate ?? '' : v.baan ?? ''}</small>`);
  const adv = sim.regel.tips ? sim.advies(v) : null, l = keuzes(v, sim);
  zet(elTip, adv ? t(adv.tekst, adv.waarden) : '');
  if (sim.positie === 'app' && sim.mijn(v) && sim.regel.knoppen) {
    const kan = sim.kan(v), nieuw = wens.id === v.id && Object.keys(WAARDE).some(k => wens[k] != null), a = adv?.o && WAARDE[adv.o] ? `<button type="button" data-advies class="goed">${{ koers: 'Heading', hoogte: 'Descend', snelheid: 'Speed' }[adv.o]} ${adv.waarden.n}</button>` : '';
    return zet(elKnoppen, a + Object.entries(WAARDE).filter(([k]) => kan.includes(k)).map(([k, q]) => `<span class="stap">${q[3]}<button type="button" data-w="${k}" data-r="-1" aria-label="${q[3]} lower">−</button><b class="${wens.id === v.id && wens[k] != null ? 'nieuw' : ''}">${String(wensVan(v, wens, k)).padStart(3, '0')}</b><button type="button" data-w="${k}" data-r="1" aria-label="${q[3]} higher">+</button></span>`).join('') + (nieuw ? '<button type="button" data-stuur class="goed">Send</button>' : '') + l.map(knop).join(''));
  }
  if (!l.length) return zet(elKnoppen, `<span class="stil">${t(sim.mijn(v) ? 'nietsTeDoen' : 'nietOpFreq')}</span>`);
  zet(elKnoppen, sim.regel.knoppen ? l.map(knop).join('') : `<span class="stil">${t('zelfPraten')}</span>`);
}

/** Menu met opdrachten bij een vliegtuig, op de plek van de muis. doe(soort) voert uit. */
export function vluchtMenu(doc, x, y, v, sim, doe) {
  doc.querySelector('.vluchtmenu')?.remove(); const l = sim.regel.knoppen ? keuzes(v, sim) : [], m = doc.createElement('div'); m.className = 'vluchtmenu';
  m.innerHTML = `<b>${v.id}</b>${l.map(knop).join('') || `<span class="stil">${t(sim.mijn(v) ? sim.regel.knoppen ? 'nietsTeDoen' : 'zelfPraten' : 'nietOpFreq')}</span>`}`; doc.body.append(m);
  const w = doc.defaultView; m.style.left = Math.min(x + 6, w.innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.min(y + 6, w.innerHeight - m.offsetHeight - 8) + 'px';
  const weg = e => { if (e?.target && m.contains(e.target) && e.type === 'pointerdown') return; m.remove(); doc.removeEventListener('pointerdown', weg, true); doc.removeEventListener('keydown', weg, true); };
  doc.addEventListener('pointerdown', weg, true); doc.addEventListener('keydown', weg, true); m.onclick = e => { const k = e.target.closest('[data-o]'); if (k) { weg(); doe(k.dataset.o, k.dataset.baan); } };
}

/** Vult aan wat er op de opdrachtregel staat: eerst een roepnaam, daarna een opdracht. Geeft de hele regel, of ''. */
export function vulAan(tekst, v, sim) {
  if (!tekst.trim()) return ''; const l = tekst.toLowerCase();
  const zinnen = w => sim.kan(w).map(k => naamVan(k, w, sim).toLowerCase()), vind = (begin, w) => zinnen(w).map(z => begin + z).find(z => z.startsWith(l) && z.length > l.length);
  if (v) { const z = vind('', v); if (z) return tekst + z.slice(l.length); }
  for (const w of sim.opFreq) { const id = w.id.toLowerCase(); if (l.startsWith(id + ' ')) { const z = vind(id + ' ', w); return z ? tekst + z.slice(l.length) : ''; } }
  const w = sim.opFreq.find(q => q.id.toLowerCase().startsWith(l)); return w ? tekst + w.id.slice(tekst.length) + ' ' : '';
}

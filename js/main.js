/* Startscherm en werkplek: knoopt de simulatie aan de schermdelen. */
import { Veld, NM } from './veld.js';
import { Sim } from './sim.js';
import { Nadering } from './nadering.js';
import { leesMetar, maakMetar, kiesCombinatie, openBanen, windOpBaan, atisLetter } from './weer.js';
import { vertaal } from './vertaler.js';
import { atcZin, roep } from './tekst.js';
import { t, tm, zetTaal, welkeTaal, vulPagina } from './taal.js';
import { NIVEAU } from './niveaus.js';
import { tekenVlucht } from './vluchtpaneel.js';
import { tekenLijst, tekenBanen } from './schermen.js';
import { Vensters } from './vensters.js';
import { Grondradar } from './grondradar.js';
import { tekenStrippen } from './strippen.js';
import { tekenBalk, vluchtMenu, vulAan, WAARDE, wensVan } from './balk.js';
import { Radio } from './radio.js';
import { Spraak } from './spraak.js';
import { OEFENINGEN, zetKlaar } from './oefenen.js';
import { Account, api } from './account.js';
import { tekenInlog, tekenIk, winst, formulier } from './accountscherm.js';
import { Samen } from './samen.js';

const $ = s => document.querySelector(s) ?? vensters?.zoek(s); // een scherm kan in een los browservenster staan
const bewaar = { lees: (k, anders) => { try { return JSON.parse(localStorage.getItem('atc-' + k)) ?? anders; } catch { return anders; } }, zet: (k, w) => { try { localStorage.setItem('atc-' + k, JSON.stringify(w)); } catch { /* geen opslag */ } } };
const VERSIE = document.documentElement.dataset.versie ?? '', haal = async f => (await fetch(`${f}?v=${VERSIE}`)).json();

let veld, maatschappijen, sim, vensters, radar, lucht, radio, spraak, gekozen = null, pauze = false, snel = 1, vorige = 0, rest = 0, meldingTot = 0, toetsenIn = () => {};

/* ── bewaarde diensten: altijd in de browser, en met een account ook op de server ── */
const account = new Account(); let samen = null, samenRol = null; // samen: de verbinding met een maatje
const saves = {
  get sleutel() { return account.in ? 'saves-' + account.speler.naam.toLowerCase() : 'saves'; },
  hier() { return bewaar.lees(this.sleutel, []); },
  /** Van elke dienst de nieuwste versie, hier of op de server. Die van de server heeft nog geen stand. */
  lees() { const m = new Map(account.ver.map(s => [s.id, s])); for (const s of this.hier()) if (!(m.get(s.id)?.op > s.op)) m.set(s.id, s); return [...m.values()].sort((p, q) => q.op - p.op).slice(0, 8); },
  zet(s) { bewaar.zet(this.sleutel, [s, ...this.hier().filter(q => q.id !== s.id)].slice(0, 8)); },
  async stuur(s, opties) { if (!account.in) return; const { stand, op, id, ...kop } = s; await api('bewaar', { id, op, kop, stand: JSON.stringify(stand) }, opties); },
  async wis(id) { bewaar.zet(this.sleutel, this.hier().filter(q => q.id !== id)); account.ver = account.ver.filter(q => q.id !== id); if (account.in) await api('wis', { id }).catch(() => {}); },
  /** Na het inloggen: wat hier nieuwer is dan op de server, gaat alsnog mee. */
  async gelijk() { if (!account.in) return; const los = bewaar.lees('saves', []); if (los.length) { for (const s of los) this.zet(s); bewaar.zet('saves', []); } const ver = new Map(account.ver.map(s => [s.id, s.op])); for (const s of this.hier()) if (!(ver.get(s.id) >= s.op)) await this.stuur(s).catch(() => {}); }
};
let oefening = null;                                // { id, st, klaar } van de lopende oefening
let dienst = null;                                  // { id, veld, niveau, metar, verzonnen } van de lopende dienst
let gestuurd = 0;
const slaOp = nu => { if (!dienst || oefening || samen || !sim) return; const s = { ...dienst, min: Math.floor(sim.tijd / 60), score: sim.score, op: Date.now(), stand: sim.bewaar() }; saves.zet(s); if (nu === true || Date.now() - gestuurd > 60000) { gestuurd = Date.now(); return saves.stuur(s).catch(() => {}); } };

/* ── vliegvelden: pas ophalen als ze nodig zijn ── */
const velden = new Map();
const laadVeld = id => { if (!/^[a-z]{4}$/.test(id)) id = 'eham'; if (!velden.has(id)) velden.set(id, haal(`data/${id}.json`).then(d => new Veld(d)).catch(f => { velden.delete(id); throw f; })); return velden.get(id); };

/* ── menu ── */
const veilig = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function tekenMenu() {
  const l = saves.lees();
  $('#saves').innerHTML = l.length ? l.map(s => `<div class="save"><div><b>${veilig(s.naam ?? 'Amsterdam Schiphol')} ${POS[s.positie] ?? 'Tower'}</b><i>${veilig(tm('saveRegel', { niveau: tm('n_' + s.niveau), min: s.min ?? Math.floor((s.stand?.tijd ?? 0) / 60), score: s.score ?? s.stand?.score ?? 0 }))}</i><i>${new Date(s.op).toLocaleString(welkeTaal(), { dateStyle: 'medium', timeStyle: 'short' })}</i></div><button type="button" data-wis="${veilig(s.id)}">${tm('wissen')}</button><button type="button" data-verder="${veilig(s.id)}">${tm('doorgaan')}</button></div>`).join('') : `<p>${tm('geenSaves')}</p>`;
  const nu = $('#niveaus input:checked')?.value ?? bewaar.lees('niveau', 'beginner');
  $('#niveaus').innerHTML = Object.keys(NIVEAU).map(n => `<label><input type="radio" name="niveau" value="${n}"${n === nu ? ' checked' : ''}><span><b>${tm('n_' + n)}</b><i>${tm('n_' + n + '_u')}</i></span></label>`).join('');
  tekenIk(account, naarStart); if (!$('#account').hidden) tekenInlog(account, naarStart); const m = $('#multi'); m.disabled = !account.in; m.querySelector('i').textContent = tm(account.in ? 'multi_u' : 'multi_dicht');
  tekenOnderschrift();
}
/** Het menu, of eerst inloggen als er accounts zijn. */
function naarStart() { const mag = account.in || account.stand === 'geen'; $('#account').hidden = mag; $('#menu').hidden = !mag; $('#startform').hidden = $('#samen').hidden = true; tekenMenu(); if (account.in) saves.gelijk(); }
function tekenOnderschrift() {
  $('#voorbeeldtekst').textContent = tm('voorbeeld', { veld: veld.naam, banen: veld.banen.length, gates: veld.gates.length, mij: veld.verkeer.length });
}
function taalOp(nieuw) {
  zetTaal(nieuw); bewaar.zet('taal', welkeTaal()); vulPagina(); tekenMenu();
  for (const k of document.querySelectorAll('[data-taal]')) k.setAttribute('aria-pressed', k.dataset.taal === welkeTaal());
  if (spraak) spraak.meld();
}
function drukteVan(niveau) { for (const n of ['aankomst', 'vertrek']) { const i = $(`[name=${n}]`); i.value = NIVEAU[niveau][n]; i.nextElementSibling.textContent = i.value; } }

async function opstart() {
  [veld, maatschappijen] = await Promise.all([laadVeld(bewaar.lees('veld', 'eham')).catch(() => laadVeld('eham')), haal('data/maatschappijen.json')]); $(`[name=veld][value=${veld.icao.toLowerCase()}]`).checked = true;
  spraak = new Spraak(s => { $('#spraakstand').textContent = s; }, live); spraak.mic = bewaar.lees('mic', ''); spraak.wereld = () => sim && { sim, gekozen };
  if (!new URLSearchParams(location.search).get('oefen')) await account.start();
  taalOp(bewaar.lees('taal', 'en')); naarStart(); drukteVan($('#niveaus input:checked').value);
  let voorbeeld = new Grondradar($('#voorbeeld'), veld, { vast: true });
  const tekenVoorbeeld = () => voorbeeld.teken();
  const kiesVeld = async id => { veld = await laadVeld(id); if ($(`[name=veld]:checked`)?.value !== id) return; bewaar.zet('veld', id); voorbeeld = new Grondradar($('#voorbeeld'), veld, { vast: true }); tekenVoorbeeld(); tekenOnderschrift(); };
  new ResizeObserver(tekenVoorbeeld).observe($('#voorbeeld')); Promise.all(['700 12px "B612 Mono"', '12px "B612 Mono"'].map(f => document.fonts?.load(f))).then(tekenVoorbeeld); tekenVoorbeeld();

  const naar = deel => { for (const d of ['menu', 'startform', 'samen']) $('#' + d).hidden = d !== deel; $('#positieveld').hidden = !!samenRol; $('#paneel').scrollTop = 0; };
  $('#single').onclick = () => { samenRol = null; naar('startform'); }; $('#terug').onclick = () => naar(samenRol ? 'samen' : 'menu'); $('#multi').onclick = () => naar('samen'); $('#samen [data-terug]').onclick = () => { samenRol = null; naar('menu'); };
  $('#samenverder').onclick = () => { samenRol = $('[name=rol]:checked').value; naar('startform'); };
  formulier($('#meedoen'), async d => doeMee(d.code.toUpperCase()));
  $('#saves').addEventListener('click', e => {
    const w = e.target.closest('[data-wis]'), v = e.target.closest('[data-verder]');
    if (w) { if (w.dataset.zeker) { saves.wis(w.dataset.wis); tekenMenu(); } else { w.dataset.zeker = 1; w.textContent = tm('wissenZeker'); } }
    if (v) { const s = saves.lees().find(q => q.id === v.dataset.verder); if (s) hervat(s).catch(stuk); }
  });
  $('#startform').addEventListener('input', e => { if (e.target.type === 'range') e.target.nextElementSibling.textContent = e.target.value; });
  $('#startform').addEventListener('change', e => { if (e.target.name === 'positie') $('[name=vertrek]').closest('label').hidden = e.target.value === 'app'; if (e.target.name === 'veld') kiesVeld(e.target.value).catch(stuk); if (e.target.name === 'weer') $('#metarveld').hidden = e.target.value !== 'eigen'; if (e.target.name === 'niveau') { drukteVan(e.target.value); bewaar.zet('niveau', e.target.value); } });
  $('#startform').addEventListener('submit', e => { e.preventDefault(); begin(Object.fromEntries(new FormData(e.target))); });
  document.addEventListener('click', e => { const k = e.target.closest('[data-taal]'); if (k) taalOp(k.dataset.taal); });
  instellingen(); await spraak.kies(bewaar.lees('motor', 'auto'));
  const oef = new URLSearchParams(location.search).get('oefen'); if (oef) await beginOefening(oef);
}

async function metarVoor(keus, eigen) {
  const nu = new Date(), p = n => String(n).padStart(2, '0'), stempel = `${p(nu.getUTCDate())}${p(nu.getUTCHours())}${p(nu.getUTCMinutes())}Z`;
  if (keus === 'eigen' && eigen.trim()) return { metar: eigen.trim() };
  if (keus === 'mooi') return { metar: `${veld.icao} ${stempel} ${String(Math.round(veld.kop(veld.combinaties[0].landing[0]).koers / 10) * 10 || 360).padStart(3, '0')}06KT CAVOK 12/06 Q1018 NOSIG` };
  try { const r = await fetch(`weer.php?veld=${veld.icao}`, { signal: AbortSignal.timeout?.(6000) }), j = await r.json(); if (r.ok && j.metar) return { metar: j.metar }; } catch { /* geen server of geen verbinding */ }
  return { metar: maakMetar(veld.icao, nu), verzonnen: true };
}

const POS = { gnd: 'Ground', twr: 'Tower', beide: 'Ground and Tower', app: 'Approach' };
/** Wat het scherm doet als de simulatie iets meldt. */
const haken = {
  onRadio: r => { r.vlucht.roept = true; if (samen && !sim.mijn(r.vlucht)) { samen.stuur({ s: 'radio', id: r.vlucht.id, tekst: r.tekst }); return; } radio.piloot(r.vlucht, r.tekst, sim.klok); if (!gekozen || !sim.vlucht(gekozen)?.opFreq) kies(r.vlucht.id); },
  onGebeurd: r => { if (samen?.gastheer) samen.stuur({ s: 'gebeurd', soort: r.soort, p: r.p, id: r.id, tekst: r.tekst, waarden: r.waarden }); if (r.p < 0 && r.soort !== 'wachten') { const s = t(r.tekst, r.waarden); radio.systeem(`${s} (${r.p})`, sim.klok); $('#melding').textContent = s; $('#melding').hidden = false; meldingTot = performance.now() + 6000; } }
};
const zetRadio = () => { radio = new Radio($('#radio')); radio.aan = bewaar.lees('geluid', true); radio.wek(); for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => radio.wek(), true); };

/** Dag en nacht beginnen op een vast uur, zodat het licht klopt met de klok. */
function beginTijd(keus) { const d = new Date(); if (keus !== 'nu') d.setUTCHours((keus === 'nacht' ? 23 : 12) - Math.round(veld.pos[1] / 15), 0, 0, 0); return d; }

async function begin(keus) {
  veld = await laadVeld(keus.veld); const regel = NIVEAU[keus.niveau] ?? NIVEAU.beginner, { metar, verzonnen } = await metarVoor(keus.weer, keus.metar ?? ''), weer = leesMetar(metar);
  let combinatie = kiesCombinatie(veld.combinaties, weer.wind, b => veld.kop(b).koers);
  const begint = beginTijd(keus.tijd);
  combinatie = openBanen(combinatie, +keus.aankomst, +keus.vertrek, (begint.getUTCHours() + Math.round(veld.pos[1] / 15) + 24) % 24);
  if (regel.eenBaan) combinatie = { landing: combinatie.landing.slice(0, 1), start: combinatie.start.slice(0, 1) };
  zetRadio();
  if (samenRol) keus.positie = 'beide';
  sim = new (keus.positie === 'app' ? Nadering : Sim)({ samen: !!samenRol, ik: samenRol, positie: keus.positie, veld, maatschappijen, weer, combinatie, regel, perUurA: +keus.aankomst, perUurV: +keus.vertrek, begin: begint, ...haken });
  // Meteen iets te doen: vertrekkers al onderweg en een aankomer op de eindnadering
  if (keus.positie === 'app') { sim.binnen(); sim.volgende = sim.tijd + 90; }
  else if (+keus.vertrek) { if (sim.ground) { for (const om of regel.eenBaan ? [4] : [4, 25]) { const v = sim.vertrek(); if (v) v.klaarOm = sim.tijd + om; } if (sim.tower) sim.vertrek(.75); } else { sim.vertrek(.8); if (!regel.eenBaan) sim.vertrek(.55); } }
  if (+keus.aankomst && keus.positie !== 'app') sim.aankomst(combinatie.landing[0], (sim.tower ? 10 : 4) * NM);
  dienst = { id: Date.now().toString(36), veld: keus.veld, naam: veld.naam, positie: keus.positie, niveau: keus.niveau, metar, verzonnen: !!verzonnen };
  if (samenRol) await openKamer();
  speel(t('begonnen', { roep: `${veld.roep} ${samen ? ROL[samen.rol] : POS[sim.positie]}`, landen: combinatie.landing.join(t('en')), starten: combinatie.start.join(t('en')) }));
}
/* ── samen spelen ── */
const ROL = { gnd: 'Ground', twr: 'Tower' }, schoon = (k, w) => typeof w === 'string' ? w.replace(/[<>&"'`]/g, '') : w; // wat van een ander komt, mag nooit opmaak worden
async function openKamer() {
  const { code } = await api('kamer_maak', { rol: samenRol, kop: { ...dienst }, stand: JSON.stringify(sim.bewaar()) }); dienst.kamer = code; pauze = true;
  samen = new Samen({ api, code, gastheer: true, rol: samenRol, sim: () => sim, opMaat, opBericht: b => {
    b = JSON.parse(JSON.stringify(b), schoon); if (b.s === 'weg') return; const v = sim.vlucht(b.id); if (b.s !== 'doe' || !v || !Array.isArray(b.opdrachten)) return;
    const ik = sim.ik; sim.ik = samen.ander; const { zin } = doeOpdrachten(v, b.opdrachten.slice(0, 6), !!b.wind); sim.ik = ik; v.roept = false; setTimeout(() => samen.stuur({ s: 'radio', id: v.id, tekst: zin, terug: true }), 500);
  } });
}
async function doeMee(code) {
  const k = await api('kamer_in', { code }), kop = JSON.parse(JSON.stringify(k.kop), schoon), stand = JSON.parse(k.stand, schoon); veld = await laadVeld(kop.veld); dienst = { ...kop, kamer: code }; zetRadio();
  sim = Sim.herstel(stand, { veld, maatschappijen }); sim.ik = k.rol; sim.regels = [];
  samen = new Samen({ api, code, gastheer: false, rol: k.rol, nr: k.nr, sim: () => sim, opMaat, opStand: s => { pauze = !!s.pauze; }, opBericht: b => {
    b = JSON.parse(JSON.stringify(b), schoon);
    if (b.s === 'radio') { const v = sim.vlucht(b.id); if (b.terug) setTimeout(() => sim.onderweg?.delete(b.id), 1200); else if (v) v.roept = true; radio.piloot(v ?? { id: String(b.id), soort: 'A' }, String(b.tekst), sim.klok); if (v && (!gekozen || !sim.vlucht(gekozen) || !sim.mijn(sim.vlucht(gekozen)))) kies(v.id); }
    else if (b.s === 'gebeurd' && /^r_\w+$/.test(b.tekst) && Number.isFinite(b.p)) { sim.regels.push(b); haken.onGebeurd({ ...b, waarden: b.waarden ?? {} }); }
    else if (b.s === 'einde') { samen.klaar = true; pauze = true; radio.systeem(t('sa_over', { naam: samen.maat ?? '' }), sim.klok); eindeDienst(); }
  } });
  const neem = samen.neem.bind(samen); samen.neem = s => neem(JSON.parse(JSON.stringify(s), schoon)); samen.neem(stand);
  speel(t('begonnen', { roep: `${veld.roep} ${ROL[k.rol]}`, landen: sim.combinatie.landing.join(t('en')), starten: sim.combinatie.start.join(t('en')) }));
}
/** Het maatje komt erbij, valt weg of komt terug. */
function opMaat({ naam, weg }) {
  const el = $('#maat'), pos = ROL[samen.ander]; el.hidden = !naam; el.textContent = weg ? t('sa_wacht', { naam }) : t('sa_met', { naam, pos }); el.classList.toggle('weg', weg);
  if (samen.gastheer) {
    if (naam && !weg) { sim.ik = samen.rol; if (!samen.begonnen) { samen.begonnen = true; $('#oefening').hidden = true; } if (pauze) zetPauze(false); radio.systeem(t('sa_erbij', { naam, pos }), sim.klok); }
    else if (naam && weg && samen.begonnen) { sim.ik = null; radio.systeem(t('sa_weg', { naam }), sim.klok); }
  } else if (weg) { pauze = true; radio.systeem(t('sa_gastweg', { naam: naam ?? '' }), sim.klok); } else radio.systeem(t('sa_erbij', { naam, pos }), sim.klok);
}
async function samenLoop() { while (!samen.klaar) { await samen.tik({ pauze }); await new Promise(k => setTimeout(k, 900)); } }

/** Een oefening uit de handleiding: één situatie, één doel. */
async function beginOefening(id) {
  const o = OEFENINGEN.find(q => q.id === id); if (!o) return; veld = await laadVeld(o.veld); const weer = leesMetar(o.metar);
  zetRadio(); let stil = true;
  const h = { onRadio: r => { if (!stil) haken.onRadio(r); else r.vlucht.roept = true; }, onGebeurd: r => { if (!stil) haken.onGebeurd(r); } };
  sim = new Sim({ positie: 'beide', veld, maatschappijen, weer, combinatie: o.banen, regel: { ...NIVEAU.beginner, typen: true, zelfKruisen: false }, perUurA: 0, perUurV: 0, begin: beginTijd('dag'), ...h });
  oefening = { ...o, st: { v: zetKlaar(sim, o) } }; stil = false; dienst = { metar: o.metar };
  speel(oefening.titel[0]); kies(oefening.st.v.id); tekenOefening();
}
function tekenOefening(af) {
  const i = OEFENINGEN.findIndex(q => q.id === oefening.id), n = welkeTaal() === 'nl' ? 1 : 0, vol = OEFENINGEN[i + 1], el = $('#oefening'); el.hidden = false; el.className = af ?? ''; el.lang = welkeTaal();
  el.innerHTML = `<b>${oefening.titel[n]}</b><p>${af ? tm(af === 'goed' ? 'o_goed' : 'o_mis') : oefening.doe[n].replace('{id}', oefening.st.v.id)}</p><nav>${af === 'goed' ? (vol ? `<a class="hoofd" href="?oefen=${vol.id}">${tm('o_volgende')}</a>` : `<a class="hoofd" href="./">${tm('o_spelen')}</a>`) : ''}${af ? `<a href="?oefen=${oefening.id}">${tm('o_opnieuw')}</a>` : ''}<a href="help/#oefenen">${tm('o_terug')}</a></nav>`;
  if (af === 'goed') bewaar.zet('geoefend', [...new Set([...bewaar.lees('geoefend', []), oefening.id])]);
}

async function hervat(s) {
  let { stand, op, ...d } = s; if (!stand) stand = JSON.parse((await api('save', { id: s.id })).stand); veld = await laadVeld(d.veld); dienst = d; zetRadio();
  sim = (stand.positie === 'app' ? Nadering : Sim).herstel(stand, { veld, maatschappijen, ...haken }); speel(t('hervat', { roep: `${veld.roep} ${POS[sim.positie]}` }));
}

function speel(eersteRegel) {
  const { weer, combinatie, regel } = sim, w = weer.wind;
  $('#start').hidden = true; $('#werk').hidden = false; $('#werk').classList.toggle('eenvoudig', !regel.metar); $('#invoervak').hidden = !regel.typen; document.title = `${veld.icao} ${POS[sim.positie]} – ATC Tower Simulator`;
  $('#frequentie').textContent = `${veld.roep.toUpperCase()} ${[sim.ground && sim.ik !== 'twr' && `GND ${veld.freq.gnd}`, sim.tower && sim.ik !== 'gnd' && `TWR ${veld.freq.twr}`, sim.positie === 'app' && `APP ${veld.freq.app}`].filter(Boolean).join('  ')}`;
  $('#banen').innerHTML = `<i class="t-aankomst" title="${t('landingsbanen')}">ARR ${combinatie.landing.join(' ')}</i>${sim.positie === 'app' ? '' : `<i class="t-vertrek" title="${t('startbanen')}">DEP ${combinatie.start.join(' ')}</i>`}`;
  $('#windkort').textContent = `${w.kt < 3 ? 'CALM' : `${w.vrb ? 'VRB' : String(w.richting).padStart(3, '0')}/${String(w.kt).padStart(2, '0')}${w.vlaag ? 'G' + w.vlaag : ''}`}  Q${weer.qnh}`;
  $('#metar').textContent = dienst.metar;
  $('#windbanen').innerHTML = `<dt>ATIS</dt><dd>${atisLetter(sim.begin)}, QNH ${weer.qnh}${dienst.verzonnen ? t('verzonnen') : ''}</dd>`
    + [...new Set([...combinatie.landing, ...combinatie.start])].map(b => { const q = windOpBaan(w, veld.kop(b).koers); return `<dt>${t('baan', { b })}</dt><dd>${q.tegen >= 0 ? t('tegen', { n: q.tegen }) : t('rug', { n: -q.tegen })}, ${t('dwars', { n: q.dwars })}</dd>`; }).join('');
  $('#start').remove(); // het voorbeeld hoeft niet meer mee te tekenen
  // De eigen indeling, los voor de eenvoudige en de volledige werkplek
  const soort = 'indeling4-' + (sim.positie === 'app' ? 'app-' : '') + (regel.metar ? 'vol' : 'eenvoudig');
  vensters = new Vensters($('#vlak'), [
    { id: 'lijst', el: $('#lijst'), titel: t('lijst'), std: [.008, .06, .255, .5], open: true },
    { id: 'nadering', el: $('#inzet'), titel: t('nadering'), std: [.008, .57, .255, .42], open: sim.positie !== 'app' },
    { id: 'radio', el: $('#radio'), titel: t('radio'), std: [.742, .06, .25, .3], open: true },
    { id: 'vlucht', el: $('#vlucht'), titel: t('vluchtpaneel'), std: [.742, .595, .25, .345], open: true },
    { id: 'strips', el: $('#strippen'), titel: t('strippen'), std: [.27, .66, .46, .33], open: false },
    { id: 'weer', el: $('#weer'), titel: t('weerAtis'), std: [.742, .38, .25, .24], open: false },
    { id: 'banen', el: $('#banenpaneel'), titel: t('banenpaneel'), std: [.77, .64, .22, .34], open: false }
  ], bewaar.lees(soort, null), s => { bewaar.zet(soort, s); vensterKnoppen(); }, w => {
    if (w) toetsenIn(w); else { $('#melding').textContent = t('popup'); $('#melding').hidden = false; meldingTot = performance.now() + 9000; }
  });
  const keuze = $('#schermkeuze'); keuze.onclick = e => { const k = e.target.closest('button'); if (!k) return; const { v, los, a } = k.dataset;
    if (v) vensters.toon(v); if (los) vensters.zetLos(los); if (a === 'los') vensters.allesLos(); if (a === 'terug') vensters.terug(); if (a === 'std') { vensters.herstel(); radar.heelVeld(); } vensterKnoppen(); };
  vensterKnoppen(); $('#indeling').hidden = false; $('#indeling').onclick = () => { vensters.herstel(); radar.heelVeld(); $('#toetsen').close(); };
  radar = new Grondradar($('#radar'), veld, { soort: 'grond' }); lucht = new Grondradar($('#lucht'), veld, { soort: 'lucht' }); for (const q of [radar, lucht]) Object.assign(q, { landing: combinatie.landing, start: combinatie.start, mijn: v => sim.mijn(v), onKies: v => kies(v?.id ?? null), onMenu: (v, x, y, doc) => vluchtMenu(doc, x, y, v, sim, (k, b) => geef(v, k, b)) });
  if (sim.positie === 'app') { $('#tabs [data-tab=nadering]').hidden = true; radar.ver = true; radar.onKoers = (v, g) => { wens = {}; voer(v, [{ soort: 'koers', graden: g }]); }; }
  radar.heelVeld(); lucht.metLucht(); $('#lijst').onclick = e => { const r = e.target.closest('[data-id]'); if (r) kies(r.dataset.id); };
  if (!bestemmingen) haal('data/bestemmingen.json').then(d => { bestemmingen = d; }).catch(() => {});
  spraak.warm(); spraak.bereid().then(goed => { if (!goed) toonFout(); }); bedien(); vorige = performance.now(); draai(); radio.systeem(eersteRegel, sim.klok);
  setInterval(() => { if (!pauze) slaOp(); }, 10000); addEventListener('pagehide', () => slaOp());
  if (samen) {
    $('#snelheid').hidden = true; if (!samen.gastheer) $('#pauze').hidden = true;
    if (samen.gastheer) { zetPauze(true); const el = $('#oefening'); el.hidden = false; el.lang = welkeTaal(); el.innerHTML = `<b class="kamercode">${samen.code}</b><p>${tm('sa_geef')}</p>`; }
    samenLoop();
  }
}

const vensterKnoppen = () => { if (vensters) $('#schermkeuze').innerHTML = [...vensters.l.values()].map(v => `<div><button type="button" data-v="${v.id}" aria-pressed="${v.open}"><i></i>${v.titel}</button><button type="button" data-los="${v.id}">${v.los ? 'Show' : 'Pop out'}</button></div>`).join('') + `<hr><button type="button" data-a="los" title="${t('alleslosT')}">${t('alleslos')}</button>${vensters.aantalLos ? `<button type="button" data-a="terug">${t('allesterug')}</button>` : ''}<button type="button" data-a="std">${t('indeling')}</button>`; };
const toonSchermen = (open = $('#schermkeuze').hidden) => { $('#schermkeuze').hidden = !open; $('#schermen').setAttribute('aria-expanded', open); };

/* ── elke beeldverversing ── */
function beeld(nu) {
  if (nu <= vorige) return;
  const dt = Math.min(.25, (nu - vorige) / 1000); vorige = nu;
  if (!pauze) { rest += dt * snel; let n = 0; while (rest >= .25 && n++ < 40) { sim.stap(.25); rest -= .25; } }
  const bezet = new Set(sim.vluchten.filter(v => v.opBaan != null).map(v => v.opBaan));
  radar.zetVrij(vensters.leeg);
  for (const q of vensters.isOpen('nadering') ? [radar, lucht] : [radar]) { q.gekozen = gekozen; q.teken(sim.vluchten, bezet); }
  if (nu - (beeld.traag ?? 0) > 250) {
    beeld.traag = nu;
    if (vensters.isOpen('strips')) tekenStrippen($('#strippen'), sim, gekozen); if (vensters.isOpen('vlucht')) tekenVlucht($('#vlucht'), sim.vlucht(gekozen), sim, bestemmingen); if (vensters.isOpen('lijst')) tekenLijst($('#lijst'), sim, gekozen); if (vensters.isOpen('banen')) tekenBanen($('#banenbeeld'), veld, sim, bezet); tekenBalk($('#gekozen'), $('#knoppen'), $('#tip'), sim.vlucht(gekozen), sim, wens);
    $('#klok').textContent = sim.klok.toISOString().slice(11, 19); $('#score').textContent = sim.score;
    if (oefening && !oefening.af) { const { v } = oefening.st; if (oefening.klaar(sim, v, oefening.st)) { oefening.af = 'goed'; tekenOefening('goed'); } else if (oefening.mis?.(sim, v) || !sim.vluchten.includes(v)) { oefening.af = 'mis'; tekenOefening('mis'); } }
    if (meldingTot && nu > meldingTot) { $('#melding').hidden = true; meldingTot = 0; }
    if (gekozen && !sim.vlucht(gekozen)) gekozen = null;
  }
}
/** Loopt mee met het scherm. Staat het hoofdvenster achter een ander venster, dan stopt de browser dat; een klok in een werker houdt het spel en de losse vensters dan gaande. */
function draai() {
  const elk = nu => { beeld(nu); requestAnimationFrame(elk); }; requestAnimationFrame(elk);
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 100)'], { type: 'text/javascript' }))); w.onmessage = () => { const nu = performance.now(); if (nu - vorige > 180) beeld(nu); }; } catch { /* dan alleen als het venster zichtbaar is */ }
}

let wens = {}; // koers, hoogte en snelheid die de speler op de radar aan het instellen is
let bestemmingen = null; // per vliegveld en maatschappij, voor het vluchtpaneel
function kies(id) { if (id !== wens.id) wens = {}; gekozen = id; aanvul(); }
/** Een opdracht met een knop, cijfertoets of het menu bij het vliegtuig. */
function geef(v, k, baan) { if (k && sim.vlucht(v?.id)) voer(v, [k === 'over' ? { soort: 'over', naar: sim.naar(v) } : { soort: k, ...(baan ? { baan } : {}) }], true); }
function stuurWens(v) { const veld_ = { koers: 'graden', hoogte: 'voet', snelheid: 'knopen' }, l = Object.keys(WAARDE).filter(k => wens[k] != null).map(k => ({ soort: k, [veld_[k]]: wens[k] })); wens = {}; if (l.length) voer(v, l); }
/** Grijze tekst achter wat er getypt is; pijl rechts of Tab neemt hem over. */
function aanvul() { const i = $('#invoer'); if (!i || !sim) return ''; const heel = vulAan(i.value, sim.vlucht(gekozen), sim); $('#aanvulling').textContent = heel || (i.value ? '' : gekozen ? '' : t('tikEnter')); return heel; }

/** Tijdens het praten: rood als de microfoon echt loopt, met de tekst die al verstaan is. */
function live(soort, tekst) { if (!$('#ptt').matches('.open, .aan')) return; $('#ptt').classList.replace('open', 'aan'); $('#verstaan').className = ''; $('#verstaan').textContent = tekst || t('s_praat'); }
const toonFout = () => { $('#verstaan').className = 'fout'; $('#verstaan').textContent = spraak.fout ? t(...spraak.fout) : t(spraak.motor ? 'nietGehoord' : 's_geen'); };

/* ── opdrachten ── */
/** Voert opdrachten uit voor één vlucht en laat de piloot teruglezen. metWind: de speler noemde de wind. */
function voer(v, opdrachten, metWind = false) {
  v.roept = false; kies(v.id); let zin = null, ok = true;
  opdrachten = opdrachten.map(o => o.soort === 'koers' && !o.kant ? { ...o, kant: ((o.graden - v.koers + 540) % 360) - 180 < 0 ? 'left' : 'right' } : o);
  const gezegd = opdrachten.map(o => atcZin({ ...o, baan: o.baan ?? (o.soort === 'kortvoor' ? undefined : v.wachtOp != null ? veld.banen[v.wachtOp].a : v.baan) }, v, sim)).join(', ');
  radio.atc(`${roep(v)}, ${gezegd}`, sim.klok);
  if (samen && !samen.gastheer) { samen.stuur({ s: 'doe', id: v.id, opdrachten, wind: metWind }); (sim.onderweg ??= new Set()).add(v.id); setTimeout(() => sim.onderweg.delete(v.id), 7000); return true; }
  ({ zin, ok } = doeOpdrachten(v, opdrachten, metWind));
  setTimeout(() => radio.piloot(v, zin, sim.klok), 700);
  return ok;
}
/** Laat de piloot de opdrachten uitvoeren; geeft wat hij antwoordt. */
function doeOpdrachten(v, opdrachten, metWind) {
  let zin = null, ok = true; const slot = `, ${roep(v)}`, delen = [];
  for (const o of opdrachten) { const r = sim.opdracht(v, { ...o, metWind }); if (!r.ok) { ok = false; zin = r.zin; break; } delen.push(r.zin.endsWith(slot) ? r.zin.slice(0, -slot.length) : r.zin); }
  if (v.soort === 'V' && radar && !radar.start.includes(v.baan)) radar.start = lucht.start = [...radar.start, v.baan]; // een baan die de speler zelf aanwees
  if (ok) zin = delen.length > 1 ? delen.map((d, i) => i ? d[0].toLowerCase() + d.slice(1) : d).join(', ') + slot : delen[0].includes(roep(v)) ? delen[0] : delen[0] + slot;
  return { zin, ok };
}

/** Een getypte of gesproken zin. zinnen: de mogelijkheden, de waarschijnlijkste eerst. */
function zin(zinnen, gesproken) {
  const el = $('#verstaan'), opFreq = sim.opFreq; let eerste = null;
  for (const z of zinnen) {
    let r = vertaal(z, opFreq, veld.baannamen, veld.namen);
    // Begint de zin meteen met de opdracht, dan is de gekozen vlucht bedoeld
    if (r.fout === 'roepnaam' && opFreq.some(q => q.id === gekozen)) { const q = vertaal(`${gekozen} ${z}`, opFreq, veld.baannamen, veld.namen); if (!q.fout && q.meteen) r = q; }
    eerste ??= r;
    if (!r.fout) { el.className = ''; el.textContent = t(gesproken ? 'verstaan' : 'verstuurd', { z }); if (oefening) oefening.st[gesproken ? 'gesproken' : 'getypt'] = true; voer(r.vlucht, r.opdrachten, r.wind); return true; }
  }
  el.className = 'fout';
  if (!eerste) toonFout();
  else if (eerste.fout === 'roepnaam') el.textContent = t('geenRoep', { z: zinnen[0] });
  else { el.textContent = t('geenOpdracht', { z: zinnen[0] }); radio.atc(zinnen[0], sim.klok); setTimeout(() => radio.piloot(eerste.vlucht, `Say again, ${roep(eerste.vlucht)}`, sim.klok), 600); }
  return false;
}

function zetPauze(aan) { pauze = aan; $('#pauze').setAttribute('aria-pressed', pauze); $('#pauze span').textContent = t(pauze ? 'verder' : 'pauze'); if (pauze) radio.stil(); }
/** Het overzicht van de dienst. Bij samen spelen is er niets te bewaren. */
function eindeDienst() {
  const per = new Map(); for (const r of sim.regels) { const q = per.get(r.tekst) ?? [0, 0]; q[0]++; q[1] += r.p; per.set(r.tekst, q); }
  const naam = k => t(k, { id: 'aircraft', b: 'runway', ids: '' }).replace(/: ?$/, '');
  $('#uitslagtabel').innerHTML = `<tr><td>${t('duur')}</td><td>${t('min', { n: Math.floor(sim.tijd / 60) })}</td></tr>` + [...per].map(([k, [n, p]]) => `<tr><td>${n} × ${naam(k)}</td><td>${p > 0 ? '+' : ''}${p}</td></tr>`).join('') + `<tr><td><b>${t('score')}</b></td><td><b>${sim.score}</b></td></tr>`;
  $('#opslaan').hidden = !!samen; if (samen?.klaar) $('#uitslag [data-sluit]').hidden = true; if (!$('#uitslag').open) $('#uitslag').showModal();
}
/** Rondt de dienst af: punten, level en badges, en dan terug naar het menu. */
async function rondAf() {
  const k = $('#afronden'); if (k.dataset.klaar) { location.reload(); return; }
  if (samen?.gastheer && !samen.klaar) { samen.stuur({ s: 'einde' }); await samen.tik({ pauze: true }); samen.klaar = true; }
  if (!account.in) { await saves.wis(dienst.id); dienst = null; location.reload(); return; }
  k.disabled = true;
  try {
    const d = dienst; if (d) { const r = await api('klaar', { id: d.id, veld: d.veld, positie: samen ? samen.rol : sim.positie, niveau: d.laagste ?? d.niveau, minuten: Math.floor(sim.tijd / 60), score: sim.score, starts: sim.teller.vertrek, landingen: sim.teller.landing, incidenten: sim.teller.incident, doorstarts: sim.teller.doorstart, kamer: d.kamer ?? '' }); dienst = null; saves.wis(d.id); $('#winst').innerHTML = winst(r); }
    $('#opslaan').hidden = true; $('#uitslag [data-sluit]').hidden = true; k.dataset.klaar = 1; k.textContent = tm('a_naarmenu');
  } catch { $('#winst').innerHTML = `<p class="formfout">${tm('a_nietbewaard')}</p>`; }
  k.disabled = false;
}

/* ── bediening ── */
function bedien() {
  $('#strippen').addEventListener('click', e => { const s = e.target.closest('.strip'); if (s) kies(s.dataset.id); });
  $('#knoppen').addEventListener('click', e => { const k = e.target.closest('[data-o]'); if (k) geef(sim.vlucht(gekozen), k.dataset.o, k.dataset.baan);
    const v = sim.vlucht(gekozen), w = e.target.closest('[data-w]'); if (!v) return;
    if (w) { const k = w.dataset.w, [st, lo, hi] = WAARDE[k]; let n = wensVan(v, wens, k) + st * w.dataset.r; n = k === 'koers' ? (Math.round(n / 10) * 10 + 360) % 360 || 360 : Math.max(lo, Math.min(hi, n)); wens = { ...(wens.id === v.id ? wens : {}), id: v.id, [k]: n }; beeld.traag = 0; }
    if (e.target.closest('[data-stuur]')) stuurWens(v);
    if (e.target.closest('[data-advies]')) { const a = sim.advies(v); if (a?.o) { const { tekst, waarden, o, ...rest } = a; wens = {}; voer(v, [{ soort: o, ...rest }]); } }
  });
  const inv = $('#invoer'), log = []; let plek = 0; inv.addEventListener('input', aanvul);
  inv.addEventListener('keydown', e => {
    const heel = aanvul();
    if (e.key === 'Enter' && inv.value.trim()) { const z = inv.value.trim(); log.push(z); plek = log.length; zin([...(gekozen ? [`${gekozen} ${z}`] : []), z].sort((a, b) => !!vertaal(a, sim.opFreq, veld.baannamen, veld.namen).fout - !!vertaal(b, sim.opFreq, veld.baannamen, veld.namen).fout), false); inv.value = ''; aanvul(); }
    else if (heel && (e.key === 'Tab' || (e.key === 'ArrowRight' && inv.selectionStart === inv.value.length))) { e.preventDefault(); inv.value = heel; aanvul(); }
    else if (e.key === 'ArrowUp' && log.length) { e.preventDefault(); plek = Math.max(0, plek - 1); inv.value = log[plek]; aanvul(); }
    else if (e.key === 'ArrowDown' && log.length) { e.preventDefault(); plek = Math.min(log.length, plek + 1); inv.value = log[plek] ?? ''; aanvul(); }
    else if (e.key === 'Escape') { inv.value = ''; aanvul(); inv.blur(); }
  });

  const ptt = $('#ptt'); let praat = false;
  const aan = async () => { if (praat) return; praat = true; radio.wek(); radio.stil(); if (!spraak.motor) { toonFout(); praat = false; return; } ptt.classList.add('open'); $('#verstaan').className = ''; $('#verstaan').textContent = t('s_start');
    if (await spraak.begin()) radio.klik(); else { praat = false; ptt.classList.remove('open', 'aan'); toonFout(); } };
  const uit = async () => { if (!praat) return; praat = false; ptt.classList.remove('open', 'aan'); ptt.classList.add('bezig'); $('#verstaan').className = ''; $('#verstaan').textContent = t('herkennen'); const l = await spraak.eind(); ptt.classList.remove('bezig'); radio.klik(true); zin(l, true); };
  const afbreken = async () => { praat = false; ptt.classList.remove('open', 'aan'); $('#verstaan').textContent = ''; await spraak.eind(true); };
  ptt.addEventListener('pointerdown', e => { e.preventDefault(); aan(); }); ptt.addEventListener('pointerup', uit); ptt.addEventListener('pointerleave', uit);

  /* Spreektoets: Ctrl links of rechts, ook vanuit het typveld. Ctrl met een andere toets is geen praten. */
  const isPtt = e => e.code === 'ControlLeft' || e.code === 'ControlRight';
  toetsenIn = w => {
  w.addEventListener('keydown', e => {
    if (isPtt(e)) { if (!e.repeat && !e.altKey && !document.querySelector('dialog[open]')) aan(); return; }
    if (praat) { afbreken(); return; }
    const f = { F1: () => toonSchermen(), F2: wissel, F3: sneller, F4: openInstellingen }[e.key]; if (f && !e.altKey && !e.ctrlKey && !document.querySelector('dialog[open]')) { e.preventDefault(); if (!e.repeat) f(); return; }
    if (e.target.closest('input, select, dialog') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (sim.regel.typen && /^[a-z]$/i.test(e.key)) { window.focus(); $('#invoer').focus(); }
    else if (e.key === 'Escape') { if (!$('#schermkeuze').hidden) toonSchermen(false); else kies(null); }
    else if (e.key === 'Enter' && wens.id && sim.vlucht(wens.id)) stuurWens(sim.vlucht(wens.id));
    else if (/^[1-6]$/.test(e.key)) $('#knoppen').querySelectorAll('[data-o]')[e.key - 1]?.click();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const l = [...$('#lijst').querySelectorAll('button:not(.stil)')].map(s => s.dataset.id); if (l.length) { const i = l.indexOf(gekozen); kies(l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1) + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % l.length]); } }
  }, true);
  w.addEventListener('keyup', e => { if (isPtt(e)) uit(); }, true); w.addEventListener('blur', () => { if (praat) afbreken(); });
  };
  toetsenIn(window);

  const wissel = () => { if (samen && (!samen.gastheer || !samen.begonnen)) return; zetPauze(!pauze); };
  const sneller = () => { if (samen) return; snel = snel === 1 ? 2 : snel === 2 ? 4 : 1; $('#snelheid span').textContent = snel + '×'; };
  $('#pauze').onclick = wissel; $('#snelheid').onclick = sneller; $('#schermen').onclick = () => toonSchermen();
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#schermkeuze, #schermen')) toonSchermen(false); });
  $('#zoomin').onclick = () => radar.zoom(1.4); $('#zoomuit').onclick = () => radar.zoom(1 / 1.4); $('#zoomveld').onclick = () => radar.heelVeld();
  $('#hulp').onclick = openInstellingen; $('#niveaunu').onchange = e => zetNiveau(e.target.value);
  $('#tabs').onclick = e => { const k = e.target.closest('[data-tab]'); if (!k) return; $('#vlak').dataset.tab = k.dataset.tab; for (const q of $('#tabs').children) q.setAttribute('aria-pressed', q === k); if (k.dataset.tab === 'radio') $('#radio').scrollTop = $('#radio').scrollHeight; };
  $('#einde').onclick = () => {
    if (oefening) { location.href = 'help/#oefenen'; return; }
    if (!pauze && !samen) wissel(); eindeDienst();
  };
  $('#opslaan').onclick = async () => { await Promise.race([slaOp(true), new Promise(k => setTimeout(k, 4000))]); dienst = null; location.reload(); };
  $('#afronden').onclick = rondAf;
  $('#uitslag').addEventListener('close', () => { if ($('#afronden').dataset.klaar) location.reload(); else if (pauze && !samen) wissel(); });
  addEventListener('beforeunload', () => radio.stil());
}

/** Een ander niveau tijdens de dienst. De banen en de drukte blijven; voor de punten telt het laagste niveau dat je speelde. */
function zetNiveau(n) {
  if (!NIVEAU[n] || !dienst || samen || oefening) return; const rij = Object.keys(NIVEAU);
  dienst.laagste = rij[Math.min(rij.indexOf(dienst.laagste ?? dienst.niveau), rij.indexOf(n))]; dienst.niveau = n; sim.regel = { ...NIVEAU[n], eenBaan: sim.regel.eenBaan };
  $('#werk').classList.toggle('eenvoudig', !sim.regel.metar); $('#invoervak').hidden = !sim.regel.typen; radio.systeem(`${t('niveau')}: ${t('n_' + n)}`, sim.klok); slaOp();
}
const vulNiveau = () => { const kan = !!dienst && !samen && !oefening && !$('#werk').hidden; $('#niveauvak').hidden = !kan; if (kan) $('#niveaunu').innerHTML = Object.keys(NIVEAU).map(n => `<option value="${n}"${n === dienst.niveau ? ' selected' : ''}>${tm('n_' + n)}</option>`).join(''); };
const openInstellingen = () => { vulNiveau(); vulMics(); $(`[name=motor][value=${bewaar.lees('motor', 'auto')}]`).checked = true; $('#toetsen').showModal(); };
/* Microfoon kiezen en testen */
let meting = null;
async function vulMics() { const l = await spraak.microfoons(); $('#mic').innerHTML = `<option value="">${tm('mic_std')}</option>` + l.filter(m => m.naam).map(m => `<option value="${veilig(m.id)}"${m.id === spraak.mic ? ' selected' : ''}>${veilig(m.naam)}</option>`).join(''); }
function stopMeting() { meting?.stop(); meting = null; $('#micbalk').hidden = true; $('#mictest').textContent = tm('mic_test'); }
async function meetMic() {
  let top = 0, n = 0; $('#micstand').textContent = '';
  const m = await spraak.meet(x => { $('#micbalk i').style.width = Math.min(100, x * 160) + '%'; top = Math.max(top, x); n++;
    if (top > .06) $('#micstand').textContent = tm('mic_goed', { n: meting?.naam ?? '' }); else if (n > 65) $('#micstand').textContent = tm('mic_stil', { n: meting?.naam ?? '' }); });
  if (!m) { $('#micstand').textContent = tm(...spraak.fout); return; }
  if (!$('#toetsen').open) return m.stop();
  meting = m; $('#micbalk').hidden = false; $('#mictest').textContent = tm('mic_stop'); $('#micstand').textContent = tm('mic_praat', { n: m.naam }); vulMics();
}

function instellingen() {
  $('#geluid').checked = bewaar.lees('geluid', true); $('#geluid').onchange = e => { bewaar.zet('geluid', e.target.checked); if (radio) { radio.aan = e.target.checked; if (!radio.aan) radio.stil(); } };
  $('#mictest').onclick = () => { if (meting) stopMeting(); else meetMic(); };
  $('#mic').onchange = async e => { bewaar.zet('mic', e.target.value); spraak.kiesMic(e.target.value); if (meting) { stopMeting(); await meetMic(); } };
  $('#toetsen').addEventListener('close', () => { stopMeting(); $('#micstand').textContent = ''; });
  $('[data-open=toetsen]').onclick = openInstellingen;
  $('#toetsen').addEventListener('change', async e => { if (e.target.name === 'motor') { bewaar.zet('motor', e.target.value); await spraak.kies(e.target.value); if (sim) spraak.warm(); } });
  for (const k of document.querySelectorAll('[data-sluit]')) k.onclick = () => k.closest('dialog').close();
}

/** Gaat er iets mis, dan staat er wat er is, met een knop om vers te laden. */
function stuk(f) {
  if ($('#stuk')) return; console.error(f);
  document.body.insertAdjacentHTML('afterbegin', `<p id="stuk">${veilig(tm('startfout', { f: f?.message ?? f }))} <button type="button">${tm('verversen')}</button></p>`); $('#stuk button').onclick = () => location.reload();
}
addEventListener('error', e => { if (e.error) stuk(e.error); }); addEventListener('unhandledrejection', e => stuk(e.reason));
opstart().catch(stuk);
if (navigator.serviceWorker && location.protocol === 'https:') navigator.serviceWorker.register('werker.js').catch(() => {});

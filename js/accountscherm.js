/* De schermen rond het account: inloggen, aanmelden, de regel met je level in het menu, en het venster met badges en wachtwoord. */
import { api, BADGE, titelVan } from './account.js';
import { tm, welkeTaal } from './taal.js';

const $ = s => document.querySelector(s), veilig = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const foutTekst = f => tm(['login', 'teveel', 'naam', 'email', 'wachtwoord', 'bestaat', 'kamer', 'vol'].includes(f.code) ? 'af_' + f.code : 'af_server');
const veld = (naam, tekst, soort, extra = '', uitleg = '') => `<label class="veld"><span>${tm(tekst)}</span><input name="${naam}" type="${soort}" required ${extra}>${uitleg ? `<i>${tm(uitleg)}</i>` : ''}</label>`;
/** Verstuurt een formulier; de fout komt onder de knop. */
export function formulier(f, doe) {
  f.addEventListener('submit', async e => { e.preventDefault(); const k = f.querySelector('[type=submit]'), m = f.querySelector('.formfout'); m.textContent = ''; k.disabled = true; try { await doe(Object.fromEntries(new FormData(f)), f); } catch (x) { m.textContent = foutTekst(x); } k.disabled = false; });
}
let nieuw = false;

/** Tekent het inlogscherm. klaar() als de speler het menu in mag. */
export function tekenInlog(account, klaar) {
  const el = $('#account'), opnieuw = () => tekenInlog(account, klaar);
  if (account.stand === 'wacht' || account.stand === 'dicht') {
    el.innerHTML = `<h2>${veilig(account.speler?.naam ?? '')}</h2><p>${tm(account.stand === 'wacht' ? 'a_wacht' : 'a_dicht')}</p><div class="knoppenrij"><button type="button" class="hoofdknop" data-kijk>${tm('a_kijk')}</button><button type="button" class="link" data-uit>${tm('a_uit')}</button></div><a class="groot" href="help/#oefenen"><b>${tm('hulp')}</b><i>${tm('a_oefen')}</i></a>`;
    el.querySelector('[data-kijk]').onclick = async () => { await account.start(); account.in || account.stand === 'geen' ? klaar() : opnieuw(); };
    el.querySelector('[data-uit]').onclick = async () => { await account.uit().catch(() => {}); opnieuw(); }; return;
  }
  el.innerHTML = nieuw
    ? `<form id="aanmeld"><h2>${tm('a_nieuw')}</h2>${veld('naam', 'a_naam', 'text', 'minlength="2" maxlength="24" autocomplete="username"')}${veld('email', 'a_mail', 'email', 'maxlength="190" autocomplete="email"')}${veld('wachtwoord', 'a_ww', 'password', 'minlength="10" autocomplete="new-password"', 'a_wwu')}<p class="t-dof">${tm('a_bewaart')}</p><button class="hoofdknop" type="submit">${tm('a_nieuw')}</button><p class="formfout" role="alert"></p><button type="button" class="link" data-wissel>${tm('a_heb')}</button></form>`
    : `<form id="login"><h2>${tm('a_in')}</h2>${veld('naam', 'a_naamofmail', 'text', 'maxlength="190" autocomplete="username"')}${veld('wachtwoord', 'a_ww', 'password', 'autocomplete="current-password"')}<button class="hoofdknop" type="submit">${tm('a_in')}</button><p class="formfout" role="alert"></p><button type="button" class="link" data-wissel>${tm('a_geen')}</button><p class="t-dof">${tm('a_vergeten')}</p></form><a class="groot" href="help/"><b>${tm('hulp')}</b><i>${tm('a_oefen')}</i></a>`;
  el.querySelector('[data-wissel]').onclick = () => { nieuw = !nieuw; opnieuw(); };
  formulier(el.querySelector('form'), async d => { if (nieuw) { await account.nieuw({ ...d, taal: welkeTaal() }); nieuw = false; } else await account.inloggen(d.naam, d.wachtwoord); account.in ? klaar() : opnieuw(); });
}

const balk = p => `<div class="xp" role="img" aria-label="${p.xp - p.van} / ${p.tot - p.van}"><i style="width:${Math.round((p.xp - p.van) / (p.tot - p.van) * 100)}%"></i></div>`;
/** De regel met naam en level boven in het menu. */
export function tekenIk(account, opUit) {
  const el = $('#ikben'), p = account.speler; el.hidden = !account.in; if (!account.in) return;
  el.innerHTML = `<b>${veilig(p.naam)}</b><span>${tm('a_level', { n: p.level, titel: titelVan(p.level) })}</span>${balk(p)}<span class="t-dof">${tm('a_punten', { n: p.tot - p.xp, l: p.level + 1 })}</span><nav><button type="button" class="link" data-profiel>${tm('a_profiel')}</button>${p.beheer ? `<a href="beheer/">${tm('a_beheer')}</a>` : ''}<button type="button" class="link" data-uit>${tm('a_uit')}</button></nav>`;
  el.querySelector('[data-uit]').onclick = async () => { await account.uit().catch(() => {}); opUit(); }; el.querySelector('[data-profiel]').onclick = () => tekenProfiel(account, opUit);
  if (p.tijdelijk && !tekenIk.gevraagd) { tekenIk.gevraagd = true; tekenProfiel(account, opUit); }
}
const badge = (k, heeft) => { const [op, naam, uitleg] = BADGE[k], n = welkeTaal() === 'nl' ? 1 : 0; return `<li class="${heeft ? 'heeft' : ''}"><i aria-hidden="true">${op}</i><b>${naam[n]}</b><span>${uitleg[n]}</span></li>`; };
export async function tekenProfiel(account, opUit) {
  const d = $('#profiel'), p = account.speler, ww = `<form><h3>${tm('a_wijzig')}</h3>${p.tijdelijk ? `<p>${tm('a_tijdelijk')}</p>` : ''}<input type="text" name="wie" value="${veilig(p.naam)}" autocomplete="username" hidden>${veld('oud', 'a_oud', 'password', 'autocomplete="current-password"')}${veld('nieuw', 'a_nieuwww', 'password', 'minlength="10" autocomplete="new-password"', 'a_wwu')}<button type="submit" class="knop">${tm('a_wijzig')}</button><p class="formfout" role="alert"></p></form>`;
  d.innerHTML = `<h2>${veilig(p.naam)}, ${tm('a_level', { n: p.level, titel: titelVan(p.level) })}</h2>${p.tijdelijk ? ww : ''}<h3>${tm('a_badges')}</h3><ul class="badges">${Object.keys(BADGE).map(k => badge(k, p.badges.includes(k))).join('')}</ul><h3>${tm('a_laatste')}</h3><div id="laatste"></div>${p.tijdelijk ? '' : ww}<form id="wegform"><h3>${tm('a_verwijder')}</h3><p class="t-dof">${tm('a_verwijderu')}</p>${veld('wachtwoord', 'a_ww', 'password', 'autocomplete="current-password"')}<button type="submit" class="knop gevaar">${tm('a_verwijder')}</button><p class="formfout" role="alert"></p></form><div class="knoppen"><button type="button" class="hoofd" data-sluit>${tm('sluiten')}</button></div>`;
  const [f, w] = [d.querySelector('form:not(#wegform)'), d.querySelector('#wegform')];
  formulier(f, async q => { await api('wachtwoord', { oud: q.oud, nieuw: q.nieuw }); p.tijdelijk = false; f.reset(); f.querySelector('.formfout').textContent = tm('a_gewijzigd'); });
  formulier(w, async q => { await api('weg', q); account.stand = 'uit'; account.speler = null; d.close(); opUit(); });
  d.querySelector('[data-sluit]').onclick = () => d.close(); if (!d.open) d.showModal(); d.scrollTop = 0;
  try { const l = (await api('overzicht')).diensten, P = { gnd: 'Ground', twr: 'Tower', beide: 'Ground and Tower', app: 'Approach' }; $('#laatste').innerHTML = l.length ? `<table>${l.map(q => `<tr><td>${new Date(q.op.replace(' ', 'T') + 'Z').toLocaleDateString(welkeTaal(), { dateStyle: 'medium' })}</td><td>${veilig(q.veld.toUpperCase())} ${P[q.positie]}</td><td>${tm('min', { n: q.minuten })}</td><td>${q.score}</td></tr>`).join('')}</table>` : `<p class="t-dof">${tm('a_geendienst')}</p>`; } catch { /* dan zonder lijst */ }
}
/** Wat een afgeronde dienst opleverde. */
export const winst = r => `<p class="winst"><b>${tm('a_erbij', { n: r.xp })}</b>${r.hoger ? ` ${tm('a_hoger', { n: r.speler.level, titel: titelVan(r.speler.level) })}` : ''}</p>${balk(r.speler)}<p class="t-dof">${tm('a_punten', { n: r.speler.tot - r.speler.xp, l: r.speler.level + 1 })}</p>${r.nieuw.length ? `<ul class="badges">${r.nieuw.map(k => badge(k, true)).join('')}</ul>` : ''}`;

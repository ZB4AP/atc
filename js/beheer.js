/* Beheer: accounts goedkeuren, afsluiten, een nieuw wachtwoord geven of verwijderen. */
import { api } from './account.js';
const el = document.querySelector('#beheer'), veilig = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), dag = d => d ? new Date(d.replace(' ', 'T') + 'Z').toLocaleString('nl', { dateStyle: 'medium', timeStyle: 'short' }) : 'nog nooit';
const FOUT = { code: 'Deze code klopt niet.', geencode: 'Vul in config.lokaal.php eerst een beheercode van minstens 12 tekens in.', aleen: 'Er is al een beheerder. Die kan hier inloggen.', teveel: 'Te veel pogingen. Wacht een kwartier.', jezelf: 'Je eigen account kun je hier niet wijzigen.', weg: 'Dit account bestaat niet meer.' };
const kop = '<header><h1>Accounts</h1><a href="./">Naar het spel</a></header>';
let melding = '';

function eerste() {
  el.innerHTML = `${kop}<form><p>Is dit jouw spel? Vul de beheercode uit config.lokaal.php in. Je account wordt dan goedgekeurd en beheerder.</p><label class="veld"><span>Beheercode</span><input name="code" type="password" required autocomplete="off"></label><button class="hoofdknop" type="submit">Word beheerder</button><p class="formfout" role="alert"></p></form>`;
  el.querySelector('form').onsubmit = async e => { e.preventDefault(); try { await api('beheer_eerste', { code: e.target.code.value.trim() }); lijst(); } catch (f) { el.querySelector('.formfout').textContent = FOUT[f.code] ?? 'Dat lukte niet. Probeer het opnieuw.'; } };
}
const knop = (id, wat, tekst, klas = '') => `<button type="button" class="knop ${klas}" data-id="${id}" data-wat="${wat}">${tekst}</button>`;
async function lijst() {
  const l = (await api('beheer_lijst')).spelers, wacht = l.filter(p => p.stand === 'wacht'), rest = l.filter(p => p.stand !== 'wacht');
  const rij = p => `<tr class="${p.stand}"><td><b>${veilig(p.naam)}</b><span>${veilig(p.email)}</span></td><td>${p.stand === 'wacht' ? `aangevraagd ${dag(p.gemaakt)}` : `${p.diensten} diensten, ${p.minuten} min, ${p.xp} punten<span>laatst ingelogd: ${dag(p.laatst)}</span>`}</td><td class="acties">${p.beheer ? 'beheerder' : p.stand === 'wacht' ? knop(p.id, 'goed', 'Goedkeuren', 'ja') + knop(p.id, 'weg', 'Afwijzen') : (p.stand === 'ok' ? knop(p.id, 'dicht', 'Afsluiten') : knop(p.id, 'goed', 'Weer openen')) + knop(p.id, 'wachtwoord', 'Nieuw wachtwoord') + knop(p.id, 'weg', 'Verwijderen', 'gevaar')}</td></tr>`;
  el.innerHTML = `${kop}<p id="gemeld" role="status">${melding}</p><h2>Wacht op goedkeuring</h2>${wacht.length ? `<table>${wacht.map(rij).join('')}</table>` : '<p class="t-dof">Niemand.</p>'}<h2>Spelers</h2><table>${rest.map(rij).join('')}</table>`;
}
el.addEventListener('click', async e => {
  const k = e.target.closest('[data-wat]'); if (!k) return; const { id, wat } = k.dataset;
  if (['weg', 'wachtwoord', 'dicht'].includes(wat) && !k.dataset.zeker) { k.dataset.zeker = 1; k.textContent = { weg: 'Echt verwijderen?', wachtwoord: 'Echt vervangen?', dicht: 'Echt afsluiten?' }[wat]; return; }
  k.disabled = true; melding = '';
  try { const r = await api('beheer_doe', { speler: +id, wat }); if (r.nieuw) melding = `Nieuw wachtwoord: <code>${veilig(r.nieuw)}</code>. Geef het zelf door; het is hierna niet meer te zien.`; } catch (f) { melding = FOUT[f.code] ?? 'Dat lukte niet. Probeer het opnieuw.'; }
  lijst();
});
try {
  const j = await api('ik');
  if (j.stand === 'geen') el.innerHTML = `${kop}<p>Er is nog geen database ingesteld. Kopieer config.voorbeeld.php naar config.lokaal.php en vul hem in.</p>`;
  else if (j.stand === 'uit') el.innerHTML = `${kop}<p>Log eerst in bij het spel, of maak daar een account aan. Kom daarna hier terug.</p><p><a href="./">Naar het inlogscherm</a></p>`;
  else if (j.speler?.beheer) await lijst(); else eerste();
} catch { el.innerHTML = `${kop}<p>De database is niet bereikbaar. Kloppen de gegevens in config.lokaal.php?</p>`; }

/* Account: praten met api.php, de speler, zijn bewaarde diensten, levels en badges. Zonder database speelt alles gewoon in de browser. */
export async function api(a, in_ = {}, opties = {}) {
  const r = await fetch(new URL('../api.php?a=' + a, import.meta.url), { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ATC': '1' }, credentials: 'same-origin', body: JSON.stringify(in_), ...opties });
  const j = await r.json().catch(() => ({ fout: 'server' })); if (j.fout) { const f = new Error(j.fout); f.code = j.fout; throw f; } return j;
}
export const TITEL = ['Trainee', 'Assistant controller', 'Ground controller', 'Tower controller', 'Approach controller', 'Senior controller', 'Supervisor', 'Watch manager', 'Chief controller'];
export const titelVan = l => TITEL[Math.min(l, TITEL.length) - 1];
/** code: [wat er op de badge staat, naam, uitleg], de laatste twee in het Engels en Nederlands. */
export const BADGE = {
  eerste: ['1', ['First shift', 'Eerste dienst'], ['Finish a shift', 'Rond een dienst af']],
  geoefend: ['OK', ['Trained', 'Geoefend'], ['Complete every practice session', 'Haal alle oefeningen']],
  vluchten50: ['50', ['50 flights', '50 vluchten'], ['Handle 50 take-offs and landings', 'Handel 50 starts en landingen af']],
  vluchten500: ['500', ['500 flights', '500 vluchten'], ['Handle 500 take-offs and landings', 'Handel 500 starts en landingen af']],
  druk: ['40', ['Rush hour', 'Spitsuur'], ['40 take-offs and landings in one shift', '40 starts en landingen in één dienst']],
  schoon: ['30′', ['Clean shift', 'Vlekkeloos'], ['Half an hour without an incident or go-around', 'Een half uur zonder incident of doorstart']],
  velden4: ['4', ['Traveller', 'Reiziger'], ['Work at 4 airports', 'Werk op 4 vliegvelden']],
  velden12: ['12', ['World tour', 'Wereldreis'], ['Work at all 12 airports', 'Werk op alle 12 vliegvelden']],
  radar: ['ILS', ['On the scope', 'Op de radar'], ['Finish a shift on radar', 'Rond een dienst op de radar af']],
  prof: ['PRO', ['Professional', 'Professional'], ['200 points on Professional', '200 punten op Professional']],
  expert: ['ADV', ['No buttons', 'Zonder knoppen'], ['200 points on Advanced', '200 punten op Advanced']],
  samen: ['2', ['Teamwork', 'Samenspel'], ['Finish a shift with a friend', 'Rond een dienst af met een maatje']]
};

export class Account {
  constructor() { this.stand = 'geen'; this.speler = null; this.ver = []; }
  get in() { return this.stand === 'in'; }
  async start() { try { this.#zet(await api('ik', {}, { signal: AbortSignal.timeout?.(8000) })); } catch { this.stand = 'geen'; } if (this.in) await this.haal(); return this; }
  #zet(j) { this.stand = j.stand; this.speler = j.speler ?? null; }
  async inloggen(naam, wachtwoord) { this.#zet(await api('in', { naam, wachtwoord })); if (this.in) await this.haal(); }
  async nieuw(d) { this.#zet(await api('nieuw', d)); }
  async uit() { await api('uit'); this.stand = 'uit'; this.speler = null; this.ver = []; }
  async haal() { try { this.ver = (await api('saves')).saves; } catch { this.ver = []; } }
}

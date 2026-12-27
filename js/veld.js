/* Een vliegveld: banen, taxibanen, gates, routes. Afstanden in meters, x naar het oosten, y naar het noorden. Draait ook in Node. */

export const NM = 1852;
const DURE_BAAN = 15; // een stuk over of langs een baan telt zoveel keer zwaarder, zodat routes banen mijden

export class Veld {
  constructor(d) {
    Object.assign(this, d);
    this.buren = this.punten.map(() => []);
    for (const [u, v, naam, push] of this.lijnen) {
      const m = Math.hypot(this.punten[u][0] - this.punten[v][0], this.punten[u][1] - this.punten[v][1]);
      this.buren[u].push({ n: v, m, naam, push }); this.buren[v].push({ n: u, m, naam, push });
    }
    this.koppen = {};
    this.banen.forEach((b, i) => {
      const rad = b.koers * Math.PI / 180, dx = Math.sin(rad), dy = Math.cos(rad);
      this.koppen[b.a] = { naam: b.a, baan: i, drempel: b.pa, eind: b.pb, koers: b.koers, lengte: b.lengte, dx, dy, s0: 0, kant: 1, ander: b.b };
      this.koppen[b.b] = { naam: b.b, baan: i, drempel: b.pb, eind: b.pa, koers: (b.koers + 180) % 360, lengte: b.lengte, dx: -dx, dy: -dy, s0: b.lengte, kant: -1, ander: b.a };
    });
  }

  get baannamen() { return Object.keys(this.koppen); }
  kop(naam) { return this.koppen[naam]; }
  /** Op welke baan ligt dit punt? Index, of -1. */
  baanVan(n) { return this.punten[n][2] - 1; }
  baanNaam(i) { return `${this.banen[i].a}/${this.banen[i].b}`; }

  /** Kortste route over de taxibanen als rij punten, of null. */
  route(van, naar, via = null) {
    const n = this.punten.length, kost = new Float64Array(n).fill(Infinity), terug = new Int32Array(n).fill(-1), klaar = new Uint8Array(n);
    kost[van] = 0; const rij = [van];
    while (rij.length) {
      let k = 0; for (let i = 1; i < rij.length; i++) if (kost[rij[i]] < kost[rij[k]]) k = i;
      const u = rij.splice(k, 1)[0]; if (klaar[u]) continue; klaar[u] = 1; if (u === naar) break;
      for (const b of this.buren[u]) {
        const w = kost[u] + b.m * (this.punten[u][2] || this.punten[b.n][2] ? DURE_BAAN : 1) * (via && b.naam && !via.includes(b.naam) ? 8 : 1);
        if (w < kost[b.n]) { kost[b.n] = w; terug[b.n] = u; rij.push(b.n); }
      }
    }
    if (kost[naar] === Infinity) return null;
    const pad = []; for (let u = naar; u !== -1; u = terug[u]) pad.unshift(u);
    return pad;
  }

  /** Namen van de taxibanen op dit veld; leeg als de bron ze niet heeft. */
  get namen() { return this.taxinamen ??= [...new Set(this.lijnen.map(l => l[2]).filter(Boolean))]; }
  /** De taxibanen langs een route, in volgorde. Korte stukjes tellen niet mee. */
  langsNamen(route, vanaf = 0) {
    const l = []; for (let i = vanaf; i < route.length - 1; i++) { const b = this.lijn(route[i], route[i + 1]); if (!b?.naam) continue; if (l.at(-1)?.[0] === b.naam) l.at(-1)[1] += b.m; else l.push([b.naam, b.m]); }
    return l.filter(([, m], i) => m > 70 || i === l.length - 1).map(([n]) => n).filter((n, i, q) => n !== q[i - 1]).slice(0, 8);
  }
  lijn(u, v) { return this.buren[u].find(b => b.n === v); }

  /** Afstand langs de baan vanaf de drempel van deze kop tot een oprit. */
  #langs(k, o) { return (o.s - k.s0) * k.kant; }

  /** De oprit bij het begin van de baan: daar wacht een vertrekker. */
  oprit(naam) {
    const k = this.kop(naam), l = this.opritten.filter(o => o.baan === k.baan);
    return l.reduce((a, b) => Math.abs(this.#langs(k, b)) < Math.abs(this.#langs(k, a)) ? b : a, l[0]);
  }

  /** Afritten in de landingsrichting, met d = afstand vanaf de drempel. */
  afritten(naam) {
    const k = this.kop(naam);
    return this.opritten.filter(o => o.baan === k.baan).map(o => ({ ...o, d: this.#langs(k, o) })).filter(o => o.d > 600).sort((a, b) => a.d - b.d);
  }
}

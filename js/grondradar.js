/* Grondradar: tekent het veld, de nadering en de vliegtuigen op een canvas. Slepen verschuift, het wiel zoomt. */
import { NM } from './veld.js';

const BASIS = { streep: '#cfd8e0', tekst: '#ffffff', V: '#7cc0ff', A: '#f4cf6b', vrij: '#6fdc9c', letop: '#ffb454', conflict: '#ff6b6b', doos: 'rgba(16,23,30,.82)' };
/* Kleuren naar de schermen in de toren van Schiphol: grond is het groene scherm, lucht het grijze naderingsbeeld in de hoek */
const KLEUREN = {
  menu: { ...BASIS, grond: '#1b2530', taxi: '#586673', platform: '#3b4855', baan: '#0d1217', dof: '#7f909f', bezet: '#3a2226' },
  grond: { ...BASIS, grond: '#2f9a49', taxi: '#4a4e50', platform: '#6a6e6e', baan: '#1d1f21', dof: '#0b2c13', bezet: '#8d1f1f', V: '#e4f2ff', A: '#ffe14d', naamDoos: true, doos: 'rgba(28,31,33,.88)', rand: '#14181a' },
  lucht: { ...BASIS, grond: '#4f4a49', taxi: '#7d7674', platform: '#625c5a', baan: '#c9c2bd', dof: '#a39b97', bezet: '#ff6b6b', V: '#cfe3f5', A: '#ffe14d', doos: 'rgba(60,55,54,.8)' }
};

export class Grondradar {
  constructor(canvas, veld, { vast = false, soort = 'menu' } = {}) {
    Object.assign(this, { canvas, veld, vast, soort, K: KLEUREN[soort], c: canvas.getContext('2d'), cx: 0, cy: 0, s: .05, gekozen: null, onKies: () => {}, landing: [], start: [] });
    const p = [...veld.punten, ...veld.banen.flatMap(b => [b.pa, b.pb])], xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    this.kader = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    this.heelVeld(); this.#maat();
    if (!vast) this.#bedien();
  }

  /** Heeft de grondradar het hele scherm (geen vensters eroverheen)? */
  zetVrij(vrij) { if (vrij !== this.vrij) { this.vrij = vrij; if (this.stand === 'heel') this.heelVeld(); } }
  /** Volgt de maat van het canvas, ook als het in een ander browservenster staat. Heeft de speler niet zelf gezoomd, dan past het beeld zich aan. */
  #maat() {
    const b = this.canvas.clientWidth, h = this.canvas.clientHeight, d = this.canvas.ownerDocument.defaultView?.devicePixelRatio || 1; if (b === this.b && h === this.h && d === this.d) return;
    Object.assign(this, { b, h, d }); this.canvas.width = Math.max(1, b * d); this.canvas.height = Math.max(1, h * d); this.c.setTransform(d, 0, 0, d, 0, 0); if (this.stand === 'heel') this.heelVeld(); else if (this.stand === 'lucht') this.metLucht();
  }
  #pas(x0, y0, x1, y1, rand = 40) { if (!this.b) return; this.cx = (x0 + x1) / 2; this.cy = (y0 + y1) / 2; this.s = Math.min((this.b - rand * 2) / (x1 - x0), (this.h - rand * 2) / (y1 - y0)); }
  heelVeld() {
    this.stand = 'heel';
    const [x0, y0, x1, y1] = this.kader; this.#pas(x0, y0, x1, y1);
    // De grondradar is het hele scherm; het veld komt in het deel dat de vensters vrijlaten
    if (this.soort === 'grond' && this.vrij !== true && this.b > 820) { const l = this.b * .285, o = this.h * .385, b = this.b - l, h = this.h - o; this.s = Math.min((b - 110) / (x1 - x0), (h - 92) / (y1 - y0)); this.cx = (x0 + x1) / 2 - l / 2 / this.s; this.cy = (y0 + y1) / 2 - o / 2 / this.s; } }
  /** Veld met de eindnadering van de landingsbanen in beeld. */
  metLucht() {
    this.stand = 'lucht';
    let [x0, y0, x1, y1] = this.kader;
    for (const b of this.landing) { const k = this.veld.kop(b), x = k.drempel[0] - k.dx * 11 * NM, y = k.drempel[1] - k.dy * 11 * NM; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    this.#pas(x0, y0, x1, y1, this.soort === 'lucht' ? 14 : 60);
  }
  zoom(f, px = this.b / 2, py = this.h / 2) {
    const [wx, wy] = this.wereld(px, py); this.s = Math.max(.004, Math.min(4, this.s * f));
    this.cx = wx - (px - this.b / 2) / this.s; this.cy = wy + (py - this.h / 2) / this.s; this.stand = null;
  }
  scherm(x, y) { return [this.b / 2 + (x - this.cx) * this.s, this.h / 2 - (y - this.cy) * this.s]; }
  wereld(px, py) { return [this.cx + (px - this.b / 2) / this.s, this.cy - (py - this.h / 2) / this.s]; }

  #bedien() {
    const el = this.canvas; let sleep = null, bewogen = 0;
    el.addEventListener('pointerdown', e => { sleep = [e.clientX, e.clientY]; bewogen = 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!sleep) return; const dx = e.clientX - sleep[0], dy = e.clientY - sleep[1]; bewogen += Math.abs(dx) + Math.abs(dy); this.cx -= dx / this.s; this.cy += dy / this.s; sleep = [e.clientX, e.clientY]; if (bewogen > 6) this.stand = null; el.style.cursor = 'grabbing'; });
    el.addEventListener('pointerup', e => {
      el.style.cursor = ''; if (!sleep) return; sleep = null; if (bewogen > 6) return;
      const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let best = null, min = 22;
      for (const v of this.vluchten ?? []) { const [x, y] = this.scherm(v.x, v.y), d = Math.hypot(x - px, y - py); if (d < min) { min = d; best = v; } }
      this.onKies(best);
    });
    el.addEventListener('wheel', e => { e.preventDefault(); const r = el.getBoundingClientRect(); this.zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  }

  teken(vluchten = [], bezet = new Set()) {
    this.#maat(); if (!this.b || !this.h) return;
    const { c, veld, s, K } = this; this.vluchten = vluchten;
    c.fillStyle = K.grond; c.fillRect(0, 0, this.b, this.h);
    c.lineCap = 'round'; c.lineJoin = 'round';

    // Taxibanen en platform
    const pad = (kies, kleur, breed) => { c.beginPath(); for (const [u, v, , push] of veld.lijnen) { if (!kies(u, v, push)) continue; const [x0, y0] = this.scherm(veld.punten[u][0], veld.punten[u][1]), [x1, y1] = this.scherm(veld.punten[v][0], veld.punten[v][1]); c.moveTo(x0, y0); c.lineTo(x1, y1); } c.strokeStyle = kleur; c.lineWidth = breed; c.stroke(); };
    const opBaan = (u, v) => veld.punten[u][2] && veld.punten[v][2];
    if (this.soort !== 'lucht') { c.fillStyle = K.platform; for (const g of veld.gates) { const [x, y] = this.scherm(...veld.punten[g.n]); c.beginPath(); c.arc(x, y, Math.max(2, g.r * 1.7 * s), 0, 7); c.fill(); } }
    pad((u, v, push) => push && !opBaan(u, v), K.platform, Math.max(1.6, 30 * s));
    pad((u, v, push) => !push && !opBaan(u, v), K.taxi, Math.max(this.soort === 'lucht' ? .7 : 2.4, 23 * s));

    if (this.soort !== 'grond' || s < .03)
    // Eindnadering van de landingsbanen, met een streepje per mijl
    c.strokeStyle = K.dof; c.fillStyle = K.dof; c.lineWidth = 1; c.font = '11px "B612 Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of this.landing) {
      const k = veld.kop(b), [x0, y0] = this.scherm(...k.drempel), [x1, y1] = this.scherm(k.drempel[0] - k.dx * 12 * NM, k.drempel[1] - k.dy * 12 * NM);
      c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
      for (let n = 1; n <= 12; n++) {
        const [x, y] = this.scherm(k.drempel[0] - k.dx * n * NM, k.drempel[1] - k.dy * n * NM), l = n % 5 ? 4 : 8;
        c.beginPath(); c.moveTo(x - k.dy * l, y - k.dx * l); c.lineTo(x + k.dy * l, y + k.dx * l); c.stroke();
        if (n % 5 === 0 && NM * s > 14) c.fillText(n, x + k.dy * 18, y + k.dx * 18);
      }
    }

    // Banen
    for (const [i, b] of veld.banen.entries()) {
      const [x0, y0] = this.scherm(...b.pa), [x1, y1] = this.scherm(...b.pb), w = Math.max(3.5, b.breedte * 1.2 * s);
      c.lineCap = 'butt'; c.strokeStyle = bezet.has(i) ? K.bezet : K.baan; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.beginPath();
      if (w > 9) { c.strokeStyle = '#cfd8e0'; c.setLineDash([w * .9, w * .9]); c.lineWidth = Math.max(1, w * .06); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); }
      c.lineCap = 'round';
      for (const naam of [b.a, b.b]) {
        const k = veld.kop(naam), [x, y] = this.scherm(k.drempel[0] - k.dx * 190 - k.dx * 9 / s, k.drempel[1] - k.dy * 190 - k.dy * 9 / s);
        const land = this.landing.includes(naam), st = this.start.includes(naam);
        c.font = `700 ${land || st ? 14 : 12}px "B612 Mono", monospace`; c.fillStyle = land && st ? K.vrij : land ? K.A : st ? K.V : K.dof; if (K.naamDoos && (land || st)) { const b = c.measureText(naam).width + 8, f = c.fillStyle; c.fillStyle = K.doos; c.fillRect(x - b / 2, y - 9, b, 18); c.fillStyle = f; } if (this.soort !== 'lucht' || land || st) c.fillText(naam, x, y);
      }
    }

    // Gates, alleen van dichtbij
    if (s > .28) { c.font = '10px "B612 Mono", monospace'; c.fillStyle = K.dof; for (const g of veld.gates) { const [x, y] = this.scherm(...veld.punten[g.n]); if (x > 0 && x < this.b && y > 0 && y < this.h) c.fillText(g.naam, x, y); } }

    // Route van de gekozen vlucht
    const kz = this.gekozen && vluchten.find(v => v.id === this.gekozen);
    if (kz?.route && kz.hoogte === 0 && kz.ri < kz.route.length && ['push', 'taxi', 'taxiin', 'afrit'].includes(kz.fase)) {
      c.strokeStyle = K[kz.soort]; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(...this.scherm(kz.x, kz.y));
      for (let i = kz.ri; i < kz.route.length; i++) c.lineTo(...this.scherm(veld.punten[kz.route[i]][0], veld.punten[kz.route[i]][1]));
      c.stroke(); c.setLineDash([]);
    }

    // Vliegtuigen
    c.textAlign = 'left';
    for (const v of vluchten) {
      const [x, y] = this.scherm(v.x, v.y); if (x < -80 || x > this.b + 80 || y < -40 || y > this.h + 40) continue;
      if (this.soort === 'lucht' && !v.hoogte) continue;
      const kleur = K[v.soort], r = Math.max(this.soort === 'lucht' ? 4 : 6, (v.zog === 'H' ? 32 : 22) * s), h = v.koers * Math.PI / 180, gek = v.id === this.gekozen;
      c.globalAlpha = v.opFreq || gek ? 1 : .55;
      c.save(); c.translate(x, y); c.rotate(h); c.beginPath(); c.moveTo(0, -r * 1.25); c.lineTo(r * .8, r); c.lineTo(0, r * .55); c.lineTo(-r * .8, r); c.closePath();
      c.fillStyle = kleur; if (K.rand) { c.strokeStyle = K.rand; c.lineWidth = 2; c.stroke(); } c.fill(); c.restore();
      if (gek) { c.strokeStyle = K.tekst; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 7, 0, 7); c.stroke(); }
      if (v.roept) { c.strokeStyle = K.letop; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 11, 0, 7); c.stroke(); }
      // Label: op de grond alleen van dichtbij of als de vlucht op de frequentie zit
      if (this.soort === 'lucht') { // klein beeld: alleen roepnaam en hoogte, en alleen wat vliegt
        if (v.hoogte > 0) { c.font = '11px "B612 Mono", monospace'; c.fillStyle = gek ? K.tekst : kleur; const links = x > this.b * .6; c.textAlign = links ? 'right' : 'left'; c.fillText(v.id, x + (links ? -10 : 10), y - 6); c.fillText(String(Math.round(v.hoogte / 100)).padStart(3, '0'), x + (links ? -10 : 10), y + 6); c.textAlign = 'left'; }
      } else if (v.opFreq || gek || v.hoogte > 0 || s > .12) {
        const regel2 = v.hoogte > 0 ? `${String(Math.round(v.hoogte / 100)).padStart(3, '0')} ${Math.round(v.snelheid / .5144)}` + (v.fase === 'nadering' ? ` ${(v.d / NM).toFixed(1)}` : '') : `${v.type} ${v.baan ?? ''}`;
        c.font = '700 12px "B612 Mono", monospace'; const lx = x + r + 10, ly = y - r - 12, br = Math.max(c.measureText(v.id).width, c.measureText(regel2).width) + 8;
        c.strokeStyle = kleur; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r * .6, y - r * .6); c.lineTo(lx, ly + 14); c.stroke();
        c.fillStyle = K.doos; c.fillRect(lx - 3, ly - 9, br, 30);
        c.fillStyle = gek ? K.tekst : kleur; c.fillText(v.id, lx + 1, ly); c.font = '11px "B612 Mono", monospace'; c.fillStyle = K.tekst; c.fillText(regel2, lx + 1, ly + 14);
      }
      c.globalAlpha = 1;
    }

    if (this.vast) return;
    // Schaalbalk
    const m = [50, 100, 200, 500, 1000, 1852, 1852 * 2, 1852 * 5].find(q => q * s > 60) ?? 1852 * 10;
    c.strokeStyle = K.dof; c.fillStyle = K.dof; c.lineWidth = 1; c.beginPath(); c.moveTo(14, this.h - 14); c.lineTo(14 + m * s, this.h - 14); c.moveTo(14, this.h - 18); c.lineTo(14, this.h - 10); c.moveTo(14 + m * s, this.h - 18); c.lineTo(14 + m * s, this.h - 10); c.stroke();
    c.font = '11px "B612 Mono", monospace'; c.fillText(m >= 1852 ? `${m / 1852} NM` : `${m} m`, 14, this.h - 26);
  }
}

/* Grondradar: tekent het veld, de nadering en de vliegtuigen op een canvas. Slepen verschuift, het wiel zoomt. */
import { NM } from './veld.js';

const KLEUR = { grond: '#0a1a2b', taxi: '#24506f', platform: '#11293f', baan: '#c5d6e4', stil: '#2f5470', dof: '#6f94b0', bezet: '#ff6b6b', V: '#7ef0c2', A: '#ffd34e', beide: '#ffffff', tekst: '#ffffff', regel: '#a5c0d4', letop: '#ff9d4d' };
const TOESTEL = globalThis.Path2D && new Path2D('M0-13C1.8-13 2-9 2-6L12 2V5L2 2 1.6 8 5 11V13L0 11.5-5 13V11L-1.6 8-2 2-12 5V2L-2-6C-2-9-1.8-13 0-13Z');
const raakt = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

export class Grondradar {
  constructor(canvas, veld, { vast = false, soort = 'menu' } = {}) {
    Object.assign(this, { canvas, veld, vast, soort, K: KLEUR, label: new Map(), onMenu: () => {}, mijn: v => v.opFreq, c: canvas.getContext('2d'), cx: 0, cy: 0, s: .05, gekozen: null, onKies: () => {}, landing: [], start: [] });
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
    if (this.ver) { const r = 38 * NM, l = this.vrij === true ? 0 : this.b * .26; this.s = Math.min((this.b - l * 1.2) / 2, (this.h - 60) / 2) / r; this.cx = -l * .5 / this.s; this.cy = 24 / this.s; return; }
    const [x0, y0, x1, y1] = this.kader; this.#pas(x0, y0, x1, y1, this.vast ? 74 : 40);
    // Links staan de lijsten en rechtsboven de radio; het veld komt in het deel dat vrij blijft
    if (this.soort === 'grond' && this.vrij !== true && this.b > 820) {
      const l = this.b * .27, n = 24, zet = (r, o) => { const s = Math.min((this.b - l - r - 70) / (x1 - x0), (this.h - o - n - 60) / (y1 - y0)); return { s, cx: (x0 + x1) / 2 - (l - r) / 2 / s, cy: (y0 + y1) / 2 + (o - n) / 2 / s }; };
      Object.assign(this, zet(this.b * .05, 50));
      // Valt er iets onder het radiopaneel, dan komt het veld ernaast of eronder, wat het grootst is
      const onder = q => { const [x, y] = this.scherm(q[0], q[1]); return x > this.b * .735 && y < this.h * .38; };
      if (this.veld.punten.some(onder) || this.veld.banen.some(b => onder(b.pa) || onder(b.pb))) { const p = zet(this.b * .26, 50), q = zet(0, this.h * .36); Object.assign(this, p.s > q.s ? p : q); }
    }
  }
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

  /** De vlucht onder de muis: eerst het toestel, dan het label. */
  #onder(px, py) {
    let best = null, min = 20;
    for (const v of this.vluchten ?? []) { if (this.soort === 'lucht' && !v.hoogte) continue; const [x, y] = this.scherm(v.x, v.y), d = Math.hypot(x - px, y - py); if (d < min) { min = d; best = v; } }
    return best ?? this.#label(px, py);
  }
  #koers() { const { v, x, y } = this.lijn, [a, b] = this.scherm(v.x, v.y); return Math.round((Math.atan2(x - a, b - y) * 180 / Math.PI + 360) / 5) * 5 % 360 || 360; }
  #label(px, py) { for (const v of this.vluchten ?? []) { const l = this.label.get(v.id); if (!l?.zicht) continue; const [x, y] = this.scherm(v.x, v.y); if (raakt([px, py, 1, 1], [x + l.dx - 3, y + l.dy - 3, l.w + 6, l.h + 6])) return v; } return null; }

  #bedien() {
    const el = this.canvas; let sleep = null, bewogen = 0, lab = null;
    const plek = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { if (e.button) return; sleep = [e.clientX, e.clientY]; bewogen = 0; lab = this.label.get(this.#label(...plek(e))?.id) ?? null; el.setPointerCapture(e.pointerId); const t = this.onKoers && this.#onder(...plek(e)); if (t?.opFreq && t.ils !== 'vast' && Math.hypot(...this.scherm(t.x, t.y).map((q, i) => q - plek(e)[i])) < 20) { lab = null; this.mik = t; } });
    el.addEventListener('pointermove', e => {
      if (!sleep) { el.style.cursor = this.#onder(...plek(e)) ? 'pointer' : ''; return; }
      const dx = e.clientX - sleep[0], dy = e.clientY - sleep[1]; bewogen += Math.abs(dx) + Math.abs(dy); sleep = [e.clientX, e.clientY];
      if (this.mik) { if (bewogen > 12) { const [x, y] = plek(e); this.lijn = { v: this.mik, x, y }; } }
      else if (lab) { lab.dx += dx; lab.dy += dy; if (bewogen > 6) lab.vast = true; } else { this.cx -= dx / this.s; this.cy += dy / this.s; if (bewogen > 6) this.stand = null; }
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointerup', e => { el.style.cursor = ''; const mik = this.mik; this.mik = null; if (!sleep) return; sleep = null; if (mik && this.lijn) { const g = this.#koers(); this.lijn = null; this.onKies(mik); this.onKoers(mik, g); return; } if (bewogen <= 6) this.onKies(this.#onder(...plek(e))); });
    el.addEventListener('pointercancel', () => { sleep = this.mik = this.lijn = null; });
    const menu = e => { const v = this.#onder(...plek(e)); if (v) { e.preventDefault(); this.onKies(v); this.onMenu(v, e.clientX, e.clientY, el.ownerDocument); } };
    el.addEventListener('dblclick', menu); el.addEventListener('contextmenu', e => { e.preventDefault(); menu(e); });
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...plek(e)); }, { passive: false });
  }

  /** Zoekt voor elk label een plek waar het niets bedekt. Een label dat de speler versleept, blijft waar het staat. */
  #zetLabels(l, dicht) {
    const vol = [...dicht]; for (const q of l) vol.push([q.x - q.r, q.y - q.r, q.r * 2, q.r * 2, 10]);
    const straf = b => { let n = 0; for (const p of vol) if (raakt(b, p)) n += p[4]; if (b[0] < 4 || b[1] < 4 || b[0] + b[2] > this.b - 4 || b[1] + b[3] > this.h - 4) n += 30; return n; };
    for (const q of l) {
      const oud = this.label.get(q.v.id), box = (dx, dy) => [q.x + dx - 2, q.y + dy - 1, q.w + 4, q.h + 2];
      if (oud?.vast) { Object.assign(oud, { w: q.w, h: q.h }); vol.push([...box(oud.dx, oud.dy), 20]); continue; }
      let best = null, min = Infinity; const kan = (dx, dy, extra) => { const n = straf(box(dx, dy)) * 100 + extra; if (n < min) { min = n; best = [dx, dy]; } };
      if (oud) kan(oud.dx, oud.dy, -25);
      for (const r of [q.r + 6, q.r + 20, q.r + 38, q.r + 60]) for (let i = 0; i < 16; i++) { const h = -.7 + i * Math.PI / 8, c = Math.cos(h) * r, d = Math.sin(h) * r; kan(c < -.01 ? c - q.w : c, d < 0 ? d - q.h : d, r + i * .3); }
      this.label.set(q.v.id, { dx: best[0], dy: best[1], w: q.w, h: q.h }); vol.push([...box(...best), 20]);
    }
  }

  teken(vluchten = [], bezet = new Set()) {
    this.#maat(); if (!this.b || !this.h) return;
    const { c, veld, s, K } = this; this.vluchten = vluchten;
    c.clearRect(0, 0, this.b, this.h); if (this.soort !== 'lucht') { c.fillStyle = K.grond; c.fillRect(0, 0, this.b, this.h); } const dicht = [];
    c.lineCap = 'round'; c.lineJoin = 'round';

    if (this.ver) { // radar: ringen van 10 mijl
      c.strokeStyle = K.platform; c.lineWidth = 1; c.fillStyle = K.stil; c.font = '11px "B612 Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; const [x, y] = this.scherm(0, 0);
      for (let n = 10; n <= 40; n += 10) { c.beginPath(); c.arc(x, y, n * NM * s, 0, 7); c.stroke(); c.fillText(n, x, y - n * NM * s - 8); }
    }
    // Taxibanen en platform
    const pad = (kies, kleur, breed) => { c.beginPath(); for (const [u, v, , push] of veld.lijnen) { if (!kies(u, v, push)) continue; const [x0, y0] = this.scherm(veld.punten[u][0], veld.punten[u][1]), [x1, y1] = this.scherm(veld.punten[v][0], veld.punten[v][1]); c.moveTo(x0, y0); c.lineTo(x1, y1); } c.strokeStyle = kleur; c.lineWidth = breed; c.stroke(); };
    const opBaan = (u, v) => veld.punten[u][2] && veld.punten[v][2];
    if (this.soort !== 'lucht') { c.fillStyle = K.platform; for (const g of veld.gates) { const [x, y] = this.scherm(...veld.punten[g.n]); c.beginPath(); c.arc(x, y, Math.max(2, g.r * 1.7 * s), 0, 7); c.fill(); } }
    pad((u, v, push) => push && !opBaan(u, v), K.platform, Math.max(1.6, 30 * s));
    pad((u, v, push) => !push && !opBaan(u, v), K.taxi, Math.max(this.soort === 'lucht' ? .7 : 2.4, 23 * s));

    // Eindnadering van de landingsbanen, met een streepje per mijl
    c.strokeStyle = K.dof; c.fillStyle = K.dof; c.lineWidth = 1; c.font = '11px "B612 Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of this.landing) {
      const k = veld.kop(b), [x0, y0] = this.scherm(...k.drempel), [x1, y1] = this.scherm(k.drempel[0] - k.dx * (this.ver ? 20 : 12) * NM, k.drempel[1] - k.dy * (this.ver ? 20 : 12) * NM);
      c.setLineDash([2, 6]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
      for (let n = 1; n <= (this.ver ? 20 : 12); n++) {
        const [x, y] = this.scherm(k.drempel[0] - k.dx * n * NM, k.drempel[1] - k.dy * n * NM), l = n % 5 ? 4 : 8;
        c.beginPath(); c.moveTo(x - k.dy * l, y - k.dx * l); c.lineTo(x + k.dy * l, y + k.dx * l); c.stroke();
        if (n % 5 === 0 && NM * s > 14) c.fillText(n, x + k.dy * 18, y + k.dx * 18);
      }
    }

    // Banen
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [i, b] of veld.banen.entries()) {
      const [x0, y0] = this.scherm(...b.pa), [x1, y1] = this.scherm(...b.pb), aan = [b.a, b.b].some(n => this.landing.includes(n) || this.start.includes(n)), w = Math.max(this.soort === 'lucht' ? 2.5 : 5, b.breedte * 1.3 * s);
      c.lineCap = 'butt'; c.strokeStyle = bezet.has(i) ? K.bezet : aan ? K.baan : K.stil; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineCap = 'round';
      for (let n = 0; n <= 30; n++) dicht.push([x0 + (x1 - x0) * n / 30 - 3, y0 + (y1 - y0) * n / 30 - 3, 6, 6, 1]);
      for (const naam of [b.a, b.b]) {
        const k = veld.kop(naam), land = this.landing.includes(naam), st = this.start.includes(naam), uit = land || st ? 17 : 13; if ((this.soort === 'lucht' || this.ver && s < .03) && !land && !(st && !this.ver)) continue;
        const [x, y] = this.scherm(...k.drempel).map((q, j) => q + (j ? k.dy : -k.dx) * uit);
        c.font = `700 ${land || st ? this.soort === 'lucht' || this.ver ? 13 : 17 : 12}px "B612 Mono", monospace`; c.fillStyle = land && st ? K.beide : land ? K.A : st ? K.V : K.dof; c.fillText(naam, x, y); dicht.push([x - 16, y - 10, 32, 20, 8]);
      }
    }

    // Namen van de taxibanen, als er ruimte voor is
    if (this.soort !== 'lucht' && s > .09 && veld.namen?.length) {
      this.bordjes ??= veld.lijnen.filter(l => l[2]).map(([u, v, n]) => { const a = veld.punten[u], b = veld.punten[v]; return [n, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; }).sort((a, b) => b[3] - a[3]);
      const op = []; c.font = '700 12px "B612 Mono", monospace'; c.textAlign = 'center';
      for (const [n, wx, wy] of this.bordjes) { const [x, y] = this.scherm(wx, wy); if (x < 0 || y < 0 || x > this.b || y > this.h || op.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] === n ? 260 : 26))) continue; op.push([x, y, n]); const w = n.length * 7.4 + 6; c.fillStyle = K.grond; c.fillRect(x - w / 2, y - 8, w, 16); c.fillStyle = K.dof; c.fillText(n, x, y); }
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

    // De gate van een gekozen aankomst
    const gk = kz?.soort === 'A' && !kz.hoogte && veld.gates.find(g => g.naam === kz.gate);
    if (gk && this.soort !== 'lucht') { const [x, y] = this.scherm(...veld.punten[gk.n]); c.strokeStyle = c.fillStyle = K.A; c.lineWidth = 2; c.beginPath(); c.arc(x, y, Math.max(7, gk.r * s), 0, 7); c.stroke(); c.font = '700 12px "B612 Mono", monospace'; c.fillText(gk.naam, x, y - Math.max(7, gk.r * s) - 9); }

    // Vliegtuigen
    c.textAlign = 'left'; const met = [];
    for (const v of vluchten) {
      const [x, y] = this.scherm(v.x, v.y), l = this.label.get(v.id); if (l) l.zicht = false;
      if (x < -20 || x > this.b + 20 || y < -20 || y > this.h + 20 || (this.soort === 'lucht' && !v.hoogte)) continue;
      const gek = v.id === this.gekozen, kleur = gek ? K.tekst : K[v.soort], r = Math.max(this.soort === 'lucht' ? 6 : v.fase === 'gate' ? 6 : 9, (v.zog === 'H' ? 34 : 22) * s);
      c.globalAlpha = this.mijn(v) || gek ? 1 : .6; c.save(); c.translate(x, y); c.rotate(v.koers * Math.PI / 180); c.scale(r / 13, r / 13); c.fillStyle = kleur; c.fill(TOESTEL); c.restore();
      if (v.fase === 'radar') { const h = v.koers * Math.PI / 180, m = v.snelheid * 60 * s; c.strokeStyle = kleur; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(h) * m, y - Math.cos(h) * m); c.stroke(); }
      if (v.dicht) { c.strokeStyle = v.dicht === 'fout' ? K.bezet : K.letop; c.lineWidth = 2; c.strokeRect(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12); }
      if (v.roept && this.mijn(v)) { c.strokeStyle = K.letop; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 6, 0, 7); c.stroke(); }
      if (this.mijn(v) || gek || v.hoogte > 0 || (v.fase !== 'gate' && s > .06)) {
        const klein = this.soort === 'lucht', regel2 = v.hoogte > 0 ? `${String(Math.round(v.hoogte / 100)).padStart(3, '0')}${v.doelH && Math.abs(v.doelH - v.hoogte) > 80 && v.ils !== 'vast' ? (v.doelH < v.hoogte ? '↓' : '↑') : ' '}${Math.round(v.snelheid / .5144)}${v.ils ? ' ILS' : ''}` : `${v.type} ${v.soort === 'V' ? v.baan ?? '' : v.gate ?? ''}`, px = klein ? 7.9 : 8.5;
        met.push({ v, x, y, r, gek, kleur, regel2, klein, w: Math.max(v.id.length * px, regel2.length * (klein ? 7.3 : 7.9)), h: klein ? 28 : 31 });
      }
      c.globalAlpha = 1;
    }
    const nu = globalThis.performance?.now() ?? 0; if (nu - (this.labelOm ?? -1e9) > 500 || met.some(q => !this.label.has(q.v.id))) { this.labelOm = nu; met.sort((p, q) => q.gek - p.gek); this.#zetLabels(met, dicht); }
    for (const q of met) {
      const l = this.label.get(q.v.id), x = q.x + l.dx, y = q.y + l.dy, mx = Math.max(x, Math.min(x + l.w, q.x)), my = Math.max(y, Math.min(y + l.h, q.y)), d = Math.hypot(mx - q.x, my - q.y); l.zicht = true;
      c.globalAlpha = this.mijn(q.v) || q.gek ? 1 : .6;
      if (d > q.r + 9) { const f = (q.r + 3) / d; c.strokeStyle = q.kleur; c.lineWidth = 1; c.beginPath(); c.moveTo(q.x + (mx - q.x) * f, q.y + (my - q.y) * f); c.lineTo(mx, my); c.stroke(); }
      const links = l.dx + l.w / 2 < 0; c.textAlign = links ? 'right' : 'left'; const tx = links ? x + l.w : x;
      c.font = `700 ${q.klein ? 13 : 14}px "B612 Mono", monospace`; c.fillStyle = q.kleur; c.fillText(q.v.id, tx, y + 8); c.font = `${q.klein ? 12 : 13}px "B612 Mono", monospace`; c.fillStyle = K.regel; c.fillText(q.regel2, tx, y + 23); c.textAlign = 'left'; c.globalAlpha = 1;
    }
    // Koers uitzetten door vanaf het toestel te slepen
    if (this.lijn) { const { v, x, y } = this.lijn, [a, b] = this.scherm(v.x, v.y); c.strokeStyle = c.fillStyle = K.letop; c.lineWidth = 2; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); c.font = '700 15px "B612 Mono", monospace'; c.fillText(String(this.#koers()).padStart(3, '0'), x + 12, y - 12); }
    if (this.label.size > 150) for (const id of this.label.keys()) if (!vluchten.some(v => v.id === id)) this.label.delete(id);

  }
}

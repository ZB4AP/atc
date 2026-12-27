/* Vensters op de werkplek: verschuiven, groter en kleiner maken, sluiten en weer openen. De indeling wordt onthouden.
 * Elk venster kan ook een los browservenster worden, bijvoorbeeld op een tweede beeldscherm.
 * Plek en maat staan als deel van het scherm, zodat een indeling ook op een ander scherm klopt. */
const MIN_B = 230, MIN_H = 120, KLEEF = 10;
const klem = (n, a, b) => Math.max(a, Math.min(b, n));

export class Vensters {
  /** lijst: [{ id, el, titel, std: [x, y, b, h], open }] in delen van het scherm. bewaard: eerdere stand of null. */
  constructor(vlak, lijst, bewaard, onWijzig = () => {}, opLos = () => {}) {
    Object.assign(this, { vlak, onWijzig, opLos, z: 10, l: new Map() });
    globalThis.atcVenster = w => this.#vul(w); // venster.html meldt zich hier
    setInterval(() => this.#kijk(), 300); addEventListener('pagehide', () => { for (const v of this.l.values()) v.los?.close(); });
    for (const d of lijst) {
      const w = document.createElement('section'); w.className = 'venster'; w.dataset.v = d.id; w.setAttribute('aria-label', d.titel);
      w.innerHTML = `<header><b>${d.titel}</b><button type="button" class="uit" aria-label="Open as a separate window" title="Open as a separate window">Pop out</button><button type="button" class="vol" aria-label="Maximize" title="Maximize">□</button><button type="button" class="dicht" aria-label="Close" title="Close">×</button></header>${['n', 'o', 'z', 'w', 'no', 'zo', 'zw', 'nw'].map(r => `<i data-r="${r}"></i>`).join('')}`;
      w.append(d.el); d.el.hidden = false; vlak.append(w); const s = bewaard?.[d.id]; const v = { ...d, w, plek: s?.plek ?? [...d.std], los: null, scherm: s?.scherm ?? null, open: s?.open ?? d.open, openStd: d.open, z: s?.z ?? 0 }; this.l.set(d.id, v);
      w.addEventListener('pointerdown', () => this.voor(d.id), true); this.#sleep(v);
      w.querySelector('.uit').onclick = () => this.zetLos(d.id); w.querySelector('.dicht').onclick = () => this.toon(d.id, false); w.querySelector('.vol').onclick = () => this.#vol(v); w.querySelector('header').ondblclick = e => { if (!e.target.closest('button')) this.#vol(v); };
    }
    [...this.l.values()].sort((a, b) => a.z - b.z).forEach(v => { v.z = ++this.z; }); new ResizeObserver(() => this.zet()).observe(vlak); this.zet();
  }
  zet() {
    const B = this.vlak.clientWidth, H = this.vlak.clientHeight; if (!B) return;
    for (const v of this.l.values()) {
      const s = v.w.style, b = klem(v.plek[2] * B, Math.min(MIN_B, B), B), h = klem(v.plek[3] * H, Math.min(MIN_H, H), H);
      v.w.hidden = !v.open || !!v.los; s.width = b + 'px'; s.height = h + 'px'; s.left = klem(v.plek[0] * B, 0, B - b) + 'px'; s.top = klem(v.plek[1] * H, 0, H - h) + 'px'; s.zIndex = v.z;
    }
  }
  voor(id) { const v = this.l.get(id); if (v.z !== this.z) { v.z = ++this.z; v.w.style.zIndex = v.z; } }
  isOpen(id) { return this.l.get(id).open; }
  toon(id, open = !this.isOpen(id)) { const v = this.l.get(id); if (v.los) { v.los.focus(); return; } v.open = open; if (open) this.voor(id); this.zet(); this.#klaar(); }
  herstel() { this.terug(); for (const v of this.l.values()) { v.plek = [...v.std]; v.open = v.openStd; v.scherm = null; delete v.oud; } this.zet(); this.#klaar(); }
  stand() { return Object.fromEntries([...this.l.values()].map(v => [v.id, { plek: v.plek, open: v.open, z: v.z, scherm: v.scherm }])); }
  /* ── losse browservensters ── */
  /** Staat er geen enkel venster over de grondradar heen? */
  get leeg() { return [...this.l.values()].every(v => !v.open || v.los); }
  get aantalLos() { return [...this.l.values()].filter(v => v.los).length; }
  /** Zoekt een element in de losse vensters. */
  zoek(s) { for (const v of this.l.values()) if (v.los) { const e = v.el.matches(s) ? v.el : v.el.querySelector(s); if (e) return e; } return null; }
  /** Maakt van een venster een los browservenster, op de plek van de vorige keer. Geeft false als de browser pop-ups tegenhoudt. */
  zetLos(id) {
    const v = this.l.get(id); if (v.los) { v.los.focus(); return true; }
    const r = v.w.hidden ? { left: 80, top: 80, width: v.std[2] * innerWidth, height: v.std[3] * innerHeight } : v.w.getBoundingClientRect(), p = v.scherm ?? [screenX + r.left, screenY + (outerHeight - innerHeight) + r.top, r.width, r.height];
    const w = open('venster.html', 'atc-' + id, `popup,left=${Math.round(p[0])},top=${Math.round(p[1])},width=${Math.round(Math.max(p[2], MIN_B))},height=${Math.round(Math.max(p[3], MIN_H))}`);
    if (!w) { this.opLos(null); return false; }
    v.open = true; v.los = w; this.zet(); this.#klaar(); return true;
  }
  /** Alle open vensters los. Staat er een van de vorige keer op een ander beeldscherm, dan vraagt de browser daar toestemming voor. */
  async allesLos() {
    const l = [...this.l.values()].filter(v => v.open), buiten = l.some(v => v.scherm && (v.scherm[0] < screen.availLeft || v.scherm[0] >= screen.availLeft + screen.availWidth));
    if (buiten && globalThis.getScreenDetails) { try { await getScreenDetails(); } catch { /* dan op dit beeldscherm */ } }
    for (const v of l) if (!this.zetLos(v.id)) return;
  }
  /** Losse vensters weer in het hoofdscherm. */
  terug() { for (const v of this.l.values()) if (v.los) { const w = v.los; this.#dok(v); w.close(); } }
  #dok(v) { v.los = null; v.w.append(v.el); this.voor(v.id); this.zet(); this.#klaar(); }
  #vul(w) {
    const v = this.l.get(w.name.replace(/^atc-/, '')); if (!v) return w.close(); v.los = w; w.document.title = `${v.titel} – ATC Tower Simulator`;
    const c = w.document.createElement('link'); c.rel = 'stylesheet'; c.href = document.querySelector('link[rel=stylesheet]').href; w.document.head.append(c); w.document.body.append(v.el); this.opLos(w); this.zet();
  }
  #kijk() {
    for (const v of this.l.values()) if (v.los) {
      if (v.los.closed) { this.#dok(v); continue; }
      const p = [v.los.screenX, v.los.screenY, v.los.innerWidth, v.los.innerHeight]; if (p[2] && p.some((n, i) => n !== v.scherm?.[i])) { v.scherm = p; this.#klaar(); }
    }
  }
  #klaar() { this.onWijzig(this.stand()); }
  #vol(v) { if (v.oud) { v.plek = v.oud; delete v.oud; } else { v.oud = v.plek; v.plek = [0, 0, 1, 1]; } this.zet(); this.#klaar(); }

  #sleep(v) {
    const grijp = (el, r) => el.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button')) return; e.preventDefault(); el.setPointerCapture(e.pointerId);
      const B = this.vlak.clientWidth, H = this.vlak.clientHeight, x0 = e.clientX, y0 = e.clientY, L = v.w.offsetLeft, O = v.w.offsetTop, R = L + v.w.offsetWidth, Z = O + v.w.offsetHeight; let gedaan = false;
      // Randen waar een venster aan blijft kleven: het scherm en de andere vensters
      const xs = [0, B], ys = [0, H]; for (const q of this.l.values()) if (q !== v && q.open) { const w = q.w; xs.push(w.offsetLeft, w.offsetLeft + w.offsetWidth); ys.push(w.offsetTop, w.offsetTop + w.offsetHeight); }
      const kleef = (n, l) => l.find(q => Math.abs(q - n) < KLEEF) ?? n;
      const gaat = m => {
        const dx = m.clientX - x0, dy = m.clientY - y0; if (!gedaan && Math.abs(dx) + Math.abs(dy) < 3) return; gedaan = true; delete v.oud; let [l, o, re, z] = [L, O, R, Z];
        if (!r) { const b = R - L, h = Z - O; l = kleef(L + dx, xs); if (l === L + dx) l = kleef(R + dx, xs) - b; o = kleef(O + dy, ys); if (o === O + dy) o = kleef(Z + dy, ys) - h; l = klem(l, 0, B - b); o = klem(o, 0, H - h); re = l + b; z = o + h; }
        else { if (r.includes('w')) l = klem(kleef(L + dx, xs), 0, R - MIN_B); if (r.includes('o')) re = klem(kleef(R + dx, xs), L + MIN_B, B); if (r.includes('n')) o = klem(kleef(O + dy, ys), 0, Z - MIN_H); if (r.includes('z')) z = klem(kleef(Z + dy, ys), O + MIN_H, H); }
        v.plek = [l / B, o / H, (re - l) / B, (z - o) / H]; this.zet();
      };
      const los = () => { el.removeEventListener('pointermove', gaat); el.removeEventListener('pointerup', los); el.removeEventListener('pointercancel', los); if (gedaan) this.#klaar(); };
      el.addEventListener('pointermove', gaat); el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    });
    grijp(v.w.querySelector('header'), ''); for (const i of v.w.querySelectorAll('i[data-r]')) grijp(i, i.dataset.r);
  }
}

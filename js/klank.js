/* Van geluid naar klanken, en van klanken naar een zin die op dit moment kan.
 * Het model (NVIDIA Conformer-CTC small) geeft per 40 ms de kans op elk stukje woord. Daarna zoekt zoek() in een net van
 * mogelijke zinnen (spreektaal.js) de zin die daar het best bij past. Zo kan er nooit iets verstaan worden dat niet bestaat.
 * Kent geen scherm en draait ook in Node en in een werker. */

/* ── geluid naar mel-spectrum, zoals het model het geleerd heeft ── */
const N = 512, HOP = 160, VENSTER = 400, MEL = 80;
const hann = Float64Array.from({ length: VENSTER }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (VENSTER - 1)));
const mel = f => f < 1000 ? f * 3 / 200 : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27), hz = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27);
const BANK = (() => {
  const p = Array.from({ length: MEL + 2 }, (_, i) => hz(mel(8000) * i / (MEL + 1))), uit = [];
  for (let m = 0; m < MEL; m++) { const [a, b, c] = p.slice(m, m + 3), l = []; for (let k = 0; k <= N / 2; k++) { const f = k * 16000 / N, w = Math.min((f - a) / (b - a), (c - f) / (c - b)); if (w > 0) l.push(k, w * 2 / (c - a)); } uit.push(l); }
  return uit;
})();
const COS = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= N; l <<= 1) { const h = l >> 1, s = N / l; for (let i = 0; i < N; i += l) for (let k = 0; k < h; k++) { const c = COS[k * s], q = SIN[k * s], a = i + k, b = a + h, x = re[b] * c + im[b] * q, y = im[b] * c - re[b] * q; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
}
/** Geluid van 16 kHz naar { data, frames }: 80 banden per 10 ms, per band op gemiddelde 0 en spreiding 1. */
export function kenmerken(x) {
  const frames = Math.floor(x.length / HOP) + 1, data = new Float32Array(MEL * frames), re = new Float64Array(N), im = new Float64Array(N), v = i => i < 0 || i >= x.length ? 0 : x[i] - (i ? .97 * x[i - 1] : 0);
  for (let t = 0; t < frames; t++) {
    re.fill(0); im.fill(0); const van = t * HOP - VENSTER / 2, o = (N - VENSTER) / 2; for (let i = 0; i < VENSTER; i++) re[o + i] = v(van + i) * hann[i];
    fft(re, im); for (let m = 0; m < MEL; m++) { const l = BANK[m]; let s = 0; for (let k = 0; k < l.length; k += 2) { const i = l[k]; s += l[k + 1] * (re[i] * re[i] + im[i] * im[i]); } data[m * frames + t] = Math.log(s + 2 ** -24); }
  }
  for (let m = 0; m < MEL; m++) { let g = 0, q = 0; const b = m * frames; for (let t = 0; t < frames; t++) g += data[b + t]; g /= frames; for (let t = 0; t < frames; t++) q += (data[b + t] - g) ** 2; q = Math.sqrt(q / Math.max(1, frames - 1)) + 1e-5; for (let t = 0; t < frames; t++) data[b + t] = (data[b + t] - g) / q; }
  return { data, frames };
}

/* ── het net van mogelijke zinnen ── */
/** De stukjes woord die het model kent. Het teken ▁ staat voor het begin van een woord. */
export class Stukjes {
  constructor(tekst) { this.nr = new Map(); this.naam = []; for (const r of tekst.split('\n')) { const i = r.lastIndexOf(' '); if (i < 0) continue; const n = +r.slice(i + 1), s = r.slice(0, i); this.naam[n] = s; if (!s.startsWith('<')) this.nr.set(s, n); } this.stil = this.naam.indexOf('<blk>'); this.maat = Math.max(...[...this.nr.keys()].map(s => s.length)); this.oud = new Map(); }
  /** Alle manieren om een woord uit stukjes te maken, als lijst [van, tot, stukje]. */
  woord(w) { let l = this.oud.get(w); if (l) return l; const s = '▁' + w; l = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= Math.min(s.length, i + this.maat); j++) { const n = this.nr.get(s.slice(i, j)); if (n != null) l.push([i, j, n]); } l = { n: s.length, l }; this.oud.set(w, l); return l; }
}
/** Bouwt het net. knopen: aantal; paden: [van, tot, "woorden", tekst, kosten]; begin: [knoop, kosten]; einden: knopen waar de zin af mag zijn. */
export function bouwNet({ knopen, paden, begin: start, einden }, stukjes) {
  let n = knopen; const van = [], tot = [], st = [], pad = [];
  paden.forEach(([a, b, zin], p) => {
    const w = zin.split(' '); let hier = a, eerste = true;
    w.forEach((woord, i) => {
      const { n: lang, l } = stukjes.woord(woord), eind = i === w.length - 1 ? b : n + lang - 1, plek = k => k === 0 ? hier : k === lang ? eind : n + k - 1;
      for (const [x, y, s] of l) { van.push(plek(x)); tot.push(plek(y)); st.push(s); pad.push(eerste && x === 0 ? p : -1); }
      n += lang - 1; if (eind !== b) n++; hier = eind; eerste = false;
    });
  });
  const A = st.length, orde = Array.from({ length: A }, (_, i) => i).sort((p, q) => tot[p] - tot[q]), k = a => Int32Array.from(orde, i => a[i]), T = k(tot), begin = new Int32Array(n + 1); for (const t of T) begin[t + 1]++; for (let i = 0; i < n; i++) begin[i + 1] += begin[i];
  return { n, van: k(van), tot: T, st: k(st), pad: k(pad), in: begin, kosten: Float32Array.from(paden, q => q[4] ?? 0), paden, start, einden };
}
/** kans: frames x klassen (log). Geeft { teksten, score, vrij } van de beste zin: score en vrij zijn per frame, vrij is wat het model zonder net zou kiezen. */
export function zoek(net, kans, frames, klassen, stil) {
  const { n, van, st, pad, kosten } = net, A = st.length, NIET = -1e9;
  let B = new Float64Array(n).fill(NIET), T = new Float64Array(A).fill(NIET), b2 = new Float64Array(n), t2 = new Float64Array(A), hB = new Int32Array(n), hT = new Int32Array(A), hb2 = new Int32Array(n), ht2 = new Int32Array(A);
  const eBest = new Float64Array(n), eTok = new Int32Array(n), eH = new Int32Array(n), tBest = new Float64Array(n), tH = new Int32Array(n), hist = [[-1, -1]]; for (const [q, c] of net.start) B[q] = -c; let vrij = 0;
  for (let f = 0; f < frames; f++) {
    const o = f * klassen; let top = NIET; for (let k = 0; k < klassen; k++) if (kans[o + k] > top) top = kans[o + k]; vrij += top;
    // Beste en op een na beste (ander stukje) binnenkomst per knoop
    for (let q = 0; q < n; q++) { let x = B[q], xt = -1, xh = hB[q], y = NIET, yh = 0; for (let a = net.in[q]; a < net.in[q + 1]; a++) { const s = T[a]; if (s > x) { if (xt !== st[a]) { y = x; yh = xh; } x = s; xt = st[a]; xh = hT[a]; } else if (st[a] !== xt && s > y) { y = s; yh = hT[a]; } } eBest[q] = x; eTok[q] = xt; eH[q] = xh; tBest[q] = y; tH[q] = yh; b2[q] = x + kans[o + stil]; hb2[q] = xh; }
    let beste = NIET; const nieuw = new Map();
    for (let a = 0; a < A; a++) {
      const u = van[a], s = st[a], p = kans[o + s]; let x = T[a], h = hT[a], in_ = false, c = eTok[u] === s ? tBest[u] : eBest[u]; const ch = eTok[u] === s ? tH[u] : eH[u]; if (pad[a] >= 0) c -= kosten[pad[a]];
      if (c > x) { x = c; h = ch; in_ = pad[a] >= 0; }
      x += p; t2[a] = x; if (x > beste) beste = x;
      if (in_ && x > NIET / 2) { const sl = pad[a] * 65536 + ch % 65536; let r = nieuw.get(sl); if (r === undefined || hist[r][0] !== ch) { r = hist.length; hist.push([ch, pad[a]]); nieuw.set(sl, r); } h = r; }
      ht2[a] = h;
    }
    const grens = beste - 60; for (let a = 0; a < A; a++) if (t2[a] < grens) t2[a] = NIET; for (let q = 0; q < n; q++) if (b2[q] < grens) b2[q] = NIET;
    [B, b2, T, t2, hB, hb2, hT, ht2] = [b2, B, t2, T, hb2, hB, ht2, hT];
  }
  let s = NIET, h = 0; for (const q of net.einden) { if (B[q] > s) { s = B[q]; h = hB[q]; } for (let a = net.in[q]; a < net.in[q + 1]; a++) if (T[a] > s) { s = T[a]; h = hT[a]; } }
  if (s < NIET / 2) return { teksten: null, score: -99, vrij: vrij / frames };
  const l = []; for (; h > 0; h = hist[h][0]) l.unshift(net.paden[hist[h][1]][3]); return { teksten: l.filter(Boolean), score: s / frames, vrij: vrij / frames };
}

/** Zoekt eerst de vlucht en daarna, met wat er tegen die vlucht gezegd kan worden, de hele zin. Geeft { tekst, zeker } of null. zeker: 0 is gokken, 1 is precies wat het model hoorde. */
export function versta(taal, sim, gekozen, stukjes, kans, frames, klassen) {
  const een = zoek(bouwNet(taal(sim, gekozen), stukjes), kans, frames, klassen, stukjes.stil); if (!een.teksten) return null;
  const l = sim.opFreq, v = l.find(q => een.teksten.includes(q.id)) ?? l.find(q => q.id === gekozen), twee = v && zoek(bouwNet(taal(sim, gekozen, v), stukjes), kans, frames, klassen, stukjes.stil), r = twee?.teksten && (twee.score - een.score) * frames > -30 ? twee : een; // veel slechter: dan zei hij alleen de roepnaam
  return { tekst: r.teksten.join(' '), zeker: Math.max(0, 1 - (r.vrij - r.score) / 1.6) };
}

/** Wat het model hoorde zonder te weten wat er kan, om te laten zien als het geen opdracht was. */
export function letterlijk(stukjes, kans, frames, klassen) {
  let vorig = -1, s = ''; for (let f = 0; f < frames; f++) { let b = 0; for (let k = 1; k < klassen; k++) if (kans[f * klassen + k] > kans[f * klassen + b]) b = k; if (b !== vorig && b !== stukjes.stil) s += stukjes.naam[b]; vorig = b; }
  return s.replaceAll('▁', ' ').replace(/ +/g, ' ').trim();
}

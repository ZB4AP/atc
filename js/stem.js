/* Stemmen: natuurlijke stemmen van de server (Azure) met het geluid van een radio, en anders de beste gewone stem van het toestel. */
const GOED = /\b(daniel|samantha|karen|moira|tessa|rishi|serena|kate|oliver|arthur|martha|nathan|evan|joelle|noelle|zoe|ava|allison|susan|tom|alex|aaron|nicky|catherine|gordon|jamie|stephanie|fiona|isha|sangeeta|lee|matilda)\b|google|microsoft|natural|neural|premium|enhanced|verbeterd/i;
/** Grapstemmen van Apple (Bells, Zarvox, Bubbles en zo) en de oude robotstemmen. */
const GRAP = /speech\.synthesis\.voice|eloquence|\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|kathy|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
/** Alleen Engelse stemmen die als een mens klinken; de beste vooraan. */
export function gewoneStemmen(alle = globalThis.speechSynthesis?.getVoices() ?? []) {
  const en = alle.filter(s => /^en[-_]/i.test(s.lang)), rang = s => /natural|neural|premium|enhanced|verbeterd/i.test(s.name) ? 2 : /google|microsoft/i.test(s.name) ? 1 : 0, goed = en.filter(s => GOED.test(s.name) && !/eloquence/i.test(s.voiceURI ?? '')), rest = en.filter(s => !GRAP.test(s.name + ' ' + (s.voiceURI ?? '')));
  const l = goed.length ? goed : rest, top = Math.max(...l.map(rang)); return top === 2 ? l.filter(s => rang(s) === 2) : l;
}
const getal = id => { let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
/** Accent dat bij de maatschappij past; wat hier niet staat, krijgt een van de Britse, Amerikaanse of Ierse stemmen. */
const ACCENT = { EIN: 'IE', RYR: 'IE', BAW: 'GB', SHT: 'GB', EZY: 'GB', EXS: 'GB', TOM: 'GB', VIR: 'GB', LOG: 'GB', CFE: 'GB', AIC: 'IN', SIA: 'SG', CPA: 'HK', QFA: 'AU', ETH: 'KE', AAL: 'US', DAL: 'US', UAL: 'US', JBU: 'US', SWA: 'US', ASA: 'US', FFT: 'US', AAY: 'US', HAL: 'US', EDV: 'US', RPA: 'US', ENY: 'US', JIA: 'US', PDT: 'US', GJS: 'US', SKW: 'US', EJA: 'US', FDX: 'US', UPS: 'US', ACA: 'CA', WJA: 'CA' };
export const accentVan = id => ACCENT[id.slice(0, 3)] ?? ['GB', 'US', 'IE', 'GB'][getal(id.slice(0, 3)) % 4];

export class Stem {
  constructor() { this.beurt = 0; this.rij = Promise.resolve(); this.server = true; this.bron = null; }
  /** Browsers geven pas geluid na een klik of toets. */
  wek() { const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return null; this.ctx ??= new A(); if (this.ctx.state !== 'running') this.ctx.resume?.().catch?.(() => {}); return this.ctx; }
  stil() { this.beurt++; globalThis.speechSynthesis?.cancel(); try { this.bron?.stop(); } catch { /* was al klaar */ } this.bron = null; }
  /** id: de roepnaam. Dezelfde vlucht houdt steeds dezelfde stem. */
  zeg(id, tekst, klik = () => {}) {
    const n = this.beurt, mp3 = this.server ? this.#haal(id, tekst) : null; mp3?.catch(() => {});
    this.rij = this.rij.then(async () => {
      if (n !== this.beurt) return; let b = null; try { b = await mp3; } catch { /* dan de stem van het toestel */ }
      if (n !== this.beurt) return; klik(); if (b) await this.#speel(b); else await this.#toestel(id, tekst); if (n === this.beurt) klik(true);
    }).catch(() => {});
  }
  async #haal(id, tekst) {
    const c = this.wek(); if (!c) throw 0;
    const r = await fetch(new URL('../stem.php', import.meta.url), { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ATC': '1' }, credentials: 'same-origin', body: JSON.stringify({ tekst, accent: accentVan(id), nr: getal(id) % 1000 }), signal: AbortSignal.timeout?.(7000) });
    if (!r.ok) { if (r.status === 404 || r.status === 429) this.server = false; throw 0; }
    return c.decodeAudioData(await r.arrayBuffer());
  }
  /** Speelt het geluid af zoals het uit een vliegtuigradio komt: smalle band, samengeperst, een beetje vervormd, met ruis. */
  #speel(b) {
    const c = this.ctx; if (c.state !== 'running') throw 0; const s = c.createBufferSource(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), mid = c.createBiquadFilter(), sh = c.createWaveShaper(), k = c.createDynamicsCompressor(), g = c.createGain();
    hp.type = 'highpass'; hp.frequency.value = 380; hp.Q.value = .8; lp.type = 'lowpass'; lp.frequency.value = 2900; lp.Q.value = .8; mid.type = 'peaking'; mid.frequency.value = 1700; mid.gain.value = 5; const q = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; q[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); } sh.curve = q; k.threshold.value = -28; k.ratio.value = 8; g.gain.value = .55;
    s.buffer = b; s.connect(hp).connect(lp).connect(mid).connect(sh).connect(k).connect(g).connect(c.destination);
    const r = c.createBufferSource(), rb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = rb.getChannelData(0), rg = c.createGain(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; r.buffer = rb; r.loop = true; rg.gain.value = .016; r.connect(rg).connect(hp);
    this.bron = s; r.start(); s.start(); return new Promise(klaar => { s.onended = () => { r.stop(); klaar(); }; });
  }
  #toestel(id, tekst) {
    if (!globalThis.speechSynthesis) return; const l = gewoneStemmen(), h = getal(id), u = new SpeechSynthesisUtterance(tekst), a = accentVan(id), eigen = l.filter(s => s.lang.replace('_', '-').toUpperCase().endsWith('-' + a)), v = (eigen.length ? eigen : l)[h % ((eigen.length ? eigen : l).length || 1)];
    u.lang = v?.lang ?? 'en-GB'; if (v) u.voice = v; u.pitch = .94 + (h % 5) * .03; u.rate = 1 + (h % 4) * .03; u.volume = .9;
    return new Promise(klaar => { const t = setTimeout(klaar, 4000 + tekst.length * 110); u.onend = u.onerror = () => { clearTimeout(t); klaar(); }; speechSynthesis.speak(u); });
  }
}

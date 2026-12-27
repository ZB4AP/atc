/* Neemt de microfoon op als kale getallen van 16 kHz. Loopt steeds door en bewaart het laatste stukje, zodat het eerste woord er helemaal op staat
 * als iemand meteen begint te praten. Via een AudioWorklet: sommige browsers (Brave) veranderen geluid dat langs een andere weg wordt uitgelezen. */
const VOORAF = .35, CODE = `registerProcessor('atc-opname', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(1024); this.n = 0; } process(i) { const x = i[0]?.[0]; if (x) for (const s of x) { this.b[this.n++] = s; if (this.n === 1024) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; } })`;

/** Naar 16 kHz, met een filter tegen vouwen. */
export function naar16k(x, rate) {
  if (rate === 16000) return x; const v = rate / 16000, n = Math.floor(x.length / v), uit = new Float32Array(n), h = Math.ceil(v * 8), snij = Math.min(1, 1 / v) * .95;
  for (let i = 0; i < n; i++) { const m = i * v, a = Math.ceil(m - h), b = Math.floor(m + h); let s = 0, g = 0; for (let k = a; k <= b; k++) { const d = k - m, p = Math.PI * d * snij, w = (d === 0 ? 1 : Math.sin(p) / p) * (.5 + .5 * Math.cos(Math.PI * d / h)); g += w; if (k >= 0 && k < x.length) s += x[k] * w; } uit[i] = s / g; }
  return uit;
}

export class Opname {
  static async van(stroom) {
    const o = new Opname(), A = globalThis.AudioContext ?? globalThis.webkitAudioContext, c = o.c = new A(), u = URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' }));
    await c.audioWorklet.addModule(u); URL.revokeObjectURL(u); o.delen = []; o.aan = false;
    const w = o.w = new AudioWorkletNode(c, 'atc-opname', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' }), stil = c.createGain(); stil.gain.value = 0;
    o.bron = c.createMediaStreamSource(stroom); o.bron.connect(w); w.connect(stil); stil.connect(c.destination);
    w.port.onmessage = e => { o.delen.push(e.data); if (o.aan) { o.opEerste?.(); o.opEerste = null; } else while (o.delen.length > VOORAF * c.sampleRate / 1024 + 1) o.delen.shift(); };
    return o;
  }
  async begin(opEerste) { if (this.c.state !== 'running') await this.c.resume(); this.opEerste = opEerste; this.aan = true; }
  /** Geeft { audio, top }: het geluid van 16 kHz en de hardste uitslag. Nooit meer dan de laatste 20 seconden. */
  eind() {
    this.aan = false; const l = this.delen.slice(-Math.ceil(20 * this.c.sampleRate / 1024)); this.delen = []; const x = new Float32Array(l.reduce((n, q) => n + q.length, 0)); let p = 0, top = 0; for (const q of l) { x.set(q, p); p += q.length; }
    for (const s of x) if (Math.abs(s) > top) top = Math.abs(s); return { audio: naar16k(x, this.c.sampleRate), top };
  }
  dicht() { this.bron?.disconnect(); this.w?.disconnect(); this.c?.close().catch(() => {}); }
}

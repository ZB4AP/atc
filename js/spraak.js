/* Spraak: de spreektoets en twee manieren van herkennen.
 * "model": een eigen spraakmodel dat op deze computer draait (werkt ook in het programma en zonder internet).
 * "browser": de herkenning van Chrome of Edge zelf. */

import { tm as t } from './taal.js';

const MODEL = 'model/whisper-base.en/klaar.json', WERKER = 'js/lib/spraak-werker.js';

export class Spraak {
  constructor(onStand = () => {}) { this.onStand = onStand; this.motor = null; this.nr = 0; }

  get browserKan() { return !!(globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition); }
  async modelKan() {
    // Zonder de werker heeft het model geen zin en hoeft de server het ook niet op te halen
    this.heeftWerker ??= await fetch(WERKER, { method: 'HEAD' }).then(r => r.ok && /javascript/.test(r.headers.get('content-type') ?? '')).catch(() => false);
    if (!this.heeftWerker) return false;
    this.heeftModel ??= await fetch(MODEL, { method: 'HEAD' }).then(r => r.ok && /json/.test(r.headers.get('content-type') ?? '')).catch(() => false);
    if (!this.heeftModel && !this.gevraagd) { this.gevraagd = true; fetch('model.php', { method: 'POST' }).catch(() => {}); } // de server haalt het model dan op; de volgende keer is het er
    return this.heeftModel;
  }

  /** voorkeur: 'auto', 'model' of 'browser'. Zet this.motor op 'model', 'browser' of null. */
  async kies(voorkeur = 'auto') {
    const model = navigator.mediaDevices?.getUserMedia && globalThis.Worker ? await this.modelKan() : false;
    this.motor = voorkeur === 'browser' ? (this.browserKan ? 'browser' : null) : voorkeur === 'model' ? (model ? 'model' : null) : model ? 'model' : this.browserKan ? 'browser' : null;
    this.voorkeur = voorkeur; this.model = model; this.meld(); return this.motor;
  }
  /** Zegt welke herkenning er gebruikt wordt, in de taal van het menu. */
  meld() {
    const { model, voorkeur } = this;
    this.onStand(this.motor === 'model' ? t('s_model') : this.motor === 'browser' ? t('s_browser') + (model ? '' : ' ' + t('s_mist')) : t(voorkeur === 'model' ? 's_mist' : 's_geen'));
  }

  /** Spreektoets ingedrukt. */
  async begin() {
    if (this.bezig || !this.motor) return false; this.bezig = true;
    try { if (this.motor === 'browser') this.#browserBegin(); else await this.#modelBegin(); return true; }
    catch (f) { this.bezig = false; this.onStand(/NotAllowed|Permission/i.test(f.name + f.message) ? t('s_mic') : t('s_fout', { f: f.message })); return false; }
  }
  /** Spreektoets los. Geeft de mogelijke zinnen, de waarschijnlijkste eerst. */
  async eind(weg = false) {
    if (!this.bezig) return []; this.bezig = false;
    if (weg) { try { this.rec?.abort(); if (this.opname?.state === 'recording') this.opname.stop(); } catch { /* al gestopt */ } return []; }
    try { return (this.motor === 'browser' ? await this.#browserEind() : await this.#modelEind()).map(s => s.trim()).filter(Boolean); }
    catch (f) { this.onStand(f.mic ? t('s_mic') : t('s_fout', { f: f.message ?? f })); return []; }
  }

  /* ── browser ── */
  #browserBegin() {
    const R = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition, r = this.rec = new R();
    Object.assign(r, { lang: 'en-US', continuous: true, interimResults: true, maxAlternatives: 4 });
    this.vast = []; this.los = '';
    this.klaar = new Promise((goed, fout) => { r.onend = goed; r.onerror = e => e.error === 'no-speech' || e.error === 'aborted' ? goed() : fout(Object.assign(new Error(e.error), { mic: e.error === 'not-allowed' })); });
    r.onresult = e => { this.los = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const q = e.results[i]; if (q.isFinal) this.vast.push([...q].map(a => a.transcript)); else this.los += q[0].transcript; } };
    r.start();
  }
  async #browserEind() {
    this.rec.stop(); await this.klaar;
    if (!this.vast.length) return [this.los];
    // Elke mogelijkheid van het laatste stuk, met de eerdere stukken ervoor
    const voor = this.vast.slice(0, -1).map(a => a[0]).join(' ');
    return this.vast.at(-1).map(a => `${voor} ${a}`);
  }

  /* ── eigen model ── */
  #werker() {
    if (this.w) return this.w;
    this.w = new Worker(WERKER, { type: 'module' }); this.wacht = new Map();
    this.w.onmessage = e => { const d = e.data; if (d.soort === 'laden') this.onStand(t('s_laden', { n: d.deel })); else if (d.soort === 'klaar') this.onStand(t('s_klaar')); else { const k = this.wacht.get(d.nr); this.wacht.delete(d.nr); if (d.soort === 'tekst') k?.[0](d.tekst); else k?.[1](new Error(d.tekst)); } };
    this.w.onerror = e => { for (const [, k] of this.wacht) k[1](new Error(e.message || 'worker')); this.wacht.clear(); };
    return this.w;
  }
  /** Laadt het model alvast, zodat de eerste zin niet hoeft te wachten. */
  warm() { if (this.motor === 'model') this.#werker().postMessage({ soort: 'laad' }); }
  async #modelBegin() {
    this.stroom ??= await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    this.delen = []; this.opname = new MediaRecorder(this.stroom); this.opname.ondataavailable = e => e.data.size && this.delen.push(e.data); this.opname.start();
  }
  async #modelEind() {
    await new Promise(k => { this.opname.onstop = k; this.opname.stop(); });
    const ruw = await new Blob(this.delen, { type: this.opname.mimeType }).arrayBuffer(); if (ruw.byteLength < 1500) return [];
    const A = globalThis.AudioContext ?? globalThis.webkitAudioContext, c = new A({ sampleRate: 16000 }), geluid = await c.decodeAudioData(ruw); c.close();
    const audio = geluid.getChannelData(0).slice(), nr = ++this.nr;
    const tekst = await new Promise((goed, fout) => { this.wacht ??= new Map(); this.#werker(); this.wacht.set(nr, [goed, fout]); this.w.postMessage({ soort: 'hoor', nr, audio }, [audio.buffer]); });
    return [tekst];
  }
}

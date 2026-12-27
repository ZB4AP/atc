/* Spraak: de spreektoets en twee manieren van herkennen.
 * "model": een eigen spraakmodel dat op deze computer draait (werkt ook in het programma en zonder internet).
 * "browser": de herkenning van Chrome of Edge zelf. */

import { tm as t } from './taal.js';

const MODEL = 'model/whisper-base.en/klaar.json', WERKER = 'js/lib/spraak-werker.js';

export class Spraak {
  /** onStand(tekst) voor de instellingen; onLive(soort, tekst) tijdens het praten: 'hoort' als de microfoon loopt, 'tekst' voor wat er tot nu toe verstaan is. */
  constructor(onStand = () => {}, onLive = () => {}) { this.onStand = onStand; this.onLive = onLive; this.motor = null; this.nr = 0; this.fout = null; this.mic = ''; }

  /* ── microfoon ── */
  #eisen() { return { audio: { ...(this.mic ? { deviceId: { ideal: this.mic } } : {}), channelCount: 1, echoCancellation: true, noiseSuppression: true } }; }
  /** Onthoudt wat er misging als sleutel uit taal.js, zodat het spel en de instellingen het allebei kunnen tonen. */
  #mis(f) {
    const n = `${f?.name ?? ''} ${f?.message ?? f}`;
    this.fout = /NotAllowed|not-allowed|Permission/i.test(n) ? ['s_mic'] : /NotFound|audio-capture|DevicesNotFound/i.test(n) ? ['s_geenmic'] : /NotReadable|TrackStart/i.test(n) ? ['s_bezet']
      : /network|service-not-allowed|language-not-supported/i.test(n) ? ['s_dienst'] : /traag/.test(n) ? ['s_traag'] : ['s_fout', { f: f?.message ?? f }];
    this.onStand(t(...this.fout)); return this.fout;
  }
  /** Vraagt toestemming voor de microfoon. Gebeurt bij het begin van een dienst, want tijdens het praten onderbreekt de vraag de spreektoets. */
  async bereid() {
    this.fout = null; if (!this.motor) return false;
    if (!navigator.mediaDevices?.getUserMedia) return true;
    try { const s = await navigator.mediaDevices.getUserMedia(this.#eisen()); if (this.motor === 'model' || this.mic) this.#houd(s); else s.getTracks().forEach(q => q.stop()); return true; }
    catch (f) { this.#mis(f); return false; }
  }
  #houd(s) { if (this.stroom && this.stroom !== s) this.stroom.getTracks().forEach(q => q.stop()); this.stroom = s; }
  async #open() { if (!this.stroom?.active) this.#houd(await navigator.mediaDevices.getUserMedia(this.#eisen())); return this.stroom; }
  /** Andere microfoon: '' is die van het systeem. */
  kiesMic(id) { this.mic = id; this.stroom?.getTracks().forEach(q => q.stop()); this.stroom = null; }
  async microfoons() { return (await navigator.mediaDevices?.enumerateDevices?.() ?? []).filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => ({ id: d.deviceId, naam: d.label })); }
  /** Meet het geluid. opNiveau krijgt steeds een getal van 0 tot 1. Geeft { naam, stop } of null als het niet lukt. */
  async meet(opNiveau) {
    this.fout = null; let s;
    try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('NotFound'); s = await navigator.mediaDevices.getUserMedia(this.#eisen()); } catch (f) { this.#mis(f); return null; }
    const A = globalThis.AudioContext ?? globalThis.webkitAudioContext, c = new A(), a = c.createAnalyser(); await c.resume(); a.fftSize = 1024; c.createMediaStreamSource(s).connect(a); const d = new Uint8Array(a.fftSize);
    const k = setInterval(() => { a.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128) / 128); opNiveau(m); }, 60);
    return { naam: s.getAudioTracks()[0]?.label ?? '', stop: () => { clearInterval(k); s.getTracks().forEach(q => q.stop()); c.close(); } };
  }

  /** Brave heeft de herkenning van Chrome wel in de code, maar niet de dienst erachter. Bij andere browsers zonder dienst blijkt dat bij de eerste zin. */
  get browserKan() { return !navigator.brave && !this.browserStuk && !!(globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition); }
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
    this.motor = voorkeur === 'browser' ? (this.browserKan ? 'browser' : model ? 'model' : null) : voorkeur === 'model' ? (model ? 'model' : null) : model ? 'model' : this.browserKan ? 'browser' : null;
    this.voorkeur = voorkeur; this.model = model; this.meld(); return this.motor;
  }
  /** Zegt welke herkenning er gebruikt wordt, in de taal van het menu. */
  meld() {
    const { model, voorkeur } = this;
    this.onStand(this.motor === 'model' ? t('s_model') : this.motor === 'browser' ? t('s_browser') + (model ? '' : ' ' + t('s_mist')) : t(voorkeur === 'model' ? 's_mist' : 's_geen'));
  }

  /** Spreektoets ingedrukt. */
  async begin() {
    if (this.bezig || !this.motor) return false; this.bezig = true; this.fout = null;
    try { if (this.motor === 'browser') await this.#browserBegin(); else await this.#modelBegin(); return true; }
    catch (f) { this.bezig = false; this.#mis(f); return false; }
  }
  /** Spreektoets los. Geeft de mogelijke zinnen, de waarschijnlijkste eerst. */
  async eind(weg = false) {
    if (!this.bezig) return []; this.bezig = false;
    if (weg) { try { this.rec?.abort(); if (this.opname?.state === 'recording') this.opname.stop(); } catch { /* al gestopt */ } return []; }
    try { return (this.motor === 'browser' ? await this.#browserEind() : await this.#modelEind()).map(s => s.trim()).filter(Boolean); }
    catch (f) {
      this.#mis(f);
      // De browser heeft geen spraakdienst: vanaf nu het eigen model
      if (this.motor === 'browser' && this.fout[0] === 's_dienst') { this.browserStuk = true; if (await this.kies(this.voorkeur) === 'model') { this.warm(); this.fout = ['s_wissel']; } }
      return [];
    }
  }

  /* ── browser ── */
  async #browserBegin() {
    const spoor = this.mic ? (await this.#open()).getAudioTracks()[0] : null; // alleen bij een zelf gekozen microfoon
    const R = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition, r = this.rec = new R();
    Object.assign(r, { lang: 'en-US', continuous: true, interimResults: true, maxAlternatives: 4 });
    this.vast = []; this.los = '';
    this.klaar = new Promise((goed, fout) => { r.onend = goed; r.onerror = e => e.error === 'no-speech' || e.error === 'aborted' ? goed() : fout(new Error(e.error)); });
    this.klaar.catch(() => {}); r.onaudiostart = () => this.onLive('hoort');
    r.onresult = e => { this.los = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const q = e.results[i]; if (q.isFinal) this.vast.push([...q].map(a => a.transcript)); else this.los += q[0].transcript; } this.onLive('tekst', [...this.vast.map(a => a[0]), this.los].join(' ').trim()); };
    if (spoor) { try { r.start(spoor); } catch { r.start(); } } else r.start();
  }
  async #browserEind() {
    await new Promise(k => setTimeout(k, 250)); // het laatste woord niet afkappen
    try { this.rec.stop(); } catch { /* al gestopt door een fout */ }
    await Promise.race([this.klaar, new Promise((_, nee) => setTimeout(() => nee(new Error('traag')), 6000))]);
    if (!this.vast.length) return [this.los];
    // Elke mogelijkheid van het laatste stuk, met de eerdere stukken ervoor
    const voor = this.vast.slice(0, -1).map(a => a[0]).join(' ');
    return this.vast.at(-1).map(a => `${voor} ${a}`);
  }

  /* ── eigen model ── */
  #werker() {
    if (this.w) return this.w;
    this.w = new Worker(`${WERKER}?v=${document.documentElement.dataset.versie ?? ''}`, { type: 'module' }); this.wacht = new Map();
    this.w.onmessage = e => { const d = e.data; if (d.soort === 'laden') this.onStand(t('s_laden', { n: d.deel })); else if (d.soort === 'klaar') this.onStand(t('s_klaar')); else { if (d.laden) this.#zonderModel(d.tekst); const k = this.wacht.get(d.nr); this.wacht.delete(d.nr); if (d.soort === 'tekst') k?.[0](d.tekst); else k?.[1](new Error(d.tekst)); } };
    this.w.onerror = e => { this.#zonderModel(e.message || 'worker'); for (const [, k] of this.wacht) k[1](new Error(e.message || 'worker')); this.wacht.clear(); };
    return this.w;
  }
  /** Het eigen model doet het hier niet: verder met de herkenning van de browser, als die er is. */
  #zonderModel(f) { console.warn('Spraakmodel:', f); if (this.motor !== 'model') return; if (this.browserKan) { this.motor = 'browser'; this.model = false; this.onStand(t('s_browser')); } else this.#mis(new Error(f)); }
  /** Laadt het model alvast, zodat de eerste zin niet hoeft te wachten. */
  warm() { if (this.motor === 'model') this.#werker().postMessage({ soort: 'laad' }); }
  async #modelBegin() {
    await this.#open();
    this.delen = []; this.opname = new MediaRecorder(this.stroom); this.opname.ondataavailable = e => e.data.size && this.delen.push(e.data); this.opname.start(); this.onLive('hoort');
  }
  async #modelEind() {
    await new Promise(k => setTimeout(k, 250));
    await new Promise(k => { this.opname.onstop = k; this.opname.stop(); });
    const ruw = await new Blob(this.delen, { type: this.opname.mimeType }).arrayBuffer(); if (ruw.byteLength < 1500) return [];
    const A = globalThis.AudioContext ?? globalThis.webkitAudioContext, c = new A({ sampleRate: 16000 }), geluid = await c.decodeAudioData(ruw); c.close();
    const audio = geluid.getChannelData(0).slice(), nr = ++this.nr;
    const tekst = await new Promise((goed, fout) => { this.wacht ??= new Map(); this.#werker(); this.wacht.set(nr, [goed, fout]); this.w.postMessage({ soort: 'hoor', nr, audio }, [audio.buffer]); });
    return [tekst];
  }
}

/* Radio: het logboek op het scherm, de stemmen van de piloten en de klikjes van de zender. */
import { schrijf, spreek } from './tekst.js';

const tijd = d => d.toISOString().slice(11, 19);
const veilig = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Radio {
  constructor(el) { this.el = el; this.aan = true; this.stemmen = []; this.leeg = true; this.#laadStemmen(); if (globalThis.speechSynthesis) speechSynthesis.onvoiceschanged = () => this.#laadStemmen(); }
  #laadStemmen() { this.stemmen = (globalThis.speechSynthesis?.getVoices() ?? []).filter(s => /^en[-_]/i.test(s.lang)); }

  #regel(klasse, wie, tekst, klok) {
    if (this.leeg) { this.el.textContent = ''; this.leeg = false; }
    const p = document.createElement('p'); p.className = klasse;
    p.innerHTML = `<time>${tijd(klok)}</time>${wie ? `<b class="${klasse === 'atc' ? '' : wie.kleur}">${veilig(wie.naam)}</b>` : ''}${veilig(schrijf(tekst))}`;
    const onder = this.el.scrollHeight - this.el.scrollTop - this.el.clientHeight < 60;
    this.el.append(p); while (this.el.children.length > 200) this.el.firstChild.remove();
    if (onder) this.el.scrollTop = this.el.scrollHeight;
  }
  piloot(v, tekst, klok) { this.#regel('piloot', { naam: v.id, kleur: v.soort === 'V' ? 't-vertrek' : 't-aankomst' }, tekst, klok); this.#spreek(v, tekst); }
  atc(tekst, klok) { this.#regel('atc', { naam: 'ATC' }, tekst, klok); }
  systeem(tekst, klok) { this.#regel('sys', null, tekst, klok); }

  /** Elke vlucht krijgt een eigen stem, toonhoogte en tempo, steeds dezelfde. */
  #spreek(v, tekst) {
    if (!this.aan || !globalThis.speechSynthesis) return;
    let h = 0; for (const c of v.id) h = h * 31 + c.charCodeAt(0) >>> 0;
    const u = new SpeechSynthesisUtterance(spreek(tekst)); u.lang = 'en-GB';
    if (this.stemmen.length) { u.voice = this.stemmen[h % this.stemmen.length]; u.lang = u.voice.lang; }
    u.pitch = .8 + (h % 7) / 14; u.rate = 1.05 + (h % 5) / 20; u.volume = .9;
    u.onstart = () => this.klik(); u.onend = () => this.klik(true);
    speechSynthesis.speak(u);
  }
  stil() { globalThis.speechSynthesis?.cancel(); }

  /** Kort klikje van een zender die open of dicht gaat. */
  klik(dicht = false) {
    if (!this.aan) return; const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return;
    this.ctx ??= new A(); const c = this.ctx; if (c.state !== 'running') return;
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .05, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * (dicht ? .12 : .2);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; n.buffer = b; n.connect(f).connect(c.destination); n.start();
  }
  /** Browsers geven pas geluid na een klik of toets. */
  wek() { const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return; this.ctx ??= new A(); this.ctx.resume?.(); }
}

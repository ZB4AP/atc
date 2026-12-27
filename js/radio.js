/* Radio: het logboek op het scherm, de stemmen van de piloten en de klikjes van de zender. */
import { schrijf, spreek } from './tekst.js';
import { Stem } from './stem.js';

const tijd = d => d.toISOString().slice(11, 19);
const veilig = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Radio {
  constructor(el) { this.el = el; this.aan = true; this.stem = new Stem(); this.leeg = true; }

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

  #spreek(v, tekst) { if (this.aan) this.stem.zeg(v.id, spreek(tekst), dicht => this.klik(dicht)); }
  stil() { this.stem.stil(); }

  /** Kort klikje van een zender die open of dicht gaat. */
  klik(dicht = false) {
    if (!this.aan) return; const c = this.ctx; if (!c || c.state !== 'running') return;
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .05, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * (dicht ? .12 : .2);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; n.buffer = b; n.connect(f).connect(c.destination); n.start();
  }
  /** Browsers geven pas geluid na een klik of toets. */
  wek() { this.ctx = this.stem.wek(); }
}

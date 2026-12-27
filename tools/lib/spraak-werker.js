/* Spraakherkenning in een eigen werker, zodat het spel niet hapert. Bron van js/lib/spraak-werker.js; bouwen: zie tools/lib/LEESMIJ.md. */
import { pipeline, env } from '@huggingface/transformers';

const hier = new URL('../../', import.meta.url).href;     // js/lib/ staat twee mappen onder de site
// Het model staat op onze eigen server. Via localModelPath gaat dat mis: bij een webadres slaat de bibliotheek de controle over en laadt hij de verwerker en de woordenlijst niet
env.allowLocalModels = false; env.allowRemoteModels = true; env.remoteHost = hier; env.remotePathTemplate = 'model/{model}/';
env.backends.onnx.wasm.wasmPaths = { mjs: hier + 'js/lib/ort-wasm-simd-threaded.mjs', wasm: hier + 'js/lib/ort-wasm-simd-threaded.wasm' };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

let model = null;
const delen = new Map();
const laad = () => model ??= pipeline('automatic-speech-recognition', 'whisper-base.en', { dtype: 'q8', device: 'wasm', progress_callback: p => {
  if (p.status === 'progress' && p.total) { delen.set(p.file, [p.loaded, p.total]); let a = 0, b = 0; for (const [x, y] of delen.values()) { a += x; b += y; } postMessage({ soort: 'laden', deel: Math.floor(a / b * 100) }); }
} }).then(async m => {
  // Pas klaar als het echt een keer gewerkt heeft; dat maakt de eerste zin ook sneller
  if (!m.processor || !m.tokenizer) throw new Error('model incomplete'); await m(new Float32Array(16000), { max_new_tokens: 4 }); postMessage({ soort: 'klaar' }); return m;
}).catch(f => { model = null; throw f; });

self.onmessage = async ({ data: d }) => {
  try {
    const m = await laad(); if (d.soort === 'laad') return;
    const r = await m(d.audio, { max_new_tokens: 80 }); postMessage({ soort: 'tekst', nr: d.nr, tekst: r.text });
  } catch (f) { postMessage({ soort: 'fout', nr: d.nr, laden: !model, tekst: String(f?.message ?? f) }); }
};

/* Rekent het geluid om naar klanken, in een eigen werker zodat het spel niet hapert. Het model blijft in de browser bewaard. */
import * as ort from './lib/ort.wasm.min.mjs';
import { kenmerken } from './klank.js';
const hier = new URL('../', import.meta.url).href, MODEL = hier + 'spraak/klanken-1.onnx', LA = 'atc-spraak';
ort.env.wasm.wasmPaths = { mjs: hier + 'js/lib/ort-wasm-simd-threaded.mjs', wasm: hier + 'js/lib/ort-wasm-simd-threaded.wasm' }; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';

/** Haalt het model op, met de voortgang, en bewaart het voor de volgende keer. */
async function haal() {
  const la = await caches.open(LA).catch(() => null), oud = await la?.match(MODEL).catch(() => null); if (oud) return oud.arrayBuffer();
  const r = await fetch(MODEL); if (!r.ok) throw new Error('model ' + r.status);
  const totaal = 46419854, delen = []; let n = 0; for (const l = r.body.getReader(); ;) { const { done, value } = await l.read(); if (done) break; delen.push(value); n += value.length; postMessage({ soort: 'laden', deel: Math.min(99, Math.floor(n / totaal * 100)) }); }
  const heel = new Blob(delen); if (heel.size !== totaal) throw new Error('model incomplete');
  await la?.put(MODEL, new Response(heel)).catch(() => {}); caches.delete('transformers-cache').catch(() => {}); return heel.arrayBuffer();
}
let model = null;
const reken = async (m, x) => { const f = kenmerken(x), r = await m.run({ audio_signal: new ort.Tensor('float32', f.data, [1, 80, f.frames]), length: new ort.Tensor('int64', BigInt64Array.from([BigInt(f.frames)]), [1]) }), [, frames, klassen] = r.logprobs.dims; return { kans: new Float32Array(r.logprobs.data), frames, klassen }; };
const laad = () => model ??= haal().then(b => ort.InferenceSession.create(b, { executionProviders: ['wasm'] })).then(async m => { await reken(m, new Float32Array(16000)); postMessage({ soort: 'klaar' }); return m; }).catch(f => { model = null; throw f; }); // pas klaar als het een keer gewerkt heeft

self.onmessage = async ({ data: d }) => {
  try { const m = await laad(); if (d.soort === 'laad') return; const r = await reken(m, d.audio); postMessage({ soort: 'klanken', nr: d.nr, ...r }, [r.kans.buffer]); }
  catch (f) { postMessage({ soort: 'fout', nr: d.nr, laden: !model, tekst: String(f?.message ?? f) }); }
};

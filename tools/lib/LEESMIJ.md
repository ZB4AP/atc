# Bibliotheken bouwen

`js/lib/` bevat gebundelde code. Opnieuw maken (in een lege map):

```
npm i esbuild @huggingface/transformers@4.3.2
npx esbuild <repo>/tools/lib/spraak-werker.js --bundle --minify --format=esm --alias:onnxruntime-web/webgpu=onnxruntime-web/wasm --outfile=<repo>/js/lib/spraak-werker.js
```

Kopieer daarna `ort-wasm-simd-threaded.mjs` en `.wasm` uit `node_modules/onnxruntime-web/dist/` naar `js/lib/`.

Licenties: Transformers.js (Apache 2.0), ONNX Runtime (MIT).

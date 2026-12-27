# Bibliotheken bouwen

`js/lib/` bevat gebundelde code. Opnieuw maken (in een lege map):

```
npm i esbuild three@0.188.0 @huggingface/transformers@4.3.2
npx esbuild <repo>/tools/lib/three-deel.js --bundle --minify --format=esm --outfile=<repo>/js/lib/three.js
npx esbuild <repo>/tools/lib/spraak-werker.js --bundle --minify --format=esm --alias:onnxruntime-web/webgpu=onnxruntime-web/wasm --outfile=<repo>/js/lib/spraak-werker.js
```

Kopieer daarna `ort-wasm-simd-threaded.mjs` en `.wasm` uit `node_modules/onnxruntime-web/dist/` naar `js/lib/`.

Licenties: three.js (MIT), Transformers.js (Apache 2.0), ONNX Runtime (MIT).

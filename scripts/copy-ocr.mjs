// Receipt OCR runs on the phone (ADR-020) and the CSP allows only our own origin, so tesseract.js's worker, its
// WebAssembly core and the Bulgarian + English language data are served from /ocr instead of a CDN.
// Runs before every build; the copies are not committed (public/ocr is ignored).
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";

const out = "public/ocr";
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/core`, { recursive: true });
mkdirSync(`${out}/lang`, { recursive: true });
cpSync("node_modules/tesseract.js/dist/worker.min.js", `${out}/worker.min.js`);
// The LSTM-only builds (the default engine); the worker picks SIMD / relaxed SIMD when the browser has them.
for (const f of readdirSync("node_modules/tesseract.js-core").filter((f) => f.endsWith("lstm.wasm.js"))) {
  cpSync(`node_modules/tesseract.js-core/${f}`, `${out}/core/${f}`);
}
for (const lang of ["bul", "eng"]) {
  cpSync(`node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`, `${out}/lang/${lang}.traineddata.gz`);
}

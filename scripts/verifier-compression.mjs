import { createRequire as cr } from "node:module";
const { chromium } = cr(import.meta.url)("playwright");
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const ts = createRequire("./package.json")("typescript");
const js = ts.transpileModule(readFileSync("./src/lib/compression-image.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const b = await chromium.launch(); const p = await b.newPage();
await p.goto("about:blank");
const r = await p.evaluate(async (src) => {
  const mod = await import("data:text/javascript;base64," + btoa(src));
  const c = document.createElement("canvas"); c.width = 4000; c.height = 3000;
  const x = c.getContext("2d"); for (let i = 0; i < 3000; i++) { x.fillStyle = `hsl(${i % 360},70%,50%)`; x.fillRect(Math.random()*4000, Math.random()*3000, 80, 80); }
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  const f = new File([blob], "a.png", { type: "image/png" });
  const out = await mod.compresserPhoto(f);
  const bm = await createImageBitmap(out);
  return { avant_Ko: Math.round(f.size / 1024), apres_Ko: Math.round(out.size / 1024), type: out.type, dimensions: `${bm.width}x${bm.height}` };
}, js);
console.log(r); await b.close();

import { render } from "./lib/template.mjs";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const pages = ["report","01","02","03","04","06"];
for (const p of pages) {
  const m = (await import("./pages/" + p + ".mjs")).default;
  const html = render(m);
  const out = path.join(root, m.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(m.file, (html.length/1024).toFixed(1) + "KB", "sections=" + m.sections.length);
}
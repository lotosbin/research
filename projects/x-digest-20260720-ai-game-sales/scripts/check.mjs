// 报告自检：结构 / 术语卡 / 目录高亮 / JS 错误 / 音效参数
// 用法：NODE_PATH=/opt/homebrew/lib/node_modules node scripts/check.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const files = [
  "report.html",
  "sub-reports/01-x-posts.html",
  "sub-reports/02-gamref-alternatives.html",
  "sub-reports/03-gamref-feasibility.html",
  "sub-reports/04-learning-sales.html",
  "sub-reports/06-improvements.html",
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
let fail = 0;

for (const f of files) {
  await page.goto("file://" + path.join(root, f), { waitUntil: "load" });
  const r = await page.evaluate(() => window.__check());

  let cardWorks = true;
  const term = await page.$(".term");
  if (term) {
    await term.click({ force: true });
    const on = await page.evaluate(() => document.getElementById("card").classList.contains("on"));
    await page.mouse.click(8, 600);
    const off = await page.evaluate(() => !document.getElementById("card").classList.contains("on"));
    cardWorks = on && off;
  }

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await page.waitForTimeout(250);
  const hl = await page.evaluate(() =>
    [...document.querySelectorAll(".toc-item")].findIndex((a) => a.classList.contains("on"))
  );

  const ok =
    r.sections === r.toc &&
    r.terms > 0 &&
    r.audioOk &&
    cardWorks &&
    hl >= 0;
  if (!ok) fail++;

  console.log(
    (ok ? "PASS " : "FAIL ") + f.padEnd(34) +
    " sections=" + r.sections +
    " terms=" + r.terms +
    " card=" + (cardWorks ? "ok" : "NO") +
    " tocHL=" + hl +
    " peak=" + r.peak +
    " zcr=" + r.zcr
  );
}

console.log("JS_ERRORS " + errs.length);
if (errs.length) console.log(errs.slice(0, 3).join("\n"));
await browser.close();
process.exit(fail || errs.length ? 1 : 0);

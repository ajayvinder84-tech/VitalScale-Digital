// Draws the cover for the blog post "NDIS certification vs verification audit: which do you need?"
// in the site's colours, and saves it into the post's folder. The pictures inside the article came
// from the writer, so this script only makes the cover (on the site's dark ink, with the headline).
// To change it, edit it below and run:
//   node tools/blog-graphics/ndis-certification-vs-verification-audit.cjs
// (needs Playwright with Chromium, which the cloud sessions already have).
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const OUT = join(ROOT, "content", "blog", "ndis-certification-vs-verification-audit");
const font = (w) => readFileSync(join(__dirname, "fonts", `dm-sans-latin-${w}-normal.woff2`)).toString("base64");
const FONTS = [400, 500, 600].map((w) => `@font-face{font-family:"DM Sans";font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`).join("");
const GOLD = "#E0A526", DARK = "#0E1C1B";

// The cover, 1600 x 900. The blog crops it to a wide strip on computers and to 4:3 on phones, so
// everything important sits inside the middle 1200 x 700. The drawing: a page of documents being
// read (verification) beside a building that gets a visit (certification).
function cover() {
  const logo = readFileSync(join(ROOT, "site", "logo-reversed.svg")).toString("base64");
  return `<div class="cover">
<style>
.cover{width:1600px;height:900px;background:${DARK};position:relative;overflow:hidden;color:#fff}
.cover:before{content:"";position:absolute;inset:0;background:radial-gradient(60% 80% at 85% 20%,rgba(31,91,90,.75) 0%,transparent 65%),radial-gradient(50% 60% at 10% 100%,rgba(224,165,38,.12) 0%,transparent 60%)}
.copy{position:absolute;left:230px;top:225px;width:760px;display:grid;gap:24px}
.e{font-size:24px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:${GOLD};display:flex;align-items:center;gap:14px}
.e:before{content:"";width:12px;height:12px;border-radius:50%;background:${GOLD}}
.h{font-size:80px;font-weight:500;letter-spacing:-.04em;line-height:1.08}
.h span{border:4px solid ${GOLD};border-radius:16px;padding:0 10px;display:inline-block;line-height:1}
.s{font-size:32px;color:#C9D3D0}
.logo{position:absolute;left:230px;bottom:118px;height:46px;opacity:.9}
.art{position:absolute;right:205px;top:250px;width:380px;height:380px}
</style>
<div class="copy"><div class="e">NDIS audits · Policies</div><div class="h">Verification or <span>certification</span>?</div><div class="s">Which NDIS audit you need, and what the auditor checks</div></div>
<img class="logo" src="data:image/svg+xml;base64,${logo}" alt="">
<svg class="art" viewBox="0 0 380 380" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="20" y="40" width="170" height="220" rx="14" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>
  <path d="M50 96l12 12 22-24M104 98h56M50 150l12 12 22-24M104 152h56M50 204l12 12 22-24M104 206h40" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>
  <path d="M210 340V150l75-50 75 50v190z" fill="${DARK}" stroke="${GOLD}" stroke-width="6"/>
  <rect x="264" y="262" width="42" height="78" rx="4" stroke="${GOLD}" stroke-width="6"/>
  <rect x="236" y="180" width="34" height="40" rx="4" stroke="${GOLD}" stroke-width="6"/>
  <rect x="300" y="180" width="34" height="40" rx="4" stroke="${GOLD}" stroke-width="6"/>
  <path d="M180 340h200" stroke="${GOLD}" stroke-width="6"/>
</svg>
</div>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}*{margin:0;box-sizing:border-box}body{width:1600px;height:900px;font-family:"DM Sans",sans-serif;-webkit-font-smoothing:antialiased}svg{display:block}</style></head><body>${cover()}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".cover").first().screenshot({ path: join(OUT, "cover.jpg"), type: "jpeg", quality: 88 });
  await browser.close();
  console.log("saved cover.jpg");
})();

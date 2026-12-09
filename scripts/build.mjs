// Builds the site into dist/: copies site/, builds the blog from content/blog (see blog.mjs),
// then fills the NDIS news panel ({{NDIS_NEWS}}) and every "last checked" date
// ({{NDIS_LAST_CHECKED}}) from src/data/ndis-news.json, and the homepage "Latest from the blog"
// strip ({{LATEST_POSTS}}) from the newest blog posts.
// The data file is validated first, so a bad file fails the build and nothing is deployed.
// Uses only Node built-ins so it runs anywhere Node 18+ (or Bun) is installed.

import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { breadcrumbs, buildBlog, changePosts, fill, graph, jsonLd, latestStrip, reformsList } from "./blog.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const siteDir = join(root, "site");
const distDir = join(root, "dist");
const dataFile = join(root, "src", "data", "ndis-news.json");

const NEWS_TOKEN = "{{NDIS_NEWS}}";
const DATE_TOKEN = "{{NDIS_LAST_CHECKED}}";
const LATEST_TOKEN = "{{LATEST_POSTS}}";
const NEWS_PAGES = ["index.html", "ndis-policies-and-procedures.html"];
const FILE_FIELDS = ["last_checked", "approved_by", "approved_on", "items"];
const ITEM_FIELDS = ["headline", "whats_changing", "who_it_affects", "when", "what_to_do", "status", "source_url", "source_published"];
const TEXT_FIELDS = ["headline", "whats_changing", "who_it_affects", "when", "what_to_do"];
const STATUSES = ["VERIFIED", "EXPECTED"];
// Who signed off this week's news: Ajay, or the Monday automatic check he set up on 4 Nov 2026
const APPROVERS = ["Ajay", "Automatic weekly check"];
const OFFICIAL_HOSTS = ["ndiscommission.gov.au", "ndis.gov.au", "health.gov.au", "legislation.gov.au"];
const MAX_ITEMS = 4;
const MAX_WORDS = 80;
// Text still waiting for Ajay (such as the [TURNAROUND] time). A Cloudflare build (only main is
// built, and every main build goes live) stops while any page still has it; other builds just warn.
const TODO_PATTERN = /\[TURNAROUND\]|<mark class="todo">/;
// Retired links and offers (Ajay, 7 Nov 2026: "make sure you never use the old stuff"). The full list,
// and what replaces each one, is in Google Drive > Content hub > "RETIRED - never use (links, offers, words).md".
// Any page (including blog posts) that still has one stops the build, so it can never go live.
const RETIRED_PATTERN = /freeaudit|start\.vitalscaledigital|\.pages\.dev|online[- ]presence check|free online[- ]presence|free website (check|audit)|free (5|20)-minute|book a free review|done-for-you social/i;
const STRICT_TODO = (process.env.WORKERS_CI && process.env.WORKERS_CI !== "0") || process.argv.includes("--production");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const news = loadNews();
const todoPages = [];

rmSync(distDir, { recursive: true, force: true });
cpSync(siteDir, distDir, { recursive: true });
const blog = buildBlog({ root, distDir, fail });
writeFileSync(join(distDir, "ndis-changes.html"), renderChangesPage(readFileSync(join(root, "templates", "page.html"), "utf8"), news, blog.posts));
for (const name of htmlFiles(distDir)) {
  const path = join(distDir, name);
  let html = readFileSync(path, "utf8");
  if (NEWS_PAGES.includes(name) && !html.includes(NEWS_TOKEN)) fail(`site/${name} is missing ${NEWS_TOKEN}`);
  if (name === "index.html" && !html.includes(LATEST_TOKEN)) fail(`site/index.html is missing ${LATEST_TOKEN}`);
  html = html.replaceAll(NEWS_TOKEN, renderPanel(news)).replaceAll(DATE_TOKEN, formatDate(news.last_checked))
    .replaceAll(LATEST_TOKEN, latestStrip(blog.posts));
  html = cleanLinks(name, html);
  if (/\{\{[A-Z_]+\}\}/.test(html)) fail(`${name} has an unknown {{PLACEHOLDER}}`);
  checkStructuredData(name, html);
  const retired = html.match(RETIRED_PATTERN);
  if (retired) fail(`${name} has retired wording or a retired link ("${retired[0]}"). Use the current one instead (see "RETIRED - never use" in Content hub).`);
  if (TODO_PATTERN.test(html)) todoPages.push(name);
  writeFileSync(path, html);
}
if (todoPages.length) {
  const message = `${todoPages.join(", ")} still ${todoPages.length === 1 ? "has" : "have"} text waiting for Ajay ([TURNAROUND] or <mark class="todo">)`;
  if (STRICT_TODO) fail(`${message}. Fill it in before publishing.`);
  console.warn(`Warning: ${message}. A production build (Cloudflare, or --production) will stop until it's filled in.`);
}
const sitemapFile = join(distDir, "sitemap.xml");
writeFileSync(sitemapFile, readFileSync(sitemapFile, "utf8").replaceAll("{{NDIS_LAST_CHECKED_ISO}}", news.last_checked));
for (const name of ["sitemap.xml", "llms.txt"]) {
  if (/\{\{[A-Z_]+\}\}|<!-- [A-Z_]+ -->/.test(readFileSync(join(distDir, name), "utf8"))) fail(`${name} has an unfilled placeholder`);
}
console.log(`Built dist/: ${blog.summary}; ${news.items.length} NDIS news item(s), last checked ${formatDate(news.last_checked)}.`);

// Each page's structured data must be valid JSON, and every question and answer in it must be
// shown on the page word for word (search engines ignore, or penalise, FAQ data that isn't visible).
function checkStructuredData(name, html) {
  const shown = new Set([...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plainText(m[1])));
  const pageText = flatText(html.replace(/<script[\s\S]*?<\/script>/g, " "));
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(json);
    } catch (error) {
      fail(`${name} has broken structured data (application/ld+json): ${error.message}`);
    }
    for (const node of data["@graph"] ?? [data]) {
      for (const question of node.mainEntity ?? []) {
        if (question["@type"] !== "Question") continue;
        if (!shown.has(plainText(question.name))) fail(`${name}: the FAQ question "${question.name}" isn't shown on the page`);
        if (!pageText.includes(flatText(question.acceptedAnswer?.text ?? ""))) {
          fail(`${name}: the answer to "${question.name}" doesn't match the page word for word`);
        }
      }
    }
  }
}

// Page text with tags turned into spaces, so an answer split over paragraphs or links still matches.
// Screen-reader-only extras such as "(opens in a new tab)" are left out.
function flatText(text) {
  const visible = text.replace(/<span class="visually-hidden">[\s\S]*?<\/span>/g, "");
  return plainText(visible.replace(/<[^>]+>/g, " ")).replace(/\s+([.,!?;:])/g, "$1");
}

function plainText(text) {
  return text.replace(/<[^>]+>/g, "").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

// Cloudflare serves every page at its clean address (/pricing, not /pricing.html) and redirects
// the .html form there, so a link to "pricing.html" costs visitors and Google an extra redirect.
// Rewrites links to our own pages (href and data-thanks) to the clean, root-relative address:
// "index.html" -> "/", "pricing.html#faq" -> "/pricing#faq", "../start.html" -> "/start".
// A link to an old address listed in site/_redirects goes straight to its new page.
// Links to other sites, mailto:, tel: and "#..." are left alone.
function oldAddresses() {
  return (oldAddresses.map ??= new Map(readFileSync(join(siteDir, "_redirects"), "utf8").split("\n")
    .map((line) => line.trim().split(/\s+/)).filter(([from, to]) => from?.startsWith("/") && !from.includes("*") && !from.endsWith(".html") && to && !to.includes("#"))));
}

function cleanLinks(name, html) {
  const dir = posix.dirname(`/${name}`);
  return html.replace(/\b(href|data-thanks)="([^":?#]+)\.html(#[^"]*)?"/g, (_, attr, path, hash = "") => {
    let clean = posix.resolve(dir, `${path}.html`).replace(/\.html$/, "");
    if (clean === "/index" || clean.endsWith("/index")) clean = clean.slice(0, -"index".length);
    clean = oldAddresses().get(clean) ?? clean;
    if (!existsSync(join(distDir, `${clean === "/" ? "/index" : clean.replace(/\/$/, "/index")}.html`))) {
      fail(`${name} links to ${path}.html, which doesn't exist`);
    }
    return `${attr}="${clean}${hash}"`;
  });
}

// Every .html file under dir, as paths relative to it with forward slashes (blog/post.html).
function htmlFiles(dir, prefix = "") {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return htmlFiles(dir, name);
    return entry.name.endsWith(".html") ? [name] : [];
  });
}

function loadNews() {
  let news;
  try {
    news = JSON.parse(readFileSync(dataFile, "utf8"));
  } catch (error) {
    fail(`src/data/ndis-news.json is not valid JSON: ${error.message}`);
  }
  expectFields(news, FILE_FIELDS, "The file");
  if (!isDate(news.last_checked)) fail("last_checked must be a real date written YYYY-MM-DD");
  if (!isDate(news.approved_on)) fail("approved_on must be a real date written YYYY-MM-DD");
  if (!APPROVERS.includes(news.approved_by)) fail(`approved_by must be one of: ${APPROVERS.join(", ")}`);
  if (!Array.isArray(news.items) || news.items.length > MAX_ITEMS) fail(`items must be a list of at most ${MAX_ITEMS}`);
  news.items.forEach((item, index) => {
    const label = `Item ${index + 1}`;
    expectFields(item, ITEM_FIELDS, label);
    for (const field of ITEM_FIELDS) {
      if (typeof item[field] !== "string" || !item[field].trim()) fail(`${label}: ${field} is empty`);
    }
    if (!STATUSES.includes(item.status)) fail(`${label}: status must be VERIFIED or EXPECTED`);
    if (!isOfficialSource(item.source_url)) fail(`${label}: source_url must be an https:// link on an official NDIS source`);
    if (!isDate(item.source_published)) fail(`${label}: source_published must be a real date written YYYY-MM-DD`);
    const words = TEXT_FIELDS.map((field) => item[field]).join(" ").split(/\s+/).filter(Boolean).length;
    if (words >= MAX_WORDS) fail(`${label}: ${words} words, must be under ${MAX_WORDS}`);
  });
  return news;
}

function expectFields(value, fields, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(`${label} must be a JSON object`);
  if (Object.keys(value).sort().join() !== [...fields].sort().join()) {
    fail(`${label} must have exactly these fields: ${fields.join(", ")}`);
  }
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isOfficialSource(value) {
  if (!value.startsWith("https://")) return false;
  let host;
  try {
    host = new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return false;
  }
  return OFFICIAL_HOSTS.includes(host) || /^ministers\.[a-z0-9-]+\.gov\.au$/.test(host);
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function renderPanel({ items, last_checked }) {
  const body = items.length
    ? `<dl class="record-body">\n${items.map(renderItem).join("\n")}\n    </dl>`
    : `<p class="news-empty">No major NDIS changes this week.</p>`;
  const stamp = `<p class="update-stamp"><span class="dot" aria-hidden="true"></span><span>Updated every Monday</span><span aria-hidden="true">·</span><span>Last checked: <strong>${formatDate(last_checked)}</strong></span></p>`;
  const more = `<p class="news-more"><a href="/ndis-changes.html">See the full details of each change</a></p>`;
  return `${body}\n    ${stamp}\n    ${more}`;
}

// Each item is one short line (when + headline) with a "Learn more" link to the official page.
// The other fields stay in the data file for the researcher's records but aren't shown.
// The /ndis-changes page: every item in full (what's changing, who it affects, when, what to
// do and the official source), rebuilt from the same approved file as the panel, then the
// "NDIS reforms 2026" list of every blog post about an NDIS change, newest first.
// The 90-day claiming section on /ndis-changes (Ajay approved, 14 Nov 2026). Facts checked on
// ndis.gov.au and legislation.gov.au by the Marketing Manager; FAQ_90 feeds the FAQPage schema too.
function claiming90() { return `<section id="claiming-90-days"><div class="wrap">
  <div class="section-head">
    <span class="eyebrow">In force since 1 December 2026</span>
    <h2>The 90-day claiming rule</h2>
    <p class="muted prose">Since 1 December 2026, <a href="https://www.ndis.gov.au/ndis-laws/securing-ndis-future-generations" target="_blank" rel="noopener">NDIS claims must be submitted within 90 days</a> of delivering a support. Before that the limit was <a href="https://www.ndis.gov.au/news/10904-claim-time-limit-starts-soon" target="_blank" rel="noopener">2 years</a>. One part started earlier: since 15 October, <a href="https://www.ndis.gov.au/news/11575-increasing-integrity-checks-older-claims" target="_blank" rel="noopener">claims lodged more than 90 days after the support can be held for up to 28 days</a> for extra checks.</p>
  </div>
  <div class="faq">
    <div class="faq-item"><h3>What is the 90-day rule for NDIS claims?</h3><p class="muted">Since 1 December 2026 you have 90 days from the day you deliver a support to submit the claim. Before that you had 2 years, the limit that applied from 3 October 2024.</p></div>\n    <div class="faq-item"><h3>What has already changed?</h3><p class="muted">Since 15 October 2026, the NDIA does extra checks on claims submitted more than 90 days after the support. It can hold them for up to 28 days, and it may ask you for more information or evidence before it pays.</p></div>\n    <div class="faq-item"><h3>When do the 90 days start?</h3><p class="muted">On the day you deliver the support, not the day you send the invoice. If a plan manager pays you, their processing time comes out of the same 90 days. So invoice within a few days, not at the end of the month.</p></div>\n    <div class="faq-item"><h3>How far back can you claim NDIS?</h3><p class="muted">Up to 90 days after the support. That&#x27;s been the limit since 1 December 2026. Before that it was 2 years, the limit that applied from 3 October 2024.</p></div>\n    <div class="faq-item"><h3>What should I do now?</h3><p class="muted">Claim soon after each support and keep clear records showing it was delivered. Pick one claiming day each week and stick to it. And keep the records behind every claim, like support logs, rosters, case notes and service agreements, for 7 years.</p></div>\n  </div>
  <p class="muted small changes-note">The 7-year records rule comes from the <a href="https://www.legislation.gov.au/C2026A00066/asmade/text" target="_blank" rel="noopener">NDIS Amendment (Securing the NDIS for Future Generations) Act 2026</a>. Not sure your claiming and records would hold up? Start with the <a href="/policy-check.html">Policy vs Practice Gap Check</a> ($166 inc GST).</p>
</div></section>
`; }
function faq90() { return [["What is the 90-day rule for NDIS claims?", "Since 1 December 2026 you have 90 days from the day you deliver a support to submit the claim. Before that you had 2 years, the limit that applied from 3 October 2024."], ["What has already changed?", "Since 15 October 2026, the NDIA does extra checks on claims submitted more than 90 days after the support. It can hold them for up to 28 days, and it may ask you for more information or evidence before it pays."], ["When do the 90 days start?", "On the day you deliver the support, not the day you send the invoice. If a plan manager pays you, their processing time comes out of the same 90 days. So invoice within a few days, not at the end of the month."], ["How far back can you claim NDIS?", "Up to 90 days after the support. That's been the limit since 1 December 2026. Before that it was 2 years, the limit that applied from 3 October 2024."], ["What should I do now?", "Claim soon after each support and keep clear records showing it was delivered. Pick one claiming day each week and stick to it. And keep the records behind every claim, like support logs, rosters, case notes and service agreements, for 7 years."]]; }

function renderChangesPage(template, { items, last_checked }, posts) {
  const url = "https://vitalscaledigital.com.au/ndis-changes";
  // The month in the title follows the "last checked" date, so it updates itself with each Monday refresh.
  const title = `NDIS Changes for Providers: ${formatDate(last_checked).replace(/^\d+ /, "")} | VitalScale`;
  const description = "The NDIS changes and reforms that affect providers, in plain English, checked against official NDIS sources every Monday.";
  // Each change has its own address on the page (/ndis-changes#its-headline), so posts can link to it.
  const anchor = (item) => item.headline.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const archivePath = join(root, "src", "data", "ndis-news-archive.json");
  const earlier = existsSync(archivePath) ? JSON.parse(readFileSync(archivePath, "utf8")).items : [];
  const card = (item, checked) => {
    const host = new URL(item.source_url).hostname.replace(/^www\./, "");
    const tag = item.status === "EXPECTED" ? `<span class="tag tag-signal">Expected, not final</span>` : "";
    const lastChecked = checked ? `<span aria-hidden="true">·</span>Last checked ${formatDate(checked)}` : "";
    return `<article class="change" id="${anchor(item)}">
    <div class="change-head"><span class="change-when">${escape(item.when)}</span>${tag}</div>
    <h2>${escape(item.headline)}</h2>
    <dl class="change-facts">
      <div><dt>What's changing</dt><dd>${escape(item.whats_changing)}</dd></div>
      <div><dt>Who it affects</dt><dd>${escape(item.who_it_affects)}</dd></div>
      <div><dt>What to do</dt><dd>${escape(item.what_to_do)}</dd></div>
    </dl>
    <p class="change-source"><a href="${escape(item.source_url)}" target="_blank" rel="noopener">Read it on ${escape(host)}<span class="visually-hidden"> (opens in a new tab)</span></a><span aria-hidden="true">·</span>Published ${formatDate(item.source_published)}${lastChecked}</p>
  </article>`;
  };
  const cards = items.map((item) => card(item)).join("\n  ");
  const jump = [...items, ...earlier].map((item) => `<li><a href="#${anchor(item)}">${escape(item.headline)}</a></li>`).join("");
  const earlierSection = earlier.length ? `<section id="earlier-changes"><div class="wrap">
  <div class="section-head">
    <span class="eyebrow">NDIS news so far</span>
    <h2>Earlier NDIS changes in 2026</h2>
    <p class="muted">Our weekly list only holds 4 changes, so older ones move down here. You'll see the date we last checked each one against the official source. Rules move. Open the official link before you act on any of them.</p>
  </div>
  <div class="changes">
  ${earlier.map((item) => card(item, item.last_checked)).join("\n  ")}
  </div>
</div></section>
` : "";
  const main = `<section class="hero"><div class="wrap">
  <div class="hero-copy">
    <span class="eyebrow">Updated every Monday</span>
    <h1>NDIS changes 2026: what providers need to know.</h1>
    <p class="lede">The NDIS changes and reforms that affect providers, in plain English. Each one is checked against official NDIS sources every Monday. Last checked: <strong>${formatDate(last_checked)}</strong>.</p>
  </div>
</div></section>
<section class="band"><div class="wrap">
  <nav class="changes-jump" aria-label="On this page"><span class="eyebrow">On this page</span><ul>${jump}</ul></nav>
  <div class="changes">
  ${items.length ? cards : `<p class="news-empty">No major NDIS changes this week.</p>`}
  </div>
  <p class="muted small changes-note">This is general information, not legal advice. Always check the official source before you act.</p>
</div></section>
${earlierSection}${claiming90()}<section id="reforms"><div class="wrap">
  <div class="section-head">
    <span class="eyebrow">Our guides</span>
    <h2>NDIS reforms 2026</h2>
    <p class="muted">Plain-English guides to the 2026 NDIS changes, newest first. Each one lists the official sources it relies on.</p>
  </div>
  ${reformsList(posts)}
</div></section>`;
  const guides = changePosts(posts);
  const ld = graph([
    { "@type": "WebPage", "@id": `${url}#webpage`, url, name: title, description, dateModified: last_checked, inLanguage: "en-AU",
      isPartOf: { "@id": "https://vitalscaledigital.com.au/#website" }, breadcrumb: { "@id": `${url}#breadcrumb` },
      ...(guides.length ? { hasPart: guides.map((post) => ({ "@type": "BlogPosting", headline: post.title, url: `https://vitalscaledigital.com.au/blog/${post.slug}`, datePublished: post.date })) } : {}) },
    breadcrumbs(url, ["NDIS changes", url]),
    { "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: faq90().map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ]);
  return fill(template, {
    TITLE: title, DESCRIPTION: description, URL: url, OG_TYPE: "website", OG_IMAGE: "https://vitalscaledigital.com.au/og/ndis-changes.jpg",
    OG_IMAGE_ALT: "VitalScale Digital: NDIS changes 2026, what providers need to know", JSON_LD: jsonLd(ld), MAIN: main, FORM_PAGE: "ndis-changes",
    FORM_HEADING: "Not sure what these changes mean for you?",
    FORM_TEXT: "Tell us about your business. Ajay will tell you plainly which changes matter for you and what to do first.",
  }).replace('<a href="/blog.html" aria-current="page">Blog</a>', '<a href="/blog.html">Blog</a>')
    .replace('<a href="/ndis-changes.html">NDIS changes</a>', '<a href="/ndis-changes.html" aria-current="page">NDIS changes</a>');
}

function renderItem(item) {
  const tag = item.status === "EXPECTED" ? ` <span class="tag tag-signal">Expected, not final</span>` : "";
  const host = new URL(item.source_url).hostname.replace(/^www\./, "");
  return `      <div class="record-row news-item"><dt>${escape(item.when)}</dt><dd>
        <h3 class="news-headline">${escape(item.headline)}${tag}</h3>
        <a class="news-link" href="${escape(item.source_url)}" target="_blank" rel="noopener">Learn more<span class="visually-hidden"> on ${escape(host)} (opens in a new tab)</span></a>
      </dd></div>`;
}

function escape(text) {
  return text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function fail(message) {
  console.error(`Build stopped: ${message}`);
  process.exit(1);
}

# Deploy log

What went live on vitalscaledigital.com.au, newest first. (The older log is on Ajay's PC:
D:\Claude Code\VitalScale\NDIS News\deploy_log.md.)

## 15 Dec 2026: Get Paid Kit product page

- **What:** new `/get-paid-kit` (Google Sheets kit, A$97 once, one button to Gumroad, Product and FAQ schema,
  ad image and 4 screenshots from Ajay's zip). Added to the sitemap, `llms.txt` and the footer.
- **Why:** Ajay, 15 Dec in chat ("Publish once the three checks and the speed test pass"; keep "GST line";
  90-day wording confirmed by him on the NDIS guide page).
- **Not done:** no link from `/ndis-policy-update` (its extra links are waiting on Ajay's one-button decision).
- **Checked:** build x3, structured-data audit 0 problems, 33 pages at 1366px and 390px, links, Gumroad link
  shows A$97, humaniser pass, screenshots, Lighthouse mobile 99/100/96/100 and desktop 100/100/96/100.
- **Also:** Nurse By Choice case study confirmed live on the site (nothing needed fixing).

## 14 Dec 2026: Google rating badge and Bloom Care review

- **What:** "5.0 on Google (3 reviews)", linked to our Google profile, on the home hero, the policies page
  (under the main button), `/work` and the ad page `/ndis-policy-update`. Samira's Bloom Care Google review,
  word for word, on `/work` and the ad page, with "Read it on Google".
- **Why:** Ajay, 14 Dec in chat (count and wording checked by him on the live profile). Google Ads tag still TODO.
- **Checked:** build x3, structured-data audit 0 problems, 32 pages at 1366px and 390px, links, screenshots.

## 14 Dec 2026: Our work page, Nurse By Choice case study, ad landing page

- **What:** `/work/nurse-by-choice` (Ajay's patch, "a project we worked on"); new `/work` ("Our work": Nurse By
  Choice, Bloom Care, "Facts you can look up"); "Our work" in every NDIS footer; home "Recent work" strip
  links to `/work`; old `/work` redirect removed. New ad page `/ndis-policy-update` ($149, Stripe button,
  noindex, not in menu or sitemap; Meta Lead fires when the button is clicked).
- **Why:** Ajay, 14 Dec in chat ("Publish when your checks pass. No preview needed.").
- **Left out, waiting on Ajay:** "5.0 on Google (N reviews)" badges and the Bloom Care Google review quote
  (exact count, words, date and link not available from the cloud); Google Ads conversion tag (no ID yet, TODO
  in the page).
- **Checked:** build x3, structured-data audit 0 problems, 32 pages at 1366px and 390px with no errors or
  sideways scroll, links, humaniser 83 and 85 (pass), screenshots viewed on computer and phone.

## 9 Dec 2026: WhatsApp line on the two thank-you steps

- **What:** "Questions? Reply to that email or WhatsApp 0406 970 615." after the checklist sign-up, and
  "Questions? WhatsApp 0406 970 615" under the Auditor Test results. Inbox row 344.
- **Why:** Ajay, 9 Dec in chat (confirmed the number and "WhatsApp, yes").
- **Checked:** build x3, structured-data audit, Auditor Test run to the results screen at both widths.

## 9 Dec 2026: no GST wording, Gap Check $94 to 16 Jan, pay button, trust line, shorter menu

- **Why:** Ajay, 9 Dec in chat ("Publish: yes", trust line yes, menu yes); Agent inbox rows 403, 412, 415.
- **GST:** every "inc GST" and GST mention removed from the NDIS pages, `llms.txt` and the schema
  (VitalScale isn't registered for GST). The FAQ "Do your prices include GST?" now reads "Is the price
  I see the price I pay?". The blog post about starting an NDIS business still explains GST for
  providers; that is NDIS information, not our pricing.
- **Gap Check:** $94 until 16 January 2027, then $166 from 17 January, on `/policy-check`, the checklist
  page and the Auditor Test results (`data-until="2027-01-16"`). The "first week of January" delivery
  line is gone. New "Pay for your Gap Check ($94)" button on `/policy-check` opens the Stripe payment
  link from inbox row 412; it hides itself after 16 January.
- **Trust line:** "Checked by a Melbourne Registered Nurse" under the main heading on the home page and
  `/policy-check`.
- **Menu:** "Websites" and "More enquiries" are out of the top menu until about 8 Jan 2027 (30-day
  pause). Pages and footer links unchanged.
- **Not done:** WhatsApp line on the thank-you steps (Ajay held it back).
- **Checked before publishing:** build x3, structured-data audit 0 problems, 29 pages at 1366px and
  390px, screenshots looked at. Humaniser not run on the short new lines; Ajay saw and approved them.
- **Not checked:** the live site and the Stripe page (the cloud computer can't open them).

## 9 Dec 2026: Wednesday SEO pick-up (speed, old addresses, titles)

- **Speed (inbox row 305):** the DM Sans font is now served from the site (`site/fonts/dm-sans.woff2`,
  preloaded, cached for a year) instead of Google Fonts, on all 26 pages and the blog template. The
  header logo has a fixed shape in the CSS. Layout shift measured 0 on 8 pages at both widths.
- **Old addresses (rows 349 and 305):** 301s for `/policy-checklist-pdf`, `/policy-checklist` and
  `/checklist` to `/ndis-policy-checklist` (a `?src=` is kept); `/case-studies` to `/work/bloom-care`;
  `/how-to-find-clients-for-ndis-what-actually-works` now goes to `/blog/how-to-get-ndis-clients`.
- **Titles (rows 303 and 304):** `/auditor-test` title and description as the SEO Manager wrote them;
  `/ndis-changes` title is "NDIS Changes for Providers: <month year>", taken from the last-checked date.
  The link under NDIS-change blog posts reads "See the latest NDIS changes for providers".
- **Not done:** the "How to prepare for an NDIS audit" section (official pages can't be opened from the
  cloud), the new checklist link sentence and the WhatsApp thank-you line (new wording, waiting for
  Ajay), home page image sizes.
- **Checked before publishing:** build x3, structured-data audit 0 problems, 29 pages at 1366px and
  390px, redirects tested, screenshots looked at.
- **Not checked:** the live site (the cloud computer can't open it).

## 7 Dec 2026: Meta Pixel

- **What:** Meta Pixel 1431855922179438 in `site/site.js`: PageView on every NDIS page, Lead after
  the Auditor Test results are sent and after the checklist sign-up. Automatic form and button
  detection is off and no personal details are passed. Not loaded when the browser sends "do not
  track" or Global Privacy Control. The EV pages don't load `site.js`, so they have no pixel.
- **Privacy policy:** the "no advertising or tracking cookies" sentence is replaced by a paragraph
  about the Meta Pixel and its cookie; date 7 December 2026.
- **Why:** Ajay, 7 Dec in chat (pixel ID and "Yes publish"); Agent inbox rows 268 and 332.
- **Checked before publishing:** build x3, structured-data audit, 29 pages at 1366px and 390px, 25
  internal links, a browser test of the events (pages, checklist sign-up, full Auditor Test, EV page,
  privacy signal on). The privacy paragraph scored 44 on the humaniser; Ajay read it and approved.
- **Not checked:** the live site and Meta Events Manager (not reachable from the cloud computer).

## 7 Dec 2026: one path (two free steps), Christmas Gap Check, Punjabi WhatsApp line

- **What:** the free week, free demo, Google visibility check and Start pages are out of every menu,
  button, footer, blog box, `llms.txt` and the sitemap (free week and Start only). `/free-week` and
  `/start` 301 to `/auditor-test`; no page was deleted. The header button is "Free Auditor Test".
  The "free week" and "free demo" start boxes are gone from the social, websites and Bloom Care
  pages. The free-week Offer is out of the schema.
- **Christmas offer:** "$94 inc GST when you book by 24 December 2026" note on `/policy-check`, and a
  short note on `/ndis-policy-checklist` and the Auditor Test results. The notes carry
  `data-until="2026-12-24"` and hide themselves after that day (Melbourne time). Take the markup out
  after 25 Dec.
- **Punjabi line** linked to wa.me/61406970615 on `/auditor-test`, `/ndis-policy-checklist` and
  `/policy-check`.
- **Blog posts:** the closing link in "how to get NDIS clients" and "how to start an NDIS business"
  now points to the Auditor Test (Ajay approved the words in chat).
- **Why:** Ajay, 7 Dec in chat (answers 1 to 4 and "Yes, publish"); Agent inbox rows 276, 328, 329,
  332, 333.
- **Checked before publishing:** build x3, structured-data audit, 29 pages at 1366px and 390px, 25
  internal links, the redirects, the offer note on 7 Dec and on 25 Dec (hidden), screenshots.
  Humaniser 61 on the new sentences (too short to judge); Ajay read them.
- **Not checked:** the live site (the cloud computer can't open it).

## 7 Dec 2026: 90-day claiming rule shown as "in force"

- **What:** the 90-day section and its 5 questions on `/ndis-changes`, and one line on
  `/ndis-policy-checklist`, now say the rule has applied since 1 December 2026 (they said "from 1
  December" and "lodge older claims before then"). The last question is now "What should I do now?"
  and uses the "what to do" words from this week's news item. No new facts.
- **Why:** Ajay, 7 Dec in chat: "Update the 90-day lines to now in force. No need to show me first."
- **Checked before publishing:** build x3, structured-data audit, 29 pages at 1366px and 390px, 27
  internal links, screenshots. Humaniser: 62.7 on the changed lines (short text; the old live wording
  scored 57.3).
- **Not checked:** the live site (the cloud computer can't open it).

## 7 Dec 2026: forms keep the `?src=` tag from the link

- **What:** a link like `/auditor-test?src=yt-2` or `/ndis-policy-checklist?src=fb` now carries its
  tag with the sign-up, on every form, even if the visitor opens another page first. It shows in the
  enquiry email ("Lead source: ... | src: yt-2") and goes to the Activepieces webhook twice: inside
  `source` and as its own `src` field. Nothing visible on the pages changed. No cookie.
- **Why:** Agent inbox rows 276 (5) and 282.
- **Checked before publishing:** `node --check`; a Worker test with pretend entries (tag, no tag,
  junk tag, Auditor Test); the forms on a local copy; build x3, structured-data audit, all pages at
  1366px and 390px, all internal links.
- **Not checked:** the live site and the Leads sheet (the cloud computer can't open them). If the
  sheet needs a `src` column, the Activepieces flow must map the new `src` field.

## 2 Dec 2026: page title on /ndis-website-design

- **What:** the page title (the blue line in Google) changed from "NDIS Website Design for Providers |
  VitalScale Digital" to "NDIS Website Design | Web Design for NDIS Providers | VitalScale", so it
  also matches the "ndis web design" searches. Nothing visible on the page changed.
- **Why:** Search Console, 1 to 28 Nov: 4,110 impressions and 1 click on this page (Agent inbox row
  212).
- **Checked before publishing:** build x3, structured-data audit, all pages and links, the page at
  1366px and 390px.
- **Not checked:** the live site (the cloud computer can't open it).

## 30 Nov 2026: lead source tracking on every form

- **What:** every form now sends, with the enquiry: campaign tags from the link (`utm_source`,
  `utm_medium`, `utm_campaign`), the site the visitor came from and the first page they opened (kept
  for the visit in sessionStorage, no cookie), plus one optional question, "How did you find us?".
  The Worker cleans them and adds "How they found us" and "Lead source" to the Web3Forms email and a
  `source` field to the Activepieces webhook.
- **Privacy policy:** one sentence added about recording how people found us; date 30 November 2026.
- **Also:** new meta description on `/ndis-policy-checklist`.
- **Checked before publishing:** build x3, structured-data audit, 29 pages at 1366px and 390px,
  27 internal links, the field on every form in a browser, pretend entries through the Worker (full,
  empty and junk values). The two new sentences scored 60.5 on the humaniser (too short to pass);
  Ajay saw the preview and said "yes, publish".
- **To do elsewhere:** map `source` to the Leads sheet in the Activepieces flow (Ajay agent); use
  UTM links on posts (Marketing Manager).

## 30 Nov 2026: permanent redirects for addresses ending in a slash

- **Why:** Search Console emailed "Redirect error" and "Alternative page with proper canonical tag"
  (30 Nov). Tested every kind of old address locally: no loops and no chains, but addresses ending in a
  slash (`/pricing/`, `/blog/`) answered with a temporary 307. Google can report those.
- **What:** `wrangler.jsonc` now sends `/*/` through the Worker, and the Worker turns that 307 into a
  permanent 301, the same as it already did for `.html` addresses. One hop to the clean address.
- **Also:** `/ndis-policy-checklist` links to `/auditor-test` (same wording as the homepage link).
- **Not fixed here:** `www.vitalscaledigital.com.au` serves the same pages as the address without
  `www` (both are custom domains). The canonical tags point to the right one, which is what
  "Alternative page with proper canonical tag" means, so nothing is broken. A redirect from `www` to
  the plain address needs a Cloudflare Redirect Rule (dashboard, Ajay's login).
- **Checked before publishing:** build x3, structured-data audit, all 29 pages at 1366px and 390px,
  27 internal links, 20 old addresses tested.
- **Not checked:** Search Console itself and the live site (not reachable from the cloud computer).

## 26 Nov 2026: realistic Google card and NDIS news section

- **Homepage card:** the "found on Google" card is redrawn like a real phone search result (search bar,
  small map, listing with rating, hours, Call / Directions / Website buttons). The rating is invented,
  so the card is marked "Example only".
- **NDIS news section on /ndis-changes:** "Earlier NDIS changes in 2026" keeps the items that dropped
  off the weekly list, word for word from the researcher's earlier files, each with its official link
  and "last checked" date. Each change has its own link (`/ndis-changes#its-headline`) and there is a
  row of quick links at the top.
- **Keeps itself up to date:** `scripts/news-archive.mjs` runs in the Monday news routine (CLAUDE.md
  step 5) and writes `src/data/ndis-news-archive.json`. Headlines in its `hidden` list never show.
- **Checked before publishing:** build x3, structured-data audit, every internal link, every page at
  1366px and 390px. The 4-sentence intro to the news section scored 61.6 on the humaniser (pass mark
  75); Ajay read and approved the wording. Ajay: "yes, publish".
- **Not checked:** the live site (not reachable from the cloud computer).

## 25 Nov 2026: "No promised outcomes" label removed

- **What:** the "No promised outcomes" item is gone from the trust strip (home, checks, pricing, start)
  and from the "Why VitalScale" lists (free demo, free week, policy check, visibility check). Ajay asked,
  "remove and publish". The rule itself hasn't changed: the site still never promises outcomes, and the
  FAQ "Do you promise NDIS registration or audit results?" stays.
- **Checked before publishing:** build x3, structured-data audit, links, 20 pages at 1366px and 390px.

## 25 Nov 2026: navy and yellow rebrand

- **What:** Ajay's rebrand (option B). Navy #0F2A44 and yellow #F5B700 on every page, light top
  sections, new wordmark logo with a small "v" and a capital yellow "S", new homepage top (the line
  "Two things that help an NDIS business grow...", main button "Free Google visibility check", two
  cards with the star rating kept). Applied from `2026-11-25 navy-yellow-rebrand.patch` with `git am`,
  then changed in chat with Ajay.
- **Premium layer:** gradient glow behind the homepage cards (`glow-hero.svg`), border trail on the
  Google card, counting "from" prices, staggered fade-ins, spotlight on card hover. All off for
  reduced motion. No library added.
- **Icons:** new browser-tab and home-screen icon ("vS" with a dot above the v and a line under each
  letter) and a new `og-image.png`. The 12 page-specific sharing pictures in `site/og/` are still in
  the old style.
- **Changed from the patch:** the homepage card label "Audit ready" became "Policy check" (site rule).
- **EV pages:** take the new colours and logo, and stay separate from the NDIS pages.
- **Not changed:** prices, offers, free-week mentions.
- **Checked before publishing:** build x3, structured-data audit, 54 internal links, 20 pages at
  1366px and 390px, each effect tested, reduced motion tested. Ajay approved the preview ("yes, publish").
- **Not checked:** the live site and Lighthouse speed (not reachable from the cloud computer).

## 24 Nov 2026: privacy policy tidy-up

- **What:** in "Who can see it", the sentence now ends "We never sell your details." and the repeated
  "We never sell or rent your information." is removed, so it no longer clashes with "We don't share
  your details with anyone else unless the law requires it." (Ajay, 24 Nov.) Date stays 24 November 2026.
- **Checked before publishing:** build x3, structured-data audit, links, privacy page at 1366px and 390px.

## 24 Nov 2026: privacy policy wording

- **What:** in "Who can see it", "Ajay is the only person who reads your enquiry." became "Your enquiry
  is seen only by Ajay and the tools he uses to manage and reply to enquiries. We never sell or share
  your details." (Ajay's wording, approved 24 Nov.) Date stays 24 November 2026.
- **Checked before publishing:** build x3, structured-data audit, links, privacy page at 1366px and
  390px. Ajay had already done both live form tests for the leads webhook.

## 24 Nov 2026: leads webhook

- **What:** `sendToLeads()` in `src/worker.js`. After a website enquiry, start-offer sign-up or Auditor
  Test result has gone to Web3Forms, the lead is also sent in the background to the Activepieces lead
  automation. Applied from Ajay's patch `2026-11-24 leads-webhook.patch` with `git am`.
- **Switch:** only runs when the Cloudflare secret `LEADS_WEBHOOK_URL` is set. Not set at deploy time,
  so the code does nothing until Ajay adds it.
- **Sent:** name, email, business, enquiry text, page, marketing consent, time. Auditor Test also sends
  score, band, audit timing, provider type, help wanted and worry.
- **Privacy policy:** one line added ("We also use automation tools to record your enquiry and help us
  follow up."), date updated to 24 November 2026.
- **Checked before publishing:** `node --check src/worker.js`; a test with pretend entries showed no
  webhook call without the secret, the right data with it, and the form still succeeding when the
  webhook is down; build x3, structured-data audit, links, privacy page at 1366px and 390px.
- **Not checked:** the live site (the cloud computer can't open it). Ajay to send one test enquiry.
- 2026-12-14: Nurse By Choice case study live at /work/nurse-by-choice (policies, website, print, SEO; real Search Console screenshot 8-11 Dec). Linked from home and policies pages, added to sitemap. Ajay asked to publish now for paid ads.

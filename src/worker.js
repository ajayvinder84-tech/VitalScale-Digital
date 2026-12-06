// Serves the static site in ./site and handles the enquiry forms at /api/enquiry.
// Enquiries are forwarded to Web3Forms with the WEB3FORMS_ACCESS_KEY Worker secret.
// When someone asks for the free policy checklist, Brevo also emails them the link to it, but only
// once the BREVO_API_KEY secret and the CHECKLIST_FROM_EMAIL variable are both set in Cloudflare.
// The start-offer forms (free week of posts, free website demo, Gap Check) send extra details, and
// the two free offers can include a logo. Web3Forms can't take files on our plan, so Brevo emails the
// logo to Ajay (at the CHECKLIST_FROM_EMAIL address, the one people reply to) as an attachment.

// The Auditor Test's wording and scoring (shared with the page, so the email matches the screen).
import "../site/auditor-test-data.js";

const AUDITOR_TEST = globalThis.AUDITOR_TEST;
const AUDITOR_PAGE = "auditor-test";
// Longest allowed for each Auditor Test field (the test has its own limits, separate from the enquiry form's).
const AUDITOR_LIMITS = { name: 100, email: 255, business: 150, phone: 30, worry: 600, other: 600, from: 60 };

const FIELD_LIMITS = { name: 100, email: 255, business: 150, message: 600 };
// For each start-offer form: the name used in the email, and its extra fields as
// [label in the email, longest allowed, required, name in error messages].
const BUSINESS_FIELDS = {
  services: ["Services they offer", 300, true, "services"],
  area: ["Area they cover", 150, true, "area"],
  referrals: ["How people refer to or contact them", 300, true, "how people contact you"],
  social: ["Instagram or Facebook", 300, false, "Instagram or Facebook"],
  colours: ["Brand colours", 150, false, "brand colours"],
};
const START_FORMS = {
  "free-week": { offer: "Free week of posts", fields: BUSINESS_FIELDS, logo: true },
  "free-demo": { offer: "Free website demo", fields: { ...BUSINESS_FIELDS, website: ["Current website", 300, false, "website"] }, logo: true },
  "free-google-visibility-check": { offer: "Free Google Visibility Check", fields: { website: ["Website", 300, true, "website"], area: ["Main suburb", 150, true, "main suburb"], services: BUSINESS_FIELDS.services }, logo: false },
  "policy-check": { offer: "Policy vs Practice Gap Check", fields: { policies: ["Policies they'll send", 2, true, "number of policies"] }, logo: false },
};
const LOGO_MAX_BYTES = 3 * 1024 * 1024;
const LOGO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "application/pdf": "pdf" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_FILL_MS = 3000;
const CHECKLIST_PAGE = "policy-checklist-pdf";
const CHECKLIST_PDF = "https://vitalscaledigital.com.au/downloads/ndis-policy-checklist.pdf";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/enquiry") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      }
      return handleEnquiry(request, env, ctx);
    }
    const response = await env.ASSETS.fetch(request);
    // Old .html addresses (/pricing.html) and addresses with a slash on the end (/pricing/) get a
    // temporary 307 redirect to the clean page from Cloudflare. Make it permanent (301) so Google
    // moves the old address's ranking to the new one and stops reporting a redirect problem.
    if (response.status === 307 && (url.pathname.endsWith(".html") || url.pathname.endsWith("/"))) {
      return new Response(null, { status: 301, headers: { Location: response.headers.get("Location") } });
    }
    return response;
  },
};

async function handleEnquiry(request, env, ctx) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ success: false, error: "Invalid form submission." }, 400);
  }

  // Bot checks. People never see the botcheck field, so only bots fill it in. And site.js
  // records how long the form was open: nobody fills it in under 3 seconds. Bots are told
  // it worked, so they don't retry. Spam bots that post the form without running site.js
  // send no time at all, so those are turned away too.
  if (form.get("botcheck")) return json({ success: true });
  const elapsed = Number(form.get("elapsed"));
  if (!form.get("elapsed") || !Number.isFinite(elapsed)) {
    return json({ success: false, error: "Please turn on JavaScript to send this form." }, 400);
  }
  if (elapsed < MIN_FILL_MS) return json({ success: true });

  const page = String(form.get("page") ?? "").trim().slice(0, 30) || "unknown";
  if (page === AUDITOR_PAGE) return handleAuditorTest(form, env, ctx);
  const start = START_FORMS[page];
  const data = {};
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = String(form.get(field) ?? "").trim();
    // On the start-offer forms the message box is optional.
    if ((!value && !(start && field === "message")) || value.length > limit) {
      return json({ success: false, error: `Please check the ${field} field.` }, 400);
    }
    data[field] = value;
  }
  if (!EMAIL_PATTERN.test(data.email)) {
    return json({ success: false, error: "Please enter a valid email address." }, 400);
  }
  const extra = {};
  for (const [field, [label, limit, required, friendly]] of Object.entries(start?.fields ?? {})) {
    const value = String(form.get(field) ?? "").trim();
    if ((required && !value) || value.length > limit) {
      return json({ success: false, error: `Please check the ${friendly} field.` }, 400);
    }
    if (value) extra[label] = value;
  }
  if (page === "policy-check" && !/^[1-5]$/.test(extra["Policies they'll send"])) {
    return json({ success: false, error: "Please choose how many policies you'll send (1 to 5)." }, 400);
  }
  const logo = start?.logo ? form.get("logo") : null;
  const hasLogo = logo && typeof logo === "object" && logo.size > 0;
  if (hasLogo && (logo.size > LOGO_MAX_BYTES || !LOGO_TYPES[logo.type])) {
    return json({ success: false, error: "Please choose a PNG, JPG or PDF logo under 3 MB, or leave it out." }, 400);
  }
  const source = leadSource(form, page);
  const consent = form.get("marketing_consent") === "yes";
  const consentText = String(form.get("consent_text") ?? "").trim().slice(0, 400);
  const received = new Date().toLocaleString("en-AU", {
    timeZone: "Australia/Melbourne",
    dateStyle: "full",
    timeStyle: "short",
  });

  if (!env.WEB3FORMS_ACCESS_KEY) {
    console.error("WEB3FORMS_ACCESS_KEY is not set");
    return json({ success: false, error: "The form isn't set up yet. Please email us instead." }, 503);
  }

  // The enquiry goes first, and the logo only after it has been accepted, so a failed enquiry never
  // leaves Ajay with a logo and no sign-up (or a new copy of the logo each time someone retries).
  const canSendLogo = hasLogo && env.BREVO_API_KEY && env.CHECKLIST_FROM_EMAIL;
  let logoNote = "None sent";
  if (canSendLogo) logoNote = `Being emailed to you separately (${logo.name || "logo"}). If it doesn't arrive, please ask them to email it.`;
  else if (hasLogo) logoNote = "Uploaded, but it couldn't be forwarded. Please ask them to email it.";
  const subject = start
    ? `${start.offer} sign-up: ${data.business} (marketing ${consent ? "YES" : "NO"})`
    : `New website enquiry (${page} page): marketing ${consent ? "YES" : "NO"} — VitalScale Digital`;

  let response;
  try {
    response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: env.WEB3FORMS_ACCESS_KEY,
        subject,
        from_name: "VitalScale Digital Website",
        name: data.name,
        email: data.email,
        "Business name": data.business,
        ...(start ? { Offer: start.offer } : {}),
        ...extra,
        ...(start?.logo ? { Logo: logoNote } : {}),
        Enquiry: data.message || "(none)",
        "Marketing consent": consent ? "YES" : "NO",
        "Consent wording": consent ? consentText : "Box not ticked",
        Received: `${received} (Melbourne time)`,
        "Sent from page": page,
        "How they found us": source.found || "(not answered)",
        "Lead source": source.text,
      }),
    });
  } catch (error) {
    console.error("Web3Forms request failed", error);
    return sendFailed();
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) {
    console.error("Web3Forms submission failed", response.status);
    return sendFailed();
  }
  if (start) console.log(`Sign-up: ${start.offer}`);
  sendToLeads(env, ctx, {
    name: data.name,
    email: data.email,
    business: data.business,
    message: start ? `${start.offer}${data.message ? `: ${data.message}` : ""}` : data.message,
    page,
    marketing_consent: consent ? "YES" : "NO",
    received: `${received} (Melbourne time)`,
    source: source.text,
    src: source.src,
  });
  // The logo email goes out in the background once the sign-up has been sent.
  if (canSendLogo) {
    ctx.waitUntil(sendLogo(env, start.offer, data, logo).catch((error) => console.error("Logo email failed", error)));
  }
  // The checklist email goes out in the background, so the page's download never waits for it.
  if (page === CHECKLIST_PAGE && env.BREVO_API_KEY && env.CHECKLIST_FROM_EMAIL) {
    ctx.waitUntil(sendChecklistEmail(env, data).catch((error) => console.error("Checklist email failed", error)));
  }
  return json({ success: true });
}

// The Auditor Test (/auditor-test): one email to Ajay with a ready-to-send results email at the top
// (he presses Reply, copies it and sends), then every answer. The score is worked out here from the
// raw answers, never taken from the page.
async function handleAuditorTest(form, env, ctx) {
  const text = (field) => String(form.get(field) ?? "").trim();
  const data = {};
  for (const [field, limit] of Object.entries(AUDITOR_LIMITS)) {
    const value = text(field);
    const required = ["name", "email", "business", "worry"].includes(field);
    if ((required && !value) || value.length > limit) {
      return json({ success: false, error: `Please check the ${field === "worry" ? "biggest worry" : field} field.` }, 400);
    }
    data[field] = value;
  }
  if (!EMAIL_PATTERN.test(data.email)) return json({ success: false, error: "Please enter a valid email address." }, 400);
  const answers = [];
  for (let q = 1; q <= 12; q++) {
    const value = text(`q${q}`);
    if (!/^[012]$/.test(value)) return json({ success: false, error: "Please answer all 12 questions." }, 400);
    answers.push(Number(value));
  }
  const { ABOUT, AREAS, ANSWERS } = AUDITOR_TEST;
  const about = {};
  for (const field of ["type", "audit", "help"]) {
    about[field] = text(field);
    if (!ABOUT[field].options.includes(about[field])) return json({ success: false, error: "Please answer the questions about you." }, 400);
  }
  const from = data.from.replace(/[^\w-]/g, "");
  const followUp = form.get("follow_up") === "yes";
  const source = leadSource(form, AUDITOR_PAGE);
  const result = AUDITOR_TEST.score(answers);
  const priority = about.audit === "Within 3 months" && result.pct < 80;

  if (!env.WEB3FORMS_ACCESS_KEY) {
    console.error("WEB3FORMS_ACCESS_KEY is not set");
    return json({ success: false, error: "The form isn't set up yet. Please email us instead." }, 503);
  }
  const label = (value) => ANSWERS.find(([points]) => Number(points) === value)[1];
  const plain = (html) => html.replace(/<[^>]+>/g, "");
  const answerLines = AREAS.map((area, a) => [`${area.name}: ${result.areas[a]} out of 6`,
    ...area.questions.map(([title], i) => `  ${a * 3 + i + 1}. ${plain(title)} ${label(answers[a * 3 + i])}`)].join("\n")).join("\n\n");
  const received = new Date().toLocaleString("en-AU", { timeZone: "Australia/Melbourne", dateStyle: "full", timeStyle: "short" });

  let response;
  try {
    response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: env.WEB3FORMS_ACCESS_KEY,
        subject: `${priority ? "PRIORITY " : ""}Auditor Test: ${result.pct}% · ${data.business}`,
        from_name: "VitalScale Digital Website",
        replyto: data.email,
        "READY TO SEND (press Reply, copy this in, send)": `Subject: Your Auditor Test result: ${result.pct}%\n\n${auditorResultsEmail(data.name, about.type, result)}`,
        name: data.name,
        email: data.email,
        "Business name": data.business,
        Phone: data.phone || "(none)",
        Score: `${result.pct}% (${result.band.name}), ${result.total} out of 24`,
        "Every answer": answerLines,
        [ABOUT.type.label]: about.type,
        [ABOUT.audit.label]: about.audit,
        [ABOUT.worry.label]: data.worry,
        [ABOUT.help.label]: about.help,
        [ABOUT.other.label]: data.other || "(none)",
        "Send the 2 follow-up emails": followUp ? "YES" : "NO",
        "Came from (?from=)": from || "(none)",
        "How they found us": source.found || "(not answered)",
        "Lead source": source.text,
        Received: `${received} (Melbourne time)`,
        "Sent from page": AUDITOR_PAGE,
      }),
    });
  } catch (error) {
    console.error("Web3Forms request failed", error);
    return sendFailed();
  }
  const sent = await response.json().catch(() => null);
  if (!response.ok || sent?.success !== true) {
    console.error("Web3Forms submission failed", response.status);
    return sendFailed();
  }
  console.log(`Auditor Test completed: ${result.pct}%${priority ? " (priority)" : ""}`);
  sendToLeads(env, ctx, {
    name: data.name,
    email: data.email,
    business: data.business,
    message: `${priority ? "PRIORITY. " : ""}Auditor Test ${result.pct}% (${result.band.name}). Next audit: ${about.audit}. Type: ${about.type}. Wants: ${about.help}. Worry: ${data.worry}`.slice(0, 600),
    page: AUDITOR_PAGE,
    marketing_consent: followUp ? "YES" : "NO",
    received: `${received} (Melbourne time)`,
    source: source.text,
    src: source.src,
  });
  return json({ success: true });
}

// "Email 1" (Ajay approved the wording on 20 Nov 2026), filled in for this person.
function auditorResultsEmail(name, type, result) {
  const { AREAS, FULL_MARKS, NOT_REGISTERED, NOT_REGISTERED_TYPES } = AUDITOR_TEST;
  const weak = result.weakest.map((a) => AREAS[a]);
  let weakest;
  if (!weak.length) weakest = FULL_MARKS;
  else if (weak.length === 1) weakest = `Your weakest area is ${weak[0].name}. ${weak[0].message}`;
  else {
    const names = weak.map((area) => area.name);
    weakest = [`Your weakest areas are ${names.slice(0, -1).join(", ")} and ${names.at(-1)}.`,
      ...weak.map((area) => `${area.name}: ${area.message}`)].join("\n\n");
  }
  return [
    `Hi ${name.split(/\s+/)[0]},`,
    "Thanks for taking the Auditor Test. Here's your result.",
    [`Overall: ${result.pct}% (${result.band.name})`, ...AREAS.map((area, a) => `${area.name}: ${result.areas[a]} out of 6`)].join("\n"),
    weakest,
    ...(NOT_REGISTERED_TYPES.includes(type) ? [NOT_REGISTERED] : []),
    "If you'd like a second pair of eyes on it, the next step is our $166 Policy vs Practice Gap Check. I read up to 5 of your policies, compare them with how your team actually works, and send you a written report with the top gaps and a plain-English fix for each. Then we go through it together on a 30-minute call. If you go ahead with our Policy + Evidence System within 30 days, the full $166 comes off.",
    "You can book it here: https://vitalscaledigital.com.au/policy-check",
    "Or just reply with a question. I read every reply myself.",
    "Ajay Singh\nVitalScale Digital\nvitalscaledigital.com.au",
    "The Auditor Test is a self-check, not an audit or legal advice.\nDon't want emails from us? Reply \"stop\" and we'll take you off our list.",
  ].join("\n\n");
}

// The email is sent as plain text, like a personal reply: Brevo can't add its tracking picture to a
// plain-text email, and it leaves the link to the PDF as it is. If Brevo ever refuses an email
// without an HTML version, it's sent again with one.
async function sendChecklistEmail(env, { name, email }) {
  const first = name.split(/\s+/)[0];
  const lines = [
    `Hi ${first},`,
    "Thanks for asking for the NDIS policy checklist. Here's your copy:",
    CHECKLIST_PDF,
    "It covers every policy an NDIS provider needs, what an auditor wants to see for each one, and the official source. When the rules change, we'll email you the updated version.",
    "If you'd like a second opinion on one of your policies, just reply to this email.",
    "Ajay Singh\nVitalScale Digital",
    "Don't want checklist updates? Reply with \"unsubscribe\" and we'll take you off the list.",
  ];
  const message = {
    sender: { name: "Ajay at VitalScale Digital", email: env.CHECKLIST_FROM_EMAIL },
    replyTo: { name: "Ajay Singh", email: env.CHECKLIST_FROM_EMAIL },
    to: [{ email, name }],
    subject: "Your NDIS policy checklist",
    textContent: lines.join("\n\n"),
    tags: ["policy-checklist"],
  };
  let response = await sendWithBrevo(env, message);
  let kind = "plain text";
  if (response.status === 400) {
    console.log("Brevo wouldn't send plain text only, so sending with an HTML version", await response.text().catch(() => ""));
    const html = lines.map((line) => line === CHECKLIST_PDF
      ? `<p><a href="${CHECKLIST_PDF}">Download the NDIS policy checklist (PDF)</a></p>`
      : `<p>${escapeHtml(line).replace(/\n/g, "<br>")}</p>`).join("");
    response = await sendWithBrevo(env, { ...message, htmlContent: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#1F2B28">${html}</div>` });
    kind = "HTML";
  }
  if (!response.ok) {
    console.error("Brevo didn't send the checklist email", response.status, await response.text().catch(() => ""));
    return;
  }
  const sent = await response.json().catch(() => ({}));
  console.log(`Checklist email sent by Brevo (${kind})`, sent.messageId || "");
}

// Emails Ajay the logo someone uploaded with a free-offer sign-up. Replying goes to them.
// Like the checklist email, it's sent as plain text, and again with an HTML version if Brevo refuses that.
async function sendLogo(env, offer, { name, email, business }, logo) {
  const extension = LOGO_TYPES[logo.type];
  const base = (logo.name || "logo").replace(/\.[^.]*$/, "").replace(/[^\w-]+/g, "-").slice(0, 60) || "logo";
  const text = `${name} from ${business} (${email}) uploaded this logo with their ${offer} sign-up.\n\nThe rest of their details are in the website enquiry email.`;
  const message = {
    sender: { name: "VitalScale Digital Website", email: env.CHECKLIST_FROM_EMAIL },
    replyTo: { name, email },
    to: [{ email: env.CHECKLIST_FROM_EMAIL, name: "Ajay Singh" }],
    subject: `Logo for ${offer}: ${business}`,
    textContent: text,
    attachment: [{ name: `${base}.${extension}`, content: toBase64(await logo.arrayBuffer()) }],
    tags: ["start-offer-logo"],
  };
  let response = await sendWithBrevo(env, message);
  if (response.status === 400) {
    console.log("Brevo wouldn't send the logo email as plain text only, so sending with an HTML version", await response.text().catch(() => ""));
    const html = text.split("\n\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("");
    response = await sendWithBrevo(env, { ...message, htmlContent: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#1F2B28">${html}</div>` });
  }
  if (!response.ok) {
    console.error("Brevo didn't send the logo email", response.status, await response.text().catch(() => ""));
    return false;
  }
  return true;
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function sendWithBrevo(env, body) {
  return fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
}

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Every enquiry is also sent to the VitalScale lead automation (Activepieces), which adds it to the
// Leads sheet and alerts the agents. Runs in the background and only when the LEADS_WEBHOOK_URL
// secret is set in Cloudflare, so a problem there never affects the person filling in the form.
function sendToLeads(env, ctx, payload) {
  if (!env.LEADS_WEBHOOK_URL) return;
  ctx.waitUntil(
    fetch(env.LEADS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch((error) => console.error("Leads webhook failed", error)),
  );
}

// How the visitor found us: their own answer to "How did you find us?" (optional), plus what the
// browser passed along (campaign tags in the link, the site they came from, the first page they
// opened). Everything is trimmed and stripped to plain characters before it is used.
const FOUND_US = ["Google search", "Facebook", "Reddit", "LinkedIn", "Referral or word of mouth", "Other"];
function leadSource(form, page) {
  const clean = (field, max) => String(form.get(field) ?? "").replace(/[^\w .:/?&=%+-]/g, "").trim().slice(0, max);
  const found = FOUND_US.includes(String(form.get("found_us") ?? "")) ? String(form.get("found_us")) : "";
  const utm = ["utm_source", "utm_medium", "utm_campaign"].map((field) => clean(field, 60)).filter(Boolean).join(" / ");
  const src = clean("src", 40);
  const referrer = clean("referrer", 120);
  const landing = clean("landing_page", 120);
  const text = [`Website form /${page}`, src && `src: ${src}`, found, referrer && `from ${referrer}`, utm && `utm: ${utm}`, landing && `first page ${landing}`].filter(Boolean).join(" | ");
  return { found, src, utm, referrer, landing, text };
}

function sendFailed() {
  return json({ success: false, error: "We couldn't send your enquiry. Please try again." }, 502);
}

function json(body, status = 200) {
  return Response.json(body, { status });
}

var loadedAt = Date.now();

document.addEventListener("submit", function (e) {
  var form = e.target.closest("form.enquiry");
  if (!form) return;
  e.preventDefault();
  // Bot check: how long the form was open, measured on the visitor's own clock.
  if (form.elements.elapsed) form.elements.elapsed.value = String(Date.now() - loadedAt);
  var status = form.querySelector(".form-status");
  var btn = form.querySelector("button[type=submit]");
  // A logo has to be a PNG, JPG or PDF under 3 MB (the same limit the server checks).
  var logo = form.elements.logo && form.elements.logo.files && form.elements.logo.files[0];
  if (logo && (logo.size > 3 * 1024 * 1024 || !/^(image\/png|image\/jpeg|application\/pdf)$/.test(logo.type))) {
    status.textContent = "Please choose a PNG, JPG or PDF logo under 3 MB, or leave it out.";
    form.elements.logo.focus();
    return;
  }
  btn.disabled = true; status.textContent = "Sending…";
  fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
    .then(function (r) {
      if (!r.ok) {
        // A 400 explains what to fix (for example the logo); anything else is a sending problem.
        return r.json().catch(function () { return {}; }).then(function (body) {
          var problem = new Error("not sent");
          problem.userMessage = r.status === 400 && body.error ? body.error : "";
          throw problem;
        });
      }
      // The start-offer forms go to their own thank-you page, which says what happens next.
      var thanks = form.getAttribute("data-thanks");
      if (thanks) { window.location.assign(thanks); return; }
      form.reset(); status.textContent = form.getAttribute("data-success") || "Thanks, your enquiry has been sent. Ajay will reply to you personally.";
      form.dispatchEvent(new CustomEvent("enquiry:sent", { bubbles: true }));
    })
    .catch(function (err) { status.textContent = (err && err.userMessage) || "Sorry, that didn't send. Please try again in a moment."; })
    .finally(function () { btn.disabled = false; });
});

// Phone menu: the three-line button opens and closes the links. Choosing a link,
// or pressing Escape, closes it again.
var header = document.querySelector(".site-header");
var navToggle = header && header.querySelector(".nav-toggle");
if (navToggle) {
  var setMenu = function (open) {
    header.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  };
  navToggle.addEventListener("click", function () { setMenu(!header.classList.contains("nav-open")); });
  header.querySelector(".nav").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
}

// Soft fade-up as sections come into view. Skipped when the visitor has turned motion off,
// and everything stays visible if the browser has no IntersectionObserver.
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  var revealItems = document.querySelectorAll("main section:not(.hero) :is(.section-head, .service, .facts li, .split > *, .cta, .other-card, .work-card, .price-card, .price-row, .change, .faq details)");
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add("in"); revealObserver.unobserve(entry.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  revealItems.forEach(function (el) {
    // Things already on screen when the page opens are shown straight away
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add("reveal");
    // Cards in the same row arrive one after another, not all at once
    var place = Array.prototype.indexOf.call(el.parentNode.children, el);
    if (place > 0 && place < 6) el.style.transitionDelay = (place * 80) + "ms";
    revealObserver.observe(el);
  });
}

// Premium touches (25 Nov 2026). Both are skipped when the visitor has turned motion off.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // Counting numbers: each "from" price counts up to its real value once, as it comes into view.
  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        var el = entry.target, end = Number(el.getAttribute("data-count")), started = null;
        function step(now) {
          if (started === null) started = now;
          var t = Math.min((now - started) / 900, 1), eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(end * (0.6 + 0.4 * eased)).toLocaleString("en-AU");
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    document.querySelectorAll(".service-price, .price-tag").forEach(function (price) {
      var node = price.firstChild;
      if (!node || node.nodeType !== 3) return;
      var match = node.nodeValue.match(/^(.*\$)([\d,]{3,})(.*)$/);
      if (!match) return;
      var span = document.createElement("span");
      span.className = "count";
      span.setAttribute("data-count", match[2].replace(/,/g, ""));
      span.textContent = match[2];
      price.insertBefore(document.createTextNode(match[1]), node);
      price.insertBefore(span, node);
      node.nodeValue = match[3];
      if (price.getBoundingClientRect().top >= window.innerHeight) countObserver.observe(span);
    });
  }
  // Spotlight: tell each card where the pointer is, so the CSS can light that spot.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll("#services .service, .facts li, .other-card, .work-card, .price-card, .change").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var box = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - box.left) + "px");
        card.style.setProperty("--my", (e.clientY - box.top) + "px");
        card.classList.add("spot");
      });
      card.addEventListener("pointerleave", function () { card.classList.remove("spot"); });
    });
  }
}

// How people find us (30 Nov 2026). Nothing here is a cookie and nothing leaves the browser until a
// form is sent. We keep, for this visit only: campaign tags from the link (src, utm_source and friends),
// the site the visitor came from, and the first page they opened. Each form also gets one optional
// question, "How did you find us?". All of it travels with the form so Ajay can see what works.
(function () {
  var KEY = "vs-source", source = null;
  try { source = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  if (!source) {
    var query = new URLSearchParams(window.location.search), ref = "";
    try { if (document.referrer && new URL(document.referrer).host !== window.location.host) ref = new URL(document.referrer).host; } catch (e) {}
    source = {
      src: query.get("src") || "", utm_source: query.get("utm_source") || "", utm_medium: query.get("utm_medium") || "", utm_campaign: query.get("utm_campaign") || "",
      referrer: ref, landing_page: window.location.pathname
    };
    try { sessionStorage.setItem(KEY, JSON.stringify(source)); } catch (e) {}
  }
  var OPTIONS = ["Google search", "Facebook", "Reddit", "LinkedIn", "Referral or word of mouth", "Other"];
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll('form[action="/api/enquiry"]').forEach(function (form, n) {
      Object.keys(source).forEach(function (name) {
        var input = document.createElement("input");
        input.type = "hidden"; input.name = name; input.value = String(source[name]).slice(0, 120);
        form.appendChild(input);
      });
      var button = form.querySelector("button[type=submit]");
      if (!button || form.elements.found_us) return;
      var id = "found-us-" + n, auditor = form.id === "at-form";
      var field = document.createElement("div");
      field.className = auditor ? "at-q at-field" : "field";
      field.innerHTML = '<label for="' + id + '">How did you find us? <span class="' + (auditor ? "at-optional" : "optional") + '">(optional)</span></label>' +
        '<select id="' + id + '" name="found_us"><option value="">Choose one</option>' +
        OPTIONS.map(function (o) { return "<option>" + o + "</option>"; }).join("") + "</select>";
      // In the Auditor Test it sits with the contact details; elsewhere, just above the consent tick.
      var before = auditor ? form.querySelector(".at-check") : (form.querySelector(".consent") || button);
      before.parentNode.insertBefore(field, before);
    });
  });
})();

// Dated offers: an element with data-until="YYYY-MM-DD" is shown until the end of that day in
// Melbourne and stays hidden after it.
(function () {
  var today;
  try { today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne" }).format(new Date()); } catch (e) { return; }
  document.querySelectorAll("[data-until]").forEach(function (el) {
    if (today <= el.getAttribute("data-until")) el.hidden = false;
  });
})();

// Meta Pixel (Ajay, 7 Dec 2026): counts page views and free-step sign-ups that come from our ads.
// It sends no names, emails or form answers: automatic form and button detection is switched off,
// and we never pass personal details to it. It isn't loaded when the browser asks not to be tracked.
// The EV pages don't load this file, so they have no pixel.
(function () {
  var ID = "1431855922179438";
  window.vsLead = function () {};
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  fbq("set", "autoConfig", false, ID);
  fbq("init", ID);
  fbq("track", "PageView");
  window.vsLead = function () { fbq("track", "Lead"); };
  // Ad landing page: the pay button counts as a Lead when it is clicked.
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-lead]")) window.vsLead(); });
  // The checklist form says thanks on the same page, so that is its thank-you step.
  document.addEventListener("enquiry:sent", function (e) {
    var page = e.target.elements && e.target.elements.page;
    if (page && page.value === "policy-checklist-pdf") window.vsLead();
  });
})();

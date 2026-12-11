(function () {
  "use strict";

  var cfg = window.THC_CONFIG || {};
  var form = document.getElementById("quote-form");
  if (!form) return;

  /* JS does its own accessible validation; without JS the browser's built-in checks run (the HTML has required attributes). */
  form.noValidate = true;

  var success = document.getElementById("form-success");
  var alertBox = document.getElementById("form-errors");
  var submitBtn = form.querySelector("[data-submit]");
  var submitLabel = submitBtn.querySelector(".btn-label");
  var honeypot = document.getElementById("f-hp");
  var photoWrap = document.getElementById("field-photo");
  var photoInput = document.getElementById("f-photo");
  var provider = cfg.provider === "web3forms" ? "web3forms" : "formspree";
  var maxMB = Number(cfg.maxFileSizeMB) || 5;

  /* Provider-specific honeypot name */
  honeypot.name = provider === "web3forms" ? "botcheck" : "_gotcha";

  /* Optional photo upload (only shown if the plan supports it; see README) */
  if (cfg.enableFileUpload && photoWrap) {
    photoWrap.hidden = false;
    var mb = photoWrap.querySelector("[data-max-mb]");
    if (mb) mb.textContent = String(maxMB);
  }

  /* Optional "new deck or replacement?" question only shows when Decking is chosen */
  var deckWrap = document.getElementById("field-decktype");
  var serviceSel = document.getElementById("f-service");
  function syncDeckType() {
    if (!deckWrap || !serviceSel) return;
    var show = serviceSel.value === "Decking";
    deckWrap.hidden = !show;
    if (!show) document.getElementById("f-decktype").value = "";
  }
  if (serviceSel) serviceSel.addEventListener("change", syncDeckType);
  form.addEventListener("reset", function () { setTimeout(syncDeckType, 0); });
  syncDeckType();

  var fields = {
    name: { el: document.getElementById("f-name"), err: document.getElementById("f-name-err"), label: "Your name" },
    phone: { el: document.getElementById("f-phone"), err: document.getElementById("f-phone-err"), label: "Phone" },
    email: { el: document.getElementById("f-email"), err: document.getElementById("f-email-err"), label: "Email" },
    service: { el: document.getElementById("f-service"), err: document.getElementById("f-service-err"), label: "What do you need?" },
    photo: { el: photoInput, err: document.getElementById("f-photo-err"), label: "Photo" },
    consent: { el: document.getElementById("f-consent"), err: document.getElementById("f-consent-err"), label: "Privacy Policy and Terms" }
  };
  /* Current value of a field: checkboxes give true/false, the photo is checked separately */
  function val(key) {
    var el = fields[key].el;
    if (key === "photo") return "";
    if (el.type === "checkbox") return el.checked;
    return el.value;
  }

  function validators() {
    var v = {};
    v.name = function (x) { return x.trim().length < 2 ? "Please tell us your name." : ""; };
    v.phone = function (x) {
      var digits = x.replace(/\D/g, "");
      if (!x.trim()) return "Please add a phone number so we can reach you.";
      return digits.length < 7 || digits.length > 15 ? "That doesn't look like a phone number. Please check it." : "";
    };
    v.email = function (x) {
      if (!x.trim()) return "Please add your email address.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x.trim()) ? "" : "That email doesn't look right. Please check it.";
    };
    v.service = function (x) { return x ? "" : "Please choose what you need."; };
    v.consent = function (checked) { return checked ? "" : "Please tick the box to agree to our Privacy Policy and Terms & Conditions, so we can reply to your request."; };
    v.photo = function () {
      if (!cfg.enableFileUpload || !photoInput || !photoInput.files || !photoInput.files[0]) return "";
      var f = photoInput.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return "Please choose a JPG, PNG or WebP photo.";
      if (f.size > maxMB * 1024 * 1024) return "That photo is too large. Please choose one under " + maxMB + " MB.";
      return "";
    };
    return v;
  }
  var rules = validators();

  /* Multi-step: progressive enhancement. Without JS every step shows at once and the form still submits. */
  var steps = Array.prototype.slice.call(form.querySelectorAll(".form-step"));
  var progress = form.querySelector("[data-progress]");
  var stepKeys = { 1: ["service"], 2: ["photo"], 3: ["name", "phone", "email", "consent"] };
  var stepStatus = form.querySelector("[data-step-status]");
  var current = 1;
  function showStep(n, focusTitle) {
    current = n;
    steps.forEach(function (st, i) {
      var on = i + 1 === n;
      st.classList.toggle("is-current", on);
    });
    if (progress) {
      Array.prototype.forEach.call(progress.children, function (li, i) {
        li.classList.toggle("is-done", i + 1 < n);
        if (i + 1 === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
    }
    if (focusTitle) {
      var t = steps[n - 1].querySelector(".form-step-title");
      /* Announce the new step for screen readers, then move focus to its heading (legend) */
      if (stepStatus && t) stepStatus.textContent = t.textContent.replace(/\s+/g, " ").trim() + ".";
      if (t) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
    }
  }
  form.classList.add("is-multistep");
  if (progress) progress.hidden = false;
  showStep(1, false);

  function setError(key, msg) {
    var f = fields[key];
    if (!f || !f.el) return;
    if (msg) {
      f.err.textContent = msg; f.err.hidden = false; f.el.setAttribute("aria-invalid", "true");
    } else {
      f.err.textContent = ""; f.err.hidden = true; f.el.removeAttribute("aria-invalid");
    }
  }

  function validateAll() {
    var problems = [];
    Object.keys(fields).forEach(function (key) {
      var f = fields[key];
      if (!f.el) return;
      var msg = rules[key](val(key));
      setError(key, msg);
      if (msg) problems.push({ key: key, msg: msg });
    });
    return problems;
  }

  function validateStep(n) {
    var problems = [];
    (stepKeys[n] || []).forEach(function (key) {
      var f = fields[key];
      if (!f.el) return;
      var msg = rules[key](val(key));
      setError(key, msg);
      if (msg) problems.push({ key: key, msg: msg });
    });
    return problems;
  }
  function stepOf(key) {
    for (var n = 1; n <= 3; n++) if (stepKeys[n].indexOf(key) > -1) return n;
    return 1;
  }
  function goNext() {
    var problems = validateStep(current);
    if (problems.length) { fields[problems[0].key].el.focus(); return false; }
    clearAlert();
    showStep(Math.min(3, current + 1), true);
    return true;
  }
  form.querySelectorAll("[data-next]").forEach(function (b) { b.addEventListener("click", goNext); });
  form.querySelectorAll("[data-back]").forEach(function (b) {
    b.addEventListener("click", function () { clearAlert(); showStep(Math.max(1, current - 1), true); });
  });

  /* Live re-validation once a field has been flagged */
  Object.keys(fields).forEach(function (key) {
    var f = fields[key];
    if (!f.el) return;
    var isCheck = f.el.type === "checkbox";
    var ev = key === "service" || key === "photo" || isCheck ? "change" : "input";
    f.el.addEventListener(ev, function () {
      if (f.el.getAttribute("aria-invalid") === "true") setError(key, rules[key](val(key)));
    });
    f.el.addEventListener("blur", function () {
      if ((!isCheck && f.el.value) || f.el.getAttribute("aria-invalid") === "true") setError(key, rules[key](val(key)));
    });
  });

  function showAlert(html, focus) {
    alertBox.innerHTML = html;
    alertBox.hidden = false;
    if (focus) alertBox.focus();
  }
  /* Links in the error summary move keyboard focus straight to the field */
  alertBox.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    if (!a) return;
    var target = document.getElementById(a.getAttribute("href").slice(1));
    if (target) { e.preventDefault(); target.focus(); }
  });
  function clearAlert() { alertBox.hidden = true; alertBox.innerHTML = ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function endpoint() {
    return provider === "web3forms" ? cfg.web3formsEndpoint : cfg.formspreeEndpoint;
  }
  function isConfigured() {
    var url = endpoint() || "";
    if (/\[|\]/.test(url) || !/^https:\/\//.test(url)) return false;
    if (provider === "web3forms" && (!cfg.web3formsAccessKey || /\[|\]/.test(cfg.web3formsAccessKey))) return false;
    return true;
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    submitBtn.setAttribute("aria-busy", busy ? "true" : "false");
    submitLabel.textContent = busy ? "Sending..." : "Get my free quote";
  }

  function showSuccess() {
    showStep(1, false);
    form.hidden = true;
    success.hidden = false;
    success.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearAlert();

    if (current < 3) { goNext(); return; }

    var problems = validateAll();
    var early = problems.filter(function (p) { return stepOf(p.key) < current; });
    if (early.length) {
      showStep(stepOf(early[0].key), true);
      fields[early[0].key].el.focus();
      return;
    }
    if (problems.length) {
      var list = problems.map(function (p) {
        return '<li><a href="#' + fields[p.key].el.id + '">' + esc(fields[p.key].label) + ": " + esc(p.msg) + "</a></li>";
      }).join("");
      showAlert("Please fix the highlighted fields and try again.<ul>" + list + "</ul>", false);
      fields[problems[0].key].el.focus();
      return;
    }

    /* Honeypot: bots fill it. Pretend success, send nothing. */
    if (honeypot.value) { showSuccess(); return; }

    if (!isConfigured()) {
      showAlert("This form is not connected yet, so nothing has been sent. Please contact us directly on " + esc(cfg.phoneForErrors || "021 479 936") + ".", true);
      return;
    }

    var data = new FormData(form);
    if (provider === "web3forms") {
      data.append("access_key", cfg.web3formsAccessKey);
      data.append("subject", "New quote request: " + fields.service.el.value);
      data.append("from_name", "Top House Construction website");
    } else {
      data.append("_subject", "New quote request: " + fields.service.el.value);
    }
    if (!cfg.enableFileUpload) data.delete("photo");

    setBusy(true);
    fetch(endpoint(), { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          var ok = res.ok && body.success !== false && !body.errors;
          if (!ok) throw new Error("send failed");
        });
      })
      .then(function () { form.reset(); clearAlert(); showSuccess(); })
      .catch(function () {
        showAlert("<strong>Sorry, that didn't send.</strong> Something went wrong and your request didn't go through. Please try again, or call Cole on " + esc(cfg.phoneForErrors || "021 479 936") + " and we'll sort it out.", true);
      })
      .then(function () { setBusy(false); });
  });

  var resetBtn = document.querySelector("[data-form-reset]");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    success.hidden = true; form.hidden = false; form.reset(); clearAlert();
    showStep(1, false);
    fields.service.el.focus();
  });
})();

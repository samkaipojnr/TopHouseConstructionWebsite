(function () {
  "use strict";

  var cfg = window.THC_CONFIG || {};
  var form = document.getElementById("quote-form");
  if (!form) return;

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

  var fields = {
    name: { el: document.getElementById("f-name"), err: document.getElementById("f-name-err"), label: "Name" },
    phone: { el: document.getElementById("f-phone"), err: document.getElementById("f-phone-err"), label: "Phone" },
    email: { el: document.getElementById("f-email"), err: document.getElementById("f-email-err"), label: "Email" },
    service: { el: document.getElementById("f-service"), err: document.getElementById("f-service-err"), label: "Service needed" },
    photo: { el: photoInput, err: document.getElementById("f-photo-err"), label: "Photo" }
  };

  function validators() {
    var v = {};
    v.name = function (x) { return x.trim().length < 2 ? "Please enter your name." : ""; };
    v.phone = function (x) {
      var digits = x.replace(/\D/g, "");
      if (!x.trim()) return "Please enter a phone number we can reach you on.";
      return digits.length < 7 || digits.length > 15 ? "Please enter a valid phone number, for example 021 123 4567." : "";
    };
    v.email = function (x) {
      if (!x.trim()) return "Please enter your email address.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x.trim()) ? "" : "Please enter a valid email address, for example name@example.com.";
    };
    v.service = function (x) { return x ? "" : "Please choose the service you need."; };
    v.photo = function () {
      if (!cfg.enableFileUpload || !photoInput || !photoInput.files || !photoInput.files[0]) return "";
      var f = photoInput.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return "Please choose a JPG, PNG or WebP image.";
      if (f.size > maxMB * 1024 * 1024) return "That photo is too large. Please choose one under " + maxMB + " MB.";
      return "";
    };
    return v;
  }
  var rules = validators();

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
      var value = key === "photo" ? "" : f.el.value;
      var msg = rules[key](value);
      setError(key, msg);
      if (msg) problems.push({ key: key, msg: msg });
    });
    return problems;
  }

  /* Live re-validation once a field has been flagged */
  Object.keys(fields).forEach(function (key) {
    var f = fields[key];
    if (!f.el) return;
    var ev = key === "service" || key === "photo" ? "change" : "input";
    f.el.addEventListener(ev, function () {
      if (f.el.getAttribute("aria-invalid") === "true") setError(key, rules[key](key === "photo" ? "" : f.el.value));
    });
    f.el.addEventListener("blur", function () {
      if (f.el.value || f.el.getAttribute("aria-invalid") === "true") setError(key, rules[key](key === "photo" ? "" : f.el.value));
    });
  });

  function showAlert(html, focus) {
    alertBox.innerHTML = html;
    alertBox.hidden = false;
    if (focus) alertBox.focus();
  }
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
    submitLabel.textContent = busy ? "Sending..." : "Send my quote request";
  }

  function showSuccess() {
    form.hidden = true;
    success.hidden = false;
    success.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearAlert();

    var problems = validateAll();
    if (problems.length) {
      var list = problems.map(function (p) {
        return '<li><a href="#' + fields[p.key].el.id + '">' + esc(fields[p.key].label) + ": " + esc(p.msg) + "</a></li>";
      }).join("");
      showAlert("Please fix the following and try again:<ul>" + list + "</ul>", false);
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
        showAlert("Sorry, your request did not send. Please try again, or contact us on " + esc(cfg.phoneForErrors || "021 479 936") + ".", true);
      })
      .then(function () { setBusy(false); });
  });

  var resetBtn = document.querySelector("[data-form-reset]");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    success.hidden = true; form.hidden = false; form.reset(); clearAlert();
    fields.name.el.focus();
  });
})();

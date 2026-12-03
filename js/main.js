(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = reduce.matches;
  document.documentElement.classList.add("js");

  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Header ink follows the section under it (no panels). Dark: orange logo, white links. Light: navy logo and text. */
  var header = document.querySelector("[data-header]");
  var currentOn = "dark";
  function isDarkTheme(el) {
    return el.classList.contains("theme-dark") || el.classList.contains("theme-slate") || el.classList.contains("theme-deep");
  }
  function setHeaderOn(on) {
    currentOn = on;
    if (document.body.classList.contains("menu-open")) return;
    header.setAttribute("data-on", on);
  }
  function sectionUnderHeader() {
    var x = Math.floor(window.innerWidth / 2);
    var y = 40;
    var list = document.elementsFromPoint(x, y) || [];
    var i, section;
    for (i = 0; i < list.length; i++) {
      if (header.contains(list[i]) || list[i] === header) continue;
      section = list[i].closest(".theme-dark, .theme-slate, .theme-deep, .theme-paper, .theme-grey, .theme-mid");
      if (section) return section;
    }
    return null;
  }
  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 72);
    var section = sectionUnderHeader();
    if (section) setHeaderOn(isDarkTheme(section) ? "dark" : "light");
  }
  window.addEventListener("scroll", updateHeader, { passive: true });
  window.addEventListener("resize", updateHeader);
  updateHeader();

  /* Reveals */
  var revealEls = document.querySelectorAll("[data-reveal]");
  function showAll() { revealEls.forEach(function (el) { el.classList.add("is-in"); }); }
  if (!reduced && "IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -10% 0px" });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 0.1 + "s";
      obs.observe(el);
    });
  } else {
    showAll();
  }
  reduce.addEventListener("change", function () {
    reduced = reduce.matches;
    if (reduced) showAll();
  });

  /* Gentle parallax on the hero image (desktop, fine pointer only; max about 8%) */
  var para = document.querySelector("[data-parallax]");
  var canParallax = !reduced && window.matchMedia("(min-width: 992px) and (pointer: fine)").matches;
  if (para && canParallax) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var y = window.scrollY;
      var vh = window.innerHeight;
      if (y > vh * 1.2) return;
      var shift = Math.min(8, (y / vh) * 10);
      para.style.transform = "translate3d(0," + shift.toFixed(2) + "%,0) scale(1.1)";
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* Subtle magnetic pull on the hero CTA (desktop only) */
  var mag = document.querySelector("[data-magnetic]");
  if (mag && !reduced && window.matchMedia("(min-width: 992px) and (pointer: fine)").matches) {
    mag.addEventListener("mousemove", function (e) {
      var r = mag.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width - 0.5) * 10;
      var y = ((e.clientY - r.top) / r.height - 0.5) * 8;
      mag.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
    mag.addEventListener("mouseleave", function () {
      mag.style.transition = "transform 0.6s cubic-bezier(0.25,1,0.5,1)";
      mag.style.transform = "";
    });
  }

  /* Service links pre-select the service in the form */
  document.querySelectorAll("[data-service]").forEach(function (a) {
    a.addEventListener("click", function () {
      var sel = document.getElementById("f-service");
      if (sel) sel.value = a.getAttribute("data-service");
    });
  });

  /* Mobile menu with focus trap */
  var toggle = document.querySelector("[data-menu-toggle]");
  var panel = document.querySelector("[data-menu-panel]");
  var label = document.querySelector("[data-menu-label]");
  var lastFocus = null;
  function focusables() {
    var bar = Array.prototype.slice.call(document.querySelectorAll(".mobile-bar a[href], .mobile-bar button"));
    var inside = Array.prototype.slice.call(panel.querySelectorAll("a[href], button:not([disabled])"));
    return bar.concat(inside);
  }
  function openMenu() {
    lastFocus = document.activeElement;
    panel.hidden = false;
    void panel.offsetWidth;
    panel.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    label.textContent = "Close";
    document.body.classList.add("menu-open");
    if (header) header.setAttribute("data-on", "dark");
    var first = panel.querySelector("a");
    if (first) first.focus();
  }
  function closeMenu(restore) {
    panel.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    label.textContent = "Menu";
    document.body.classList.remove("menu-open");
    if (header) header.setAttribute("data-on", currentOn);
    var done = function () { if (!panel.classList.contains("is-open")) panel.hidden = true; };
    if (reduced) done(); else setTimeout(done, 420);
    if (restore !== false) toggle.focus();
  }
  if (toggle && panel) {
    toggle.addEventListener("click", function () {
      if (toggle.getAttribute("aria-expanded") === "true") closeMenu(); else openMenu();
    });
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); return; }
      if (e.key === "Tab") {
        var f = focusables();
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.matchMedia("(min-width: 992px)").addEventListener("change", function (e) {
      if (e.matches && toggle.getAttribute("aria-expanded") === "true") closeMenu(false);
    });
  }
})();

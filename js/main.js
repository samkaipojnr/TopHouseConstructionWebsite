(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = reduce.matches;
  document.documentElement.classList.add("js");

  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Header stays light-on-navy. Transparent over the hero, solid once scrolled. */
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

  /* Highlight the section currently under the top bar. */
  var navLinks = document.querySelectorAll(".site-nav .nav-link");
  function updateActiveLink() {
    var current = null;
    navLinks.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var hashAt = href.indexOf("#");
      if (hashAt < 0) return;
      var section = document.getElementById(href.slice(hashAt + 1));
      if (!section) return;
      if (section.getBoundingClientRect().top <= 160) current = link;
    });
    navLinks.forEach(function (link) {
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", updateActiveLink, { passive: true });
  updateActiveLink();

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
      if (sel) {
        sel.value = a.getAttribute("data-service");
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });

  /* Gallery filter: shown only when JS runs. Real photos will carry data-cat (deck, bathroom, repair). */
  var filterBar = document.querySelector("[data-filter-bar]");
  var galleryList = document.querySelector("[data-gallery]");
  if (filterBar && galleryList) {
    filterBar.hidden = false;
    var filterStatus = document.querySelector("[data-filter-status]");
    var names = { all: "all projects", deck: "decks", bathroom: "bathrooms", repair: "repairs" };
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-filter]");
      if (!btn) return;
      var f = btn.getAttribute("data-filter");
      var shown = 0;
      filterBar.querySelectorAll("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      galleryList.querySelectorAll("[data-cat]").forEach(function (li) {
        var on = f === "all" || li.getAttribute("data-cat") === f;
        li.hidden = !on;
        if (on) { shown++; li.classList.add("is-in"); }
      });
      if (filterStatus) filterStatus.textContent = "Showing " + shown + " " + (shown === 1 ? "placeholder" : "placeholders") + " for " + names[f] + ".";
    });
  }

  /* Service area check: copies the suburb into the quote form and jumps there. Sends nothing. */
  var areaGo = document.querySelector("[data-area-go]");
  var areaInput = document.getElementById("area-suburb");
  if (areaGo && areaInput) {
    var goQuote = function () {
      var target = document.getElementById("f-suburb");
      if (target) target.value = areaInput.value.trim();
      var contact = document.getElementById("contact");
      if (contact) contact.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      var first = document.getElementById("f-service");
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, reduced ? 0 : 400);
    };
    areaGo.addEventListener("click", goQuote);
    areaInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); goQuote(); } });
  }

  /* Materials: three cards side by side on wide screens; an ARIA tablist (arrow keys, Home/End) on small screens. */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var list = box.querySelector("[data-tablist]");
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    var mq = window.matchMedia("(max-width: 899px)");
    var current = 0;
    function select(i, focus) {
      current = i;
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (mq.matches) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    function apply() {
      if (mq.matches) {
        box.classList.add("is-tabs");
        list.hidden = false;
        panels.forEach(function (p, j) {
          p.setAttribute("role", "tabpanel");
          p.setAttribute("aria-labelledby", tabs[j].id);
          p.tabIndex = 0;
        });
        select(current, false);
      } else {
        box.classList.remove("is-tabs");
        list.hidden = true;
        panels.forEach(function (p) {
          p.removeAttribute("role");
          p.setAttribute("aria-labelledby", p.querySelector("h3").id);
          p.removeAttribute("tabindex");
          p.hidden = false;
        });
      }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, next = null;
        if (k === "ArrowRight" || k === "ArrowDown") next = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") next = (i - 1 + n) % n;
        else if (k === "Home") next = 0;
        else if (k === "End") next = n - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });
    mq.addEventListener("change", apply);
    apply();
  });

  /* Mobile menu with focus trap */
  var toggle = document.querySelector("[data-menu-toggle]");
  var panel = document.querySelector("[data-menu-panel]");
  var label = document.querySelector("[data-menu-label]");
  var lastFocus = null;
  function focusables() {
    var logo = document.querySelector(".logo-link");
    var bar = Array.prototype.slice.call(document.querySelectorAll(".mobile-bar a[href], .mobile-bar button"));
    var inside = Array.prototype.slice.call(panel.querySelectorAll("a[href], button:not([disabled])"));
    return (logo ? [logo] : []).concat(bar, inside);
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
    window.matchMedia("(min-width: 1024px)").addEventListener("change", function (e) {
      if (e.matches && toggle.getAttribute("aria-expanded") === "true") closeMenu(false);
    });
  }
})();

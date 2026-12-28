/* Modullars slide carousel behaviour (Dec 16, 2026).
   The static markup carries the first slide so the section still reads with JS off.
   When the app re-renders the home page it draws its own version of the old four cards,
   so this script keeps the carousel in that slot and hides the cards. */
(function () {
  var INTERVAL = 5000;
  var SWIPE_MIN = 40;
  var COUNT = 6;
  var LABELS = {
    en: { region: "Modullars overview", prev: "Previous slide", next: "Next slide", dot: "Go to slide " },
    ar: { region: "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0645\u0648\u062f\u0644\u0627\u0631\u0632", prev: "\u0627\u0644\u0634\u0631\u064a\u062d\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629", next: "\u0627\u0644\u0634\u0631\u064a\u062d\u0629 \u0627\u0644\u062a\u0627\u0644\u064a\u0629", dot: "\u0627\u0646\u062a\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0634\u0631\u064a\u062d\u0629 " }
  };
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var observer = null;
  var pending = null;
  var active = null;
  var visibilityBound = false;
  var preloaded = {};

  function lang() {
    var l = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    if (l.indexOf("ar") === 0) return "ar";
    if (location.pathname.indexOf("/ar") === 0) return "ar";
    return "en";
  }

  function srcFor(l, i, ext) {
    return "/assets/carousel/" + l + "-0" + i + "." + (ext || "png");
  }

  function svg(path) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("width", "18");
    s.setAttribute("height", "18");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2.4");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    s.appendChild(p);
    return s;
  }

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function build(l) {
    var t = LABELS[l];
    var wrap = el("div", "pnp-carousel-wrap");
    wrap.setAttribute("data-pnp-carousel", "1");
    var car = el("div", "pnp-carousel");
    car.setAttribute("role", "region");
    car.setAttribute("aria-roledescription", "carousel");
    car.setAttribute("aria-label", t.region);
    var stage = el("div", "pnp-carousel-stage");
    var view = el("div", "pnp-carousel-viewport");
    for (var i = 1; i <= COUNT; i++) {
      var slide = el("div", "pnp-carousel-slide" + (i === 1 ? " is-active" : ""));
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", i + " / " + COUNT);
      var pic = document.createElement("picture");
      var webp = document.createElement("source");
      webp.type = "image/webp";
      if (i === 1) webp.srcset = srcFor(l, i, "webp");
      else webp.setAttribute("data-srcset", srcFor(l, i, "webp"));
      pic.appendChild(webp);
      var img = document.createElement("img");
      img.alt = (l === "ar" ? "\u0645\u0648\u062f\u0644\u0627\u0631\u0632\u060c \u0627\u0644\u0634\u0631\u064a\u062d\u0629 " : "Modullars, slide ") + i + (l === "ar" ? " \u0645\u0646 " + COUNT : " of " + COUNT);
      img.width = 1080;
      img.height = 1350;
      img.decoding = "async";
      if (i === 1) {
        img.src = srcFor(l, i);
        img.setAttribute("fetchpriority", "high");
      } else {
        img.setAttribute("data-src", srcFor(l, i));
      }
      pic.appendChild(img);
      slide.appendChild(pic);
      view.appendChild(slide);
    }
    var prev = el("button", "pnp-carousel-arrow pnp-carousel-arrow--prev");
    prev.type = "button";
    prev.setAttribute("aria-label", t.prev);
    prev.appendChild(svg("M15 5l-7 7 7 7"));
    var next = el("button", "pnp-carousel-arrow pnp-carousel-arrow--next");
    next.type = "button";
    next.setAttribute("aria-label", t.next);
    next.appendChild(svg("M9 5l7 7-7 7"));
    var dots = el("div", "pnp-carousel-dots");
    dots.setAttribute("role", "tablist");
    for (var j = 1; j <= COUNT; j++) {
      var d = el("button", "pnp-carousel-dot" + (j === 1 ? " is-active" : ""));
      d.type = "button";
      d.setAttribute("role", "tab");
      d.setAttribute("aria-label", t.dot + j);
      d.setAttribute("aria-selected", j === 1 ? "true" : "false");
      dots.appendChild(d);
    }
    stage.appendChild(view);
    stage.appendChild(prev);
    stage.appendChild(next);
    car.appendChild(stage);
    car.appendChild(dots);
    wrap.appendChild(car);
    return wrap;
  }

  /* Give a slide its source so the browser starts fetching it, even while it is
     display:none. A lazy-loaded image inside a hidden slide never starts loading,
     which is why the sources are attached here instead of with loading="lazy". */
  function ensureSrc(slides, n) {
    var s = slides[((n % slides.length) + slides.length) % slides.length];
    var img = s && s.querySelector("img");
    if (!img || img.getAttribute("src")) return;
    var src = img.getAttribute("data-src");
    if (!src) return;
    var srcEl = img.parentNode && img.parentNode.tagName === "PICTURE" ? img.parentNode.querySelector("source") : null;
    if (srcEl && srcEl.getAttribute("data-srcset") && !srcEl.getAttribute("srcset")) {
      srcEl.setAttribute("srcset", srcEl.getAttribute("data-srcset"));
    }
    img.src = src;
    preloaded[src] = true;
    img.addEventListener("error", function retry() {
      img.removeEventListener("error", retry);
      if (img.getAttribute("data-pnp-retry") === "1") return;
      img.setAttribute("data-pnp-retry", "1");
      setTimeout(function () {
        img.src = src + (src.indexOf("?") < 0 ? "?" : "&") + "r=" + Date.now();
      }, 400);
    });
  }

  function preloadAll(slides) {
    slides.forEach(function (s, k) {
      setTimeout(function () { ensureSrc(slides, k); }, 300 * k);
    });
  }

  function bindVisibility() {
    if (visibilityBound) return;
    visibilityBound = true;
    document.addEventListener("visibilitychange", function () {
      if (!active) return;
      if (document.hidden) active.stop();
      else active.start();
    });
  }

  /* Desktop takes the slide edge to edge, so the arrows cannot sit in a gutter any
     more. Put prev, the dots and next in one row under the slide. */
  function layOutControls(root) {
    var stage = root.querySelector(".pnp-carousel-stage");
    var dots = root.querySelector(".pnp-carousel-dots");
    var prev = root.querySelector(".pnp-carousel-arrow--prev");
    var next = root.querySelector(".pnp-carousel-arrow--next");
    if (!stage || !dots || !prev || !next) return;
    var controls = root.querySelector(".pnp-carousel-controls");
    if (!controls) {
      controls = el("div", "pnp-carousel-controls");
      dots.parentNode.insertBefore(controls, dots);
    }
    if (controls.firstChild !== prev) controls.appendChild(prev);
    if (dots.parentNode !== controls) controls.appendChild(dots);
    if (controls.lastChild !== next) controls.appendChild(next);
  }

  /* The page scrolls inside its own frame, so the slide's full width is the frame's
     width, not 100vw (which would count the scrollbar and add a sideways scroll). */
  function fitBleed(root) {
    var car = root.querySelector(".pnp-carousel") || root;
    var stage = root.querySelector(".pnp-carousel-stage");
    var s = car.parentElement;
    while (s && !/(auto|scroll)/.test(getComputedStyle(s).overflowY)) s = s.parentElement;
    if (!s || !s.clientWidth || !stage) return;
    var w = s.clientWidth;
    car.style.setProperty("--pnp-bleed-w", w + "px");
    if (window.matchMedia && !window.matchMedia("(min-width: 861px)").matches) {
      stage.style.width = "";
      stage.style.transform = "";
      return;
    }
    stage.style.width = w + "px";
    stage.style.transform = "none";
    var d = s.getBoundingClientRect().left - stage.getBoundingClientRect().left;
    stage.style.transform = "translateX(" + d + "px)";
  }

  function wire(root) {
    if (!root || root.getAttribute("data-pnp-ready") === "1") return;
    root.setAttribute("data-pnp-ready", "1");
    layOutControls(root);
    fitBleed(root);
    if (!window._pnpBleedBound) {
      window._pnpBleedBound = true;
      window.addEventListener("resize", function () {
        var r = document.querySelector(".pnp-carousel-wrap");
        if (r) fitBleed(r);
      });
    }
    var slides = [].slice.call(root.querySelectorAll(".pnp-carousel-slide"));
    var dots = [].slice.call(root.querySelectorAll(".pnp-carousel-dot"));
    var view = root.querySelector(".pnp-carousel-viewport");
    if (!view || !slides.length) return;
    var i = 0;
    var timer = null;
    var paused = false;

    function show(n) {
      i = ((n % slides.length) + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle("is-active", k === i);
        s.setAttribute("aria-hidden", k === i ? "false" : "true");
      });
      dots.forEach(function (d, k) {
        d.classList.toggle("is-active", k === i);
        d.setAttribute("aria-selected", k === i ? "true" : "false");
      });
      ensureSrc(slides, i);
      ensureSrc(slides, i + 1);
    }

    function start() {
      if (reduced || paused || document.hidden) return;
      stop();
      timer = setInterval(function () { show(i + 1); }, INTERVAL);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function pause() { paused = true; stop(); }
    function resume() { paused = false; start(); }

    var prevBtn = root.querySelector(".pnp-carousel-arrow--prev");
    var nextBtn = root.querySelector(".pnp-carousel-arrow--next");
    if (prevBtn) prevBtn.addEventListener("click", function () { show(i - 1); start(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(i + 1); start(); });
    dots.forEach(function (d, k) {
      d.addEventListener("click", function () { show(k); start(); });
    });
    root.addEventListener("mouseenter", pause);
    root.addEventListener("mouseleave", resume);
    root.addEventListener("focusin", pause);
    root.addEventListener("focusout", resume);

    var startX = null, startY = null, tracking = false;
    view.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      startX = e.clientX; startY = e.clientY; tracking = true; pause();
    });
    view.addEventListener("pointerup", function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
      resume();
    });
    view.addEventListener("pointercancel", function () { tracking = false; resume(); });
    view.addEventListener("touchstart", pause, { passive: true });
    view.addEventListener("touchend", resume, { passive: true });

    show(0);
    start();
    bindVisibility();
    if (document.readyState === "complete") preloadAll(slides);
    else window.addEventListener("load", function () { preloadAll(slides); });

    var instance = {
      root: root,
      show: show,
      start: start,
      stop: stop,
      destroy: function () {
        stop();
        root.removeAttribute("data-pnp-ready");
        if (active === instance) active = null;
      }
    };
    root._pnpCarousel = instance;
    active = instance;
  }

  /* The page also ships a prerendered copy of the whole page as direct children of
     <body>, for readers without JS. Once the app has rendered, that copy is dead
     weight, and it does not scroll with the app (the app scrolls inside its own
     fixed frame), so its client-logo strip sits parked mid-viewport and paints over
     whatever the app is showing. Hide the copy once the app is up; with JS off it
     stays, which is the point of it. */
  function hidePrerenderResidue() {
    if (!document.querySelector("#root .pnp-page") || !document.body) return;
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el.id === "root" || el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
      if (el.getAttribute("data-pnp-residue") === "1") continue;
      el.setAttribute("data-pnp-residue", "1");
      el.style.display = "none";
    }
  }


  /* The English home page now shows a real "How It Works" section where the app
     still draws the old four cards. Build it as a sibling of the cards (never by
     replacing the app's own nodes, which React owns) and hide the old head. */
  var HOW_CSS = "#how-it-works .pnp-how-pill{display:inline-flex;align-items:center;gap:9px}" +
    "#how-it-works .pnp-how-dot{width:8px;height:8px;border-radius:50%;background:#04E4AE;display:inline-block;flex:none}" +
    "#how-it-works .pnp-how-h2{font-size:clamp(34px,4vw,52px);line-height:1.06;letter-spacing:-0.026em;margin:18px 0 0}" +
    "#how-it-works .pnp-how-h2 span{display:block}" +
    "#how-it-works .pnp-how-l2{color:#4C02F9}" +
    "#how-it-works .pnp-how-rule{width:56px;height:3px;border-radius:999px;background:#04E4AE;margin:26px auto 0}" +
    "#how-it-works .pnp-how{margin-bottom:56px}" +
    "#how-it-works .pnp-how-steps{display:grid;gap:14px;max-width:940px;margin:34px auto 0}" +
    "#how-it-works .pnp-how-card{display:flex;align-items:center;gap:22px;background:#fff;border:1.5px solid #e9e2ff;border-left:3px solid #FF5256;border-radius:18px;padding:20px 26px;box-shadow:0 14px 34px rgba(28,18,64,.08)}" +
    "#how-it-works .pnp-how-num{flex:none;width:54px;height:54px;border-radius:16px;background:#04E4AE;color:#06302a;display:flex;align-items:center;justify-content:center;font-family:Comfortaa,sans-serif;font-weight:700;font-size:18px}" +
    "#how-it-works .pnp-how-title{margin:0;font-family:Comfortaa,sans-serif;font-weight:700;font-size:22px;line-height:1.3;color:#14141a}" +
    "@media (max-width:860px){#how-it-works .pnp-how{margin-bottom:36px}#how-it-works .pnp-how-h2{font-size:clamp(31px,8vw,44px)}#how-it-works .pnp-how-card{gap:16px;padding:16px 18px;border-radius:16px}#how-it-works .pnp-how-num{width:46px;height:46px;border-radius:13px;font-size:16px}#how-it-works .pnp-how-title{font-size:18px}}" +
    "@media (max-width:420px){#how-it-works .pnp-how-title{font-size:17px}}" +
    'html[data-theme="dark"] #how-it-works .pnp-how-l2{color:#a488ff}' +
    'html[data-theme="dark"] #how-it-works .pnp-how-card{background:#14121c;border-color:rgba(255,255,255,.12);border-left-color:#FF5256;box-shadow:0 14px 34px rgba(0,0,0,.35)}' +
    'html[data-theme="dark"] #how-it-works .pnp-how-title{color:#f5f3ff}' +
    'html[data-theme="dark"] #how-it-works .pnp-how-num{color:#04140f}';

  function ensureHowStyles() {
    if (document.getElementById("pnp-how-css")) return;
    var st = document.createElement("style");
    st.id = "pnp-how-css";
    st.appendChild(document.createTextNode(HOW_CSS));
    document.head.appendChild(st);
  }

  function buildHow() {
    var box = el("div", "pnp-how");
    box.id = "how-it-works";
    var head = el("div", "pnp-section-head");
    var pill = el("span", "pnp-pill pnp-how-pill");
    var dot = el("span", "pnp-how-dot");
    pill.appendChild(dot);
    pill.appendChild(document.createTextNode("How It Works"));
    var h = el("h2", "pnp-h2 pnp-how-h2");
    var l1 = el("span");
    l1.appendChild(document.createTextNode("Three steps"));
    var l2 = el("span", "pnp-how-l2");
    l2.appendChild(document.createTextNode("and everything runs"));
    h.appendChild(l1);
    h.appendChild(l2);
    var rule = el("div", "pnp-how-rule");
    head.appendChild(pill);
    head.appendChild(h);
    head.appendChild(rule);
    var steps = el("div", "pnp-how-steps");
    [["01", "Choose the module"], ["02", "One API connects them all"], ["03", "Run it and go"]].forEach(function (s) {
      var card = el("div", "pnp-how-card");
      var num = el("span", "pnp-how-num");
      num.appendChild(document.createTextNode(s[0]));
      var t = el("h3", "pnp-how-title");
      t.appendChild(document.createTextNode(s[1]));
      card.appendChild(num);
      card.appendChild(t);
      steps.appendChild(card);
    });
    box.appendChild(head);
    box.appendChild(steps);
    return box;
  }

  function mountHow(quad) {
    var sec = quad.closest ? quad.closest("section") : null;
    if (!sec) return false;
    var existing = sec.querySelector(".pnp-how");
    if (!existing) {
      ensureHowStyles();
      var oldHead = sec.querySelector(".pnp-section-head");
      if (oldHead && !oldHead.querySelector(".pnp-how-pill")) oldHead.style.display = "none";
      quad.parentNode.insertBefore(buildHow(), quad);
    }
    var car = sec.querySelector(".pnp-carousel-wrap");
    if (car) {
      if (car._pnpCarousel) car._pnpCarousel.destroy();
      if (car.parentNode) car.parentNode.removeChild(car);
    }
    quad.hidden = true;
    quad.style.display = "none";
    quad.setAttribute("data-pnp-swapped", "1");
    return true;
  }

  /* Keep exactly one carousel, sitting in the slot the app uses for the old cards. */
  function mount() {
    hidePrerenderResidue();
    var quad = document.querySelector(".pnp-quad-wrap");
    if (quad && lang() === "en") { mountHow(quad); return true; }
    var wraps = [].slice.call(document.querySelectorAll(".pnp-carousel-wrap"));
    if (wraps.length > 1) {
      wraps.slice(1).forEach(function (extra) {
        if (extra._pnpCarousel) extra._pnpCarousel.destroy();
        if (extra.parentNode) extra.parentNode.removeChild(extra);
      });
    }
    var car = wraps[0] || null;
    if (!quad) {
      if (car) wire(car);
      return false;
    }
    if (!car) car = build(lang());
    if (car.nextElementSibling !== quad) quad.parentNode.insertBefore(car, quad);
    quad.hidden = true;
    quad.style.display = "none";
    quad.setAttribute("data-pnp-swapped", "1");
    wire(car);
    return true;
  }

  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      mount();
    }, 0);
  }

  function watch() {
    if (!window.MutationObserver || observer) return;
    observer = new MutationObserver(schedule);
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  function unwatch() {
    if (pending) { clearTimeout(pending); pending = null; }
    if (!observer) return;
    observer.disconnect();
    observer = null;
    if (active) active.stop();
  }

  function boot() {
    var stat = document.querySelector(".pnp-carousel-wrap");
    if (stat) wire(stat);
    mount();
    watch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("load", mount);
  window.addEventListener("pageshow", function () { mount(); watch(); });
  window.addEventListener("pagehide", unwatch);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) watch();
  });
})();

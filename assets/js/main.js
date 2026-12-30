/* =========================================================
   Faizan Arif — motion & interactions (no build step)
   Preloader · smooth scroll (Lenis) · mask text reveals · appear effects
   stacked project cards · dot cursor · footer word · experience cycle
   services accordion · menu · contact form · password gate.
   The WebGL layer lives in gl.js (three.js).
   ========================================================= */
(function () {
  "use strict";
  var html = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var num = function (el, name, def) { var v = el.getAttribute(name); return v === null || v === "" ? def : parseFloat(v); };
  var ready = window.__ldr || Promise.resolve();
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  var watch = function (el, cb, threshold) {
    if (!("IntersectionObserver" in window)) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.disconnect(); cb(); } });
    }, { threshold: threshold || 0.2, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
  };

  /* ---------- Opened straight from disk (file://): point folder links at their index.html ---------- */
  if (location.protocol === "file:") {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (!h || /^([a-z]+:|\/\/|#)/i.test(h)) return;
      var parts = h.split("#"), path = parts[0];
      if (path === "" ) return;
      if (path.charAt(path.length - 1) === "/") path += "index.html";
      else if (path === "." || path === "..") path += "/index.html";
      else return;
      a.setAttribute("href", path + (parts.length > 1 ? "#" + parts.slice(1).join("#") : ""));
    });
  }

  /* ---------- Smooth scroll (Lenis) ---------- */
  var lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, anchors: { offset: -110 } });
    window.__lenis = lenis;
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  var scrollToY = function (y) { if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" }); };

  /* ---------- Preloader (first visit per session) ---------- */
  var ldr = document.querySelector(".ldr");
  if (ldr && html.classList.contains("ld")) {
    if (lenis) lenis.stop();
    var words = ldr.querySelectorAll(".ldr-word span");
    var bar = ldr.querySelector(".ldr-bar i");
    var count = ldr.querySelector(".ldr-count");
    var start = performance.now(), DUR = 1900, wi = -1;
    var step = function (now) {
      var p = clamp((now - start) / DUR, 0, 1);
      var e = 1 - Math.pow(1 - p, 3);
      if (bar) bar.style.transform = "scaleX(" + e.toFixed(3) + ")";
      if (count) count.textContent = String(Math.round(e * 100)).padStart(3, "0");
      var idx = Math.min(words.length - 1, Math.floor(p * words.length));
      if (idx !== wi) { if (words[wi]) words[wi].classList.remove("on"); wi = idx; words[wi].classList.add("on"); }
      if (p < 1) requestAnimationFrame(step);
      else {
        setTimeout(function () {
          ldr.classList.add("out");
          setTimeout(function () {
            html.classList.remove("ld");
            try { sessionStorage.setItem("fa-vl", "1"); } catch (e) {}
            if (lenis) lenis.start();
          }, 900);
          if (window.__ldrDone) setTimeout(window.__ldrDone, 350);
        }, 180);
      }
    };
    requestAnimationFrame(step);
  }

  /* ---------- Text: words / letters rise out of a mask ---------- */
  var splitMask = function (el, mode) {
    var tokens = [];
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var m = document.createElement("span"); m.className = "wm";
            if (mode === "chars") {
              Array.from(part).forEach(function (ch) { var c = document.createElement("span"); c.className = "wd"; c.textContent = ch; m.appendChild(c); tokens.push(c); });
            } else { var w = document.createElement("span"); w.className = "wd"; w.textContent = part; m.appendChild(w); tokens.push(w); }
            frag.appendChild(m);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains("wm")) { walk(child); }
      });
    };
    /* Accessibility: word-split text stays readable as-is (each word is a normal inline span). Letter-split text
       is hidden from screen readers and replaced by one readable copy: an aria-label where the element may carry one
       (headings, links, buttons), otherwise a visually hidden span. */
    var full = (el.innerText || el.textContent).replace(/\s+/g, " ").trim();
    walk(el);
    if (mode === "chars") {
      el.querySelectorAll(".wm").forEach(function (m) { m.setAttribute("aria-hidden", "true"); });
      if (/^(H[1-6]|A|BUTTON)$/.test(el.tagName)) { if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", full); }
      else { var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = full; el.appendChild(sr); }
    }
    return tokens;
  };
  document.querySelectorAll("[data-split]").forEach(function (el) {
    if (reduceMotion) return;
    var mode = el.getAttribute("data-split");
    var tokens = splitMask(el, mode);
    var delay = num(el, "data-delay", 0), stagger = num(el, "data-stagger", mode === "chars" ? 0.035 : 0.055);
    el.style.setProperty("--tdur", num(el, "data-dur", 1) + "s");
    tokens.forEach(function (t, i) { t.style.setProperty("--tdel", (delay + i * stagger).toFixed(3) + "s"); });
    var play = function () { requestAnimationFrame(function () { el.classList.add("is-played"); }); };
    if (el.getAttribute("data-on") === "load") ready.then(play); else watch(el, play, 0.25);
  });

  /* ---------- Touch screens: motion that follows the scroll ----------
     On phones and tablets one-off fades feel static, so cards, headings and images are tied to the
     scroll position instead: they rise and scale in with the finger and ease back on the way up.
     Only transforms, opacity and clip-path change (smooth on iPhone). Desktop is untouched. */
  var touchFx = !finePointer && !reduceMotion;
  if (touchFx) {
    html.classList.add("touch-fx");
    var mItems = [];
    var mark = function (sel, kind) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        if (el.__mfx) return;
        el.__mfx = kind; el.removeAttribute("data-appear"); el.classList.remove("rv");
        el.classList.add("m-" + kind);
        mItems.push({ el: el, kind: kind, i: i });
      });
    };
    mark(".xp-card, .svc, .r-rows li, .r-tools, .faq-item, .form-row, .resume-card, .as-tile, .next-link, .qr-card, .qr-stat, .qr-persona, .qr-panel, .cta, .mf-quote, .mf-cite, .quote-box", "card");
    mark(".logo-card", "card");
    mark(".step", "step");
    mark(".pr-media", "wipe");
    mark("main h2:not(.sr-only):not(.cta-title), .svc-title, .mf-eyebrow", "head");
    /* logos sit two to a row: offset the right-hand one so they ripple in */
    mItems.forEach(function (it) { if (it.el.classList.contains("logo-card")) it.lag = (it.i % 2) * 0.18; });

    var active = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) active.add(e.target.__mit); else active.delete(e.target.__mit); });
      kick();
    }, { rootMargin: "25% 0px 25% 0px" });
    mItems.forEach(function (it) { it.el.__mit = it; io.observe(it.el); });

    var mQueued = false;
    var run = function () {
      mQueued = false;
      var vh = window.innerHeight;
      active.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        if (it.kind === "head") {
          /* -1 when the heading is at the bottom of the screen, +1 at the top */
          var c = clamp(1 - 2 * ((r.top + r.height / 2) / vh), -1.2, 1.2);
          it.el.style.setProperty("--c", c.toFixed(3));
          return;
        }
        /* 0 when its top touches the screen bottom, 1 once it has risen 38% of the screen */
        var p = clamp((vh - r.top) / (vh * 0.38) - (it.lag || 0), 0, 1);
        p = 1 - Math.pow(1 - p, 2.2);
        it.el.style.setProperty("--p", p.toFixed(3));
        if (it.kind === "step") { var mid = r.top + r.height * 0.5; it.el.classList.toggle("m-on", mid < vh * 0.66 && mid > vh * 0.1); }
      });
    };
    var kick = function () { if (!mQueued) { mQueued = true; requestAnimationFrame(run); } };
    if (lenis) lenis.on("scroll", kick);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    kick();

    /* count-up numbers (e.g. "130+") */
    document.querySelectorAll(".pr-num").forEach(function (el) {
      var m = el.textContent.match(/^(\d+)(.*)$/); if (!m) return;
      var to = +m[1], tail = m[2]; el.textContent = "0" + tail;
      watch(el, function () {
        var t0 = performance.now();
        var step = function (now) {
          var k = clamp((now - t0) / 1400, 0, 1); k = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(to * k) + tail;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 0.6);
    });

    /* tap ripple on buttons */
    document.addEventListener("pointerdown", function (e) {
      var b = e.target.closest && e.target.closest(".btn, .send-btn, .nav-menu-btn");
      if (!b) return;
      var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, d = document.createElement("span");
      d.className = "m-ripple";
      d.style.cssText = "width:" + s + "px;height:" + s + "px;left:" + (e.clientX - r.left - s / 2) + "px;top:" + (e.clientY - r.top - s / 2) + "px";
      b.appendChild(d);
      setTimeout(function () { d.remove(); }, 750);
    }, { passive: true });
  }

  /* ---------- Appear effects ---------- */
  document.querySelectorAll("[data-appear]").forEach(function (el) {
    el.style.setProperty("--adur", num(el, "data-dur", 0.6) + "s");
    el.style.setProperty("--adel", num(el, "data-delay", 0) + "s");
    if (el.hasAttribute("data-x")) el.style.setProperty("--ax", num(el, "data-x", 0) + "px");
    if (el.hasAttribute("data-y")) el.style.setProperty("--ay", num(el, "data-y", 0) + "px");
    if (el.hasAttribute("data-scale")) el.style.setProperty("--as", num(el, "data-scale", 1));
    var show = function () { requestAnimationFrame(function () { el.classList.add("is-in"); }); };
    if (reduceMotion) show();
    else if (el.getAttribute("data-on") === "load") ready.then(show);
    else watch(el, show, 0.2);
  });

  /* ---------- Generic scroll reveals (inner pages too) ---------- */
  var autoRv = ".cs-sec, .nr-img, .nr-trio img, .nr-full, .qr-hero-img, .qr-card, .qr-stat, .qr-bigstat, .qr-panel, .qr-persona, .qr-journey, .qr-scroll, .qr-board, .qr-wire, .qr-swatch, .qr-banner, .qr-rules, .qr-types, .qr-checks, .qr-next, .qr-meta, .nr-c1, .nr-c2, .nr-two > div, .as-tile, .r-rows li, .faq-item, .next-link";
  document.querySelectorAll(autoRv).forEach(function (el) { if (!el.classList.contains("rv") && !el.__mfx) el.classList.add("rv"); });
  document.querySelectorAll(".rv").forEach(function (el) {
    if (reduceMotion) { el.classList.add("in"); return; }
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty("--rvd", Math.min(sib, 6) * 0.06 + "s");
    watch(el, function () { el.classList.add("in"); }, 0.12);
  });
  document.querySelectorAll("[data-reveal]").forEach(function (el) { watch(el, function () { el.classList.add("is-in"); }); });

  /* ---------- Navbar menu ---------- */
  var nav = document.querySelector("[data-nav]");
  if (nav) {
    var btn = nav.querySelector(".nav-menu-btn"), closeTimer = null;
    var setOpen = function (open) {
      clearTimeout(closeTimer);
      nav.classList.toggle("is-open", open);
      if (btn) { btn.setAttribute("aria-expanded", open ? "true" : "false"); btn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); }
    };
    if (btn) {
      btn.addEventListener("click", function () { setOpen(!nav.classList.contains("is-open")); });
      if (finePointer) btn.addEventListener("mouseenter", function () { setOpen(true); });
    }
    if (finePointer) {
      nav.addEventListener("mouseleave", function () { closeTimer = setTimeout(function () { setOpen(false); }, 250); });
      nav.addEventListener("mouseenter", function () { clearTimeout(closeTimer); });
    }
    nav.querySelectorAll(".nav-panel a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("click", function (e) { if (!nav.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    /* hide the bar while scrolling down, show it when scrolling up */
    var lastY = window.scrollY;
    var onScroll = function () {
      var y = window.scrollY;
      if (!nav.classList.contains("is-open")) nav.classList.toggle("is-hidden", y > lastY && y > 300);
      lastY = y;
    };
    if (lenis) lenis.on("scroll", onScroll); else window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Back links: prefer history ---------- */
  document.querySelectorAll("[data-back]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (document.referrer && document.referrer.indexOf(location.host) !== -1 && history.length > 1) { e.preventDefault(); history.back(); }
    });
  });

  /* ---------- Flip card fallback (when WebGL isn't used) ---------- */
  document.querySelectorAll(".flip").forEach(function (f) {
    var setOrigin = function (e) {
      var r = f.getBoundingClientRect();
      f.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      f.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    };
    f.addEventListener("pointerenter", setOrigin);
    f.addEventListener("pointerleave", setOrigin);
    f.addEventListener("click", function () { if (!finePointer && !f.classList.contains("gl-on")) f.classList.toggle("is-flipped"); });
    f.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f.classList.toggle("is-flipped"); } });
  });

  /* ---------- Experience cards: auto-cycle ---------- */
  var xpRow = document.querySelector(".xp-row");
  if (xpRow) {
    var cards = Array.prototype.slice.call(xpRow.querySelectorAll(".xp-card"));
    var idx = 0, timer = null, CYCLE = 4300;
    var activate = function (i) {
      idx = i;
      cards.forEach(function (c, k) {
        c.classList.toggle("is-active", k === i);
        var b = c.querySelector(".xp-line i");
        if (b) { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }
      });
    };
    var schedule = function () {
      clearTimeout(timer);
      if (reduceMotion || xpRow.classList.contains("is-paused")) return;
      timer = setTimeout(function () { activate((idx + 1) % cards.length); schedule(); }, CYCLE);
    };
    cards.forEach(function (card, i) {
      card.addEventListener("mouseenter", function () { xpRow.classList.add("is-paused"); clearTimeout(timer); activate(i); });
      card.addEventListener("focusin", function () { activate(i); });
      card.addEventListener("click", function () { activate(i); schedule(); });
    });
    xpRow.addEventListener("mouseleave", function () { xpRow.classList.remove("is-paused"); activate(idx); schedule(); });
    watch(xpRow, function () { activate(0); schedule(); }, 0.3);
  }

  /* ---------- Services accordion ---------- */
  document.querySelectorAll(".svc").forEach(function (svc) {
    var toggle = function () {
      var open = !svc.classList.contains("is-open");
      svc.classList.toggle("is-open", open);
      svc.setAttribute("aria-expanded", open ? "true" : "false");
      if (lenis) setTimeout(function () { lenis.resize(); }, 650);
    };
    svc.addEventListener("click", toggle);
    svc.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    watch(svc, function () { svc.classList.add("in-view"); }, 0.25);
  });

  /* ---------- Stacked project cards (scale back as the next one covers) ---------- */
  var stackCards = Array.prototype.slice.call(document.querySelectorAll(".pr"));
  if (stackCards.length && !reduceMotion) {
    /* Phones/tablets: each card sticks once its bottom reaches the screen bottom (cards are taller there),
       then the next card slides over it. Desktop: cards stick near the top. */
    var placeStack = function () {
      var wide = window.innerWidth >= 1200;
      stackCards.forEach(function (card) {
        card.style.top = wide ? "" : Math.min(84, window.innerHeight - card.offsetHeight - 16) + "px";
      });
    };
    var stack = function () {
      for (var i = 0; i < stackCards.length; i++) {
        var card = stackCards[i], media = card.querySelector("[data-gl-frame]");
        var next = stackCards[i + 1];
        if (!next) { card.style.transform = ""; card.style.setProperty("--dim", 0); if (media) { media.__clip = 1e6; media.__dim = 0; } continue; }
        var r = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
        var p = clamp((r.bottom - nr.top) / r.height, 0, 1);
        card.style.transform = p > 0 ? "scale(" + (1 - 0.08 * p).toFixed(4) + ")" : "";
        card.style.setProperty("--dim", p.toFixed(3));
        if (media) { media.__clip = p > 0 ? nr.top : 1e6; media.__dim = p; }
      }
    };
    if (lenis) lenis.on("scroll", stack); else window.addEventListener("scroll", stack, { passive: true });
    window.addEventListener("scroll", stack, { passive: true });
    window.addEventListener("resize", function () { placeStack(); stack(); });
    window.addEventListener("load", function () { placeStack(); stack(); });
    placeStack(); stack();
  }

  /* ---------- Dot cursor: grows on links, "View" over projects ---------- */
  if (finePointer && !reduceMotion) {
    var cur = document.createElement("div");
    cur.className = "cur";
    cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = "<span>View</span>";
    document.body.appendChild(cur);
    html.classList.add("has-cur");
    var tx = -100, ty = -100, cx = -100, cy = -100, lastX = -1, lastY2 = -1, moving = false;
    var tickCur = function () {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cur.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) requestAnimationFrame(tickCur); else moving = false;
    };
    var state = function (target) {
      if (!target || !target.closest) return;
      var view = target.closest("[data-cursor='view']");
      var link = target.closest("a, button, summary, [role='button'], .svc, .xp-card, .flip");
      var field = target.closest("input, textarea, select");
      var light = target.closest(".light, .notfound, .cta, .qr-sec.white, .qr-sec.gray, .nr-white, .gate");
      cur.classList.toggle("lab", !!view);
      cur.classList.toggle("link", !view && !!link);
      cur.classList.toggle("hide", !!field);
      cur.classList.toggle("ink", !!light && !view && !link);
    };
    document.addEventListener("pointermove", function (e) {
      lastX = e.clientX; lastY2 = e.clientY; tx = lastX; ty = lastY2;
      if (!cur.classList.contains("on")) { cx = tx; cy = ty; cur.classList.add("on"); }
      state(e.target);
      if (!moving) { moving = true; requestAnimationFrame(tickCur); }
    }, { passive: true });
    window.addEventListener("scroll", function () { if (lastX >= 0) state(document.elementFromPoint(lastX, lastY2)); }, { passive: true });
    document.addEventListener("pointerdown", function () { cur.classList.add("down"); });
    document.addEventListener("pointerup", function () { cur.classList.remove("down"); });
    document.documentElement.addEventListener("mouseleave", function () { cur.classList.remove("on"); });
  }

  /* ---------- Touch screens: image parallax + a slight skew that follows scroll speed ---------- */
  if (!finePointer && !reduceMotion) {
    var moving = Array.prototype.slice.call(document.querySelectorAll(".pr-media img, .next-media img"));
    if (moving.length) {
      html.classList.add("touch-motion");
      var lastSY = window.scrollY, vel = 0, ticking = false;
      var frame = function () {
        ticking = false;
        var sy = window.scrollY, vh = window.innerHeight;
        vel += ((sy - lastSY) - vel) * 0.25; lastSY = sy;
        var skew = clamp(vel * 0.06, -3, 3);
        moving.forEach(function (im) {
          var r = im.parentElement.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          var prog = clamp((r.top + r.height / 2) / vh, -0.2, 1.2) - 0.5;
          im.style.transform = "translate3d(0," + (prog * -9).toFixed(2) + "%,0) scale(1.14) skewY(" + skew.toFixed(2) + "deg)";
        });
        if (Math.abs(vel) > 0.2) { ticking = true; requestAnimationFrame(frame); }
      };
      var kick = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
      window.addEventListener("scroll", kick, { passive: true });
      kick();
    }
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".btn, .send-btn, .nav-menu-btn, .social").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var mx = (e.clientX - (r.left + r.width / 2)) / r.width, my = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = "translate(" + (mx * 8).toFixed(1) + "px," + (my * 8).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Footer word: letters lift gently toward the cursor ---------- */
  document.querySelectorAll(".footer-word").forEach(function (w) {
    var letters = Array.prototype.slice.call(w.querySelectorAll(".fw-l"));
    if (!letters.length || reduceMotion || !finePointer) return;
    w.addEventListener("pointermove", function (e) {
      letters.forEach(function (l) {
        var r = l.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
        var k = clamp(1 - d / 300, 0, 1); k = k * k * (3 - 2 * k);
        l.style.transform = "translateY(" + (-k * 0.08).toFixed(3) + "em)";
        l.classList.toggle("hot", k > 0.82);
      });
    });
    w.addEventListener("pointerleave", function () { letters.forEach(function (l) { l.style.transform = ""; l.classList.remove("hot"); }); });
  });

  /* ---------- Manifesto quote: words light up as you scroll past ---------- */
  document.querySelectorAll("[data-manifesto]").forEach(function (mf) {
    var words = Array.prototype.slice.call(mf.querySelectorAll(".mw")), hl = mf.querySelector(".mf-hl");
    var mark = mf.querySelector(".mf-mark"), quote = mf.querySelector(".mf-quote");
    var light = function (n) {
      words.forEach(function (w, i) { w.classList.toggle("lit", i < n); });
      if (hl) hl.classList.toggle("lit", n >= words.length);
      if (n >= words.length) mf.classList.add("done");
    };
    if (reduceMotion) { light(words.length); return; }
    var queued = false;
    var update = function () {
      queued = false;
      var vh = window.innerHeight, r = quote.getBoundingClientRect(), m = mf.getBoundingClientRect();
      /* starts when the quote's top is 82% down the screen, complete when its bottom reaches 55% */
      var start = vh * 0.82, end = vh * 0.55;
      var p = clamp((start - r.top) / Math.max(1, (start - end) + r.height), 0, 1);
      light(Math.round(p * words.length));
      if (mark && m.bottom > 0 && m.top < vh) {
        var q = clamp((vh - m.top) / (vh + m.height), 0, 1) - 0.5;
        mark.style.setProperty("--mfy", (q * -90).toFixed(1) + "px");
        mark.style.setProperty("--mfr", (q * -8).toFixed(2) + "deg");
      }
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(update); } };
    if (lenis) lenis.on("scroll", queue);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  });

  /* ---------- Footer: reveal, slower-moving layer, scroll ring ---------- */
  document.querySelectorAll("[data-footer]").forEach(function (ft) {
    var inner = ft.querySelector(".footer-inner"), word = ft.querySelector(".footer-word"), ring = ft.querySelector(".f-ring-fg");
    /* word width and each letter's position, for the single travelling glint */
    var measure = function () {
      if (!word) return;
      var ls = word.querySelectorAll(".fw-l"), x0 = word.getBoundingClientRect().left;
      if (!ls.length) return;
      var last = ls[ls.length - 1].getBoundingClientRect();
      word.style.setProperty("--ww", (last.right - x0).toFixed(1) + "px");
      Array.prototype.forEach.call(ls, function (l) { l.firstElementChild.style.setProperty("--lx", (l.getBoundingClientRect().left - x0).toFixed(1) + "px"); });
    };
    measure(); window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if (reduceMotion) { ft.classList.add("f-in"); if (word) word.classList.add("in"); return; }
    watch(ft, function () { ft.classList.add("f-in"); }, 0.08);
    if (word) watch(word, function () { word.classList.add("in"); }, 0.35);
    var queued = false;
    var update = function () {
      queued = false;
      var vh = window.innerHeight, r = ft.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        /* 0 when the footer's top meets the screen bottom, 1 once it has risen 70% of the screen */
        var p = clamp((vh - r.top) / (vh * 0.7), 0, 1), e = 1 - Math.pow(1 - p, 3);
        inner.style.setProperty("--fp", ((1 - e) * -Math.min(140, vh * 0.16)).toFixed(1) + "px");
      }
      if (ring) {
        var max = document.documentElement.scrollHeight - vh;
        ring.style.setProperty("--sp", (100 - clamp(window.scrollY / Math.max(1, max), 0, 1) * 100).toFixed(1));
      }
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(update); } };
    if (lenis) lenis.on("scroll", queue);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  });

  /* ---------- Footer clock (India time) ---------- */
  var clock = document.querySelector("[data-clock]");
  if (clock) {
    var digits = [];
    var tick = function () {
      var t;
      try { t = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date()); }
      catch (e) { t = new Date().toLocaleTimeString(); }
      if (digits.length !== t.length) {
        clock.textContent = ""; digits = [];
        for (var i = 0; i < t.length; i++) { var s = document.createElement("span"); s.className = /\d/.test(t[i]) ? "dg" : "dg sep"; clock.appendChild(s); digits.push(s); }
        clock.setAttribute("aria-label", t);
      }
      for (var k = 0; k < t.length; k++) {
        if (digits[k].textContent !== t[k]) {
          var first = digits[k].textContent === "";
          digits[k].textContent = t[k];
          if (!first && !reduceMotion) { digits[k].classList.remove("roll"); void digits[k].offsetWidth; digits[k].classList.add("roll"); }
        }
      }
    };
    tick(); setInterval(tick, 1000);
  }
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  document.querySelectorAll("[data-top]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); scrollToY(0); }); });

  /* ---------- Interactive dot grid (assignments / QuantivRisk hero) ---------- */
  document.querySelectorAll("canvas[data-dotgrid]").forEach(function (cv) {
    var ctx = cv.getContext("2d"), hover = cv.getAttribute("data-hover") || "#85ee00";
    var mx = -9999, my = -9999, rafId = null, gap = 28;
    var draw = function () {
      rafId = null;
      var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.04)"; ctx.lineWidth = 1;
      for (var gx = gap / 2; gx < w; gx += gap) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (var gy = gap / 2; gy < h; gy += gap) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      for (var x = gap / 2; x < w; x += gap) for (var y = gap / 2; y < h; y += gap) {
        var k = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 140);
        ctx.fillStyle = k > 0 ? hover : "rgba(255,255,255,0.22)"; ctx.globalAlpha = k > 0 ? 0.25 + 0.75 * k : 1;
        ctx.beginPath(); ctx.arc(x, y, 1.6 + k * 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    var queue = function () { if (!rafId) rafId = requestAnimationFrame(draw); };
    var host = cv.parentElement;
    host.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; queue(); });
    host.addEventListener("pointerleave", function () { mx = my = -9999; queue(); });
    window.addEventListener("resize", queue);
    queue();
  });

  /* ---------- Contact form ----------
     Sends in the background (Web3Forms or FormSubmit, set in build.py). If the form service
     is down or refuses the message, the visitor gets a ready-written email instead, so a
     message is never lost and nobody lands on the service's error page. */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector(".form-status"), sendBtn = form.querySelector(".send-btn");
    var label = sendBtn ? sendBtn.querySelector(".label") : null;
    var MAIL = form.getAttribute("data-mail") || "Connect@Faizanarif.in";
    var setState = function (text, cls, msg) {
      if (label) label.textContent = text;
      if (status) { status.className = "form-status " + (cls || ""); status.innerHTML = msg || ""; }
    };
    if (/[?&]sent=1/.test(location.search)) {
      setState("Sent!", "ok", "Thanks! Your message was sent. I’ll get back to you soon.");
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    }
    var mailtoFor = function () {
      var v = function (n) { var el = form.querySelector("[name='" + n + "']"); return el ? el.value.trim() : ""; };
      var body = v("message") + "\n\n— " + v("email") + (v("phone") ? " · " + v("phone") : "");
      return "mailto:" + MAIL + "?subject=" + encodeURIComponent("Hello from faizanarif.in") + "&body=" + encodeURIComponent(body);
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      sendBtn.disabled = true; sendBtn.classList.add("is-loading"); setState("Sending", "", "");
      var done = function () { sendBtn.classList.remove("is-loading"); setTimeout(function () { sendBtn.disabled = false; if (label) label.textContent = "Send Message"; }, 2500); };
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch(form.getAttribute("data-endpoint"), { method: "POST", headers: { "Accept": "application/json" }, body: new FormData(form), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          clearTimeout(timer);
          var ok = res.ok && res.j && (res.j.success === true || res.j.success === "true");
          if (!ok) throw new Error(String((res.j && res.j.message) || "Failed"));
          setState("Sent!", "ok", "Thanks! I’ll get back to you soon."); form.reset(); done();
        })
        .catch(function (err) {
          clearTimeout(timer);
          if (window.console) console.warn("Contact form:", err && err.message);
          setState("Not sent", "err", "Couldn’t send just now. <a href=\"" + mailtoFor().replace(/"/g, "&quot;") + "\">Send it by email instead</a> — your message is already filled in.");
          done();
        });
    });
  }

  /* ---------- Password gate (assignments) ---------- */
  var gate = document.querySelector("[data-gate]");
  if (gate) {
    var KEY = "fa-assignments-unlocked", hash = gate.getAttribute("data-hash");
    var unlock = function () { gate.hidden = true; html.style.overflow = ""; if (lenis) lenis.start(); };
    var unlocked = false;
    try { unlocked = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
    if (unlocked) unlock();
    else {
      gate.hidden = false; html.style.overflow = "hidden"; if (lenis) lenis.stop();
      var gf = gate.querySelector("form"), inp = gate.querySelector("input"), err = gate.querySelector(".err");
      if (inp) inp.focus();
      gf.addEventListener("submit", function (e) {
        e.preventDefault();
        var val = inp.value || "";
        var check = (window.crypto && crypto.subtle && window.TextEncoder)
          ? crypto.subtle.digest("SHA-256", new TextEncoder().encode(val)).then(function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); })
          : Promise.resolve(null);
        check.then(function (h) {
          if (h && h === hash) { try { sessionStorage.setItem(KEY, "1"); } catch (e2) {} unlock(); }
          else { err.textContent = h ? "Incorrect password. Please try again." : "Please open this page over https to unlock it."; inp.select(); }
        });
      });
    }
  }
})();

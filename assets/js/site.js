/* Small progressive enhancements. Every page works without this file. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function motionOK() { return !reduceMotion.matches; }
  var ARROW = '<svg class="icon icon--ui" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* Horizontal swipe on an element. Calls onSwipe(-1) for left, (1) for right. */
  function onSwipe(el, handler) {
    var startX = null, startY = null;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      startX = e.clientX; startY = e.clientY;
    });
    el.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) handler(dx < 0 ? -1 : 1);
    });
    el.addEventListener("pointercancel", function () { startX = null; });
  }

  /* Hero photo stack ------------------------------------------------------ */
  function photoStack(root) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll(".photo-stack__img"));
    if (imgs.length < 2) return;
    var frame = root.querySelector(".photo-stack__frame");
    var caption = root.querySelector(".photo-stack__caption");
    var count = root.querySelector(".photo-stack__count");
    var controls = root.querySelector(".photo-stack__controls");
    var front = 0, busy = false;

    function render() {
      imgs.forEach(function (img, i) {
        var pos = (i - front + imgs.length) % imgs.length;
        img.setAttribute("data-pos", String(pos));
        if (pos === 0) img.removeAttribute("aria-hidden");
        else img.setAttribute("aria-hidden", "true");
        if (pos === 1) img.loading = "eager";
      });
      caption.textContent = imgs[front].getAttribute("data-caption");
      count.textContent = (front + 1) + " / " + imgs.length;
    }

    function go(step) {
      if (busy) return;
      var leaving = imgs[front];
      var next = function () {
        front = (front + step + imgs.length) % imgs.length;
        leaving.classList.remove("is-flung", "is-flung-back");
        render();
      };
      if (!motionOK()) { next(); return; }
      busy = true;
      leaving.classList.add(step > 0 ? "is-flung" : "is-flung-back");
      setTimeout(function () { next(); setTimeout(function () { busy = false; }, 120); }, 230);
    }

    root.querySelector("[data-stack-next]").addEventListener("click", function () { go(1); });
    root.querySelector("[data-stack-prev]").addEventListener("click", function () { go(-1); });
    frame.addEventListener("click", function () { go(1); });
    onSwipe(frame, function (dir) { go(dir < 0 ? 1 : -1); });

    controls.hidden = false;
    root.classList.add("is-ready");
    render();
  }

  /* Rally demo ------------------------------------------------------------ */
  function rallyDemo(root) {
    var days = [["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];
    var times = [["6", "6pm"], ["7", "7pm"], ["8", "8pm"]];
    var longDay = { fri: "Friday", sat: "Saturday", sun: "Sunday" };
    // Made-up answers from five mates. You are the sixth person.
    var mates = {
      Sam: ["fri-7", "sat-7", "sun-6"],
      Priya: ["sat-6", "sat-7", "sun-6", "sun-7"],
      Jordan: ["fri-7", "fri-8", "sat-7", "sun-6"],
      Mia: ["sat-8", "sun-6", "sun-7"],
      Leo: ["fri-7", "sat-7", "sat-8"]
    };
    var total = Object.keys(mates).length + 1;
    var mine = {};
    var slots = [];
    days.forEach(function (d) { times.forEach(function (t) { slots.push(d[0] + "-" + t[0]); }); });

    var grid = root.querySelector("[data-demo-grid]");
    var status = root.querySelector("[data-demo-status]");
    var lockBtn = root.querySelector("[data-demo-lock]");
    var poll = root.querySelector("[data-demo-poll]");
    var locked = root.querySelector("[data-demo-locked]");
    var cells = {};

    function label(slot) {
      var p = slot.split("-");
      return longDay[p[0]] + " " + p[1] + "pm";
    }
    function shortLabel(slot) {
      var p = slot.split("-");
      return p[0].charAt(0).toUpperCase() + p[0].slice(1) + " " + p[1] + "pm";
    }
    function free(slot) {
      var names = Object.keys(mates).filter(function (n) { return mates[n].indexOf(slot) !== -1; });
      if (mine[slot]) names.push("you");
      return names;
    }
    function ranking() {
      var best = [], max = 0;
      slots.forEach(function (s) {
        var c = free(s).length;
        if (c > max) { max = c; best = [s]; } else if (c === max && c > 0) best.push(s);
      });
      return { best: best, max: max };
    }

    // Build the grid: a corner, day headers, then a row per time.
    grid.appendChild(document.createElement("span"));
    days.forEach(function (d) {
      var h = document.createElement("span");
      h.className = "rally-demo__day"; h.textContent = d[1]; h.setAttribute("aria-hidden", "true");
      grid.appendChild(h);
    });
    times.forEach(function (t) {
      var th = document.createElement("span");
      th.className = "rally-demo__time"; th.textContent = t[1]; th.setAttribute("aria-hidden", "true");
      grid.appendChild(th);
      days.forEach(function (d) {
        var slot = d[0] + "-" + t[0];
        var b = document.createElement("button");
        b.type = "button";
        b.className = "rally-demo__cell";
        b.innerHTML = '<span class="rally-demo__count"></span><span class="rally-demo__tag">Best</span>';
        b.addEventListener("click", function () {
          if (mine[slot]) delete mine[slot]; else mine[slot] = true;
          update();
        });
        cells[slot] = b;
        grid.appendChild(b);
      });
    });

    function update() {
      var r = ranking();
      slots.forEach(function (s) {
        var c = free(s).length, b = cells[s];
        b.style.setProperty("--heat", String(c / total));
        b.querySelector(".rally-demo__count").textContent = c + "/" + total;
        b.setAttribute("aria-pressed", mine[s] ? "true" : "false");
        b.classList.toggle("is-best", r.best[0] === s);
        b.setAttribute("aria-label", label(s) + ": " + c + " of " + total + " free" +
          (r.best[0] === s ? ", best time" : ""));
      });
      var top = r.best[0];
      lockBtn.textContent = "Lock in " + shortLabel(top);
      var answered = Object.keys(mine).length > 0;
      if (r.best.length > 1) {
        status.textContent = shortLabel(r.best[0]) + " and " + shortLabel(r.best[1]) +
          " are tied on " + r.max + ". Your answer could decide it.";
      } else {
        status.textContent = shortLabel(top) + " suits the most people: " + r.max + " of " + total + "." +
          (answered ? "" : " Add your times to change it.");
      }
    }

    lockBtn.addEventListener("click", function () {
      var top = ranking().best[0];
      var names = free(top);
      var list = names.length > 1
        ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1]
        : names[0];
      root.querySelector("[data-demo-when]").textContent = label(top);
      root.querySelector("[data-demo-going]").textContent =
        names.length + " going: " + list.charAt(0).toUpperCase() + list.slice(1) + "." +
        (mine[top] ? "" : " You weren't free, so you're not counted.");
      poll.hidden = true;
      locked.hidden = false;
      root.classList.toggle("is-animated", motionOK());
      locked.focus();
    });
    root.querySelector("[data-demo-reset]").addEventListener("click", function () {
      mine = {};
      update();
      locked.hidden = true;
      poll.hidden = false;
      lockBtn.focus();
    });

    update();
    var fallback = document.querySelector("[data-rally-fallback]");
    if (fallback) fallback.hidden = true;
    root.hidden = false;
  }

  /* Post strip ------------------------------------------------------------ */
  function postStrip(root) {
    var track = root.querySelector("[data-strip-track]");
    var nav = root.querySelector(".post-strip__nav");
    var prev = root.querySelector("[data-strip-prev]");
    var next = root.querySelector("[data-strip-next]");
    function step() {
      var card = track.querySelector(".strip-card");
      return card ? card.getBoundingClientRect().width + 16 : 240;
    }
    function sync() {
      var max = track.scrollWidth - track.clientWidth - 2;
      nav.hidden = max <= 0;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }
    function move(dir) {
      track.scrollBy({ left: dir * step() * 2, behavior: motionOK() ? "smooth" : "auto" });
    }
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  /* Screenshot lightbox --------------------------------------------------- */
  function lightbox(groups) {
    var imgs = [];
    groups.forEach(function (g) {
      Array.prototype.forEach.call(g.querySelectorAll("img"), function (img) { imgs.push(img); });
    });
    if (!imgs.length || typeof HTMLDialogElement === "undefined") return;

    var dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Screenshot viewer");
    dlg.innerHTML =
      '<figure class="lightbox__figure"><img class="lightbox__img" alt=""><figcaption class="lightbox__caption"></figcaption></figure>' +
      '<div class="lightbox__bar">' +
      '<button type="button" class="round-button round-button--light round-button--back" data-lb-prev aria-label="Previous screenshot"></button>' +
      '<span class="lightbox__count" aria-live="polite"></span>' +
      '<button type="button" class="round-button round-button--light" data-lb-next aria-label="Next screenshot"></button>' +
      '<button type="button" class="lightbox__close" data-lb-close>Close</button>' +
      "</div>";
    document.body.appendChild(dlg);
    var big = dlg.querySelector(".lightbox__img");
    var cap = dlg.querySelector(".lightbox__caption");
    var counter = dlg.querySelector(".lightbox__count");
    ["[data-lb-prev]", "[data-lb-next]"].forEach(function (sel) {
      dlg.querySelector(sel).innerHTML = ARROW;
    });
    var index = 0;

    function show(i) {
      index = (i + imgs.length) % imgs.length;
      var src = imgs[index];
      big.src = src.currentSrc || src.src;
      big.alt = src.alt;
      big.width = src.naturalWidth || src.width;
      big.height = src.naturalHeight || src.height;
      var fc = src.closest("figure") && src.closest("figure").querySelector("figcaption");
      cap.textContent = fc ? fc.textContent : src.alt;
      counter.textContent = (index + 1) + " of " + imgs.length;
    }

    imgs.forEach(function (img, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zoom-trigger";
      btn.setAttribute("aria-label", "Enlarge screenshot: " + img.alt);
      img.parentNode.insertBefore(btn, img);
      btn.appendChild(img);
      btn.addEventListener("click", function () {
        show(i);
        dlg.showModal();
        dlg.classList.toggle("is-animated", motionOK());
      });
    });

    dlg.querySelector("[data-lb-prev]").addEventListener("click", function () { show(index - 1); });
    dlg.querySelector("[data-lb-next]").addEventListener("click", function () { show(index + 1); });
    dlg.querySelector("[data-lb-close]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    });
    onSwipe(dlg, function (dir) { show(index + (dir < 0 ? 1 : -1)); });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-photo-stack]"), photoStack);
    Array.prototype.forEach.call(document.querySelectorAll("[data-rally-demo]"), rallyDemo);
    Array.prototype.forEach.call(document.querySelectorAll("[data-post-strip]"), postStrip);
    var groups = document.querySelectorAll("[data-lightbox]");
    if (groups.length) lightbox(Array.prototype.slice.call(groups));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

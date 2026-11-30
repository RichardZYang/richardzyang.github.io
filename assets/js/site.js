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

  /* Tiny tween helper (no animation library needed) ----------------------- */
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) { var c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function tween(dur, update, ease) {
    ease = ease || easeInOut;
    return new Promise(function (resolve) {
      var start = null;
      function frame(now) {
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / dur);
        update(ease(t));
        if (t < 1) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Mini Richard ---------------------------------------------------------- */
  function miniMe(root) {
    var svg = root.querySelector("svg");
    var head = root.querySelector(".mm-head");
    var eyes = root.querySelector(".mm-eyes");
    var pupils = root.querySelector(".mm-pupils");
    var arm = root.querySelector(".mm-arm");
    var mouth = root.querySelector(".mm-mouth");
    var mouthOpen = root.querySelector(".mm-mouth-open");
    var flash = root.querySelector(".mm-flash");
    var props = {};
    Array.prototype.forEach.call(root.querySelectorAll("[data-prop]"), function (g) { props[g.getAttribute("data-prop")] = g; });

    var active = true, waving = false, blinkTimer = null, reactTimer = null;
    var restGaze = { x: 0.5, y: -1 };       // glancing up at the photos
    var gaze = { x: restGaze.x, y: restGaze.y }, target = { x: restGaze.x, y: restGaze.y };
    var lastPointer = 0, rafId = null;

    function setPupils(x, y) { pupils.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")"); }
    function setArm(a) { arm.setAttribute("transform", a ? "rotate(" + a.toFixed(1) + " 91 109)" : ""); }
    function setHead(a) { head.setAttribute("transform", a ? "rotate(" + a.toFixed(2) + " 60 84)" : ""); }
    function setMouth(open) { mouth.style.opacity = open ? 0 : 1; mouthOpen.style.opacity = open ? 1 : 0; }
    setPupils(gaze.x, gaze.y);

    // Eyes follow the pointer, a couple of units at most.
    function loop() {
      rafId = null;
      if (!active) return;
      if (Date.now() - lastPointer > 4000) { target.x = restGaze.x; target.y = restGaze.y; }
      gaze.x = lerp(gaze.x, target.x, 0.18);
      gaze.y = lerp(gaze.y, target.y, 0.18);
      setPupils(gaze.x, gaze.y);
      if (Math.abs(gaze.x - target.x) > 0.01 || Math.abs(gaze.y - target.y) > 0.01) rafId = requestAnimationFrame(loop);
    }
    function kick() { if (!rafId && active && motionOK()) rafId = requestAnimationFrame(loop); }
    function onPointer(e) {
      if (!active || !motionOK()) return;
      var r = svg.getBoundingClientRect();
      var cx = r.left + r.width * (80 / 140), cy = r.top + r.height * (62 / 128); // between the eyes
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1;
      var reach = Math.min(1, d / 260);
      target.x = (dx / d) * 1.9 * reach;
      target.y = (dy / d) * 1.3 * reach;
      lastPointer = Date.now();
      kick();
    }
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    // Blinking, now and then.
    function blink() {
      return tween(150, function (t) {
        var s = 1 - 0.9 * Math.sin(t * Math.PI);
        eyes.setAttribute("transform", "translate(0 57.4) scale(1 " + s.toFixed(3) + ") translate(0 -57.4)");
      }, function (t) { return t; }).then(function () { eyes.removeAttribute("transform"); });
    }
    function scheduleBlink() {
      clearTimeout(blinkTimer);
      if (!active || !motionOK()) return;
      blinkTimer = setTimeout(function () {
        blink().then(function () {
          if (Math.random() < 0.2) return new Promise(function (r) { setTimeout(r, 120); }).then(blink);
        }).then(scheduleBlink);
      }, 2600 + Math.random() * 3800);
    }

    // A wave: raise, two small shakes, lower.
    function wave() {
      if (waving) return;
      waving = true;
      setMouth(true);
      if (!motionOK()) {
        setArm(-145);
        setTimeout(function () { setArm(0); setMouth(false); waving = false; }, 1100);
        return;
      }
      target.x = 0; target.y = 0; lastPointer = Date.now(); kick();
      var a = 0;
      tween(320, function (t) { a = lerp(0, -150, t); setArm(a); setHead(lerp(0, -3, t)); }, easeOutBack)
        .then(function () { return tween(170, function (t) { setArm(lerp(-150, -128, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-128, -152, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-152, -130, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-130, -148, t)); }); })
        .then(function () { return tween(380, function (t) { setArm(lerp(-148, 0, t)); setHead(lerp(-3, 0, t)); }); })
        .then(function () { setArm(0); setHead(0); setMouth(false); waving = false; });
    }
    root.setAttribute("role", "button");
    root.setAttribute("tabindex", "0");
    root.setAttribute("aria-label", "Mini Richard, an illustrated me. Press to wave hello.");
    root.addEventListener("click", wave);
    root.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wave(); }
    });

    // React to the photo in front: show its prop, with a small gesture.
    function showProp(name) {
      Object.keys(props).forEach(function (k) {
        props[k].classList.toggle("is-on", k === name);
        props[k].removeAttribute("transform");
      });
    }
    function react(name) {
      var g = props[name];
      if (!g || !active || !motionOK()) return;
      target.x = restGaze.x; target.y = restGaze.y - 0.3; lastPointer = 0; kick();
      if (!waving) tween(520, function (t) { setHead(Math.sin(t * Math.PI) * 4); });
      if (name === "sport") {
        tween(700, function (t) {
          var y = -16 * Math.abs(Math.cos(t * Math.PI * 1.5)) * (1 - t);
          g.setAttribute("transform", "translate(0 " + y.toFixed(2) + ")");
        }, function (t) { return t; });
      } else if (name === "cap") {
        tween(420, function (t) {
          g.setAttribute("transform", "translate(0 " + lerp(-14, 0, t).toFixed(2) + ")");
        }, easeOutBack);
      } else if (name === "camera") {
        tween(300, function (t) {
          var s = lerp(0.82, 1, t);
          g.setAttribute("transform", "translate(51 114) scale(" + s.toFixed(3) + ") translate(-51 -114)");
        }, easeOutBack).then(function () {
          return tween(380, function (t) { flash.setAttribute("opacity", (Math.sin(t * Math.PI) * 0.9).toFixed(2)); });
        });
      }
    }
    var api = {
      show: function (name, animate) {
        showProp(name);
        clearTimeout(reactTimer);
        if (animate) reactTimer = setTimeout(function () { react(name); }, 180); // only the photo you settle on
      }
    };

    // Rest when the hero is off screen or the tab is hidden.
    function setActive(on) {
      active = on && !document.hidden;
      if (active) { scheduleBlink(); kick(); } else { clearTimeout(blinkTimer); }
    }
    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting; setActive(visible);
      }).observe(root);
    }
    document.addEventListener("visibilitychange", function () { setActive(visible); });
    reduceMotion.addEventListener && reduceMotion.addEventListener("change", function () { setPupils(restGaze.x, restGaze.y); setActive(visible); });
    setActive(true);
    return api;
  }

  /* Hero photo stack ------------------------------------------------------ */
  function photoStack(root) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll(".photo-stack__img"));
    if (imgs.length < 2) return;
    var frame = root.querySelector(".photo-stack__frame");
    var caption = root.querySelector(".photo-stack__caption");
    var count = root.querySelector(".photo-stack__count");
    var controls = root.querySelector(".photo-stack__controls");
    var meEl = root.querySelector("[data-mini-me]");
    var me = meEl ? miniMe(meEl) : null;
    var n = imgs.length, front = 0;

    // One source of truth: the index. Photo order, caption, counter and the
    // avatar's prop are all set from it in the same step.
    function render() {
      imgs.forEach(function (img, i) {
        var pos = (i - front + n) % n;
        img.setAttribute("data-pos", String(pos));
        if (pos === 0) img.removeAttribute("aria-hidden"); else img.setAttribute("aria-hidden", "true");
        if (pos <= 1) img.loading = "eager";
      });
      caption.textContent = imgs[front].getAttribute("data-caption");
      count.textContent = (front + 1) + " / " + n;
    }

    function animateCard(img, frames) {
      img.getAnimations().forEach(function (a) { a.cancel(); });
      img.classList.add("is-animating");
      var anim = img.animate(frames, { duration: 440, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
      anim.onfinish = anim.oncancel = function () { img.classList.remove("is-animating"); };
    }

    function go(step, fromTransform) {
      imgs.forEach(function (img) { img.getAnimations().forEach(function (a) { a.cancel(); }); img.style.transform = ""; img.classList.remove("is-dragging"); });
      var leaving = imgs[front];
      front = (front + step + n) % n;
      render();
      if (me) me.show(imgs[front].getAttribute("data-prop"), true);
      if (!motionOK()) return;
      if (step > 0) {
        animateCard(leaving, [
          { transform: fromTransform || "scale(0.9)", opacity: 1 },
          { transform: "translate(-4%, -1%) rotate(-5deg) scale(0.88)", opacity: 0, offset: 0.45 },
          { transform: "scale(0.84)", opacity: 0 }
        ]);
      } else {
        var entering = imgs[front];
        animateCard(entering, [
          { transform: "translate(4%, -1%) rotate(5deg) scale(0.88)", opacity: 0 },
          { transform: "scale(0.9)", opacity: 1 }
        ]);
      }
    }

    // Drag or swipe the front card. Vertical scrolling is left to the browser.
    var drag = null, suppressClick = false;
    frame.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId, moved: false };
    });
    frame.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // a scroll
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        try { frame.setPointerCapture(e.pointerId); } catch (err) {}
      }
      drag.dx = dx;
      if (!motionOK()) return;
      var w = frame.clientWidth, max = w * 0.025;
      var vis = max * Math.tanh(dx / (max * 4)); // gentle resistance keeps the card in bounds
      var card = imgs[front];
      card.classList.add("is-dragging");
      card.style.transform = "translateX(" + vis.toFixed(1) + "px) rotate(" + (vis / w * 20).toFixed(2) + "deg) scale(0.9)";
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      var card = imgs[front];
      if (!d.moved) return;
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      if (Math.abs(d.dx) > 40) {
        go(d.dx < 0 ? 1 : -1, card.style.transform || null);
      } else {
        card.classList.remove("is-dragging");
        card.style.transform = "";
      }
    }
    frame.addEventListener("pointerup", endDrag);
    frame.addEventListener("pointercancel", function (e) {
      if (!drag) return;
      drag = null;
      imgs[front].classList.remove("is-dragging");
      imgs[front].style.transform = "";
    });
    frame.addEventListener("click", function () { if (!suppressClick) go(1); });
    imgs.forEach(function (img) { img.draggable = false; });

    root.querySelector("[data-stack-next]").addEventListener("click", function () { go(1); });
    root.querySelector("[data-stack-prev]").addEventListener("click", function () { go(-1); });
    controls.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });

    controls.hidden = false;
    root.classList.add("is-ready");
    render();
    if (me) me.show(imgs[front].getAttribute("data-prop"), false);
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
    var groups = document.querySelectorAll("[data-lightbox]");
    if (groups.length) lightbox(Array.prototype.slice.call(groups));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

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
  // A round scene badge with me popping out of the top. The scene, outfit and
  // prop follow the photo in front; a click plays that scene's trick.
  function miniMe(root) {
    var svg = root.querySelector("svg");
    var badge = root.querySelector(".mm2-badge");
    var chars = Array.prototype.slice.call(root.querySelectorAll(".mm2-char"));
    var head = root.querySelector(".mm-head");
    var eyes = root.querySelector(".mm-eyes");
    var pupils = root.querySelector(".mm-pupils");
    var arm = root.querySelector(".mm-arm");
    var mouth = root.querySelector(".mm-mouth");
    var mouthOpen = root.querySelector(".mm-mouth-open");
    var ball = root.querySelector(".mm2-ball__body");
    var ballShadow = root.querySelector(".mm2-ball ellipse");
    var cap = root.querySelector(".mm2-cap");
    var camera = root.querySelector(".mm2-camera");
    var sparkles = root.querySelector(".mm2-sparkles");
    var confettiG = root.querySelector(".mm2-confetti");
    var bubble = root.querySelector(".mm2-bubble");
    var toggles = Array.prototype.slice.call(root.querySelectorAll("[data-on]"));
    var NS = "http://www.w3.org/2000/svg";
    var LINES = { busan: "G'day!", football: "Who's in?", graduation: "Hats off!" };

    var scene = root.getAttribute("data-scene") || "busan";
    var active = true, busy = false, blinkTimer = null, reactTimer = null, bubbleTimer = null;
    var restGaze = { x: 0.5, y: -1 };
    var gaze = { x: restGaze.x, y: restGaze.y }, target = { x: restGaze.x, y: restGaze.y };
    var lastPointer = 0, rafId = null, lift = 0;

    function setPupils(x, y) { pupils.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")"); }
    function setArm(a) { arm.setAttribute("transform", a ? "rotate(" + a.toFixed(1) + " 91 109)" : ""); }
    function setHead(a) { head.setAttribute("transform", a ? "rotate(" + a.toFixed(2) + " 60 84)" : ""); }
    function setMouth(open) { mouth.style.opacity = open ? 0 : 1; mouthOpen.style.opacity = open ? 1 : 0; }
    function setChars(dy) { chars.forEach(function (g) { g.setAttribute("transform", "translate(20 " + (10 + dy).toFixed(2) + ")"); }); }
    function setFlip(s) { badge.setAttribute("transform", s === 1 ? "" : "translate(80 0) scale(" + Math.max(s, 0.001).toFixed(3) + " 1) translate(-80 0)"); }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    setPupils(gaze.x, gaze.y);

    // Idle: breathing, and eyes that follow the pointer.
    function loop(now) {
      rafId = null;
      if (!active || !motionOK()) return;
      if (Date.now() - lastPointer > 4000) { target.x = restGaze.x; target.y = restGaze.y; }
      gaze.x = lerp(gaze.x, target.x, 0.16);
      gaze.y = lerp(gaze.y, target.y, 0.16);
      setPupils(gaze.x, gaze.y);
      setChars(Math.sin(now / 700) * 0.8 + lift);
      rafId = requestAnimationFrame(loop);
    }
    function kick() { if (!rafId && active && motionOK()) rafId = requestAnimationFrame(loop); }
    function onPointer(e) {
      if (!active || !motionOK()) return;
      var r = svg.getBoundingClientRect();
      var cx = r.left + r.width * (80 / 160), cy = r.top + r.height * (72 / 176);
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1;
      var reach = Math.min(1, d / 260);
      target.x = (dx / d) * 1.9 * reach;
      target.y = (dy / d) * 1.3 * reach;
      lastPointer = Date.now();
    }
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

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
        blink().then(function () { if (Math.random() < 0.2) return wait(120).then(blink); }).then(scheduleBlink);
      }, 2600 + Math.random() * 3800);
    }

    // Speech bubble
    function say(text, ms) {
      clearTimeout(bubbleTimer);
      bubble.textContent = text;
      bubble.classList.add("is-on");
      bubbleTimer = setTimeout(function () { bubble.classList.remove("is-on"); }, ms || 1800);
    }

    // Confetti
    var COLOURS = ["#2c5a4b", "#c9a24a", "#ef8a5b", "#93cde6", "#e39a7e", "#4f7a43"];
    var bits = [];
    for (var i = 0; i < 22; i++) {
      var rct = document.createElementNS(NS, "rect");
      rct.setAttribute("width", i % 3 ? "3.2" : "2.2");
      rct.setAttribute("height", i % 3 ? "5" : "2.2");
      rct.setAttribute("rx", i % 3 ? ".6" : "1.1");
      rct.setAttribute("fill", COLOURS[i % COLOURS.length]);
      rct.setAttribute("opacity", "0");
      confettiG.appendChild(rct);
      bits.push(rct);
    }
    function confetti(ox, oy) {
      var conf = bits.map(function (el, i) {
        var a = -Math.PI / 2 + (i / bits.length - 0.5) * 2.6 + (Math.random() - 0.5) * 0.4;
        var v = 55 + Math.random() * 45;
        return { el: el, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: (Math.random() - 0.5) * 900 };
      });
      return tween(1300, function (t) {
        conf.forEach(function (c) {
          var x = ox + c.vx * t * 1.3, y = oy + c.vy * t * 1.3 + 150 * t * t;
          c.el.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + (c.spin * t).toFixed(0) + ")");
          c.el.setAttribute("opacity", t < 0.7 ? "1" : ((1 - t) / 0.3).toFixed(2));
        });
      }, function (t) { return t; }).then(function () { bits.forEach(function (b) { b.setAttribute("opacity", "0"); }); });
    }

    // Wave (the Busan trick, and the reduced-motion pose for every scene)
    function wave() {
      return tween(300, function (t) { setArm(lerp(0, -150, t)); setHead(lerp(0, -4, t)); }, easeOutBack)
        .then(function () { return tween(170, function (t) { setArm(lerp(-150, -126, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-126, -152, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-152, -128, t)); }); })
        .then(function () { return tween(170, function (t) { setArm(lerp(-128, -148, t)); }); })
        .then(function () { return tween(360, function (t) { setArm(lerp(-148, 0, t)); setHead(lerp(-4, 0, t)); }); });
    }

    // Keepy-uppies off the head
    var BALL = { x: 38, y: 147 }, TOP = { x: 80, y: 26 };
    function setBall(x, y, r) {
      ball.setAttribute("transform", "translate(" + (x - BALL.x).toFixed(1) + " " + (y - BALL.y).toFixed(1) + ") rotate(" + r.toFixed(0) + " " + BALL.x + " " + BALL.y + ")");
      ballShadow.setAttribute("opacity", (0.25 * Math.max(0, 1 - (BALL.y - y) / 60)).toFixed(2));
    }
    function header(t0) {
      setHead(-5); lift = -2;
      return tween(320, function (t) {
        var y = TOP.y - 30 * Math.sin(t * Math.PI);
        setBall(TOP.x, y, t0 + t * 200);
        if (t > 0.25) { setHead(lerp(-5, 0, (t - 0.25) / 0.75)); lift = lerp(-2, 0, t); }
      }, function (t) { return t; });
    }
    function keepyUppy() {
      return tween(420, function (t) {
        setBall(lerp(BALL.x, TOP.x, t), lerp(BALL.y, TOP.y, t) - 40 * Math.sin(t * Math.PI), t * 360);
      }, function (t) { return t; })
        .then(function () { return header(360); })
        .then(function () { return header(560); })
        .then(function () { return header(760); })
        .then(function () {
          return tween(520, function (t) {
            var x = lerp(TOP.x, BALL.x, t), y = lerp(TOP.y, BALL.y, t * t);
            setBall(x, y - 18 * Math.sin(t * Math.PI), 960 + t * 300);
          }, function (t) { return t; });
        })
        .then(function () { return tween(260, function (t) { setBall(BALL.x, BALL.y - 7 * Math.sin(t * Math.PI), 0); }); })
        .then(function () { ball.removeAttribute("transform"); ballShadow.setAttribute("opacity", ".25"); lift = 0; setHead(0); });
    }

    // Fit check: the badge spins and comes back in the next outfit.
    var FITS = ["Cosy hoodie", "Varsity jacket", "Red track jacket", "All black"];
    var fit = 0;
    function sparkle() {
      return tween(620, function (t) {
        sparkles.setAttribute("opacity", Math.sin(t * Math.PI).toFixed(2));
        var s = lerp(0.5, 1.25, t);
        sparkles.setAttribute("transform", "translate(80 100) scale(" + s.toFixed(2) + ") translate(-80 -100)");
      }, function (t) { return t; }).then(function () { sparkles.setAttribute("opacity", "0"); });
    }
    function fitCheck() {
      fit = (fit + 1) % FITS.length;
      if (!motionOK()) { apply(scene); return Promise.resolve(); }
      return tween(170, function (t) { setFlip(1 - t); lift = -4 * t; }, function (t) { return t * t; })
        .then(function () { apply(scene); sparkle(); return tween(380, function (t) { setFlip(t); lift = -4 * (1 - t); }, easeOutBack); })
        .then(function () { setFlip(1); lift = 0; return tween(300, function (t) { setHead(Math.sin(t * Math.PI * 2) * 3); }); });
    }

    // Cap toss, with confetti
    function capToss() {
      confetti(80, 40);
      return tween(560, function (t) {
        cap.setAttribute("transform", "translate(0 " + (-110 * t * (2 - t)).toFixed(1) + ") rotate(" + (t * 400).toFixed(0) + " 60 26)");
      }, function (t) { return t; })
        .then(function () {
          return tween(640, function (t) {
            cap.setAttribute("transform", "translate(0 " + lerp(-110, 0, t * t).toFixed(1) + ") rotate(" + lerp(400, 720, t).toFixed(0) + " 60 26)");
          }, function (t) { return t; });
        })
        .then(function () {
          cap.removeAttribute("transform");
          return tween(260, function (t) { lift = Math.sin(t * Math.PI) * 2; setHead(Math.sin(t * Math.PI) * 3); });
        })
        .then(function () { lift = 0; setHead(0); });
    }

    function trick() {
      if (busy) return;
      busy = true;
      setMouth(true);
      var done = function () { setMouth(false); setArm(0); setHead(0); busy = false; };
      if (scene === "sneakers") {
        say("Fit check: " + FITS[(fit + 1) % FITS.length], 1600);
        fitCheck().then(function () { setTimeout(done, motionOK() ? 0 : 900); }, done);
        return;
      }
      say(LINES[scene] || "Hey!");
      if (!motionOK()) { setArm(-145); setTimeout(done, 1400); return; }
      target.x = 0; target.y = 0; lastPointer = Date.now();
      var run = scene === "football" ? keepyUppy() : scene === "graduation" ? capToss() : wave();
      if (scene === "busan") confetti(112, 72);
      run.then(done, done);
    }
    root.setAttribute("role", "button");
    root.setAttribute("tabindex", "0");
    root.setAttribute("aria-label", "Mini Richard, an illustrated me. Press for a trick, or a change of outfit on the sneaker photo.");
    root.addEventListener("click", trick);
    root.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); trick(); }
    });

    // Scene changes: the badge flips like a coin and comes back in the new scene.
    function apply(name) {
      scene = name;
      root.setAttribute("data-scene", name);
      toggles.forEach(function (el) {
        var f = el.getAttribute("data-fit");
        el.classList.toggle("is-on", (" " + el.getAttribute("data-on") + " ").indexOf(" " + name + " ") !== -1 && (f === null || Number(f) === fit));
      });
      [ball, cap, camera].forEach(function (el) { el.removeAttribute("transform"); });
    }
    var flipping = false, pending = scene;
    function flipTo(name) {
      pending = name;
      if (flipping) return;
      flipping = true;
      tween(150, function (t) { setFlip(1 - t); }, function (t) { return t * t; })
        .then(function () { apply(pending); return tween(340, function (t) { setFlip(t); }, easeOutBack); })
        .then(function () { setFlip(1); flipping = false; if (pending !== scene) flipTo(pending); });
    }
    function react() {
      if (!active || !motionOK() || busy) return;
      tween(420, function (t) { lift = -5 * Math.sin(t * Math.PI); });
      if (scene === "graduation") tween(420, function (t) { cap.setAttribute("transform", "translate(0 " + lerp(-16, 0, t).toFixed(2) + ")"); }, easeOutBack);
      if (scene === "football") tween(600, function (t) { setBall(BALL.x, BALL.y - 14 * Math.abs(Math.cos(t * Math.PI * 1.5)) * (1 - t), 0); }, function (t) { return t; });
    }
    var api = {
      show: function (name, animate) {
        if (!name) return;
        clearTimeout(reactTimer);
        if (!animate || !motionOK() || busy) { apply(name); setFlip(1); return; }
        if (name === scene && !flipping) return;
        flipTo(name);
        reactTimer = setTimeout(react, 560);
      }
    };

    function setActive(on) {
      active = on && !document.hidden;
      if (active) { scheduleBlink(); kick(); } else { clearTimeout(blinkTimer); }
    }
    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; setActive(visible); }).observe(root);
    }
    document.addEventListener("visibilitychange", function () { setActive(visible); });
    reduceMotion.addEventListener && reduceMotion.addEventListener("change", function () { setPupils(restGaze.x, restGaze.y); setChars(0); setActive(visible); });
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
      if (me) me.show(imgs[front].getAttribute("data-scene"), true);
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
    if (me) me.show(imgs[front].getAttribute("data-scene"), false);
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

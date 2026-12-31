(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "Daylight" : "No clocks"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("slot-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["ru", "#rules"], ["ma", "#machines"], ["nu", "#numbers"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* a slot machine with an honest mode: it always celebrates a payout, even one smaller than the bet, until you ask it to tell the truth */
  (function () {
    var c = document.getElementById("sm-c"); if (!c) return;
    var g = c.getContext("2d"), W = 480, H = 250, out = document.getElementById("sm-o"), go = document.getElementById("sm-g"), many = document.getElementById("sm-m"), truth = document.getElementById("sm-t"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var STRIP = ["bell", "blank", "cherry", "bar", "plum", "blank", "seven", "blank", "cherry", "plum"], N = STRIP.length, RH = 84, BET = 20, START = 1000;
    var pos = [0, 4.5, 6], stopAt = null, t0 = 0, raf = 0, ac = null, busy = false, res = 0, credits = START, party = 0, ahead = 0, spins = 0, glow = 0;
    /* what a spin pays, and how often. It averages about 88 percent of the bet. */
    var PAY = [[.68, [0]], [.86, [4, 8, 8, 12, 14, 16]], [.97, [30, 40, 60]], [.99, [150]], [1, [800]]];
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function deal() { var r = Math.random(); for (var i = 0; i < PAY.length; i++) if (r < PAY[i][0]) return pick(PAY[i][1]); return 0; }
    function el(i, t) { document.getElementById(i).textContent = t; }
    function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+$)/g, ","); }
    function board() { el("sm-1", fmt(party)); el("sm-2", fmt(ahead)); el("sm-3", (credits - START > 0 ? "+" : credits < START ? "-" : "") + fmt(Math.abs(credits - START))); }
    function tone(f, t, d, v, type) { if (!ac) return; var o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = type || "triangle"; o.frequency.value = f; a.gain.setValueAtTime(.0001, s); a.gain.exponentialRampToValueAtTime(v, s + .01); a.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(a); a.connect(ac.destination); o.start(s); o.stop(s + d + .03); }
    function yay(big) { var s = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1568]; if (big) s = s.concat([1046.5, 1318.5, 1568, 2093]); s.forEach(function (f, i) { tone(f, i * .085, .34, .09); tone(f * 2, i * .085, .18, .03, "sine"); }); }
    function boo() { tone(155.6, 0, .32, .1, "sawtooth"); tone(110, .24, .6, .1, "sawtooth"); }
    function tock(i) { tone(120 + i * 14, 0, .09, .14, "square"); }
    function sym(k, x, y) {
      g.save(); g.translate(x, y); g.lineWidth = 3; g.strokeStyle = "#1c1410"; g.lineJoin = "round";
      if (k === "cherry") { g.beginPath(); g.moveTo(-14, 12); g.quadraticCurveTo(-6, -14, 14, -26); g.quadraticCurveTo(12, -8, 16, 8); g.stroke(); g.fillStyle = "#c8202b"; [[-15, 15], [16, 13]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 13, 0, 7); g.fill(); g.stroke(); }); g.fillStyle = "#2f7a3b"; g.beginPath(); g.ellipse(25, -25, 12, 6, .3, 0, 7); g.fill(); g.stroke(); }
      if (k === "plum") { g.fillStyle = "#5b3a8e"; g.beginPath(); g.ellipse(0, 4, 21, 25, .15, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(2, -20); g.quadraticCurveTo(-5, -2, 2, 18); g.stroke(); g.fillStyle = "#2f7a3b"; g.beginPath(); g.ellipse(11, -25, 11, 5, -.4, 0, 7); g.fill(); g.stroke(); }
      if (k === "bell") { g.fillStyle = "#e0a526"; g.beginPath(); g.moveTo(-27, 18); g.quadraticCurveTo(-17, 8, -16, -8); g.quadraticCurveTo(-14, -27, 0, -28); g.quadraticCurveTo(14, -27, 16, -8); g.quadraticCurveTo(17, 8, 27, 18); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 24, 6, 0, 7); g.fill(); g.stroke(); }
      if (k === "bar") { g.fillStyle = "#1c1410"; g.fillRect(-46, -17, 92, 34); g.fillStyle = "#f5ecd8"; g.font = '400 27px "Ultra","Rockwell Extra Bold",Rockwell,Georgia,serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BAR", 0, 1); }
      if (k === "seven") { g.fillStyle = "#c8202b"; g.font = '400 62px "Ultra","Rockwell Extra Bold",Rockwell,Georgia,serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("7", 0, 3); g.fillText("7", 0, 3); }
      g.restore();
    }
    function draw() {
      g.fillStyle = "#1c1410"; g.fillRect(0, 0, W, H);
      for (var r = 0; r < 3; r++) {
        var x = 12 + r * 156, w = 144; g.save(); g.beginPath(); g.rect(x, 12, w, H - 24); g.clip(); g.fillStyle = "#f5ecd8"; g.fillRect(x, 12, w, H - 24);
        var b = Math.floor(pos[r]), f = pos[r] - b; for (var k = -2; k < 3; k++) sym(STRIP[(((b + k) % N) + N) % N], x + w / 2, H / 2 - (k - f) * RH);
        var s = g.createLinearGradient(0, 12, 0, H - 12); s.addColorStop(0, "rgba(28,20,16,.78)"); s.addColorStop(.3, "rgba(28,20,16,0)"); s.addColorStop(.7, "rgba(28,20,16,0)"); s.addColorStop(1, "rgba(28,20,16,.78)"); g.fillStyle = s; g.fillRect(x, 12, w, H - 24); g.restore();
      }
      g.fillStyle = "#c8202b"; g.fillRect(0, H / 2 - 2, 12, 4); g.fillRect(W - 12, H / 2 - 2, 12, 4); g.globalAlpha = .55; g.fillRect(12, H / 2 - 1, W - 24, 2); g.globalAlpha = 1;
      if (glow > 0) { g.strokeStyle = "rgba(255,196,46," + Math.min(1, glow) + ")"; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }
    }
    function face(k) { var a = []; STRIP.forEach(function (s, i) { if (s === k) a.push(i); }); return pick(a); }
    function line(p) {
      if (p >= 800) return ["seven", "seven", "seven"]; if (p >= 150) return ["bell", "bell", "bell"]; if (p >= 30) { var k = pick(["bar", "plum", "cherry"]); return [k, k, k]; }
      if (p > 0) return ["cherry", "cherry", pick(["bar", "bell", "blank", "plum"])];
      return pick([["seven", "seven", "blank"], ["bar", "plum", "bell"], ["blank", "bar", "plum"], ["bell", "bell", "blank"], ["plum", "blank", "cherry"], ["bar", "blank", "seven"]]);
    }
    function score(p) { spins++; credits += p - BET; if (p > 0) party++; if (p > BET) ahead++; }
    function done() {
      busy = false; go.disabled = many.disabled = false; score(res); board(); var honest = truth.checked, lost = BET - res;
      if (res === 0) { out.textContent = "Nothing. Listen to how quiet it is."; return; }
      if (res < BET) { if (honest) { boo(); out.textContent = "It paid " + res + ". You bet " + BET + ". That's a loss of " + lost + "."; } else { glow = 1.6; yay(); out.textContent = "WINNER! " + res + " CREDITS! (You bet " + BET + ".)"; } }
      else { glow = 1.6; yay(res > 100); out.textContent = honest ? "It paid " + res + ". You're " + (res - BET) + " ahead on this one." : "WINNER! " + res + " CREDITS!"; }
      fade();
    }
    function fade() { if (glow <= 0) return; glow -= .03; draw(); requestAnimationFrame(fade); }
    function tick(now) {
      raf = 0; if (!t0) t0 = now; var t = (now - t0) / 1000, all = true;
      for (var r = 0; r < 3; r++) { var end = .7 + r * .45; if (t < end) { pos[r] = stopAt[r] + (end - t) * 17; all = false; } else if (pos[r] !== stopAt[r]) { pos[r] = stopAt[r]; tock(r); } }
      draw(); if (!all) raf = requestAnimationFrame(tick); else done();
    }
    function sound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
    go.addEventListener("click", function () {
      if (busy) return; sound(); busy = true; go.disabled = many.disabled = true; glow = 0; res = deal(); stopAt = line(res).map(face); out.textContent = "The chip has already decided."; t0 = 0;
      if (calm) { pos = stopAt.slice(); draw(); done(); } else raf = requestAnimationFrame(tick);
    });
    many.addEventListener("click", function () { if (busy) return; var a = party, b = ahead, d = credits; for (var i = 0; i < 100; i++) score(deal()); board(); var n = credits - d; out.textContent = "100 spins. It celebrated " + (party - a) + " times. You came out ahead on " + (ahead - b) + ". Overall you " + (n < 0 ? "lost " + fmt(-n) : n > 0 ? "won " + fmt(n) : "broke even") + (n ? " credits." : "."); });
    truth.addEventListener("change", function () { out.textContent = truth.checked ? "From now on a loss sounds like a loss." : "Back to normal. Any payout is a party."; });
    if (document.fonts && document.fonts.load) document.fonts.load('400 27px "Ultra"').then(draw, draw); draw(); board();
  })();

  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }

  /* search: built for people who can't name the thing. Loads its text on first use. */
  (function () {
    var q = $("fq"), out = $("fo"), wall = $("fn"), say = $("fs"), rnd = $("fr"), data = null, wait = null;
    if (!q) return;
    var STOP = {}; "a an the of in on at to is it its was were are be do does did and or that this there thing things what why how when who where which my i you they he she so with for from slot slots machine machines some something one have has had like about because can".split(" ").forEach(function (w) { STOP[w] = 1; });
    function stem(w) { return w.replace(/'s$/, "").replace(/(ing|ed|es|s)$/, function (m) { return w.length - m.length > 2 ? "" : m; }); }
    function words(s) { return norm(s).replace(/[^a-z0-9']+/g, " ").trim().split(" ").filter(Boolean); }
    function load() {
      if (!wait) wait = fetch("/finds.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        d.forEach(function (x) { x.h = words(x.heading).map(stem); x.a = words(x.also).map(stem); x.t = words(x.text).map(stem); }); data = d; return d;
      }).catch(function (e) { wait = null; throw e; });
      return wait;
    }
    function hit(list, w) { var n = 0; for (var i = 0; i < list.length; i++) if (list[i] === w || (w.length > 3 && list[i].indexOf(w) === 0)) n++; return n; }
    function find(text) {
      var raw = words(text), ws = raw.filter(function (w) { return !STOP[w]; }); if (!ws.length) ws = raw; ws = ws.map(stem);
      if (!ws.length) return [];
      var df = ws.map(function (w) { return data.filter(function (x) { return hit(x.h, w) || hit(x.a, w) || hit(x.t, w); }).length; });
      return data.map(function (x) {
        var s = 0, got = 0;
        ws.forEach(function (w, i) { var v = 9 * Math.min(1, hit(x.h, w)) + 8 * Math.min(1, hit(x.a, w)) + Math.min(3, hit(x.t, w)); if (v) { got++; s += v * Math.log(1 + data.length / df[i]); } });
        return { x: x, s: s * Math.pow(got / ws.length, 1.5), ws: ws };
      }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; }).filter(function (r, i, l) { return i < 2 || r.s > l[0].s * 0.3; }).slice(0, 6);
    }
    window.slotFind = function (t) { return load().then(function () { return find(t).map(function (r) { return { heading: r.x.heading, url: r.x.url }; }); }); };
    function snip(r) {
      var ss = r.x.text.match(/[^.?!]+[.?!]*/g) || [r.x.text], best = 0, top = -1;
      ss.forEach(function (t, i) { var ts = words(t).map(stem), n = r.ws.filter(function (w) { return hit(ts, w); }).length; if (n > top) { top = n; best = i; } });
      var t = ss.slice(best, best + 2).join("").trim(); return t.length > 190 ? t.slice(0, 187).replace(/\s\S*$/, "") + "..." : t;
    }
    function put(el, text, ws) { text.split(/(\s+)/).forEach(function (p) { var w = words(p).map(stem)[0]; if (w && ws.some(function (k) { return hit([w], k); })) { var m = document.createElement("mark"); m.textContent = p; el.appendChild(m); } else el.appendChild(document.createTextNode(p)); }); }
    function show() {
      var t = q.value.trim();
      if (!t) { out.hidden = true; wall.hidden = false; say.textContent = ""; return; }
      load().then(function () {
        if (q.value.trim() !== t) return;
        var rs = find(t); out.textContent = "";
        rs.forEach(function (r) { var li = document.createElement("li"), a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("span"); a.href = r.x.url; b.textContent = r.x.heading; put(s, snip(r), r.ws); a.appendChild(b); a.appendChild(s); li.appendChild(a); out.appendChild(li); });
        if (!rs.length) { var li = document.createElement("li"); li.textContent = "Nothing matches that. Try one plain word for what you saw or heard."; li.style.padding = "1rem 0"; out.appendChild(li); }
        var l2 = document.createElement("li"), a2 = document.createElement("a"); a2.href = "https://deepdive.cold.fyi/#q-" + encodeURIComponent(t); a2.textContent = "Search every guide"; l2.appendChild(a2); out.appendChild(l2);
        out.hidden = false; wall.hidden = rs.length > 0; say.textContent = rs.length + " results";
      }).catch(function () { out.textContent = ""; var li = document.createElement("li"); li.textContent = "Search didn't load. Check your connection and type again."; li.style.padding = "1rem 0"; out.appendChild(li); out.hidden = false; });
    }
    q.addEventListener("input", show); q.addEventListener("focus", function () { load().catch(function () {}); });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var a = out.querySelector("a"); if (a && !out.hidden) location.href = a.href; } });
    rnd.addEventListener("click", function () { load().then(function (d) { location.href = d[Math.floor(Math.random() * d.length)].url; }).catch(function () { location.href = "/odd/"; }); });
    function jump() { if (location.hash === "#find") setTimeout(function () { q.focus(); }, 60); } jump(); window.addEventListener("hashchange", jump);
    if (q.value) show();
  })();
})();

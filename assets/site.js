(function () {
  "use strict";
  var S = window.SKILL || {};
  function $(id) { return document.getElementById(id); }
  /* ================= the video that waits ================= */
  var v = $("vid");
  if (v && S.videos && S.videos.length) {
    var ptitle = $("ptitle"), ptext = $("ptext"), go = $("go"), chips = $("chips"), fill = $("fill"), bar = $("bar"), vtabs = $("vtabs");
    var PARTS = [], DUR = 60, part = 0, state = "idle", chipBtns = [], cur = 0;   // state: idle | playing | waiting | paused | ended
    var READY = "Get paper and a pencil. The video will wait for you after each step.";
    function load(i) {
      cur = i; var d = S.videos[i]; v.pause(); v.poster = d.poster; v.src = d.src; PARTS = d.parts; DUR = d.dur; part = 0; state = "idle";
      chips.innerHTML = ""; chipBtns = PARTS.map(function (p, k) {
        var li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = p.name;
        b.addEventListener("click", function () { jump(k); }); li.appendChild(b); chips.appendChild(li); return b; });
      bar.querySelectorAll("b").forEach(function (n) { n.remove(); });
      PARTS.forEach(function (p) { if (p.stop !== null) { var t = document.createElement("b"); t.style.left = "calc(" + (p.stop / DUR * 100) + "% - 1px)"; bar.appendChild(t); } });
      fill.style.width = "0";
      if (vtabs) vtabs.querySelectorAll("button").forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      render();
    }
    function partAt(t) { var k = 0; PARTS.forEach(function (p, i) { if (t >= p.start - 0.05) k = i; }); return k; }
    function render() {
      chipBtns.forEach(function (b, i) { b.classList.toggle("now", i === part && state !== "idle" && state !== "ended"); b.classList.toggle("done", i < part || state === "ended"); });
      if (state === "idle") { ptitle.textContent = "Ready?"; ptext.textContent = READY; go.textContent = "Start"; }
      else if (state === "playing") { ptitle.textContent = PARTS[part].name; ptext.textContent = "Watch and listen. The video will stop by itself."; go.textContent = "Pause"; }
      else if (state === "waiting") { ptitle.textContent = PARTS[part].title; ptext.textContent = PARTS[part].text; go.textContent = "Continue"; }
      else if (state === "paused") { ptitle.textContent = "Paused"; ptext.textContent = "Press Continue when you are ready."; go.textContent = "Continue"; }
      else { ptitle.textContent = "You finished the video."; ptext.textContent = "Now try the practice questions below."; go.textContent = "Watch again"; }
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () { state = "paused"; render(); }); state = "playing"; render(); loop(); }
    function loop() {
      if (state !== "playing") return;
      var t = v.currentTime, stop = PARTS[part].stop;
      fill.style.width = Math.min(100, t / DUR * 100) + "%";
      if (stop !== null && t >= stop) { v.pause(); state = "waiting"; render(); return; }
      requestAnimationFrame(loop);
    }
    function toggle() {
      if (state === "idle") { part = 0; v.currentTime = 0; play(); }
      else if (state === "playing") { v.pause(); state = "paused"; render(); }
      else if (state === "waiting") { part = Math.min(part + 1, PARTS.length - 1); play(); }
      else if (state === "paused") { play(); }
      else { part = 0; v.currentTime = 0; play(); }
    }
    function jump(i) { part = i; v.currentTime = PARTS[i].start; fill.style.width = (PARTS[i].start / DUR * 100) + "%"; play(); }
    go.addEventListener("click", toggle);
    v.addEventListener("ended", function () { state = "ended"; fill.style.width = "100%"; render(); });
    if (vtabs && S.videos.length > 1) S.videos.forEach(function (d, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = d.label; b.addEventListener("click", function () { load(i); }); vtabs.appendChild(b); });
    load(0);
  }
  /* ================= show and hide ================= */
  document.querySelectorAll("[data-toggle]").forEach(function (b) {
    var box = $(b.getAttribute("data-toggle")), show = b.textContent, hide = b.getAttribute("data-hide");
    b.addEventListener("click", function () { box.hidden = !box.hidden; b.textContent = box.hidden ? show : hide; b.setAttribute("aria-expanded", box.hidden ? "false" : "true"); });
  });
  /* ================= typed practice (only on pages that have it) ================= */
  var QS = S.questions, qs = $("qs"), score = $("score");
  if (!QS || !qs) return;
  function sq(s) { return s.replace(/\^2/g, "<sup>2</sup>"); }
  function num(s) { s = String(s).replace(/[−–—]/g, "-").replace(/,/g, ".").replace(/\s/g, ""); if (s === "" || isNaN(Number(s))) return null; return Number(s); }
  function close(a, b) { return a !== null && Math.abs(a - b) <= 0.015; }
  var solved = {};
  QS.forEach(function (q) {
    var el = document.createElement("div"); el.className = "q"; var id = "q" + q.n, h = "";
    h += '<h3><span class="n">' + q.n + '.</span><span>' + sq(q.text) + (q.eq ? ' <span class="eq">' + sq(q.eq) + '</span>' : '') + '</span></h3>';
    if (q.fields) { h += '<div class="fields">' + q.fields.map(function (f, i) { return '<label for="' + id + "f" + i + '">' + f[0] + ' <input type="text" inputmode="text" autocomplete="off" id="' + id + "f" + i + '"></label>'; }).join("") + "</div>"; }
    if (q.pair) { h += '<div class="fields"><label for="' + id + 'x1">x = <input type="text" inputmode="text" autocomplete="off" id="' + id + 'x1"></label><label for="' + id + 'x2">and x = <input type="text" inputmode="text" autocomplete="off" id="' + id + 'x2"></label></div>'; }
    if (q.opts) { h += '<div class="opts">' + q.opts.map(function (o, i) { return '<label for="' + id + "o" + i + '"><input type="radio" name="' + id + '" id="' + id + "o" + i + '" value="' + i + '"><span class="eq" style="white-space:normal">' + sq(o) + "</span></label>"; }).join("") + "</div>"; }
    h += '<div class="row"><button class="btn" type="button" id="' + id + 'c">Check</button><button class="btn ghost" type="button" id="' + id + 's" hidden>Show the steps</button></div>';
    h += '<p class="fb" id="' + id + 'fb" hidden></p><p class="fb how" id="' + id + 'how" hidden></p>';
    el.innerHTML = h; qs.appendChild(el);
    var fb = el.querySelector("#" + id + "fb"), how = el.querySelector("#" + id + "how"), showBtn = el.querySelector("#" + id + "s"), tries = 0;
    function check() {
      var ok = true, blank = false;
      if (q.fields) q.fields.forEach(function (f, i) { var x = num(el.querySelector("#" + id + "f" + i).value); if (x === null) blank = true; if (!close(x, f[1])) ok = false; });
      if (q.pair) { var a = num(el.querySelector("#" + id + "x1").value), b = num(el.querySelector("#" + id + "x2").value); if (a === null || b === null) blank = true;
        if (!((close(a, q.pair[0]) && close(b, q.pair[1])) || (close(a, q.pair[1]) && close(b, q.pair[0])))) ok = false; }
      if (q.opts) { var c = el.querySelector('input[name="' + id + '"]:checked'); if (!c) blank = true; if (!c || Number(c.value) !== q.ans) ok = false; }
      fb.hidden = false;
      if (blank) { fb.className = "fb no"; fb.textContent = "Fill in every answer first. For a negative number, type a minus sign, like -0.5."; return; }
      tries += 1; el.classList.toggle("right", ok); el.classList.toggle("wrong", !ok);
      if (ok) { fb.className = "fb ok"; fb.textContent = "✓ Correct."; solved[q.n] = true; showBtn.hidden = false; }
      else { fb.className = "fb no"; fb.textContent = tries < 2 ? "Not yet. Check your signs and what you divided by. Then try again." : "Not yet. Try again, or look at the steps."; delete solved[q.n]; if (tries >= 2) showBtn.hidden = false; }
      score.textContent = Object.keys(solved).length + " of " + QS.length + " correct";
    }
    el.querySelector("#" + id + "c").addEventListener("click", check);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") check(); });
    showBtn.addEventListener("click", function () { how.hidden = false; how.textContent = q.how; });
  });
})();

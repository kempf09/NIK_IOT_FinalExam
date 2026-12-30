/* Topic 12 – IoT-végberendezések energiaellátása, energy harvesting. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NIXSI1IBNE.md (deck 02a = IoT-ea-02a, slides 24–26) and docs/forras/ZH-jegyzet.md (point 9) only. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";

  function setAttrs(e, a) {
    if (!a) return;
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : String(v));
    });
  }
  function addKids(e, kids) {
    if (kids === null || kids === undefined) return;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
  }
  function h(tag, attrs, kids) { var e = document.createElement(tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function sv(tag, attrs, kids) { var e = document.createElementNS(SVGNS, tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function touch(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  function lines(x, y, arr, cls, lh, anchor) {
    lh = lh || 15;
    var t = sv("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || null });
    arr.forEach(function (s, i) { t.appendChild(sv("tspan", { x: x, dy: i === 0 ? 0 : lh, text: s })); });
    return t;
  }

  // All SVG text is >= 12 user units on viewBoxes about 320 wide, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t12w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t12w *{box-sizing:border-box}" +
    ".t12w .t12-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t12w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t12w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t12w button:disabled{opacity:.45;cursor:not-allowed}" +
    ".t12w svg{display:block;width:100%;max-width:520px;height:auto;margin:0 auto}" +
    ".t12w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t12w svg text.t12-b{font-weight:700}" +
    ".t12w svg text.t12-sm{font-size:12px;fill:var(--muted)}" +
    ".t12w svg .t12-box{fill:var(--surface);stroke:var(--border);stroke-width:1.5}" +
    ".t12w svg .t12-box.t12-on{stroke:var(--accent);stroke-width:3}" +
    ".t12w svg .t12-tap{cursor:pointer}" +
    ".t12w svg .t12-tap:focus{outline:none}" +
    ".t12w svg .t12-tap:focus-visible rect{stroke:var(--accent);stroke-width:3;stroke-dasharray:4 2}" +
    ".t12w .t12-box-h{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t12w .t12-box-h p{margin:0 0 4px}" +
    ".t12w .t12-good{color:var(--good);font-weight:700}" +
    ".t12w .t12-bad{color:var(--bad);font-weight:700}" +
    ".t12w .t12-warn{color:var(--warn);font-weight:700}" +
    ".t12w .t12-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t12w label.t12-lab{display:block;font-weight:600;margin:10px 0 2px}" +
    ".t12w input[type=range]{width:100%;min-height:44px;accent-color:var(--accent);margin:0}" +
    ".t12w .t12-grid{display:grid;grid-template-columns:1fr;gap:8px;margin:8px 0}" +
    ".t12w .t12-grid button{width:100%;text-align:left}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t12w" });
    el.appendChild(r);
    return r;
  }

  // ---------------------------------------------------------------- power scale data (shared)
  // exponent e: power = 10^e W
  var TICKS = [
    { e: -8, lab: "10 nW", dev: ["µProcesszor készenléti", "(standby) állapotban"] },
    { e: -7, lab: "100 nW", dev: ["Valós idejű óra", "(Real Time Clock)"] },
    { e: -6, lab: "1 µW", dev: ["Karóra,", "kis számológép"] },
    { e: -5, lab: "10 µW", dev: ["RFID-címke", "(RFID tag)"] },
    { e: -4, lab: "100 µW", dev: ["Hallókészülék, szenzorok,", "távirányítók"] },
    { e: -3, lab: "1 mW", dev: ["Vezeték nélküli szenzor,", "FM adó-vevő"] },
    { e: -2, lab: "10 mW", dev: ["Bluetooth 4", "adó-vevő"] },
    { e: -1, lab: "100 mW", dev: ["GPS"] },
    { e: 0, lab: "1 W", dev: ["GSM mobil", "adó-vevő"] },
    { e: 1, lab: "10 W", dev: ["Laptop, tablet"] },
    { e: 2, lab: "100 W", dev: ["Elektromos kéziszerszámok,", "kis szerver"] }
  ];
  var SOURCES = [
    { id: "rf", name: "Rádiójelek (RF), emberi mozgás", lo: -7, hi: -5, color: "var(--sig1)" },
    { id: "light", name: "Beltéri fény, emberi testhő", lo: -5, hi: -3, color: "var(--sig2)" },
    { id: "mech", name: "Mechanikai mozgás, ipari hőmérsékletek", lo: -3, hi: -1, color: "var(--sig3)" }
  ];
  var LIMIT_E = -1; // about 100 mW: upper end of "harvesting acceptable"

  function fmtPower(e) {
    var w = Math.pow(10, e);
    var units = [[1, "W"], [1e-3, "mW"], [1e-6, "µW"], [1e-9, "nW"]];
    for (var i = 0; i < units.length; i++) {
      if (w >= units[i][0] * 0.9999) {
        var v = w / units[i][0];
        var s = v >= 100 ? String(Math.round(v)) : v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, "");
        return s.replace(".", ",") + " " + units[i][1];
      }
    }
    return (w / 1e-9).toFixed(1).replace(".", ",") + " nW";
  }
  function sourcesFor(e) { return SOURCES.filter(function (s) { return e <= s.hi + 1e-9; }); }

  // ---------------------------------------------------------------- widget 1: energy flow (alap)
  function flowWidget(el, ctx) {
    var r = root(el);
    var MODES = {
      halo: { btn: "Hálózat", src: ["Hálózat", "(konnektor)"], speed: 0.9, n: 4, w: 7,
        text: "Üzemi betáplálás: a hagyományos, vezetékes táplálás a hálózatból (konnektorból). Klasszikus energiaforrás." },
      nap: { btn: "Napelem", src: ["Napelem", ""], speed: 0.9, n: 4, w: 7,
        text: "Napelem: klasszikus energiaforrás. Ugyanebbe a csoportba tartozik a generátor és a (akár kicsi) szélturbina is." },
      bet: { btn: "Betakarítás", src: ["Környezet", ""], speed: 0.25, n: 2, w: 3,
        text: "Energia-betakarítás: a környezet állapotváltozásaiból (fény, rádiójelek, meleg és hideg különbsége, mozgás) nyerünk elektromos energiát. Csak kevés jön, ezért kis fogyasztású eszközöknek való: nagyjából 100 mW-ig elfogadható megoldás." }
    };
    var mode = "halo", t = 0, playing = false, raf = 0, last = 0;

    var modeRow = h("div", { class: "t12-row", role: "group", "aria-label": "Energiaforrás választása" });
    var modeBtns = {};
    Object.keys(MODES).forEach(function (k) {
      var b = btn(MODES[k].btn, function () { touch(ctx); mode = k; draw(); });
      modeBtns[k] = b; modeRow.appendChild(b);
    });
    r.appendChild(modeRow);

    var svg = sv("svg", { viewBox: "0 0 320 160", role: "img", "aria-label": "Energia útja: forrás, tároló, eszköz" });
    r.appendChild(svg);
    var boxes = [
      { x: 4, title: null },
      { x: 120, title: ["Tároló"] },
      { x: 236, title: ["IoT-", "eszköz"] }
    ];
    var srcText = null, fill = null;
    boxes.forEach(function (b, i) {
      svg.appendChild(sv("rect", { x: b.x, y: 30, width: 80, height: 80, rx: 10, class: "t12-box" + (i === 0 ? " t12-on" : "") }));
      if (i === 0) { srcText = sv("g"); svg.appendChild(srcText); }
      else if (i === 1) {
        svg.appendChild(sv("rect", { x: b.x + 58, y: 44, width: 14, height: 56, rx: 3, style: "fill:none;stroke:var(--muted);stroke-width:1.5" }));
        fill = sv("rect", { x: b.x + 60, y: 70, width: 10, height: 28, style: "fill:var(--good)" });
        svg.appendChild(fill);
        svg.appendChild(lines(b.x + 30, 75, b.title, "t12-b", 16));
      } else svg.appendChild(lines(b.x + 40, 66, b.title, "t12-b", 16));
    });
    svg.appendChild(sv("text", { x: 160, y: 18, class: "t12-sm", "text-anchor": "middle", text: "forrás → tároló → fogyasztó" }));
    var gaps = [[84, 120], [200, 236]];
    var pipes = gaps.map(function (g) {
      var p = sv("line", { x1: g[0], y1: 70, x2: g[1], y2: 70, style: "stroke:var(--border);stroke-linecap:round" });
      svg.appendChild(p); return p;
    });
    var dots = [];
    for (var i = 0; i < 8; i++) { var d = sv("circle", { r: 4, style: "fill:var(--warn)" }); svg.appendChild(d); dots.push(d); }
    svg.appendChild(lines(160, 134, ["A pöttyök sűrűsége és sebessége:", "mennyi energia áramlik"], "t12-sm", 15));

    var cap = h("div", { class: "t12-box-h", "aria-live": "polite" });
    r.appendChild(cap);
    var bPlay = btn("▶ Lejátszás", function () { touch(ctx); playing ? pause() : play(); });
    var bStep = btn("Lépés ›", function () { touch(ctx); pause(); t += 0.5; render(); });
    var bReset = btn("↺ Újra", function () { touch(ctx); pause(); t = 0; mode = "halo"; draw(); });
    r.appendChild(h("div", { class: "t12-row" }, [bPlay, bStep, bReset]));

    function render() {
      var m = MODES[mode];
      pipes.forEach(function (p) { p.style.strokeWidth = String(m.w + 4); });
      dots.forEach(function (d, k) {
        var gi = k % 2, j = Math.floor(k / 2);
        if (j >= m.n) { d.style.display = "none"; return; }
        d.style.display = "";
        var ph = (t * m.speed + j / m.n) % 1;
        var g = gaps[gi];
        d.setAttribute("cx", g[0] + 4 + ph * (g[1] - g[0] - 8));
        d.setAttribute("cy", 70);
        d.setAttribute("r", Math.max(3, m.w / 1.6));
      });
      var lvl = mode === "bet" ? 0.35 + 0.15 * Math.abs(Math.sin(t * 0.6)) : 0.9;
      var hh = 52 * lvl;
      fill.setAttribute("y", 98 - hh); fill.setAttribute("height", hh);
    }
    function draw() {
      Object.keys(modeBtns).forEach(function (k) { modeBtns[k].setAttribute("aria-pressed", String(k === mode)); });
      clear(srcText);
      srcText.appendChild(lines(44, 66, MODES[mode].src.filter(Boolean), "t12-b", 16));
      clear(cap);
      cap.appendChild(h("p", { text: MODES[mode].text }));
      render();
    }
    function frame(ts) {
      if (!last) last = ts;
      t += Math.min(0.1, (ts - last) / 1000); last = ts;
      render();
      raf = requestAnimationFrame(frame);
    }
    function play() { playing = true; bPlay.textContent = "⏸ Szünet"; last = 0; raf = requestAnimationFrame(frame); }
    function pause() { playing = false; bPlay.textContent = "▶ Lejátszás"; cancelAnimationFrame(raf); }
    draw();
    if (!ctx.reducedMotion) play();
    return function () { cancelAnimationFrame(raf); };
  }

  // ---------------------------------------------------------------- widget 2: tank and tap (halado)
  function tankWidget(el, ctx) {
    var r = root(el);
    r.appendChild(h("p", { class: "t12-note", text: "Hasonlat: a tartály mérete az energiasűrűség (Wh/kg), a csap szélessége a teljesítménysűrűség (kW/kg). Mindkét tároló azonos tömegű." }));
    var T = {
      A: { cap: 100, tap: 2, x: 20, y: 24, w: 120, h: 140, pipe: 6, cx: 80, name: "A tároló", wh: "Wh/kg: nagy", kw: "kW/kg: kicsi" },
      B: { cap: 34, tap: 10, x: 200, y: 108, w: 80, h: 56, pipe: 22, cx: 240, name: "B tároló", wh: "Wh/kg: kicsi", kw: "kW/kg: nagy" }
    };
    var demand = "kis", playing = false, raf = 0, last = 0;
    var DEM = { kis: 2, nagy: 8 };
    var demRow = h("div", { class: "t12-row", role: "group", "aria-label": "A fogyasztó igénye" });
    var bKis = btn("Kis igény", function () { touch(ctx); demand = "kis"; reset(); });
    var bNagy = btn("Nagy igény", function () { touch(ctx); demand = "nagy"; reset(); });
    demRow.appendChild(bKis); demRow.appendChild(bNagy);
    r.appendChild(demRow);

    var svg = sv("svg", { viewBox: "0 0 320 252", role: "img", "aria-label": "Két tároló tartályként: nagy tartály szűk csappal, kis tartály széles csappal" });
    r.appendChild(svg);
    Object.keys(T).forEach(function (k) {
      var s = T[k];
      svg.appendChild(sv("text", { x: s.cx, y: s.y - 8, class: "t12-b", "text-anchor": "middle", text: s.name }));
      svg.appendChild(sv("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 6, style: "fill:var(--surface);stroke:var(--muted);stroke-width:2" }));
      s.water = sv("rect", { x: s.x + 3, y: s.y + 3, width: s.w - 6, height: s.h - 6, rx: 4, style: "fill:var(--sig1);opacity:.55" });
      svg.appendChild(s.water);
      svg.appendChild(sv("rect", { x: s.cx - s.pipe / 2 - 2, y: s.y + s.h, width: s.pipe + 4, height: 10, style: "fill:var(--muted)" }));
      s.stream = sv("rect", { x: s.cx - s.pipe / 2, y: s.y + s.h + 10, width: s.pipe, height: 186 - (s.y + s.h + 10), style: "fill:var(--sig1);opacity:.8" });
      svg.appendChild(s.stream);
      svg.appendChild(sv("text", { x: s.cx, y: 204, "text-anchor": "middle", text: s.wh }));
      svg.appendChild(sv("text", { x: s.cx, y: 221, "text-anchor": "middle", text: s.kw }));
      s.status = sv("text", { x: s.cx, y: 242, "text-anchor": "middle", class: "t12-b", text: "" });
      svg.appendChild(s.status);
    });
    svg.appendChild(sv("text", { x: 160, y: 186, class: "t12-sm", "text-anchor": "middle", text: "csap" }));

    var cap = h("div", { class: "t12-box-h", "aria-live": "polite" });
    r.appendChild(cap);
    var bPlay = btn("▶ Indítás", function () { touch(ctx); playing ? pause() : play(); });
    var bStep = btn("Lépés ›", function () { touch(ctx); pause(); tick(1); });
    var bReset = btn("↺ Újra", function () { touch(ctx); reset(); });
    r.appendChild(h("div", { class: "t12-row" }, [bPlay, bStep, bReset]));

    function tick(dt) {
      var want = DEM[demand];
      Object.keys(T).forEach(function (k) {
        var s = T[k];
        s.flow = s.lvl > 0 ? Math.min(want, s.tap) : 0;
        s.lvl = Math.max(0, s.lvl - s.flow * dt);
      });
      render();
      if (T.A.lvl <= 0 && T.B.lvl <= 0) pause();
    }
    function render() {
      var want = DEM[demand];
      Object.keys(T).forEach(function (k) {
        var s = T[k];
        var hh = (s.h - 6) * (s.lvl / s.cap);
        s.water.setAttribute("y", s.y + 3 + (s.h - 6) - hh); s.water.setAttribute("height", Math.max(0, hh));
        var f = s.lvl > 0 ? Math.min(want, s.tap) / s.tap : 0;
        s.stream.setAttribute("width", s.pipe * f); s.stream.setAttribute("x", s.cx - s.pipe * f / 2);
        if (s.lvl <= 0) { s.status.textContent = "kiürült"; s.status.style.fill = "var(--bad)"; }
        else if (s.tap < want) { s.status.textContent = "nem győzi"; s.status.style.fill = "var(--warn)"; }
        else { s.status.textContent = "ellátja"; s.status.style.fill = "var(--good)"; }
      });
      clear(cap);
      cap.appendChild(h("p", { text: demand === "kis"
        ? "Kis igénynél mindkét csap elég széles. A nagy tartály sokkal tovább bírja: több energiát tárol (nagy energiasűrűség)."
        : "Nagy igénynél a szűk csap nem tud elég gyorsan adni: hiába sok az energia, a teljesítmény kevés. A széles csapú kis tartály kiszolgálja az igényt, de hamar kiürül." }));
      cap.appendChild(h("p", { class: "t12-note", text: "Ezért a tárolót mindkét jellemzője alapján kell megítélni: mennyi energiát tárol (Wh/kg), és milyen gyorsan tudja leadni (kW/kg)." }));
    }
    function frame(ts) {
      if (!last) last = ts;
      var dt = Math.min(0.1, (ts - last) / 1000) * 3; last = ts;
      tick(dt);
      if (playing) raf = requestAnimationFrame(frame);
    }
    function play() { playing = true; bPlay.textContent = "⏸ Szünet"; last = 0; raf = requestAnimationFrame(frame); }
    function pause() { playing = false; bPlay.textContent = "▶ Indítás"; cancelAnimationFrame(raf); }
    function reset() {
      pause();
      bKis.setAttribute("aria-pressed", String(demand === "kis"));
      bNagy.setAttribute("aria-pressed", String(demand === "nagy"));
      T.A.lvl = T.A.cap; T.B.lvl = T.B.cap;
      render();
    }
    reset();
    return function () { cancelAnimationFrame(raf); };
  }

  // ---------------------------------------------------------------- widget 3: logarithmic power scale (intenziv)
  function scaleWidget(el, ctx) {
    var r = root(el);
    var X_AX = 80, TOP = 46, STEP = 41, N = TICKS.length;
    function yOf(e) { return TOP + (2 - e) * STEP; } // 100 W at top, 10 nW at bottom
    var H = TOP + (N - 1) * STEP + 64;

    var srcRow = h("div", { class: "t12-grid", role: "group", "aria-label": "Betakarítható források" });
    var srcBtns = {};
    SOURCES.forEach(function (s) {
      var b = btn(s.name, function () { touch(ctx); selSrc = selSrc === s.id ? null : s.id; selDev = null; draw(); });
      b.style.borderLeft = "8px solid " + s.color;
      srcBtns[s.id] = b; srcRow.appendChild(b);
    });

    var svg = sv("svg", { viewBox: "0 0 320 " + H, role: "img", "aria-label": "Logaritmikus teljesítményskála 10 nW-tól 100 W-ig" });
    // acceptable band
    var bandTop = yOf(LIMIT_E) - STEP / 2 + 4, bandBot = yOf(-8) + STEP / 2 - 2;
    svg.appendChild(sv("rect", { x: 54, y: bandTop, width: 264, height: bandBot - bandTop, rx: 12, style: "fill:var(--good);opacity:.12;stroke:var(--good);stroke-width:2;stroke-dasharray:6 4" }));
    var bl = lines(168, bandBot + 17, ["▲ zöld sáv: betakarítással elfogadható", "(kb. 100 mW-ig)"], "t12-b", 15); bl.style.fill = "var(--good)"; svg.appendChild(bl);
    svg.appendChild(sv("text", { x: 203, y: 15, "text-anchor": "middle", class: "t12-sm", text: "▲ nagyobb teljesítmény", style: "font-weight:600" }));
    // axis
    svg.appendChild(sv("line", { x1: X_AX, y1: yOf(2) - 10, x2: X_AX, y2: yOf(-8) + 10, style: "stroke:var(--muted);stroke-width:2" }));
    // source segments
    var segs = {};
    SOURCES.forEach(function (s) {
      var g = sv("rect", { x: 62, y: yOf(s.hi), width: 10, height: yOf(s.lo) - yOf(s.hi), rx: 4, style: "fill:" + s.color });
      segs[s.id] = g; svg.appendChild(g);
    });
    // ticks and device rows
    var rows = [];
    TICKS.forEach(function (tk) {
      var y = yOf(tk.e);
      svg.appendChild(sv("line", { x1: X_AX - 5, y1: y, x2: X_AX + 5, y2: y, style: "stroke:var(--muted);stroke-width:2" }));
      svg.appendChild(sv("text", { x: 56, y: y + 4, "text-anchor": "end", class: "t12-sm", text: tk.lab }));
      var g = sv("g", { class: "t12-tap", tabindex: 0, role: "button", "aria-label": tk.dev.join(" ") + ", " + tk.lab });
      var rect = sv("rect", { x: 90, y: y - 18, width: 226, height: 36, rx: 8, class: "t12-box" });
      g.appendChild(rect);
      var tl = tk.dev.length === 1 ? [tk.dev[0]] : tk.dev;
      g.appendChild(lines(203, y + (tl.length === 1 ? 5 : -2.5), tl, null, 15));
      function pick() { touch(ctx); selDev = tk.e; selSrc = null; val = tk.e; slider.value = String(Math.round((tk.e + 8) * 10)); draw(); }
      g.addEventListener("click", pick);
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(); } });
      svg.appendChild(g);
      rows.push({ e: tk.e, rect: rect, g: g });
    });
    // slider marker
    var marker = sv("line", { x1: 58, x2: 90, style: "stroke:var(--accent);stroke-width:3" });
    var mdot = sv("circle", { cx: X_AX, r: 6, style: "fill:var(--accent)" });
    svg.appendChild(marker); svg.appendChild(mdot);

    var lab = h("label", { class: "t12-lab", for: "t12-slider" + Math.random().toString(36).slice(2, 7) });
    var slider = h("input", { type: "range", min: 0, max: 100, step: 1, value: 50, id: lab.getAttribute("for") });
    var verdict = h("div", { class: "t12-box-h", "aria-live": "polite" });
    var info = h("div", { class: "t12-box-h", "aria-live": "polite" });

    r.appendChild(h("p", { class: "t12-note", text: "Koppints egy eszközre vagy egy forrásra, vagy állítsd a csúszkát." }));
    r.appendChild(srcRow);
    r.appendChild(info);
    r.appendChild(svg);
    r.appendChild(lab);
    r.appendChild(slider);
    r.appendChild(verdict);
    var bReset = btn("↺ Alaphelyzet", function () { touch(ctx); selSrc = null; selDev = null; val = -3; slider.value = "50"; draw(); });
    r.appendChild(h("div", { class: "t12-row" }, [bReset]));

    var selSrc = null, selDev = null, val = -3;
    slider.addEventListener("input", function () { touch(ctx); val = Number(slider.value) / 10 - 8; selDev = null; draw(); });

    function draw() {
      Object.keys(srcBtns).forEach(function (k) { srcBtns[k].setAttribute("aria-pressed", String(k === selSrc)); });
      var src = SOURCES.filter(function (s) { return s.id === selSrc; })[0];
      Object.keys(segs).forEach(function (k) {
        segs[k].style.opacity = !selSrc || k === selSrc ? "1" : "0.25";
        segs[k].setAttribute("width", k === selSrc ? 16 : 10);
      });
      rows.forEach(function (rw) {
        var on = src ? (rw.e >= src.lo && rw.e <= src.hi) : rw.e === selDev;
        rw.rect.classList.toggle("t12-on", on);
        rw.rect.style.fill = on ? "var(--bg)" : "";
      });
      // info box
      clear(info);
      if (src) {
        var devs = TICKS.filter(function (t) { return t.e >= src.lo && t.e <= src.hi; }).map(function (t) { return t.dev.join(" ").replace(/,\s*$/, ""); });
        info.appendChild(h("p", null, [h("strong", { text: src.name + ": " }), fmtPower(src.lo) + " – " + fmtPower(src.hi)]));
        info.appendChild(h("p", { class: "t12-note", text: "Ebbe a tartományba esik: " + devs.join("; ") + "." }));
      } else if (selDev !== null) {
        var tk = TICKS.filter(function (t) { return t.e === selDev; })[0];
        info.appendChild(h("p", null, [h("strong", { text: tk.dev.join(" ") + ": " }), "kb. " + tk.lab]));
      } else {
        info.appendChild(h("p", { class: "t12-note", text: "A skála logaritmikus: minden osztás tízszeres teljesítményt jelent." }));
      }
      // slider
      var y = yOf(val);
      marker.setAttribute("y1", y); marker.setAttribute("y2", y); mdot.setAttribute("cy", y);
      lab.textContent = "Eszköz fogyasztása: " + fmtPower(val);
      clear(verdict);
      if (val <= LIMIT_E + 1e-9) {
        var ok = sourcesFor(val).map(function (s) { return s.name.charAt(0).toLowerCase() + s.name.slice(1); });
        verdict.appendChild(h("p", null, [h("span", { class: "t12-good", text: "Betakarítással ellátható. " }), "Ez a fogyasztás az elfogadható sávon belül van (kb. 100 mW-ig)."]));
        verdict.appendChild(h("p", { class: "t12-note", text: "Szóba jöhető források (amelyek tartománya eléri ezt a szintet): " + ok.join("; ") + "." }));
      } else {
        verdict.appendChild(h("p", null, [h("span", { class: "t12-bad", text: "Betakarítással nem látható el. " }), "Ez már kb. 100 mW fölött van, kívül esik azon a tartományon, ahol az energia-betakarítás elfogadható, ezért a betakarítás önmagában nem elég."]));
      }
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, TX = "var(--text)";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    // Scales: 11 marks, 30 units apart, smallest at the bottom. Mark i of the right one is 10 nW times 10 to the i.
    function scale(id, names) {
      function draw() {
        return L("30,-160 30,160", TX, 2.5) + names.map(function (s, i) { var y = 150 - 30 * i; return L("24," + y + " 36," + y, TX, 2.5) + '<text x="18" y="' + (y + 4.5) + '" style="text-anchor:end;font-weight:600">' + s + "</text>"; }).join("");
      }
      return { id: id, name: "skála", mag: names.map(function (s, i) { return [30, 150 - 30 * i, "-k", "y"]; }).concat(names.map(function (s, i) { return [30, 135 - 30 * i, "-h", "y"]; })), icon: ["-44 48 88 116", draw()], g: "part", w: 80, h: 320, big: true, rots: [0], solid: true, draw: draw };
    }
    var LOG = scale("log", ["10 nW", "100 nW", "1 µW", "10 µW", "100 µW", "1 mW", "10 mW", "100 mW", "1 W", "10 W", "100 W"]), LIN = scale("lin", ["0 W", "10 W", "20 W", "30 W", "40 W", "50 W", "60 W", "70 W", "80 W", "90 W", "100 W"]);
    var VAL = ["10 nW", "100 nW", "1 µW", "10 µW", "100 µW", "1 mW", "10 mW", "100 mW", "1 W", "10 W", "100 W"];
    function mark(b) { return b.choice("log", { lin: "Egyenletes skálán a µW-os és mW-os eszközök mind a nullára esnének. Tíz nagyságrendhez logaritmikus skála kell." }, "Hiányzik a skála."); }
    function at(s, i) { return s.y + 150 - 30 * i; }

    var DEV = [["cpu", "processzor, készenlét", 0], ["rtc", "valós idejű óra (RTC)", 1], ["kar", "karóra, számológép", 2], ["rfid", "RFID-címke", 3], ["hal", "hallókészülék, távirányító", 4], ["fm", "vezeték nélküli szenzor", 5], ["bt", "Bluetooth 4 adó-vevő", 6], ["gps", "GPS", 7], ["gsm", "GSM adó-vevő", 8], ["lap", "laptop, tablet", 9], ["szg", "kéziszerszám, kis szerver", 10]];
    var devices = {
      id: "eszkozok", title: "Eszközök teljesítményigénye",
      names: {"log": "skála 10 nW-tól 100 W-ig, tízszeres lépésekkel", "lin": "skála 0-tól 100 W-ig, egyenletes lépésekkel"}, w: 340, h: 370,
      task: "Tedd fel az eszközöket a megfelelő skálára a teljesítményigényük szerint, mindegyiket a maga értéke mellé! Húzd be, meddig elég az energia-betakarítás!",
      parts: [LOG, LIN].concat(DEV.map(function (d) { return Object.assign(D.label(d[0], d[1]), { mag: [[0, 0, "+k", "y"]] }); }), [D.label("bojl", "villanybojler"), D.label("led", "utcai lámpasor"),
        { id: "lim", name: "határvonal", mag: [[0, 0, "+h", "y"]], cap: "határ: eddig elég a betakarítás", icon: ["-60 -10 120 20", L("-55,0 55,0", "var(--bad)", 2.5, "stroke-dasharray:7 5;")], g: "part", w: 230, h: 10, vw: 120, rots: [0], draw: function () { return L("-115,0 115,0", "var(--bad)", 2.5, "stroke-dasharray:7 5;"); } }]),
      check: function (b) {
        b.foreign({ bojl: "Egy villanybojler kilowattos fogyasztó, lelóg a skáláról.", led: "Egy lámpasor kilowattos fogyasztó, lelóg a skáláról." });
        var s = mark(b), g = b.one("lim", "Nincs jelölve, meddig elég a betakarítás.");
        DEV.forEach(function (d) {
          var l = b.one(d[0], "Hiányzik egy eszköz."); if (!l || !s) return;
          var i = Math.round((s.y + 150 - l.y) / 30), off = Math.abs(i - d[2]);
          if (off) b.issue("order", "Rossz helyen: " + d[1] + ". " + (off === 1 ? "Egy nagyságrenddel " : off + " nagyságrenddel ") + (i < d[2] ? "följebb" : "lejjebb") + " van.", l);
        });
        if (s && g && !(g.y < at(s, 7) + 8 && g.y > at(s, 8) + 4)) b.issue("place", "A betakarítás kb. 100 mW-ig elfogadható: a GPS még belefér, a GSM már nem.", g);
      },
      solution: { p: S([["s", 50, 180, "log"], ["cpu", 190, 330], ["rtc", 190, 300], ["kar", 185, 270], ["rfid", 155, 240], ["hal", 205, 210], ["fm", 190, 180], ["bt", 185, 150], ["gps", 135, 120], ["gsm", 165, 90], ["lap", 160, 60], ["szg", 205, 30], ["g", 215, 105, "lim"]]), w: [] },
      say: ["A skála logaritmikus, minden lépés tízszeres; 10 nW és 100 W között tíz nagyságrend van.", "Készenléti processzor 10 nW, RFID-címke 10 µW, Bluetooth 4 adó-vevő 10 mW, GPS 100 mW, GSM 1 W.", "Betakarítással kb. 100 mW-ig lehet eszközt ellátni."]
    };

    function range(id, n) { return { id: id, name: "tartomány", mag: [[0, -n * 15, "+k", "y"], [0, n * 15, "+k", "y"], [0, 0, "v", "x"]], g: "part", w: 20, h: n * 30, big: true, icon: ["-25 -66 50 132", br()], rots: [0], solid: true, draw: br }; function br() { var e = n * 15; return L("-6," + -e + " 6," + -e + " 6," + e + " -6," + e, "var(--sig4)", 4); } }
    var SRC = [["rf", "rádiójel, emberi mozgás", 2], ["be", "beltéri fény, testhő", 4], ["ip", "gépmozgás, ipari hő", 6]];
    var sources = {
      id: "forrasok", title: "Betakarítható források",
      names: {"log": "skála 10 nW-tól 100 W-ig, tízszeres lépésekkel", "lin": "skála 0-tól 100 W-ig, egyenletes lépésekkel", "r1": "tartomány, egy lépés hosszú", "r2": "tartomány, két lépés hosszú", "r4": "tartomány, négy lépés hosszú"},
      notes: [["Meddig elfogadható a betakarítás?", "h0 h1 h2"], ["Mi kell az energia-betakarításhoz?", "a0 a1"]], w: 340, h: 380,
      task: "Jelöld a skálán, melyik betakarítható forrás mekkora teljesítményt ad! Tegyél fel három tartományt, és nevezd meg őket!",
      parts: [LOG, LIN, range("r1", 1), range("r2", 2), range("r4", 4)].concat(SRC.map(function (d) { return D.label(d[0], d[1]); }), [D.label("kon", "konnektor"), D.label("gen", "generátor"), D.label("h0", "határ: 100 mW"), D.label("h1", "határ: 10 W"), D.label("h2", "határ: 1 mW"), D.label("a0", "állapotváltozás kell hozzá"), D.label("a1", "akkumulátor kell hozzá")]),
      check: function (b) {
        b.foreign({ kon: "A konnektor klasszikus energiaforrás, nem betakarítás.", gen: "A generátor klasszikus energiaforrás, nem betakarítás.", r1: "Mindhárom tartomány két nagyságrendet fog át.", r4: "Mindhárom tartomány két nagyságrendet fog át." });
        var s = mark(b), R = b.need("r2", 3, "Három tartomány van.");
        b.choice("h0", { h1: "10 W a laptop szintje, ezt egyik forrás sem adja.", h2: "1 mW fölött a gépmozgás és az ipari hő még ad energiát." }, "Hiányzik, meddig elfogadható a betakarítás.");
        b.choice("a0", { a1: "A tárolás külön kérdés. A betakarítás az állapotváltozás energiáját alakítja elektromos energiává." }, "Hiányzik, mi kell a betakarításhoz.");
        if (s) R.forEach(function (p) { if (![2, 4, 6].some(function (i) { return Math.abs(at(s, i) - p.y) <= 8; })) b.issue("place", "A tartományok 100 nW-nál kezdődnek és 100 mW-nál érnek véget, hézag nélkül követik egymást.", p); });
        if (s) [2, 4, 6].forEach(function (i) { var same = R.filter(function (p) { return Math.abs(at(s, i) - p.y) <= 8; }); if (same.length > 1) b.issue("place", "Két tartomány ugyanoda került.", same[1]); });
        SRC.forEach(function (d) { var l = b.one(d[0], "Hiányzik egy forrás."); if (l && s && Math.abs(at(s, d[2]) - l.y) > 29) b.issue("order", d[1].charAt(0).toUpperCase() + d[1].slice(1) + ": " + VAL[d[2] - 1] + " – " + VAL[d[2] + 1] + ".", l); });
      },
      solution: { p: S([["s", 50, 180, "log"], ["a", 110, 270, "r2"], ["b", 110, 210, "r2"], ["c", 110, 150, "r2"], ["rf", 225, 270], ["be", 215, 210], ["ip", 215, 150], ["h", 200, 100, "h0"], ["m", 225, 350, "a0"]]), w: [] },
      say: ["Rádiójel és emberi mozgás: 100 nW – 10 µW. Beltéri fény és testhő: 10 µW – 1 mW. Gépmozgás és ipari hő: 1–100 mW.", "A forrás állapotváltozásából (például meleg → hideg) lesz elektromos energia.", "A gyengébb forrás csak a skála alját fedi le; kb. 100 mW fölött a betakarítás már nem elfogadható."]
    };
    return [devices, sources];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, n = function (v, d) { return v.toFixed(d).replace(".", ","); };
    function lamp(x, y, on) { return K.C(x, y, 15, on ? K.CUR : K.OFF, on ? K.CUR : "var(--bg)", 2.5) + L([[x - 8, y - 8], [x + 8, y + 8]], on ? "var(--bg)" : K.OFF, 2) + L([[x + 8, y - 8], [x - 8, y + 8]], on ? "var(--bg)" : K.OFF, 2); }
    function radio(x, y, on, u) { var o = L([[x, y + 30], [x, y]], K.ON, 3) + K.C(x, y, 4, on ? K.HI : K.ON, on ? K.HI : K.ON) + L([[x - 10, y + 30], [x + 10, y + 30]], K.ON, 3); if (on) o += [12, 20, 28].map(function (r) { return '<path d="M' + (x + r * 0.7) + " " + (y - r * 0.7) + " a" + r + " " + r + " 0 0 1 0 " + r * 1.4 + '" style="fill:none;stroke:var(--good);stroke-width:2.5"/><path d="M' + (x - r * 0.7) + " " + (y - r * 0.7) + " a" + r + " " + r + " 0 0 0 0 " + r * 1.4 + '" style="fill:none;stroke:var(--good);stroke-width:2.5"/>'; }).join(""); return o; }
    return {
      cell: { h: 262, secs: 14, still: 0.2, label: "Elektrokémiai cella: kisütéskor a reakció áramot ad; az akkumulátornál töltéskor minden megfordul, a primer elemnél nem.",
        steps: [[0, "Kisütés: a cellában kémiai reakció zajlik. Bent ionok, kint elektronok vándorolnak, a lámpa világít."], [0.42, "Kimerült: elfogyott, ami reagálhatna. A primer elem útja itt véget ér, cserélni kell."], [0.56, "Az akkumulátornál jöhet a töltő. Az áram visszafelé hajtja a reakciót, és helyreáll az eredeti állapot."]],
        draw: function (u, s) {
          var ch = u >= 0.56, q = u < 0.42 ? 1 - u / 0.42 : u < 0.58 ? 0 : K.clamp((u - 0.58) / 0.36, 0, 1), o = "", i, run = u < 0.42 || u > 0.58 && u < 0.95;
          o += K.R(70, 104, 200, 92, K.ON, "var(--soft)", 8) + K.R(82, 92, 26, 92, K.ELE, K.ELE, 3) + K.R(232, 92, 26, 92, K.OFF, "var(--surface)", 3) + T(95, 146, "−", "font-weight:700;fill:var(--bg);font-size:20px;") + T(245, 146, "+", K.B + "font-size:20px;");
          for (i = 0; i < 6; i++) { var f = run ? ((s * 0.28 + i / 6) % 1) : i / 6, x = ch ? 224 - f * 108 : 116 + f * 108; if (run || q > 0.02) o += K.C(x, 120 + (i * 29 % 60), 6, K.LO, "var(--bg)", 2) + T(x, 124 + (i * 29 % 60), "+", K.fc(K.LO) + "font-size:12px;"); }
          var W = [[95, 92], [95, 40], [152, 40]], V = [[188, 40], [245, 40], [245, 92]]; o += L(W) + L(V);
          if (ch) o += K.R(140, 22, 60, 36, K.HI, "var(--surface)", 6) + T(170, 45, "töltő", K.fc(K.HI)); else o += L([[152, 40], [188, 40]]) + lamp(170, 40, u < 0.42);
          if (run) { var A = [[95, 90], [95, 40], [150, 40]], B = [[190, 40], [245, 40], [245, 90]]; if (ch) { A = A.slice().reverse(); B = B.slice().reverse(); o += K.FLOW(B, s, { col: K.ELE }) + K.FLOW(A, s, { col: K.ELE }); } else o += K.FLOW(A, s, { col: K.ELE }) + K.FLOW(B, s, { col: K.ELE }); }
          o += K.R(70, 216, 200, 14, K.OFF, null, 7, 1.5) + K.R(70, 216, Math.max(2, 200 * q), 14, q < 0.15 ? K.BAD : K.HI, q < 0.15 ? K.BAD : K.HI, 7, 1.5) + T(62, 228, "töltés", K.MUT, "end") + T(170, 252, ch ? "csak akkumulátornál!" : u < 0.42 ? "primer elem és akkumulátor is így merül" : "lemerült", K.fc(ch ? K.HI : u < 0.42 ? K.ON : K.BAD));
          return o + K.DOT(284, 206, K.ELE, 3.5) + T(292, 210, "elektron", "font-size:12px;", "start");
        } },
      cap: { h: 268, secs: 13, still: 0.4, label: "Elem és szuperkondenzátor párban: az elem egyenletesen csepegteti az energiát, a rádióadás csúcsát a kondenzátor fedezi.",
        steps: [[0, "Az állomás alszik. Az elem lassan, kis árammal tölti a kondenzátort."], [0.32, "Rádióadás! Egy pillanatra nagy áram kell. Ezt a kondenzátor adja, az elem meg sem érzi."], [0.44, "Újra csend. Az elem ráérősen visszatölti a kondenzátort a következő adásig."]],
        draw: function (u, s) {
          function tx(q) { return q > 0.32 && q < 0.42 || q > 0.84 && q < 0.94; } function lev(q) { return q < 0.32 ? 0.55 + 0.45 * (q + 0.06) / 0.38 : q < 0.42 ? 1 - 0.7 * (q - 0.32) / 0.1 : q < 0.84 ? 0.3 + 0.7 * (q - 0.42) / 0.42 : q < 0.94 ? 1 - 0.47 * (q - 0.84) / 0.1 : 0.53; }
          var on = tx(u), v = lev(u), o = K.R(16, 58, 62, 66, K.ON, "var(--surface)", 8) + K.R(36, 50, 22, 8, K.ON, K.ON, 2) + T(47, 96, "elem", K.B) + T(47, 142, "maratonista", K.MUT + "font-size:12px;");
          o += K.R(146, 34, 44, 90, K.ON, "var(--bg)", 6) + K.R(149, 121 - 84 * v, 38, 84 * v, K.CUR, K.CUR, 3, 0) + T(168, 142, "kondenzátor", K.B) + T(168, 158, "sprinter", K.MUT + "font-size:12px;") + radio(286, 70, on, u) + T(286, 126, "rádió", K.B) + T(286, 143, on ? "ad!" : "alszik", on ? K.fc(K.HI) : K.MUT);
          o += L([[78, 91], [146, 91]], K.ELE, 2) + L([[190, 91], [262, 91]], on ? K.CUR : K.OFF, on ? 7 : 2) + K.FLOW([[78, 91], [144, 91]], s, { col: K.ELE, v: 22, r: 3, gap: 22 }) + (on ? K.FLOW([[190, 91], [264, 91]], s, { col: "var(--bg)", v: 120, r: 3, gap: 14 }) : "");
          var X = function (q) { return 70 + q * 258; }, A = [], i; for (i = 0; i <= 129; i++) { var q = i / 129; A.push([X(q), 242 - (tx(q) ? 56 : 2)]); }
          return o + L([[70, 242], [328, 242]], K.OFF, 1.2) + L(A, "var(--sig2)", 2.5) + L([[70, 234], [328, 234]], K.ELE, 3) + T(64, 200, "áram", K.MUT, "end") + L([[X(u), 178], [X(u), 246]], K.OFF, 1.2, "stroke-dasharray:4 4;") + T(328, 260, "idő", K.MUT, "end");
        } },
      harvest: { h: 236, secs: 13, still: 0.6, label: "Energia-betakarítás: a kis energiacseppek lassan megtöltik a tárolót, aztán egyetlen rövid adásra futja.",
        steps: [[0, "A nap, a szél és a mozgás csepegteti az energiát. Egy csepp semmire sem elég."], [0.3, "De a cseppek gyűlnek a tárolóban. Az eszköz közben alszik."], [0.72, "Megtelt: jöhet egy mérés és egy rövid rádióüzenet. Aztán megint gyűjteni kell."]],
        draw: function (u, s) {
          var lv = u < 0.72 ? 0.08 + 0.92 * u / 0.72 : u < 0.84 ? 1 - 0.92 * (u - 0.72) / 0.12 : 0.08, on = u > 0.72 && u < 0.84, o = "", i;
          [[52, "fény"], [122, "mozgás"], [192, "hő"]].forEach(function (r, j) { var x = r[0], y = 40; if (j === 0) { o += K.C(x, y, 10, K.CUR, K.CUR); for (i = 0; i < 8; i++) { var a = i * Math.PI / 4 + s * 0.3; o += L([[x + 14 * Math.cos(a), y + 14 * Math.sin(a)], [x + 20 * Math.cos(a), y + 20 * Math.sin(a)]], K.CUR, 2.5); } } else if (j === 1) { var d = 7 * Math.sin(s * 5); o += K.R(x - 10 + d, y - 10, 20, 20, K.LO, "var(--surface)", 4) + L([[x - 24, y], [x - 16 + d * 0.4, y]], K.LO, 2.5) + L([[x + 16 + d * 0.4, y], [x + 24, y]], K.LO, 2.5); } else o += [-8, 0, 8].map(function (e) { var P = [], k; for (k = 0; k <= 10; k++) P.push([x + e + 3 * Math.sin(k * 0.9 + s * 4), y + 16 - k * 3.2]); return L(P, K.BAD, 2.5); }).join(""); o += T(x, 80, r[1], K.B); var f = (s * 0.7 + j * 0.37) % 1; o += '<g style="opacity:' + K.f1(1 - f * 0.4) + '">' + K.DOT(x + (122 - x) * f, 88 + 34 * f, K.HI, 4.5) + "</g>"; });
          o += L([[76, 122], [84, 206], [160, 206], [168, 122]], K.ON, 3.5) + L([[84 + 0, 204], [160, 204]], K.HI, 1);
          var top = 204 - 76 * lv, w = (206 - top) / 84 * 8; o += '<polygon points="' + K.f1(86 - w) + "," + K.f1(top) + " " + K.f1(158 + w) + "," + K.f1(top) + ' 158,204 86,204" style="fill:var(--good);opacity:.75"/>' + T(122, 226, "tároló", K.B);
          o += L([[168, 170], [238, 170]], on ? K.HI : K.OFF, on ? 5 : 2) + (on ? K.FLOW([[168, 170], [238, 170]], s, { col: K.CUR, v: 110 }) : "") + radio(278, 148, on, u) + T(278, 200, on ? "egy üzenet!" : "alszik", on ? K.fc(K.HI) : K.MUT);
          return o + T(278, 60, Math.round(lv * 100) + " %", K.fc(lv > 0.95 || on ? K.HI : K.ON) + "font-size:20px;") + T(278, 80, "összegyűlt", K.MUT);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["12"] = {
    id: "12",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-miert-energia", level: "alap", src: "02a: 24, 26; ZH: 9",
        title: "Mérőállomás a hegytetőn, konnektor nélkül",
        html:
          STORY(`<p>Kis időjárás-állomást kell feltenned egy hegy tetejére. Hőmérséklet, szél, percenként egy rádióüzenet. Minden kész, összecsomagolsz. Aztán valaki megkérdezi: <strong>„És mibe dugod be?”</strong></p><p>A legközelebbi konnektor három kilométerre van, a csúcsra négy óra az út gyalog. Ez a tétel arról szól, mit teszel ilyenkor.</p>`) +
          `<h3>Három út az energiához</h3>` +
          "<p>Egy IoT-végberendezés mér, számol és kommunikál. Mindehhez elektromos energia kell: a mikroprocesszornak, a valós idejű órának, az érzékelőknek és a rádiós adó-vevőnek is. Az eszközök gyakran „a végeken”, a rendszer szélén dolgoznak, ahol az energiaellátás nem magától értetődő.</p>" +
          "<p>Három nagy lehetőség van:</p>" +
          "<ul>" +
          "<li><strong>Klasszikus energiaforrás:</strong> a hálózatról, konnektorból való táplálás, de ide tartozik a generátor, a napelem és a szélturbina is.</li>" +
          "<li><strong>Tárolt energia:</strong> az eszköz egy energiatárolóból él, amelyet előre feltöltöttünk.</li>" +
          "<li><strong>Energia-betakarítás:</strong> az eszköz a környezetéből gyűjt kevés energiát, például fényből vagy mozgásból.</li>" +
          "</ul>" +
          `<p>Az energia útja mindig ugyanaz: forrás → (tároló) → fogyasztó.</p>` +
          TRY(`Próbáld ki, hogyan változik az áramlás a forrással:`) +
          THINK(`A hegyi állomásnál melyik út esik ki először?`, `A <strong>vezetékes hálózat</strong>: három kilométer kábelt senki sem fektet le egy hőmérőnek. Marad a tárolt energia, a napelem vagy a betakarítás, esetleg ezek együtt.`) +
          SAY(`Az IoT-végberendezésnek a méréshez, a számoláshoz és a kommunikációhoz is energia kell. Három út van: klasszikus energiaforrás, előre feltöltött energiatároló és energia-betakarítás a környezetből. Az energia útja: forrás, esetleg tároló, fogyasztó.`),
        widget: flowWidget,
        keyPoints: [
          "A végberendezésnek a méréshez, a számoláshoz és a kommunikációhoz is energia kell.",
          "Három út: klasszikus forrás, tárolt energia, energia-betakarítás.",
          "A betakarítás csak kevés energiát ad, ezért csak kis fogyasztású eszközöknek elég."
        ]
      },
      {
        id: "alap-tarolas", level: "alap", src: "02a: 25; ZH: 9",
        title: "A tartály és a csap",
        html:
          STORY(`Két hordó víz áll előtted. Az egyik hatalmas, de csak <strong>cseppen</strong> a csapja. A másik kicsi, de ha kinyitod, <strong>egy pillanat alatt</strong> kiürül. Melyik a jobb? Attól függ, tüzet oltasz vagy virágot locsolsz.`) +
          `<h3>Két külön kérdés</h3>` +
          "<p>Egy energiatároló olyan, mint egy <strong>víztartály csappal</strong>:</p>" +
          "<ul>" +
          "<li>a <strong>tartály mérete</strong> mutatja, mennyi energia fér bele;</li>" +
          "<li>a <strong>csap szélessége</strong> mutatja, milyen gyorsan tudjuk kiengedni, vagyis mekkora teljesítményt tud adni.</li>" +
          "</ul>" +
          "<p>Nem csak az számít, mennyi energiát tárol egy tároló: az is, mekkora, mennyire nehéz, milyen körülmények között működik, hogyan lehet feltölteni, meddig bírja, és biztonságos-e. Ezeket a szempontokat később pontosan sorra vesszük.</p>" +
          THINK(`A hegyi állomás egész nap szunyókál, de percenként egyszer nagyot kiált rádión. Nagy tartály kell neki vagy széles csap?`, `<strong>Mindkettő.</strong> A hosszú üzemidőhöz nagy tartály, a rádióadáshoz széles csap. Ezért gyakran két tárolót tesznek egymás mellé.`) +
          SAY(`Az energiatároló olyan, mint egy víztartály csappal. A tartály mérete az, hogy mennyi energia fér bele, a csap szélessége az, hogy milyen gyorsan adható le. Emellett számít a méret, a tömeg, a működési körülmények, a töltés, az élettartam és a biztonság.`),
        keyPoints: [
          "Hasonlat: tartály mérete = mennyi energia fér bele; csap szélessége = milyen gyorsan adható le.",
          "A tároló szempontjai: méret, tömeg, működési körülmények, töltés, élettartam, biztonság."
        ]
      },
      {
        id: "alap-betakaritas", level: "alap", src: "02a: 26",
        title: "Morzsákból is meg lehet élni",
        html:
          STORY(`Mi lenne, ha az állomás <strong>soha nem kérne enni</strong>? A hegyen fúj a szél, süt a nap, nappal meleg, éjjel hideg. Csupa mozgás és különbség. Morzsák, de egész nap potyognak.`) +
          `<h3>Energia ott, ahol változás van</h3>` +
          "<p>A környezetünkben folyamatosan változnak az állapotok: valami meleg, valami hideg; rádiójelek terjednek; világít a fény; mozgunk mi és mozognak a gépek. Ahol ilyen változás van, ott energia is van, és ennek egy része elektromos energiává alakítható. Ezt hívjuk <strong>energia-betakarításnak (energy harvesting)</strong>.</p>" +
          "<p>Hétköznapi forrásai:</p>" +
          "<ul>" +
          "<li><strong>fény</strong>, akár beltéri fény is;</li>" +
          "<li><strong>mozgás</strong>: emberi mozgás vagy gépek mechanikai mozgása;</li>" +
          "<li><strong>hő</strong>: az emberi test melege vagy ipari hőmérsékletek;</li>" +
          "<li><strong>rádióhullámok (RF-jelek)</strong>.</li>" +
          "</ul>" +
          LOOP("harvest", `A vízcsepp az energia hasonlata. Az arányok nem méretarányosak.`) +
          "<p>A betakarított energia kevés. Egy óra, egy érzékelő vagy egy kis rádiós eszköz még elélhet belőle, egy laptop vagy egy GSM mobil adó-vevő már nem.</p>" +
          THINK(`Van karóra, amely a csuklód mozgásából él. Miért nincs ilyen telefon?`, `Mert a mozgásod csak <strong>mikrowattokat</strong> ad. Az órának ez elég, a telefon rádiója ennek a százezerszeresét kéri.`) +
          SAY(`Az energia-betakarítás azt jelenti, hogy az eszköz a környezet állapotváltozásaiból nyer elektromos energiát. Forrása lehet fény, mozgás, hő vagy rádiójel. Kevés energiát ad, ezért kis fogyasztású eszközöknek való.`),
        keyPoints: [
          "Energia-betakarítás: a környezet állapotváltozásából nyerünk elektromos energiát.",
          "Források: fény, mozgás, hő, rádiójelek.",
          "Kevés energiát ad: kis fogyasztású eszközöknek való."
        ]
      },

      // ============================== HALADO
      {
        id: "energiaforrasok", level: "halado", src: "02a: 26; ZH: 9",
        title: "Mit vihetsz fel a hegyre? Az energiaforrások",
        html:
          STORY(`Listát írsz: kábel, generátor, napelem, kis szélkerék… és valaki viccből odaírja: „atomreaktor”. <strong>Rendezzük két csoportba</strong>, mert a vizsgán is így kérik.`) +
          `<h3>Két csoport</h3><p>Az első csoportba az tartozik, ami <strong>„rendes” energiaforrás</strong>, sok wattal. A másodikba az, ami a környezet morzsáit szedi össze.</p>` +
          "<p>Az IoT-végberendezések energiaforrásai két csoportba sorolhatók.</p>" +
          "<h4>1. Klasszikus energiaforrások</h4>" +
          "<ul>" +
          "<li><strong>„Üzemi” betáplálás (konnektor):</strong> a hagyományos vezetékes táplálás a hálózatról.</li>" +
          "<li><strong>Generátor</strong> (hagyományos).</li>" +
          "<li><strong>Napelemek (solar panel).</strong></li>" +
          "<li><strong>Szélturbina</strong>, akár kicsi is.</li>" +
          "<li><strong>Nukleáris energia</strong>: elvileg szóba jön, de egy IoT-végberendezésnél nagyon kétséges megoldás.</li>" +
          "</ul>" +
          "<h4>2. Energia-betakarítás (energy harvesting)</h4>" +
          "<p>A környezet állapotváltozásaiból nyert energia: rádiójelek, mozgás, fény, hőmérséklet.</p>" +
          "<p>Az energiatárolásnak saját szempontjai vannak: méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések.</p>" +
          THINK(`A napelem a klasszikus források között szerepel, a „fény” viszont a betakarításnál. Nem ellentmondás?`, `A <strong>mennyiség</strong> a különbség. Egy napelemtábla wattokat ad, ez rendes áramforrás. Egy számológép kis cellája beltéri fényből mikrowattokat csipeget, ez betakarítás.`) +
          SAY(`Az energiaforrások két csoportja: a klasszikus források, vagyis az üzemi betáplálás a hálózatról, a generátor, a napelem és a szélturbina, valamint az energia-betakarítás, amely a környezet állapotváltozásaiból, például fényből, mozgásból, hőből vagy rádiójelekből nyer energiát.`),
        keyPoints: [
          "Klasszikus: üzemi betáplálás (konnektor), generátor, napelem, szélturbina; a nukleáris csak elvi lehetőség.",
          "Másik csoport: energia-betakarítás a környezetből.",
          "A vezetékes, hálózati táplálás neve: „üzemi” betáplálás."
        ]
      },
      {
        id: "primer-akkumulator", level: "halado", src: "tankönyvi kiegészítés",
        title: "Egyszer használatos vagy tölthető?",
        html:
          STORY(`Felviszel egy elemet a hegyre. Ha lemerül, valakinek <strong>négy órát kell gyalogolnia</strong>, hogy kicserélje. Vigyél inkább tölthetőt? De mivel töltöd odafent? Nézzük meg, mi zajlik bennük.`) +
          "<p>A hálózat nélkül működő eszközt legtöbbször <strong>elektrokémiai cella</strong> táplálja: a benne zajló kémiai reakció adja az áramot. A két csoportot az választja el, hogy ez a reakció visszafordítható-e.</p>" +
          LOOP("cell", `Egyszerűsített rajz. A cella belsejében ionok, a külső körben elektronok mozognak.`) +
          "<h3>Primer elem: egyszer használható</h3>" +
          "<p>A <strong>primer elem</strong> reakciója nem fordítható vissza, ezért nem tölthető újra. Ha lemerült, cserélni kell.</p>" +
          "<ul><li><strong>Alkáli elem:</strong> 1,5 V, olcsó, mindenhol kapható.</li>" +
          "<li><strong>Lítium gombelem</strong> (például CR2032): 3 V, kicsi, kb. 220 mAh.</li>" +
          "<li><strong>Lítium-tionil-klorid elem:</strong> 3,6 V, nagy az energiasűrűsége, és évente csak kb. 1 %-ot veszít a töltéséből. Sok évig működő mérőórákba, érzékelőkbe való.</li></ul>" +
          "<h3>Újratölthető akkumulátor</h3>" +
          "<p>Az <strong>akkumulátor</strong> (szekunder cella) reakciója visszafordítható: töltéskor az áram visszaállítja az eredeti állapotot. Az értékek nagyságrendiek:</p>" +
          "<table><thead><tr><th>Típus</th><th>Cella&shy;feszült&shy;ség</th><th>Energia&shy;sűrűség</th><th>Töltési ciklus</th></tr></thead><tbody>" +
          "<tr><td><strong>Lítiumion</strong></td><td>3,6–3,7 V</td><td>150–250 Wh/kg</td><td>500–1000</td></tr>" +
          "<tr><td><strong>Lítium-vas-foszfát</strong></td><td>3,2 V</td><td>90–160 Wh/kg</td><td>2000 fölött</td></tr>" +
          "<tr><td><strong>Nikkel-metál-hidrid</strong></td><td>1,2 V</td><td>60–120 Wh/kg</td><td>500–1000</td></tr></tbody></table>" +
          "<p>A lítiumos akkumulátort nem szabad túltölteni és mélyen kisütni, ezért töltő- és védőáramkör kell hozzá.</p>" +
          "<h3>Az akkumulátoros ellátás jellemzői</h3>" +
          "<ul><li><strong>Kapacitás</strong> (mAh): mennyi töltést ad le.</li>" +
          "<li><strong>Névleges feszültség</strong> (V): ehhez kell illeszteni az áramkört.</li>" +
          "<li><strong>Belső ellenállás:</strong> nagy áramnál emiatt esik a feszültség, például rádióadáskor.</li>" +
          "<li><strong>Önkisülés:</strong> használat nélkül is veszít a töltéséből.</li>" +
          "<li><strong>Ciklusélettartam:</strong> ennyiszer tölthető, mire a kapacitása érezhetően csökken.</li>" +
          "<li><strong>Hőmérséklet:</strong> hidegben kevesebb energia vehető ki belőle.</li></ul>" +
          `<h3>Meddig bírja az eszköz?</h3><p>Mintha azt kérdeznéd: meddig elég a tartály, ha ennyi csepeg belőle?</p>` +
          "<div class='eq' role='math' aria-label='üzemidő közelítőleg kapacitás, osztva: átlagáram'>üzemidő ≈ <span class='fr'><span>kapacitás</span><span>átlagáram</span></span></div><ul class='eq-parts'><li><strong>üzemidő</strong>: órában</li><li><strong>kapacitás</strong>: az elem vagy akkumulátor töltése, mAh-ban</li><li><strong>átlagáram</strong>: az eszköz átlagos árama, mA-ben; az alvó állapottal együtt számoljuk</li></ul>" +
          "<p>Példa: 220 mAh-s gombelem és 10 µA átlagáram esetén 220 / 0,01 = 22 000 óra, kb. 2,5 év. A valóságban ennél kevesebb, az önkisülés és a csúcsáramok miatt.</p>" +
          "<h3>Melyiket válasszuk?</h3>" +
          "<ul><li><strong>Primer elem:</strong> ha az eszköz nagyon keveset fogyaszt, ritkán ad, és nehéz hozzáférni.</li>" +
          "<li><strong>Akkumulátor:</strong> ha többet fogyaszt, és rendszeresen tölthető, például hálózatról vagy napelemről.</li></ul>" +
          THINK(`1000 mAh-s akkumulátor, 0,5 mA átlagáram. Meddig bírja?`, `1000 / 0,5 = <strong>2000 óra</strong>, kb. 83 nap. Ha az átlagáramot a tizedére viszed le, több mint két évig.`) +
          SAY(`A primer elem reakciója nem fordítható vissza, ezért nem tölthető, cserélni kell. Az akkumulátoré visszafordítható, ezért tölthető. Fontos jellemzők: kapacitás, névleges feszültség, belső ellenállás, önkisülés, ciklusélettartam és a hőmérséklet hatása. Az üzemidő közelítőleg a kapacitás osztva az átlagárammal.`),
        keyPoints: [
          "Primer elem: nem tölthető újra, cserélni kell. Akkumulátor: a reakció visszafordítható, ezért tölthető.",
          "Primer: alkáli 1,5 V, lítium gombelem 3 V, lítium-tionil-klorid 3,6 V.",
          "Akkumulátor: lítiumion 3,6–3,7 V, lítium-vas-foszfát 3,2 V, nikkel-metál-hidrid 1,2 V.",
          "Üzemidő ≈ kapacitás / átlagáram."
        ]
      },
      {
        id: "tarolas-szempontok", level: "halado", src: "02a: 25; ZH: 9",
        title: "Hat kérdés, mielőtt elindulsz",
        html:
          STORY(`Mielőtt bepakolod a hátizsákot, végigkérdezed: <strong>elfér? elbírom? kibírja a mínusz húszat? hogyan töltöm? meddig él? nem gyullad ki?</strong> Pontosan ez a hat szempont.`) +
          `<h3>A hat szempont</h3>` +
          "<p>Egy energiatároló kiválasztásakor hat szempontot kell mérlegelni:</p>" +
          "<table><thead><tr><th>Szempont</th><th>Mit kérdezünk?</th></tr></thead><tbody>" +
          "<tr><td><strong>Méret</strong></td><td>Mekkora helyet foglal az eszközben?</td></tr>" +
          "<tr><td><strong>Tömeg</strong></td><td>Mennyire nehéz?</td></tr>" +
          "<tr><td><strong>Működési körülmények</strong></td><td>Milyen környezetben kell működnie?</td></tr>" +
          "<tr><td><strong>Töltés</strong></td><td>Hogyan tölthető fel?</td></tr>" +
          "<tr><td><strong>Élettartam</strong></td><td>Meddig használható?</td></tr>" +
          "<tr><td><strong>Biztonsági kérdések</strong></td><td>Okozhat-e veszélyt?</td></tr>" +
          "</tbody></table>" +
          "" +
          THINK(`Ugyanaz a hat szempont egy szívritmus-szabályozónál. Melyik kettő a legfontosabb?`, `A <strong>biztonság</strong> és az <strong>élettartam</strong>. A cseréhez műtét kell. A hegyen inkább a hideg és a tömeg dönt.`) +
          SAY(`Az energiatároló kiválasztásakor hat szempontot mérlegelek: méret, tömeg, működési körülmények, töltés, élettartam és biztonság. A tárolókat az energiasűrűség és a teljesítménysűrűség alapján kategorizáljuk.`),
        keyPoints: [
          "Hat szempont: méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések.",
          "Az energiatárolókat az energiasűrűség (Wh/kg) és a teljesítménysűrűség (kW/kg) alapján kategorizáljuk."
        ]
      },
      {
        id: "energia-teljesitmenysuruseg", level: "halado", src: "ZH: 9",
        title: "Maratonista vagy sprinter?",
        html:
          STORY(`A maratonista órákig fut, de nem tud robbanni. A sprinter tíz másodpercig verhetetlen, aztán összeesik. Az energiatárolók között is <strong>van maratonista, és van sprinter</strong>. A hegyi állomásnak mindkettő kell.`) +
          `<h3>Két sűrűség</h3>` +
          "<p>Az energiatárolókat két jellemző alapján kategorizáljuk:</p>" +
          "<ul>" +
          "<li><strong>Energiasűrűség (energy density)</strong>, mértékegysége <strong>Wh/kg</strong>: mennyi energiát tárol a tároló egy kilogrammnyi tömegére vetítve. A hasonlatban: mekkora a tartály.</li>" +
          "<li><strong>Teljesítménysűrűség (power density)</strong>, mértékegysége <strong>kW/kg</strong>: mekkora teljesítményt tud leadni egy kilogrammnyi tömegre vetítve, vagyis milyen gyorsan tudja átadni az energiát. A hasonlatban: milyen széles a csap.</li>" +
          "</ul>" +
          `<div data-widget></div>` +
          "<h3>Miért számít mindkettő?</h3><ul><li><strong>Az energiasűrűség az üzemidőt szabja meg:</strong> ugyanakkora tömegből meddig működik az eszköz.</li><li><strong>A teljesítménysűrűség a csúcsterhelést:</strong> elbírja-e a rövid, nagy áramot, például rádióadáskor.</li></ul>" +
          `<p>Nézd meg a párost munka közben:</p>` +
          LOOP("cap", `Az állomás percenként egyszer ad rádión. A kék görbe az elem árama, a narancs a kondenzátoré.`) +
          "<p>Példa: a <strong>szuperkondenzátor</strong> kevés energiát tárol (1–10 Wh/kg), de nagyon gyorsan leadja (akár 10 kW/kg). A lítiumion-akkumulátor fordítva: sokat tárol, de lassabban adja le. Ezért gyakori páros: az akkumulátor vagy elem adja az energiát, a kondenzátor fedezi a csúcsokat.</p>" +
          THINK(`Miért nem elég egyedül a szuperkondenzátor?`, `Mert <strong>kicsi a tartálya</strong>: 1–10 Wh/kg, tizedannyi vagy még kevesebb, mint a lítiumioné. Néhány adás után kiürülne.`) +
          SAY(`Az energiasűrűség, wattóra per kilogramm, azt mutatja, mennyi energiát tárol egy kilogramm, ez szabja meg az üzemidőt. A teljesítménysűrűség, kilowatt per kilogramm, azt, milyen gyorsan adja le, ez a csúcsterhelésnél számít. A szuperkondenzátor kevés energiát tárol, de gyorsan leadja, az akkumulátor fordítva.`),
        widget: tankWidget,
        keyPoints: [
          "Energiasűrűség: Wh/kg, mennyi energiát tárol kilogrammonként.",
          "Teljesítménysűrűség: kW/kg, mekkora teljesítményt ad le kilogrammonként (milyen gyorsan).",
          "Az energiatárolókat e kettő alapján kategorizáljuk."
        ]
      },
      {
        id: "betakaritas-definicio", level: "halado", src: "02a: 26",
        title: "A pontos definíció",
        html:
          STORY(`Egy egyenletesen forró kőből nem lehet áramot csinálni. Egy forró kőből <strong>hideg patak mellett</strong> igen. Mi a különbség? Ez a definíció lényege.`) +
          `<h3>A kulcsszó: állapotváltozás</h3>` +
          "<p><strong>Definíció:</strong> energia-betakarítás (energy harvesting) esetén bármely rendszer, amely állapotváltozást jelent (például meleg → hideg, rádiójelek, fény), a saját energiaformáját elektromos energiává tudja alakítani.</p>" +
          "<p>A lényeg tehát az <strong>állapotváltozás</strong>: hőmérséklet-különbség, rádiójel, fény vagy mozgás. Ebből az eszköz a saját működéséhez nyer elektromos energiát.</p>" +
          "<p>A betakarítható források, gyengébbtől az erősebb felé:</p>" +
          "<ul>" +
          "<li>rádiójelek (RF-jelek) és emberi mozgás;</li>" +
          "<li>beltéri fény és emberi testhő;</li>" +
          "<li>mechanikai mozgás és ipari hőmérsékletek.</li>" +
          "</ul>" +
          "<p>Hogy pontosan mennyit adnak, és ez mire elég, azt a teljesítményskála fejezete mutatja meg.</p>" +
          THINK(`Testhőből működő karórát viselsz szaunában, ahol a levegő is testmeleg. Mi lesz?`, `<strong>Megáll.</strong> Hiába meleg minden, nincs hőmérséklet-<strong>különbség</strong>, tehát nincs miből energiát nyerni.`) +
          SAY(`Energia-betakarításnál bármely rendszer, amely állapotváltozást jelent, például meleg és hideg között, rádiójelekben vagy fényben, a saját energiaformáját elektromos energiává tudja alakítani. A leggyengébb források a rádiójelek és az emberi mozgás, a legerősebbek a mechanikai mozgás és az ipari hőmérsékletek.`),
        keyPoints: [
          "Bármely állapotváltozást jelentő rendszer (meleg → hideg, rádiójelek, fény) energiája elektromos energiává alakítható.",
          "Források: RF-jelek, emberi mozgás, beltéri fény, emberi testhő, mechanikai mozgás, ipari hőmérsékletek."
        ]
      },

      // ============================== INTENZIV
      {
        id: "teljesitmeny-skala", level: "intenziv", src: "02a: 26",
        title: "Ki mennyit eszik? A teljesítményskála",
        html:
          STORY(`Egy hangya, egy macska, egy ló és egy kamion. Mind „fogyaszt”, de más világban él. Az elektronikánál is így van: a készenlétben alvó processzor és a kézifúró között <strong>tízmilliárdszoros</strong> a különbség.`) +
          `<h3>Tízszeres lépések</h3>` +
          "<p>Az eszközök teljesítményigénye sok nagyságrendet fog át. Egy logaritmikus skálán, ahol minden lépés tízszeres, ez így néz ki:</p>" +
          "<table><thead><tr><th>Teljesítmény</th><th>Eszköz</th></tr></thead><tbody>" +
          "<tr><td>10 nW</td><td>µProcesszor készenléti (standby) állapotban</td></tr>" +
          "<tr><td>100 nW</td><td>valós idejű óra (Real Time Clock)</td></tr>" +
          "<tr><td>1 µW</td><td>karóra, kis számológép</td></tr>" +
          "<tr><td>10 µW</td><td>RFID-címke</td></tr>" +
          "<tr><td>100 µW</td><td>hallókészülék, szenzorok, távirányítók</td></tr>" +
          "<tr><td>1 mW</td><td>vezeték nélküli szenzor, FM adó-vevő</td></tr>" +
          "<tr><td>10 mW</td><td>Bluetooth 4 adó-vevő</td></tr>" +
          "<tr><td>100 mW</td><td>GPS</td></tr>" +
          "<tr><td>1 W</td><td>GSM mobil adó-vevő</td></tr>" +
          "<tr><td>10 W</td><td>laptop, tablet</td></tr>" +
          "<tr><td>100 W</td><td>elektromos kéziszerszámok, kis szerver</td></tr>" +
          "</tbody></table>" +
          "<p>A skála két vége között tíz nagyságrend, vagyis tízmilliárdszoros különbség van. Az interaktív ábrán koppints egy eszközre vagy egy forrásra, és a csúszkával nézd meg, hogy egy adott fogyasztás ellátható-e betakarítással.</p>" +
          `<div data-widget></div>` +
          THINK(`Ha csak három értéket jegyzel meg, melyik legyen az?`, `<strong>Karóra 1 µW, Bluetooth 10 mW, GSM 1 W.</strong> Ezek közé a többit már be tudod lőni.`) +
          SAY(`A teljesítményskála tíz nagyságrendet fog át: a készenlétben lévő processzor 10 nanowatt, a karóra 1 mikrowatt, egy Bluetooth-adóvevő 10 milliwatt, a GPS 100 milliwatt, a GSM 1 watt, a laptop 10 watt. A betakarítás kb. 100 milliwattig elfogadható.`),
        widget: scaleWidget,
        keyPoints: [
          "Skála: 10 nW (µProcesszor készenlét) … 100 W (kéziszerszám, kis szerver).",
          "Bluetooth 4 adó-vevő 10 mW, GPS 100 mW, GSM 1 W.",
          "Kb. 100 mW-ig (a GPS-ig bezárólag) elfogadható a betakarítás."
        ]
      },
      {
        id: "betakaritas-lehetosegek-korlatok", level: "intenziv", src: "02a: 26",
        title: "Meddig elég a morzsa? Lehetőségek és korlátok",
        html:
          STORY(`A hegyi állomás szélből és fényből él. Főnököd fellelkesül: „Tegyünk rá GSM-modemet és kamerát is!” Neked kell megmondanod, <strong>hol a határ</strong>, és miért.`) +
          "<h4>Mely forrás mekkora teljesítményt ad?</h4>" +
          "<table><thead><tr><th>Forrás</th><th>Tartomány</th><th>Ide eső eszközök</th></tr></thead><tbody>" +
          "<tr><td>Rádiójelek (RF), emberi mozgás</td><td>100 nW – 10 µW</td><td>valós idejű óra, karóra, kis számológép, RFID-címke</td></tr>" +
          "<tr><td>Beltéri fény, emberi testhő</td><td>10 µW – 1 mW</td><td>RFID-címke, hallókészülék, szenzorok, távirányítók, vezeték nélküli szenzor, FM adó-vevő</td></tr>" +
          "<tr><td>Mechanikai mozgás, ipari hőmérsékletek</td><td>1 mW – 100 mW</td><td>vezeték nélküli szenzor, FM adó-vevő, Bluetooth 4 adó-vevő, GPS</td></tr>" +
          "</tbody></table>" +
          "<h4>Lehetőségek</h4>" +
          "<p>A betakarítás a skála elejétől <strong>kb. 100 mW-ig</strong> elfogadható megoldás. Ebbe a sávba esik a µProcesszor készenléti állapota, a valós idejű óra, a karóra, a kis számológép, az RFID-címke, a hallókészülék, a szenzorok és távirányítók, a vezeték nélküli szenzor, az FM adó-vevő, a Bluetooth 4 adó-vevő és a GPS. Köztük érzékelők és rádiós adó-vevők is vannak.</p>" +
          "<h4>Korlátok</h4>" +
          "<ul>" +
          "<li><strong>Teljesítményhatár:</strong> kb. 100 mW fölött a betakarítás már nem elfogadható. Kiesik a GSM mobil adó-vevő (1 W), a laptop és a tablet (10 W), az elektromos kéziszerszám és a kis szerver (100 W).</li>" +
          "<li><strong>A forrás is számít:</strong> a gyengébb források csak a skála alját fedik le. Rádiójelekből vagy emberi mozgásból legfeljebb kb. 10 µW nyerhető, ez egy RFID-címkéhez elég. Bluetooth 4 adó-vevőhöz (10 mW) vagy GPS-hez (100 mW) már mechanikai mozgás vagy ipari hőmérséklet kell.</li>" +
          "</ul>" +
          THINK(`Bluetooth-szenzort akarsz működtetni a viselője mozgásából. Menni fog?`, `Folyamatosan <strong>nem</strong>: a mozgás legfeljebb kb. 10 µW, a Bluetooth 10 mW, ezerszeres a különbség. Úgy viszont igen, ha sokáig gyűjtöd, és csak ritkán, pillanatokra kapcsolod be.`) +
          SAY(`A rádiójelek és az emberi mozgás legfeljebb 10 mikrowattot, a beltéri fény és a testhő legfeljebb 1 milliwattot, a mechanikai mozgás és az ipari hő legfeljebb 100 milliwattot ad. Ezért szenzorok, RFID, Bluetooth és GPS ellátható betakarításból, a GSM, a laptop és a kéziszerszám már nem.`),
        keyPoints: [
          "RF, emberi mozgás: 100 nW – 10 µW; beltéri fény, emberi testhő: 10 µW – 1 mW; mechanikai mozgás, ipari hőmérsékletek: 1 – 100 mW.",
          "Kb. 100 mW-ig elfogadható: szenzorok, RFID, Bluetooth 4, GPS.",
          "Nem elfogadható: GSM (1 W), laptop/tablet (10 W), kéziszerszám/kis szerver (100 W)."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "02a: 24–26; ZH: 9",
        title: "Felelet-vázlat a szóbeli vizsgára",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a hegytetőre: <strong>mibe dugod be?</strong> (források) → <strong>egyszer használatos vagy tölthető?</strong> (elem, akkumulátor) → <strong>tartály és csap</strong> (a két sűrűség) → <strong>morzsák</strong> (betakarítás) → <strong>meddig elég?</strong> (100 mW-os határ).`) +
          "<p>A tétel minden kérdésrészére, sorrendben:</p>" +
          "<ol>" +
          "<li><strong>Lehetséges energiaellátási megoldások.</strong> Két forráscsoport: klasszikus források és energia-betakarítás; mellettük az energiatárolás.<ul>" +
          "<li>Klasszikus: „üzemi” betáplálás (konnektor), ez a hagyományos vezetékes táplálás; generátor; napelemek; szélturbina (akár kicsi); a nukleáris energia csak elvi lehetőség.</li>" +
          "<li>Primer elem: nem tölthető újra, cserélni kell (alkáli, lítium gombelem, lítium-tionil-klorid). Akkumulátor: újratölthető (lítiumion, lítium-vas-foszfát, nikkel-metál-hidrid).</li>" +
          "<li>Az energiatárolás szempontjai: méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések.</li></ul></li>" +
          "<li><strong>Az akkumulátoros ellátás jellemzői.</strong> Kapacitás, feszültség, belső ellenállás, önkisülés, ciklusélettartam, hőmérséklet. Üzemidő ≈ kapacitás / átlagáram. Az energiatárolás hat szempontja: méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések.</li>" +
          "<li><strong>Energiasűrűség és teljesítménysűrűség.</strong> Energiasűrűség: Wh/kg, mennyi energia jut egy kilogrammra. Teljesítménysűrűség: kW/kg, mekkora teljesítmény adható le kilogrammonként, vagyis milyen gyorsan. Jelentőségük: az első az üzemidőt, a második a leadható csúcsteljesítményt szabja meg. Hasonlat: tartály mérete és csap szélessége.</li>" +
          "<li><strong>Az energia-betakarítás alapelve.</strong> Bármely rendszer, amely állapotváltozást jelent (meleg → hideg, rádiójelek, fény), a saját energiaformáját elektromos energiává tudja alakítani.</li>" +
          "<li><strong>Energiaforrásai, teljesítménnyel.</strong> RF-jelek és emberi mozgás: 100 nW – 10 µW. Beltéri fény és emberi testhő: 10 µW – 1 mW. Mechanikai mozgás és ipari hőmérsékletek: 1 mW – 100 mW.</li>" +
          "<li><strong>Alkalmazási lehetőségek és korlátok.</strong> Rajzold fel a logaritmikus skálát 10 nW-tól 100 W-ig. Kb. 100 mW-ig elfogadható a betakarítás: µProcesszor készenlét (10 nW), valós idejű óra (100 nW), karóra és kis számológép (1 µW), RFID-címke (10 µW), hallókészülék, szenzorok, távirányítók (100 µW), vezeték nélküli szenzor, FM adó-vevő (1 mW), Bluetooth 4 (10 mW), GPS (100 mW). Fölötte nem: GSM (1 W), laptop, tablet (10 W), kéziszerszám, kis szerver (100 W). A gyengébb forrás csak a skála alját fedi le.</li>" +
          "</ol>",
        keyPoints: [
          "Mindig rajzold fel a skálát: eszközök, források tartománya, 100 mW-os határ.",
          "Az energiasűrűséget és a teljesítménysűrűséget mértékegységgel együtt mondd: Wh/kg, kW/kg.",
          "A forrásoknál ne felejtsd: a hálózati táplálás neve „üzemi” betáplálás."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mire használ energiát egy IoT-végberendezés?", a: "A méréshez, a számoláshoz (mikroprocesszor), az időméréshez (valós idejű óra) és a kommunikációhoz (rádiós adó-vevő)." },
      { level: "alap", q: "Milyen három fő úton juthat energiához egy IoT-eszköz?", a: "Klasszikus energiaforrásból (pl. hálózat), tárolt energiából, és energia-betakarítással a környezetből." },
      { level: "alap", q: "Mit mutat a tartály–csap hasonlatban a tartály mérete és a csap szélessége?", a: "A tartály mérete: mennyi energiát tárol a tároló. A csap szélessége: milyen gyorsan tudja leadni, vagyis mekkora teljesítményt ad." },
      { level: "alap", q: "Mi az energia-betakarítás egyszerűen?", a: "A környezet állapotváltozásaiból (fény, mozgás, hő, rádiójelek) nyerünk elektromos energiát." },
      { level: "alap", q: "Elég-e a betakarított energia egy laptophoz?", a: "Nem. A betakarítás kevés energiát ad, kb. 100 mW-ig elfogadható; a laptop kb. 10 W-ot igényel." },
      { level: "halado", q: "Sorold fel a klasszikus energiaforrásokat!", a: "„Üzemi” betáplálás (konnektor), generátor (hagyományos), napelemek, szélturbina (akár kicsi); a nukleáris energia csak elvi lehetőség." },
      { level: "halado", q: "Mi a hagyományos vezetékes táplálás neve az energiaforrások között?", a: "„Üzemi” betáplálás, vagyis táplálás a hálózatról, konnektorból." },
      { level: "halado", q: "Hogyan kezeljük a nukleáris energiát mint IoT-energiaforrást?", a: "Csak elvi lehetőségként: egy végberendezésnél nagyon kétséges." },
      { level: "halado", q: "Mi a különbség a primer elem és az akkumulátor között?", a: "A primer elem reakciója nem fordítható vissza, ezért nem tölthető újra. Az akkumulátoré visszafordítható, ezért tölthető." },
      { level: "halado", q: "Hogyan becsülöd meg egy elemes eszköz üzemidejét?", a: "Üzemidő ≈ kapacitás / átlagáram. Például 220 mAh és 10 µA mellett kb. 22 000 óra, 2,5 év; a valóságban kevesebb." },
      { level: "halado", q: "Mire jó a szuperkondenzátor az elem mellett?", a: "Kevés energiát tárol, de nagy a teljesítménysűrűsége: fedezi a rövid csúcsokat, például a rádióadást." },
      { level: "halado", q: "Mi az energiatárolás hat szempontja?", a: "Méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések." },
      { level: "halado", q: "Mi az energiasűrűség mértékegysége, és mit fejez ki?", a: "Wh/kg: mennyi energiát tárol a tároló egy kilogrammnyi tömegre vetítve." },
      { level: "halado", q: "Mi a teljesítménysűrűség mértékegysége, és mit fejez ki?", a: "kW/kg: mekkora teljesítményt tud leadni a tároló kilogrammonként, vagyis milyen gyorsan adja át az energiát." },
      { level: "halado", q: "Mi alapján kategorizáljuk az energiatárolókat?", a: "Az energiasűrűség (Wh/kg) és a teljesítménysűrűség (kW/kg) alapján." },
      { level: "halado", q: "Miért nem elég csak az energiasűrűséget nézni?", a: "Mert egy tároló sok energiát tárolhat, mégsem tud gyorsan adni (szűk csap). A leadható teljesítményt a teljesítménysűrűség mutatja." },
      { level: "halado", q: "Mondd ki az energia-betakarítás definícióját!", a: "Bármely rendszer, amely állapotváltozást jelent (például meleg → hideg, rádiójelek, fény), a saját energiaformáját elektromos energiává tudja alakítani." },
      { level: "halado", q: "Sorold fel a betakarítható energiaforrásokat!", a: "Rádiójelek (RF), emberi mozgás, beltéri fény, emberi testhő, mechanikai mozgás, ipari hőmérsékletek." },
      { level: "intenziv", q: "Mekkora teljesítményt ad az RF-jelekből és az emberi mozgásból való betakarítás?", a: "100 nW – 10 µW." },
      { level: "intenziv", q: "Mekkora teljesítményt ad a beltéri fény és az emberi testhő?", a: "10 µW – 1 mW." },
      { level: "intenziv", q: "Mekkora teljesítményt ad a mechanikai mozgás és az ipari hőmérsékletek?", a: "1 mW – 100 mW." },
      { level: "intenziv", q: "Meddig elfogadható az energia-betakarítás?", a: "Kb. 100 mW-ig, a GPS-ig bezárólag. Az 1 W-os GSM-től felfelé már nem." },
      { level: "intenziv", q: "Mi van a teljesítményskála két végén?", a: "Alul 10 nW: µProcesszor készenléti állapotban. Felül 100 W: elektromos kéziszerszámok, kis szerver." },
      { level: "intenziv", q: "Mennyi teljesítmény kell egy valós idejű órának, egy karórának és egy RFID-címkének?", a: "Valós idejű óra: 100 nW; karóra, kis számológép: 1 µW; RFID-címke: 10 µW." },
      { level: "intenziv", q: "Mi tartozik a 100 µW-os és az 1 mW-os szinthez?", a: "100 µW: hallókészülék, szenzorok, távirányítók. 1 mW: vezeték nélküli szenzor, FM adó-vevő." },
      { level: "intenziv", q: "Mennyit igényel a Bluetooth 4 adó-vevő, a GPS és a GSM adó-vevő?", a: "Bluetooth 4: 10 mW; GPS: 100 mW; GSM mobil adó-vevő: 1 W." },
      { level: "intenziv", q: "Mely eszközöket nem lehet betakarítással ellátni?", a: "A kb. 100 mW fölöttieket: GSM mobil adó-vevő (1 W), laptop, tablet (10 W), elektromos kéziszerszámok, kis szerver (100 W)." },
      { level: "intenziv", q: "Milyen forrás kell egy 10 mW-os Bluetooth 4 adó-vevőhöz?", a: "Mechanikai mozgás vagy ipari hőmérsékletek (1–100 mW). Az RF, az emberi mozgás, a beltéri fény és az emberi testhő ehhez kevés." }
    ],

    quiz: [
      { level: "alap", q: "Melyik NEM tartozik az energia-betakarítás forrásai közé?", options: ["Beltéri fény", "Emberi mozgás", "Rádiójelek", "Konnektor"], answer: 3, explain: "A konnektor az „üzemi” betáplálás, klasszikus energiaforrás. A többi a környezetből betakarítható." },
      { level: "alap", q: "A tartály–csap hasonlatban mit jelent a csap szélessége?", options: ["Mennyi energiát tud összesen eltárolni", "Milyen gyorsan tudja leadni az energiát", "Hány töltési ciklust bír ki az élete során", "Mekkora a tároló fizikai tömege, mérete"], answer: 1, explain: "A csap szélessége a leadható teljesítményt, vagyis a leadás sebességét jelképezi." },
      { level: "alap", q: "Melyik eszközt lehet energia-betakarításból ellátni?", options: ["Laptop", "Elektromos kéziszerszám", "Karóra", "Kis szerver"], answer: 2, explain: "A karóra kb. 1 µW-ot igényel, ez bőven a 100 mW-os határ alatt van." },
      { level: "halado", q: "Évekig magára hagyott, alig fogyasztó érzékelő tápja melyik legyen?", options: ["Lítiumion-akkumulátor töltő nélkül", "Lítium-tionil-klorid primer elem", "Szuperkondenzátor egyedül", "Nikkel-metál-hidrid akkumulátor"], answer: 1, explain: "Nagy az energiasűrűsége, és évente csak kb. 1 %-ot veszít a töltéséből. Az akkumulátort tölteni kellene, a szuperkondenzátor pedig kevés energiát tárol." },
      { level: "halado", q: "Mi az energiasűrűség mértékegysége?", options: ["kW/kg", "Wh/kg", "W/m²", "Ah"], answer: 1, explain: "Energiasűrűség: Wh/kg. A kW/kg a teljesítménysűrűség mértékegysége." },
      { level: "halado", q: "Mi a teljesítménysűrűség mértékegysége?", options: ["kW/kg", "Wh/kg", "kWh", "V/kg"], answer: 0, explain: "Teljesítménysűrűség: kW/kg, a kilogrammonként leadható teljesítmény." },
      { level: "halado", q: "Mi alapján kategorizáljuk az energiatárolókat?", options: ["A méretük és a működési hőmérsékletük alapján", "Az energiasűrűség és a teljesítménysűrűség alapján", "Az élettartamuk és a biztonsági kockázatuk alapján", "A töltési idejük és a gyártási áruk alapján"], answer: 1, explain: "A tárolókat e kettő alapján kategorizáljuk: Wh/kg és kW/kg." },
      { level: "halado", q: "Melyik NEM az energiatárolás szempontja a hat közül?", options: ["Töltés módja és sebessége", "Élettartam és öregedés", "Biztonsági kérdések", "Adatátviteli sebesség"], answer: 3, explain: "A hat szempont: méret, tömeg, működési körülmények, töltés, élettartam, biztonsági kérdések." },
      { level: "halado", q: "Melyik klasszikus energiaforrás csak elvi lehetőség egy IoT-végberendezésnél?", options: ["Generátor", "Szélturbina", "Nukleáris energia", "Napelem"], answer: 2, explain: "A nukleáris energia csak elvi lehetőség; végberendezésnél nagyon kétséges." },
      { level: "halado", q: "Mi az energia-betakarítás alapja a definíció szerint?", options: ["Egy állapotváltozás energiájának elektromos energiává alakítása", "A hálózati táplálás eltárolása akkumulátorban, későbbi felhasználásra", "Az akkumulátor gyorstöltése nagyobb töltőárammal, rövidebb idő alatt", "Az energiafogyasztás csökkentése alvó üzemmel és ritkább mérésekkel"], answer: 0, explain: "Bármely állapotváltozást jelentő rendszer (meleg → hideg, rádiójelek, fény) energiája elektromos energiává alakítható." },
      { level: "intenziv", q: "Kb. mekkora teljesítményig elfogadható az energia-betakarítás?", options: ["10 µW", "1 mW", "100 mW", "10 W"], answer: 2, explain: "Kb. 100 mW-ig, a GPS-ig bezárólag; az 1 W-os GSM már kívül esik." },
      { level: "intenziv", q: "Mekkora tartományt fed le a beltéri fény és az emberi testhő?", options: ["100 nW – 10 µW", "10 µW – 1 mW", "1 mW – 100 mW", "100 mW – 1 W"], answer: 1, explain: "Beltéri fény, emberi testhő: 10 µW – 1 mW." },
      { level: "intenziv", q: "Mekkora tartományt fed le az RF-jelekből és az emberi mozgásból való betakarítás?", options: ["100 nW – 10 µW", "10 µW – 1 mW", "1 mW – 100 mW", "10 nW – 100 nW"], answer: 0, explain: "RF-jelek, emberi mozgás: 100 nW – 10 µW." },
      { level: "intenziv", q: "Melyik forráscsoport tartománya 1 mW – 100 mW?", options: ["RF-jelek, az emberi mozgás energiája", "Beltéri fény, az emberi test hője", "Mechanikai mozgás, ipari hőmérsékletek", "Üzemi betáplálás, hagyományos generátor"], answer: 2, explain: "Mechanikai mozgás és ipari hőmérsékletek: 1 mW – 100 mW." },
      { level: "intenziv", q: "Mekkora teljesítményt igényel a Bluetooth 4 adó-vevő?", options: ["10 µW", "1 mW", "10 mW", "1 W"], answer: 2, explain: "Bluetooth 4 adó-vevő: kb. 10 mW." },
      { level: "intenziv", q: "Melyik eszköz esik KÍVÜL a betakarítással elfogadható sávon?", options: ["GPS", "GSM mobil adó-vevő", "Hallókészülék", "RFID-címke"], answer: 1, explain: "A GSM mobil adó-vevő kb. 1 W-ot igényel, ez a kb. 100 mW-os határ fölött van." },
      { level: "intenziv", q: "Melyik eszköz igényel kb. 10 nW-ot?", options: ["Valós idejű óra működés közben", "µProcesszor készenléti állapotban", "RFID-címke olvasás közben", "Elektronikus karóra működés közben"], answer: 1, explain: "10 nW: µProcesszor standby. A valós idejű óra 100 nW, a karóra 1 µW, az RFID-címke 10 µW." },
      { level: "intenziv", q: "Mekkora teljesítményt igényel a GPS?", options: ["1 mW", "10 mW", "100 mW", "1 W"], answer: 2, explain: "GPS: kb. 100 mW, éppen a betakarítás elfogadható sávjának felső szélén." }
    ],

    sources: [
      "Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 24–26. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Hallgatói ZH-jegyzet, 9. pont (energiaellátás); kivonat: docs/forras/ZH-jegyzet.md"
    ]
  };
})();

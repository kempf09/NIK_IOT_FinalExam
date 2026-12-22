/* 8. tétel: I²C busz — topic module (lásd docs/topic-module-spec.md) */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   *  Segédfüggvények
   * ------------------------------------------------------------------ */
  var SVGNS = "http://www.w3.org/2000/svg";

  function build(doc, ns, tag, attrs, kids) {
    var e = ns ? doc.createElementNS(ns, tag) : doc.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "text") e.textContent = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? "" : String(v));
      });
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      e.appendChild(typeof c === "string" ? doc.createTextNode(c) : c);
    });
    return e;
  }
  function h(tag, attrs, kids) { return build(document, null, tag, attrs, kids); }
  function s(tag, attrs, kids) { return build(document, SVGNS, tag, attrs, kids); }

  function fmt(x, d) { return Number(x).toFixed(d).replace(".", ","); }
  function fmtR(ohm) {
    if (ohm >= 1000) return fmt(ohm / 1000, ohm >= 10000 ? 1 : 2) + " kΩ";
    return Math.round(ohm) + " Ω";
  }
  function fmtT(ns) { return ns >= 1000 ? fmt(ns / 1000, 2) + " µs" : Math.round(ns) + " ns"; }
  function hex2(v) { return "0x" + (v < 16 ? "0" : "") + v.toString(16).toUpperCase(); }
  function hex3(v) { var x = v.toString(16).toUpperCase(); while (x.length < 3) x = "0" + x; return "0x" + x; }
  function bin(v, n) { var r = ""; for (var i = n - 1; i >= 0; i--) r += (v >> i) & 1; return r; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function parseHexList(str, max) {
    return String(str).split(/[\s,;]+/).filter(Boolean).slice(0, max).map(function (t) {
      var v = parseInt(t.replace(/^0x/i, ""), 16);
      return isNaN(v) ? null : clamp(v, 0, 255);
    }).filter(function (v) { return v !== null; });
  }

  var CSS = [
    ".t08w{color:var(--text);font-size:14px;line-height:1.45;max-width:100%;}",
    ".t08w *{box-sizing:border-box;}",
    ".t08w svg{display:block;width:100%;height:auto;}",
    ".t08w h4{margin:14px 0 4px;font-size:15px;}",
    ".t08-row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center;}",
    ".t08-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0;}",
    ".t08w button{min-height:44px;min-width:44px;padding:6px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;cursor:pointer;}",
    ".t08w button.on,.t08w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent);font-weight:600;}",
    ".t08w label{display:flex;align-items:center;gap:8px;min-height:44px;}",
    ".t08w label.t08-field{flex-direction:column;align-items:stretch;gap:2px;font-size:13px;color:var(--muted);}",
    ".t08w input[type=range]{flex:1 1 140px;min-width:0;height:44px;accent-color:var(--accent);}",
    ".t08w input[type=checkbox]{width:22px;height:22px;accent-color:var(--accent);}",
    ".t08w input[type=text]{min-height:44px;width:100%;padding:6px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-family:ui-monospace,Menlo,Consolas,monospace;}",
    ".t08-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--border);border-radius:8px;background:var(--bg);max-width:100%;}",
    ".t08-scroll svg{width:auto;max-width:none;}",
    ".t08-panel{border:1px solid var(--border);border-radius:10px;padding:8px;background:var(--bg);}",
    ".t08-info{margin:8px 0;padding:8px 10px;border-left:4px solid var(--accent);background:var(--surface);border-radius:6px;min-height:3.2em;}",
    ".t08-info.good{border-left-color:var(--good);}.t08-info.bad{border-left-color:var(--bad);}.t08-info.warn{border-left-color:var(--warn);}",
    ".t08-chips{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0;}",
    ".t08-chip{font-size:12px;padding:3px 7px;border-radius:6px;border:1px solid var(--border);background:var(--surface);color:var(--muted);}",
    ".t08-chip.m{border-color:var(--sig1);}.t08-chip.s{border-color:var(--sig2);}",
    ".t08-chip.cur{outline:2px solid var(--accent);color:var(--text);font-weight:600;}",
    ".t08-chip.done{color:var(--text);}",
    ".t08-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--muted);margin:4px 0;}",
    ".t08-legend i{display:inline-block;width:18px;height:4px;border-radius:2px;vertical-align:middle;margin-right:4px;}",
    ".t08-mono{font-family:ui-monospace,Menlo,Consolas,monospace;}",
    ".t08-small{font-size:12px;color:var(--muted);}",
    ".t08w table{border-collapse:collapse;width:100%;font-size:12px;}",
    ".t08w td,.t08w th{border:1px solid var(--border);padding:3px 5px;text-align:left;}",
    ".t08w tr.hit td{background:var(--surface);outline:2px solid var(--accent);font-weight:600;}",
    ".t08-flow{stroke-dasharray:5 6;animation:t08flow .7s linear infinite;}",
    "@keyframes t08flow{to{stroke-dashoffset:-11;}}",
    "@media (prefers-reduced-motion:reduce){.t08-flow{animation:none;}}",
    ".t08-hot{cursor:pointer;}"
  ].join("\n");

  function mount(host) {
    host.textContent = "";
    host.appendChild(h("style", { text: CSS }));
    var root = h("div", { class: "t08w" });
    host.appendChild(root);
    return root;
  }
  function noop() {}
  function interact(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }

  /* Szegmentált gombsor (egy választható) */
  function seg(options, value, onChange) {
    var row = h("div", { class: "t08-row", role: "group" });
    var btns = options.map(function (o) {
      var b = h("button", { type: "button", text: o.label, onclick: function () { set(o.v); onChange(o.v); } });
      row.appendChild(b);
      return b;
    });
    function set(v) {
      value = v;
      btns.forEach(function (b, i) { b.setAttribute("aria-pressed", options[i].v === v ? "true" : "false"); });
    }
    set(value);
    return { el: row, set: set };
  }

  /* Lejátszó: Play/Pause/Step/Back/Reset/End. t folytonos 0..max */
  function Player(o) {
    var t = 0, playing = false, raf = 0, last = 0;
    var row = h("div", { class: "t08-row", role: "group", "aria-label": "Animáció vezérlése" });
    var bPlay = h("button", { type: "button", text: "▶ Lejátszás", onclick: function () { interact(o.ctx); if (playing) pause(); else play(); } });
    var bBack = h("button", { type: "button", text: "⏮ Vissza", title: "Vissza egy lépést", "aria-label": "Vissza egy lépést", onclick: function () { interact(o.ctx); pause(); set(o.prev ? o.prev(t) : Math.ceil(t) - 1); } });
    var bStep = h("button", { type: "button", text: "⏭ Lépés", onclick: function () { interact(o.ctx); pause(); set(o.next ? o.next(t) : Math.floor(t) + 1); } });
    var bReset = h("button", { type: "button", text: "⟲ Elejére", onclick: function () { interact(o.ctx); pause(); set(0); } });
    var bEnd = h("button", { type: "button", text: "⇥ Végére", onclick: function () { interact(o.ctx); pause(); set(o.max()); } });
    [bPlay, bBack, bStep, bReset, bEnd].forEach(function (b) { row.appendChild(b); });
    function set(v) { t = clamp(v, 0, o.max()); o.onChange(t); }
    function play() {
      if (t >= o.max()) set(0);
      playing = true; bPlay.textContent = "⏸ Szünet"; last = 0;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      playing = false; bPlay.textContent = "▶ Lejátszás";
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    function frame(ts) {
      if (!playing) return;
      if (!last) last = ts;
      var dt = Math.min(100, ts - last); last = ts;
      var nt = t + dt / o.msPerUnit;
      if (nt >= o.max()) { set(o.max()); pause(); return; }
      set(nt);
      raf = requestAnimationFrame(frame);
    }
    return { el: row, set: set, get: function () { return t; }, pause: pause, isPlaying: function () { return playing; } };
  }

  /* Hullámforma-útvonal: levels = [[x, level], ...], hi/lo y */
  function wavePath(points, yHi, yLo, slope) {
    slope = slope || 0;
    var d = "", cur = null;
    points.forEach(function (p, i) {
      var y = p[1] ? yHi : yLo;
      if (i === 0) { d = "M" + p[0] + " " + y; cur = p[1]; return; }
      if (p[1] !== cur) {
        var yc = cur ? yHi : yLo;
        d += " L" + p[0] + " " + yc + " L" + (p[0] + slope) + " " + y;
        cur = p[1];
      }
    });
    return d;
  }

  var MODES = {
    sm: { name: "Standard-mode (Sm)", short: "Sm", rate: "100 kbit/s", trMax: 1000, cbMax: 400, iol: 3, yMax: 12000 },
    fm: { name: "Fast-mode (Fm)", short: "Fm", rate: "400 kbit/s", trMax: 300, cbMax: 400, iol: 3, yMax: 6000 },
    fmp: { name: "Fast-mode Plus (Fm+)", short: "Fm+", rate: "1 Mbit/s", trMax: 120, cbMax: 550, iol: 20, yMax: 2000 }
  };
  var LN73 = Math.log(0.7 / 0.3); // 0,8473

  /* ------------------------------------------------------------------ *
   *  1. widget: open-drain + felhúzó, wired-AND, RC felfutás
   * ------------------------------------------------------------------ */
  function wCircuit(host, ctx) {
    var root = mount(host);
    var VDD = 3.3;
    var devs = [{ name: "Master", sub: "MCU", on: false }, { name: "Slave 1", sub: "szenzor", on: false }, { name: "Slave 2", sub: "EEPROM", on: false }];
    var state = { R: 4700, C: 200, mode: "sm" };

    root.appendChild(h("p", { class: "t08-small", text: "Koppints egy eszközre (vagy a gombjára): BE = a tranzisztor vezet és lehúzza a vonalat, KI = nagyimpedanciás (elenged)." }));
    var schem = h("div", { class: "t08-panel" });
    root.appendChild(schem);
    var btnRow = h("div", { class: "t08-row" });
    root.appendChild(btnRow);
    var btns = devs.map(function (d, i) {
      var b = h("button", { type: "button", onclick: function () { toggle(i); } });
      btnRow.appendChild(b);
      return b;
    });
    var status = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(status);

    function toggle(i) { devs[i].on = !devs[i].on; drawSchem(); interact(ctx); }

    function ground(x, y) {
      return s("g", {}, [
        s("line", { x1: x - 10, y1: y, x2: x + 10, y2: y, style: "stroke:var(--text);stroke-width:2" }),
        s("line", { x1: x - 6, y1: y + 4, x2: x + 6, y2: y + 4, style: "stroke:var(--text);stroke-width:2" }),
        s("line", { x1: x - 2, y1: y + 8, x2: x + 2, y2: y + 8, style: "stroke:var(--text);stroke-width:2" })
      ]);
    }

    function drawSchem() {
      var low = devs.some(function (d) { return d.on; });
      var busCol = low ? "var(--sig4)" : "var(--sig1)";
      var svg = s("svg", { viewBox: "0 0 360 250", role: "img", "aria-label": "Open-drain busz kapcsolási vázlata három eszközzel" });
      var ink = "stroke:var(--text);stroke-width:2;fill:none";
      // VDD sín
      svg.appendChild(s("line", { x1: 20, y1: 18, x2: 345, y2: 18, style: "stroke:var(--warn);stroke-width:3" }));
      svg.appendChild(s("text", { x: 22, y: 12, "font-size": 11, style: "fill:var(--text)", text: "VDD = 3,3 V" }));
      // Rp
      var zz = "M36 18 L36 28";
      for (var i = 0; i < 8; i++) zz += " L" + (i % 2 ? 30 : 42) + " " + (30 + i * 4);
      zz += " L36 62 L36 80";
      svg.appendChild(s("path", { d: zz, style: ink }));
      svg.appendChild(s("text", { x: 46, y: 42, "font-size": 12, "font-weight": 700, style: "fill:var(--text)", text: "Rp" }));
      svg.appendChild(s("text", { x: 46, y: 56, "font-size": 11, style: "fill:var(--muted)", text: fmtR(state.R) }));
      // busz
      svg.appendChild(s("line", { x1: 36, y1: 80, x2: 346, y2: 80, style: "stroke:" + busCol + ";stroke-width:5" }));
      svg.appendChild(s("circle", { cx: 36, cy: 80, r: 3.5, style: "fill:var(--text)" }));
      svg.appendChild(s("text", { x: 100, y: 73, "font-size": 12, "font-weight": 700, style: "fill:" + busCol, text: low ? "SDA = 0 (ALACSONY ≈ 0 V)" : "SDA = 1 (MAGAS ≈ 3,3 V)" }));
      // Cb (parazita)
      svg.appendChild(s("line", { x1: 336, y1: 80, x2: 336, y2: 150, style: "stroke:var(--muted);stroke-width:2;stroke-dasharray:4 3" }));
      svg.appendChild(s("line", { x1: 324, y1: 150, x2: 348, y2: 150, style: "stroke:var(--muted);stroke-width:3" }));
      svg.appendChild(s("line", { x1: 324, y1: 157, x2: 348, y2: 157, style: "stroke:var(--muted);stroke-width:3" }));
      svg.appendChild(s("line", { x1: 336, y1: 157, x2: 336, y2: 200, style: "stroke:var(--muted);stroke-width:2;stroke-dasharray:4 3" }));
      svg.appendChild(ground(336, 200));
      svg.appendChild(s("text", { x: 352, y: 138, "font-size": 11, "text-anchor": "end", style: "fill:var(--muted)", text: "Cb" }));
      // eszközök
      var xs = [88, 172, 256];
      devs.forEach(function (d, i) {
        var cx = xs[i];
        var g = s("g", { class: "t08-hot", role: "button", tabindex: 0, "aria-label": d.name + " tranzisztorának kapcsolása" });
        g.addEventListener("click", function () { toggle(i); });
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } });
        g.appendChild(s("rect", { x: cx - 39, y: 96, width: 78, height: 140, rx: 8, style: "fill:var(--surface);stroke:" + (d.on ? "var(--accent)" : "var(--border)") + ";stroke-width:2" }));
        var wx = cx - 22;
        g.appendChild(s("text", { x: cx + 8, y: 112, "font-size": 12, "font-weight": 700, "text-anchor": "middle", style: "fill:var(--text)", text: d.name }));
        g.appendChild(s("text", { x: cx + 8, y: 125, "font-size": 10, "text-anchor": "middle", style: "fill:var(--muted)", text: "(" + d.sub + ")" }));
        // lecsatlakozás
        g.appendChild(s("line", { x1: wx, y1: 80, x2: wx, y2: 156, style: "stroke:" + busCol + ";stroke-width:2" }));
        g.appendChild(s("circle", { cx: wx, cy: 80, r: 3.5, style: "fill:var(--text)" }));
        // bemeneti puffer
        g.appendChild(s("line", { x1: wx, y1: 142, x2: wx + 12, y2: 142, style: ink }));
        g.appendChild(s("path", { d: "M" + (wx + 12) + " 136 L" + (wx + 12) + " 148 L" + (wx + 22) + " 142 Z", style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }));
        g.appendChild(s("text", { x: wx + 25, y: 146, "font-size": 9, style: "fill:var(--muted)", text: "be" }));
        // kapcsoló (N-MOSFET egyszerűsítve)
        g.appendChild(s("circle", { cx: wx, cy: 158, r: 2.5, style: "fill:var(--text)" }));
        g.appendChild(s("circle", { cx: wx, cy: 188, r: 2.5, style: "fill:var(--text)" }));
        if (d.on) g.appendChild(s("line", { x1: wx, y1: 158, x2: wx, y2: 188, style: "stroke:var(--accent);stroke-width:4" }));
        else g.appendChild(s("line", { x1: wx, y1: 188, x2: wx + 13, y2: 162, style: "stroke:var(--text);stroke-width:3" }));
        g.appendChild(s("text", { x: wx + 20, y: 180, "font-size": 12, "font-weight": 700, style: "fill:" + (d.on ? "var(--accent)" : "var(--muted)"), text: d.on ? "BE" : "KI" }));
        g.appendChild(s("line", { x1: wx, y1: 188, x2: wx, y2: 200, style: ink }));
        g.appendChild(ground(wx, 200));
        g.appendChild(s("text", { x: cx + 8, y: 226, "font-size": 10, "text-anchor": "middle", style: "fill:var(--text)", text: "olvas: " + (low ? "0" : "1") }));
        svg.appendChild(g);
      });
      // áramút
      if (low && !ctx.reducedMotion) {
        var last = 0;
        devs.forEach(function (d, i) { if (d.on) last = xs[i] - 22; });
        var fp = "M36 62 L36 80 L" + last + " 80";
        devs.forEach(function (d, i) { if (d.on) fp += " M" + (xs[i] - 22) + " 80 L" + (xs[i] - 22) + " 200"; });
        svg.appendChild(s("path", { d: fp, class: "t08-flow", style: "stroke:var(--warn);stroke-width:2.5;fill:none" }));
      }
      schem.textContent = "";
      schem.appendChild(svg);
      btns.forEach(function (b, i) {
        b.textContent = devs[i].name + (devs[i].on ? ": LEHÚZ (BE)" : ": elenged (KI)");
        b.setAttribute("aria-pressed", devs[i].on ? "true" : "false");
      });
      if (low) {
        var who = devs.filter(function (d) { return d.on; }).map(function (d) { return d.name; }).join(", ");
        status.className = "t08-info";
        status.textContent = "SDA = 0. Vezet: " + who + ". Egyetlen lehúzó eszköz is elég (wired-AND). Az Rp-n folyó áram ≈ VDD / Rp = 3,3 V / " +
          fmtR(state.R) + " ≈ " + fmt(VDD / state.R * 1000, 2) + " mA (VOL ≈ 0 V közelítéssel). Nincs rövidzár, mert magasra senki sem hajt aktívan.";
      } else {
        status.className = "t08-info good";
        status.textContent = "SDA = 1. Egyik tranzisztor sem vezet, a vonalat csak Rp húzza fel VDD-re (statikus áram ≈ 0). A vonal = Master ∧ Slave 1 ∧ Slave 2, ahol 1 = elenged.";
      }
    }

    /* ---- RC felfutás ---- */
    root.appendChild(h("h4", { text: "Felfutó él: a buszkapacitás Rp-n keresztül töltődik" }));
    var modeSeg = seg([{ v: "sm", label: "Sm 100 kHz" }, { v: "fm", label: "Fm 400 kHz" }, { v: "fmp", label: "Fm+ 1 MHz" }], state.mode, function (v) { state.mode = v; interact(ctx); drawWave(); });
    root.appendChild(modeSeg.el);
    var rLab = h("span", { class: "t08-mono" }), cLab = h("span", { class: "t08-mono" });
    var rIn = h("input", { type: "range", min: 0.5, max: 10, step: 0.1, value: 4.7, "aria-label": "Felhúzó ellenállás kΩ-ban" });
    var cIn = h("input", { type: "range", min: 20, max: 600, step: 10, value: 200, "aria-label": "Buszkapacitás pF-ban" });
    rIn.addEventListener("input", function () { state.R = Number(rIn.value) * 1000; interact(ctx); drawWave(); drawSchem(); });
    cIn.addEventListener("input", function () { state.C = Number(cIn.value); interact(ctx); drawWave(); });
    root.appendChild(h("label", {}, ["Rp", rIn, rLab]));
    root.appendChild(h("label", {}, ["Cb", cIn, cLab]));
    var wave = h("div", { class: "t08-panel" });
    root.appendChild(wave);
    var waveInfo = h("p", { class: "t08-info", "aria-live": "polite" });
    var player = Player({ ctx: ctx, max: function () { return 100; }, msPerUnit: 30, next: function (t) { return Math.floor(t / 10) * 10 + 10; }, prev: function (t) { return Math.ceil(t / 10) * 10 - 10; }, onChange: function () { drawWave(); } });
    root.appendChild(player.el);
    root.appendChild(waveInfo);

    function drawWave() {
      var m = MODES[state.mode];
      var R = state.R, C = state.C * 1e-12;
      var tau = R * C * 1e9; // ns
      var tr = LN73 * tau;
      var T = 4 * m.trMax, t0 = 0.1 * T;
      var X0 = 44, X1 = 350, Y1 = 22, Y0 = 132;
      function X(t) { return X0 + (t / T) * (X1 - X0); }
      function Y(v) { return Y0 - (v / VDD) * (Y0 - Y1); }
      function V(t) { return t < t0 ? 0 : VDD * (1 - Math.exp(-(t - t0) / tau)); }
      var u = player.get() / 100 * T;
      rLab.textContent = fmtR(R);
      cLab.textContent = state.C + " pF";
      var svg = s("svg", { viewBox: "0 0 360 172", role: "img", "aria-label": "Felfutó él az idő függvényében" });
      // tengelyek, szintek
      svg.appendChild(s("line", { x1: X0, y1: Y0, x2: X1, y2: Y0, style: "stroke:var(--border);stroke-width:1" }));
      svg.appendChild(s("line", { x1: X0, y1: Y1 - 6, x2: X0, y2: Y0, style: "stroke:var(--border);stroke-width:1" }));
      [[1, "VDD"], [0.7, "0,7·VDD"], [0.3, "0,3·VDD"], [0, "0 V"]].forEach(function (l) {
        var y = Y(l[0] * VDD);
        svg.appendChild(s("line", { x1: X0, y1: y, x2: X1, y2: y, style: "stroke:var(--muted);stroke-width:0.8;stroke-dasharray:" + (l[0] === 0.7 || l[0] === 0.3 ? "4 3" : "1 3") }));
        svg.appendChild(s("text", { x: X0 - 3, y: y + 3, "font-size": 8.5, "text-anchor": "end", style: "fill:var(--muted)", text: l[1] }));
      });
      // ideális él
      svg.appendChild(s("path", { d: "M" + X0 + " " + Y0 + " L" + X(t0) + " " + Y0 + " L" + X(t0) + " " + Y1 + " L" + X1 + " " + Y1, style: "stroke:var(--muted);stroke-width:1;fill:none;stroke-dasharray:2 3" }));
      var ok = tr <= m.trMax;
      var col = ok ? "var(--good)" : "var(--bad)";
      // tr,max jelölő
      var t30 = t0 + tau * Math.log(1 / 0.7), t70 = t0 + tau * Math.log(1 / 0.3);
      var xm = X(t30 + m.trMax);
      if (xm <= X1) {
        svg.appendChild(s("line", { x1: xm, y1: Y1 - 8, x2: xm, y2: Y0, style: "stroke:var(--warn);stroke-width:1.5;stroke-dasharray:5 3" }));
        svg.appendChild(s("text", { x: xm + 2, y: Y1 - 10 + 8, "font-size": 9, style: "fill:var(--warn)", text: "tr,max " + m.short }));
      }
      // görbe (felfedve u-ig) + szellem
      var ghost = "", solid = "";
      for (var i = 0; i <= 160; i++) {
        var t = (i / 160) * T;
        var p = (i ? " L" : "M") + X(t).toFixed(1) + " " + Y(V(t)).toFixed(1);
        ghost += p;
        if (t <= u) solid += p;
      }
      svg.appendChild(s("path", { d: ghost, style: "stroke:" + col + ";stroke-width:1.5;fill:none;opacity:.25" }));
      if (solid) svg.appendChild(s("path", { d: solid, style: "stroke:" + col + ";stroke-width:2.5;fill:none" }));
      // 30% / 70% pontok és tr nyíl
      if (t70 <= T) {
        svg.appendChild(s("circle", { cx: X(t30), cy: Y(0.3 * VDD), r: 3, style: "fill:var(--text)" }));
        svg.appendChild(s("circle", { cx: X(t70), cy: Y(0.7 * VDD), r: 3, style: "fill:var(--text)" }));
        svg.appendChild(s("line", { x1: X(t30), y1: 146, x2: X(t70), y2: 146, style: "stroke:" + col + ";stroke-width:2" }));
        svg.appendChild(s("line", { x1: X(t30), y1: 140, x2: X(t30), y2: 152, style: "stroke:" + col + ";stroke-width:1.5" }));
        svg.appendChild(s("line", { x1: X(t70), y1: 140, x2: X(t70), y2: 152, style: "stroke:" + col + ";stroke-width:1.5" }));
        svg.appendChild(s("text", { x: Math.min(X(t70) + 4, 300), y: 166, "font-size": 10, style: "fill:" + col, text: "tr = " + fmtT(tr) }));
      } else {
        svg.appendChild(s("text", { x: 200, y: 160, "font-size": 10, "text-anchor": "middle", style: "fill:var(--bad)", text: "a 70%-os szintet az ablakon belül el sem éri!" }));
      }
      // kurzor
      var vu = V(u);
      svg.appendChild(s("circle", { cx: X(u), cy: Y(vu), r: 4, style: "fill:var(--accent)" }));
      svg.appendChild(s("text", { x: X0 + 4, y: 12, "font-size": 10, style: "fill:var(--text)", text: "t = " + fmtT(u) + ", U = " + fmt(vu, 2) + " V" }));
      svg.appendChild(s("text", { x: X1, y: 12, "font-size": 9, "text-anchor": "end", style: "fill:var(--muted)", text: "időablak: " + fmtT(T) }));
      wave.textContent = "";
      wave.appendChild(svg);
      var cbOk = state.C <= m.cbMax;
      waveInfo.className = "t08-info " + (ok && cbOk ? "good" : "bad");
      waveInfo.textContent = "τ = Rp·Cb = " + fmtT(tau) + "; tr (30 % → 70 %) = 0,8473·Rp·Cb = " + fmtT(tr) + ". " + m.name + " határ: tr ≤ " + m.trMax + " ns → " +
        (ok ? "megfelel." : "TÚL LASSÚ – kisebb Rp vagy kisebb Cb kell.") + " Cb = " + state.C + " pF (max. " + m.cbMax + " pF) " + (cbOk ? "✓" : "✗ túllépve") + ". A lefutó élt a tranzisztor aktívan, gyorsan húzza le; a felfutó él passzív.";
    }

    drawSchem();
    player.set(100);
    return function cleanup() { player.pause(); };
  }

  /* ------------------------------------------------------------------ *
   *  2. widget: címbájt-építő (7 / 10 bit, R/W, fenntartott címek)
   * ------------------------------------------------------------------ */
  var RESERVED = [
    { bits: "0000 000", rw: "0", txt: "általános hívás (general call)", test: function (a, r) { return a === 0 && r === 0; } },
    { bits: "0000 000", rw: "1", txt: "START bájt", test: function (a, r) { return a === 0 && r === 1; } },
    { bits: "0000 001", rw: "X", txt: "CBUS-cím", test: function (a) { return a === 1; } },
    { bits: "0000 010", rw: "X", txt: "más buszformátumnak fenntartva", test: function (a) { return a === 2; } },
    { bits: "0000 011", rw: "X", txt: "jövőbeli célra fenntartva", test: function (a) { return a === 3; } },
    { bits: "0000 1XX", rw: "X", txt: "Hs-módú master-kód", test: function (a) { return a >= 4 && a <= 7; } },
    { bits: "1111 1XX", rw: "1", txt: "eszközazonosító (Device ID)", test: function (a, r) { return a >= 0x7c && r === 1; } },
    { bits: "1111 0XX", rw: "X", txt: "10 bites címzés előtagja", test: function (a) { return a >= 0x78 && a <= 0x7b; } }
  ];

  function wAddress(host, ctx) {
    var root = mount(host);
    var st = { ten: false, a7: 0x48, a10: 0x1A5, rw: 0 };
    var modeSeg = seg([{ v: false, label: "7 bites cím" }, { v: true, label: "10 bites cím" }], false, function (v) { st.ten = v; interact(ctx); draw(); });
    root.appendChild(modeSeg.el);
    var slider = h("input", { type: "range", min: 0, max: 127, step: 1, value: st.a7, "aria-label": "Slave-cím" });
    slider.addEventListener("input", function () { if (st.ten) st.a10 = Number(slider.value); else st.a7 = Number(slider.value); interact(ctx); draw(); });
    var minus = h("button", { type: "button", text: "−", "aria-label": "Cím csökkentése", onclick: function () { bump(-1); } });
    var plus = h("button", { type: "button", text: "+", "aria-label": "Cím növelése", onclick: function () { bump(1); } });
    var addrLab = h("strong", { class: "t08-mono" });
    root.appendChild(h("div", { class: "t08-row" }, [minus, slider, plus, addrLab]));
    var rwSeg = seg([{ v: 0, label: "R/W = 0 (írás)" }, { v: 1, label: "R/W = 1 (olvasás)" }], 0, function (v) { st.rw = v; interact(ctx); draw(); });
    root.appendChild(rwSeg.el);
    var presets = h("div", { class: "t08-row" });
    [[0x3C, "0x3C OLED (SSD1306)"], [0x48, "0x48 TMP102"], [0x50, "0x50 EEPROM"], [0x68, "0x68 RTC / IMU"], [0x76, "0x76 BME280"], [0x00, "0x00"], [0x7A, "0x7A"]].forEach(function (p) {
      presets.appendChild(h("button", { type: "button", text: p[1], onclick: function () { st.ten = false; modeSeg.set(false); st.a7 = p[0]; interact(ctx); draw(); } }));
    });
    root.appendChild(presets);
    var pic = h("div", { class: "t08-panel" });
    root.appendChild(pic);
    var info = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(info);
    var tbl = h("table", {});
    root.appendChild(tbl);
    root.appendChild(h("p", { class: "t08-small", text: "Fenntartott címek a 0000 XXX és 1111 XXX tartományban. A példacímek a gyártók által megadott alapértelmezések (sok IC-nél címlábakkal módosítható)." }));

    function bump(d) {
      if (st.ten) st.a10 = clamp(st.a10 + d, 0, 1023); else st.a7 = clamp(st.a7 + d, 0, 127);
      interact(ctx); draw();
    }

    function boxes(svg, y, bits, labels, colors, title) {
      svg.appendChild(s("text", { x: 4, y: y - 6, "font-size": 11, "font-weight": 700, style: "fill:var(--text)", text: title }));
      bits.forEach(function (b, i) {
        var x = 8 + i * 43;
        svg.appendChild(s("rect", { x: x, y: y, width: 39, height: 34, rx: 5, style: "fill:" + colors[i] + ";fill-opacity:" + (b ? 0.35 : 0.08) + ";stroke:" + colors[i] + ";stroke-width:2" }));
        svg.appendChild(s("text", { x: x + 19.5, y: y + 23, "font-size": 17, "font-weight": 700, "text-anchor": "middle", style: "fill:var(--text)", text: String(b) }));
        svg.appendChild(s("text", { x: x + 19.5, y: y + 47, "font-size": 10, "text-anchor": "middle", style: "fill:var(--muted)", text: labels[i] }));
      });
    }

    function draw() {
      slider.max = st.ten ? 1023 : 127;
      slider.value = st.ten ? st.a10 : st.a7;
      var svg, i;
      if (!st.ten) {
        var a = st.a7, byte = (a << 1) | st.rw;
        addrLab.textContent = hex2(a) + " = " + bin(a, 7) + "b";
        svg = s("svg", { viewBox: "0 0 360 76", role: "img", "aria-label": "Címbájt bitjei" });
        var bits = [], labs = [], cols = [];
        for (i = 6; i >= 0; i--) { bits.push((a >> i) & 1); labs.push("A" + i); cols.push("var(--sig1)"); }
        bits.push(st.rw); labs.push("R/W"); cols.push("var(--sig2)");
        boxes(svg, 18, bits, labs, cols, "Az első bájt a START után (MSB megy elöl): " + hex2(byte));
        var hit = -1;
        RESERVED.forEach(function (r, k) { if (hit < 0 && r.test(a, st.rw)) hit = k; });
        var resTxt = hit >= 0 ? RESERVED[hit].txt : (a >= 0x78 ? "az 1111 XXX tartomány része; az 1111 1XX címet csak R/W = 1-gyel (Device ID) nevesítik külön" : null);
        info.className = "t08-info " + (resTxt ? "warn" : "good");
        info.textContent = "7 bites cím " + hex2(a) + " + R/W = " + st.rw + " → címbájt " + hex2(byte) + " (" + bin(byte, 8) + "b). " +
          "Egyes gyártók ezt „8 bites címként” adják meg: írás " + hex2(a << 1) + ", olvasás " + hex2((a << 1) | 1) + ". " +
          (resTxt ? "FENNTARTOTT cím: " + resTxt + " – normál slave nem kaphatja." : "Normál, kiosztható slave-cím (0x08…0x77 tartomány).");
        tbl.textContent = "";
        tbl.appendChild(h("tr", {}, [h("th", { text: "Cím (bitek)" }), h("th", { text: "R/W" }), h("th", { text: "Jelentés" })]));
        RESERVED.forEach(function (r, k) {
          tbl.appendChild(h("tr", { class: k === hit ? "hit" : null }, [h("td", { class: "t08-mono", text: r.bits }), h("td", { text: r.rw }), h("td", { text: r.txt })]));
        });
        tbl.hidden = false;
      } else {
        var A = st.a10;
        addrLab.textContent = hex3(A) + " = " + bin(A, 10) + "b";
        svg = s("svg", { viewBox: "0 0 360 150", role: "img", "aria-label": "10 bites cím két bájtja" });
        var b1 = [1, 1, 1, 1, 0, (A >> 9) & 1, (A >> 8) & 1, st.rw];
        var l1 = ["1", "1", "1", "1", "0", "A9", "A8", "R/W"];
        var c1 = ["var(--sig3)", "var(--sig3)", "var(--sig3)", "var(--sig3)", "var(--sig3)", "var(--sig1)", "var(--sig1)", "var(--sig2)"];
        boxes(svg, 18, b1, l1, c1, "1. bájt: 11110 + A9 A8 + R/W = " + hex2(0xF0 | (((A >> 8) & 3) << 1) | st.rw));
        var b2 = [], l2 = [], c2 = [];
        for (i = 7; i >= 0; i--) { b2.push((A >> i) & 1); l2.push("A" + i); c2.push("var(--sig1)"); }
        boxes(svg, 92, b2, l2, c2, "2. bájt: A7…A0 = " + hex2(A & 0xFF));
        info.className = "t08-info";
        info.textContent = st.rw === 0
          ? "Írás 10 bites címre: S · 11110XX0 · A · A7…A0 · A · adat · A … · P. Az első bájtra több 10 bites slave is nyugtázhat (azonos A9–A8), a második bájt után már csak egy."
          : "Olvasás 10 bites címről: előbb írási irányban kell a teljes címet kiküldeni (S · 11110XX0 · A · A7…A0 · A), majd REPEATED START után csak az első bájtot R/W = 1-gyel: Sr · 11110XX1 · A · adat… · P. A slave megjegyzi, hogy őt címezték.";
        tbl.hidden = true;
      }
      pic.textContent = "";
      pic.appendChild(svg);
    }
    draw();
    return noop;
  }

  /* ------------------------------------------------------------------ *
   *  3. widget: lépésenkénti I²C tranzakció idődiagram
   * ------------------------------------------------------------------ */
  function buildTxn(cfg) {
    var ev = [], groups = [];
    function group(label, who) { groups.push({ label: label, who: who }); return groups.length - 1; }
    var ga = cfg.addr;
    ev.push({ k: "idle", g: -1, lab: "", d: "Szabad busz: SDA = SCL = 1. Senki sem húzza le a vonalakat, a felhúzók tartják magasan." });
    function start(rep) {
      var g = group(rep ? "Sr" : "S", "m");
      ev.push({ k: rep ? "Sr" : "S", g: g, lab: rep ? "Sr" : "S", drv: "m", d: rep
        ? "REPEATED START: STOP nélkül új START. SCL alacsony alatt a master elengedi SDA-t (magas), felengedi SCL-t, majd SCL magas alatt lehúzza SDA-t. A busz foglalt marad, a master megtartja, és irányt vált."
        : "START: a master lehúzza SDA-t, miközben SCL magas. Minden slave figyelni kezd, a busz foglalt." });
    }
    function addrByte(rw) {
      var byte = (ga << 1) | rw;
      var g = group("Cím+" + (rw ? "R" : "W") + " " + hex2(byte), "m");
      for (var i = 6; i >= 0; i--) {
        var v = (ga >> i) & 1;
        ev.push({ k: "bit", v: v, drv: "m", lab: "A" + i, g: g, d: "Címbit A" + i + " = " + v + " (cím " + hex2(ga) + " = " + bin(ga, 7) + "b). A master SCL alacsony szakaszában teszi ki, a slave-ek SCL magas szakaszában mintavételeznek. Az MSB megy elöl." });
      }
      ev.push({ k: "bit", v: rw, drv: "m", lab: rw ? "R" : "W", g: g, d: rw ? "R/W = 1 → olvasás: a cím után a SLAVE fog adni, a master vesz." : "R/W = 0 → írás: a cím után is a master ad, a slave vesz." });
    }
    function ack(drv, isAck, ctxTxt) {
      var g = group(isAck ? "A" : "N", drv);
      ev.push({ k: "ack", v: isAck ? 0 : 1, drv: isAck ? drv : "r", who: drv, lab: isAck ? "ACK" : "NACK", g: g, d: ctxTxt });
    }
    function dataByte(b, drv, idx) {
      var g = group((drv === "m" ? "M→S " : "S→M ") + hex2(b), drv);
      for (var i = 7; i >= 0; i--) {
        var v = (b >> i) & 1;
        ev.push({ k: "bit", v: v, drv: drv, lab: "D" + i, g: g, d: "D" + i + " = " + v + " a(z) " + hex2(b) + " bájtból (" + (idx === 0 && cfg.type !== "r" && drv === "m" ? "tipikusan regisztercím; " : "") +
          (drv === "m" ? "a master hajtja SDA-t)." : "most a SLAVE hajtja SDA-t, a master csak az órajelet adja).") });
      }
    }
    function stop() {
      var g = group("P", "m");
      ev.push({ k: "P", g: g, lab: "P", drv: "m", d: "STOP: SCL alacsony alatt a master lehúzza SDA-t, felengedi SCL-t, majd SCL magas alatt felengedi SDA-t (felfutó él). A busz tBUF idő után ismét szabad." });
      ev.push({ k: "idle", g: -1, lab: "", d: "A busz újra szabad (SDA = SCL = 1)." });
    }
    function addrAck() {
      if (cfg.nack) { ack("s", false, "NACK a cím után: a 9. órajel alatt senki sem húzza le SDA-t (nincs " + hex2(ga) + " című eszköz, vagy foglalt). A master STOP-ot (vagy Sr-t) ad."); return false; }
      ack("s", true, "ACK (9. órajel): a master elengedi SDA-t, a megcímzett slave (" + hex2(ga) + ") lehúzza, és SCL magas ideje alatt lent tartja: „itt vagyok”.");
      return true;
    }
    start(false);
    if (cfg.type === "w") {
      addrByte(0);
      if (addrAck()) {
        cfg.mBytes.forEach(function (b, i) {
          dataByte(b, "m", i);
          ack("s", true, "ACK: a slave-vevő nyugtázza a(z) " + hex2(b) + " bájtot. (Ha több bájtot nem tudna fogadni, itt NACK-elne.)");
        });
      }
      stop();
    } else if (cfg.type === "r") {
      addrByte(1);
      if (addrAck()) {
        cfg.sBytes.forEach(function (b, i) {
          dataByte(b, "s", i);
          var lastB = i === cfg.sBytes.length - 1;
          if (lastB) ack("m", false, "NACK a mastertől: „ez volt az utolsó bájt”. A slave-adó erre elengedi SDA-t, így a master STOP-ot (vagy Sr-t) adhat.");
          else ack("m", true, "ACK a mastertől: „kérem a következő bájtot”. Olvasáskor a MASTER nyugtáz.");
        });
      }
      stop();
    } else {
      addrByte(0);
      if (addrAck()) {
        cfg.mBytes.forEach(function (b, i) {
          dataByte(b, "m", i);
          ack("s", true, "ACK: a slave nyugtázza a regisztermutatót (" + hex2(b) + "). A slave belső mutatója most erre a regiszterre áll.");
        });
        start(true);
        addrByte(1);
        ack("s", true, "ACK: ugyanaz a slave most olvasási irányban nyugtáz.");
        cfg.sBytes.forEach(function (b, i) {
          dataByte(b, "s", i);
          var lastB = i === cfg.sBytes.length - 1;
          if (lastB) ack("m", false, "NACK a mastertől az utolsó bájtnál → a slave elengedi SDA-t, jöhet a STOP.");
          else ack("m", true, "ACK a mastertől: kéri a következő bájtot (sok eszköz ilyenkor automatikusan lépteti a regisztermutatót – eszközfüggő).");
        });
      }
      stop();
    }
    return { ev: ev, groups: groups };
  }

  // egy időrés SCL/SDA alakja: [[frac, level]]
  function slotShape(e) {
    switch (e.k) {
      case "idle": return { scl: [[0, 1]], sda: [[0, 1]] };
      case "S": return { scl: [[0, 1], [0.8, 0]], sda: [[0, 1], [0.4, 0]] };
      case "Sr": return { scl: [[0, 0], [0.3, 1], [0.85, 0]], sda: [[0.06, 1], [0.58, 0]] };
      case "P": return { scl: [[0, 0], [0.3, 1]], sda: [[0.06, 0], [0.62, 1]] };
      default: return { scl: [[0, 0], [0.28, 1], [0.76, 0]], sda: [[0.06, e.v]] };
    }
  }

  function wTiming(host, ctx) {
    var root = mount(host);
    var cfg = { type: "rr", addr: 0x48, mBytes: [0x00], sBytes: [0x19, 0x60], nack: false };
    var typeSeg = seg([{ v: "w", label: "Írás" }, { v: "r", label: "Olvasás" }, { v: "rr", label: "Regiszter-olvasás (Sr)" }], cfg.type, function (v) { cfg.type = v; interact(ctx); rebuild(); });
    root.appendChild(typeSeg.el);
    var inAddr = h("input", { type: "text", value: "48", "aria-label": "7 bites slave-cím hexában" });
    var inM = h("input", { type: "text", value: "00", "aria-label": "Master által küldött bájtok hexában" });
    var inS = h("input", { type: "text", value: "19 60", "aria-label": "Slave által küldött bájtok hexában" });
    var cbN = h("input", { type: "checkbox" });
    var fM = h("label", { class: "t08-field" }, ["Master küldi (hex, max. 3)", inM]);
    var fS = h("label", { class: "t08-field" }, ["Slave küldi (hex, max. 3)", inS]);
    root.appendChild(h("div", { class: "t08-grid" }, [h("label", { class: "t08-field" }, ["Slave-cím (7 bit, hex)", inAddr]), fM, fS]));
    root.appendChild(h("label", {}, [cbN, "Nincs ilyen című slave (a cím NACK-et kap)"]));
    [inAddr, inM, inS].forEach(function (inp) { inp.addEventListener("change", function () { interact(ctx); rebuild(); }); });
    cbN.addEventListener("change", function () { cfg.nack = cbN.checked; interact(ctx); rebuild(); });
    root.appendChild(h("div", { class: "t08-legend" }, [
      h("span", {}, [h("i", { style: "background:var(--sig3)" }), "SCL (master)"]),
      h("span", {}, [h("i", { style: "background:var(--sig1)" }), "SDA – master hajtja"]),
      h("span", {}, [h("i", { style: "background:var(--sig2)" }), "SDA – slave hajtja"]),
      h("span", {}, [h("i", { style: "background:var(--muted)" }), "elengedve (felhúzó)"])
    ]));
    var chips = h("div", { class: "t08-chips", "aria-label": "Keretmezők" });
    root.appendChild(chips);
    var scroller = h("div", { class: "t08-scroll" });
    root.appendChild(scroller);
    root.appendChild(h("p", { class: "t08-small", text: "● = mintavétel (SCL magas). SDA csak SCL alacsony alatt változik – kivéve START, Sr és STOP. A diagram vízszintesen görgethető." }));
    var tx = null;
    var player = Player({ ctx: ctx, max: function () { return tx ? tx.ev.length - 1 : 0; }, msPerUnit: 650, onChange: function () { draw(); } });
    root.appendChild(player.el);
    var info = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(info);
    var SL = 34, LEFT = 40, H = 164;

    function rebuild() {
      var a = parseInt(String(inAddr.value).replace(/^0x/i, ""), 16);
      cfg.addr = isNaN(a) ? 0x48 : clamp(a, 0, 127);
      inAddr.value = cfg.addr.toString(16).toUpperCase();
      var m = parseHexList(inM.value, 3), sB = parseHexList(inS.value, 3);
      cfg.mBytes = m.length ? m : [0x00];
      cfg.sBytes = sB.length ? sB : [0x5A];
      fM.style.opacity = cfg.type === "r" ? 0.45 : 1;
      fS.style.opacity = cfg.type === "w" ? 0.45 : 1;
      tx = buildTxn(cfg);
      chips.textContent = "";
      tx.groups.forEach(function (g) { chips.appendChild(h("span", { class: "t08-chip " + g.who, text: g.label })); });
      player.pause();
      player.set(0);
    }

    function draw() {
      if (!tx) return;
      var cur = Math.floor(player.get());
      var ev = tx.ev, n = ev.length;
      var W = LEFT + n * SL + 6;
      var svg = s("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "I²C idődiagram" });
      var yS1 = 26, yS0 = 52, yD1 = 80, yD0 = 106;
      svg.appendChild(s("text", { x: 4, y: 43, "font-size": 12, "font-weight": 700, style: "fill:var(--sig3)", text: "SCL" }));
      svg.appendChild(s("text", { x: 4, y: 97, "font-size": 12, "font-weight": 700, style: "fill:var(--text)", text: "SDA" }));
      var x0c = LEFT + cur * SL;
      svg.appendChild(s("rect", { x: x0c, y: 2, width: SL, height: H - 4, rx: 4, style: "fill:var(--accent);opacity:.14" }));
      var sclLevel = 1, sdaLevel = 1;
      ev.forEach(function (e, i) {
        var x0 = LEFT + i * SL, sh = slotShape(e);
        var op = i <= cur ? 1 : 0.18;
        // SCL
        var pts = [[x0, sclLevel]];
        sh.scl.forEach(function (p) { pts.push([x0 + p[0] * SL, p[1]]); });
        sclLevel = sh.scl[sh.scl.length - 1][1];
        pts.push([x0 + SL, sclLevel]);
        var dS = wavePath(pts, yS1, yS0, 2) + " L" + (x0 + SL) + " " + (sclLevel ? yS1 : yS0);
        svg.appendChild(s("path", { d: dS, style: "stroke:var(--sig3);stroke-width:2.2;fill:none;opacity:" + op }));
        // SDA
        var dp = [[x0, sdaLevel]];
        sh.sda.forEach(function (p) { dp.push([x0 + p[0] * SL, p[1]]); });
        sdaLevel = sh.sda[sh.sda.length - 1][1];
        var dD = wavePath(dp, yD1, yD0, 2) + " L" + (x0 + SL) + " " + (sdaLevel ? yD1 : yD0);
        var col = e.drv === "m" ? "var(--sig1)" : e.drv === "s" ? "var(--sig2)" : "var(--muted)";
        if (e.k === "idle") col = "var(--muted)";
        svg.appendChild(s("path", { d: dD, style: "stroke:" + col + ";stroke-width:2.6;fill:none;opacity:" + op + (e.drv === "r" || e.k === "idle" ? ";stroke-dasharray:4 3" : "") }));
        // címkék
        if (e.lab) svg.appendChild(s("text", { x: x0 + SL / 2, y: 13, "font-size": 10, "text-anchor": "middle", style: "fill:" + (e.k === "ack" ? (e.v ? "var(--bad)" : "var(--good)") : "var(--text)") + ";opacity:" + op, text: e.lab }));
        if (e.k === "bit" || e.k === "ack") {
          svg.appendChild(s("text", { x: x0 + SL / 2, y: 97, "font-size": 12, "font-weight": 700, "text-anchor": "middle", style: "fill:var(--text);opacity:" + op, text: String(e.v) }));
          if (i <= cur) svg.appendChild(s("circle", { cx: x0 + 0.52 * SL, cy: e.v ? yD1 : yD0, r: 2.6, style: "fill:var(--text)" }));
        }
        if (e.k === "S" || e.k === "Sr" || e.k === "P") {
          svg.appendChild(s("text", { x: x0 + SL / 2, y: 128, "font-size": 9, "text-anchor": "middle", style: "fill:var(--accent);opacity:" + op, text: e.k === "P" ? "SDA↑" : "SDA↓" }));
        }
      });
      // bájtcsoport zárójelek
      var spans = {};
      ev.forEach(function (e, i) { if (e.g >= 0) { if (!spans[e.g]) spans[e.g] = [i, i]; spans[e.g][1] = i; } });
      Object.keys(spans).forEach(function (k) {
        var g = tx.groups[k], sp = spans[k];
        var xa = LEFT + sp[0] * SL + 3, xb = LEFT + (sp[1] + 1) * SL - 3;
        var op = sp[0] <= cur ? 1 : 0.25;
        var col = g.who === "m" ? "var(--sig1)" : "var(--sig2)";
        svg.appendChild(s("path", { d: "M" + xa + " 136 L" + xa + " 142 L" + xb + " 142 L" + xb + " 136", style: "stroke:" + col + ";stroke-width:1.5;fill:none;opacity:" + op }));
        if (sp[1] > sp[0]) svg.appendChild(s("text", { x: (xa + xb) / 2, y: 158, "font-size": 11, "text-anchor": "middle", style: "fill:var(--text);opacity:" + op, text: g.label }));
      });
      scroller.textContent = "";
      scroller.appendChild(svg);
      // görgetés
      var target = x0c - scroller.clientWidth / 2 + SL / 2;
      scroller.scrollLeft = Math.max(0, target);
      // chipek
      var curG = ev[cur].g;
      Array.prototype.forEach.call(chips.children, function (c, gi) {
        var firstIdx = spans[gi] ? spans[gi][0] : 0;
        c.className = "t08-chip " + tx.groups[gi].who + (gi === curG ? " cur" : firstIdx <= cur ? " done" : "");
      });
      info.textContent = (cur + 1) + "/" + n + " – " + ev[cur].d;
    }

    rebuild();
    player.set(tx.ev.length - 1); // kezdőállapot: a teljes diagram; ⟲ / ▶ / ⏭ léptet

    return function cleanup() { player.pause(); };
  }

  /* ------------------------------------------------------------------ *
   *  4. widget: buszarbitráció
   * ------------------------------------------------------------------ */
  function arbCols(A, B) {
    var SLAVE_DATA = 0x3C;
    var cols = [{ lab: "S", kind: "S" }];
    var i;
    for (i = 6; i >= 0; i--) cols.push({ lab: "A" + i, kind: "addr", i: i });
    cols.push({ lab: "R/W", kind: "rw" });
    cols.push({ lab: "ACK", kind: "ack1" });
    for (i = 7; i >= 0; i--) cols.push({ lab: "D" + i, kind: "data", i: i });
    cols.push({ lab: "ACK", kind: "ack2" });
    var lost = { A: -1, B: -1 };
    cols.forEach(function (c, ci) {
      function out(M, key) {
        if (lost[key] >= 0 && lost[key] < ci) return { v: 1, drive: false, out: true };
        switch (c.kind) {
          case "S": return { v: 0, drive: true };
          case "addr": return { v: (M.addr >> c.i) & 1, drive: true };
          case "rw": return { v: M.rw, drive: true };
          case "ack1": return { v: 1, drive: false };
          case "data": return M.rw ? { v: 1, drive: false } : { v: (M.data >> c.i) & 1, drive: true };
          default: return { v: 1, drive: false };
        }
      }
      var a = out(A, "A"), b = out(B, "B");
      var win = lost.A >= 0 ? B : A; // akinek az üzenete él
      var sv = 1;
      if (c.kind === "ack1") sv = 0;
      if (c.kind === "data" && win.rw === 1) sv = (SLAVE_DATA >> c.i) & 1;
      if (c.kind === "ack2" && win.rw === 0) sv = 0;
      var bus = Math.min(a.v, b.v, sv);
      c.a = a; c.b = b; c.sv = sv; c.bus = bus;
      c.slaveData = c.kind === "data" && win.rw === 1;
      c.lossA = a.drive && a.v === 1 && bus === 0 && lost.A < 0;
      c.lossB = b.drive && b.v === 1 && bus === 0 && lost.B < 0;
      if (c.lossA) lost.A = ci;
      if (c.lossB) lost.B = ci;
    });
    return { cols: cols, lost: lost, slaveData: SLAVE_DATA };
  }

  function wArbitration(host, ctx) {
    var root = mount(host);
    var A = { addr: 0x4C, rw: 0, data: 0xA5 }, B = { addr: 0x48, rw: 0, data: 0xA5 };
    var presets = h("div", { class: "t08-row" });
    [["Eltérő cím", 0x4C, 0, 0xA5, 0x48, 0, 0xA5], ["Azonos cím, más adat", 0x50, 0, 0xA7, 0x50, 0, 0xA3], ["Ugyanaz a cím: olvas vs. ír", 0x50, 1, 0x00, 0x50, 0, 0x12], ["Teljesen azonos üzenet", 0x20, 0, 0x55, 0x20, 0, 0x55]].forEach(function (p) {
      presets.appendChild(h("button", { type: "button", text: p[0], onclick: function () {
        A = { addr: p[1], rw: p[2], data: p[3] }; B = { addr: p[4], rw: p[5], data: p[6] };
        syncInputs(); interact(ctx); recompute();
      } }));
    });
    root.appendChild(presets);
    function masterBox(name, col) {
      var ia = h("input", { type: "text", "aria-label": name + " címe hexában" });
      var id = h("input", { type: "text", "aria-label": name + " adatbájtja hexában" });
      var rw = h("button", { type: "button" });
      var box = h("div", { class: "t08-panel", style: "border-color:" + col }, [
        h("strong", { style: "color:" + col, text: name }),
        h("label", { class: "t08-field" }, ["Cím (7 bit, hex)", ia]),
        h("label", { class: "t08-field" }, ["Adatbájt (hex)", id]),
        rw
      ]);
      return { box: box, ia: ia, id: id, rw: rw };
    }
    var mA = masterBox("„A” master", "var(--sig1)"), mB = masterBox("„B” master", "var(--sig2)");
    root.appendChild(h("div", { class: "t08-grid" }, [mA.box, mB.box]));
    function wire(m, getM) {
      m.ia.addEventListener("change", function () { var v = parseInt(m.ia.value.replace(/^0x/i, ""), 16); getM().addr = isNaN(v) ? 0 : clamp(v, 0, 127); syncInputs(); interact(ctx); recompute(); });
      m.id.addEventListener("change", function () { var v = parseInt(m.id.value.replace(/^0x/i, ""), 16); getM().data = isNaN(v) ? 0 : clamp(v, 0, 255); syncInputs(); interact(ctx); recompute(); });
      m.rw.addEventListener("click", function () { getM().rw ^= 1; syncInputs(); interact(ctx); recompute(); });
    }
    wire(mA, function () { return A; });
    wire(mB, function () { return B; });
    function syncInputs() {
      [[mA, A], [mB, B]].forEach(function (p) {
        p[0].ia.value = hex2(p[1].addr).slice(2);
        p[0].id.value = hex2(p[1].data).slice(2);
        p[0].rw.textContent = p[1].rw ? "R/W = 1 (olvas)" : "R/W = 0 (ír)";
      });
    }
    var pic = h("div", { class: "t08-panel" });
    root.appendChild(pic);
    var res = null;
    var player = Player({ ctx: ctx, max: function () { return res ? res.cols.length - 1 : 0; }, msPerUnit: 750, onChange: function () { draw(); } });
    root.appendChild(player.el);
    var info = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(info);

    function recompute() { res = arbCols(A, B); player.pause(); player.set(0); }

    function draw() {
      var cur = Math.floor(player.get());
      var cols = res.cols, n = cols.length;
      var LEFT = 52, CW = 16, W = LEFT + n * CW + 4;
      var svg = s("svg", { viewBox: "0 0 " + W + " 176", role: "img", "aria-label": "Arbitráció bitenként" });
      var rows = [
        { y: 22, lab: "SCL", col: "var(--sig3)" },
        { y: 58, lab: "A ki", col: "var(--sig1)", key: "a" },
        { y: 94, lab: "B ki", col: "var(--sig2)", key: "b" },
        { y: 130, lab: "SDA", col: "var(--text)", key: "bus" }
      ];
      // aktuális oszlop
      svg.appendChild(s("rect", { x: LEFT + cur * CW, y: 2, width: CW, height: 156, style: "fill:var(--accent);opacity:.14" }));
      cols.forEach(function (c, ci) {
        var x = LEFT + ci * CW;
        var op = ci <= cur ? 1 : 0.15;
        if ((c.lossA || c.lossB) && ci <= cur) svg.appendChild(s("rect", { x: x, y: 50, width: CW, height: 108, style: "fill:var(--bad);opacity:.22" }));
        svg.appendChild(s("text", { x: x + CW / 2, y: 12, "font-size": c.lab.length > 2 ? 6.5 : 8.5, "text-anchor": "middle", style: "fill:var(--text);opacity:" + op, text: c.lab }));
        // SCL impulzus
        var sp = c.kind === "S" ? "M" + x + " " + 22 + " L" + (x + CW * 0.8) + " 22 L" + (x + CW * 0.8) + " 40 L" + (x + CW) + " 40"
          : "M" + x + " 40 L" + (x + CW * 0.3) + " 40 L" + (x + CW * 0.3) + " 22 L" + (x + CW * 0.75) + " 22 L" + (x + CW * 0.75) + " 40 L" + (x + CW) + " 40";
        svg.appendChild(s("path", { d: sp, style: "stroke:var(--sig3);stroke-width:1.6;fill:none;opacity:" + op }));
        rows.slice(1).forEach(function (r) {
          var o = r.key === "bus" ? { v: c.bus, drive: true } : c[r.key];
          var released = !o.drive;
          var v = o.v;
          var yv = v ? r.y : r.y + 18;
          var st2 = "stroke:" + (released ? "var(--muted)" : r.col) + ";stroke-width:" + (r.key === "bus" ? 2.6 : 2) + ";fill:none;opacity:" + op + (released ? ";stroke-dasharray:2 2" : "");
          if (c.kind === "S") {
            svg.appendChild(s("path", { d: "M" + x + " " + r.y + " L" + (x + CW * 0.4) + " " + r.y + " L" + (x + CW * 0.4) + " " + (r.y + 18) + " L" + (x + CW) + " " + (r.y + 18), style: st2 }));
          } else {
            svg.appendChild(s("line", { x1: x + 1, y1: yv, x2: x + CW - 1, y2: yv, style: st2 }));
            svg.appendChild(s("text", { x: x + CW / 2, y: v ? r.y + 13 : r.y + 13, "font-size": 9, "text-anchor": "middle", style: "fill:" + (released ? "var(--muted)" : "var(--text)") + ";opacity:" + op, text: released ? (o.out ? "–" : "z") : String(v) }));
          }
        });
        if (ci <= cur && c.lossA) svg.appendChild(s("text", { x: x + CW / 2, y: 172, "font-size": 9, "font-weight": 700, "text-anchor": "middle", style: "fill:var(--bad)", text: "A✗" }));
        if (ci <= cur && c.lossB) svg.appendChild(s("text", { x: x + CW / 2, y: 172, "font-size": 9, "font-weight": 700, "text-anchor": "middle", style: "fill:var(--bad)", text: "B✗" }));
      });
      rows.forEach(function (r) { svg.appendChild(s("text", { x: 2, y: r.y + 13, "font-size": 10, "font-weight": 700, style: "fill:" + r.col, text: r.lab })); });
      svg.appendChild(s("text", { x: 2, y: 172, "font-size": 7.5, style: "fill:var(--muted)", text: "z = elengedve" }));
      pic.textContent = "";
      pic.appendChild(svg);

      var c = cols[cur], t;
      var who = function (k) { return k === "A" ? "„A”" : "„B”"; };
      if (c.kind === "S") t = "START: mindkét master szabadnak látta a buszt, és (majdnem) egyszerre adott STARTot. Mindketten azt hiszik, övék a busz; az SCL-t wired-AND szinkronizálja.";
      else if (c.kind === "ack1") t = "ACK (9. órajel): a masterek elengedik SDA-t, a megcímzett slave lehúzza. A nyugtázás nem része a versenynek.";
      else if (c.kind === "ack2") t = "9. órajel: " + ((res.lost.A >= 0 ? B : A).rw ? "olvasásnál az utolsó bájtot a master NACK-eli." : "a slave nyugtázza az adatbájtot.");
      else {
        var aTxt = c.a.drive ? String(c.a.v) : "elenged", bTxt = c.b.drive ? String(c.b.v) : "elenged";
        t = c.lab + ": A → " + aTxt + ", B → " + bTxt + (c.slaveData ? ", slave → " + c.sv : "") + " ⇒ SDA = " + c.bus + " (wired-AND). ";
        if (c.lossA || c.lossB) {
          var L = c.lossA ? "A" : "B", Wn = c.lossA ? "B" : "A";
          t += who(L) + " 1-et küldött, de 0-t olvas vissza → ELVESZTETTE az arbitrációt" +
            (c.kind === "addr" || c.kind === "rw"
              ? " a címzési szakaszban: azonnal elengedi SDA-t, és (ha slave-funkciója is van) rögtön slave-vevő módba vált, hiszen lehet, hogy épp őt címzi a győztes. "
              : " az adatszakaszban: abbahagyja az adást és elengedi SDA-t, de a bájt végéig tovább generálja az órajelet; slave-módba váltani itt nem kell, mert a címzési szakasz már lezárult. ") +
            who(Wn) + " semmit sem észlel: az ő üzenete bitre sértetlen (nem roncsoló arbitráció).";
        } else if (res.lost.A >= 0 && res.lost.A < cur || res.lost.B >= 0 && res.lost.B < cur) {
          t += "Már csak a nyertes ad; a vesztes figyel (és újrapróbálja, ha a busz szabad).";
        } else if (c.kind === "data" && A.rw === 1 && B.rw === 1) {
          t += "Mindkét master ugyanazt a slave-et olvassa: az adatot a slave adja, az arbitráció a masterek ACK-bitjein folytatódna.";
        } else {
          t += "Mindkét master azt látja, amit küldött → mindkettő folytatja" + (c.kind === "data" ? " (azonos cím → a verseny az adatbiteken folytatódik)." : ".");
        }
      }
      if (cur === n - 1) {
        if (res.lost.A < 0 && res.lost.B < 0) t += " EREDMÉNY: a két üzenet bitre azonos volt – egyik master sem vesztett, és nincs adatsérülés.";
        else {
          var Ls = res.lost.A >= 0 ? "A" : "B", Ws = Ls === "A" ? B : A;
          t += " EREDMÉNY: " + who(Ls === "A" ? "B" : "A") + " nyert (cím " + hex2(Ws.addr) + ", R/W = " + Ws.rw + "); " + who(Ls) + " a(z) " + cols[res.lost[Ls]].lab + " bitnél esett ki. Az első eltérő bitnél a 0 (lehúzás) győz.";
        }
      }
      info.textContent = t;
      info.className = "t08-info" + (c.lossA || c.lossB ? " bad" : "");
    }

    syncInputs();
    recompute();
    player.set(res.cols.length - 1);
    return function cleanup() { player.pause(); };
  }

  /* ------------------------------------------------------------------ *
   *  5. widget: órajelnyújtás (clock stretching)
   * ------------------------------------------------------------------ */
  function simStretch(stretch, bitLevel) {
    var tL = 6, tH = 5;
    var md = [], sd = [], scl = [], sda = [], wt = [], bi = [];
    var bits = [1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0]; // 0xA4, ACK, 0x3C, ACK
    function rec(m, sv, d, b) { md.push(m); sd.push(sv); scl.push(m & sv); sda.push(d); wt.push(m === 1 && (m & sv) === 0 ? 1 : 0); bi.push(b); }
    var i;
    for (i = 0; i < 4; i++) rec(1, 1, 1, -1);
    for (i = 0; i < 4; i++) rec(1, 1, 0, -2);
    var phase = "low", cnt = 0, b = 0, holdUntil = 0, sdaV = 0, fallAt = md.length;
    function onFall(bb) {
      var n = md.length, hu = 0;
      if (bb === 9 && stretch > 0) hu = n + stretch;
      if (bitLevel && bb >= 9 && bb < 18) hu = Math.max(hu, n + tL + 4);
      holdUntil = hu;
    }
    onFall(0);
    while (b < 18 && md.length < 3000) {
      var n = md.length;
      if (n === fallAt + 1) sdaV = bits[b];
      var m = phase === "low" ? 0 : 1;
      var sv = n < holdUntil ? 0 : 1;
      rec(m, sv, sdaV, b);
      var line = m & sv;
      if (phase === "low") { cnt++; if (cnt >= tL) phase = "rel"; }
      else if (phase === "rel") { if (line) { phase = "high"; cnt = 1; } }
      else cnt++;
      if (phase === "high" && cnt >= tH) { phase = "low"; cnt = 0; b++; fallAt = md.length; if (b < 18) onFall(b); }
    }
    // STOP
    rec(0, 1, sdaV, 18);
    for (i = 0; i < 3; i++) rec(0, 1, 0, 18);
    for (i = 0; i < 3; i++) rec(1, 1, 0, 18);
    for (i = 0; i < 6; i++) rec(1, 1, 1, 19);
    return { md: md, sd: sd, scl: scl, sda: sda, wt: wt, bi: bi, N: md.length };
  }

  function wStretch(host, ctx) {
    var root = mount(host);
    var st = { on: true, len: 22, bit: false };
    var cbOn = h("input", { type: "checkbox", checked: true });
    var slen = h("input", { type: "range", min: 0, max: 40, step: 1, value: st.len, "aria-label": "Nyújtás hossza" });
    var lenLab = h("span", { class: "t08-mono" });
    var cbBit = h("input", { type: "checkbox" });
    root.appendChild(h("label", {}, [cbOn, "Slave bájtszintű nyújtása az 1. bájt ACK-ja után"]));
    root.appendChild(h("label", {}, ["Hossz", slen, lenLab]));
    root.appendChild(h("label", {}, [cbBit, "Lassú slave: bitszintű nyújtás a 2. bájt minden bitjénél"]));
    cbOn.addEventListener("change", function () { st.on = cbOn.checked; interact(ctx); resim(); });
    slen.addEventListener("input", function () { st.len = Number(slen.value); interact(ctx); resim(); });
    cbBit.addEventListener("change", function () { st.bit = cbBit.checked; interact(ctx); resim(); });
    root.appendChild(h("div", { class: "t08-legend" }, [
      h("span", {}, [h("i", { style: "background:var(--sig1)" }), "master SCL-kimenete"]),
      h("span", {}, [h("i", { style: "background:var(--sig2)" }), "slave SCL-kimenete"]),
      h("span", {}, [h("i", { style: "background:var(--warn)" }), "master vár"])
    ]));
    var pic = h("div", { class: "t08-panel" });
    root.appendChild(pic);
    var sim = null;
    function changeAt(i) { return i > 0 && (sim.md[i] !== sim.md[i - 1] || sim.sd[i] !== sim.sd[i - 1] || sim.scl[i] !== sim.scl[i - 1] || sim.sda[i] !== sim.sda[i - 1]); }
    var player = Player({
      ctx: ctx, msPerUnit: 45,
      max: function () { return sim ? sim.N - 1 : 0; },
      next: function (t) { for (var i = Math.floor(t) + 1; i < sim.N; i++) if (changeAt(i)) return i; return sim.N - 1; },
      prev: function (t) { for (var i = Math.ceil(t) - 1; i > 0; i--) if (changeAt(i)) return i; return 0; },
      onChange: function () { draw(); }
    });
    root.appendChild(player.el);
    var info = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(info);

    function resim() {
      lenLab.textContent = st.len + " egység";
      slen.disabled = !st.on;
      sim = simStretch(st.on ? st.len : 0, st.bit);
      player.pause();
      player.set(sim.N - 1);
    }

    function draw() {
      var N = sim.N, cur = Math.floor(player.get());
      var LEFT = 76, X1 = 354, sx = (X1 - LEFT) / N;
      var svg = s("svg", { viewBox: "0 0 360 178", role: "img", "aria-label": "Órajelnyújtás idődiagramja" });
      var rows = [
        { y: 16, lab: "Master SCL", arr: sim.md, col: "var(--sig1)" },
        { y: 54, lab: "Slave SCL", arr: sim.sd, col: "var(--sig2)" },
        { y: 92, lab: "SCL (busz)", arr: sim.scl, col: "var(--sig3)" },
        { y: 130, lab: "SDA (busz)", arr: sim.sda, col: "var(--text)" }
      ];
      // várakozás sávok
      var i = 0, total = 0, firstRun = null;
      while (i < N) {
        if (sim.wt[i]) {
          var j = i; while (j < N && sim.wt[j]) j++;
          total += j - i;
          if (!firstRun || j - i > firstRun[1] - firstRun[0]) firstRun = [i, j];
          svg.appendChild(s("rect", { x: LEFT + i * sx, y: 8, width: (j - i) * sx, height: 150, style: "fill:var(--warn);opacity:" + (i <= cur ? 0.28 : 0.1) }));
          i = j;
        } else i++;
      }
      if (firstRun && firstRun[1] - firstRun[0] > 4) svg.appendChild(s("text", { x: LEFT + (firstRun[0] + firstRun[1]) / 2 * sx, y: 172, "font-size": 9, "text-anchor": "middle", style: "fill:var(--warn)", text: "órajelnyújtás" }));
      rows.forEach(function (r) {
        svg.appendChild(s("text", { x: 2, y: r.y + 13, "font-size": 10, "font-weight": 700, style: "fill:" + r.col, text: r.lab }));
        var pts = [], pv = [];
        for (var k = 0; k < N; k++) { pts.push([LEFT + k * sx, r.arr[k]]); if (k <= cur) pv.push([LEFT + k * sx, r.arr[k]]); }
        var endG = " L" + (LEFT + N * sx) + " " + (r.arr[N - 1] ? r.y : r.y + 20);
        svg.appendChild(s("path", { d: wavePath(pts, r.y, r.y + 20, 0) + endG, style: "stroke:" + r.col + ";stroke-width:1.5;fill:none;opacity:.2" }));
        if (pv.length) svg.appendChild(s("path", { d: wavePath(pv, r.y, r.y + 20, 0) + " L" + (LEFT + (cur + 1) * sx) + " " + (r.arr[cur] ? r.y : r.y + 20), style: "stroke:" + r.col + ";stroke-width:2.2;fill:none" }));
      });
      svg.appendChild(s("line", { x1: LEFT + (cur + 0.5) * sx, y1: 4, x2: LEFT + (cur + 0.5) * sx, y2: 160, style: "stroke:var(--accent);stroke-width:1.5" }));
      pic.textContent = "";
      pic.appendChild(svg);
      var b = sim.bi[cur], where;
      if (b === -1) where = "Szabad busz.";
      else if (b === -2) where = "START (SDA le, SCL magas).";
      else if (b === 18) where = "STOP előkészítése / STOP.";
      else if (b === 19) where = "A busz szabad.";
      else if (b === 8 || b === 17) where = (b === 8 ? "1." : "2.") + " bájt ACK-bitje (9. órajel) – a slave húzza le SDA-t.";
      else where = (b < 8 ? "1." : "2.") + " bájt, D" + (7 - (b < 8 ? b : b - 9)) + " bit.";
      var state;
      if (sim.md[cur] === 0) state = "A master lehúzza SCL-t (az alacsony időt, tLOW-t számolja).";
      else if (sim.scl[cur] === 0) state = "A master ELENGEDTE SCL-t, de a vonal alacsony: a slave tartja lent → a master VÁR, amíg SCL ténylegesen fel nem fut (wired-AND).";
      else state = "SCL magas: a vevő mintavételezi SDA-t; a master a magas időt (tHIGH) a tényleges felfutástól számolja.";
      info.textContent = where + " " + state + " Összes várakozás: " + total + " időegység.";
      info.className = "t08-info" + (sim.md[cur] === 1 && sim.scl[cur] === 0 ? " warn" : "");
    }

    resim();
    return function cleanup() { player.pause(); };
  }

  /* ------------------------------------------------------------------ *
   *  6. widget: felhúzó-méretező (Rp,min – Rp,max ablak)
   * ------------------------------------------------------------------ */
  function wPullup(host, ctx) {
    var root = mount(host);
    var st = { mode: "fm", vdd: 3.3, cb: 200, rp: 2200 };
    var modeSeg = seg([{ v: "sm", label: "Sm" }, { v: "fm", label: "Fm" }, { v: "fmp", label: "Fm+" }], st.mode, function (v) { st.mode = v; st.rp = Math.min(st.rp, MODES[v].yMax); interact(ctx); draw(); });
    var vSeg = seg([{ v: 3.3, label: "VDD = 3,3 V" }, { v: 5, label: "VDD = 5 V" }], st.vdd, function (v) { st.vdd = v; interact(ctx); draw(); });
    root.appendChild(modeSeg.el);
    root.appendChild(vSeg.el);
    var cIn = h("input", { type: "range", min: 10, max: 600, step: 10, value: st.cb, "aria-label": "Buszkapacitás pF" });
    var rIn = h("input", { type: "range", min: 100, max: 12000, step: 10, value: st.rp, "aria-label": "Felhúzó ellenállás Ω" });
    var cLab = h("span", { class: "t08-mono" }), rLab = h("span", { class: "t08-mono" });
    root.appendChild(h("label", {}, ["Cb", cIn, cLab]));
    root.appendChild(h("label", {}, ["Rp", rIn, rLab]));
    cIn.addEventListener("input", function () { st.cb = Number(cIn.value); interact(ctx); draw(); });
    rIn.addEventListener("input", function () { st.rp = Number(rIn.value); interact(ctx); draw(); });
    var pic = h("div", { class: "t08-panel" });
    root.appendChild(pic);
    var info = h("p", { class: "t08-info", "aria-live": "polite" });
    root.appendChild(info);

    function draw() {
      var m = MODES[st.mode];
      rIn.max = m.yMax;
      rIn.min = st.mode === "fmp" ? 50 : 100;
      rIn.step = st.mode === "fmp" ? 5 : 10;
      rIn.value = st.rp;
      cLab.textContent = st.cb + " pF";
      rLab.textContent = fmtR(st.rp);
      var rmin = (st.vdd - 0.4) / (m.iol / 1000);
      var rmaxF = function (cb) { return (m.trMax * 1e-9) / (LN73 * cb * 1e-12); };
      var rmax = rmaxF(st.cb);
      var tr = LN73 * st.rp * st.cb * 1e-12 * 1e9;
      var iSink = (st.vdd - 0.4) / st.rp * 1000;
      var X0 = 46, X1 = 350, Y0 = 186, Y1 = 14, YM = m.yMax;
      function X(cb) { return X0 + cb / 600 * (X1 - X0); }
      function Y(r) { return Y0 - clamp(r, 0, YM) / YM * (Y0 - Y1); }
      var svg = s("svg", { viewBox: "0 0 360 214", role: "img", "aria-label": "Megengedett Rp tartomány a buszkapacitás függvényében" });
      // megengedett tartomány
      var poly = [], cb;
      var cEnd = Math.min(m.cbMax, 600);
      for (cb = 5; cb <= cEnd; cb += 5) { var r = rmaxF(cb); if (r > rmin) poly.push([cb, Math.min(r, YM)]); }
      if (poly.length) {
        var d = "M" + X(poly[0][0]) + " " + Y(rmin);
        poly.forEach(function (p) { d += " L" + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); });
        d += " L" + X(poly[poly.length - 1][0]) + " " + Y(rmin) + " Z";
        svg.appendChild(s("path", { d: d, style: "fill:var(--good);opacity:.22" }));
      }
      // tengelyek
      svg.appendChild(s("line", { x1: X0, y1: Y0, x2: X1, y2: Y0, style: "stroke:var(--muted);stroke-width:1" }));
      svg.appendChild(s("line", { x1: X0, y1: Y0, x2: X0, y2: Y1, style: "stroke:var(--muted);stroke-width:1" }));
      for (cb = 0; cb <= 600; cb += 100) {
        svg.appendChild(s("text", { x: X(cb), y: Y0 + 12, "font-size": 9, "text-anchor": "middle", style: "fill:var(--muted)", text: String(cb) }));
      }
      svg.appendChild(s("text", { x: X1, y: Y0 + 24, "font-size": 9, "text-anchor": "end", style: "fill:var(--muted)", text: "Cb [pF]" }));
      for (var k = 0; k <= 4; k++) {
        var rv = YM * k / 4;
        svg.appendChild(s("line", { x1: X0, y1: Y(rv), x2: X1, y2: Y(rv), style: "stroke:var(--border);stroke-width:.6" }));
        svg.appendChild(s("text", { x: X0 - 3, y: Y(rv) + 3, "font-size": 9, "text-anchor": "end", style: "fill:var(--muted)", text: fmtR(rv).replace(" ", "") }));
      }
      // Rp,max görbe
      var dc = "";
      for (cb = 10; cb <= 600; cb += 5) dc += (dc ? " L" : "M") + X(cb).toFixed(1) + " " + Y(rmaxF(cb)).toFixed(1);
      svg.appendChild(s("path", { d: dc, style: "stroke:var(--sig1);stroke-width:2;fill:none" }));
      var cbL = m.trMax * 1e-9 / (LN73 * 0.55 * YM) * 1e12;
      svg.appendChild(s("text", { x: X(cbL) + 8, y: Y(0.55 * YM), "font-size": 9.5, style: "fill:var(--sig1)", text: "Rp,max = tr/(0,8473·Cb)" }));
      // Rp,min vonal
      svg.appendChild(s("line", { x1: X0, y1: Y(rmin), x2: X1, y2: Y(rmin), style: "stroke:var(--sig2);stroke-width:2" }));
      svg.appendChild(s("text", { x: X1 - 2, y: Y(rmin) + (rmin > YM * 0.85 ? 12 : -4), "font-size": 9.5, "text-anchor": "end", style: "fill:var(--sig2)", text: "Rp,min = " + fmtR(rmin) }));
      // Cb,max
      svg.appendChild(s("line", { x1: X(m.cbMax), y1: Y0, x2: X(m.cbMax), y2: Y1, style: "stroke:var(--bad);stroke-width:1.5;stroke-dasharray:5 3" }));
      svg.appendChild(s("text", { x: X(m.cbMax) - 3, y: Y1 + 8, "font-size": 9, "text-anchor": "end", style: "fill:var(--bad)", text: "Cb,max " + m.cbMax + " pF" }));
      // választott pont
      var okR = st.rp >= rmin && st.rp <= rmax, okC = st.cb <= m.cbMax;
      svg.appendChild(s("circle", { cx: X(st.cb), cy: Y(st.rp), r: 6, style: "fill:" + (okR && okC ? "var(--good)" : "var(--bad)") + ";stroke:var(--surface);stroke-width:2" }));
      pic.textContent = "";
      pic.appendChild(svg);
      var lines = [
        m.name + ", VDD = " + fmt(st.vdd, 1) + " V.",
        "Rp,min = (VDD − VOL,max) / IOL = (" + fmt(st.vdd, 1) + " − 0,4) V / " + m.iol + " mA ≈ " + fmtR(rmin) + ".",
        "Rp,max = tr,max / (0,8473 · Cb) = " + m.trMax + " ns / (0,8473 · " + st.cb + " pF) ≈ " + fmtR(rmax) + ".",
        rmin > rmax ? "Figyelem: Rp,min > Rp,max: ennél a kapacitásnál NINCS megfelelő ellenállás – csökkenteni kell Cb-t (rövidebb vezeték, kevesebb eszköz, buszszegmentálás), vagy erősebb meghajtás / aktív felhúzás kell." : "Megengedett ablak: " + fmtR(rmin) + " … " + fmtR(rmax) + ".",
        "Választott Rp = " + fmtR(st.rp) + " → tr ≈ " + fmtT(tr) + (tr <= m.trMax ? " ✓" : " ✗ (> " + m.trMax + " ns)") + "; lehúzáskor a nyelőáram ≈ " + fmt(iSink, 2) + " mA" + (iSink <= m.iol ? " ✓" : " ✗ (> " + m.iol + " mA, a VOL ≤ 0,4 V nem garantált)") + "." + (okC ? "" : " Cb túllépi a(z) " + m.cbMax + " pF-os határt!")
      ];
      info.textContent = lines.join(" ");
      info.className = "t08-info " + (okR && okC ? "good" : "bad");
    }
    draw();
    return noop;
  }

  /* ------------------------------------------------------------------ *
   *  Statikus SVG-k a szöveghez
   * ------------------------------------------------------------------ */
  function frameSvg(rows, title) {
    var BH = 28, GAP = 2, RG = 12, maxW = 0;
    rows.forEach(function (r) { var w = 0; r.forEach(function (c) { w += c[2] + GAP; }); maxW = Math.max(maxW, w); });
    var H = rows.length * (BH + RG) + 4;
    var out = '<svg viewBox="0 0 ' + (maxW + 4) + " " + H + '" style="width:100%;height:auto;max-width:' + Math.round((maxW + 4) * 1.35) + 'px" role="img" aria-label="' + title + '">';
    rows.forEach(function (r, ri) {
      var x = 2, y = 2 + ri * (BH + RG);
      r.forEach(function (c) {
        var col = c[1] === "m" ? "var(--sig1)" : "var(--sig2)";
        out += '<rect x="' + x + '" y="' + y + '" width="' + c[2] + '" height="' + BH + '" rx="4" style="fill:' + col + ';fill-opacity:.14;stroke:' + col + ';stroke-width:1.5"/>';
        out += '<text x="' + (x + c[2] / 2) + '" y="' + (y + 18) + '" font-size="11" text-anchor="middle" style="fill:var(--text)">' + c[0] + "</text>";
        x += c[2] + GAP;
      });
    });
    return out + "</svg>";
  }

  var SVG_TOPO = `<svg viewBox="0 0 360 176" style="width:100%;height:auto" role="img" aria-label="I²C busztopológia">
  <line x1="14" y1="14" x2="346" y2="14" style="stroke:var(--warn);stroke-width:3"/>
  <text x="300" y="10" font-size="10" style="fill:var(--text)">VDD</text>
  <path d="M30 14 L30 20 L25 23 L35 27 L25 31 L35 35 L25 39 L30 42 L30 56" style="stroke:var(--text);stroke-width:1.6;fill:none"/>
  <path d="M50 14 L50 30 L45 33 L55 37 L45 41 L55 45 L45 49 L50 52 L50 76" style="stroke:var(--text);stroke-width:1.6;fill:none"/>
  <text x="20" y="66" font-size="9" style="fill:var(--muted)">Rp</text><text x="57" y="40" font-size="9" style="fill:var(--muted)">Rp</text>
  <line x1="30" y1="56" x2="346" y2="56" style="stroke:var(--sig1);stroke-width:3"/>
  <line x1="50" y1="76" x2="346" y2="76" style="stroke:var(--sig3);stroke-width:3"/>
  <text x="346" y="51" font-size="11" font-weight="700" text-anchor="end" style="fill:var(--sig1)">SDA</text>
  <text x="346" y="71" font-size="11" font-weight="700" text-anchor="end" style="fill:var(--sig3)">SCL</text>
  <g font-size="10" text-anchor="middle">
    <line x1="88" y1="56" x2="88" y2="112" style="stroke:var(--sig1);stroke-width:2"/><line x1="104" y1="76" x2="104" y2="112" style="stroke:var(--sig3);stroke-width:2"/>
    <circle cx="88" cy="56" r="3" style="fill:var(--text)"/><circle cx="104" cy="76" r="3" style="fill:var(--text)"/>
    <rect x="66" y="112" width="60" height="38" rx="6" style="fill:var(--surface);stroke:var(--accent);stroke-width:2"/>
    <text x="96" y="128" style="fill:var(--text)" font-weight="700">MCU</text><text x="96" y="142" style="fill:var(--muted)">master</text>
    <line x1="158" y1="56" x2="158" y2="112" style="stroke:var(--sig1);stroke-width:2"/><line x1="174" y1="76" x2="174" y2="112" style="stroke:var(--sig3);stroke-width:2"/>
    <circle cx="158" cy="56" r="3" style="fill:var(--text)"/><circle cx="174" cy="76" r="3" style="fill:var(--text)"/>
    <rect x="136" y="112" width="60" height="38" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:2"/>
    <text x="166" y="128" style="fill:var(--text)" font-weight="700">Hőmérő</text><text x="166" y="142" style="fill:var(--muted)">0x48</text>
    <line x1="228" y1="56" x2="228" y2="112" style="stroke:var(--sig1);stroke-width:2"/><line x1="244" y1="76" x2="244" y2="112" style="stroke:var(--sig3);stroke-width:2"/>
    <circle cx="228" cy="56" r="3" style="fill:var(--text)"/><circle cx="244" cy="76" r="3" style="fill:var(--text)"/>
    <rect x="206" y="112" width="60" height="38" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:2"/>
    <text x="236" y="128" style="fill:var(--text)" font-weight="700">EEPROM</text><text x="236" y="142" style="fill:var(--muted)">0x50</text>
    <line x1="296" y1="56" x2="296" y2="112" style="stroke:var(--sig1);stroke-width:2"/><line x1="312" y1="76" x2="312" y2="112" style="stroke:var(--sig3);stroke-width:2"/>
    <circle cx="296" cy="56" r="3" style="fill:var(--text)"/><circle cx="312" cy="76" r="3" style="fill:var(--text)"/>
    <rect x="276" y="112" width="60" height="38" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:2"/>
    <text x="306" y="128" style="fill:var(--text)" font-weight="700">RTC</text><text x="306" y="142" style="fill:var(--muted)">0x68</text>
  </g>
  <line x1="14" y1="166" x2="346" y2="166" style="stroke:var(--text);stroke-width:2"/>
  <text x="18" y="161" font-size="9" style="fill:var(--muted)">GND (közös referencia)</text>
</svg>`;

  var SVG_IO = `<svg viewBox="0 0 360 170" style="width:100%;height:auto" role="img" aria-label="Egy I²C láb belső felépítése: bemeneti puffer és open-drain N-MOSFET">
  <rect x="8" y="30" width="200" height="132" rx="8" style="fill:none;stroke:var(--border);stroke-width:1.5;stroke-dasharray:5 4"/>
  <text x="14" y="46" font-size="10" style="fill:var(--muted)">I²C eszköz (egy láb)</text>
  <line x1="200" y1="10" x2="350" y2="10" style="stroke:var(--warn);stroke-width:3"/>
  <text x="300" y="24" font-size="10" style="fill:var(--text)">VDD</text>
  <path d="M260 10 L260 18 L254 22 L266 27 L254 32 L266 37 L254 42 L260 46 L260 70" style="stroke:var(--text);stroke-width:1.8;fill:none"/>
  <text x="270" y="38" font-size="11" font-weight="700" style="fill:var(--text)">Rp</text>
  <line x1="208" y1="70" x2="350" y2="70" style="stroke:var(--sig1);stroke-width:3"/>
  <rect x="203" y="65" width="10" height="10" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/>
  <text x="350" y="86" font-size="10" text-anchor="end" style="fill:var(--sig1)">SDA / SCL</text>
  <circle cx="260" cy="70" r="3" style="fill:var(--text)"/>
  <line x1="150" y1="70" x2="203" y2="70" style="stroke:var(--text);stroke-width:1.8"/>
  <circle cx="150" cy="70" r="3" style="fill:var(--text)"/>
  <path d="M150 70 L120 70" style="stroke:var(--text);stroke-width:1.8"/>
  <path d="M120 60 L120 80 L96 70 Z" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/>
  <line x1="96" y1="70" x2="60" y2="70" style="stroke:var(--text);stroke-width:1.8"/>
  <text x="18" y="66" font-size="10" style="fill:var(--text)">bemenet</text><text x="18" y="78" font-size="9" style="fill:var(--muted)">(Schmitt)</text>
  <line x1="150" y1="70" x2="150" y2="100" style="stroke:var(--text);stroke-width:1.8"/>
  <line x1="150" y1="100" x2="140" y2="100" style="stroke:var(--text);stroke-width:1.8"/>
  <line x1="140" y1="96" x2="140" y2="134" style="stroke:var(--text);stroke-width:2.5"/>
  <line x1="134" y1="96" x2="134" y2="134" style="stroke:var(--text);stroke-width:1.8"/>
  <line x1="140" y1="130" x2="150" y2="130" style="stroke:var(--text);stroke-width:1.8"/>
  <path d="M146 127 L140 130 L146 133" style="stroke:var(--text);stroke-width:1.5;fill:none"/>
  <line x1="150" y1="130" x2="150" y2="148" style="stroke:var(--text);stroke-width:1.8"/>
  <line x1="140" y1="148" x2="160" y2="148" style="stroke:var(--text);stroke-width:2"/><line x1="144" y1="152" x2="156" y2="152" style="stroke:var(--text);stroke-width:2"/><line x1="148" y1="156" x2="152" y2="156" style="stroke:var(--text);stroke-width:2"/>
  <line x1="60" y1="115" x2="134" y2="115" style="stroke:var(--text);stroke-width:1.8"/>
  <text x="18" y="112" font-size="10" style="fill:var(--text)">kimenet</text><text x="18" y="124" font-size="9" style="fill:var(--muted)">(kapu: 1 = lehúz)</text>
  <text x="160" y="116" font-size="10" style="fill:var(--text)">N-MOSFET</text><text x="160" y="128" font-size="9" style="fill:var(--muted)">open-drain</text>
</svg>`;

  var SVG_STARTSTOP = `<svg viewBox="0 0 360 152" style="width:100%;height:auto" role="img" aria-label="START, adatbitek és STOP idődiagramja">
  <rect x="110" y="16" width="30" height="96" style="fill:var(--good);opacity:.15"/>
  <rect x="180" y="16" width="30" height="96" style="fill:var(--good);opacity:.15"/>
  <rect x="75" y="16" width="35" height="96" style="fill:var(--warn);opacity:.12"/>
  <rect x="140" y="16" width="40" height="96" style="fill:var(--warn);opacity:.12"/>
  <rect x="210" y="16" width="40" height="96" style="fill:var(--warn);opacity:.12"/>
  <text x="4" y="40" font-size="11" font-weight="700" style="fill:var(--sig3)">SCL</text>
  <text x="4" y="92" font-size="11" font-weight="700" style="fill:var(--sig1)">SDA</text>
  <path d="M28 25 L75 25 L77 50 L110 50 L112 25 L140 25 L142 50 L180 50 L182 25 L210 25 L212 50 L250 50 L252 25 L356 25" style="stroke:var(--sig3);stroke-width:2.4;fill:none"/>
  <path d="M28 77 L55 77 L57 102 L95 102 L97 77 L165 77 L167 102 L275 102 L277 77 L356 77" style="stroke:var(--sig1);stroke-width:2.4;fill:none"/>
  <text x="56" y="12" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--accent)">S</text>
  <text x="125" y="12" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--text)">„1”</text>
  <text x="195" y="12" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--text)">„0”</text>
  <text x="276" y="12" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--accent)">P</text>
  <circle cx="56" cy="90" r="9" style="fill:none;stroke:var(--accent);stroke-width:1.5"/>
  <circle cx="276" cy="90" r="9" style="fill:none;stroke:var(--accent);stroke-width:1.5"/>
  <text x="56" y="124" font-size="9" text-anchor="middle" style="fill:var(--text)">SDA↓, SCL=1</text>
  <text x="276" y="124" font-size="9" text-anchor="middle" style="fill:var(--text)">SDA↑, SCL=1</text>
  <text x="180" y="146" font-size="9" text-anchor="middle" style="fill:var(--muted)">zöld: SDA stabil (SCL = 1) · sárga: SDA változhat (SCL = 0)</text>
</svg>`;

  function tArrow(x1, x2, y, lab) {
    return '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" style="stroke:var(--accent);stroke-width:1.4"/>' +
      '<path d="M' + x1 + ' ' + y + ' l5 -3 l0 6 z M' + x2 + ' ' + y + ' l-5 -3 l0 6 z" style="fill:var(--accent)"/>' +
      '<text x="' + (x1 + x2) / 2 + '" y="' + (y + 14) + '" font-size="10" font-weight="700" text-anchor="middle" style="fill:var(--accent)">' + lab + '</text>';
  }
  var SVG_TIMING = `<svg viewBox="0 0 360 154" style="width:100%;height:auto" role="img" aria-label="SDA és SCL idődiagramja: START, bájt vége ACK-kal, REPEATED START, STOP, a tHD;STA, tSU;STA, tSU;STO és tBUF időkkel">
  <g style="stroke:var(--muted);stroke-width:1;stroke-dasharray:2 3">
    <line x1="44" y1="20" x2="44" y2="128"/><line x1="70" y1="34" x2="70" y2="80"/>
    <line x1="172" y1="34" x2="172" y2="80"/><line x1="196" y1="20" x2="196" y2="128"/>
    <line x1="272" y1="34" x2="272" y2="80"/><line x1="296" y1="20" x2="296" y2="128"/><line x1="340" y1="20" x2="340" y2="128"/>
  </g>
  <text x="4" y="55" font-size="11" font-weight="700" style="fill:var(--sig3)">SCL</text>
  <text x="4" y="115" font-size="11" font-weight="700" style="fill:var(--sig1)">SDA</text>
  <g style="stroke:var(--sig3);stroke-width:2.4;fill:none">
    <path d="M30 40 L70 40 L72 62 L82 62"/>
    <path d="M92 62 L100 62 L102 40 L116 40 L118 62 L134 62 L136 40 L150 40 L152 62 L170 62 L172 40 L212 40 L214 62 L224 62"/>
    <path d="M234 62 L244 62 L246 40 L260 40 L262 62 L270 62 L272 40 L356 40"/>
  </g>
  <g style="stroke:var(--sig1);stroke-width:2.4;fill:none">
    <path d="M30 100 L42 100 L44 122 L82 122"/>
    <path d="M92 122 L94 122 L96 100 L122 100 L124 122 L158 122 L160 100 L194 100 L196 122 L224 122"/>
    <path d="M234 122 L294 122 L296 100 L338 100 L340 122 L356 122"/>
  </g>
  <g style="stroke:var(--muted);stroke-width:1.2;fill:none">
    <path d="M83 68 L87 56 M88 68 L92 56 M83 128 L87 116 M88 128 L92 116"/>
    <path d="M225 68 L229 56 M230 68 L234 56 M225 128 L229 116 M230 128 L234 116"/>
  </g>
  <g font-size="11" font-weight="700" text-anchor="middle">
    <text x="44" y="14" style="fill:var(--accent)">S</text>
    <text x="109" y="30" style="fill:var(--text)">R/W</text>
    <text x="143" y="30" style="fill:var(--text)">A</text>
    <text x="196" y="14" style="fill:var(--accent)">Sr</text>
    <text x="253" y="30" style="fill:var(--text)">A</text>
    <text x="296" y="14" style="fill:var(--accent)">P</text>
    <text x="340" y="14" style="fill:var(--accent)">S</text>
  </g>
  ${tArrow(44, 70, 76, "tHD;STA")}
  ${tArrow(172, 196, 76, "tSU;STA")}
  ${tArrow(272, 296, 76, "tSU;STO")}
  <line x1="296" y1="136" x2="340" y2="136" style="stroke:var(--accent);stroke-width:1.4"/>
  <path d="M296 136 l5 -3 l0 6 z M340 136 l-5 -3 l0 6 z" style="fill:var(--accent)"/>
  <text x="318" y="150" font-size="10" font-weight="700" text-anchor="middle" style="fill:var(--accent)">tBUF</text>
  <text x="4" y="150" font-size="10" style="fill:var(--muted)">S/Sr/P: START/ism. START/STOP · A: ACK · //: kihagyott bitek</text>
</svg>`;

  var SVG_ACK = `<svg viewBox="0 0 360 160" style="width:100%;height:auto" role="img" aria-label="ACK a 9. órajelnél: adó elenged, vevő lehúz">
  <rect x="210" y="4" width="70" height="152" style="fill:var(--accent);opacity:.1"/>
  <g font-size="10" font-weight="700">
    <text x="2" y="30" style="fill:var(--sig3)">SCL</text>
    <text x="2" y="66" style="fill:var(--sig1)">SDA adó</text>
    <text x="2" y="101" style="fill:var(--sig2)">SDA vevő</text>
    <text x="2" y="136" style="fill:var(--text)">SDA busz</text>
  </g>
  <g font-size="9" text-anchor="middle" style="fill:var(--muted)">
    <text x="105" y="12">7. órajel (D1)</text><text x="175" y="12">8. (D0)</text><text x="245" y="12" style="fill:var(--accent)">9. órajel: ACK</text><text x="315" y="12">következő</text>
  </g>
  <path d="M70 36 L91 36 L91 20 L122 20 L122 36 L161 36 L161 20 L192 20 L192 36 L231 36 L231 20 L262 20 L262 36 L301 36 L301 20 L332 20 L332 36 L350 36" style="stroke:var(--sig3);stroke-width:2;fill:none"/>
  <path d="M70 56 L142 56 L142 74 L212 74 L212 56" style="stroke:var(--sig1);stroke-width:2.2;fill:none"/>
  <path d="M212 56 L282 56" style="stroke:var(--muted);stroke-width:2;fill:none;stroke-dasharray:4 3"/>
  <path d="M282 56 L350 56" style="stroke:var(--sig1);stroke-width:2.2;fill:none"/>
  <path d="M70 91 L212 91" style="stroke:var(--muted);stroke-width:2;fill:none;stroke-dasharray:4 3"/>
  <path d="M212 91 L212 109 L282 109 L282 91" style="stroke:var(--sig2);stroke-width:2.2;fill:none"/>
  <path d="M282 91 L350 91" style="stroke:var(--muted);stroke-width:2;fill:none;stroke-dasharray:4 3"/>
  <path d="M70 126 L142 126 L142 144 L282 144 L282 126 L350 126" style="stroke:var(--text);stroke-width:2.6;fill:none"/>
  <g font-size="9" style="fill:var(--text)">
    <text x="105" y="52" text-anchor="middle">1</text><text x="175" y="70" text-anchor="middle">0</text><text x="247" y="52" text-anchor="middle" style="fill:var(--muted)">elenged</text>
    <text x="140" y="87" text-anchor="middle" style="fill:var(--muted)">elenged</text><text x="247" y="105" text-anchor="middle" style="fill:var(--sig2)">lehúz</text>
    <text x="247" y="140" text-anchor="middle" style="fill:var(--good)" font-weight="700">ACK = 0</text>
  </g>
</svg>`;

  var FRAME_WRITE = frameSvg([[["S", "m", 24], ["0x48+W", "m", 60], ["A", "s", 22], ["reg 0x01", "m", 60], ["A", "s", 22], ["adat 0x60", "m", 64], ["A", "s", 22], ["P", "m", 24]]], "Regiszter írása");
  var FRAME_READ = frameSvg([[["S", "m", 24], ["0x48+R", "m", 60], ["A", "s", 22], ["adat 1", "s", 56], ["A", "m", 22], ["adat 2", "s", 56], ["N", "m", 22], ["P", "m", 24]]], "Közvetlen olvasás");
  var FRAME_REGREAD = frameSvg([
    [["S", "m", 24], ["0x48+W", "m", 60], ["A", "s", 22], ["reg 0x00", "m", 60], ["A", "s", 22], ["Sr", "m", 26]],
    [["0x48+R", "m", 60], ["A", "s", 22], ["MSB", "s", 46], ["A", "m", 22], ["LSB", "s", 46], ["N", "m", 22], ["P", "m", 24]]
  ], "Regiszter olvasása REPEATED START-tal");

  /* ------------------------------------------------------------------ *
   *  A modul
   * ------------------------------------------------------------------ */
  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["08"] = {
    id: "08",
    sections: [
      {
        id: "felepites",
        title: "Az I²C busz felépítése és működési elve",
        html: `<p>Az <strong>I²C</strong> (Inter-Integrated Circuit, „I-négyzet-C”) a Philips (ma NXP) által 1982-ben bevezetett <strong>kétvezetékes, szinkron, soros, félduplex</strong> busz. Eredeti célja az volt, hogy egy nyáklapon belül a vezérlő IC-t (ma tipikusan mikrovezérlőt) kevés vezetékkel kösse össze a periféria-IC-kkel: szenzorokkal, EEPROM-mal, valós idejű órával (RTC), AD/DA-átalakítóval, kijelzővezérlővel, port-bővítővel. Az újabb szóhasználat a master/slave helyett a <em>controller</em> (vezérlő) és <em>target</em> (cél) elnevezést használja; a tétel a hagyományos neveket használja.</p>
<h4>Fő jellemzők</h4>
<ul>
<li><strong>Két jelvezeték</strong>: SDA (soros adat, serial data) és SCL (soros órajel, serial clock), plusz a közös föld (GND).</li>
<li><strong>Szinkron</strong>: az órajel külön vezetéken megy, ezért – az UART-tal ellentétben – nem kell előre egyeztetett adatsebesség. Az SCL-frekvencia alsó határa 0 Hz, vagyis az órajel tetszőlegesen lassú lehet, akár meg is állhat.</li>
<li><strong>Félduplex, kétirányú</strong>: az SDA-n mindkét irányba mehet adat, de egyszerre csak egy irányba.</li>
<li><strong>Bájtorientált</strong>: 8 bites bájtok mennek, a legnagyobb helyiértékű bit (MSB) elöl, és minden bájtot egy nyugtázó bit (ACK/NACK) követ.</li>
<li><strong>Szoftveres címzés</strong>: minden slave-nek egyedi címe van, nincs külön eszközkiválasztó vezeték (chip select), mint az SPI-nál.</li>
<li><strong>Több master</strong> is lehet a buszon: ütközésdetektálással és arbitrációval.</li>
<li><strong>Open-drain kimenetek + felhúzó ellenállások</strong>: a vonalakat bárki lehúzhatja, magasra senki sem hajtja (wired-AND, lásd lent).</li>
</ul>
<h4>Működési elv egy mondatban</h4>
<p>Szabad buszon (SDA = SCL = 1) a master <strong>START</strong> feltétellel lefoglalja a buszt, kiküldi a 7 bites slave-címet és az irányt jelző <strong>R/W</strong> bitet, a megcímzett slave <strong>ACK</strong>-kal jelentkezik, majd bájtonként folyik az adat (minden bájt után nyugtázással), végül a master <strong>STOP</strong> feltétellel (vagy REPEATED START-tal) zárja az átvitelt. Az órajelet végig a master adja.</p>
<figure>${SVG_IO}<figcaption>Minden eszköz minden buszvonalhoz ugyanígy kapcsolódik: egy bemeneti pufferrel olvassa a vonalat, és egy open-drain N-csatornás MOSFET-tel le tudja húzni. Magas szintet csak a közös felhúzó ellenállás (Rp) ad.</figcaption></figure>`,
        keyPoints: [
          "I²C: kétvezetékes (SDA + SCL, közös GND), szinkron, soros, félduplex, bájtorientált busz (Philips/NXP).",
          "Minden bájt 8 bit MSB-vel elöl + 1 ACK/NACK bit; az órajelet a master adja.",
          "Címzés szoftveresen, a START utáni első bájtban – nincs chip select vezeték.",
          "Open-drain kimenetek + felhúzók → wired-AND vonalak."
        ]
      },
      {
        id: "master-slave",
        title: "Master–slave kommunikáció, adó és vevő szerepek",
        html: `<p>Az I²C-n minden átvitelt egy <strong>master</strong> (újabb nevén <em>controller</em>) vezérel:</p>
<ul>
<li>ő kezdeményezi az átvitelt (<strong>START</strong>), ő generálja az <strong>SCL</strong> órajelet – az ACK-bitek órajelét is –, ő címzi meg a slave-et, és ő zárja le az átvitelt (<strong>STOP</strong>);</li>
<li>a <strong>slave</strong> (<em>target</em>) csak akkor szólal meg, ha megcímezték; órajelet nem generál, legfeljebb az SCL alacsonyan tartásával lassíthatja a mastert (órajelnyújtás).</li>
</ul>
<p>A <strong>master/slave</strong> szerep (ki vezérel) független az <strong>adó/vevő</strong> (transmitter/receiver) szereptől (ki küld adatot). Az R/W bit dönti el az irányt, így négy kombináció van:</p>
<table>
<tr><th>Művelet</th><th>Master</th><th>Slave</th></tr>
<tr><td>írás (R/W = 0)</td><td>master-adó</td><td>slave-vevő</td></tr>
<tr><td>olvasás (R/W = 1)</td><td>master-vevő</td><td>slave-adó</td></tr>
</table>
<p>Az ACK-ot mindig az adott bájt <strong>vevője</strong> adja: írásnál a slave, olvasásnál (az adatbájtokra) a master. A címbájtot viszont mindig a slave nyugtázza, mert azt mindig a master küldi.</p>
<p>A szerepek nem állandóak: egy eszköz (pl. egy mikrovezérlő) lehet egyik átvitelben master, a másikban megcímzett slave – ez a multi-master működés alapja. A master szerep csak a START-tól a STOP-ig tart.</p>
<p><em>Összevetés (röviden):</em> az SPI-hoz képest az I²C kevesebb vezetéket igényel (eszközszámtól függetlenül 2), és van beépített nyugtázás, de félduplex és jóval lassabb; az UART-tal szemben buszrendszer (sok eszköz, címzés) és szinkron.</p>`,
        keyPoints: [
          "Master: START, SCL-órajel (a 9. ACK-órajel is), címzés, STOP. Slave: csak megcímezve válaszol.",
          "Master/slave ≠ adó/vevő: olvasásnál a slave az adó, a master a vevő.",
          "ACK-ot mindig a vevő ad; a címbájtot mindig a slave nyugtázza.",
          "Újabb terminológia: controller/target (vezérlő/cél)."
        ]
      },
      {
        id: "sda-scl-topologia",
        title: "Az SDA és SCL vezeték szerepe, busztopológia",
        html: `<ul>
<li><strong>SDA (serial data)</strong> – kétirányú adatvonal. Mindig az aktuális adó hajtja (lehúzással), a 9. órajelnél pedig a vevő húzza le nyugtázásként.</li>
<li><strong>SCL (serial clock)</strong> – órajel. A master generálja, de ez is open-drain vonal: a slave lent tarthatja (órajelnyújtás), több master pedig wired-AND módon szinkronizálja rajta az órajelét.</li>
<li><strong>Adatérvényesség</strong>: SDA csak SCL alacsony szakaszában változhat; SCL magas alatt stabilnak kell lennie (ekkor mintavételez a vevő). Az SCL magas alatti SDA-változás kivétel: ez a START és a STOP.</li>
</ul>
<h4>Busztopológia</h4>
<p>Osztott (multi-drop) busz: minden eszköz párhuzamosan ugyanarra a két vonalra csatlakozik, vonalanként egy közös felhúzó ellenállással a tápfeszültségre. Nincs lezáró ellenállás (szemben a CAN-nel), és nincs pont-pont kapcsolat. Szabad buszon mindkét vonal magas. A jelek <strong>földhöz képest</strong> értelmezettek (nem differenciálisak), ezért a busz zavarérzékeny – ez is a rövid távolság egyik oka.</p>
<figure>${SVG_TOPO}<figcaption>Tipikus I²C busz: egy MCU (master) és több slave ugyanazon az SDA és SCL vonalon, vonalanként egy Rp felhúzóval (a címek példák).</figcaption></figure>
<p>A buszra köthető eszközök számát két dolog korlátozza: a <strong>címtér</strong> (7 bites címzésnél 112 kiosztható cím) és a <strong>buszkapacitás</strong> (Standard- és Fast-módban legfeljebb 400 pF vonalanként; egy I²C-láb bemeneti kapacitása legfeljebb 10 pF).</p>`,
        keyPoints: [
          "SDA: kétirányú adat; SCL: master órajele, de slave lent tarthatja.",
          "SDA csak SCL = 0 alatt változhat; SCL = 1 alatti változás = START/STOP.",
          "Multi-drop busz, vonalanként egy felhúzó, nincs lezárás; szabad busz: mindkét vonal magas.",
          "Eszközszám-korlát: címtér (112) és buszkapacitás (400 pF Sm/Fm)."
        ]
      },
      {
        id: "open-drain",
        title: "Open-drain kimenetek és felhúzó ellenállások (kapcsolási vázlat)",
        html: `<p>Az I²C-eszközök SDA- és SCL-kimenete <strong>open-drain</strong> (nyitott nyelőjű; bipoláris megfelelője az open-collector): a lábon csak egy N-csatornás MOSFET van a föld felé, a tápfeszültség felé nincs tranzisztor.</p>
<ul>
<li><strong>Logikai 0</strong>: a tranzisztor vezet, a vonalat a föld közelébe húzza (Sm/Fm-ben VOL ≤ 0,4 V 3 mA nyelőáramnál, ha VDD &gt; 2 V).</li>
<li><strong>Logikai 1</strong>: a tranzisztor zárva, a láb nagyimpedanciás (nem hajtja a vonalat; a felhúzó ellenállás viszi magasra). A magas szintet a külső <strong>felhúzó ellenállás</strong> (pull-up, Rp) adja a VDD felé.</li>
</ul>
<h4>Wired-AND (huzalozott ÉS)</h4>
<p>Mivel bárki lehúzhatja, de senki sem hajtja fel a vonalat, a vonal szintje az összes kimenet logikai ÉS kapcsolata: <strong>a vonal csak akkor 1, ha mindenki elengedte; ha legalább egy eszköz lehúzza, 0</strong>. A 0 tehát „domináns”, az 1 „recesszív”. Push-pull kimenetekkel ugyanez rövidzárat okozna (az egyik eszköz VDD-re, a másik GND-re hajtana), open-drainnel viszont csak az Rp-n folyik korlátozott áram (≈ VDD/Rp).</p>
<p>Erre az egy tulajdonságra épül az I²C szinte minden „trükkje”: a vevő lehúzással nyugtáz (ACK), a slave lent tarthatja az SCL-t (<strong>órajelnyújtás</strong>), a masterek órajelei szinkronizálódnak, és működik a <strong>buszarbitráció</strong>.</p>
<h4>A felhúzás ára: lassú felfutó él</h4>
<p>A lefutó élt a tranzisztor aktívan, gyorsan állítja elő. A felfutó él passzív: a busz teljes kapacitását (Cb: vezetékek, nyák, lábak) az Rp-n keresztül kell feltölteni, ezért exponenciális, időállandója τ = Rp·Cb. A felfutási időt (tr) a 0,3·VDD és 0,7·VDD szint között mérik (ezek a VIL és VIH bemeneti küszöbök); ebből <strong>tr = Rp·Cb·ln(0,7/0,3) ≈ 0,8473·Rp·Cb</strong>.</p>
<p>A magas szintet a felhúzó feszültsége adja. Eltérő tápfeszültségű eszközök (pl. 3,3 V és 5 V) összekötéséhez szintillesztő kell (pl. kétirányú MOSFET-es, lásd a 9. tételt).</p>
<p>A lenti interaktív kapcsolási vázlaton három eszköz kapcsolója van egy közös SDA-vonalon. Kapcsold be/ki a tranzisztorokat, majd az alsó részen állítsd Rp-t és Cb-t, és nézd meg, hogyan lassul a felfutó él.</p>`,
        widget: wCircuit,
        keyPoints: [
          "Open-drain: csak lehúzni tud (0 = vezet), 1 = nagyimpedancia; a magas szintet Rp adja.",
          "Wired-AND: a vonal akkor 1, ha mindenki elenged; egy lehúzó elég a 0-hoz – nincs rövidzár.",
          "Erre épül az ACK, az órajelnyújtás, az órajel-szinkronizáció és az arbitráció.",
          "Felfutó él passzív: tr (30 % → 70 %) ≈ 0,8473·Rp·Cb; a lefutó él aktív, gyors."
        ]
      },
      {
        id: "start-stop",
        title: "START, STOP, REPEATED START és az adatérvényesség",
        html: `<ul>
<li><strong>Szabad busz</strong>: SDA = SCL = 1.</li>
<li><strong>START (S)</strong>: SDA magasból alacsonyba vált, <em>miközben SCL magas</em>. Ezután a busz foglalt.</li>
<li><strong>STOP (P)</strong>: SDA alacsonyból magasba vált, <em>miközben SCL magas</em>. A busz a STOP után egy bizonyos idővel (tBUF) ismét szabad.</li>
<li><strong>REPEATED START (Sr)</strong>: START, amelyet nem előz meg STOP. Funkcionálisan azonos a STARTtal, de a busz végig foglalt marad. Arra való, hogy a master a busz elengedése nélkül irányt váltson (írás → olvasás) vagy másik slave-et címezzen; multi-master rendszerben közben más master nem foglalhatja le a buszt.</li>
<li>START és STOP feltételt <strong>mindig a master</strong> generál.</li>
</ul>
<h4>Adatérvényesség</h4>
<p>Minden adatbithez egy SCL-impulzus tartozik. SDA szintjének <strong>SCL magas szakaszában stabilnak</strong> kell lennie, és csak SCL alacsony szakaszában változhat. Mivel adatátvitel közben SDA soha nem vált SCL magas alatt, egy ilyen változás egyértelműen START vagy STOP – ezért nem keverhetők össze az adattal, és a slave-ek hardvere könnyen felismeri őket.</p>
<figure>${SVG_STARTSTOP}<figcaption>START, egy „1” és egy „0” adatbit, majd STOP. Zöld: SCL magas, SDA-nak stabilnak kell lennie. Sárga: SCL alacsony, SDA itt válthat.</figcaption></figure>
<h4>Néhány időzítési minimum</h4>
<table>
<tr><th>Paraméter</th><th>Sm</th><th>Fm</th><th>Fm+</th></tr>
<tr><td>fSCL</td><td>0–100 kHz</td><td>0–400 kHz</td><td>0–1000 kHz</td></tr>
<tr><td>tHD;STA (START tartása)</td><td>4,0 µs</td><td>0,6 µs</td><td>0,26 µs</td></tr>
<tr><td>tLOW (SCL alacsony)</td><td>4,7 µs</td><td>1,3 µs</td><td>0,5 µs</td></tr>
<tr><td>tHIGH (SCL magas)</td><td>4,0 µs</td><td>0,6 µs</td><td>0,26 µs</td></tr>
<tr><td>tSU;STA (Sr előkészítése)</td><td>4,7 µs</td><td>0,6 µs</td><td>0,26 µs</td></tr>
<tr><td>tSU;DAT (adat előkészítése)</td><td>250 ns</td><td>100 ns</td><td>50 ns</td></tr>
<tr><td>tSU;STO (STOP előkészítése)</td><td>4,0 µs</td><td>0,6 µs</td><td>0,26 µs</td></tr>
<tr><td>tBUF (STOP és START között)</td><td>4,7 µs</td><td>1,3 µs</td><td>0,5 µs</td></tr>
</table>
<figure>${SVG_TIMING}<figcaption>START (S), egy bájt vége ACK-kal (A), REPEATED START (Sr) és STOP (P) a fő időzítési paraméterekkel. Minimumértékek, Sm / Fm: tHD;STA 4,0 / 0,6 µs · tSU;STA 4,7 / 0,6 µs · tSU;STO 4,0 / 0,6 µs · tBUF 4,7 / 1,3 µs. A tHD;STA a START (és Sr) SDA-lefutásától az SCL első lefutásáig, a tSU;STA az SCL felfutásától az Sr SDA-lefutásáig, a tSU;STO az SCL felfutásától a STOP SDA-felfutásáig, a tBUF a STOP-tól a következő STARTig tart.</figcaption></figure>
<p>Mind minimumérték. Az adattartási idő (tHD;DAT) minimuma I²C-eszközöknél 0 ns. A lépésenkénti idődiagramot lásd a „Tipikus írási és olvasási tranzakciók” résznél.</p>`,
        keyPoints: [
          "START: SDA ↓ miközben SCL = 1; STOP: SDA ↑ miközben SCL = 1 – mindig a master adja.",
          "Repeated START: STOP nélküli START, a busz foglalt marad (irányváltás, másik slave).",
          "Adat: SDA csak SCL = 0 alatt változik, SCL = 1 alatt stabil.",
          "STOP után tBUF (Sm: 4,7 µs) múlva szabad a busz."
        ]
      },
      {
        id: "bajt-ack",
        title: "Bájtátvitel és ACK/NACK nyugtázás",
        html: `<ul>
<li>Minden SDA-ra tett bájt <strong>8 bites</strong>, a <strong>MSB megy elöl</strong>. Egy átvitelben küldhető bájtok száma nincs korlátozva.</li>
<li>Minden bájtot egy <strong>nyugtázó bit</strong> követ, így egy bájt <strong>9 órajelet</strong> igényel; mind a 9-et a master generálja.</li>
<li><strong>ACK</strong>: a 9. órajel előtt az adó elengedi SDA-t, a vevő lehúzza, és az órajel magas szakasza alatt stabilan alacsonyan tartja (az előkészítési és tartási időket betartva).</li>
<li><strong>NACK</strong>: a 9. órajel alatt SDA magas marad (senki sem húzza le). Ekkor a master STOP-ot vagy REPEATED START-ot generálhat.</li>
</ul>
<figure>${SVG_ACK}<figcaption>A 9. órajel: az adó elengedi SDA-t (szaggatott), a vevő lehúzza → ACK. Ha a vevő sem húzná le, SDA magas maradna → NACK.</figcaption></figure>
<h4>NACK-ot okozó helyzetek</h4>
<ol>
<li>Nincs a buszon az elküldött című vevő, amely nyugtázhatna.</li>
<li>A vevő nem tud fogadni vagy adni, mert éppen valós idejű feladattal foglalkozik, és nem kész a kommunikációra.</li>
<li>A vevő az átvitel közben olyan adatot vagy parancsot kap, amelyet nem ért.</li>
<li>A vevő nem tud több adatbájtot fogadni.</li>
<li>A master-vevő jelzi a slave-adónak, hogy vége az átvitelnek (az utolsó bájtot NACK-eli).</li>
</ol>
<p>Az 5. eset fontos: olvasásnál a master az utolsó bájtra NACK-et ad, hogy a slave-adó elengedje SDA-t. Ha ACK-ot adna, a slave a következő bájt MSB-jét tenné ki, és ha az 0, lent tartaná SDA-t – a master nem tudna STOP-ot generálni.</p>
<p><em>Hatékonyság (egyszerűsített számítás):</em> 9 órajelből 8 hasznos bit, így 100 kHz-es SCL mellett a hasznos adatsebesség legfeljebb ≈ 100 · 8/9 ≈ 88,9 kbit/s, és ebből még le kell vonni a START, a címbájt és a STOP idejét.</p>`,
        keyPoints: [
          "Bájt = 8 bit, MSB elöl + 1 ACK-bit = 9 órajel, mindet a master adja.",
          "ACK: a vevő a 9. órajel magas szakasza alatt alacsonyan tartja SDA-t; NACK: SDA magas marad.",
          "Olvasáskor az utolsó bájtot a master NACK-eli, hogy a slave elengedje SDA-t a STOP előtt.",
          "NACK-okok: nincs ilyen cím, foglalt, nem érti, nem fogad többet, master-vevő jelzi a végét."
        ]
      },
      {
        id: "cimzes",
        title: "Eszközcímzés: 7 és 10 bites cím, R/W bit, fenntartott címek",
        html: `<p>A START utáni első bájt a <strong>7 bites slave-cím</strong> (A6…A0, MSB elöl) és a legalsó helyiértéken az <strong>R/W bit</strong>: <strong>0 = írás</strong> (master → slave), <strong>1 = olvasás</strong> (slave → master). A START után minden slave összeveti a címet a sajátjával; csak a megcímzett nyugtáz.</p>
<ul>
<li>7 bit → 128 kód, ebből <strong>16 fenntartott</strong> (0000 XXX és 1111 XXX), így <strong>112</strong> kiosztható cím marad (0x08…0x77).</li>
<li>A cím jellemzően gyártó által rögzített részből és címlábakkal (pl. A0–A2) beállítható részből áll. Példa: a 24Cxx EEPROM-ok címe 1010 A2 A1 A0, azaz 0x50…0x57 – így legfeljebb 8 azonos típusú lehet egy buszon.</li>
<li><strong>„8 bites cím” csapda</strong>: egyes gyártók a címet egy bittel balra tolva, R/W-vel együtt adják meg. A 0x48 című eszköz „írási címe” 0x90, „olvasási címe” 0x91. Az Arduino Wire könyvtár például a 7 bites alakot (0x48) várja.</li>
<li><strong>Címütközés</strong> (két azonos című eszköz, pl. egy DS1307 RTC és egy MPU-6050 IMU is 0x68-on van alapból): megoldás a címlábak átállítása, I²C-multiplexer/kapcsoló (pl. TCA9548A) vagy külön busz.</li>
</ul>
<h4>Fenntartott címek</h4>
<p>A 0000 XXX és 1111 XXX címek fenntartottak: 0000 000 + 0 általános hívás, 0000 000 + 1 START bájt, 0000 001 CBUS, 0000 010 más buszformátum, 0000 011 jövőbeli célra, 0000 1XX Hs-módú master-kód, 1111 0XX 10 bites címzés, 1111 1XX + 1 eszközazonosító (Device ID). (Az 1111 1XX + 0 kombinációnak nincs külön megnevezése, de a cím az 1111 XXX tartomány része, így ez is fenntartott.) A teljes táblázat a lenti címbájt-építőben látható, a beállított cím sorát kiemelve.</p>
<ul>
<li><strong>Általános hívás</strong> (0x00 + W): minden eszközt megszólít; az a slave, amelyiknek kell az adat, nyugtáz. A második bájt jelentése pl. 0x06: reset és a cím programozható részének beírása; 0x04: csak a programozható rész beírása (reset nélkül).</li>
<li><strong>START bájt</strong> (0000 0001): lassú, hardveres I²C nélküli mikrovezérlők számára, amelyek szoftveresen figyelik SDA-t – a hosszú alacsony szakasz miatt ritkábban kell mintavételezniük.</li>
<li><strong>Device ID</strong>: opcionális, csak olvasható 3 bájtos azonosító (gyártó, alkatrész, revízió).</li>
</ul>
<h4>10 bites címzés</h4>
<p>Ritkán használt kiterjesztés. Az első bájt <code>11110 A9 A8 R/W</code> (a fenntartott 1111 0XX előtag), a második bájt az <code>A7…A0</code>. Írás: S · 11110XX0 · A · A7…A0 · A · adat… · P. Olvasás: előbb írási irányban a teljes cím, majd Sr után csak az első bájt R/W = 1-gyel: S · 11110XX0 · A · A7…A0 · A · Sr · 11110XX1 · A · adat… · P. 7 és 10 bites eszközök ugyanazon a buszon is működhetnek.</p>`,
        widget: wAddress,
        keyPoints: [
          "Első bájt = 7 bites cím (MSB elöl) + R/W (0 = írás, 1 = olvasás).",
          "128 kódból 16 fenntartott (0000 XXX, 1111 XXX) → 112 használható cím.",
          "0x48 cím → 0x90 írási / 0x91 olvasási bájt („8 bites cím” félreértés).",
          "10 bites cím: 11110 A9 A8 R/W + A7…A0; olvasáshoz Sr kell."
        ]
      },
      {
        id: "tranzakciok",
        title: "Tipikus írási és olvasási tranzakciók (idődiagram)",
        html: `<p>Három adatátviteli forma létezik: (1) a master-adó ír a slave-vevőnek, az irány nem változik; (2) a master közvetlenül az első (cím)bájt után olvas a slave-ből; (3) <strong>kombinált forma</strong>: az irány REPEATED START-tal változik. Az ábrákon a kék mezőket a master, a narancs mezőket a slave küldi (A = ACK, N = NACK).</p>
<h4>Regiszter írása</h4>
<figure>${FRAME_WRITE}<figcaption>Írás egy 0x48 című eszköz 0x01-es regiszterébe: az első adatbájt a regisztercím (mutató), a következő az érték. Minden bájtot a slave nyugtáz.</figcaption></figure>
<h4>Közvetlen olvasás</h4>
<figure>${FRAME_READ}<figcaption>Olvasás az aktuális regisztermutatótól: a címbájtot a slave nyugtázza, az adatbájtokat a master; az utolsót NACK-eli.</figcaption></figure>
<h4>Regiszter olvasása REPEATED START-tal (kombinált forma)</h4>
<figure>${FRAME_REGREAD}<figcaption>Előbb írási irányban beállítjuk a regisztermutatót (0x00), majd Sr után olvasási irányban kiolvassuk a két bájtot. Az utolsó bájtot a master NACK-eli, aztán STOP.</figcaption></figure>
<p>Miért Sr és nem STOP + START? Mert így a master végig megtartja a buszt: multi-master rendszerben közben más master nem foglalhatja le, és nem módosíthatja a slave regisztermutatóját. Sok eszköz STOP + START-tal is működne, de a kombinált forma a biztos. Az, hogy a regisztermutató többbájtos olvasáskor automatikusan lép-e, <em>eszközfüggő</em> (gyakori, de nem az I²C része).</p>
<p>Az alábbi idődiagramon összeállíthatsz egy tranzakciót (cím, irány, bájtok, a cím NACK-je), és bitenként végigléptetheted: látod a START-ot, a címbiteket, az R/W bitet, az ACK/NACK-ot, az adatbiteket és a STOP-ot, valamint azt, hogy épp ki hajtja SDA-t.</p>`,
        widget: wTiming,
        keyPoints: [
          "Írás: S · cím+W · A · reg · A · adat · A · P (minden bájtot a slave nyugtáz).",
          "Regiszter-olvasás: S · cím+W · A · reg · A · Sr · cím+R · A · adat · A … adat · N · P.",
          "Olvasásnál az adatbájtokat a master nyugtázza, az utolsót NACK-eli.",
          "Sr: a master megtartja a buszt irányváltáskor (multi-master biztonság)."
        ]
      },
      {
        id: "multi-master-arbitracio",
        title: "Multi-master működés, órajel-szinkronizáció és buszarbitráció",
        html: `<p>Egy master csak <strong>szabad buszon</strong> kezdhet átvitelt. Két master mégis kezdhet egyszerre: ha mindkettő szabadnak látta a buszt, és a START-jaik a minimális START-tartási időn (tHD;STA) belül esnek egybe, a buszon egyetlen érvényes START jelenik meg, és mindkettő azt hiszi, övé a busz. Ezt két mechanizmus kezeli: az órajel-szinkronizáció és az arbitráció.</p>
<h4>Órajel-szinkronizáció (SCL, wired-AND)</h4>
<ul>
<li>Amint bármelyik master lehúzza SCL-t, minden master elkezdi számolni a saját alacsony idejét, és lehúzza SCL-t.</li>
<li>SCL csak akkor fut fel, amikor az <strong>utolsó</strong> master is elengedte → a közös alacsony szakasz a <strong>leghosszabb</strong> alacsony idővel egyezik.</li>
<li>Felfutás után mind a magas időt számolja; az <strong>első</strong>, amelyik végez, lehúzza SCL-t → a közös magas szakasz a <strong>legrövidebb</strong> magas idő.</li>
</ul>
<h4>Arbitráció (SDA, bitenként)</h4>
<ul>
<li>Az arbitráció SDA-n, bitenként, SCL magas szakaszában történik. Minden master visszaolvassa SDA-t, és összeveti azzal, amit küldött.</li>
<li>Az a master, amely <strong>1-et (elengedést) küld, de 0-t lát</strong>, <strong>elveszíti az arbitrációt</strong>, és kikapcsolja SDA-kimenetét. A győztes semmit sem észlel – az üzenete bitre sértetlen, ezért az arbitráció <strong>nem roncsoló</strong> (nincs adatvesztés, a győztesnek nem kell ismételnie).</li>
<li>Az első eltérő bitnél a 0 győz, ezért az első szakaszban (címbitek) az <strong>alacsonyabb cím nyer</strong>. Ha a masterek ugyanazt a slave-et címzik, az arbitráció az adatbitekkel (master-adók) vagy az ACK-bitekkel (master-vevők) folytatódik; így akár sok biten át is tarthat.</li>
<li>A vesztes a vesztes bájt végéig még adhat órajelet, és ha szabad lesz a busz, újrapróbálkozik. Ha slave-funkciója is van, és a címzési szakaszban veszített, azonnal slave-módba kell váltania, mert lehet, hogy éppen őt címzi a győztes.</li>
<li>A slave-ek nem vesznek részt az arbitrációban.</li>
<li>Nem megengedett arbitráció: REPEATED START és adatbit, STOP és adatbit, illetve REPEATED START és STOP között – ezt a rendszertervezőnek kell elkerülnie.</li>
</ul>
<p>Az elv ugyanaz, mint a CAN-nél (domináns 0, bitenkénti, nem roncsoló arbitráció, lásd a 10. tételt). Hs-módban az arbitráció a master-kód (0000 1XXX, minden Hs-masternek egyedi) kiküldése alatt, még F/S-módban zajlik le; a master-kódot senki nem nyugtázza (NACK), utána Sr következik, és a győztes már Hs-módban folytatja.</p>
<p>Az alábbi szimulációban két master egyszerre kezd. Léptesd bitenként: a cellák mutatják, mit hajt ki „A” és „B”, és mi lesz SDA szintje.</p>`,
        widget: wArbitration,
        keyPoints: [
          "Szinkronizált SCL: alacsony = a leghosszabb alacsony, magas = a legrövidebb magas idő (wired-AND).",
          "Arbitráció SDA-n bitenként: aki 1-et küld, de 0-t lát, veszít és elengedi a buszt.",
          "Nem roncsoló: a győztes üzenete sértetlen; az alacsonyabb cím nyer.",
          "Vesztes: elengedi SDA-t, a bájt végéig adhat órajelet, később újrapróbál; slave-módba csak címszakaszbeli vesztésnél kell azonnal váltania."
        ]
      },
      {
        id: "orajelnyujtas",
        title: "Órajelnyújtás (clock stretching)",
        html: `<p>Az SCL is open-drain, ezért egy slave a master által lehúzott SCL-t <strong>alacsonyan tarthatja</strong>. A master a saját alacsony idejének lejárta után elengedi SCL-t, de visszaolvasva azt látja, hogy a vonal még alacsony, ezért <strong>vár</strong>, amíg SCL ténylegesen fel nem fut; a magas időt csak ettől számolja. Így a lassú slave a saját tempójához igazíthatja a mastert.</p>
<ul>
<li><strong>Bájtszintű nyújtás</strong>: a slave gyorsan veszi a biteket, de idő kell a bájt eltárolásához vagy a következő előkészítéséhez (pl. megszakítás kiszolgálása). Ilyenkor a bájt vétele és nyugtázása után tartja lent SCL-t, és ezzel várakozásra kényszeríti a mastert.</li>
<li><strong>Bitszintű nyújtás</strong>: korlátozott I²C-hardverű eszköz (pl. mikrovezérlő) minden bitnél meghosszabbíthatja SCL alacsony szakaszát.</li>
<li>A nyújtás <strong>opcionális</strong>: a legtöbb slave nem használja. Ha egy slave nyújt, a masternek támogatnia kell (SCL visszaolvasása); egyes egyszerű vagy szoftveres (bit-bang) masterek ezt nem kezelik, és ilyenkor hibás lesz az átvitel.</li>
<li>Az I²C nem korlátozza a nyújtás hosszát. Az SMBus ezzel szemben időtúllépést ír elő (tTIMEOUT: 25–35 ms), hogy egy beragadt eszköz ne foglalhassa a buszt örökre.</li>
<li>Hs-módban a nyújtás csak bájtszinten használható; az Ultra Fast-módban (push-pull, egyirányú) nincs.</li>
</ul>
<p>Az órajelnyújtás és az órajel-szinkronizáció ugyanarra a mechanizmusra épül: az SCL wired-AND, aki lent tartja, az meghosszabbítja az alacsony szakaszt, és a master mindig a <em>tényleges</em> vonalszinthez igazodik. A céljuk mégis más: a szinkronizáció a multi-master működésben a masterek órajeleit hangolja össze, a nyújtásnál viszont egy slave (vagy master) szándékosan tartja lent SCL-t, hogy időt nyerjen.</p>`,
        widget: wStretch,
        keyPoints: [
          "Clock stretching: a slave lent tartja SCL-t, a master visszaolvassa és vár, amíg fel nem fut.",
          "Bájtszintű (ACK után, adatfeldolgozásra) és bitszintű (minden bit alacsony szakasza) nyújtás.",
          "Opcionális; a masternek támogatnia kell. I²C-ben nincs időkorlát, SMBus-ban 25–35 ms.",
          "Az SCL wired-AND tulajdonságán alapul (open-drain SCL)."
        ]
      },
      {
        id: "fizikai-korlatok",
        title: "Fizikai korlátok: buszkapacitás, felhúzók méretezése, sebességmódok, távolság",
        html: `<h4>Sebességmódok</h4>
<table>
<tr><th>Mód</th><th>Max. bitsebesség</th><th>Max. Cb</th><th>Max. tr</th></tr>
<tr><td>Standard-mode (Sm)</td><td>100 kbit/s</td><td>400 pF</td><td>1000 ns</td></tr>
<tr><td>Fast-mode (Fm)</td><td>400 kbit/s</td><td>400 pF</td><td>300 ns</td></tr>
<tr><td>Fast-mode Plus (Fm+)</td><td>1 Mbit/s</td><td>550 pF</td><td>120 ns</td></tr>
<tr><td>High-speed mode (Hs)</td><td>3,4 Mbit/s</td><td>100 pF</td><td>–</td></tr>
<tr><td>Ultra Fast-mode (UFm)</td><td>5 Mbit/s</td><td>–</td><td>–</td></tr>
</table>
<ul>
<li>Az Sm, Fm, Fm+ és Hs kétirányú; a gyorsabb módú eszközök lefelé kompatibilisek (lassabb buszon a lassabb sebességgel működnek).</li>
<li><strong>Hs-mód</strong>: 100 pF buszterhelésnél 3,4 Mbit/s, 400 pF-nál legfeljebb 1,7 Mbit/s. Az átvitel F/S-módban indul (START, master-kód 0000 1XXX, NACK), majd Sr után vált Hs-re. A Hs-master SCLH-kimenetén a felfutást áramgenerátoros felhúzás gyorsítja.</li>
<li><strong>UFm</strong>: egyirányú (csak írás), push-pull kimenetek, nincs slave-nyugtázás, arbitráció és órajelnyújtás – pl. LED-meghajtókhoz. Nem „gyorsabb I²C” a hagyományos értelemben.</li>
<li>A nyelőáram (IOL) VOL = 0,4 V-nál: Sm és Fm esetén legalább 3 mA, Fm+ esetén 20 mA (Fm-ben 0,6 V-nál 6 mA is megadott). A bemeneti küszöbök: VIL = 0,3·VDD, VIH = 0,7·VDD. Fm és Fm+ bemeneteken 50 ns-os tüskeszűrés (tSP) van.</li>
</ul>
<h4>A felhúzó ellenállás méretezése</h4>
<ul>
<li><strong>Alsó korlát</strong> (a nyelőáram miatt): a lehúzó tranzisztornak a vonalat VOL,max alá kell vinnie IOL áramnál: <strong>Rp,min = (VDD − VOL,max) / IOL</strong>. Pl. 3,3 V-on, Sm/Fm-ben: (3,3 − 0,4) V / 3 mA ≈ 967 Ω; 5 V-on ≈ 1,53 kΩ.</li>
<li><strong>Felső korlát</strong> (a felfutási idő miatt): <strong>Rp,max = tr / (0,8473 · Cb)</strong>. Pl. Sm, 200 pF: 1000 ns / (0,8473 · 200 pF) ≈ 5,9 kΩ; Fm, 100 pF: 300 ns / (0,8473 · 100 pF) ≈ 3,54 kΩ.</li>
<li>A választott Rp legyen a kettő között. Kis Rp: gyors él, de nagy áram és fogyasztás; nagy Rp: kis áram, de lassú él. Ökölszabályként gyakori a 4,7 kΩ (Sm) és a 2,2 kΩ (Fm) – de mindig a fenti képletekkel kell ellenőrizni.</li>
<li>Fm-ben 400 pF-nál Rp,max ≈ 885 Ω, ami 3,3 V-on kisebb, mint Rp,min ≈ 967 Ω (3 mA-rel számolva): <strong>ilyenkor nincs megfelelő ellenállás</strong>. Csökkenteni kell Cb-t, erősebb meghajtás kell (pl. 6 mA 0,6 V-on), vagy aktív felhúzás, illetve buszpuffer.</li>
</ul>
<h4>Buszkapacitás és távolság</h4>
<p>Cb a vezetékek, a nyákvezetősávok és az összes csatlakozó láb (egyenként legfeljebb 10 pF) kapacitásának összege. A 400 pF-os korlát és a földhöz viszonyított, lezáratlan, gyenge felhúzású jelek zavarérzékenysége miatt az I²C <strong>rövid távolságú</strong> busz: jellemzően egy nyáklapon belül vagy pár tíz centiméteres kábelen használják; kábeltől függően (nagyjából 50–100 pF/m) Standard-módban legfeljebb néhány méter érhető el (becslés). Nagyobb távolsághoz buszpuffert / buszkiterjesztőt (pl. P82B96, P82B715), differenciális átvitelt (pl. PCA9615) vagy kisebb sebességet használnak; a buszt szegmentálni is lehet (pl. I²C-kapcsolóval).</p>
<h4>Beragadt busz (bus clear)</h4>
<p>Ha SDA beragad alacsonyba (pl. a master egy bájt közepén resetelt, és a slave még adna), a master <strong>9 órajelet</strong> küld; a slave ezalatt elengedi SDA-t, utána STOP jöhet. Ha ez sem segít, hardveres reset vagy tápciklus kell. (Ha SCL ragad be, a master nem tud órajelet adni – ezt is resettel kell megoldani.)</p>
<p>Az alábbi méretezőben a megengedett tartomány a zöld terület: Rp,min vízszintes vonala felett, az Rp,max hiperbola alatt és a Cb,max határtól balra.</p>`,
        widget: wPullup,
        keyPoints: [
          "Sm 100 kbit/s, Fm 400 kbit/s, Fm+ 1 Mbit/s, Hs 3,4 Mbit/s (UFm 5 Mbit/s, egyirányú).",
          "Max. Cb: 400 pF (Sm, Fm), 550 pF (Fm+), 100 pF (Hs 3,4 Mbit/s-on); max. tr: 1000 / 300 / 120 ns.",
          "Rp,min = (VDD − 0,4 V) / IOL; Rp,max = tr / (0,8473·Cb).",
          "Rövid táv (nyáklap, kábelen pár méter); beragadt SDA: 9 órajel, majd STOP."
        ]
      }
    ],

    cards: [
      { q: "Mi az SDA és az SCL szerepe?", a: "SDA: kétirányú soros adatvonal. SCL: soros órajel, amelyet a master generál; a slave lent tarthatja (órajelnyújtás)." },
      { q: "Hogyan néz ki a START feltétel?", a: "SDA magasból alacsonyba vált, miközben SCL magas. Mindig a master adja; utána a busz foglalt." },
      { q: "Hogyan néz ki a STOP feltétel?", a: "SDA alacsonyból magasba vált, miközben SCL magas. A busz tBUF idő után (Sm: 4,7 µs) ismét szabad." },
      { q: "Mi a REPEATED START (Sr), és mire jó?", a: "Olyan START, amelyet nem előz meg STOP; a busz foglalt marad. Irányváltásra (írás → olvasás, pl. regiszter-olvasás) vagy másik slave megcímzésére való a busz elengedése nélkül." },
      { q: "Mikor változhat SDA adatátvitel közben?", a: "Csak amikor SCL alacsony. SCL magas alatt SDA-nak stabilnak kell lennie; az SCL magas alatti változás START vagy STOP." },
      { q: "Hány órajel kell egy bájthoz, és ki adja?", a: "9: 8 adatbit (MSB elöl) + 1 ACK/NACK bit. Mind a 9-et a master generálja." },
      { q: "Hogyan történik az ACK?", a: "A 9. órajel előtt az adó elengedi SDA-t, a vevő lehúzza, és az órajel magas szakasza alatt stabilan alacsonyan tartja." },
      { q: "Mi a NACK, és mi lehet az oka?", a: "A 9. órajel alatt SDA magas marad. Okai: nincs ilyen című vevő; a vevő foglalt; nem érti az adatot/parancsot; nem fogad több bájtot; a master-vevő jelzi az átvitel végét." },
      { q: "Miért NACK-eli a master olvasáskor az utolsó bájtot?", a: "Hogy a slave-adó elengedje SDA-t. ACK után a slave a következő bájt MSB-jét tenné ki, és ha az 0, a master nem tudna STOP-ot adni." },
      { q: "Mit jelent az R/W bit?", a: "A címbájt legalsó bitje: 0 = írás (master → slave), 1 = olvasás (slave → master)." },
      { q: "Hány cím használható 7 bites címzésnél?", a: "128 kódból 16 fenntartott (0000 XXX és 1111 XXX), így 112 (0x08…0x77)." },
      { q: "A 0x48 című eszköz írási és olvasási címbájtja?", a: "0x90 (1001000 0) és 0x91 (1001000 1). Egyes gyártók ezt „8 bites címnek” hívják." },
      { q: "Mi az általános hívás (general call) címe?", a: "0000 000 + R/W = 0, azaz a 0x00 bájt. Minden eszközt megszólít; a 0x06 második bájt resetet és a programozható címrész beírását jelenti." },
      { q: "Hogyan épül fel a 10 bites cím?", a: "1. bájt: 11110 A9 A8 R/W; 2. bájt: A7…A0. Olvasáshoz előbb írási irányban a teljes cím, majd Sr után 11110 A9 A8 1." },
      { q: "Mit jelent az open-drain kimenet?", a: "A lábon csak egy földre húzó N-MOSFET van: 0 = vezet (lehúz), 1 = zárva, nagyimpedancia. A magas szintet a külső felhúzó ellenállás adja." },
      { q: "Mi a wired-AND?", a: "Közös open-drain vonal, amely csak akkor 1, ha mindenki elengedte; egy lehúzó elég a 0-hoz. Nincs rövidzár, ha az egyik eszköz 0-t, a másik 1-et akar." },
      { q: "Mire épül a wired-AND tulajdonság?", a: "Az ACK-ra (a vevő lehúz), az órajelnyújtásra, az órajel-szinkronizációra és a multi-master arbitrációra." },
      { q: "Hogyan számoljuk Rp,min-t?", a: "Rp,min = (VDD − VOL,max) / IOL. Pl. 3,3 V, Sm/Fm (0,4 V, 3 mA): ≈ 967 Ω." },
      { q: "Hogyan számoljuk Rp,max-ot, és honnan jön a 0,8473?", a: "Rp,max = tr / (0,8473·Cb). A tr a 0,3·VDD és 0,7·VDD között mért idő; RC-töltésnél ez Rp·Cb·ln(0,7/0,3) ≈ 0,8473·Rp·Cb." },
      { q: "Mekkora a megengedett buszkapacitás?", a: "Sm és Fm: 400 pF; Fm+: 550 pF; Hs: 100 pF 3,4 Mbit/s-on (400 pF-nál legfeljebb 1,7 Mbit/s)." },
      { q: "Mekkora a megengedett maximális felfutási idő?", a: "Sm: 1000 ns; Fm: 300 ns; Fm+: 120 ns (0,3·VDD → 0,7·VDD)." },
      { q: "Sorold fel az I²C sebességmódjait!", a: "Standard 100 kbit/s, Fast 400 kbit/s, Fast-mode Plus 1 Mbit/s, High-speed 3,4 Mbit/s; Ultra Fast 5 Mbit/s (csak egyirányú, push-pull)." },
      { q: "Ki nyeri az arbitrációt?", a: "Az első eltérő bitnél az, amelyik 0-t küldött; az 1-et küldő, de 0-t látó master veszít. A címszakaszban így az alacsonyabb cím nyer." },
      { q: "Miért nem roncsoló az I²C-arbitráció?", a: "Mert a buszon mindig a győztes bitje jelenik meg: a győztes semmit sem észlel, az üzenete sértetlen, nem kell ismételnie. Csak a vesztes lép vissza." },
      { q: "Hogyan alakul a szinkronizált SCL több masternél?", a: "Alacsony szakasza a leghosszabb alacsony idő (az utolsó elengedő határozza meg), magas szakasza a legrövidebb magas idő (az első lehúzó határozza meg)." },
      { q: "Mi az órajelnyújtás (clock stretching)?", a: "A slave lent tartja SCL-t; a master elengedi, visszaolvasva alacsonynak látja, és vár, amíg fel nem fut. Lehet bájtszintű (ACK után) vagy bitszintű." },
      { q: "Mit tegyen a master, ha SDA beragadt alacsonyba?", a: "Küldjön 9 órajelet (bus clear); a slave ezalatt elengedi SDA-t, utána STOP. Ha nem segít: hardveres reset / tápciklus." },
      { q: "Miért rövid távolságú busz az I²C?", a: "A buszkapacitás korlátja (pl. 400 pF) és a földhöz viszonyított, lezáratlan, gyenge felhúzású (zavarérzékeny) jelek miatt. Hosszabb távhoz buszpuffer / kiterjesztő kell." }
    ],

    quiz: [
      { q:"Mi a START feltétel?", options: ["SCL magasból alacsonyba vált, miközben SDA magas","SDA alacsonyból magasba vált, miközben SCL magas","SDA magasból alacsonyba vált, miközben SCL alacsony","SDA magasból alacsonyba vált, miközben SCL magas"], answer: 3, explain: "START: SDA ↓ SCL = 1 alatt. Az SDA ↑ SCL = 1 alatt a STOP; SCL = 0 alatti SDA-változás közönséges adatváltás." },
      { q:"Adatátvitel közben mikor változhat SDA?", options: ["Csak amikor SCL alacsony","Bármikor","Csak akkor, amikor SCL magas","Csak SCL felfutó élén"], answer: 0, explain: "SCL magas alatt SDA-nak stabilnak kell lennie (ekkor mintavételeznek). Ha SCL magas alatt változik, az START vagy STOP." },
      { q:"Mit jelent a 9. órajel alatt alacsonyan tartott SDA?", options: ["STOP feltételt, az átvitel szabályos lezárását", "Az adó hibát jelzett a vevőnek", "A vevő nyugtázta a bájt vételét (ACK)", "Órajelnyújtást a slave részéről"], answer: 2, explain: "A 9. órajelnél az adó elengedi SDA-t, és a vevő lehúzza: ez az ACK. Ha SDA magas marad, az NACK." },
      { q:"A 7 bites 0x50 című EEPROM-ot olvasni akarjuk. Mi lesz a START utáni első bájt?", options: ["0x50","0xA1","0xA0","0x51"], answer: 1, explain: "(0x50 << 1) | 1 = 0xA0 | 1 = 0xA1. Az R/W = 1 jelenti az olvasást; 0xA0 az írási bájt." },
      { q:"Hány slave-cím osztható ki 7 bites címzésnél?", options: ["128","127","120","112"], answer: 3, explain: "A 128 kódból 16 fenntartott (0000 XXX és 1111 XXX), így 112 marad." },
      { q:"Miért kell felhúzó ellenállás az SDA-ra és az SCL-re?", options: ["Mert az open-drain kimenetek csak lehúzni tudnak, magasra nem hajtanak", "Lezárásként a reflexiók ellen, mint nagy sebességű jelvezetékeken", "Az áramfelvétel csökkentésére, hogy a kimenetek kevesebbet fogyasszanak", "Hogy szabad állapotban a vonal alacsony legyen, és a START könnyen észlelhető"], answer: 0, explain: "Open-drain kimenetnél a logikai 1 nagyimpedanciás állapot; a magas szintet az Rp adja. Az I²C-nél nincs lezáró ellenállás, szabad buszon a vonalak magasak." },
      { q:"Egy eszköz elengedi az SDA-t, egy másik ugyanakkor lehúzza. Mi történik?", options: ["Rövidzár keletkezik, a két kimenet károsodhat", "A vonal magas lesz, mert a felhúzó ellenállás győz", "A vonal alacsony lesz, csak az Rp-n folyik korlátozott áram", "A szint meghatározatlan, kb. VDD/2 körüli feszültség"], answer: 2, explain: "Wired-AND: egy lehúzó elég a 0-hoz, és mivel senki nem hajt aktívan magasat, nincs rövidzár; az áramot Rp korlátozza (≈ VDD/Rp)." },
      { q:"Standard-módban 400 pF buszkapacitás mellett mekkora a legnagyobb megengedett felhúzó (tr,max = 1000 ns)?", options: ["≈ 885 Ω","≈ 2,95 kΩ","≈ 11,8 kΩ","≈ 295 Ω"], answer: 1, explain: "Rp,max = tr / (0,8473·Cb) = 1000 ns / (0,8473 · 400 pF) ≈ 2,95 kΩ. A 885 Ω a Fast-mód (300 ns) értéke ugyanennél a kapacitásnál." },
      { q:"VDD = 5 V, VOL,max = 0,4 V, IOL = 3 mA. Mekkora Rp,min?", options: ["≈ 1,67 kΩ","≈ 967 Ω","≈ 133 Ω","≈ 1,53 kΩ"], answer: 3, explain: "Rp,min = (5 − 0,4) V / 3 mA ≈ 1533 Ω. Az 1,67 kΩ a VOL elhanyagolásával (5 V / 3 mA) adódna." },
      { q:"Mekkora a megengedett legnagyobb buszkapacitás Fast-módban (400 kbit/s)?", options: ["400 pF","100 pF","200 pF","550 pF"], answer: 0, explain: "Sm és Fm: 400 pF; Fm+: 550 pF; Hs 3,4 Mbit/s-on: 100 pF." },
      { q:"„A” master a 0x52, „B” a 0x50 címet küldi egyszerre (mindkettő ír). Mi történik?", options: ["„A” nyer, mert nagyobb a címe, így a busz az övé marad", "Mindkét üzenet megsérül, ezért mindkét master újraküld", "„B” nyer: az A1 bitnél „A” 1-et küld, 0-t lát, ezért visszalép", "A slave dönti el, hogy melyik master kérésére válaszol"], answer: 2, explain: "0x52 = 1010010, 0x50 = 1010000. Az első eltérés az A1 bit: „A” 1-et (elengedés), „B” 0-t küld, a busz 0 → „A” veszít. „B” üzenete sértetlen." },
      { q:"Mit jelent, hogy az I²C-arbitráció nem roncsoló?", options: ["Az arbitráció nem rongálja a kimeneti tranzisztorokat","A győztes üzenete sértetlen, nem kell újraküldeni","Egyik master sem veszít adatot, mert mindkettő üzenete átmegy","Az arbitráció csak a STOP után történik"], answer: 1, explain: "A buszon mindig a győztes bitje jelenik meg, így ő észre sem veszi a versenyt. A vesztes később újrapróbálja." },
      { q:"Mi az órajelnyújtás?", options: ["A master lecsökkenti az SCL-frekvenciát a lassú slave miatt", "A slave a 9. órajelnél lent tartja az SDA-t a nyugtázásig", "A master a STOP feltétel kiadását késlelteti, amíg a slave kész", "A slave lent tartja az SCL-t, a master vár, amíg fel nem fut"], answer: 3, explain: "A wired-AND SCL miatt a slave lent tarthatja a vonalat; a master az elengedés után visszaolvassa, és csak a tényleges felfutás után számolja a magas időt." },
      { q:"Melyik a helyes sorrend egy regiszter kiolvasásához (1 bájt)?", options: ["S · cím+W · A · reg · A · Sr · cím+R · A · adat · N · P","S · cím+R · A · reg · A · adat · N · P","S · cím+W · A · reg · A · adat · A · P","S · cím+R · A · reg · Sr · cím+W · A · adat · N · P"], answer: 0, explain: "Előbb írással beállítjuk a regisztermutatót, majd REPEATED START után olvasási irányban kiolvassuk; az utolsó bájtot a master NACK-eli." },
      { q:"Olvasáskor hogyan jelzi a master, hogy nem kér több bájtot?", options: ["STOP-ot ad az utolsó bájt közepén","Az utolsó bájtra ACK-ot ad, majd Sr-t","Az utolsó bájtra NACK-et ad, majd STOP-ot","Lent tartja SCL-t"], answer: 2, explain: "A master-vevő NACK-kel jelzi a végét; erre a slave-adó elengedi SDA-t, így a master STOP-ot vagy Sr-t generálhat." },
      { q:"Mekkora a Fast-mode Plus legnagyobb bitsebessége és buszkapacitása?", options: ["400 kbit/s, 400 pF","1 Mbit/s, 550 pF","3,4 Mbit/s, 100 pF","1 Mbit/s, 400 pF"], answer: 1, explain: "Fm+: 1 Mbit/s, max. 550 pF, tr ≤ 120 ns, IOL = 20 mA (0,4 V-on)." },
      { q:"Két master órajele szinkronizálódik az SCL-en. Mekkora lesz a közös SCL alacsony szakasza?", options: ["A legrövidebb alacsony idő","Az alacsony idők átlaga","Mindig a gyorsabb masteré","A leghosszabb alacsony idő"], answer: 3, explain: "SCL csak akkor fut fel, amikor az utolsó master is elengedte (wired-AND), így az alacsony szakasz a leghosszabb, a magas a legrövidebb." },
      { q:"Melyik előtag jelzi a 10 bites címzést az első bájtban?", options: ["1111 0","0000 1","1111 1","1010 0"], answer: 0, explain: "Az első bájt 11110 A9 A8 R/W. A 0000 1XX a Hs-mód master-kódja, az 1111 1XX + R/W = 1 a Device ID." },
      { q:"Mekkora a megengedett felfutási idő Fast-módban?", options: ["1000 ns","120 ns","300 ns","50 ns"], answer: 2, explain: "Sm: 1000 ns, Fm: 300 ns, Fm+: 120 ns; a mérés 0,3·VDD és 0,7·VDD között történik. Az 50 ns a tüskeszűrés (tSP)." }
    ],

    sources: [
      "NXP UM10204: I²C-bus specification and user manual, Rev. 7.0 (2021. október 1.) – 3.1 (protokoll, START/STOP, ACK, szinkronizáció, arbitráció, órajelnyújtás, címzés, bus clear), 5. (Fm, Fm+, Hs, UFm), 6. (elektromos jellemzők, 9–10. táblázat), 7. (felhúzó méretezése)",
      "Texas Instruments SLVA689: I2C Bus Pull-Up Resistor Calculation (2015)",
      "Texas Instruments SLVA704: Understanding the I2C Bus (2015)",
      "System Management Bus (SMBus) Specification 3.x – tTIMEOUT (csak az SMBus-összevetéshez)",
      "Gyártói adatlapok a példacímekhez: Microchip 24LCxx EEPROM, Maxim DS1307, TDK InvenSense MPU-6050, Bosch BME280, TI TMP102, Solomon Systech SSD1306, TI TCA9548A"
    ]
  };
})();

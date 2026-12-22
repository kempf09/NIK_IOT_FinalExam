/* Topic 10 – CAN busz. Module contract: docs/topic-module-spec.md.
   Sources: Bosch CAN Specification 2.0 (1991), ISO 11898-1, ISO 11898-2, TI SLOA101, CiA. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";
  var uid = 0;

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
  function num(v, d) { return v.toFixed(d === undefined ? 2 : d).replace(".", ","); }
  function toBits(v, n) { var out = []; for (var i = n - 1; i >= 0; i--) out.push(Math.floor(v / Math.pow(2, i)) % 2); return out; }
  function hex(v, w) { var s = v.toString(16).toUpperCase(); while (s.length < w) s = "0" + s; return "0x" + s; }

  var CSS =
    ".t10w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t10w *{box-sizing:border-box}" +
    ".t10w .t10-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t10w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation}" +
    ".t10w button.t10-pri{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t10w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t10w button:disabled{opacity:.45;cursor:not-allowed}" +
    ".t10w input[type=text],.t10w select{min-height:44px;padding:6px 8px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:8px;font:inherit;max-width:100%}" +
    ".t10w label{display:inline-flex;align-items:center;gap:6px;min-height:44px;flex-wrap:wrap}" +
    ".t10w input[type=range]{width:100%;min-height:44px;accent-color:var(--accent)}" +
    ".t10w input[type=checkbox]{width:22px;height:22px;accent-color:var(--accent)}" +
    ".t10w svg{display:block;width:100%;max-width:640px;height:auto}" +
    ".t10w .t10-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}" +
    ".t10w .t10-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t10w .t10-box{border:1px solid var(--border);border-radius:10px;padding:8px 10px;background:var(--surface);margin:8px 0;min-width:0}" +
    ".t10w .t10-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}" +
    ".t10w .t10-chip{border:1px solid var(--border);border-left-width:6px;border-radius:8px;padding:4px 8px;background:var(--surface);max-width:100%;min-width:0}" +
    ".t10w .t10-chip.t10-cur{outline:2px solid var(--accent)}" +
    ".t10w .t10-chip b{font-size:13px}" +
    ".t10w .t10-chip .t10-bits{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;overflow-wrap:anywhere}" +
    ".t10w .t10-sb{background:var(--warn);color:var(--surface);border-radius:3px;padding:0 1px}" +
    ".t10w .t10-cells{display:flex;flex-wrap:wrap;gap:3px;margin:4px 0 10px}" +
    ".t10w .t10-cell{width:26px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--border);border-radius:5px;background:var(--surface);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px}" +
    ".t10w .t10-cell.t10-dim{opacity:.35}" +
    ".t10w .t10-cell.t10-stuff{background:var(--warn);color:var(--surface);border-color:var(--warn)}" +
    ".t10w .t10-cell.t10-rm{text-decoration:line-through;opacity:.55;border-style:dashed}" +
    ".t10w .t10-cell.t10-err{background:var(--bad);color:var(--surface);border-color:var(--bad)}" +
    ".t10w .t10-cell.t10-now{outline:2px solid var(--accent)}" +
    ".t10w .t10-good{color:var(--good);font-weight:700}" +
    ".t10w .t10-bad{color:var(--bad);font-weight:700}" +
    ".t10w .t10-warn{color:var(--warn);font-weight:700}" +
    ".t10w .t10-big{font-size:20px;font-weight:700}" +
    ".t10w .t10-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}";

  function root(el, ctx) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t10w" });
    el.appendChild(r);
    return r;
  }
  function btn(label, onclick, cls) {
    return h("button", { type: "button", class: cls || null, onclick: onclick, text: label });
  }
  function row(kids) { return h("div", { class: "t10-row" }, kids); }

  // Generic Play/Pause/Step/Reset controller driven by requestAnimationFrame.
  // opts: step() -> false when nothing more to do; reset(); done() -> bool; interval (ms); ctx
  function Player(opts) {
    var playing = false, raf = 0, last = 0, acc = 0;
    var bPlay = btn("Lejátszás", function () { touch(opts.ctx); if (playing) pause(); else play(); }, "t10-pri");
    var bStep = btn("Lépés", function () { touch(opts.ctx); pause(); opts.step(); upd(); });
    var bReset = btn("Újra", function () { touch(opts.ctx); pause(); opts.reset(); upd(); });
    function frame(t) {
      if (!playing) return;
      if (!last) last = t;
      acc += t - last; last = t;
      if (acc >= opts.interval) {
        acc = 0;
        if (opts.step() === false || (opts.done && opts.done())) { pause(); return; }
        upd();
      }
      raf = requestAnimationFrame(frame);
    }
    function play() {
      if (opts.done && opts.done()) opts.reset();
      playing = true; last = 0; acc = opts.interval;
      raf = requestAnimationFrame(frame);
      upd();
    }
    function pause() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; upd(); }
    function upd() {
      bPlay.textContent = playing ? "Szünet" : "Lejátszás";
      bPlay.setAttribute("aria-pressed", playing ? "true" : "false");
      bStep.disabled = !!(opts.done && opts.done());
    }
    upd();
    return { el: row([bPlay, bStep, bReset]), stop: pause, update: upd, play: play, isPlaying: function () { return playing; } };
  }

  // ---------------------------------------------------------------- CAN math
  // CRC-15 exactly as in Bosch CAN 2.0 (generator 0x4599), over destuffed bits SOF..data.
  function crc15(bits) {
    var crc = 0;
    for (var i = 0; i < bits.length; i++) {
      var nxt = (bits[i] ? 1 : 0) ^ ((crc >> 14) & 1);
      crc = (crc << 1) & 0x7fff;
      if (nxt) crc ^= 0x4599;
    }
    return crc;
  }
  // Bit stuffing: after 5 equal bits insert the complement; the stuff bit starts a new run.
  function stuffBits(bits) {
    var out = [], run = 0, prev = -1;
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i];
      out.push({ b: b, stuff: false, src: i });
      if (b === prev) run++; else { run = 1; prev = b; }
      if (run === 5) {
        var s = 1 - b;
        out.push({ b: s, stuff: true, src: i });
        prev = s; run = 1;
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- widget: differential scope
  function scopeWidget(el, ctx) {
    var R = root(el, ctx);
    var bits = "0110100111".split("").map(Number);
    var amp = 0, mode = "cm";
    var cursor = ctx.reducedMotion ? bits.length - 1 : -1;

    var inp = h("input", { type: "text", value: bits.join(""), "aria-label": "Bitminta (0 = domináns, 1 = recesszív)", class: "t10-mono", size: "14", maxlength: "16", inputmode: "numeric" });
    inp.addEventListener("input", function () {
      var v = inp.value.replace(/[^01]/g, "").slice(0, 16);
      if (v.length >= 2) { bits = v.split("").map(Number); cursor = Math.min(cursor, bits.length - 1); draw(); touch(ctx); }
    });
    var ampIn = h("input", { type: "range", min: "0", max: "30", value: "0", "aria-label": "Zaj amplitúdója" });
    var ampLbl = h("span", { class: "t10-mono", text: "0,0 V" });
    ampIn.addEventListener("input", function () { amp = Number(ampIn.value) / 10; ampLbl.textContent = num(amp, 1) + " V"; draw(); touch(ctx); });
    var bCm = btn("Közös módusú zaj (mindkét éren)", function () { mode = "cm"; draw(); touch(ctx); });
    var bDm = btn("Zaj csak a CAN_H éren", function () { mode = "dm"; draw(); touch(ctx); });

    var svg = sv("svg", { viewBox: "0 0 360 300", role: "img", "aria-label": "CAN_H, CAN_L és differenciális feszültség jelalakja" });
    var readout = h("div", { class: "t10-box", "aria-live": "polite" });
    var player = Player({
      ctx: ctx, interval: 650,
      step: function () { if (cursor >= bits.length - 1) return false; cursor++; draw(); return true; },
      reset: function () { cursor = -1; draw(); },
      done: function () { return cursor >= bits.length - 1; }
    });

    R.appendChild(row([h("label", null, ["Bitminta (0/1):", inp])]));
    R.appendChild(h("label", { style: "display:flex;width:100%" }, ["Zaj amplitúdója:", ampLbl]));
    R.appendChild(ampIn);
    R.appendChild(row([bCm, bDm]));
    R.appendChild(svg);
    R.appendChild(player.el);
    R.appendChild(readout);
    R.appendChild(h("p", { class: "t10-note", text: "Névleges értékek (nagysebességű CAN, 5 V-os transceiver, 60 Ω terhelés). Vevőküszöb: U_diff ≥ 0,9 V → domináns, U_diff ≤ 0,5 V → recesszív; a kettő között a vevő kimenete nincs specifikálva. A zaj szinuszok összege, csak szemléltetés." }));

    function noise(t) {
      return amp * (0.55 * Math.sin(2 * Math.PI * 0.83 * t + 0.7) + 0.30 * Math.sin(2 * Math.PI * 2.9 * t + 2.1) + 0.15 * Math.sin(2 * Math.PI * 7.3 * t + 0.4));
    }
    function levels(t) {
      // t in bit units; short linear edge (8 % of a bit) for realism
      var i = Math.min(bits.length - 1, Math.floor(t));
      var frac = t - i;
      var cur = bits[i] === 0 ? 1 : 0; // 1 = dominant
      var prev = i > 0 ? (bits[i - 1] === 0 ? 1 : 0) : 0;
      var d = frac < 0.08 ? prev + (cur - prev) * (frac / 0.08) : cur;
      var hV = 2.5 + d, lV = 2.5 - d, n = noise(t);
      if (mode === "cm") { hV += n; lV += n; } else { hV += n; }
      return { h: hV, l: lV, d: hV - lV };
    }
    function decode(i) {
      var v = levels(i + 0.75).d;
      return v >= 0.9 ? 0 : (v <= 0.5 ? 1 : -1);
    }
    var X0 = 50, X1 = 354;
    function yv(v) { return 150 - (v + 1) / 7 * 126; }
    function yd(v) { return 262 - (v + 1) / 4 * 80; }

    function draw() {
      bCm.setAttribute("aria-pressed", mode === "cm" ? "true" : "false");
      bDm.setAttribute("aria-pressed", mode === "dm" ? "true" : "false");
      clear(svg);
      var n = bits.length, bw = (X1 - X0) / n;
      // grids
      [[3.5, "3,5 V"], [2.5, "2,5 V"], [1.5, "1,5 V"]].forEach(function (g) {
        svg.appendChild(sv("line", { x1: X0, x2: X1, y1: yv(g[0]), y2: yv(g[0]), style: "stroke:var(--border);stroke-dasharray:3 3" }));
        svg.appendChild(sv("text", { x: X0 - 4, y: yv(g[0]) + 4, "text-anchor": "end", style: "fill:var(--muted);font-size:12px", text: g[1] }));
      });
      [[0.9, "0,9 V"], [0.5, "0,5 V"], [2, "2 V"], [0, "0 V"]].forEach(function (g) {
        svg.appendChild(sv("line", { x1: X0, x2: X1, y1: yd(g[0]), y2: yd(g[0]), style: "stroke:var(--border);stroke-dasharray:" + (g[0] === 0.9 || g[0] === 0.5 ? "6 2" : "3 3") }));
        if (g[0] === 0.5) svg.appendChild(sv("text", { x: X1 - 2, y: yd(g[0]) - 3, "text-anchor": "end", style: "fill:var(--muted);font-size:11px", text: g[1] }));
        else svg.appendChild(sv("text", { x: X0 - 4, y: yd(g[0]) + 4, "text-anchor": "end", style: "fill:var(--muted);font-size:11px", text: g[1] }));
      });
      svg.appendChild(sv("text", { x: 0, y: 34, style: "fill:var(--sig1);font-size:12px;font-weight:700", text: "CAN_H" }));
      svg.appendChild(sv("text", { x: 0, y: 48, style: "fill:var(--sig2);font-size:12px;font-weight:700", text: "CAN_L" }));
      svg.appendChild(sv("text", { x: 0, y: 184, style: "fill:var(--sig3);font-size:12px;font-weight:700", text: "U_diff" }));
      // bit cells / labels
      for (var i = 0; i < n; i++) {
        var x = X0 + i * bw;
        if (i === cursor) svg.appendChild(sv("rect", { x: x, y: 18, width: bw, height: 250, style: "fill:var(--accent);fill-opacity:.12" }));
        svg.appendChild(sv("line", { x1: x, x2: x, y1: 18, y2: 268, style: "stroke:var(--border);stroke-width:.6" }));
        svg.appendChild(sv("text", { x: x + bw / 2, y: 13, "text-anchor": "middle", style: "fill:var(--text);font-size:12px;font-weight:700", text: bits[i] === 0 ? "D" : "R" }));
        svg.appendChild(sv("text", { x: x + bw / 2, y: 282, "text-anchor": "middle", style: "fill:var(--muted);font-size:12px", text: String(bits[i]) }));
        var r = decode(i);
        var ok = r === bits[i];
        svg.appendChild(sv("text", { x: x + bw / 2, y: 297, "text-anchor": "middle", style: "font-size:12px;font-weight:700;fill:" + (ok ? "var(--good)" : "var(--bad)"), text: r === -1 ? "?" : String(r) }));
        var sp = levels(i + 0.75).d;
        svg.appendChild(sv("circle", { cx: x + 0.75 * bw, cy: yd(Math.max(-1, Math.min(3, sp))), r: 2.6, style: "fill:" + (ok ? "var(--good)" : "var(--bad)") }));
      }
      svg.appendChild(sv("text", { x: X0 - 4, y: 282, "text-anchor": "end", style: "fill:var(--muted);font-size:11px", text: "adott" }));
      svg.appendChild(sv("text", { x: X0 - 4, y: 297, "text-anchor": "end", style: "fill:var(--muted);font-size:11px", text: "vett" }));
      // traces
      var steps = n * 30, ph = "", pl = "", pd = "";
      for (var k = 0; k <= steps; k++) {
        var t = Math.min(n - 1e-6, k / 30), L = levels(t), xx = (X0 + t * bw).toFixed(1);
        ph += (k ? "L" : "M") + xx + "," + yv(L.h).toFixed(1);
        pl += (k ? "L" : "M") + xx + "," + yv(L.l).toFixed(1);
        pd += (k ? "L" : "M") + xx + "," + yd(Math.max(-1, Math.min(3, L.d))).toFixed(1);
      }
      svg.appendChild(sv("path", { d: ph, style: "fill:none;stroke:var(--sig1);stroke-width:2" }));
      svg.appendChild(sv("path", { d: pl, style: "fill:none;stroke:var(--sig2);stroke-width:2" }));
      svg.appendChild(sv("path", { d: pd, style: "fill:none;stroke:var(--sig3);stroke-width:2" }));

      // readout
      clear(readout);
      var errs = 0;
      for (var j = 0; j < n; j++) if (decode(j) !== bits[j]) errs++;
      if (cursor >= 0) {
        var Lc = levels(cursor + 0.75), dom = bits[cursor] === 0;
        readout.appendChild(h("div", null, [h("strong", { text: (cursor + 1) + ". bit: " + (dom ? "domináns (logikai 0)" : "recesszív (logikai 1)") })]));
        readout.appendChild(h("div", { class: "t10-mono", text: "mintavételkor: CAN_H = " + num(Lc.h) + " V, CAN_L = " + num(Lc.l) + " V, U_diff = " + num(Lc.d) + " V" }));
        readout.appendChild(h("div", { class: "t10-note", text: dom ? "Névlegesen 3,5 V / 1,5 V, U_diff ≈ 2 V: az adó aktívan meghajtja a vonalakat." : "Névlegesen mindkét vonal ≈ 2,5 V, U_diff ≈ 0 V: senki sem hajt, a lezárás és az előfeszítés tartja a szintet." }));
      } else {
        readout.appendChild(h("div", { text: "Nyomd meg a Lépés vagy Lejátszás gombot a bitenkénti leolvasáshoz." }));
      }
      readout.appendChild(h("div", { class: errs ? "t10-bad" : "t10-good", text: errs ? ("Hibásan vett bitek: " + errs + " – a zaj csak az egyik éren jelent meg, ezért a különbséget is elrontja.") : (amp > 0 && mode === "cm" ? "Minden bit helyes: a közös módusú zaj mindkét vonalon azonos, a különbségből kiesik." : "Minden bit helyes.") }));
      player.update();
    }
    draw();
    return function () { player.stop(); };
  }

  // ---------------------------------------------------------------- widget: topology + termination
  function topologyWidget(el, ctx) {
    var R = root(el, ctx);
    var st = { L: true, Rt: true, M: false };
    var svg = sv("svg", { viewBox: "0 0 340 215", role: "img", "aria-label": "Lineáris CAN busz lezáró-ellenállásokkal és ellenállásméréssel" });
    var wave = sv("svg", { viewBox: "0 0 340 120", role: "img", "aria-label": "Egy domináns impulzus differenciális feszültsége a lezárás függvényében (kvalitatív)" });
    var bL = btn("", function () { st.L = !st.L; draw(); touch(ctx); });
    var bR = btn("", function () { st.Rt = !st.Rt; draw(); touch(ctx); });
    var bM = btn("", function () { st.M = !st.M; draw(); touch(ctx); });
    var msg = h("div", { class: "t10-box", "aria-live": "polite" });
    R.appendChild(svg);
    R.appendChild(row([bL, bR, bM]));
    R.appendChild(msg);
    R.appendChild(wave);
    R.appendChild(h("p", { class: "t10-note", text: "Az alsó jelalak kvalitatív szemléltetés (nem mért adat): lezáratlan vezetéken a jel visszaverődik (túllövés, lengés), és a domináns→recesszív átmenet is lassú, mert nincs, ami kisütné a buszt." }));

    function eq() {
      var n = (st.L ? 1 : 0) + (st.Rt ? 1 : 0) + (st.M ? 1 : 0);
      return n ? 120 / n : Infinity;
    }
    function term(x, on, label) {
      var g = sv("g", { style: "opacity:" + (on ? 1 : 0.25) });
      var anchor = x < 40 ? "start" : (x > 300 ? "end" : "middle"), tx = x < 40 ? 4 : (x > 300 ? 336 : x);
      g.appendChild(sv("line", { x1: x, x2: x, y1: 70, y2: 95, style: "stroke:var(--text);stroke-width:1.5" }));
      g.appendChild(sv("rect", { x: x - 7, y: 72, width: 14, height: 21, rx: 2, style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }));
      g.appendChild(sv("text", { x: tx, y: 113, "text-anchor": anchor, style: "fill:var(--text);font-size:12px;font-weight:700", text: label }));
      if (!on) g.appendChild(sv("text", { x: tx, y: 127, "text-anchor": anchor, style: "fill:var(--bad);font-size:11px", text: "nincs" }));
      return g;
    }
    function draw() {
      bL.textContent = "Bal 120 Ω: " + (st.L ? "BE" : "KI");
      bR.textContent = "Jobb 120 Ω: " + (st.Rt ? "BE" : "KI");
      bM.textContent = "Hibás 3. lezárás középen: " + (st.M ? "BE" : "KI");
      bL.setAttribute("aria-pressed", st.L ? "true" : "false");
      bR.setAttribute("aria-pressed", st.Rt ? "true" : "false");
      bM.setAttribute("aria-pressed", st.M ? "true" : "false");
      clear(svg);
      svg.appendChild(sv("line", { x1: 14, x2: 326, y1: 70, y2: 70, style: "stroke:var(--sig1);stroke-width:3" }));
      svg.appendChild(sv("line", { x1: 14, x2: 326, y1: 95, y2: 95, style: "stroke:var(--sig2);stroke-width:3" }));
      svg.appendChild(sv("text", { x: 26, y: 63, style: "fill:var(--sig1);font-size:12px;font-weight:700", text: "CAN_H" }));
      svg.appendChild(sv("text", { x: 72, y: 113, style: "fill:var(--sig2);font-size:12px;font-weight:700", text: "CAN_L" }));
      [70, 130, 210, 270].forEach(function (x, i) {
        svg.appendChild(sv("line", { x1: x - 4, x2: x - 4, y1: 70, y2: 150, style: "stroke:var(--sig1);stroke-width:2" }));
        svg.appendChild(sv("line", { x1: x + 4, x2: x + 4, y1: 95, y2: 150, style: "stroke:var(--sig2);stroke-width:2" }));
        svg.appendChild(sv("rect", { x: x - 25, y: 150, width: 50, height: 30, rx: 6, style: "fill:var(--surface);stroke:var(--border);stroke-width:1.5" }));
        svg.appendChild(sv("text", { x: x, y: 170, "text-anchor": "middle", style: "fill:var(--text);font-size:12px", text: "ECU " + (i + 1) }));
      });
      svg.appendChild(sv("text", { x: 4, y: 142, style: "fill:var(--muted);font-size:11px", text: "leágazás" }));
      svg.appendChild(term(14, st.L, "120 Ω"));
      svg.appendChild(term(326, st.Rt, "120 Ω"));
      if (st.M) svg.appendChild(term(170, true, "120 Ω!"));
      var r = eq(), ok = st.L && st.Rt && !st.M;
      svg.appendChild(sv("line", { x1: 212, x2: 212, y1: 40, y2: 70, style: "stroke:var(--text);stroke-dasharray:3 2" }));
      svg.appendChild(sv("line", { x1: 290, x2: 290, y1: 40, y2: 95, style: "stroke:var(--text);stroke-dasharray:3 2" }));
      svg.appendChild(sv("circle", { cx: 212, cy: 70, r: 3, style: "fill:var(--text)" }));
      svg.appendChild(sv("circle", { cx: 290, cy: 95, r: 3, style: "fill:var(--text)" }));
      svg.appendChild(sv("rect", { x: 196, y: 4, width: 110, height: 36, rx: 6, style: "fill:var(--surface);stroke:" + (ok ? "var(--good)" : "var(--bad)") + ";stroke-width:2" }));
      svg.appendChild(sv("text", { x: 251, y: 28, "text-anchor": "middle", style: "font-size:17px;font-weight:700;fill:" + (ok ? "var(--good)" : "var(--bad)"), text: r === Infinity ? "nagyon nagy" : (Math.round(r) + " Ω") }));
      svg.appendChild(sv("text", { x: 190, y: 26, "text-anchor": "end", style: "fill:var(--muted);font-size:11px", text: "ohmmérő" }));
      svg.appendChild(sv("text", { x: 170, y: 204, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "lineáris busz, csavart érpár, Z₀ ≈ 120 Ω" }));

      clear(msg);
      var txt;
      if (ok) txt = "60 Ω: helyes – a busz mindkét végén egy-egy 120 Ω-os lezárás, köztes lezárás nincs (120·120/(120+120) = 60 Ω).";
      else if (r === 60) txt = "60 Ω, mégis HIBÁS: egy véglezárás és egy busz közepi lezárás is 60 Ω-ot ad, de a busz lezáratlan végén a jel visszaverődik (reflexió), és a középső ellenállás impedancia-ugrást okoz. Helyes csak az, ha mindkét VÉGEN van 120 Ω, és középen nincs.";
      else if (r === 120) txt = "120 Ω: csak egy lezárás van – hiányzik az egyik, vagy a busz megszakadt valahol.";
      else if (r === 40) txt = "40 Ω: eggyel több lezárás (pl. egy köztes csomópontban is be van kapcsolva) – a meghajtók túl nagy terhelést látnak, a domináns U_diff csökken, és a busz közepén is impedancia-ugrás keletkezik.";
      else if (r === Infinity) txt = "Nincs lezárás: csak a transceiverek nagy (kΩ nagyságrendű) bemeneti ellenállása mérhető – erős reflexiók, bizonytalan recesszív szint.";
      else txt = Math.round(r) + " Ω: nem névleges lezárás.";
      msg.appendChild(h("div", { class: ok ? "t10-good" : "t10-bad", text: txt }));
      msg.appendChild(h("div", { class: "t10-note", text: "Mérés: ohmmérővel CAN_H és CAN_L között, kikapcsolt (feszültségmentes) buszon." }));

      // qualitative edge waveform
      clear(wave);
      var ring = (st.L && st.Rt) ? (st.M ? 0.18 : 0) : ((st.L || st.Rt) ? 0.35 : 0.6);
      var amp = r === Infinity ? 2.6 : 3 * r / (r + 30);
      var tauFall = r === Infinity ? 0.5 : 0.012 * r / 60;
      var y0 = 100, sc = 26, p = "";
      for (var k = 0; k <= 400; k++) {
        var t = k / 400, v;
        if (t < 0.15) v = 0;
        else if (t < 0.55) { var a = t - 0.15; v = amp * (1 - Math.exp(-a / 0.008)) + ring * amp * Math.exp(-a / 0.08) * Math.sin(2 * Math.PI * a / 0.05); }
        else { var b = t - 0.55; v = amp * Math.exp(-b / tauFall) - ring * amp * Math.exp(-b / 0.08) * Math.sin(2 * Math.PI * b / 0.05); }
        p += (k ? "L" : "M") + (10 + t * 320).toFixed(1) + "," + (y0 - v * sc).toFixed(1);
      }
      wave.appendChild(sv("line", { x1: 10, x2: 330, y1: y0, y2: y0, style: "stroke:var(--border)" }));
      wave.appendChild(sv("path", { d: p, style: "fill:none;stroke:var(--sig3);stroke-width:2" }));
      wave.appendChild(sv("text", { x: 10, y: 13, style: "fill:var(--muted);font-size:12px", text: "U_diff egy domináns bit körül (kvalitatív)" }));
      wave.appendChild(sv("text", { x: 34, y: 115, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "recesszív" }));
      wave.appendChild(sv("text", { x: 120, y: 115, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "domináns" }));
      wave.appendChild(sv("text", { x: 290, y: 115, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "recesszív" }));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget: bit rate vs length
  function speedWidget(el, ctx) {
    var R = root(el, ctx);
    var RATES = [1000, 800, 500, 250, 125, 50, 20, 10];
    var RULE = { 1000: 40, 800: 50, 500: 100, 250: 250, 125: 500, 50: 1000, 20: 2500, 10: 5000 };
    var rate = 1000, L = 20;
    var NODE = 150, NSPM = 5, NTQ = 16, SEGS = [["Sync", 1, "--muted"], ["Prop_Seg", 9, "--sig1"], ["Phase_Seg1", 3, "--sig4"], ["Phase_Seg2", 3, "--sig2"]];
    var sel = h("select", { "aria-label": "Bitsebesség" }, RATES.map(function (r) { return h("option", { value: String(r), text: (r >= 1000 ? (r / 1000) + " Mbit/s" : r + " kbit/s") }); }));
    sel.addEventListener("change", function () { rate = Number(sel.value); draw(); touch(ctx); });
    var MAXL = 10000;
    function toSlider(len) { return Math.round(1000 * Math.log10(len) / Math.log10(MAXL)); }
    function fromSlider(v) { return Math.max(1, Math.round(Math.pow(10, v / 1000 * Math.log10(MAXL)))); }
    var len = h("input", { type: "range", min: "0", max: "1000", value: String(toSlider(L)), "aria-label": "Buszhossz (logaritmikus skála)" });
    var lenLbl = h("span", { class: "t10-mono" });
    len.addEventListener("input", function () { L = fromSlider(Number(len.value)); draw(); touch(ctx); });
    var svg = sv("svg", { viewBox: "0 0 360 156", role: "img", "aria-label": "Bitidő és oda-vissza terjedési idő összehasonlítása" });
    var out = h("div", { class: "t10-box", "aria-live": "polite" });
    R.appendChild(row([h("label", null, ["Bitsebesség:", sel])]));
    R.appendChild(h("label", { style: "display:flex;width:100%" }, ["Buszhossz:", lenLbl]));
    R.appendChild(len);
    R.appendChild(svg);
    R.appendChild(out);
    R.appendChild(h("p", { class: "t10-note", text: "Egyszerűsített modell. Feltevések: terjedés a kábelben ≈ 5 ns/m; egy csomópont egyirányú késleltetése (transceiver + controller) példaként 150 ns, így a hurokban 2 × 150 ns = 300 ns (a valós érték típusfüggő). Példa bitidőzítés: 16 tq = Sync 1 + Prop 9 + Phase1 3 + Phase2 3, mintavétel a bitidő 13/16 ≈ 81%-ánál. Feltétel: t_kör = 2·(5 ns/m · L + 150 ns) ≤ t_Prop_Seg = 9/16 · t_bit. A valós határt a bitidőzítés beállítása, a transceiver típusa, a kábel és a leágazások is befolyásolják." }));

    function draw() {
      lenLbl.textContent = L + " m";
      var tbit = 1e6 / rate; // ns
      var tq = tbit / NTQ, tp = L * NSPM, rt = 2 * (tp + NODE), tProp = 9 * tq, samp = 13 * tq;
      var maxL = Math.floor((tProp / 2 - NODE) / NSPM);
      var ok = rt <= tProp;
      clear(svg);
      var X0 = 8, W = 344;
      var scale = W / Math.max(tbit, tq + rt);
      function bx(t) { return X0 + t * scale; }
      svg.appendChild(sv("text", { x: X0, y: 14, style: "fill:var(--text);font-size:13px;font-weight:700", text: "Egy bit: " + (tbit >= 1000 ? num(tbit / 1000, tbit % 1000 ? 2 : 0) + " µs" : Math.round(tbit) + " ns") }));
      // example bit timing 16 tq: sync 1, prop 9, ph1 3, ph2 3 (sample point 13/16 = 81.25 %)
      var acc = 0;
      SEGS.forEach(function (s) {
        var x = bx(acc * tq), w = s[1] * tq * scale;
        svg.appendChild(sv("rect", { x: x, y: 22, width: w, height: 26, style: "fill:var(" + s[2] + ");fill-opacity:.25;stroke:var(" + s[2] + ")" }));
        if (w > 44) svg.appendChild(sv("text", { x: x + w / 2, y: 39, "text-anchor": "middle", style: "fill:var(--text);font-size:11px", text: s[0] }));
        acc += s[1];
      });
      var sx = bx(samp), px = bx(tq + tProp);
      svg.appendChild(sv("line", { x1: sx, x2: sx, y1: 18, y2: 52, style: "stroke:var(--muted);stroke-width:1.5;stroke-dasharray:2 2" }));
      svg.appendChild(sv("line", { x1: px, x2: px, y1: 18, y2: 50, style: "stroke:var(--accent);stroke-width:2;stroke-dasharray:4 3" }));
      svg.appendChild(sv("line", { x1: px, x2: px, y1: 66, y2: 112, style: "stroke:var(--accent);stroke-width:2;stroke-dasharray:4 3" }));
      svg.appendChild(sv("text", { x: Math.max(80, Math.min(px, 280)), y: 124, "text-anchor": "middle", style: "fill:var(--accent);font-size:12px;font-weight:700", text: "Prop_Seg vége (a mintavétel később: 81%)" }));
      // round trip stacked bar
      var parts = [["csom.", NODE, "--sig2"], ["kábel →", tp, "--sig1"], ["kábel ←", tp, "--sig1"], ["csom.", NODE, "--sig2"]], t0 = tq;
      parts.forEach(function (p) {
        var x = bx(t0), w = p[1] * scale;
        svg.appendChild(sv("rect", { x: x, y: 66, width: Math.max(0.5, w), height: 26, style: "fill:var(" + p[2] + ");fill-opacity:.55;stroke:var(--surface)" }));
        if (w > 40) svg.appendChild(sv("text", { x: x + w / 2, y: 83, "text-anchor": "middle", style: "fill:var(--text);font-size:11px", text: p[0] }));
        t0 += p[1];
      });
      svg.appendChild(sv("text", { x: X0, y: 62, style: "fill:var(--text);font-size:12px", text: "oda-vissza késleltetés (csom. = csomópont): " + Math.round(rt) + " ns" }));
      svg.appendChild(sv("rect", { x: bx(tq), y: 96, width: bx(tq + rt) - bx(tq), height: 6, style: "fill:" + (ok ? "var(--good)" : "var(--bad)") }));
      svg.appendChild(sv("text", { x: X0, y: 150, style: "fill:var(--muted);font-size:11px", text: "Példa: 16 tq = Sync 1 + Prop 9 + Phase1 3 + Phase2 3" }));

      clear(out);
      out.appendChild(h("div", { class: ok ? "t10-good" : "t10-bad", text: ok ? "Belefér: a hurokkésleltetés ≤ t_Prop_Seg – a legtávolabbi csomópont domináns bitje a Prop_Seg végéig visszaér, az arbitráció és az ACK működik." : "Nem fér bele: a hurokkésleltetés hosszabb a Prop_Seg-nél – a visszaérkező bit túl későn érkezne, az arbitráció/ACK hibás lenne." }));
      out.appendChild(h("div", { text: "Ebben a modellben a max. hossz " + (rate >= 1000 ? "1 Mbit/s" : rate + " kbit/s") + "-nál: ≈ " + maxL + " m (t_Prop_Seg = " + Math.round(tProp) + " ns). Gyakorlati ökölszabály (tájékoztató, nem a modell eredménye): ≈ " + RULE[rate] + " m." }));
      if (rate >= 500) out.appendChild(h("div", { class: "t10-note", text: "Nagy sebességnél ez a modell óvatos: kisebb csomópont-késleltetéssel vagy a bitidő nagyobb részét kitevő Prop_Seg-gel az ökölszabály szerinti hossz is elérhető." }));
      if (rate <= 50) out.appendChild(h("div", { class: "t10-note", text: "Kis sebességnél a gyakorlati határt már a kábel ellenállása és csillapítása is szűkíti, ezért az ökölszabály kisebb a modellnél." }));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget: frame builder
  var GROUPCOL = { sof: "--muted", arb: "--sig1", ctl: "--sig2", data: "--sig3", crc: "--sig4", ack: "--good", eof: "--muted", ifs: "--muted" };
  var GROUPNAME = { sof: "keretkezdet", arb: "arbitrációs mező", ctl: "vezérlőmező", data: "adatmező", crc: "CRC mező", ack: "ACK mező", eof: "keretvég", ifs: "keretköz" };
  var FDESC = {
    sof: "SOF (Start of Frame): 1 domináns bit. A recesszív→domináns él szinkronizálja (hard sync) az összes csomópontot.",
    id: "Azonosító (identifier), 11 bit, MSB elöl: az üzenet tartalmát és prioritását jelöli (nem a címzettet). Az arbitráció része.",
    ida: "Alap azonosító (base ID, ID-28…ID-18): a 29 bites azonosító felső 11 bitje.",
    srr: "SRR (Substitute Remote Request): mindig recesszív; a standard keret RTR bitjének helyén áll.",
    idee: "IDE (Identifier Extension): recesszív = kiterjesztett formátum. Kiterjesztett keretben az arbitrációs mező része.",
    idb: "Azonosító-kiterjesztés (ID-17…ID-0): a 29 bites azonosító alsó 18 bitje.",
    rtr: "RTR (Remote Transmission Request): domináns = adatkeret, recesszív = távoli keret (remote frame).",
    ides: "IDE: domináns = standard (11 bites) formátum. Standard keretben a vezérlőmező része.",
    r0: "r0: fenntartott (reserved) bit, dominánsként küldik; a vevők mindkét értéket elfogadják.",
    r1: "r1: fenntartott bit, dominánsként küldik; a vevők mindkét értéket elfogadják.",
    dlc: "DLC (Data Length Code), 4 bit: az adatbájtok száma 0–8. (Klasszikus CAN-ben a 9–15 érték is 8 bájtot jelent.) Távoli keretben a kért adathosszt jelzi.",
    data: "Adatmező: 0–8 bájt, minden bájt MSB elöl. Távoli keretben nincs adatmező.",
    crc: "CRC-szekvencia, 15 bit: a SOF-tól az adatmező végéig, stuff bitek nélkül számolt CRC-15 (generátor x¹⁵+x¹⁴+x¹⁰+x⁸+x⁷+x⁴+x³+1). Ez valódi számítás eredménye.",
    crcd: "CRC határoló (CRC delimiter): 1 recesszív bit (rögzített formájú).",
    ack: "ACK rés (ACK slot): az adó recesszívet küld; minden vevő, amely a keretet helyesen vette (a CRC is egyezik), dominánssal felülírja. Itt a buszon látható domináns szint szerepel.",
    ackd: "ACK határoló (ACK delimiter): 1 recesszív bit.",
    eof: "EOF (End of Frame): 7 recesszív bit; itt már nincs bitstuffing.",
    ifs: "Keretköz (interframe space) – intermission: 3 recesszív bit. Utána a busz szabad (bus idle); error-passive adónál még 8 bit felfüggesztés (suspend transmission) következik."
  };

  function buildFrame(cfg) {
    var f = [];
    function F(key, name, group, bits) { f.push({ key: key, name: name, group: group, bits: bits, stuffed: [] }); }
    F("sof", "SOF", "sof", [0]);
    if (!cfg.ext) {
      F("id", "Azonosító (11 bit)", "arb", toBits(cfg.id, 11));
      F("rtr", "RTR", "arb", [cfg.rtr ? 1 : 0]);
      F("ides", "IDE", "ctl", [0]);
      F("r0", "r0", "ctl", [0]);
    } else {
      F("ida", "Alap ID (11 bit)", "arb", toBits(Math.floor(cfg.id / 262144), 11));
      F("srr", "SRR", "arb", [1]);
      F("idee", "IDE", "arb", [1]);
      F("idb", "ID-kiterjesztés (18 bit)", "arb", toBits(cfg.id % 262144, 18));
      F("rtr", "RTR", "arb", [cfg.rtr ? 1 : 0]);
      F("r1", "r1", "ctl", [0]);
      F("r0", "r0", "ctl", [0]);
    }
    F("dlc", "DLC (4 bit)", "ctl", toBits(cfg.dlc, 4));
    if (!cfg.rtr && cfg.dlc > 0) {
      var db = [];
      for (var i = 0; i < cfg.dlc; i++) db = db.concat(toBits(cfg.data[i] || 0, 8));
      F("data", "Adatmező (" + cfg.dlc + " bájt)", "data", db);
    }
    var pre = [];
    f.forEach(function (x) { pre = pre.concat(x.bits); });
    var crc = crc15(pre);
    F("crc", "CRC (15 bit)", "crc", toBits(crc, 15));
    var nStuffable = f.length;
    F("crcd", "CRC határoló", "crc", [1]);
    F("ack", "ACK rés", "ack", [0]);
    F("ackd", "ACK határoló", "ack", [1]);
    F("eof", "EOF (7 bit)", "eof", [1, 1, 1, 1, 1, 1, 1]);
    F("ifs", "IFS (3 bit)", "ifs", [1, 1, 1]);
    // stuffing over SOF..CRC sequence; attribute each stuff bit to the field of the bit that completed the run
    var flat = [], owner = [];
    for (var k = 0; k < nStuffable; k++) f[k].bits.forEach(function (b, j) { flat.push(b); owner.push([k, j]); });
    var st = stuffBits(flat), nst = 0;
    f.forEach(function (x) { x.out = []; });
    st.forEach(function (s) {
      var o = owner[s.src];
      f[o[0]].out.push({ b: s.b, stuff: s.stuff });
      if (s.stuff) nst++;
    });
    for (var m = nStuffable; m < f.length; m++) f[m].out = f[m].bits.map(function (b) { return { b: b, stuff: false }; });
    var raw = 0;
    f.forEach(function (x) { if (x.key !== "ifs") raw += x.bits.length; });
    return { fields: f, crc: crc, stuffCount: nst, raw: raw };
  }

  function frameWidget(el, ctx) {
    var R = root(el, ctx);
    var cfg = { ext: false, id: 0x123, rtr: false, dlc: 2, data: [0xA5, 0x00], showStuff: true };
    var shown = 0, frame;
    var fmt = h("select", { "aria-label": "Keretformátum" }, [h("option", { value: "0", text: "Standard (11 bites ID)" }), h("option", { value: "1", text: "Kiterjesztett (29 bites ID)" })]);
    var idIn = h("input", { type: "text", value: "123", size: "9", class: "t10-mono", "aria-label": "Azonosító hexadecimálisan" });
    var typ = h("select", { "aria-label": "Kerettípus" }, [h("option", { value: "0", text: "Adatkeret (RTR = 0)" }), h("option", { value: "1", text: "Távoli keret (RTR = 1)" })]);
    var dlc = h("select", { "aria-label": "DLC" }, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return h("option", { value: String(n), text: "DLC = " + n }); }));
    dlc.value = "2";
    var dataIn = h("input", { type: "text", value: "A5 00", size: "18", class: "t10-mono", "aria-label": "Adatbájtok hexadecimálisan, szóközzel elválasztva" });
    var stuffCb = h("input", { type: "checkbox", checked: true });
    var err = h("div", { class: "t10-bad", "aria-live": "polite" });
    var info = h("div", { class: "t10-box", "aria-live": "polite" });
    var chips = h("div", { class: "t10-chips" });
    var wave = sv("svg", { viewBox: "0 0 400 40", role: "img", "aria-label": "A keret bitjeinek jelalakja" });
    var sum = h("div", { class: "t10-box" });
    var player = Player({
      ctx: ctx, interval: 800,
      step: function () { if (shown >= frame.fields.length) return false; shown++; render(); return true; },
      reset: function () { shown = 0; render(); },
      done: function () { return !frame || shown >= frame.fields.length; }
    });
    var bAll = btn("Teljes keret", function () { touch(ctx); player.stop(); shown = frame.fields.length; render(); });

    R.appendChild(row([fmt, h("label", null, ["ID (hex):", idIn])]));
    R.appendChild(row([typ, dlc]));
    R.appendChild(row([h("label", null, ["Adat (hex):", dataIn])]));
    R.appendChild(row([h("label", null, [stuffCb, "Stuff bitek mutatása"])]));
    R.appendChild(err);
    R.appendChild(h("div", { class: "t10-row" }, [player.el, bAll]));
    R.appendChild(info);
    R.appendChild(chips);
    R.appendChild(wave);
    R.appendChild(sum);
    R.appendChild(h("p", { class: "t10-note", text: "Jelalak: magas = recesszív (1), alacsony = domináns (0), ahogy a controller TXD/RXD lábán látszik. Narancs: stuff bit. Az ACK résnél a nyugtázó vevő domináns bitje látszik." }));

    function readCfg() {
      var e = [];
      cfg.ext = fmt.value === "1";
      cfg.rtr = typ.value === "1";
      cfg.dlc = Number(dlc.value);
      cfg.showStuff = stuffCb.checked;
      var maxId = cfg.ext ? 0x1fffffff : 0x7ff;
      var s = idIn.value.trim().replace(/^0x/i, "");
      var v = /^[0-9a-fA-F]{1,8}$/.test(s) ? parseInt(s, 16) : NaN;
      if (isNaN(v) || v > maxId) { e.push("Az azonosító 0 és " + hex(maxId, cfg.ext ? 8 : 3) + " közötti hexa szám legyen."); v = isNaN(v) ? 0 : Math.min(v, maxId); }
      cfg.id = v;
      var bytes = dataIn.value.trim().split(/[\s,]+/).filter(Boolean).map(function (x) { return /^[0-9a-fA-F]{1,2}$/.test(x) ? parseInt(x, 16) : NaN; });
      if (bytes.some(isNaN)) { e.push("Adatbájt: 00–FF hexa értékek szóközzel elválasztva."); bytes = bytes.map(function (x) { return isNaN(x) ? 0 : x; }); }
      cfg.data = bytes;
      err.textContent = e.join(" ");
    }
    function rebuild() {
      readCfg();
      frame = buildFrame(cfg);
      shown = ctx.reducedMotion ? frame.fields.length : 0;
      player.stop();
      render();
    }
    [fmt, typ, dlc, stuffCb].forEach(function (x) { x.addEventListener("change", function () { touch(ctx); rebuild(); }); });
    [idIn, dataIn].forEach(function (x) { x.addEventListener("input", function () { touch(ctx); rebuild(); }); });

    function render() {
      var f = frame.fields;
      clear(chips);
      for (var i = 0; i < shown; i++) {
        var x = f[i], bitsEl = h("span", { class: "t10-bits" }), ns = 0;
        (cfg.showStuff ? x.out : x.out.filter(function (o) { return !o.stuff; })).forEach(function (o) {
          if (o.stuff) { ns++; bitsEl.appendChild(h("span", { class: "t10-sb", title: "stuff bit", text: String(o.b) })); }
          else bitsEl.appendChild(document.createTextNode(String(o.b)));
        });
        var label = x.bits.length + " bit" + (ns ? " + " + ns + " stuff" : "");
        var extra = "";
        if (x.key === "id") extra = " = " + hex(cfg.id, 3);
        if (x.key === "crc") extra = " = " + hex(frame.crc, 4);
        if (x.key === "dlc") extra = " = " + cfg.dlc;
        chips.appendChild(h("div", { class: "t10-chip" + (i === shown - 1 ? " t10-cur" : ""), style: "border-left-color:var(" + GROUPCOL[x.group] + ")" }, [
          h("div", null, [h("b", { text: x.name + extra }), h("span", { class: "t10-note", text: " · " + GROUPNAME[x.group] + " · " + label })]),
          bitsEl
        ]));
      }
      clear(info);
      if (shown === 0) info.appendChild(h("div", { text: "Nyomd meg a Lépés gombot: a keret mezőnként épül fel." }));
      else info.appendChild(h("div", null, [h("strong", { text: f[shown - 1].name + ": " }), FDESC[f[shown - 1].key]]));

      // waveform of revealed bits
      var seq = [];
      for (var j = 0; j < shown; j++) f[j].out.forEach(function (o) { if (cfg.showStuff || !o.stuff) seq.push({ b: o.b, stuff: o.stuff, g: f[j].group }); });
      var per = 32, bw = 12, rows = Math.max(1, Math.ceil(seq.length / per)), rh = 34;
      wave.setAttribute("viewBox", "0 0 400 " + (rows * rh + 6));
      clear(wave);
      var path = "";
      for (var r = 0; r < rows; r++) {
        var top = r * rh + 4, prevY = null;
        for (var c = 0; c < per; c++) {
          var idx = r * per + c;
          if (idx >= seq.length) break;
          var s = seq[idx], x0 = 8 + c * bw, y = s.b ? top + 4 : top + 24;
          wave.appendChild(sv("rect", { x: x0, y: top, width: bw, height: 28, style: "fill:var(" + (s.stuff ? "--warn" : GROUPCOL[s.g]) + ");fill-opacity:" + (s.stuff ? 0.55 : 0.2) }));
          path += (prevY === null ? "M" + x0 + "," + y : "L" + x0 + "," + prevY + "L" + x0 + "," + y) + "L" + (x0 + bw) + "," + y;
          prevY = y;
        }
      }
      if (path) wave.appendChild(sv("path", { d: path, style: "fill:none;stroke:var(--text);stroke-width:1.6" }));

      clear(sum);
      var raw = frame.raw, n = cfg.rtr ? 0 : cfg.dlc;
      var base = cfg.ext ? 64 : 44;
      sum.appendChild(h("div", null, [h("strong", { text: "Bitszám (SOF…EOF, stuff nélkül): " }), raw + " = " + base + " + 8·" + n]));
      sum.appendChild(h("div", null, [h("strong", { text: "Stuff bitek: " }), String(frame.stuffCount) + " (a SOF-tól a CRC-szekvencia végéig)"]));
      sum.appendChild(h("div", null, [h("strong", { text: "A buszon összesen: " }), (raw + frame.stuffCount) + " bit + 3 bit IFS"]));
      player.update();
    }
    rebuild();
    return function () { player.stop(); };
  }

  // ---------------------------------------------------------------- widget: arbitration race
  function arbitrationWidget(el, ctx) {
    var R = root(el, ctx);
    var names = ["A", "B", "C"];
    var nodes = [{ id: "2B4", rtr: false, on: true }, { id: "2B1", rtr: false, on: true }, { id: "2C0", rtr: false, on: true }];
    var POS = 13, pos = 0;
    var inputs = nodes.map(function (n, i) {
      var t = h("input", { type: "text", value: n.id, size: "5", class: "t10-mono", "aria-label": names[i] + " csomópont azonosítója (hex, 0–7FF)" });
      var s = h("select", { "aria-label": names[i] + " kerettípusa" }, [h("option", { value: "0", text: "adat" }), h("option", { value: "1", text: "távoli" })]);
      t.addEventListener("input", function () { n.id = t.value; reset(); touch(ctx); });
      s.addEventListener("change", function () { n.rtr = s.value === "1"; reset(); touch(ctx); });
      var kids = [h("strong", { text: names[i] + ":" }), t, s];
      if (i === 2) {
        var cb = h("input", { type: "checkbox", checked: true, "aria-label": "C csomópont részt vesz" });
        cb.addEventListener("change", function () { n.on = cb.checked; reset(); touch(ctx); });
        kids.push(h("label", null, [cb, "részt vesz"]));
      }
      return row(kids);
    });
    var err = h("div", { class: "t10-bad", "aria-live": "polite" });
    var svg = sv("svg", { viewBox: "0 0 386 232", role: "img", "aria-label": "Bitenkénti arbitráció: csomópontok bitjei és a busz szintje" });
    var log = h("div", { class: "t10-box", "aria-live": "polite" });
    var player = Player({
      ctx: ctx, interval: 700,
      step: function () { if (pos >= POS) return false; pos++; draw(); return true; },
      reset: function () { pos = 0; draw(); },
      done: function () { return pos >= POS; }
    });
    inputs.forEach(function (x) { R.appendChild(x); });
    R.appendChild(err);
    R.appendChild(svg);
    R.appendChild(player.el);
    R.appendChild(log);
    R.appendChild(h("p", { class: "t10-note", text: "Egyszerűsítés: a stuff biteket nem rajzoljuk. A versenyben maradt csomópontok addig azonos biteket küldtek, így stuff bitjeik is azonosak – az eredményt nem befolyásolják." }));

    function parse() {
      var e = [];
      var res = nodes.map(function (n, i) {
        var s = String(n.id).trim().replace(/^0x/i, "");
        var v = /^[0-9a-fA-F]{1,3}$/.test(s) ? parseInt(s, 16) : NaN;
        if (isNaN(v) || v > 0x7ff) { e.push(names[i] + ": 000–7FF hexa érték kell."); v = 0x7ff; }
        return { name: names[i], id: v, rtr: n.rtr, on: n.on, bits: [0].concat(toBits(v, 11)).concat([n.rtr ? 1 : 0]) };
      }).filter(function (n) { return n.on; });
      err.textContent = e.join(" ");
      return res;
    }
    function simulate(list, upto) {
      var alive = list.map(function () { return true; }), lostAt = list.map(function () { return -1; }), bus = [];
      for (var p = 0; p < upto; p++) {
        var b = 1;
        list.forEach(function (n, i) { if (alive[i]) b = Math.min(b, n.bits[p]); });
        bus.push(b);
        list.forEach(function (n, i) { if (alive[i] && n.bits[p] === 1 && b === 0) { alive[i] = false; lostAt[i] = p; } });
      }
      return { alive: alive, lostAt: lostAt, bus: bus };
    }
    function reset() { pos = ctx.reducedMotion ? POS : 0; player.stop(); draw(); }
    var LW = 46, CW = 26;
    var colName = ["SOF", "10", "9", "8", "7", "6", "5", "4", "3", "2", "1", "0", "RTR"];
    function draw() {
      var list = parse(), sim = simulate(list, pos);
      clear(svg);
      // header
      svg.appendChild(sv("text", { x: LW + CW * 6.5, y: 12, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "azonosító bitjei (ID10 … ID0), MSB elöl" }));
      svg.appendChild(sv("path", { d: "M" + (LW + CW + 2) + ",18 v-3 h" + (CW * 11 - 4) + " v3", style: "fill:none;stroke:var(--muted)" }));
      colName.forEach(function (c, i) {
        svg.appendChild(sv("text", { x: LW + i * CW + CW / 2, y: 32, "text-anchor": "middle", style: "fill:" + (i === pos - 1 ? "var(--accent)" : "var(--muted)") + ";font-size:" + (c.length > 2 ? 9 : 11) + "px;font-weight:700", text: c }));
      });
      if (pos > 0) svg.appendChild(sv("rect", { x: LW + (pos - 1) * CW, y: 36, width: CW, height: 140, style: "fill:var(--accent);fill-opacity:.12" }));
      var rowsY = [40, 74, 108];
      list.forEach(function (n, r) {
        var y = rowsY[r];
        svg.appendChild(sv("text", { x: 2, y: y + 19, style: "fill:var(--text);font-size:16px;font-weight:700", text: n.name }));
        for (var p = 0; p < POS; p++) {
          var x = LW + p * CW, lost = sim.lostAt[r], st;
          if (p >= pos) st = "future";
          else if (lost >= 0 && p > lost) st = "rx";
          else if (p === lost) st = "lost";
          else st = n.bits[p] ? "rec" : "dom";
          var fill = st === "dom" ? "fill:var(--sig1);fill-opacity:.85" : "fill:var(--surface)";
          var stroke = st === "lost" ? "stroke:var(--bad);stroke-width:3" : (st === "future" ? "stroke:var(--border);stroke-dasharray:2 2" : "stroke:var(--border)");
          svg.appendChild(sv("rect", { x: x + 1.5, y: y, width: CW - 3, height: 28, rx: 4, style: fill + ";" + stroke }));
          var t = st === "future" ? "" : (st === "rx" ? "·" : String(n.bits[p]));
          svg.appendChild(sv("text", { x: x + CW / 2, y: y + 19, "text-anchor": "middle", style: "font-size:13px;font-weight:700;fill:" + (st === "dom" ? "var(--surface)" : (st === "lost" ? "var(--bad)" : (st === "rx" ? "var(--muted)" : "var(--text)"))), text: t }));
        }
      });
      // bus row
      var by = 142;
      svg.appendChild(sv("text", { x: 2, y: by + 19, style: "fill:var(--text);font-size:14px;font-weight:700", text: "Busz" }));
      for (var p2 = 0; p2 < POS; p2++) {
        var x2 = LW + p2 * CW, has = p2 < pos, b = sim.bus[p2];
        svg.appendChild(sv("rect", { x: x2 + 1.5, y: by, width: CW - 3, height: 28, rx: 4, style: (has && b === 0 ? "fill:var(--sig1);fill-opacity:.85;" : "fill:var(--surface);") + (has ? "stroke:var(--text)" : "stroke:var(--border);stroke-dasharray:2 2") }));
        if (has) svg.appendChild(sv("text", { x: x2 + CW / 2, y: by + 19, "text-anchor": "middle", style: "font-size:13px;font-weight:700;fill:" + (b === 0 ? "var(--surface)" : "var(--text)"), text: String(b) }));
      }
      // bus waveform
      var wy = 186, p = "";
      for (var q = 0; q < pos; q++) {
        var yy = sim.bus[q] ? wy + 4 : wy + 30, xx = LW + q * CW;
        p += (q === 0 ? "M" + xx + "," + yy : "L" + xx + "," + yy) + "L" + (xx + CW) + "," + yy;
      }
      svg.appendChild(sv("text", { x: 2, y: wy + 12, style: "fill:var(--muted);font-size:12px", text: "R" }));
      svg.appendChild(sv("text", { x: 2, y: wy + 34, style: "fill:var(--muted);font-size:12px", text: "D" }));
      if (p) svg.appendChild(sv("path", { d: p, style: "fill:none;stroke:var(--sig3);stroke-width:2.5" }));

      clear(log);
      if (list.length < 2) { log.appendChild(h("div", { text: "Legalább két csomópont kell a versenyhez." })); player.update(); return; }
      if (pos === 0) log.appendChild(h("div", { text: "A busz szabad: minden csomópont egyszerre kezd (SOF). Lépj bitenként!" }));
      else {
        var q2 = pos - 1, b2 = sim.bus[q2];
        var sent = list.map(function (n, i) { return sim.lostAt[i] >= 0 && sim.lostAt[i] < q2 ? null : n.name + "=" + n.bits[q2]; }).filter(Boolean).join(", ");
        log.appendChild(h("div", null, [h("strong", { text: (q2 >= 1 && q2 <= 11 ? "ID" + colName[q2] : colName[q2]) + ": " }), "küldött: " + sent + " → busz: " + (b2 ? "1 (recesszív)" : "0 (domináns)")]));
        list.forEach(function (n, i) {
          if (sim.lostAt[i] === q2) log.appendChild(h("div", { class: "t10-bad", text: n.name + " recesszívet küldött, de dominánst olvasott vissza → elvesztette az arbitrációt, vevővé válik, és a busz felszabadulása után újra próbálkozik." }));
        });
      }
      if (pos >= POS) {
        var winners = list.filter(function (n, i) { return sim.alive[i]; });
        if (winners.length === 1) log.appendChild(h("div", { class: "t10-good", text: "Nyertes: " + winners[0].name + " (" + hex(winners[0].id, 3) + (winners[0].rtr ? ", távoli keret" : ", adatkeret") + ") – a legkisebb azonosító. Kerete sértetlenül, időveszteség nélkül megy tovább (nem roncsoló arbitráció)." }));
        else log.appendChild(h("div", { class: "t10-warn", text: "Több csomópont azonos azonosítóval és típussal küld: az arbitráció nem dönt. Ez tervezési hiba – ugyanazt az azonosítót csak egy csomópont küldheti (adatkeretként); a különböző adatbitek miatt később bithiba lép fel." }));
      }
      player.update();
    }
    reset();
    return function () { player.stop(); };
  }

  // ---------------------------------------------------------------- widget: bit stuffing
  function stuffingWidget(el, ctx) {
    var R = root(el, ctx);
    var mode = "tx";
    var presets = { tx: "0000011111000001101", rx: "0000010000111111" };
    var inp = h("input", { type: "text", value: presets.tx, size: "22", class: "t10-mono", "aria-label": "Bitsorozat" });
    var bTx = btn("Adó: beszúrás", function () { mode = "tx"; inp.value = presets.tx; reset(); touch(ctx); });
    var bRx = btn("Vevő: eltávolítás és ellenőrzés", function () { mode = "rx"; inp.value = presets.rx; reset(); touch(ctx); });
    var view = h("div");
    var info = h("div", { class: "t10-box", "aria-live": "polite" });
    var idx = 0, items = [];
    var player = Player({
      ctx: ctx, interval: 450,
      step: function () { if (idx >= items.length) return false; idx++; draw(); return true; },
      reset: function () { idx = 0; draw(); },
      done: function () { return idx >= items.length; }
    });
    inp.addEventListener("input", function () { reset(); touch(ctx); });
    R.appendChild(row([bTx, bRx]));
    R.appendChild(row([h("label", null, ["Bitek:", inp])]));
    R.appendChild(player.el);
    R.appendChild(view);
    R.appendChild(info);

    function compute() {
      var bits = inp.value.replace(/[^01]/g, "").slice(0, 40).split("").map(Number);
      if (mode === "tx") return stuffBits(bits).map(function (s) { return { b: s.b, kind: s.stuff ? "stuff" : "data" }; });
      var out = [], run = 0, prev = -1, expectStuff = false;
      for (var i = 0; i < bits.length; i++) {
        var b = bits[i];
        if (expectStuff) {
          if (b === prev) { out.push({ b: b, kind: "error" }); break; }
          out.push({ b: b, kind: "stuff" }); prev = b; run = 1; expectStuff = false; continue;
        }
        out.push({ b: b, kind: "data" });
        if (b === prev) run++; else { run = 1; prev = b; }
        if (run === 5) expectStuff = true;
      }
      return out;
    }
    function reset() { items = compute(); idx = ctx.reducedMotion ? items.length : 0; player.stop(); draw(); }
    function cells(list, cls) {
      return h("div", { class: "t10-cells" }, list.map(function (x, i) { return h("span", { class: "t10-cell " + (cls(x, i) || ""), text: String(x.b) }); }));
    }
    function draw() {
      bTx.setAttribute("aria-pressed", mode === "tx" ? "true" : "false");
      bRx.setAttribute("aria-pressed", mode === "rx" ? "true" : "false");
      clear(view);
      var shown = items.slice(0, idx);
      if (mode === "tx") {
        var data = items.filter(function (x) { return x.kind === "data"; });
        var doneData = shown.filter(function (x) { return x.kind === "data"; }).length;
        view.appendChild(h("div", { class: "t10-note", text: "Eredeti bitek (a controller ezt akarja küldeni):" }));
        view.appendChild(cells(data, function (x, i) { return (i >= doneData ? "t10-dim" : "") + (i === doneData - 1 ? " t10-now" : ""); }));
        view.appendChild(h("div", { class: "t10-note", text: "A buszra kerülő bitfolyam (narancs = stuff bit):" }));
        view.appendChild(cells(shown, function (x, i) { return (x.kind === "stuff" ? "t10-stuff" : "") + (i === idx - 1 ? " t10-now" : ""); }));
      } else {
        view.appendChild(h("div", { class: "t10-note", text: "Vett bitfolyam (áthúzott = eltávolított stuff bit, piros = stuff hiba):" }));
        view.appendChild(cells(shown, function (x, i) { return (x.kind === "stuff" ? "t10-rm" : (x.kind === "error" ? "t10-err" : "")) + (i === idx - 1 ? " t10-now" : ""); }));
        view.appendChild(h("div", { class: "t10-note", text: "A destuffolás utáni adat:" }));
        view.appendChild(cells(shown.filter(function (x) { return x.kind === "data"; }), function () { return ""; }));
      }
      clear(info);
      var last = shown[shown.length - 1];
      var run = 0;
      for (var i = shown.length - 1; i >= 0 && last; i--) { if (shown[i].b === last.b) run++; else break; }
      if (!last) info.appendChild(h("div", { text: mode === "tx" ? "Az adó számolja az azonos egymás utáni biteket; 5 után ellentétes stuff bitet szúr be." : "A vevő 5 azonos bit után a következőt stuff bitnek tekinti és eldobja; ha az is azonos (6. azonos bit), az stuff hiba." }));
      else if (last.kind === "stuff") info.appendChild(h("div", { class: "t10-warn", text: mode === "tx" ? "5 azonos bit volt egymás után → beszúrt stuff bit: " + last.b + ". Ez a bit egy új sorozat első tagjának számít." : "5 azonos bit után ellentétes bit jött → ez stuff bit, a vevő eltávolítja." }));
      else if (last.kind === "error") info.appendChild(h("div", { class: "t10-bad", text: "Stuff hiba: 6 azonos bit egymás után a stuffolt tartományban. A vevő a következő bitben hibakeretet (aktív hibajelzőt) kezd küldeni." }));
      else info.appendChild(h("div", { text: "Azonos egymás utáni bitek száma most: " + Math.min(run, 5) }));
      if (idx >= items.length && items.length) {
        var ns = items.filter(function (x) { return x.kind === "stuff"; }).length;
        info.appendChild(h("div", { class: "t10-note", text: mode === "tx" ? "Kész: " + ns + " stuff bit került be." : (items.some(function (x) { return x.kind === "error"; }) ? "A feldolgozás a hibánál megállt." : "Kész: " + ns + " stuff bit eltávolítva, hiba nélkül.") }));
      }
      player.update();
    }
    reset();
    return function () { player.stop(); };
  }

  // ---------------------------------------------------------------- widget: error / overload frame timelines
  // rows: arrays of [startBit, endBit, level 'd'|'r', type]; types: frame, idle, flag, pflag, dlm, ifs, ovl, ack
  var TLCOL = { frame: "--muted", idle: "--border", flag: "--bad", pflag: "--warn", dlm: "--sig4", ifs: "--sig2", ovl: "--sig3", ack: "--good" };
  var TLNAME = { frame: "keret bitjei", idle: "nem hajt (recesszív)", flag: "aktív hibajelző (6 D)", pflag: "passzív hibajelző (6 R)", dlm: "határoló (8 R)", ifs: "keretköz / szabad busz", ovl: "túlterhelésjelző (6 D)", ack: "ACK (D)" };
  var SCEN = {
    local: {
      label: "Lokális hiba (aktív)", len: 26,
      rows: [
        { name: "A (adó)", seg: [[0, 0, "r", "frame"], [1, 1, "d", "frame"], [2, 2, "r", "frame"], [3, 8, "d", "flag"], [9, 14, "r", "idle"], [15, 22, "r", "dlm"], [23, 25, "r", "ifs"]] },
        { name: "B (vevő)", seg: [[0, 8, "r", "idle"], [9, 14, "d", "flag"], [15, 22, "r", "dlm"], [23, 25, "r", "ifs"]] }
      ],
      marks: [[2, "A hibát észlel"], [8, "B: 6. azonos bit → stuff hiba"]],
      bus: [[0, 2, "keret"], [3, 14, "hibajelzők szuperpozíciója: 12 D"], [15, 22, "hiba-határoló: 8 R"], [23, 25, "IFS"]],
      text: "A (az adó) bithibát észlel, és a következő bittől 6 domináns bitet küld (aktív hibajelző). Ez megsérti a bitstuffing szabályát, ezért B a 6. azonos bitnél stuff hibát észlel, és ő is elküldi a saját hibajelzőjét. A két jelző egymás után kerül a buszra: legrosszabb esetben 12 domináns bit. Ezután mindenki recesszívet küld, és amint recesszívet lát a buszon, még 7-et: a buszon 8 recesszív bitnyi hiba-határoló (error delimiter) látszik. A keret mindenkinél érvénytelen, az adó automatikusan újraküldi."
    },
    global: {
      label: "Globális hiba (aktív)", len: 20,
      rows: [
        { name: "A (adó)", seg: [[0, 0, "r", "frame"], [1, 1, "d", "frame"], [2, 2, "r", "frame"], [3, 8, "d", "flag"], [9, 16, "r", "dlm"], [17, 19, "r", "ifs"]] },
        { name: "B (vevő)", seg: [[0, 2, "r", "idle"], [3, 8, "d", "flag"], [9, 16, "r", "dlm"], [17, 19, "r", "ifs"]] }
      ],
      marks: [[2, "mindenki egyszerre észleli"]],
      bus: [[0, 2, "keret"], [3, 8, "hibajelzők: 6 D"], [9, 16, "hiba-határoló: 8 R"], [17, 19, "IFS"]],
      text: "Ha a hibát minden csomópont ugyanabban a bitben észleli (pl. formahiba), a hibajelzők pontosan egymásra esnek: a buszon csak 6 domináns bit látszik, majd a 8 recesszív bites határoló. A hibakeret tehát a buszon 6–12 bit hibajelzőből és 8 bit határolóból áll."
    },
    passive: {
      label: "Passzív hibajelző", len: 17,
      rows: [
        { name: "T (adó)", seg: [[0, 0, "r", "frame"], [1, 1, "r", "frame"], [2, 2, "r", "frame"], [3, 9, "r", "frame"], [10, 12, "r", "ifs"], [13, 16, "r", "ifs"]] },
        { name: "A (error-passive vevő, CRC hiba)", seg: [[0, 2, "r", "idle"], [3, 8, "r", "pflag"], [9, 16, "r", "dlm"]] },
        { name: "B (vevő, helyes)", seg: [[0, 0, "r", "idle"], [1, 1, "d", "ack"], [2, 16, "r", "idle"]] }
      ],
      marks: [[2, "A: CRC hiba → jelző az ACK határoló után"]],
      bus: [[0, 0, "CRC hat."], [1, 1, "ACK"], [2, 2, "ACK hat."], [3, 9, "EOF: 7 R"], [10, 16, "IFS, majd szabad busz"]],
      text: "A error-passive vevő CRC hibát észlel; a hibajelzőt CRC hiba esetén az ACK határoló utáni bitben kezdi. Passzív hibajelzője 6 recesszív bit, ami a buszon semmit sem változtat: B nyugtázott, a T adó és B számára a keret érvényes. A passzív csomópont így nem tudja mások kereteit elrontani – éppen ez a hibakorlátozás célja. (Egyszerűsítés: a passzív jelző akkor teljes, amikor a csomópont 6 egymást követő azonos polaritású bitet lát; itt az EOF recesszív bitjei miatt ez azonnal teljesül.)"
    },
    overload: {
      label: "Túlterhelési keret", len: 20,
      rows: [
        { name: "A", seg: [[0, 1, "r", "frame"], [2, 2, "r", "ifs"], [3, 8, "d", "ovl"], [9, 16, "r", "dlm"], [17, 19, "r", "ifs"]] },
        { name: "B (még nem kész)", seg: [[0, 1, "r", "frame"], [2, 7, "d", "ovl"], [8, 8, "r", "idle"], [9, 16, "r", "dlm"], [17, 19, "r", "ifs"]] }
      ],
      marks: [[2, "intermission 1. bitje: B késleltetést kér"]],
      bus: [[0, 1, "EOF vége"], [2, 8, "túlterhelésjelzők: 7 D"], [9, 16, "túlterhelés-határoló: 8 R"], [17, 19, "IFS"]],
      text: "B-nek belső okból több idő kell a következő keret előtt, ezért az intermission első bitjében túlterhelésjelzőt (overload flag, 6 domináns bit) kezd. A az intermission alatt domináns bitet lát, ezért egy bittel később ő is túlterhelésjelzőt küld. Ezt a 8 recesszív bites túlterhelés-határoló (overload delimiter) zárja, majd újra keretköz következik. Nincs újraküldés, és a túlterhelési keret önmagában nem növeli a hibaszámlálót: csak késleltet."
    }
  };
  function timelineWidget(keys) {
    return function (el, ctx) {
      var R = root(el, ctx);
      var cur = keys[0];
      var bs = keys.map(function (k) { return btn(SCEN[k].label, function () { cur = k; draw(); touch(ctx); }); });
      var svg = sv("svg", { viewBox: "0 0 340 200", role: "img", "aria-label": "Hibakeret / túlterhelési keret idővonala" });
      var legend = h("div", { class: "t10-chips" });
      var txt = h("div", { class: "t10-box", "aria-live": "polite" });
      if (keys.length > 1) R.appendChild(row(bs));
      R.appendChild(svg);
      R.appendChild(legend);
      R.appendChild(txt);
      function draw() {
        bs.forEach(function (b, i) { b.setAttribute("aria-pressed", keys[i] === cur ? "true" : "false"); });
        var S = SCEN[cur], X0 = 6, W = 328, cw = W / S.len;
        var nrows = S.rows.length, RH = 42, top = 10 + S.marks.length * 15;
        var by = top + nrows * RH;
        var height = by + RH + 6 + S.bus.length * 19;
        svg.setAttribute("viewBox", "0 0 340 " + height);
        clear(svg);
        for (var b = 0; b <= S.len; b++) svg.appendChild(sv("line", { x1: X0 + b * cw, x2: X0 + b * cw, y1: top, y2: by + RH, style: "stroke:var(--border);stroke-width:.5" }));
        S.marks.forEach(function (m, i) {
          var x = X0 + (m[0] + 0.5) * cw, y = 12 + i * 15;
          svg.appendChild(sv("line", { x1: x, x2: x, y1: y + 2, y2: top + 2, style: "stroke:var(--accent);stroke-width:1.2" }));
          svg.appendChild(sv("text", { x: x + 4, y: y, "text-anchor": "start", style: "fill:var(--accent);font-size:12px", text: m[1] }));
        });
        var levelAt = [];
        for (var q = 0; q < S.len; q++) levelAt.push(1);
        S.rows.forEach(function (rw, r) {
          var y = top + r * RH;
          svg.appendChild(sv("text", { x: X0, y: y + 12, style: "fill:var(--text);font-size:12px;font-weight:700", text: rw.name }));
          var p = "";
          rw.seg.forEach(function (sg) {
            var x0 = X0 + sg[0] * cw, x1 = X0 + (sg[1] + 1) * cw, yy = sg[2] === "d" ? y + 38 : y + 18;
            svg.appendChild(sv("rect", { x: x0, y: y + 16, width: x1 - x0, height: 24, style: "fill:var(" + TLCOL[sg[3]] + ");fill-opacity:" + (sg[3] === "idle" ? 0.15 : 0.35) }));
            p += (p ? "L" + x0 + "," + yy : "M" + x0 + "," + yy) + "L" + x1 + "," + yy;
            for (var k = sg[0]; k <= sg[1]; k++) if (sg[2] === "d") levelAt[k] = 0;
          });
          svg.appendChild(sv("path", { d: p, style: "fill:none;stroke:var(--text);stroke-width:1.6" }));
        });
        var pb = "";
        svg.appendChild(sv("text", { x: X0, y: by + 12, style: "fill:var(--text);font-size:12px;font-weight:700", text: "Busz" }));
        for (var t = 0; t < S.len; t++) {
          var yy2 = levelAt[t] ? by + 18 : by + 38, xa = X0 + t * cw;
          pb += (t ? "L" + xa + "," + yy2 : "M" + xa + "," + yy2) + "L" + (xa + cw) + "," + yy2;
        }
        svg.appendChild(sv("path", { d: pb, style: "fill:none;stroke:var(--sig1);stroke-width:2.5" }));
        S.bus.forEach(function (bb, i) {
          var x0 = X0 + bb[0] * cw, x1 = X0 + (bb[1] + 1) * cw, yb = by + RH + 8 + i * 19;
          svg.appendChild(sv("path", { d: "M" + (x0 + 1) + "," + (yb - 6) + " v6 h" + (x1 - x0 - 2) + " v-6", style: "fill:none;stroke:var(--muted)" }));
          var right = x0 > 170;
          svg.appendChild(sv("text", { x: right ? x1 - 2 : x0 + 2, y: yb + 11, "text-anchor": right ? "end" : "start", style: "fill:var(--text);font-size:12px", text: bb[2] }));
        });
        clear(legend);
        var used = {};
        S.rows.forEach(function (rw) { rw.seg.forEach(function (sg) { used[sg[3]] = 1; }); });
        Object.keys(used).forEach(function (k) {
          legend.appendChild(h("span", { class: "t10-chip", style: "border-left-color:var(" + TLCOL[k] + ");font-size:13px", text: TLNAME[k] }));
        });
        legend.appendChild(h("span", { class: "t10-chip", style: "border-left-color:var(--text);font-size:13px", text: "magas = recesszív, alacsony = domináns; 1 oszlop = 1 bit" }));
        clear(txt);
        txt.appendChild(h("div", { text: S.text }));
      }
      draw();
      return function () {};
    };
  }

  // ---------------------------------------------------------------- widget: fault confinement state machine
  function errorStateWidget(el, ctx) {
    var R = root(el, ctx);
    var tec = 0, rec = 0, dTec = 0, dRec = 0, seq = 0, raf = 0;
    var mid = "t10arr" + (++uid);
    function state(t, r) { if (t >= 256) return "off"; if (t >= 128 || r >= 128) return "passive"; return "active"; }
    var SN = { active: "error-active", passive: "error-passive", off: "bus-off" };
    var svg = sv("svg", { viewBox: "0 0 340 256", role: "img", "aria-label": "Hibaállapot-gép: error-active, error-passive, bus-off" });
    var bars = sv("svg", { viewBox: "0 0 340 92", role: "img", "aria-label": "TEC és REC számlálók" });
    var log = h("div", { class: "t10-box", "aria-live": "polite" });
    var bTx = btn("Adási hiba (TEC +8)", function () { ev("tx"); });
    var bTx4 = btn("4 adási hiba (TEC +32)", function () { ev("tx4"); });
    var bAck = btn("ACK hiba – egyedül a buszon", function () { ev("ack"); });
    var bRx = btn("Vételi hiba (REC +1)", function () { ev("rx"); });
    var bRx8 = btn("Vételi hiba, súlyos (REC +8)", function () { ev("rx8"); });
    var bTok = btn("Sikeres adás (TEC −1)", function () { ev("tok"); });
    var bRok = btn("Sikeres vétel (REC −1)", function () { ev("rok"); });
    var recWrap = h("div", { class: "t10-box" });
    var recLbl = h("div", { "aria-live": "polite" });
    var recPlayer = Player({
      ctx: ctx, interval: 160,
      step: function () { if (seq >= 128) return false; seq = Math.min(128, seq + 16); if (seq >= 128) { tec = 0; rec = 0; say("Helyreállás: 128-szor 11 egymást követő recesszív bit megfigyelése után (nem 1408 egymást követő bit; a sorozatok között lehet forgalom) a csomópont újra error-active, TEC = REC = 0.", "good"); } draw(); return true; },
      reset: function () { seq = 0; draw(); },
      done: function () { return seq >= 128 || state(tec, rec) !== "off"; }
    });
    recWrap.appendChild(recLbl);
    recWrap.appendChild(recPlayer.el);
    var bReset = btn("Minden nullázása", function () { touch(ctx); recPlayer.stop(); tec = rec = 0; seq = 0; say("Bekapcsolás utáni állapot: error-active, TEC = REC = 0.", ""); draw(); });

    R.appendChild(svg);
    R.appendChild(bars);
    R.appendChild(h("div", { class: "t10-grid2" }, [bTx, bTx4, bAck, bRx, bRx8, bTok, bRok, bReset]));
    R.appendChild(recWrap);
    R.appendChild(log);
    R.appendChild(h("p", { class: "t10-note", text: "Szabályok: hibakorlátozás (fault confinement). „Súlyos” vételi hiba: pl. a saját hibajelző utáni első bit domináns, vagy bithiba a saját aktív hibajelző küldése közben (+8). Sikeres vételnél, ha REC > 127 volt, a REC 119…127 közé kerül – a szimulátor 119-et használ." }));

    function say(t, cls) { clear(log); log.appendChild(h("div", { class: cls ? "t10-" + cls : "", text: t })); }
    function ev(kind) {
      touch(ctx);
      var before = state(tec, rec);
      if (before === "off") return;
      var m = "";
      if (kind === "tx") { tec += 8; m = "Az adó hibát észlelt és hibajelzőt küldött: TEC +8."; }
      if (kind === "tx4") { tec += 32; m = "Négy egymást követő sikertelen adás: TEC +32."; }
      if (kind === "ack") {
        if (before === "passive") m = "ACK hiba error-passive adóként, és a passzív hibajelző alatt nem volt domináns bit → kivétel: TEC nem nő. Ezért egy egyedül maradt csomópont nem jut bus-off állapotba.";
        else { tec += 8; m = "Senki sem nyugtázott (ACK hiba) → TEC +8, az adó újraküldi a keretet."; }
      }
      if (kind === "rx") { rec += 1; m = "A vevő hibát észlelt: REC +1."; }
      if (kind === "rx8") { rec += 8; m = "Súlyos vételi hiba: REC +8."; }
      if (kind === "tok") { if (tec > 0) tec -= 1; m = "Sikeres adás (ACK megjött, EOF-ig nincs hiba): TEC −1 (0 alá nem megy)."; }
      if (kind === "rok") {
        if (rec > 127) { rec = 119; m = "Sikeres vétel, REC > 127 volt → REC 119-re áll (előírt: 119…127)."; }
        else { if (rec > 0) rec -= 1; m = "Sikeres vétel: REC −1 (0 alá nem megy)."; }
      }
      var after = state(tec, rec);
      if (after !== before) m += " Állapotváltás: " + SN[before] + " → " + SN[after] + ".";
      if (after === "off") { seq = 0; m += " Bus-off: a csomópont nem ad és nem nyugtáz; helyreálláshoz 128-szor 11 egymást követő recesszív bitet kell megfigyelnie."; }
      say(m, after === "off" ? "bad" : (after === "passive" ? "warn" : ""));
      draw();
    }
    function animate() {
      if (raf) cancelAnimationFrame(raf);
      if (ctx.reducedMotion) { dTec = tec; dRec = rec; paint(); return; }
      var t0 = 0, fT = dTec, fR = dRec;
      function fr(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / 350);
        dTec = fT + (tec - fT) * k; dRec = fR + (rec - fR) * k;
        paint();
        if (k < 1) raf = requestAnimationFrame(fr); else raf = 0;
      }
      raf = requestAnimationFrame(fr);
    }
    function draw() {
      var s = state(tec, rec), off = s === "off";
      [bTx, bTx4, bAck, bRx, bRx8, bTok, bRok].forEach(function (b) { b.disabled = off; });
      recWrap.style.display = off ? "" : "none";
      recLbl.textContent = "Bus-off helyreállás: megfigyelt 11 egymást követő recesszív bitből álló sorozatok: " + seq + " / 128";
      recPlayer.update();
      animate();
      paintState(s);
    }
    function paintState(s) {
      clear(svg);
      var defs = sv("defs");
      var mk = sv("marker", { id: mid, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
      mk.appendChild(sv("path", { d: "M0,0 L10,5 L0,10 z", style: "fill:var(--muted)" }));
      defs.appendChild(mk);
      svg.appendChild(defs);
      var boxes = { active: [6, 34, 140, 56, "--good"], passive: [194, 34, 140, 56, "--warn"], off: [100, 166, 140, 56, "--bad"] };
      function arrow(d) { svg.appendChild(sv("path", { d: d, "marker-end": "url(#" + mid + ")", style: "fill:none;stroke:var(--muted);stroke-width:1.6" })); }
      arrow("M146,52 L192,52");
      arrow("M194,74 L148,74");
      arrow("M264,90 L224,164");
      arrow("M100,194 C40,194 30,140 56,92");
      function lbl(x, y, t, a) { svg.appendChild(sv("text", { x: x, y: y, "text-anchor": a || "middle", style: "fill:var(--text);font-size:12px", text: t })); }
      lbl(170, 24, "TEC ≥ 128 vagy REC ≥ 128");
      lbl(165, 110, "TEC ≤ 127 és REC ≤ 127");
      lbl(256, 140, "TEC ≥ 256", "start");
      lbl(4, 238, "128-szor 11 egymást követő R bit", "start");
      lbl(4, 252, "után (TEC = REC = 0)", "start");
      Object.keys(boxes).forEach(function (k) {
        var b = boxes[k], on = k === s;
        svg.appendChild(sv("rect", { x: b[0], y: b[1], width: b[2], height: b[3], rx: 10, style: "fill:var(" + b[4] + ");fill-opacity:" + (on ? 0.3 : 0.06) + ";stroke:var(" + b[4] + ");stroke-width:" + (on ? 3.5 : 1.2) }));
        svg.appendChild(sv("text", { x: b[0] + b[2] / 2, y: b[1] + 24, "text-anchor": "middle", style: "fill:var(--text);font-size:15px;font-weight:700", text: SN[k] }));
        svg.appendChild(sv("text", { x: b[0] + b[2] / 2, y: b[1] + 44, "text-anchor": "middle", style: "fill:var(--muted);font-size:12px", text: k === "active" ? "aktív jelző: 6 D" : (k === "passive" ? "passzív jelző: 6 R" : "nem ad, nem nyugtáz") }));
      });
    }
    function paint() {
      clear(bars);
      var X0 = 42, W = 290, MAX = 320;
      function bx(v) { return X0 + Math.min(v, MAX) / MAX * W; }
      [["TEC", dTec, 10, [128, 256]], ["REC", dRec, 54, [128]]].forEach(function (b) {
        var y = b[2], v = b[1], s = b[0] === "TEC" ? (v >= 256 ? "--bad" : (v >= 128 ? "--warn" : "--good")) : (v >= 128 ? "--warn" : "--good");
        bars.appendChild(sv("text", { x: 2, y: y + 17, style: "fill:var(--text);font-size:13px;font-weight:700", text: b[0] }));
        bars.appendChild(sv("rect", { x: X0, y: y, width: W, height: 24, rx: 4, style: "fill:var(--surface);stroke:var(--border)" }));
        bars.appendChild(sv("rect", { x: X0, y: y, width: Math.max(0, bx(v) - X0), height: 24, rx: 4, style: "fill:var(" + s + ");fill-opacity:.7" }));
        b[3].forEach(function (m) {
          bars.appendChild(sv("line", { x1: bx(m), x2: bx(m), y1: y - 3, y2: y + 27, style: "stroke:var(--text);stroke-dasharray:3 2" }));
          bars.appendChild(sv("text", { x: bx(m) + 2, y: y + 35, style: "fill:var(--muted);font-size:11px", text: String(m) }));
        });
        bars.appendChild(sv("text", { x: X0 + 6, y: y + 17, style: "fill:var(--text);font-size:13px;font-weight:700", text: String(Math.round(v)) }));
      });
    }
    dTec = tec; dRec = rec;
    say("Kezdetben a csomópont error-active, TEC = REC = 0. Próbáld ki a gombokat!", "");
    draw();
    return function () { recPlayer.stop(); if (raf) cancelAnimationFrame(raf); raf = 0; };
  }

  // ---------------------------------------------------------------- static figures
  var S = function (s) { return 'style="' + s + '"'; };
  var BLOCK_SVG =
    '<figure><svg viewBox="0 0 420 410" role="img" aria-label="CAN csomópont blokkvázlata: MCU, CAN controller, CAN transceiver, busz" style="max-width:520px;width:100%">' +
    '<defs><marker id="t10ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" ' + S("fill:var(--text)") + '/></marker></defs>' +
    '<rect x="50" y="6" width="320" height="58" rx="8" ' + S("fill:var(--surface);stroke:var(--sig3);stroke-width:2") + '/>' +
    '<text x="210" y="28" text-anchor="middle" ' + S("fill:var(--text);font-size:14px;font-weight:700") + '>Mikrovezérlő (MCU) – alkalmazás</text>' +
    '<text x="210" y="48" text-anchor="middle" ' + S("fill:var(--muted);font-size:11px") + '>üzenet írása/olvasása, szűrők beállítása, megszakítás</text>' +
    '<line x1="210" y1="64" x2="210" y2="92" ' + S("stroke:var(--text);stroke-width:1.6") + ' marker-start="url(#t10ah)" marker-end="url(#t10ah)"/>' +
    '<text x="218" y="76" ' + S("fill:var(--muted);font-size:10px") + '>belső busz (integrált)</text>' +
    '<text x="218" y="89" ' + S("fill:var(--muted);font-size:10px") + '>vagy SPI (pl. MCP2515)</text>' +
    '<rect x="50" y="94" width="320" height="80" rx="8" ' + S("fill:var(--surface);stroke:var(--sig1);stroke-width:2") + '/>' +
    '<text x="210" y="114" text-anchor="middle" ' + S("fill:var(--text);font-size:14px;font-weight:700") + '>CAN controller – protokoll (adatkapcsolati réteg)</text>' +
    '<text x="210" y="134" text-anchor="middle" ' + S("fill:var(--text);font-size:11px") + '>keretezés · bitstuffing · CRC · ACK · arbitráció</text>' +
    '<text x="210" y="150" text-anchor="middle" ' + S("fill:var(--text);font-size:11px") + '>hibakezelés (TEC/REC) · bitidőzítés, szinkronizáció</text>' +
    '<text x="210" y="166" text-anchor="middle" ' + S("fill:var(--text);font-size:11px") + '>üzenetpufferek · elfogadási szűrés</text>' +
    '<line x1="160" y1="174" x2="160" y2="214" ' + S("stroke:var(--text);stroke-width:1.6") + ' marker-end="url(#t10ah)"/>' +
    '<line x1="260" y1="214" x2="260" y2="174" ' + S("stroke:var(--text);stroke-width:1.6") + ' marker-end="url(#t10ah)"/>' +
    '<text x="152" y="198" text-anchor="end" ' + S("fill:var(--text);font-size:12px;font-weight:700") + '>TXD</text>' +
    '<text x="268" y="198" ' + S("fill:var(--text);font-size:12px;font-weight:700") + '>RXD</text>' +
    '<text x="210" y="198" text-anchor="middle" ' + S("fill:var(--muted);font-size:10px") + '>logikai szint</text>' +
    '<rect x="50" y="216" width="320" height="66" rx="8" ' + S("fill:var(--surface);stroke:var(--sig2);stroke-width:2") + '/>' +
    '<text x="210" y="236" text-anchor="middle" ' + S("fill:var(--text);font-size:14px;font-weight:700") + '>CAN transceiver – fizikai réteg</text>' +
    '<text x="210" y="255" text-anchor="middle" ' + S("fill:var(--text);font-size:11px") + '>TXD → CAN_H / CAN_L meghajtása (0 = domináns)</text>' +
    '<text x="210" y="271" text-anchor="middle" ' + S("fill:var(--text);font-size:11px") + '>U_diff = CAN_H − CAN_L → komparátor → RXD</text>' +
    '<line x1="185" y1="282" x2="185" y2="320" ' + S("stroke:var(--sig1);stroke-width:2.5") + '/>' +
    '<line x1="235" y1="282" x2="235" y2="345" ' + S("stroke:var(--sig2);stroke-width:2.5") + '/>' +
    '<line x1="22" y1="320" x2="398" y2="320" ' + S("stroke:var(--sig1);stroke-width:3") + '/>' +
    '<line x1="22" y1="345" x2="398" y2="345" ' + S("stroke:var(--sig2);stroke-width:3") + '/>' +
    '<text x="40" y="313" ' + S("fill:var(--sig1);font-size:12px;font-weight:700") + '>CAN_H</text>' +
    '<text x="40" y="361" ' + S("fill:var(--sig2);font-size:12px;font-weight:700") + '>CAN_L</text>' +
    '<rect x="15" y="322" width="14" height="21" ' + S("fill:var(--surface);stroke:var(--text);stroke-width:1.5") + '/>' +
    '<rect x="391" y="322" width="14" height="21" ' + S("fill:var(--surface);stroke:var(--text);stroke-width:1.5") + '/>' +
    '<text x="22" y="380" text-anchor="middle" ' + S("fill:var(--text);font-size:11px;font-weight:700") + '>120 Ω</text>' +
    '<text x="398" y="380" text-anchor="end" ' + S("fill:var(--text);font-size:11px;font-weight:700") + '>120 Ω</text>' +
    '<line x1="306" y1="320" x2="306" y2="384" ' + S("stroke:var(--sig1);stroke-width:2") + '/><line x1="314" y1="345" x2="314" y2="384" ' + S("stroke:var(--sig2);stroke-width:2") + '/>' +
    '<line x1="106" y1="320" x2="106" y2="384" ' + S("stroke:var(--sig1);stroke-width:2") + '/><line x1="114" y1="345" x2="114" y2="384" ' + S("stroke:var(--sig2);stroke-width:2") + '/>' +
    '<text x="210" y="402" text-anchor="middle" ' + S("fill:var(--muted);font-size:11px") + '>további csomópontok rövid leágazásokon (busz: csavart érpár)</text>' +
    '</svg><figcaption>Egy CAN csomópont: az MCU-ban (vagy külön IC-ben) lévő CAN controller a protokollt valósítja meg, a transceiver a logikai TXD/RXD jeleket alakítja a busz differenciális CAN_H/CAN_L szintjeire és vissza. A busz két végén 120 Ω-os lezárás van.</figcaption></figure>';

  var XCVR_SVG = '<figure><svg viewBox="0 0 540 342" role="img" aria-label="CAN transceiver belső felépítése: meghajtó két tranzisztorral, előfeszítő ellenállások, komparátor, lezárt busz" style="max-width:560px;width:100%"><text x="250" y="14" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">V_CC (5 V)</text><line x1="250" y1="20" x2="250" y2="40" style="stroke:var(--text);stroke-width:1.6"/><rect x="200" y="40" width="100" height="36" rx="6" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="250" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">T_H</text><text x="250" y="70" text-anchor="middle" style="fill:var(--muted);font-size:10px">felső tranzisztor</text><line x1="250" y1="76" x2="250" y2="110" style="stroke:var(--text);stroke-width:1.6"/><line x1="250" y1="110" x2="520" y2="110" style="stroke:var(--sig1);stroke-width:3"/><line x1="250" y1="190" x2="520" y2="190" style="stroke:var(--sig2);stroke-width:3"/><circle cx="250" cy="110" r="3" style="fill:var(--text)"/><circle cx="250" cy="190" r="3" style="fill:var(--text)"/><text x="380" y="103" style="fill:var(--sig1);font-size:12px;font-weight:700">CAN_H</text><text x="380" y="206" style="fill:var(--sig2);font-size:12px;font-weight:700">CAN_L</text><line x1="250" y1="190" x2="250" y2="224" style="stroke:var(--text);stroke-width:1.6"/><rect x="200" y="224" width="100" height="36" rx="6" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="250" y="240" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">T_L</text><text x="250" y="254" text-anchor="middle" style="fill:var(--muted);font-size:10px">alsó tranzisztor</text><line x1="250" y1="260" x2="250" y2="276" style="stroke:var(--text);stroke-width:1.6"/><line x1="236" y1="276" x2="264" y2="276" style="stroke:var(--text);stroke-width:2"/><line x1="241" y1="281" x2="259" y2="281" style="stroke:var(--text);stroke-width:2"/><line x1="246" y1="286" x2="254" y2="286" style="stroke:var(--text);stroke-width:2"/><text x="270" y="286" style="fill:var(--muted);font-size:10px">GND</text><rect x="60" y="120" width="100" height="60" rx="6" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/><text x="110" y="146" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">meghajtó</text><text x="110" y="163" text-anchor="middle" style="fill:var(--muted);font-size:10px">(driver)</text><text x="6" y="154" style="fill:var(--text);font-size:12px;font-weight:700">TXD</text><line x1="34" y1="150" x2="53" y2="150" style="stroke:var(--text);stroke-width:1.6"/><polygon points="59,150 51,146 51,154" style="fill:var(--text)"/><path d="M160,135 L180,135 L180,58 L198,58" style="fill:none;stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 3"/><path d="M160,165 L180,165 L180,242 L198,242" style="fill:none;stroke:var(--muted);stroke-width:1.4;stroke-dasharray:4 3"/><text x="6" y="204" style="fill:var(--text);font-size:10px">TXD = 0: T_H és T_L vezet</text><text x="6" y="218" style="fill:var(--muted);font-size:10px">→ domináns (≈ 3,5 / 1,5 V)</text><text x="6" y="236" style="fill:var(--text);font-size:10px">TXD = 1: mindkettő zár</text><text x="6" y="250" style="fill:var(--muted);font-size:10px">→ recesszív (≈ 2,5 V)</text><line x1="340" y1="110" x2="340" y2="118" style="stroke:var(--text);stroke-width:1.6"/><rect x="334" y="118" width="12" height="24" rx="0" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/><line x1="340" y1="142" x2="340" y2="158" style="stroke:var(--text);stroke-width:1.6"/><rect x="334" y="158" width="12" height="24" rx="0" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/><line x1="340" y1="182" x2="340" y2="190" style="stroke:var(--text);stroke-width:1.6"/><circle cx="340" cy="150" r="3" style="fill:var(--text)"/><circle cx="340" cy="110" r="3" style="fill:var(--text)"/><circle cx="340" cy="190" r="3" style="fill:var(--text)"/><line x1="340" y1="150" x2="352" y2="150" style="stroke:var(--text);stroke-width:1.6"/><text x="356" y="147" style="fill:var(--text);font-size:10px">V_CC/2 (≈ 2,5 V)</text><text x="356" y="161" style="fill:var(--muted);font-size:10px">előfeszítés</text><line x1="510" y1="110" x2="510" y2="136" style="stroke:var(--text);stroke-width:1.6"/><rect x="504" y="136" width="12" height="28" rx="0" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/><line x1="510" y1="164" x2="510" y2="190" style="stroke:var(--text);stroke-width:1.6"/><text x="500" y="154" text-anchor="end" style="fill:var(--text);font-size:11px;font-weight:700">120 Ω</text><circle cx="510" cy="110" r="3" style="fill:var(--text)"/><circle cx="510" cy="190" r="3" style="fill:var(--text)"/><path d="M460,110 L460,290 L380,290" style="fill:none;stroke:var(--sig1);stroke-width:1.6"/><path d="M440,190 L440,310 L380,310" style="fill:none;stroke:var(--sig2);stroke-width:1.6"/><circle cx="460" cy="110" r="3" style="fill:var(--text)"/><circle cx="440" cy="190" r="3" style="fill:var(--text)"/><polygon points="380,278 380,322 330,300" style="fill:var(--surface);stroke:var(--text);stroke-width:1.6"/><text x="366" y="294" style="fill:var(--text);font-size:12px;font-weight:700">+</text><text x="366" y="315" style="fill:var(--text);font-size:12px;font-weight:700">−</text><text x="356" y="336" text-anchor="middle" style="fill:var(--muted);font-size:10px">komparátor (vevő)</text><line x1="330" y1="300" x2="42" y2="300" style="stroke:var(--text);stroke-width:1.6"/><polygon points="34,300 42,296 42,304" style="fill:var(--text)"/><text x="6" y="304" style="fill:var(--text);font-size:12px;font-weight:700">RXD</text><text x="50" y="318" style="fill:var(--muted);font-size:10px">RXD = 0, ha U_diff ≥ 0,9 V (domináns)</text></svg><figcaption>A transceiver elvi belső felépítése (egyszerűsített, nagysebességű CAN). A TXD a meghajtón át két kapcsolót vezérel: a felső tranzisztor (T_H) a CAN_H-t a V_CC, az alsó (T_L) a CAN_L-t a föld felé húzza – ez a domináns állapot. Recesszívben mindkettő zár, és a nagy ohmos előfeszítő ellenállások mindkét vezetéket ≈ V_CC/2-re állítják. A komparátor a CAN_H − CAN_L különbséget alakítja RXD jellé. A busz mindkét végén 120 Ω-os lezárás van (az ábrán az egyik látszik).</figcaption></figure>';
  var WAVE_SVG = '<figure><svg viewBox="0 0 540 296" role="img" aria-label="CAN_H, CAN_L és U_diff idealizált jelalakja néhány biten, vevőküszöbökkel" style="max-width:560px;width:100%"><text x="116.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">1</text><text x="116.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">R</text><text x="188.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">0</text><text x="188.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">D</text><text x="260.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">0</text><text x="260.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">D</text><text x="332.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">1</text><text x="332.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">R</text><text x="404.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">0</text><text x="404.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">D</text><text x="476.0" y="16" text-anchor="middle" style="fill:var(--muted);font-size:11px">1</text><text x="476.0" y="30" text-anchor="middle" style="fill:var(--text);font-size:12px;font-weight:700">R</text><line x1="80" y1="36" x2="80" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="152" y1="36" x2="152" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="224" y1="36" x2="224" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="296" y1="36" x2="296" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="368" y1="36" x2="368" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="440" y1="36" x2="440" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><line x1="512" y1="36" x2="512" y2="272" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/><text x="4" y="30" style="fill:var(--muted);font-size:10px">logikai / szint</text><line x1="80" y1="45.0" x2="512" y2="45.0" style="stroke:var(--border);stroke-width:1;stroke-dasharray:1 3"/><text x="72" y="49.0" text-anchor="end" style="fill:var(--muted);font-size:10px">3,5 V</text><line x1="80" y1="75.0" x2="512" y2="75.0" style="stroke:var(--border);stroke-width:1;stroke-dasharray:1 3"/><text x="72" y="79.0" text-anchor="end" style="fill:var(--muted);font-size:10px">2,5 V</text><line x1="80" y1="105.0" x2="512" y2="105.0" style="stroke:var(--border);stroke-width:1;stroke-dasharray:1 3"/><text x="72" y="109.0" text-anchor="end" style="fill:var(--muted);font-size:10px">1,5 V</text><path d="M80,75.0 L152,75.0 L152,105.0 L224,105.0 L224,105.0 L296,105.0 L296,75.0 L368,75.0 L368,105.0 L440,105.0 L440,75.0 L512,75.0 " style="fill:none;stroke:var(--sig2);stroke-width:2.5"/><path d="M80,75.0 L152,75.0 L152,45.0 L224,45.0 L224,45.0 L296,45.0 L296,75.0 L368,75.0 L368,45.0 L440,45.0 L440,75.0 L512,75.0 " style="fill:none;stroke:var(--sig1);stroke-width:2.5"/><text x="192" y="45" text-anchor="middle" style="fill:var(--sig1);font-size:11px;font-weight:700">CAN_H</text><text x="192" y="122" text-anchor="middle" style="fill:var(--sig2);font-size:11px;font-weight:700">CAN_L</text><rect x="80" y="229.6" width="432" height="14.400000000000006" rx="0" style="fill:var(--warn);fill-opacity:0.18;stroke:var(--warn);stroke-width:0"/><line x1="80" y1="229.6" x2="512" y2="229.6" style="stroke:var(--warn);stroke-width:1.2;stroke-dasharray:5 3"/><line x1="80" y1="244.0" x2="512" y2="244.0" style="stroke:var(--warn);stroke-width:1.2;stroke-dasharray:5 3"/><text x="72" y="194" text-anchor="end" style="fill:var(--muted);font-size:10px">2 V</text><text x="72" y="233.6" text-anchor="end" style="fill:var(--warn);font-size:10px">0,9 V</text><text x="72" y="248.0" text-anchor="end" style="fill:var(--warn);font-size:10px">0,5 V</text><text x="72" y="266" text-anchor="end" style="fill:var(--muted);font-size:10px">0 V</text><path d="M80,262 L152,262 L152,190 L224,190 L224,190 L296,190 L296,262 L368,262 L368,190 L440,190 L440,262 L512,262 " style="fill:none;stroke:var(--sig3);stroke-width:2.5"/><text x="84" y="178" style="fill:var(--sig3);font-size:11px;font-weight:700">U_diff = CAN_H − CAN_L</text><text x="80" y="290" style="fill:var(--muted);font-size:10px">sáv 0,5–0,9 V: a vevő kimenete nincs specifikálva</text><text x="512" y="290" text-anchor="end" style="fill:var(--muted);font-size:10px">idő →</text></svg><figcaption>Idealizált (élek és lengések nélküli) jelalak az 1 0 0 1 0 1 bitsorozatra, névleges értékekkel (nagysebességű CAN). Domináns (D, logikai 0): CAN_H ≈ 3,5 V, CAN_L ≈ 1,5 V, U_diff ≈ 2 V. Recesszív (R, logikai 1): mindkét vezeték ≈ 2,5 V, U_diff ≈ 0 V. Szaggatott vonal: vevőküszöbök – U_diff ≥ 0,9 V domináns, U_diff ≤ 0,5 V recesszív; a kettő közötti sávban a vevő kimenete nincs specifikálva.</figcaption></figure>';
  var FRAME_SVG = '<figure><svg viewBox="0 0 540 350" role="img" aria-label="Standard és kiterjesztett CAN adatkeret bitmezői bitszámokkal és rögzített szintekkel" style="max-width:560px;width:100%"><text x="10" y="16" style="fill:var(--text);font-size:12px;font-weight:700">Standard adatkeret (CAN 2.0A, 11 bites ID): 44 + 8n bit</text><line x1="58" y1="38" x2="260" y2="38" style="stroke:var(--muted);stroke-width:1"/><line x1="58" y1="35" x2="58" y2="41" style="stroke:var(--muted);stroke-width:1"/><line x1="260" y1="35" x2="260" y2="41" style="stroke:var(--muted);stroke-width:1"/><text x="159.0" y="34" text-anchor="middle" style="fill:var(--muted);font-size:10px">arbitrációs mező (12 bit)</text><line x1="264" y1="38" x2="462" y2="38" style="stroke:var(--muted);stroke-width:1"/><line x1="264" y1="35" x2="264" y2="41" style="stroke:var(--muted);stroke-width:1"/><line x1="462" y1="35" x2="462" y2="41" style="stroke:var(--muted);stroke-width:1"/><text x="363.0" y="34" text-anchor="middle" style="fill:var(--muted);font-size:10px">vezérlőmező (6 bit)</text><rect x="10" y="40" width="46" height="50" rx="4" style="fill:var(--surface);stroke:var(--muted);stroke-width:1.5"/><text x="33.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">SOF</text><text x="33.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="33.0" y="85" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D</text><rect x="56" y="40" width="150" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="131.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">azonosító</text><text x="131.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">11 bit</text><text x="131.0" y="85" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="206" y="40" width="56" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="234.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">RTR</text><text x="234.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="234.0" y="85" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D</text><rect x="262" y="40" width="56" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="290.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">IDE</text><text x="290.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="290.0" y="85" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D</text><rect x="318" y="40" width="56" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="346.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">r0</text><text x="346.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="346.0" y="85" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D*</text><rect x="374" y="40" width="90" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="419.0" y="56" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">DLC</text><text x="419.0" y="71" text-anchor="middle" style="fill:var(--muted);font-size:10px">4 bit</text><text x="419.0" y="85" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><line x1="112" y1="112" x2="262" y2="112" style="stroke:var(--muted);stroke-width:1"/><line x1="112" y1="109" x2="112" y2="115" style="stroke:var(--muted);stroke-width:1"/><line x1="262" y1="109" x2="262" y2="115" style="stroke:var(--muted);stroke-width:1"/><text x="187.0" y="108" text-anchor="middle" style="fill:var(--muted);font-size:10px">CRC-mező (16 bit)</text><line x1="266" y1="112" x2="400" y2="112" style="stroke:var(--muted);stroke-width:1"/><line x1="266" y1="109" x2="266" y2="115" style="stroke:var(--muted);stroke-width:1"/><line x1="400" y1="109" x2="400" y2="115" style="stroke:var(--muted);stroke-width:1"/><text x="333.0" y="108" text-anchor="middle" style="fill:var(--muted);font-size:10px">ACK-mező (2 bit)</text><rect x="10" y="114" width="100" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig3);stroke-width:1.5"/><text x="60.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">adatmező</text><text x="60.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">0–64 bit</text><text x="60.0" y="159" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="110" y="114" width="90" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig4);stroke-width:1.5"/><text x="155.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">CRC</text><text x="155.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">15 bit</text><text x="155.0" y="159" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="200" y="114" width="64" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig4);stroke-width:1.5"/><text x="232.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">határoló</text><text x="232.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="232.0" y="159" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="264" y="114" width="74" height="50" rx="4" style="fill:var(--surface);stroke:var(--good);stroke-width:1.5"/><text x="301.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">ACK rés</text><text x="301.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="301.0" y="159" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R → D</text><rect x="338" y="114" width="64" height="50" rx="4" style="fill:var(--surface);stroke:var(--good);stroke-width:1.5"/><text x="370.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">határoló</text><text x="370.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="370.0" y="159" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="402" y="114" width="90" height="50" rx="4" style="fill:var(--surface);stroke:var(--muted);stroke-width:1.5"/><text x="447.0" y="130" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">EOF</text><text x="447.0" y="145" text-anchor="middle" style="fill:var(--muted);font-size:10px">7 bit</text><text x="447.0" y="159" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">7 × R</text><text x="10" y="192" style="fill:var(--text);font-size:12px;font-weight:700">Kiterjesztett adatkeret (CAN 2.0B, 29 bites ID): 64 + 8n bit</text><line x1="52" y1="214" x2="418" y2="214" style="stroke:var(--muted);stroke-width:1"/><line x1="52" y1="211" x2="52" y2="217" style="stroke:var(--muted);stroke-width:1"/><line x1="418" y1="211" x2="418" y2="217" style="stroke:var(--muted);stroke-width:1"/><text x="235.0" y="210" text-anchor="middle" style="fill:var(--muted);font-size:10px">arbitrációs mező (32 bit)</text><line x1="422" y1="214" x2="506" y2="214" style="stroke:var(--muted);stroke-width:1"/><line x1="422" y1="211" x2="422" y2="217" style="stroke:var(--muted);stroke-width:1"/><line x1="506" y1="211" x2="506" y2="217" style="stroke:var(--muted);stroke-width:1"/><text x="464.0" y="210" text-anchor="middle" style="fill:var(--muted);font-size:10px">vezérlőmező →</text><rect x="10" y="216" width="40" height="50" rx="4" style="fill:var(--surface);stroke:var(--muted);stroke-width:1.5"/><text x="30.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">SOF</text><text x="30.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="30.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D</text><rect x="50" y="216" width="96" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="98.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">alap-ID</text><text x="98.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">11 bit</text><text x="98.0" y="261" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="146" y="216" width="48" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="170.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">SRR</text><text x="170.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="170.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="194" y="216" width="48" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="218.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">IDE</text><text x="218.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="218.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="242" y="216" width="130" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="307.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">ID-kiterj.</text><text x="307.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">18 bit</text><text x="307.0" y="261" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="372" y="216" width="48" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig1);stroke-width:1.5"/><text x="396.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">RTR</text><text x="396.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="396.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D</text><rect x="420" y="216" width="44" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="442.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">r1</text><text x="442.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="442.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D*</text><rect x="464" y="216" width="44" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="486.0" y="232" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">r0</text><text x="486.0" y="247" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="486.0" y="261" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">D*</text><line x1="12" y1="288" x2="68" y2="288" style="stroke:var(--muted);stroke-width:1"/><line x1="12" y1="285" x2="12" y2="291" style="stroke:var(--muted);stroke-width:1"/><line x1="68" y1="285" x2="68" y2="291" style="stroke:var(--muted);stroke-width:1"/><text x="40.0" y="284" text-anchor="middle" style="fill:var(--muted);font-size:10px">← (6 bit)</text><line x1="162" y1="288" x2="298" y2="288" style="stroke:var(--muted);stroke-width:1"/><line x1="162" y1="285" x2="162" y2="291" style="stroke:var(--muted);stroke-width:1"/><line x1="298" y1="285" x2="298" y2="291" style="stroke:var(--muted);stroke-width:1"/><text x="230.0" y="284" text-anchor="middle" style="fill:var(--muted);font-size:10px">CRC-mező (16 bit)</text><line x1="302" y1="288" x2="428" y2="288" style="stroke:var(--muted);stroke-width:1"/><line x1="302" y1="285" x2="302" y2="291" style="stroke:var(--muted);stroke-width:1"/><line x1="428" y1="285" x2="428" y2="291" style="stroke:var(--muted);stroke-width:1"/><text x="365.0" y="284" text-anchor="middle" style="fill:var(--muted);font-size:10px">ACK-mező (2 bit)</text><rect x="10" y="290" width="60" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig2);stroke-width:1.5"/><text x="40.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">DLC</text><text x="40.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">4 bit</text><text x="40.0" y="335" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="70" y="290" width="90" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig3);stroke-width:1.5"/><text x="115.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">adatmező</text><text x="115.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">0–64 bit</text><text x="115.0" y="335" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="160" y="290" width="80" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig4);stroke-width:1.5"/><text x="200.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">CRC</text><text x="200.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">15 bit</text><text x="200.0" y="335" text-anchor="middle" style="fill:var(--muted);font-size:10px;font-weight:700">változó</text><rect x="240" y="290" width="60" height="50" rx="4" style="fill:var(--surface);stroke:var(--sig4);stroke-width:1.5"/><text x="270.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">határoló</text><text x="270.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="270.0" y="335" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="300" y="290" width="70" height="50" rx="4" style="fill:var(--surface);stroke:var(--good);stroke-width:1.5"/><text x="335.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">ACK rés</text><text x="335.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="335.0" y="335" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R → D</text><rect x="370" y="290" width="60" height="50" rx="4" style="fill:var(--surface);stroke:var(--good);stroke-width:1.5"/><text x="400.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">határoló</text><text x="400.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">1 bit</text><text x="400.0" y="335" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">R</text><rect x="430" y="290" width="70" height="50" rx="4" style="fill:var(--surface);stroke:var(--muted);stroke-width:1.5"/><text x="465.0" y="306" text-anchor="middle" style="fill:var(--text);font-size:11px;font-weight:700">EOF</text><text x="465.0" y="321" text-anchor="middle" style="fill:var(--muted);font-size:10px">7 bit</text><text x="465.0" y="335" text-anchor="middle" style="fill:var(--accent);font-size:10px;font-weight:700">7 × R</text></svg><figcaption>Klasszikus CAN adatkeretek bitmezői stuff bitek nélkül (CAN 2.0A és 2.0B). D = domináns, R = recesszív, „változó” = a tartalomtól függ. SOF mindig D; adatkeretben az RTR D; a kiterjesztett keretben az SRR és az IDE R, a standardban az IDE D. *Fenntartott bit (r0, r1): dominánsként küldik, a vevők mindkét értéket elfogadják. A CRC- és az ACK-határoló R. ACK rés: az adó R-t küld, minden helyesen vevő csomópont D-vel felülírja („R → D”). EOF: 7 R. Összesen standard 1 + 12 + 6 + 8n + 16 + 2 + 7 = 44 + 8n bit, kiterjesztett 1 + 32 + 6 + 8n + 16 + 2 + 7 = 64 + 8n bit; utána 3 R keretköz (intermission).</figcaption></figure>';

  // Spread correct answers over positions (authored with the correct option first).
  function rotateQuiz(qs) {
    var K = [0, 2, 1, 3, 1, 3, 2, 0];
    return qs.map(function (q, i) {
      var k = K[i % K.length], n = q.options.length, o = new Array(n);
      q.options.forEach(function (x, j) { o[(j + k) % n] = x; });
      return { q: q.q, options: o, answer: (q.answer + k) % n, explain: q.explain };
    });
  }

  // ---------------------------------------------------------------- module
  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["10"] = {
    id: "10",
    sections: [
      {
        id: "attekintes",
        title: "A CAN busz és működési elve",
        html:
          "<p>A <strong>CAN</strong> (Controller Area Network) a Bosch által kifejlesztett (1986-ban bemutatott) soros terepbusz, eredetileg járművekbe. A protokoll az adatkapcsolati réteget és a fizikai jelzést (bitidőzítés) határozza meg; a fizikai réteg legelterjedtebb változata a nagysebességű CAN (high-speed, ISO 11898-2; klasszikus CAN-nél max. 1 Mbit/s). A CAN FD adatfázisa ennél gyorsabb is lehet (pl. 5 Mbit/s-ig, ehhez megfelelő transceiver kell). Ma járművekben, ipari automatizálásban (CANopen, DeviceNet), orvosi és beágyazott/IoT rendszerekben használják.</p>" +
          "<h4>Működési elv</h4><ul>" +
          "<li><strong>Többmesteres (multi-master) busz:</strong> nincs központi vezérlő; bármely csomópont adhat, ha a busz szabad (bus idle).</li>" +
          "<li><strong>Üzenetorientált címzés:</strong> a keret azonosítója (identifier) az <em>üzenet tartalmát</em> és egyben prioritását jelöli, nem a címzett csomópontot. Minden keretet minden csomópont vesz (broadcast), és elfogadási szűréssel (acceptance filtering) dönti el, hogy szüksége van-e rá.</li>" +
          "<li><strong>Közeghozzáférés:</strong> CSMA/CR (carrier sense multiple access with collision resolution; a régebbi irodalomban CSMA/CD+AMP, arbitration on message priority): adás előtt a csomópont figyeli a buszt; ha egyszerre többen kezdenek, a bitenkénti, nem roncsoló arbitráció dönt a legmagasabb prioritású (legkisebb azonosítójú) üzenet javára.</li>" +
          "<li><strong>Fizikai réteg:</strong> két vezeték (CAN_H, CAN_L), csavart érpár, differenciális jelátvitel; két logikai buszállapot: <em>domináns</em> (logikai 0) és <em>recesszív</em> (logikai 1). A domináns felülírja a recesszívet.</li>" +
          "<li><strong>Bitkódolás:</strong> NRZ (non-return-to-zero); a szinkronizációhoz szükséges éleket a bitbeszúrás (bit stuffing) biztosítja.</li>" +
          "<li><strong>Megbízhatóság:</strong> öt hibadetektáló mechanizmus (bitfigyelés, stuff-, CRC-, forma- és ACK-ellenőrzés), hibakeret, automatikus újraküldés, hibakorlátozás (fault confinement: error-active / error-passive / bus-off).</li>" +
          "<li><strong>Klasszikus CAN:</strong> 0–8 adatbájt keretenként, legfeljebb 1 Mbit/s.</li></ul>" +
          "<h4>Négyféle keret</h4><ol><li><strong>Adatkeret</strong> (data frame): adatot visz.</li><li><strong>Távoli keret</strong> (remote frame): adott azonosítójú adatkeret küldését kéri (RTR = recesszív, nincs adatmező).</li><li><strong>Hibakeret</strong> (error frame): hiba jelzése.</li><li><strong>Túlterhelési keret</strong> (overload frame): késleltetés kérése két keret között.</li></ol>" +
          "<p>Az adat- és távoli kereteket a keretköz (interframe space) választja el az előző kerettől.</p>",
        keyPoints: [
          "Többmesteres, üzenetorientált (azonosító = tartalom + prioritás), broadcast busz.",
          "CSMA/CR: bitenkénti, nem roncsoló arbitráció; alacsonyabb ID = magasabb prioritás.",
          "Két állapot: domináns = 0 (felülír), recesszív = 1; differenciális jelátvitel CAN_H/CAN_L-en.",
          "Négy kerettípus: adat-, távoli, hiba-, túlterhelési keret; klasszikus CAN max. 8 bájt, 1 Mbit/s."
        ]
      },
      {
        id: "blokkvazlat",
        title: "Blokkvázlat: MCU – CAN controller – transceiver – busz",
        html:
          BLOCK_SVG +
          "<table><thead><tr><th></th><th>CAN controller (vezérlő)</th><th>CAN transceiver (adó-vevő)</th></tr></thead><tbody>" +
          "<tr><td>Réteg</td><td>adatkapcsolati réteg (keretezés, közeghozzáférés) + bitidőzítés</td><td>fizikai réteg, közegcsatlakozás (nagysebességű CAN)</td></tr>" +
          "<tr><td>Feladat</td><td>keret összeállítása/szétbontása, bitstuffing és destuffing, CRC számítás/ellenőrzés, ACK, arbitráció, hibadetektálás, hibakeret küldése, TEC/REC kezelése, bitszinkronizáció és mintavétel, elfogadási szűrés, üzenetpufferek</td><td>a logikai TXD jelből a buszon differenciális feszültséget hajt (domináns) vagy elengedi (recesszív); a CAN_H − CAN_L különbséget komparátorral logikai RXD jellé alakítja</td></tr>" +
          "<tr><td>Interfész</td><td>MCU felé: belső busz / regiszterek (integrált), vagy SPI (pl. MCP2515); transceiver felé: TXD, RXD</td><td>controller felé: TXD, RXD (logikai szint); busz felé: CAN_H, CAN_L</td></tr>" +
          "<tr><td>Példák</td><td>MCU-ba integrált (pl. STM32 bxCAN/FDCAN, ESP32 TWAI) vagy önálló (MCP2515)</td><td>TJA1050/TJA1051, MCP2551/MCP2562, SN65HVD230 (3,3 V)</td></tr>" +
          "</tbody></table>" +
          "<ul><li>A TXD = 0 domináns, a TXD = 1 recesszív buszállapotot eredményez.</li>" +
          "<li>Az <strong>RXD mindig a busz tényleges állapotát</strong> adja vissza, a saját adás közben is. A controller ebből végzi a bitfigyelést (bit monitoring): az arbitráció, az ACK és a bithiba felismerése erre épül.</li>" +
          "<li>Tipikus transceiver-többletfunkciók (típusfüggő): rövidzár- és túlmelegedés-védelem, TXD domináns időtúllépés (dominant time-out; a beragadt TXD nem blokkolhatja a buszt), meredekség-szabályozás (EMC), készenléti mód buszról ébresztéssel.</li>" +
          "<li>A transceiver nem ismeri a protokollt: nem tud keretről, CRC-ről vagy azonosítóról.</li></ul>" +
          "<h4>A transceiver belső felépítése (elvi rajz)</h4>" + XCVR_SVG,
        keyPoints: [
          "Controller = protokoll (keretezés, stuffing, CRC, ACK, arbitráció, hibakezelés, bitidőzítés).",
          "Transceiver = fizikai réteg: TXD → CAN_H/CAN_L, CAN_H − CAN_L → RXD.",
          "Az RXD a saját adás alatt is visszaolvassa a buszt – erre épül az arbitráció és a bitfigyelés."
        ]
      },
      {
        id: "differencialis",
        title: "Differenciális jelátvitel, domináns és recesszív állapot",
        html:
          "<p>A CAN két vezetéken, <strong>differenciálisan</strong> visz át: a bitértéket nem egy vezeték földhöz mért feszültsége, hanem a <code>U_diff = U_CAN_H − U_CAN_L</code> különbség hordozza. A két ér csavart érpár, így egy külső zavar mindkét érben (közel) azonos feszültséget indukál: ez a <strong>közös módusú</strong> (common-mode) zavar, amely a kivonásnál kiesik. A két érben ellentétes irányú áramok mágneses tere is nagyrészt kioltja egymást, ezért a busz kevésbé sugároz. A vevő emellett a csomópontok közötti, néhány voltos földpotenciál-eltérést is tűri.</p>" +
          "<table><thead><tr><th>Állapot</th><th>Logikai érték</th><th>CAN_H</th><th>CAN_L</th><th>U_diff</th><th>Ki hajtja?</th></tr></thead><tbody>" +
          "<tr><td><strong>Domináns</strong></td><td>0</td><td>≈ 3,5 V</td><td>≈ 1,5 V</td><td>≈ 2 V (adó: 1,5–3,0 V 60 Ω terhelésen)</td><td>az adó aktívan: CAN_H a táp, CAN_L a föld felé</td></tr>" +
          "<tr><td><strong>Recesszív</strong></td><td>1</td><td>≈ 2,5 V</td><td>≈ 2,5 V</td><td>≈ 0 V</td><td>senki: a vonalakat belső ellenállások ≈ 2,5 V-ra (V<sub>CC</sub>/2) állítják, a lezárás a különbséget 0-ra húzza</td></tr>" +
          "</tbody></table>" +
          "<p>Névleges értékek nagysebességű (high-speed) CAN-nél, 5 V-os transceiverrel. A vevő döntési küszöbei: <strong>U_diff ≥ 0,9 V → domináns</strong>, <strong>U_diff ≤ 0,5 V → recesszív</strong>; a 0,5 V és 0,9 V közötti sávban a vevő kimenete nincs specifikálva (domináns és recesszív is lehet). A vevő hiszterézise ettől külön transceiver-paraméter (típusfüggő), amely ezen a sávon belül helyezkedik el.</p>" +
          WAVE_SVG +
          "<p><em>Kontextus (nem a high-speed CAN része):</em> a kis sebességű, hibatűrő (low-speed, fault-tolerant) CAN (<strong>ISO 11898-3</strong>) külön fizikai réteg: legfeljebb 125 kbit/s, más feszültségszintekkel és lezárással, és egy vezeték szakadása vagy zárlata esetén is tovább működik (egyvezetékes üzemben). Az ebben a témában megadott szintek és küszöbök a nagysebességű CAN-re (ISO 11898-2) vonatkoznak.</p>" +
          "<h4>A domináns felülírja a recesszívet (huzalozott ÉS, wired-AND)</h4>" +
          "<p>Mivel a recesszív állapotot senki sem hajtja, egyetlen domináns adó is domináns állapotba viszi a buszt, rövidzár-jellegű konfliktus nélkül. Logikai 0 = domináns esetén a busz értéke az összes adott bit <strong>ÉS</strong> kapcsolata:</p>" +
          "<table><thead><tr><th>A adja</th><th>B adja</th><th>Busz</th></tr></thead><tbody><tr><td>0 (D)</td><td>0 (D)</td><td>0 (D)</td></tr><tr><td>0 (D)</td><td>1 (R)</td><td>0 (D)</td></tr><tr><td>1 (R)</td><td>0 (D)</td><td>0 (D)</td></tr><tr><td>1 (R)</td><td>1 (R)</td><td>1 (R)</td></tr></tbody></table>" +
          "<p>Erre épül az arbitráció, az ACK (bármely vevő domináns bitje felülírja az adó recesszív bitjét) és az aktív hibajelző (6 domináns bit mindenkinél látszik).</p>" +
          "<p><strong>Szkóp:</strong> állíts be bitmintát, adj közös módusú zajt – a CAN_H és CAN_L együtt mozog, de U_diff tiszta marad. Ha a zaj csak az egyik eren jelenik meg (nem csavart, rosszul vezetett ér), a különbség is elromlik.</p>",
        widget: scopeWidget,
        keyPoints: [
          "Domináns (0): CAN_H ≈ 3,5 V, CAN_L ≈ 1,5 V, U_diff ≈ 2 V; recesszív (1): mindkettő ≈ 2,5 V, U_diff ≈ 0 V.",
          "Vevő: U_diff ≥ 0,9 V domináns, ≤ 0,5 V recesszív (nagysebességű CAN).",
          "Közös módusú zaj mindkét érben azonos → a különbségből kiesik (csavart érpár).",
          "Domináns felülírja a recesszívet: a busz a küldött bitek ÉS kapcsolata (wired-AND)."
        ]
      },
      {
        id: "topologia",
        title: "Busztopológia és lezáró-ellenállások",
        html:
          "<ul><li><strong>Lineáris busz</strong> (line topology): egyetlen fő vezeték, a csomópontok rövid <strong>leágazásokon</strong> (stub) csatlakoznak. A leágazás minél rövidebb legyen; 1 Mbit/s-nál az ajánlott hossz kb. 0,3 m. Csillag- és gyűrűs elrendezés nagy sebességen nem ajánlott, mert impedancia-ugrásokat és reflexiókat okoz.</li>" +
          "<li><strong>Lezárás:</strong> a busz <em>mindkét fizikai végén</em> egy-egy 120 Ω-os ellenállás köti össze a CAN_H és CAN_L vezetéket. Ez illeszkedik a kábel ≈ 120 Ω-os hullámimpedanciájához (characteristic impedance), így a vezeték végén nem keletkezik <strong>reflexió</strong>. Lezáratlan vagy rosszul lezárt vezetéken a jel visszaverődik, és a reflexiók a mintavételi pontig sem csillapodnak le – bithibák lesznek.</li>" +
          "<li>A lezárás a <strong>recesszív állapotot</strong> is biztosítja: a domináns bit után kisüti a busz kapacitását, így U_diff gyorsan 0 V közelébe esik. Egyben ez a 60 Ω a meghajtó névleges terhelése.</li>" +
          "<li>Eredő: két 120 Ω párhuzamosan <strong>60 Ω</strong>. Ellenőrzés: kikapcsolt buszon CAN_H–CAN_L között ohmmérővel 60 Ω ≈ helyes; 120 Ω ≈ hiányzik egy lezárás (vagy szakadás); ≈ 40 Ω ≈ eggyel több lezárás van. A 60 Ω szükséges, de nem elégséges: egy véglezárás és egy busz közepére tett lezárás is 60 Ω-ot ad, a lezáratlan végen mégis reflexió lesz – a két ellenállásnak a busz két <em>végén</em> kell lennie.</li>" +
          "<li>Változat: <strong>osztott lezárás</strong> (split termination): 2 × 60 Ω sorban, a középpont kondenzátoron (tipikusan 4,7 nF) át a földre – a közös módusú zajt szűri (EMC).</li>" +
          "<li>A busz közbülső csomópontjaiban <strong>nincs</strong> lezárás.</li></ul>",
        widget: topologyWidget,
        keyPoints: [
          "Lineáris busz, rövid leágazások; csillag/gyűrű nagy sebességen reflexiót okoz.",
          "120 Ω mindkét végen (kábel-hullámimpedancia ≈ 120 Ω) → nincs reflexió; eredő 60 Ω.",
          "Kikapcsolt buszon CAN_H–CAN_L: 60 Ω jó, 120 Ω egy hiányzik, 40 Ω eggyel több.",
          "A lezárás húzza vissza a buszt recesszívbe (U_diff → 0)."
        ]
      },
      {
        id: "sebesseg-hossz",
        title: "Kommunikációs sebesség és vezetékhossz",
        html:
          "<p>Az arbitráció és az ACK csak akkor működik, ha egy biten belül, a <strong>mintavételi pont előtt</strong> minden csomópont ugyanazt a buszállapotot látja. A legtávolabbi csomópont domináns bitjének vissza kell érnie az adóhoz: a jelnek oda-vissza be kell járnia a buszt. Így a kritikus idő a <strong>hurokkésleltetés</strong>:</p>" +
          "<p><code>t_kör ≈ 2 · (t_kábel + t_csomópont)</code>, ahol a kábelben a terjedés kb. <strong>5 ns/m</strong> (a fénysebesség ≈ 2/3-a), t_csomópont pedig egy csomópont egyirányú késleltetése (transceiver adó- és vevőága + controller).</p>" +
          "<p>A bitidőt a controller időkvantumokra (time quantum, tq) osztja: <strong>Sync_Seg</strong> (1 tq, ide várjuk az élt), <strong>Prop_Seg</strong> (a hurokkésleltetést kompenzálja: <code>t_Prop_Seg ≥ 2 · (t_kábel + t_csomópont)</code>), <strong>Phase_Seg1</strong> és <strong>Phase_Seg2</strong> (újraszinkronizáláskor nyújtható/rövidíthető). A <strong>mintavételi pont</strong> a Phase_Seg1 végén van. A bitidő tq-számának legalább 8 és 25 között programozhatónak kell lennie.</p>" +
          "<p>Mivel a hurokkésleltetésnek a bitidő egy részébe (a Prop_Seg-be) kell beleférnie, <strong>a bitsebesség és a maximális vezetékhossz szorzata közel állandó</strong>: kétszeres sebesség ≈ fele akkora hossz.</p>" +
          "<h4>Számolt példa (a lenti interaktív ábra modellje)</h4>" +
          "<p>Feltevések: 16 tq-s bitidő = Sync 1 + Prop 9 + Phase1 3 + Phase2 3 (mintavétel 13/16 ≈ 81%-nál; a Phase_Seg2 = max(Phase_Seg1, IPT) szabály teljesül; Prop_Seg = 9/16 · t_bit); kábel ≈ 5 ns/m; t_csomópont = 150 ns <em>példaérték</em> (hurokban 2 × 150 ns = 300 ns; valójában típusfüggő). Feltétel: <code>2 · (5 ns/m · L + 150 ns) ≤ t_Prop_Seg</code>, azaz <code>L ≤ (t_Prop_Seg / 2 − 150 ns) / (5 ns/m)</code>.</p>" +
          "<table><thead><tr><th>Bitsebesség</th><th>t_Prop_Seg</th><th>Max. hossz (modell)</th></tr></thead><tbody>" +
          "<tr><td>1 Mbit/s</td><td>562,5 ns</td><td>≈ 26 m</td></tr><tr><td>500 kbit/s</td><td>1125 ns</td><td>≈ 82 m</td></tr><tr><td>250 kbit/s</td><td>2250 ns</td><td>≈ 195 m</td></tr><tr><td>125 kbit/s</td><td>4500 ns</td><td>≈ 420 m</td></tr><tr><td>50 kbit/s</td><td>11 250 ns</td><td>≈ 1095 m</td></tr><tr><td>10 kbit/s</td><td>56 250 ns</td><td>≈ 5595 m</td></tr></tbody></table>" +
          "<h4>Gyakorlati irányelv (ökölszabály – nem a fenti modell eredménye)</h4>" +
          "<table><thead><tr><th>Bitsebesség</th><th>Max. buszhossz (ökölszabály)</th></tr></thead><tbody>" +
          "<tr><td>1 Mbit/s</td><td>≈ 40 m (egyes ajánlások, pl. CANopen: 25 m)</td></tr><tr><td>500 kbit/s</td><td>≈ 100 m</td></tr><tr><td>250 kbit/s</td><td>≈ 250 m</td></tr><tr><td>125 kbit/s</td><td>≈ 500 m</td></tr><tr><td>50 kbit/s</td><td>≈ 1 km</td></tr><tr><td>10 kbit/s</td><td>≈ 5 km</td></tr></tbody></table>" +
          "<p>Ezek <em>tájékoztató ökölszabály-értékek</em> (gyakorlati ajánlások), nem szigorúan rögzített határok; a pontos érték a transceiver késleltetésétől, a bitidőzítéstől, a kábeltől és a leágazásoktól függ. Nagy távolságon a kábel ellenállása és csillapítása is korlátoz.</p>",
        widget: speedWidget,
        keyPoints: [
          "A hurokkésleltetésnek bele kell férnie a Prop_Seg-be: t_Prop_Seg ≥ 2·(t_kábel + t_csomópont) (arbitráció, ACK).",
          "Bitsebesség × buszhossz ≈ állandó: 1 Mbit/s ~40 m, 500 kbit/s ~100 m, 125 kbit/s ~500 m (ökölszabály).",
          "Bitidő = Sync_Seg + Prop_Seg + Phase_Seg1 + Phase_Seg2; mintavétel a Phase_Seg1 végén."
        ]
      },
      {
        id: "adatkeret",
        title: "A CAN adatkeret felépítése",
        html:
          "<table><thead><tr><th>Mező</th><th>Bitek</th><th>Szerep</th></tr></thead><tbody>" +
          "<tr><td>SOF (Start of Frame)</td><td>1 (D)</td><td>keret kezdete; az éle szinkronizálja (hard sync) a csomópontokat</td></tr>" +
          "<tr><td>Arbitrációs mező</td><td>standard: 11 ID + RTR = 12; kiterjesztett: 11 ID + SRR + IDE + 18 ID + RTR = 32</td><td>azonosító (tartalom, prioritás) és RTR (adat- vagy távoli keret)</td></tr>" +
          "<tr><td>Vezérlőmező (control field)</td><td>6: standard: IDE, r0, DLC(4); kiterjesztett: r1, r0, DLC(4)</td><td>formátum (IDE), fenntartott bitek, adathossz (DLC)</td></tr>" +
          "<tr><td>Adatmező</td><td>0–64 (0–8 bájt)</td><td>hasznos adat, MSB elöl</td></tr>" +
          "<tr><td>CRC mező</td><td>15 + 1 határoló (R)</td><td>hibadetektálás</td></tr>" +
          "<tr><td>ACK mező</td><td>ACK rés + ACK határoló (R) = 2</td><td>nyugtázás: helyes vétel esetén a vevők dominánst írnak az ACK résbe</td></tr>" +
          "<tr><td>EOF (End of Frame)</td><td>7 (R)</td><td>keret vége</td></tr>" +
          "<tr><td>Keretköz – intermission</td><td>3 (R)</td><td>keretek elválasztása (nem a keret része)</td></tr>" +
          "</tbody></table>" +
          "<ul><li>Bitszám stuff bitek nélkül (SOF-tól EOF-ig): <strong>standard 44 + 8n</strong>, <strong>kiterjesztett 64 + 8n</strong> bit, ahol n az adatbájtok száma. 8 bájttal: 108, illetve 128 bit.</li>" +
          "<li>Bitstuffing csak a SOF-tól a CRC-szekvencia végéig van; legrosszabb esetben 8 bájtos standard keret: 108 + 24 stuff = 132 bit (+3 IFS = 135), kiterjesztett: 128 + 29 = 157 bit (+3 = 160).</li>" +
          "<li><strong>RTR</strong>: adatkeretben domináns, távoli keretben recesszív. A távoli keretnek nincs adatmezője; DLC-je a kért adat hossza.</li>" +
          "<li><strong>DLC</strong>: 4 bit; klasszikus CAN-ben 0–8 bájt. 8 bájtnál több adat nem küldhető; a 9–15 értékek is 8 bájtot jelentenek.</li>" +
          "<li>A fenntartott bitek (r0, r1) dominánsként küldendők, a vevők mindkét értéket elfogadják. (CAN FD-ben a standard keret r0 helyén az FDF bit áll.)</li>" +
          "<li>Rögzített formájú mezők (fixed form): CRC határoló, ACK határoló, EOF – itt tilos a domináns bit (formahiba).</li>" +
          "<li>Kivétel: az EOF <strong>utolsó (7.) bitjében</strong> észlelt domináns bit a <strong>vevők</strong> számára nem formahiba. A vevő ilyenkor nem jelez formahibát: elfogadja a keretet, és túlterhelési keretet kezd.</li></ul>" +
          FRAME_SVG +
          "<p><strong>Keretépítő:</strong> állítsd be az azonosítót, a típust és az adatot, majd lépj végig a mezőkön. A CRC valódi CRC-15 számítás, a stuff bitek narancssárgák.</p>",
        widget: frameWidget,
        keyPoints: [
          "SOF | arbitráció (ID + RTR) | vezérlő (IDE, r0, DLC) | adat 0–8 B | CRC 15 + határoló | ACK rés + határoló | EOF 7 R | IFS 3 R.",
          "Stuff bitek nélkül: standard 44 + 8n, kiterjesztett 64 + 8n bit.",
          "RTR domináns = adatkeret, recesszív = távoli keret (nincs adatmező).",
          "Stuffing: SOF-tól a CRC-szekvencia végéig; határolók, ACK, EOF rögzített formájúak."
        ]
      },
      {
        id: "azonositok",
        title: "Szabványos és kiterjesztett azonosító",
        html:
          "<table><thead><tr><th></th><th>Szabványos (standard, CAN 2.0A)</th><th>Kiterjesztett (extended, CAN 2.0B)</th></tr></thead><tbody>" +
          "<tr><td>Azonosító</td><td>11 bit (2<sup>11</sup> = 2048 kód)</td><td>29 bit = 11 bit alap ID + 18 bit kiterjesztés (2<sup>29</sup> ≈ 537 millió kód)</td></tr>" +
          "<tr><td>Arbitrációs mező</td><td>ID(11) + RTR</td><td>ID(11) + SRR + IDE + ID(18) + RTR</td></tr>" +
          "<tr><td>IDE bit</td><td>domináns (a vezérlőmezőben)</td><td>recesszív (az arbitrációs mezőben)</td></tr>" +
          "<tr><td>Vezérlőmező</td><td>IDE, r0, DLC</td><td>r1, r0, DLC</td></tr>" +
          "<tr><td>Hossz (n bájt, stuff nélkül)</td><td>44 + 8n bit</td><td>64 + 8n bit</td></tr></tbody></table>" +
          "<ul><li>Az <strong>SRR</strong> (Substitute Remote Request) recesszív bit a standard RTR helyén áll, az <strong>IDE</strong> recesszív értéke jelzi a kiterjesztett formátumot.</li>" +
          "<li><strong>Azonos alap-ID esetén a standard keret nyer</strong> a kiterjesztett ellen: a standard adatkeret domináns RTR-je az SRR (recesszív) ellen nyer; standard távoli keretnél (RTR recesszív) a döntés az IDE biten születik, ahol a standard domináns.</li>" +
          "<li>Azonos azonosítónál az <strong>adatkeret nyer a távoli keret ellen</strong> (RTR domináns vs. recesszív).</li>" +
          "<li>Egy adott azonosítójú adatkeretet a hálózatban <strong>csak egy csomópont</strong> küldhet, különben az arbitráció nem dönt, és a különböző adatbitek bithibát okoznak.</li>" +
          "<li>A CAN 2.0A formátumban a 7 legfelső ID-bit nem lehet mind recesszív (így 2032 standard ID használható).</li>" +
          "<li>Kompatibilitás: a „2.0B aktív” controller mindkét formátumot küldi és veszi; a „2.0B passzív” a kiterjesztett kereteket hiba nélkül figyelmen kívül hagyja; egy csak 2.0A-t ismerő régi controller a kiterjesztett keretre hibát jelez.</li></ul>",
        keyPoints: [
          "Standard: 11 bites ID; kiterjesztett: 29 bit = 11 + 18, közte SRR és IDE (recesszív).",
          "IDE domináns = standard, recesszív = kiterjesztett.",
          "Azonos alap-ID: a standard keret nyer; azonos ID: az adatkeret nyer a távoli keret ellen."
        ]
      },
      {
        id: "arbitracio",
        title: "Prioritásalapú, bitenkénti arbitráció",
        html:
          "<ol><li>A busz szabad; ha több csomópont egyszerre kezd adni, mindegyik elküldi a SOF-ot (közös hard sync).</li>" +
          "<li>Ezután bitenként, MSB-vel kezdve küldik az arbitrációs mezőt (azonosító + RTR; kiterjesztettnél SRR, IDE is), és <strong>minden bit után visszaolvassák a buszt</strong> (RXD).</li>" +
          "<li>A busz a wired-AND miatt dominánsat mutat, ha bárki dominánst küld. Aki <strong>recesszívet küldött, de dominánst olvasott</strong>, elvesztette az arbitrációt: azonnal abbahagyja az adást, és vevőként folytatja.</li>" +
          "<li>A végén egyetlen adó marad – a <strong>legkisebb azonosítójú</strong> (a legtöbb vezető 0 bit), azaz a legmagasabb prioritású üzenet. A vesztesek a busz felszabadulása után automatikusan újra próbálkoznak.</li></ol>" +
          "<ul><li><strong>Nem roncsoló</strong> (non-destructive): a nyertes kerete sértetlen, nincs újraküldés és nincs elveszett busz-idő – ellentétben pl. az Ethernet CSMA/CD ütközésével.</li>" +
          "<li>Az <strong>arbitrációs mezőben</strong> a „recesszívet küldtem, dominánst láttam” <strong>nem bithiba</strong>, hanem az arbitráció elvesztése.</li>" +
          "<li>Az <strong>ACK résben</strong> ugyanez a helyzet a <strong>normális nyugta</strong> (egy vevő helyesen vette a keretet) – ez nem arbitrációvesztés, és nem is hiba; az adó folytatja a keretet.</li>" +
          "<li>A legmagasabb prioritású üzenet késleltetése korlátos (determinisztikus); nagy buszterhelésnél az alacsony prioritású üzenetek sokáig várhatnak (kiéheztetés).</li>" +
          "<li>A működés feltétele, hogy a bit oda-vissza terjedése beleférjen a bitidőbe (lásd: sebesség és vezetékhossz).</li></ul>",
        widget: arbitrationWidget,
        keyPoints: [
          "Mindenki adja az azonosítót MSB-től, és visszaolvassa a buszt.",
          "Recesszívet küldött, dominánst olvasott → vesztett, vevővé válik.",
          "Legkisebb ID = legmagasabb prioritás; a nyertes kerete sértetlen (nem roncsoló)."
        ]
      },
      {
        id: "crc-ack",
        title: "A CRC és az ACK szerepe",
        html:
          "<h4>CRC (ciklikus redundancia-ellenőrzés)</h4><ul>" +
          "<li>15 bites CRC-szekvencia, generátorpolinom: <code>x¹⁵ + x¹⁴ + x¹⁰ + x⁸ + x⁷ + x⁴ + x³ + 1</code> (0x4599).</li>" +
          "<li>A SOF, az arbitrációs, a vezérlő- és az adatmező <strong>destuffolt</strong> bitjeiből számolják; az adó elküldi, minden vevő újraszámolja és összeveti.</li>" +
          "<li>Eltérés = <strong>CRC hiba</strong>: a vevő ilyenkor nem nyugtáz (recesszív marad az ACK résben), és a hibakeretet az ACK határolót követő bitben kezdi.</li>" +
          "<li>A CRC mezőt a CRC határoló (1 recesszív bit) zárja.</li>" +
          "<li>A CAN hibadetektálása együttesen: minden globális hibát és az adó minden lokális hibáját felismeri, egy üzenetben legfeljebb 5 véletlenszerűen elhelyezkedő hibás bitet, 15-nél rövidebb hibacsomót (burst) és bármely páratlan számú bithibát; a fel nem ismert hibás üzenet maradék valószínűsége kisebb, mint az üzenethiba-arány × 4,7·10⁻¹¹.</li></ul>" +
          "<h4>ACK (nyugtázás)</h4>" +
          "<table><thead><tr><th></th><th>CRC határoló</th><th>ACK rés</th><th>ACK határoló</th></tr></thead><tbody>" +
          "<tr><td>Adó küldi</td><td>R</td><td>R</td><td>R</td></tr><tr><td>Helyesen vevő csomópont</td><td>R</td><td><strong>D</strong></td><td>R</td></tr><tr><td>Busz</td><td>R</td><td><strong>D</strong></td><td>R</td></tr></tbody></table>" +
          "<ul><li>Bármely csomópont, amely a keretet <strong>helyesen vette</strong> (CRC egyezik), dominánst ír az ACK résbe – függetlenül attól, hogy az üzenetre szüksége van-e (szűréstől függetlenül).</li>" +
          "<li>Az ACK azt jelenti: <em>legalább egy</em> csomópont helyesen vette – nem azt, hogy mindenki. Ha egy <strong>error-active</strong> vevő hibát talál, aktív hibajelzőjével (6 domináns bit) mindenki számára érvénytelenné teszi a keretet (globális konzisztencia), és az adó újraküld. Egy <strong>error-passive</strong> vevő passzív hibajelzője (6 recesszív bit) ezt nem teszi meg: a többiek nem látják, számukra a keret érvényes maradhat.</li>" +
          "<li>Ha az adó az ACK résben nem lát dominánst: <strong>ACK hiba</strong> → hibakeret, TEC nő, újraküldés (pl. egyedül van a buszon, vagy szakadt a vezeték).</li>" +
          "<li>Az ACK rést két recesszív bit fogja közre: a CRC határoló és az ACK határoló.</li></ul>",
        keyPoints: [
          "CRC-15 (x¹⁵+x¹⁴+x¹⁰+x⁸+x⁷+x⁴+x³+1) a SOF…adatmező destuffolt bitjein.",
          "CRC hiba esetén a hibakeret az ACK határoló utáni bitben indul.",
          "ACK: az adó recesszívet küld, bármely helyesen vevő csomópont dominánssal felülírja.",
          "Nincs domináns ACK → ACK hiba (az adó észleli)."
        ]
      },
      {
        id: "bitstuffing",
        title: "Bitbeszúrás (bit stuffing)",
        html:
          "<ul><li>Szabály: <strong>5 azonos értékű egymást követő bit után az adó egy ellentétes értékű stuff bitet szúr be</strong>. A stuff bit maga is beleszámít a következő azonos sorozatba.</li>" +
          "<li>A vevő 5 azonos bit után a következő bitet stuff bitként eldobja. Ha az is azonos lenne (6 azonos bit), az <strong>stuff hiba</strong>.</li>" +
          "<li>Érvényessége: adat- és távoli keretben a <strong>SOF-tól a CRC-szekvencia végéig</strong>. A CRC határoló, az ACK mező és az EOF rögzített formájú, ott nincs stuffing; a hiba- és túlterhelési keret sem stuffolt.</li>" +
          "<li>Célja: <strong>elég él</strong> a vevők újraszinkronizálásához (NRZ kódolásnál hosszú azonos sorozatban nincs él), valamint a 6 azonos bit így „tilos” mintává válik – ezt használja ki az aktív hibajelző (6 domináns bit).</li>" +
          "<li>Legrosszabb esetben minden 4. bit után kell stuff bit (a stuff bit maga indítja a következő sorozatot): ezért 8 bájtos standard keretben legfeljebb 24 stuff bit lehet.</li></ul>",
        widget: stuffingWidget,
        keyPoints: [
          "5 azonos bit után ellentétes stuff bit; 6 azonos bit = stuff hiba.",
          "Stuffing: SOF-tól a CRC-szekvencia végéig; EOF, határolók, ACK nem stuffoltak.",
          "Cél: elég él a szinkronizációhoz, és a 6 azonos bit hibajelzőként használható."
        ]
      },
      {
        id: "hibakeret",
        title: "Hibatípusok és a hibakeret",
        html:
          "<table><thead><tr><th>Hibatípus</th><th>Mikor?</th><th>Ki észleli?</th></tr></thead><tbody>" +
          "<tr><td><strong>Bithiba</strong> (bit error)</td><td>a küldött és a visszaolvasott bit eltér. Kivétel: recesszívet küld, dominánst lát az arbitrációs mezőben (arbitrációvesztés) vagy az ACK résben (nyugta); illetve passzív hibajelző küldése közben</td><td>az adó (bármely éppen bitet küldő csomópont)</td></tr>" +
          "<tr><td><strong>Stuff hiba</strong></td><td>6 azonos bit egymás után a stuffolt tartományban</td><td>minden csomópont</td></tr>" +
          "<tr><td><strong>CRC hiba</strong></td><td>a számolt CRC nem egyezik a vett CRC-vel</td><td>a vevők</td></tr>" +
          "<tr><td><strong>Formahiba</strong> (form error)</td><td>rögzített formájú mezőben (CRC határoló, ACK határoló, EOF) érvénytelen (domináns) bit; a vevőnél kivétel az EOF utolsó bitje</td><td>minden csomópont</td></tr>" +
          "<tr><td><strong>ACK hiba</strong></td><td>az ACK résben nincs domináns bit</td><td>az adó</td></tr></tbody></table>" +
          "<h4>A hibakeret (error frame)</h4><ul>" +
          "<li>Két része: <strong>hibajelző</strong> (error flag) és <strong>hiba-határoló</strong> (error delimiter, 8 recesszív bit).</li>" +
          "<li><strong>Aktív hibajelző</strong> (error-active csomópont): <strong>6 domináns bit</strong>. Szándékosan megsérti a stuffing-szabályt (vagy a rögzített formát), ezért minden más csomópont is hibát észlel és a saját hibajelzőjét küldi – a hiba így globálissá válik. A jelzők egymásra/egymás után kerülnek: a buszon <strong>6–12 bit</strong> domináns szakasz látszik.</li>" +
          "<li><strong>Passzív hibajelző</strong> (error-passive csomópont): <strong>6 recesszív bit</strong> – mások forgalmát nem rontja el; akkor teljes, ha a csomópont 6 egymást követő azonos polaritású bitet észlelt.</li>" +
          "<li><strong>Hiba-határoló</strong>: a jelző után mindenki recesszívet küld, és miután recesszív bitet észlel, még 7-et: a buszon összesen 8 recesszív bit.</li>" +
          "<li>Időzítés: a hibajelző a hiba észlelését követő bitben indul; <strong>CRC hiba esetén</strong> az ACK határolót követő bitben.</li>" +
          "<li>A hibás keretet mindenki eldobja; az adó <strong>automatikusan újraküldi</strong>.</li></ul>",
        widget: timelineWidget(["local", "global", "passive"]),
        keyPoints: [
          "5 hibatípus: bit, stuff, CRC, forma, ACK (bit- és ACK hibát az adó észlel, CRC hibát a vevő).",
          "Hibakeret = hibajelző + 8 recesszív hiba-határoló.",
          "Aktív jelző 6 D (a buszon a szuperpozíció 6–12 bit), passzív jelző 6 R.",
          "Hiba után az adó automatikusan újraküldi a keretet."
        ]
      },
      {
        id: "hibaallapotok",
        title: "Hibaszámlálók és hibaállapotok (fault confinement)",
        html:
          "<p>Minden csomópont két számlálót vezet: <strong>TEC</strong> (Transmit Error Counter) és <strong>REC</strong> (Receive Error Counter). Céljuk, hogy egy tartósan hibás csomópont ne béníthassa meg a buszt: a számlálók alapján a csomópont fokozatosan kivonja magát a forgalomból.</p>" +
          "<table><thead><tr><th>Állapot</th><th>Feltétel</th><th>Viselkedés</th></tr></thead><tbody>" +
          "<tr><td><strong>Error-active</strong></td><td>TEC ≤ 127 és REC ≤ 127</td><td>normál működés; hibánál <em>aktív</em> hibajelzőt (6 D) küld</td></tr>" +
          "<tr><td><strong>Error-passive</strong></td><td>TEC ≥ 128 vagy REC ≥ 128</td><td>részt vesz a forgalomban, de csak <em>passzív</em> hibajelzőt (6 R) küldhet; adás után 8 recesszív bit „felfüggesztés” (suspend transmission) a következő adás előtt</td></tr>" +
          "<tr><td><strong>Bus-off</strong></td><td>TEC ≥ 256</td><td>nem ad és nem nyugtáz, lekapcsolódik a buszról; 128-szor 11 egymást követő recesszív bit megfigyelése után (nem 1408 egymást követő bit) (controllertől függően automatikusan vagy szoftveres kérésre) újra error-active, TEC = REC = 0</td></tr></tbody></table>" +
          "<h4>A számlálók fő szabályai</h4><ul>" +
          "<li>Vevő hibát észlel: REC +1; ha a saját hibajelzője utáni első bit domináns: REC +8.</li>" +
          "<li>Adó hibajelzőt küld: TEC +8. Kivételek: error-passive adó ACK hibája, ha a passzív hibajelző alatt nem lát domináns bitet; illetve stuff hiba az arbitráció alatt, ha egy recesszív stuff bitet dominánsnak olvas vissza.</li>" +
          "<li>Bithiba saját aktív hibajelző vagy túlterhelésjelző küldése közben: adónál TEC +8, vevőnél REC +8.</li>" +
          "<li>Sikeres adás: TEC −1; sikeres vétel: REC −1 (ha REC > 127 volt, 119 és 127 közé áll).</li>" +
          "<li>A REC egyedül nem visz bus-off állapotba, csak error-passive-ba.</li></ul>" +
          "<p>Következmény: az adási hiba 8-szor „drágább”, mint a vételi, így a hibát okozó adó jut előbb passzív, majd bus-off állapotba. A kivétel miatt a buszon <strong>egyedül maradt</strong> csomópont (nincs ACK) csak error-passive lesz, nem bus-off. A kb. 96 feletti számlálóérték erősen zavart buszra utal; sok controller ezt figyelmeztetésként (error warning) jelzi.</p>",
        widget: errorStateWidget,
        keyPoints: [
          "Error-active: TEC és REC ≤ 127; error-passive: TEC vagy REC ≥ 128; bus-off: TEC ≥ 256.",
          "Adási hiba TEC +8, vételi hiba REC +1; sikeres adás/vétel −1.",
          "Bus-off-ból: 128-szor 11 egymást követő recesszív bit után vissza error-active-ba (számlálók 0).",
          "Error-passive: csak passzív (6 R) hibajelző, adás után 8 bit felfüggesztés."
        ]
      },
      {
        id: "tulterheles",
        title: "Túlterhelési keret (overload frame)",
        html:
          "<ul><li>Felépítése a hibakeretéhez hasonló: <strong>túlterhelésjelző</strong> (overload flag, <strong>6 domináns bit</strong>) + <strong>túlterhelés-határoló</strong> (overload delimiter, <strong>8 recesszív bit</strong>). A többi csomópont is túlterhelésjelzővel válaszol, így a jelzők itt is egymásra kerülhetnek.</li>" +
          "<li>Kiváltó okok:<ol><li>a vevő belső állapota miatt késleltetést kér a következő adat- vagy távoli keret előtt;</li><li>domináns bitet észlel az intermission első vagy második bitjében;</li><li>domináns bitet észlel a hiba- vagy túlterhelés-határoló utolsó (8.) bitjében.</li></ol></li>" +
          "<li>Csak <strong>keretek között</strong> léphet fel: az 1. eset csak az intermission első bitjében indulhat, a 2–3. esetben a jelző a domináns bit észlelése utáni bitben kezdődik. A következő adat- vagy távoli keret késleltetésére legfeljebb két túlterhelési keret generálható.</li>" +
          "<li>A hibakerettel ellentétben <strong>nem teszi érvénytelenné</strong> az előző keretet, nem okoz újraküldést, és önmagában nem növeli a hibaszámlálókat – csak késlelteti a következő keretet.</li>" +
          "<li>Gyakorlati megjegyzés: a mai, gyors controllerek az 1. típusú (kért) túlterhelési keretet jellemzően nem használják; a 2–3. eset viszont a protokoll része.</li></ul>",
        widget: timelineWidget(["overload"]),
        keyPoints: [
          "Túlterhelési keret = 6 D túlterhelésjelző + 8 R határoló.",
          "Csak keretek között (intermission) lép fel; nem okoz újraküldést és nem hiba.",
          "Okok: vevő késleltetést kér, domináns bit az intermission 1./2. bitjében vagy a határoló 8. bitjében."
        ]
      },
      {
        id: "can-fd",
        title: "Kitekintés: CAN FD",
        html:
          "<p>A <strong>CAN FD</strong> (Flexible Data-rate; Bosch, 2012) a klasszikus CAN továbbfejlesztése, röviden:</p><ul>" +
          "<li>legfeljebb <strong>64 adatbájt</strong> keretenként (DLC 9–15 → 12, 16, 20, 24, 32, 48, 64 bájt);</li>" +
          "<li>az arbitráció a klasszikus (lassabb) bitsebességgel megy, majd a <strong>BRS</strong> (bit rate switch) bit után az adatfázis gyorsabb lehet (az arbitráció lezárult, a teljes buszhossznyi oda-vissza terjedési feltétel itt már nem kell);</li>" +
          "<li>az <strong>FDF</strong> bit (a standard keret korábbi r0 helyén) jelzi az FD formátumot; hosszabb CRC (17 vagy 21 bit) és stuff-bitszámláló.</li></ul>" +
          "<p>A fizikai réteg (differenciális busz, domináns/recesszív, lezárás) és az arbitráció elve ugyanaz.</p>",
        keyPoints: ["CAN FD: max. 64 bájt, gyorsabb adatfázis (BRS), FDF bit, CRC-17/21; az arbitráció elve változatlan."]
      }
    ],

    cards: [
      { q: "Mi a CAN controller és a CAN transceiver feladatmegosztása?", a: "Controller: protokoll/adatkapcsolati réteg – keretezés, bitstuffing, CRC, ACK, arbitráció, hibakezelés (TEC/REC), bitidőzítés. Transceiver: fizikai réteg – TXD logikai jelből CAN_H/CAN_L differenciális szint, a buszkülönbségből RXD." },
      { q: "Miért olvassa vissza a controller a buszt (RXD) a saját adása közben?", a: "Bitfigyelés: így ismeri fel az arbitráció elvesztését (recesszívet küldött, dominánst lát), a bithibát és az ACK-t." },
      { q: "Domináns állapot feszültségei (nagysebességű CAN, névleges)?", a: "CAN_H ≈ 3,5 V, CAN_L ≈ 1,5 V, U_diff ≈ 2 V; logikai 0." },
      { q: "Recesszív állapot feszültségei?", a: "CAN_H ≈ CAN_L ≈ 2,5 V, U_diff ≈ 0 V; logikai 1. Senki sem hajtja a buszt." },
      { q: "Mik a high-speed CAN vevő küszöbei?", a: "U_diff ≥ 0,9 V → domináns; U_diff ≤ 0,5 V → recesszív (nagysebességű CAN)." },
      { q: "Miért zajtűrő a differenciális jelátvitel?", a: "A csavart érpár két erében a külső zavar azonos (közös módusú) feszültséget indukál, ami a CAN_H − CAN_L különbségben kiesik." },
      { q: "Mit jelent, hogy a domináns felülírja a recesszívet?", a: "A dominánst aktívan hajtják, a recesszívet nem; ha bárki dominánst ad, a busz domináns. Logikai 0 = domináns mellett a busz a bitek ÉS kapcsolata (wired-AND)." },
      { q: "Mekkora a lezáró-ellenállás és hová kerül?", a: "120 Ω a busz mindkét fizikai végére, CAN_H és CAN_L közé (a kábel ≈ 120 Ω hullámimpedanciájához illesztve)." },
      { q: "Mit mérsz kikapcsolt, helyesen lezárt buszon CAN_H és CAN_L között?", a: "≈ 60 Ω (két 120 Ω párhuzamosan). 120 Ω: hiányzik egy lezárás; ≈ 40 Ω: eggyel több van." },
      { q: "Miért kell lezárni a buszt?", a: "Reflexiók elkerülése (illesztés a hullámimpedanciához), valamint a lezárás húzza vissza a buszt recesszívbe (U_diff → 0) a domináns bit után." },
      { q: "Miért csökken a max. buszhossz a bitsebesség növelésével?", a: "Az arbitrációhoz és az ACK-hoz a legtávolabbi csomópont bitjének a mintavételi pont előtt vissza kell érnie (oda-vissza terjedés + késleltetések egy biten belül)." },
      { q: "Ökölszabály: bitsebesség – buszhossz?", a: "1 Mbit/s ≈ 40 m, 500 kbit/s ≈ 100 m, 250 kbit/s ≈ 250 m, 125 kbit/s ≈ 500 m, 50 kbit/s ≈ 1 km (tájékoztató értékek)." },
      { q: "Sorold fel a standard adatkeret mezőit!", a: "SOF(1) – arbitrációs mező: ID(11)+RTR(1) – vezérlőmező(6): IDE(1)+r0(1)+DLC(4) – adatmező(0–64 bit = 0–8 bájt) – CRC-mező: CRC(15)+határoló(1) – ACK-mező: rés(1)+határoló(1) – EOF(7). (Minden hossz bitben.) Utána keretköz: intermission, 3 recesszív bit." },
      { q: "Hány bites a standard és a kiterjesztett keret stuff bitek nélkül?", a: "Standard: 44 + 8n bit, kiterjesztett: 64 + 8n bit (n = adatbájtok száma, SOF-tól EOF-ig)." },
      { q: "Hogyan épül fel a kiterjesztett arbitrációs mező?", a: "11 bit alap ID + SRR (recesszív) + IDE (recesszív) + 18 bit ID-kiterjesztés + RTR = 32 bit; 29 bites azonosító." },
      { q: "Mit jelöl az RTR bit?", a: "Domináns: adatkeret; recesszív: távoli keret (remote frame) – ez adatot kér, nincs adatmezője." },
      { q: "Mit tartalmaz a DLC?", a: "4 bites adathossz-kód: 0–8 adatbájt (klasszikus CAN). A 9–15 érték is 8 bájtot jelent." },
      { q: "Ki nyer az arbitrációban?", a: "A legkisebb azonosítójú (legtöbb vezető domináns 0 bit) üzenet, azaz a legmagasabb prioritású." },
      { q: "Miért nem roncsoló a CAN arbitráció?", a: "A nyertes bitjei a buszon változatlanok, kerete sértetlenül megy tovább; a vesztesek csak vevővé válnak. Nincs elvesztett busz-idő." },
      { q: "Azonos alap-ID esetén standard vagy kiterjesztett keret nyer?", a: "A standard: az RTR (adatkeretnél domináns) az SRR (recesszív) ellen, illetve az IDE (standardnál domináns) nyer." },
      { q: "Mi a bitstuffing szabálya és célja?", a: "5 azonos bit után ellentétes bit beszúrása (SOF-tól a CRC végéig). Cél: elég él a szinkronizációhoz; a 6 azonos bit hibajelzésre használható." },
      { q: "Milyen CRC-t használ a klasszikus CAN?", a: "15 bites CRC, g(x) = x¹⁵+x¹⁴+x¹⁰+x⁸+x⁷+x⁴+x³+1, a SOF…adatmező destuffolt bitjein." },
      { q: "Ki küld domináns ACK-t?", a: "Bármely csomópont, amely a keretet helyesen vette (CRC is egyezik) – az adó recesszívet küld az ACK résben." },
      { q: "Mi az öt CAN hibatípus?", a: "Bithiba, stuff hiba, CRC hiba, formahiba, ACK hiba." },
      { q: "Hogyan épül fel a hibakeret?", a: "Hibajelző (aktív: 6 domináns, passzív: 6 recesszív bit; a buszon az aktív jelzők szuperpozíciója 6–12 bit) + hiba-határoló (8 recesszív bit)." },
      { q: "Mik a hibaállapotok határai?", a: "Error-active: TEC ≤ 127 és REC ≤ 127; error-passive: TEC ≥ 128 vagy REC ≥ 128; bus-off: TEC ≥ 256." },
      { q: "Hogyan változnak a hibaszámlálók?", a: "Adó hibajelzője: TEC +8; vevő hibája: REC +1 (bizonyos esetekben +8); sikeres adás TEC −1, sikeres vétel REC −1." },
      { q: "Hogyan kerül ki egy csomópont bus-off állapotból?", a: "128-szor 11 egymást követő recesszív bit megfigyelése után újra error-active, TEC = REC = 0 (controllertől függően automatikusan vagy szoftveres kérésre)." },
      { q: "Mi a túlterhelési keret?", a: "6 domináns túlterhelésjelző + 8 recesszív határoló; keretek között késleltet (pl. domináns bit az intermissionben). Nem okoz újraküldést, és az overload frame önmagában nem növeli a hibaszámlálókat (a túlterhelésjelző küldése közbeni bithiba viszont igen, +8)." }
    ],

    quiz: rotateQuiz([
      { q: "Nagysebességű (high-speed) CAN, domináns állapot: melyik a helyes névleges feszültségkészlet?", options: ["CAN_H ≈ 3,5 V, CAN_L ≈ 1,5 V, U_diff ≈ 2 V", "CAN_H ≈ 2,5 V, CAN_L ≈ 2,5 V, U_diff ≈ 0 V", "CAN_H ≈ 5 V, CAN_L ≈ 0 V, U_diff ≈ 5 V", "CAN_H ≈ 1,5 V, CAN_L ≈ 3,5 V, U_diff ≈ −2 V"], answer: 0, explain: "Dominánsnál a transceiver CAN_H-t a táp, CAN_L-t a föld felé hajtja: ≈ 3,5 V és ≈ 1,5 V, a különbség ≈ 2 V. A 2,5/2,5 V a recesszív állapot." },
      { q: "Melyik logikai értékhez tartozik a domináns buszállapot?", options: ["0", "1", "a protokolltól függően bármelyikhez", "egyikhez sem, csak hibajelzéskor használják"], answer: 0, explain: "Domináns = logikai 0, recesszív = logikai 1. Ezért a busz a küldött bitek ÉS kapcsolata, és a kisebb azonosító nyer." },
      { q: "Kikapcsolt, helyesen lezárt high-speed CAN buszon mekkora ellenállást mérünk CAN_H és CAN_L között?", options: ["≈ 60 Ω", "≈ 120 Ω", "≈ 240 Ω", "≈ 0 Ω"], answer: 0, explain: "A két végen lévő 120 Ω párhuzamosan 60 Ω. 120 Ω azt jelzi, hogy az egyik lezárás hiányzik." },
      { q: "Három csomópont egyszerre kezd standard adatkeretet: 0x1A3, 0x1A1, 0x1B0. Melyik nyer?", options: ["0x1A1", "0x1A3", "0x1B0", "Mindhárom keret megsérül, és újraküldik őket"], answer: 0, explain: "A legkisebb azonosító nyer. 0x1B0 az ID4 bitnél kiesik (ő 1-et, a többiek 0-t küldenek), majd 0x1A3 az ID1 bitnél veszít 0x1A1 ellen. Az arbitráció nem roncsoló." },
      { q: "Mi történik azzal a csomóponttal, amely arbitráció közben recesszív bitet küld, de dominánst olvas vissza?", options: ["Elvesztette az arbitrációt, vevőként folytatja, később újrapróbálja", "Bus-off állapotba kerül, mert hibát észlelt a vonalon, és leáll", "Bithibát jelez, hibakeretet küld, és az adást azonnal újrakezdi", "A TEC számlálóját 8-cal növeli, mert adás közben bithibát észlelt"], answer: 0, explain: "Az arbitrációs mezőben ez nem bithiba, hanem az arbitráció elvesztése; a csomópont vevővé válik, és a busz felszabadulása után újra próbál." },
      { q: "Mikor szúr be az adó stuff bitet?", options: ["5 azonos értékű egymást követő bit után, ellentétes értékkel", "Minden 8. bit után, a bájthatáron, ellentétes értékkel", "6 azonos értékű bit után, ugyanolyan értékű bittel", "Csak az adatmezőben, minden bájt után, ellentétes értékű bittel"], answer: 0, explain: "5 azonos bit után egy ellentétes stuff bit jön; 6 azonos bit a stuffolt részen stuff hiba." },
      { q: "Mely tartományra vonatkozik a bitstuffing az adatkeretben?", options: ["A SOF-tól a CRC-szekvencia végéig", "A teljes keretre az EOF-fal együtt", "Csak az adatmezőre", "Az azonosítótól az ACK határolóig"], answer: 0, explain: "A CRC határoló, az ACK mező és az EOF rögzített formájú, nem stuffolt." },
      { q: "Ki ír domináns bitet az ACK résbe?", options: ["Minden csomópont, amely a keretet helyesen vette", "Csak a címzett csomópont", "Az adó", "Csak az a csomópont, amelynek szűrője elfogadta az azonosítót"], answer: 0, explain: "Az adó recesszívet küld; bármely vevő, amely hibátlanul vette (CRC is egyezik), dominánssal felülírja – a szűréstől függetlenül." },
      { q: "Mikor vált egy csomópont error-passive állapotba?", options: ["Ha TEC ≥ 128 vagy REC ≥ 128", "Ha TEC ≥ 256", "Ha TEC és REC is ≥ 96", "Ha 6 egymást követő hibát észlel"], answer: 0, explain: "127 felett (≥ 128) bármelyik számláló error-passive állapotot okoz; bus-off csak TEC ≥ 256 esetén. A 96 egyes controllerek figyelmeztető szintje." },
      { q: "Melyik állítás igaz a bus-off állapotra?", options: ["TEC ≥ 256 okozza; a csomópont nem ad és nem nyugtáz", "REC ≥ 256 is okozhatja", "A csomópont csak passzív hibajelzőt küldhet", "Azonnal error-active lesz, ha egy keretet sikeresen vesz"], answer: 0, explain: "Bus-off-ba csak a TEC vihet. Kilépés: 128-szor 11 egymást követő recesszív bit megfigyelése után, számlálók nullázásával." },
      { q: "Milyen az aktív hibajelző?", options: ["6 domináns bit, amely megsérti a stuffing-szabályt", "11 recesszív bit, a busz szabad állapotának jelzésére", "6 recesszív bit, amely szintén megsérti a stuffing-szabályt", "8 domináns bit, amelyet a hibás keret után adnak"], answer: 0, explain: "A 6 domináns bit miatt minden csomópont hibát észlel (globalizálja a hibát). A passzív jelző 6 recesszív bit, a határoló 8 recesszív bit." },
      { q: "Hány bit egy 8 adatbájtos standard adatkeret a SOF-tól az EOF végéig, stuff bitek nélkül?", options: ["108", "111", "128", "135"], answer: 0, explain: "44 + 8·8 = 108 bit. 128 a kiterjesztett keret; 135 a legrosszabb eset stuff bitekkel és 3 bit IFS-sel." },
      { q: "Azonos alap-azonosítónál egy standard adatkeret és egy kiterjesztett adatkeret versenyez. Mi történik?", options: ["A standard nyer: az RTR bitje domináns, a kiterjesztett SRR bitje recesszív", "Véletlenszerű, hogy melyik nyer, mert az azonosítók megegyeznek", "A kiterjesztett nyer, mert hosszabb az azonosítója, így több bitet küld", "Egyik sem nyer, a két azonos azonosító miatt bithiba keletkezik"], answer: 0, explain: "Az alap-ID után a standard RTR (adatkeretnél domináns) az SRR (mindig recesszív) ellen nyer; standard távoli keretnél az IDE bit dönt a standard javára." },
      { q: "Miért van összefüggés a bitsebesség és a maximális buszhossz között?", options: ["Mert egy biten belül a jelnek oda-vissza be kell járnia a buszt az arbitráció és az ACK miatt", "Mert a lezáró-ellenállás teljesítménye a sebességgel nő, és a hosszú vezeték ezt nem bírja", "Mert nagyobb bitsebességnél több stuff bitet kell beszúrni, ami a keretet megnöveli", "Mert a CRC hossza a vezetékhossztól függ, ezért hosszabb buszon hosszabb a CRC"], answer: 0, explain: "A bitenkénti arbitrációban mindenkinek ugyanazt kell látnia a mintavételkor, így a hurokkésleltetés (kábel + transceiverek + controller, oda-vissza) a bitidő része. Ezért sebesség × hossz ≈ állandó." },
      { q: "Melyik feladatot végzi a CAN transceiver?", options: ["A TXD jelet differenciális CAN_H/CAN_L szintekké alakítja, a busz szintjét pedig RXD-re adja", "Az arbitráció eldöntését és a TEC/REC hibaszámlálók kezelését az üzenetek között", "A bitstuffing beszúrását és eltávolítását, valamint a keret összeállítását", "A CRC számítását és ellenőrzését a kereten, valamint az ACK-bit kezelését"], answer: 0, explain: "A transceiver a fizikai réteg; a CRC, a stuffing, az arbitráció és a hibaszámlálók a controller feladatai." },
      { q: "Egy csomópont egyedül van a buszon, és folyamatosan küld. Mi történik a hibaállapotával?", options: ["Error-passive lesz, de bus-off nem: passzív állapotban az ACK hiba nem növeli a TEC-et", "Bus-off állapotba kerül kb. 32 sikertelen próbálkozás után, a TEC 256 fölé nő", "Error-active marad, mert az ACK hiba nem számít hibának, a TEC nem nő", "A REC-je nő, majd bus-off lesz, mert nem kap egyetlen nyugtát sem"], answer: 0, explain: "Nincs nyugta → ACK hiba → TEC +8, 16 próbálkozás után TEC = 128, error-passive. Ott a (fent tárgyalt) kivétel miatt az ACK hiba (domináns bit nélküli passzív jelzővel) nem növeli a TEC-et." },
      { q: "Mi jellemzi a túlterhelési keretet?", options: ["6 domináns jelző + 8 recesszív határoló, keretek között; nem okoz újraküldést", "6 recesszív jelző + 7 recesszív határoló, a keret közepén, újraküldést okozva", "A hibás keret újraküldését kéri, és minden csomópont TEC-jét növeli", "A TEC-et 8-cal növeli minden alkalommal, és a keretet megismétli"], answer: 0, explain: "A túlterhelési keret csak késleltet (intermission alatt lép fel), az előző keretet nem teszi érvénytelenné, és önmagában nem növeli a hibaszámlálókat." },
      { q: "CRC hiba esetén mikor kezdi a vevő a hibakeretet?", options: ["Az ACK határolót követő bitben", "Azonnal, a CRC-szekvencia utolsó bitje után", "Az EOF végén", "Csak a következő keret SOF-ja után"], answer: 0, explain: "A CRC hibás vevő nem nyugtáz, és a hibajelzőt az ACK határoló utáni bitben indítja (ha más hiba miatt még nem kezdett)." }
    ]),

    sources: [
      "Robert Bosch GmbH: CAN Specification, Version 2.0 (Part A és Part B), 1991",
      "ISO 11898-1:2015 Road vehicles – Controller area network (CAN) – Part 1: Data link layer and physical signalling",
      "ISO 11898-2:2016 Road vehicles – Controller area network (CAN) – Part 2: High-speed medium access unit",
      "Texas Instruments: Introduction to the Controller Area Network (CAN), SLOA101B",
      "CAN in Automation (CiA): CAN knowledge – physical layer, bit timing; CiA 301 bitidőzítési/buszhossz-táblázat",
      "NXP TJA1050 / TJA1051 és Microchip MCP2551 / MCP2515 adatlapok (transceiver és önálló controller példák)"
    ]
  };
})();

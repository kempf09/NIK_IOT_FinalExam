/* Topic 06 – Soros és párhuzamos átvitel, UART
 * Module contract: docs/topic-module-spec.md
 * Pure DOM/SVG, no globals except the module registration.
 */
(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var uidCounter = 0;
  function uid(p) { uidCounter += 1; return "t06-" + p + "-" + uidCounter; }

  /* ------------------------------------------------------------------ */
  /* Formatting helpers (Hungarian decimal comma)                         */
  /* ------------------------------------------------------------------ */
  function fmt(x, d) {
    var s = Number(x).toFixed(d);
    var parts = s.split(".");
    var ip = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0").replace("-", "\u2212");
    if (/^\u2212[0,\u00a0]*$/.test(ip + (parts[1] ? "," + parts[1] : ""))) ip = ip.replace("\u2212", "");
    return parts.length > 1 ? ip + "," + parts[1] : ip;
  }
  function fmtN(x) { return String(Math.round(x * 100) / 100); }
  function fmtTime(sec) {
    var a = Math.abs(sec);
    if (a < 1e-3) return fmt(sec * 1e6, 2) + "\u00a0µs";
    if (a < 1) return fmt(sec * 1e3, 3) + "\u00a0ms";
    return fmt(sec, 3) + "\u00a0s";
  }
  function hex(v, digits) {
    var s = v.toString(16).toUpperCase();
    while (s.length < digits) s = "0" + s;
    return "0x" + s;
  }
  function bin(v, n) {
    var s = v.toString(2);
    while (s.length < n) s = "0" + s;
    return s;
  }
  function charOf(v) {
    if (v >= 0x20 && v < 0x7f) return "\u201e" + String.fromCharCode(v) + "\u201d";
    if (v >= 0xa0 && v <= 0xff) return "\u201e" + String.fromCharCode(v) + "\u201d";
    return "(nem nyomtatható)";
  }
  /* Accepts: single character, 0x.. hex, 0b.. binary, or a decimal number with 2+ digits. */
  function parseValue(s) {
    s = String(s || "").trim();
    if (!s) return null;
    if (/^0x[0-9a-f]+$/i.test(s)) return parseInt(s.slice(2), 16);
    if (/^0b[01]+$/i.test(s)) return parseInt(s.slice(2), 2);
    if (/^\d{2,3}$/.test(s)) return parseInt(s, 10);
    if (s.length === 1 || (s.codePointAt(0) > 0xffff && s.length === 2)) return s.codePointAt(0);
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* DOM helpers                                                          */
  /* ------------------------------------------------------------------ */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (k === "text") n.textContent = v;
        else if (k === "class") n.className = v;
        else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function sv(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") n.textContent = attrs[k];
        else n.setAttribute(k, attrs[k]);
      });
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  var CSS = [
    ".t06-w{color:var(--text);font-size:15px;line-height:1.45;max-width:100%}",
    ".t06-w *{box-sizing:border-box}",
    ".t06-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:8px 0}",
    ".t06-btn{min-height:44px;min-width:44px;padding:6px 14px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;cursor:pointer;touch-action:manipulation}",
    ".t06-btn.t06-pri{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}",
    ".t06-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".t06-fld{display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--muted);flex:1 1 130px;min-width:0}",
    ".t06-fld input,.t06-fld select{min-height:44px;font:inherit;font-size:15px;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:4px 8px;width:100%;max-width:100%}",
    ".t06-fld input[type=range]{padding:0;border:0;background:transparent;accent-color:var(--accent)}",
    ".t06-svgbox{background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:6px;margin:8px 0;overflow:hidden}",
    ".t06-svg{display:block;width:100%;height:auto}",
    ".t06-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;margin:8px 0}",
    ".t06-stat{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:6px 8px;font-size:12px;color:var(--muted);min-width:0;overflow-wrap:anywhere}",
    ".t06-stat b{display:block;font-size:16px;color:var(--text);font-variant-numeric:tabular-nums}",
    ".t06-note{font-size:13px;color:var(--muted);margin:6px 0;overflow-wrap:anywhere}",
    ".t06-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
    ".t06-msg{padding:8px 10px;border-radius:8px;border:1px solid var(--border);border-left:4px solid var(--accent);background:var(--surface);margin:8px 0;overflow-wrap:anywhere}",
    ".t06-msg.good{border-left-color:var(--good)}.t06-msg.bad{border-left-color:var(--bad)}.t06-msg.warn{border-left-color:var(--warn)}",
    ".t06-cells{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0;align-items:center}",
    ".t06-cell{min-width:36px;padding:2px 4px;text-align:center;border:1px solid var(--border);border-radius:6px;background:var(--surface);font-size:11px;color:var(--muted)}",
    ".t06-cell b{display:block;font-size:16px;color:var(--text);font-family:ui-monospace,Menlo,Consolas,monospace}",
    ".t06-cell.cur{box-shadow:0 0 0 2px var(--accent) inset;border-color:var(--accent)}",
    ".t06-cell.good{border-color:var(--good);box-shadow:0 0 0 1px var(--good) inset}",
    ".t06-cell.bad{border-color:var(--bad);box-shadow:0 0 0 2px var(--bad) inset}",
    ".t06-cell.warn{border-color:var(--warn);box-shadow:0 0 0 2px var(--warn) inset}",
    ".t06-cell.gone{opacity:.35}",
    ".t06-arrow{font-size:18px;color:var(--muted);padding:0 2px}",
    ".t06-lbl{font-size:13px;color:var(--muted);margin:4px 0 0}"
  ].join("");
  function styleEl() { return el("style", { text: CSS }); }

  /* Simple rAF player with Play/Pause state */
  function makePlayer(tick, onState) {
    var raf = 0, last = 0, playing = false;
    function loop(ts) {
      if (!playing) return;
      var dt = last ? (ts - last) / 1000 : 0;
      last = ts;
      if (tick(Math.min(dt, 0.1)) === false) { stop(); return; }
      raf = requestAnimationFrame(loop);
    }
    function play() { if (playing) return; playing = true; last = 0; raf = requestAnimationFrame(loop); onState(true); }
    function stop() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; onState(false); }
    return { play: play, pause: stop, playing: function () { return playing; } };
  }

  function controls(handlers) {
    var playBtn = el("button", { type: "button", class: "t06-btn t06-pri", text: "\u25B6 Lejátszás" });
    var stepBtn = el("button", { type: "button", class: "t06-btn", text: "Lépés \u23ED" });
    var resetBtn = el("button", { type: "button", class: "t06-btn", text: "\u21BA Visszaállítás" });
    playBtn.addEventListener("click", handlers.toggle);
    stepBtn.addEventListener("click", handlers.step);
    resetBtn.addEventListener("click", handlers.reset);
    var row = el("div", { class: "t06-row" }, [playBtn, stepBtn, resetBtn].concat(handlers.extra || []));
    return {
      row: row,
      setPlaying: function (p) {
        playBtn.textContent = p ? "\u23F8 Szünet" : "\u25B6 Lejátszás";
        playBtn.setAttribute("aria-pressed", p ? "true" : "false");
      }
    };
  }

  function selectField(label, options, value) {
    var s = el("select", { "aria-label": label });
    options.forEach(function (o) {
      var opt = el("option", { value: String(o[0]), text: o[1] });
      if (String(o[0]) === String(value)) opt.selected = true;
      s.appendChild(opt);
    });
    return { wrap: el("label", { class: "t06-fld" }, [label, s]), input: s };
  }
  function stat(label) {
    var b = el("b", { text: "–" });
    var box = el("div", { class: "t06-stat" }, [label, b]);
    return { box: box, set: function (t) { b.textContent = t; } };
  }

  /* ------------------------------------------------------------------ */
  /* Static SVG string helpers (for section html)                        */
  /* ------------------------------------------------------------------ */
  function SVG(w, h, label, body) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="' + label +
      '" style="display:block;max-width:100%;height:auto;font-family:inherit;background:var(--bg);border:1px solid var(--border);border-radius:10px">' +
      body + "</svg>";
  }
  function ARROWDEF(id, color) {
    return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:' + (color || "var(--text)") + '"/></marker></defs>';
  }
  function T(x, y, t, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || "middle") + '" dominant-baseline="middle" style="fill:' +
      (o.color || "var(--text)") + ";font-size:" + (o.size || 13) + "px;font-weight:" + (o.weight || "400") +
      (o.italic ? ";font-style:italic" : "") + '">' + t + "</text>";
  }
  function L(x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (o.color || "var(--text)") +
      ";stroke-width:" + (o.w || 1.5) + (o.dash ? ";stroke-dasharray:" + o.dash : "") + '"' +
      (o.arrow ? ' marker-end="url(#' + o.arrow + ')"' : "") + "/>";
  }
  function PATH(d, o) {
    o = o || {};
    return '<path d="' + d + '" style="fill:none;stroke:' + (o.color || "var(--text)") + ";stroke-width:" + (o.w || 2) +
      (o.dash ? ";stroke-dasharray:" + o.dash : "") + ';stroke-linejoin:round"' + (o.arrow ? ' marker-end="url(#' + o.arrow + ')"' : "") + "/>";
  }
  function BOX(x, y, w, h, lines, o) {
    o = o || {};
    var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" style="fill:' + (o.fill || "var(--surface)") +
      ";stroke:" + (o.stroke || "var(--text)") + ";stroke-width:1.5" + (o.dash ? ";stroke-dasharray:" + o.dash : "") + '"/>';
    var n = lines.length, lh = o.lh || 15, y0 = y + h / 2 - ((n - 1) * lh) / 2;
    lines.forEach(function (t, i) {
      s += T(x + w / 2, y0 + i * lh, t, { size: i === 0 ? (o.size || 13) : (o.size2 || 11), weight: i === 0 || o.uniform ? "600" : "400", color: i === 0 || o.uniform ? "var(--text)" : "var(--muted)" });
    });
    return s;
  }
  /* levels: [{v:0|1, w:units}] -> path d */
  function wavePath(levels, x0, u, yH, yL) {
    var x = x0, d = "", prevY = null;
    levels.forEach(function (s) {
      var y = s.v ? yH : yL;
      if (prevY === null) d += "M" + x + "," + y;
      else if (y !== prevY) d += " L" + x + "," + y;
      x += s.w * u;
      d += " L" + x + "," + y;
      prevY = y;
    });
    return d;
  }
  function frameLevels(bits, idleBefore, idleAfter, stopW) {
    var lv = [{ v: 1, w: idleBefore }, { v: 0, w: 1 }];
    bits.forEach(function (b) { lv.push({ v: b, w: 1 }); });
    lv.push({ v: 1, w: stopW || 1 });
    if (idleAfter) lv.push({ v: 1, w: idleAfter });
    return lv;
  }
  var BITS_A = [1, 0, 0, 0, 0, 0, 1, 0]; // 'A' = 0x41, LSB first

  /* ---- Figure: sync vs async ---- */
  function svgSyncAsync() {
    var b = "";
    b += T(10, 16, "Szinkron (pl. SPI): külön órajel-vezeték", { anchor: "start", weight: "600" });
    var x0 = 70, u = 44, dataBits = [1, 0, 1, 1, 0, 0, 1, 0];
    b += T(10, 46, "CLK", { anchor: "start", color: "var(--sig2)", weight: "600" });
    b += T(10, 86, "DATA", { anchor: "start", color: "var(--sig1)", weight: "600" });
    var clk = "M" + x0 + ",56";
    for (var i = 0; i < 8; i++) {
      var xs = x0 + i * u;
      clk += " L" + (xs + u / 2) + ",56 L" + (xs + u / 2) + ",36 L" + (xs + u) + ",36 L" + (xs + u) + ",56";
      b += L(xs + u / 2, 36, xs + u / 2, 100, { color: "var(--sig3)", w: 1, dash: "3 3" });
      b += T(xs + u / 2, 110, String(dataBits[i]), { size: 12, color: "var(--muted)" });
    }
    b += PATH(clk, { color: "var(--sig2)" });
    var lv = dataBits.map(function (v) { return { v: v, w: 1 }; });
    b += PATH(wavePath(lv, x0, u, 74, 96), { color: "var(--sig1)", w: 2.5 });
    b += T(232, 126, "a vevő az órajel élén (itt: felfutó él) mintavételez", { size: 12, color: "var(--sig3)" });

    b += L(8, 140, 452, 140, { color: "var(--border)", w: 1 });
    b += T(10, 158, "Aszinkron (UART): nincs órajel, START/STOP keret", { anchor: "start", weight: "600" });
    b += T(10, 192, "TX→RX", { anchor: "start", color: "var(--sig1)", weight: "600", size: 12 });
    var ux = 64, uu = 32;
    var alv = frameLevels(BITS_A, 1, 0.6);
    b += PATH(wavePath(alv, ux, uu, 178, 206), { color: "var(--sig1)", w: 2.5 });
    var labels = ["ST", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "SP"];
    for (var k = 0; k < 10; k++) {
      var cx = ux + (1 + k + 0.5) * uu;
      b += T(cx, 222, labels[k], { size: 11, color: "var(--muted)" });
      b += '<circle cx="' + cx + '" cy="236" r="3.5" style="fill:var(--sig4)"/>';
      b += L(ux + (1 + k) * uu, 172, ux + (1 + k) * uu, 212, { color: "var(--border)", w: 1, dash: "2 3" });
    }
    b += T(ux + uu, 170, "↓ lefutó él: szinkronizál", { size: 11, anchor: "start", color: "var(--sig2)" });
    b += T(232, 254, "● a vevő saját órájával, a bitek közepén mintavételez", { size: 12, color: "var(--sig4)" });
    return SVG(460, 266, "Szinkron és aszinkron soros átvitel idődiagramja", b);
  }

  /* ---- Figure: UART block diagram ---- */
  function svgUartBlock() {
    var a = "t06m-ub", b = ARROWDEF(a);
    b += BOX(8, 20, 64, 276, ["CPU /", "adat-", "busz"], { lh: 16, size: 13, size2: 13, uniform: true });
    b += BOX(92, 30, 128, 46, ["TX adatregiszter", "(TDR / THR, FIFO)"]);
    b += BOX(240, 30, 150, 46, ["TX léptetőregiszter", "(PISO) + paritásgen."]);
    b += L(72, 53, 90, 53, { arrow: a });
    b += L(220, 53, 238, 53, { arrow: a });
    b += L(390, 53, 428, 53, { arrow: a, color: "var(--sig1)", w: 2.5 });
    b += T(445, 53, "TX", { weight: "700", color: "var(--sig1)" });

    b += BOX(92, 112, 298, 46, ["Baud-generátor", "f_clk ÷ osztó → mintavételi ütem (pl. 16 × baud)"], { fill: "var(--bg)" });
    b += L(315, 112, 315, 78, { arrow: a, dash: "4 3" });
    b += L(315, 158, 315, 192, { arrow: a, dash: "4 3" });

    b += BOX(92, 194, 92, 46, ["RX adatreg.", "(RDR / RBR)"]);
    b += BOX(196, 194, 92, 46, ["RX léptető-", "reg. (SIPO)"]);
    b += BOX(300, 194, 104, 46, ["Mintavevő,", "start-detektor"]);
    b += L(440, 217, 406, 217, { arrow: a, color: "var(--sig2)", w: 2.5 });
    b += T(445, 232, "RX", { weight: "700", color: "var(--sig2)" });
    b += L(300, 217, 290, 217, { arrow: a });
    b += L(196, 217, 186, 217, { arrow: a });
    b += L(92, 217, 74, 217, { arrow: a });

    b += BOX(92, 256, 312, 40, ["Vezérlő- és státuszregiszterek", "jelzők: TXE, TC, RXNE, FE, PE, ORE · megszakítás"], { fill: "var(--bg)", dash: "5 3" });
    b += L(92, 286, 74, 286, { arrow: a });
    b += L(74, 266, 90, 266, { arrow: a });
    return SVG(460, 306, "Az UART blokkvázlata: adó, vevő, baud-generátor, regiszterek", b);
  }

  /* ---- Figure: two devices cross-connected ---- */
  function svgConnect() {
    var a1 = "t06m-c1", a2 = "t06m-c2";
    var b = ARROWDEF(a1, "var(--sig1)") + ARROWDEF(a2, "var(--sig2)");
    b += BOX(10, 20, 120, 210, ["„A” eszköz", "pl. mikrovezérlő"], { lh: 16 });
    b += BOX(330, 20, 120, 210, ["„B” eszköz", "pl. USB–UART átalakító"], { lh: 16 });
    // pins A
    var pinsA = [["TX", 60], ["RX", 100], ["GND", 150], ["RTS", 186], ["CTS", 214]];
    var pinsB = [["RX", 60], ["TX", 100], ["GND", 150], ["CTS", 186], ["RTS", 214]];
    pinsA.forEach(function (p) { b += T(124, p[1], p[0], { anchor: "end", size: 12, weight: "600" }); });
    pinsB.forEach(function (p) { b += T(336, p[1], p[0], { anchor: "start", size: 12, weight: "600" }); });
    b += L(130, 60, 326, 60, { color: "var(--sig1)", w: 2.5, arrow: a1 });
    b += L(330, 100, 134, 100, { color: "var(--sig2)", w: 2.5, arrow: a2 });
    b += T(230, 50, "A.TX → B.RX", { size: 12, color: "var(--sig1)" });
    b += T(230, 112, "B.TX → A.RX", { size: 12, color: "var(--sig2)" });
    b += L(130, 150, 330, 150, { color: "var(--muted)", w: 2.5 });
    b += T(230, 140, "közös GND (referencia)", { size: 12, color: "var(--muted)" });
    b += L(130, 186, 326, 186, { color: "var(--sig3)", w: 1.5, dash: "5 4", arrow: "t06m-c3" });
    b += L(330, 214, 134, 214, { color: "var(--sig3)", w: 1.5, dash: "5 4", arrow: "t06m-c3" });
    b += ARROWDEF("t06m-c3", "var(--sig3)");
    b += T(230, 200, "opcionális HW folyamvezérlés", { size: 11, color: "var(--sig3)" });
    b += T(230, 248, "Keresztkötés: mindkét eszköz a saját TX lábán ad, RX lábán vesz.", { size: 12, color: "var(--muted)" });
    return SVG(460, 262, "Két UART eszköz összekötése: TX-RX keresztkötés és közös föld", b);
  }

  /* ---- Figure: transmitter block diagram ---- */
  function svgTxBlock() {
    var a = "t06m-tx", b = ARROWDEF(a);
    b += T(10, 22, "adatbusz", { anchor: "start", size: 12, color: "var(--muted)" });
    b += L(10, 34, 96, 34, { arrow: a });
    b += BOX(98, 14, 200, 40, ["TX adatregiszter (TDR/THR)", "CPU/DMA írja · üres → TXE=1"]);
    b += L(198, 54, 198, 72, { arrow: a });
    b += T(204, 63, "betöltés (load)", { anchor: "start", size: 11, color: "var(--muted)" });
    for (var i = 0; i < 8; i++) {
      var x = 98 + i * 25;
      b += '<rect x="' + x + '" y="74" width="25" height="34" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/>';
      b += T(x + 12.5, 91, "D" + (7 - i), { size: 11, weight: "600" });
    }
    b += T(206, 121, "PISO: D0 lép ki először", { size: 11, color: "var(--muted)" });
    b += L(298, 91, 326, 91, { arrow: a });
    b += BOX(150, 134, 150, 30, ["Paritásgenerátor (XOR)"], { size: 12 });
    b += L(300, 149, 326, 149, { arrow: a });
    b += '<path d="M328,40 L388,58 L388,150 L328,168 Z" style="fill:var(--surface);stroke:var(--text);stroke-width:1.5"/>';
    b += T(358, 64, "0 START", { size: 10 });
    b += T(358, 91, "adatbit", { size: 10 });
    b += T(358, 120, "paritás", { size: 10 });
    b += T(358, 146, "1 STOP/idle", { size: 10 });
    b += T(358, 30, "kimeneti választó", { size: 10, color: "var(--muted)" });
    b += L(388, 104, 430, 104, { arrow: a, color: "var(--sig1)", w: 2.5 });
    b += T(446, 104, "TX", { weight: "700", color: "var(--sig1)" });
    b += BOX(98, 190, 352, 48, ["Vezérlő állapotgép + bitszámláló", "IDLE → START → ADAT ×N → (PARITÁS) → STOP → IDLE"], { fill: "var(--bg)", lh: 17 });
    b += L(118, 190, 118, 110, { arrow: a, dash: "4 3" });
    b += T(124, 178, "léptet", { anchor: "start", size: 10, color: "var(--muted)" });
    b += L(370, 190, 370, 165, { arrow: a, dash: "4 3" });
    b += T(376, 180, "választ", { anchor: "start", size: 10, color: "var(--muted)" });
    b += BOX(98, 256, 352, 36, ["Baud-generátor: f_clk ÷ osztó → 16× ütem → ÷16 → bitütem"], { fill: "var(--bg)", size: 12 });
    b += L(274, 256, 274, 240, { arrow: a });
    return SVG(460, 302, "UART adóegység blokkvázlata", b);
  }

  /* ---- Figure: transmitter timing diagram ---- */
  function svgTxTiming() {
    var x0 = 92, u = 29, b = "";
    var rows = [["bitütem", 24], ["CPU ír TDR", 54], ["TXE", 84], ["TX", 124], ["TC", 164], ["állapot", 194]];
    rows.forEach(function (r) { b += T(6, r[1], r[0], { anchor: "start", size: 11, weight: "600", color: "var(--muted)" }); });
    // bit clock ticks at boundaries 1..11
    for (var i = 1; i <= 11; i++) {
      var x = x0 + i * u;
      b += L(x, 32, x, 16, { color: "var(--sig3)", w: 2 });
      b += L(x, 16, x, 200, { color: "var(--border)", w: 1, dash: "2 4" });
    }
    b += L(x0, 32, x0 + 12 * u, 32, { color: "var(--sig3)", w: 1 });
    // CPU write pulse at 0.5
    b += PATH("M" + x0 + ",62 L" + (x0 + 0.5 * u) + ",62 L" + (x0 + 0.5 * u) + ",46 L" + (x0 + 0.75 * u) + ",46 L" + (x0 + 0.75 * u) + ",62 L" + (x0 + 12 * u) + ",62", { color: "var(--sig4)" });
    // TXE: high, low at write (0.5), high at 1 (moved to shift register)
    b += PATH("M" + x0 + ",76 L" + (x0 + 0.5 * u) + ",76 L" + (x0 + 0.5 * u) + ",92 L" + (x0 + 1 * u) + ",92 L" + (x0 + 1 * u) + ",76 L" + (x0 + 12 * u) + ",76", { color: "var(--sig2)" });
    // TX frame: idle 1, start at 1..2, data 2..10, stop 10..11, idle
    var lv = frameLevels(BITS_A, 1, 1);
    b += PATH(wavePath(lv, x0, u, 112, 136), { color: "var(--sig1)", w: 2.5 });
    var labs = ["ST", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "SP"];
    labs.forEach(function (t, k) { b += T(x0 + (1.5 + k) * u, 146, t, { size: 10, color: "var(--muted)" }); });
    // TC: high initially, low from 1, high at 11
    b += PATH("M" + x0 + ",156 L" + (x0 + u) + ",156 L" + (x0 + u) + ",172 L" + (x0 + 11 * u) + ",172 L" + (x0 + 11 * u) + ",156 L" + (x0 + 12 * u) + ",156", { color: "var(--sig2)" });
    // states
    var st = [["IDLE", 0, 1], ["START", 1, 2], ["ADAT (8 bit)", 2, 10], ["STOP", 10, 11], ["IDLE", 11, 12]];
    st.forEach(function (s) {
      b += '<rect x="' + (x0 + s[1] * u + 1) + '" y="186" width="' + ((s[2] - s[1]) * u - 2) + '" height="18" rx="3" style="fill:var(--surface);stroke:var(--border)"/>';
      b += T(x0 + ((s[1] + s[2]) / 2) * u, 195, s[0], { size: 10 });
    });
    b += T(230, 220, "Példa: „A” = 0x41, 8N1 · TXE = 1: az adatregiszter újra írható", { size: 11, color: "var(--muted)" });
    b += T(230, 236, "TC = 1: az utolsó STOP bit is kiment, nincs több adat", { size: 11, color: "var(--muted)" });
    return SVG(460, 248, "UART adó idődiagramja: bitütem, TDR-írás, TXE, TX vonal, TC, állapotok", b);
  }

  /* ---- Figure: receiver timing (static) ---- */
  function svgRxTiming() {
    var x0 = 92, u = 29, b = "", i;
    var rows = [["RX", 24], ["RXNE", 79], ["SW olvas RDR", 106]];
    rows.forEach(function (r) { b += T(6, r[1], r[0], { anchor: "start", size: 11, weight: "600", color: "var(--muted)" }); });
    for (i = 1; i <= 11; i++) b += L(x0 + i * u, 12, x0 + i * u, 114, { color: "var(--border)", w: 1, dash: "2 4" });
    // RX frame 'A' 8N1: idle 0..1, START 1..2, D0..D7 2..10, STOP 10..11, idle
    b += PATH(wavePath(frameLevels(BITS_A, 1, 1), x0, u, 14, 34), { color: "var(--sig1)", w: 2.5 });
    var labs = ["ST", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "SP"];
    var lv = [0].concat(BITS_A, [1]);
    labs.forEach(function (t, k) {
      var xm = x0 + (1.5 + k) * u;
      b += T(xm, 45, t, { size: 10, color: "var(--muted)" });
      b += '<circle cx="' + xm + '" cy="' + (lv[k] ? 14 : 34) + '" r="3.5" style="fill:var(--sig3);stroke:var(--bg);stroke-width:1"/>';
    });
    b += T(x0 + 1.5 * u, 56, "8. tick", { size: 9, color: "var(--sig3)" });
    b += T(x0 + 5.5 * u, 56, "● = minta a bitközépen (16 tickenként)", { size: 9, color: "var(--sig3)" });
    // STOP sample: RXNE rises, FE/PE evaluated; SW read clears RXNE
    var xs = x0 + 10.5 * u, xr = x0 + 11.45 * u, xr2 = x0 + 11.7 * u;
    b += L(xs, 14, xs, 38, { color: "var(--sig2)", w: 1, dash: "3 3" }) + L(xs, 51, xs, 114, { color: "var(--sig2)", w: 1, dash: "3 3" });
    b += PATH("M" + x0 + ",86 L" + xs + ",86 L" + xs + ",72 L" + xr2 + ",72 L" + xr2 + ",86 L" + (x0 + 12 * u) + ",86", { color: "var(--sig2)" });
    b += T(xs - 4, 77, "STOP-minta: RXNE = 1, FE/PE kiértékelése", { anchor: "end", size: 9, color: "var(--sig2)" });
    b += PATH("M" + x0 + ",112 L" + xr + ",112 L" + xr + ",100 L" + xr2 + ",100 L" + xr2 + ",112 L" + (x0 + 12 * u) + ",112", { color: "var(--sig4)" });
    b += T(xr - 4, 106, "szoftver kiolvassa az adatregisztert → RXNE = 0", { anchor: "end", size: 9, color: "var(--sig4)" });
    b += L(6, 124, 454, 124, { color: "var(--border)", w: 1 });
    // Zoom: START bit with 16x ticks, t = -2 .. 26
    var z0 = 92, ut = 12.4, zx = function (t) { return z0 + (t + 2) * ut; };
    b += T(6, 136, "A START bit nagyítva (1 bitidő = 16 tick):", { anchor: "start", size: 11, weight: "600", color: "var(--muted)" });
    b += T(6, 158, "RX", { anchor: "start", size: 11, weight: "600", color: "var(--muted)" });
    b += T(6, 186, "16× tick", { anchor: "start", size: 11, weight: "600", color: "var(--muted)" });
    b += T(6, 199, "számláló", { anchor: "start", size: 11, weight: "600", color: "var(--muted)" });
    b += PATH(wavePath([{ v: 1, w: 2 }, { v: 0, w: 16 }, { v: 1, w: 10 }], z0, ut, 148, 168), { color: "var(--sig1)", w: 2.5 });
    for (var t = -2; t <= 26; t++) {
      var big = t % 8 === 0;
      b += L(zx(t), big ? 178 : 182, zx(t), 190, { color: "var(--sig3)", w: big ? 1.5 : 1 });
      if (t >= 0 && t % 4 === 0) b += T(zx(t), 200, String(t % 16), { size: 9, color: "var(--muted)" });
    }
    b += L(zx(-2), 190, zx(26), 190, { color: "var(--sig3)", w: 1 });
    b += L(zx(8), 144, zx(8), 190, { color: "var(--sig3)", w: 1, dash: "3 3" });
    b += L(zx(24), 144, zx(24), 190, { color: "var(--sig3)", w: 1, dash: "3 3" });
    b += '<circle cx="' + zx(8) + '" cy="168" r="4" style="fill:var(--sig3);stroke:var(--bg);stroke-width:1"/>';
    b += '<circle cx="' + zx(24) + '" cy="148" r="4" style="fill:var(--sig3);stroke:var(--bg);stroke-width:1"/>';
    b += T(zx(8), 214, "8. tick: START-ellenőrzés – még 0 → érvényes START", { size: 9, color: "var(--text)" });
    b += T(z0 - 86, 230, "lefutó él → számláló = 0", { anchor: "start", size: 9, color: "var(--text)" });
    b += T(454, 230, "+16 tick: D0 közepe → minta", { anchor: "end", size: 9, color: "var(--text)" });
    return SVG(460, 240, "UART vevő idődiagramja: RX vonal mintavételi pontokkal, RXNE, adatregiszter kiolvasása, a START bit 16-szoros tickjei", b);
  }

  /* ---- Figure: receiver block diagram ---- */
  function svgRxBlock() {
    var a = "t06m-rx", b = ARROWDEF(a);
    b += T(450, 18, "RX", { anchor: "end", weight: "700", color: "var(--sig2)" });
    b += L(450, 44, 432, 44, { arrow: a, color: "var(--sig2)", w: 2.5 });
    b += BOX(346, 22, 84, 44, ["Szinkroni-", "záló (2 FF)"]);
    b += L(346, 44, 330, 44, { arrow: a });
    b += BOX(222, 22, 106, 44, ["Mintavevő", "16×, 3-mintás dönt."]);
    b += L(222, 44, 206, 44, { arrow: a });
    b += BOX(100, 22, 104, 44, ["Vételi lépt.-", "reg. (SIPO)"]);
    b += L(100, 44, 84, 44, { arrow: a });
    b += BOX(8, 22, 74, 44, ["RX adat-", "reg. (RDR)"]);
    b += L(45, 22, 45, 6, { arrow: a });
    b += T(54, 10, "→ adatbusz", { anchor: "start", size: 10, color: "var(--muted)" });

    b += BOX(100, 92, 330, 58, ["Vezérlő FSM: startbit-detektálás", "lefutó él + ellenőrzés a bit közepén,", "tick-számláló 0–15, bitszámláló"], { fill: "var(--bg)", lh: 15, size: 12, size2: 11 });
    b += L(275, 66, 275, 90, { arrow: a, dash: "4 3" });
    b += L(150, 92, 150, 68, { arrow: a, dash: "4 3" });
    b += T(156, 82, "léptet a bitközépen", { anchor: "start", size: 10, color: "var(--muted)" });
    b += BOX(250, 172, 180, 40, ["Baud-generátor", "16 × baud mintavételi ütem"], { fill: "var(--bg)" });
    b += L(340, 172, 340, 152, { arrow: a, dash: "4 3" });
    b += BOX(8, 172, 226, 40, ["Paritás- és STOP-ellenőrző", "PE ha paritás ≠; FE ha STOP = 0"]);
    b += BOX(8, 230, 422, 34, ["Státusz: RXNE, PE, FE, ORE → megszakítás"], { fill: "var(--bg)", dash: "5 3", size: 12 });
    b += L(120, 212, 120, 228, { arrow: a });
    return SVG(460, 274, "UART vevőegység blokkvázlata", b);
  }

  /* ---- Figure: physical levels (context) ---- */
  function svgLevels() {
    var x0 = 92, u = 30, b = "";
    var lv = frameLevels(BITS_A, 1, 0.8);
    b += T(10, 14, "TTL/CMOS szintű UART (pl. 3,3 V-os MCU)", { anchor: "start", weight: "600", size: 12 });
    b += T(86, 34, "3,3 V", { anchor: "end", size: 11, color: "var(--muted)" });
    b += T(86, 70, "0 V", { anchor: "end", size: 11, color: "var(--muted)" });
    b += L(x0, 70, 448, 70, { color: "var(--border)", w: 1 });
    b += PATH(wavePath(lv, x0, u, 34, 70), { color: "var(--sig1)", w: 2.5 });
    b += T(x0 + 15, 26, "idle = 1 = magas", { anchor: "start", size: 10, color: "var(--muted)" });

    b += T(10, 104, "RS-232 vonalon, szintillesztő után – invertált", { anchor: "start", weight: "600", size: 12 });
    // y: +12V -> 120, 0 -> 160, -12V -> 200 ; band ±3V = 150..170
    b += '<rect x="' + x0 + '" y="150" width="' + (448 - x0) + '" height="20" style="fill:var(--warn);opacity:.18"/>';
    b += T(86, 120, "+12 V", { anchor: "end", size: 11, color: "var(--muted)" });
    b += T(86, 160, "0 V", { anchor: "end", size: 11, color: "var(--muted)" });
    b += T(86, 200, "−12 V", { anchor: "end", size: 11, color: "var(--muted)" });
    b += L(x0, 160, 448, 160, { color: "var(--border)", w: 1, dash: "3 3" });
    b += PATH(wavePath(lv, x0, u, 200, 120), { color: "var(--sig2)", w: 2.5 });
    b += T(x0 + 15, 210, "idle = mark = 1 = negatív", { anchor: "start", size: 10, color: "var(--muted)" });
    b += T(230, 230, "Sárga sáv: −3…+3 V, átmeneti (nem definiált) tartomány.", { size: 11, color: "var(--warn)" });
    b += T(230, 246, "Ugyanaz a keret („A”, 8N1): azonos logikai tartalom, más szint és polaritás.", { size: 11, color: "var(--muted)" });
    return SVG(460, 258, "Jelszintek: TTL szintű UART és RS-232 összehasonlítása", b);
  }

  /* ================================================================== */
  /* WIDGET 1: serial vs parallel                                        */
  /* ================================================================== */
  function serialParallelWidget(host, ctx) {
    ctx = ctx || {};
    var BYTES = [0x49, 0x6f, 0x54, 0x21, 0x2d, 0x55, 0x41, 0x52, 0x54, 0x21, 0x20, 0x3a];
    var SKEW = [0, 0.04, 0.13, 0.02, 0.08, 0.17, 0.01, 0.10]; // per-line extra delay, in base clock periods
    var D = 2, TEND = 12, XL = 84, XR = 396, LEN = XR - XL;
    var st = { t: 0, f: 1 };
    var touched = false;
    function interact() { if (!touched && ctx.onInteract) { touched = true; } if (ctx.onInteract) ctx.onInteract(); }

    host.appendChild(styleEl());
    var wrap = el("div", { class: "t06-w" });
    host.appendChild(wrap);

    var svg = sv("svg", { viewBox: "0 0 460 252", class: "t06-svg", role: "img", "aria-label": "Párhuzamos és soros átvitel animációja" });
    var box = el("div", { class: "t06-svgbox" });
    box.appendChild(svg);

    // static
    sv("text", { x: 8, y: 14, style: "fill:var(--text);font-size:13px;font-weight:600", text: "Párhuzamos: 8 adatvezeték + órajel (strobe) + GND" }, svg);
    sv("rect", { x: 6, y: 24, width: 46, height: 132, rx: 6, style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }, svg);
    sv("rect", { x: 404, y: 24, width: 50, height: 132, rx: 6, style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }, svg);
    sv("text", { x: 29, y: 92, "text-anchor": "middle", style: "fill:var(--text);font-size:12px", text: "Adó" }, svg);
    sv("text", { x: 429, y: 92, "text-anchor": "middle", style: "fill:var(--text);font-size:12px", text: "Vevő" }, svg);
    for (var i = 0; i < 9; i++) {
      var y = 34 + i * 14;
      sv("line", { x1: 52, y1: y, x2: 404, y2: y, style: "stroke:var(--border);stroke-width:1.5" }, svg);
      sv("text", { x: 56, y: y + 4, style: "fill:" + (i === 8 ? "var(--sig3)" : "var(--muted)") + ";font-size:10px", text: i === 8 ? "CLK" : "D" + i }, svg);
    }
    sv("text", { x: 8, y: 180, style: "fill:var(--text);font-size:13px;font-weight:600", text: "Soros: 1 adatvezeték (+ GND), bitek egymás után" }, svg);
    sv("rect", { x: 6, y: 192, width: 46, height: 40, rx: 6, style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }, svg);
    sv("rect", { x: 404, y: 192, width: 50, height: 40, rx: 6, style: "fill:var(--surface);stroke:var(--text);stroke-width:1.5" }, svg);
    sv("text", { x: 29, y: 216, "text-anchor": "middle", style: "fill:var(--text);font-size:12px", text: "Adó" }, svg);
    sv("text", { x: 429, y: 216, "text-anchor": "middle", style: "fill:var(--text);font-size:12px", text: "Vevő" }, svg);
    sv("line", { x1: 52, y1: 212, x2: 404, y2: 212, style: "stroke:var(--border);stroke-width:1.5" }, svg);
    sv("text", { x: 56, y: 208, style: "fill:var(--muted);font-size:10px", text: "TX" }, svg);
    sv("text", { x: 230, y: 248, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: "● = 1   ○ = 0   piros keret = a bit rossz órajelciklusba csúszott" }, svg);
    var dyn = sv("g", {}, svg);

    var info = el("div", { class: "t06-msg" });
    var clkSel = selectField("Órajel-frekvencia (ugyanazzal az ns-ban mért elcsúszással)", [[1, "alap (1×)"], [2, "2×"], [4, "4×"]], 1);
    clkSel.input.addEventListener("change", function () { st.f = Number(clkSel.input.value); interact(); render(); });

    var player = makePlayer(function (dt) {
      st.t += dt / 0.9;
      if (st.t >= TEND) { st.t = TEND; render(); return false; }
      render();
    }, function (p) { ctl.setPlaying(p); });
    var ctl = controls({
      toggle: function () { interact(); if (player.playing()) player.pause(); else { if (st.t >= TEND) st.t = 0; player.play(); } },
      step: function () { interact(); player.pause(); st.t = st.t >= TEND ? 0 : Math.min(TEND, Math.floor(st.t + 1e-9) + 1); render(); },
      reset: function () { interact(); player.pause(); st.t = 0; render(); }
    });
    wrap.appendChild(box);
    wrap.appendChild(ctl.row);
    wrap.appendChild(el("div", { class: "t06-row" }, [clkSel.wrap]));
    wrap.appendChild(info);
    wrap.appendChild(el("p", { class: "t06-note", text: "Az idő ütemekben (órajel-periódusokban) telik; a vezetéken való végighaladás 2 ütem. A vevő a megérkezés után fél ütemmel mintavételez. Egyszerűsített modell: a soros vonal itt ugyanazzal az ütemmel megy, a valóságban jóval nagyobb órajellel hajtható." }));

    function dot(x, y, v, bad, color) {
      sv("circle", { cx: x, cy: y, r: 5, style: "fill:" + (v ? color : "var(--bg)") + ";stroke:" + (bad ? "var(--bad)" : color) + ";stroke-width:" + (bad ? 3 : 2) }, dyn);
    }
    function render() {
      clear(dyn);
      var t = st.t, f = st.f, anyBad = false, worst = 0, badLines = [];
      SKEW.forEach(function (s, i) { var sp = s * f; if (sp > worst) worst = sp; if (sp >= 0.5) { anyBad = true; badLines.push("D" + i); } });
      // parallel words
      for (var k = 0; k < BYTES.length; k++) {
        for (var i = 0; i < 9; i++) {
          var sk = i < 8 ? SKEW[i] * f : 0;
          var pos = (t - k - sk) / D;
          if (pos < 0 || pos > 1) continue;
          var y = 34 + i * 14;
          if (i === 8) dot(XL + pos * LEN, y, 1, false, "var(--sig3)");
          else dot(XL + pos * LEN, y, (BYTES[k] >> i) & 1, sk >= 0.5, "var(--sig1)");
        }
      }
      // serial bits
      for (var j = 0; j <= TEND; j++) {
        var p = (t - j) / D;
        if (p < 0 || p > 1) continue;
        var byte = BYTES[Math.floor(j / 8) % BYTES.length];
        dot(XL + p * LEN, 212, (byte >> (j % 8)) & 1, false, "var(--sig2)");
      }
      var nP = Math.max(0, Math.floor(t - D - 0.5 + 1e-9) + 1);
      var nS = Math.max(0, Math.floor(t - D - 0.5 + 1e-9) + 1);
      var last = "";
      if (nP > 0) {
        var kk = nP - 1, rv = 0;
        for (var b = 0; b < 8; b++) {
          var src = SKEW[b] * f >= 0.5 ? kk - 1 : kk;
          var bit = src >= 0 ? (BYTES[src] >> b) & 1 : 0;
          rv |= bit << b;
        }
        last = " (utolsó: " + hex(rv, 2) + " " + charOf(rv) + (rv !== BYTES[kk] ? ", HIBÁS – küldött: " + hex(BYTES[kk], 2) : "") + ")";
      }
      clear(info);
      info.className = "t06-msg " + (anyBad ? "bad" : "good");
      info.appendChild(el("div", { text: "t = " + fmt(t, 1) + " ütem" }));
      info.appendChild(el("div", { text: "Párhuzamos: " + nP + " bájt vett" + last }));
      info.appendChild(el("div", { text: "Soros: " + nS + " bit vett = " + Math.floor(nS / 8) + " teljes bájt" }));
      info.appendChild(el("div", { text: "Legnagyobb elcsúszás (skew): " + fmt(worst, 2) + " ütem" + (anyBad ? " ≥ 0,5 → " + badLines.join(", ") + " rossz ciklusban mintavételeződik: hibás vétel!" : " < 0,5 → a szó bitjei még egy ütemen belül érkeznek.") }));
    }
    if (ctx.reducedMotion) st.t = TEND;
    render();
    return function cleanup() { player.pause(); };
  }

  /* ================================================================== */
  /* WIDGET 2: UART frame builder / animated timing diagram              */
  /* ================================================================== */
  function frameWidget(host, ctx) {
    ctx = ctx || {};
    var st = { val: 0x41, n: 8, par: "N", stop: 1, baud: 9600, speed: 1.5, cur: 0 };
    var fields = [], total = 0, info = null;
    var U = 40, X0 = 8, YH = 34, YL = 90;
    var cid = uid("clip");
    function interact() { if (ctx.onInteract) ctx.onInteract(); }

    host.appendChild(styleEl());
    var wrap = el("div", { class: "t06-w" });
    host.appendChild(wrap);

    var inVal = el("input", { type: "text", value: "A", maxlength: "12", autocomplete: "off", spellcheck: "false", "aria-label": "Küldendő karakter vagy érték" });
    var fVal = el("label", { class: "t06-fld" }, ["Karakter / érték (A, 0x41, 0b1000001, 65)", inVal]);
    var sN = selectField("Adatbitek", [[5, "5"], [6, "6"], [7, "7"], [8, "8"], [9, "9"]], 8);
    var sP = selectField("Paritás", [["N", "nincs (N)"], ["E", "páros (E)"], ["O", "páratlan (O)"]], "N");
    var sS = selectField("STOP bitek", [[1, "1"], [1.5, "1,5"], [2, "2"]], 1);
    var sB = selectField("Baud rate", [[1200, "1200"], [2400, "2400"], [4800, "4800"], [9600, "9600"], [19200, "19 200"], [38400, "38 400"], [57600, "57 600"], [115200, "115 200"], [230400, "230 400"], [460800, "460 800"], [921600, "921 600"]], 9600);
    var sV = selectField("Animáció (lassított)", [[0.6, "lassú"], [1.5, "normál"], [4, "gyors"]], 1.5);
    var narrow = (host.clientWidth || window.innerWidth || 1000) < 560;
    var sZ = selectField("Nézet", [[1, "teljes keret"], [2, "2× nagyítás"]], narrow ? 2 : 1);
    st.zoom = narrow ? 2 : 1;
    sZ.input.addEventListener("change", function () { st.zoom = Number(sZ.input.value); interact(); render(); });
    wrap.appendChild(el("div", { class: "t06-row" }, [fVal, sN.wrap, sP.wrap]));
    wrap.appendChild(el("div", { class: "t06-row" }, [sS.wrap, sB.wrap, sV.wrap, sZ.wrap]));

    var valNote = el("p", { class: "t06-note t06-mono" });
    wrap.appendChild(valNote);

    var svg = sv("svg", { class: "t06-svg", role: "img", "aria-label": "UART adatkeret idődiagramja" });
    var box = el("div", { class: "t06-svgbox" });
    box.appendChild(svg);
    wrap.appendChild(box);

    var player = makePlayer(function (dt) {
      st.cur += dt * st.speed;
      if (st.cur >= total) { st.cur = total; render(); return false; }
      render();
    }, function (p) { ctl.setPlaying(p); });
    var ctl = controls({
      toggle: function () { interact(); if (player.playing()) player.pause(); else { if (st.cur >= total) st.cur = 0; player.play(); } },
      step: function () {
        interact(); player.pause();
        if (st.cur >= total - 1e-9) { st.cur = 0; render(); return; }
        for (var i = 0; i < fields.length; i++) { if (st.cur < fields[i].e - 1e-9) { st.cur = fields[i].e; break; } }
        render();
      },
      reset: function () { interact(); player.pause(); st.cur = 0; render(); }
    });
    wrap.appendChild(ctl.row);

    var status = el("div", { class: "t06-msg" });
    wrap.appendChild(status);
    wrap.appendChild(el("p", { class: "t06-lbl", text: "Adó léptetőregisztere (jobbra léptet, a jobb szélső bit kerül a TX vonalra):" }));
    var sreg = el("div", { class: "t06-cells", "aria-live": "off" });
    wrap.appendChild(sreg);
    var parNote = el("p", { class: "t06-note" });
    wrap.appendChild(parNote);

    var sNot = stat("Jelölés"), sTb = stat("Bitidő T_bit = 1/baud"), sFb = stat("Keret hossza"), sFt = stat("Keretidő"),
      sCps = stat("Max. karakter/s"), sUse = stat("Hasznos adatsebesség"), sEff = stat("Hatásfok");
    wrap.appendChild(el("div", { class: "t06-stats" }, [sNot.box, sTb.box, sFb.box, sFt.box, sCps.box, sUse.box, sEff.box]));
    wrap.appendChild(el("p", { class: "t06-note", text: "A hasznos adatsebesség folyamatos (szünet nélküli) adást feltételez: adatbitek / keretbitek × baud." }));

    // svg element refs
    var refs = {};

    function compute() {
      var mask = (1 << st.n) - 1, v = st.val & mask, bits = [], ones = 0;
      for (var i = 0; i < st.n; i++) { var b = (v >> i) & 1; bits.push(b); ones += b; }
      var p = st.par === "N" ? null : (st.par === "E" ? ones % 2 : 1 - (ones % 2));
      fields = [{ k: "idle", lab: "", v: 1, w: 1.5 }, { k: "start", lab: "ST", v: 0, w: 1 }];
      bits.forEach(function (b, i) { fields.push({ k: "data", i: i, lab: "D" + i, v: b, w: 1 }); });
      if (p !== null) fields.push({ k: "par", lab: "P", v: p, w: 1 });
      fields.push({ k: "stop", lab: "SP", v: 1, w: st.stop });
      fields.push({ k: "idle", lab: "", v: 1, w: 1.5 });
      var x = 0;
      fields.forEach(function (f) { f.s = x; x += f.w; f.e = x; });
      total = x;
      info = { v: v, bits: bits, ones: ones, p: p, truncated: st.val > mask };
    }

    function build() {
      compute();
      clear(svg);
      var W = X0 * 2 + total * U, H = 150;
      refs.W = W; refs.H = H;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var defs = sv("defs", {}, svg);
      var cp = sv("clipPath", { id: cid }, defs);
      refs.clip = sv("rect", { x: 0, y: 0, width: 0, height: H }, cp);
      refs.hl = sv("rect", { x: 0, y: 20, width: 0, height: 80, rx: 4, style: "fill:var(--accent);opacity:.13" }, svg);
      var first = fields[1].s, last = fields[fields.length - 2].e;
      fields.forEach(function (f, i) {
        if (i > 0 && f.s >= first - 1e-9 && f.s <= last + 1e-9) {
          sv("line", { x1: X0 + f.s * U, y1: 22, x2: X0 + f.s * U, y2: 100, style: "stroke:var(--border);stroke-width:1;stroke-dasharray:3 3" }, svg);
        }
        if (f.lab) {
          var col = f.k === "start" ? "var(--sig2)" : f.k === "stop" ? "var(--sig4)" : f.k === "par" ? "var(--sig3)" : "var(--text)";
          sv("text", { x: X0 + (f.s + f.w / 2) * U, y: 16, "text-anchor": "middle", style: "fill:" + col + ";font-size:15px;font-weight:600", text: f.lab }, svg);
          sv("text", { x: X0 + (f.s + f.w / 2) * U, y: 118, "text-anchor": "middle", style: "fill:var(--muted);font-size:16px;font-family:ui-monospace,Menlo,Consolas,monospace", text: String(f.v) }, svg);
        }
      });
      sv("text", { x: X0 + 0.75 * U, y: 16, "text-anchor": "middle", style: "fill:var(--muted);font-size:12px", text: "nyugalmi" }, svg);
      sv("text", { x: X0 + (total - 0.75) * U, y: 16, "text-anchor": "middle", style: "fill:var(--muted);font-size:12px", text: "nyugalmi" }, svg);
      var d = wavePath(fields.map(function (f) { return { v: f.v, w: f.w }; }), X0, U, YH, YL);
      sv("path", { d: d, style: "fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:5 4;opacity:.7" }, svg);
      sv("path", { d: d, "clip-path": "url(#" + cid + ")", style: "fill:none;stroke:var(--sig1);stroke-width:4;stroke-linejoin:round" }, svg);
      // frame span
      var xa = X0 + first * U, xb = X0 + last * U;
      sv("line", { x1: xa, y1: 130, x2: xb, y2: 130, style: "stroke:var(--accent);stroke-width:1.5" }, svg);
      sv("line", { x1: xa, y1: 124, x2: xa, y2: 136, style: "stroke:var(--accent);stroke-width:1.5" }, svg);
      sv("line", { x1: xb, y1: 124, x2: xb, y2: 136, style: "stroke:var(--accent);stroke-width:1.5" }, svg);
      var fb = last - first;
      sv("text", { x: (xa + xb) / 2, y: 146, "text-anchor": "middle", style: "fill:var(--accent);font-size:14px", text: "keret = " + fmt(fb, fb % 1 ? 1 : 0) + " bitidő = " + fmtTime(fb / st.baud) }, svg);
      refs.cursor = sv("line", { x1: X0, y1: 22, x2: X0, y2: 104, style: "stroke:var(--accent);stroke-width:3" }, svg);

      // value note
      var v = info.v, n = st.n;
      var lsbOrder = info.bits.join(" ");
      valNote.textContent = (info.truncated ? "Figyelem: csak az alsó " + n + " bit kerül át! " : "") +
        "Érték: " + hex(v, Math.ceil(n / 4)) + " = " + bin(v, n) + "₂ (MSB→LSB) " + charOf(v) +
        " · a vonalon időrendben (LSB először): " + lsbOrder;
      if (st.par === "N") parNote.textContent = "Nincs paritásbit.";
      else parNote.textContent = "Egyesek száma az adatbitekben: " + info.ones + " → " + (st.par === "E" ? "páros" : "páratlan") +
        " paritás: P = " + info.p + " (így az adatbitek + P egyeseinek száma " + (info.ones + info.p) + ", azaz " + ((info.ones + info.p) % 2 ? "páratlan" : "páros") + ").";

      var Tb = 1 / st.baud, nb = 1 + n + (st.par === "N" ? 0 : 1) + st.stop;
      sNot.set(n + st.par + (st.stop === 1.5 ? "1,5" : st.stop));
      sTb.set(fmtTime(Tb));
      sFb.set(fmt(nb, nb % 1 ? 1 : 0) + " bit (1+" + n + (st.par === "N" ? "" : "+1") + "+" + fmt(st.stop, st.stop % 1 ? 1 : 0) + ")");
      sFt.set(fmtTime(nb * Tb));
      sCps.set(fmt(st.baud / nb, 1) + " /s");
      sUse.set(fmt(n * st.baud / nb, 1) + " bit/s");
      sEff.set(fmt(100 * n / nb, 1) + " %");
      render();
    }

    function render() {
      var cx = X0 + st.cur * U;
      var vw = refs.W / (st.zoom || 1), vx = st.zoom > 1 ? Math.max(0, Math.min(refs.W - vw, cx - vw * 0.45)) : 0;
      svg.setAttribute("viewBox", fmtN(vx) + " 0 " + fmtN(vw) + " " + refs.H);
      refs.clip.setAttribute("width", Math.max(0, cx));
      refs.cursor.setAttribute("x1", cx);
      refs.cursor.setAttribute("x2", cx);
      var f = fields[fields.length - 1];
      for (var i = 0; i < fields.length; i++) { if (st.cur < fields[i].e - 1e-9) { f = fields[i]; break; } }
      if (f.k === "idle") refs.hl.setAttribute("width", 0);
      else { refs.hl.setAttribute("x", X0 + f.s * U); refs.hl.setAttribute("width", f.w * U); }
      var Tb = 1 / st.baud, tRel = st.cur - fields[1].s;
      var name = { idle: "nyugalmi szint (idle, logikai 1)", start: "START bit (mindig 0)", data: "adatbit D" + f.i, par: "paritásbit", stop: "STOP bit (mindig 1)" }[f.k];
      clear(status);
      status.appendChild(el("div", { text: "Aktuális: " + name + " · TX vonal = " + f.v }));
      status.appendChild(el("div", { text: tRel < 0 ? "A keret még nem kezdődött (a vonal nyugalomban)." : "t = " + fmt(tRel, 2) + " · T_bit = " + fmtTime(tRel * Tb) + " a START lefutó élétől" }));
      // shift register view
      clear(sreg);
      var s = 0;
      if (f.k === "data") s = f.i;
      else if (f.k === "par" || f.k === "stop" || (f.k === "idle" && st.cur > fields[1].s)) s = st.n;
      for (var p = st.n - 1; p >= 0; p--) {
        var idx = p + s, has = idx < st.n;
        var c = el("div", { class: "t06-cell" + (has ? "" : " gone") + (has && p === 0 && f.k === "data" ? " cur" : "") }, [
          has ? "D" + idx : "–", el("b", { text: has ? String(info.bits[idx]) : "·" })
        ]);
        sreg.appendChild(c);
      }
      sreg.appendChild(el("span", { class: "t06-arrow", text: "→ TX = " + f.v }));
    }

    inVal.addEventListener("input", function () {
      var v = parseValue(inVal.value);
      if (v === null) { valNote.textContent = "Adj meg egy karaktert, 0x.. hex, 0b.. bináris vagy 2–3 jegyű decimális értéket."; return; }
      st.val = v; interact(); player.pause(); st.cur = ctx.reducedMotion ? 0 : 0; build();
    });
    [[sN, "n"], [sP, "par"], [sS, "stop"], [sB, "baud"]].forEach(function (pair) {
      pair[0].input.addEventListener("change", function () {
        var raw = pair[0].input.value;
        st[pair[1]] = pair[1] === "par" ? raw : Number(raw);
        interact(); player.pause(); st.cur = 0; build();
      });
    });
    sV.input.addEventListener("change", function () { st.speed = Number(sV.input.value); interact(); });

    compute();
    if (ctx.reducedMotion) st.cur = total;
    build();
    return function cleanup() { player.pause(); };
  }

  /* ================================================================== */
  /* WIDGET 3: baud-generator / divisor calculator                       */
  /* ================================================================== */
  function baudCalcWidget(host, ctx) {
    ctx = ctx || {};
    host.appendChild(styleEl());
    var wrap = el("div", { class: "t06-w" });
    host.appendChild(wrap);
    var sF = selectField("Órajel f_clk", [[1.8432e6, "1,8432 MHz"], [3.6864e6, "3,6864 MHz"], [7.3728e6, "7,3728 MHz"], [8e6, "8 MHz"], [11.0592e6, "11,0592 MHz"], [14.7456e6, "14,7456 MHz"], [16e6, "16 MHz"], [48e6, "48 MHz"], [72e6, "72 MHz"]], 16e6);
    var sB = selectField("Kívánt baud", [[2400, "2400"], [9600, "9600"], [19200, "19 200"], [38400, "38 400"], [57600, "57 600"], [115200, "115 200"], [230400, "230 400"], [460800, "460 800"]], 115200);
    var sO = selectField("Túlmintavételezés", [[16, "16×"], [8, "8×"]], 16);
    wrap.appendChild(el("div", { class: "t06-row" }, [sF.wrap, sB.wrap, sO.wrap]));
    var formula = el("p", { class: "t06-note t06-mono" });
    wrap.appendChild(formula);
    var a = stat("Pontos osztó"), b = stat("Egész osztó"), c = stat("Tényleges baud"), d = stat("Baud-hiba"), e = stat("Bitidő (tényleges)");
    wrap.appendChild(el("div", { class: "t06-stats" }, [a.box, b.box, c.box, d.box, e.box]));
    var svg = sv("svg", { viewBox: "0 0 400 70", class: "t06-svg", role: "img", "aria-label": "Baud-hiba skála" });
    var sb = el("div", { class: "t06-svgbox" }); sb.appendChild(svg); wrap.appendChild(sb);
    var msg = el("div", { class: "t06-msg" });
    wrap.appendChild(msg);
    wrap.appendChild(el("p", { class: "t06-note", text: "Feltételezés: a másik eszköz órája pontos. A két oldal hibája összeadódik; az elméleti határ (8N1, 16×, egyetlen bitközépi minta, ideális élek) kb. ±4,6 %, a gyakorlatban oldalanként ~±2 % alatt célszerű maradni." }));

    var X = function (p) { return 200 + p * 30; }; // -6..+6 %
    function zone(p1, p2, col, op) { sv("rect", { x: X(p1), y: 14, width: X(p2) - X(p1), height: 22, style: "fill:" + col + ";opacity:" + op }, svg); }
    function draw(err) {
      clear(svg);
      zone(-6, -4.6, "var(--bad)", 0.35); zone(4.6, 6, "var(--bad)", 0.35);
      zone(-4.6, -2, "var(--warn)", 0.3); zone(2, 4.6, "var(--warn)", 0.3);
      zone(-2, 2, "var(--good)", 0.3);
      [-6, -4, -2, 0, 2, 4, 6].forEach(function (p) {
        sv("line", { x1: X(p), y1: 36, x2: X(p), y2: 42, style: "stroke:var(--muted)" }, svg);
        sv("text", { x: X(p), y: 54, "text-anchor": "middle", style: "fill:var(--muted);font-size:11px", text: (p > 0 ? "+" : "") + p + "%" }, svg);
      });
      var ce = Math.max(-6, Math.min(6, err));
      sv("path", { d: "M" + X(ce) + ",12 l-7,-10 l14,0 z", style: "fill:var(--text)" }, svg);
      sv("line", { x1: X(ce), y1: 12, x2: X(ce), y2: 38, style: "stroke:var(--text);stroke-width:2.5" }, svg);
      sv("text", { x: 200, y: 67, "text-anchor": "middle", style: "fill:var(--text);font-size:11px", text: "zöld ≤ 2 % · sárga ≤ 4,6 % · piros: hibás vétel valószínű" }, svg);
    }
    function update() {
      var f = Number(sF.input.value), baud = Number(sB.input.value), os = Number(sO.input.value);
      var exact = f / (os * baud), div = Math.max(1, Math.round(exact)), act = f / (os * div), err = (act / baud - 1) * 100;
      formula.textContent = "osztó = f_clk / (" + os + " · baud) = " + fmt(f, 0) + " / (" + os + " · " + fmt(baud, 0) + ") = " + fmt(exact, 4) +
        " → " + div + " · tényleges baud = f_clk / (" + os + " · " + div + ")";
      a.set(fmt(exact, 4)); b.set(String(div) + (os === 16 ? "" : "")); c.set(fmt(act, 1) + " Bd");
      d.set((err >= 0 ? "+" : "") + fmt(err, 2) + " %"); e.set(fmtTime(1 / act));
      draw(err);
      var ae = Math.abs(err);
      msg.className = "t06-msg " + (ae <= 2 ? "good" : ae <= 4.6 ? "warn" : "bad");
      msg.textContent = (ae < 0.005 ? "Pontos osztás: az órajel a (túlmintavételezés × baud) egész számú többszöröse („UART-barát” frekvencia)." :
        ae <= 2 ? "Elfogadható eltérés (ökölszabály: ≤ ~2 %)." :
        ae <= 4.6 ? "Határeset: csak akkor működhet, ha a másik oldal pontos – nem ajánlott." :
        "Túl nagy hiba: keretezési hibák / hibás adat várható.") +
        (exact < 1 ? " Az osztó < 1 lenne: ez a baud ennyi órajelből nem állítható elő." : "") +
        " (16550: osztó a DLL/DLM regiszterbe; AVR: UBRR = osztó − 1.)";
    }
    [sF, sB, sO].forEach(function (s) { s.input.addEventListener("change", function () { if (ctx.onInteract) ctx.onInteract(); update(); }); });
    update();
    return function cleanup() {};
  }

  /* ================================================================== */
  /* WIDGET 4: receiver oversampling with baud mismatch                  */
  /* ================================================================== */
  function rxWidget(host, ctx) {
    ctx = ctx || {};
    var PH = 0.5;             // detection happens PH ticks after the real edge (0<PH<=1)
    var TMIN = -0.75, TMAX = 11.5, U = 48, X0 = 30, YH = 32, YL = 80;
    var st = { val: 0x55, err: 0, b2b: false, cur: TMIN };
    var cid = uid("rxclip");
    var m = null;
    function interact() { if (ctx.onInteract) ctx.onInteract(); }
    function xOf(t) { return X0 + (t - TMIN) * U; }

    host.appendChild(styleEl());
    var wrap = el("div", { class: "t06-w" });
    host.appendChild(wrap);

    var inVal = el("input", { type: "text", value: "U", maxlength: "10", autocomplete: "off", spellcheck: "false", "aria-label": "Küldött bájt" });
    var fVal = el("label", { class: "t06-fld" }, ["Küldött bájt (8N1)", inVal]);
    var rng = el("input", { type: "range", min: "-8", max: "8", step: "0.5", value: "0", "aria-label": "Vevő baud-eltérése százalékban" });
    var rngLbl = el("span", { text: "" });
    var fR = el("label", { class: "t06-fld", style: "flex:2 1 200px" }, [rngLbl, rng]);
    var chk = el("input", { type: "checkbox", style: "width:22px;height:22px;min-height:0;accent-color:var(--accent)" });
    var fC = el("label", { class: "t06-fld", style: "flex-direction:row;align-items:center;gap:8px;min-height:44px;flex:1 1 200px;color:var(--text)" }, [chk, "folyamatos adás (a következő START azonnal jön)"]);
    wrap.appendChild(el("div", { class: "t06-row" }, [fVal, fR]));
    var presets = [0, 3, 6, -5].map(function (p) {
      return el("button", { type: "button", class: "t06-btn", text: (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p) + " %", onclick: function () { rng.value = String(p); onRange(); } });
    });
    wrap.appendChild(el("div", { class: "t06-row" }, [el("span", { class: "t06-note", text: "Gyors beállítás:" })].concat(presets)));
    var narrow = (host.clientWidth || window.innerWidth || 1000) < 560;
    var sZ = selectField("Nézet", [[1, "teljes keret"], [2, "2× nagyítás"]], narrow ? 2 : 1);
    st.zoom = narrow ? 2 : 1;
    sZ.input.addEventListener("change", function () { st.zoom = Number(sZ.input.value); interact(); render(); });
    wrap.appendChild(el("div", { class: "t06-row" }, [fC, sZ.wrap]));

    var FULLW = X0 + (TMAX - TMIN) * U + 10;
    var svg = sv("svg", { viewBox: "0 0 " + FULLW + " 140", class: "t06-svg", role: "img", "aria-label": "Vevő túlmintavételezés idődiagram" });
    var box = el("div", { class: "t06-svgbox" }); box.appendChild(svg); wrap.appendChild(box);
    wrap.appendChild(el("p", { class: "t06-note", text: "Fent: az adó által küldött jel (adási bitidő = 1 egység). Lent: a vevő 16×-os mintavételi ütemei; a hosszú, színes jelölés a mintavétel (8. tick, majd 16-onként). ● zöld: jó bitből vett minta · sárga: rossz bitből, de véletlenül azonos érték · piros: hibás érték." }));

    var player = makePlayer(function (dt) {
      st.cur += dt * 0.9;
      var end = m.end;
      if (st.cur >= end) { st.cur = end; render(); return false; }
      render();
    }, function (p) { ctl.setPlaying(p); });
    var ctl = controls({
      toggle: function () { interact(); if (player.playing()) player.pause(); else { if (st.cur >= m.end - 1e-9) st.cur = TMIN; player.play(); } },
      step: function () {
        interact(); player.pause();
        if (st.cur >= m.end - 1e-9) { st.cur = TMIN; render(); return; }
        var ev = [m.tdet].concat(m.samples.map(function (s) { return s.t; })).concat([m.end]);
        for (var i = 0; i < ev.length; i++) { if (ev[i] > st.cur + 1e-9) { st.cur = ev[i]; break; } }
        render();
      },
      reset: function () { interact(); player.pause(); st.cur = TMIN; render(); }
    });
    wrap.appendChild(ctl.row);
    var status = el("div", { class: "t06-msg" });
    wrap.appendChild(status);
    var cells = el("div", { class: "t06-cells" });
    wrap.appendChild(cells);
    var verdict = el("div", { class: "t06-msg" });
    wrap.appendChild(verdict);

    function level(t) {
      if (t < 0) return 1;
      var b = Math.floor(t);
      if (b === 0) return 0;
      if (b <= 8) return (st.val >> (b - 1)) & 1;
      if (b === 9) return 1;
      if (!st.b2b) return 1;
      var b2 = b - 10;
      if (b2 === 0) return 0;
      if (b2 <= 8) return (st.val >> (b2 - 1)) & 1;
      return 1;
    }
    function bitName(idx) {
      if (idx < 0) return "idle";
      if (idx === 0) return "ST";
      if (idx <= 8) return "D" + (idx - 1);
      if (idx === 9) return "SP";
      if (!st.b2b) return "idle";
      if (idx === 10) return "köv. ST";
      return "köv. D" + (idx - 11);
    }
    var names = ["ST", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "SP"];
    function model() {
      var Trx = 1 / (1 + st.err / 100), tick = Trx / 16, tdet = PH * tick, samples = [];
      for (var k = 0; k < 10; k++) {
        var t = tdet + (8 + 16 * k) * tick;
        var exp = k === 0 ? 0 : k === 9 ? 1 : (st.val >> (k - 1)) & 1;
        samples.push({ k: k, t: t, idx: Math.floor(t), v: level(t), exp: exp });
      }
      return { Trx: Trx, tick: tick, tdet: tdet, samples: samples, end: Math.min(TMAX, samples[9].t + 0.35) };
    }
    var refs = {};
    function build() {
      m = model();
      clear(svg);
      var W = X0 + (TMAX - TMIN) * U + 10;
      var defs = sv("defs", {}, svg);
      var cp = sv("clipPath", { id: cid }, defs);
      refs.clip = sv("rect", { x: 0, y: 0, width: 0, height: 140 }, cp);
      // bit boundaries + labels
      for (var b = 0; b <= 11; b++) {
        sv("line", { x1: xOf(b), y1: 22, x2: xOf(b), y2: 88, style: "stroke:var(--border);stroke-width:1;stroke-dasharray:2 3" }, svg);
        if (b <= 10 || st.b2b) {
          var nm = b < 10 ? names[b] : (st.b2b ? (b === 10 ? "ST" : "D0") : "");
          if (b >= 10 && !st.b2b) continue;
          sv("text", { x: xOf(b + 0.5), y: 14, "text-anchor": "middle", style: "fill:" + (b >= 10 ? "var(--muted)" : b === 0 ? "var(--sig2)" : b === 9 ? "var(--sig4)" : "var(--text)") + ";font-size:14px;font-weight:600", text: nm }, svg);
        }
      }
      if (!st.b2b) sv("text", { x: xOf(10.7), y: 14, "text-anchor": "middle", style: "fill:var(--muted);font-size:13px", text: "nyugalmi" }, svg);
      sv("text", { x: xOf(-0.4), y: 14, "text-anchor": "middle", style: "fill:var(--muted);font-size:13px", text: "nyugalmi" }, svg);
      // waveform
      var lv = [], t0 = TMIN, edges = [];
      for (var t = Math.ceil(TMIN); t <= Math.floor(TMAX); t++) edges.push(t);
      var pts = [TMIN].concat(edges.filter(function (e) { return e > TMIN && e < TMAX; })).concat([TMAX]);
      for (var i = 0; i < pts.length - 1; i++) lv.push({ v: level((pts[i] + pts[i + 1]) / 2), w: pts[i + 1] - pts[i] });
      var d = wavePath(lv, xOf(TMIN), U, YH, YL);
      sv("path", { d: d, style: "fill:none;stroke:var(--sig1);stroke-width:3;stroke-linejoin:round" }, svg);
      // ticks (revealed by clip)
      var g = sv("g", { "clip-path": "url(#" + cid + ")" }, svg);
      sv("line", { x1: xOf(TMIN), y1: 104, x2: xOf(TMAX), y2: 104, style: "stroke:var(--muted);stroke-width:1" }, g);
      var mMin = Math.ceil((TMIN - m.tdet) / m.tick), mMax = Math.floor((TMAX - m.tdet) / m.tick);
      for (var mm = mMin; mm <= mMax; mm++) {
        var tx = xOf(m.tdet + mm * m.tick), isS = mm >= 8 && (mm - 8) % 16 === 0 && mm <= 152, isD = mm === 0;
        sv("line", { x1: tx, y1: isS || isD ? 94 : 100, x2: tx, y2: isS || isD ? 114 : 108, style: "stroke:" + (isS ? "var(--sig3)" : isD ? "var(--sig2)" : "var(--muted)") + ";stroke-width:" + (isS || isD ? 2.5 : 1) }, g);
      }
      sv("text", { x: xOf(m.tdet), y: 126, "text-anchor": "start", style: "fill:var(--sig2);font-size:11px", text: "él észlelve (tick 0)" }, g);
      // samples
      refs.samples = m.samples.map(function (s) {
        var col = s.v !== s.exp ? "var(--bad)" : s.idx !== s.k ? "var(--warn)" : "var(--good)";
        var gg = sv("g", { style: "display:none" }, svg);
        var y = s.v ? YH : YL;
        sv("line", { x1: xOf(s.t), y1: 94, x2: xOf(s.t), y2: y, style: "stroke:var(--sig3);stroke-width:1.5;stroke-dasharray:3 2" }, gg);
        sv("circle", { cx: xOf(s.t), cy: y, r: 6, style: "fill:" + col + ";stroke:var(--bg);stroke-width:1.5" }, gg);
        sv("text", { x: xOf(s.t), y: 136, "text-anchor": "middle", style: "fill:" + col + ";font-size:11px;font-weight:600", text: names[s.k] }, gg);
        return gg;
      });
      refs.cursor = sv("line", { x1: 0, y1: 20, x2: 0, y2: 116, style: "stroke:var(--accent);stroke-width:2.5" }, svg);
      render();
    }
    function render() {
      var cx = xOf(st.cur);
      var vw = FULLW / (st.zoom || 1), vx = st.zoom > 1 ? Math.max(0, Math.min(FULLW - vw, cx - vw * 0.45)) : 0;
      svg.setAttribute("viewBox", fmtN(vx) + " 0 " + fmtN(vw) + " 140");
      refs.clip.setAttribute("width", Math.max(0, cx));
      refs.cursor.setAttribute("x1", cx); refs.cursor.setAttribute("x2", cx);
      var shown = 0;
      m.samples.forEach(function (s, i) { var vis = s.t <= st.cur + 1e-9; refs.samples[i].style.display = vis ? "" : "none"; if (vis) shown = i + 1; });
      // status
      clear(status);
      var stateTxt;
      if (st.cur < 0) stateTxt = "IDLE: a vevő 16× ütemmel figyeli az RX vonalat, lefutó élre vár.";
      else if (st.cur < m.tdet) stateTxt = "A vonal 0-ra váltott – a következő ticknél észleli az élt.";
      else if (shown === 0) stateTxt = "START észlelve: számlál 8 tickig, hogy a START bit közepén újra ellenőrizze (zajszűrés).";
      else if (shown < 9) stateTxt = shown === 1 ? "START megerősítve (a bit közepén is 0). Innen 16 tickenként mintavételez." : names[shown - 1] + " mintavételezve és beléptetve. Következő minta 16 tick múlva.";
      else if (shown === 9) stateTxt = "Az utolsó adatbit is megvan; következik a STOP bit ellenőrzése.";
      else stateTxt = "STOP-minta kész → a bájt az RX adatregiszterbe kerül (RXNE). Az eszköz újra lefutó élre vár.";
      var mticks = st.cur >= m.tdet ? Math.floor((st.cur - m.tdet) / m.tick + 1e-9) : null;
      status.appendChild(el("div", { text: stateTxt }));
      status.appendChild(el("div", { class: "t06-note", text: "Tick a START-észlelés óta: " + (mticks === null ? "–" : mticks) + " · vevő bitideje: " + fmt(m.Trx, 4) + " adási bitidő · 1 tick = " + fmt(m.Trx / 16, 4) }));
      // cells
      clear(cells);
      cells.appendChild(el("span", { class: "t06-note", text: "Vett:" }));
      m.samples.forEach(function (s, i) {
        var vis = i < shown;
        var cls = !vis ? "" : s.v !== s.exp ? " bad" : s.idx !== s.k ? " warn" : " good";
        cells.appendChild(el("div", { class: "t06-cell" + cls, title: vis ? "minta a(z) " + bitName(s.idx) + " bitből" : "" }, [names[i], el("b", { text: vis ? String(s.v) : "?" }), vis ? el("span", { text: s.idx !== s.k ? bitName(s.idx) : "✓" }) : el("span", { text: "\u00a0" })]));
      });
      // verdict
      clear(verdict);
      var s9 = m.samples[9];
      var delta = s9.t - 9.5;
      if (shown < 10) {
        verdict.className = "t06-msg";
        verdict.appendChild(el("div", { text: "Előrejelzés: a STOP-minta a START éltől " + fmt(s9.t, 3) + " adási bitidőnél lesz (ideálisan 9,5-nél). Eltolódás: Δ = " + (delta >= 0 ? "+" : "") + fmt(delta, 3) + " bitidő; a határ |Δ| < 0,5." }));
        return;
      }
      var rx = 0; for (var k = 1; k <= 8; k++) rx |= m.samples[k].v << (k - 1);
      var FE = s9.v === 0, dataOk = rx === (st.val & 0xff), allIdx = m.samples.every(function (s) { return s.idx === s.k; });
      var head = "Vett bájt: " + hex(rx, 2) + " " + charOf(rx) + " · küldött: " + hex(st.val & 0xff, 2) + " · STOP-minta eltolódása Δ = " + (delta >= 0 ? "+" : "") + fmt(delta, 3) + " bitidő.";
      var txt, cls;
      if (FE) { cls = "bad"; txt = "Keretezési hiba (framing error, FE): a STOP bit helyén 0-t mintavételezett (a minta a(z) " + bitName(s9.idx) + " bitre esett)." + (dataOk ? "" : " Ráadásul az adat is hibás."); }
      else if (!dataOk) { cls = "bad"; txt = "Hibás adat, de a vevő NEM jelez keretezési hibát, mert a STOP-minta véletlenül 1-es szintre esett (" + bitName(s9.idx) + ") – rejtett hiba!"; }
      else if (!allIdx) { cls = "warn"; txt = "Az adat most helyes, de a STOP-minta már nem a STOP bitre esett (hanem: " + bitName(s9.idx) + "). Csak szerencse: más adattal vagy folyamatos adásnál hiba lenne."; }
      else { cls = "good"; txt = "Helyes vétel: minden minta a saját bitjébe esett. Tartalék a STOP-mintánál: " + fmt(0.5 - Math.abs(delta), 3) + " bitidő."; }
      verdict.className = "t06-msg " + cls;
      verdict.appendChild(el("div", { text: head }));
      verdict.appendChild(el("div", { text: txt }));
    }
    function onRange() {
      st.err = Number(rng.value);
      rngLbl.textContent = "Vevő baud-eltérése: " + (st.err > 0 ? "+" : st.err < 0 ? "−" : "") + fmt(Math.abs(st.err), 1) + " %" + (st.err > 0 ? " (vevő gyorsabb)" : st.err < 0 ? " (vevő lassabb)" : " (pontos)");
      interact(); player.pause(); st.cur = ctx.reducedMotion ? 99 : st.cur; build(); if (ctx.reducedMotion) { st.cur = m.end; render(); }
    }
    rng.addEventListener("input", onRange);
    chk.addEventListener("change", function () { st.b2b = chk.checked; interact(); build(); if (st.cur > m.end) { st.cur = m.end; render(); } });
    inVal.addEventListener("input", function () {
      var v = parseValue(inVal.value);
      if (v === null) return;
      st.val = v & 0xff; interact(); build();
    });
    rngLbl.textContent = "Vevő baud-eltérése: 0,0 % (pontos)";
    m = model();
    if (ctx.reducedMotion) st.cur = m.end;
    build();
    return function cleanup() { player.pause(); };
  }

  /* ================================================================== */
  /* CONTENT                                                             */
  /* ================================================================== */
  var sections = [
    {
      id: "soros-parhuzamos",
      title: "Soros és párhuzamos adatátvitel",
      html: [
        "<p><strong>Párhuzamos átvitel</strong> (parallel transmission): egy adategység (pl. egy bájt) összes bitje <em>egyszerre</em>, bitenként külön vezetéken halad. Egy n bites szóhoz n adatvezeték, általában egy ütemező/érvényesítő jel (órajel vagy <em>strobe</em>) és közös föld (GND) kell; egy ütem alatt egy teljes szó megy át.</p>",
        "<p><strong>Soros átvitel</strong> (serial transmission): a bitek <em>időben egymás után</em> haladnak egyetlen adatvezetéken (vagy egyetlen differenciális éren). Egy n bites szó átviteléhez legalább n bitidő kell, és kell egy megállapodás arról, melyik bit jön először (UART-nál a legkisebb helyiértékű, LSB).</p>",
        "<table><thead><tr><th>Szempont</th><th>Párhuzamos</th><th>Soros</th></tr></thead><tbody>",
        "<tr><td>Vezetékszám</td><td>sok (n adat + vezérlő + GND)</td><td>kevés (1 adat / irány + GND, esetleg órajel)</td></tr>",
        "<tr><td>Átvitel ütemenként</td><td>n bit</td><td>1 bit</td></tr>",
        "<tr><td>Elcsúszás (skew)</td><td>a vezetékek eltérő késleltetése miatt a bitek nem egyszerre érkeznek – nagy órajelnél ez korlátoz</td><td>nincs vezetékek közötti elcsúszás</td></tr>",
        "<tr><td>Áthallás (crosstalk), EMI</td><td>sok szomszédos, egyszerre kapcsoló vezeték → erős</td><td>kisebb; differenciális jelzéssel tovább csökkenthető</td></tr>",
        "<tr><td>Távolság, költség</td><td>rövid távolság, drága kábel/csatlakozó</td><td>nagyobb távolság, olcsó kábel</td></tr>",
        "<tr><td>Példák</td><td>Centronics/IEEE 1284 nyomtatóport, PATA (IDE), régi PCI; ma főleg chipen/NYÁK-on belüli buszok (pl. DDR memória adatbusza)</td><td>UART/RS-232, SPI, I²C, CAN, USB, Ethernet, SATA, PCI Express</td></tr>",
        "</tbody></table>",
        "<p><strong>Miért szorította ki nagy sebességen a soros átvitel a párhuzamosat?</strong> A párhuzamos busz órajelét az elcsúszás és az áthallás korlátozza: ha a vezetékek késleltetés-különbsége összemérhető a bitidővel, egy szó bitjei különböző órajelciklusban érkeznek. A soros kapcsolatnál nincs ilyen probléma, ezért sokkal nagyobb bitsebességgel hajtható (gyakran differenciális jelzéssel és órajel-visszanyeréssel). Így váltotta a PATA-t a SATA, a PCI-t a PCI Express, a párhuzamos nyomtatóportot az USB.</p>",
        "<p><strong>Irányok szerint</strong>: <em>simplex</em> – csak egy irány; <em>félduplex</em> (half-duplex) – mindkét irány, de felváltva (pl. kétvezetékes RS-485); <em>duplex</em> (full-duplex) – egyszerre mindkét irány (pl. UART külön TX és RX vezetékkel).</p>",
        "<p>Az animációban egy párhuzamos és egy soros kapcsolat fut egymás mellett. Növeld az órajelet: ugyanaz a nanoszekundumban mért elcsúszás nagyobb hányada lesz az ütemnek, és egy ponton a párhuzamos vétel elromlik.</p>"
      ].join(""),
      widget: serialParallelWidget,
      keyPoints: [
        "Párhuzamos: n bit egyszerre n vezetéken; soros: bitek egymás után egy vezetéken.",
        "A párhuzamos busz sebességét az elcsúszás (skew) és az áthallás korlátozza, ezért rövid távra való.",
        "Nagy sebességen és távolságon a soros átvitel nyert (SATA, PCIe, USB).",
        "Simplex / félduplex / duplex: az UART külön TX és RX vezetékkel duplex."
      ]
    },
    {
      id: "szinkron-aszinkron",
      title: "Szinkron és aszinkron átvitel",
      html: [
        "<p>A vevőnek tudnia kell, <em>mikor</em> vegyen mintát a jelből. Ennek két alapvető módja van.</p>",
        "<h3>Szinkron átvitel (synchronous)</h3>",
        "<ul><li>Az adó és a vevő <strong>közös időzítést</strong> használ: vagy külön órajel-vezetéken (pl. SPI: SCK, I²C: SCL, USART szinkron módban: CK láb), vagy az órajel a jelbe van kódolva, és a vevő visszanyeri (órajel-visszanyerés, clock recovery – pl. Manchester-kódolás a 10BASE-T Etherneten, NRZI bitbeszúrással az USB-n).</li>",
        "<li>A vevő minden bitet az órajel egy meghatározott élén mintavételez, így hosszú, folyamatos bitfolyam vagy blokk vihető át karakterenkénti keretezés nélkül; a többlet (overhead) kicsi.</li>",
        "<li>Ára: plusz órajel-vezeték, vagy bonyolultabb kódolás és vevő (PLL).</li></ul>",
        "<h3>Aszinkron (start-stop) átvitel (asynchronous)</h3>",
        "<ul><li><strong>Nincs közös órajel.</strong> A két fél előre megállapodik a bitsebességben (baud rate) és a keretformátumban; mindkettő a <em>saját</em>, független órájából (kvarc, kerámia rezonátor vagy belső RC-oszcillátor) állítja elő az időzítést.</li>",
        "<li>Minden karakter keretbe van zárva: a <strong>START bit</strong> lefutó éle jelzi a keret kezdetét, és erre szinkronizál a vevő; a <strong>STOP bit</strong> visszaviszi a vonalat a nyugalmi szintre, hogy a következő START él felismerhető legyen.</li>",
        "<li>A karakterek között tetszőleges hosszú szünet lehet. Mivel a vevő minden START élnél újraszinkronizál, a két óra eltérése csak egy kereten belül halmozódik – ezért rövid a keret (5–9 adatbit), és néhány százalékos óraeltérés még tűrhető.</li>",
        "<li>Ára: keretezési többlet, pl. 8N1-nél 10 bitből 2 nem adat → 20 % többlet, 80 % hatásfok.</li></ul>",
        "<p><em>Pontosítás:</em> az „aszinkron” itt karakterszintű: a karakterek bármikor kezdődhetnek, de egy kereten belül mindkét fél ugyanazt a <em>névleges</em> bitidőt használja.</p>",
        "<figure>", svgSyncAsync(), "<figcaption>Szinkron: a vevő az órajel élén mintavételez. Aszinkron: nincs órajel, a START lefutó éle indítja a vevő saját időzítését, a vevő a bitek közepén mintavételez.</figcaption></figure>"
      ].join(""),
      keyPoints: [
        "Szinkron: közös órajel (külön vezeték vagy a jelbe kódolva, clock recovery); folyamatos adatfolyam, kis többlet.",
        "Aszinkron: nincs órajel; előre egyeztetett baud és formátum; a START él minden karakternél újraszinkronizál.",
        "Az óraeltérés csak egy kereten belül halmozódik → rövid keret, néhány % tűrés.",
        "Az UART aszinkron; az USART szinkron módban külön órajelet is kiad."
      ]
    },
    {
      id: "uart-felepites",
      title: "Az UART felépítése, a TX és RX vezeték szerepe",
      html: [
        "<p>Az <strong>UART</strong> (Universal Asynchronous Receiver-Transmitter) hardveres periféria: a processzor felől párhuzamosan (adatbuszon, regisztereken keresztül) kapott adatot sorosítja és aszinkron kerettel kiküldi, illetve a beérkező soros keretből visszaállítja a párhuzamos adatot. Lehet a mikrovezérlőbe integrált periféria vagy önálló IC (klasszikus példa: a 16550 típusú UART). Az <strong>USART</strong> (Universal Synchronous/Asynchronous Receiver-Transmitter) szinkron módot is tud (külön órajel-kimenettel).</p>",
        "<h3>Fő egységei</h3>",
        "<ul>",
        "<li><strong>Busz-illesztés és regiszterek</strong>: adatregiszter(ek) (adáshoz pl. TDR / THR – Transmit Holding Register, vételhez RDR / RBR – Receive Buffer Register), vezérlőregiszterek (keretformátum, baud, engedélyezés, megszakítások), státuszregiszter (jelzőbitek, pl. TXE, TC, RXNE, FE, PE, ORE).</li>",
        "<li><strong>Baud-generátor</strong> (baud rate generator): programozható frekvenciaosztó, amely a rendszer- vagy perifériaórajelből előállítja a mintavételi ütemet (tipikusan 16 × baud) és ebből a bitütemet.</li>",
        "<li><strong>Adóegység</strong> (transmitter): adatregiszter → párhuzamos bemenetű, soros kimenetű léptetőregiszter (PISO, parallel-in serial-out), paritásgenerátor, vezérlő állapotgép → <strong>TX</strong> láb.</li>",
        "<li><strong>Vevőegység</strong> (receiver): <strong>RX</strong> láb → szinkronizáló, mintavevő (túlmintavételezés), start-detektor → soros bemenetű, párhuzamos kimenetű léptetőregiszter (SIPO) → adatregiszter; paritás- és STOP-ellenőrzés → hibajelzők.</li>",
        "<li>Opcionálisan: FIFO pufferek (a 16550-ben 16 bájtos adó- és vevő-FIFO), DMA-kérés, megszakítás-logika, hardveres folyamvezérlés (RTS/CTS).</li>",
        "</ul>",
        "<p><strong>TX</strong> (transmit) – az eszköz soros <em>kimenete</em>: ezen ad. <strong>RX</strong> (receive) – az eszköz soros <em>bemenete</em>: ezen vesz. Mivel az adó és a vevő két független egység, külön vezetéken, az UART egyszerre tud adni és venni (duplex).</p>",
        "<figure>", svgUartBlock(), "<figcaption>Az UART blokkvázlata. Az adó- és vevőág független; a közös baud-generátor mindkettőt ütemezi.</figcaption></figure>"
      ].join(""),
      keyPoints: [
        "UART = párhuzamos↔soros átalakító aszinkron kerettel; részei: regiszterek, baud-generátor, adó (PISO), vevő (SIPO + mintavevő).",
        "TX: az eszköz kimenete (ad), RX: az eszköz bemenete (vesz).",
        "Független adó- és vevőág → duplex működés.",
        "Állapotjelzők: TXE, TC, RXNE és hibák (FE, PE, ORE); lehet FIFO, DMA, megszakítás."
      ]
    },
    {
      id: "osszekotes",
      title: "Két eszköz összekötése (blokkvázlat)",
      html: [
        "<ul>",
        "<li><strong>Keresztkötés</strong> (cross-over): „A” eszköz TX-e → „B” eszköz RX-e, „B” TX-e → „A” RX-e. A lábnevek mindig az adott eszköz saját szemszögéből értendők, ezért TX-et TX-szel összekötni hiba (két kimenet ütközik, és nincs kommunikáció).</li>",
        "<li><strong>Közös föld (GND)</strong>: a jel egyvégű (single-ended), a feszültségszint a földhöz képest értelmezett. Közös GND nélkül nincs közös referencia, a vett szint bizonytalan.</li>",
        "<li><strong>Nincs órajel-vezeték</strong>; a két oldalt azonosan kell beállítani: baud, adatbitek, paritás, STOP bitek (pl. 115200 8N1).</li>",
        "<li>Csak egyirányú kommunikációhoz (pl. naplóüzenetek kiírása) elég a TX→RX vezeték és a GND.</li>",
        "<li>Opcionális <strong>hardveres folyamvezérlés</strong> (flow control): RTS (Request To Send) → a másik oldal CTS (Clear To Send) bemenetére, szintén keresztben. Ha a vevő nem tud több adatot fogadni, jelzi, és az adó vár.</li>",
        "<li>Az UART alapesetben <strong>pont-pont</strong> kapcsolat két eszköz között. Több eszközt egy vonalra kötni csak külön megoldással lehet (pl. RS-485 meghajtók, kilencbites címzéses mód).</li>",
        "<li><strong>Jelszintek</strong>: a két oldal logikai szintjeinek kompatibilisnek kell lennie (pl. 5 V-os kimenet 3,3 V-os bemenetre csak szintillesztéssel; RS-232 vonal nem köthető közvetlenül mikrovezérlő lábára – lásd a jelszintekről szóló kontextusrészt).</li>",
        "</ul>",
        "<figure>", svgConnect(), "<figcaption>Két UART eszköz összekötése: TX–RX keresztkötés, közös GND, opcionálisan RTS/CTS keresztben.</figcaption></figure>",
        "<p><em>Kontextus (RS-232):</em> ott a PC (DTE, Data Terminal Equipment) és a modem (DCE, Data Circuit-terminating Equipment) lábnevei a DTE szemszögéből vannak elnevezve, ezért DTE–DCE között egyenes kábel kell; két DTE (pl. két PC) között a TX/RX-et keresztező <em>null-modem</em> kábel. A 9 pólusú (DE-9) DTE csatlakozón: 2 = RxD, 3 = TxD, 5 = GND.</p>"
      ].join(""),
      keyPoints: [
        "TX → RX és RX ← TX (keresztkötés), plusz közös GND – órajel-vezeték nincs.",
        "Mindkét oldalon azonos baud és keretformátum kell (pl. 115200 8N1).",
        "RTS/CTS opcionális hardveres folyamvezérlés, szintén keresztben.",
        "Pont-pont kapcsolat; a jelszinteknek kompatibilisnek kell lenniük."
      ]
    },
    {
      id: "adatkeret",
      title: "Az UART adatkeret: START, adatbitek, paritás, STOP",
      html: [
        "<ul>",
        "<li><strong>Nyugalmi szint</strong> (idle): adás nélkül a vonal logikai 1 szinten áll (régi távírós elnevezéssel <em>mark</em>); TTL/CMOS szintű UART-nál ez magas feszültség. Ennek történeti oka a távíró/áramhurok: ott a megszakadt hurok jelentett space-t (0). Ma egy szakadt vonal nem feltétlenül látszik 0-nak (a felhúzóellenállásos TTL RX bemenet nyitva 1-et olvas, a nyitott RS-232 vevőbemenetet a vevő mark-nak, azaz 1-nek veszi); ami felismerhető, az a földre zárt vagy tartósan alacsonyan tartott vonal (folyamatos 0 = break).</li>",
        "<li><strong>START bit</strong>: mindig pontosan 1 bit, logikai 0 (<em>space</em>). Az 1→0 átmenet (lefutó él) jelzi a keret kezdetét, erre szinkronizál a vevő.</li>",
        "<li><strong>Adatbitek</strong>: 5–9 bit (leggyakrabban 8), <strong>LSB-first</strong> sorrendben: először a legkisebb helyiértékű bit (D0) megy ki.</li>",
        "<li><strong>Paritásbit</strong> (parity, opcionális): <em>páros</em> (even) paritásnál a paritásbitet úgy választjuk, hogy az adatbitek és a paritásbit egyeseinek száma <em>páros</em> legyen; <em>páratlan</em> (odd) paritásnál páratlan. Csak páratlan számú bithibát jelez, kettőt nem; javítani nem tud. (Ritkábban: <em>mark</em>/<em>space</em> paritás – mindig 1 / mindig 0.)</li>",
        "<li><strong>STOP bit(ek)</strong>: logikai 1, hossza 1, 1,5 vagy 2 bitidő. Lezárja a keretet, és garantálja, hogy a következő START előtt a vonal legalább ennyi ideig nyugalmi szinten legyen (így a következő lefutó él felismerhető). A vevő ellenőrzi: ha a STOP bit helyén 0-t lát → keretezési hiba (több STOP bitnél a vevők jellemzően csak az elsőt ellenőrzik, pl. 16550, ATmega328P). Az 1,5 STOP bit implementációfüggő (pl. a 16550-nél csak 5 adatbites keretnél választható).</li>",
        "</ul>",
        "<p><strong>Jelölés:</strong> <code>adatbitek–paritás–STOP bitek</code>, pl. <code>8N1</code> = 8 adatbit, nincs paritás, 1 STOP; <code>7E1</code> = 7 adatbit, páros paritás, 1 STOP; <code>8O2</code>. A keret hossza bitidőben: <code>1 (START) + N (adat) + P (0 vagy 1) + S (1; 1,5; 2)</code>; 8N1 → 10, 8E1 → 11, 8E2 → 12.</p>",
        "<p><strong>Példa:</strong> „A” = 0x41 = 0100 0001₂. 8N1 kerettel időrendben: idle (1) · START 0 · adat <code>1 0 0 0 0 0 1 0</code> (D0…D7) · STOP 1 · idle. Két egyes van benne, így páros paritásnál P = 0, páratlannál P = 1. Vigyázz: az oszcilloszkóp képén az LSB van <em>balra</em> (időben előbb), tehát a bitsorrend a megszokott írásmód tükörképe.</p>",
        "<p><strong>Kilencbites mód</strong> (multiprocessor communication): a 9. bit jelzi, hogy a keret cím vagy adat; így egy vonalon több vevő közül a megcímzett veszi az adatot.</p>",
        "<p>Építsd fel a keretet mezőről mezőre: írj be egy karaktert, válaszd ki a formátumot és a baud rate-et, majd játszd le vagy léptesd bitenként.</p>"
      ].join(""),
      widget: frameWidget,
      keyPoints: [
        "Idle = 1 (magas); START = egy 0 bit, lefutó éle szinkronizál; STOP = 1 (1; 1,5 vagy 2 bitidő).",
        "5–9 adatbit, LSB-first; „A” (0x41) a vonalon: 1 0 0 0 0 0 1 0.",
        "Páros paritás: az adat + P egyeseinek száma páros; csak páratlan számú bithibát jelez.",
        "Keret = 1 + N + P + S bitidő; 8N1 = 10 bitidő."
      ]
    },
    {
      id: "baud-bitido",
      title: "Baud rate, bitidő, hasznos adatsebesség – példaszámítások",
      html: [
        "<p><strong>Baud rate</strong> (jelzési sebesség, mértékegysége a baud, Bd): másodpercenkénti szimbólumok (jelállapotok) száma. A <strong>bitsebesség</strong> (bit/s) = baud × (bit/szimbólum). Az UART kétállapotú (bináris, NRZ) jelet használ, egy szimbólum = 1 bit, ezért nála a baud számértéke megegyezik a vonali bitsebességgel (a START, paritás és STOP bitekkel együtt). Többszintű modulációnál (pl. modemek) a kettő eltér.</p>",
        "<p><strong>Bitidő</strong> (bit time): <code>T_bit = 1 / baud</code>. <strong>Keretidő</strong>: <code>T_keret = (1 + N + P + S) · T_bit</code>. Folyamatos adásnál a <strong>karaktersebesség</strong> <code>baud / (1+N+P+S)</code>, a <strong>hasznos adatsebesség</strong> <code>N · baud / (1+N+P+S)</code>, a hatásfok <code>N / (1+N+P+S)</code>.</p>",
        "<table><thead><tr><th>Beállítás</th><th>T_bit</th><th>Keret</th><th>T_keret</th><th>Max. bájt/s</th><th>Hasznos bit/s</th><th>Hatásfok</th></tr></thead><tbody>",
        "<tr><td>9600 8N1</td><td>104,17 µs</td><td>10 bit</td><td>1,0417 ms</td><td>960</td><td>7680</td><td>80 %</td></tr>",
        "<tr><td>115 200 8N1</td><td>8,68 µs</td><td>10 bit</td><td>86,81 µs</td><td>11 520</td><td>92 160</td><td>80 %</td></tr>",
        "<tr><td>9600 8E1</td><td>104,17 µs</td><td>11 bit</td><td>1,1458 ms</td><td>872,7</td><td>6981,8</td><td>72,7 %</td></tr>",
        "<tr><td>115 200 8E2</td><td>8,68 µs</td><td>12 bit</td><td>104,17 µs</td><td>9600</td><td>76 800</td><td>66,7 %</td></tr>",
        "</tbody></table>",
        "<p><strong>Kidolgozott példa:</strong> mennyi idő 1 KiB (1024 bájt) átvitele 115 200 baud, 8N1 mellett, szünet nélkül? 1024 · 10 bit = 10 240 bit; 10 240 / 115 200 ≈ 88,9 ms. Ugyanez 9600 baudon 10 240 / 9600 ≈ 1,067 s.</p>",
        "<p><strong>Szabványos baud-értékek</strong>: 300, 1200, 2400, 4800, 9600, 19 200, 38 400, 57 600, 115 200, (230 400, 460 800, 921 600 …).</p>",
        "<h3>Baud-generátor és a baud-hiba</h3>",
        "<p>A baud-generátor egy osztó: <code>osztó = f_clk / (k · baud)</code>, ahol k a túlmintavételezés (tipikusan 16, egyes UART-oknál választhatóan 8). Az osztó egész (vagy véges törtrészű), ezért a tényleges baud eltérhet a kívánttól:</p>",
        "<ul>",
        "<li>16550: 1,8432 MHz, k = 16 → 1 843 200 / 16 = 115 200, tehát 115 200 baudhoz az osztó 1, 9600 baudhoz 12 – pontosan.</li>",
        "<li>16 MHz, k = 16, 115 200 baud: 16 000 000 / (16 · 115 200) ≈ 8,68 → 9 → 111 111 Bd, hiba ≈ −3,5 % (túl nagy). k = 8 (AVR „U2X”): ≈ 17,36 → 17 → 117 647 Bd, hiba ≈ +2,1 %. (AVR-en a regiszterbe <code>UBRR = osztó − 1</code> kerül.)</li>",
        "<li>Törtrészes osztó (pl. STM32: 4 bites törtrész 16× módban): 16 MHz-ből 8,6875 → ≈ 115 108 Bd, hiba ≈ −0,08 %.</li>",
        "<li>„UART-barát” kvarcok (1,8432; 3,6864; 7,3728; 11,0592; 14,7456 MHz): ezek az 1,8432 MHz egész számú többszörösei, így velük a szokásos 300 … 115 200 Bd sor minden értéke pontosan (hiba nélkül) előállítható (a ritka 110, 134,5 és 56 000 Bd nem) (pl. 11,0592 MHz / (16 · 115 200) = 6). E fölött csak ott pontos, ahol f_clk / (16 · baud) egész szám (pl. 14,7456 MHz → 230 400 / 460 800 / 921 600 Bd); a 11,0592 MHz-ből 460 800 Bd-hez 16×-os mintavételnél 1,5-ös osztó kellene.</li>",
        "</ul>",
        "<p><strong>Mekkora eltérés tűrhető?</strong> A vevő a START élre szinkronizál, és onnan a saját órája szerint mintavételez a bitek közepén. 8N1 keretnél az utolsó (STOP) minta ideálisan 9,5 bitidővel a START él után van; ennek a STOP biten belül kell maradnia, azaz legfeljebb ±0,5 bitidőt csúszhat. <em>Egyszerűsített</em> számítás (egyetlen bitközépi minta, ideális élek): ±0,5 / 9,5 ≈ ±5,3 %; ha a START él észlelésének 1/16 bitnyi bizonytalanságát is figyelembe vesszük, kb. ±4,6 %. Ez a két oldal <em>együttes</em> eltérése; zaj, lassú élek és a többmintás döntés miatt a gyakorlatban oldalanként kb. ±2 % alatt célszerű maradni (a keret hosszától függően jellemzően ±1,5…3 % az elfogadott érték).</p>"
      ].join(""),
      widget: baudCalcWidget,
      keyPoints: [
        "T_bit = 1/baud: 9600 Bd → 104,17 µs; 115 200 Bd → 8,68 µs.",
        "8N1: 10 bitidő/bájt → 9600 Bd: 960 bájt/s (7680 bit/s hasznos), 115 200 Bd: 11 520 bájt/s (92 160 bit/s), hatásfok 80 %.",
        "UART-nál baud = vonali bit/s (bináris jelzés), de a hasznos adatsebesség kisebb.",
        "Osztó = f_clk / (16 · baud); kerekítési hiba → a két oldal együtt legfeljebb néhány % eltérést tűr."
      ]
    },
    {
      id: "adas-vetel",
      title: "Az adatküldés és az adatfogadás folyamata",
      html: [
        "<h3>Adás lépései</h3>",
        "<ol>",
        "<li><strong>Inicializálás</strong>: lábak beállítása UART funkcióra, baud (osztó), keretformátum, adó engedélyezése (pl. TE bit).</li>",
        "<li>A szoftver (vagy DMA) megvárja, hogy az adatregiszter üres legyen (<strong>TXE</strong>, AVR-en UDRE = 1), majd beírja a bájtot (TDR/THR/UDR). Az írás törli a TXE-t.</li>",
        "<li>Ha a léptetőregiszter szabad, a hardver átmásolja bele az adatot, és a TXE újra 1 lesz: a következő bájt már beírható, miközben az előző még megy ki (kettős pufferelés → szünet nélküli, folyamatos adás).</li>",
        "<li>Az adóegység bitütemenként kiadja a START bitet, az adatbiteket LSB-vel kezdve, az esetleges paritásbitet és a STOP bit(ek)et.</li>",
        "<li>Ha a STOP bit végéig nem érkezett új adat, a <strong>TC</strong> (Transmission Complete; AVR: TXC) jelző 1 lesz, a vonal nyugalmi (1) szinten marad. A TC-t akkor kell figyelni, ha biztosan tudni kell, hogy az utolsó bit is kiment (pl. RS-485 adásirány visszakapcsolása vagy alvó mód előtt).</li>",
        "</ol>",
        "<h3>Vétel lépései</h3>",
        "<ol>",
        "<li><strong>Inicializálás</strong>: ugyanaz a baud és formátum, vevő engedélyezése (RE), igény szerint vételi megszakítás engedélyezése.</li>",
        "<li>A vevő a mintavételi ütemmel (pl. 16 × baud) figyeli az RX vonalat; lefutó élnél elindítja a számlálót, és a START bit közepén ellenőrzi, hogy a vonal még mindig 0-e.</li>",
        "<li>Ezután bitidőnként, a bitek közepén mintavételez, és a biteket belépteti a vételi léptetőregiszterbe (az LSB érkezik először).</li>",
        "<li>A paritásbitet (ha van) ellenőrzi (→ PE), a STOP bit helyén 1-et vár (→ FE, ha 0).</li>",
        "<li>A kész bájt átkerül a vételi adatregiszterbe, az <strong>RXNE</strong> (AVR: RXC) jelző 1 lesz → megszakítás vagy lekérdezés. A szoftver kiolvassa az adatot (ez általában törli a jelzőt). Ha nem olvassa ki, mielőtt a következő karakter is beérkezik → túlcsordulás (ORE).</li>",
        "</ol>",
        "<h3>Kezelési módok</h3>",
        "<ul><li><strong>Lekérdezéses</strong> (polling): a CPU ciklusban figyeli a jelzőket – egyszerű, de foglalja a CPU-t.</li>",
        "<li><strong>Megszakításos</strong> (interrupt): TXE/RXNE megszakítás, a kiszolgáló rutin tipikusan körpufferbe (ring buffer) ír/olvas.</li>",
        "<li><strong>DMA</strong>: nagyobb adatblokkokat a DMA-vezérlő mozgat a memória és az UART adatregisztere között, CPU-beavatkozás nélkül.</li></ul>",
        "<p><em>Kontextus – folyamvezérlés:</em> hardveres (RTS/CTS vezetékek) vagy szoftveres (XON/XOFF: a vevő a 0x11 (XON) és 0x13 (XOFF) vezérlőkarakterekkel kéri a folytatást / szünetet).</p>"
      ].join(""),
      keyPoints: [
        "Adás: TXE=1 → írás az adatregiszterbe → léptetőregiszter → START, adat (LSB először), paritás, STOP → TC=1.",
        "Kettős pufferelés: TXE már akkor 1, amikor az előző bájt még megy ki.",
        "Vétel: lefutó él → START ellenőrzés a bit közepén → bitközépi mintavétel → paritás/STOP ellenőrzés → RXNE.",
        "Kezelés: polling, megszakítás (körpuffer) vagy DMA."
      ]
    },
    {
      id: "ado-egyseg",
      title: "Az UART adóegység működése (blokkvázlat és idődiagram)",
      html: [
        "<p>Az adóegység feladata a párhuzamos adat sorosítása és a keret előállítása. Részei:</p>",
        "<ul>",
        "<li><strong>Adatregiszter</strong> (TDR/THR, esetleg FIFO): ide írja a CPU a következő bájtot.</li>",
        "<li><strong>Léptetőregiszter</strong> (shift register, PISO): a vezérlő a keret elején párhuzamosan betölti az adatregiszterből, majd minden bitütemre egy helyet jobbra léptet; a kilépő bit (először D0) a TX vonalra kerül.</li>",
        "<li><strong>Paritásgenerátor</strong>: az adatbitek kizáró VAGY (XOR) kapcsolata adja a páros paritásbitet (páratlan paritásnál ennek negáltját).</li>",
        "<li><strong>Kimeneti választó</strong>: állapottól függően 0-t (START), adatbitet, paritásbitet vagy 1-et (STOP és idle) ad a TX lábra.</li>",
        "<li><strong>Vezérlő állapotgép és bitszámláló</strong>: IDLE → START → ADAT (N-szer) → (PARITÁS) → STOP → IDLE (vagy azonnal új START, ha az adatregiszterben vár a következő bájt).</li>",
        "<li><strong>Baud-generátor</strong>: az f_clk-ból osztással 16× ütemet állít elő; az adónak ebből minden 16. ütem, azaz bitidőnként egy ütem kell (az adó nem túlmintavételez, csak bitidőnként vált).</li>",
        "</ul>",
        "<figure>", svgTxBlock(), "<figcaption>Az adóegység blokkvázlata: adatregiszter → léptetőregiszter (PISO) → kimeneti választó → TX; a vezérlést a baud-generátor ütemezi.</figcaption></figure>",
        "<p><strong>Idődiagram:</strong> a CPU beírja a bájtot (TXE → 0); a következő bitütemnél az adat a léptetőregiszterbe kerül (TXE → 1), a TX vonal 0-ra vált (START). Ezután minden bitütemnél a következő adatbit kerül ki, majd a STOP bit (1). A STOP bit végén – ha nincs új adat – a TC jelző 1 lesz. <em>Egyszerűsítés:</em> a jelzők pontos időzítése és törlési módja típusonként eltér (lásd az adott eszköz referencia-kézikönyvét).</p>",
        "<figure>", svgTxTiming(), "<figcaption>Az adó idődiagramja egy bájt („A”, 8N1) kiküldésekor.</figcaption></figure>"
      ].join(""),
      keyPoints: [
        "Adó: adatregiszter → PISO léptetőregiszter (jobbra léptet, D0 megy ki először) → TX.",
        "A vezérlő állapotgép sorrendje: IDLE → START → N adatbit → (paritás) → STOP → IDLE.",
        "Paritásgenerátor: XOR az adatbitekre (páros paritás), páratlannál negálva.",
        "A baud-generátor bitidőnként egy ütemet ad az adónak; TXE = adatregiszter üres, TC = adás befejeződött."
      ]
    },
    {
      id: "vevo-egyseg",
      title: "Az UART vevőegység: startbit-detektálás és túlmintavételezés",
      html: [
        "<p>A vevőnek nincs órajele az adótól, ezért a bitidőt a saját baud-generátorából méri, és a pontos fázist a START bit lefutó éléből állapítja meg. Ehhez <strong>túlmintavételezést</strong> (oversampling) használ: az RX vonalat a baud többszörösével, tipikusan <strong>16 × baud</strong> frekvenciával mintavételezi (egyes UART-ok 8× módot is ismernek: nagyobb baud érhető el, de kisebb a tűrés).</p>",
        "<h3>Működés lépésről lépésre</h3>",
        "<ol>",
        "<li><strong>IDLE</strong>: a vevő 16× ütemmel figyeli a vonalat, 1→0 átmenetre (lefutó élre) vár. Mivel az él két ütem között bárhol lehet, az észlelés bizonytalansága legfeljebb 1/16 bitidő.</li>",
        "<li><strong>START-ellenőrzés</strong>: az él után elindul egy 0–15-ig számoló tick-számláló. Kb. 8 tick (fél bitidő) múlva, a START bit <em>közepén</em> újra mintát vesz: ha a vonal még 0, érvényes a START bit; ha már 1, csak zajtüske volt (hamis START), és visszatér IDLE-be.</li>",
        "<li><strong>Adatbitek</strong>: ettől kezdve minden 16. ticknél – vagyis mindig a következő bit <em>közepén</em> – mintát vesz, és a bitet belépteti a vételi léptetőregiszterbe. Sok UART a bitközép körüli 3 mintából többségi döntéssel (majority voting) határoz (pl. ATmega328P: a 8., 9. és 10. minta), ez szűri a rövid zajt.</li>",
        "<li><strong>Paritás és STOP</strong>: a paritásbitet összeveti a vett adatbitekből számolttal (eltérés → paritáshiba), a STOP bit közepén 1-et vár (0 → keretezési hiba).</li>",
        "<li><strong>Átadás</strong>: a bájt az RX adatregiszterbe kerül, RXNE = 1; a vevő újra lefutó élre vár. Minden új START élnél újraszinkronizál, ezért az óraeltérés nem halmozódik kereteken át.</li>",
        "</ol>",
        "<p><strong>Miért a bit közepén?</strong> Ott a legnagyobb a távolság mindkét bitváltástól (±0,5 bitidő), így ott a legnagyobb a tartalék az óraeltéréssel, az élek bizonytalanságával (jitter) és a lassú fel- és lefutással szemben. <strong>Miért 16×?</strong> Mert így a START él helye 1/16 bitidő pontossággal ismert, és a bit közepe 8 tick-kel később jól megtalálható.</p>",
        "<p>Az RX bemenet aszinkron a vevő órajeléhez képest, ezért a mintavevő előtt tipikusan egy kétfokozatú flip-flopos szinkronizáló áll (a metastabilitás ellen).</p>",
        "<figure>", svgRxBlock(), "<figcaption>A vevőegység blokkvázlata: RX → szinkronizáló → mintavevő (16×) → SIPO léptetőregiszter → adatregiszter; a vezérlő FSM a tick- és bitszámlálóval dönti el a mintavételi pillanatokat.</figcaption></figure>",
        "<figure>", svgRxTiming(), "<figcaption>A vevő idődiagramja egy bájt („A”, 8N1) vételekor. Fent: az RX vonal a bitközepi mintavételi pontokkal (●); a STOP bit közepén vett mintánál RXNE = 1 lesz, és itt értékelődik ki a keretezési hiba (FE) és – ha van paritásbit – a paritáshiba (PE); RXNE akkor törlődik, amikor a szoftver kiolvassa az adatregisztert. Lent: a START bit nagyítva, a 16×-os tickekkel: a lefutó él elindítja a számlálót, a 8. ticknél (a START bit közepén) a vevő ellenőrzi, hogy a vonal még 0; ezután 16 tickenként, mindig a következő bit közepén vesz mintát.</figcaption></figure>",
        "<p>Az alábbi idődiagramon a vevő 16×-os ütemeit és a mintavételi pontokat látod. Állíts be baud-eltérést: a minták fokozatosan elcsúsznak a bitek közepéről, és kb. ±5 % körül a STOP-minta kicsúszik a STOP bitből. <em>A modell egyszerűsített:</em> 8N1 keret, bitenként egyetlen minta (a 8. ticknél), az élészlelés fél tick késéssel.</p>"
      ].join(""),
      widget: rxWidget,
      keyPoints: [
        "16× túlmintavételezés: lefutó él észlelése 1/16 bitidő pontossággal.",
        "START ellenőrzés a bit közepén (8. tick) → hamis START (zajtüske) kiszűrése.",
        "Ezután 16 tickenként, a bitek közepén mintavételez (gyakran 3 mintás többségi döntéssel).",
        "Minden START él újraszinkronizál; az óraeltérés hatása a keret végén (STOP-minta) a legnagyobb."
      ]
    },
    {
      id: "hibak",
      title: "Vételi hibák: keretezési, paritás- és túlcsordulási hiba",
      html: [
        "<table><thead><tr><th>Hiba</th><th>Mikor keletkezik?</th><th>Tipikus ok</th></tr></thead><tbody>",
        "<tr><td><strong>Keretezési hiba</strong> (framing error, FE)</td><td>A STOP bit helyén 0-t mintavételez a vevő.</td><td>eltérő baud vagy keretformátum, túl nagy órajel-eltérés, zaj, break, vagy a vevő keret közben csatlakozott és rossz élre szinkronizált</td></tr>",
        "<tr><td><strong>Paritáshiba</strong> (parity error, PE)</td><td>A vett paritásbit nem egyezik a vett adatbitekből számolttal.</td><td>zaj miatt átbillent bit (páratlan számú), eltérő paritásbeállítás</td></tr>",
        "<tr><td><strong>Túlfutási (túlcsordulási) hiba</strong> (overrun error, ORE/OE/DOR)</td><td>Új karakter érkezett be teljesen, de az előzőt a szoftver még nem olvasta ki a vételi adatregiszterből (vagy megtelt a FIFO).</td><td>lassú vagy letiltott megszakítás-kiszolgálás, túl nagy adatsebesség</td></tr>",
        "</tbody></table>",
        "<ul>",
        "<li>Túlcsordulásnál egy karakter mindenképp elvész; hogy melyik, az implementációfüggő (pl. a 16550 FIFO nélküli módban az előző karakter felülíródik; az STM32 USART-nál az adatregiszter tartalma megmarad, az új karakter vész el).</li>",
        "<li><strong>Break</strong> (szünetjel): a vonal egy teljes keretnél (START + adat + paritás + STOP) hosszabb ideig 0. A vevő csupa 0 adatot és keretezési hibát lát; sok UART külön jelzi (16550: BI). Szándékosan is használják, pl. a LIN-busz szinkronizáló „break” mezője.</li>",
        "<li>Egyes UART-ok <strong>zajjelzőt</strong> is adnak (pl. STM32: NF), ha a bitközép körüli minták nem egyeznek.</li>",
        "<li><strong>Rejtett hibák:</strong> a paritás páros számú bithibát nem vesz észre, és nagy baud-eltérésnél a STOP-minta véletlenül egy 1-es adatbitre is eshet – ilyenkor hibás az adat, mégsincs FE. Ezért az UART fölötti protokollok saját ellenőrzőösszeget/CRC-t használnak (pl. Modbus RTU: CRC-16).</li>",
        "<li>Az UART maga nem nyugtáz és nem ismétel; a hibajelzőket a szoftvernek kell kezelnie (eldobás, újrakérés a felsőbb protokollban).</li>",
        "</ul>"
      ].join(""),
      keyPoints: [
        "FE: a STOP bit helyén 0 (baud-eltérés, formátumhiba, zaj, break).",
        "PE: a paritás nem egyezik – csak páratlan számú bithibát jelez.",
        "ORE: új karakter jött, mielőtt az előzőt kiolvasták – adatvesztés.",
        "Az UART nem nyugtáz és nem ismétel: ellenőrzőösszeg/CRC a felsőbb rétegben kell."
      ]
    },
    {
      id: "fizikai-szintek",
      title: "Kontextus: fizikai jelszintek (TTL-szintű UART, RS-232, RS-485)",
      html: [
        "<p><em>Ez a rész kontextus: az UART a keretet és az időzítést határozza meg, a vonali feszültségszinteket a fizikai réteg (szintillesztő / meghajtó IC) adja.</em></p>",
        "<ul>",
        "<li><strong>TTL/CMOS szintű UART</strong> (a mikrovezérlő lábán): logikai 0 ≈ 0 V, logikai 1 ≈ a tápfeszültség (pl. 3,3 V vagy 5 V); nyugalmi szint magas. Rövid, NYÁK-on belüli vagy néhány 10 cm-es kapcsolatokra való.</li>",
        "<li><strong>RS-232</strong>: <em>invertált</em>, bipoláris jelzés. Logikai 1 (mark) = negatív feszültség, logikai 0 (space) = pozitív. A vevő +3…+15 V-ot 0-nak, −3…−15 V-ot 1-nek értelmez; a −3…+3 V közötti sáv átmeneti (nem definiált). Az adó terhelve legalább ±5 V-ot ad. Nyugalmi szinten tehát a vonal negatív. Mikrovezérlőhöz szintillesztő kell (pl. MAX232 5 V-ról, MAX3232 3–5,5 V-ról, töltéspumpával), ami egyben invertál is. Közvetlenül MCU-lábra kötni tilos (a ±12 V károsíthatja). Távolság: néhány 10 m, kis sebességen (a megengedett terhelőkapacitás korlátozott, kb. 2500 pF).</li>",
        "<li><strong>RS-485</strong>: differenciális (A/B érpár) jelzés, a vevő ±200 mV különbséget érzékel; többpontos (multidrop) busz, egységterhelésben mérve 32 vevőig, nagy távolság (kb. 1200 m-ig, kis sebességen); kétvezetékes változata félduplex, az adásirányt egy meghajtó-engedélyező jel kapcsolja (ehhez kell a TC jelző). Az UART kerete ugyanaz, csak a fizikai réteg más.</li>",
        "<li><strong>USB–UART átalakítók</strong> (pl. FT232R, CP2102, CH340): a PC-n virtuális soros portként (COM / ttyUSB) látszanak, a másik oldalon TTL szintű TX/RX/GND.</li>",
        "</ul>",
        "<figure>", svgLevels(), "<figcaption>Ugyanaz a keret TTL szintű UART-on és RS-232 vonalon: RS-232-n a polaritás fordított, a nyugalmi szint negatív.</figcaption></figure>"
      ].join(""),
      keyPoints: [
        "TTL szintű UART: 0 V = 0, V_CC = 1, idle magas.",
        "RS-232: invertált, ±3…±15 V; mark (1) negatív, space (0) pozitív; szintillesztő (MAX232/MAX3232) kell.",
        "RS-485: differenciális, többpontos, nagy távolság; a keret ugyanaz.",
        "A keret és az időzítés az UART dolga; a feszültségszint a fizikai rétegé."
      ]
    }
  ];

  var cards = [
    { q: "Mi a különbség a soros és a párhuzamos átvitel között?", a: "Párhuzamos: egy szó összes bitje egyszerre, külön vezetékeken megy (n adatvezeték + órajel/strobe + GND), egy ütem alatt egy szó. Soros: a bitek időben egymás után, egy adatvezetéken haladnak; egy n bites szó legalább n bitidő." },
    { q: "Miért szorította ki nagy sebességen a soros átvitel a párhuzamosat?", a: "A párhuzamos buszt az elcsúszás (skew: a vezetékek eltérő késleltetése) és az áthallás korlátozza; ha a késleltetés-különbség összemérhető a bitidővel, a bitek rossz ciklusba esnek. Egyetlen soros vonalon nincs vezetékek közötti elcsúszás, ezért nagy órajellel hajtható (pl. PATA→SATA, PCI→PCIe). A többsávos soros kapcsolatoknál (pl. PCIe x4) van sávok közötti elcsúszás, ezt sávonkénti órajel-visszaállítás és deskew (sávkiegyenlítés) kezeli." },
    { q: "Simplex, félduplex, duplex?", a: "Simplex: csak egy irány. Félduplex: mindkét irány, de felváltva (pl. kétvezetékes RS-485). Duplex (full-duplex): egyszerre mindkét irány (pl. UART külön TX és RX vezetékkel)." },
    { q: "Mi jellemzi a szinkron átvitelt?", a: "Közös időzítés: külön órajel-vezeték (SPI SCK, I²C SCL) vagy a jelbe kódolt órajel, amit a vevő visszanyer (Manchester, NRZI+bitbeszúrás). Folyamatos bitfolyam, kis keretezési többlet." },
    { q: "Mi jellemzi az aszinkron (start-stop) átvitelt?", a: "Nincs közös órajel; előre egyeztetett baud és formátum, mindkét fél saját órával. Minden karakter START és STOP bit közé van zárva; a START lefutó éle szinkronizál, így az óraeltérés csak egy kereten belül halmozódik." },
    { q: "Mit jelent az UART és az USART?", a: "UART: Universal Asynchronous Receiver-Transmitter – párhuzamos↔soros átalakító aszinkron kerettel. USART: Universal Synchronous/Asynchronous Receiver-Transmitter – szinkron módot is tud, külön órajel-kimenettel." },
    { q: "Melyek az UART fő blokkjai?", a: "Busz-illesztés és regiszterek (adat-, vezérlő-, státuszregiszter), baud-generátor, adóegység (adatregiszter + PISO léptetőregiszter + paritásgenerátor + FSM), vevőegység (szinkronizáló + mintavevő + start-detektor + SIPO léptetőregiszter + adatregiszter + hibadetektálás), opcionálisan FIFO, DMA, megszakítás, RTS/CTS." },
    { q: "Hogyan kell két UART eszközt összekötni?", a: "Keresztben: A.TX → B.RX és B.TX → A.RX, plusz közös GND. Opcionálisan RTS→CTS is keresztben. Órajel-vezeték nincs; mindkét oldalon azonos baud és formátum kell." },
    { q: "Miért kell a közös GND az UART kapcsolatban?", a: "Mert a jel egyvégű: a logikai szintet a földhöz mért feszültség adja. Közös referencia nélkül a vevő nem tudja értelmezni a szintet." },
    { q: "Mi az UART vonal nyugalmi (idle) szintje TTL-szinten?", a: "Logikai 1 (mark), azaz magas feszültség (pl. 3,3 V vagy 5 V). A START bit 0, ezért a keret kezdete egy lefutó él." },
    { q: "Mi a START bit szerepe?", a: "Pontosan 1 bit, logikai 0. Az idle (1) → 0 lefutó él jelzi a keret kezdetét; erre szinkronizál a vevő, és innen méri a bitidőket." },
    { q: "Mi a STOP bit szerepe és hossza?", a: "Logikai 1, hossza 1, 1,5 vagy 2 bitidő. Lezárja a keretet, biztosítja, hogy a következő START előtt a vonal nyugalmi szinten legyen (felismerhető lefutó él), és a vevő ellenőrzi (0 → keretezési hiba)." },
    { q: "Hány adatbit lehet, és milyen sorrendben megy?", a: "5–9 adatbit (leggyakrabban 8), LSB-first: először a legkisebb helyiértékű bit (D0)." },
    { q: "Páros és páratlan paritás – mit tud jelezni?", a: "Páros: az adatbitek + paritásbit egyeseinek száma páros; páratlan: páratlan. Csak páratlan számú bithibát jelez, a páros számút nem; javítani nem tud." },
    { q: "Mit jelent a 8N1, és hány bitidő a keret?", a: "8 adatbit, nincs paritás, 1 STOP bit. Keret: 1 START + 8 adat + 1 STOP = 10 bitidő (hatásfok 80 %)." },
    { q: "Baud rate vs. bit/s?", a: "Baud = szimbólum/s; bit/s = baud × bit/szimbólum. UART-nál bináris jelzés, 1 szimbólum = 1 bit, így a baud számértéke = vonali bit/s (START/STOP/paritás bitekkel együtt). A hasznos adatsebesség ennél kisebb." },
    { q: "Mekkora a bitidő 9600 és 115 200 baudon?", a: "T_bit = 1/baud: 9600 Bd → ≈ 104,17 µs; 115 200 Bd → ≈ 8,68 µs." },
    { q: "Mennyi a hasznos adatsebesség 115 200 baud, 8N1 mellett?", a: "Keret 10 bit → 11 520 bájt/s; hasznos: 8 · 11 520 = 92 160 bit/s (80 %). 9600 baudon: 960 bájt/s, 7680 bit/s." },
    { q: "Hogyan állítja elő a baud-generátor a baud-ot? (16550 példa)", a: "Osztó = f_clk / (16 · baud). 16550-nél 1,8432 MHz órajellel 115 200 baudhoz az osztó 1, 9600 baudhoz 12. Egész osztó → kerekítési hiba lehet (pl. 16 MHz-ből 115 200: ≈ −3,5 %)." },
    { q: "Hogyan működik az UART adó?", a: "A CPU az adatregiszterbe ír; a vezérlő betölti a PISO léptetőregiszterbe; bitütemenként kiadja a START (0), az adatbiteket (jobbra léptetés, D0 először), a paritást és a STOP-ot (1). A paritást XOR-kapu-lánc állítja elő." },
    { q: "Mi a különbség a TXE és a TC jelző között?", a: "TXE (adatregiszter üres): az adatregiszter újra írható – az előző bájt átkerült a léptetőregiszterbe, de még megy ki. TC (adás kész): a léptetőregiszterből az utolsó STOP bit is kiment, és nincs új adat." },
    { q: "Hogyan detektálja a vevő a START bitet 16×-os túlmintavételezéssel?", a: "16 × baud ütemmel figyeli az RX-et; lefutó élnél indítja a tick-számlálót; 8 tick múlva (a START bit közepén) újra mintavételez: ha 0 → érvényes START, ha 1 → zajtüske (hamis START), vissza IDLE-be. Ezután 16 tickenként mintavételez." },
    { q: "Miért a bit közepén mintavételez a vevő?", a: "Mert ott a legnagyobb a távolság mindkét bitváltástól (±0,5 bitidő), így ott a legnagyobb a tartalék az óraeltérés, a jitter, a lassú élek és a zaj ellen." },
    { q: "Mi a keretezési hiba (framing error)?", a: "A vevő a STOP bit helyén 0-t mintavételez. Okai: eltérő baud vagy formátum, túl nagy óraeltérés, zaj, break, rossz élre szinkronizálás." },
    { q: "Mi a túlfutási (túlcsordulási) hiba (overrun error)?", a: "Új karakter érkezett be teljesen, mielőtt a szoftver kiolvasta volna az előzőt a vételi adatregiszterből (vagy megtelt a FIFO) – egy karakter elvész." },
    { q: "Mekkora órajel-eltérést tűr egy 8N1 UART kapcsolat?", a: "Egyszerűsített számítás: a STOP-minta 9,5 bitidőnél van, és legfeljebb 0,5 bitidőt csúszhat → ≈ ±5,3 % (1/16 bites élészlelési bizonytalansággal ≈ ±4,6 %), a két oldal együtt. A gyakorlatban oldalanként ~±2 % alatt célszerű maradni." },
    { q: "TTL szintű UART vs. RS-232 jelszintek?", a: "TTL/CMOS: 0 V = 0, V_CC = 1, idle magas. RS-232: invertált: 1 (mark) = −3…−15 V, 0 (space) = +3…+15 V, ±3 V között átmeneti sáv; idle negatív. Szintillesztő kell (MAX232/MAX3232)." },
    { q: "Mi a break állapot?", a: "A vonal egy teljes keretnél hosszabb ideig 0 szinten van. A vevő csupa 0 adatot és keretezési hibát lát; sok UART külön jelzi (16550: BI); szándékosan is használják (pl. LIN break)." }
  ];

  var quiz = [
    { q: "Hány bájt vihető át legfeljebb másodpercenként 9600 baud, 8N1 beállítással, folyamatos adásnál?", options: ["1200", "960", "9600", "872"], answer: 1, explain: "8N1 keret = 1 + 8 + 1 = 10 bitidő, így 9600 / 10 = 960 bájt/s. A 1200 a START/STOP nélküli 9600/8 lenne; a 872 a 11 bites (8E1) kerethez tartozik." },
    { q: "Mekkora a bitidő 115 200 baudon?", options: ["8,68 µs", "86,8 µs", "1,15 µs", "104 µs"], answer: 0, explain: "T_bit = 1 / 115 200 s ≈ 8,68 µs. A 86,8 µs egy teljes 8N1 keret (10 bit) ideje; a 104 µs a 9600 baud bitideje." },
    { q: "Milyen sorrendben jelennek meg a vonalon az „A” (0x41 = 0100 0001₂) karakter adatbitjei 8N1 keretben?", options: ["0 1 0 0 0 0 0 1", "1 0 0 0 0 0 1 0", "1 0 1 1 1 1 1 0", "0 0 0 1 0 1 0 0"], answer: 1, explain: "Az UART LSB-first: először D0 = 1, majd D1…D7 = 0 0 0 0 0 1 0. Ez az írásmód tükörképe." },
    { q: "Mi az UART vonal nyugalmi (idle) szintje TTL szinten?", options: ["Logikai 0 (0 V)", "Logikai 1 (magas)", "Nagyimpedanciás (lebegő)", "Váltakozó 0/1 (órajel)"], answer: 1, explain: "Idle = logikai 1 (mark), magas feszültség. Ezért a START bit (0) lefutó éllel kezdődik, ami egyértelműen felismerhető." },
    { q: "7 adatbit, páros paritás (7E1): mi lesz a paritásbit a 0x41 adatnál (100 0001₂)?", options: ["0, mert az egyesek száma már páros", "1, mert az egyesek száma páros", "0, mert az MSB 1", "A paritás a STOP bitekből számolódik"], answer: 0, explain: "0x41-ben két egyes van. Páros paritásnál az adat + P egyeseinek száma legyen páros → P = 0. Páratlan paritásnál P = 1 lenne." },
    { q: "Mit jelez a keretezési hiba (framing error)?", options: ["A paritásbit nem egyezik", "A STOP bit helyén 0-t mintavételezett a vevő", "Az adatregiszter nem volt kiolvasva", "A START bit 1 volt"], answer: 1, explain: "FE: a STOP bit közepén a vonal 0. Tipikus ok a baud- vagy formátumeltérés, zaj vagy break. Az adatregiszter ki nem olvasása túlcsordulás (ORE)." },
    { q: "Mikor keletkezik túlcsordulási hiba (overrun)?", options: ["Ha a vevő a paritásbit értékét páratlannak mérte", "Ha új karakter érkezik, mielőtt az előzőt kiolvasták", "Ha a baud rate túl kicsire van állítva a vevőn", "Ha a TX és RX vezeték nincs keresztbe kötve"], answer: 1, explain: "Overrun: a szoftver nem olvasta ki időben a vett adatot (vagy megtelt a FIFO), és megérkezett a következő karakter – egy karakter elvész." },
    { q: "Miért használ a vevő túlmintavételezést (pl. 16× baud)?", options: ["Hogy a keret átvitelét a vonalon 16-szor gyorsabbá tegye", "Hogy a START élt 1/16 bit pontossággal megtalálja, és bitközépen mintavételezzen", "Hogy a paritásbitet a beérkező bitekből előre kiszámolja és ellenőrizze", "Hogy az adónak külön órajelet küldjön vissza a szinkronizáláshoz"], answer: 1, explain: "A vevőnek nincs órajele az adótól; a 16×-os mintavétellel az él 1/16 bitidő pontossággal ismert, és a bitközép (8 tick múlva) megtalálható. A bitsebességet nem növeli." },
    { q: "Hogyan kell két UART eszközt helyesen összekötni?", options: ["TX–TX, RX–RX, GND–GND", "TX–RX, RX–TX, GND–GND", "TX–RX, RX–TX, GND nem kell", "TX–RX, plusz órajel-vezeték"], answer: 1, explain: "Keresztkötés: mindkét eszköz a saját TX-én ad, a másik RX-én vesz; közös GND kell referenciának. UART-nál nincs órajel-vezeték." },
    { q: "Az RS-232 vonalon mi felel meg a logikai 1-nek (mark), és így a nyugalmi szintnek?", options: ["+3…+15 V", "−3…−15 V", "0 V", "+5 V (TTL)"], answer: 1, explain: "Az RS-232 invertált: mark (1) = negatív, space (0) = pozitív feszültség; a ±3 V közötti sáv átmeneti. Ezért kell szintillesztő (és invertáló) IC, pl. MAX232." },
    { q: "Melyik állítás igaz az aszinkron (UART) átvitelre?", options: ["Csak félduplex lehet, mert a TX és az RX ugyanazon a vezetéken osztozik", "A vevő minden START élnél újraszinkronizál, saját órájával mintavételez", "Külön órajel-vezetéken szinkronizálja a vevőt és az adót", "Nem kell előre egyeztetni a baud rate-et, mert a START bit hossza mindig fix"], answer: 1, explain: "Nincs órajel-vezeték; a baudot előre egyeztetni kell; a START él minden keretnél újraszinkronizál. Külön TX/RX-szel duplex." },
    { q: "Mi korlátozza elsősorban a párhuzamos buszok sebességét nagy órajelnél?", options: ["A STOP bitek hossza és a keretek közötti szünet", "Az elcsúszás (skew) és az áthallás a vezetékek között", "A túlmintavételezés hiánya és a rossz osztóérték", "A paritásbitek száma és a páros/páratlan beállítás"], answer: 1, explain: "A vezetékek eltérő késleltetése miatt egy szó bitjei nem egyszerre érkeznek; nagy órajelnél ez összemérhető a bitidővel. Ehhez jön az áthallás és az EMI." },
    { q: "Hány bitidő egy 8E2 keret?", options: ["10", "11", "12", "13"], answer: 2, explain: "1 START + 8 adat + 1 paritás + 2 STOP = 12 bitidő." },
    { q: "A 16550 UART 1,8432 MHz-es órajellel, 16× túlmintavételezéssel működik. Mekkora osztó kell 9600 baudhoz?", options: ["6", "12", "96", "192"], answer: 1, explain: "Osztó = 1 843 200 / (16 · 9600) = 1 843 200 / 153 600 = 12. (115 200 baudhoz: 1.)" },
    { q: "Miért mintavételez a vevő a START él után kb. 8 tick-kel (a START bit közepén) újra?", options: ["Hogy visszajelezze az adónak, hogy a vétel megkezdődött", "Hogy kiszűrje a zajtüskét: ha a vonal már 1, nem kezd vételbe", "Hogy kiszámolja a paritást a START bit közepén", "Hogy a START bit hosszából beállítsa a baud rate-et"], answer: 1, explain: "A bit közepén megerősíti a START bitet; ha a vonal ott már 1, csak egy rövid zajimpulzus volt, és a vevő visszatér IDLE-be. Ugyanez a pont a további bitközepek referenciája." },
    { q: "Mekkora a 8N1 keret hatásfoka (hasznos bit / összes bit)?", options: ["100 %", "88,9 %", "80 %", "72,7 %"], answer: 2, explain: "8 / 10 = 80 %. A 72,7 % a 8E1 (8/11), a 88,9 % pedig 8/9 lenne, ami nem UART keret." },
    { q: "Egyszerűsített számítással (bitközépi egyetlen minta, ideális élek) mekkora együttes órajel-eltérést tűr el egy 8N1 kapcsolat, mielőtt a STOP-minta kicsúszik a STOP bitből?", options: ["≈ 0,5 %", "≈ 5 %", "≈ 20 %", "≈ 50 %"], answer: 1, explain: "A STOP-minta 9,5 bitidőnél van, és ±0,5 bitidőt csúszhat: 0,5 / 9,5 ≈ 5,3 % (élészlelési bizonytalansággal ≈ 4,6 %). A gyakorlatban oldalanként ~2 % alatt célszerű maradni." },
    { q: "Mit jelez az adó TXE jelzője?", options: ["Az utolsó STOP bit is kiment, a léptetőregiszter is üres", "Az adatregiszter üres, a következő bájt már beírható", "Keretezési hiba történt a legutóbbi vételnél", "A vevő adatot kapott, és az kiolvasható a vételi regiszterből"], answer: 1, explain: "A TXE (transmit data register empty) jelzi, hogy az adóregiszter üres. Az adás teljes befejezését a TC (Transmission Complete) jelzi; a vétel kész jelzője az RXNE." }
  ];

  /* Spread the correct answers over all positions (options are rotated, content unchanged). */
  var TARGET = [2, 0, 3, 1, 0, 3, 2, 0, 1, 3, 2, 0, 3, 1, 2, 0, 3, 1];
  quiz.forEach(function (q, i) {
    var n = q.options.length, r = ((q.answer - TARGET[i % TARGET.length]) % n + n) % n, old = q.options;
    q.options = old.map(function (_, j) { return old[(j + r) % n]; });
    q.answer = ((q.answer - r) % n + n) % n;
  });

  var sources = [
    "Texas Instruments: PC16550D Universal Asynchronous Receiver/Transmitter with FIFOs, adatlap (SNLS378)",
    "Microchip: ATmega328P adatlap, USART0 fejezet (keretformátum, baud-osztó, adat- és órajel-visszanyerés, hibajelzők)",
    "STMicroelectronics: RM0090 referencia-kézikönyv (STM32F4), USART fejezet (túlmintavételezés, törtrészes baud-osztó, TXE/TC/RXNE/ORE/NF/FE/PE jelzők)",
    "Analog Devices (Maxim Integrated): Application Note 2141 – Determining Clock Accuracy Requirements for UART Communications",
    "Analog Devices: E. Peña, M. G. Legaspi – UART: A Hardware Communication Protocol Understanding Universal Asynchronous Receiver/Transmitter, Analog Dialogue 54-4 (2020)",
    "Texas Instruments: Interface Circuits for TIA/EIA-232-F (alkalmazási jegyzet, SLLA037); TI: RS-485 Design Guide (SLLA272)",
    "TIA/EIA-232-F és TIA/EIA-485-A szabványok (fizikai jelszintek – kontextus)",
    "A. S. Tanenbaum, T. Austin: Structured Computer Organization, 6. kiadás (soros/párhuzamos I/O, UART)",
    "Hivatalos tételsor: Beágyazott eszközök programozása, kommunikációs protokollok – 6. tétel (data/syllabus.js)"
  ];

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["06"] = {
    id: "06",
    sections: sections,
    cards: cards,
    quiz: quiz,
    sources: sources
  };
})();

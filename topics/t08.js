/* Topic 08 – I²C. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBP1HBNF.md only (C, G3 P22–P28, P31, G6), corrected by H5–H12, H45.
   Every drawing is a pure function of its state (SVG string), so label, control and picture cannot drift apart. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  function setAttrs(e, a) {
    if (!a) return;
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") e.textContent = v;
      else if (k === "html") e.innerHTML = v; // only strings built in this file
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : String(v));
    });
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    setAttrs(e, attrs);
    (kids || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function touch(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  function press(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function az(n) { return n === 1 || n === 5 ? "az " + n : "a " + n; } // Hungarian article before a number below 10
  function glue(s) { return s.replace(/<[^>]*>|([A-Z0-9])-([a-zé]{1,2})(?![a-zé])/g, function (m, x, y) { return x ? x + "-\u2060" + y : m; }); } // keeps "SDA-n" on one line
  function num(x, d) { return x.toFixed(d).replace(".", ","); }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t08w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t08w *{box-sizing:border-box}" +
    ".t08w .t08-g{display:grid;gap:8px;margin:8px 0}" +
    ".t08w .t08-g2{grid-template-columns:1fr 1fr}" +
    ".t08w .t08-g3{grid-template-columns:repeat(3,1fr)}" +
    ".t08w button{min-height:44px;min-width:44px;padding:6px 4px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t08w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t08w button:disabled{opacity:.45;cursor:default}" +
    ".t08w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t08w .t08-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t08w .t08-box p{margin:0 0 4px}" +
    ".t08w .t08-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t08w .t08-ok{color:var(--good);font-weight:700}" +
    ".t08w .t08-no{color:var(--bad);font-weight:700}" +
    ".t08w label{display:block;font-weight:600;font-size:14px}" +
    ".t08w input{display:block;width:100%;min-height:44px;font-family:monospace;font-size:17px;padding:6px 8px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);margin:4px 0 0}" +
    ".t08w input[aria-invalid=true]{border:2px solid var(--bad)}";

  function root(el) {
    el.textContent = "";
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t08w" });
    el.appendChild(r);
    return r;
  }

  // Step player shared by every figure with time in it. The state is one integer k = 0..o.max();
  // o.draw(k, f) draws the picture (f < 1: on the way from k-1 to k), o.text(k) returns the html of the status box.
  function player(ctx, r, o) {
    var still = !!ctx.reducedMotion, k = still ? o.max() : 0, playing = false, timer = 0, raf = 0;
    var pic = h("div"), box = h("div", { class: "t08-box", "aria-live": "polite" });
    var bPlay = btn("Lejátszás", function () { touch(ctx); if (playing) pause(); else play(); });
    var bBack = btn("Vissza", function () { touch(ctx); pause(); go(k - 1); });
    var bNext = btn("Tovább", function () { touch(ctx); pause(); go(k + 1, true); });
    var bReset = btn("Elölről", function () { touch(ctx); pause(); go(0); });
    r.appendChild(pic);
    r.appendChild(h("div", { class: "t08-g t08-g2" }, [bPlay, bNext, bBack, bReset]));
    if (o.stops) {
      var bJump = btn(o.jumpLabel, function () {
        touch(ctx); pause();
        var t = o.stops.filter(function (x) { return x > k; })[0];
        if (t !== undefined) go(t);
      });
      r.appendChild(h("div", { class: "t08-g" }, [bJump]));
    }
    r.appendChild(box);
    function endTween() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function go(to, anim) {
      endTween();
      k = Math.max(0, Math.min(o.max(), to));
      box.innerHTML = glue(o.text(k));
      bBack.disabled = k === 0;
      bNext.disabled = k === o.max();
      if (bJump) bJump.disabled = k === o.max();
      if (!anim || still || !o.ms || k === 0) { pic.innerHTML = o.draw(k, 1); return; }
      var t0 = null;
      pic.innerHTML = o.draw(k, 0);
      raf = requestAnimationFrame(function frame(ts) {
        if (t0 === null) t0 = ts;
        var f = Math.min(1, (ts - t0) / o.ms);
        pic.innerHTML = o.draw(k, f);
        raf = f < 1 ? requestAnimationFrame(frame) : 0;
      });
    }
    function pause() { playing = false; clearTimeout(timer); timer = 0; bPlay.textContent = "Lejátszás"; press(bPlay, false); }
    function play() {
      if (k >= o.max()) go(0);
      playing = true; bPlay.textContent = "Szünet"; press(bPlay, true);
      timer = setTimeout(tick, 350);
    }
    function tick() {
      go(k + 1, true);
      if (k >= o.max()) pause(); else timer = setTimeout(tick, o.every);
    }
    go(k);
    return {
      restart: function () { pause(); go(0); },
      end: function () { pause(); go(o.max()); },
      stop: function () { clearTimeout(timer); endTween(); }
    };
  }

  // ---------------------------------------------------------------- SVG string helpers
  var B = "font-weight:700;", MUT = "fill:var(--muted);";
  function T(x, y, s, st, anchor) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || "middle") + '" style="font-size:13px;fill:var(--text);pointer-events:none;' + (st || "") + '">' + s + "</text>"; }
  function L(pts, col, w, extra) { return '<polyline points="' + pts + '" style="fill:none;stroke:' + (col || "var(--text)") + ";stroke-width:" + (w || 2) + ";stroke-linejoin:round;" + (extra || "") + '"/>'; }
  function R(x, y, w, hh, col, fill, rx, sw) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="' + (rx === undefined ? 8 : rx) + '" style="fill:' + (fill || "var(--surface)") + ";stroke:" + (col || "var(--muted)") + ";stroke-width:" + (sw || 2) + '"/>'; }
  function DOT(x, y, col) { return '<circle cx="' + x + '" cy="' + y + '" r="4" style="fill:' + (col || "var(--text)") + '"/>'; }
  function HEAD(x, y, d, col) { // arrowhead with its tip at x, y; d: r l u d
    var p = { r: [-9, -5, -9, 5], l: [9, -5, 9, 5], u: [-5, 9, 5, 9], d: [-5, -9, 5, -9] }[d];
    return '<polygon points="' + x + "," + y + " " + (x + p[0]) + "," + (y + p[1]) + " " + (x + p[2]) + "," + (y + p[3]) + '" style="fill:' + (col || "var(--text)") + '"/>';
  }
  function svg(hh, label, inner) { return '<svg viewBox="0 0 340 ' + hh + '" role="img" aria-label="' + label + '" style="display:block;width:100%;max-width:460px;margin:0 auto">' + inner + "</svg>"; }
  function fig(s, cap) { return '<div style="margin:14px 0">' + s + '<p style="font-size:.85rem;color:var(--muted);text-align:center;margin:4px 0 0">' + cap + "</p></div>"; }
  function table(head, rows) {
    var c = ' style="padding:6px 5px;font-size:.84rem"';
    return ("<table><thead><tr>" + head.map(function (x) { return "<th" + c + ">" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td" + c + ">" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>").replace(/~/g, "\u00ad");
  }
  var SIG = { M: "var(--sig1)", S: "var(--sig2)", M2: "var(--sig3)", SCL: "var(--sig4)" };
  function RES(x, y, col) { return R(x - 6, y, 12, 28, col || "var(--text)", "var(--bg)", 0); } // resistor, 28 high
  function GND(x, y) { return L((x - 10) + "," + y + " " + (x + 10) + "," + y) + L((x - 6) + "," + (y + 4) + " " + (x + 6) + "," + (y + 4)) + L((x - 2) + "," + (y + 8) + " " + (x + 2) + "," + (y + 8)); }
  function BAND(x, y, w, hh, col, op) { return '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + hh + '" style="fill:' + col + ";opacity:" + (op || 0.18) + '"/>'; }

  // ---------------------------------------------------------------- figure: the bus with two pull-ups
  function drawBus() {
    var dev = [["Master", ""], ["1. slave", "1001000"], ["2. slave", "1001001"], ["3. slave", "1010000"]], s = "";
    s += L("4,22 44,22", "var(--text)", 3) + T(50, 26, "+3,3 V táp", B, "start");
    [[12, 104, SIG.SCL], [34, 80, SIG.M]].forEach(function (p) { s += L(p[0] + ",22 " + p[0] + ",34") + RES(p[0], 34) + L(p[0] + ",62 " + p[0] + "," + p[1] + " 336," + p[1], p[2], 3) + DOT(p[0], 22); });
    s += T(50, 53, "két felhúzó ellenállás (Rp)", "", "start") + T(334, 74, "SDA", B + "fill:var(--sig1);", "end") + T(334, 98, "SCL", B + "fill:var(--sig4);", "end");
    dev.forEach(function (d, i) {
      var x = 48 + i * 73;
      s += L((x + 18) + ",80 " + (x + 18) + ",136", SIG.M) + DOT(x + 18, 80, SIG.M) + L((x + 50) + ",104 " + (x + 50) + ",136", SIG.SCL) + DOT(x + 50, 104, SIG.SCL);
      s += R(x, 136, 68, 72, i ? null : "var(--text)", null, 6) + T(x + 18, 151, "SDA") + T(x + 50, 151, "SCL") + T(x + 34, 174, d[0], B) + T(x + 34, 195, i ? d[1] : "indít", MUT);
      s += L((x + 34) + ",208 " + (x + 34) + ",226", "var(--muted)") + DOT(x + 34, 226, "var(--muted)");
    });
    s += L("20,226 301,226", "var(--muted)") + GND(20, 226) + T(170, 246, "közös GND (föld)", MUT);
    return svg(252, "I²C busz: egy master és három slave közös SDA és SCL vonalon, mindkét vonalon felhúzó ellenállás a tápra, közös föld", s);
  }

  // ---------------------------------------------------------------- figure: one open-drain line, three switches
  var DEV = ["Master", "1. slave", "2. slave"];
  function drawLine(on, rp) {
    var low = on.some(Boolean), s = "", c = low ? "var(--sig3)" : rp ? "var(--good)" : "var(--muted)", last = 0;
    s += L("8,22 52,22", "var(--text)", 3) + T(58, 26, "+3,3 V", B, "start");
    if (rp) s += L("30,22 30,38") + RES(30, 38) + L("30,66 30,90") + T(42, 57, "Rp = 4,7 kΩ", "", "start");
    else s += '<rect x="24" y="38" width="12" height="28" style="fill:none;stroke:var(--muted);stroke-dasharray:3 3"/>' + L("30,22 30,32") + L("30,72 30,90") + T(42, 57, "nincs felhúzó", B + "fill:var(--bad);", "start");
    s += L("30,90 332,90", c, 4, low || rp ? "" : "stroke-dasharray:6 5;") + T(332, 80, "SDA: " + (low ? "LOW" : rp ? "HIGH" : "bizonytalan"), B + "fill:" + c + ";", "end");
    DEV.forEach(function (d, i) {
      var x = 100 + i * 94, o = on[i];
      s += R(x - 42, 108, 84, 88, o ? "var(--sig3)" : null, null, 8, o ? 3.5 : 2) + L(x + ",90 " + x + ",128") + DOT(x, 90) + DOT(x, 128) + DOT(x, 158);
      s += o ? L(x + ",128 " + x + ",158", "var(--text)", 4) : L(x + ",158 " + (x - 17) + ",131", "var(--text)", 4);
      s += L(x + ",158 " + x + ",176") + GND(x, 176) + T(x, 214, d, B) + T(x, 231, o ? "lehúzza" : "elengedi", o ? B + "fill:var(--sig3);" : MUT);
      if (o) last = x;
    });
    if (low && rp) {
      s += L("30,26 30,90 " + last + ",90", "var(--warn)", 3, "stroke-dasharray:5 4;");
      on.forEach(function (o, i) { if (o) s += L((100 + i * 94) + ",90 " + (100 + i * 94) + ",168", "var(--warn)", 3, "stroke-dasharray:5 4;") + HEAD(100 + i * 94, 175, "d", "var(--warn)"); });
      s += T(42, 73, "áram útja", B + "fill:var(--warn);", "start");
    }
    return svg(238, "Közös SDA vonal egy felhúzó ellenállással és három, a földre kapcsoló eszközzel", s);
  }
  function lineWidget(el, ctx) {
    var r = root(el), on = [false, false, false], rp = true;
    var pic = h("div"), box = h("div", { class: "t08-box", "aria-live": "polite" });
    r.appendChild(pic);
    var bs = DEV.map(function (d, i) { return btn("", function () { touch(ctx); on[i] = !on[i]; draw(); }); });
    var bR = btn("", function () { touch(ctx); rp = !rp; draw(); });
    r.appendChild(h("div", { class: "t08-g t08-g3" }, bs));
    r.appendChild(h("div", { class: "t08-g" }, [bR]));
    r.appendChild(box);
    function draw() {
      pic.innerHTML = drawLine(on, rp);
      bs.forEach(function (b, i) { b.textContent = DEV[i] + (on[i] ? ": lehúzza" : ": elengedte"); press(b, on[i]); });
      bR.textContent = rp ? "Vedd ki a felhúzó ellenállást" : "Tedd vissza a felhúzó ellenállást";
      var who = DEV.filter(function (d, i) { return on[i]; });
      var W = who.length ? "<p><strong>LOW:</strong> lehúzza " + who.map(function (d) { return (d === "1. slave" ? "az " : "a ") + d.replace("Master", "master"); }).join(", ").replace(/, ([^,]*)$/, " és $1") + ". " + (who.length < 3 ? "Egyetlen lehúzó eszköz is elég, hiába engedi el a többi." : "Ettől sem lesz baj: mindhárom ugyanarra a szintre húz.") + "</p>" : "";
      box.innerHTML = glue(who.length ? W + (rp ? "<p>Az áram a tápról a felhúzó ellenálláson át a földbe folyik, összesen kb. 0,7 mA (a 3,3 V tápfeszültség osztva a 4,7 kΩ ellenállással, ha a LOW szintet 0 V-nak vesszük). Az ellenállás korlátozza, ezért nincs rövidzár.</p>" : "<p>Felhúzó ellenállás nélkül áram nem folyik, de ha mindenki elengedi a vonalat, nem lesz, ami HIGH-ra vigye.</p>")
        : rp ? '<p><span class="t08-ok">HIGH:</span> mindenki elengedte a vonalat, a felhúzó ellenállás a tápfeszültségre húzza. Senki sem hajtja HIGH-ra.</p>'
        : '<p><span class="t08-no">Bizonytalan szint:</span> mindenki elengedte a vonalat, és nincs, ami felhúzza. Ezért kötelező a felhúzó ellenállás.</p>');
    }
    draw();
    r.appendChild(h("p", { class: "t08-note", text: "A kapcsoló az eszköz kimeneti tranzisztorát jelképezi. A pötty összekötést jelent. Az értékek példák." }));
    return function () {};
  }

  // ---------------------------------------------------------------- figure: open-drain output with a FET, two states
  function drawFet() {
    var s = "";
    [0, 170].forEach(function (o, i) {
      var on = i === 0, x = o + 85, c = on ? "var(--sig3)" : "var(--good)", y = 144;
      s += '<rect x="' + (o + 6) + '" y="104" width="154" height="100" rx="8" style="fill:var(--surface);stroke:var(--muted);stroke-width:1.5;stroke-dasharray:5 4"/>' + T(o + 154, 198, "eszköz", MUT, "end");
      s += L((x - 22) + ",24 " + (x + 22) + ",24", "var(--text)", 3) + T(x, 16, "+3,3 V", B) + L(x + ",24 " + x + ",36") + RES(x, 36) + T(x - 12, 55, "Rp", B, "end");
      s += L(x + ",64 " + x + ",88") + L(x + ",88 " + (o + 160) + ",88", c, 3.5) + DOT(x, 88) + T(o + 160, 80, "SDA", B, "end") + T(x - 10, 93, on ? "LOW" : "HIGH", B + "fill:" + c + ";", "end");
      s += L(x + ",88 " + x + "," + (y - 15) + " " + (x - 18) + "," + (y - 15)); // drain
      s += L((x - 18) + "," + (y + 15) + " " + x + "," + (y + 15) + " " + x + ",182") + GND(x, 182); // source
      [-15, 0, 15].forEach(function (d) { s += L((x - 18) + "," + (y + d - 5) + " " + (x - 18) + "," + (y + d + 5), "var(--text)", 3); });
      s += L((x - 10) + "," + y + " " + x + "," + y + " " + x + "," + (y + 15), "var(--text)", 1.5) + HEAD(x - 17, y, "l");
      s += L((x - 25) + "," + (y - 18) + " " + (x - 25) + "," + (y + 18), "var(--text)", 3) + L((o + 14) + "," + (y + 14) + " " + (x - 25) + "," + (y + 14));
      s += T(x + 8, y - 11, "D (drain)", "", "start") + T(x + 8, y + 20, "S (source)", "", "start") + T(o + 14, y + 4, "G", B, "start") + T(o + 12, y + 32, on ? "HIGH" : "LOW", B + "fill:" + (on ? "var(--good)" : "var(--sig3)") + ";", "start");
      if (on) s += L(x + ",27 " + x + "," + (y - 15) + " " + (x - 18) + "," + (y - 15) + " " + (x - 18) + "," + (y + 15) + " " + x + "," + (y + 15) + " " + x + ",174", "var(--warn)", 2.5, "stroke-dasharray:4 4;") + HEAD(x, 181, "d", "var(--warn)");
      s += T(x, 222, on ? "a FET vezet:" : "a FET zár:", B) + T(x, 239, on ? "a vonal LOW" : "a vonal HIGH", B + "fill:" + c + ";");
    });
    return svg(246, "Open-drain kimenet két állapotban. Balra: gate HIGH, a FET vezet, a vonal LOW. Jobbra: gate LOW, a FET zár, a felhúzó ellenállás miatt a vonal HIGH", s);
  }

  // ---------------------------------------------------------------- waveforms
  // Slot: { t: "S" | "b" | "Sr" | "P", v: 0|1, by: "M" | "S" | "" }. SDA changes at a slot border, where SCL is LOW;
  // in S, Sr and P the marked SDA edge lies inside the HIGH part of SCL.
  function wave(slots, x0, w, ySCL, ySDA, H, sda0) {
    var c = "", d = "", prev = sda0 === undefined ? 1 : sda0;
    function lv(y, v) { return v ? y : y + H; }
    slots.forEach(function (q, i) {
      var x = x0 + i * w, col = SIG[q.by || "M"], p;
      var f = { S: [[0, 1], [0.72, 0], [1, 0]], b: [[0, 0], [0.3, 1], [0.7, 0], [1, 0]], Sr: [[0, 0], [0.3, 1], [0.85, 0], [1, 0]], P: [[0, 0], [0.3, 1], [1, 1]] }[q.t];
      f.forEach(function (e, j) { c += (j ? (x + e[0] * w).toFixed(1) + "," + lv(ySCL, f[j - 1][1]) + " " : "") + (x + e[0] * w).toFixed(1) + "," + lv(ySCL, e[1]) + " "; });
      p = { S: [[0, 1], [0.36, 0], [1, 0]], b: [[0, q.v], [1, q.v]], Sr: [[0, prev], [0.1, 1], [0.58, 0], [1, 0]], P: [[0, 0], [0.65, 1], [1, 1]] }[q.t];
      var s = x.toFixed(1) + "," + lv(ySDA, i || q.t !== "b" ? prev : q.v) + " ";
      p.forEach(function (e, j) { s += (j ? (x + e[0] * w).toFixed(1) + "," + lv(ySDA, p[j - 1][1]) + " " : "") + (x + e[0] * w).toFixed(1) + "," + lv(ySDA, e[1]) + " "; });
      d += L(s.trim(), q.by === "" ? "var(--muted)" : col, 3, q.by === "" ? "stroke-dasharray:4 3;" : "");
      prev = p[p.length - 1][1];
    });
    return L(c.trim(), SIG.SCL, 2.5) + d;
  }
  function bitsOf(str, by) { return str.split("").map(function (b) { return { t: "b", v: +b, by: by }; }); }
  var ADDR = "1001000";
  function drawByte() { // START, address + W, ACK, STOP
    var sl = [{ t: "S" }].concat(bitsOf(ADDR + "0", "M"), [{ t: "b", v: 0, by: "S" }, { t: "P" }]), w = 26.5, x0 = 44, s = "";
    s += BAND(x0 + 9 * w, 22, w, 118, SIG.S);
    s += T(x0 + w / 2, 14, "S", B) + T(x0 + 4.5 * w, 14, "7 címbit", B) + T(x0 + 8.5 * w, 14, "W", B) + T(x0 + 9.5 * w, 14, "A", B + "fill:var(--sig2);") + T(x0 + 10.5 * w, 14, "P", B);
    s += wave(sl, x0, w, 34, 92, 28) + T(2, 53, "SCL", B + "fill:var(--sig4);", "start") + T(2, 111, "SDA", B + "fill:var(--sig1);", "start");
    sl.forEach(function (q, i) { if (q.t === "b") s += T((x0 + (i + 0.5) * w).toFixed(1), 78, i, MUT) + T((x0 + (i + 0.5) * w).toFixed(1), 111, q.v, B); });
    s += L((x0 + 9 * w) + ",120 " + (x0 + 9 * w) + ",92 " + (x0 + 10 * w) + ",92 " + (x0 + 10 * w) + ",120", "var(--muted)", 2.5, "stroke-dasharray:4 3;") + T(338, 156, "szaggatott: NACK, HIGH marad", MUT, "end");
    return svg(162, "Idődiagram: START, hét címbit, írás bit, a slave nyugtája, STOP. Nyugta (ACK) esetén az SDA a 9. órajelen LOW, NACK esetén HIGH marad. Az SDA adatbitje csak az SCL LOW szintje alatt vált", s);
  }
  function drawConds() { // START, STOP, REPEATED START side by side
    var s = "";
    [["START", { t: "S" }, 1, 0.36], ["STOP", { t: "P" }, 0, 0.65], ["REPEATED", { t: "Sr" }, 0, 0.58]].forEach(function (p, i) {
      var x = 42 + i * 101, w = 92;
      s += T(x + w / 2, i === 2 ? 14 : 22, p[0], B) + (i === 2 ? T(x + w / 2, 30, "START (Sr)", B) : "");
      s += BAND(x + (i ? 0.3 : 0) * w, 40, ({ S: 0.72, P: 0.7, Sr: 0.55 })[p[1].t] * w, 100, "var(--good)", 0.14);
      s += wave([p[1]], x, w, 46, 104, 30, p[2]) + L((x + p[3] * w) + ",38 " + (x + p[3] * w) + ",142", "var(--bad)", 1.5, "stroke-dasharray:3 3;") + HEAD(x + p[3] * w, i === 1 ? 112 : 126, i === 1 ? "u" : "d", "var(--bad)");
      s += T(x + w / 2, 158, i === 1 ? "SDA felfut" : "SDA lefut", B);
    });
    s += T(2, 66, "SCL", B + "fill:var(--sig4);", "start") + T(2, 124, "SDA", B + "fill:var(--sig1);", "start");
    return svg(164, "START: SCL HIGH mellett az SDA lefut. STOP: SCL HIGH mellett az SDA felfut. REPEATED START: STOP nélkül új START", s);
  }
  function drawValid() { // two data bits with the "may change" and "must be stable" zones
    var x0 = 44, w = 140, s = "";
    [[0, 0.3], [0.7, 1.3], [1.7, 2]].forEach(function (z) { s += BAND(x0 + z[0] * w, 28, (z[1] - z[0]) * w, 104, "var(--warn)"); });
    [0.3, 1.3].forEach(function (z) { s += BAND(x0 + z * w, 28, 0.4 * w, 104, "var(--good)") + T(x0 + (z + 0.2) * w, 20, "stabil", B + "fill:var(--good);"); });
    s += T(x0 + w, 20, "válthat", B + "fill:var(--warn);") + wave(bitsOf("10", "M"), x0, w, 36, 92, 30) + T(2, 56, "SCL", B + "fill:var(--sig4);", "start") + T(2, 112, "SDA", B + "fill:var(--sig1);", "start");
    s += T(x0 + w / 2, 112, "1", B) + T(x0 + 1.5 * w, 112, "0", B);
    return svg(138, "Adatérvényesség: az SDA stabil, amíg az SCL HIGH, és csak az SCL LOW szintje alatt vált", s);
  }

  // ---------------------------------------------------------------- figure: field strips
  // Field: [label, width, origin]; origin M: filled, sent by the master; S: outlined, sent by the slave.
  function strip(y, f, cur, x0) {
    var x = x0 || 4, s = "";
    f.forEach(function (q, i) {
      var c = q[2] === "" ? "var(--muted)" : SIG[q[2]], fill = q[2] === "M";
      s += R(x + 1, y, q[1] - 2, 28, c, fill ? c : "var(--surface)", 3, 2) + T(x + q[1] / 2, y + 19, q[0], B + "fill:" + (fill ? "var(--surface)" : c) + ";");
      if (i === cur) s += L((x + 1) + "," + (y + 34) + " " + (x + q[1] - 1) + "," + (y + 34), "var(--accent)", 4);
      x += q[1];
    });
    return s;
  }
  function drawStrips() {
    var M = "M", S = "S", s = "";
    s += T(4, 16, "Írás", B, "start") + strip(24, [["S", 24, M], ["cím (7)", 74, M], ["W", 26, M], ["A", 26, S], ["adat (8)", 90, M], ["A", 26, S], ["P", 24, M]]);
    s += T(4, 78, "Olvasás regiszterből", B, "start") + strip(86, [["S", 24, M], ["cím (7)", 74, M], ["W", 26, M], ["A", 26, S], ["regisztercím (8)", 120, M], ["A", 26, S]]) + T(306, 105, "…", B, "start");
    s += T(4, 137, "…", B, "start") + strip(122, [["Sr", 28, M], ["cím (7)", 74, M], ["R", 26, M], ["A", 26, S], ["adat (8)", 90, S], ["N", 26, M], ["P", 24, M]], -1, 20);
    s += R(4, 164, 16, 16, SIG.M, SIG.M, 3) + T(26, 177, "a master adja", "", "start") + R(150, 164, 16, 16, SIG.S, null, 3) + T(172, 177, "a slave adja", "", "start");
    return svg(188, "Írás: START, cím, W, ACK, adat, ACK, STOP. Regiszter olvasása: START, cím, W, ACK, regisztercím, ACK, REPEATED START, cím, R, ACK, adat a slave-től, NACK a mastertől, STOP", s);
  }

  // ---------------------------------------------------------------- figure: transaction, bit by bit
  var DATA = "00011010", REG = "00000101";
  function buildTx(mode, there) { // frames: { f: strip fields, s: slots, page }
    var sl = [], strips = [], page = 0;
    function add(q, txt) { q.fld = strips.length - 1; q.page = page; q.txt = txt; sl.push(q); }
    function field(lab, w, by) { strips.push([lab, w, by]); }
    function addr(rw) {
      field("cím+" + (rw ? "R" : "W"), 52, "M");
      ADDR.split("").forEach(function (b, i) { add({ t: "b", v: +b, by: "M", n: i + 1 }, "<strong>" + (i + 1) + ". címbit: " + b + ".</strong> A master adja, a legnagyobb helyi értékű bit (MSB) megy elöl. Minden slave figyeli."); });
      add({ t: "b", v: rw, by: "M", n: 8 }, "<strong>R/W bit: " + rw + ".</strong> " + (rw ? "Olvasás: a cím nyugtája után a slave adja az adatot." : "Írás: a cím után is a master ad."));
      field(there ? "A" : "N", 18, there ? "S" : "");
      if (there) add({ t: "b", v: 0, by: "S", n: 9 }, "<strong>ACK:</strong> a master elengedi az SDA-t, a megcímzett slave LOW-ra húzza. Tehát van ilyen című eszköz, és figyel.");
      else add({ t: "b", v: 1, by: "", n: 9 }, "<strong>NACK:</strong> a master elengedi az SDA-t, de senki sem húzza le, ezért HIGH marad. Nincs ilyen című eszköz.");
    }
    function byte(str, by, lab, w, name, ackBy, ack, ackTxt) {
      page++; field(lab, w, by);
      str.split("").forEach(function (b, i) { add({ t: "b", v: +b, by: by, n: i + 1 }, "<strong>" + name + " " + (i + 1) + ". bitje: " + b + ".</strong> " + (by === "M" ? "A master adja, a slave olvassa." : "A slave adja, a master olvassa. Az órajel most is a masteré.")); });
      field(ack ? "N" : "A", 18, ackBy); add({ t: "b", v: ack, by: ackBy, n: 9 }, ackTxt);
    }
    function stop() { field("P", 18, "M"); add({ t: "P" }, "<strong>STOP:</strong> SCL HIGH mellett az SDA felfut. " + (there ? "Az átvitel kész, a busz szabad." : "A master lezárja a sikertelen átvitelt, a busz szabad.")); }
    field("S", 18, "M"); add({ t: "S" }, "<strong>START:</strong> SCL HIGH mellett az SDA lefut. A master lefoglalta a buszt.");
    addr(mode === 1 ? 1 : 0);
    if (there) {
      var sAck = "<strong>ACK:</strong> most a slave a vevő, ezért ő húzza LOW-ra az SDA-t.", mN = "<strong>NACK:</strong> most a master a vevő. HIGH-on hagyja az SDA-t, így jelzi, hogy nem kér több bájtot.";
      if (mode === 0) byte(DATA, "M", "adat", 60, "Az adat", "S", 0, sAck);
      else {
        if (mode === 2) {
          byte(REG, "M", "reg.", 38, "A regisztercím", "S", 0, sAck);
          page++; field("Sr", 22, "M"); add({ t: "Sr" }, "<strong>REPEATED START:</strong> a master újra kezd, de STOP nélkül, így a busz nála marad. Azért kell, mert most irányt vált.");
          addr(1);
        }
        byte(DATA, "S", "adat", mode === 2 ? 40 : 60, "Az adat", "M", 1, mN);
      }
    }
    stop();
    return { s: sl, f: strips };
  }
  function drawTx(tx, k) {
    var i = Math.max(0, k - 1), cur = tx.s[i], pg = tx.s.filter(function (q) { return q.page === cur.page; }), at = pg.indexOf(cur), w = 26.5, x0 = 44, s = "", tot = 0;
    tx.f.forEach(function (q) { tot += q[1]; });
    s += strip(4, tx.f, k ? cur.fld : -1, (340 - tot) / 2);
    var first = tx.s.indexOf(pg[0]), sda0 = first ? (tx.s[first - 1].t === "b" ? tx.s[first - 1].v : 0) : 1;
    if (k) s += BAND(x0 + at * w, 52, w, 116, "var(--accent)", 0.2);
    var W = wave(pg, x0, w, 74, 128, 28, sda0), id = "t08clip" + (++clipN);
    s += '<defs><clipPath id="' + id + '"><rect x="0" y="0" width="' + (k ? x0 + (at + 1) * w : 0) + '" height="180"/></clipPath></defs><g style="opacity:.3">' + W + '</g><g clip-path="url(#' + id + ')">' + W + "</g>";
    s += T(2, 93, "SCL", B + "fill:var(--sig4);", "start") + T(2, 147, "SDA", B, "start");
    pg.forEach(function (q, j) {
      var x = (x0 + (j + 0.5) * w).toFixed(1);
      s += T(x, 66, q.t === "b" ? q.n : q.t, q.t === "b" ? MUT : B);
      if (k && j <= at && q.t === "b") s += T(x, 147, q.v, B);
    });
    return svg(174, "Átvitel bitenként az SCL és az SDA idődiagramján", s);
  }
  var clipN = 0;
  function txWidget(el, ctx) {
    var r = root(el), mode = 0, there = true, tx = buildTx(0, true), pl = null;
    var row = h("div", { class: "t08-g t08-g3", role: "group", "aria-label": "Átvitel fajtája" }), r2 = h("div", { class: "t08-g t08-g2", role: "group", "aria-label": "Megcímzett eszköz" });
    var bm = ["Írás", "Olvasás", "Regiszter olvasása"].map(function (t, i) { var b = btn(t, function () { touch(ctx); mode = i; upd(); }); row.appendChild(b); return b; });
    var bt = ["Van ilyen eszköz", "Nincs ilyen eszköz"].map(function (t, i) { var b = btn(t, function () { touch(ctx); there = i === 0; upd(); }); r2.appendChild(b); return b; });
    r.appendChild(row); r.appendChild(r2);
    function mark() { bm.forEach(function (b, i) { press(b, i === mode); }); bt.forEach(function (b, i) { press(b, (i === 0) === there); }); }
    function upd() {
      tx = buildTx(mode, there); mark();
      opt.stops = jumps(); pl.restart();
    }
    function jumps() { var o = []; tx.s.forEach(function (q, i) { if (i === tx.s.length - 1 || tx.s[i + 1].fld !== q.fld) o.push(i + 1); }); return o; }
    var opt = {
      max: function () { return tx.s.length; }, ms: 0, every: 1100, stops: jumps(), jumpLabel: "Ugrás a mező végére",
      draw: function (k) { return drawTx(tx, k); },
      text: function (k) {
        if (!k) return "<p><strong>A busz szabad:</strong> SDA és SCL is HIGH. A master " + ["egy bájtot ír a slave-be.", "egy bájtot olvas a slave-ből.", "a slave 5. számú regiszterét olvassa ki."][mode] + "</p>";
        var q = tx.s[k - 1], who = q.by === "S" ? "a slave" : "a master";
        if (q.by === "") return "<p>" + q.txt + "</p><p>Az SDA-t most <strong>senki</strong> sem húzza le.</p>";
        return "<p>" + q.txt + '</p><p>Az SDA jelét most <strong style="color:' + (q.by === "" ? "var(--muted)" : SIG[q.by || "M"]) + '">' + who + "</strong> adja.</p>";
      }
    };
    mark();
    pl = player(ctx, r, opt);
    r.appendChild(h("p", { class: "t08-note", html: 'Az SDA színe: <strong style="color:var(--sig1)">master</strong>, <strong style="color:var(--sig2)">slave</strong>, szürke szaggatott: senki sem húzza le. S: START, Sr: REPEATED START, P: STOP, A: ACK, N: NACK, W: írás, R: olvasás. A számok a bitek sorszámai, a cím és az adatok példák.' }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: START, STOP or data?
  function condWidget(el, ctx) {
    var r = root(el), hist, scl, sda, busy, cnt, clean, last, afterCond;
    var pic = h("div"), box = h("div", { class: "t08-box", "aria-live": "polite" });
    var bC = btn("", function () { touch(ctx); step("C"); }), bD = btn("", function () { touch(ctx); step("D"); }), b0 = btn("Elölről", function () { touch(ctx); reset(); });
    r.appendChild(pic); r.appendChild(h("div", { class: "t08-g t08-g2" }, [bD, bC])); r.appendChild(h("div", { class: "t08-g" }, [b0])); r.appendChild(box);
    function reset() { hist = [{ c: 1, d: 1 }]; scl = 1; sda = 1; busy = false; clean = false; cnt = 0; last = "<strong>A busz szabad:</strong> mindkét vonal HIGH. Az SCL gombja addig nem él, amíg nincs START. Húzd le az SDA-t!"; draw(); }
    function step(w) {
      var ev = "", bit;
      if (w === "D") {
        sda = 1 - sda;
        if (scl) {
          clean = false; cnt = 0;
          if (sda) { ev = "STOP"; busy = false; last = "<strong>STOP:</strong> SCL HIGH mellett az SDA felfutott. A busz szabad."; }
          else { ev = busy ? "Sr" : "START"; last = busy ? "<strong>REPEATED START:</strong> SCL HIGH mellett az SDA lefutott, de előtte nem volt STOP." : "<strong>START:</strong> SCL HIGH mellett az SDA lefutott. A busz foglalt."; busy = true; }
        } else last = "<strong>Adatváltás:</strong> az SCL LOW, ezért az SDA szabadon válthat. A vevő még nem olvas.";
      } else {
        scl = 1 - scl;
        if (scl) { clean = true; last = "<strong>Az SCL felfutott:</strong> az SDA most " + (sda ? "HIGH, ez egy 1 értékű" : "LOW, ez egy 0 értékű") + " bit. Ha az SCL visszatértéig nem változik, a bit érvényes."; }
        else if (clean) { bit = sda; ev = String(bit); cnt++; last = "<strong>Átment egy bit: " + bit + ".</strong> Az SDA végig stabil volt, amíg az SCL HIGH volt. Bitek az utolsó START óta: " + cnt + "."; clean = false; }
        else last = "<strong>Az SCL LOW:</strong> most jöhet az első adatbit. Állítsd be az SDA-t, aztán emeld fel az SCL-t.";
      }
      hist.push({ c: scl, d: sda, ev: ev });
      if (hist.length > 10) hist.shift();
      draw();
    }
    function draw() {
      var x0 = 44, w = 29, s = "", c = "", d = "";
      hist.forEach(function (q, i) {
        var x = x0 + i * w, p = hist[i - 1], yc = q.c ? 40 : 68, yd = q.d ? 104 : 132;
        c += (p ? x + "," + (p.c ? 40 : 68) + " " : "") + x + "," + yc + " " + (x + w) + "," + yc + " ";
        d += (p ? x + "," + (p.d ? 104 : 132) + " " : "") + x + "," + yd + " " + (x + w) + "," + yd + " ";
        if (q.c) s = BAND(x, 34, w, 104, "var(--good)", 0.14) + s;
        if (q.ev === "0" || q.ev === "1") s += T(x - w / 2, 90, q.ev, B);
        else if (q.ev) s += T(Math.max(x, 66), q.ev === "STOP" ? 156 : 22, q.ev, B + "fill:var(--bad);") + L(x + ",28 " + x + ",142", "var(--bad)", 1.5, "stroke-dasharray:3 3;");
      });
      pic.innerHTML = svg(162, "Az SCL és az SDA eddigi szintjei. SCL: " + (scl ? "HIGH" : "LOW") + ", SDA: " + (sda ? "HIGH" : "LOW"), s + L(c.trim(), SIG.SCL, 3) + L(d.trim(), SIG.M, 3) + T(2, 59, "SCL", B + "fill:var(--sig4);", "start") + T(2, 123, "SDA", B + "fill:var(--sig1);", "start"));
      bD.textContent = "SDA legyen " + (sda ? "LOW" : "HIGH"); bC.textContent = "SCL legyen " + (scl ? "LOW" : "HIGH"); bC.disabled = !busy;
      box.innerHTML = glue("<p>" + last + "</p>");
    }
    reset();
    r.appendChild(h("p", { class: "t08-note", text: "Zöld sáv: az SCL HIGH. Itt bármikor adhatsz START-ot és STOP-ot; szabályos átvitelben a STOP egy bájt nyugtája után jön." }));
    return function () {};
  }

  // ---------------------------------------------------------------- figure: arbitration
  function arbRun(a, b) { // addresses as strings; both want to write. Returns { bus, lost: index of deciding bit or -1, loser: 0|1|-1 }
    var A = a + "0", C = b + "0", i;
    for (i = 0; i < 8; i++) if (A[i] !== C[i]) return { bus: A[i] === "0" ? A : C, lost: i, loser: A[i] === "1" ? 0 : 1 };
    return { bus: A, lost: -1, loser: -1 };
  }
  function drawArb(a, b, k) { // k = 0: START only, k = 1..8: that many bits
    var q = arbRun(a, b), x0 = 44, w = 32.5, s = "", out = q.lost >= 0 && k > q.lost, Y = [24, 64, 112, 156], n = k + 1;
    if (out) s += BAND(x0 + (q.lost + 1) * w, 20, w, 162, "var(--bad)", 0.2);
    [a + "0", b + "0"].forEach(function (m, j) {
      var lim = out && q.loser === j ? q.lost + 2 : n, sl = [{ t: "S", by: j ? "M2" : "M" }].concat(bitsOf(m, j ? "M2" : "M")).slice(0, lim);
      s += row(sl, Y[j]) + T(2, Y[j] + 17, "M" + (j + 1), B + "fill:" + (j ? SIG.M2 : SIG.M) + ";", "start");
      if (lim < n) s += L((x0 + lim * w) + "," + Y[j] + " " + (x0 + n * w) + "," + Y[j], "var(--muted)", 2.5, "stroke-dasharray:4 4;") + T(x0 + 9 * w, Y[j] + 17, q.lost < 7 && n === 9 && 9 - lim > 1 ? "elengedi" : "", MUT, "end");
    });
    function row(sl, y) { return sdaOnly(sl, x0, w, y) + sl.map(function (z, i) { return z.t === "b" ? T((x0 + (i + 0.5) * w).toFixed(1), y + 17, z.v, B) : ""; }).join(""); }
    s += row([{ t: "S", by: "X" }].concat(bitsOf(q.bus, "X")).slice(0, n), Y[2]) + T(2, Y[2] + 17, "SDA", B, "start");
    var cl = ""; [{ t: "S" }].concat(bitsOf(q.bus, "M")).slice(0, n).forEach(function (z, i) {
      var x = x0 + i * w; cl += z.t === "S" ? x + "," + Y[3] + " " + (x + 0.72 * w) + "," + Y[3] + " " + (x + 0.72 * w) + "," + (Y[3] + 24) + " " : x + "," + (Y[3] + 24) + " " + (x + 0.3 * w) + "," + (Y[3] + 24) + " " + (x + 0.3 * w) + "," + Y[3] + " " + (x + 0.7 * w) + "," + Y[3] + " " + (x + 0.7 * w) + "," + (Y[3] + 24) + " ";
    });
    s += L((cl + (x0 + n * w) + "," + (Y[3] + 24)).trim(), SIG.SCL, 2.5) + T(2, Y[3] + 17, "SCL", B + "fill:var(--sig4);", "start");
    for (var i = 0; i < 9; i++) s += T((x0 + (i + 0.5) * w).toFixed(1), 14, i ? (i === 8 ? "W" : i) : "S", MUT);
    if (out) { var cx = x0 + (q.lost + 1.5) * w; s += T(Math.min(cx, 268).toFixed(1), 198, "itt az M" + (q.loser + 1) + " kiesik", B + "fill:var(--bad);"); }
    return svg(204, "Arbitráció: az M1 és az M2 master bitjei, a közös SDA és az SCL", s);
  }
  function sdaOnly(sl, x0, w, y) {
    return sl.map(function (z, i) {
      var x = x0 + i * w, p = i ? (sl[i - 1].t === "S" ? 0 : sl[i - 1].v) : 1, yy = function (v) { return v ? y : y + 24; };
      return L(z.t === "S" ? x + "," + yy(1) + " " + (x + 0.36 * w) + "," + yy(1) + " " + (x + 0.36 * w) + "," + yy(0) + " " + (x + w) + "," + yy(0) : x + "," + yy(p) + " " + x + "," + yy(z.v) + " " + (x + w) + "," + yy(z.v), SIG[z.by] || "var(--text)", 3);
    }).join("");
  }
  function arbWidget(el, ctx) {
    var r = root(el), A = ["1010000", "1001000"], pl = null;
    var err = h("p", { class: "t08-no", role: "status" });
    function why(v) { return !/^[01]{7}$/.test(v) ? "Pontosan hét jegy kell, mindegyik 0 vagy 1." : /^(0000|1111)/.test(v) ? "A 0000 és az 1111 kezdetű címek fenntartottak, válassz másikat." : ""; }
    var F = [0, 1].map(function (j) {
      var i = h("input", { type: "text", inputmode: "numeric", maxlength: 7, value: A[j], autocomplete: "off", spellcheck: "false" });
      i.addEventListener("input", function () { if (!why(i.value)) { touch(ctx); A[j] = i.value; pl.restart(); } check(); });
      return i;
    });
    function check() {
      var m = "";
      F.forEach(function (i) { var x = why(i.value); i.setAttribute("aria-invalid", x ? "true" : "false"); m = m || x; });
      err.textContent = m ? m + " Az ábra addig az utolsó jó címet mutatja." : "";
    }
    function put(a, b) { touch(ctx); A = [a, b]; F[0].value = a; F[1].value = b; check(); pl.restart(); }
    function acc(v) { return v === "1" ? "1-et" : "0-t"; }
    function rnd() { return ("000000" + (8 + Math.floor(Math.random() * 112)).toString(2)).slice(-7); }
    r.appendChild(h("div", { class: "t08-g t08-g2" }, [h("label", {}, ["Az M1 ezt címzi", F[0]]), h("label", {}, ["Az M2 ezt címzi", F[1]])]));
    r.appendChild(h("div", { class: "t08-g t08-g3" }, [btn("Alappélda", function () { put("1010000", "1001000"); }), btn("Azonos címek", function () { put("1010000", "1010000"); }), btn("Véletlen", function () { put(rnd(), rnd()); })]));
    r.appendChild(err);
    pl = player(ctx, r, {
      max: function () { return 8; }, ms: 0, every: 1800,
      draw: function (k) { return drawArb(A[0], A[1], k); },
      text: function (k) {
        var q = arbRun(A[0], A[1]), a = (A[0] + "0")[k - 1], b = (A[1] + "0")[k - 1], nm = ["az M1", "az M2"], s;
        if (!k) return "<p><strong>START:</strong> a busz szabad volt, és a két master egyszerre kezdett. Mindkettő visszaolvassa, mi látszik az SDA-n.</p>";
        var name = k === 8 ? "R/W bit" : k + ". bit";
        if (q.lost < 0 || k - 1 < q.lost) s = "<p><strong>" + name + ":</strong> mindkettő " + acc(a) + " ad, az SDA is " + a + ". Egyik sem vesz észre semmit.</p>";
        else if (k - 1 === q.lost) s = "<p><strong>" + name + ":</strong> az M1 " + acc(a) + ", az M2 " + acc(b) + " ad. A 0 lehúzza a vonalat, az SDA: 0.</p><p class=\"t08-no\">" + nm[q.loser].replace("az", "Az") + " 1-et adott, de 0-t lát: veszített, és abbahagyja az adást.</p>";
        else s = "<p><strong>" + name + ":</strong> " + "már csak " + nm[1 - q.loser] + " ad: " + q.bus[k - 1] + ". A vesztes elengedte az SDA-t.</p>";
        if (k === 8 && q.lost >= 0) s += '<p class="t08-ok">' + nm[1 - q.loser].replace("az", "Az") + " üzenete sértetlen, folytatja. " + nm[q.loser].replace("az", "Az") + " a STOP után próbálkozhat újra.</p>";
        if (k === 8 && q.lost < 0) s += "<p><strong>Még nincs vesztes:</strong> mindkettő ugyanannak az eszköznek ír. Az arbitráció az adatbitekkel folytatódik, és az első eltérő bit dönt. Ha minden bitjük azonos, mindkét üzenet hibátlanul átmegy.</p>";
        return s;
      }
    });
    r.appendChild(h("p", { class: "t08-note", text: "S: START, W: írás (0), R: olvasás (1). A példában mindkét master írni akar. A címek szabadon átírhatók." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: clock stretching
  // Times in µs at 100 kbit/s: LOW 5, HIGH 5. Clocks 7 and 8, then e µs of extra LOW held by the slave, then clock 9.
  function drawStretch(e, tEnd) {
    var x0 = 56, X = function (t) { return +(x0 + t * 3.6).toFixed(1); }, s = "", g = "", H = 24, Y = [28, 74, 120], END = 35 + e;
    function path(y, ev, col) { // ev: [time, level]
      var p = X(0) + "," + (y + (ev[0][1] ? 0 : H));
      ev.forEach(function (q, i) { if (i) p += " " + X(q[0]) + "," + (y + (ev[i - 1][1] ? 0 : H)) + " " + X(q[0]) + "," + (y + (q[1] ? 0 : H)); });
      return L(p + " " + X(END) + "," + (y + (ev[ev.length - 1][1] ? 0 : H)), col, 3);
    }
    if (e) g += BAND(X(25), 22, e * 3.6, 128, "var(--warn)", 0.25);
    g += path(Y[0], [[0, 0], [5, 1], [10, 0], [15, 1], [20, 0], [25, 1], [30 + e, 0]], SIG.M) + path(Y[1], e ? [[0, 1], [21, 0], [25 + e, 1]] : [[0, 1]], SIG.S) + path(Y[2], [[0, 0], [5, 1], [10, 0], [15, 1], [20, 0], [25 + e, 1], [30 + e, 0]], SIG.SCL);
    var id = "t08clip" + (++clipN);
    s += '<defs><clipPath id="' + id + '"><rect x="0" y="0" width="' + X(tEnd) + '" height="180"/></clipPath></defs><g style="opacity:.25">' + g + '</g><g clip-path="url(#' + id + ')">' + g + "</g>";
    s += T(2, 45, "Master", B + "fill:var(--sig1);", "start") + T(2, 91, "Slave", B + "fill:var(--sig2);", "start") + T(2, 137, "SCL", B + "fill:var(--sig4);", "start");
    s += T(X(7.5), 162, "7.") + T(X(17.5), 162, "8.") + T(X(27.5 + e), 162, "9. (ACK)") + (e && tEnd > 25 ? T(Math.max(X(25 + e / 2), 150), 14, "a master vár: " + e + " µs", B + "fill:var(--warn);") : "");
    return svg(168, "Órajelnyújtás: a slave a 8. órajel után LOW szinten tartja az SCL-t " + e + " mikroszekundummal tovább", s);
  }
  function stretchWidget(el, ctx) {
    var r = root(el), e = 20, pl = null, lab = h("span", {});
    var inp = h("input", { type: "range", min: 0, max: 40, step: 5, value: 20 });
    inp.addEventListener("input", function () { touch(ctx); e = +inp.value; name(); pl.end(); });
    function name() { lab.textContent = "Ennyi plusz időt kér a slave: " + e + " µs"; }
    name();
    r.appendChild(h("label", {}, [lab, inp]));
    function ev() {
      var a = [[0, "<strong>A bájt vége felé járunk.</strong> A felső két sor azt mutatja, ki húzza le és ki engedi el az SCL-t. Az SCL csak akkor HIGH, ha mindketten elengedik."],
        [10, "<strong>7. órajel:</strong> a master elengedi, majd lehúzza az SCL-t. A slave nem avatkozik be."],
        [20, "<strong>8. órajel:</strong> átment a bájt utolsó bitje. A 9. órajelen jön a nyugta."]];
      if (e) a.push([24, "<strong>A slave is lehúzza az SCL-t:</strong> időre van szüksége, például hogy eltegye a bájtot."],
        [24.7 + e, "<strong>A master elengedte az SCL-t, de az LOW maradt.</strong> Ebből látja, hogy várnia kell. A várakozás " + e + " µs."],
        [28 + e, "<strong>A slave kész, elengedi az SCL-t:</strong> most lesz HIGH, a master csak innen folytatja."],
        [35 + e, "<strong>Kész a 9. órajel, rajta a nyugta.</strong> Nyújtás nélkül " + e + " µs-mal előbb ért volna véget. Adat nem veszett el."]);
      else a.push([28, "<strong>A slave nem kér időt:</strong> a master elengedi az SCL-t, és az rögtön HIGH lesz."], [35, "<strong>Kész a 9. órajel, rajta a nyugta.</strong> Nem volt órajelnyújtás."]);
      return a;
    }
    pl = player(ctx, r, { max: function () { return ev().length - 1; }, ms: 0, every: 2200, draw: function (k) { return drawStretch(e, ev()[k][0]); }, text: function (k) { return "<p>" + ev()[k][1] + "</p>"; } });
    r.appendChild(h("p", { class: "t08-note", text: "Példa 100 kbit/s-on: egy órajel 10 µs, fele LOW, fele HIGH. Az éleket függőlegesnek rajzoltuk." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: rising edge (model)
  // Time 0 = the line reaches 30 % of 3,3 V. V(t) = 3,3 V · (1 − 0,7 · e^(−t/RC)); 70 % is reached at ln(0,7/0,3) · RC.
  var LIM = { 100: 1, 400: 0.3 };
  function rise(rk, cp) { var tau = rk * cp / 1000; return { tau: tau, t: tau * Math.log(0.7 / 0.3), i: 2.9 / rk }; } // kΩ, pF → µs, mA
  function riseNum(t) { var x = num(t, 2); return (t > 1 && x === "1,00") || (t > 0.3 && x === "0,30") ? num(t, 3) : x; } // never "0,30, too late"
  function drawRise(rk, cp) {
    var q = rise(rk, cp), x0 = 48, X = function (t) { return x0 + t * 80; }, Yv = function (v) { return 150 - v * 110; }, s = "", p = "", i, t;
    [[1, "3,3 V"], [0.7, "2,3 V"], [0.3, "1,0 V"], [0, "0 V"]].forEach(function (g) { var m = g[0] === 0.7 || g[0] === 0.3; s += L(x0 + "," + Yv(g[0]) + " 328," + Yv(g[0]), m ? "var(--text)" : "var(--border)", m ? 1.5 : 1, m ? "stroke-dasharray:5 4;" : "") + T(43, Yv(g[0]) + 5, g[1], "", "end"); });
    s += L(x0 + ",34 " + x0 + ",150", "var(--border)", 1);
    [[400, "middle"], [100, "start"]].forEach(function (m) { var ok = q.t <= LIM[m[0]], c = ok ? "var(--good)" : "var(--bad)"; s += L(X(LIM[m[0]]) + ",36 " + X(LIM[m[0]]) + ",150", c, 2.5) + T(X(LIM[m[0]]), 14, m[0] + " kbit/s", B + "fill:" + c + ";", m[1]) + T(X(LIM[m[0]]), 29, ok ? "időben" : "késő", B + "fill:" + c + ";", m[1]); });
    for (i = 0; i <= 175; i++) { t = i / 50; p += X(t).toFixed(1) + "," + Yv(1 - 0.7 * Math.exp(-t / q.tau)).toFixed(1) + " "; }
    s += L(p.trim(), "var(--accent)", 3) + '<circle cx="' + X(q.t).toFixed(1) + '" cy="' + Yv(0.7) + '" r="5" style="fill:var(--accent)"/>';
    [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(function (t) { s += L(X(t) + ",150 " + X(t) + ",155", "var(--muted)", 1.5) + T(X(t), 169, t === 0 ? "0" : num(t, 1), MUT); });
    s += T(188, 185, "idő (µs) az 1,0 V elérése után", MUT);
    return svg(190, "Az SDA felfutása 1,0 V-ról 2,3 V-ra: " + riseNum(q.t) + " mikroszekundum", s);
  }
  function riseWidget(el, ctx) {
    var r = root(el), rk = 4.7, cp = 100, lr = h("span"), lc = h("span");
    var ir = h("input", { type: "range", min: 0.5, max: 10, step: 0.1, value: 4.7 }), ic = h("input", { type: "range", min: 50, max: 400, step: 10, value: 100 });
    ir.addEventListener("input", function () { touch(ctx); rk = +ir.value; draw(); }); ic.addEventListener("input", function () { touch(ctx); cp = +ic.value; draw(); });
    var pic = h("div"), box = h("div", { class: "t08-box", "aria-live": "polite" });
    r.appendChild(pic); r.appendChild(h("label", { style: "margin-top:10px" }, [lr, ir])); r.appendChild(h("label", {}, [lc, ic])); r.appendChild(box);
    function draw() {
      var q = rise(rk, cp), o1 = q.t <= LIM[100], o4 = q.t <= LIM[400], oi = q.i <= 3;
      function m(ok, y, n) { return '<span class="t08-' + (ok ? "ok" : "no") + '">' + (ok ? y : n) + "</span>"; }
      lr.textContent = "Felhúzó ellenállás (Rp): " + num(rk, 1) + " kΩ"; lc.textContent = "Buszkapacitás: " + cp + " pF";
      pic.innerHTML = drawRise(rk, cp);
      box.innerHTML = "<p>A felfutási idő (1,0 V-ról 2,3 V-ra): <strong>" + riseNum(q.t) + " µs</strong>. 100 kbit/s: " + m(o1, "időben", "késő") + ", 400 kbit/s: " + m(o4, "időben", "késő") + ".</p>" +
        "<p>Áram LOW szinten, (3,3 V − 0,4 V) / Rp: <strong>" + num(q.i, 1) + " mA</strong>, " + m(oi, "belefér a 3 mA-be", "több mint 3 mA: a kimenetnek túl sok") + ".</p>" +
        "<p>" + (!oi ? "A felhúzó túl kicsi. Válassz legalább 1 kΩ-ot." : o4 ? "Ez a beállítás a modellben mindkét sebességen jó." : o1 ? "100 kbit/s-ra jó. 400 kbit/s-hoz kisebb ellenállás vagy kisebb kapacitás kell." : "Túl lassú. Kisebb ellenállás vagy kisebb kapacitás kell.") + "</p>";
    }
    draw();
    r.appendChild(h("p", { class: "t08-note", text: "Egyszerűsített modell 3,3 V-os tápra. A felfutási időt a tápfeszültség 30%-ától (1,0 V) a 70%-áig (2,3 V) mérjük: t ≈ 0,85 · Rp · Cb. Az I²C szokásos határa 100 kbit/s-on 1 µs, 400 kbit/s-on 0,3 µs. LOW szinten 0,4 V-tal számolunk." }));
    return function () {};
  }

  // ---------------------------------------------------------------- figure: 5 V and 3,3 V devices on one line
  function drawMix() {
    var s = L("26,30 74,30", "var(--text)", 3) + T(82, 34, "3,3 V (az alacsonyabb)", B, "start") + L("50,30 50,40") + RES(50, 40) + T(62, 58, "felhúzó", "", "start") + L("50,68 50,92") + L("50,92 330,92", SIG.M, 4) + DOT(50, 92) + T(330, 82, "SDA: HIGH = 3,3 V", B + "fill:var(--sig1);", "end");
    [[60, "3,3 V-os eszköz", "nem kap 5 V-ot"], [200, "5 V-os eszköz", "HIGH neki a 3,3 V?"]].forEach(function (q) { s += L((q[0] + 62) + ",92 " + (q[0] + 62) + ",118") + DOT(q[0] + 62, 92) + R(q[0], 118, 126, 54) + T(q[0] + 63, 140, q[1], B) + T(q[0] + 63, 160, q[2], MUT); });
    return svg(178, "Egy 3,3 V-os és egy 5 V-os eszköz közös SDA vonalon, a felhúzó ellenállás a 3,3 V-os tápra kötve", s);
  }

  // ---------------------------------------------------------------- figure: two masters on one line (alap)
  function drawTwo() {
    var s = L("20,34 320,34", "var(--text)", 4) + T(170, 24, "közös SDA: 0", B);
    [[20, "1. master", "1-et akar: elengedi", "0-t lát: abbahagyja", "var(--bad)"], [180, "2. master", "0-t akar: lehúzza", "0-t lát: folytatja", "var(--good)"]].forEach(function (q) {
      s += R(q[0], 62, 140, 74, q[4]) + L((q[0] + 70) + ",34 " + (q[0] + 70) + ",62") + DOT(q[0] + 70, 34) + T(q[0] + 70, 80, q[1], B) + T(q[0] + 70, 102, q[2]) + T(q[0] + 70, 124, q[3], B + "fill:" + q[4] + ";");
    });
    return svg(142, "Két master a közös SDA vonalon: az egyik elengedi, a másik lehúzza, a vonal 0. Az első abbahagyja", s);
  }

  var DOTS = "A pötty összekötést jelent; ahol nincs pötty, a vonalak csak keresztezik egymást.";
  function FIG_BUS() { return fig(drawBus(), DOTS + " A címek és a 3,3 V példák. Az eszközök saját tápvezetéke nincs berajzolva."); }
  var FIG_FET = fig(drawFet(), "N-csatornás FET, G: gate. Az Rp a szaggatott kereten, vagyis az eszközön kívül van. A FET-en átmenő szaggatott vonal: az áram útja.");
  function FIG_BYTE() { return fig(drawByte(), "S: START, W: írás (0), A: ACK, P: STOP. Zöldes sáv: itt a slave húzza le az SDA-t. A kis számok az órajeleket számozzák. A cím példa: a 72 kettes számrendszerben 1001000.").replace("Zöldes sáv", "Színes sáv"); }
  var FIG_CONDS = fig(drawConds(), "Színes sáv: az SCL HIGH. A döntő SDA-él mindhárom esetben ebbe a sávba esik.");
  var FIG_STRIPS = fig(drawStrips(), "S: START, Sr: REPEATED START, P: STOP, A: ACK, N: NACK, W: írás, R: olvasás. Zárójelben a bitek száma.");

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }); }
    function pin(p, id) { return p.term.filter(function (t) { return t.id === id; })[0]; }

    // ---- 1. the bus with its pull-ups
    function chip(id, s) {
      return { id: id, name: s, cap: s, icon: ["-40 -34 80 68", '<rect x="-30" y="-22" width="60" height="44" rx="7" class="dr-blk"/>'], g: "part", w: 80, h: 80, rots: [0], solid: true,
        term: [{ id: "SDA", x: -20, y: -40, dx: 0, dy: -1 }, { id: "SCL", x: 20, y: -40, dx: 0, dy: -1 }, { id: "GND", x: 0, y: 40, dx: 0, dy: 1 }],
        draw: function () { return '<rect x="-39" y="-39" width="78" height="78" rx="8" class="dr-blk"/>' + T(-20, -24, "SDA", "font-weight:600;font-size:11.5px") + T(19, -24, "SCL", "font-weight:600;font-size:11.5px") + T(0, 6, s, BO) + T(0, 33, "GND", "font-weight:600;font-size:11.5px"); } };
    }
    var bus = {
      id: "busz", title: "I²C busz",
      notes: [["Milyenek a kimenetek?", "o0 o1"], ["Mi a vonal szintje, ha senki sem hajtja?", "h0 h1"]], w: 340, h: 400, wires: true, colors: true,
      task: "Rajzold fel az I²C buszt egy masterrel és két slave-vel, minden szükséges alkatrésszel!",
      parts: [chip("ma", "master"), chip("sl", "slave"), P.resistor, P.supply, P.ground, P.capacitor, P.diode, P.coil,
        D.label("o0", "kimenet: open-drain"), D.label("o1", "kimenet: HIGH-ra is hajt"), D.label("h0", "szabad vonal: HIGH"), D.label("h1", "szabad vonal: LOW")],
      check: function (b) {
        b.foreign({ capacitor: "Kondenzátort nem teszünk a buszra: a kapacitása lassítaná a felfutó élt.", diode: "Dióda nem kell a buszra.", coil: "Tekercs nem kell a buszra.", ss: "Az I²C címmel választ, SS vonal nincs." });
        var m = one(b, "ma", "Hiányzik, aki az átvitelt indítja és az órajelet adja."), s = b.need("sl", 2, "Két slave kell."), R = b.all("resistor"), V = b.all("supply")[0], g = b.all("ground")[0];
        for (var i = R.length; i < 2; i++) b.issue("missing", "Mindkét vonalat valaminek HIGH-ra kell húznia.");
        R.slice(2).forEach(function (p) { b.issue("extra", "Vonalanként egy felhúzó elég.", p); }); R = R.slice(0, 2);
        if (!V) b.issue("missing", "Hiányzik, ahová a vonalakat felhúzzuk.");
        if (!g) b.issue("missing", "Hiányzik a közös viszonyítási pont jele.");
        b.choice("o0", { o1: "HIGH-ra senki sem hajt, különben két eszköz rövidre zárná egymást." }, "Hiányzik a kimenetek típusa.");
        b.choice("h0", { h1: "A felhúzó ellenállás miatt a szabad vonal HIGH." }, "Hiányzik a szabad vonal szintje.");
        var dev = [m].concat(s).filter(Boolean);
        if (dev.length < 2) return;
        if (!b.wires.length) { b.issue("wire", "Nincsenek bekötve az eszközök."); return; }
        var n = b.nets(), D0 = n(pin(dev[0], "SDA")), C0 = n(pin(dev[0], "SCL"));
        if (D0 === C0) { b.issue("wire", "Az SDA és az SCL össze van kötve: ez két külön vonal.", dev[0]); return; }
        var crossed = dev.slice(1).filter(function (p) { return n(pin(p, "SDA")) === C0 && n(pin(p, "SCL")) === D0; });
        if (crossed.length) b.issue.apply(null, ["wire", "Az I²C-nél nem kell keresztezni: az SDA az SDA-hoz, az SCL az SCL-hez megy."].concat(crossed));
        else { if (dev.some(function (p) { return n(pin(p, "SDA")) !== D0; })) b.issue("wire", "Az adatvonal minden eszközön közös."); if (dev.some(function (p) { return n(pin(p, "SCL")) !== C0; })) b.issue("wire", "Az órajelvonal minden eszközön közös."); }
        var Gn = g ? n(pin(g, "a")) : n(pin(dev[0], "GND"));
        if (dev.some(function (p) { return n(pin(p, "GND")) !== Gn; })) b.issue("wire", "Minden eszköznek közös GND kell.");
        if (R.length < 2 || !V) return;
        var Vn = n(pin(V, "a")), up = {}, bad = [];
        R.forEach(function (r) { var e = [n(r.term[0]), n(r.term[1])], o = e[0] === Vn ? e[1] : e[1] === Vn ? e[0] : null; if ((o === D0 || o === C0) && !up[o] && e[0] !== e[1]) up[o] = 1; else bad.push(r); });
        if (bad.length) b.issue.apply(null, ["wire", bad.some(function (r) { return n(r.term[0]) === Gn || n(r.term[1]) === Gn; }) ? "Az ellenállás a tápra húz, nem a földre." : "Az egyik felhúzó az SDA és a táp, a másik az SCL és a táp közé kerül."].concat(bad));
      },
      solution: { p: S([["v", 40, 40, "supply"], ["r1", 40, 110, "resistor", 90], ["r2", 90, 110, "resistor", 90], ["m", 80, 230, "ma"], ["s1", 180, 230, "sl"], ["s2", 280, 230, "sl"], ["g", 180, 310, "ground"], ["l1", 90, 370, "o0"], ["l2", 255, 370, "h0"]]),
        w: W([["v.a", "r1.a"], ["r1.a", "r2.a"], ["r1.b", "m.SDA"], ["m.SDA", "s1.SDA"], ["s1.SDA", "s2.SDA"], ["r2.b", "m.SCL"], ["m.SCL", "s1.SCL"], ["s1.SCL", "s2.SCL"], ["s1.GND", "g.a"], ["m.GND", "s1.GND"], ["s2.GND", "s1.GND"]]) },
      say: ["Szinkron, soros, félduplex, master–slave elvű busz: SDA az adat, SCL az órajel, és közös GND.", "Minden eszköz ugyanarra a két vonalra csatlakozik, a slave-et 7 bites cím választja ki.", "Mindkét vonalon egy-egy felhúzó ellenállás van (tipikusan 4,7 kΩ).", "Nem keresztezünk, mint az UART-nál, és nincs SS vonal, mint az SPI-nál."]
    };

    // ---- 2. open-drain output
    var fet = { id: "fet", name: "N-csatornás FET", g: "part", w: 80, h: 80, big: true, rots: [0], solid: true, term: [{ id: "G", x: -40, y: 0, dx: -1, dy: 0 }, { id: "D", x: 20, y: -40, dx: 0, dy: -1 }, { id: "S", x: 20, y: 40, dx: 0, dy: 1 }],
      draw: function () { return L("-40,0 -8,0") + L("-8,-16 -8,16", TX, 3) + L("0,-20 0,-8", TX, 3) + L("0,-5 0,5", TX, 3) + L("0,8 0,20", TX, 3) + L("0,-14 20,-14 20,-40") + L("0,14 20,14 20,40") + L("20,14 20,0 4,0") + '<path d="M2 0L11 -4.500V4.500Z" style="fill:var(--text)"/>' + T(-28, -6, "G", BO) + T(32, -24, "D", BO) + T(32, 33, "S", BO); } };
    function port(id, s, w) { return { id: id, name: s, cap: s, icon: ["-20 -14 40 28", '<circle r="5" style="' + SF + '"/>' + L("5,0 20,0")], g: "part", w: w, h: 40, rots: [0], solid: true, term: [{ id: "a", x: w / 2, y: 0, dx: 1, dy: 0 }], draw: function () { return '<circle cx="' + (w / 2 - 5) + '" cy="0" r="4" style="' + SF + '"/>' + T(-5, 4.5, s, BO); } }; }
    function portL(id, s, w) { var p = port(id, s, w); p.icon = ["-20 -14 40 28", '<circle r="5" style="' + SF + '"/>' + L("-20,0 -5,0")]; p.term = [{ id: "a", x: -w / 2, y: 0, dx: -1, dy: 0 }]; p.draw = function () { return '<circle cx="' + (5 - w / 2) + '" cy="0" r="4" style="' + SF + '"/>' + T(5, 4.5, s, BO); }; return p; }
    var od = {
      id: "open-drain", title: "Open-drain kimenet",
      notes: [["Mi történik HIGH vezérlőjelnél?", "a0 a1"], ["Mi történik LOW vezérlőjelnél?", "b0 b1"]], w: 340, h: 370, wires: true,
      task: "Rajzold fel egy I²C kimenet belsejét és a hozzá tartozó külső alkatrészt!",
      parts: [fet, P.resistor, P.supply, P.ground, portL("line", "SDA vonal", 100), port("sig", "belső jel", 80), P.capacitor, P.diode, P.battery, P.coil,
        D.label("a0", "vezérlőjel HIGH: a vonal LOW"), D.label("a1", "vezérlőjel HIGH: a vonal HIGH"), D.label("b0", "vezérlőjel LOW: az ellenállás húz fel"), D.label("b1", "vezérlőjel LOW: a FET hajt HIGH-ra")],
      check: function (b) {
        b.foreign({ capacitor: "Kondenzátor nem kell; a vonal saját kapacitása is csak lassít.", diode: "Dióda nincs a kapcsolásban.", battery: "A táp jele elég, külön forrás nem kell.", coil: "Tekercs nincs a kapcsolásban." });
        var f = one(b, "fet", "Hiányzik a kapcsoló, amely a vonalat lehúzza."), r = one(b, "resistor", "Hiányzik, ami a vonalat HIGH-ra húzza."), v = one(b, "supply", "Hiányzik, ahová felhúzunk."), g = one(b, "ground", "Hiányzik, ahová lehúzunk."), l = one(b, "line", "Hiányzik maga a vonal."), s = one(b, "sig", "Hiányzik, ami a kapcsolót vezérli.");
        b.choice("a0", { a1: "HIGH vezérlőjelre a FET vezet, és a vonalat a földre húzza." }, "Hiányzik, mi történik HIGH vezérlőjelnél.");
        b.choice("b0", { b1: "A FET ilyenkor zár. HIGH-ra senki sem hajt, csak az ellenállás húz fel." }, "Hiányzik, mi történik LOW vezérlőjelnél.");
        if (!f || !r || !v || !g || !l || !s) return;
        if (!b.wires.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return; }
        var n = b.nets(), G = n(pin(f, "G")), Dn = n(pin(f, "D")), Sn = n(pin(f, "S")), V = n(v.term[0]), Z = n(g.term[0]), X = n(l.term[0]), Q = n(s.term[0]), e = [n(r.term[0]), n(r.term[1])];
        if (V === Z) { b.issue("wire", "A táp rövidre van zárva a földdel.", v, g); return; }
        if (G !== Q || G === Dn || G === Sn) b.issue("wire", "A belső jel a gate-et (G) vezérli.", f, s);
        if (Dn === Z && Sn === X) b.issue("wire", "A FET fordítva van: a source (S) megy a földre, a drain (D) a vonalra.", f);
        else { if (Sn !== Z) b.issue("wire", "A source (S) a földre megy.", f, g); if (Dn !== X) b.issue("wire", "A drain (D) a vonalra megy, innen jön a kimenet neve is.", f, l); }
        if (e.indexOf(V) < 0 || e.indexOf(X) < 0 || V === X) b.issue("wire", V === X ? "A vonal közvetlenül a tápon van: a FET rövidre zárná." : "A felhúzó ellenállás a táp és a vonal közé kerül.", r);
      },
      solution: { p: S([["v", 160, 40, "supply"], ["r", 160, 100, "resistor", 90], ["f", 140, 200, "fet"], ["g", 160, 270, "ground"], ["l", 280, 150, "line"], ["s", 50, 200, "sig"], ["l1", 170, 315, "a0"], ["l2", 170, 345, "b0"]]),
        w: W([["v.a", "r.a"], ["r.b", "f.D"], ["r.b", "l.a"], ["f.S", "g.a"], ["s.a", "f.G"]]) },
      say: ["A FET csak lehúzni tud: HIGH vezérlőjelre vezet, a vonal LOW.", "LOW vezérlőjelre zár, a vonalat a felhúzó viszi HIGH-ra.", "Mivel HIGH-ra senki sem hajt, két eszköz soha nem zárja rövidre egymást.", "A vonal huzalozott ÉS: egyetlen lehúzó is elég a LOW-hoz. Ezen alapul az arbitráció és az órajelnyújtás."]
    };

    // ---- 3. START, STOP, REPEATED START as unnamed wave tiles
    function tile(id, name, scl, sda) {
      return { id: id, name: name, g: "part", w: 130, h: 80, vw: 130, rots: [0], solid: true,
        draw: function () { return '<rect x="-64" y="-39" width="128" height="78" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:1.500"/>' + T(-46, -17, "SCL", "font-size:12px") + T(-46, 23, "SDA", "font-size:12px") + L(scl, TX, 2.5) + L(sda, TX, 2.5); } };
    }
    var H1 = -30, L1 = -12, H2 = 10, L2 = 28;
    var marks = {
      id: "start-stop", title: "START és STOP",
      names: {"s": "az SDA lefut, amíg az SCL magas", "p": "az SDA felfut, amíg az SCL magas", "r": "az SDA előbb felfut, majd lefut az SCL magas szintje alatt", "d": "az SDA az SCL alacsony szintje alatt vált", "b": "SCL-impulzus, közben az SDA végig magas", "i": "mindkét vonal végig magas"}, w: 340, h: 390,
      task: "Keresd meg a START, a STOP és a REPEATED START jelzést, tedd őket a lapra, és nevezd meg mindet! Írd mindegyik mellé, mi lesz utána a busszal!",
      parts: [tile("s", "jelalak", "-26," + H1 + " 40," + H1 + " 40," + L1 + " 58," + L1, "-26," + H2 + " 10," + H2 + " 10," + L2 + " 58," + L2), tile("p", "jelalak", "-26," + L1 + " -8," + L1 + " -8," + H1 + " 58," + H1, "-26," + L2 + " 22," + L2 + " 22," + H2 + " 58," + H2),
        tile("r", "jelalak", "-26," + L1 + " 0," + L1 + " 0," + H1 + " 44," + H1 + " 44," + L1 + " 58," + L1, "-26," + L2 + " -14," + L2 + " -14," + H2 + " 22," + H2 + " 22," + L2 + " 58," + L2),
        tile("d", "jelalak", "-26," + H1 + " -10," + H1 + " -10," + L1 + " 34," + L1 + " 34," + H1 + " 58," + H1, "-26," + H2 + " 12," + H2 + " 12," + L2 + " 58," + L2), tile("b", "jelalak", "-26," + L1 + " 0," + L1 + " 0," + H1 + " 30," + H1 + " 30," + L1 + " 58," + L1, "-26," + H2 + " 58," + H2), tile("i", "jelalak", "-26," + H1 + " 58," + H1, "-26," + H2 + " 58," + H2),
        D.label("ns", "START"), D.label("np", "STOP"), D.label("nr", "REPEATED START"), D.label("na", "ACK"), D.label("es", "a busz foglalt lesz"), D.label("ep", "a busz szabad lesz"), D.label("er", "a busz a masternél marad"), D.label("ea", "a slave lép közbe")],
      check: function (b) {
        b.foreign({ d: "Itt az SDA az SCL LOW szintje alatt vált: ez szabályos adatváltás, nem jelzés.", b: "Itt az SDA áll, amíg az SCL HIGH: ez egy kiolvasott adatbit.", i: "Itt semmi nem változik: a busz nyugalomban van.", na: "Az ACK a 9. órajel alatti LOW, nem ebben a rajzban van.", ea: "Mindhárom jelzést a master adja." });
        var want = { s: "START: SCL HIGH mellett az SDA lefut; utána a busz foglalt.", p: "STOP: SCL HIGH mellett az SDA felfut; utána a busz szabad.", r: "REPEATED START: STOP nélkül új START; a busz a masternél marad." }, tiles = [];
        ["s", "p", "r"].forEach(function (x) { var p = one(b, x, "Hiányzik egy jelzés hullámformája."); if (p) tiles.push(p); });
        ["n", "e"].forEach(function (k) {
          ["s", "p", "r"].forEach(function (x) {
            var l = one(b, k + x, k === "n" ? "Hiányzik egy jelzés neve." : "Hiányzik, mi lesz a busszal egy jelzés után.");
            if (l && tiles.length > 1 && tiles.some(function (p) { return p.t === x; }) && !b.at(l, tiles.filter(function (p) { return p.t === x; }), tiles)) b.issue("label", want[x], l);
          });
        });
      },
      solution: { p: S([["a", 90, 60, "s"], ["b", 90, 185, "p"], ["c", 90, 310, "r"], ["n1", 220, 45, "ns"], ["n2", 220, 170, "np"], ["n3", 235, 295, "nr"], ["e1", 240, 75, "es"], ["e2", 240, 200, "ep"], ["e3", 245, 325, "er"]]), w: [] },
      say: ["A döntő SDA-él mindhárom esetben az SCL HIGH szintje alatt van.", "START: az SDA lefut. STOP: az SDA felfut. REPEATED START: STOP nélkül új START.", "Adatnál az SDA csak az SCL LOW szintje alatt válthat, így a kettő nem keverhető össze."]
    };

    // ---- 4. register read, field by field
    function field(id, s, w) { return { id: id, name: s, mag: [[0, 0, "row", "y"]], g: "part", w: w, h: 34, rots: [0], text: true, draw: function () { return '<rect x="' + (1 - w / 2) + '" y="-15" width="' + (w - 2) + '" height="30" rx="5" class="dr-blk"/>' + T(0, 4.5, s, "font-weight:600"); } }; }
    var read = {
      id: "olvasas", title: "Regiszter olvasása",
      notes: [["Hány órajel egy bájt?", "n0 n1"], ["Ki adja a záró nyugtabitet?", "m0 m1"]], w: 340, h: 360,
      task: "Rakd sorba egy szenzor egyik regiszterének kiolvasását START-tól STOP-ig! Balról jobbra haladj, több sorban is folytathatod.",
      parts: [field("S", "S", 30), field("Sr", "Sr", 34), field("P", "P", 30), field("W", "W", 30), field("R", "R", 30), field("A", "ACK", 44), field("N", "NACK", 54), field("C", "cím", 50), field("G", "regisztercím", 100), field("D", "adat", 60), field("K", "CRC", 50), field("U", "START bit", 80),
        D.label("n0", "egy bájt: 9 órajel"), D.label("n1", "egy bájt: 8 órajel"), D.label("m0", "a NACK-ot a master adja"), D.label("m1", "a NACK-ot a slave adja")],
      check: function (b) {
        b.foreign({ K: "Az I²C-ben nincs beépített CRC.", U: "START bit bájtonként az UART-ban van." });
        b.choice("n0", { n1: "A 8 bit után a 9. órajel alatt jön a nyugta." }, "Hiányzik, hány órajel egy bájt.");
        b.choice("m0", { m1: "Az utolsó adatbájt vevője a master: ő jelzi, hogy nem kér többet." }, "Hiányzik, ki adja a záró nyugtabitet.");
        b.sequence([["S", "Az átvitel START-tal kezdődik."], ["C", "A START után a slave címe jön."], ["W", "Először írni kell: meg kell mondani, melyik regiszter érdekel."], ["A", "A cím után a slave nyugtáz."], ["G", "A regiszter címét kell elküldeni."], ["A", "A regisztercímet is nyugtázza a slave."], ["Sr", "Irányváltáshoz REPEATED START kell, STOP nélkül."], ["C", "Az új START után ismét a slave címe jön."], ["R", "Most már olvasás a cél."], ["A", "A második címet is nyugtázza a slave."], ["D", "A slave küldi az adatot."], ["N", "A master NACK-kel jelzi, hogy nem kér többet."], ["P", "Az átvitelt STOP zárja."]]);
      },
      solution: { p: S([["f1", 30, 60, "S"], ["f2", 75, 60, "C"], ["f3", 120, 60, "W"], ["f4", 162, 60, "A"], ["f5", 240, 60, "G"], ["f6", 40, 120, "A"], ["f7", 85, 120, "Sr"], ["f8", 135, 120, "C"], ["f9", 180, 120, "R"], ["f10", 225, 120, "A"], ["f11", 40, 180, "D"], ["f12", 105, 180, "N"], ["f13", 155, 180, "P"], ["l1", 170, 260, "n0"], ["l2", 170, 300, "m0"]]), w: [] },
      say: ["Előbb írás: cím + W, majd a regiszter címe, mindkettőre a slave nyugtáz.", "REPEATED START után cím + R, innen a slave adja az adatot.", "A master NACK-kel jelzi, hogy nem kér több bájtot, majd STOP-ot ad.", "Egy bájt 9 órajel: 8 bit és a nyugta. LOW: ACK, HIGH: NACK."]
    };

    // ---- 5. arbitration
    function bits(id, s) {
      var p = [], g = "", dash = "";
      s.split("").forEach(function (c, i) { var x = -80 + i * 40, y = c === "0" ? 14 : -14; if (c === "-") dash = L(x + ",-14 " + (x + 40) + ",-14", TX, 2.5, "stroke-dasharray:5 4;"); else p.push(x + "," + y, x + 40 + "," + y); if (i) g += L(x + ",-20 " + x + ",20", "var(--border)", 1); });
      return { id: id, name: "négy bit", mag: [[0, 0, "col", "x"]], g: "part", w: 160, h: 44, rots: [0], solid: true, draw: function () { return g + L(p.join(" "), TX, 3) + dash; } };
    }
    var arb = {
      id: "arbitracio", title: "Arbitráció",
      names: {"a": "jel: 1 0 1, majd elengedve", "ax": "jel: 1 0 1 0", "m": "jel: 1 0 0 1", "o": "jel: 1 0 1 1", "n": "jel: 1 0 0 0", "z": "jel: 0 1 1 0"},
      notes: [["Ki nyer?", "w2 w1 w3"], ["Mi a szabály?", "r0 r1 r2"]], w: 340, h: 390,
      task: "Két master egyszerre kezd: az M1 az 1010, az M2 az 1001 bitekkel. Rajzold fel egymás alá a két master jelét és a közös SDA-t! Nevezd meg a sorokat! Jelöld, hol dől el, ki nyer!",
      parts: [bits("a", "101-"), bits("ax", "1010"), bits("m", "1001"), bits("o", "1011"), bits("n", "1000"), bits("z", "0110"),
        D.label("n1", "M1"), D.label("n2", "M2"), D.label("n3", "SDA"), D.label("n4", "SS"), D.label("mk", "↑ itt dől el"), D.label("w1", "az M1 nyer"), D.label("w2", "az M2 nyer"), D.label("w3", "mindkettő újrakezdi"),
        D.label("r0", "1-et küld, de 0-t lát: abbahagyja"), D.label("r1", "0-t küld, de 1-et lát: abbahagyja"), D.label("r2", "aki később kezdett, abbahagyja")],
      check: function (b) {
        b.foreign({ o: "Ez VAGY kapcsolat volna. Az open-drain vonal huzalozott ÉS: egyetlen 0 is lehúzza.", z: "Ilyen jel nincs a feladatban.", n4: "Az I²C-ben nincs SS vonal." });
        var m = b.all("m"), a = b.choice("a", { ax: "Az M1 a 3. bitnél veszít, utána már nem ad 0-t, hanem elengedi a vonalat." }, "Hiányzik az egyik master jele.") || b.all("ax")[0];
        if (m.length < 2 && b.all("n").length) b.issue("wrong", "A 4. bitnél az M1 már nem ad, ezért a vonalon az M2 bitje látszik: 1.", b.all("n")[0]);
        else { b.foreign({ n: "Ez a jel fölösleges." }); for (var i = m.length; i < 2; i++) b.issue("missing", i ? "Hiányzik a közös vonal vagy az egyik master jele." : "Hiányzik az egyik master jele."); }
        m.slice(2).forEach(function (p) { b.issue("extra", "Csak három sor kell.", p); });
        b.choice("w2", { w1: "Az M1 a 3. bitnél 1-et küld, de a vonal 0, tehát ő veszít.", w3: "Az arbitráció éppen azért jó, mert a nyertes üzenete sértetlen marad." }, "Hiányzik, ki nyer.");
        b.choice("r0", { r1: "0-t küldve a vonal biztosan 0, ez az eset nem fordulhat elő.", r2: "Egyszerre kezdtek; a bitek döntenek." }, "Hiányzik a szabály.");
        var rows = [a].concat(m.slice(0, 2)).filter(Boolean), nm = {}; ["n1", "n2", "n3"].forEach(function (x) { nm[x] = one(b, x, "Hiányzik egy sor neve."); });
        var mk = one(b, "mk", "Nincs jelölve, hol dől el.");
        if (rows.length < 2 || !a) return;
        if (rows.some(function (p) { return Math.abs(p.x - a.x) > 5; })) { b.issue("place", "A sorok pontosan egymás alatt legyenek, különben nem hasonlíthatók össze a bitek."); return; }
        function row(l) { return rows.slice().sort(function (p, q) { return Math.abs(p.y - l.y) - Math.abs(q.y - l.y); })[0]; }
        if (nm.n1 && row(nm.n1) !== a) b.issue("label", "Az M1 az, amelyik az 101 után elengedi a vonalat.", nm.n1);
        if (rows.length === 3) { if (nm.n2 && row(nm.n2) === a) b.issue("label", "Az M2 az 1001 bitekkel kezd.", nm.n2); if (nm.n3 && row(nm.n3) === a) b.issue("label", "A közös SDA-n végig a nyertes bitjei látszanak.", nm.n3); if (nm.n2 && nm.n3 && row(nm.n2) !== a && row(nm.n2) === row(nm.n3)) b.issue("label", "Az M2 és az SDA külön sor.", nm.n3); }
        if (mk && Math.abs(mk.x - (a.x + 20)) > 24) b.issue("place", "Az első eltérés a 3. bitnél van: addig mindketten 1, 0 bitet adtak.", mk);
      },
      solution: { p: S([["a", 200, 50, "a"], ["b", 200, 115, "m"], ["c", 200, 180, "m"], ["n1", 60, 50], ["n2", 60, 115], ["n3", 60, 180], ["k", 220, 225, "mk"], ["w", 170, 280, "w2"], ["r", 170, 330, "r0"]]), w: [] },
      say: ["Mindkét master küldés közben vissza is olvassa az SDA-t.", "Aki 1-et küld, de 0-t lát, az veszít és abbahagyja; a vonal huzalozott ÉS.", "A nyertes üzenete sértetlen, nem kell újraküldeni. A vesztes a STOP után próbálkozik újra."]
    };
    return [bus, od, marks, read, arb];
  }



  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["08"] = {
    id: "08",
    drawings: drawings,
    sections: [
      // ============================== ALAP
      {
        id: "felepites", level: "alap", title: "Mire való az I²C, és hogyan épül fel?", src: "C1, C5; G3 P28",
        html: "<p>Egy készülékben a mikrovezérlő (a készülék kis számítógépe) sok apró áramkörrel beszélget: hőmérővel, memóriával, kijelzővel. Az <strong>I²C</strong> (Inter IC) ehhez <strong>mindössze két jelvezetéket</strong> használ, akkor is, ha sok az eszköz. Az ilyen közös vezetéket, amelyre több eszköz csatlakozik, <strong>busznak</strong> hívjuk.</p>" +
          "<h3>Hasonlat: csapat adóvevővel</h3><p>Egy csapat adóvevőn (walkie-talkie) beszél, közös csatornán. Mindenki hallja a beszédet, de egyszerre csak egy ember beszélhet. A vezető szám szerint szólít meg valakit. A megszólított visszaszól: „itt vagyok”. Jön az üzenet, végül a vezető lezárja: „vége”.</p>" +
          "<h3>A két vezeték</h3><ul><li><strong>SDA</strong> (Serial Data): ezen mennek a bitek (0-k és 1-ek), egymás után.</li><li><strong>SCL</strong> (Serial Clock): az <strong>órajel</strong>. Az ütemet adja: megmutatja, mikor kell a következő bitet olvasni.</li></ul>" +
          "<p>A két jelvezeték mellett közös <strong>GND</strong> (föld) is kell, ehhez mérik a feszültséget.</p>" +
          "<h3>Master és slave</h3><ul><li>A <strong>master</strong> (irányító) indít minden átvitelt, és ő adja az órajelet. Ez rendszerint a mikrovezérlő.</li><li>A <strong>slave</strong> (alárendelt) magától nem kezdeményez. Akkor válaszol, ha a master megszólítja.</li><li>Minden slave-nek <strong>saját címe</strong> van. A master ezzel választ közülük, ez az <strong>eszközcímzés</strong>. Külön kiválasztó vezeték nem kell.</li></ul><p>A hasonlatban a vezető a master, a csapattagok a slave-ek, a szám a cím. Az I²C lassabb a párhuzamos átvitelnél (ott minden bitnek külön vezetéke van), de a kevés vezeték miatt olcsóbb.</p>" +
          FIG_BUS() + "<p>Az elrendezés neve <strong>busztopológia</strong>: minden eszköz ugyanarra a két vonalra csatlakozik. A két ellenállás szerepe a következő fejezetben derül ki.</p>",
        keyPoints: ["I²C: sok eszköz két közös jelvezetéken, SDA (adat) és SCL (órajel).", "A master indít és adja az órajelet, a slave csak megszólítva válaszol.", "Minden slave-nek saját címe van.", "Busztopológia: mindenki ugyanarra a két vonalra csatlakozik."]
      },
      {
        id: "kozos-vonal", level: "alap", title: "Hogyan osztozik mindenki egy vezetéken?", src: "C3; G3 P27",
        html: "<p>A vezetéken két szint lehet: <strong>LOW</strong> (alacsony, 0) és <strong>HIGH</strong> (magas, 1). Ha az egyik eszköz a tápra (a tápfeszültségre, itt +3,3 V), a másik a földre kapcsolná ugyanazt a vezetéket, <strong>rövidzár</strong> lenne: az áram akadály nélkül folyna a táptól a földig. Az I²C ezt egyszerű szabállyal kerüli el:</p>" +
          "<ul><li>LOW szintre <strong>bárki lehúzhatja</strong> a vonalat;</li><li>HIGH szintre <strong>senki sem hajtja</strong>, vagyis senki sem kapcsolja a tápra, csak elengedi;</li><li>az elengedett vonalat egy <strong>felhúzó ellenállás</strong> (pull-up) viszi HIGH szintre.</li></ul>" +
          "<h3>Hasonlat: rugóra akasztott rúd</h3><p>A rudat egy rugó tartja fent. Bárki lehúzhatja. Ha mindenki elengedi, a rugó visszahúzza. A rugó a felhúzó ellenállás.</p>" +
          "<p>Az olyan kimenet neve, amely csak lehúzni és elengedni tud: <strong>open-drain</strong> (nyitott drain) kimenet. A <em>drain</em> a kimeneti tranzisztor egyik lába, a tranzisztor pedig egy elektronikus kapcsoló. Az SDA és az SCL is így működik.</p><p>Kapcsolgasd az eszközöket, és figyeld a vonalat:</p>",
        widget: lineWidget,
        keyPoints: ["Lehúzni bárki tud, HIGH-ra senki sem hajt.", "A HIGH szintet a felhúzó ellenállás adja, ha mindenki elengedte a vonalat.", "Egyetlen lehúzó eszköz elég a LOW szinthez.", "Az ilyen kimenet neve open-drain."]
      },
      {
        id: "beszelgetes", level: "alap", title: "Egy átvitel, mint egy beszélgetés", src: "C1, C4, C5; G6",
        html: "<p>Minden átvitel ugyanazt a sorrendet követi:</p>" +
          table(["Lépés", "Jelentése", "Ki adja?"], [
            ["<strong>START</strong>", "„Figyelem, kezdem!”", "master"],
            ["<strong>cím</strong> és irány", "„A 72-es, írok neked.”", "master"],
            ["<strong>ACK</strong>", "„Itt vagyok.”", "a megszólí~tott slave"],
            ["<strong>adat</strong>, 8 bit", "az üzenet", "aki éppen küld"],
            ["<strong>ACK</strong>", "„Megkaptam.”", "aki éppen fogad"],
            ["<strong>STOP</strong>", "„Vége, szabad a vonal.”", "master"]
          ]) +
          "<p>Nyolc bit neve: egy <strong>bájt</strong>. Minden bájt után a fogadó fél <strong>válaszol</strong>:</p>" +
          "<ul><li><strong>ACK</strong> (nyugta, vagyis megkapta): a fogadó LOW szintre húzza az SDA-t.</li><li><strong>NACK</strong> (nincs nyugta): az SDA HIGH marad. Például mert nincs ilyen című eszköz.</li></ul>" +
          "<p>Ha a master a STOP helyett rögtön új START-ot ad, az a <strong>REPEATED START</strong> (ismételt START). Így új üzenetet kezd, de a busz közben nála marad.</p>" +
          "<p>Az <strong>idődiagram</strong> azt mutatja, hogyan változik a két vonal szintje az időben, balról jobbra. Ez itt a megszólítás és a nyugta:</p>" + FIG_BYTE(),
        keyPoints: ["Sorrend: START, cím, ACK, adat, ACK, STOP.", "Minden bájt után a fogadó válaszol: ACK (nyugta) = LOW, NACK (nincs nyugta) = HIGH.", "REPEATED START: új START, STOP nélkül."]
      },
      {
        id: "tobb-master-alap", level: "alap", title: "Több master, várakozás, korlátok", src: "C1, C6; G3 P24, P26, P28",
        html: "<h3>Két master egyszerre: buszarbitráció</h3><p>Egy buszon több master is lehet. Ha a busz foglalt, a másik megvárja a végét. De mi van, ha ketten pontosan egyszerre kezdenek? Mindkettő figyeli az SDA-t. Aki elengedte (1-et akar), de LOW szintet (0-t) lát, tudja, hogy más is ad. Ő abbahagyja, a másik zavartalanul folytatja. Ennek neve <strong>buszarbitráció</strong> (döntés a busz használatáról).</p>" +
          fig(drawTwo(), "A 0 legyőzi az 1-et, mert egyetlen lehúzó eszköz is elég.") +
          "<h3>Lassú slave: órajelnyújtás</h3><p>Ha a slave-nek idő kell, LOW szinten tartja az SCL-t. Ilyenkor a master vár. Ez az <strong>órajelnyújtás</strong>.</p>" +
          "<h3>Fizikai korlátok</h3><p>Az elengedett vonal nem ugrik azonnal HIGH-ra. Hasonlat: a vonal olyan, mint egy vödör, a felhúzó ellenállás pedig a vékony cső, amelyen át megtelik. A vonal akkor számít HIGH-nak, amikor a vödör már nagyrészt, körülbelül 70 %-ig megtelt. Minél hosszabb a vezeték és minél több az eszköz, annál nagyobb a vödör. A „vödör mérete” a vonal <strong>kapacitása</strong> (töltéstároló képessége). Ezért az I²C csak <strong>rövid távolságra való, és a sebessége korlátozott</strong>: jellemzően néhányszor tíz centiméter, alapesetben 100 vagy 400 kbit/s, azaz másodpercenként 100 000 vagy 400 000 bit.</p>",
        keyPoints: ["Buszarbitráció: aki 1-et küld, de 0-t lát, abbahagyja.", "Órajelnyújtás: a slave LOW-n tartja az SCL-t, a master vár.", "Hosszabb vezeték, több eszköz: nagyobb kapacitás, lassabb busz."]
      },

      // ============================== HALADO
      {
        id: "sda-scl-topologia", level: "halado", title: "Busztopológia, adó és vevő szerep", src: "C1; G3 P22; H5, H45",
        html: "<p>Az I²C <strong>szinkron, soros, félduplex busz</strong>:</p><ul><li><strong>szinkron:</strong> külön vezetéken közös órajel jár;</li><li><strong>soros:</strong> a bitek egymás után mennek;</li><li><strong>félduplex:</strong> mindkét irányba mehet adat, de egyszerre csak az egyikbe.</li></ul>" +
          "<p><strong>Gyakori tévedés</strong>, hogy az I²C full-duplex, tehát egyszerre küld és fogad. Valójában félduplex: egyetlen adatvonala van, az SDA.</p>" +
          "<h3>A topológia</h3><ul><li>Minden eszköz SDA lába ugyanarra az SDA vonalra, SCL lába ugyanarra az SCL vonalra csatlakozik.</li><li>Mindkét vonalon van felhúzó ellenállás.</li><li>Új eszközhöz nem kell új jelvezeték, csak szabad cím. Az eszközök számát a címek és a busz kapacitása korlátozza.</li></ul>" +
          "<h3>Master–slave és adó–vevő: két külön szerep</h3><p>A master az, aki <strong>irányít</strong>. Az adó az, aki éppen <strong>az adatbiteket küldi</strong>. A vevő az, aki éppen fogadja őket (eddig: fogadó).</p>" +
          table(["Művelet", "Adó", "Vevő", "Órajel"], [["<strong>Írás</strong>", "master", "slave", "master"], ["<strong>Olvasás</strong> (a cím után)", "slave", "master", "master"]]) +
          "<p>A címet mindig a master küldi. Egy mikrovezérlő lehet egyszer master, másszor slave.</p><p><strong>Gyakori tévedés</strong>, hogy egy memória master is lehet. Valójában mindig slave: íráskor vevő, olvasáskor adó, de nem kezdeményez, és nem ad órajelet.</p>",
        keyPoints: ["Szinkron, soros, félduplex busz.", "Írás: a master az adó. Olvasás: a cím után a slave az adó.", "Az órajel mindig a masteré.", "A memória mindig slave."]
      },
      {
        id: "open-drain", level: "halado", title: "Open-drain kimenet és felhúzó ellenállás kapcsolása", src: "C3; G3 P27, G4 P31; H7",
        html: "<p>A kimenet egy <strong>N-csatornás FET</strong>. Ez elektronikus kapcsoló három lábbal:</p><ul><li><strong>gate</strong>: ezt vezérli az eszköz belső jele;</li><li><strong>source</strong>: a földre van kötve;</li><li><strong>drain</strong>: az SDA vagy az SCL vonalra van kötve.</li></ul>" + FIG_FET +
          "<ul><li><strong>gate HIGH:</strong> a FET vezet, a vonal a földre kapcsolódik, tehát LOW. Az áramot a felhúzó ellenállás korlátozza.</li><li><strong>gate LOW:</strong> a FET zár, vagyis nem vezet. Ha a többi eszköz is zár, a felhúzó ellenállás a tápra húzza a vonalat, tehát HIGH.</li></ul>" +
          "<p>A felhúzó az eszközökön <strong>kívül</strong> van, vonalanként egy. Tipikus értéke <strong>4,7 kΩ</strong>, a pontos érték a rendszertől függ.</p>" +
          "<h3>Huzalozott ÉS (wired-AND)</h3><p>A közös vonal csak akkor 1, ha az első <strong>és</strong> a második <strong>és</strong> minden további eszköz elengedi. Az ÉS műveletet maga a közös vezeték adja, külön logikai áramkör nem kell hozzá. Erre épül a nyugtázás, a buszarbitráció és az órajelnyújtás is.</p>" +
          "<p>Egy elromlott eszköz addig nem zavarja a többit, amíg elengedi a vonalakat. Ha LOW szinten tartja az SDA-t vagy az SCL-t, az egész busz megbénul.</p>",
        keyPoints: ["FET: gate = belső jel, source = föld, drain = SDA vagy SCL.", "Gate HIGH: vezet, a vonal LOW. Gate LOW: zár, a felhúzó HIGH-ra viszi.", "Huzalozott ÉS: a vonal csak akkor 1, ha mindenki elengedte.", "Tipikus felhúzó: 4,7 kΩ."]
      },
      {
        id: "start-stop", level: "halado", title: "Adatérvényesség, START, STOP, REPEATED START", src: "C2, C4; G6",
        html: "<h3>Mikor válthat az adat?</h3><p>Amíg az SCL HIGH, a vevő olvas, ezért az SDA-nak <strong>stabilnak</strong> kell lennie. Az SDA csak akkor válthat, amikor az SCL <strong>LOW</strong>.</p>" + fig(drawValid(), "Két adatbit: 1, majd 0.") +
          "<h3>A három különleges jel</h3><p>A szintváltás neve <strong>él</strong>. LOW-ról HIGH-ra: felfutó él (a jel felfut), HIGH-ról LOW-ra: lefutó él (a jel lefut).</p><p>Ha az SDA mégis az SCL HIGH szintje alatt vált, az nem adat, hanem jelzés:</p>" + FIG_CONDS +
          "<ul><li><strong>START:</strong> az SDA HIGH-ról LOW-ra vált. A master lefoglalja a buszt.</li><li><strong>STOP:</strong> az SDA LOW-ról HIGH-ra vált. A busz felszabadul.</li><li><strong>REPEATED START</strong> (jele: Sr): új START, amely előtt nem volt STOP. A busz a masternél marad. Hozzá a master előbb az SCL LOW szintje alatt HIGH-ra engedi az SDA-t.</li></ul>" +
          "<p>Mindhármat csak master adhatja. Próbáld ki, mit ért a busz a váltásaidból:</p>",
        widget: condWidget,
        keyPoints: ["SCL HIGH: az SDA stabil. SCL LOW: az SDA válthat.", "START: SCL HIGH mellett SDA lefut. STOP: SCL HIGH mellett SDA felfut.", "REPEATED START: új START STOP nélkül, a busz a masternél marad.", "Mindhármat a master adja."]
      },
      {
        id: "cimzes", level: "halado", title: "Eszközcímzés: 7 bit és az irány", src: "C5; G3 P23; H8, H10",
        html: "<p>A START után mindig a <strong>címbájt</strong> jön, a legnagyobb helyi értékű bittel (<strong>MSB</strong>) elöl:</p>" +
          fig(svg(76, "Címbájt: hét címbit, R/W bit, majd a nyugta", strip(8, [["1", 32, "M"], ["0", 32, "M"], ["0", 32, "M"], ["1", 32, "M"], ["0", 32, "M"], ["0", 32, "M"], ["0", 32, "M"], ["R/W", 48, "M"], ["ACK", 48, "S"]], -1, 6) + L("8,42 8,48 228,48 228,42", "var(--muted)", 1.5) + T(118, 66, "7 címbit, példa: 1001000", "") + T(254, 66, "irány", "") + T(302, 66, "slave", "")), "Teli mező: a master adja. Keretes mező: a slave adja.") +
          "<ul><li><strong>R/W = 0:</strong> írás, a master küld adatot.</li><li><strong>R/W = 1:</strong> olvasás, a slave küld adatot.</li></ul>" +
          "<p>A címbájtot minden slave olvassa. Csak az nyugtáz, amelyik a saját címét ismeri fel.</p>" +
          "<h3>Hány eszköz fér el?</h3><p>Hét biten 2<sup>7</sup> = 128 cím van. Ebből 16 <strong>fenntartott</strong>, azaz különleges célra félretett:</p><ul><li>a <strong>0000</strong>-val kezdődők (0000xxx, 8 cím);</li><li>az <strong>1111</strong>-gyel kezdődők (1111xxx, 8 cím).</li></ul>" +
          "<p>Marad 128 − 16 = <strong>112 kiosztható cím</strong>. A 0000000 cím az <strong>általános hívás</strong> (general call): csak írásra való. Létezik 10 bites címzés is.</p><p><strong>Gyakori tévedés</strong>, hogy az általános hívást minden slave nyugtázza. Valójában csak az, amelyik kezeli.</p>" +
          "<p>Két azonos című slave <strong>ütközik</strong>, mert mindkettő válaszolna. Ezért sok eszközön néhány címbit egy-egy lábbal állítható.</p>",
        keyPoints: ["Címbájt: 7 címbit (MSB elöl) + R/W bit; utána a slave nyugtája.", "R/W = 0: írás, R/W = 1: olvasás.", "128 − 16 fenntartott = 112 kiosztható cím.", "Egy buszon nem lehet két azonos című slave."]
      },
      {
        id: "bajt-ack", level: "halado", title: "Bájtátvitel és ACK/NACK nyugtázás", src: "C5; G3 P22",
        html: "<p>Egy bájt átvitele <strong>9 órajel</strong>: 8 adatbit (MSB elöl), majd a nyugta.</p>" +
          "<ol><li>Az 1–8. órajel alatt az <strong>adó</strong> adja a biteket az SDA-n.</li><li>A 9. órajel előtt az adó <strong>elengedi</strong> az SDA-t.</li><li>A 9. órajel alatt a <strong>vevő</strong> válaszol: LOW szint = <strong>ACK</strong>, HIGH szint = <strong>NACK</strong>.</li></ol>" +
          "<p>Ehhez kell az open-drain kimenet: az elengedett vonalat a másik fél gond nélkül lehúzhatja.</p>" +
          "<h3>Ki nyugtáz?</h3><p>Mindig az, aki éppen <strong>fogad</strong>:</p>" +
          table(["Bájt", "Adó", "Nyugtáz"], [["címbájt", "master", "a megcímzett slave"], ["írt adat", "master", "slave"], ["olvasott adat", "slave", "master"]]) +
          "<h3>Mit jelenthet a NACK?</h3><ul><li>nincs ilyen című eszköz;</li><li>az eszköz foglalt;</li><li>a vevő nem tud több bájtot fogadni;</li><li>olvasáskor: a <strong>master nem kér többet</strong>. Az utolsó bájtra ezért NACK-ot ad. A slave így tudja, hogy el kell engednie az SDA-t, és jöhet a STOP.</li></ul><p>A NACK tehát nem mindig hiba.</p>",
        keyPoints: ["Egy bájt 9 órajel: 8 adatbit + nyugta.", "A 9. órajel alatt a vevő LOW-ra húzza (ACK) vagy HIGH-on hagyja (NACK) az SDA-t.", "Mindig a vevő nyugtáz: olvasott adatnál a master.", "Az utolsó olvasott bájtra a master NACK-ot ad."]
      },
      {
        id: "tranzakciok", level: "halado", title: "Teljes átvitel: írás és olvasás", src: "C4, C5; G3 P22; G6",
        html: "<p>A slave belsejében az adatok gyakran számozott rekeszekben, <strong>regiszterekben</strong> vannak. Olvasáskor előbb meg kell mondani, melyik regiszter kell, és csak utána jöhet az adat. A két alapeset:</p>" + FIG_STRIPS +
          "<h3>Miért kell a REPEATED START?</h3><p>A regisztercímet a master <strong>írja</strong>, az adatot viszont <strong>olvassa</strong>. Az irányt csak új címbájttal lehet megváltoztatni, az pedig START után jön. REPEATED START-tal a busz közben a masternél marad, így másik master nem ékelődhet közbe.</p><p>Lépkedj végig bitenként. Nézd meg azt is, mi történik, ha nincs ilyen című eszköz:</p>",
        widget: txWidget,
        keyPoints: ["Írás: START, cím + W, ACK, adat, ACK, STOP.", "Regiszter olvasása: START, cím + W, ACK, regisztercím, ACK, Sr, cím + R, ACK, adat, NACK, STOP.", "Irányváltáshoz új címbájt kell, ezért van REPEATED START."]
      },

      // ============================== INTENZIV
      {
        id: "multi-master-arbitracio", level: "intenziv", title: "Több master: a buszarbitráció bitről bitre", src: "C1; G3 P24, P25; G6; H9",
        html: "<p>Aki később kezdene, foglaltnak látja a buszt (volt START, de STOP még nem), és vár. Döntés csak akkor kell, ha két master <strong>egyszerre</strong> ad START-ot.</p>" +
          "<ol><li>Mindkét master kiteszi a következő bitjét, és amíg az SCL HIGH, <strong>visszaolvassa az SDA-t</strong>.</li><li>Ha azt látja, amit küldött, folytatja.</li><li>Ha <strong>1-et küldött, de 0-t lát</strong>, veszített. Elengedi az SDA-t, és abbahagyja az adást.</li><li>A STOP után újra próbálkozhat.</li></ol>" +
          "<p>A huzalozott ÉS miatt a 0 nyer. A buszon végig a nyertes bitjei látszottak, ezért az ő üzenete <strong>sértetlen</strong>, és nem kell újrakezdenie.</p>" +
          "<p><strong>Példa:</strong> az M1 master az 1010000, az M2 master az 1001000 című eszköznek ír. Az első két bitjük azonos (1, 0). A 3. bitnél az M1 1-et küld, az M2 0-t. A buszon 0 látszik, az M1 kiesik.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy több masternél egyszerűen az nyer, aki először húzta le az SDA-t. Valójában aki később kezdene, az meg sem szólal a foglalt buszon. Egyszerre kezdésnél pedig az első eltérő bit dönt.</p>" +
          "<p>Az SCL is huzalozott ÉS, így a két master órajele összehangolódik: a LOW szakasz addig tart, amíg a leghosszabban lehúzó el nem engedi.</p>",
        widget: arbWidget,
        keyPoints: ["Foglalt buszon a később érkező vár; arbitráció egyszerre kezdésnél van.", "Aki 1-et küld, de 0-t lát, veszít és abbahagyja.", "A nyertes üzenete sértetlen marad.", "Példa: 1010000 és 1001000 közül a 3. bitnél az 1010000 esik ki."]
      },
      {
        id: "orajelnyujtas", level: "intenziv", title: "Órajelnyújtás", src: "C6; G3 P25",
        html: "<p>Az órajelet a master adja, de a slave <strong>megállíthatja</strong>, ha időre van szüksége. Ilyen például egy analóg-digitális átalakító (ADC), amely a mért feszültséget éppen számmá alakítja.</p>" +
          "<ol><li>Az SCL LOW. A slave is lehúzza, és nem engedi el.</li><li>A master elengedi az SCL-t, de az LOW marad, mert egyetlen lehúzó eszköz is elég.</li><li>A master látja, hogy az SCL nem lett HIGH, ezért <strong>vár</strong>.</li><li>A slave elkészül, elengedi az SCL-t. Az HIGH lesz, a master folytatja.</li></ol>" +
          "<p>Ez azért lehetséges, mert az SCL is open-drain. Az ábrán a slave a 8. órajel után, a nyugta előtt kér időt. Állítsd be, mennyit:</p>",
        widget: stretchWidget,
        keyPoints: ["A slave LOW szinten tartja az SCL-t, amíg nincs kész.", "A master elengedte az SCL-t, de LOW-t lát, ezért vár.", "Alapja: az SCL is open-drain, huzalozott ÉS."]
      },
      {
        id: "fizikai-korlatok", level: "intenziv", title: "Fizikai korlátok: kapacitás, felhúzó, sebesség, távolság", src: "C1, C3; G3 P26–P28; H6",
        html: "<h3>Gyors lefutás, lassú felfutás</h3><p>A vezetéknek és a rákötött lábaknak együtt <strong>buszkapacitása</strong> van. A lefutó él gyors, mert a FET hamar kisüti ezt a kapacitást. A felfutó él lassú, mert csak a felhúzó ellenállás tölti. A lassúságot az <strong>időállandó</strong> méri:</p><div class='eq' role='math' aria-label='τ egyenlő R szorozva C'><i>τ</i> = <i>R</i> · <i>C</i></div><ul class='eq-parts'><li><strong>τ</strong>: (tau) az időállandó</li><li><strong>R</strong>: a felhúzó ellenállás</li><li><strong>C</strong>: a busz kapacitása</li></ul><p>Például 4,7 kΩ · 100 pF = 0,47 µs. A felfutási idő az, amíg a jel a táp 30%-áról a 70%-áig ér:</p><div class='eq' role='math' aria-label='t fel közelítőleg 0,85 szorozva R szorozva C'><i>t</i><sub>fel</sub> ≈ 0,85 · <i>R</i> · <i>C</i></div><ul class='eq-parts'><li><strong>t<sub>fel</sub></strong>: a felfutási idő</li><li><strong>0,85</strong>: a 30 és 70% közötti szakaszból adódó szorzó</li><li><strong>R · C</strong>: az időállandó</li></ul><p>A példában ez 0,40 µs.</p>" +
          "<ul><li>Több eszköz és hosszabb vezeték → nagyobb kapacitás → lassabb él → kisebb sebesség.</li><li>A buszkapacitás legfeljebb <strong>400 pF</strong> lehet. Ez korlátozza az eszközök számát és a hosszt.</li></ul>" +
          "<h3>A felhúzó megválasztása</h3>" +
          table(["Rp", "Következmény"], [["túl <strong>nagy</strong>", "lassú felfutás, a HIGH elkésik"], ["túl <strong>kicsi</strong>", "nagy áram, amelyet a kimenet~nek kell elvezetnie"]]) +
          "<p>Egy kimenet jellemzően 3 mA-ig terhelhető, és közben a LOW szint kb. 0,4 V. Ebből a legkisebb megengedett felhúzó:</p><div class='eq' role='math' aria-label='R min egyenlő U t mínusz U LOW, osztva: I max'><i>R</i><sub>min</sub> = <span class='fr'><span><i>U</i><sub>t</sub> − <i>U</i><sub>LOW</sub></span><span><i>I</i><sub>max</sub></span></span></div><ul class='eq-parts'><li><strong>R<sub>min</sub></strong>: a felhúzó ellenállás alsó határa</li><li><strong>U<sub>t</sub></strong>: a tápfeszültség</li><li><strong>U<sub>LOW</sub></strong>: a vonal feszültsége LOW szintnél, kb. 0,4 V</li><li><strong>I<sub>max</sub></strong>: a kimenet legnagyobb árama, jellemzően 3 mA</li></ul><p>3,3 V-os tápnál (3,3 V − 0,4 V) / 3 mA ≈ <strong>1 kΩ</strong>. Szokásos érték néhány kΩ.</p>" +
          "<h3>Sebesség és távolság</h3><ul><li>Normál mód: <strong>100 kbit/s</strong>, gyors mód: <strong>400 kbit/s</strong>. Vannak gyorsabb módok is (1 Mbit/s, 3,4 Mbit/s).</li><li>Az I²C egy készüléken, áramköri lapon belüli összekötésre készült. A hossz jellemzően <strong>néhányszor tíz cm</strong>, kis sebességgel néhány méter is lehet.</li><li>Lezáró ellenállás nincs a vonalak végén.</li></ul><p>Keress olyan beállítást, amely mindkét sebességen jó:</p>",
        widget: riseWidget,
        keyPoints: ["A LOW él gyors (FET), a HIGH él lassú (felhúzó tölti a kapacitást).", "Buszkapacitás legfeljebb 400 pF.", "Túl nagy Rp: lassú él. Túl kicsi Rp: túl nagy áram; 3,3 V-nál kb. 1 kΩ az alsó határ.", "100 és 400 kbit/s; néhányszor tíz cm, lassan néhány méter."]
      },
      {
        id: "eltero-tap", level: "intenziv", title: "Különböző tápfeszültségű eszközök egy buszon", src: "C2, C3; H11, H12",
        html: "<p>A buszon a HIGH szintet az a tápfeszültség adja, amelyre a felhúzó kapcsolódik. Mi legyen, ha az egyik eszköz 5 V-os, a másik 3,3 V-os?</p>" +
          fig(drawMix(), "A felhúzó az alacsonyabb, 3,3 V-os tápra megy. Az SCL ugyanígy. A közös GND nincs berajzolva.") +
          "<ul><li>A felhúzót az <strong>alacsonyabb</strong> tápra kötjük. Így a 3,3 V-os eszköz nem kap 5 V-ot, amely károsíthatná.</li><li>Ez csak akkor jó, ha az 5 V-os eszköz a 3,3 V-ot is <strong>biztosan HIGH-nak</strong> olvassa. Biztos például, ha már kb. 3 V-tól HIGH-nak veszi.</li><li>Különben, és nagyobb feszültségkülönbségnél mindig, <strong>kétirányú szintillesztő</strong> kell. Ez MOSFET-tel (egy FET-fajtával) épített kis kapcsolás. Mindkét oldalon a saját tápfeszültség adja a HIGH szintet.</li></ul>" +
          "<p><strong>Gyakori tévedés</strong>, hogy egy 5 V-os eszköznek a 3,3 V mindig elég HIGH szintnek. Valójában az I²C szokásos határa a tápfeszültség 70%-a, ami 5 V-nál 3,5 V. A 3,3 V ez alatt van: gyakran működik, de nem garantált.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy az SDA szintje feszültségosztóval (két sorba kötött ellenállással) illeszthető. Valójában az osztó egyirányú, az SDA pedig kétirányú.</p>",
        keyPoints: ["Felhúzó az alacsonyabb tápra, ha az a magasabb tápú eszköznek is biztos HIGH.", "Szokásos határ: 0,7 × tápfeszültség, 5 V-nál 3,5 V.", "Egyébként kétirányú, MOSFET-es szintillesztő kell; az osztó egyirányú."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "C1–C6; G3 P22–P28; G6",
        html: "<p>Mondd végig hangosan, és közben rajzold le az öt ábrát. Rajzolással együtt nagyjából 10–12 perc, a „kimaradhat” jelű részek nélkül kb. egy perccel rövidebb. Ha ennél is kevesebb az idő, az ötödik rajzot elég szóban elmondani.</p>" +
          "<h3>1. Felépítés, működési elv, master–slave kommunikáció</h3><ul><li><strong>Működési elv:</strong> a master START-tal kezd, elküldi a címet, a megszólított slave nyugtáz, jönnek az adatbájtok nyugtával, végül STOP.</li><li>Az I²C <strong>szinkron, soros, félduplex, master–slave elvű busz</strong>, készüléken belüli rövid távra. Érzékelők, memóriák, átalakítók, kijelzők csatlakoznak így.</li><li>A <strong>master</strong> kezdeményez, címez, és adja az órajelet. A <strong>slave</strong> a saját címére válaszol. A memória mindig slave.</li><li>Az adó–vevő külön szerep: írásnál a master ad, olvasásnál a cím után a slave.</li></ul>" +
          "<h3>2. SDA, SCL, busztopológia, eszközcímzés, több master</h3><p><strong>Első rajz:</strong> a busz két felhúzó ellenállással.</p>" + FIG_BUS() +
          "<ul><li><strong>SDA:</strong> adat, kétirányú. <strong>SCL:</strong> órajel, a mastertől.</li><li>Busztopológia: minden eszköz ugyanarra a két vonalra csatlakozik, plusz közös GND.</li><li><strong>Címzés:</strong> 7 címbit, MSB elöl, és az R/W bit (0: írás, 1: olvasás). A 128 címből 16 fenntartott (0000xxx, 1111xxx), 112 osztható ki.</li><li>Van 10 bites cím is. <em>Ha kevés az idő, ez kimaradhat.</em></li><li><strong>Több master</strong> is lehet: foglalt buszon várnak, egyszerre kezdésnél arbitráció dönt.</li></ul>" +
          "<h3>3. Open-drain kimenet és felhúzó ellenállás</h3><p><strong>Második rajz:</strong> kapcsolási vázlat.</p>" + FIG_FET +
          "<ul><li>FET: gate a belső jel, source a föld, drain a vonal. Gate HIGH: vezet, a vonal LOW. Gate LOW: zár, a felhúzó HIGH-ra viszi.</li><li>HIGH-ra senki sem hajt, ezért nincs rövidzár. A vonal huzalozott ÉS: egyetlen lehúzó is elég a LOW-hoz.</li><li>Tipikus érték 4,7 kΩ.</li></ul>" +
          "<h3>4. START, STOP, REPEATED START</h3><p><strong>Harmadik rajz:</strong> a három jelzés.</p>" + FIG_CONDS +
          "<ul><li>Adatnál az SDA stabil, amíg az SCL HIGH, és csak az SCL LOW szintje alatt vált.</li><li><strong>START:</strong> SCL HIGH mellett az SDA lefut, a busz foglalt. <strong>STOP:</strong> SCL HIGH mellett az SDA felfut, a busz szabad.</li><li><strong>REPEATED START:</strong> új START STOP nélkül. A busz a masternél marad, például írásról olvasásra váltáskor.</li></ul>" +
          "<h3>5. Az adatátvitel folyamata, ACK/NACK</h3><p><strong>Negyedik rajz, idődiagram:</strong> a címbájt a nyugtával (START-tól STOP-ig).</p>" + FIG_BYTE() + "<p>Az adatbájt ugyanígy néz ki: 8 bit, majd a 9. órajelen a vevő nyugtája. A teljes átvitel mezőnként:</p>" + FIG_STRIPS +
          "<ul><li>Egy bájt 9 órajel: 8 bit, majd a 9. alatt a <strong>vevő</strong> nyugtáz. LOW: ACK, HIGH: NACK.</li><li><strong>Írás:</strong> START, cím + W, ACK, adat, ACK, STOP.</li><li><strong>Regiszter olvasása:</strong> START, cím + W, ACK, regisztercím, ACK, REPEATED START, cím + R, ACK, adat (a slave adja), NACK (a master adja), STOP.</li><li>A NACK okai: nincs ilyen eszköz, foglalt, nem fér több bájt, vagy a master nem kér többet. <em>Ha kevés az idő, ez kimaradhat.</em></li></ul>" +
          "<h3>6. Buszarbitráció</h3><p><strong>Ötödik rajz:</strong> két master bitjei és a közös SDA.</p>" + fig(drawArb("1010000", "1001000", 8), "M1: 1010000, M2: 1001000 (példa). S: START, W: írás. Ha kevés az idő, elég az első három bitet lerajzolni.") +
          "<ul><li>Mindkét master visszaolvassa az SDA-t. Aki 1-et küld, de 0-t lát, veszít és abbahagyja.</li><li>A példában az M1 a 3. bitnél esik ki. Az M2 üzenete sértetlen. Az M1 a STOP után újra próbálkozhat.</li></ul>" +
          "<h3>7. Órajelnyújtás</h3><p>Ha a slave-nek idő kell, LOW szinten tartja az SCL-t. A master elengedte, de LOW-t lát, ezért vár. Az SCL is huzalozott ÉS, ezért működik.</p>" +
          "<h3>8. Fizikai korlátok</h3><ul><li>A lefutó él gyors, a felfutó lassú: a felhúzó tölti a buszkapacitást, amely legfeljebb <strong>400 pF</strong>.</li><li>Nagy felhúzó: lassú él. Kicsi felhúzó: nagy áram.</li><li>3,3 V-nál az alsó határ (3,3 − 0,4) V / 3 mA ≈ 1 kΩ. <em>Ha kevés az idő, ez kimaradhat.</em></li><li>Sebesség: 100 és 400 kbit/s. Távolság: néhányszor tíz cm, kis sebességgel néhány méter.</li><li>Vannak gyorsabb módok is. <em>Ha kevés az idő, ez kimaradhat.</em></li><li>Eltérő tápoknál a felhúzó az alacsonyabb tápra megy, ha az a másik eszköznek is biztos HIGH. Egyébként kétirányú szintillesztő kell. <em>Ha kevés az idő, ez kimaradhat.</em></li></ul>" +
          "<h3>Zárómondat</h3><p>Az I²C két vezetéken sok eszközt köt össze, címzéssel és nyugtázással. Az open-drain kimenet teszi lehetővé a közös vonalat, az arbitrációt és az órajelnyújtást, az ára pedig a lassú felfutó él.</p>",
        keyPoints: ["Sorrend: elv, vezetékek és címzés, open-drain, START/STOP/Sr, átvitel és ACK, arbitráció, órajelnyújtás, korlátok.", "Öt rajz: busz, open-drain kapcsolás, START/STOP/Sr, a címbájt a nyugtával, arbitráció.", "Fejből: 7 + 1 bit, 9 órajel, 112 cím, 400 pF, 100/400 kbit/s, 4,7 kΩ, kb. 1 kΩ alsó határ."]
      }
    ],

    cards: [
      { level: "alap", q: "Mire való az I²C?", a: "Sok eszközt köt össze egy készüléken belül, mindössze két közös jelvezetéken." },
      { level: "alap", q: "Mi az SDA és az SCL szerepe?", a: "SDA: ezen mennek az adatbitek. SCL: az órajel, vagyis az ütem, amely megmutatja, mikor kell olvasni." },
      { level: "alap", q: "Mi a master és mi a slave feladata az I²C-n?", a: "A master indít, megszólítja a slave-et a címével, és adja az órajelet. A slave csak megszólítva válaszol." },
      { level: "alap", q: "Mit jelent a busztopológia az I²C-nél?", a: "Minden eszköz ugyanarra a két közös vonalra, az SDA-ra és az SCL-re csatlakozik." },
      { level: "alap", q: "Mit tud az open-drain kimenet?", a: "Csak lehúzni (LOW) vagy elengedni tudja a vonalat. HIGH-ra nem hajtja." },
      { level: "alap", q: "Mire való a felhúzó ellenállás?", a: "HIGH szintre viszi a vonalat, ha minden eszköz elengedte." },
      { level: "alap", q: "Milyen sorrendben zajlik egy átvitel?", a: "START, cím és irány, ACK, adat, ACK, STOP." },
      { level: "alap", q: "Mi az ACK és a NACK?", a: "ACK: a fogadó LOW szintre húzza az SDA-t, vagyis megkapta a bájtot. NACK: az SDA HIGH marad." },
      { level: "alap", q: "Mi a buszarbitráció lényege?", a: "Ha két master egyszerre kezd, az hagyja abba, aki 1-et küld, de 0-t lát a vonalon. A másik zavartalanul folytatja." },
      { level: "alap", q: "Mi az órajelnyújtás?", a: "A slave LOW szinten tartja az SCL-t, amíg időre van szüksége. A master addig vár." },

      { level: "halado", q: "Miért félduplex az I²C?", a: "Mert egyetlen adatvonala van. Mindkét irányba mehet adat, de egyszerre csak az egyikbe." },
      { level: "halado", q: "Ki az adó írásnál, és ki olvasásnál?", a: "Írásnál a master. Olvasásnál a cím után a slave. Az órajelet mindkét esetben a master adja." },
      { level: "halado", q: "Lehet-e egy memória master?", a: "Nem, mindig slave. Íráskor vevő, olvasáskor adó, de nem kezdeményez, és nem ad órajelet." },
      { level: "halado", q: "Hová kötjük az open-drain kimenet FET-jének három lábát?", a: "Gate: belső jel. Source: föld. Drain: az SDA vagy az SCL vonal." },
      { level: "halado", q: "Mi lesz a vonalon, ha a FET gate-je HIGH, és mi, ha LOW?", a: "Gate HIGH: a FET vezet, a vonal LOW. Gate LOW: a FET zár, és ha más sem húzza le, a felhúzó HIGH-ra viszi." },
      { level: "halado", q: "Mit jelent a huzalozott ÉS?", a: "A közös vonal csak akkor 1, ha minden eszköz elengedi. Egyetlen lehúzó eszköz is LOW szintet ad." },
      { level: "halado", q: "Mikor zavarja meg egy hibás eszköz az egész buszt?", a: "Ha LOW szinten tartja az SDA-t vagy az SCL-t. Ha elengedi a vonalakat, a többi zavartalanul működik." },
      { level: "halado", q: "Mikor válthat az SDA adatbit közben?", a: "Csak amíg az SCL LOW. Amíg az SCL HIGH, az SDA-nak stabilnak kell lennie." },
      { level: "halado", q: "Mi a START és a STOP feltétel?", a: "START: SCL HIGH mellett az SDA HIGH-ról LOW-ra vált. STOP: SCL HIGH mellett az SDA LOW-ról HIGH-ra vált." },
      { level: "halado", q: "Mi a REPEATED START, és mikor kell?", a: "Új START, STOP nélkül: a busz a masternél marad. Például ha előbb regisztercímet ír, majd olvas." },
      { level: "halado", q: "Miből áll a címbájt?", a: "7 címbit, MSB elöl, majd az R/W bit: 0 írás, 1 olvasás. Utána a megcímzett slave nyugtája jön." },
      { level: "halado", q: "Hány cím osztható ki 7 biten?", a: "128 − 16 = 112. A 0000xxx és az 1111xxx címek fenntartottak." },
      { level: "halado", q: "Ki nyugtáz, és mikor?", a: "Mindig a vevő, a bájt utáni 9. órajel alatt. Olvasott adatnál tehát a master." },
      { level: "halado", q: "Mondd el egy regiszter kiolvasásának lépéseit!", a: "START, cím + W, ACK, regisztercím, ACK, REPEATED START, cím + R, ACK, adat (slave), NACK (master), STOP." },

      { level: "intenziv", q: "M1 az 1010000, M2 az 1001000 címet küldi egyszerre. Ki veszít, és hol?", a: "Az M1, a 3. bitnél: 1-et küld, de 0-t lát. Az M2 üzenete sértetlenül megy tovább." },
      { level: "intenziv", q: "Mit tesz az arbitráció vesztese?", a: "Elengedi az SDA-t, abbahagyja az adást, és a STOP után újra próbálkozhat." },
      { level: "intenziv", q: "Miért tudja a slave feltartani a master órajelét?", a: "Mert az SCL is open-drain: hiába engedi el a master, egyetlen lehúzó eszköz LOW szinten tartja." },
      { level: "intenziv", q: "Miért lassú az I²C felfutó éle?", a: "Mert a buszkapacitást csak a felhúzó ellenállás tölti. A lefutó él gyors, mert a FET süti ki." },
      { level: "intenziv", q: "Mi a baj a túl nagy és a túl kicsi felhúzóval?", a: "Túl nagy: lassú felfutás. Túl kicsi: túl nagy áram folyik a kimeneten." },
      { level: "intenziv", q: "Mekkora a legkisebb felhúzó 3,3 V-os tápnál?", a: "Kb. 1 kΩ: (3,3 V − 0,4 V) / 3 mA." },
      { level: "intenziv", q: "Milyen sebesség, távolság és kapacitás jellemzi az I²C-t?", a: "Alapmódok: 100 és 400 kbit/s. Néhányszor tíz cm, kis sebességgel néhány méter. Legfeljebb 400 pF." },
      { level: "intenziv", q: "Hová kötöd a felhúzót 5 V-os és 3,3 V-os eszköznél?", a: "A 3,3 V-ra, ha az az 5 V-os eszköznek is biztos HIGH. Egyébként kétirányú szintillesztő kell." },
      { level: "intenziv", q: "Melyik öt rajz kell a felelethez?", a: "Busz két felhúzóval, open-drain kapcsolás, START/STOP/REPEATED START, a címbájt a nyugtával, arbitráció." }
    ],

    quiz: [
      { level: "alap", q: "Mire való az SCL vezeték?", options: ["Ezen mennek az adatbitek mindkét irányban", "Az ütemet adja: mikor kell bitet olvasni", "Kijelöli, hogy melyik slave válaszoljon", "Tápfeszültséget ad a slave eszközöknek"], answer: 1, explain: "Az SCL az órajel. Az adat az SDA-n megy, a slave-et a címe jelöli ki." },
      { level: "alap", q: "Honnan tudja egy slave, hogy neki szól az üzenet?", options: ["A master előbb LOW szintre húzza a slave saját kiválasztó vezetékét", "Az üzenet a neki kijelölt időben érkezik a buszon", "Az üzenet a saját, külön adatvezetékén érkezik hozzá", "A master az átvitel elején ennek a slave-nek a címét küldi el"], answer: 3, explain: "A START után a cím jön. Mindenki olvassa, de csak az válaszol, akié a cím." },
      { level: "alap", q: "Mitől lesz HIGH szintű az SDA?", options: ["Az éppen adó eszköz a tápra kapcsolja a vonalat", "A master két üzenet között a tápra kapcsolja", "Mindenki elengedi, és az ellenállás felhúzza", "A megszólított slave felhúzza, amikor válaszol"], answer: 2, explain: "HIGH szintre egyik eszköz sem hajtja a vonalat. Ezt a felhúzó ellenállás végzi." },
      { level: "alap", q: "Három eszközből egy lehúzza a vonalat, kettő elengedi. Milyen szint lesz rajta?", options: ["LOW, mert egyetlen lehúzó eszköz is elég hozzá", "HIGH, mert a többség már elengedte a vonalat", "A kettő között, mert az eszközök egymás ellen dolgoznak", "HIGH, mert az ellenállás erősebb egy eszköznél"], answer: 0, explain: "A lehúzó eszköz a földre kapcsolja a vonalat. Ezzel szemben a felhúzó ellenállás a gyengébb." },
      { level: "alap", q: "Mit jelez az ACK egy adatbájt után?", options: ["A master új üzenetet fog kezdeni", "A fogadó megkapta a bájtot", "A küldő még egy bájtot fog adni", "A busz felszabadult a többieknek"], answer: 1, explain: "Az ACK nyugta: a fogadó LOW szintre húzza az SDA-t. A busz felszabadulását a STOP jelzi." },
      { level: "alap", q: "Két master pontosan egyszerre kezd adni. Mi történik?", options: ["Mindkettő leáll, és egy slave jelöli ki az elsőt", "A két üzenet összekeveredik, és mindkettő elvész", "A slave-ek a nagyobb sebességű mastert követik", "Az első eltérő bitnél az egyik abbahagyja az adást"], answer: 3, explain: "Aki 1-et küld, de 0-t lát, abbahagyja. Ez a buszarbitráció, a másik üzenete sértetlen marad." },
      { level: "alap", q: "Miért lassabb a busz, ha hosszabb a vezeték?", options: ["Az elengedett vonal később éri el a HIGH szintet", "A slave-ek hosszabb címet kapnak a mastertől", "A master minden bájt után több nyugtát kér", "A bitek egy része elvész, és újra kell küldeni"], answer: 0, explain: "A hosszabb vezetéknek nagyobb a kapacitása, és ezt a felhúzó ellenállásnak kell feltöltenie." },

      { level: "halado", q: "Mit jelent, hogy az I²C félduplex?", options: ["Csak a master küldhet adatot, a slave csak nyugtázhat", "Minden bájtot két részletben, négy-négy bitben küldenek", "Mindkét irányba mehet adat, de egyszerre csak az egyikbe", "Két eszköz adhat egyszerre, külön-külön adatvonalon"], answer: 2, explain: "Egyetlen adatvonal van, az SDA. Írásnál a master, olvasásnál a slave használja." },
      { level: "halado", q: "A master egy hőmérő-slave adatát olvassa. Melyik igaz az adatbájt alatt?", options: ["A slave az adó, és ő adja az órajelet is", "A slave az adó, az órajelet a master adja", "A master az adó, az órajelet a slave adja", "A master az adó, és ő adja az órajelet is"], answer: 1, explain: "Olvasásnál a cím után a slave küldi az adatbiteket. Az órajel akkor is a masteré." },
      { level: "halado", q: "Az open-drain kimenet FET-jének gate-je HIGH szintű. Mi történik?", options: ["A FET zár, a vonal LOW szintű lesz", "A FET zár, a vonal HIGH szintű lesz", "A FET vezet, a vonal LOW szintű lesz", "A FET vezet, a vonal HIGH szintű lesz"], answer: 2, explain: "A vezető FET a földre kapcsolja a vonalat. HIGH akkor lesz, ha minden FET zár, és a felhúzó dolgozik." },
      { level: "halado", q: "A busz szabad, az SCL HIGH. Az SDA HIGH-ról LOW-ra vált. Mit jelent ez?", options: ["A vevő nyugtáz egy bájtot (ACK)", "Az adó egy 0 értékű bitet küld", "A master elengedi a buszt (STOP)", "A master átvitelt kezd (START)"], answer: 3, explain: "SCL HIGH mellett az SDA lefutása START. Adatbitnél az SDA csak az SCL LOW szintje alatt válthat." },
      { level: "halado", q: "A master az 1010000 című slave-ből olvas. Melyik nyolc bit megy ki a START után?", options: ["10100000", "01010000", "10100001", "11010000"], answer: 2, explain: "Elöl a hét címbit, a végén az R/W bit. Olvasásnál ez 1, tehát 10100001." },
      { level: "halado", q: "Miért ad a master NACK-ot az utolsó olvasott bájt után?", options: ["Így jelzi a slave-nek, hogy nem kér több bájtot", "Így jelzi a slave-nek, hogy hibás bájtot kapott", "Így kér időt, hogy feldolgozza az utolsó bájtot", "Így kéri a slave-et, hogy ő adja ki a STOP-ot"], answer: 0, explain: "Olvasáskor a master a vevő, ő nyugtáz. A NACK után a slave elengedi az SDA-t, a master pedig STOP-ot adhat." },
      { level: "halado", q: "Miért jó a REPEATED START egy regiszter kiolvasásakor?", options: ["A slave-nek így nem kell a második címet nyugtáznia", "A master irányt válthat, és közben nála marad a busz", "A master a második címbájtot így már kihagyhatja", "A slave az adat idejére átveheti az órajelet"], answer: 1, explain: "A regisztercímet írni kell, az adatot olvasni. Az irányváltáshoz új címbájt kell, de STOP nélkül más master nem ékelődhet közbe." },

      { level: "intenziv", q: "Az M1 az 1001010, az M2 az 1001001 címet küldi egyszerre. Melyik veszít, és hol?", options: ["Az M2, a 6. bitnél", "Az M1, a 7. bitnél", "Az M2, a 7. bitnél", "Az M1, a 6. bitnél"], answer: 3, explain: "Az első öt bit azonos. A 6. bitnél az M1 1-et küld, az M2 0-t, ezért az M1 0-t lát, és kiesik." },
      { level: "intenziv", q: "Mi lesz az arbitráció nyertesének üzenetével?", options: ["Elölről indul, mert az első bitjei megsérültek", "Megáll, amíg a vesztes ki nem adja a STOP jelét", "Sértetlen marad, mert végig az ő bitjei voltak ott", "A vesztes bitjeivel együtt jut el a slave-ekhez"], answer: 2, explain: "A döntő bitig a két master azonos biteket adott, utána csak a nyertes ad. Neki nem kell újrakezdenie." },
      { level: "intenziv", q: "Hogyan kér időt egy slave a mastertől?", options: ["LOW szinten tartja az SCL-t, amíg el nem készül", "LOW szinten tartja az SDA-t a STOP utánig", "HIGH szintre hajtja az SCL-t, amíg el nem készül", "REPEATED START-ot ad, és újrakezdi a bájtot"], answer: 0, explain: "Ez az órajelnyújtás. A master elengedi az SCL-t, de LOW-t lát, ezért vár. START-ot csak master adhat." },
      { level: "intenziv", q: "Mi a baj, ha túl nagy a felhúzó ellenállás?", options: ["LOW szinten túl nagy áram folyik a kimeneten", "Az SDA lassan fut fel, a HIGH elkéshet", "A FET nem tudja LOW szintre húzni a vonalat", "Két eszköz egyszerre húzhatja le a vonalat"], answer: 1, explain: "Nagy ellenálláson át lassan töltődik a buszkapacitás. A nagy áram a túl kicsi ellenállás gondja." },
      { level: "intenziv", q: "A táp 3,3 V, a kimenet 3 mA-t bír, és közben a LOW szint 0,4 V. Mekkora a legkisebb felhúzó?", options: ["Kb. 1 kΩ", "Kb. 100 Ω", "Kb. 4,7 kΩ", "Kb. 10 kΩ"], answer: 0, explain: "(3,3 V − 0,4 V) / 3 mA ≈ 0,97 kΩ. A 4,7 kΩ szokásos érték, de nem az alsó határ." },
      { level: "intenziv", q: "Egy 5 V-os slave 3,5 V-tól olvas biztosan HIGH-t. A master 3,3 V-os, a lábai az 5 V-ot nem viselik el. Mi a jó megoldás az SDA-ra?", options: ["Felhúzó az 5 V-ra, mert ez mindkettőnek elég magas", "Felhúzó a 3,3 V-ra, mert ez mindkettőnek elég magas", "Feszültségosztó, mert mindkét irányban jól illeszt", "Kétirányú szintillesztő, mert a 3,3 V itt nem elég"], answer: 3, explain: "A 3,3 V a 3,5 V-os határ alatt van. Az 5 V a 3,3 V-os masternek túl sok, az osztó pedig csak egy irányban működik." }
    ],

    sources: ["docs/forras/NKXBP1HBNF.md: C (I²C), G3 P22–P28, G4 P31, G6, H5–H12, H45"]
  };
  window.STUDY_TOPICS["08"].sections.forEach(function (s) { s.html = glue(s.html); });
})();

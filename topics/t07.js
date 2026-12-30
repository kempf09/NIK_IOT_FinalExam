/* Topic 07 – SPI. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBP1HBNF.md only (B, G1 P1–P3, G2 P16–P21, G6), corrected by H1–H3, H46, H47.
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
  function bin(v) { return ("0000000" + v.toString(2)).slice(-8); }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t07w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t07w *{box-sizing:border-box}" +
    ".t07w .t07-g{display:grid;gap:8px;margin:8px 0}" +
    ".t07w .t07-g2{grid-template-columns:1fr 1fr}" +
    ".t07w .t07-g3{grid-template-columns:repeat(3,1fr)}" +
    ".t07w .t07-g4{grid-template-columns:repeat(4,1fr)}" +
    ".t07w .t07-g5{grid-template-columns:repeat(5,1fr);gap:6px}" +
    ".t07w button{min-height:44px;min-width:44px;padding:6px 4px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t07w .t07-g5 button{font-size:13px;padding:6px 0}" +
    ".t07w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t07w button:disabled{opacity:.45;cursor:default}" +
    ".t07w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t07w [data-w]{cursor:pointer}" +
    ".t07w .t07-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t07w .t07-box p{margin:0 0 4px}" +
    ".t07w .t07-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t07w .t07-ok{color:var(--good);font-weight:700}" +
    ".t07w .t07-no{color:var(--bad);font-weight:700}" +
    ".t07w .t07-mono{font-family:monospace;font-size:15px;white-space:nowrap}" +
    ".t07w label{display:block;font-weight:600;font-size:14px}" +
    ".t07w input{display:block;width:100%;min-height:44px;font-family:monospace;font-size:17px;padding:6px 8px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);margin:4px 0 0}" +
    ".t07w input[aria-invalid=true]{border:2px solid var(--bad)}";

  function root(el) {
    el.textContent = "";
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t07w" });
    el.appendChild(r);
    return r;
  }

  // Step player shared by every figure with time in it. The state is one integer k = 0..o.max();
  // o.draw(k, f) draws the picture (f < 1: on the way from k-1 to k), o.text(k) returns the html of the status box.
  function player(ctx, r, o) {
    var still = !!ctx.reducedMotion, k = still ? o.max() : 0, playing = false, timer = 0, raf = 0;
    var pic = h("div"), box = h("div", { class: "t07-box", "aria-live": "polite" });
    var bPlay = btn("Lejátszás", function () { touch(ctx); if (playing) pause(); else play(); });
    var bBack = btn("Vissza", function () { touch(ctx); pause(); go(k - 1); });
    var bNext = btn("Tovább", function () { touch(ctx); pause(); go(k + 1, true); });
    var bReset = btn("Elölről", function () { touch(ctx); pause(); go(0); });
    r.appendChild(pic);
    r.appendChild(h("div", { class: "t07-g t07-g2" }, [bPlay, bNext, bBack, bReset]));
    if (o.stops) {
      var bJump = btn(o.jumpLabel, function () {
        touch(ctx); pause();
        var t = o.stops.filter(function (x) { return x > k; })[0];
        if (t !== undefined) go(t);
      });
      r.appendChild(h("div", { class: "t07-g" }, [bJump]));
    }
    r.appendChild(box);
    function endTween() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function go(to, anim) {
      endTween();
      k = Math.max(0, Math.min(o.max(), to));
      box.innerHTML = o.text(k);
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
      redraw: function () { go(k); },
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
  // Point at fraction f (0..1) of a polyline.
  function along(pts, f) {
    var d = [], sum = 0, i;
    for (i = 1; i < pts.length; i++) { d.push(Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1])); sum += d[i - 1]; }
    var s = f * sum;
    for (i = 0; i < d.length; i++) {
      if (s <= d[i] || i === d.length - 1) {
        var g = d[i] ? Math.min(1, s / d[i]) : 1;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * g, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * g];
      }
      s -= d[i];
    }
  }
  // One bit: filled = sent by the master, outlined = came from a slave. Shape and colour both tell the origin.
  function BIT(x, y, w, hh, v, col, filled) {
    return R((x - w / 2 + 0.8).toFixed(1), (y - hh / 2 + 0.8).toFixed(1), w - 1.6, hh - 1.6, col, filled ? col : "var(--surface)", 2, 1.5) +
      T(x.toFixed(1), (y + 4.6).toFixed(1), v, B + (filled ? "fill:var(--surface);" : "fill:" + col + ";"));
  }
  var SIG = { SCK: "var(--sig4)", MOSI: "var(--sig1)", MISO: "var(--sig2)", SS: "var(--sig3)", GND: "var(--muted)" };

  // ---------------------------------------------------------------- figure: clock and data (alap)
  function figClock() {
    var bits = [0, 1, 1, 0, 1], x0 = 72, w = 50, s = "", ck = x0 + ",62", dt = "";
    bits.forEach(function (b, i) {
      var x = x0 + i * w;
      ck += " " + (x + 15) + ",62 " + (x + 15) + ",36 " + (x + 35) + ",36 " + (x + 35) + ",62";
      dt += (i ? " " + (x - 15) : x) + "," + (b ? 96 : 122) + " " + (i < 4 ? x + 35 : x + w) + "," + (b ? 96 : 122);
      s += L((x + 15) + ",66 " + (x + 15) + ",128", "var(--good)", 1.5, "stroke-dasharray:3 3;") + DOT(x + 15, b ? 96 : 122, "var(--good)") + T(x + 15, 146, b, B);
    });
    ck += " " + (x0 + 250) + ",62";
    return svg(172, "Órajel és adat: minden felfutó élnél egy bitet olvasunk", T(x0 + 125, 20, "minden órajelnél egy bit", MUT) + T(4, 54, "órajel", B, "start") + T(4, 114, "adat", B, "start") + L(ck, SIG.SCK, 2.5) + L(dt, SIG.MOSI, 2.5) + s + T(4, 146, "olvasott", B, "start") + T(x0 + 125, 166, "→ idő", MUT));
  }

  // ---------------------------------------------------------------- figure: one master, one slave
  var WIRES = [["SCK", 46, "r"], ["MOSI", 84, "r"], ["MISO", 122, "l"], ["SS", 160, "r"], ["GND", 194, ""]];
  function drawPair(st) { // st: {sel: wire name or null, low: SS is LOW, live: interactive}
    st = st || {};
    var s = R(6, 10, 88, 200) + R(246, 10, 88, 200, st.live && st.low ? "var(--good)" : null, null, 8, st.live && st.low ? 4 : 2) + T(50, 28, "Master", B) + T(290, 28, "Slave", B);
    WIRES.forEach(function (w) {
      var on = st.sel === w[0], free = st.live && w[0] === "MISO" && !st.low, y = w[1], col = !st.live || on ? SIG[w[0]] : "var(--muted)";
      s += '<g data-w="' + w[0] + '"><rect x="94" y="' + (y - 24) + '" width="152" height="34" style="fill:transparent"/>';
      s += L((w[2] === "l" ? 103 : 94) + "," + y + " " + (w[2] === "r" ? 237 : 246) + "," + y, col, on ? 4 : 2.5, free ? "stroke-dasharray:4 5;" : "");
      if (w[2] === "r") s += HEAD(246, y, "r", col);
      if (w[2] === "l") s += HEAD(94, y, "l", col);
      var lab = w[0] + (st.live && w[0] === "SS" ? " = " + (st.low ? "LOW" : "HIGH") : "") + (free ? ": elengedve" : "");
      s += T(170, y - 6, lab, B + "fill:" + col + ";") + "</g>";
      s += T(88, y + 5, w[0], "", "end") + T(252, y + 5, w[0], "", "start");
    });
    return svg(220, "Egy master és egy slave összekötése: SCK, MOSI és SS a mastertől a slave felé, MISO a slave-től a master felé, közös GND", s);
  }

  function wiresWidget(el, ctx) {
    var r = root(el), sel = "SCK", low = false;
    var INFO = {
      SCK: ["Órajel: megadja az ütemet.", "a master", "master → slave"],
      MOSI: ["A master ezen küldi a bitjeit.", "a master", "master → slave"],
      MISO: ["A slave ezen küldi a bitjeit.", "", "slave → master"],
      SS: ["Kiválasztás: LOW szinttel jelöli ki a slave-et.", "a master", "master → slave"],
      GND: ["Föld: közös viszonyítási pont. A jelek feszültségét ehhez mérjük.", "senki; ez nem jelvezeték", "nincs iránya"]
    };
    var pic = h("div", { onclick: function (e) {
      var g = e.target.closest ? e.target.closest("[data-w]") : null;
      if (g) { touch(ctx); sel = g.getAttribute("data-w"); draw(); }
    } });
    r.appendChild(pic);
    var row = h("div", { class: "t07-g t07-g5", role: "group", "aria-label": "Vezetékek" });
    var bs = WIRES.map(function (w) { var b = btn(w[0], function () { touch(ctx); sel = w[0]; draw(); }); row.appendChild(b); return b; });
    r.appendChild(row);
    var bSS = btn("", function () { touch(ctx); low = !low; sel = "SS"; draw(); });
    r.appendChild(h("div", { class: "t07-g" }, [bSS]));
    var box = h("div", { class: "t07-box", "aria-live": "polite" });
    r.appendChild(box);
    function draw() {
      pic.innerHTML = drawPair({ live: true, sel: sel, low: low });
      bs.forEach(function (b, i) { press(b, WIRES[i][0] === sel); });
      bSS.textContent = low ? "Engedd el a slave-et (SS = HIGH)" : "Válaszd ki a slave-et (SS = LOW)";
      var i = INFO[sel];
      box.innerHTML = "<p><strong>" + sel + ":</strong> " + i[0] + "</p><p>Irány: " + i[2] + "</p><p>Ki hajtja? " +
        (sel === "MISO" ? (low ? "a kiválasztott slave" : "most senki, mert a slave nincs kiválasztva") : i[1]) + ".</p>" +
        (low ? '<p class="t07-ok">A slave ki van választva: figyeli az SCK-t és a MOSI-t, és hajtja a MISO-t.</p>'
          : "<p><strong>A slave nincs kiválasztva:</strong> nem vesz részt az átvitelben, és a MISO-t elengedi.</p>");
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- figure: byte swap (alap)
  function figSwap() {
    function side(x, y, name, bits, col, filled) {
      var s = R(x, y, 140, 58) + T(x + 70, y + 18, name, B);
      bits.split("").forEach(function (b, i) { s += BIT(x + 17.5 + i * 15, y + 38, 15, 24, b, col, filled); });
      return s;
    }
    var M = "01010101", S = "11100011";
    return svg(214, "Nyolc órajel előtt és után: a két bájt helyet cserél", T(170, 16, "előtte", MUT) + side(6, 24, "Master", M, SIG.MOSI, true) + side(194, 24, "Slave", S, SIG.MISO, false) +
      L("120,92 212,136", SIG.MOSI, 2.5) + HEADA(220, 140, 212 - 120, 136 - 92, SIG.MOSI) + L("220,92 128,136", SIG.MISO, 2.5) + HEADA(120, 140, -92, 44, SIG.MISO) +
      T(110, 116, "MOSI", B + "fill:var(--sig1);", "end") + T(230, 116, "MISO", B + "fill:var(--sig2);", "start") +
      side(6, 150, "Master", S, SIG.MISO, false) + side(194, 150, "Slave", M, SIG.MOSI, true) + T(170, 172, "8", MUT) + T(170, 187, "órajel", MUT) + T(170, 202, "után", MUT));
  }
  function HEADA(x, y, dx, dy, col) { // arrowhead along any direction
    var a = Math.atan2(dy, dx);
    function p(d) { return (x - 11 * Math.cos(a + d)).toFixed(1) + "," + (y - 11 * Math.sin(a + d)).toFixed(1); }
    return '<polygon points="' + x + "," + y + " " + p(0.45) + " " + p(-0.45) + '" style="fill:' + col + '"/>';
  }

  // ---------------------------------------------------------------- figure: ring of two shift registers
  // Flow position p: 0..7 master bit 0..7 (7 = MSB, left cell), 8..15 slave bit 0..7.
  var RY = 77, RC = 15;
  function ringX(p) { return p < 8 ? 20 + (7 - p) * RC + RC / 2 : 200 + (15 - p) * RC + RC / 2; }
  function ringPath(p) {
    var a = [ringX(p), RY], q = (p + 1) % 16, b = [ringX(q), RY];
    return p === 7 ? [a, [6, RY], [6, 24], [334, 24], [334, RY], b] : [a, b];
  }
  function ringBits(m, s, k) { // register contents after k clocks
    var all = [];
    for (var p = 0; p < 16; p++) all.push({ p: (p + k) % 16, from: p, v: (p < 8 ? m >> p : s >> (p - 8)) & 1, master: p < 8 });
    return all;
  }
  function ringVal(m, s, k) {
    var o = [0, 0];
    ringBits(m, s, k).forEach(function (b) { o[b.p < 8 ? 0 : 1] |= b.v << (b.p % 8); });
    return o;
  }
  function drawRing(m, s, k, f) {
    var o = R(14, 36, 132, 136) + R(194, 36, 132, 136) + T(80, 54, "Master", B) + T(260, 54, "Slave", B);
    o += L("20," + RY + " 6," + RY + " 6,24 334,24 334," + RY + " 328," + RY, SIG.MOSI, 2.5) + HEAD(320, RY, "l", SIG.MOSI);
    o += L("200," + RY + " 149," + RY, SIG.MISO, 2.5) + HEAD(140, RY, "l", SIG.MISO);
    o += T(170, 18, "MOSI", B + "fill:var(--sig1);") + T(170, 68, "MISO", B + "fill:var(--sig2);");
    o += R(20, 65, 120, 24, "var(--text)", "var(--bg)", 0) + R(200, 65, 120, 24, "var(--text)", "var(--bg)", 0);
    o += T(20, 104, "MSB", MUT, "start") + T(140, 104, "LSB", MUT, "end") + T(200, 104, "MSB", MUT, "start") + T(320, 104, "LSB", MUT, "end");
    o += R(24, 118, 112, 24, SIG.SCK, null, 5) + T(80, 135, "órajel-generátor");
    o += L("80,118 80,98", SIG.SCK, 2.5) + HEAD(80, 90, "u", SIG.SCK) + L("136,130 252,130 252,98", SIG.SCK, 2.5) + HEAD(252, 90, "u", SIG.SCK) + T(170, 125, "SCK", B + "fill:var(--sig4);");
    o += T(80, 163, "kiválasztás") + L("146,158 278,158 278,98", SIG.SS, 2.5) + HEAD(278, 90, "u", SIG.SS) + T(170, 153, "SS", B + "fill:var(--sig3);") + T(238, 153, "engedélyez", MUT);
    var bits = "", moving = "";
    ringBits(m, s, k).forEach(function (b) {
      var xy = [ringX(b.p), RY];
      if (f < 1 && k > 0) xy = along(ringPath((b.p + 15) % 16), f);
      var g = BIT(xy[0], xy[1], RC, 24, b.v, b.master ? SIG.MOSI : SIG.MISO, b.master);
      if (f < 1 && b.p % 8 === 0) moving += g; else bits += g;
    });
    return svg(178, "A master és a slave 8 bites léptetőregisztere körbe kötve. A master MSB-je a MOSI-n a slave LSB helyére, a slave MSB-je a MISO-n a master LSB helyére lép", o + bits + moving);
  }

  function ringWidget(el, ctx) {
    var r = root(el), M = 85, S = 227, pl = null; // 01010101 and 11100011
    var err = h("p", { class: "t07-no", role: "status" });
    function field(label, val, set) {
      var i = h("input", { type: "text", inputmode: "numeric", maxlength: 8, value: val, autocomplete: "off", spellcheck: "false" });
      i.addEventListener("input", function () {
        var ok = /^[01]{8}$/.test(i.value);
        i.setAttribute("aria-invalid", ok ? "false" : "true");
        if (ok) { touch(ctx); set(parseInt(i.value, 2)); pl.restart(); }
        check();
      });
      return { el: h("label", {}, [label, i]), i: i };
    }
    var fm = field("Master bájtja", bin(M), function (v) { M = v; }), fs = field("Slave bájtja", bin(S), function (v) { S = v; });
    function check() {
      var bad = [fm, fs].some(function (x) { return x.i.getAttribute("aria-invalid") === "true"; });
      err.textContent = bad ? "Pontosan nyolc jegy kell, mindegyik 0 vagy 1. Az ábra addig az utolsó jó bájtot mutatja." : "";
    }
    function put(m, s) {
      touch(ctx); M = m; S = s; fm.i.value = bin(m); fs.i.value = bin(s);
      fm.i.setAttribute("aria-invalid", "false"); fs.i.setAttribute("aria-invalid", "false");
      check(); pl.restart();
    }
    r.appendChild(h("div", { class: "t07-g t07-g2" }, [fm.el, fs.el,
      btn("Alappélda", function () { put(85, 227); }),
      btn("Véletlen bájtok", function () { put(Math.floor(Math.random() * 256), Math.floor(Math.random() * 256)); })]));
    r.appendChild(err);
    pl = player(ctx, r, {
      max: function () { return 8; }, ms: 900, every: 1700,
      draw: function (k, f) { return drawRing(M, S, k, f); },
      text: function (k) {
        var v = ringVal(M, S, k), p = k ? ringVal(M, S, k - 1) : null, s;
        if (k === 0) s = "<strong>Indulás:</strong> mindkét regiszterben a saját bájt van. A teli négyzetek a master bitjei, a keretesek a slave bitjei.";
        else s = "<strong>" + k + ". órajel:</strong> a master bal szélső bitje (" + (p[0] >> 7) + ") a MOSI-n a slave jobb szélére lépett, a slave bal szélső bitje (" + (p[1] >> 7) + ") a MISO-n a master jobb szélére.";
        return "<p>" + s + '</p><p>Master: <span class="t07-mono">' + bin(v[0]) + '</span></p><p>Slave: <span class="t07-mono">' + bin(v[1]) + "</span></p>" +
          (k === 8 ? '<p class="t07-ok">Kész: a két bájt helyet cserélt.</p>' : "");
      }
    });
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: timing diagram of one byte exchange
  // Time units: SS falls at 1, clock edges at 2..17, SS rises at 18, end 19. State k = position of the cursor.
  var TM = "01010101", TS = "11100011", clipN = 0;
  function edge(mode, n) { // n = 1..16
    var cpol = mode >> 1, cpha = mode & 1, odd = n % 2 === 1;
    return { rising: odd === (cpol === 0), sample: odd === (cpha === 0) };
  }
  function drawTiming(mode, k) {
    var X = function (t) { return 48 + t * 15.3; };
    var cpol = mode >> 1, cpha = mode & 1, Y = { SS: 14, SCK: 58, MOSI: 104, MISO: 150 }, H = 24, s = "", g = "", n, i;
    s += L(X(0) + "," + Y.SS + " " + X(1) + "," + Y.SS + " " + X(1) + "," + (Y.SS + H) + " " + X(18) + "," + (Y.SS + H) + " " + X(18) + "," + Y.SS + " " + X(19) + "," + Y.SS, SIG.SS, 2.5);
    var hi = Y.SCK, lo = Y.SCK + H, idle = cpol ? hi : lo, act = cpol ? lo : hi, pts = X(0) + "," + idle;
    for (n = 1; n <= 16; n++) pts += " " + X(n + 1) + "," + (n % 2 ? idle : act) + " " + X(n + 1) + "," + (n % 2 ? act : idle);
    s += L(pts + " " + X(19) + "," + idle, SIG.SCK, 2.5);
    [["MOSI", TM], ["MISO", TS]].forEach(function (d) {
      var y = Y[d[0]], bits = d[1], p = "", a, b;
      function grey(x1, x2) { return '<rect x="' + X(x1) + '" y="' + y + '" width="' + (X(x2) - X(x1)) + '" height="' + H + '" style="fill:var(--muted);opacity:.28"/>'; }
      function off(x1, x2) { return d[0] === "MOSI" ? grey(x1, x2) : L(X(x1) + "," + (y + H / 2) + " " + X(x2) + "," + (y + H / 2), "var(--muted)", 2, "stroke-dasharray:3 3;"); }
      s += off(0, 1) + off(18, 19) + (cpha ? grey(1, 2) : grey(17, 18));
      for (i = 0; i < 8; i++) {
        a = cpha ? 2 + 2 * i : (i ? 2 * i + 1 : 1); b = cpha ? 4 + 2 * i : 2 * i + 3;
        p += (i ? " " : "") + X(a) + "," + (bits[i] === "1" ? y : y + H) + " " + X(b) + "," + (bits[i] === "1" ? y : y + H);
        s += T(((X(a) + X(b)) / 2).toFixed(1), y + 17, bits[i], B);
      }
      s += L(p, SIG[d[0]], 2.5);
    });
    for (n = 1; n <= 16; n++) {
      var e = edge(mode, n), x = X(n + 1);
      if (e.sample) g += L(x + "," + (Y.SCK + H + 3) + " " + x + "," + (Y.MISO + H + 4), "var(--good)", 1.2, "stroke-dasharray:2 3;") + '<circle cx="' + x + '" cy="' + (Y.SCK + H / 2) + '" r="4.5" style="fill:var(--good)"/>';
      else g += '<rect x="' + (x - 4) + '" y="' + (Y.SCK + H / 2 - 4) + '" width="8" height="8" style="fill:var(--surface);stroke:var(--warn);stroke-width:2" transform="rotate(45 ' + x + " " + (Y.SCK + H / 2) + ')"/>';
    }
    s += g;
    var id = "t07clip" + (++clipN), cut = k ? X(k) + 7 : X(0) + 9;
    var out = '<defs><clipPath id="' + id + '"><rect x="0" y="0" width="' + cut + '" height="200"/></clipPath></defs>';
    out += k < 18 ? '<g style="opacity:.35">' + s.replace(/<text[\s\S]*?<\/text>/g, "") + '</g><g clip-path="url(#' + id + ')">' + s + "</g>" : s;
    ["SS", "SCK", "MOSI", "MISO"].forEach(function (q) { out += T(2, Y[q] + 17, q, B + "fill:" + SIG[q] + ";", "start"); });
    if (k) out += L(X(k) + ",4 " + X(k) + ",182", "var(--accent)", 3, "opacity:.75;");
    return svg(188, "Idődiagram: SS, SCK, MOSI és MISO egy bájt cseréje közben, " + mode + ". mód", out);
  }
  function timingText(mode, k) {
    var cpol = mode >> 1, cpha = mode & 1, s, n = k - 1, got = 0, i;
    for (i = 1; i <= Math.min(n, 16); i++) if (edge(mode, i).sample) got++;
    if (k === 0) s = "<strong>Nyugalom:</strong> SS HIGH, az SCK " + (cpol ? "HIGH" : "LOW") + " szinten áll.";
    else if (k === 1) s = "<strong>SS → LOW:</strong> a slave ki van választva. " + (cpha ? "Az első bitjét mindkét fél majd az első órajelélre teszi ki." : "Mindkét fél már most kiteszi az 1. bitjét: a master " + TM[0] + ", a slave " + TS[0] + ".");
    else if (k === 18) s = "<strong>SS → HIGH:</strong> az átvitel vége, a slave elengedi a MISO-t.";
    else {
      var e = edge(mode, n);
      s = "<strong>" + n + ". él (" + (e.rising ? "felfutó" : "lefutó") + "):</strong> ";
      if (e.sample) s += "mintavétel. A slave a MOSI-ról " + az(got) + ". bitet olvassa: " + TM[got - 1] + ". A master a MISO-ról " + az(got) + ". bitet: " + TS[got - 1] + ".";
      else {
        i = cpha ? (n + 1) / 2 : n / 2 + 1;
        s += i <= 8 ? "adatváltás. Mindkét fél kiteszi " + az(i) + ". bitjét: a master " + TM[i - 1] + ", a slave " + TS[i - 1] + "." : "az SCK visszatért a nyugalmi szintjére. Nincs több bit.";
      }
    }
    var pad = function (b) { return b.slice(0, got) + "········".slice(got); };
    return "<p>" + s + '</p><p>A slave eddig ezt olvasta: <span class="t07-mono">' + pad(TM) + '</span></p><p>A master eddig ezt olvasta: <span class="t07-mono">' + pad(TS) + "</span></p>";
  }
  function timing(withModes) {
    return function (el, ctx) {
      var r = root(el), mode = 0, pl = null, bs = [], head = h("p");
      if (withModes) {
        var row = h("div", { class: "t07-g t07-g4", role: "group", "aria-label": "Mód" });
        [0, 1, 2, 3].forEach(function (m) { var b = btn(m + ". mód", function () { touch(ctx); mode = m; upd(); pl.restart(); }); bs.push(b); row.appendChild(b); });
        r.appendChild(row); r.appendChild(head);
      }
      function upd() {
        bs.forEach(function (b, i) { press(b, i === mode); });
        head.innerHTML = "<strong>CPOL = " + (mode >> 1) + ", CPHA = " + (mode & 1) + ".</strong> Mintavétel az órajel " + (mode & 1 ? "második" : "első") + ", itt " + (edge(mode, mode & 1 ? 2 : 1).rising ? "felfutó" : "lefutó") + " élén.";
      }
      upd();
      pl = player(ctx, r, { max: function () { return 18; }, ms: 0, every: 1300, draw: function (k) { return drawTiming(mode, k); }, text: function (k) { return timingText(mode, k); } });
      r.appendChild(h("p", { class: "t07-note", html: '<span class="t07-ok">● zöld pont:</span> mintavétel. <span style="color:var(--warn);font-weight:700">◇ üres rombusz:</span> adatváltás. Szürke sáv: a szint közömbös. Szaggatott vonal: senki sem hajtja a MISO-t. Mindkét bájt példa.' }));
      return function () { pl.stop(); };
    };
  }

  // ---------------------------------------------------------------- figure: several slaves, two wirings
  // Both drawings share one frame: master on the left, three slaves on the right, pins at y0 + 0, 18, 36, 54.
  var SY = [28, 132, 236];
  function frame(pins, extra, dy) {
    var s = R(6, 8, 80, 298) + T(46, 160, "Master", B);
    SY.forEach(function (y, i) {
      s += R(240, y - 20, 94, 84, extra && extra.col[i], null, 8, extra && extra.col[i] ? 3.5 : 2);
      s += T(330, y + 5 + (dy || 0), (i + 1) + ". slave", B, "end");
      pins.forEach(function (p, j) { s += T(246, y + 18 * j + 5, p, "", "start"); });
      if (extra) s += T(330, y + 59, extra.lab[i], MUT, "end");
    });
    return s;
  }
  function drawDirect(low) { // low: array of three booleans, or null for the plain drawing
    var live = !!low, cnt = live ? low.filter(Boolean).length : 0, bad = cnt > 1, s = "";
    var cm = bad ? "var(--bad)" : SIG.MISO;
    s += frame(["SCK", "MOSI", "MISO", "SS"], live ? { col: low.map(function (x) { return x ? (bad ? "var(--bad)" : "var(--good)") : null; }), lab: low.map(function (x) { return x ? "aktív" : "inaktív"; }) } : null);
    ["SCK", "MOSI"].forEach(function (n, j) {
      var x = [214, 196][j], c = SIG[n];
      s += L("86," + (28 + 18 * j) + " 232," + (28 + 18 * j), c) + HEAD(240, 28 + 18 * j, "r", c) + L(x + "," + (28 + 18 * j) + " " + x + "," + (236 + 18 * j), c) + DOT(x, 28 + 18 * j, c) + DOT(x, 132 + 18 * j, c);
      [132, 236].forEach(function (y) { s += L(x + "," + (y + 18 * j) + " 232," + (y + 18 * j), c) + HEAD(240, y + 18 * j, "r", c); });
      s += T(80, 33 + 18 * j, n, B + "fill:" + c + ";", "end");
    });
    // MISO: from every slave to the master
    s += L("178,64 178,272", live && !cnt ? "var(--muted)" : cm, 2, live && !cnt ? "stroke-dasharray:4 4;" : "") + L("178,64 94,64", live && !cnt ? "var(--muted)" : cm, 2, live && !cnt ? "stroke-dasharray:4 4;" : "") + HEAD(86, 64, "l", live && !cnt ? "var(--muted)" : cm) + T(80, 69, "MISO", B + "fill:" + cm + ";", "end");
    SY.forEach(function (y, i) {
      var on = !live || low[i], c = on ? cm : "var(--muted)";
      s += L("240," + (y + 36) + " 178," + (y + 36), c, live && on ? 3.5 : 2, on ? "" : "stroke-dasharray:4 4;");
      if (i < 2) s += DOT(178, y + 36, live && !cnt ? "var(--muted)" : cm);
      if (live && on) s += HEAD(222, y + 36, "l", c);
      s += L("86," + (y + 54) + " 232," + (y + 54), SIG.SS, live && low[i] ? 3.5 : 2) + HEAD(240, y + 54, "r", SIG.SS) + T(80, y + 59, "SS" + (i + 1), B + "fill:var(--sig3);", "end");
      if (live) s += T(92, y + 72, low[i] ? "LOW" : "HIGH", B + "fill:var(--sig3);", "start");
    });
    return svg(314, "Közvetlen eszközkiválasztás: közös SCK, MOSI és MISO, minden slave-hez külön SS vonal", s);
  }
  function drawChain() {
    var s = frame(["MOSI", "SCK", "SS", "MISO"], null, 18), c = SIG;
    s += L("86,28 232,28", c.MOSI) + HEAD(240, 28, "r", c.MOSI) + T(80, 33, "MOSI", B + "fill:var(--sig1);", "end");
    ["SCK", "SS"].forEach(function (n, j) {
      var x = [190, 168][j], y0 = 46 + 18 * j;
      s += L("86," + y0 + " 232," + y0, c[n]) + HEAD(240, y0, "r", c[n]) + L(x + "," + y0 + " " + x + "," + (y0 + 208), c[n]) + DOT(x, y0, c[n]) + DOT(x, y0 + 104, c[n]);
      [104, 208].forEach(function (d) { s += L(x + "," + (y0 + d) + " 232," + (y0 + d), c[n]) + HEAD(240, y0 + d, "r", c[n]); });
      s += T(80, y0 + 5, n, B + "fill:" + c[n] + ";", "end");
    });
    [82, 186].forEach(function (y) { s += L("240," + y + " 216," + y + " 216," + (y + 50) + " 232," + (y + 50), "var(--text)", 3) + HEAD(240, y + 50, "r"); });
    s += L("240,290 94,290", c.MISO) + HEAD(86, 290, "l", c.MISO) + T(80, 295, "MISO", B + "fill:var(--sig2);", "end");
    return svg(314, "Daisy-chain: a master MOSI-ja az 1. slave MOSI-jára megy, minden slave MISO-ja a következő slave MOSI-jára, a 3. slave MISO-ja a masterre; az SCK és az SS közös", s);
  }
  var DOTS = "Pötty: összekötött vezetékek. Ahol nincs pötty, a vonalak csak keresztezik egymást.";

  function directWidget(el, ctx) {
    var r = root(el), low = [true, false, false], pic = h("div");
    r.appendChild(pic);
    var row = h("div", { class: "t07-g t07-g3", role: "group", "aria-label": "SS vonalak" });
    var bs = [0, 1, 2].map(function (i) { var b = btn("", function () { touch(ctx); low[i] = !low[i]; draw(); }); row.appendChild(b); return b; });
    r.appendChild(row);
    var box = h("div", { class: "t07-box", "aria-live": "polite" });
    r.appendChild(box);
    r.appendChild(h("p", { class: "t07-note", text: "Koppints egy SS gombra: LOW és HIGH között vált. " + DOTS }));
    function draw() {
      pic.innerHTML = drawDirect(low);
      var on = [];
      low.forEach(function (x, i) { if (x) on.push(i + 1); bs[i].textContent = "SS" + (i + 1) + " = " + (x ? "LOW" : "HIGH"); press(bs[i], x); });
      box.innerHTML = !on.length ? "<p><strong>Minden SS HIGH:</strong> egyik slave sincs kiválasztva, a MISO-t senki sem hajtja. Most nincs átvitel.</p>"
        : on.length === 1 ? '<p><span class="t07-ok">Rendben:</span> ' + az(on[0]) + ". slave van kiválasztva. Ő veszi a MOSI bitjeit, és egyedül ő hajtja a MISO-t. A többi leválik róla.</p>"
        : '<p><span class="t07-no">Ütközés a MISO-n:</span> ' + (on.length === 2 ? "két" : "három") + " slave (" + on.join("., ") + ".) hajtja egyszerre. Ha egyikük 0-t, másikuk 1-et ad, a kimenetek egymás ellen dolgoznak, és a master hibás bitet olvashat.</p>";
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- figure: daisy-chain with 24 clocks
  // Flow position p: 0..23 master's queue (23 = next bit out, left end), 24..31 slave 1 (24 = right end), 32..39 slave 2,
  // 40..47 slave 3, 48..71 bits received by the master (71 = left end, first arrived).
  var SENT = [["A", 170, "var(--sig1)"], ["B", 204, "var(--sig3)"], ["C", 240, "var(--sig4)"]], OLD = [1, 2, 3], CY = [102, 172, 242];
  var CW = [
    [[18, 34], [8, 34], [8, 64], [332, 64], [332, 102], [274, 102]],
    [[66, 102], [8, 102], [8, 134], [332, 134], [332, 172], [274, 172]],
    [[66, 172], [8, 172], [8, 204], [332, 204], [332, 242], [274, 242]],
    [[66, 242], [8, 242], [8, 274], [336, 274], [336, 314], [330, 314]]
  ];
  function chainSlot(p) {
    if (p < 24) return [18 + (23 - p) * 13 + 6.5, 34];
    if (p < 48) return [66 + (7 - (p - 24) % 8) * 26 + 13, CY[Math.floor((p - 24) / 8)]];
    return [18 + (71 - p) * 13 + 6.5, 314];
  }
  function chainBits() { // starting positions; after n clocks every bit is at p + n
    var a = [], b, i;
    for (b = 0; b < 3; b++) for (i = 0; i < 8; i++) {
      a.push({ p: 23 - b * 8 - i, v: SENT[b][1] >> (7 - i) & 1, src: b });
      a.push({ p: 24 + b * 8 + i, v: OLD[b] >> i & 1, src: 3 + b });
    }
    return a;
  }
  function chainRead(base, n) { // byte whose LSB is at flow position base after n clocks
    var v = 0;
    chainBits().forEach(function (b) { var q = b.p + n - base; if (q >= 0 && q < 8) v |= b.v << q; });
    return v;
  }
  function byteName(v) {
    var i = OLD.indexOf(v);
    if (i >= 0) return "a régi " + OLD[i];
    return SENT.filter(function (x) { return x[1] === v; })[0][0];
  }
  function chainClocks(k) { return Math.max(0, Math.min(24, k - 1)); }
  function drawChainRun(k, f) {
    var n = chainClocks(k), move = f < 1 && k >= 2 && k <= 25, s = "", bits = "", low = k >= 1 && k <= 25, i;
    s += T(18, 17, "A master küldi: A, B, C", B, "start") + T(332, 17, "SS = " + (low ? "LOW" : "HIGH"), B + "fill:var(--sig3);", "end");
    s += R(18, 22, 312, 24, "var(--border)", "var(--bg)", 0) + R(18, 302, 312, 24, "var(--border)", "var(--bg)", 0);
    CW.forEach(function (w, j) {
      var e = w[w.length - 1];
      s += L(w.slice(0, -1).map(function (q) { return q.join(","); }).join(" ") + " " + (e[0] + (j === 3 ? 0 : 7)) + "," + e[1], "var(--muted)") + HEAD(e[0], e[1], "l", "var(--muted)");
      s += T(170, [60, 130, 200, 270][j], ["MOSI → 1. slave", "1. slave → 2. slave", "2. slave → 3. slave", "3. slave → MISO"][j], MUT);
    });
    for (i = 0; i < 3; i++) {
      s += R(66, CY[i] - 13, 208, 26, k === 26 ? "var(--good)" : low ? "var(--text)" : "var(--muted)", "var(--bg)", 0, k === 26 ? 4 : 2);
      var name = n % 8 === 0 && !move ? byteName(chainRead(24 + 8 * i, n)) : "";
      s += T(66, CY[i] - 18, (i + 1) + ". slave" + (name ? ": " + name : ""), B, "start");
      if (k === 26) s += T(274, CY[i] - 18, "átvette", B + "fill:var(--good);", "end");
    }
    var got = [];
    for (i = 1; i <= 3; i++) if (n >= 8 * i && !(move && n === 8 * i)) got.push(byteName(chainRead(48 + n - 8 * i, n)));
    s += T(18, 296, "A master kapja: " + (got.length ? got.join(", ") : "–"), B, "start");
    chainBits().forEach(function (b) {
      var q = b.p + n, xy = chainSlot(q);
      if (move) {
        var a = chainSlot(q - 1), j = [23, 31, 39, 47].indexOf(q - 1);
        xy = along(j < 0 ? [a, xy] : [a].concat(CW[j].slice(1, -1), [xy]), f);
      }
      var big = q >= 24 && q < 48;
      bits += BIT(xy[0], xy[1], big ? 26 : 13, big ? 24 : 22, b.v, b.src < 3 ? SENT[b.src][2] : "var(--muted)", b.src < 3);
    });
    return svg(330, "Daisy-chain lépésenként: a három küldött bájt végigvándorol a három slave regiszterén", s + bits);
  }
  function chainWidget(el, ctx) {
    var r = root(el);
    var pl = player(ctx, r, {
      max: function () { return 26; }, ms: 450, every: 650, stops: [1, 9, 17, 25, 26], jumpLabel: "Ugrás 8 órajellel (vagy a következő SS-váltásig)",
      draw: drawChainRun,
      text: function (k) {
        var n = chainClocks(k);
        if (k === 0) return "<p><strong>Indulás:</strong> az SS HIGH. A master az A, B, C bájtot küldi majd, ebben a sorrendben. A slave-ekben még a régi adatuk van.</p>";
        if (k === 1) return "<p><strong>SS → LOW:</strong> a közös SS egyszerre mindhárom slave-et kiválasztja. Jöhet az órajel.</p>";
        if (k === 26) return '<p><strong>SS → HIGH:</strong> a felfutó élre minden slave átveszi a nála lévő bájtot.</p><p class="t07-ok">1. slave: C, 2. slave: B, 3. slave: A.</p>';
        var s = "<p><strong>" + n + ". órajel a 24-ből.</strong> ";
        if (n === 8) s += "Az A bájt az 1. slave-ben van. Még tovább kell léptetni.";
        else if (n === 16) s += "Az A bájt a 2. slave-ben, a B az 1. slave-ben van.";
        else if (n === 24) s += "Az elsőként küldött A bájt a lánc végére, a 3. slave-be ért. A master közben a régi adatokat kapta meg, először a 3. slave-ét.";
        else s += "Minden bit egy hellyel tovább lépett a láncban.";
        return s + "</p>";
      }
    });
    r.appendChild(h("p", { class: "t07-note", text: "A teli négyzetek a master most küldött bitjei: A = 10101010, B = 11001100, C = 11110000. A szürke, keretes bitek a slave-ek régi adatai: 1, 2 és 3. Mind példaérték. A közös SCK és SS vezetéket ez az ábra nem rajzolja ki." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: read transaction
  function drawRead(k) {
    var s = "", X = [[66, 196], [206, 336]];
    function cell(i, y, a, b, col, on, filled) {
      var x = X[i][0];
      return '<rect x="' + x + '" y="' + y + '" width="130" height="44" rx="6" style="fill:' + (on && filled ? col : "var(--surface)") + ";stroke:" + (on ? col : "var(--border)") + ";stroke-width:2;" + (on ? "" : "stroke-dasharray:4 4;") + '"/>' +
        (on ? T(x + 65, y + 19, a, B + (filled ? "fill:var(--surface);" : "")) + T(x + 65, y + 36, b, filled ? "fill:var(--surface);" : MUT) : "");
    }
    s += T(131, 16, "1. bájt (8 órajel)", k >= 2 ? B : MUT) + T(271, 16, "2. bájt (8 órajel)", k >= 4 ? B : MUT);
    var y0 = 30, y1 = 48, x2 = k >= 5 ? 336 : k >= 4 ? 336 : k >= 3 ? 201 : k >= 2 ? 196 : 62;
    s += T(2, 46, "SS", B + "fill:var(--sig3);", "start");
    s += L("48," + y0 + " 58," + y0 + (k ? " 58," + y1 + " " + x2 + "," + y1 + (k === 5 ? " 336," + y0 : "") : ""), SIG.SS, 2.5);
    s += T(2, 91, "MOSI", B + "fill:var(--sig1);", "start") + T(2, 163, "MISO", B + "fill:var(--sig2);", "start");
    s += cell(0, 64, "kérés", "00000101", SIG.MOSI, k >= 2, true) + cell(1, 64, "közömbös", "00000000", "var(--muted)", k >= 4, false);
    s += cell(0, 136, "még nem válasz", "(eldobjuk)", "var(--muted)", k >= 2, false) + cell(1, 136, "válasz", "11100011", SIG.MISO, k >= 4, true);
    if (k >= 3) s += L("130,109 130,122 218,122 218,128", "var(--good)", 2.5) + HEAD(218, 136, "d", "var(--good)") + T(228, 127, "slave előkészíti", B + "fill:var(--good);", "start");
    return svg(190, "Olvasás két bájttal: az első bájt a kérés, a második közömbös, közben jön a válasz", s);
  }
  function readWidget(el, ctx) {
    var r = root(el), TXT = [
      "<strong>Nyugalom:</strong> az SS HIGH. A master a slave egyik adatát szeretné kiolvasni.",
      "<strong>SS → LOW:</strong> a slave ki van választva.",
      "<strong>1. bájt:</strong> a master elküldi, mit kér. Közben a slave is ad nyolc bitet, de ez még nem lehet a válasz, ezért a master eldobja.",
      "<strong>Előkészítés:</strong> a slave most már ismeri a kérést, és a kért adatot a léptetőregiszterébe tölti.",
      "<strong>2. bájt:</strong> a master közömbös bájtot küld, hogy legyen nyolc órajel. Ezekre jön meg a válasz.",
      "<strong>SS → HIGH:</strong> az olvasás kész, a master megkapta a választ: 11100011."
    ];
    var pl = player(ctx, r, { max: function () { return 5; }, ms: 0, every: 2600, draw: drawRead, text: function (k) { return "<p>" + TXT[k] + "</p>"; } });
    r.appendChild(h("p", { class: "t07-note", text: "Egyszerűsített példa: itt a kérés egyetlen bájt. A bitek példaértékek." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- static figures used in the text
  var CAP_PAIR = "Csak a MISO nyila mutat a master felé.";
  var FIG_PAIR = fig(drawPair(), CAP_PAIR);
  var CAP_RING = "Mindkét regiszter balra léptet. A nyilak a bitek útját, az órajelet és az engedélyezést mutatják.";
  function ringPlain() { return fig(drawRing(85, 227, 0, 1), CAP_RING + " A bitek példaértékek."); }
  var FIG_DIRECT = fig(drawDirect(null), DOTS);
  var FIG_CHAIN = fig(drawChain(), "Vastag vonal: egy slave MISO-ja a következő slave MOSI-jára megy. " + DOTS);

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, N = D.node, T = D.T, BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function box(id, s) { return { id: id, name: s, cap: s, icon: ["-40 -40 80 80", '<rect x="-24" y="-34" width="48" height="68" rx="8" class="dr-blk"/>'], g: "part", w: 80, h: 200, rots: [0], solid: true, draw: function () { return '<rect x="-39" y="-99" width="78" height="198" rx="10" class="dr-blk"/>' + T(0, 5, s, BO); } }; }

    // ---- 1. the four signals as arrows between master and slave
    function sigArrow(id) { return D.arrow(id, id, 120, "var(--text)"); }
    var gnd = { id: "GND", name: "vonal: GND", g: "arrow", w: 120, h: 34, rots: [0, 90], r0: 90, arrow: true, draw: function (r) { return D.L("-60,6 60,6", "var(--muted)", 2.5) + D.along(r, -3, "GND", BO); } };
    var four = {
      id: "negy-vezetek", title: "A négy jel",
      notes: [["Melyik szint választ ki?", "l0 l1"], ["Mehet az adat egyszerre mindkét irányban?", "m0 m1 m2"]], w: 340, h: 340,
      task: "Rajzold fel egy master és egy slave SPI-kapcsolatát a közös viszonyítási ponttal együtt! A nyilak a jel irányát mutassák.",
      parts: [box("master", "master"), box("slave", "slave"), box("router", "router"), sigArrow("SCK"), sigArrow("MOSI"), sigArrow("MISO"), sigArrow("SS"), sigArrow("SDA"), sigArrow("RX"), sigArrow("ACK"), gnd,
        D.label("l0", "kiválasztva: SS = LOW"), D.label("l1", "kiválasztva: SS = HIGH"), D.label("m0", "full-duplex"), D.label("m1", "félduplex"), D.label("m2", "szimplex")],
      check: function (b) {
        b.foreign({ router: "Az SPI egy lapon belüli kapcsolat, router nincs benne.", SDA: "Az SDA az I²C adatvezetéke.", RX: "Az RX az UART bemenete.", ACK: "Az SPI-ben nincs nyugtázás.", c0: "Az órajelet mindig a master adja." });
        var m = one(b, "master", "Hiányzik, aki az átvitelt indítja."), s = one(b, "slave", "Hiányzik, akit a master kiválaszt.");
        b.choice("l0", { l1: "Az SS aktív alacsony: a LOW szint választ ki." }, "Hiányzik, melyik szint választ ki.");
        b.choice("m0", { m1: "A MOSI és a MISO külön vezeték, ezért egyszerre megy adat mindkét irányban.", m2: "A szimplex csak egy irány." }, "Hiányzik, mehet-e egyszerre adat mindkét irányban.");
        var why = { SCK: "Az órajelet a master adja.", MOSI: "MOSI: a master kimenete, a slave bemenete.", MISO: "MISO: a slave kimenete, a master bemenete.", SS: "A slave-et a master választja ki." };
        ["SCK", "MOSI", "MISO", "SS", "GND"].forEach(function (x) {
          var p = one(b, x, "Hiányzik egy vezeték.");
          if (!p || !m || !s) return;
          var A = x === "MISO" ? s : m, Z = x === "MISO" ? m : s, f = Math.abs(m.x - s.x) > Math.abs(m.y - s.y) ? (p.x - m.x) / (s.x - m.x) : (p.y - m.y) / (s.y - m.y);
          if (f < 0.15 || f > 0.85) { b.issue("place", "A vezetékek a két eszköz között vannak.", p); return; }
          if (x === "GND") return;
          var o = b.off(p, A, Z); if (o > 50) b.issue("dir", why[x], p);
        });
      },
      solution: { p: S([["m", 50, 120, "master"], ["s", 290, 120, "slave"], ["a", 170, 40, "SCK"], ["b", 170, 80, "MOSI"], ["c", 170, 120, "MISO", 180], ["d", 170, 160, "SS"], ["g", 170, 200, "GND"], ["l1", 170, 260, "l0"], ["l2", 170, 300, "m0"]]), w: [] },
      say: ["Szinkron, soros, full-duplex, master–slave elvű: a master indít, választ ki és adja az órajelet.", "MOSI: master ki, slave be. MISO: fordítva. SCK: órajel. SS: kiválasztás, aktív alacsony.", "A nem kiválasztott slave MISO-ja nagyimpedanciás, így több slave osztozhat rajta.", "Nincs START és STOP bit, nyugtázás és címzés sem."]
    };

    // ---- 2. the two shift registers in a ring
    var ring = {
      id: "leptetoregiszter", title: "Bájtcsere",
      notes: [["Hány órajel kell egy bájthoz?", "n0 n1 n2"], ["Mit küld a master, ha csak olvasni akar?", "r0 r1"]], w: 340, h: 340, wires: true, flow: true,
      task: "Rajzold fel nyilakkal, hogyan cserél helyet két bájt az SPI belsejében! Nevezd meg a két adatvezetéket!",
      parts: [N("mr", ["master", "léptetőregiszter"], 120), N("sr", ["slave", "léptetőregiszter"], 120), N("gen", ["órajel-", "generátor"], 80), N("sel", ["kiválasztás", "(SS)"], 100), N("sgen", ["slave", "órajele"], 80), N("baud", ["baud rate", "generátor"], 80), N("par", ["paritás-", "képző"], 80), N("adr", "címregiszter", 100),
        D.label("mo", "MOSI"), D.label("mi", "MISO"), D.label("sd", "SDA"), D.label("n0", "egy bájt: 8 órajel"), D.label("n1", "egy bájt: 16 órajel"), D.label("n2", "egy bájt: 10 órajel"), D.label("r0", "olvasáskor közömbös bájtot küld"), D.label("r1", "olvasáskor nem küld semmit")],
      check: function (b) {
        b.foreign({ sgen: "Csak a masternek van órajel-generátora, az lépteti a slave regiszterét is.", baud: "Baud rate generátor az UART-ban van.", par: "Az SPI-ben nincs paritás.", adr: "Az SPI-ben nincs címzés.", sd: "Az SDA az I²C adatvezetéke." });
        var m = one(b, "mr", "Hiányzik az egyik tároló, amelyben a bájt van."), s = one(b, "sr", "Hiányzik az egyik tároló, amelyben a bájt van."), g = one(b, "gen", "Hiányzik, ami léptet."), e = one(b, "sel", "Hiányzik, ami a slave-et engedélyezi.");
        b.flow([[m, s, "A master bitjei a MOSI-n a slave-be lépnek."], [s, m, "A slave bitjei a MISO-n a masterbe lépnek: így zárul a kör."], [g, m, "Az órajel a master regiszterét is lépteti."], [g, s, "Ugyanaz az órajel lépteti a slave regiszterét."], [e, s, "Az SS a slave-et engedélyezi."]]);
        b.choice("n0", { n1: "Mindkét irányban egyszerre megy egy-egy bit, ezért 8 elég.", n2: "START és STOP bit nincs, ezért 8, nem 10." }, "Hiányzik, hány órajel kell egy bájthoz.");
        b.choice("r0", { r1: "Órajel csak küldéskor jár, ezért olvasáshoz is küldeni kell valamit." }, "Hiányzik, mit küld a master olvasáskor.");
        var A = b.arrows(), to = A.filter(function (a) { return a[0] === m && a[1] === s; })[0], back = A.filter(function (a) { return a[0] === s && a[1] === m; })[0], lm = one(b, "mo", "Hiányzik egy adatvezeték neve."), li = one(b, "mi", "Hiányzik egy adatvezeték neve.");
        if (to && back) {
          var x = lm && b.toWire(lm, to[2]) > b.toWire(lm, back[2]) + 9, y = li && b.toWire(li, back[2]) > b.toWire(li, to[2]) + 9;
          if (x || y) b.issue.apply(null, ["label", "MOSI: a mastertől a slave felé. MISO: a slave-től a master felé."].concat(x ? lm : [], y ? li : []));
        }
      },
      solution: { p: S([["mr", 80, 100], ["sr", 260, 100], ["gen", 80, 210], ["sel", 290, 210], ["a", 170, 60, "mo"], ["b", 170, 125, "mi"], ["l1", 170, 270, "n0"], ["l2", 170, 305, "r0"]]), w: W([["sr", "mr"], ["mr", "sr"], ["gen", "mr"], ["gen", "sr"], ["sel", "sr"]]) },
      say: ["Két 8 bites léptetőregiszter egyetlen 16 bites kört alkot.", "Minden órajelre egy bit megy a MOSI-n és egy a MISO-n; nyolc után a két bájt helyet cserélt.", "Az órajelet csak a master adja, ezért olvasáskor is küldenie kell egy közömbös bájtot."]
    };

    // ---- 3–4. two slaves: direct selection and daisy chain share the parts
    function dev(id, s, pins, h, side) {
      return { id: id, name: s, cap: s, icon: ["-40 -40 80 80", '<rect x="-24" y="' + (s === "master" ? -36 : -24) + '" width="48" height="' + (s === "master" ? 72 : 48) + '" rx="7" class="dr-blk"/>'], g: "part", w: 100, h: h, rots: [0], solid: true,
        term: pins.map(function (p) { return { id: p[0], x: 50 * side, y: p[1], dx: side, dy: 0 }; }),
        draw: function () { return '<rect x="-49" y="' + (1 - h / 2) + '" width="98" height="' + (h - 2) + '" rx="9" class="dr-blk"/>' + pins.map(function (p) { return '<text x="' + 42 * side + '" y="' + (p[1] + 4.5) + '" style="font-weight:600;text-anchor:' + (side > 0 ? "end" : "start") + '">' + p[0] + "</text>"; }).join("") + T(-22 * side, 5, s, "fill:var(--muted)"); } };
    }
    var M = dev("m", "master", [["SCK", -80], ["MOSI", -40], ["MISO", 0], ["SS1", 40], ["SS2", 80]], 200, 1), SL = dev("s", "slave", [["SCK", -50], ["MOSI", -20], ["MISO", 10], ["SS", 40]], 130, -1);
    var many = [M, SL, P.resistor, P.capacitor, P.diode, D.label("w0", "N slave: 3 + N vezeték"), D.label("w1", "N slave: 4 vezeték"), D.label("w2", "N slave: 4 · N vezeték"),
      D.label("t0", "egy slave elérése: 8 órajel"), D.label("t1", "egy slave elérése: N · 8 órajel")];
    function setup(b) {
      b.foreign({ resistor: "Az SPI-vonalakat mindig hajtja valaki, felhúzó ellenállás nem kell.", capacitor: "Kondenzátor nem kell a vonalakra.", diode: "Dióda nem kell a vonalakra.", a0: "Az SPI-ben nincs címzés, az SS választ." });
      var m = one(b, "m", "Hiányzik, aki az átvitelt vezérli."), s = b.need("s", 2, "Két slave kell."), n = b.nets();
      function pin(p, x) { return n(p.term.filter(function (t) { return t.id === x; })[0]); }
      if (!m || s.length < 2) return null;
      if (!b.wires.length) { b.issue("wire", "Nincsenek bekötve az eszközök."); return null; }
      var pins = ["SCK", "MOSI", "MISO", "SS1", "SS2"], seen = {}, clash = false; pins.forEach(function (x) { if (seen[pin(m, x)]) clash = true; seen[pin(m, x)] = 1; });
      if (clash) { b.issue("wire", "A master két különböző lába össze van kötve.", m); return null; }
      return { m: m, s: s, pin: pin, sel: function (p) { return pin(p, "SS") === pin(m, "SS1") ? 1 : pin(p, "SS") === pin(m, "SS2") ? 2 : 0; }, chain: function () { return [[0, 1], [1, 0]].filter(function (o) { return pin(s[o[0]], "MOSI") === pin(m, "MOSI") && pin(s[o[0]], "MISO") === pin(s[o[1]], "MOSI") && pin(s[o[1]], "MISO") === pin(m, "MISO"); }).length > 0; } };
    }
    var direct = {
      id: "kozvetlen", title: "Közvetlen kiválasztás",
      notes: [["Hány vezeték kell (GND nélkül)?", "w0 w1 w2"], ["Hány órajel egy 8 bites slave elérése?", "t0 t1"]], w: 340, h: 380, wires: true, colors: true,
      task: "Kösd be két slave-et közvetlen eszközkiválasztással!",
      parts: many,
      check: function (b) {
        var c = setup(b);
        b.choice("w0", { w1: "Négy vezeték a daisy-chainhez elég; itt minden slave külön SS-t kap.", w2: "Az SCK, a MOSI és a MISO közös, csak az SS külön." }, "Hiányzik, hány vezeték kell.");
        b.choice("t0", { t1: "Ennyi a daisy-chainnél kell; itt a slave közvetlenül elérhető." }, "Hiányzik, hány órajel egy slave elérése.");
        if (!c) return;
        if (c.chain()) { b.issue("wire", "Ez daisy-chain: az adat egyik slave-ből a másikba megy. Itt a MOSI és a MISO közös legyen.", c.s[0], c.s[1]); return; }
        ["SCK", "MOSI", "MISO"].forEach(function (x) { var bad = c.s.filter(function (p) { return c.pin(p, x) !== c.pin(c.m, x); }); if (bad.length) b.issue.apply(null, ["wire", "Az " + x + " minden slave-re közösen megy, azonos nevű lábra."].concat(bad)); });
        var e = [c.sel(c.s[0]), c.sel(c.s[1])];
        if (!e[0] || !e[1]) b.issue.apply(null, ["wire", "Minden slave SS-e a master egyik kiválasztó lábára megy."].concat(c.s.filter(function (p, i) { return !e[i]; })));
        else if (e[0] === e[1]) b.issue("wire", "Közös SS-nél egyszerre két slave válaszolna, és a MISO-n két kimenet ütközne.", c.s[0], c.s[1]);
      },
      solution: { p: S([["m", 50, 130], ["s1", 290, 80, "s"], ["s2", 290, 230, "s"], ["l1", 140, 330, "w0"], ["l2", 140, 360, "t0"]]), w: [["m.SCK", "s1.SCK"], ["m.MOSI", "s1.MOSI"], ["m.MISO", "s1.MISO"], ["m.SS1", "s1.SS"], ["m.SS2", "s2.SS"], ["s1.SCK", "s2.SCK"], ["s1.MOSI", "s2.MOSI"], ["s1.MISO", "s2.MISO"]].map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }) },
      say: ["Az SCK, a MOSI és a MISO közös, minden slave-hez külön SS vonal megy: 3 + N vezeték.", "Egyszerre csak egy SS lehet LOW, különben a MISO-n két kimenet ütközik.", "Bármelyik szabad digitális kimenet lehet SS.", "Előny: közvetlen, gyors elérés. Hátrány: sok slave-hez sok láb kell."]
    };
    var daisy = {
      id: "daisy-chain", title: "Daisy-chain",
      notes: [["Hány vezeték kell (GND nélkül)?", "w1 w0 w2"], ["Hány órajel, mire egy bájt az utolsó slave-be ér?", "t1 t0"]], w: 340, h: 380, wires: true, colors: true,
      task: "Kösd be két slave-et daisy-chain módon!",
      parts: many,
      check: function (b) {
        var c = setup(b);
        b.choice("w1", { w0: "Ennyi a közvetlen kiválasztáshoz kell; itt az SS is közös.", w2: "A lánchoz a slave-ek számától függetlenül 4 vezeték indul a mastertől." }, "Hiányzik, hány vezeték kell.");
        b.choice("t1", { t0: "Az egész láncon végig kell léptetni a biteket." }, "Hiányzik, hány órajel kell.");
        if (!c) return;
        if (!c.chain()) {
          var par = c.s.every(function (p) { return c.pin(p, "MOSI") === c.pin(c.m, "MOSI"); });
          b.issue("wire", par ? "A MOSI itt nem közös: ez a közvetlen bekötés. A láncban az egyik slave MISO-ja a másik MOSI-jára megy." : "A lánc: master MOSI → egyik slave MOSI, annak MISO-ja → másik slave MOSI, annak MISO-ja → master MISO.", c.s[0], c.s[1]);
        }
        var bad = c.s.filter(function (p) { return c.pin(p, "SCK") !== c.pin(c.m, "SCK"); });
        if (bad.length) b.issue.apply(null, ["wire", "Az SCK minden slave-re közösen megy."].concat(bad));
        var e = [c.sel(c.s[0]), c.sel(c.s[1])];
        if (!e[0] || !e[1]) b.issue.apply(null, ["wire", "Mindkét slave SS-ét a master vezérli."].concat(c.s.filter(function (p, i) { return !e[i]; })));
        else if (e[0] !== e[1]) b.issue("wire", "A láncban az SS közös: az egész lánc egyszerre van kiválasztva.", c.s[0], c.s[1]);
      },
      solution: { p: S([["m", 50, 130], ["s1", 290, 80, "s"], ["s2", 290, 230, "s"], ["l1", 130, 330, "w1"], ["l2", 140, 360, "t1"]]), w: [["m.SCK", "s1.SCK"], ["m.MOSI", "s1.MOSI"], ["s1.MISO", "s2.MOSI"], ["m.SS1", "s1.SS"], ["s1.SCK", "s2.SCK"], ["s1.SS", "s2.SS"], ["s2.MISO", "m.MISO"]].map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }) },
      say: ["Egy slave MISO-ja a következő MOSI-jára megy: a lánc egyetlen hosszú léptetőregiszter.", "Az elsőként küldött bájt jut a legtávolabbi slave-be; három 8 bites slave-nél 24 órajel.", "Az SS végig LOW, és a felfutó élére minden slave átveszi a nála lévő bájtot.", "Mindig 4 vezeték elég, de egy hibás eszköz megszakíthatja a láncot."]
    };
    return [four, ring, direct, daisy];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, G = K.HI, N = "var(--sig2)", MB = [0, 1, 0, 1, 0, 1, 0, 1], SB = [1, 1, 1, 0, 0, 0, 1, 1];
    function chip(x, y, txt, col, w, h) { return K.R(x - (w || 26) / 2, y - (h || 26) / 2, w || 26, h || 26, col, col, 4, 1) + T(x, y + 5, txt, "font-weight:700;fill:var(--bg);"); }
    return {
      ring: { h: 292, secs: 14, still: 0.45, label: "Bájtcsere: a master és a slave léptetőregisztere gyűrűt alkot, nyolc órajel alatt a két bájt helyet cserél.",
        steps: [[0, "SS lemegy: kezdődik a játék. Fent a master nyolc bitje, lent a slave nyolc bitje."], [0.12, "Minden órajelre a master egy bitje kilép a MOSI-n, a slave egy bitje pedig a MISO-n. Mindenki eggyel arrébb lép."], [0.86, "Nyolc órajel után a két bájt helyet cserélt. SS fel, vége."]],
        draw: function (u, s) {
          var t = K.clamp((u - 0.12) / 0.74 * 8, 0, 8), k = Math.floor(t), f = t >= 8 ? 0 : K.ease(K.clamp((t - k - 0.25) / 0.6, 0, 1)), p = k + f, o = "", i, x0 = 72, d = 28, yT = 66, yB = 172, on = u > 0.05 && u < 0.95;
          function at(q) { q = ((q % 16) + 16) % 16; // 0..7 top (left to right), 8..15 bottom; everything moves left, out of the left end to the right end of the other
            if (q >= 0 && q <= 7) return [x0 + q * d, yT]; if (q >= 8 && q <= 15) return [x0 + (q - 8) * d, yB];
            var top = q > 15, r = top ? q - 15 : q - 7, a = top ? [[x0 + 7 * d, yB], [306, yB]] : 0; return [r, top]; }
          var RT = [[x0, yT], [30, yT], [30, 119], [308, 119], [308, yB], [x0 + 7 * d, yB]], RB = [[x0, yB], [14, yB], [14, 24], [322, 24], [322, yT], [x0 + 7 * d, yT]];
          function along(P, r) { var S = 0, j, Ls = []; for (j = 1; j < P.length; j++) { Ls.push(Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1])); S += Ls[j - 1]; } r *= S; for (j = 0; j < Ls.length; j++) { if (r <= Ls[j]) { var z = r / Ls[j]; return [P[j][0] + (P[j + 1][0] - P[j][0]) * z, P[j][1] + (P[j + 1][1] - P[j][1]) * z]; } r -= Ls[j]; } return P[P.length - 1]; }
          o += L(RT, G, 2) + L(RB, N, 2) + K.HEAD(170, 119, "r", G) + K.HEAD(170, 24, "r", N) + T(170, 112, "MOSI", K.fc(G)) + T(170, 17, "MISO", K.fc(N));
          [[yT, "master"], [yB, "slave"]].forEach(function (q) { o += K.R(x0 - 17, q[0] - 18, 8 * d + 6, 36, K.ON, "var(--bg)", 6); for (i = 1; i < 8; i++) o += L([[x0 - 14 + i * d, q[0] - 18], [x0 - 14 + i * d, q[0] + 18]], "var(--border)", 1); });
          o += T(x0 - 14, 99, "master", K.B, "start") + T(x0 - 14, 208, "slave", K.B, "start");
          for (i = 0; i < 16; i++) { var mine = i < 8, idx = i % 8, q = idx - p, row = mine ? 0 : 1, xy; if (q >= 0) xy = [x0 + q * d, row ? yB : yT]; else if (q > -1) xy = along(row ? RB : RT, -q); else xy = [x0 + (q + 8) * d, row ? yT : yB]; o += chip(xy[0], xy[1], mine ? MB[idx] : SB[idx], mine ? G : N, 24, 26); }
          var P = [[60, 246]], c = Math.min(8, Math.floor(t + (t < 8 ? 0 : 0))), X = function (q) { return 60 + q * 30; }; for (i = 0; i < 8; i++) { P.push([X(i) + 7, 246], [X(i) + 7, 226], [X(i) + 22, 226], [X(i) + 22, 246]); } P.push([316, 246]);
          o += L(P, "var(--border)", 2) + "<g style=\"clip-path:inset(0 " + K.f1(340 - X(Math.min(8, t)) - (t >= 8 ? 16 : 0)) + "px 0 0)\">" + L([[0, 292], [0, 292]], "none", 0) + L([[0, 220], [340, 220]], "none", 0) + "</g>";
          var Q = [[60, 246]]; for (i = 0; i < 8 && i < t; i++) { var g = t - i; Q.push([X(i) + 7 * Math.min(1, g / 0.25), 246]); if (g > 0.25) Q.push([X(i) + 7, 226], [X(i) + 7 + 15 * K.clamp((g - 0.25) / 0.5, 0, 1), 226]); if (g > 0.75) Q.push([X(i) + 22, 246], [X(i) + 22 + 8 * K.clamp((g - 0.75) / 0.25, 0, 1), 246]); }
          o += L(Q, K.ELE, 3) + T(50, 242, "SCK", K.fc(K.ELE), "end") + T(50, 276, "SS", K.fc(K.LO), "end") + L([[60, on ? 280 : 264], [220, on ? 280 : 264]], K.LO, 3) + T(228, 277, on ? "LOW: kiválasztva" : "HIGH", K.fc(K.LO), "start");
          return o;
        } },
      select: { h: 236, secs: 11, still: 0.5, label: "Közvetlen eszközkiválasztás: egyszerre egy slave SS vonala alacsony, csak az kapcsolódik a MISO vonalra.",
        steps: [[0, "Az 1. slave csengője szól: SS1 alacsony. Csak ő válaszol a MISO-n."], [0.33, "Most a 2. slave. Az 1. elengedi a MISO-t, leválik róla."], [0.66, "Végül a 3. Egyszerre mindig csak egy SS alacsony."]],
        draw: function (u, s) {
          var a = u < 0.33 ? 0 : u < 0.66 ? 1 : 2, o = K.R(8, 30, 74, 176, K.ON, "var(--surface)", 8) + T(45, 22, "master", K.B), i, y = [58, 118, 178], B = [[106, 44, "SCK", K.OFF], [122, 60, "MOSI", G], [138, 76, "MISO", N]];
          o += B.map(function (b, j) { return L([[82, b[1]], [b[0], b[1]], [b[0], 190 + j * 0 - (2 - j) * 12]], b[3], 2.2) + T(76, b[1] + 5, b[2], K.fc(b[3] === K.OFF ? K.ON : b[3]), "end"); }).join("");
          for (i = 0; i < 3; i++) { var on = i === a, yy = y[i];
            o += K.R(236, yy - 26, 96, 50, on ? K.LO : K.OFF, "var(--surface)", 8) + T(284, yy - 4, (i + 1) + ". slave", on ? K.B : K.MUT) + T(284, yy + 14, on ? "figyel" : "hallgat", on ? K.fc(K.LO) : K.MUT);
            o += L([[106, yy - 14], [236, yy - 14]], K.OFF, 2.2) + L([[122, yy - 2], [236, yy - 2]], G, 2.2) + L([[138, yy + 10], [236, yy + 10]], on ? N : K.OFF, on ? 2.6 : 1.8, on ? "" : "stroke-dasharray:4 5;") + K.DOT(106, yy - 14, K.OFF, 3) + K.DOT(122, yy - 2, G, 3) + K.DOT(138, yy + 10, N, 3);
            var ys = 118 + i * 24, xs = 158 + i * 12; o += L([[82, ys], [xs, ys], [xs, yy + 20], [236, yy + 20]], on ? K.LO : K.OFF, on ? 3 : 1.6) + T(76, ys + 5, "SS" + (i + 1), on ? K.fc(K.LO) : K.MUT, "end");
            if (on) o += K.FLOW([[122, 60], [122, yy - 2], [236, yy - 2]], s, { col: G, v: 70 }) + K.FLOW([[236, yy + 10], [138, yy + 10], [138, 76], [82, 76]], s, { col: N, v: 70 });
          }
          return o + T(170, 230, "SS" + (a + 1) + " = LOW, a másik kettő HIGH", K.fc(K.LO));
        } },
      chain: { h: 214, secs: 14, still: 0.7, label: "Daisy-chain: három bájt halad végig a láncba kötött slave-eken, 24 órajel alatt mindegyik a helyére ér.",
        steps: [[0, "SS alacsony. A master elsőként az A bájtot küldi, ez még az 1. slave-be ér."], [0.3, "Jön a B. Az A közben továbblép a 2. slave-be."], [0.52, "Jön a C, és mindenki megint eggyel arrébb tolódik. Az A elért a 3. slave-be."], [0.8, "24 órajel megvolt. SS felfut: mindhárom slave átveszi, ami épp nála van."]],
        draw: function (u) {
          var t = K.clamp((u - 0.06) / 0.7, 0, 1) * 24, o = "", i, X = [36, 128, 212, 296], C = [G, K.ELE, K.LO], done = u > 0.8;
          o += T(36, 30, "master", K.B) + L([[36, 76], [296, 76]], K.ON, 2.5) + [84, 170, 254].map(function (x) { return K.HEAD(x, 76, "r", K.ON); }).join("") + L([[322, 76], [334, 76], [334, 128], [36, 128], [36, 98]], K.OFF, 1.8) + K.HEAD(36, 100, "u", K.OFF) + T(170, 145, "vissza a master MISO-jára", K.MUT);
          for (i = 0; i < 4; i++) o += K.R(X[i] - 28, 54, 56, 44, done && i ? K.HI : K.ON, "var(--bg)", 6) + (i ? T(X[i], 44, i + ". slave", K.B) : "");
          for (i = 0; i < 3; i++) { var q = K.clamp(t / 8 - i, 0, 3 - i), k = Math.floor(q), f = q - k, x = k >= 3 - i ? X[3 - i] : X[k] + (X[k + 1] - X[k]) * f, wait = t / 8 < i; o += wait ? chip(X[0] + (i - 1.5) * 0, 76, "", "none") : chip(x, 76, "ABC"[i], C[i], 30, 30); }
          var nx = Math.floor(t / 8) + 1; o += u < 0.76 && nx < 3 && t > 0 ? "" : "";
          o += K.R(40, 166, 260, 12, K.OFF, null, 6, 1.5) + K.R(40, 166, 260 * t / 24, 12, K.ELE, K.ELE, 6, 1.5) + T(40, 202, Math.floor(t) + " / 24 órajel", K.fc(K.ELE), "start") + T(300, 202, done ? "SS: felfut, átvétel" : "SS: LOW", K.fc(done ? K.HI : K.LO), "end");
          [106.7, 193.3].forEach(function (z) { o += L([[40 + z - 20, 162], [40 + z - 20, 182]], K.OFF, 1.2); });
          return o;
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["07"] = {
    id: "07",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "spi-alapelv", level: "alap", title: "Kártyacsere dobszóra", src: "B1, B4; G1 P1, P2; G2 P18",
        html: STORY(`<p>Az okosórád kijelzőjén folyamatosan mozog a kép. Ehhez másodpercenként több millió bitnek kell átmennie néhány centiméteren. A „megbeszéljük a tempót, aztán ki-ki a saját óráját nézi” módszer itt már lassú és kényelmetlen.</p><p>Ötlet: valaki <strong>dobolja a ritmust</strong>, és mindenki arra lép.</p>`) +
          `<h3>A játék</h3><p>Két ember ül egymással szemben, mindkettő előtt nyolc kártya sorban. Az egyik dobol. Minden dobütésre mindketten <strong>átadják a soruk első kártyáját</strong> a másiknak, a kapottat pedig a soruk végére teszik. Nyolc ütés után a kártyáik helyet cseréltek. Ennyi az egész SPI.</p><p>A kártya a <strong>bit</strong> (egy 0 vagy egy 1), a dobütés az <strong>órajel</strong>, a doboló pedig a <strong>master</strong>. Az <strong>SPI</strong> (Serial Peripheral Interface) <strong>rövid, néhány centiméteres, gyors adatkapcsolat</strong> a mikrovezérlő (a készülék kis számítógépe) és például egy kijelző, érzékelő, memória vagy SD-kártya között. <strong>Interfész</strong>, azaz csatlakozási felület: megadja, milyen vezetékekkel és szabályokkal kapcsolódnak össze az eszközök.</p>` +
          "<h3>Szinkron soros adatátvitel</h3><ul><li><strong>Soros:</strong> a bitek egymás után mennek egy vezetéken, nem egyszerre sok vezetéken.</li><li><strong>Szinkron:</strong> külön vezetéken közös órajel jár. Ez mutatja meg, mikor kell a következő bitet olvasni.</li></ul>" +
          fig(figClock(), "Ebben a példában az órajel minden felfutásakor (zöld pont) kiolvasunk egy bitet az adatvezetékről, az adat pedig lefutáskor vált. A bitek: 0, 1, 1, 0, 1.") +
          "<h3>Master–slave kapcsolat</h3><ul><li>A <strong>master</strong> (irányító) indít minden átvitelt, és ő adja az órajelet. Ez rendszerint a mikrovezérlő.</li><li>A <strong>slave</strong> (alárendelt) akkor vesz részt az átvitelben, ha a master kiválasztja. Magától nem kezdhet beszélni.</li></ul>" +
          THINK(`A slave-nek sürgős mondanivalója van. Mit tehet?`, `<strong>Semmit</strong>, várnia kell. Csak a master dobolhat. Ezért a master rendszeresen megkérdezi, vagy külön jelzővezetéket kötnek be.`) +
          SAY(`Az SPI rövid távú, gyors, szinkron soros adatátvitel. Szinkron, mert közös órajel mutatja, mikor kell bitet olvasni. A master indítja az átvitelt, és ő adja az órajelet, a slave magától nem kezdeményezhet.`),
        keyPoints: ["SPI: rövid távú, gyors, szinkron soros adatátvitel.", "Szinkron: a közös órajel mutatja, mikor kell bitet olvasni.", "A master indít, és ő adja az órajelet; a slave magától nem kezdeményez."]
      },
      {
        id: "negy-vezetek", level: "alap", title: "Négy vezeték, négy feladat", src: "B2; G2 P16; H46",
        html: STORY(`MOSI, MISO, SCK, SS. Elsőre négy varázsszónak hangzik. De ha a játékra gondolsz, mindegyik magától értetődő: <strong>oda, vissza, dob, és kihez beszélek</strong>.`) +
          `<h3>A négy feladat</h3><p>A vezetéken két szint lehet: <strong>LOW</strong> (alacsony, 0) vagy <strong>HIGH</strong> (magas, 1). Aki a szintet beállítja, az <strong>hajtja</strong> a vezetéket.</p>` +
          "<ul><li><strong>MOSI</strong> (Master Output, Slave Input): adat a mastertől a slave felé.</li><li><strong>MISO</strong> (Master Input, Slave Output): adat a slave-től a master felé.</li><li><strong>SCK</strong> (Shift Clock, léptető órajel): a master adja.</li><li><strong>SS</strong> (Slave Select): kiválasztás. A master LOW szintre húzza, ha a slave-vel beszélni akar.</li></ul>" +
          "<p>A névből kiolvasható az irány: a MOSI-n a <strong>M</strong>aster ad ki (<strong>O</strong>utput), a <strong>S</strong>lave fogad (<strong>I</strong>nput). A négy jel mellé kell egy közös <strong>GND</strong> (föld) is, ehhez mérik a feszültséget. Minden vezeték mindkét eszközön egy-egy <strong>lábhoz</strong> (kivezetéshez) csatlakozik.</p>" +
          TRY(`Koppints egy vezetékre, aztán válaszd ki a slave-et:`) +
          THINK(`Melyik a négy közül az egyetlen, amelyet a slave hajt?`, `A <strong>MISO</strong>. A neve is elárulja: Slave <strong>Output</strong>. A másik hármat a master hajtja.`) +
          SAY(`Az SPI négy jele: a MOSI viszi az adatot a mastertől a slave-hez, a MISO visszafelé, az SCK az órajel, az SS a kiválasztás. Az SCK-t és az SS-t a master hajtja. Az SS alacsony szintje jelenti, hogy a slave ki van választva. A négy jel mellé közös föld kell.`),
        widget: wiresWidget,
        keyPoints: ["MOSI: master → slave adat. MISO: slave → master adat.", "SCK: órajel, SS: kiválasztás; mindkettőt a master hajtja.", "SS = LOW: a slave ki van választva."]
      },
      {
        id: "bajtcsere", level: "alap", title: "Adok-kapok: a bájtcsere", src: "B3, B4; G1 P3; G2 P18",
        html: STORY(`A master elküld egy bájtot a kijelzőnek. Közben, akár akarja, akár nem, <strong>visszakap egyet</strong>. Az SPI-ben nincs ajándékozás, csak csere.`) +
          `<h3>Nyolc ütés, nyolc csere</h3><p>A master és a slave is egy <strong>léptetőregisztert</strong> (shift register) használ: nyolc rekesz egymás mellett, mindegyikben egy bit. Nyolc bit neve egy <strong>bájt</strong>. Nézd, hogyan járnak körbe a bitek:</p>` +
          LOOP("ring", `Zöld: a master bájtja, narancs: a slave bájtja. Minden órajelre mindkét oldalon egy kilép, egy belép.`) +
          "<p>Nyolc órajel után a két bájt <strong>helyet cserélt</strong>. A küldés és a fogadás tehát egyszerre történik. Ennek neve <strong>full-duplex</strong>: egyszerre folyik adat mindkét irányban.</p>" +
          "<h3>Egy átvitel menete</h3><ol><li>A master LOW szintre húzza a slave SS vonalát.</li><li>Nyolc órajelet ad. Mindegyiknél egy bit megy oda, és egy bit jön vissza.</li><li>A master HIGH szintre engedi az SS-t.</li></ol>" +
          "<p>Ha a master csak küldeni akar, a visszakapott bájtot eldobja. Ha csak fogadni akar, akkor is küld valamit, mert az órajel a küldéssel együtt jár.</p>" +
          THINK(`A master csak olvasni szeretne. Miért küld akkor is valamit?`, `Mert órajel nélkül a slave bitjei <strong>nem mozdulnak</strong>, az órajelet pedig a master adja, küldés közben. Ha nincs mondanivalója, közömbös bájtot küld.`) +
          SAY(`Mindkét oldalon nyolcbites léptetőregiszter van. Minden órajelre egy bit megy oda és egy bit jön vissza, ezért nyolc órajel után a két bájt helyet cserélt. Ez full-duplex átvitel. A menet: SS alacsony, nyolc órajel, SS magas.`),
        keyPoints: ["Mindkét oldalon 8 bites léptetőregiszter van.", "8 órajel után a két bájt helyet cserélt.", "Full-duplex: egyszerre folyik adat mindkét irányban.", "Menet: SS LOW, 8 órajel, SS HIGH."]
      },
      {
        id: "tobb-slave-alap", level: "alap", title: "Egy doboló, három játékos", src: "B6; G2 P19, P20",
        html: STORY(`Hárman ülnek veled szemben: a kijelző, a hőmérő és a memória. Egyetlen dobod van. Hogyan éred el, hogy <strong>csak az vegye át</strong> a kártyát, akinek szántad?`) +
          `<h3>Két ötlet</h3><p>Az első: mindenkinek külön csengőt adsz, és azt nyomod meg, akivel játszani akarsz. A második: egymás mellé ülteted őket, és <strong>kézről kézre</strong> adják a kártyákat, mint a vödröket a tűzoltásnál.</p>` +
          "<h3>1. Közvetlen eszközkiválasztás</h3><p>Az SCK, a MOSI és a MISO közös, de <strong>minden slave-nek külön SS vezetéke</strong> van. Olyan ez, mint amikor a tanár név szerint szólít fel valakit: többen hallják a kérdést, de az felel, akit szólított.</p>" + FIG_DIRECT +
          "<h3>2. Daisy-chain (láncba fűzés)</h3><p>A slave-ek láncot alkotnak: az egyik kimenete a következő bemenetére megy. Az SCK és az SS közös. Olyan ez, mint a kézről kézre adott vödrök sora: a bitek slave-ről slave-re haladnak.</p>" + FIG_CHAIN +
          THINK(`Az SCK, a MOSI és a MISO mellett csak két szabad lábad maradt, és hat slave-ed van. Melyik ötlet jön szóba?`, `A <strong>lánc</strong>: ahhoz egyetlen közös SS elég. Közvetlen kiválasztáshoz hat külön SS kellene (vagy dekóder).`) +
          SAY(`Több slave-et kétféleképpen köthetünk be. Közvetlen eszközkiválasztásnál közös az SCK, a MOSI és a MISO, és minden slave külön SS vonalat kap. Daisy-chain esetén a slave-ek láncot alkotnak, az egyik MISO-ja a következő MOSI-jára megy, az SCK és az SS közös.`),
        keyPoints: ["Közvetlen eszközkiválasztás: közös SCK, MOSI, MISO; slave-enként külön SS.", "Daisy-chain: a slave-ek láncban, közös SCK és SS.", "Láncban egy slave MISO-ja a következő slave MOSI-jára megy."]
      },

      // ============================== HALADO
      {
        id: "spi-jelek", level: "halado", title: "A négy jel, kicsit közelebbről", src: "B1, B2, B6; G1 P2, P3; G2 P16; H1, H46, H47",
        html: STORY(`Három slave osztozik egyetlen MISO vezetéken. Ha mind egyszerre beszélnének, zűrzavar lenne. Hogyan hallgat el kettő úgy, hogy <strong>teljesen eltűnik</strong> a vonalról?`) +
          "<h3>Szinkron vagy aszinkron?</h3><p>Az <strong>aszinkron</strong> átvitelnek nincs közös órajele. Ilyen az UART, egy másik elterjedt soros kapcsolat. Ott minden bájt elejét egy plusz <strong>START bit</strong>, a végét egy <strong>STOP bit</strong> jelzi.</p>" +
          table(["Szempont", "Szinkron (SPI)", "Aszinkron (UART)"], [
            ["Közös órajel", "van, külön vezetéken", "nincs"],
            ["Ki időzít?", "a master, az SCK-val", "mindkét fél a saját óráját használja"],
            ["Előre be~állított azonos sebesség", "nem kell", "kell"],
            ["Hol kezdődik az adat?", "az SS és az órajel mutatja", "a START bit mutatja"]
          ]) +
          "<p>Az SPI-ben az órajel az adatvezetékek <strong>mellé</strong> jön, nem helyettük. Az ára egy plusz vezeték.</p>" +
          "<h3>A jelek</h3>" +
          table(["Jel", "Ki hajtja?", "Szerep", "Más név"], [
            ["<strong>MOSI</strong>", "master", "adat a slave-nek", "SI (a slave lábán)"],
            ["<strong>MISO</strong>", "a kiválasztott slave", "adat a master~nek", "SO (a slave lábán)"],
            ["<strong>SCK</strong>", "master", "ütemezés", "–"],
            ["<strong>SS</strong>", "master", "kiválasztás", "CS (Chip Select)"]
          ]) +
          "<ul><li><strong>Az SS aktív alacsony:</strong> a LOW szint jelenti a „kiválasztva” állapotot, a HIGH a „nincs kiválasztva” állapotot.</li>" +
          "<li><strong>A MISO nagyimpedanciás lehet:</strong> ha a slave nincs kiválasztva, a kimenete elektromosan leválik a vezetékről. Így több slave is osztozhat rajta.</li>" +
          "<li><strong>Nem kell felhúzó ellenállás</strong> a MOSI, a MISO és az SCK vonalra. Átvitel közben mindig hajtja valaki a vezetéket, és a kimenet a 0-t és az 1-et is maga állítja be. (A felhúzó ellenállás a tápfeszültségre kötve HIGH szinten tartja azt a vezetéket, amelyet éppen senki sem hajt. Ha nincs kiválasztott slave, a MISO szintje közömbös.)</li></ul>" +
          "<h3>Három vezeték is elég lehet</h3><p>Ha egyetlen slave van, az SS lába állandóan GND-re köthető. Ekkor mindig ki van választva, és az SS vezeték elmarad. Ez csak akkor jó, ha a slave nem igényli az SS éleit. Az <strong>él</strong> a szintváltás pillanata: <strong>felfutó</strong> LOW-ból HIGH-ba, <strong>lefutó</strong> HIGH-ból LOW-ba. Sok eszköznél az SS lefutó éle nyitja, a felfutó éle zárja az átvitelt. Egyes mikrovezérlőknél ilyenkor a master saját, használaton kívüli SS lába felhúzó ellenállást kap, mert ha LOW szintre kerülne, a mikrovezérlő slave módba váltana.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy az órajel viszi az adatot. Valójában csak ütemez; az adat a MOSI-n és a MISO-n van.</p>" +
          THINK(`Az I²C-hez kell felhúzó ellenállás, az SPI-hez nem. Miért?`, `Mert az SPI kimenete a 0-t <strong>és</strong> az 1-et is maga állítja be. Az I²C kimenete csak lehúzni tud, az 1-et az ellenállásra bízza.`) +
          SAY(`Szinkron átvitelnél nincs START és STOP bit, és nem kell előre azonos sebességet beállítani. Az SS aktív alacsony: alacsony szinten van kiválasztva a slave. A nem kiválasztott slave MISO kimenete nagyimpedanciás, vagyis leválik a vonalról, ezért osztozhatnak rajta többen.`),
        keyPoints: ["Szinkron: közös órajel, ezért nincs START és STOP bit, és nem kell előre azonos sebességet beállítani.", "Az SS aktív alacsony: LOW = kiválasztva.", "A nem kiválasztott slave MISO-ja nagyimpedanciás.", "Más jelölések: SI, SO, CS. Egyetlen slave-nél az SS néha elhagyható."]
      },
      {
        id: "leptetoregiszter-gyuru", level: "halado", title: "Két félkör, egy gyűrű: a blokkvázlat", src: "B3; G6",
        html: STORY(`Ezt a rajzot kérik a vizsgán. Jó hír: <strong>két doboz és két nyíl</strong>. Ha a két regisztert egymás alá rajzolod, és a végeiket összekötöd, kész is a gyűrű.`) +
          `<h3>A rajz</h3>` +
          "<p>Az SPI belsejét <strong>blokkvázlattal</strong> (dobozokból és nyilakból álló rajzzal) mutatjuk be. Egyszerű blokkokból áll:</p><ul><li><strong>master:</strong> 8 bites léptetőregiszter és <strong>órajel-generátor</strong> (ez állítja elő az SCK-t);</li><li><strong>slave:</strong> 8 bites léptetőregiszter;</li><li>az <strong>SCK</strong> mindkét regisztert lépteti, az <strong>SS</strong> a slave léptetését engedélyezi.</li></ul>" +
          "<p>A bájt bal szélső, legnagyobb helyi értékű bitje az <strong>MSB</strong>, a jobb szélső, legkisebb helyi értékű bitje az <strong>LSB</strong>. A rajzon mindkét regiszter balra léptet:</p>" +
          "<ul><li>a master MSB-je a <strong>MOSI</strong>-n a slave LSB helyére lép;</li><li>a slave MSB-je a <strong>MISO</strong>-n a master LSB helyére lép.</li></ul>" +
          `<p>A két regiszter így egyetlen, <strong>2 × 8 = 16 bites körregiszter</strong>. Nyolc órajel fél kör: ennyi kell, hogy a két bájt helyet cseréljen.</p>` +
          TRY(`Lépj végig rajta, vagy írj be saját bájtokat:`) +
          THINK(`Mi történik, ha nem 8, hanem 16 órajelet adsz?`, `A gyűrű <strong>teljes kört</strong> tesz, és mindkét bájt visszakerül oda, ahonnan indult. (Ha közben senki sem írt a regiszterekbe.)`) +
          SAY(`A masterben egy nyolcbites léptetőregiszter és az órajel-generátor van, a slave-ben egy másik léptetőregiszter. A master legnagyobb bitje a MOSI-n a slave legkisebb helyére lép, a slave-é a MISO-n a masterébe. Együtt 16 bites körregisztert alkotnak, nyolc órajel után a bájtok helyet cseréltek.`),
        widget: ringWidget,
        keyPoints: ["Két 8 bites léptetőregiszter és a masterben egy órajel-generátor.", "Master MSB → MOSI → slave LSB; slave MSB → MISO → master LSB.", "Együtt 16 bites körregiszter; 8 órajel után a bájtok helyet cseréltek.", "Példa: 01010101 és 11100011 egy órajel után 10101011 és 11000110."]
      },
      {
        id: "kuldes-fogadas", level: "halado", title: "Egy átvitel, lassított felvételen", src: "B4, B5; G2 P17, P18; H2, H46",
        html: STORY(`Ha átadod a kártyát, <strong>miközben</strong> a másik épp ránéz, elmosódik. Előbb ki kell tenni, aztán meg kell várni, hogy elolvassa. Ezért van minden dobütésnek két fele: le és fel.`) +
          `<h3>Öt lépés</h3>` +
          "<p>Előkészület: a slave már az átvitel előtt a léptetőregiszterébe tölti, amit küldeni fog. Az órajel ugyanis bármikor megindulhat, és a slave nem kérhet várakozást.</p>" +
          "<ol><li>A master <strong>LOW-ra húzza</strong> a kiválasztott slave SS vonalát.</li><li>Mindkét fél <strong>kiteszi</strong> a következő bitjét: a master a MOSI-ra, a slave a MISO-ra.</li><li>Az órajel hatására mindkét fél <strong>mintát vesz</strong>, azaz beolvassa a bemenetén lévő bitet, és belépteti a regiszterébe.</li><li>A 2. és a 3. lépés <strong>nyolcszor</strong> ismétlődik.</li><li>Ha nincs több bájt, a master az SS-t <strong>HIGH-ra</strong> engedi.</li></ol>" +
          "<ul><li><strong>Küldés:</strong> a master a hasznos bájtot adja, a közben kapott bájtot figyelmen kívül hagyja.</li><li><strong>Fogadás:</strong> a master a kapott bájtot tartja meg. Közben is küld nyolc bitet, mert így jár az órajel.</li></ul>" +
          `<p>Egy órajel egy teljes impulzus, tehát <strong>két éle</strong> van. Az egyik élen történik a mintavétel, a másikon vált az adat. Így olvasáskor az adat már nyugodtan áll.</p>` +
          TRY(`Az idődiagram ezt mutatja:`) +
          THINK(`Miért nem ugyanazon az élen vált és olvas mindenki?`, `Mert akkor <strong>váltás közben</strong> olvasnának, amikor a vezeték még se nem 0, se nem 1. Fél órajelnyi nyugalom kell.`) +
          SAY(`A master alacsonyra húzza az SS-t. Mindkét fél kiteszi a következő bitjét, majd az órajel egyik élén mintát vesz, és belépteti a kapott bitet. Ez nyolcszor ismétlődik, a másik élen vált az adat. A végén az SS magasra megy. Küldéskor a kapott bájtot eldobjuk, fogadáskor megtartjuk.`),
        widget: timing(false),
        keyPoints: ["SS LOW → bit ki, mintavétel, léptetés (8-szor) → SS HIGH.", "Az órajel egyik élén mintavétel, a másikon adatváltás.", "Küldés és fogadás ugyanaz a bájtcsere; a felesleges bájtot eldobjuk.", "A slave válaszának előre készen kell lennie."]
      },
      {
        id: "kozvetlen-kivalasztas", level: "halado", title: "Külön csengő mindenkinek", src: "B6; G2 P16, P19; H3",
        html: STORY(`Megnyomod a hőmérő csengőjét. Ő felkapja a fejét, a másik kettő <strong>elengedi a vezetéket</strong>. És ha véletlenül két csengőt nyomsz meg egyszerre?`) +
          `<h3>Egy csengő szól, a többi hallgat</h3><p>Az SCK, a MOSI és a MISO minden slave-re közösen megy. A master <strong>slave-enként külön SS</strong> vonallal választ:</p>` +
          LOOP("select", `Színes vonal: a kiválasztott slave. A szaggatott MISO azt jelenti: leválasztva.`) +
          "<ul><li>Egyszerre csak <strong>egyetlen SS</strong> lehet LOW. Különben a MISO-n két kimenet ütközik.</li><li>A nem kiválasztott slave-ek MISO-ja nagyimpedanciás, ezért nem zavarnak.</li><li>Vezetékek száma N slave-nél: <strong>3\u00a0+\u00a0N</strong>, és a GND. Három slave-nél tehát 6.</li><li><strong>Előny:</strong> minden slave közvetlenül, egyetlen bájtnyi léptetéssel elérhető. <strong>Hátrány:</strong> sok slave-hez sok vezeték és sok láb kell.</li></ul>" +
          "<p><strong>Gyakori tévedés</strong>, hogy csak néhány kijelölt láb lehet SS. Valójában a master bármelyik szabad digitális kimeneti lába jó erre. A szabad lábak száma szab határt. Ha kevés a láb, egy <strong>dekóder</strong> (olyan áramkör, amely néhány bitből egyetlen kimenetet jelöl ki) vagy a daisy-chain segít.</p>" +
          TRY(`Próbáld ki, mi történik, ha két SS egyszerre LOW:`) +
          THINK(`Miért nem baj, hogy a MOSI-n mindhárman hallják az adatot?`, `Mert csak az lép vele, akinek <strong>alacsony az SS-e</strong>. A többi hallja, de nem figyel rá. A MISO-n viszont beszélni kellene, ott már baj lenne az ütközés.`) +
          SAY(`Közvetlen eszközkiválasztásnál az SCK, a MOSI és a MISO közös, slave-enként külön SS van. Egyszerre csak egy SS lehet alacsony, különben a MISO-n két kimenet ütközik. N slave-hez 3 plusz N vezeték kell és a föld. Előnye a gyors elérés, hátránya a sok vezeték.`),
        widget: directWidget,
        keyPoints: ["Közös SCK, MOSI, MISO; slave-enként külön SS.", "Egyszerre csak egy SS lehet LOW, különben ütközés van a MISO-n.", "3 + N vezeték és GND; bármely szabad kimeneti láb lehet SS."]
      },
      {
        id: "daisy-chain", level: "halado", title: "Vödrök sora: a lánc", src: "B6; G2 P20",
        html: STORY(`Három LED-kijelző, de csak négy szabad lábad van. Összekötöd őket sorban, és azt mondod: „adjátok tovább!” Az első bájt átmegy az elsőn, átmegy a másodikon, és <strong>megáll a harmadiknál</strong>.`) +
          `<h3>Kézről kézre</h3><p>Három bájtot küldesz: először az A-t, aztán a B-t, végül a C-t.</p>` +
          LOOP("chain", `Egy doboz egy nyolcbites léptetőregiszter. A bájtok 8 órajelenként lépnek egy slave-nyit.`) +
          "<p>A bekötés:</p><ul><li>a master MOSI-ja az 1. slave MOSI-jára megy;</li><li>minden slave MISO-ja a következő slave MOSI-jára;</li><li>az utolsó slave MISO-ja a master MISO-jára;</li><li>az SCK és az SS minden slave-re közös.</li></ul>" +
          "<p>A lánc így <strong>egyetlen hosszú léptetőregiszter</strong>. Három 8 bites slave-nél 3 × 8 = <strong>24 órajel</strong> kell, hogy az első bájt a 3. slave-be érjen.</p>" +
          "<ul><li>Az SS a 24 órajel alatt <strong>végig LOW</strong>.</li><li>Az <strong>elsőként küldött bájt</strong> jut a legtávolabbi slave-be.</li><li>Az SS <strong>felfutó élére</strong> minden slave átveszi a nála lévő bájtot.</li></ul>" +
          TRY(`Kövesd az A bájtot a lánc végéig:`) +
          THINK(`A 3. slave-nek szánt bájtot hányadikként kell küldeni?`, `<strong>Elsőként.</strong> Aki legelöl indul, az jut a legmesszebb. Mint a buszon: aki elsőként száll fel, az megy leghátra.`) +
          SAY(`Daisy-chain esetén minden slave MISO-ja a következő MOSI-jára megy, az utolsóé vissza a masterhez, az SCK és az SS közös. Az egész egyetlen hosszú léptetőregiszter: három slave-hez 24 órajel kell. Az elsőként küldött bájt jut a legtávolabbi slave-be, az átvétel az SS felfutó élére történik.`),
        widget: chainWidget,
        keyPoints: ["MISO → következő MOSI; az utolsó MISO a masterhez megy; SCK és SS közös.", "Egyetlen hosszú léptetőregiszter: 3 slave × 8 bit = 24 órajel.", "Az elsőként küldött bájt jut a legtávolabbi slave-be.", "Átvétel az SS felfutó élére."]
      },

      // ============================== INTENZIV
      {
        id: "olvasas-kozombos-bajt", level: "intenziv", title: "Kérdezz-felelek, egy ütem késéssel", src: "B4; G2 P18",
        html: STORY(`Megkérdezed a hőmérőt: „Hány fok van?” De mivel csak cserélni lehet, már a kérdésed közben visszakapsz valamit. Mi az? Biztosan nem a válasz, hiszen <strong>még be sem fejezted a kérdést</strong>.`) +
          `<h3>A válasz késik egy bájtot</h3>` +
          "<p>Tegyük fel, hogy a master egy memória egyik adatát akarja kiolvasni. A slave az első bájt közben még nem tudja, mit kérnek tőle. A válasz ezért nem jöhet a kérés alatt.</p>" +
          "<ol><li>A master elküldi a <strong>kérést</strong>, például egy címet. Az ezalatt kapott bájt még nem a válasz.</li><li>A slave a kért adatot a léptetőregiszterébe tölti.</li><li>A master <strong>közömbös bájtot</strong> (dummy byte) küld. A tartalma mindegy, csak az órajel miatt kell. Ezalatt jön meg a válasz.</li></ol>" +
          "<p>A közömbös bájt azért kell, mert az órajelet a master adja, és az csak akkor jár, ha a master is küld. A két bájt alatt az SS végig LOW.</p>" +
          TRY(`Kövesd a két bájtot:`) +
          THINK(`4 bájtnyi adatot kérsz egyetlen kérésbájttal. Hány bájtot kell összesen küldened?`, `<strong>Ötöt</strong>: egy kérést és négy közömböset, mert minden válaszbájthoz nyolc órajel kell.`) +
          SAY(`Olvasni csak küldéssel együtt lehet, mert az órajelet a master adja. Az első bájt a kérés, az ekkor kapott bájt még nem a válasz. A második egy közömbös bájt, ezalatt érkezik meg a kért adat. Az SS végig alacsony.`),
        widget: readWidget,
        keyPoints: ["Olvasni csak küldéssel együtt lehet, mert az órajelet a master adja.", "1. bájt: kérés. 2. bájt: közömbös, közben jön a válasz."]
      },
      {
        id: "cpol-cpha", level: "intenziv", title: "A dob négy ritmusa: CPOL és CPHA", src: "B5; G2 P17; H2",
        html: STORY(`Mindent jól kötöttél be, mégis minden bájt <strong>eggyel elcsúszva</strong> jön. A vezeték jó, a program jó. A két fél csak nem ugyanarra a dobütésre lép.`) +
          `<h3>Két beállítás, négy mód</h3>` +
          "<p>Két beállítás mondja meg, mikor kell olvasni. A masternek és a slave-nek <strong>azonos módot</strong> kell használnia.</p>" +
          "<ul><li><strong>CPOL</strong> (Clock Polarity): az órajel alapállapota, vagyis nyugalmi szintje. 0: LOW, 1: HIGH.</li><li><strong>CPHA</strong> (Clock Phase): melyik élen van a mintavétel. 0: az órajel <strong>első</strong> élén, 1: a <strong>második</strong> élén. A másik élen vált az adat.</li></ul>" +
          table(["Mód", "CPOL", "CPHA", "Mintavétel"], [["0", "0", "0", "felfutó él"], ["1", "0", "1", "lefutó él"], ["2", "1", "0", "lefutó él"], ["3", "1", "1", "felfutó él"]]) +
          "<p>Fejben: ha az órajel LOW-ról indul (CPOL = 0), az első éle felfutó. Ha HIGH-ról indul (CPOL = 1), az első éle lefutó.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy a CPHA a felfutó vagy a lefutó élt választja. Valójában az elsőt vagy a másodikat. Hogy ez az él felfutó vagy lefutó, az a CPOL-tól is függ.</p>" +
          TRY(`Válts a négy mód között, és figyeld, melyik élre esik az olvasás:`) +
          "<p>CPHA = 0 esetén az első bitnek már az első él előtt a vezetéken kell lennie, mert azon az élen már olvassák. A bitek sorrendje is beállítható: MSB vagy LSB megy elöl.</p>" +
          THINK(`CPOL = 1, CPHA = 0. Melyik élen olvas? Ne nézd a táblázatot!`, `Magasról indul, tehát az első éle <strong>lefutó</strong>. CPHA = 0: az elsőn olvas. Tehát lefutó élen, ez a 2. mód.`) +
          SAY(`A CPOL az órajel nyugalmi szintje, a CPHA azt mondja meg, hogy az első vagy a második élen van a mintavétel. Ebből négy mód adódik. A 0. és a 3. módban a felfutó, az 1. és a 2. módban a lefutó élen olvasunk. A két félnek azonos módot kell használnia.`),
        widget: timing(true),
        keyPoints: ["CPOL: az órajel nyugalmi szintje. CPHA: mintavétel az első (0) vagy a második (1) élen.", "0. és 3. mód: felfutó él; 1. és 2. mód: lefutó él.", "A master és a slave módja legyen azonos."]
      },
      {
        id: "elonyok-hatranyok", level: "intenziv", title: "Mikor SPI, és melyik bekötéssel?", src: "B1, B6; G2 P16, P19–P21; H3",
        html: STORY(`A tervező megkérdezi: „Miért SPI-t választottál, és miért nem kötötted láncba?” Két rövid mérleget kell a fejedben tartanod.`) +
          "<h3>Közvetlen kiválasztás vagy daisy-chain</h3>" +
          table(["Szempont", "Közvetlen", "Daisy-chain"], [
            ["Vezeték N slave-hez", "3 + N", "4"],
            ["Egy 8 bites slave elérése", "8 órajel", "N × 8 órajel"],
            ["SS", "slave-enként külön", "közös"],
            ["Feltétel", "elég szabad kimeneti láb vagy dekóder", "a slave a MISO-n továbbadja a beérkező biteket"],
            ["Hibás eszköz", "nem szakít meg láncot", "megszakíthatja a láncot"]
          ]) +
          "<p>A vezetékszámhoz mindkét esetben hozzájön a GND. Példa 8 darab 8 bites slave-re: közvetlenül 11 vezeték és 8 órajel, láncban 4 vezeték és 64 órajel.</p>" +
          "<ul><li><strong>Közvetlen</strong> kell, ha külön-külön, gyorsan akarjuk elérni vagy olvasni az eszközöket.</li><li><strong>Daisy-chain</strong> jó, ha sok láncba fűzhető eszköz van, kevés a láb, és főleg küldünk. Ilyen egy nagy LED-kijelző.</li></ul>" +
          "<h3>Az SPI előnyei</h3><ul><li>nagy sebesség;</li><li>full-duplex átvitel;</li><li>egyszerű felépítés; szoftverből, lábak kapcsolgatásával is megoldható, de úgy sokkal lassabb;</li><li>nincs START és STOP bit, és nem kell előre azonos sebességet beállítani a két félen, mint az UART-nál.</li></ul>" +
          "<h3>Az SPI korlátai</h3><ul><li><strong>nincs nyugtázás:</strong> a master nem kap visszajelzést, hogy a bájt megérkezett-e;</li><li><strong>nincs címzés:</strong> kiválasztó vezeték vagy lánc kell;</li><li><strong>nincs beépített hibaellenőrzés</strong>;</li><li>a slave nem kezdeményezhet, és nem lassíthatja a mastert;</li><li>rövid távolságra való.</li></ul>" +
          THINK(`Kihúzod a hőmérő csatlakozóját, a master pedig vígan küldi tovább a bájtokat. Miért nem veszi észre?`, `Mert <strong>nincs nyugtázás</strong>. A kapott „bájt” ilyenkor csupa 0 vagy csupa 1, erre a programnak kell gyanakodnia.`) +
          SAY(`Az SPI gyors, egyszerű és full-duplex. Nincs benne nyugtázás, címzés és hibaellenőrzés, és csak rövid távra való. Közvetlen kiválasztásnál 3 plusz N vezeték kell, de minden slave gyorsan elérhető. Láncban négy vezeték elég, cserébe N-szer 8 órajel kell.`),
        keyPoints: ["Közvetlen: 3 + N vezeték, gyors elérés. Lánc: 4 vezeték, N × 8 órajel.", "Lánc csak olyan slave-ekből, amelyek a MISO-n továbbadják a biteket.", "Előny: gyors, egyszerű, full-duplex.", "Korlát: nincs nyugtázás, címzés, hibaellenőrzés; rövid táv."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "B1–B6; G2 P16–P21; G6",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a játékra: <strong>a doboló</strong> (master, órajel) → <strong>oda, vissza, dob, csengő</strong> (MOSI, MISO, SCK, SS) → <strong>kártyacsere</strong> (a gyűrű) → <strong>külön csengő vagy vödrök sora</strong> (több slave).`) +
          "<p>Mondd végig hangosan, és közben rajzold le a négy ábrát. Rajzolással együtt nagyjából 7–9 perc.</p>" +
          "<h3>1. Működési elv, szinkron soros adatátvitel, master–slave kapcsolat</h3><ul><li>Az SPI <strong>szinkron, soros, full-duplex, master–slave</strong> elvű interfész, néhány centiméteres távra. Kijelzők, érzékelők, memóriák, SD-kártya csatlakozik így.</li><li><strong>Soros:</strong> a bitek egymás után mennek. <strong>Szinkron:</strong> közös órajel jelzi, mikor kell olvasni, ezért nem kell START és STOP bit, sem előre egyeztetett sebesség. Az aszinkron UART-nak nincs közös órajele.</li><li>A <strong>master</strong> indít minden átvitelt, kiválasztja a slave-et és adja az órajelet. A <strong>slave</strong> nem kezdeményezhet, és nem lassíthat.</li></ul>" +
          "<h3>2. Az interfész felépítése, a négy jel</h3><p><strong>Első rajz:</strong> master és slave négy vezetékkel és közös GND-vel.</p>" + FIG_PAIR +
          "<ul><li><strong>MOSI:</strong> adat a mastertől a slave-nek. <strong>MISO:</strong> adat a slave-től a masternek.</li><li><strong>SCK:</strong> a master órajele. Adatot nem visz, csak ütemez.</li><li><strong>SS:</strong> kiválasztás, aktív alacsony. A nem kiválasztott slave MISO-ja nagyimpedanciás.</li><li>Más nevek: SI, SO, CS. Egyetlen slave-nél az SS láb GND-re köthető, ha a slave nem igényli az SS éleit; ekkor három vezeték marad.</li></ul>" +
          "<h3>3. Full-duplex átvitel, léptetőregiszterek</h3><p><strong>Második rajz, blokkvázlat:</strong> a két léptetőregiszter körben, az órajel-generátorral.</p>" + ringPlain() +
          "<ul><li>Mindkét oldalon 8 bites léptetőregiszter van. Az SCK mindkettőt lépteti, az SS a slave-et engedélyezi.</li><li>A master MSB-je a MOSI-n a slave LSB helyére, a slave MSB-je a MISO-n a master LSB helyére lép. Ez egy 16 bites körregiszter.</li><li>Példa: 01010101 és 11100011 egy órajel után 10101011 és 11000110. <strong>Nyolc órajel után a két bájt helyet cserélt</strong>, tehát egyszerre volt adás és vétel.</li></ul>" +
          "<h3>4. Az adatküldés és az adatfogadás menete</h3><ol><li>A slave betölti a küldendő bájtját.</li><li>SS → LOW.</li><li>Mindkét fél kiteszi a következő bitjét.</li><li>Az órajel hatására mindkettő mintát vesz és léptet.</li><li>A 3–4. lépés nyolcszor ismétlődik.</li><li>SS → HIGH.</li></ol>" +
          "<ul><li><strong>Küldés:</strong> a master a közben kapott bájtot eldobja.</li><li><strong>Fogadás:</strong> a master közben közömbös (tetszőleges tartalmú) bájtot küld, mert az órajelet ő adja, és az csak küldéskor jár. Ha előbb kérni kell: az első bájt a kérés, a második közömbös, közben jön a válasz.</li><li><strong>Élek:</strong> az órajel egyik élén mintavétel, a másikon adatváltás. A CPOL az órajel nyugalmi szintje, a CPHA pedig az első (0) vagy a második (1) élt választja mintavételre. Ez négy mód, és a két félnél azonosnak kell lennie.</li></ul>" +
          "<h3>5. Több slave: közvetlen eszközkiválasztás</h3><p><strong>Harmadik rajz, kapcsolási blokkvázlat:</strong> közös SCK, MOSI, MISO és külön SS vonalak. A közös GND-t nem rajzoltuk be.</p>" + FIG_DIRECT +
          "<ul><li>Egyszerre csak egy SS lehet LOW, különben a MISO-n ütközés van.</li><li>3 + N vezeték. Bármely szabad digitális kimenet lehet SS.</li><li>Előny: közvetlen, gyors elérés. Hátrány: sok vezeték.</li></ul>" +
          "<h3>6. Több slave: daisy-chain</h3><p><strong>Negyedik rajz, kapcsolási blokkvázlat:</strong> a lánc, közös SCK és SS vonallal. A közös GND-t itt sem rajzoltuk be.</p>" + FIG_CHAIN +
          "<ul><li>Master MOSI → 1. slave; minden MISO → következő MOSI; utolsó MISO → master.</li><li>Egyetlen hosszú léptetőregiszter: 3 slave-nél 3 × 8 = 24 órajel, közben az SS végig LOW.</li><li>Az elsőként küldött bájt jut a legtávolabbi slave-be. Átvétel az SS felfutó élére.</li><li>Előny: mindig 4 vezeték. Hátrány: az egész láncot végig kell léptetni, és egy hibás eszköz megszakíthatja. Nagy LED-kijelzőhöz jó.</li></ul>" +
          "<h3>Zárómondat</h3><p>Az SPI gyors és egyszerű, mert közös órajelre két léptetőregiszter cserél bájtot. Cserébe nincs benne nyugtázás, címzés és hibaellenőrzés.</p>",
        keyPoints: ["Sorrend: elv, jelek, léptetőregiszterek, küldés–fogadás, közvetlen kiválasztás, daisy-chain.", "Négy rajz: master–slave, körregiszter, közvetlen kiválasztás, daisy-chain.", "Fejből: 8 órajel egy bájtcsere, 3 + N vezeték, 3 × 8 = 24 órajel a láncban."]
      }
    ],

    cards: [
      { level: "alap", q: "Mire való az SPI?", a: "Rövid, néhány centiméteres, gyors adatkapcsolatra a mikrovezérlő és például kijelző, érzékelő, memória vagy SD-kártya között." },
      { level: "alap", q: "Mit jelent a szinkron soros adatátvitel?", a: "Soros: a bitek egymás után mennek egy vezetéken. Szinkron: közös órajel mutatja, mikor kell a következő bitet olvasni." },
      { level: "alap", q: "Mi a master és mi a slave feladata?", a: "A master indít, kiválasztja a slave-et és adja az órajelet. A slave kiválasztva részt vesz az átvitelben, de magától nem kezdeményez." },
      { level: "alap", q: "Mi a MOSI és a MISO?", a: "MOSI: adat a mastertől a slave felé. MISO: adat a slave-től a master felé." },
      { level: "alap", q: "Mi az SCK és az SS szerepe, és melyik fél hajtja őket?", a: "SCK: órajel, ütemez. SS: kiválasztja a slave-et, ha LOW. Mindkettőt a master hajtja." },
      { level: "alap", q: "Mi a léptetőregiszter?", a: "Egymás melletti rekeszek, mindegyikben egy bit. Órajelre minden bit egy rekesszel arrébb lép: elöl kilép egy bit, hátul belép egy." },
      { level: "alap", q: "Mi történik nyolc órajel alatt?", a: "A master és a slave bájtja helyet cserél." },
      { level: "alap", q: "Mit jelent a full-duplex?", a: "Egyszerre folyik adat mindkét irányban." },
      { level: "alap", q: "Melyik két módon köthető be több slave?", a: "Közvetlen eszközkiválasztással (slave-enként külön SS) vagy daisy-chain kialakítással (lánc, közös SS)." },

      { level: "halado", q: "Miben más az aszinkron átvitel, mint az SPI?", a: "Nincs közös órajel. Az UART-nál például mindkét fél a saját óráját használja, ezért előre azonos sebességet kell beállítani rajtuk, és minden bájt elejét START, a végét STOP bit jelzi." },
      { level: "halado", q: "Mit jelent, hogy az SS aktív alacsony?", a: "LOW szinten van a slave kiválasztva, HIGH szinten nincs." },
      { level: "halado", q: "Miért osztozhat több slave egy MISO vezetéken?", a: "Mert a nem kiválasztott slave MISO kimenete nagyimpedanciás, azaz elektromosan leválik a vezetékről." },
      { level: "halado", q: "Mikor elég három vezeték?", a: "Egyetlen slave-nél, ha nem igényli az SS éleit. Ekkor az SS lába GND-re köthető, és állandóan ki van választva." },
      { level: "halado", q: "Milyen más neveik vannak az SPI jeleinek?", a: "A slave lábán a MOSI neve SI, a MISO neve SO. Az SS helyett gyakran CS (Chip Select) áll." },
      { level: "halado", q: "Milyen blokkokból áll az SPI master és slave?", a: "Master: 8 bites léptetőregiszter és órajel-generátor. Slave: 8 bites léptetőregiszter, amelynek léptetését az SS engedélyezi." },
      { level: "halado", q: "Merre mennek a bitek a körregiszterben?", a: "A master MSB-je a MOSI-n a slave LSB helyére, a slave MSB-je a MISO-n a master LSB helyére." },
      { level: "halado", q: "Master 01010101, slave 11100011. Mi lesz egy órajel után?", a: "Master: 10101011, slave: 11000110." },
      { level: "halado", q: "Mondd el egy bájt átvitelének menetét!", a: "SS LOW; mindkét fél kiteszi a bitjét; az órajelre mindkettő mintát vesz és léptet; ez nyolcszor; végül SS HIGH." },
      { level: "halado", q: "Mi történik az órajel két élén?", a: "Az egyiken mintavétel, a másikon adatváltás. Az órajel maga nem visz adatot." },
      { level: "halado", q: "Hány vezeték kell közvetlen kiválasztáshoz N slave-nél?", a: "3 + N: közös SCK, MOSI, MISO és N darab SS. Ezen felül közös GND." },
      { level: "halado", q: "Mi történik, ha két SS egyszerre LOW?", a: "Két slave hajtja a MISO-t, a kimenetek ütköznek, és a master hibás bitet olvashat." },
      { level: "halado", q: "Hogyan kell bekötni a daisy-chaint?", a: "Master MOSI → 1. slave MOSI; minden slave MISO → a következő MOSI; az utolsó MISO → master. Az SCK és az SS közös." },
      { level: "halado", q: "Hány órajel kell három 8 bites slave láncához, és hová jut az első bájt?", a: "3 × 8 = 24 órajel. Az elsőként küldött bájt a legtávolabbi, 3. slave-be jut." },
      { level: "halado", q: "Mikor veszik át a slave-ek a bájtot daisy-chainben?", a: "Az SS felfutó élére, mindegyik a nála lévő bájtot. Addig az SS végig LOW." },

      { level: "intenziv", q: "Miért kell közömbös bájt az olvasáshoz?", a: "Mert az órajelet a master adja, és az küldéssel jár együtt. Az első bájt a kérés; a második közömbös, közben jön a válasz." },
      { level: "intenziv", q: "Mit ad meg a CPOL és a CPHA?", a: "CPOL: az órajel nyugalmi szintje (0: LOW, 1: HIGH). CPHA: mintavétel az órajel első (0) vagy második (1) élén." },
      { level: "intenziv", q: "Melyik módban melyik élen van a mintavétel?", a: "0. és 3. mód: felfutó él. 1. és 2. mód: lefutó él." },
      { level: "intenziv", q: "Mikor válassz daisy-chaint?", a: "Ha sok láncba fűzhető slave van, kevés a szabad láb, és főleg küldesz, például nagy LED-kijelzőnél." },
      { level: "intenziv", q: "Mi a daisy-chain két hátránya?", a: "Egy eszközhöz is végig kell léptetni a láncot, és egy hibás eszköz megszakíthatja." },
      { level: "intenziv", q: "Mik az SPI korlátai?", a: "Nincs nyugtázás, címzés és beépített hibaellenőrzés; a slave nem kezdeményezhet és nem lassíthat; rövid távra való." },
      { level: "intenziv", q: "Melyik négy rajz kell a felelethez?", a: "Master–slave négy vezetékkel, a két léptetőregiszter körben, közvetlen kiválasztás, daisy-chain." }
    ],

    quiz: [
      { level: "alap", q: "Mire való az SCK vezeték?", options: ["A slave ezen jelzi a masternek, hogy új adata van", "Megadja az ütemet, vagyis hogy mikor kell bitet olvasni", "Kijelöli, hogy melyik slave vegyen részt az átvitelben", "A master ezen küldi el az adatbitjeit a slave felé"], answer: 1, explain: "Az SCK az órajel: ütemez. Az adat a MOSI-n és a MISO-n megy, a kiválasztás az SS dolga." },
      { level: "alap", q: "Melyik vezetéken küld adatot a slave a masternek?", options: ["MOSI", "SCK", "SS", "MISO"], answer: 3, explain: "MISO: Master Input, Slave Output, vagyis a slave ad ki, a master fogad." },
      { level: "alap", q: "Mivel kezdi a master az átvitelt egy slave-vel?", options: ["LOW szintre húzza a slave SS vonalát", "Elküldi a MOSI-n a slave sorszámát", "Megvárja a slave első órajelét az SCK-n", "Beolvassa a MISO-n, hogy a slave kész-e"], answer: 0, explain: "A LOW szintű SS jelöli ki a slave-et. Utána indul az órajel, amelyet a master ad." },
      { level: "alap", q: "Mi történik a két bájttal nyolc órajel alatt?", options: ["A master bájtja mindkét oldalra átmásolódik", "Mindkét bájt a helyén marad, fordított bitsorrendben", "Helyet cserélnek, mindkét fél a másikét kapja meg", "Összeadódnak, és az eredményt a master kapja meg"], answer: 2, explain: "Minden órajelnél egy bit megy oda, és egy jön vissza. Nyolc órajel után a két bájt helyet cserélt." },
      { level: "alap", q: "Mit jelent, hogy az SPI full-duplex?", options: ["Egyszerre két slave kap adatot a mastertől", "Egyszerre folyik adat mindkét irányban", "Felváltva folyik adat a két irányban", "Egyszerre nyolc bit megy egy irányban"], answer: 1, explain: "A master a MOSI-n küld, és ugyanazokra az órajelekre a slave a MISO-n küld." },
      { level: "alap", q: "Közvetlen eszközkiválasztásnál melyik vezetékből van slave-enként külön?", options: ["Az SCK-ból, mert külön kell ütemezni őket", "A MISO-ból, mert külön kell olvasni őket", "A MOSI-ból, mert külön kell írni őket", "Az SS-ből, mert külön kell kijelölni őket"], answer: 3, explain: "Az SCK, a MOSI és a MISO közös. A master a slave saját SS vonalával jelöli ki, melyikkel beszél." },
      { level: "alap", q: "Három slave alkot láncot (daisy-chain). Hová megy az 1. slave MISO-ja?", options: ["A 2. slave MOSI lábára", "A master MISO lábára", "A 2. slave MISO lábára", "A master MOSI lábára"], answer: 0, explain: "Láncban minden slave kimenete a következő slave bemenetére megy. A master MISO lábára az utolsó, 3. slave csatlakozik." },

      { level: "halado", q: "Miért nem kell START és STOP bit az SPI-ben?", options: ["Mert a slave előre beállítja a saját óráját", "Mert egy bájt nyolc bitje külön vezetékeken megy", "Mert a közös órajel mutatja, mikor kell olvasni", "Mert a master előre elküldi a bájtok számát"], answer: 2, explain: "Aszinkron átvitelnél a START bithez igazodik a vevő. Az SPI-ben erre a közös órajel való." },
      { level: "halado", q: "Mit csinál a MISO kimenetével egy nem kiválasztott slave?", options: ["LOW szinten tartja, hogy jelezze: nincs új adata", "Leválasztja a vezetékről, így más slave használhatja", "HIGH szinten tartja, hogy jelezze: szabad a vonal", "Kiadja rajta a MOSI-n érkező biteket a masternek"], answer: 1, explain: "A kimenet nagyimpedanciás, tehát elektromosan leválik. Ezért osztozhat több slave egy MISO vezetéken." },
      { level: "halado", q: "Mikor köthető egy slave SS lába állandóan GND-re?", options: ["Ha ő az egyetlen slave, és nem igényli az SS éleit", "Ha több slave van, és mindegyik azonos típusú", "Ha több slave van, és közös a MISO vezetékük", "Ha ő az egyetlen slave, és ő adja az órajelet"], answer: 0, explain: "GND-re kötve a slave állandóan ki van választva. Ez egyetlen slave-nél jó, feltéve, hogy nem az SS élei jelzik neki az átvitel elejét és végét." },
      { level: "halado", q: "A master regiszterében 01010101, a slave-ében 11100011 van. Mi lesz a masterben egy órajel után?", options: ["10101010", "00101010", "11000110", "10101011"], answer: 3, explain: "A master balra léptet, és a jobb szélére a slave MSB-je, az 1 lép be: 10101011. A slave-ben 11000110 lesz." },
      { level: "halado", q: "Melyik leírás igaz az SPI belső felépítésére?", options: ["A masterben van órajel-generátor, és az SCK a slave-et választja ki", "A slave-ben van órajel-generátor, és az SCK a mastert lépteti", "A masterben van órajel-generátor, és az SCK mindkét regisztert lépteti", "Mindkét félben van órajel-generátor, és az SS hangolja össze őket"], answer: 2, explain: "Az órajelet a master állítja elő. Az SCK mindkét léptetőregisztert lépteti, az SS a slave léptetését engedélyezi." },
      { level: "halado", q: "Közvetlen kiválasztásnál átvitel közben két SS egyszerre LOW. Mi a következmény?", options: ["A két kimenet ütközik a MISO-n, a bit hibás lehet", "A két slave felváltva küldi a bitjeit a MISO-n", "A master két külön bájtot olvas be nyolc órajel alatt", "A később kiválasztott slave leválik a MISO-ról"], answer: 0, explain: "Mindkét slave hajtja a közös MISO-t. Ha egyikük 0-t, másikuk 1-et ad, egymás ellen dolgoznak." },
      { level: "halado", q: "Három 8 bites slave van daisy-chainben. Hány órajel kell, hogy az első bájt a 3. slave-be érjen?", options: ["8 órajel", "11 órajel", "16 órajel", "24 órajel"], answer: 3, explain: "A lánc egyetlen hosszú léptetőregiszter: 3 × 8 = 24 órajel." },

      { level: "intenziv", q: "Négy slave van daisy-chainben, a master négy bájtot küld. Melyikbe jut az elsőként küldött bájt?", options: ["Az 1. slave-be", "A 2. slave-be", "A 4. slave-be", "A 3. slave-be"], answer: 2, explain: "Az elsőként küldött bájt végigmegy a láncon, és a legtávolabbi slave-be jut. Az utolsóként küldött marad az 1. slave-ben." },
      { level: "intenziv", q: "Miért küld a master közömbös bájtot olvasáskor?", options: ["Mert ebből tudja meg a slave, hogy mit kérnek tőle", "Mert ettől jár az órajel, amelyre a válasz megjön", "Mert ez jelzi a slave-nek, hogy vége az átvitelnek", "Mert ez nyugtázza a slave-től kapott első bájtot"], answer: 1, explain: "Az órajelet a master adja, és az küldéssel jár együtt. A kérés az előző bájtban ment el." },
      { level: "intenziv", q: "Melyik élen van a mintavétel, ha CPOL = 1 és CPHA = 0?", options: ["Az első élen, amely lefutó", "Az első élen, amely felfutó", "A második élen, amely lefutó", "A második élen, amely felfutó"], answer: 0, explain: "CPHA = 0: az első él. CPOL = 1 miatt az órajel HIGH szintről indul, tehát az első éle lefutó. Ez a 2. mód." },
      { level: "intenziv", q: "Melyik állítás igaz az SPI-re?", options: ["A slave az órajel megállításával lassíthatja a mastert", "A slave minden bájt után nyugtát küld a masternek", "A slave a saját címéről ismeri fel, hogy neki szólnak", "A slave addig vár, amíg a master átvitelt nem indít"], answer: 3, explain: "A slave nem kezdeményezhet és nem lassíthat. Az SPI-ben nincs nyugtázás és nincs címzés." },
      { level: "intenziv", q: "Tizenkét egyforma, láncba fűzhető LED-vezérlőbe csak írni kell, és kevés a szabad láb. Melyik a jó választás?", options: ["Közvetlen kiválasztás, mert így mindegyik egyszerre olvasható", "Daisy-chain, mert így négy jelvezeték elég mind a tizenkettőhöz", "Közvetlen kiválasztás, mert így összesen négy jelvezeték kell", "Daisy-chain, mert így nyolc órajellel bármelyik elérhető"], answer: 1, explain: "A teljes bekötéshez láncban 4 jelvezeték elég, a slave-ek számától függetlenül. Közvetlenül 3 + 12 = 15 kellene. A lánc ára a hosszú léptetés: 12 × 8 = 96 órajel, ha mindegyik 8 bites." },
      { level: "intenziv", q: "Melyik két módban van a mintavétel felfutó élen?", options: ["Az 1. és a 2. módban", "A 2. és a 3. módban", "A 0. és a 3. módban", "A 0. és az 1. módban"], answer: 2, explain: "0. mód: LOW-ról indul, az első él felfutó. 3. mód: HIGH-ról indul, a második él felfutó. Az 1. és a 2. módban lefutó élen van." }
    ],

    sources: ["docs/forras/NKXBP1HBNF.md: B (SPI), G1 P1–P3, G2 P16–P21, G6, H1–H3, H46, H47"]
  };
  // Keep one- and two-letter suffixes on the same line as their word ("MISO-n").
  window.STUDY_TOPICS["07"].sections.forEach(function (s) { s.html = s.html.replace(/([A-Z])-([a-zé]{1,2})(?![a-zé])/g, "$1-\u2060$2"); });
})();

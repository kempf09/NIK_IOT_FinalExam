/* Topic 06 – Soros és párhuzamos átvitel, UART. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBP1HBNF.md only (A1–A8, G1 P1–P15, G6), corrected by H52–H63.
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
  function bin(v) { return ("0000000" + v.toString(2)).slice(-8); }

  function num(x, d) { // Hungarian number: decimal comma, thousands separated from 10 000 up, real minus sign
    var p = Math.abs(x).toFixed(d || 0).split(".");
    if (p[0].length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, " ");
    return (x < 0 && +Math.abs(x).toFixed(d || 0) ? "\u2212" : "") + p.join(",");
  }
  // Keeps suffixes ("TX-et", "8N1-nél") and units ("52 µs") on one line. Touches only text between tags, never the tags.
  function nb(html) {
    return html.replace(/(^|>)[^<]+/g, function (t) {
      return t.replace(/([A-Z0-9])-([a-záéíóöőúüű]{1,10})(?![a-záéíóöőúüű])/g, "$1-\u2060$2").replace(/(µs|ms|%)-([a-zé]{1,6})/g, "$1-\u2060$2").replace(/ · /g, "\u00a0·\u00a0").replace(/(\d) \/ (\d)/g, "$1\u00a0/\u00a0$2").replace(/(\d) (\d{3})(?!\d)/g, "$1\u00a0$2").replace(/(\d) (µs|ms|MHz|%|V(?![a-z])|bájt\/s|baud)/g, "$1\u00a0$2");
    });
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t06w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t06w *{box-sizing:border-box}" +
    ".t06w .t06-g{display:grid;gap:8px;margin:8px 0}" +
    ".t06w .t06-g2{grid-template-columns:1fr 1fr}" +
    ".t06w .t06-g3{grid-template-columns:repeat(3,1fr)}" +
    ".t06w .t06-g4{grid-template-columns:repeat(4,1fr)}" +
    ".t06w button{min-height:44px;min-width:44px;padding:6px 4px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t06w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t06w button:disabled{opacity:.45;cursor:default}" +
    ".t06w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t06w [data-p]{cursor:pointer}" +
    ".t06w .t06-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t06w .t06-box p{margin:0 0 4px}" +
    ".t06w .t06-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t06w .t06-ok{color:var(--good);font-weight:700}" +
    ".t06w .t06-no{color:var(--bad);font-weight:700}" +
    ".t06w .t06-mono{font-family:monospace;font-size:15px;white-space:nowrap}" +
    ".t06w label{display:block;font-weight:600;font-size:14px}" +
    ".t06w input{display:block;width:100%;min-height:44px;font-family:monospace;font-size:17px;padding:6px 8px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);margin:4px 0 0}" +
    ".t06w input[type=range]{padding:0;border:0;background:transparent;accent-color:var(--accent)}" +
    ".t06w h4{margin:14px 0 4px;font-size:15px}" +
    ".t06w input[aria-invalid=true]{border:2px solid var(--bad)}";

  function root(el) {
    el.textContent = "";
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t06w" });
    el.appendChild(r);
    return r;
  }

  // Step player shared by every figure with time in it. The state is one integer k = 0..o.max();
  // o.draw(k, f) draws the picture (f < 1: on the way from k-1 to k), o.text(k) returns the html of the status box.
  function player(ctx, r, o) {
    var still = !!ctx.reducedMotion, k = still || o.full ? o.max() : 0, playing = false, timer = 0, raf = 0;
    var pic = h("div"), box = h("div", { class: "t06-box", "aria-live": "polite" });
    var bPlay = btn("Lejátszás", function () { touch(ctx); if (playing) pause(); else play(); });
    var bBack = btn("Vissza", function () { touch(ctx); pause(); go(k - 1); });
    var bNext = btn("Tovább", function () { touch(ctx); pause(); go(k + 1, true); });
    var bReset = btn("Elölről", function () { touch(ctx); pause(); go(0); });
    r.appendChild(pic);
    r.appendChild(h("div", { class: "t06-g t06-g2" }, [bPlay, bNext, bBack, bReset]));
    r.appendChild(box);
    function endTween() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function go(to, anim) {
      endTween();
      k = Math.max(0, Math.min(o.max(), to));
      if (o.before) o.before(k);
      box.innerHTML = nb(o.text(k));
      bBack.disabled = k === 0;
      bNext.disabled = k === o.max();
      if (o.after) o.after(k);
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
      showAll: function () { pause(); go(o.max()); },
      redraw: function () { go(k); },
      at: function () { return k; },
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
  var OK = "var(--good)", BAD = "var(--bad)", ACC = "var(--accent)", BW = B + "fill:var(--surface);";
  var COL = { START: "var(--sig3)", D: "var(--sig1)", P: "var(--sig4)", STOP: "var(--sig2)", idle: "var(--muted)" };
  function CELL(x, y, w, hh, v, col, full) { // one bit; full: solid, otherwise outlined; v "" draws an empty place
    return R(x + 0.8, y + 0.8, w - 1.6, hh - 1.6, v === "" ? "var(--border)" : col, v === "" ? "var(--bg)" : full ? col : "var(--surface)", 2, 1.5) +
      (v === "" ? "" : T(x + w / 2, y + hh / 2 + 4.6, v, full ? BW : B + "fill:" + col + ";"));
  }
  function LAMP(x, y, on, s, col) { // a flag: filled circle = on
    return '<circle cx="' + x + '" cy="' + y + '" r="6" style="fill:' + (on ? col || OK : "var(--bg)") + ";stroke:" + (on ? col || OK : "var(--muted)") + ';stroke-width:2"/>' + T(x + 12, y + 4.6, s, on ? B : MUT, "start");
  }
  // Signal line. lv: list of [level, width in slots]
  function WAVE(lv, x0, u, yH, yL, col, w) {
    var x = x0, p = [], last = null;
    lv.forEach(function (q) {
      var y = q[0] ? yH : yL;
      if (y !== last) p.push(x.toFixed(1) + "," + y);
      x += q[1] * u; p.push(x.toFixed(1) + "," + y); last = y;
    });
    return L(p.join(" "), col, w || 2.5);
  }
  function lsb(v) { var a = []; for (var i = 0; i < 8; i++) a.push(v >> i & 1); return a; } // line order: D0 first
  function ones(v) { return lsb(v).reduce(function (a, b) { return a + b; }, 0); }
  function VL(x, y1, y2, col, w, extra) { return L(x.toFixed(1) + "," + y1 + " " + x.toFixed(1) + "," + y2, col, w, extra); }
  var A = 65; // "A" = 01000001

  // ---------------------------------------------------------------- figure: parallel versus serial (alap)
  function drawRace(k, f) {
    var bits = lsb(A), s = "", i, y, x, CW = 17, end = f >= 1, t = k ? k - 1 + f : 0;
    s += T(6, 18, "Párhuzamos: 8 adatvezeték", B, "start") + T(6, 218, "Soros: 1 adatvezeték", B, "start");
    s += T(23, 37, "adó", MUT) + T(317, 37, "vevő", MUT) + T(74, 236, "adó", MUT) + T(266, 236, "vevő", MUT);
    for (i = 0; i < 8; i++) {
      y = 43 + i * 19;
      s += L("40," + (y + 9.5) + " 291," + (y + 9.5), "var(--muted)", 1.5) + HEAD(300, y + 9.5, "r", "var(--muted)");
      s += CELL(6, y, 34, 19, k === 0 ? "D" + i : "", COL.D, true) + CELL(300, y, 34, 19, k > 1 || (k === 1 && end) ? "D" + i : "", COL.D, true);
      if (k === 1 && !end) s += CELL(6 + 294 * f, y, 34, 19, "D" + i, COL.D, true);
    }
    s += L("142,255 189,255", "var(--muted)", 1.5) + HEAD(198, 255, "r", "var(--muted)");
    for (i = 7; i >= 0; i--) {
      x = 6 + (7 - i) * CW;
      s += CELL(x, 242, CW, 26, i >= k ? i : "", COL.STOP, true) + CELL(x + 192, 242, CW, 26, i < k - 1 || (i === k - 1 && end) ? i : "", COL.STOP, true);
    }
    if (k && !end) s += CELL(6 + (8 - k) * CW + 192 * f, 242, CW, 26, k - 1, COL.STOP, true);
    s += R(6, 284, 328, 20, "var(--border)", "var(--bg)", 4, 1.5) + '<rect x="6" y="284" width="' + (41 * t).toFixed(1) + '" height="20" rx="4" style="fill:var(--accent);opacity:.55"/>';
    for (i = 1; i < 8; i++) s += L((6 + 41 * i) + ",284 " + (6 + 41 * i) + ",304", "var(--border)", 1);
    s += T(6, 320, "0", MUT, "start") + T(47, 320, "1 µs", k ? B : MUT) + T(334, 320, "8 µs", k === 8 ? B : MUT, "end");
    return svg(326, "Egy bájt átvitele: párhuzamosan mind a nyolc bit az első mikroszekundumban átér, sorosan bitenként, nyolc mikroszekundum alatt", s);
  }
  function raceWidget(el, ctx) {
    var r = root(el), pl = player(ctx, r, {
      max: function () { return 8; }, ms: 800, every: 1150, draw: drawRace,
      text: function (k) {
        if (!k) return "<p><strong>Indulás:</strong> ugyanaz a bájt vár mindkét adónál. A bitek neve D0, D1 … D7; a soros sorban csak a sorszámuk látszik.</p>";
        return "<p><strong>" + k + " µs:</strong> " + (k === 1 ? "párhuzamosan <strong>mind a nyolc bit átért</strong>, sorosan még csak az első, a D0." : k < 8 ? "sorosan " + k + " bit ért át." : "sorosan is átért a teljes bájt.") + "</p>" +
          (k === 8 ? '<p class="t06-ok">Ugyanaz a bájt: párhuzamosan 1 µs, sorosan 8 µs.</p>' : k > 1 ? "<p>A párhuzamos bájt az 1. µs vége óta kész.</p>" : "");
      }
    });
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: common clock versus own clock (alap)
  function figClocks() {
    var b = lsb(A), x0 = 62, u = 26, s = "", i, x, ck = [[0, 0.5]];
    s += T(4, 16, "Szinkron: közös órajel", B, "start");
    for (i = 0; i < 8; i++) ck.push([1, 0.5], [0, 0.5]);
    s += T(4, 47, "órajel", B + "fill:var(--sig4);", "start") + T(4, 87, "adat", B + "fill:var(--sig1);", "start");
    s += WAVE(ck, x0, u, 32, 52, "var(--sig4)") + WAVE(b.map(function (v) { return [v, 1]; }), x0, u, 72, 92, "var(--sig1)");
    for (i = 0; i < 8; i++) {
      x = x0 + (i + 0.5) * u;
      s += VL(x, 55, 96, OK, 1.2, "stroke-dasharray:3 3;") + DOT(x, b[i] ? 72 : 92, OK) + T(x, 110, b[i], B);
    }
    s += T(4, 146, "Aszinkron: nincs órajelvezeték", B, "start") + T(4, 187, "adat", B + "fill:var(--sig1);", "start");
    s += WAVE([[1, 0.4], [0, 1]].concat(b.map(function (v) { return [v, 1]; }), [[1, 0.8]]), 38, u, 172, 192, "var(--sig1)");
    x = 38 + 0.4 * u;
    s += T(x + u / 2, 164, "START", B + "fill:var(--sig3);");
    for (i = 0; i < 8; i++) s += DOT(x + (i + 1.5) * u, b[i] ? 172 : 192, OK) + T(x + (i + 1.5) * u, 210, b[i], B);
    s += T(170, 230, "a vevő a saját óráját nézi", B + "fill:var(--good);");
    return svg(238, "Felül szinkron átvitel órajellel és adattal, alul aszinkron átvitel egyetlen adatvezetékkel és START bittel", s);
  }

  // ---------------------------------------------------------------- figure: connecting two devices
  var PINS = ["TX", "RX", "GND"], PY = [66, 124, 182], WC = ["var(--sig1)", "var(--sig2)", "var(--muted)"], GOOD = [1, 0, 2];
  function drawLink(w, sel, det) { // w[left pin] = right pin or -1
    var s = R(6, 14, 92, 200) + R(242, 14, 92, 200) + T(52, 36, "1. eszköz", B) + T(288, 36, "2. eszköz", B);
    w.forEach(function (j, i) {
      if (j < 0) return;
      var ok = GOOD[i] === j, y1 = PY[i], y2 = PY[j], c = !ok ? BAD : i === 0 ? WC[0] : i === 1 ? WC[1] : WC[2], d = Math.sqrt(144 * 144 + (y2 - y1) * (y2 - y1)), ux = 144 / d, uy = (y2 - y1) / d;
      var ax = ok && i === 1 ? 98 + 7 * ux : 98, ay = ok && i === 1 ? y1 + 7 * uy : y1, bx = ok && i === 0 ? 242 - 7 * ux : 242, by = ok && i === 0 ? y2 - 7 * uy : y2;
      s += L(ax.toFixed(1) + "," + ay.toFixed(1) + " " + bx.toFixed(1) + "," + by.toFixed(1), c, 3, ok ? "" : "stroke-dasharray:6 5;");
      if (ok && i === 0) s += HEADA(242, y2, 144, y2 - y1, c);
      if (ok && i === 1) s += HEADA(98, y1, -144, y1 - y2, c);
    });
    [0, 1].forEach(function (side) {
      PINS.forEach(function (p, i) {
        var x = side ? 242 : 98, on = sel && sel[0] === side && sel[1] === i, m = side ? "start" : "end", tx = side ? x + 10 : x - 10;
        s += '<g data-p="' + side + i + '"><rect x="' + (side ? 242 : 6) + '" y="' + (PY[i] - 29) + '" width="92" height="58" rx="6" style="fill:' + (on ? ACC : "transparent") + (on ? ";opacity:.25" : "") + '"/>';
        s += '<circle cx="' + x + '" cy="' + PY[i] + '" r="' + (on ? 6 : 4) + '" style="fill:' + (on ? ACC : "var(--text)") + '"/>' + T(tx, PY[i] + 5, p, B, m) + "</g>";
        if (det && i < 2) s += T(side ? 328 : 12, PY[i] + 5, i ? "vesz" : "ad", MUT, side ? "end" : "start");
      });
    });
    return svg(220, "Két eszköz TX, RX és GND lábbal" + (w.join() === GOOD.join() ? "; TX és RX keresztben, a GND közös" : ""), s);
  }
  function HEADA(x, y, dx, dy, col) { // arrowhead along any direction
    var a = Math.atan2(dy, dx);
    function p(d) { return (x - 11 * Math.cos(a + d)).toFixed(1) + "," + (y - 11 * Math.sin(a + d)).toFixed(1); }
    return '<polygon points="' + x + "," + y + " " + p(0.45) + " " + p(-0.45) + '" style="fill:' + col + '"/>';
  }
  function linkText(w, sel) {
    var a = [], n = 0, one = w[0] === 1, two = w[1] === 0, gnd = w[2] === 2, all = one && two && gnd;
    w.forEach(function (j, i) {
      if (j < 0) return;
      n++;
      if (GOOD[i] === j) return;
      if (i === j) a.push(i === 0 ? "TX és TX: két kimenet hajtja ugyanazt a vezetéket, és egyik sem jut el egy RX-hez." : "RX és RX: mindkettő csak figyel, senki sem küld rajta.");
      else a.push("A GND-re nem szabad " + (i === 0 || j === 0 ? "TX-et" : "RX-et") + " kötni: a GND nem jelvezeték.");
    });
    a = a.filter(function (x, i) { return a.indexOf(x) === i; });
    var s = sel ? "<p><strong>Kiválasztva:</strong> " + (sel[0] ? "a 2." : "az 1.") + " eszköz " + PINS[sel[1]] + " lába. Most koppints a másik eszköz egyik lábára.</p>" : "";
    if (!n) return s + "<p>Még nincs vezeték. Kösd össze a két eszközt!</p>";
    if (all) return s + '<p class="t06-ok">Jó a bekötés.</p><p>Mindkét TX a másik eszköz RX lábára megy, és a GND közös. Mindkét irányban mehet adat.</p>';
    if (a.length) s += '<p class="t06-no">Hibás vezeték:</p><p>' + a.join("</p><p>") + "</p>";
    else if (!gnd) s += '<p class="t06-no">Hiányzik a közös GND.</p><p>A vevő a feszültséget a saját GND-jéhez méri. Közös GND nélkül nincs közös viszonyítási pont, ezért az átvitel nem megbízható.</p>';
    if (gnd && !a.length) s += one || two ? "<p><strong>Csak az egyik irány működik:</strong> " + (one ? "az 1. eszköz küldhet a 2.-nak, de választ nem kaphat." : "a 2. eszköz küldhet az 1.-nek, de választ nem kaphat.") + "</p>" : "<p>A GND közös, de adatvezeték még nincs.</p>";
    return s;
  }
  function linkWidget(el, ctx) {
    var r = root(el), w = [-1, -1, -1], sel = null, bs = [[], []];
    var pic = h("div", { onclick: function (e) {
      var g = e.target.closest ? e.target.closest("[data-p]") : null;
      if (g) { var p = g.getAttribute("data-p"); tap(+p[0], +p[1]); }
    } });
    r.appendChild(pic);
    var grid = h("div", { class: "t06-g t06-g2", role: "group", "aria-label": "Lábak" });
    [0, 1, 2].forEach(function (i) { [0, 1].forEach(function (side) { var b = btn((side + 1) + ". eszköz " + PINS[i], function () { tap(side, i); }); bs[side].push(b); grid.appendChild(b); }); });
    r.appendChild(grid);
    var box = h("div", { class: "t06-box", "aria-live": "polite" });
    r.appendChild(box);
    r.appendChild(h("div", { class: "t06-g t06-g2" }, [
      btn("Jó bekötés", function () { touch(ctx); w = GOOD.slice(); sel = null; draw(); }),
      btn("Vezetékek törlése", function () { touch(ctx); w = [-1, -1, -1]; sel = null; draw(); })]));
    r.appendChild(h("p", { class: "t06-note", text: "Egy láb a képen és a gombokkal is kiválasztható. Két összekötött lábra koppintva a vezeték eltűnik. Szaggatott piros vonal: hibás vezeték." }));
    function tap(side, i) {
      touch(ctx);
      if (sel && sel[0] === side) sel = sel[1] === i ? null : [side, i];
      else if (!sel) sel = [side, i];
      else {
        var a = side ? sel[1] : i, b = side ? i : sel[1];
        if (w[a] === b) w[a] = -1;
        else { w = w.map(function (x) { return x === b ? -1 : x; }); w[a] = b; }
        sel = null;
      }
      draw();
    }
    function draw() {
      pic.innerHTML = drawLink(w, sel);
      bs.forEach(function (q, side) { q.forEach(function (b, i) { press(b, !!sel && sel[0] === side && sel[1] === i); }); });
      box.innerHTML = nb(linkText(w, sel));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- figure: the frame as a timing diagram
  // o: v byte, par null | 0 | 1, stops, upto (slots shown) or undefined, marks, time, flags: list of 0 empty, 1 sent, 2 received
  function drawFrame(o) {
    var x0 = 22, u = 23.6, lead = 1.1, s = "", b = lsb(o.v), names = ["START"], lv = [0], i, x, y;
    b.forEach(function (v, j) { names.push("D" + j); lv.push(v); });
    if (o.par !== null) { names.push("P"); lv.push(o.par); }
    for (i = 0; i < o.stops; i++) { names.push("STOP"); lv.push(1); }
    var n = names.length, shown = o.upto === undefined ? n : o.upto, xs = x0 + lead * u, xe = xs + n * u, yv = 90;
    names.forEach(function (q, j) {
      x = xs + j * u;
      var c = COL[q[0] === "D" ? "D" : q], on = j < shown;
      s += '<rect x="' + x.toFixed(1) + '" y="36" width="' + u + '" height="40" style="fill:' + c + ";opacity:" + (on ? 0.16 : 0.05) + '"/>';
      if (q === "START") s += T(x + u / 2, 15, q, B + "fill:" + c + ";");
      else if (q === "STOP") { if (j === n - o.stops) s += T(x + u * o.stops / 2, 15, o.stops === 2 ? "2 STOP" : q, B + "fill:" + c + ";"); }
      else s += T(x + u / 2, 31, q, B + "fill:" + c + ";");
      if (on) s += T(x + u / 2, yv, lv[j], B);
    });
    for (i = 0; i <= n; i++) s += VL(xs + i * u, 36, 76, "var(--muted)", 1, "stroke-dasharray:2 3;");
    s += T(4, 47, "1", MUT, "start") + T(4, 77, "0", MUT, "start");
    s += WAVE([[1, lead]].concat(lv.slice(0, shown).map(function (v) { return [v, 1]; }), shown === n ? [[1, (336 - xe) / u]] : []), x0, u, 42, 72, "var(--text)", 3);
    if (o.marks) for (i = 0; i < n; i++) s += DOT((xs + (i + 0.5) * u).toFixed(1), lv[i] ? 42 : 72, OK);
    y = 96;
    if (o.time) {
      x = xs + 2 * u;
      s += VL(x, 95, 109, "var(--text)", 1.5) + VL(x + u, 95, 109, "var(--text)", 1.5) + L((x - 14) + ",102 " + (x - 8) + ",102", "var(--text)", 1.5) + HEAD(x, 102, "r") + L((x + u + 8) + ",102 " + (x + u + 14) + ",102", "var(--text)", 1.5) + HEAD(x + u, 102, "l") + T(x + u + 20, 107, "1 bitidő", B, "start");
      y = 114;
    }
    (o.flags || []).forEach(function (q) {
      var up = [xs, xe, xe - u / 2][q], end = (336 - x0) / u, a;
      s += T(x0, y + 14, ["adóregiszter üres", "küldés befejeződött", "vett bájt kész"][q], B, "start");
      if (q === 0) a = [[1, 0.5], [0, lead - 0.5], [1, end - lead]];
      else { var t = (up - x0) / u; a = [[0, t], [1, end - t]]; }
      s += WAVE(a, x0, u, y + 21, y + 37, OK, 2.5) + VL(up, 95, y + 37, OK, 1, "stroke-dasharray:3 3;");
      y += 40;
    });
    return svg(y + 4, "Idődiagram: nyugalmi 1, START 0, D0-tól D7-ig az adatbitek" + (o.par !== null ? ", paritásbit" : "") + ", STOP 1", s);
  }
  function charName(v) { return v === 32 ? "szóköz" : v > 32 && v < 127 ? "„" + String.fromCharCode(v) + "”" : "nincs hozzá látható karakter"; }
  var FMT = [["8N1", null, 1], ["8E1", 0, 1], ["8O1", 1, 1], ["8N2", null, 2]];
  function parity(v, odd) { return (ones(v) + odd) % 2; }
  function frameWidget(el, ctx) {
    var r = root(el), v = A, m = 0, pl = null, err = h("p", { class: "t06-no", role: "status" });
    var iC = h("input", { type: "text", value: "A", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    var iB = h("input", { type: "text", inputmode: "numeric", maxlength: 8, value: bin(A), autocomplete: "off", spellcheck: "false" });
    function bad(i, x) { i.setAttribute("aria-invalid", x ? "true" : "false"); }
    function put(x, from) {
      v = x; bad(iC, false); bad(iB, false); err.textContent = "";
      if (from !== iB) iB.value = bin(v);
      if (from !== iC) iC.value = v >= 32 && v < 127 ? String.fromCharCode(v) : "";
      touch(ctx); pl.showAll();
    }
    iC.addEventListener("input", function () {
      var t = iC.value.slice(-1), c = t ? t.charCodeAt(0) : 0;
      if (iC.value.length > 1) iC.value = t;
      if (c >= 32 && c < 127) { put(c, iC); return; }
      bad(iC, true); err.textContent = "Egy ékezet nélküli betűt, számjegyet vagy írásjelet írj be. Az ábra addig az utolsó jó bájtot mutatja.";
    });
    iB.addEventListener("input", function () {
      if (/^[01]{8}$/.test(iB.value)) { put(parseInt(iB.value, 2), iB); return; }
      bad(iB, true); err.textContent = "Pontosan nyolc jegy kell, mindegyik 0 vagy 1. Az ábra addig az utolsó jó bájtot mutatja.";
    });
    r.appendChild(h("div", { class: "t06-g t06-g2" }, [h("label", {}, ["Karakter", iC]), h("label", {}, ["Bitek, D7 … D0", iB])]));
    r.appendChild(err);
    var row = h("div", { class: "t06-g t06-g4", role: "group", "aria-label": "Formátum" });
    var bs = FMT.map(function (q, i) { var b = btn(q[0], function () { m = i; upd(); touch(ctx); pl.showAll(); }); row.appendChild(b); return b; });
    r.appendChild(row);
    function upd() { bs.forEach(function (b, i) { press(b, i === m); }); }
    function par() { return FMT[m][1] === null ? null : parity(v, FMT[m][1]); }
    function len() { return 9 + (FMT[m][1] === null ? 0 : 1) + FMT[m][2]; }
    upd();
    pl = player(ctx, r, {
      full: true, max: len, ms: 0, every: 900,
      draw: function (k) { return drawFrame({ v: v, par: par(), stops: FMT[m][2], upto: k }); },
      text: function (k) {
        var p = par(), n = len(), s;
        if (k === 0) s = "<strong>Nyugalom:</strong> a vonal 1.";
        else if (k === 1) s = "<strong>START:</strong> 0. Az 1 → 0 él jelzi a keret kezdetét.";
        else if (k < 10) s = "<strong>D" + (k - 2) + ":</strong> " + lsb(v)[k - 2] + "." + (k === 2 ? " A legkisebb helyi értékű bit megy elöl." : k === 9 ? " Ez az utolsó adatbit." : "");
        else if (p !== null && k === 10) s = "<strong>Paritásbit:</strong> " + p + ".";
        else if (k < n) s = "<strong>1. STOP bit:</strong> 1.";
        else s = "<strong>STOP:</strong> 1. A keret kész, " + n + " bit. Utána a vonal 1 marad, vagy rögtön jöhet a következő START.";
        s = "<p>" + s + "</p><p>" + (v === 32 ? "Szóköz" : v > 32 && v < 127 ? "Karakter: " + charName(v).replace(/&/g, "&amp;").replace(/</g, "&lt;") : "Ehhez a bájthoz nem tartozik látható karakter") + '. Bájt: <span class="t06-mono">' + bin(v) + "</span></p>";
        if (p === null) return s + "<p>Paritásbit nincs." + (FMT[m][2] === 2 ? " Két STOP bit van." : "") + "</p>";
        return s + "<p>" + (FMT[m][1] ? "Páratlan" : "Páros") + " paritás: az adatban " + ones(v) + " darab egyes van, ezért a paritásbit " + p + ". Így az egyesek száma összesen " + (ones(v) + p) + ".</p>";
      }
    });
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: the way of a byte (alap)
  function figWay() {
    var s = R(4, 24, 134, 176) + R(202, 24, 134, 176), c = "var(--sig1)";
    s += T(71, 16, "1. eszköz küld", B) + T(269, 16, "2. eszköz fogad", B);
    function reg(x, y, a) { return R(x, y, 118, 30, "var(--text)", "var(--bg)", 4, 1.5) + T(x + 59, y + 20, a, B); }
    s += T(71, 44, "a program írja", MUT) + T(269, 44, "a program olvassa", MUT);
    s += L("71,49 71,58", "var(--text)") + HEAD(71, 67, "d") + L("269,67 269,58", "var(--text)") + HEAD(269, 49, "u");
    s += reg(12, 67, "adóregiszter") + reg(210, 67, "vevőregiszter") + reg(12, 151, "léptetőregiszter") + reg(210, 151, "léptetőregiszter");
    [40, 71, 102].forEach(function (x) { s += L(x + ",97 " + x + ",142", c) + HEAD(x, 151, "d", c) + L((x + 198) + ",151 " + (x + 198) + ",106", c) + HEAD(x + 198, 97, "u", c); });
    s += R(18, 112, 106, 20, "var(--surface)", "var(--surface)", 0, 1) + T(71, 127, "8 bit egyszerre", MUT) + R(216, 112, 106, 20, "var(--surface)", "var(--surface)", 0, 1) + T(269, 127, "8 bit egyszerre", MUT);
    s += L("130,166 201,166", c, 3) + HEAD(210, 166, "r", c) + T(156, 158, "TX", B + "fill:var(--sig1);") + T(187, 158, "RX", B + "fill:var(--sig1);") + T(170, 186, "bitek", MUT) + T(170, 200, "egymás", MUT) + T(170, 214, "után", MUT);
    return svg(220, "Blokkvázlat: adóregiszter, léptetőregiszter, vezeték, léptetőregiszter, vevőregiszter", s);
  }

  // ---------------------------------------------------------------- figure: inside the UART
  function REG(x, y, w, hh, a, col) { // block with one or two text lines
    var t = [].concat(a), s = R(x, y, w, hh, col || "var(--text)", "var(--bg)", 5, 1.8);
    t.forEach(function (q, i) { s += T(x + w / 2, y + hh / 2 + 4.6 + (i - (t.length - 1) / 2) * 15, q, t.length > 1 && q[0] === "(" ? MUT : B); });
    return s;
  }
  function ARR(pts, d, col, w) { // arrow; the last point is the tip
    var p = pts.split(" "), e = p[p.length - 1].split(","), q = { r: [-7, 0], l: [7, 0], u: [0, 7], d: [0, -7] }[d];
    p[p.length - 1] = (+e[0] + q[0]) + "," + (+e[1] + q[1]);
    return L(p.join(" "), col, w || 2) + HEAD(+e[0], +e[1], d, col);
  }
  var CT = "var(--sig1)", CR = "var(--sig2)", CK = "var(--sig4)";
  function figInside() {
    var s = R(6, 4, 328, 26, "var(--muted)", "var(--surface)", 4, 1.5) + T(170, 22, "adatbusz (a processzorhoz)", B);
    s += R(4, 48, 104, 219, CT, "transparent", 8, 1.5) + R(232, 48, 104, 219, CR, "transparent", 8, 1.5);
    s += T(12, 243, "adó-", B + "fill:" + CT + ";", "start") + T(12, 258, "egység", B + "fill:" + CT + ";", "start") + T(240, 243, "vevő-", B + "fill:" + CR + ";", "start") + T(240, 258, "egység", B + "fill:" + CR + ";", "start");
    s += REG(12, 60, 88, 40, ["adó-", "regiszter"]) + REG(12, 126, 88, 40, ["léptető-", "regiszter"]) + REG(240, 60, 88, 40, ["vevő-", "regiszter"]) + REG(240, 126, 88, 40, ["léptető-", "regiszter"]) + REG(240, 192, 88, 36, ["mintavevő"]);
    s += REG(122, 60, 96, 56, ["vezérlő- és", "állapot-", "regiszterek"]) + REG(122, 140, 96, 40, ["baud rate", "generátor"], CK);
    s += ARR("56,30 56,60", "d", CT) + ARR("56,100 56,126", "d", CT) + ARR("84,166 84,284", "d", CT, 3) + T(84, 300, "TX", B + "fill:" + CT + ";");
    s += ARR("312,284 312,228", "u", CR, 3) + T(312, 300, "RX", B + "fill:" + CR + ";") + ARR("284,192 284,166", "u", CR) + ARR("284,126 284,100", "u", CR) + ARR("284,60 284,30", "u", CR);
    s += L("170,37 170,53", "var(--text)", 2) + HEAD(170, 30, "u") + HEAD(170, 60, "d");
    s += ARR("122,150 100,150", "l", CK) + ARR("218,150 240,150", "r", CK) + ARR("218,170 228,170 228,210 240,210", "r", CK) + ARR("170,214 170,180", "u", CK) + T(170, 230, "rendszer-", MUT) + T(170, 245, "órajel", MUT);
    return svg(306, "Az UART blokkvázlata: adóegység, vevőegység, baud rate generátor, vezérlő- és állapotregiszterek közös adatbuszon", s);
  }
  function figDirs() {
    var s = "";
    [["szimplex", "csak egy irány"], ["félduplex", "két irány, felváltva"], ["full-duplex", "két irány egyszerre"]].forEach(function (q, i) {
      var y = 8 + i * 54;
      s += T(4, y + 14, q[0], B, "start") + T(4, y + 31, q[1], MUT, "start") + R(160, y, 34, 34) + R(300, y, 34, 34) + T(177, y + 22, "1.", B) + T(317, y + 22, "2.", B);
      if (i !== 1) s += ARR("194," + (y + (i ? 10 : 17)) + " 300," + (y + (i ? 10 : 17)), "r", CT, 2.5);
      if (i === 2) s += ARR("300," + (y + 25) + " 194," + (y + 25), "l", CR, 2.5);
      if (i === 1) s += L("201," + (y + 17) + " 293," + (y + 17), "var(--text)", 2.5) + HEAD(300, y + 17, "r") + HEAD(194, y + 17, "l");
    });
    return svg(156, "Szimplex: egy nyíl. Félduplex: egy vezeték két irányban felváltva. Full-duplex: két ellentétes nyíl", s);
  }

  // ---------------------------------------------------------------- figure: when the receiver looks at the line
  function figSample() {
    var u = 92, x0 = 6, e = x0 + 0.42 * u, s = "", i, x, v = [0, 1, 0];
    ["START", "D0", "D1"].forEach(function (q, j) { s += T(e + (j + 0.5) * u, 16, q, B + "fill:" + (j ? COL.D : COL.START) + ";"); });
    for (i = 0; i < 4; i++) s += VL(e + i * u, 24, 84, "var(--muted)", 1, "stroke-dasharray:2 3;");
    s += WAVE([[1, 0.42], [0, 1], [1, 1], [0, 1]], x0, u, 32, 76, "var(--text)", 3);
    v.forEach(function (q, j) { x = e + (j + 0.5) * u; s += VL(x, 76, 122, OK, 1.5, "stroke-dasharray:3 3;") + DOT(x, q ? 32 : 76, OK); });
    s += VL(e, 84, 122, "var(--sig3)", 1.5, "stroke-dasharray:3 3;");
    function dim(a, b, t) { return L((a + 8) + ",108 " + (b - 8) + ",108", "var(--text)", 1.5) + HEAD(a, 108, "l") + HEAD(b, 108, "r") + T((a + b) / 2, 101, t, B); }
    s += dim(e, e + u / 2, "52 µs") + dim(e + u / 2, e + 1.5 * u, "104 µs") + dim(e + 1.5 * u, e + 2.5 * u, "104 µs");
    s += T(e, 138, "él", B + "fill:var(--sig3);") + T(e + u / 2, 138, "még 0?", B + "fill:var(--good);") + T(e + 1.5 * u, 138, "D0 = 1", B + "fill:var(--good);") + T(e + 2.5 * u, 138, "D1 = 0", B + "fill:var(--good);");
    return svg(146, "Mintavétel 9600 baudon: az él után 52 mikroszekundummal a START közepén, majd 104 mikroszekundumonként", s);
  }

  // ---------------------------------------------------------------- figure: baud calculator
  var RATES = [4800, 9600, 19200, 38400, 57600, 115200];
  function sig3(x) { return x >= 1000 ? num(x) : x >= 100 ? num(x, 1) : x >= 10 ? num(x, 1) : num(x, 2); }
  function calcWidget(el, ctx) {
    var r = root(el), b = 1, m = 0, pic = h("div"), box = h("div", { class: "t06-box", "aria-live": "polite" });
    var g1 = h("div", { class: "t06-g t06-g3", role: "group", "aria-label": "Baud rate" }), g2 = h("div", { class: "t06-g t06-g4", role: "group", "aria-label": "Formátum" });
    var b1 = RATES.map(function (q, i) { var x = btn(num(q), function () { touch(ctx); b = i; draw(); }); g1.appendChild(x); return x; });
    var b2 = FMT.map(function (q, i) { var x = btn(q[0], function () { touch(ctx); m = i; draw(); }); g2.appendChild(x); return x; });
    [g1, g2, pic, box].forEach(function (x) { r.appendChild(x); });
    function draw() {
      b1.forEach(function (x, i) { press(x, i === b); }); b2.forEach(function (x, i) { press(x, i === m); });
      var n = 9 + (FMT[m][1] === null ? 0 : 1) + FMT[m][2], rate = RATES[b], bit = 1e6 / rate, fr = n * bit, by = rate / n, w = 328 / 11, s = "", i, c, q, exact = rate % n === 0;
      for (i = 0; i < n; i++) {
        q = i === 0 ? "START" : i < 9 ? "D" : FMT[m][1] !== null && i === 9 ? "P" : "STOP"; c = COL[q];
        s += CELL(6 + i * w, 22, w, 28, q === "D" ? "D" + (i - 1) : q === "P" ? "P" : q === "START" ? "0" : "1", c, q === "D");
      }
      s += T(6, 15, "START", B + "fill:" + COL.START + ";", "start") + T(6 + 5 * w, 15, "8 hasznos bit", B + "fill:" + COL.D + ";") + T(6 + (n - FMT[m][2] / 2) * w, 15, "STOP", B + "fill:" + COL.STOP + ";");
      var xe = 6 + n * w;
      s += L("14,64 " + (xe - 8).toFixed(1) + ",64", "var(--text)", 1.5) + HEAD(6, 64, "l") + HEAD(+xe.toFixed(1), 64, "r") + T((6 + xe) / 2, 81, "keretidő: " + n + " bitidő", B);
      pic.innerHTML = svg(88, "A keret bitjei: 8 hasznos bit, összesen " + n + " bit", s);
      box.innerHTML = nb("<p><strong>Bitidő:</strong> 1 / " + num(rate) + " s " + "≈ " + sig3(bit) + " µs</p><p><strong>Keretidő:</strong> " + n + " bitidő ≈ " + (fr >= 1000 ? num(fr / 1000, 2) + " ms" : sig3(fr) + " µs") + "</p><p><strong>Hasznos adat:</strong> " + num(rate) + " / " + n + (exact ? " = " : " ≈ ") + num(by) + " bájt/s</p><p>A keret bitjeinek " + (n === 10 ? "80 %-a" : "kb. 73 %-a") + " adat.</p>");
    }
    r.appendChild(h("p", { class: "t06-note", text: "A bájt/s érték akkor igaz, ha a keretek szünet nélkül követik egymást." }));
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- figure: transmitter, block diagram
  function figTx() {
    var s = "";
    s += T(6, 28, "adatbusz", MUT, "start") + ARR("6,40 92,40", "r", "var(--text)") + REG(92, 22, 118, 36, "adóregiszter", CT);
    s += REG(246, 16, 90, 48, ["paritás-", "képző"], CT) + ARR("210,40 246,40", "r", CT);
    s += ARR("132,58 132,118", "d", CT, 3) + T(124, 82, "8 bit", MUT, "end") + T(124, 97, "egyszerre", MUT, "end") + ARR("291,64 291,92 184,92 184,118", "d", CT) + T(238, 86, "paritásbit", MUT);
    s += REG(92, 118, 118, 36, "léptetőregiszter", CT) + ARR("210,136 304,136", "r", CT, 3) + T(322, 141, "TX", B + "fill:" + CT + ";") + T(254, 128, "bitenként", MUT);
    s += REG(6, 214, 96, 44, ["baud rate", "generátor"], CK) + REG(142, 214, 96, 44, ["adásvezérlő"], CK) + ARR("102,236 142,236", "r", CK) + T(122, 206, "ütem", MUT);
    s += ARR("170,214 170,154", "u", CK) + T(178, 176, "START és STOP,", MUT, "start") + T(178, 191, "léptetés bitidőnként", MUT, "start");
    s += ARR("238,236 268,236", "r", OK) + T(274, 233, "két", B + "fill:var(--good);", "start") + T(274, 248, "jelzés", B + "fill:var(--good);", "start");
    return svg(264, "Az adóegység blokkvázlata: adóregiszter, léptetőregiszter, TX; mellette paritásképző, adásvezérlő és baud rate generátor", s);
  }

  // ---------------------------------------------------------------- figure: transmitter step by step
  // Step k: 0 idle, 1 byte written, 2 START, 3..10 data, 11 STOP, then idle or the second frame. ld: step in which byte 2 was written, or null.
  var T1 = 65, T2 = 66;
  function txMax(ld) { return ld === null ? 12 : 22; }
  function txAt(k, ld) {
    var o = { reg: null, sh: [], line: 1, name: "nyugalom", empty: true, done: false, copy: false };
    if (k === 1) { o.reg = T1; }
    if (k >= 2 && k <= 21 && (k < 12 || ld !== null)) {
      var j = k < 12 ? k - 2 : k - 12, v = k < 12 ? T1 : T2;
      o.copy = j === 0; o.name = j === 0 ? "START" : j < 9 ? "D" + (j - 1) : "STOP";
      o.line = j === 0 ? 0 : j < 9 ? lsb(v)[j - 1] : 1;
      o.sh = lsb(v).slice(Math.min(j, 8));
      if (ld !== null && k >= ld && k < 12) o.reg = T2;
    }
    o.empty = o.reg === null;
    o.done = k === txMax(ld);
    return o;
  }
  function drawTx(k, ld) {
    var o = txAt(k, ld), s = "", i, u = 14, x0 = 9, w = [], c = o.name[0] === "D" ? COL.D : COL[o.name] || COL.idle, y;
    var rb = o.reg === null ? null : bin(o.reg);
    s += T(8, 16, "adóregiszter", B, "start") + T(8, 116, "léptetőregiszter", B, "start");
    for (i = 0; i < 8; i++) {
      s += CELL(8 + i * 17, 23, 17, 24, rb ? rb[i] : "", CT, true);
      s += CELL(8 + i * 17, 76, 17, 24, i >= 8 - o.sh.length ? o.sh[7 - i] : "", CT, true);
    }
    s += ARR("76,47 76,76", "d", o.copy ? ACC : "var(--muted)", o.copy ? 5 : 2) + (o.copy ? T(88, 66, "átmásolva", B + "fill:var(--accent);", "start") : "");
    s += LAMP(178, 28, o.empty, "adóregiszter üres") + LAMP(178, 52, o.done, "küldés befejeződött");
    s += L("144,88 176,88", c, 3) + R(176, 74, 88, 28, c, o.name === "nyugalom" ? "var(--surface)" : c, 5, 2) + T(220, 93, o.name + (o.name === "nyugalom" ? ": 1" : " = " + o.line), o.name === "nyugalom" ? B : BW) + ARR("264,88 306,88", "r", c, 3) + T(322, 93, "TX", B);
    // timing diagram below
    y = 150;
    for (i = 0; i <= k; i++) w.push([txAt(i, ld).line, 1]);
    [[2, "1. keret"], [12, "2. keret"]].forEach(function (q) {
      if (q[0] === 12 && ld === null) return;
      s += '<rect x="' + (x0 + q[0] * u) + '" y="' + (y - 6) + '" width="' + 10 * u + '" height="36" style="fill:' + CT + ';opacity:.12"/>' + T(x0 + (q[0] + 5) * u, y - 10, q[1], B);
    });
    s += T(8, y - 10, "TX", B, "start") + WAVE(w, x0, u, y, y + 24, CT);
    for (i = 2; i <= k; i++) if (i < 12 || (ld !== null && i < 22)) s += T(x0 + (i + 0.5) * u, y + 42, txAt(i, ld).line, MUT);
    var e = [], d = [];
    for (i = 0; i <= k; i++) {
      var a = txAt(i, ld);
      if (i === ld) e.push([1, 0.5], [0, 0.5]); else e.push([a.empty ? 1 : 0, 1]);
      d.push([a.done ? 1 : 0, 1]);
    }
    s += T(8, y + 64, "adóregiszter üres", B, "start") + WAVE(e, x0, u, y + 71, y + 87, OK);
    s += T(8, y + 106, "küldés befejeződött", B, "start") + WAVE(d, x0, u, y + 113, y + 129, OK);
    [[-6, 30], [68, 90], [110, 132]].forEach(function (q) { s += VL(x0 + (k + 1) * u, y + q[0], y + q[1], ACC, 2, "opacity:.6;"); });
    return svg(y + 136, "Az adóegység működése: fölül a két regiszter és a TX, alatta az idődiagram a két jelzéssel", s);
  }
  function txWidget(el, ctx) {
    var r = root(el), ld = null, pl = null, bLoad = btn("A program beírja a 2. bájtot", function () { touch(ctx); if (ld === null && pl.at() >= 2 && pl.at() <= 11) { ld = pl.at(); pl.redraw(); } });
    pl = player(ctx, r, {
      max: function () { return txMax(ld); }, ms: 0, every: 1100,
      before: function (k) { if (ld !== null && k < ld) ld = null; },
      after: function (k) { bLoad.disabled = !(ld === null && k >= 2 && k <= 11); },
      draw: function (k) { return drawTx(k, ld); },
      text: function (k) {
        var o = txAt(k, ld), s, two = k >= 12 && ld !== null;
        if (k === 0) s = "<strong>Nyugalom:</strong> a TX 1. Az adóregiszter üres, a program írhat bele.";
        else if (k === 1) s = "<strong>Írás:</strong> a program beírta az 1. bájtot: 01000001. Az adóregiszter most foglalt.";
        else if (o.done) s = "<strong>Kész:</strong> a teljes keret kiment, és nincs újabb bájt. Most jelez a „küldés befejeződött”. A TX 1 marad.";
        else if (o.name === "START") s = "<strong>START:</strong> a bájt átkerült a léptetőregiszterbe, a TX egy bitidőre 0. Az adóregiszter " + (k === ld ? "" : "újra ") + "üres." + (two ? " A 2. keret rögtön az 1. STOP bitje után indult." : "");
        else if (o.name === "STOP") s = "<strong>STOP:</strong> a TX egy bitidőre 1.";
        else s = "<strong>" + o.name + ":</strong> a léptetőregiszter kiadta a következő bitet: " + o.line + ".";
        if (k === ld) s = s.replace(" Az adóregiszter üres.", "") + " <strong>Közben a program beírta a 2. bájtot</strong> (01000010). Ez az adóregiszterben vár.";
        return "<p>" + s + "</p>" + (k >= 2 && k <= 11 ? "<p>" + (ld === null ? (k === 2 ? "" : "Az adóregiszter üres. ") + "Már most jöhet a 2. bájt." : "A 2. bájt az 1. keret végéig vár.") + "</p>" : k === 12 && ld === null ? "<p>A 2. bájtot már a START és a STOP bit között bármikor beírhattad volna. Lépj vissza, és próbáld ki!</p>" : "");
      }
    });
    r.insertBefore(h("div", { class: "t06-g" }, [bLoad]), r.lastChild);
    r.appendChild(h("p", { class: "t06-note", text: "Formátum: 8N1. Egy lépés a START-tól kezdve egy bitidő. A két bájt példa: „A” és „B” betű. A léptetést a baud rate generátor ütemezi, ezt az ábra nem rajzolja ki." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: receiver, block diagram with sampling points
  function figRx() {
    var s = "", u = 78, x0 = 14, e = x0 + 0.5 * u, y = 236, i, x;
    s += T(16, 41, "RX", B + "fill:" + CR + ";") + ARR("30,36 60,36", "r", CR, 3) + REG(60, 18, 96, 36, "mintavevő", CR) + ARR("156,36 208,36", "r", CR, 3) + REG(208, 18, 126, 36, "léptetőregiszter", CR) + T(182, 28, "bitek", MUT);
    s += ARR("300,54 300,100", "d", CR, 3) + T(292, 74, "8 bit", MUT, "end") + T(292, 89, "egyszerre", MUT, "end") + REG(224, 100, 110, 36, "vevőregiszter", CR) + ARR("279,136 279,164", "d", "var(--text)") + T(279, 179, "adatbusz", MUT);
    s += ARR("222,54 222,76 184,76 184,100", "d", CR) + REG(120, 100, 90, 44, ["paritás-", "ellenőrző"], CR) + ARR("120,112 104,112", "l", CR);
    s += REG(4, 100, 100, 44, ["vételvezérlő"], CK) + ARR("84,100 84,54", "u", CK) + T(76, 82, "mikor?", MUT, "end") + REG(4, 172, 100, 40, ["baud rate", "generátor"], CK) + ARR("54,172 54,144", "u", CK) + T(62, 163, "ütem", MUT, "start");
    s += ARR("104,134 112,134 112,190 130,190", "r", OK) + T(134, 187, "vett bájt", B + "fill:var(--good);", "start") + T(134, 202, "kész", B + "fill:var(--good);", "start");
    ["START", "D0", "D1"].forEach(function (q, j) { s += T(e + (j + 0.5) * u, y, q, B + "fill:" + (j ? COL.D : COL.START) + ";"); });
    for (i = 0; i < 4; i++) s += VL(e + i * u, y + 6, y + 40, "var(--muted)", 1, "stroke-dasharray:2 3;");
    s += WAVE([[1, 0.5], [0, 1], [1, 1], [0, 1], [0, 0.2]], x0, u, y + 10, y + 34, "var(--text)", 3);
    for (i = 0; i <= 48; i++) s += VL(e + i * u / 16, y + 44, y + 49, "var(--muted)", 1);
    [8, 24, 40].forEach(function (q, j) { x = e + q * u / 16; s += DOT(x, j === 1 ? y + 10 : y + 34, OK) + VL(x, y + 34, y + 54, OK, 2) + T(x, y + 68, q + ".", B + "fill:var(--good);"); });
    s += T(e, y + 68, "0.", B);
    return svg(y + 76, "A vevőegység blokkvázlata: RX, mintavevő, léptetőregiszter, vevőregiszter; vételvezérlő, paritás-ellenőrző, baud rate generátor. Alatta a mintavételi pontok a 8., 24. és 40. ütemnél", s);
  }

  // ---------------------------------------------------------------- figure: receiver step by step, 8E1, 16 ticks per bit
  // Step 0 idle, 1 falling edge, 2 START check at tick 8, 3..10 data, 11 parity, 12 STOP.
  var SC = [["Jó keret", 65, 0, 1], ["Rövid zavar", null, 0, 1], ["Hibás adatbit", 73, 0, 1], ["STOP helyén 0", 65, 0, 0]];
  function rxLevels(sc) { // one entry per slot, slot 0 = idle; each entry: list of [level, width]
    if (sc === 1) { var a = [[[1, 1]], [[0, 0.25], [1, 0.75]]]; while (a.length < 13) a.push([[1, 1]]); return a; }
    var q = SC[sc], v = [1, 0].concat(lsb(q[1]), [q[2], q[3], 1]);
    return v.map(function (x) { return [[x, 1]]; });
  }
  function rxMax(sc) { return sc === 1 ? 2 : 12; }
  function drawRx(sc, k) {
    var lv = rxLevels(sc), s = "", i, j, u = 25, x0 = 8, names = ["", "START"], all = [], y;
    for (i = 0; i < 8; i++) names.push("D" + i);
    names.push("P", "STOP");
    lv.forEach(function (q) { all = all.concat(q); });
    var cur = k < 2 ? 1 : k - 1; // slot under the lens
    s += '<rect x="' + (x0 + (cur - 1) * u) + '" y="20" width="' + 2 * u + '" height="46" style="fill:var(--accent);opacity:.16"/>';
    if (sc !== 1) names.forEach(function (q, n) { if (q) s += T(x0 + (n + (n === 1 ? 0.92 : n === 11 ? 0.08 : 0.5)) * u, 14, q, (n === cur ? B : "") + "fill:" + (COL[q[0] === "D" ? "D" : q]) + ";", n === 1 ? "end" : n === 11 ? "start" : "middle"); });
    else s += T(170, 14, "rövid zavar a nyugalmi vonalon", MUT);
    s += WAVE(all, x0, u, 28, 58, "var(--text)", 2.5);
    for (i = 2; i <= k; i++) { j = i - 1; s += DOT(x0 + (j + 0.5) * u, lv[j][lv[j].length - 1][0] ? 28 : 58, sc === 1 || (sc === 3 && j === 11) ? BAD : OK); }
    // lens: two slots, 32 ticks
    var X = 12, t = 9.9, g = [], ref = k <= 2 ? 16 : 8, to = k <= 1 ? 16 : 24;
    s += L((x0 + (cur - 1) * u) + ",68 " + X + ",92", ACC, 1) + L((x0 + (cur + 1) * u) + ",68 " + (X + 32 * t) + ",92", ACC, 1) + R(X, 92, 32 * t, 84, ACC, "transparent", 0, 1.5);
    g = lv[cur - 1].concat(lv[cur]).map(function (q) { return [q[0], q[1] * 16]; });
    s += WAVE(g, X, t, 116, 146, "var(--text)", 3) + VL(X + 16 * t, 94, 150, "var(--muted)", 1, "stroke-dasharray:3 3;");
    s += T(X + 8 * t, 108, cur === 1 ? "nyugalom" : names[cur - 1], MUT) + T(X + 24 * t, 108, sc === 1 ? "START?" : names[cur], B);
    for (i = 0; i <= 32; i++) s += VL(X + i * t, 154, 162, k && i >= ref && i <= to ? ACC : "var(--border)", k && i >= ref && i <= to ? 2 : 1);
    if (k) s += T(X + ref * t, 175, "0", B) + (to > ref ? T(X + to * t, 175, to - ref, B) + VL(X + to * t, 112, 154, OK, 2) + DOT((X + to * t).toFixed(1), lv[cur][lv[cur].length - 1][0] ? 116 : 146, sc === 1 || (sc === 3 && cur === 11) ? BAD : OK) : "");
    // registers
    var n = Math.max(0, Math.min(8, k - 2)), fin = k === 12, got = sc === 1 ? 0 : SC[sc][1], b = lsb(got || 0);
    s += T(8, 198, "léptetőregiszter", B, "start") + T(196, 198, "vevőregiszter", B, "start");
    for (i = 0; i < 8; i++) s += CELL(8 + i * 17, 205, 17, 24, i < n ? b[n - 1 - i] : "", CR, true) + CELL(196 + i * 17, 205, 17, 24, fin ? b[7 - i] : "", CR, true);
    s += ARR("146,217 194,217", "r", fin ? ACC : "var(--muted)", fin ? 4 : 2);
    s += LAMP(16, 250, fin, "vett bájt kész") + LAMP(166, 250, fin && sc > 1, fin && sc === 2 ? "paritáshiba" : fin && sc === 3 ? "keretezési hiba" : "hibajelzés", BAD);
    return svg(264, "A vevőegység működése: fölül a vett jel, középen nagyítva az éppen figyelt bit 16 ütemmel, alul a regiszterek és a jelzések", s);
  }
  function rxWidget(el, ctx) {
    var r = root(el), sc = 0, pl = null, row = h("div", { class: "t06-g t06-g2", role: "group", "aria-label": "Mi érkezik?" });
    var bs = SC.map(function (q, i) { var b = btn(q[0], function () { touch(ctx); sc = i; upd(); pl.restart(); }); row.appendChild(b); return b; });
    function upd() { bs.forEach(function (b, i) { press(b, i === sc); }); }
    r.appendChild(row); upd();
    pl = player(ctx, r, {
      max: function () { return rxMax(sc); }, ms: 0, every: 1700,
      draw: function (k) { return drawRx(sc, k); },
      text: function (k) {
        var v = SC[sc][1], b = v === null ? [] : lsb(v);
        if (k === 0) return "<p><strong>Figyelés:</strong> a vonal 1, a vevő a lefutó élt várja.</p>";
        if (k === 1) return "<p><strong>Lefutó él:</strong> a vonal 0-ra váltott. Innen számolja a vevő az ütemeket. Egy bit 16 ütem.</p>";
        if (k === 2) return sc === 1 ? '<p><strong>8. ütem:</strong> a vonal már újra 1.</p><p class="t06-no">Ez nem START, csak rövid zavar volt.</p><p>A vevő eldobja, és tovább figyel.</p>' : "<p><strong>8. ütem, a START közepe:</strong> a vonal még mindig 0, tehát valóban START jött.</p>";
        if (k < 11) return "<p><strong>D" + (k - 3) + " közepe:</strong> 16 ütemmel az előző minta után a vonal " + b[k - 3] + ". A bit belép a léptetőregiszterbe." + (sc === 2 && k === 6 ? " Itt egy zavar miatt 0 helyett 1 érkezett, de ezt a vevő még nem tudja." : "") + "</p>";
        if (k === 11) return "<p><strong>Paritásbit:</strong> " + SC[sc][2] + ". Az adatban " + ones(v) + " egyes van, a paritásbittel együtt is " + (ones(v) + SC[sc][2]) + ". " + (sc === 2 ? '<span class="t06-no">Ez páratlan, pedig párosnak kellene lennie: paritáshiba.</span>' : '<span class="t06-ok">Ez páros, rendben.</span>') + "</p>";
        return "<p><strong>STOP közepe:</strong> a vonal " + SC[sc][3] + ". " + (sc === 3 ? '<span class="t06-no">Itt 1-nek kellene lennie: keretezési hiba.</span>' : '<span class="t06-ok">Rendben, a keret lezárult.</span>') + "</p><p>A bájt átkerült a vevőregiszterbe, jelez a „vett bájt kész”: " + bin(v) + "." + (sc > 1 ? " A hibajelzésből tudja a program, hogy ebben a bájtban nem bízhat." : "") + "</p>";
      }
    });
    r.appendChild(h("p", { class: "t06-note", text: "Formátum: 8E1, vagyis páros paritás. Ahol keret érkezik, az elküldött bájt mindig 01000001. A színes sáv a nagyított két bitet jelöli, alatta a kis vonalak az ütemek." }));
    return function () { pl.stop(); };
  }

  // ---------------------------------------------------------------- figure: baud generator
  var CLK = [[8e6, "8 MHz"], [11059200, "11,0592 MHz"]];
  function gen(f, b) { var ex = f / (16 * b) - 1, n = Math.round(ex), real = f / (16 * (n + 1)); return { ex: ex, n: n, real: real, dev: (real / b - 1) * 100 }; }
  function pct(d) { return Math.abs(d) < 0.05 ? "0 %" : (d > 0 ? "+" : "") + num(d, 1) + " %"; }
  function genFig(r, ctx) {
    var c = 0, b = 1, pic = h("div"), box = h("div", { class: "t06-box", "aria-live": "polite" });
    var g0 = h("div", { class: "t06-g t06-g2", role: "group", "aria-label": "Rendszerórajel" }), g1 = h("div", { class: "t06-g t06-g3", role: "group", "aria-label": "Baud rate" });
    var b0 = CLK.map(function (q, i) { var x = btn(q[1], function () { touch(ctx); c = i; draw(); }); g0.appendChild(x); return x; });
    var b1 = RATES.map(function (q, i) { var x = btn(num(q), function () { touch(ctx); b = i; draw(); }); g1.appendChild(x); return x; });
    r.appendChild(h("h4", { text: "1. Az N kiszámítása" }));
    [g0, g1, pic, box].forEach(function (x) { r.appendChild(x); });
    function draw() {
      b0.forEach(function (x, i) { press(x, i === c); }); b1.forEach(function (x, i) { press(x, i === b); });
      var f = CLK[c][0], q = gen(f, RATES[b]), a = Math.abs(q.dev), good = a <= 2, s = "", z = function (p) { return 170 + p * 16; }, exact = Math.abs(q.ex - q.n) < 1e-9;
      s += REG(4, 24, 98, 44, [CLK[c][1]], CK) + ARR("102,46 134,46", "r", CK) + REG(134, 24, 72, 44, "÷ " + (q.n + 1), CK) + ARR("206,46 238,46", "r", CK) + REG(238, 24, 98, 44, "÷ 16", CK);
      s += T(53, 16, "rendszerórajel", MUT) + T(170, 16, "osztó: N + 1", MUT) + T(287, 16, "egy bit 16 ütem", MUT) + ARR("287,68 287,92", "d", CK) + T(280, 88, "valódi: " + num(q.real) + " baud", B, "end");
      s += '<rect x="' + z(-10) + '" y="122" width="320" height="16" style="fill:var(--bad);opacity:.25"/><rect x="' + z(-3) + '" y="122" width="96" height="16" style="fill:var(--surface)"/><rect x="' + z(-3) + '" y="122" width="96" height="16" style="fill:var(--warn);opacity:.45"/><rect x="' + z(-2) + '" y="122" width="64" height="16" style="fill:var(--good);opacity:.8"/>';
      s += HEAD(+z(q.dev).toFixed(1), 121, "d") + T(Math.max(30, Math.min(310, z(q.dev))).toFixed(1), 109, nb(pct(q.dev)), B);
      [-10, -5, 0, 5, 10].forEach(function (p) { s += T(z(p), 154, (p > 0 ? "+" : p < 0 ? "\u2212" : "") + Math.abs(p), MUT, p === 10 ? "end" : p === -10 ? "start" : "middle"); });
      s += T(170, 172, "eltérés %-ban; zöld: ±2 %-ig, sárga: ±3 %-ig", MUT);
      pic.innerHTML = svg(178, "A rendszerórajelből osztással lesz a baud rate; alatta az eltérés skálája", nb(s));
      box.innerHTML = nb("<p>N = " + (c ? "11 059 200" : "8 000 000") + " / (16 · " + num(RATES[b]) + ") − 1 " + (exact ? "= " + q.n + ", pontosan egész." : "≈ " + num(q.ex, 2) + ", kerekítve <strong>" + q.n + "</strong>.") + "</p><p>Eltérés: <strong>" + pct(q.dev) + "</strong>. " +
        (good ? '<span class="t06-ok">Jól használható.</span>' : '<span class="t06-no">' + (a > 5 ? "Nem használható" : "Kívül van az ajánlott ±2–3 %-on") + ".</span> Másik baud rate vagy másik rendszerórajel kell.") + "</p>");
    }
    draw();
  }

  // ---------------------------------------------------------------- figure: clock deviation
  // d: the receiver's baud rate differs from the sender's by d percent. Sample i is taken at (i + 0.5) / (1 + d/100) bit times.
  var DV = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]; // START, D0..D7 = 10101010, STOP, next START
  function drift(d) {
    var a = [];
    for (var i = 0; i < 10; i++) {
      var t = (i + 0.5) / (1 + d / 100), near = Math.round(t), edge = Math.abs(t - near) < 1e-6;
      a.push({ t: t, slot: Math.floor(t + 1e-9), state: edge ? "edge" : Math.floor(t) === i ? "ok" : "bad" });
    }
    return a;
  }
  function drawDrift(d) {
    var u = 27.5, x0 = 32, s = "", names = ["START", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "STOP"], i;
    names.forEach(function (q, j) { s += T(x0 + (j + 0.5) * u, j === 0 || j === 9 ? 14 : 30, q, B + "fill:" + COL[q[0] === "D" ? "D" : q] + ";"); });
    s += '<rect x="' + (x0 + 10 * u) + '" y="36" width="' + (336 - x0 - 10 * u) + '" height="40" style="fill:' + COL.START + ';opacity:.16"/>' + T(336, 30, "új", MUT, "end");
    for (i = 0; i <= 10; i++) s += VL(x0 + i * u, 36, 80, "var(--muted)", 1, "stroke-dasharray:2 3;");
    s += WAVE([[1, 0.4]].concat(DV.map(function (v, j) { return [v, j === 10 ? (336 - x0) / u - 10 : 1]; })), x0 - 0.4 * u, u, 42, 72, "var(--text)", 3);
    drift(d).forEach(function (q, j) {
      var x = x0 + q.t * u, c = q.state === "ok" ? OK : BAD;
      s += VL(x, 42, 96, c, 2) + '<circle cx="' + x.toFixed(1) + '" cy="' + (q.state === "edge" ? 57 : DV[q.slot] ? 42 : 72) + '" r="4.5" style="fill:' + c + '"/>' + T(x.toFixed(1), 110, q.state === "edge" ? "?" : DV[q.slot], B + "fill:" + c + ";");
    });
    s += T(170, 130, "a vevő mintái és a leolvasott bitek", MUT);
    return svg(136, "Az adó jele és a vevő mintavételi pontjai " + num(d, 1) + " százalék eltérésnél", s);
  }
  function driftText(d) {
    var a = drift(d), bad = a.map(function (q, i) { return q.state === "bad" ? i : -1; }).filter(function (i) { return i >= 0; }), edge = a.some(function (q) { return q.state === "edge"; }), m = Math.abs(d);
    var s = d === 0 ? "<p>A két óra egyforma: minden minta a bit közepén van.</p>" : "<p>A vevő " + (d > 0 ? "gyorsabb, ezért egyre korábban" : "lassabb, ezért egyre később") + " olvas, mint kellene.</p>";
    if (bad.length) {
      var n = bad.map(function (i) { return i === 9 ? "STOP" : "D" + (i - 1); });
      return s + '<p class="t06-no">Hibás olvasás: ' + n.join(", ") + ".</p><p>" + (n.length > 1 ? "Ezek a minták" : "Ez a minta") + " már a szomszédos bitre " + (n.length > 1 ? "esnek." : "esik.") + "</p>";
    }
    if (edge) return s + '<p class="t06-no">A STOP mintája éppen a bit végére esik.</p><p>Itt az élen a leolvasott érték már bizonytalan.</p>';
    return s + (m <= 2 ? '<p class="t06-ok">Minden bit jó, és bőven van tartalék.</p>' : m <= 3 ? '<p class="t06-ok">Minden bit jó.</p><p>Ez már az ajánlott ±2–3 % határán van.</p>' : "<p><strong>Az ábrán még minden bit jó, de alig van tartalék.</strong> Valódi kapcsolatnál ekkora eltérés nem ajánlott.</p>");
  }
  function driftFig(r, ctx) {
    var i = h("input", { type: "range", min: -9, max: 9, step: 0.5, value: 0 }), out = h("span"), pic = h("div"), box = h("div", { class: "t06-box", "aria-live": "polite" });
    r.appendChild(h("h4", { text: "2. Az eltérés hatása" }));
    r.appendChild(h("label", {}, [out, i])); r.appendChild(pic); r.appendChild(box);
    r.appendChild(h("p", { class: "t06-note", text: "Formátum: 8N1, a bitek a D0-tól: 1\u00a00\u00a01\u00a00\u00a01\u00a00\u00a01\u00a00. Az „új” a rögtön következő keret START bitje. A vevő a START élnél pontosan indul." }));
    function draw() { var d = +i.value; out.textContent = nb("A vevő baud rate-jének eltérése: " + pct(d)); i.setAttribute("aria-valuetext", pct(d)); pic.innerHTML = drawDrift(d); box.innerHTML = nb(driftText(d)); }
    i.addEventListener("input", function () { touch(ctx); draw(); });
    draw();
  }
  function baudWidget(el, ctx) { var r = root(el); genFig(r, ctx); driftFig(r, ctx); return function () {}; }

  // ---------------------------------------------------------------- static figures used in the text
  var FIG_PAIR = fig(drawLink(GOOD, null, true), "TX és RX keresztben, közös GND. Órajelvezeték nincs. A nyíl az adó felől a vevő felé mutat.");
  var FIG_TX = fig(figTx(), "Fölül lép be a bájt, jobbra, a TX-en megy ki bitenként. A két jelzés: „adóregiszter üres” és „küldés befejeződött”.");
  var FIG_RX = fig(figRx(), "Zöld pont: mintavétel. Az ütemeket a START élétől számoljuk; a kis vonalak az ütemek.");

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, YEL = "var(--warn)", FR = [0, 1, 0, 0, 0, 0, 0, 1, 0, 1], NM = ["ST", "D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7", "SP"];
    function cell(x, y, w, h, txt, col, on) { return K.R(x, y, w, h, col, on ? col : "var(--bg)", 4, 2) + T(x + w / 2, y + h / 2 + 5, txt, on ? "font-weight:700;fill:var(--bg);" : K.B); }
    function win(x, y, name) { return K.R(x, y, 62, 56, K.ON, "var(--surface)", 6) + T(x + 31, y + 74, name, K.B); }
    return {
      lamp: { h: 288, secs: 15, still: 0.98, label: "UART-keret lámpával: nyugalomban ég, a START-nál kialszik, majd jön a nyolc adatbit és a STOP.",
        steps: [[0, "Nyugalom: a lámpa ég, a vonal 1. A vevő vár."], [0.1, "Kialszik! Ez a START bit: „figyelj, jön egy bájt.”"], [0.18, "Jönnek az adatbitek, a D0 elöl. A vevő mindegyiket a közepén nézi meg."], [0.82, "STOP: a lámpa újra ég. Mostantól a következő kialvás megint új bájtot jelent."], [0.92, "A bájt megvan. Fordított sorrendben jött, D7-től olvasva 01000001: ez az „A”."]],
        draw: function (u) {
          var a = 0.1, w = 0.08, b = (u - a) / w, i, k = Math.floor(b), v = b < 0 || b >= 10 ? 1 : FR[k], X = function (q) { return 34 + (q + 1) * 26; }, y1 = 122, y0 = 160, P = [[X(-1), y1]], pv = 1, o = "";
          o += win(20, 14, "adó") + win(258, 14, "vevő") + K.C(51, 40, 13, v ? YEL : K.OFF, v ? YEL : "var(--bg)", 2.5) + T(51, 45, v, v ? "font-weight:700;fill:var(--bg);" : K.B);
          if (v) o += [-9, 0, 9].map(function (d) { return L([[90, 40 + d * 0.5], [246, 40 + d * 1.6]], YEL, 2, "opacity:.75;stroke-dasharray:9 7;"); }).join("");
          o += '<path d="M268 40 q21 -20 42 0 q-21 20 -42 0" style="fill:var(--bg);stroke:var(--text);stroke-width:2.5"/>' + K.C(289, 40, 6, K.ON, K.ON) + T(170, 78, v ? "ég = 1" : "sötét = 0", K.fc(v ? YEL : K.ON));
          for (i = 0; i <= 10 && i <= b; i++) { var q = i < 10 ? FR[i] : 1; if (q !== pv) { P.push([X(i), pv ? y1 : y0], [X(i), q ? y1 : y0]); pv = q; } }
          P.push([X(K.clamp(b, -1, 10.6)), pv ? y1 : y0]);
          for (i = 0; i <= 10; i++) o += L([[X(i), 112], [X(i), 168]], "var(--border)", 1);
          o += L(P, K.ELE, 3) + K.DOT(P[P.length - 1][0], P[P.length - 1][1], K.ELE, 4.5) + T(24, y1 + 5, "1", K.MUT, "end") + T(24, y0 + 5, "0", K.MUT, "end");
          for (i = 0; i < 10; i++) { if (b > i + 0.5) o += K.DOT(X(i + 0.5), FR[i] ? y1 : y0, K.HI, 5); o += T(X(i + 0.5), 184, NM[i], (k === i ? K.B : K.MUT) + "font-size:12px;"); }
          o += T(170, 210, "amit a vevő összerakott (D7 … D0)", K.MUT);
          for (i = 0; i < 8; i++) { var got = b > 8 - i + 0.5; o += cell(54 + i * 29, 218, 26, 26, got ? FR[8 - i] : "", got ? K.HI : K.OFF, got && b < 10); }
          return o + T(170, 274, b > 10 ? "01000001 = „A”" : k >= 0 && k < 10 ? (k === 0 ? "START" : k === 9 ? "STOP" : "D" + (k - 1) + " = " + FR[k]) : "nyugalom", K.fc(b > 10 ? K.HI : K.ON) + "font-size:16px;");
        } },
      shift: { h: 220, secs: 13, still: 0.55, label: "Léptetőregiszter: a bájt egyszerre kerül be az adóba, bitenként megy át a vezetéken, és a vevőben áll össze.",
        steps: [[0, "A program egyszerre teszi le a nyolc bitet az adó rekeszeibe: párhuzamos be."], [0.14, "Ütemre mind egyet lép. A szélső mindig kilép a vezetékre: soros ki. A vevőben a másik végén lépnek be."], [0.86, "Nyolc lépés után a vevőben ugyanaz a bájt áll, és egyszerre kiolvasható."]],
        draw: function (u) {
          var B = [0, 1, 0, 0, 0, 0, 0, 1], t = K.clamp((u - 0.14) / 0.72 * 8, 0, 8), k = Math.floor(t), f = K.ease(K.clamp((t - k) * 1.6, 0, 1)), o = "", i, p = t >= 8 ? 8 : k + f, drop = K.ease(K.clamp(u / 0.1, 0, 1));
          o += T(83, 20, "adó", K.B) + T(257, 20, "vevő", K.B);
          for (i = 0; i < 8; i++) { o += K.R(8 + i * 19, 84, 18, 30, K.OFF, "var(--bg)", 3, 1.5) + K.R(182 + i * 19, 84, 18, 30, K.OFF, "var(--bg)", 3, 1.5); }
          o += L([[161, 99], [181, 99]], K.ON, 3) + T(171, 134, "TX → RX", K.MUT) + "";
          for (i = 0; i < 8; i++) { var pos = i + p, x = pos <= 7 ? 17 + pos * 19 : pos < 8 ? 150 + (pos - 7) * 41 : 191 + (pos - 8) * 19, y = 99 - (1 - drop) * 56, one = B[i]; o += K.R(x - 8, y - 12, 16, 24, one ? K.HI : K.ELE, one ? K.HI : K.ELE, 3, 1) + T(x, y + 5, one, "font-weight:700;fill:var(--bg);"); }
          if (u < 0.12) o += T(170, 50, "a program adja", K.MUT, "start") + K.HEAD(83, 78, "d", K.OFF);
          if (t >= 8) o += T(257, 70, "kész bájt", K.fc(K.HI)) + K.HEAD(257, 136, "d", K.HI) + L([[257, 118], [257, 130]], K.HI, 2.5) + T(257, 154, "a programnak", K.fc(K.HI));
          var X = function (q) { return 24 + q * 36; }; for (i = 0; i < 8; i++) o += K.R(X(i), 178, 32, 12, i < p ? K.HI : K.OFF, i < p ? K.HI : "none", 3, 1.5);
          return o + T(170, 212, t >= 8 ? "8 lépés megvolt" : (k + (u > 0.14 ? 1 : 0)) + ". lépés", K.B);
        } },
      drift: { h: 226, secs: 12, still: 0.98, label: "Órák eltérése: a jó vevő minden bit közepén olvas, a siető vevő mintái egyre előrébb csúsznak, és a végén rossz bitet olvas.",
        steps: [[0, "Mindkét vevő a START élénél indítja az óráját. Eleinte szinte egyszerre olvasnak."], [0.45, "A siető vevő bitről bitre egy kicsit előrébb jár."], [0.8, "Az utolsó biteknél már a szomszéd bitre esik a pont. A STOP helyett D7-et olvas: hibás a keret."]],
        draw: function (u) {
          var o = "", X = function (q) { return 26 + q * 30; }, D = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1], b = K.clamp(u / 0.92, 0, 1) * 10.2, i;
          [["pontos óra", 1, 54], ["siető óra", 0.93, 154]].forEach(function (r) {
            var y1 = r[2], y0 = y1 + 34, P = [[8, y1], [X(0), y1]], pv = 1; for (i = 0; i <= 10; i++) { var q = i < 10 ? D[i] : 1; if (q !== pv) { P.push([X(i), pv ? y1 : y0], [X(i), q ? y1 : y0]); pv = q; } } P.push([334, pv ? y1 : y0]);
            o += T(8, y1 - 22, r[0], K.B, "start"); for (i = 0; i <= 10; i++) o += L([[X(i), y1 - 8], [X(i), y0 + 6]], "var(--border)", 1); o += L(P, K.ON, 2.2);
            for (i = 0; i < 10; i++) { var t = (i + 0.5) * r[1], bit = Math.floor(t), ok = bit === i; if (b > t) o += L([[X(t), y1 - 10], [X(t), y0 + 8]], ok ? K.HI : K.BAD, 1.5) + K.DOT(X(t), D[bit] ? y1 : y0, ok ? K.HI : K.BAD, 5.5); o += r[1] === 1 ? T(X(i + 0.5), y0 + 24, NM[i], K.MUT + "font-size:12px;") : ""; }
            if (b > 9.6) o += T(334, y1 - 22, r[1] === 1 ? "minden bit jó" : "rossz bitet olvas", K.fc(r[1] === 1 ? K.HI : K.BAD), "end");
          });
          return o + L([[X(b), 40], [X(b), 196]], K.OFF, 1.2, "stroke-dasharray:4 4;") + T(4, 218, "START él", K.MUT, "start");
        } }
    };
  })(Loop.kit) : {};

  var TOPIC = {
    id: "06",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "soros-parhuzamos", level: "alap", title: "Két ablak, egy zseblámpa", src: "A1; P1",
        html: STORY(`<p>Este van. A barátod a szemközti házban lakik, és elromlott a telefon. Van viszont egy <strong>zseblámpád</strong>. Fény: 1. Sötét: 0. Hogyan küldesz át egy betűt?</p><p>Ha ezt kitalálod, feltaláltad az UART-ot. Komolyan. Az egész tételt végig lehet mesélni ezzel a lámpával.</p>`) +
          `<h3>Egyetlen lámpával, nyolc jel</h3><p>Egy <strong>bit</strong> egyetlen 0 vagy 1, vagyis egy villanás. Nyolc bit neve <strong>bájt</strong>, ennyi kell egy betűhöz. Aki küld, az az <strong>adó</strong>, aki fogad, az a <strong>vevő</strong>. Két lehetőséged van:</p><ul><li><strong>Soros átvitel:</strong> egy lámpád van, és a nyolc jelet <strong>egymás után</strong> adod le.</li><li><strong>Párhuzamos átvitel:</strong> nyolc lámpát teszel az ablakba, és <strong>egyszerre</strong> mutatod mind a nyolcat.</li></ul><p>A gépben a lámpa egy vezeték, a fény feszültség. Legyen egy bit ideje 1 µs (mikroszekundum, a másodperc milliomod része). Ekkor a bájt párhuzamosan <strong>1 µs</strong>, sorosan <strong>8 µs</strong> alatt ér át. Cserébe a soros átvitelhez egyetlen adatvezeték elég.</p>` +
          TRY(`Lépj végig rajta:`) +
          THINK(`Ha a párhuzamos nyolcszor gyorsabb, miért soros az USB és szinte minden mai kábel?`, `Mert nyolc lámpa <strong>drága</strong>, és egymást zavarják. Egyetlen vezetéken viszont sokkal gyorsabban lehet „villogni”, így végül a soros nyer.`) +
          SAY(`Soros átvitelnél a bitek egymás után mennek, irányonként egy adatvezetéken. Párhuzamos átvitelnél egy bájt nyolc bitje egyszerre megy nyolc vezetéken. Azonos bitidővel a párhuzamos nyolcszor gyorsabb, de sok vezeték kell hozzá, és rövid távra való.`),
        widget: raceWidget,
        keyPoints: ["Soros: a bitek egymás után, egy adatvezetéken.", "Párhuzamos: egy bájt 8 bitje egyszerre, 8 adatvezetéken.", "1 µs-os bitekkel egy bájt párhuzamosan 1 µs, sorosan 8 µs."]
      },
      {
        id: "orajel-alap", level: "alap", title: "Honnan tudja a barátod, mikor nézzen oda?", src: "A2; P2",
        html: STORY(`Leadsz három nullát egymás után. Mit lát a barátod? Sötétet. Jó sokáig sötétet. De ez most három nulla volt, vagy kettő, vagy öt? <strong>Időzítés nélkül a jel értelmetlen.</strong>`) +
          `<h3>Karmesterrel vagy karmester nélkül</h3><p>Két megoldás van. Az első: veszel egy <strong>második lámpát</strong>, amely ütemre villog, és minden villanása azt jelenti: „most nézz ide!”. A második: előre megbeszélitek, hogy minden jel egy másodpercig tart, és onnantól mindketten a <strong>saját órátokat</strong> nézitek.</p><ul><li><strong>Szinkron adatátvitel:</strong> az adat mellett egy külön vezetéken közös <strong>órajel</strong> jár. Minden ütése egy bit leolvasását jelzi. Ez a karmester keze.</li><li><strong>Aszinkron adatátvitel:</strong> nincs közös órajel. Mindkét fél a <strong>saját óráját</strong> használja, előre megbeszélt sebességgel. A kezdést egy külön kezdőbit, a <strong>START bit</strong> jelzi. Ez a zenész, aki beint a társának.</li></ul>` +
          fig(figClocks(), "Mindkét rajzon ugyanaz a nyolc bit érkezik. Zöld pont: a vevő itt olvas.") +
          THINK(`Az UART-nál miért kell mindkét oldalon ugyanazt a sebességet beállítani, az SPI-nél meg nem?`, `Az SPI-nél az <strong>órajel vezetéke</strong> mondja meg, mikor kell olvasni. Az UART-nál nincs ilyen, csak a megbeszélt tempóra lehet számítani.`) +
          SAY(`Szinkron átvitelnél közös órajel mutatja, mikor kell olvasni. Aszinkron átvitelnél nincs közös órajel, mindkét fél a saját óráját használja előre egyeztetett sebességgel, a kezdést pedig a START bit jelzi.`),
        keyPoints: ["Szinkron: közös órajel mutatja, mikor kell olvasni.", "Aszinkron: nincs közös órajel, mindkét fél a saját óráját használja.", "Az aszinkron átvitelnél a sebességet előre egyeztetni kell, a kezdést a START bit jelzi."]
      },
      {
        id: "osszekotes", level: "alap", title: "A lámpád és a szemed: TX és RX", src: "A2, A3; P5, P6",
        html: STORY(`Bekötöd a két áramkört: TX a TX-re, RX az RX-re. Szép, rendes, és <strong>nem működik</strong>. Miért? Képzeld el: a te lámpád a barátod lámpájára világít, ő pedig a te szemedet nézi a szemével.`) +
          `<h3>Három láb, három drót</h3><p>Az <strong>UART</strong> (Universal Asynchronous Receiver Transmitter) magyarul univerzális aszinkron adó-vevő: olyan áramkör, amely bájtokat küld és fogad, <strong>sorosan és aszinkron módon</strong>. Szinte minden mikrovezérlőben (kis, egy tokba épített számítógépben) benne van. Három <strong>láb</strong> (kivezetés) kell hozzá:</p><ul><li><strong>TX</strong> (adás): a lámpád. Ezen az eszköz <strong>küld</strong>.</li><li><strong>RX</strong> (vétel): a szemed. Ezen az eszköz <strong>fogad</strong>.</li><li><strong>GND</strong> (föld): közös viszonyítási pont, ehhez mérik a feszültséget.</li></ul><p>Az én lámpám a te szemednek szól, a tied az enyémnek. Ezért a TX és az RX <strong>keresztben</strong> van összekötve.</p>` +
          "<p>A vezetéken a 0 és az 1 két különböző feszültség, ez a <strong>jelszint</strong>. A 0 rendszerint 0 V, az 1 pedig 3,3 V vagy 5 V.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy a TX a másik eszköz TX lábára megy. Valójában a TX a másik RX lábára csatlakozik.</p>" +
          TRY(`Kösd össze a két eszközt: koppints egy bal oldali, aztán egy jobb oldali lábra.`) +
          THINK(`Csak a TX–RX vezetéket kötöd be, a GND-t kihagyod. Miért kapsz szemetet?`, `Mert a feszültség mindig <strong>két pont között</strong> értendő. Közös föld nélkül a vevő nem tudja, mihez képest 3,3 V a jel.`) +
          SAY(`Az UART soros, aszinkron adó-vevő áramkör. A TX lábon küld, az RX lábon fogad. Két eszközt úgy kötünk össze, hogy az egyik TX-e a másik RX-ére megy, mindkét irányban, és közös a föld. Órajelvezeték nincs.`),
        widget: linkWidget,
        keyPoints: ["UART: soros, aszinkron adó-vevő áramkör.", "TX: ezen küld az eszköz. RX: ezen fogad.", "Bekötés: TX → RX mindkét irányban, és közös GND. Órajelvezeték nincs."]
      },
      {
        id: "keret-alap", level: "alap", title: "„Figyelj!” – az adatkeret", src: "A4, A5; P7–P9; H52, H53",
        html: STORY(`A barátod nem bámulhatja egész este az ablakodat, várva, hogy mikor kezdődik. Kell egy jel, ami azt mondja: <strong>most!</strong> Ötlet: a lámpád alapból <strong>ég</strong>. Ha kialszik, kezdődik az üzenet.`) +
          `<h3>Egy betű útja</h3><p>Az UART pontosan így csinálja. A nyugalmi vonal 1, vagyis ég a lámpa. Nézd végig az „A” betűt:</p>` +
          LOOP("lamp", `Fent a két ablak, alatta a vezeték jele az idő függvényében. Zöld pont: a vevő itt olvasta le.`) +
          `<p>A bájt tehát nem csupaszon megy, elé és mögé jelzőbitek kerülnek. Az így kapott csomag az <strong>adatkeret</strong>:</p>` +
          "<ul><li><strong>Nyugalom:</strong> amikor nincs adás, a vonal 1.</li><li><strong>START bit:</strong> mindig 0. Az 1 → 0 váltás jelzi: „figyelem, jön egy bájt”.</li><li><strong>Adatbitek:</strong> általában nyolc, D0-tól D7-ig. A bájt jobb szélső bitje, a D0 megy elöl.</li><li><strong>Paritásbit:</strong> nem kötelező ellenőrző bit az adat után. Néhány hibát észre lehet venni vele.</li><li><strong>STOP bit:</strong> mindig 1. Lezárja a keretet.</li></ul>" +
          fig(drawFrame({ v: A, par: null, stops: 1, time: true }), "Minden betűnek egyezményes száma van; az „A” betűé bájtként 01000001. Ez látszik a vonalon. Balról jobbra telik az idő. A vonal a keret előtt és után 1.") +
          "<h3>Milyen gyorsan?</h3><p>A <strong>baud rate</strong> azt mondja meg, hány bit megy át másodpercenként. A <strong>bitidő</strong> az az idő, amíg egy bit a vonalon van. Például 9600 baudnál 1 / 9600 s, vagyis kb. <strong>104 µs</strong>. A két eszközön ugyanazt a sebességet és ugyanazt a <strong>formátumot</strong> (hány adatbit, van-e paritás, hány STOP bit) kell beállítani, különben a vevő rossz pillanatban olvas.</p>" +
          "<p><strong>Gyakori tévedés</strong>, hogy a START 1, a STOP pedig 0. Valójában fordítva van: a nyugalmi szint 1, ezért a kezdést csak egy 0 tudja jelezni, a STOP pedig visszaállítja az 1-et.</p>" +
          THINK(`Miért nem lehet a START bit 1?`, `Mert a nyugalmi vonal is 1. Az égő lámpán senki sem veszi észre, hogy „most még jobban ég”. Csak a <strong>kialvás</strong> látszik.`) +
          SAY(`A keret a START bittel kezdődik, amely mindig nulla. Utána jönnek az adatbitek, a legkisebb helyiértékűvel elöl, majd elhagyható paritásbit, végül a STOP bit, amely mindig egy. Nyugalomban a vonal egy. A bitidő a baud rate reciproka, 9600 baudnál kb. 104 mikroszekundum.`),
        keyPoints: ["Sorrend: START (0), adatbitek a D0-tól, paritásbit (ha van), STOP (1).", "Nyugalomban a vonal 1.", "Baud rate: bit másodpercenként. Bitidő = 1 / baud rate.", "9600 baudnál egy bit kb. 104 µs."]
      },
      {
        id: "belso-ut", level: "alap", title: "A futószalag: hogyan lesz nyolc bitből sor?", src: "A6–A8; P11–P15",
        html: STORY(`A program egyszerre nyomja a kezedbe mind a nyolc bitet. A lámpád viszont csak egyet tud mutatni. Mit csinálsz? Leteszed őket sorban az asztalra, és <strong>egyenként</strong> veszed fel. Az UART-ban ez az asztal a léptetőregiszter.`) +
          `<h3>A léptetőregiszter</h3><p>A <strong>regiszter</strong> nyolc rekesz egymás mellett, mindegyikben egy bit. A <strong>léptetőregiszterben</strong> a bitek ütemre egy rekesszel arrébb lépnek, mint a futószalagon:</p>` +
          LOOP("shift", `Balról jobbra: az adó, a vezeték és a vevő. A START és a STOP bitet itt nem rajzoltuk ki.`) +
          fig(figWay(), "Blokkvázlat: a dobozok az áramkör részei, a nyilak a bitek útja.") +
          "<h3>Adatküldés</h3><ol><li>A program beírja a bájtot az <strong>adóregiszterbe</strong>.</li><li>A bájt átkerül az <strong>adóegység</strong> léptetőregiszterébe.</li><li>Onnan bitidőnként egy bit megy ki a TX-re: START, nyolc adatbit, STOP.</li></ol>" +
          "<h3>Adatfogadás</h3><ol><li>A <strong>vevőegység</strong> az RX-et figyeli, és a START bitre indul.</li><li>Minden bitet a <strong>közepén</strong> olvas le, mert ott van a legmesszebb a két szintváltástól. A bitek a léptetőregiszterbe lépnek.</li><li>A kész bájt a <strong>vevőregiszterbe</strong> kerül. Egy jelzés szól a programnak, hogy kiolvashatja.</li></ol>" +
          fig(drawFrame({ v: A, par: null, stops: 1, marks: true, flags: [2] }), "Idődiagram: a zöld pontoknál olvas a vevő. A „vett bájt kész” jelzés a STOP bit közepén vált 1-re.") +
          THINK(`Miért a bit közepén olvas a vevő, és nem az elején?`, `Az elején épp <strong>váltás</strong> van, és ha az órák egy hajszálnyit eltérnek, a szomszéd bitet olvasná. A közepe van a legmesszebb mindkét széltől.`) +
          SAY(`Küldésnél a program az adóregiszterbe írja a bájtot, onnan a léptetőregiszterbe kerül, és bitenként megy ki a TX-re. Fogadásnál a vevő a START-ra indul, minden bitet a közepén olvas, a bitek a léptetőregiszterben gyűlnek, a kész bájt a vevőregiszterbe kerül.`),
        keyPoints: ["Küldés: adóregiszter → léptetőregiszter → TX.", "Fogadás: RX → léptetőregiszter → vevőregiszter.", "A vevő a START-ra indul, és minden bitet a közepén olvas."]
      },

      // ============================== HALADO
      {
        id: "szinkron-aszinkron", level: "halado", title: "Melyik mikor jó? Az átviteli módok mérlege", src: "A1, A2; P1, P2; H57, H62",
        html: STORY(`A vizsgáztató szereti a „hasonlítsa össze” kérdést. Két kérdéspárt kell fejben tartanod: <strong>hány lámpa</strong> (soros vagy párhuzamos), és <strong>van-e karmester</strong> (szinkron vagy aszinkron).`) +
          "<h3>Soros és párhuzamos</h3>" +
          table(["Szempont", "Soros", "Párhuzamos"], [
            ["Bitek", "egymás után", "egy bájt bitjei egyszerre"],
            ["Adat~vezeték", "1 irányon~ként", "8"],
            ["Egy bájt ideje (1 bit: 1 µs)", "8 µs", "1 µs"],
            ["Előny", "olcsó, nagyobb távra is jó", "ütemenként nyolcszor annyi adat"],
            ["Hátrány", "azonos bitidővel lassabb", "sok vezeték, drága, rövid távra való"]
          ]) +
          "<p>A párhuzamos átvitelhez a nyolc adatvezeték mellé szinkronizáló vagy vezérlő vezeték is kell. Nagy sebességnél két dolog korlátozza:</p><ul><li><strong>Elcsúszás:</strong> a nyolc vezeték késleltetése nem teljesen egyforma, ezért a bitek nem egyszerre érnek oda.</li><li><strong>Áthallás:</strong> az egymás mellett futó vezetékek zavarják egymást.</li></ul>" +
          "<p>A soros átvitel akár több méterre is könnyen megoldható. Ipari soros szabványok: RS-232, RS-422, RS-485.</p>" +
          "<h3>Szinkron és aszinkron</h3>" +
          table(["Szempont", "Szinkron", "Aszinkron"], [
            ["Közös órajel", "van, külön vezetéken", "nincs"],
            ["Mikor olvas a vevő?", "az órajel szerint", "a saját órája szerint, a START-tól számolva"],
            ["Bájtonkénti START és STOP bit", "nem kell", "kell"],
            ["Előny", "nem kell előre azonos sebes~séget beállítani", "egy vezetékkel kevesebb"],
            ["Példa", "SPI, I²C", "UART"]
          ]) +
          "<p>Az SPI és az I²C két másik soros átviteli mód, mindkettőhöz tartozik órajelvezeték. (Az I²C-nél is van START és STOP nevű jelzés, de az nem bájtonkénti bit, hanem az egész üzenet elejét és végét jelzi.)</p>" +
          "<p>Az aszinkron átvitelnél a két óra soha nem teljesen egyforma. Ezért a vevő <strong>minden keret elején</strong>, a START élénél újra a kerethez igazodik. Az <strong>él</strong> a szintváltás pillanata; az 1 → 0 váltás a <strong>lefutó él</strong>. Így az eltérés nem gyűlik össze keretről keretre.</p>" +
          "<p>Az <strong>USART</strong> nevű változat egy S betűvel több (Synchronous). <strong>Gyakori tévedés</strong>, hogy az USART csak szinkron módban működik. Valójában szinkron és aszinkron módban is; az UART csak aszinkronban. Szinkron módban egy negyedik vezeték is kell, az órajel.</p>" +
          THINK(`A két óra soha nem jár teljesen egyformán. Miért nem csúszik szét egy egymillió bájtos üzenet?`, `Mert a vevő <strong>minden bájt START élénél</strong> nulláról kezdi a számolást. A csúszásnak csak egyetlen keretnyi ideje van.`) +
          SAY(`A soros átvitel olcsó, és nagyobb távra is jó. A párhuzamos ütemenként több adatot visz, de drága, és az elcsúszás meg az áthallás korlátozza. A szinkron átvitelhez órajelvezeték kell, az aszinkronhoz START és STOP bit és egyeztetett sebesség.`),
        keyPoints: ["Soros: kevés vezeték, olcsó, nagyobb távra jó. Párhuzamos: gyors ütemenként, de sok vezeték és rövid táv.", "A párhuzamos átvitelt az elcsúszás és az áthallás korlátozza.", "Szinkron: órajelvezeték kell. Aszinkron: START és STOP bit és egyeztetett sebesség kell.", "A vevő minden START élnél újra igazodik."]
      },
      {
        id: "uart-felepites", level: "halado", title: "Mi van az UART dobozában?", src: "A3, A8; P3–P6",
        html: STORY(`A processzor drága idejét nem lehet villogtatásra pazarolni. Kell egy <strong>titkár</strong>, akinek odaadja a levelet, és aki elintézi a többit. Ez a titkár az UART.`) +
          `<h3>Egy titkár a processzornak</h3>` +
          "<p>Az <strong>interfész</strong> az a csatlakozási felület, amelyen át egy eszköz másik eszközzel kommunikál. Az UART önálló áramköri egység, vagyis <strong>periféria</strong> a mikrovezérlőn belül. A <strong>processzortól</strong> (a mikrovezérlő programot végrehajtó részétől) párhuzamosan, egyszerre kapja a bájt nyolc bitjét, és sorosan küldi ki. Vételnél fordítva: a sorosan érkező bitekből rak össze egy bájtot. Közben a processzor mással foglalkozhat. Az UART szabályai egyszerűek, ezért programból, két digitális lábbal is megvalósíthatók, de csak kisebb sebességgel.</p>" +
          "<h3>Blokkvázlat</h3>" + fig(figInside(), "A küldendő bájtok és a beállítások az adatbuszon át jutnak az UART-ba, a vett bájtok és a jelzések ugyanott ki. A baud rate generátor adja az ütemet az adó- és a vevőegységnek.") +
          "<ul><li><strong>Adatbusz:</strong> közös belső vezetékköteg, ezen mennek a bájtok a processzor és az egységek között.</li><li><strong>Baud rate generátor:</strong> a rendszerórajelből (a mikrovezérlő saját, gyors órajeléből) osztással állítja elő az adás és a vétel ütemét.</li><li><strong>Adóegység:</strong> adóregiszter, léptetőregiszter, TX.</li><li><strong>Vevőegység:</strong> RX, mintavevő, léptetőregiszter, vevőregiszter.</li><li><strong>Vezérlő- és állapotregiszterek:</strong> itt állítja be a program a formátumot, és itt olvassa ki a jelzéseket.</li></ul>" +
          "<h3>Két eszköz összekapcsolása</h3>" + FIG_PAIR +
          "<p>A TX és az RX neve mindig az <strong>adott eszköz szemszögéből</strong> értendő. A kapcsolat <strong>pont–pont</strong>, vagyis két eszköz között jön létre. A két oldalon egyeznie kell a baud rate-nek, az adatbitek számának, a paritásnak és a STOP bitek számának. A jelszinteknek is össze kell illeniük.</p>" +
          `<h3>Irányok</h3><p>A lámpás nyelvén: ha csak neked van lámpád, az <strong>szimplex</strong>. Ha mindkettőtöknek van, de egyszerre csak egyikőtök adhat, az <strong>félduplex</strong>. Ha egyszerre adtok és figyeltek is, az <strong>full-duplex</strong>.</p>` +
          fig(figDirs(), "Az UART külön TX és RX vezetékkel full-duplex.") +
          "<h3>A kapcsolat öt rétege</h3>" +
          table(["Réteg", "Mit határoz meg?"], [
            ["fizikai", "csatlakozó, három vezeték"],
            ["elektromos", "feszültségszint: 3,3 V vagy 5 V"],
            ["logikai", "melyik feszültség a 0 és az 1: 0 V = 0; 3,3 V vagy 5 V = 1"],
            ["adat", "sebesség, adatbitek, paritás, STOP bitek"],
            ["alkal~mazási", "a bájtok sorrendje és jelentése, üzenetek"]
          ]) +
          THINK(`A két oldalon minden be van állítva, csak az egyik 8N1, a másik 8E1. Mi lesz?`, `A 8E1-es vevő <strong>paritásbitet vár</strong> ott, ahol a másik már STOP-ot küld. Hibásnak látja a bájtokat, pedig a vezeték tökéletes.`) +
          SAY(`Az UART részei: a baud rate generátor, az adóegység, a vevőegység, valamint a vezérlő- és állapotregiszterek. A processzortól párhuzamosan kapja a bájtot, és sorosan küldi. Két eszköznél a TX és az RX keresztben van, a föld közös, a beállítások egyeznek. Külön vezetékekkel full-duplex.`),
        keyPoints: ["Részei: baud rate generátor, adóegység, vevőegység, vezérlő- és állapotregiszterek.", "Párhuzamos ↔ soros átalakítás, a processzortól függetlenül.", "Összekapcsolás: TX–RX keresztben, közös GND, azonos beállítások.", "Külön TX és RX vezetékkel full-duplex."]
      },
      {
        id: "adatkeret", level: "halado", title: "A keret bitről bitre", src: "A4; P7, P8; H52, H53, H55, H56",
        html: STORY(`A barátod visszaüzen: „A kilencedik villanás mi volt?” Jó kérdés. Ha közben elment egy autó, és eltakarta a lámpát, honnan tudná, hogy <strong>elrontotta</strong>? Erre való az egyik bit.`) +
          `<h3>A négy szereplő</h3>` +
          table(["Bit", "Darab", "Szint", "Szerep"], [
            ["<strong>START</strong>", "1", "0", "az 1 → 0 él indítja a vevőt"],
            ["<strong>adat</strong>", "5–9, általában 8", "0 vagy 1", "a hasznos adat, D0 elöl"],
            ["<strong>paritás</strong>", "0 vagy 1", "0 vagy 1", "hibajelzés"],
            ["<strong>STOP</strong>", "1 vagy 2", "1", "lezárja a keretet"]
          ]) +
          "<p>A <strong>D0</strong> a legkisebb helyi értékű bit, röviden <strong>LSB</strong>. Ez megy elöl, ezért a vonalon a bitek a leírthoz képest fordított sorrendben látszanak. A STOP azért 1, hogy a következő START-nál <strong>legyen lefutó él</strong>.</p>" +
          "<h3>A formátum rövid jele</h3><p>A <strong>8N1</strong> a leggyakoribb: 8 adatbit, nincs paritás (N), 1 STOP bit. A START-tal együtt ez <strong>10 bit</strong>. A <strong>8E1</strong> páros (E), a <strong>8O1</strong> páratlan (O) paritást jelent, ezek 11 bitesek.</p>" +
          `<h3>Paritásbit</h3><p>Megbeszélitek, hogy a fényes villanások száma <strong>mindig páros</strong> legyen. Ha páratlan jönne ki, hozzáteszel egyet. Ha a barátod páratlant számol, tudja, hogy valami elromlott.</p>` +
          "<p>Az adó úgy választja meg, hogy az adatbitekben és a paritásbitben az egyesek <strong>együttes száma</strong> páros paritásnál páros, páratlan paritásnál páratlan legyen. A vevő újraszámolja.</p>" +
          "<ul><li>Példa: „A” = 01000001. Két egyes van benne, ezért a páros paritásbit 0, a páratlan 1.</li><li>Ha <strong>páratlan számú</strong> bit sérül meg (például egy), a paritás elromlik, a hiba látszik.</li><li>Ha <strong>páros számú</strong> bit sérül meg (például kettő), a hiba rejtve marad.</li><li>Javítani nem tud, csak jelez.</li></ul>" +
          "<p><strong>Gyakori tévedés</strong>, hogy paritásbit mindig van a keretben. Valójában elhagyható, és a 8N1-ben nincs is.</p>" +
          TRY(`Rakj össze egy keretet a saját betűddel:`) +
          THINK(`„C” = 01000011. Mennyi a páros paritásbit?`, `Három egyes van benne, ez páratlan, ezért a paritásbit <strong>1</strong>. Így összesen négy lesz.`) +
          SAY(`A START egy bit, értéke nulla. Az adat általában nyolc bit, a legkisebb helyiértékű megy elöl. A paritásbit elhagyható, az egyesek számát egészíti ki párosra vagy páratlanra. A STOP egy vagy két bit, értéke egy. A 8N1 formátum összesen tíz bit.`),
        widget: frameWidget,
        keyPoints: ["START: 1 bit, 0. Adat: 5–9 bit, LSB elöl. Paritás: 0 vagy 1 bit. STOP: 1 vagy 2 bit, 1.", "8N1: 8 adatbit, nincs paritás, 1 STOP; összesen 10 bit.", "Páros paritás: az egyesek száma a paritásbittel együtt páros.", "A paritás páratlan számú hibás bitet jelez, javítani nem tud."]
      },
      {
        id: "baud-bitido", level: "halado", title: "Milyen gyorsan villogjunk?", src: "A4, A5; P9, P10; H54, H61",
        html: STORY(`A doboz szerint 9600 baud. Te gyorsan osztasz nyolccal, és azt mondod: 1200 betű másodpercenként. A vizsgáztató felhúzza a szemöldökét. <strong>Mit felejtettél el?</strong>`) +
          `<h3>A tempó</h3>` +
          "<p>A <strong>baud rate</strong> pontosan: a másodpercenkénti <strong>jelváltások</strong> (szimbólumok) száma. Az UART-nál egy szimbólum egy bit, ezért itt a baud rate számra megegyezik a bit/s értékkel.</p>" +
          "<div class='eq' role='math' aria-label='bitidő egyenlő 1, osztva: baud rate'>bitidő = <span class='fr'><span>1</span><span>baud rate</span></span></div><ul class='eq-parts'><li><strong>bitidő</strong>: egy bit hossza a vonalon, másodpercben</li><li><strong>baud rate</strong>: a másodpercenkénti jelváltások száma</li></ul><p>9600 baudnál 1 / 9600 s = 104,2 µs, kerekítve 104 µs.</p>" +
          "<h3>Mennyi ebből a hasznos adat?</h3><p>8N1 formátumnál egy bájthoz <strong>10 bitet</strong> kell elküldeni. Tehát 9600 baudnál:</p><ul><li>egy keret ideje 10 × 104,2 µs ≈ <strong>1,04 ms</strong>;</li><li>9600 / 10 = <strong>960 bájt/s</strong>;</li><li>a bitek 80 %-a hasznos.</li></ul>" +
          table(["Baud rate", "Bitidő", "Hasznos adat (8N1)"], [["4800", "208,3 µs", "480 bájt/s"], ["9600", "104,2 µs", "960 bájt/s"], ["19 200", "52,1 µs", "1920 bájt/s"], ["38 400", "26,0 µs", "3840 bájt/s"], ["57 600", "17,4 µs", "5760 bájt/s"], ["115 200", "8,68 µs", "11 520 bájt/s"]]) +
          "<p><strong>Gyakori tévedés</strong>, hogy a 9600 baud 8N1 formátumnál 1200 bájt/s. Valójában 960 bájt/s, mert a START és a STOP bit is időt foglal. Az 1200 a 9600 / 8, vagyis csak nyolc bittel számol.</p>" +
          TRY(`Számolj más értékekkel:`) +
          THINK(`115 200 baud, 8N1. Hány bájt másodpercenként?`, `10-zel osztasz, nem 8-cal: <strong>11 520</strong>. A START és a STOP is helyet foglal.`) +
          SAY(`A baud rate a másodpercenkénti jelváltások száma, UART-nál megegyezik a bit per szekundummal. A bitidő ennek a reciproka, 9600 baudnál 104 mikroszekundum. 8N1 formátumnál egy bájthoz tíz bit kell, ezért 9600 baudnál 960 bájt megy át másodpercenként.`),
        widget: calcWidget,
        keyPoints: ["Baud rate: jelváltások száma másodpercenként; UART-nál egyenlő a bit/s értékkel.", "Bitidő = 1 / baud rate; 9600 → 104,2 µs; 115 200 → 8,68 µs.", "8N1: 10 bit bájtonként, 9600 baudnál 960 bájt/s, 1,04 ms keretidő."]
      },
      {
        id: "adas-vetel", level: "halado", title: "Küldés és fogadás, lépésről lépésre", src: "A6, A7; P11, P12, P15",
        html: STORY(`Megkérik, hogy mondd el a folyamatot elejétől a végéig. Kétszer játszod el ugyanazt a jelenetet: először te vagy a <strong>lámpás</strong>, aztán te vagy a <strong>szem</strong>.`) +
          "<h3>Adatküldés</h3><ol><li>A program megnézi, hogy az <strong>adóregiszter üres</strong>-e. Ha igen, beírja a bájtot.</li><li>Az UART a bájtot a léptetőregiszterbe teszi át.</li><li>A TX-et egy bitidőre 0-ra viszi: ez a <strong>START</strong>.</li><li>Kiadja a nyolc adatbitet, D0-val kezdve, mindegyiket egy bitidőre.</li><li>Ha be van állítva, kiadja a <strong>paritásbitet</strong>.</li><li>Legalább egy bitidőre 1-et ad: ez a <strong>STOP</strong>.</li><li>A vonal 1 marad, vagy rögtön jön a következő START.</li></ol>" +
          "<h3>Adatfogadás 9600 baudnál</h3>" + fig(figSample(), "A keret eleje, D0 = 1 és D1 = 0 esetén.") +
          "<ol><li>A vevő figyeli az RX-et. A <strong>lefutó él</strong> jelzi, hogy START jöhet.</li><li>Vár <strong>fél bitidőt, 52 µs-ot</strong>, és újra megnézi a vonalat. Ha még 0, valóban START jött. Ha már 1, csak zavar volt.</li><li>Ezután <strong>bitidőnként, 104 µs-onként</strong> vesz mintát, azaz leolvassa a vonalat. Így mindig egy bit közepén jár.</li><li>A biteket a léptetőregiszterbe lépteti.</li><li>Ha van paritásbit, ellenőrzi. Megnézi, hogy a STOP helyén 1 van-e.</li><li>A bájtot a <strong>vevőregiszterbe</strong> teszi, és jelez: <strong>vett bájt kész</strong>.</li></ol>" +
          "<p><strong>Miért a bit közepén?</strong> Ott van a legmesszebb mindkét éltől. Ha a két óra kicsit eltér, a minta akkor is a jó bitre esik.</p>" +
          THINK(`A vonal egy pillanatra 0 lesz egy szikra miatt, aztán rögtön vissza 1. Elindul a vétel?`, `Elindulna, de fél bitidő múlva a vevő <strong>újra megnézi</strong>. Ha már 1, tudja, hogy csak zavar volt, és vár tovább.`) +
          SAY(`Küldésnél a program az üres adóregiszterbe írja a bájtot, az átkerül a léptetőregiszterbe, majd START, adatbitek, esetleg paritás és STOP megy ki. Fogadásnál a lefutó él után fél bitidővel ellenőrzöm a START-ot, majd bitidőnként egy mintát veszek, mindig a bit közepén.`),
        keyPoints: ["Küldés: adóregiszter üres → írás → léptetőregiszter → START, adat, paritás, STOP.", "Fogadás: lefutó él, fél bitidő múlva START-ellenőrzés, majd bitidőnként egy minta.", "9600 baudnál fél bitidő 52 µs, egy bitidő 104 µs.", "A bit közepe van a legmesszebb az élektől."]
      },

      // ============================== INTENZIV
      {
        id: "ado-egyseg", level: "intenziv", title: "Az adó belülről", src: "A6, A8; P11, P13; G6; H58",
        html: STORY(`Ha csak egy asztalod volna, minden betű után meg kellene várnod, amíg az utolsó villanás is kimegy. Két asztallal viszont a következő levelet már oda lehet tenni, <strong>miközben még villogsz</strong>. Így nincs szünet.`) +
          `<h3>A két asztal</h3>` +
          FIG_TX +
          "<ul><li><strong>Adóregiszter:</strong> ide írja a program a bájtot. Várakozóhely.</li><li><strong>Léptetőregiszter:</strong> egyszerre kapja meg a nyolc bitet, és egyenként adja ki. Tehát <strong>párhuzamos be, soros ki</strong>.</li><li><strong>Paritásképző:</strong> az adatbitekből kiszámolja a paritásbitet, ha kell.</li><li><strong>Adásvezérlő:</strong> a baud rate generátor ütemére bitidőnként egyet léptet, és beilleszti a START és a STOP bitet.</li></ul>" +
          "<h3>A két jelzés</h3>" + fig(drawFrame({ v: A, par: null, stops: 1, time: true, flags: [0, 1] }), "8N1 keret. A „küldés befejeződött” itt azért vált, mert nincs újabb bájt.") +
          "<ul><li><strong>Adóregiszter üres:</strong> 1, ha írható. Íráskor 0 lesz, és <strong>már a START elején</strong> újra 1, mert a bájt átkerült a léptetőregiszterbe.</li><li><strong>Küldés befejeződött:</strong> akkor vált 1-re, amikor a STOP bit is kiment, és nem vár új bájt.</li></ul>" +
          "<p>A következő bájthoz tehát elég az „adóregiszter üres” jelzés. Nem kell megvárni, hogy a keret kimenjen. Így a keretek szünet nélkül követhetik egymást. Próbáld ki: írd be a 2. bájtot, miközben az első még megy.</p>" +
          `<div data-widget></div>` +
          THINK(`Ki akarod kapcsolni az UART-ot, hogy spórolj az árammal. Melyik jelzést várod meg?`, `A <strong>küldés befejeződött</strong> jelzést. Az „adóregiszter üres” már a START elején igaz, akkor még majdnem az egész bájt kint sincs.`) +
          SAY(`Az adóegységben az adóregiszter a várakozóhely, a léptetőregiszter pedig párhuzamosan kapja meg a bájtot, és sorosan adja ki. Mellettük paritásképző, adásvezérlő és baud rate generátor van. Az „adóregiszter üres” már a START elején jelez, a „küldés befejeződött” csak az utolsó STOP után.`),
        widget: txWidget,
        keyPoints: ["Adóregiszter → léptetőregiszter (párhuzamos be, soros ki) → TX.", "Mellette paritásképző, adásvezérlő, baud rate generátor.", "Adóregiszter üres: már a START elején újra írható.", "Küldés befejeződött: az utolsó STOP bit is kiment."]
      },
      {
        id: "vevo-egyseg", level: "intenziv", title: "A vevő belülről: tizenhatszor odanéz", src: "A7, A8; P12, P14, P15; G6",
        html: STORY(`A barátod nem tudja, mikor kezdesz. Ezért <strong>nagyon sűrűn</strong> pillant az ablakodra: egyetlen villanásod alatt tizenhatszor. Így szinte azonnal észreveszi, amikor kialszik a lámpa.`) +
          `<h3>A szereplők</h3>` +
          FIG_RX +
          "<ul><li><strong>Mintavevő:</strong> figyeli az RX-et, és a megfelelő ütemben leolvassa.</li><li><strong>Léptetőregiszter:</strong> bitenként telik meg, és egyszerre adja tovább a bájtot. Tehát <strong>soros be, párhuzamos ki</strong>.</li><li><strong>Vevőregiszter:</strong> innen olvassa ki a program a kész bájtot.</li><li><strong>Paritás-ellenőrző:</strong> összeveti a paritásbitet a beérkezett adatbitekkel.</li><li><strong>Vételvezérlő:</strong> megadja, mikor kell mintát venni, ellenőrzi a START és a STOP bitet, majd jelez.</li></ul>" +
          "<h3>16-szoros túlmintavételezés</h3><p>A vevő nem tudja előre, mikor jön a START. Ezért sűrűn figyel: jellemzően a baud rate <strong>16-szorosával</strong>. Egy bitidő így 16 apró ütem.</p>" +
          "<ol><li>A lefutó élnél elkezd számolni.</li><li>A <strong>8. ütemnél</strong>, a START közepén ellenőriz: ha a vonal még 0, valódi START jött.</li><li>Innen <strong>16 ütemenként</strong> vesz mintát: a 24., a 40., az 56. ütemnél és így tovább, mindig bitközépen.</li></ol>" +
          "<h3>Idődiagram</h3>" + fig(drawFrame({ v: A, par: 0, stops: 1, marks: true, flags: [2] }), "8E1 keret, páros paritásbittel. Zöld pont: mintavétel. A „vett bájt kész” a STOP bit mintája után vált 1-re.") +
          TRY(`Nézd meg bitről bitre, és próbáld ki a zavart és a hibákat is:`) +
          THINK(`Miért a 8. ütemnél ellenőrzi a START-ot, nem az 1.-nél?`, `Mert 16 ütem egy bit, a 8. a <strong>közepe</strong>. Onnan 16-osával lépve minden további minta is bitközépre esik.`) +
          SAY(`A vevő a baud rate tizenhatszorosával figyeli a vonalat. A lefutó éltől a 8. ütemnél ellenőrzi a START-ot, utána 16 ütemenként vesz mintát, mindig a bit közepén. A bitek a léptetőregiszterbe lépnek, a kész bájt a vevőregiszterbe kerül, és jelzés szól róla.`),
        widget: rxWidget,
        keyPoints: ["RX → mintavevő → léptetőregiszter (soros be, párhuzamos ki) → vevőregiszter.", "Túlmintavételezés: egy bitidő 16 ütem.", "START-ellenőrzés a 8. ütemnél, utána 16 ütemenként egy minta.", "Vett bájt kész: a STOP bit mintája után."]
      },
      {
        id: "baud-eloallitas", level: "intenziv", title: "Ha a két óra nem jár egyformán", src: "A5; P15; H60, H63",
        html: STORY(`A barátod órája picit siet. Az első villanásnál még jókor néz oda. A másodiknál is. A kilencediknél viszont már <strong>a szomszéd bitet</strong> látja. Mennyi eltérés fér bele?`) +
          `<h3>Honnan jön a tempó?</h3>` +
          "<p>A baud rate generátor a mikrovezérlő <strong>rendszerórajelét</strong> osztja le. A beállítható egész szám <strong>N</strong>; a generátor az órajelet (N + 1)-gyel, a mintavétel miatt pedig még 16-tal osztja:</p>" +
          "<div class='eq' role='math' aria-label='baud egyenlő f, osztva: 16 szorozva (N plusz 1)'>baud = <span class='fr'><span><i>f</i></span><span>16 · (<i>N</i> + 1)</span></span></div><ul class='eq-parts'><li><strong>baud</strong>: az előállított baud rate</li><li><strong>f</strong>: a rendszerórajel frekvenciája</li><li><strong>16</strong>: a túlmintavételezés ütemszáma</li><li><strong>N</strong>: a beállítható osztó, egész szám</li></ul><p>Ebből a beállítandó osztó:</p><div class='eq is-step' role='math' aria-label='N egyenlő f, osztva: 16 szorozva baud, mínusz 1'><i>N</i> = <span class='fr'><span><i>f</i></span><span>16 · baud</span></span> − 1</div><p>Az N csak <strong>egész</strong> lehet, ezért kerekíteni kell, és maradhat eltérés:</p>" +
          table(["f", "Baud rate", "N", "Eltérés"], [["8 MHz", "9600", "51", "+0,2 %, jó"], ["8 MHz", "115 200", "3", "+8,5 %, rossz"], ["11,0592 MHz", "115 200", "5", "0 %, pontos"]]) +
          "<p>Akkor nincs eltérés, ha a rendszerórajel a baud rate <strong>16-szorosának egész számú többszöröse</strong>. A pontos órajelhez külső <strong>kvarcot</strong> szokás használni, mert a beépített oszcillátor (órajelet előállító áramkör) frekvenciája kevésbé stabil.</p>" +
          `<h3>Mekkora eltérés fér bele?</h3>` +
          LOOP("drift", `Ugyanaz a tíz bites keret kétszer. A pöttyök a vevő leolvasásai; a rajzon a siető óra 7 százalékkal gyorsabb.`) +
          "<p>A vevő csak a START élnél igazodik. Ha a két óra eltér, a minták bitről bitre egyre messzebb csúsznak a bit közepétől. 8N1 keretnél az utolsó minta kb. 9,5 bitidővel az él után van. Itt legfeljebb fél bitidő csúszás fér el: 0,5 / 9,5 ≈ 5 %. Ez az elvi határ a két fél közt <strong>összesen</strong>. Tartalék is kell, ezért a gyakorlatban legfeljebb <strong>±2–3 %</strong> ajánlott.</p>" +
          TRY(`Válassz órajelet és sebességet, és nézd meg, mekkora lesz az eltérés:`) +
          THINK(`Miért gyártanak 11,0592 MHz-es kvarcot? Ki talált ki ilyen furcsa számot?`, `Mert ez a 115 200 baud <strong>16-szorosának pontosan a 6-szorosa</strong>. Így az osztás maradék nélkül kijön, nincs eltérés.`) +
          SAY(`A baud rate generátor a rendszerórajelet osztja: baud egyenlő f per 16-szor N plusz 1. N csak egész lehet, ezért maradhat eltérés. A vevő csak a START-nál igazodik, az utolsó minta 9 és fél bitidővel később van, ezért az elvi határ 5 százalék, a gyakorlatban 2–3.`),
        widget: baudWidget,
        keyPoints: ["N = f / (16 · baud) − 1, egészre kerekítve.", "8 MHz, 9600: N = 51, +0,2 %. 8 MHz, 115 200: N = 3, +8,5 %, nem használható.", "11,0592 MHz, 115 200: N = 5, 0 % eltérés.", "Elvi határ kb. 5 %, ajánlott legfeljebb ±2–3 %."]
      },
      {
        id: "hibak", level: "intenziv", title: "Amikor félremegy: a három vételi hiba", src: "A7; P12, P15; H59",
        html: STORY(`Elment egy autó az ablak előtt. A barátod elálmosodott. Vagy olyan gyorsan küldöd a betűket, hogy nem győzi leírni. Három baj, három külön neve van.`) +
          `<h3>A három hiba</h3>` +
          table(["Hiba", "Mit lát a vevő?", "Jellemző ok"], [
            ["<strong>keretezési</strong>", "a STOP helyén 0 van", "eltérő baud rate vagy formátum, zavar"],
            ["<strong>paritás-</strong>", "az egyesek száma nem felel meg a paritásnak", "egy bit megsérült"],
            ["<strong>túlcsor~dulási</strong>", "új bájt érkezett, de az előzőt még nem olvasta ki a program", "lassú kiolvasás"]
          ]) +
          "<p>Túlcsorduláskor <strong>egy bájt elvész</strong>. Hogy a régi vagy az új, az az eszköztől függ. 9600 baudnál, 8N1 formátumnál folyamatos vételnél kb. 1 ms-onként jön új bájt, ennyi idő van a kiolvasásra.</p>" +
          `<h3>Honnan tudja a program, hogy bájt érkezett?</h3><p>Csomagot vársz. Vagy ötpercenként kinézel az ajtón, vagy <strong>megvárod, amíg csengetnek</strong>. A programnak is ez a két lehetősége van:</p>` +
          "<ul><li><strong>Lekérdezés</strong> (polling): a program újra és újra megnézi a „vett bájt kész” jelzést. Egyszerű, de leköti a processzort.</li><li><strong>Megszakítás</strong> (interrupt): a kész bájt félbeszakítja a futó programot, egy rövid kiszolgáló rutin kiolvassa, majd a program folytatódik. Két bájt érkezése között a processzor mással foglalkozhat.</li></ul>" +
          THINK(`A STOP helyén mindig 0-t lát a vevő, minden második bájtnál. Mire gyanakszol először?`, `Eltérő <strong>baud rate-re</strong> vagy formátumra. Ha egyszer-egyszer fordulna elő, inkább zavarra.`) +
          SAY(`Keretezési hiba, ha a STOP helyén nulla van. Paritáshiba, ha nem stimmel az egyesek száma. Túlcsordulás, ha a program nem olvasta ki időben az előző bájtot. A program lekérdezéssel vagy megszakítással veszi észre, hogy bájt érkezett.`),
        keyPoints: ["Keretezési hiba: a STOP helyén 0.", "Paritáshiba: nem stimmel az egyesek száma.", "Túlcsordulás: a program nem olvasta ki időben a bájtot, adat vész el.", "Lekérdezés: a program figyel. Megszakítás: a kész bájt szól."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "A1–A8; P1–P15; G6",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a két ablakra: <strong>hány lámpa</strong> (soros, párhuzamos) → <strong>van-e karmester</strong> (szinkron, aszinkron) → <strong>lámpa és szem</strong> (TX, RX keresztben) → <strong>„kialudt, figyelj!”</strong> (a keret) → <strong>milyen tempóban</strong> (baud) → <strong>két asztal</strong> (az adó és a vevő belseje).`) +
          "<p>Mondd végig hangosan, és közben rajzold le a négy ábrát. A szöveg kimondva kb. 6 perc, a négy rajz egyenként kb. egy perc, együtt tehát nagyjából 10 perc. Ha sürget az idő, a dőlt betűvel megjelölt három pontot kihagyhatod, ezzel kb. fél percet nyersz.</p>" +
          "<h3>1. Soros és párhuzamos adatátvitel</h3><ul><li><strong>Soros:</strong> a bitek egymás után mennek, egy adatvezetéken. Kevés vezeték kell, olcsó, és nagyobb távolságra is jó.</li><li><strong>Párhuzamos:</strong> egy bájt nyolc bitje egyszerre megy, nyolc adatvezetéken. Ha egy bit 1 µs, a bájt 1 µs alatt ér át, sorosan 8 µs alatt.</li><li>A párhuzamos ára a sok vezeték. Nagy sebességnél a vezetékek eltérő késleltetése és az áthallás korlátozza, ezért rövid távra való.</li></ul>" +
          "<h3>2. Szinkron és aszinkron adatátvitel</h3><ul><li><strong>Szinkron:</strong> külön vezetéken közös órajel jelzi, mikor kell olvasni. Ilyen az SPI és az I²C.</li><li><strong>Aszinkron:</strong> nincs közös órajel. Mindkét fél a saját óráját használja, előre egyeztetett, azonos sebességgel. A vevő minden keret elején a START élhez igazodik. Eggyel kevesebb vezeték kell. Ilyen az UART.</li><li>Az USART mindkét módot tudja. <em>Ha kevés az idő, ez kimaradhat.</em></li></ul>" +
          "<h3>3. Az UART felépítése, TX és RX, két eszköz összekapcsolása</h3><p>Az UART univerzális aszinkron adó-vevő (Universal Asynchronous Receiver Transmitter), a mikrovezérlő önálló egysége: a párhuzamosan kapott bájtot sorosan kiküldi, a sorosan érkezőt párhuzamossá alakítja. Három fő része a baud rate generátor, az adóegység és a vevőegység. Ezekhez vezérlő- és állapotregiszterek tartoznak.</p><p><strong>Első rajz:</strong> két eszköz összekapcsolása.</p>" + FIG_PAIR +
          "<ul><li>A <strong>TX</strong> az eszköz adókimenete, az <strong>RX</strong> a vevőbemenete.</li><li>Az egyik TX-e a másik RX-ére megy, tehát keresztben kötjük őket. A GND közös, mert ehhez mérjük a jelszinteket. Órajelvezeték nincs.</li><li>Pont–pont kapcsolat, két külön adatvezetékkel, ezért full-duplex: egyszerre mehet adat mindkét irányban.</li><li>A két oldalon azonos baud rate, adatbitszám, paritás és STOP-bitszám kell.</li></ul>" +
          "<h3>4. Az adatkeret</h3><p><strong>Második rajz, idődiagram:</strong> a keret, a mintavételi pontok és a jelzések.</p>" + fig(drawFrame({ v: A, par: 0, stops: 1, marks: true, time: true, flags: [0, 2] }), "„A” betű, 01000001, páros paritással (8E1).") +
          "<ul><li>Nyugalomban a vonal 1.</li><li><strong>START:</strong> egy bit, 0. Az 1 → 0 él indítja a vevőt.</li><li><strong>Adatbitek:</strong> 5–9, általában 8, a legkisebb helyi értékű elöl.</li><li><strong>Paritásbit:</strong> elhagyható. Páros paritásnál az egyesek száma a paritásbittel együtt páros. Egy hibás bitet jelez, kettőt nem, és javítani nem tud.</li><li><strong>STOP:</strong> egy vagy két bit, 1. Visszaállítja a nyugalmi szintet, hogy a következő START éle látszódjon.</li><li>A leggyakoribb a <strong>8N1</strong>: 8 adatbit, nincs paritás, 1 STOP, összesen 10 bit.</li></ul>" +
          "<h3>5. Baud rate és bitidő</h3><ul><li>A <strong>baud rate</strong> a másodpercenkénti jelváltások száma. UART-nál ez egyenlő a bit/s értékkel.</li><li>A <strong>bitidő</strong> ennek a reciproka: 9600 baudnál 1 / 9600 s, kb. 104 µs.</li><li>8N1 formátumnál egy bájt 10 bit, ezért 9600 baudnál 960 bájt/s a hasznos sebesség, nem 1200.</li><li>A baud rate-et a rendszerórajel osztásával állítjuk elő: N = f / (16 · baud) − 1. 8 MHz-nél és 9600 baudnál N = 51, az eltérés 0,2 %. Legfeljebb ±2–3 % eltérés ajánlott. <em>Ha kevés az idő, ez kimaradhat.</em></li></ul>" +
          "<h3>6. Az adatküldés és az adóegység</h3><p><strong>Harmadik rajz, blokkvázlat:</strong> az adóegység.</p>" + FIG_TX +
          "<ul><li>A program megvárja, hogy az adóregiszter üres legyen, és beírja a bájtot.</li><li>A bájt átkerül a léptetőregiszterbe. Az adóregiszter ekkor, már a START elején újra írható.</li><li>A léptetőregiszter bitidőnként egy bitet ad a TX-re. Az adásvezérlő beilleszti a START és a STOP bitet, a paritásképző a paritásbitet.</li><li>A „küldés befejeződött” jelzés akkor jön, amikor a STOP bit is kiment, és nincs újabb bájt.</li></ul>" +
          "<h3>7. Az adatfogadás és a vevőegység</h3><p><strong>Negyedik rajz, blokkvázlat:</strong> a vevőegység és a mintavételi pontok.</p>" + FIG_RX +
          "<ul><li>A vevő a baud rate 16-szorosával figyeli az RX-et. A lefutó élnél kezd számolni.</li><li>A 8. ütemnél, a START közepén ellenőrzi, hogy a vonal még mindig 0-e. Ha nem, csak zavar volt.</li><li>Innen 16 ütemenként, mindig a bit közepén vesz mintát. 9600 baudnál ez 52 µs, majd 104 µs-onként. A bit közepe van a legmesszebb az élektől, ezért itt tűri legjobban az órák eltérését.</li><li>A bitek a léptetőregiszterbe lépnek. A vevő ellenőrzi a paritást és a STOP bitet.</li><li>A bájt a vevőregiszterbe kerül, és a „vett bájt kész” jelzés 1-re vált. A program lekérdezéssel vagy megszakítással veszi észre.</li><li><strong>Hibák:</strong> keretezési hiba, ha a STOP helyén 0 van; paritáshiba; túlcsordulás, ha a program nem olvassa ki időben a bájtot. <em>Ha kevés az idő, ez kimaradhat.</em></li></ul>" +
          "<h3>Zárómondat</h3><p>Az UART tehát órajelvezeték nélkül, három vezetéken köt össze két eszközt. A START bit adja a kezdést, az egyeztetett baud rate az ütemet, a STOP bit a lezárást.</p>",
        keyPoints: ["Sorrend: soros és párhuzamos, szinkron és aszinkron, felépítés és bekötés, adatkeret, baud rate és bitidő, adó, vevő.", "Négy rajz: két eszköz, a keret idődiagramja, adóegység, vevőegység.", "Fejből: START 0, STOP 1; 8N1 = 10 bit; 9600 → 104 µs, 960 bájt/s; 8 ütem, majd 16 ütemenként."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a különbség a soros és a párhuzamos átvitel között?", a: "Soros: a bitek egymás után mennek egy adatvezetéken. Párhuzamos: egy bájt nyolc bitje egyszerre megy, nyolc adatvezetéken." },
      { level: "alap", q: "Egy bit 1 µs. Mennyi idő alatt ér át egy bájt sorosan és párhuzamosan?", a: "Sorosan 8 µs, párhuzamosan 1 µs." },
      { level: "alap", q: "Mi a szinkron és az aszinkron adatátvitel?", a: "Szinkron: közös órajel jelzi, mikor kell olvasni. Aszinkron: nincs közös órajel, mindkét fél a saját óráját használja, előre egyeztetett sebességgel." },
      { level: "alap", q: "Mi az UART?", a: "Univerzális aszinkron adó-vevő: áramkör, amely bájtokat küld és fogad sorosan, közös órajel nélkül." },
      { level: "alap", q: "Mi a TX, az RX és a GND szerepe?", a: "TX: ezen küld az eszköz. RX: ezen fogad. GND: közös viszonyítási pont, ehhez mérik a feszültséget." },
      { level: "alap", q: "Hogyan kell összekötni két UART eszközt?", a: "Az egyik TX-ét a másik RX-ével, mindkét irányban, és a két GND-t egymással." },
      { level: "alap", q: "Milyen részei vannak az adatkeretnek, sorrendben?", a: "START bit, adatbitek (D0-val kezdve), paritásbit (ha van), STOP bit." },
      { level: "alap", q: "Milyen szintű a nyugalmi vonal, a START és a STOP bit?", a: "Nyugalom: 1. START: 0. STOP: 1." },
      { level: "alap", q: "Mi a baud rate és a bitidő?", a: "Baud rate: UART-nál a másodpercenként átvitt bitek száma. Bitidő: egy bit ideje a vonalon, 1 / baud rate." },
      { level: "alap", q: "Milyen úton megy ki egy bájt, és milyen úton jön be?", a: "Ki: adóregiszter → léptetőregiszter → TX. Be: RX → léptetőregiszter → vevőregiszter." },

      { level: "halado", q: "Mi korlátozza a párhuzamos átvitelt nagy sebességnél?", a: "Az elcsúszás (a vezetékek késleltetése nem egyforma) és az áthallás (a szomszédos vezetékek zavarják egymást)." },
      { level: "halado", q: "Mi az aszinkron átvitel előnye és hátránya?", a: "Előny: eggyel kevesebb vezeték. Hátrány: a sebességet előre egyeztetni kell, és bájtonként START és STOP bit kell." },
      { level: "halado", q: "Miben tér el az USART az UART-tól?", a: "Az USART szinkron és aszinkron módban is működik, az UART csak aszinkronban." },
      { level: "halado", q: "Melyek az UART fő részei?", a: "Baud rate generátor, adóegység, vevőegység, valamint vezérlő- és állapotregiszterek." },
      { level: "halado", q: "Mit jelent a szimplex, a félduplex és a full-duplex?", a: "Szimplex: csak egy irány. Félduplex: két irány, felváltva. Full-duplex: két irány egyszerre. Az UART külön TX és RX vezetékkel full-duplex." },
      { level: "halado", q: "Mit kell azonosra állítani a két UART eszközön?", a: "A baud rate-et, az adatbitek számát, a paritást és a STOP bitek számát. A jelszinteknek is össze kell illeniük." },
      { level: "halado", q: "Mi a kapcsolat öt rétege?", a: "Fizikai, elektromos, logikai, adat- és alkalmazási réteg." },
      { level: "halado", q: "Mit jelent a 8N1, és hány bites a keret?", a: "8 adatbit, nincs paritás, 1 STOP bit. A START-tal együtt 10 bit." },
      { level: "halado", q: "Hogyan kapjuk meg a páros paritásbitet? Példa: 01000001.", a: "Úgy, hogy az egyesek száma a paritásbittel együtt páros legyen. Itt két egyes van, ezért a paritásbit 0." },
      { level: "halado", q: "Mit vesz észre a paritásbit, és mit nem?", a: "Páratlan számú hibás bitet jelez, páros számút nem. Javítani nem tud." },
      { level: "halado", q: "Rajzold le az „A” betűt (01000001) 8N1 formátumban! Milyen bitek mennek ki?", a: "0, majd 1 0 0 0 0 0 1 0, végül 1. Előtte és utána a vonal 1." },
      { level: "halado", q: "Mennyi a bitidő 9600 és 115 200 baudnál?", a: "9600: 104,2 µs. 115 200: 8,68 µs." },
      { level: "halado", q: "Miért 960 és nem 1200 bájt/s a hasznos sebesség 9600 baudnál, 8N1 formátumnál?", a: "Mert egy bájthoz a START és a STOP bittel együtt 10 bit megy ki: 9600 / 10 = 960." },
      { level: "halado", q: "Mondd el az adatküldés lépéseit!", a: "Az adóregiszter üres → a program beírja a bájtot → átkerül a léptetőregiszterbe → START, adatbitek, paritás (ha van), STOP megy ki a TX-re." },
      { level: "halado", q: "Mikor vesz mintát a vevő 9600 baudnál?", a: "A lefutó él után 52 µs-mal ellenőrzi a START-ot, utána 104 µs-onként vesz mintát, mindig a bit közepén." },
      { level: "halado", q: "Miért a bit közepén vesz mintát a vevő?", a: "Mert ott van a legmesszebb mindkét éltől, így tűri a legjobban a két óra eltérését." },

      { level: "intenziv", q: "Milyen blokkokból áll az adóegység?", a: "Adóregiszter, léptetőregiszter (párhuzamos be, soros ki), TX; mellette paritásképző, adásvezérlő és baud rate generátor." },
      { level: "intenziv", q: "Mi a különbség az „adóregiszter üres” és a „küldés befejeződött” jelzés között?", a: "Az első már a START elején jelez: írható a következő bájt. A második csak akkor, amikor a STOP bit is kiment, és nincs újabb bájt." },
      { level: "intenziv", q: "Milyen blokkokból áll a vevőegység?", a: "RX, mintavevő, léptetőregiszter (soros be, párhuzamos ki), vevőregiszter; mellette vételvezérlő, paritás-ellenőrző és baud rate generátor." },
      { level: "intenziv", q: "Hogyan működik a 16-szoros túlmintavételezés?", a: "Egy bitidő 16 ütem. A lefutó él után a 8. ütemnél ellenőrzi a START-ot, onnan 16 ütemenként vesz mintát." },
      { level: "intenziv", q: "Hogyan kapjuk meg a baud rate generátor N beállítási értékét, és mennyi 8 MHz-nél, 9600 baudnál?", a: "N = f / (16 · baud) − 1, egészre kerekítve. Itt N = 51, az eltérés +0,2 %." },
      { level: "intenziv", q: "Miért nem jó 8 MHz-ről 115 200 baud 16-szoros túlmintavételezésnél?", a: "Mert N csak egész lehet: N = 3 mellett az eltérés +8,5 %, jóval több az ajánlott ±2–3 %-nál." },
      { level: "intenziv", q: "Miért kb. 5 % a két óra eltérésének elvi határa 8N1 keretnél?", a: "Az utolsó minta kb. 9,5 bitidővel a START éle után van, és legfeljebb fél bitidőt csúszhat: 0,5 / 9,5 ≈ 5 %." },
      { level: "intenziv", q: "Mi a három vételi hiba?", a: "Keretezési hiba: a STOP helyén 0 van. Paritáshiba: nem stimmel az egyesek száma. Túlcsordulás: a program nem olvasta ki időben az előző bájtot." },
      { level: "intenziv", q: "Miben tér el a lekérdezés és a megszakítás?", a: "Lekérdezésnél a program folyton figyeli a jelzést. Megszakításnál a kész bájt félbeszakítja a programot, és egy rövid rutin kiolvassa." }
    ],

    quiz: [
      { level: "alap", q: "Hogyan megy át egy bájt soros átvitelnél?", options: ["Nyolc vezetéken, minden bit ugyanakkor", "Egy vezetéken, a bitek egymás után", "Két vezetéken, négy-négy bit felváltva", "Nyolc vezetéken, a bitek egymás után"], answer: 1, explain: "Soros átvitelnél egyetlen adatvezeték van, és a bitek sorban követik egymást rajta. A nyolc vezetéken egyszerre küldött bájt párhuzamos átvitel." },
      { level: "alap", q: "Miből tudja a vevő aszinkron átvitelnél, mikor kezdődik az adat?", options: ["Az adó órajelének első üteméből", "A GND vezeték szintváltásából", "A saját TX lábának a jelzéséből", "A vonalon érkező START bitből"], answer: 3, explain: "Aszinkron átvitelnél nincs közös órajel. A START bit 1 → 0 váltása jelzi a kezdetet, onnan a vevő a saját óráját nézi." },
      { level: "alap", q: "Két UART eszköz adatot cserél. Hová kell kötni az 1. eszköz TX lábát?", options: ["A 2. eszköz RX lábára", "A 2. eszköz TX lábára", "A 2. eszköz GND lábára", "A saját RX lábára"], answer: 0, explain: "Amit az egyik eszköz a TX-en küld, azt a másik az RX-en fogadja. Ezért van keresztben a két adatvezeték." },
      { level: "alap", q: "Milyen szintű a vonal nyugalomban, a START alatt és a STOP alatt?", options: ["Nyugalom 0, START 1, STOP 0", "Nyugalom 1, START 1, STOP 0", "Nyugalom 1, START 0, STOP 1", "Nyugalom 0, START 0, STOP 1"], answer: 2, explain: "A nyugalmi szint 1, ezért a kezdést egy 0 tudja jelezni. A STOP visszaállítja az 1-et." },
      { level: "alap", q: "Mit ad meg a bitidő?", options: ["Hány bit megy át a vonalon egy másodperc alatt", "Mennyi ideig van egy bit a vonalon", "Mennyi idő telik el két keret között", "Hány bitből áll egy teljes adatkeret"], answer: 1, explain: "A bitidő a baud rate reciproka. 9600 baudnál kb. 104 µs." },
      { level: "alap", q: "Mi a léptetőregiszter feladata az adóegységben?", options: ["Tárolja a program következő utasítását", "Összeszámolja, hány keret ment már ki", "Kiválasztja, melyik eszköz kapja a bájtot", "Az egyszerre kapott bájtot bitenként adja ki"], answer: 3, explain: "A bájt egyszerre kerül bele, majd bitidőnként egy bit lép ki belőle a TX-re." },
      { level: "alap", q: "Két eszköz TX és RX vezetéke jól van bekötve, de a GND-jük nincs összekötve. Mi a baj?", options: ["Nincs közös pont, amelyhez a jelszintet mérni lehet", "Nincs órajel, amely megmutatná a bitek határát", "Az adatbitek fordított sorrendben érkeznek meg", "Csak az egyik eszköz tud küldeni, a másik nem"], answer: 0, explain: "A vevő a feszültséget a saját GND-jéhez méri. Ha a két GND nincs összekötve, a jelszint nem értelmezhető megbízhatóan." },

      { level: "halado", q: "Melyik állítás igaz az USART-ra?", options: ["Szinkron módban működik, aszinkronban nem", "Aszinkron módban működik, szinkronban nem", "Szinkron és aszinkron módban is működik", "Aszinkron módban is kell hozzá órajelvezeték"], answer: 2, explain: "Az USART mindkét módot tudja. Az UART csak aszinkron módban működik. Órajelvezeték csak a szinkron módhoz kell." },
      { level: "halado", q: "Az „A” betű bájtja 01000001. Milyen sorrendben küldi ki az UART az adatbitjeit?", options: ["1 0 0 0 0 0 1 0", "0 1 0 0 0 0 0 1", "1 0 1 1 1 1 1 0", "0 0 0 0 0 0 1 1"], answer: 0, explain: "A legkisebb helyi értékű bit, a D0 megy elöl, ezért a leírt bájtot jobbról balra kell olvasni." },
      { level: "halado", q: "Az adat 01101001, a paritás páratlan. Mennyi a paritásbit?", options: ["0, mert az adatban páros számú egyes van", "0, mert az adat első bitje is 0", "1, mert az adat utolsó bitje is 1", "1, mert az adatban négy egyes van"], answer: 3, explain: "Négy egyes páros szám. Páratlan paritásnál a paritásbittel együtt páratlan számú egyes kell, ezért a paritásbit 1, így összesen öt lesz." },
      { level: "halado", q: "19 200 baud, 8N1 formátum, a keretek szünet nélkül követik egymást. Mennyi a hasznos sebesség?", options: ["2400 bájt/s", "1920 bájt/s", "1745 bájt/s", "2133 bájt/s"], answer: 1, explain: "8N1-nél egy bájthoz 10 bit kell: 19 200 / 10 = 1920. A 2400 csak a nyolc adatbittel számol." },
      { level: "halado", q: "Mit tesz a vevő fél bitidővel a keretet kezdő lefutó él után?", options: ["Beolvassa az első adatbitet a léptetőregiszterbe", "Átmásolja a bájtot a vevőregiszterbe", "Újra megnézi, hogy a vonal még mindig 0-e", "Visszajelez az adónak, hogy kész a vételre"], answer: 2, explain: "Ez a START közepe. Ha a vonal még 0, valódi START jött; ha már 1, csak rövid zavar volt." },
      { level: "halado", q: "Két UART eszköz külön TX és RX vezetékkel van összekötve. Milyen a kapcsolat?", options: ["Full-duplex: egyszerre két irányban mehet adat", "Félduplex: felváltva mehet adat a két irányban", "Szimplex: az 1. eszköztől a 2. felé mehet adat", "Szimplex: a 2. eszköztől az 1. felé mehet adat"], answer: 0, explain: "Mindkét iránynak saját vezetéke van, ezért a két eszköz egyszerre is küldhet." },
      { level: "halado", q: "Miért a bitek közepén vesz mintát a vevő?", options: ["Ott a legnagyobb a vonal feszültsége", "Ott van a legmesszebb az élektől", "Ott küldi ki az adó a következő bitet", "Ott vált szintet az adó közös órajele"], answer: 1, explain: "Az éleknél vált a szint. A bit közepén van a legtöbb tartalék, ha a két óra kissé eltér." },

      { level: "intenziv", q: "Legkorábban mikor írhatja be a program a következő bájtot az adóregiszterbe?", options: ["Amikor az előző bájt STOP bitje is kiment", "Amikor a vevő nyugtázta az előző bájtot", "Amikor az előző bájt utolsó adatbitje kiment", "Amikor az előző bájt a léptetőregiszterbe került"], answer: 3, explain: "Ekkor az adóregiszter már üres, és ezt jelzés mutatja. A keret végét nem kell megvárni." },
      { level: "intenziv", q: "A vevő bitenként 16 ütemmel figyel. Hányadik ütemnél vesz mintát a D0-ból, ha a START élétől számolunk?", options: ["A 8. ütemnél", "A 16. ütemnél", "A 24. ütemnél", "A 32. ütemnél"], answer: 2, explain: "A 8. ütem a START közepe. Innen egy teljes bitidő, vagyis 16 ütem kell a D0 közepéig: 8 + 16 = 24." },
      { level: "intenziv", q: "baud = f / (16 · (N + 1)). A rendszerórajel 8 MHz, a cél 9600 baud. Melyik egész N adja a legkisebb eltérést?", options: ["51", "52", "103", "832"], answer: 0, explain: "N = 8 000 000 / (16 · 9600) − 1 ≈ 51,08, kerekítve 51. Az eltérés +0,2 %." },
      { level: "intenziv", q: "Miért romlik el a vétel, ha a két fél órája túlságosan eltér?", options: ["Mert a START bit szintje az eltérés miatt 1 lesz", "Mert a minták bitről bitre távolodnak a bitközéptől", "Mert a paritásbit az eltérés miatt kimarad a keretből", "Mert a vevő az adó órajelére vár, és az késve jön"], answer: 1, explain: "A vevő csak a START élnél igazodik. Onnan az eltérés bitről bitre összeadódik, és a keret végén a minta már a szomszédos bitre eshet." },
      { level: "intenziv", q: "Milyen hibát jelez a vevő, ha a STOP bit helyén 0-t olvas?", options: ["Paritáshibát", "Túlcsordulási hibát", "Keretezési hibát", "Hamis START-ot"], answer: 2, explain: "A STOP bitnek 1-nek kell lennie. A 0 oka lehet eltérő baud rate, eltérő formátum vagy zavar." },
      { level: "intenziv", q: "Mi történik megszakításos vételnél, amikor elkészül egy bájt?", options: ["A program folyton nézi a jelzést, és így veszi észre", "Az adó megáll, amíg a program ki nem olvassa a bájtot", "A vevő leáll, amíg a program újra el nem indítja", "Egy rövid kiszolgáló rutin azonnal kiolvassa a bájtot"], answer: 3, explain: "A megszakításnál a kész bájt szól a processzornak. A jelzés folyamatos figyelése a lekérdezés." }
    ],

    sources: ["docs/forras/NKXBP1HBNF.md: A1–A8, P1–P15, G6, H52–H63"]
  };
  TOPIC.sections.forEach(function (s) { s.html = nb(s.html); s.keyPoints = s.keyPoints.map(nb); });
  TOPIC.cards.forEach(function (c) { c.q = nb(c.q); c.a = nb(c.a); });
  TOPIC.quiz.forEach(function (q) { q.q = nb(q.q); q.options = q.options.map(nb); q.explain = nb(q.explain); });
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, N = D.node, L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }

    // ---- 1. two devices
    var PINS = ["VCC", "TX", "RX", "SCK", "GND"];
    function device(id, side) { // side 1: pins on the right, -1: on the left
      return { id: id, name: "eszköz, lábak " + (side > 0 ? "jobbra" : "balra"), g: "part", w: 100, h: 200, rots: [0], solid: true, cap: side > 0 ? "lábak jobbra" : "lábak balra",
        icon: ["-52 -52 104 104", '<rect x="-34" y="-40" width="68" height="80" rx="8" class="dr-blk"/>' + [-24, 0, 24].map(function (y) { return L(34 * side + "," + y + " " + 50 * side + "," + y, TX, 4); }).join("")],
        term: PINS.map(function (p, i) { return { id: p, x: 50 * side, y: -80 + i * 40, dx: side, dy: 0 }; }),
        draw: function () { return '<rect x="-49" y="-99" width="98" height="198" rx="10" class="dr-blk"/>' + PINS.map(function (p, i) { return '<text x="' + 40 * side + '" y="' + (-75 + i * 40) + '" style="' + BO + ";text-anchor:" + (side > 0 ? "end" : "start") + '">' + p + "</text>"; }).join("") + T(-18 * side, 5, "eszköz", "fill:var(--muted)"); } };
    }
    var link = {
      id: "osszekotes", title: "Két eszköz bekötése",
      notes: [["Mehet az adat egyszerre mindkét irányban?", "m0 m1 m2"], ["Mi adja az ütemet?", "k0 k1 k2"], ["Mit kell előre egyeztetni?", "a0 a1 a2"]], w: 340, h: 370, wires: true, straight: true,
      task: "Köss össze két eszközt UART-tal úgy, hogy mindkét irányban mehessen adat! Mindkettő saját tápról megy.",
      parts: [device("dl", 1), device("dr", -1), P.resistor, P.capacitor, P.diode, P.battery,
        D.label("m0", "full-duplex"), D.label("m1", "félduplex"), D.label("m2", "szimplex"), D.label("k0", "ütem: mindkét fél saját órája"), D.label("k1", "ütem: közös órajelvezeték"), D.label("k2", "ütem: az adó órája a TX-en"),
        D.label("a0", "azonos baud rate és formátum"), D.label("a1", "csak az adó baud rate-je"), D.label("a2", "az eszközök címe")],
      check: function (b) {
        b.foreign({ resistor: "Ellenállás nem kell a vonalra.", capacitor: "Kondenzátor nem kell a vonalra.", diode: "Dióda nem kell a vonalra.", battery: "Az eszközöknek saját tápjuk van." });
        var d = b.all("dl").concat(b.all("dr"));
        for (var i = d.length; i < 2; i++) b.issue("missing", "Két eszközt kell összekötni.");
        d.slice(2).forEach(function (p) { b.issue("extra", "Az UART pont–pont kapcsolat: két eszköz elég.", p); });
        b.choice("m0", { m1: "Két külön adatvezeték van, ezért egyszerre mehet adat mindkét irányban.", m2: "A szimplex csak egy irány." }, "Hiányzik, hogyan mehet az adat a két irányban.");
        b.choice("k0", { k1: "Az UART aszinkron: nincs órajelvezeték.", k2: "A TX-en csak adat megy. A vevő a START éléhez igazítja a saját óráját." }, "Hiányzik, mi adja az ütemet.");
        b.choice("a0", { a1: "A vevőnek ugyanazzal a sebességgel kell olvasnia, különben rossz helyen vesz mintát.", a2: "Címe az I²C eszközöknek van; itt csak két fél beszél." }, "Hiányzik, mit kell előre egyeztetni.");
        if (d.length < 2) return;
        var n = b.nets(), A = {}, B = {};
        d[0].term.forEach(function (t) { A[t.id] = n(t); }); d[1].term.forEach(function (t) { B[t.id] = n(t); });
        if (!b.wires.length) { b.issue("wire", "A két eszköz nincs összekötve."); return; }
        var same = A.TX === B.TX || A.RX === B.RX;
        if (same) b.issue("wire", "A TX-et a TX-szel (vagy az RX-et az RX-szel) kötötted össze. Keresztben kell: ami az egyiknek kimenet, a másiknak bemenet.", d[0], d[1]);
        else { if (A.TX !== B.RX) b.issue("wire", "Az egyik irány hiányzik: a kimenet nem jut el a másik eszköz bemenetére."); if (A.RX !== B.TX) b.issue("wire", "Az egyik irány hiányzik: a kimenet nem jut el a másik eszköz bemenetére."); }
        if (A.GND !== B.GND) b.issue("wire", "Nincs közös viszonyítási pont, amelyhez a jelszinteket mérni lehet.");
        if (A.SCK === B.SCK) b.issue("wire", "Az órajellábakat nem kell összekötni: az UART aszinkron.", d[0], d[1]);
        [A, B].forEach(function (X, k) {
          var used = {}, bad = false; PINS.forEach(function (p) { if (used[X[p]]) bad = true; used[X[p]] = 1; });
          if (bad) b.issue("wire", "Egy eszköz két lába össze van kötve egymással.", d[k]);
        });
        if (!same && (A.VCC === B.GND || B.VCC === A.GND)) b.issue("wire", "A táp a másik eszköz földjére van kötve: ez rövidzár.");
      },
      solution: { p: S([["a", 60, 120, "dl"], ["b", 280, 120, "dr"], ["l1", 170, 260, "m0"], ["l2", 170, 300, "k0"], ["l3", 170, 340, "a0"]]), w: [{ id: "w1", a: "a.TX", b: "b.RX" }, { id: "w2", a: "b.TX", b: "a.RX" }, { id: "w3", a: "a.GND", b: "b.GND" }] },
      say: ["A TX kimenet, az RX bemenet, ezért keresztben kötjük őket.", "A GND közös, mert ehhez mérjük a jelszinteket.", "Órajelvezeték nincs: aszinkron, mindkét fél a saját óráját használja, azonos baud rate-tel.", "Két külön adatvezeték van, ezért full-duplex."]
    };

    // ---- 2. frame of the letter A with even parity, assembled from pieces of the signal
    function seg(id, name, w, bits) {
      var u = w / bits.length, p = [], g = "";
      bits.split("").forEach(function (c, i) { var x = -w / 2 + i * u, y = c === "1" ? -16 : 16; p.push(x + "," + y, x + u + "," + y); if (i) g += L(x + ",-20 " + x + ",20", "var(--border)", 1); });
      return { id: id, name: name, bits: bits, mag: [[-w / 2, 0, "-s", "", "once"], [w / 2, 0, "+s", "", "once"]], g: "part", w: w, h: 44, vw: 170, rots: [0], draw: function () { return g + L(-w / 2 + ",-20 " + -w / 2 + ",20", "var(--border)", 1) + L(w / 2 + ",-20 " + w / 2 + ",20", "var(--border)", 1) + L(p.join(" "), TX, 3); } };
    }
    var frame = {
      id: "keret", title: "UART-keret",
      names: {"dl": "nyolc adatbit: 10000010", "dm": "nyolc adatbit: 01000001", "di": "nyolc adatbit: 01111101"},
      notes: [["Mennyi egy bitidő?", "t0 t1"], ["Hol vesz mintát a vevő?", "s0 s1 s2"]], w: 340, h: 340,
      extra: function (b) { // vertical edges where neighbouring pieces have different levels
        var q = b.P.filter(function (p) { return p.def.bits; }), out = "";
        q.forEach(function (p) { q.forEach(function (r) { var x = p.x + p.w / 2; if (Math.abs(r.x - r.w / 2 - x) < 1 && r.y === p.y && p.def.bits.slice(-1) !== r.def.bits[0]) out += L(x + "," + (p.y - 16) + " " + x + "," + (p.y + 16), TX, 3); }); });
        return out;
      },
      task: "Rakd össze az „A” betű (01000001) UART-keretét jeldarabokból balról jobbra, páros paritással és 1 STOP bittel! Kezdd a nyugalmi szinttel! Nevezd meg a részeket!",
      parts: [seg("b0", "alacsony, 1 bit", 20, "0"), seg("b1", "magas, 1 bit", 20, "1"), seg("idle", "tartósan magas", 40, "1"), seg("low", "tartósan alacsony", 40, "0"), seg("dl", "nyolc adatbit", 160, "10000010"), seg("dm", "nyolc adatbit", 160, "01000001"), seg("di", "nyolc adatbit", 160, "01111101"),
        D.label("ni", "nyugalom"), D.label("ns", "START"), D.label("nd", "adatbitek"), D.label("np", "paritás"), D.label("ne", "STOP"), D.label("nc", "cím"), D.label("nk", "nyugta (ACK)"),
        D.label("t0", "bitidő = 1 / baud rate"), D.label("t1", "bitidő = baud rate / 10"), D.label("s0", "mintavétel: a bit közepén"), D.label("s1", "mintavétel: a bit elején"), D.label("s2", "mintavétel: a bit végén")],
      check: function (b) {
        b.foreign({ low: "Nyugalomban a vonal magas, így látszik a START lefutó éle.", nc: "Cím az I²C-ben van, az UART-ban nincs.", nk: "Nyugtabit az I²C-ben van, az UART-ban nincs." });
        b.choice("t0", { t1: "A baud rate a másodpercenkénti bitek száma, a bitidő ennek a reciproka." }, "Hiányzik, mennyi egy bitidő.");
        b.choice("s0", { s1: "Az élhez közel a legkisebb órahiba is rossz bitet adna.", s2: "Az élhez közel a legkisebb órahiba is rossz bitet adna." }, "Hiányzik, hol vesz mintát a vevő.");
        var dat = b.choice("dl", { dm: "A legkisebb helyi értékű bit (D0) megy elöl: a vonalon 1000 0010 látszik.", di: "A biteket nem fordítja meg az UART: az 1 magas, a 0 alacsony." }, "Hiányzik maga az adat.") || b.all("dm")[0] || b.all("di")[0];
        var idle = b.all("idle"), bits = b.all("b0").concat(b.all("b1")), names = {};
        ["ni", "ns", "nd", "np", "ne"].forEach(function (x) { names[x] = b.need(x, 1, "Hiányzik egy rész neve.")[0]; });
        if (!idle.length) b.issue("missing", "Hiányzik a vonal nyugalmi állapota a keret előtt.");
        if (!dat) return;
        function byx(p, q) { return p.x - q.x; }
        var before = bits.filter(function (p) { return p.x < dat.x; }).sort(byx), after = bits.filter(function (p) { return p.x > dat.x; }).sort(byx), st = before[before.length - 1], pa = after[0], sp = after[1];
        bits.concat(idle).forEach(function (p) { if (Math.abs(p.y - dat.y) > 30 || Math.abs(p.x - dat.x) < 70) { b.issue("extra", "Ez a jeldarab nem része a keretnek.", p); [before, after, idle].forEach(function (l) { if (l.indexOf(p) >= 0) l.splice(l.indexOf(p), 1); }); } });
        st = before[before.length - 1]; pa = after[0]; sp = after[1];
        if (!st) b.issue("missing", "Hiányzik, ami jelzi a keret kezdetét.");
        else if (st.t !== "b0") b.issue("wrong", "A START 0: az 1 → 0 él indítja a vevőt.", st);
        before.slice(0, -1).forEach(function (p) { b.issue("extra", "Az adat előtt csak egy bit van.", p); });
        if (!pa) b.issue("missing", "Az adat után még jön valami."); if (!sp) b.issue("missing", "Az adat után még jön valami.");
        if (pa && sp) { if (pa.t !== "b0") b.issue("wrong", "Az adatban két egyes van, ez már páros, ezért a páros paritásbit 0.", pa); if (sp.t !== "b1") b.issue("wrong", "A STOP 1, hogy a következő START-nál legyen lefutó él.", sp); }
        after.slice(2).forEach(function (p) { b.issue("extra", "A feladat 1 STOP bitet kér.", p); });
        var first = idle.slice().sort(byx)[0];
        if (first && first.x > dat.x) b.issue("order", "A nyugalmi szint a keret elején is látszódjon, onnan indul a lefutó él.", first);
        var chain = [first, st, dat, pa, sp].filter(Boolean).sort(byx), gap = false, row = false;
        chain.forEach(function (p, i) { if (!i) return; var q = chain[i - 1]; if (Math.abs(p.y - q.y) > 5) row = true; else if (Math.abs((p.x - p.w / 2) - (q.x + q.w / 2)) > 6) gap = true; });
        if (row) b.issue("place", "A jeldarabok egy sorban legyenek: egyetlen vonal jele ez."); else if (gap) b.issue("place", "A jeldarabok hézag és átfedés nélkül csatlakozzanak.");
        // Names follow the order of the pieces; the bits are too narrow to judge by distance alone.
        var N = [["ni", first], ["ns", st], ["nd", dat], ["np", pa], ["ne", sp]].map(function (x) { return { l: names[x[0]], p: x[1] }; }).filter(function (x) { return x.l && x.p; });
        N.forEach(function (x) { x.off = Math.max(0, Math.abs(x.l.x - x.p.x) - x.p.w / 2); });
        N.forEach(function (x, i) { if (x.off > 45 || N.some(function (y, k) { return k !== i && (k < i ? y.l.x >= x.l.x : y.l.x <= x.l.x) && x.off >= y.off; })) b.issue("label", "Ez a név nem ahhoz a részhez tartozik, amelyik alatt vagy fölött áll.", x.l); });
      },
      solution: { p: S([["i", 50, 100, "idle"], ["s", 80, 100, "b0"], ["d", 170, 100, "dl"], ["p", 260, 100, "b0"], ["e", 280, 100, "b1"], ["n1", 40, 60, "ni"], ["n2", 90, 140, "ns"], ["n3", 170, 60, "nd"], ["n4", 250, 140, "np"], ["n5", 290, 60, "ne"], ["l1", 170, 220, "t0"], ["l2", 170, 260, "s0"]]), w: [] },
      say: ["Nyugalomban a vonal 1. A START 0, az 1 → 0 él indítja a vevőt.", "Az adat a legkisebb helyi értékű bittel kezdődik.", "A páros paritásbit úgy egészít ki, hogy az egyesek száma páros legyen; egy hibás bitet jelez, javítani nem tud.", "A STOP 1. A leggyakoribb a 8N1: paritás nélkül, összesen 10 bit, 9600 baudnál 960 bájt/s."]
    };

    // ---- 3–4. transmitter and receiver share one part list
    var units = [N("bus", "adatbusz", 80), N("treg", "adóregiszter", 100), N("rreg", "vevőregiszter", 100), N("shift", ["léptető-", "regiszter"], 80), N("pgen", ["paritás-", "képző"], 80), N("pchk", ["paritás-", "ellenőrző"], 80), N("tctl", "adásvezérlő", 100), N("rctl", "vételvezérlő", 100), N("baud", ["baud rate", "generátor"], 80), N("samp", "mintavevő", 80), N("tx", "TX", 40), N("rx", "RX", 40), N("adc", "A/D átalakító", 100)];
    var io = [D.label("d0", "párhuzamos be, soros ki"), D.label("d1", "soros be, párhuzamos ki")];
    var ord = [D.label("o0", "elsőként D0 megy ki"), D.label("o1", "elsőként D7 megy ki")];
    var smp = [D.label("q0", "START ellenőrzése: 8. ütem"), D.label("q1", "START ellenőrzése: 16. ütem"), D.label("q2", "START ellenőrzése: 0. ütem")];
    var send = {
      id: "adoegyseg", title: "Adóegység",
      notes: [["Mit csinál a léptetőregiszter?", "d0 d1"], ["Melyik bit megy ki elsőként?", "o0 o1"]], w: 340, h: 370, wires: true, flow: true,
      task: "Rajzold fel az UART adóegységének blokkvázlatát nyilakkal, a processzor felőli oldaltól a kimenő lábig! Paritásbitet is küldjön!",
      parts: units.concat(io, ord),
      check: function (b) {
        b.foreign({ samp: "Mintát a vevő vesz.", adc: "Az UART biteket küld, nincs benne A/D.", q0: "Ez a vevő dolga.", q1: "Ez a vevő dolga.", q2: "Ez a vevő dolga." });
        var bus = one(b, "bus", "Hiányzik, ahonnan a bájt érkezik."), tr = b.choice("treg", { rreg: "A vevőregiszter a vevőegységben van." }, "Hiányzik, ahová a program a bájtot írja."), sh = one(b, "shift", "Hiányzik, ami a bájtot bitekre bontja."), pg = b.choice("pgen", { pchk: "A paritásbitet az adó képzi, a vevő csak ellenőrzi." }, "Hiányzik, ami a paritásbitet kiszámolja."), ct = b.choice("tctl", { rctl: "A vételvezérlő a vevőegységben van." }, "Hiányzik, ami beilleszti a START és a STOP bitet."), bd = one(b, "baud", "Hiányzik, ami az ütemet adja."), tx = b.choice("tx", { rx: "Az RX a vevő bemenete." }, "Hiányzik a kimenő láb.");
        b.flow([[bus, tr, "A bájt az adatbuszról az adóregiszterbe kerül."], [tr, sh, "Az adóregiszterből a bájt egyszerre kerül a léptetőregiszterbe."], [tr, pg, "A paritásképző az adatbitekből számol."], [pg, sh, "A paritásbit a léptetőregiszteren át kerül a keretbe."], [bd, ct, "A baud rate generátor üteme az adásvezérlőt hajtja."], [ct, sh, "Az adásvezérlő lépteti a regisztert."], [sh, tx, "A léptetőregiszter bitenként ad a TX-re."]]);
        b.choice("d0", { d1: "Soros be, párhuzamos ki a vevő léptetőregisztere." }, "Hiányzik, mit csinál a léptetőregiszter.");
        b.choice("o0", { o1: "A legkisebb helyi értékű bit, a D0 megy elöl." }, "Hiányzik, melyik bit megy ki elsőként.");
      },
      solution: { p: S([["bus", 50, 50], ["treg", 170, 50], ["pgen", 290, 110], ["shift", 170, 150], ["tx", 50, 150], ["tctl", 170, 230], ["baud", 50, 230], ["l1", 170, 300, "d0"], ["l2", 170, 335, "o0"]]), w: W([["bus", "treg"], ["treg", "shift"], ["treg", "pgen"], ["pgen", "shift"], ["baud", "tctl"], ["tctl", "shift"], ["shift", "tx"]]) },
      say: ["A program az adóregiszterbe ír, ha az üres; a bájt innen kerül a léptetőregiszterbe.", "A léptetőregiszter bitidőnként egy bitet ad ki; az adásvezérlő beilleszti a START-ot és a STOP-ot.", "Az „adóregiszter üres” már a START elején jelez, a „küldés befejeződött” csak a STOP után."]
    };
    var recv = {
      id: "vevoegyseg", title: "Vevőegység",
      notes: [["Mit csinál a léptetőregiszter?", "d1 d0"], ["Mikor ellenőrzi a START bitet, 16-szoros mintavételnél?", "q0 q1 q2"]], w: 340, h: 370, wires: true, flow: true,
      task: "Rajzold fel az UART vevőegységének blokkvázlatát nyilakkal, a bejövő lábtól a processzor felőli oldalig! A paritást is ellenőrizze!",
      parts: units.concat(io, smp),
      check: function (b) {
        b.foreign({ adc: "Az UART biteket fogad, nincs benne A/D.", o0: "Ez az adó dolga.", o1: "Ez az adó dolga." });
        var rx = b.choice("rx", { tx: "A TX az adó kimenete." }, "Hiányzik a bejövő láb."), sa = one(b, "samp", "Hiányzik, ami a vonalat a jó pillanatban leolvassa."), sh = one(b, "shift", "Hiányzik, ami a bitekből bájtot rak össze."), rr = b.choice("rreg", { treg: "Az adóregiszter az adóegységben van." }, "Hiányzik, ahonnan a program a kész bájtot olvassa."), bus = one(b, "bus", "Hiányzik, ahová a bájt továbbmegy."), pc = b.choice("pchk", { pgen: "A paritásbitet az adó képzi, a vevő ellenőrzi." }, "Hiányzik, ami a paritásbitet ellenőrzi."), ct = b.choice("rctl", { tctl: "Az adásvezérlő az adóegységben van." }, "Hiányzik, ami megmondja, mikor kell mintát venni."), bd = one(b, "baud", "Hiányzik, ami az ütemet adja.");
        b.flow([[rx, sa, "Az RX jelét a mintavevő figyeli."], [sa, sh, "A minták bitenként a léptetőregiszterbe lépnek."], [sh, rr, "A kész bájt egyszerre kerül a vevőregiszterbe."], [rr, bus, "A program az adatbuszon át olvassa ki a bájtot."], [sh, pc, "A paritás-ellenőrző a beérkezett biteket vizsgálja."], [pc, ct, "A paritás eredménye a vételvezérlőbe megy."], [ct, sa, "A vételvezérlő adja meg a mintavétel ütemét."], [bd, ct, "A baud rate generátor üteme a vételvezérlőt hajtja."]]);
        b.choice("d1", { d0: "Párhuzamos be, soros ki az adó léptetőregisztere." }, "Hiányzik, mit csinál a léptetőregiszter.");
        b.choice("q0", { q1: "A 16. ütem már a START végén, az élnél van. A bit közepe a 8. ütem.", q2: "A 0. ütem maga az él; ott még lehet, hogy csak zavar volt." }, "Hiányzik, melyik ütemben ellenőrzi a START bitet.");
      },
      solution: { p: S([["rx", 40, 50], ["samp", 130, 50], ["shift", 270, 50], ["rctl", 80, 140], ["pchk", 190, 140], ["rreg", 270, 200], ["baud", 80, 220], ["bus", 270, 260], ["l1", 170, 300, "d1"], ["l2", 170, 335, "q0"]]), w: W([["rx", "samp"], ["samp", "shift"], ["shift", "rreg"], ["shift", "pchk"], ["pchk", "rctl"], ["rctl", "samp"], ["baud", "rctl"], ["rreg", "bus"]]) },
      say: ["A lefutó él indítja a számolást; a 8. ütemnél, a START közepén ellenőrzi, hogy tényleg START-e.", "Innen 16 ütemenként, mindig a bit közepén vesz mintát.", "A bitek a léptetőregiszterbe lépnek, a kész bájt a vevőregiszterbe kerül.", "Hibák: keretezési (a STOP helyén 0), paritás-, túlcsordulási hiba."]
    };
    return [link, frame, send, recv];
  }


  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["06"] = TOPIC;
})();

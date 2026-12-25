/* Topic 05 – A/D-átalakítók: számláló, SAR, Flash. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBE1HBNF.md only (A1, A2, B1–B6, G10 = K69–K77, error table H5, H6).
   Flash logic: comparator output = 1 when the input is above its reference (positive logic everywhere).
   All converter figures share one 0–8 V range: LSB = 8 V / 2^n.
   Counter: first step >= input. SAR: largest step <= input. Flash: number of references strictly below the input. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";

  function setAttrs(e, a) {
    if (!a) return;
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") e.textContent = nb(String(v));
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : String(v));
    });
  }
  function addKids(e, kids) {
    if (kids === null || kids === undefined) return;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(nb(c)) : c);
    });
  }
  function h(tag, attrs, kids) { var e = document.createElement(tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function sv(tag, attrs, kids) { var e = document.createElementNS(SVGNS, tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function touch(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  function press(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function txt(x, y, s, cls, anchor) { return sv("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || null, text: s }); }
  function row(kids) { return h("div", { class: "t05-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t05-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t05w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t05w *{box-sizing:border-box}" +
    ".t05w .t05-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t05w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t05w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t05w button:disabled{opacity:.45;cursor:default}" +
    ".t05w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t05w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t05w svg text.t05-b{font-weight:700}" +
    ".t05w svg text.t05-sm{fill:var(--muted)}" +
    ".t05w svg text.t05-c1{fill:var(--sig1);font-weight:700}" +
    ".t05w svg text.t05-c2{fill:var(--sig2);font-weight:700}" +
    ".t05w svg text.t05-c3{fill:var(--sig3);font-weight:700}" +
    ".t05w svg text.t05-c4{fill:var(--sig4);font-weight:700}" +
    ".t05w svg text.t05-val{fill:var(--accent);font-weight:700;font-size:15px}" +
    ".t05w svg text.t05-good{fill:var(--good);font-weight:700}" +
    ".t05w svg text.t05-bad{fill:var(--bad);font-weight:700}" +
    ".t05w .t05-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t05w .t05-sl b{color:var(--accent)}" +
    ".t05w .t05-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t05w .t05-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t05w .t05-box p{margin:0 0 4px}" +
    ".t05w .t05-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t05w .t05-lab{font-weight:700;margin:10px 0 2px}" +
    ".t05w .t05-ok{color:var(--good);font-weight:700}" +
    ".t05w .t05-no{color:var(--bad);font-weight:700}" +
    ".t05w .t05-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t05w .t05-four button{padding:6px 2px;font-size:14px}" +
    ".t05w .t05-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t05w .t05-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t05w .t05-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t05w .t05-tab{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0;font-variant-numeric:tabular-nums}" +
    ".t05w .t05-tab th,.t05w .t05-tab td{border:1px solid var(--border);padding:4px 6px;text-align:left}" +
    ".t05w .t05-tab th{background:var(--soft)}" +
    ".t05w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:4px 0 8px}" +
    ".t05w dt{color:var(--muted)}" +
    ".t05w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t05w" });
    el.appendChild(r);
    return r;
  }

  // ---------------------------------------------------------------- static figures (strings)
  function FT(x, y, s, st, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || "middle") + '" style="font-size:13px;fill:var(--text);' + (st || "") + '">' + s + "</text>";
  }
  var BOLD = "font-weight:700;", MUT = "fill:var(--muted);";
  function FL(pts, col, w, extra) { return '<polyline points="' + pts + '" style="fill:none;stroke:' + (col || "var(--text)") + ";stroke-width:" + (w || 2) + ";stroke-linejoin:round;" + (extra || "") + '"/>'; }
  function FR(x, y, w, hh, col, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="' + (rx === undefined ? 8 : rx) + '" style="fill:' + (fill || "var(--surface)") + ";stroke:" + (col || "var(--muted)") + ';stroke-width:2"/>'; }
  function FC(x, y, r, col, fill) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + (fill || "var(--surface)") + ";stroke:" + (col || "var(--text)") + ';stroke-width:2"/>'; }
  function FA(x1, y1, x2, y2, col) { // arrow
    var a = Math.atan2(y2 - y1, x2 - x1), c = col || "var(--text)";
    function p(d) { return (x2 - 8 * Math.cos(a + d)).toFixed(1) + "," + (y2 - 8 * Math.sin(a + d)).toFixed(1); }
    return FL(x1 + "," + y1 + " " + x2 + "," + y2, c) + FL(p(0.5) + " " + x2 + "," + y2 + " " + p(-0.5), c);
  }
  function fig(hh, label, inner, cap) {
    return '<div style="margin:14px 0"><svg viewBox="0 0 340 ' + hh + '" role="img" aria-label="' + label + '" style="display:block;width:100%;max-width:460px;margin:0 auto">' + inner + "</svg>" +
      (cap ? '<p style="font-size:.85rem;color:var(--muted);text-align:center;margin:4px 0 0">' + cap + "</p>" : "") + "</div>";
  }
  // Soft hyphens, so that narrow phone columns can break the long Hungarian compounds.
  var SHY = ["feszült|ségtől", "Feszült|ség", "feszült|ség", "késlelte|tése", "kompa|rátor", "Kompa|rátor", "ellen|állás|osztó", "priori|tás|kódoló", "mikro|vezérlő", "szemlél|tetés", "oszcillo|szkóp", "Konver|ziós", "Komp|romisszum", "fogyasz|tású", "nagyobb a beme|netnél", "felbon|tású", "Felbon|tás", "adat|átvitel", "akkumu|látoros", "vezérlő|logika"];
  function shy(x) { SHY.forEach(function (w) { x = x.split(w.split("|").join("")).join(w.split("|").join("\u00ad")); }); return x; }
  function table(head, rows, tight) { // tight: four-column text table on a phone
    var c = tight ? ' style="padding:6px 5px;font-size:.82rem"' : "";
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th" + c + ">" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td" + c + ">" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) ([kM]?Hz|ns|µs|ms|s|m?V|k?Ω|kg|%|bit|LSB|FS|ütem|óra|perc)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function nbf(x) { return nb(x).replace(/ ([·/−]) /g, "\u00a0$1\u00a0"); } // keep short formulas together

  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)", GO = "var(--good)", BA = "var(--bad)", TX = "var(--text)";
  var AC = "var(--accent)";
  var DASH = "stroke-dasharray:4 4";
  function fc(c) { return "font-weight:700;fill:" + c + ";"; }

  // ---------------------------------------------------------------- static figures
  function BX(x, y, w, hh, lines, col, fill) { // box with 1-2 centred lines, the first one bold
    var n = lines.length, y0 = y + hh / 2 + (n === 1 ? 5 : -3);
    return FR(x, y, w, hh, col, fill) + lines.map(function (l, i) { return FT(x + w / 2, y0 + i * 16, l, i ? "" : BOLD); }).join("");
  }
  function DOT(x, y, c) { return FC(x, y, 3, c || TX, c || TX); }
  function TRI(x, y0, y1, xa, col, fill, w) { // comparator symbol, output at (xa, middle)
    return '<polygon points="' + x + "," + y0 + " " + x + "," + y1 + " " + xa + "," + (y0 + y1) / 2 + '" style="fill:' + (fill || "var(--surface)") + ";stroke:" + (col || TX) + ";stroke-width:" + (w || 2) + ';stroke-linejoin:round"/>';
  }
  function BUS(x, y1, y2, c) { return FL(x + "," + y1 + " " + x + "," + (y2 - 9), c, 5) + '<polygon points="' + (x - 9) + "," + (y2 - 11) + " " + (x + 9) + "," + (y2 - 11) + " " + x + "," + y2 + '" style="fill:' + c + '"/>'; } // n-bit line
  function BLK(x, y, w, hh, col) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" style="fill:' + col + ';stroke:var(--surface);stroke-width:1.5"/>'; }
  var VAs = 'V<tspan dy="4" style="font-size:12.5px">A</tspan>', VXs = 'V<tspan dy="4" style="font-size:12.5px">AX</tspan>';
  var EOCs = '<tspan style="text-decoration:overline">EOC</tspan>', EOCh = '<span style="text-decoration:overline">EOC</span>';
  var VA = "V<sub>A</sub>", VX = "V<sub>AX</sub>";

  var FIG_CHAIN = fig(150, "Jelút: a szenzor feszültséget ad, az A/D-átalakító számmá alakítja, a mikrovezérlő a számmal dolgozik",
    BX(4, 34, 88, 48, ["szenzor", "pl. hőmérő"], C1) + FA(92, 58, 122, 58, C1) + BX(124, 34, 92, 48, ["A/D-", "átalakító"], AC) + FA(216, 58, 246, 58, C3) + BX(248, 34, 88, 48, ["mikro-", "vezérlő"], C3) +
    FT(107, 24, "2,7 V", fc(C1)) + FT(231, 24, "0101", fc(C3)) + FL("8,116 24,112 40,102 56,106 72,98 88,104", C1, 2.5) + FT(4, 138, "analóg: folyamatos", "", "start") +
    FL("248,118 262,118 262,102 276,102 276,118 290,118 290,102 304,102", C3, 2.5) + FT(284, 138, "digitális: szám", ""),
    "Példa: 0,5 V-os lépcsőkkel a 2,7 V-ba öt teljes lépcső fér. Az 5 kettes számrendszerben 0101.");

  var FIG_COMP = fig(150, "Komparátor: ha a plusz bemenet nagyobb, a kimenet 1; ha a mínusz bemenet nagyobb, a kimenet 0",
    [[0, "3 V", "2 V", "1", GO], [172, "3 V", "5 V", "0", BR]].map(function (q) {
      var x = q[0];
      return FT(x + 38, 56, q[1], fc(C1), "end") + FL((x + 42) + ",51 " + (x + 58) + ",51", C1) + FT(x + 38, 92, q[2], fc(C2), "end") + FL((x + 42) + ",87 " + (x + 58) + ",87", C2) + TRI(x + 58, 34, 104, x + 118) + FT(x + 67, 56, "+", BOLD) + FT(x + 67, 91, "−", BOLD) +
        FA(x + 118, 69, x + 136, 69, q[4]) + FT(x + 148, 75, q[3], "font-size:18px;" + fc(q[4]));
    }).join("") + FT(80, 16, "+ a nagyobb") + FT(252, 16, "− a nagyobb") + FT(170, 138, "Kérdés: nagyobb-e a + bemenet a − bemenetnél?", MUT),
    "A komparátor két feszültséget hasonlít össze. Igen: 1, nem: 0.");

  var FIG_DAC = (function () {
    var s = FL("40,14 40,150 330,150", BR);
    for (var i = 0; i < 8; i++) {
      var y = 150 - i * 16;
      s += FL((46 + i * 35) + "," + y + " " + (81 + i * 35) + "," + y, C2, 4) + FT(63 + i * 35, 168, (i + 8).toString(2).slice(1), i === 5 ? fc(C3) : "");
    }
    s += FL("238.5,150 238.5,72", C3, 1.5, DASH) + FL("40,70 219,70", C2, 1.5, DASH) + FT(35, 75, "5 V", fc(C2), "end") + FT(35, 154, "0 V", "", "end") + FT(35, 42, "7 V", "", "end") + FT(46, 24, "kimenő feszültség", fc(C2), "start") + FT(190, 188, "beírt szám, kettes számrendszerben", MUT);
    return fig(196, "D/A-átalakító kimenete: a 000 és 111 közti nyolc számhoz nyolc lépcső tartozik, a 101-hez 5 V", s, "D/A-átalakító 1 V-os lépcsőkkel. Az 101 szám ötöt jelent, ezért 5 V jön ki.");
  })();

  var FIG_WEIGHT = (function () {
    var K = 12, B = 168, s = "";
    [[[8], "8 ≤ 11", "marad", 1], [[8, 4], "12 &gt; 11", "4 le", 0], [[8, 2], "10 ≤ 11", "marad", 1], [[8, 2, 1], "11 ≤ 11", "marad", 1]].forEach(function (q, i) {
      var x = 14 + i * 82, y = B;
      q[0].forEach(function (w, j) { var last = j === q[0].length - 1; y -= w * K; s += BLK(x, y, 52, w * K, last ? (q[3] ? GO : BA) : BR) + (w > 1 ? '<text x="' + (x + 26) + '" y="' + (y + w * K / 2 + 5) + '" text-anchor="middle" style="font-size:13px;font-weight:700;fill:var(--surface)">' + w + "</text>" : FT(x + 63, y + 11, "1", BOLD)); });
      s += FT(x + 28, B + 18, q[1], "") + FT(x + 28, B + 36, q[2], fc(q[3] ? GO : BA)) + FT(x + 28, B + 58, String(q[3]), "font-size:18px;" + fc(q[3] ? GO : BA));
    });
    s += FL("4," + (B - 11 * K) + " 336," + (B - 11 * K), C1, 2, DASH) + FL("4," + B + " 336," + B, TX) + FT(170, 14, "a test tömege: 11 kg (szaggatott vonal)", fc(C1));
    return fig(236, "Mérés 8, 4, 2 és 1 kilogrammos súllyal: a 11 kilogrammos testhez a 8, a 2 és az 1 marad, az eredmény 1011", s, "Az alsó sor az eredmény: 1011, vagyis 8 + 2 + 1 = 11.");
  })();

  var FIG_RULER = (function () {
    var s = FL("4,164 336,164", TX), y = 164 - 4.6 * 18;
    for (var i = 1; i <= 7; i++) { var on = i < 4.6, x = 22 + (i - 1) * 33; s += BLK(x, 164 - i * 18, 18, i * 18, on ? GO : BR) + FT(x + 9, 182, String(i)) + FT(x + 9, 204, on ? "1" : "0", fc(on ? GO : BR)); }
    s += BLK(276, y, 34, 4.6 * 18, C1) + FL("8," + y + " 310," + y, C1, 2, DASH) + FT(293, 182, "tárgy", fc(C1)) + FT(270, 204, "→ 4", BOLD, "start");
    return fig(214, "Hét vonalzó 1-től 7-ig és egy 4,6 egység magas tárgy: az első négy vonalzónál magasabb a tárgy, az eredmény 4", s, "Felső sor: a vonalzó hossza. Alsó sor: 1, ha a tárgy magasabb a vonalzónál. Négy darab 1-es van, az eredmény 4.");
  })();

  var FIG_ERR = (function () {
    function pan(ox, oy, name, st, col) { // st: list of [x0, x1, code]
      function X(v) { return ox + 14 + v * 16; } function Y(c) { return oy + 104 - c * 11; }
      var p = [], q = [];
      for (var i = 0; i < 8; i++) q.push(X(i) + "," + Y(i), X(i + 1) + "," + Y(i));
      st.forEach(function (a) { p.push(X(a[0]) + "," + Y(a[2]), X(a[1]) + "," + Y(a[2])); });
      return FT(ox + 78, oy + 14, name, BOLD) + FL(X(0) + "," + (oy + 24) + " " + X(0) + "," + Y(0) + " " + X(8) + "," + Y(0), BR, 1.5) + (col ? FL(q.join(" "), BR, 1.5, "stroke-dasharray:2 3") : "") + FL(p.join(" "), col || GO, 3);
    }
    var id = [], of = [], li = [], w = [0.5, 1.6, 0.7, 1.5, 0.6, 1.3, 0.8, 1], x = 0;
    for (var i = 0; i < 8; i++) { id.push([i, i + 1, i]); if (i + 2 < 7) of.push([i, i + 1, i + 2]); li.push([x, x + w[i], i]); x += w[i]; }
    of.push([5, 8, 7]);
    return fig(238, "Négy karakterisztika: ideális egyenletes lépcső; offsethiba, ahol nullánál sem nulla a kód; nemlineáris, eltérő szélességű lépcsők; kódkiesés, ahol a 4-es kód kimarad",
      pan(4, 0, "ideális", id) + pan(176, 0, "offsethiba", of, BA) + pan(4, 120, "nem lineáris", li, BA) + pan(176, 120, "kódkiesés", [[0, 1, 0], [1, 2, 1], [2, 3, 2], [3, 5, 3], [5, 6, 5], [6, 7, 6], [7, 8, 7]], BA),
      "Vízszintesen a bemenő feszültség, függőlegesen a kiadott szám. A pontozott lépcső az ideális. A kódkiesésnél a 4 sosem jelenik meg.");
  })();

  var FIG_CNT = fig(300, "Számláló típusú A/D-átalakító blokkvázlata: a komparátor plusz bemenetén a mérendő feszültség, mínusz bemenetén a D/A kimenete; a komparátor kimenete, az órajel és a negált Start ÉS kapun át lépteti a számlálót; a számláló kódja a D/A-ra és a kimenetre megy",
    FT(4, 55, VAs, fc(C1), "start") + FA(26, 50, 52, 50, C1) + TRI(52, 32, 98, 106) + FT(61, 55, "+", BOLD) + FT(61, 85, "−", BOLD) + FT(76, 24, "komparátor", BOLD) +
    FL("106,65 184,65") + DOT(140, 65) + FL("140,65 140,20") + FA(140, 20, 200, 20) + FT(206, 25, EOCs + " (0: kész)", BOLD, "start") +
    '<path d="M186 52 H206 A30 30 0 0 1 206 112 H186 Z" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>' + FT(206, 87, "ÉS", BOLD) +
    FT(147, 87, "órajel", BOLD, "end") + FL("150,82 184,82") + FT(147, 132, "Start", BOLD, "end") + FL("150,127 164,127 164,99 174,99") + FC(180, 99, 5) + DOT(164, 127) + FL("164,127 164,175") + FA(164, 175, 186, 175) +
    FL("236,82 252,82") + FA(252, 82, 252, 148) + FT(260, 118, "léptetés", "", "start") + FT(176, 193, "nullázás", "", "end") +
    BX(188, 150, 128, 46, ["számláló", "n bites"], C3) + BUS(252, 197, 241, C3) + FA(252, 220, 330, 220, C3) + FT(336, 213, "kimenet", BOLD, "end") + FT(244, 224, "n bit", "", "end") +
    BX(188, 242, 128, 46, ["D/A-átalakító", "referenciával"], C2) + FL("188,265 30,265 30,80", C2) + FA(30, 80, 52, 80, C2) + FT(38, 257, VXs + '<tspan dy="-4">, lépcsőzetes</tspan>', fc(C2), "start"),
    "Számláló típusú átalakító. A kis kör a Start vonalán negálást (megfordítást: 1-ből 0, 0-ból 1) jelent: amíg a Start 1, az ÉS kapu nem engedi át az órajelet.");

  var FIG_SAR = fig(262, "SAR A/D-átalakító blokkvázlata: a bemenet jeltartón át a komparátor plusz bemenetére jut, a D/A kimenete a mínusz bemenetre; a komparátor a vezérlő logikának jelez, az a regisztert állítja; a regiszter kódja a D/A-ra és a kimenetre megy",
    FT(2, 51, VAs, fc(C1), "start") + FA(22, 46, 34, 46, C1) + BX(36, 26, 72, 40, ["jeltartó"], C1) + FA(108, 46, 128, 46, C1) + TRI(128, 28, 94, 182) + FT(137, 51, "+", BOLD) + FT(137, 81, "−", BOLD) + FT(140, 18, "komparátor", BOLD) +
    FA(182, 61, 206, 61) + BX(208, 38, 88, 46, ["vezérlő", "logika"], TX) + FT(222, 12, "START", BOLD) + FA(230, 17, 230, 36) + FT(286, 12, "órajel", BOLD) + FA(276, 17, 276, 36) + FA(296, 61, 332, 61) + FT(336, 52, "EOC", BOLD, "end") +
    FA(252, 84, 252, 118) + FT(260, 106, "bitek állítása", "", "start").replace('x="260"', 'x="258"') +
    FR(176, 120, 156, 34, C3, "", 4) + [215, 254, 293].map(function (x) { return FL(x + ",120 " + x + ",154", C3, 1.5); }).join("") + FT(195, 142, "MSB", BOLD) + FT(234.5, 142, "…") + FT(273.5, 142, "…") + FT(313, 142, "LSB", BOLD) + FT(168, 134, "regiszter", BOLD, "end") + FT(168, 150, "n bites", "", "end") +
    BUS(252, 155, 205, C3) + FA(252, 182, 330, 182, C3) + FT(336, 175, "kimenet", BOLD, "end") + FT(244, 186, "n bit", "", "end") +
    BX(188, 206, 128, 46, ["D/A-átalakító", "referenciával"], C2) + FL("188,229 80,229 80,76", C2) + FA(80, 76, 128, 76, C2) + FT(74, 160, VXs, fc(C2), "end") + FT(74, 180, "próba-", "", "end") + FT(74, 195, "feszültség", "", "end"),
    "SAR-átalakító. A regiszter a legnagyobb helyiértékű bittel (MSB) kezdve telik meg.");

  // Flash block diagram: static when v === null, live otherwise. Positive logic, input on +, reference on −.
  function flashSvg(v) {
    var s = "", live = v !== null, n = live ? flashCode(v) : 0, r, y, yc, on, c;
    function R(x, y0, h1) { return FR(x - 7, y0, 14, h1, TX, "var(--soft)", 2); }
    s += FT(52, 13, "+10 V", BOLD) + FL("52,18 52,36") + R(52, 36, 32) + FT(39, 57, "3 kΩ", "", "end") + FL("52,68 52,92") + FT(112, 26, VAs, fc(C1)) + FL("112,36 112,326", C1, 2.5) + FT(136, 26, "komparátorok", "", "start") + FT(336, 44, "prioritáskódoló", BOLD, "end");
    for (r = 0; r < 7; r++) {
      y = 92 + r * 42; yc = y - 9; on = live && n >= 7 - r; c = on ? GO : live ? BR : TX;
      s += FL("52," + y + " 52," + (y + 10)) + R(52, y + 10, 22) + FT(39, y + 26, "1 kΩ", "", "end") + FL("52," + (y + 32) + " 52," + (y + 42)) + DOT(52, y, C2) +
        FA(52, y, 149, y, C2) + FT(64, y - 5, (7 - r) + " V", fc(C2), "start") + (r < 6 ? DOT(112, y - 18, C1) : "") + FA(112, y - 18, 149, y - 18, C1) +
        TRI(150, yc - 19, yc + 19, 202, c, on ? "var(--soft)" : "", on ? 3 : 2) + FT(158, y - 12, "+", BOLD) + FT(158, y + 3, "−", BOLD) + FT(176, yc + 5, "C" + (7 - r), BOLD) +
        FA(202, yc, 236, yc, c) + FT(250, yc + 5, "I" + (7 - r)) + (live ? FT(218, yc - 6, on ? "1" : "0", "font-size:15px;" + fc(c)) : "");
    }
    s += FL("40,386 64,386", TX, 3) + FL("45,391 59,391", TX, 2) + FL("49,396 55,396", TX, 2) + FT(72, 392, "0 V (föld)", "", "start");
    s = FR(238, 54, 62, 306, C3) + s;
    [0, 1, 2].forEach(function (i) {
      var yy = 140 + i * 72, b = live ? n >> (2 - i) & 1 : -1;
      s += FA(300, yy, 320, yy, b === 1 ? GO : TX) + FT(331, yy + 6, live ? String(b) : "", "font-size:17px;" + fc(b === 1 ? GO : TX)) + FT(338, yy - 14, "b" + (2 - i), BOLD, "end") + (i === 1 ? "" : FT(338, yy + 24, i ? "LSB" : "MSB", "", "end"));
    });
    return s;
  }
  var FIG_FLASH = fig(400, "3 bites Flash A/D-átalakító blokkvázlata: ellenállásosztó 3 kiloohmos és hét 1 kiloohmos ellenállással, hét komparátor, a bemenet mindegyik plusz bemenetén, a referencia a mínusz bemeneten, prioritáskódoló három kimenettel", flashSvg(null),
    "Flash-átalakító, 3 bit. A bemenet mindegyik komparátor + bemenetére egyszerre jut, a − bemeneteken az osztó 1…7 V-os referenciái vannak.");

  var SARX = [0.5, 0.75, 0.625, 0.6875, 0.71875, 0.703125, 0.7109375, 0.71484375];
  var FIG_SAR8 = (function () {
    var vin = 0.716, s = "", Y = function (f) { return 206 - (f - 0.48) * 620; }, off = [-8, -8, 18, 18, -8, 18, 38, -10], lab = ["0,5", "0,75", "0,625", "0,6875", "0,71875", "0,7031", "0,7109", "0,7148"];
    SARX.forEach(function (f, i) {
      var keep = f <= vin, x = 18 + i * 38, c = keep ? GO : BA;
      s += FL(x + "," + Y(f) + " " + (x + 38) + "," + Y(f), c, 4) + (i < 7 ? FL((x + 38) + "," + Y(f) + " " + (x + 38) + "," + Y(SARX[i + 1]), BR, 1.5) : "") + FT(x + 19 + (i === 7 ? 6 : i === 3 ? 7 : 0), Y(f) + off[i], lab[i], fc(c)) + FT(x + 19, 226, String(i + 1), MUT) + FT(x + 19, 248, keep ? "1" : "0", "font-size:17px;" + fc(c));
    });
    s += FL("18," + Y(vin) + " 326," + Y(vin), C1, 1.5, DASH) + FT(98, Y(vin) - 8, "bemenet", fc(C1), "start") + FT(338, 226, "ütem", MUT, "end").replace("338", "340") ;
    return fig(256, "A nyolc próbaszint a teljes skála arányában és a bitek: 1 0 1 1 0 1 1 1", s, "A próbaszintek a teljes skála arányában. A zöld szint nem nagyobb a bemenetnél: a bit 1 marad. A piros nagyobb: a bit 0 lesz. (A függőleges tengely 0,48-nál kezdődik.)");
  })();

  // ---------------------------------------------------------------- converter rules (0–8 V range)
  var FS = 8, EPS = 1e-9;
  function lsb(n) { return FS / Math.pow(2, n); }
  function countCode(v, n) { return Math.max(0, Math.min(Math.pow(2, n) - 1, Math.ceil(v / lsb(n) - EPS))); } // first step >= input
  function floorCode(v, n) { return Math.max(0, Math.min(Math.pow(2, n) - 1, Math.floor(v / lsb(n) + EPS))); } // largest step <= input
  function flashCode(v) { for (var k = 0; k < 7 && v > k + 1 + EPS; k++); return k; }                          // references strictly below the input
  function bin(c, n) { var s = c.toString(2); while (s.length < n) s = "0" + s; return s; }
  function volt(v) { return trimv(v) + " V"; }
  function trimv(v) { var s = v.toFixed(5).replace(/0+$/, "").replace(/\.$/, ""); return s.replace(".", ","); }
  function az(n) { return /^(1|5|1000|5\d|5\d\d)$/.test(String(n)) ? "az " : "a "; } // article before a number
  function P(svg, d, c, w, e) { svg.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (w || 2) + ";stroke-linejoin:round;" + (e || "") })); }

  // Transport: back / step / play / restart. o = {end(), ms(), draw(), cont, next(pos), prev(pos)}
  function player(ctx, o) {
    var p = { pos: 0 }, raf = 0, last = 0, acc = 0;
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; acc = 0; }
    function go(v) { p.fin = false; p.pos = Math.max(0, Math.min(o.end(), v)); o.draw(); }
    function frame(ts) {
      var e = o.end();
      if (last) {
        acc += Math.min(100, ts - last) / o.ms();
        var d = o.cont ? acc : Math.floor(acc);
        if (d) { acc -= d; p.pos = Math.min(e, p.pos + d); }
      }
      last = ts;
      if (p.pos >= e) stop(); else raf = requestAnimationFrame(frame);
      o.draw();
    }
    var nx = o.next || function (x) { return x + 1; }, pv = o.prev || function (x) { return x - 1; };
    var bB = btn("← Vissza", function () { touch(ctx); stop(); go(pv(p.pos)); });
    var bN = btn("Lépés →", function () { touch(ctx); stop(); go(nx(p.pos)); });
    var bP = btn("", function () {
      touch(ctx);
      if (raf) { stop(); o.draw(); }
      else if (ctx && ctx.reducedMotion) go(p.pos >= o.end() ? 0 : o.end());
      else { p.fin = false; if (p.pos >= o.end()) p.pos = 0; raf = requestAnimationFrame(frame); o.draw(); }
    });
    var bR = btn("↺ Elölről", function () { touch(ctx); stop(); go(0); });
    p.el = h("div", { class: "t05-four2" }, [bB, bN, bP, bR]);
    p.stop = stop;
    p.playing = function () { return !!raf; };
    p.ui = function () {
      var e = p.pos >= o.end(), z = p.pos <= 0;
      bB.disabled = z; bN.disabled = e; bR.disabled = z && !raf;
      bP.disabled = o.end() <= 0;
      bP.textContent = ctx && ctx.reducedMotion ? (e && !z ? "Vissza az elejére" : "Ugrás a végére") : raf ? "⏸ Szünet" : e && !z ? "▶ Újra" : z ? "▶ Lejátszás" : "▶ Folytatás";
    };
    if (ctx && ctx.reducedMotion) { p.pos = o.end(); p.fin = true; }
    return p;
  }
  // A new input keeps a finished figure finished and restarts an unfinished one.
  function retime(p, change, endFn) { var done = p.pos >= endFn() && (p.pos > 0 || p.fin); p.stop(); change(); p.pos = done ? endFn() : 0; p.fin = done; }

  // ---------------------------------------------------------------- widget: sampling and resolution
  function sampleWidget(el, ctx) {
    var r = root(el), m = 12, n = 3, svg = sv("svg", { viewBox: "0 0 340 216", role: "img", "aria-label": "Hullámzó feszültség, rajta a minták és a belőlük kapott lépcsős jel" });
    r.appendChild(svg);
    r.appendChild(slider(ctx, "Minták száma másodpercenként", 3, 40, 1, m, String, function (x) { m = x; draw(); }).el);
    r.appendChild(slider(ctx, "Felbontás", 1, 6, 1, n, function (x) { return x + " bit"; }, function (x) { n = x; draw(); }).el);
    var out = h("div", { class: "t05-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t05-note", text: "A jel 1 másodperc alatt két teljes hullámot ír le. Az ábra minden mintát lefelé kerekít a legközelebbi lépcsőre." }));
    function W(t) { return 4 + 3.2 * Math.sin(4 * Math.PI * t + 0.6); }
    function X(t) { return 34 + t * 296; } function Y(v) { return 180 - v * 18.5; }
    function draw() {
      clear(svg);
      var L = Math.pow(2, n), q = FS / L, k, d = "", s = "";
      if (n <= 4) for (k = 0; k < L; k++) P(svg, "M34 " + Y(k * q) + " H330", "var(--border)", 1);
      P(svg, "M34 28 V180 H332", BR, 2);
      [0, 2, 4, 6, 8].forEach(function (v) { svg.appendChild(txt(29, Y(v) + 4, String(v), "t05-sm", "end")); });
      svg.appendChild(txt(4, 14, "V", "t05-sm", "start")); svg.appendChild(txt(34, 14, "jel", "t05-c1", "start")); svg.appendChild(txt(64, 14, "● minta", "t05-b", "start")); svg.appendChild(txt(330, 14, "a gép által látott lépcső", "t05-c2", "end"));
      for (k = 0; k <= 148; k++) d += (k ? " L" : "M") + X(k / 148).toFixed(1) + " " + Y(W(k / 148)).toFixed(1);
      P(svg, d, C1, 2);
      for (k = 0; k < m; k++) { var y = Y(floorCode(W(k / m), n) * q).toFixed(1); s += (k ? " V" + y : "M" + X(0) + " " + y) + " H" + X((k + 1) / m).toFixed(1); }
      P(svg, s, C2, 3);
      for (k = 0; k < m; k++) svg.appendChild(sv("circle", { cx: X(k / m), cy: Y(W(k / m)), r: 3.5, style: "fill:var(--text);stroke:var(--surface);stroke-width:1" }));
      svg.appendChild(txt(34, 200, "0 s", "t05-sm")); svg.appendChild(txt(322, 200, "1 s", "t05-sm"));
      clear(out);
      out.appendChild(h("p", {}, [h("strong", { text: "Sűrűség: " }), m < 4 ? "hullámonként kettőnél is kevesebb minta jut, ezért a hullámok elvesznek." : m === 4 ? "hullámonként pontosan két minta jut. Ez a határ: a hullám alakja még nem ismerhető fel." : m < 12 ? "hullámonként " + num(m / 2, m % 2) + " minta. A hullámok már kivehetők, de az alakjuk szögletes." : "hullámonként " + num(m / 2, m % 2) + " minta. A minták időben elég sűrűn követik a hullámot."]));
      out.appendChild(h("p", {}, [h("strong", { text: "Felbontás: " }), n + " bittel " + L + " szint van, egy lépcső " + volt(q) + ". " + (n <= 2 ? "Ez nagyon durva." : n <= 4 ? "A lépcsők jól láthatók." : "A lépcsők már aprók.")]));
    }
    draw();
  }

  // ---------------------------------------------------------------- widget: counter-type converter
  function counterWidget(cfg) {
    return function (el, ctx) {
      var r = root(el), n = cfg.bits[0], v = 5.3, smp = cfg.simple, svg = sv("svg", { viewBox: "0 0 340 " + (smp ? 226 : 274), role: "img", "aria-label": "A lépcsőzetesen növekvő feszültség addig emelkedik, amíg el nem éri a bemenetet" });
      function end() { return countCode(v, n); }
      var bb = [];
      if (cfg.bits.length > 1) {
        bb = cfg.bits.map(function (b) { return btn(b + " bit", function () { touch(ctx); retime(p, function () { n = b; }, end); draw(); }); });
        r.appendChild(row(bb));
      }
      r.appendChild(svg);
      var p = player(ctx, { end: end, ms: function () { return n === 3 ? 650 : n === 4 ? 400 : 25; }, draw: draw });
      r.appendChild(slider(ctx, "Bemenő feszültség", 0, 9, 0.1, v, function (x) { return num(x, 1) + " V"; }, function (x) { retime(p, function () { v = x; }, end); draw(); }).el);
      r.appendChild(p.el);
      var out = h("div", { class: "t05-box", "aria-live": "polite" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t05-note", text: "Példatartomány: 0–8 V. A lejátszás lassított." + (smp ? "" : " Az EOC (End of Conversion) az átalakítás végét jelzi. A felülvonás azt jelenti, hogy 0 értékkel jelez.") }));
      function draw() {
        clear(svg); p.ui(); bb.forEach(function (b, i) { press(b, cfg.bits[i] === n); });
        var N = Math.pow(2, n), q = lsb(n), k = p.pos, e = end(), over = v > (N - 1) * q + EPS, hit = k === e && !over, W = 294 / N, i, d;
        function X(c) { return 36 + c * W; } function Y(u) { return 184 - u * 17; }
        [0, 2, 4, 6, 8].forEach(function (u) { P(svg, "M36 " + Y(u) + " H330", "var(--border)", 1); svg.appendChild(txt(31, Y(u) + 4, String(u), "t05-sm", "end")); });
        P(svg, "M36 26 V184 H332", BR, 2);
        svg.appendChild(txt(4, 13, "V", "t05-sm", "start"));
        svg.appendChild(txt(36, 13, "bemenet: " + num(v, 1) + " V", "t05-c1", "start"));
        svg.appendChild(txt(332, 13, "lépcső: " + volt(k * q), "t05-c2", "end"));
        d = "M" + X(0) + " " + Y(0); for (i = 0; i < k; i++) d += " H" + X(i + 1).toFixed(2) + " V" + Y((i + 1) * q).toFixed(2);
        P(svg, d + " H" + X(k + 1).toFixed(2), C2, 3.5);
        if (hit) { P(svg, "M" + X(k + 1) + " " + Y(k * q) + " H330", C2, 2, DASH); P(svg, "M" + X(k) + " " + Y(k * q) + " V184" + (smp ? "" : " M" + X(k) + " 206 V246"), GO, 2, "stroke-dasharray:3 3"); }
        P(svg, "M36 " + Y(v) + " H330", C1, 2.5);
        (n === 8 ? [0, 50, 100, 150, 200, 250] : n === 4 ? [0, 3, 6, 9, 12, 15] : [0, 1, 2, 3, 4, 5, 6, 7]).forEach(function (c) { svg.appendChild(txt(X(c), 201, String(c), c === k ? "t05-b" : "t05-sm")); });
        svg.appendChild(txt(332, 219, "ütem", "t05-sm", "end"));
        if (!smp) {
          svg.appendChild(sv("text", { x: 4, y: 236, "text-anchor": "start", class: "t05-c4" }, [sv("tspan", { style: "text-decoration:overline", text: "EOC" })]));
          P(svg, "M36 " + (k === 0 && hit ? 248 : 228) + " H" + X(k).toFixed(2) + (hit ? " V248 H330" : " H" + X(k + 1).toFixed(2)), C4, 3);
          svg.appendChild(txt(36, 267, hit ? "0: kész" : "1: a bemenet még nagyobb", "t05-c4", "start"));
        }
        clear(out);
        if (smp) out.appendChild(h("p", {}, ["Számláló: ", h("strong", { text: String(k) }), " · próbált feszültség: ", h("strong", { text: volt(k * q) })]));
        else out.appendChild(h("dl", {}, [h("dt", { text: "Számláló" }), h("dd", { "data-k": "code", text: bin(k, n) + " (= " + k + ")" }), h("dt", { text: "D/A kimenete" }), h("dd", { text: volt(k * q) }),
          h("dt", { text: "Komparátor" }), h("dd", { text: hit ? "0, megállít" : "1, számolj tovább" }), h("dt", { text: "Órajel" }), h("dd", { text: k + " ütem telt el (legfeljebb " + (N - 1) + ")" })]));
        out.appendChild(h("p", { text: over && k === e ? "A bemenet nagyobb a legfelső lépcsőnél (" + volt((N - 1) * q) + "), ezért a komparátor nem állítja meg a számlálót. Ekkora feszültséget ez az átalakító már nem tud megmérni; az ábra itt megáll."
          : hit ? (k ? "Kész: " + az(k) + k + ". lépcső az első, amely eléri a bemenetet. " + k + " ütem kellett." : "Kész: a bemenet 0 V, ezt már a nulladik lépcső is eléri. Egyetlen ütem sem kellett.")
          : (k ? "A lépcső még kisebb a bemenetnél, jöhet a következő ütem." : "A számláló nulláról indul. Nyomd meg a Lépés vagy a Lejátszás gombot!") }));
      }
      draw();
      return p.stop;
    };
  }

  // ---------------------------------------------------------------- widget: SAR converter
  function sarWidget(cfg) {
    return function (el, ctx) {
      var r = root(el), n = cfg.bits, v = cfg.v, hold = true;
      var svg = sv("svg", { viewBox: "0 0 340 278", role: "img", "aria-label": "A próbafeszültségek ütemenként felezik a szóba jövő sávot, alattuk a regiszter bitjei" });
      function end() { return 2 * n; }
      function v2() { return v >= 4 ? 2.5 : 5.5; }
      r.appendChild(svg);
      var p = player(ctx, { end: end, ms: function () { return n === 4 ? 1000 : 700; }, draw: draw });
      var sl = slider(ctx, "Bemenő feszültség", 0, 9, 0.01, v, function (x) { return num(x, 2) + " V" + (n === 8 ? " = " + num(x / FS, 3) + " FS" : ""); }, function (x) { retime(p, function () { v = x; }, end); draw(); });
      r.appendChild(sl.el);
      var bEx = cfg.example ? btn("Példa: 5,73 V", function () { touch(ctx); retime(p, function () { v = 5.73; }, end); sl.set(v); draw(); }) : null;
      var bH = cfg.hold ? btn("", function () { touch(ctx); retime(p, function () { hold = !hold; }, end); draw(); }) : null;
      if (bEx || bH) r.appendChild(row([bEx, bH]));
      r.appendChild(p.el);
      var out = h("div", { class: "t05-box", "aria-live": "polite" }), tb = h("tbody");
      r.appendChild(out);
      r.appendChild(h("table", { class: "t05-tab" }, [h("thead", {}, [h("tr", {}, ["Ütem", n === 8 ? "Próba (FS)" : "Próba", "Nagyobb?", "Bit"].map(function (x) { return h("th", { text: x }); }))]), tb]));
      r.appendChild(h("p", { class: "t05-note", text: "Példatartomány: 0–8 V. „Nagyobb?”: nagyobb-e a próbafeszültség a bemenetnél. " + (n === 8 ? "FS: teljes skála (full scale), itt 8 V. " : "") + "A színes sáv azt mutatja, hol lehet még az eredmény." + (cfg.hold ? " A hirtelen változás szándékosan nagy, hogy a hiba jól látsszon." : "") }));
      function calc() {
        var c = 0, st = [], i, w, t;
        for (i = 0; i < n; i++) { w = Math.pow(2, n - 1 - i); t = c + w; var vi = hold || i === 0 ? v : v2(), keep = t * lsb(n) <= vi + EPS; st.push({ lo: c, w: 2 * w, t: t, keep: keep }); if (keep) c = t; }
        st.code = c; return st;
      }
      function draw() {
        clear(svg); clear(tb); clear(out); p.ui();
        if (bEx) press(bEx, Math.abs(v - 5.73) < EPS);
        if (bH) { bH.textContent = hold ? "Jeltartó: van" : "Jeltartó: nincs"; press(bH, hold); }
        var q = lsb(n), st = calc(), pos = p.pos, W = 296 / n, dec = Math.floor(pos / 2), cur = 0, i;
        function X(i) { return 36 + i * W; } function Y(u) { return 190 - u * 17.5; }
        for (i = 0; i < n && pos > 2 * i; i++) svg.appendChild(sv("rect", { x: X(i), y: Y((st[i].lo + st[i].w) * q), width: W, height: st[i].w * q * 17.5, style: "fill:" + C2 + ";opacity:.2" }));
        [0, 2, 4, 6, 8].forEach(function (u) { P(svg, "M36 " + Y(u) + " H332", "var(--border)", 1); svg.appendChild(txt(31, Y(u) + 4, String(u), "t05-sm", "end")); });
        P(svg, "M36 28 V190 H333", BR, 2);
        svg.appendChild(txt(4, 13, "V", "t05-sm", "start"));
        svg.appendChild(txt(36, 13, hold ? "bemenet: " + num(v, 2) + " V" : "bemenet: " + num(v, 2) + " V, majd " + num(v2(), 1) + " V", "t05-c1", "start"));
        P(svg, "M36 " + Y(v) + (hold ? " H332" : " H" + X(1) + " V" + Y(v2()) + " H332"), C1, 2.5);
        for (i = 0; i < n; i++) {
          var s = st[i], shown = pos > 2 * i, ok = i < dec, c = ok ? (s.keep ? GO : BA) : TX, y = Y(s.t * q);
          if (shown) {
            P(svg, "M" + (X(i) + 2) + " " + y + " H" + (X(i + 1) - 2), c, 4);
            if (n === 4) svg.appendChild(txt(X(i) + W / 2, y + (s.keep ? 17 : -8), volt(s.t * q), ok ? (s.keep ? "t05-good" : "t05-bad") : "t05-b"));
          }
          if (ok && s.keep) cur = s.t;
          svg.appendChild(sv("rect", { x: X(i) + 2, y: 204, width: W - 4, height: 32, rx: 5, style: "fill:var(--surface);stroke-width:2;stroke:" + (ok ? c : shown ? AC : "var(--border)") }));
          svg.appendChild(txt(X(i) + W / 2, 226, ok ? (s.keep ? "1" : "0") : shown ? "1?" : "–", ok ? (s.keep ? "t05-good" : "t05-bad") : shown ? "t05-val" : "t05-sm"));
          if (n === 4) svg.appendChild(txt(X(i) + W / 2, 252, volt(Math.pow(2, n - 1 - i) * q), "t05-sm"));
          var fs = s.t / 256, tx = n === 8 ? (trimv(fs).length > 7 || i > 4 ? num(fs, 4) : trimv(fs)) : volt(s.t * q);
          tb.appendChild(h("tr", {}, [h("td", { text: (i + 1) + "." }), h("td", { text: shown ? tx : "" }), h("td", { text: ok ? (s.keep ? "nem" : "igen") : "" }), h("td", {}, [h("strong", { class: ok ? (s.keep ? "t05-ok" : "t05-no") : null, text: ok ? (s.keep ? "1" : "0") : "\u00a0" })])]));
        }
        svg.appendChild(txt(36, 271, n === 4 ? "a bitek súlya" : "MSB", "t05-sm", "start")); svg.appendChild(txt(332, 271, n === 4 ? "balra: MSB, jobbra: LSB" : "LSB", "t05-sm", "end"));
        var a = Math.ceil(pos / 2), m, S = st[Math.max(0, a - 1)];
        out.appendChild(h("p", {}, ["Órajel: ", h("strong", { text: a + " / " + n + " ütem" }), " · regiszter: ", h("strong", { "data-k": "code", text: bin(pos % 2 ? S.t : cur, n) })]));
        if (!pos) m = "Minden bit 0. Az első próba a legnagyobb helyiértékű bit (MSB) lesz.";
        else if (pos % 2) m = a + ". ütem, próba: a bit 1, a D/A " + (n === 8 ? "ennek megfelelő feszültséget " : volt(S.t * q) + "-ot ") + "ad ki a próbához. Nagyobb ez a bemenetnél?";
        else if (pos < 2 * n) m = a + ". ütem, döntés: " + (S.keep ? "nem nagyobb a bemenetnél, a bit 1 marad." : "nagyobb a bemenetnél, a bit visszaáll 0-ra.") + (!hold && a === 1 ? " Most a bemenet hirtelen " + num(v2(), 1) + " V-ra változik!" : "");
        else {
          var R = st.code, A = floorCode(v, n), B = floorCode(v2(), n), over = hold && v > FS - EPS;
          m = "Kész " + n + " ütem alatt: " + bin(R, n) + ", ez " + volt(R * q) + ". ";
          if (!hold) m += "Jeltartóval " + bin(A, n) + " lett volna. " + (R === A ? "Ez most véletlenül egyezik, de a bemenet új értékétől (" + bin(B, n) + ") messze van." : "A kapott kód sem az induló, sem az új bemenetnek (" + bin(B, n) + ") nem felel meg: a már eldöntött MSB hibás maradt.");
          else m += over ? "A bemenet eléri vagy túllépi a 8 V-os teljes skálát, a kód ennél nagyobb nem lehet." : R * q > v - EPS ? "Pontosan a bemenet értéke." : "Ez a legnagyobb lépcső, amely nem nagyobb a bemenetnél.";
        }
        out.appendChild(h("p", { text: m }));
      }
      draw();
      return p.stop;
    };
  }

  // ---------------------------------------------------------------- widget: Flash converter
  function flashWidget(el, ctx) {
    var r = root(el), v = 4.5, svg = sv("svg", { viewBox: "0 0 340 400", role: "img", "aria-label": "Flash-átalakító: ellenállásosztó, hét komparátor és prioritáskódoló, a bemenetnek megfelelő állapotban" });
    r.appendChild(svg);
    r.appendChild(slider(ctx, "Bemenő feszültség", 0, 9, 0.1, v, function (x) { return num(x, 1) + " V"; }, function (x) { v = x; draw(); }).el);
    var out = h("div", { class: "t05-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t05-note", text: "Pontos egyenlőségnél az ábra 0-t mutat: a komparátor a referenciájánál nagyobb bemenetre ad 1-et." }));
    function draw() {
      var n = flashCode(v), t = ""; svg.innerHTML = flashSvg(v); clear(out);
      for (var i = 7; i > 0; i--) t += (i <= n ? "1" : "0") + (i > 1 ? " " : "");
      out.appendChild(h("dl", {}, [h("dt", { text: "C7 … C1" }), h("dd", { "data-k": "thermo", text: t }), h("dt", { text: "Kimenet" }), h("dd", { "data-k": "code", text: bin(n, 3) + " (= " + n + ")" })]));
      out.appendChild(h("p", { text: n === 0 ? "A bemenet egyik referenciánál sem nagyobb, mindegyik komparátor 0-t ad." : n === 7 ? "A bemenet 7 V-nál is nagyobb, mind a hét komparátor 1-et ad. Ennél nagyobb kódot nem tud kiadni."
        : "A bemenet nagyobb " + n + " V-nál, de nem nagyobb " + (n + 1) + " V-nál. Alulról " + n + " komparátor ad 1-et, a legfelső közülük a C" + n + "." }));
    }
    draw();
  }

  // ---------------------------------------------------------------- widget: race
  function fmtT(s) { // seconds -> ns / µs / ms, decimal comma
    if (s < 0.9995e-7) return trimv(Number((s * 1e9).toPrecision(3))) + " ns";
    return s < 0.9995e-3 ? trimv(Number((s * 1e6).toPrecision(4))) + " µs" : trimv(Number((s * 1e3).toPrecision(4))) + " ms";
  }
  function human(s) { // the race on a scale where 20 ns = 1 s
    s = Math.round(s * 10) / 10;
    if (s < 60) return trimv(Number(s.toFixed(1))) + " s";
    if (s < 3600) { var m = Math.floor(Math.round(s) / 60), x = Math.round(s) - m * 60; return m + " perc" + (x ? " " + x + " s" : ""); }
    var q = Math.round(s / 60), o = Math.floor(q / 60); return o + " óra" + (q % 60 ? " " + q % 60 + " perc" : "");
  }
  function raceWidget(el, ctx) {
    var r = root(el), n = 8, f = 10, pc = 70, FL_T = 20e-9, svg = sv("svg", { viewBox: "0 0 340 226", role: "img", "aria-label": "A három átalakító konverziós ideje logaritmikus időtengelyen" });
    function cyc() { return Math.max(0, Math.min(Math.pow(2, n) - 1, Math.ceil(pc * Math.pow(2, n) / 100 - EPS))); }
    function over() { return pc / 100 > (1 - Math.pow(2, -n)) + EPS; } // above the top step: the comparator never stops the counter
    function T() { return [FL_T, n / (f * 1e6), cyc() / (f * 1e6)]; }
    function at(s) { return s <= 1e-8 ? 0 : 20 * Math.log10(s / 1e-8); } // 20 units per decade from 10 ns
    function stops() { return T().map(at).sort(function (a, b) { return a - b; }); }
    function end() { return stops()[2]; }
    r.appendChild(svg);
    var p = player(ctx, { end: end, ms: function () { return 45; }, cont: true, draw: draw,
      next: function (x) { return stops().filter(function (s) { return s > x + 1e-6; })[0] || end(); },
      prev: function (x) { return stops().filter(function (s) { return s < x - 1e-6; }).pop() || 0; } });
    p.pos = end();
    r.appendChild(p.el);
    function sl(l, a, b, st, val, fm, on) { r.appendChild(slider(ctx, l, a, b, st, val, fm, function (x) { retime(p, function () { on(x); }, end); draw(); }).el); }
    sl("Bitszám", 3, 12, 1, n, function (x) { return x + " bit"; }, function (x) { n = x; });
    sl("Órajel", 1, 20, 1, f, function (x) { return x + " MHz"; }, function (x) { f = x; });
    sl("Bemenet a teljes skála arányában", 0, 100, 1, pc, function (x) { return x + " %"; }, function (x) { pc = x; });
    var out = h("div", { class: "t05-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t05-note", text: "Az időtengelyen minden jelölt lépés százszoros idő, ezért a sávok hossza nem arányos az idővel. A számlálónál a halvány sáv a legfeljebb szükséges idő. A Flash 20 ns-a jellemző érték, nem az órajelből számoljuk." }));
    function draw() {
      clear(svg); clear(out); p.ui();
      var t = T(), mx = (Math.pow(2, n) - 1) / (f * 1e6), now = 1e-8 * Math.pow(10, p.pos / 20), X = function (u) { return 14 + u * 2.6; };
      [[0, "10 ns"], [40, "1 µs"], [80, "100 µs"], [120, "10 ms"]].forEach(function (q) { P(svg, "M" + X(q[0]) + " 6 V192", "var(--border)", 1.5); svg.appendChild(txt(q[0] === 0 ? 4 : q[0] === 120 ? 338 : X(q[0]), 210, q[1], "t05-sm", q[0] === 0 ? "start" : q[0] === 120 ? "end" : "middle")); });
      [["Flash", "kb. 20 ns", C4, null], ["SAR", n + " ütem = " + fmtT(t[1]), C1, null], ["Számláló", over() ? "nem áll meg" : cyc() + " ütem = " + (cyc() ? fmtT(t[2]) : "0 s"), C2, mx]].forEach(function (q, i) {
        var y = 8 + i * 62, done = now >= t[i] * (1 - 1e-9) || p.pos >= end(), u = done ? at(t[i]) : Math.min(p.pos, at(t[i]));
        svg.appendChild(sv("rect", { x: 10, y: y, width: 330, height: 18, style: "fill:var(--bg)" }));
        svg.appendChild(txt(14, y + 14, q[0], "t05-c" + [4, 1, 2][i], "start")); svg.appendChild(txt(336, y + 14, done ? (i === 2 && over() ? "✗ " : "✓ ") + q[1] : "még dolgozik", done ? "t05-b" : "t05-sm", "end"));
        if (q[3]) svg.appendChild(sv("rect", { x: X(0), y: y + 22, width: at(q[3]) * 2.6, height: 24, rx: 3, style: "fill:" + q[2] + ";opacity:.2" }));
        svg.appendChild(sv("rect", { x: X(0), y: y + 22, width: Math.max(0, u * 2.6), height: 24, rx: 3, style: "fill:" + q[2] }));
      });
      out.appendChild(h("dl", {}, [h("dt", { text: "Számláló" }), h("dd", { "data-k": "cmax", text: "legfeljebb " + (Math.pow(2, n) - 1) + " ütem = " + fmtT(mx) + ", 1 komparátor" }),
        h("dt", { text: "SAR" }), h("dd", { "data-k": "sar", text: "mindig " + n + " ütem = " + fmtT(t[1]) + ", 1 komparátor" }),
        h("dt", { text: "Flash" }), h("dd", { "data-k": "fl", text: "kb. 20 ns, " + (Math.pow(2, n) - 1) + " komparátor" + (n > 8 ? " (8 bit felett nem jellemző)" : "") })]));
      out.appendChild(h("p", { text: "Lassítva: ha a Flash 20 ns-a 1 s lenne, a SAR " + human(t[1] / FL_T) + (over() ? " alatt végezne. A számlálót viszont a komparátor nem állítja meg, mert a bemenet a legfelső lépcső felett van." : ", a számláló ennél a bemenetnél " + (cyc() ? human(t[2] / FL_T) : "0 s") + " alatt végezne.") }));
    }
    draw();
    return p.stop;
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  // The three converters share one set of parts, so each is a distractor for the others.
  function drawings(D) {
    var N = D.node;
    var base = [N("va", "mért jel", 80), N("cmp", "komparátor", 100), N("and", "ÉS kapu", 80), N("clk", "órajel", 60), N("start", "Start", 60), N("cnt", "számláló", 80), N("da", "D/A átalakító", 100), N("code", "kód", 60), N("sh", "jeltartó", 80), N("log", ["vezérlő", "logika"], 100), N("reg", "regiszter", 80),
      N("div", ["ellenállás-", "osztó"], 80), N("prio", ["prioritás-", "kódoló"], 80), N("uref", "referencia", 80), N("or", "VAGY kapu", 80), N("mem", "memória", 80)];
    var plus = D.label("plus", "+"), minus = D.label("minus", "−");
    var steps = [D.label("s0", "legfeljebb 2ⁿ − 1 ütem"), D.label("s1", "mindig n ütem"), D.label("s2", "nincs ütem, csak késleltetés")];
    var dep = [D.label("i0", "az idő függ a bemenettől"), D.label("i1", "az idő nem függ a bemenettől")];
    function wrongs(b, map) { b.foreign(Object.assign({ or: "VAGY kapu nincs ebben a rajzban.", mem: "Külön memória nincs ebben a rajzban." }, map)); }
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    // Two inputs of one comparator: the measured signal belongs to +, the D/A output to −.
    function signs(b, sig, da, cmp) {
      var m = b.need("minus", 1, "Hiányzik a komparátor egyik bemenetének jele.")[0], p = b.need("plus", 1, "Hiányzik a komparátor egyik bemenetének jele.")[0];
      function end(a) { var e = b.arrows().filter(function (x) { return x[0] === a && x[1] === cmp; })[0]; return e && b.endOf(e[2]); }
      var S = end(sig), F = end(da), bad = [];
      if (!S || !F || b.arrows().filter(function (x) { return x[1] === cmp; }).length !== 2) return;
      if (p && b.dist(p, S) > b.dist(p, F)) bad.push(p);
      if (m && b.dist(m, F) > b.dist(m, S)) bad.push(m);
      if (bad.length) b.issue.apply(null, ["label", "A mért jel megy a + bemenetre, a D/A visszavezetett feszültsége a − bemenetre."].concat(bad));
    }
    var W = function (list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); };
    function P(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }

    var counter = {
      id: "szamlalo", title: "Számlálós A/D átalakító",
      notes: [["Meddig tart egy átalakítás?", "s0 s1 s2"], ["Függ az idő a bemenettől?", "i0 i1"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel a számlálóelvű A/D átalakító blokkvázlatát nyilakkal! Jelöld az összehasonlító bemeneteinek előjelét!",
      parts: base.concat([plus, minus], steps, dep),
      check: function (b) {
        wrongs(b, { sh: "Jeltartó a fokozatos közelítésű (SAR) átalakítóhoz kell.", log: "Vezérlő logika a SAR-ban van; itt elég egy ÉS kapu.", reg: "A regiszter a SAR része; itt számláló tárolja az eredményt.", div: "Az ellenállásosztó a Flash része.", prio: "A prioritáskódoló a Flash része.", uref: "A referencia a D/A-ban van, külön doboz nem kell." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), c = one(b, "cmp", "Hiányzik, ami eldönti, elértük-e már a mért értéket."), g = one(b, "and", "Hiányzik, ami átengedi vagy leállítja az ütemeket."), clk = one(b, "clk", "Hiányzik, ami az ütemet adja."), st = one(b, "start", "Hiányzik, ami a mérést elindítja."), n = one(b, "cnt", "Hiányzik, ami a számot egyesével növeli."), da = one(b, "da", "Hiányzik, ami a számból újra feszültséget csinál."), k = one(b, "code", "Hiányzik a kimenet.");
        b.flow([[va, c, "A mért jel a komparátorba megy."], [da, c, "A D/A feszültsége visszamegy a komparátorra: ez a kör lényege."], [c, g, "A komparátor kimenete engedi vagy tiltja az órajelet az ÉS kapun."], [clk, g, "Az órajel az ÉS kapun át jut tovább."], [st, g, "A Start (negálva) az ÉS kaput is tiltja, amíg tart."], [st, n, "A Start nullázza a számlálót."], [g, n, "Az ÉS kapu kimenete lépteti a számlálót."], [n, da, "A számláló értékét a D/A alakítja feszültséggé."], [n, k, "A kész szám a számlálóból olvasható ki."]]);
        signs(b, va, da, c);
        b.choice("s0", { s1: "Mindig n ütem a SAR-nál van. Itt egyesével számolunk.", s2: "Ütem nélkül a Flash működik." }, "Hiányzik, hány ütem kell.");
        b.choice("i0", { i1: "Nagyobb feszültségig tovább kell számolni, tehát függ tőle." }, "Hiányzik, függ-e az idő a mért feszültségtől.");
      },
      solution: { p: P([["va", 50, 40], ["cmp", 80, 110], ["start", 180, 40], ["clk", 290, 40], ["and", 210, 110], ["cnt", 210, 190], ["da", 210, 270], ["code", 310, 190], ["l1", 110, 75, "plus"], ["l2", 105, 145, "minus"], ["l3", 170, 330, "s0"], ["l4", 170, 360, "i0"]]),
        w: W([["va", "cmp"], ["da", "cmp"], ["cmp", "and"], ["start", "and"], ["clk", "and"], ["and", "cnt"], ["cnt", "da"], ["cnt", "code"], ["start", "cnt"]]) },
      say: ["A Start nulláz, az órajel egyesével lépteti a számlálót, a D/A feszültsége lépcsőzetesen nő.", "Amikor eléri a mért jelet, a komparátor 0-t ad, az ÉS kapu leállítja az órajelet, a szám kész.", "Legfeljebb 2ⁿ − 1 ütem, átlagosan ennek a fele: 8 bit, 10 MHz mellett legfeljebb 25,5 µs.", "Egyszerű, de lassú; minden további bit megduplázza az időt."]
    };

    var flash = {
      id: "flash", title: "Flash A/D átalakító",
      notes: [["Melyik jel megy a komparátorok melyik bemenetére?", "p0 p1"], ["Hány komparátor kell?", "c0 c1 c2"], ["Meddig tart egy átalakítás?", "s2 s0 s1"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel egy 2 bites Flash A/D átalakító blokkvázlatát nyilakkal! Minden összehasonlítót külön rajzolj meg!",
      parts: base.concat([D.label("p0", "+ : mért jel, − : osztó"), D.label("p1", "+ : osztó, − : mért jel"), D.label("c0", "n bithez 2ⁿ − 1 komparátor"), D.label("c1", "n bithez 2ⁿ komparátor"), D.label("c2", "n bithez n komparátor")], steps),
      check: function (b) {
        wrongs(b, { and: "ÉS kapu a számlálóelvű átalakítóban van.", clk: "A Flash nem ütemenként dolgozik, órajel nem kell.", start: "Indítójel nem kell: a kimenet folyamatosan követi a bemenetet.", cnt: "A Flash nem számol, egyszerre hasonlít össze.", da: "A Flashben nincs visszavezetés, D/A nem kell.", sh: "Jeltartó a SAR-hoz kell; itt az összehasonlítás egy lépés.", log: "Vezérlő logika a SAR-ban van.", reg: "Regiszter a SAR-ban van." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), u = one(b, "uref", "Hiányzik a stabil feszültség, amelyhez mérünk."), d = one(b, "div", "Hiányzik, ami a határfeszültségeket előállítja."), pr = one(b, "prio", "Hiányzik, ami a sok kimenetből bináris számot csinál."), k = one(b, "code", "Hiányzik a kimenet.");
        var c = b.all("cmp").slice(0, 3), all = b.all("cmp").length;
        if (!all) b.issue("missing", "Hiányzik, ami az összehasonlítást végzi.");
        else if (all < 3) b.issue("missing", "Kevés az összehasonlító: 2 bithez négy szint, vagyis három határ tartozik.");
        else if (all > 3) b.issue("extra", "Túl sok az összehasonlító: négy szint közt csak három határ van.", b.all("cmp")[3]);
        var e = [[u, d, "A referencia az ellenállásosztót táplálja."], [pr, k, "A prioritáskódoló adja a bináris kódot."]];
        c.forEach(function (x) { e.push([va, x, "A mért jel egyszerre jut minden komparátorra."], [d, x, "Minden komparátor kap egy határfeszültséget az osztóról."], [x, pr, "Minden komparátor kimenete a prioritáskódolóba megy."]); });
        b.flow(e);
        b.choice("p0", { p1: "Fordítva: a kimenet akkor legyen 1, ha a mért jel nagyobb, tehát az megy a + bemenetre." }, "Hiányzik, melyik bemenetre mi jut.");
        b.choice("c0", { c1: "2ⁿ szint közt eggyel kevesebb határ van.", c2: "n komparátor csak n határt jelentene." }, "Hiányzik, hány komparátor kell n bithez.");
        b.choice("s2", { s0: "Ennyi ütem a számlálóelvűnél kell.", s1: "n ütem a SAR-nál kell." }, "Hiányzik, mitől függ az idő.");
      },
      solution: { p: P([["va", 50, 190], ["uref", 50, 30], ["div", 50, 110], ["c1", 180, 50, "cmp"], ["c2", 180, 130, "cmp"], ["c3", 180, 210, "cmp"], ["prio", 290, 130], ["code", 290, 220], ["l1", 170, 290, "p0"], ["l2", 170, 320, "c0"], ["l3", 170, 350, "s2"]]),
        w: W([["prio", "code"], ["uref", "div"], ["c2", "prio"], ["c1", "prio"], ["c3", "prio"], ["div", "c1"], ["div", "c2"], ["div", "c3"], ["va", "c3"], ["va", "c2"], ["va", "c1"]]) },
      say: ["Az ellenállásosztó adja a határokat, a mért jel egyszerre jut minden komparátorra.", "Alulról sorban 1-esek állnak: ez a hőmérőkód, ebből csinál bináris számot a prioritáskódoló.", "A leggyorsabb (kb. 20 ns vagy kevesebb), mert nincs ütem, csak késleltetés.", "2ⁿ − 1 komparátor kell: 8 bithez 255, ezért drága, és jellemzően legfeljebb 8 bites."]
    };

    var sar = {
      id: "sar", title: "SAR A/D átalakító",
      notes: [["Meddig tart egy átalakítás?", "s1 s0 s2"], ["Függ az idő a bemenettől?", "i1 i0"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel a fokozatos közelítés elvén működő A/D átalakító blokkvázlatát nyilakkal! Jelöld az összehasonlító bemeneteinek előjelét!",
      parts: base.concat([plus, minus], steps, dep),
      check: function (b) {
        wrongs(b, { and: "ÉS kapu a számlálóelvű átalakítóban van.", cnt: "A SAR nem egyesével számol, hanem bitenként próbál.", div: "Az ellenállásosztó a Flash része.", prio: "A prioritáskódoló a Flash része.", uref: "A referencia a D/A-ban van, külön doboz nem kell." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), sh = one(b, "sh", "Hiányzik, ami a mérés idejére rögzíti a bemenetet."), c = one(b, "cmp", "Hiányzik, ami a próbafeszültséget összeveti a bemenettel."), lo = one(b, "log", "Hiányzik, ami eldönti, hogy a bit marad-e."), clk = one(b, "clk", "Hiányzik, ami az ütemet adja."), st = one(b, "start", "Hiányzik, ami a mérést elindítja."), rg = one(b, "reg", "Hiányzik, amiben az eredmény bitenként felépül."), da = one(b, "da", "Hiányzik, ami a próbakódból feszültséget csinál."), k = one(b, "code", "Hiányzik a kimenet.");
        b.flow([[va, sh, "A mért jel előbb a jeltartóba megy."], [sh, c, "A jeltartó rögzített feszültsége megy a komparátorba."], [da, c, "A D/A próbafeszültsége visszamegy a komparátorra."], [c, lo, "A komparátor válasza alapján dönt a vezérlő logika."], [clk, lo, "Az órajel a vezérlő logikát lépteti."], [st, lo, "A Start a vezérlő logikát indítja."], [lo, rg, "A vezérlő logika állítja a regiszter bitjeit."], [rg, da, "A regiszter próbakódja a D/A-ba megy."], [rg, k, "A kész szám a regiszterben van."]], [[st, sh], [lo, sh]]);
        signs(b, sh, da, c);
        b.choice("s1", { s0: "Ennyi ütem a számlálóelvűnél kell. A SAR bitenként egy ütem.", s2: "Ütem nélkül a Flash működik." }, "Hiányzik, hány ütem kell.");
        b.choice("i1", { i0: "Minden bithez pontosan egy ütem tartozik, bármekkora a feszültség." }, "Hiányzik, függ-e az idő a mért feszültségtől.");
      },
      solution: { p: P([["va", 60, 30], ["sh", 180, 30], ["cmp", 180, 100], ["log", 180, 170], ["clk", 300, 130], ["start", 300, 190], ["reg", 180, 250], ["code", 300, 250], ["da", 60, 250], ["l1", 205, 65, "plus"], ["l2", 110, 85, "minus"], ["l3", 170, 320, "s1"], ["l4", 170, 350, "i1"]]),
        w: W([["va", "sh"], ["sh", "cmp"], ["da", "cmp"], ["cmp", "log"], ["log", "reg"], ["reg", "da"], ["reg", "code"], ["clk", "log"], ["start", "log"]]) },
      say: ["Az MSB-től az LSB-ig minden bitet próbaképpen 1-re állít.", "Ha a D/A feszültsége nagyobb a bemenetnél, a bit visszaáll 0-ra, különben marad.", "Mindig n ütem: 8 bit, 10 MHz mellett 0,8 µs. Egy további bit csak egy ütem.", "A jeltartó azért kell, mert egy már eldöntött bitre nem tér vissza."]
    };
    return [counter, flash, sar];
  }





  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["05"] = {
    id: "05",
    drawings: drawings,
    sections: [
      // ============================== ALAP
      {
        id: "alap-miert", level: "alap", src: "A1; B1",
        title: "Miért kell A/D-átalakító?",
        html:
          "<p>Egy hőmérő-érzékelő feszültséget ad: melegben nagyobbat, hidegben kisebbet. Ez a feszültség folyamatosan változik, bármilyen közbülső értéke lehet. Az ilyen jel <strong>analóg</strong>.</p>" +
          "<p>A számítógép viszont számokkal dolgozik, és a számokat 0-kból és 1-esekből rakja össze. Egy ilyen 0 vagy 1 a <strong>bit</strong>. A kettő közé fordító kell: az <strong>analóg–digitális átalakító</strong>, röviden A/D-átalakító (ADC). Feszültséget kap, és számot ad.</p>" +
          FIG_CHAIN +
          "<h3>Két dolog vész el közben</h3>" +
          "<ul><li><strong>Mintavétel:</strong> az átalakító nem folyamatosan néz, hanem időnként rápillant a jelre. Egy rápillantás egy <strong>minta</strong>. Ami két minta között történik, azt nem látja.</li>" +
          "<li><strong>Lépcsők:</strong> csak véges sok számot tud kiadni, ezért a feszültséget lépcsőkre kerekíti. Minél több bitje van, annál több és annál kisebb a lépcső. Ez a <strong>felbontás</strong>.</li></ul>" +
          "<p>Három bittel 8 számot lehet leírni (000-tól 111-ig), négy bittel 16-ot. Minden új bit megduplázza a lépcsők számát.</p>" +
          "<p>Állítsd át mindkettőt az ábrán! Mikor hasonlít a lépcsős vonal a hullámra?</p>",
        widget: sampleWidget,
        keyPoints: [
          "Az A/D-átalakító analóg feszültségből számot (digitális értéket) készít.",
          "Mintavétel: a jelet csak bizonyos időpontokban nézi meg.",
          "Felbontás: a bitek száma; n bit 2ⁿ lépcsőt jelent."
        ]
      },
      {
        id: "alap-epitokockak", level: "alap", src: "A2 (D/A); B1; B2",
        title: "Két építőkocka: a komparátor és a D/A-átalakító",
        html:
          "<p>Hogyan lesz a feszültségből szám? Az egyik út a találgatás: tippelünk, és minden tippet ellenőrzünk. Ehhez két alkatrész kell.</p>" +
          "<h3>Komparátor: melyik a nagyobb?</h3>" +
          "<p>A <strong>komparátor</strong> két feszültséget hasonlít össze. Két bemenete van, az egyik + jelű, a másik − jelű. Egyetlen kérdésre felel: nagyobb-e a + bemenet? Ha igen, a kimenete 1, ha nem, 0.</p>" +
          FIG_COMP +
          "<h3>D/A-átalakító: számból feszültség</h3>" +
          "<p>A <strong>digitális–analóg átalakító</strong> (D/A) az ellenkező irányba fordít: beírunk egy számot, és a számnak megfelelő feszültséget ad. Eggyel nagyobb számra egy lépcsővel nagyobb feszültséget.</p>" +
          FIG_DAC +
          "<p>A kettő együtt már mérni tud. A tippet beírjuk a D/A-ba, a komparátor pedig megmondja, hogy a tipp elérte-e már a mérendő feszültséget.</p>",
        keyPoints: [
          "Komparátor: 1-et ad, ha a + bemenete nagyobb, különben 0-t.",
          "D/A-átalakító: számból feszültséget állít elő.",
          "Tipp a D/A-ba, ellenőrzés a komparátorral: így lehet feszültséget mérni."
        ]
      },
      {
        id: "alap-szamlalo", level: "alap", src: "B2",
        title: "Első módszer: számoljunk felfelé egyesével!",
        html:
          "<p>Képzeld el, hogy egy polc magasságát lépcsőzve méred meg. Fellépsz az első fokra, és megnézed, elérted-e. Ha nem, jön a következő. Amikor eléred a polcot, megállsz, és a fokok száma az eredmény. (Ez hasonlat, a gépben a lépcsőfok egy-egy feszültség.)</p>" +
          "<p>A <strong>számlálóelvű</strong> (számláló típusú) átalakító így dolgozik. A <strong>számláló</strong> olyan áramkör, amely minden jelre eggyel nagyobb számot mutat. A számot a D/A feszültséggé alakítja, a komparátor pedig szól, amikor a lépcső elérte a bemenetet.</p>" +
          "<p>Az ütemet az <strong>órajel</strong> adja. Ez egy egyenletesen ismétlődő jel, mint a metronóm kattogása. Egy kattanás egy <strong>ütem</strong>.</p>" +
          "<p>Játszd le kis és nagy bemenő feszültséggel is! Melyik tart tovább?</p>",
        widget: counterWidget({ bits: [3], simple: true }),
        keyPoints: [
          "Nulláról indul, és ütemenként egy lépcsővel feljebb lép.",
          "Megáll, amikor a lépcső eléri a bemenetet; a számláló állása az eredmény.",
          "Nagyobb feszültséget tovább mér."
        ]
      },
      {
        id: "alap-sar", level: "alap", src: "B3",
        title: "Második módszer: mérjünk súlyokkal!",
        html:
          "<p>Van egy 8, egy 4, egy 2 és egy 1 kg-os súlyod, és egy ismeretlen test. Hogyan derül ki a tömege a legkevesebb gonddal? A legnagyobb súllyal kezdesz.</p>" +
          "<ul><li>Felteszed. Ha a fent lévő súlyok együtt nem nehezebbek a testnél, marad. Ha nehezebbek, az utoljára feltettet leveszed.</li>" +
          "<li>Jön a következő, feleakkora súly, ugyanezzel a szabállyal.</li></ul>" +
          FIG_WEIGHT +
          "<p>Négy súly, négy próba, és kész. Egyesével számolva 11 lépés kellett volna. (Ez hasonlat: a gépben a súly egy bit, a mérleg a komparátor.)</p>" +
          "<p>Ez a <strong>fokozatos közelítés</strong> (successive approximation, <strong>SAR</strong>). Minden próba felezi azt a sávot, amelyben az eredmény lehet. A próbák száma mindig annyi, ahány bites az átalakító, akár kicsi, akár nagy a feszültség.</p>",
        keyPoints: [
          "A legnagyobb súlyú bittel kezd, és lefelé halad.",
          "Ha a próba nagyobb a bemenetnél, a bit 0 lesz, különben 1 marad.",
          "n bithez mindig n próba kell."
        ]
      },
      {
        id: "alap-flash", level: "alap", src: "B4; B5",
        title: "Harmadik módszer: sok vonalzó egyszerre",
        html:
          "<p>Most tegyél a tárgy mellé hét vonalzót: 1, 2, 3 … 7 egység hosszút. Egyetlen pillantással látod, melyiknél magasabb a tárgy. Nem kell próbálgatni, csak meg kell számolni. (Ez is hasonlat: a vonalzó egy ismert feszültség, és mindegyikhez saját komparátor tartozik.)</p>" +
          FIG_RULER +
          "<p>Ez a <strong>Flash</strong> (FLASH) átalakító. Minden összehasonlítás egyszerre történik, ezért nagyon gyors. Cserébe sok alkatrész kell: 3 bithez 7 komparátor, 8 bithez már 255.</p>" +
          "<h3>A három módszer egymás mellett</h3>" +
          table(["Módszer", "Hogyan keres?", "Idő"], [
            ["<strong>Számláló</strong>", "egyesével felfelé", "nagyobb feszültségnél hosszabb"],
            ["<strong>SAR</strong>", "felezve, bitről bitre", "mindig n ütem"],
            ["<strong>Flash</strong>", "mindent egyszerre", "nagyon rövid"]
          ]),
        keyPoints: [
          "Flash: sok komparátor egyszerre hasonlít, mindegyik más ismert feszültséggel.",
          "A három közül a Flash a leggyorsabb, de ehhez kell a legtöbb komparátor.",
          "Számláló: egyesével. SAR: felezve. Flash: egyszerre."
        ]
      },
      // ============================== HALADO
      {
        id: "alapfogalmak", level: "halado", src: "B1; G10 K69",
        title: "Alapfogalmak: idő, felbontás és hibák",
        html:
          "<h3>Sebesség</h3>" +
          "<ul><li><strong>Konverziós idő:</strong> ennyi ideig tart egy érték átalakítása. Ha ez rövid, nagy a <strong>konverziós sebesség</strong>, vagyis több érték alakítható át másodpercenként.</li>" +
          "<li><strong>Nyquist–Shannon-szabály:</strong> legalább a jel legnagyobb frekvenciájának kétszeresével kell mintát venni. A <strong>frekvencia</strong> a másodpercenkénti ismétlődések száma, egysége a hertz (Hz). Egy 1 kHz-es jelhez tehát legalább 2000 minta kell másodpercenként. A konverziós idő ezért megszabja, milyen gyors jelet lehet mérni.</li></ul>" +
          "<h3>Felbontás</h3>" +
          "<p>A <strong>felbontás</strong> a kimenő szám bitjeinek száma, jellemzően 8, 10, 12 vagy 14 bit. A <strong>kvantálás</strong> a lépcsőkre kerekítés.</p>" +
          "<ul><li><strong>MSB</strong> (most significant bit): a legnagyobb helyiértékű bit, balra áll, a teljes tartomány felét éri.</li>" +
          "<li><strong>LSB</strong> (least significant bit): a legkisebb helyiértékű bit, jobbra áll. Egy LSB egyetlen lépcső.</li></ul>" +
          "<h3>Hibák</h3>" +
          FIG_ERR +
          "<ul><li><strong>Offsethiba:</strong> nulla bemenetnél nem nulla a kimenet. Csökken a kihasználható felbontás. Általában automatikusan állítható.</li>" +
          "<li><strong>Linearitás:</strong> jó átalakítónál a kimenő szám eggyel (1 LSB-vel) való változásához a teljes tartományban ugyanakkora feszültségváltozás tartozik. Ha a lépcsők szélessége eltér, linearitási hibáról beszélünk.</li>" +
          "<li><strong>Kódkiesés (kódvesztés):</strong> egyes kódok nem jelennek meg a kimeneten. A kód a kimeneten megjelenő szám, kettes számrendszerben. Főleg akkor fordul elő, ha az átalakítót a megadottnál gyorsabban járatják.</li></ul>",
        keyPoints: [
          "Konverziós idő: egy érték átalakításának ideje.",
          "Nyquist–Shannon: a mintavétel legalább a legnagyobb jelfrekvencia kétszerese.",
          "Felbontás: a kimenet bitszáma. MSB a legnagyobb, LSB a legkisebb helyiértékű bit.",
          "Hibák: offsethiba, linearitási hiba, kódkiesés (kódvesztés)."
        ]
      },
      {
        id: "szamlalo-tipus", level: "halado", src: "B2; A2 (D/A)",
        title: "A számláló típusú átalakító: blokkvázlat és működés",
        html:
          "<p>A <strong>blokkvázlat</strong> dobozokkal és nyilakkal mutatja, melyik jel honnan hová megy. Itt két feszültség fontos: " + VA + " a mérendő bemenet, " + VX + " a D/A kimenete.</p>" +
          FIG_CNT +
          "<p>Két új elem van rajta. Az <strong>ÉS kapu</strong> kimenete akkor 1, ha mindegyik bemenete 1; itt kapcsolóként engedi vagy tiltja az órajelet. A <strong>referencia</strong> egy stabil, ismert feszültség, ehhez méri a D/A a lépcsőit.</p>" +
          "<h3>Működés lépésről lépésre</h3>" +
          "<ol><li>A <strong>Start</strong> impulzus (rövid 1-es jel) nullázza a számlálót, és amíg tart, tiltja az órajelet.</li>" +
          "<li>Utána minden órajel eggyel növeli az n bites számlálót.</li>" +
          "<li>A D/A a számból lépcsőzetesen növekvő " + VX + " feszültséget állít elő.</li>" +
          "<li>Amíg " + VX + " kisebb " + VA + "-nál, a komparátor kimenete 1, ezért az ÉS kapun átjut az órajel.</li>" +
          "<li>Amint " + VX + " eléri vagy meghaladja " + VA + "-t, a kimenet 0 lesz. Ez leállítja az órajelet, és jelzi, hogy a számláló állása kiolvasható.</li></ol>" +
          "<p>A komparátor kimenetének neve " + EOCh + " (End of Conversion, az átalakítás vége). A felülvonás azt jelenti, hogy a jel 0 értéke szól arról, hogy kész.</p>" +
          "<h3>Mitől függ a konverziós idő?</h3>" +
          "<ul><li>Az <strong>órajeltől</strong>: gyorsabb órajellel rövidebb egy ütem.</li><li>A <strong>bitszámtól</strong>: legfeljebb 2ⁿ − 1 ütem kell, átlagosan kb. 2ⁿ⁻¹. Nyolc bitnél ez 255, illetve kb. 128. Minden további bit megduplázza.</li><li>A <strong>mért feszültségtől</strong>: nagyobb feszültségig több lépcső vezet.</li></ul>" +
          "<h3>Mitől függ a felbontás?</h3>" +
          "<p>A számláló és a D/A bitszámától. A D/A-ban egymás után kétszereződő ellenállások (R, 2R, 4R …) vannak, bitenként egy, digitálisan vezérelt kapcsolóval. Több bithez több ellenállás és kapcsoló kell.</p>",
        widget: counterWidget({ bits: [3, 4, 8] }),
        keyPoints: [
          "Részei: komparátor, ÉS kapu, n bites számláló, D/A-átalakító, visszavezetés a komparátorra.",
          "Számol, amíg a D/A feszültsége kisebb a bemenetnél; eléréskor megáll.",
          "Idő: legfeljebb 2ⁿ − 1, átlagosan kb. 2ⁿ⁻¹ ütem, és függ a bemenettől.",
          "Egy további bit megduplázza az időt.",
          "Felbontás: a számláló és a D/A bitszáma."
        ]
      },
      {
        id: "sar-tipus", level: "halado", src: "B3",
        title: "A SAR-átalakító: blokkvázlat és működés",
        html:
          "<p>A fokozatos közelítés elvén működő (SAR) átalakító is D/A-t és egy komparátort használ. A számláló helyén viszont okosabb rész van: egy regiszter és egy vezérlő logika.</p>" +
          "<ul><li><strong>Regiszter:</strong> kis tároló, itt n bitet őriz. Ebbe épül fel az eredmény.</li>" +
          "<li><strong>Vezérlő logika:</strong> az az áramkör, amely ütemenként eldönti, melyik bitet kell 1-re vagy 0-ra állítani.</li>" +
          "<li><strong>Jeltartó</strong> (sample and hold): a mérés kezdetén megjegyzi a bemenő feszültséget, és a végéig változatlanul tartja.</li></ul>" +
          FIG_SAR +
          "<h3>Működés lépésről lépésre</h3>" +
          "<ol><li><strong>START:</strong> minden bit 0, és kezdés a legnagyobb helyiértékű bittel (MSB).</li>" +
          "<li>A vezérlő logika a bitet próbaképpen 1-re állítja. A D/A előállítja a hozzá tartozó " + VX + " próbafeszültséget.</li>" +
          "<li>A komparátor összeveti a bemenettel. Ha " + VX + " nagyobb " + VA + "-nál, a bit visszaáll 0-ra. Egyébként 1 marad.</li>" +
          "<li>Jön a következő, kisebb helyiértékű bit, egészen az LSB-ig.</li>" +
          "<li>Az n. ütemben az LSB is végleges. Az <strong>EOC</strong> jelez, az eredmény a regiszterben van.</li></ol>" +
          "<h3>Mitől függ a konverziós idő és a felbontás?</h3>" +
          "<ul><li><strong>Idő:</strong> n ütem. Nyolc bithez 8, tizenkettőhöz 12. Az órajeltől és a bitszámtól függ, a bemenő feszültség nagyságától nem. Egy további bit csak egy ütem.</li>" +
          "<li><strong>Felbontás:</strong> a regiszter bitszáma adja, és ugyanennyi bites D/A kell hozzá.</li></ul>",
        widget: sarWidget({ bits: 4, v: 5.3 }),
        keyPoints: [
          "Részei: jeltartó, komparátor, vezérlő logika, regiszter, D/A-átalakító, visszavezetés.",
          "MSB-től LSB-ig: 1-re állít, összehasonlít, és ha a próba nagyobb a bemenetnél, töröl.",
          "Idő: mindig n ütem, a bemenet nagyságától független.",
          "Egy további bit egy ütemmel több."
        ]
      },
      {
        id: "flash-tipus", level: "halado", src: "B4 (H5: pozitív logika)",
        title: "A Flash-átalakító: blokkvázlat és működés",
        html:
          "<p>A Flash nem próbálgat lépésenként. Minden szóba jövő határhoz külön komparátora van. Az alsó ábrán a teljes blokkvázlatot látod működés közben. Három részből áll:</p>" +
          "<ul><li><strong>Ellenállásosztó</strong> (feszültségosztó): egy stabil feszültségre sorba kötött ellenállások. A leágazásain egyre kisebb, ismert feszültségek vannak. Ezek a <strong>referenciák</strong>. A példában +10 V-ról 3 kΩ, majd hét darab 1 kΩ következik, így 7, 6 … 1 V jön ki.</li>" +
          "<li><strong>Komparátorok:</strong> mindegyik a saját referenciájához hasonlítja a bemenetet. A bemenet a + lábra megy, a referencia a − lábra. A kimenet 1, ha a bemenet nagyobb a referenciánál.</li>" +
          "<li><strong>Prioritáskódoló</strong> (priority encoder): több 1-es bemenete is lehet. Megkeresi a legnagyobb sorszámút, és ezt a sorszámot adja ki kettes számrendszerben.</li></ul>" +
          "<h3>Működés lépésről lépésre</h3>" +
          "<ol><li>A bemenet <em>egyszerre</em> jut mindegyik komparátorra.</li>" +
          "<li>A bemenetnél kisebb referenciák komparátorai 1-et adnak. Alulról folyamatosan állnak az 1-esek, mint a hőmérőben a higanyszál. Ezért hívják <strong>hőmérőkódnak</strong>.</li>" +
          "<li>A prioritáskódoló ebből bináris (kettes számrendszerbeli) számot készít.</li></ol>" +
          table(["Bemenet", "C7 … C1", "Kód"], [["1 V alatt", "0 0 0 0 0 0 0", "000"], ["1–2 V", "0 0 0 0 0 0 1", "001"], ["2–3 V", "0 0 0 0 0 1 1", "010"], ["3–4 V", "0 0 0 0 1 1 1", "011"], ["4–5 V", "0 0 0 1 1 1 1", "100"], ["5–6 V", "0 0 1 1 1 1 1", "101"], ["6–7 V", "0 1 1 1 1 1 1", "110"], ["7 V felett", "1 1 1 1 1 1 1", "111"]]) +
          "<h3>Mitől függ a konverziós idő és a felbontás?</h3>" +
          "<ul><li><strong>Idő:</strong> a komparátorok és a kódoló kapuinak <strong>késleltetése</strong>, vagyis az az idő, amíg a kimenetük követi a bemenetet. Órajel nem kell. 20 ns alatt is lehet, gyors elemekkel néhány ns.</li>" +
          "<li><strong>Felbontás:</strong> a komparátorok száma szabja meg. n bithez 2ⁿ − 1 kell: 3 bithez 7, 8 bithez 255.</li></ul>" +
          "<p>Jeltartó sem kell, mert nincsenek egymás utáni lépések: mindegyik összehasonlítás egyszerre történik.</p>",
        widget: flashWidget,
        keyPoints: [
          "Részei: ellenállásosztó, 2ⁿ − 1 komparátor, prioritáskódoló.",
          "A bemenet egyszerre jut mindegyik komparátorra; 1 jelzi, hogy a bemenet nagyobb a referenciánál.",
          "A hőmérőkódból a prioritáskódoló készít bináris számot.",
          "Idő: az elemek késleltetése, kb. 20 ns vagy kevesebb. Órajel és jeltartó nem kell."
        ]
      },
      // ============================== INTENZIV
      {
        id: "szamok", level: "intenziv", src: "B1–B5; G10 K69–K71",
        title: "Számoljunk: lépcső, idő, alkatrész",
        html:
          "<h3>Mekkora egy lépcső?</h3>" +
          "<div class='eq' role='math' aria-label='U LSB egyenlő U ref, osztva: 2 a(z) n'><i>U</i><sub>LSB</sub> = <span class='fr'><span><i>U</i><sub>ref</sub></span><span>2<sup><i>n</i></sup></span></span></div><ul class='eq-parts'><li><strong>U<sub>LSB</sub></strong>: egy lépcső nagysága</li><li><strong>U<sub>ref</sub></strong>: a referenciafeszültség, ez szabja meg a teljes mérési tartományt</li><li><strong>n</strong>: a bitek száma</li></ul>" +
          table(["U<sub>ref</sub> = 5 V", "Lépcsők száma", "Egy lépcső"], [["8 bit", "256", "19,5 mV"], ["12 bit", "4096", "1,22 mV"]]) +
          "<p>Ideális, a legközelebbi lépcsőre kerekítő átalakítónál a kvantálási hiba legfeljebb <strong>±½ LSB</strong>. A kvantálási hiba a bemenő feszültség és a kiadott lépcső közti eltérés, amely a kerekítésből adódik.</p>" +
          "<h3>Mennyi idő kell?</h3>" +
          "<p>Számláló és SAR átalakítónál:</p><div class='eq' role='math' aria-label='idő egyenlő ütemek száma, osztva: órajel-frekvencia'>idő = <span class='fr'><span>ütemek száma</span><span>órajel-frekvencia</span></span></div><ul class='eq-parts'><li><strong>idő</strong>: egy átalakítás ideje</li><li><strong>ütemek száma</strong>: számlálónál legfeljebb 2ⁿ − 1, SAR-nál bitenként egy</li><li><strong>órajel-frekvencia</strong>: a másodpercenkénti ütemek száma</li></ul><p>10 MHz-nél egy ütem 0,1 µs.</p>" +
          table(["10 MHz-nél", "Számláló, legfeljebb", "SAR", "Flash"], [["8 bit", "255 ütem = 25,5 µs", "8 ütem = 0,8 µs", "kb. 20 ns vagy kevesebb"], ["12 bit", "4095 ütem = 409,5 µs", "12 ütem = 1,2 µs", "nem jellemző (4095 kom&shy;parátor)"]], true) +
          "<p>Az idő és a jel kapcsolata: ha egy átalakítás 25,5 µs, másodpercenként legfeljebb kb. 39 000 minta készül. A Nyquist–Shannon-szabály szerint ez legfeljebb kb. 19,6 kHz-es jelhez elég. (Csak a konverziós idővel számoltunk.)</p>" +
          "<h3>Mennyi alkatrész kell?</h3>" +
          "<p>A számláló típusban és a SAR-ban egy komparátor van. A Flashben 2ⁿ − 1: 8 bitnél 255, 12 bitnél 4095. Emiatt a Flash jellemzően legfeljebb 8 bites.</p>" +
          "<p>Versenyeztesd meg őket! Figyeld meg, melyik idő változik a bemenettel, és melyik ugrik meg a bitszámmal!</p>",
        widget: raceWidget,
        keyPoints: [
          "Egy lépcső (1 LSB) = referenciafeszültség / 2ⁿ; 5 V-nál 8 bit: 19,5 mV, 12 bit: 1,22 mV.",
          "Ideális kerekítő átalakító kvantálási hibája legfeljebb ±½ LSB.",
          "8 bit, 10 MHz: számláló legfeljebb 25,5 µs, SAR 0,8 µs, Flash kb. 20 ns.",
          "12 bit, 10 MHz: számláló legfeljebb 409,5 µs, SAR 1,2 µs.",
          "Flash komparátorszáma: 8 bitnél 255, 12 bitnél 4095."
        ]
      },
      {
        id: "korlatok", level: "intenziv", src: "B1; B3; G10 K75–K77",
        title: "Mi korlátozza a sebességet és a felbontást?",
        html:
          "<h3>Miért nem lehet akármilyen gyors az órajel?</h3>" +
          "<p>A számláló típusnál és a SAR-nál egy ütem alatt három dolognak kell megtörténnie, egymás után:</p>" +
          "<ol><li>a D/A kimenete beáll az új értékre (ez a <strong>beállási idő</strong>),</li><li>a komparátor dönt,</li><li>a logika feldolgozza a választ.</li></ol>" +
          "<p>Egy ütem nem lehet rövidebb, mint a három idő együtt. A megadottnál gyorsabb órajel kódkiesést okozhat. A Flashnél nincs ütem: ott a komparátorok és a kódoló késleltetése adja a határt.</p>" +
          "<h3>Mennyi a valóban használható felbontás?</h3>" +
          "<p>A bitszám csak a lépcsők <em>számát</em> adja meg. Azt, hogy a legkisebb lépcső is megbízható-e, ezek döntik el:</p>" +
          "<ul><li>a D/A pontossága, a Flashnél az ellenállásosztóé és a komparátoroké,</li><li>a referenciafeszültség stabilitása,</li><li>a jelre rakódó <strong>zaj</strong> (véletlenszerű ingadozás),</li><li>az offsethiba, amely szintén csökkenti a kihasználható felbontást.</li></ul>" +
          "<h3>Miért kell a SAR-hoz jeltartó?</h3>" +
          "<p>A SAR egy már eldöntött bitre nem tér vissza. Ha a bemenet a mérés közben fél lépcsőnél többet változik, a felső bitek hibásak maradhatnak, és a kisebb bitek ezt nem tudják kijavítani. A jeltartó az induláskor rögzített feszültséget adja a komparátornak mind az n ütemben.</p>" +
          "<p>Kapcsold ki a jeltartót, és játszd le újra! A színes sávból kilóg a bemenet, a kód mégis kész.</p>",
        widget: sarWidget({ bits: 4, v: 5.3, hold: true }),
        keyPoints: [
          "Egy ütem legalább a D/A beállási ideje, a komparátor és a logika késleltetése együtt.",
          "Flashnél a komparátorok és a kapuk késleltetése a határ.",
          "Használható felbontás: a D/A vagy az osztó pontossága, a referencia stabilitása, a zaj.",
          "SAR-hoz jeltartó kell, mert a már eldöntött bit nem javítható."
        ]
      },
      {
        id: "sar-pelda", level: "intenziv", src: "B2; B3 (13. ábra); B4 (H5)",
        title: "SAR-példa bitről bitre: 10110111",
        html:
          "<p>Nyolcbites SAR, a bemenet a <strong>teljes skála</strong> (FS, full scale) 0,716-szerese. A teljes skála a mérési tartomány teljes nagysága, ennek 256-od része egy lépcső. Az MSB a fél skálát éri, minden további bit az előző felét.</p>" +
          FIG_SAR8 +
          "<ol><li>0,5: nem nagyobb a bemenetnél, a bit 1.</li><li>0,5 + 0,25 = 0,75: nagyobb, a bit 0.</li><li>0,5 + 0,125 = 0,625: marad, 1.</li><li>0,625 + 0,0625 = 0,6875: marad, 1.</li><li>0,6875 + 0,03125 = 0,71875: nagyobb, 0.</li><li>0,7031: marad, 1.</li><li>0,7109: marad, 1.</li><li>0,7148: marad, 1.</li></ol>" +
          "<p>Az eredmény <strong>10110111</strong>, vagyis 183, és 183 / 256 = 0,7148. Az utolsó három próbaszint négy tizedesre kerekített érték.</p>" +
          "<h3>Ugyanarra a feszültségre más kód?</h3>" +
          "<p>Előfordul. A számláló típus az <em>első olyan lépcsőnél</em> áll meg, amely már eléri a bemenetet. A SAR a <em>legnagyobb olyan lépcsőt</em> tartja meg, amely még nem nagyobb nála. Két lépcső közé eső feszültségnél a két kód ezért eggyel eltér. Példa: 0,5 V-os lépcsők, 5,3 V. A számláló 11-et ad (5,5 V), a SAR 10-et (5 V).</p>" +
          "<h3>Más rajz, ugyanaz a Flash</h3>" +
          "<p>Létezik olyan Flash-rajz, amelyen a komparátorok kimenete fordított: 1, ha a bemenet a referencia <em>alatt</em> van. Ilyenkor a prioritáskódoló negált (megfordított) bemenetű, és a 0-kat keresi. Az elv és a kimenő kód ugyanaz. A vizsgán egyféle logikát használj végig!</p>",
        widget: sarWidget({ bits: 8, v: 5.73, example: true }),
        keyPoints: [
          "Próbaszintek: 0,5 → 0,75 → 0,625 → 0,6875 → 0,71875 → 0,7031 → 0,7109 → 0,7148.",
          "Az eredmény 10110111, a teljes skála 0,7148-szerese.",
          "Számláló: az első lépcső, amely eléri a bemenetet. SAR: a legnagyobb, amely nem nagyobb nála.",
          "Fordított komparátorkimenetű Flash-rajznál is ugyanaz a kimenő kód."
        ]
      },
      {
        id: "osszehasonlitas", level: "intenziv", src: "B4–B6 (H6); G10 K70–K74",
        title: "Összehasonlítás és választás",
        html:
          "<h3>Sebesség</h3>" +
          table(["", "Számláló", "SAR", "Flash"], [
            ["<strong>Konver&shy;ziós idő</strong>", "legfeljebb 2ⁿ − 1 ütem", "n ütem", "az elemek késleltetése"],
            ["<strong>8 bit, 10 MHz</strong>", "legfeljebb 25,5 µs", "0,8 µs", "kb. 20 ns vagy kevesebb"],
            ["<strong>Függ a bemenettől?</strong>", "igen", "nem", "nem"],
            ["<strong>+1 bit ára</strong>", "kétszeres idő", "egy ütem", "kb. kétszer annyi kompa&shy;rátor"]
          ], true) +
          "<h3>Felépítés</h3>" +
          table(["", "Számláló", "SAR", "Flash"], [
            ["<strong>Kompa&shy;rátor</strong>", "1", "1", "2ⁿ − 1"],
            ["<strong>D/A</strong>", "kell", "kell", "nem kell"],
            ["<strong>Órajel</strong>", "kell", "kell", "nem kell"],
            ["<strong>Egyéb</strong>", "számláló, ÉS kapu", "regiszter, vezérlő logika, jeltartó", "ellenállásosztó, prioritás&shy;kódoló"],
            ["<strong>Jellemző felbontás</strong>", "a számláló bitszáma", "8–18 bit", "legfeljebb 8 bit"]
          ], true) +
          "<h3>Értékelés</h3>" +
          table(["", "Előny", "Hátrány"], [
            ["<strong>Számláló</strong>", "egyszerű, szemléletes", "lassú, változó idejű"],
            ["<strong>SAR</strong>", "állandó idő, jó sebesség és felbontás együtt", "n lépés és jeltartó kell"],
            ["<strong>Flash</strong>", "a három közül a leggyorsabb", "drága, kis felbontású, nagy fogyasztású"]
          ]) +
          "<h3>Alkalmazás</h3>" +
          "<ul><li><strong>Számláló:</strong> ma már nem jellemző, főleg az elv szemléltetésére való. Elvileg lassan változó jelhez elegendő. <strong>Követő</strong> változata fel és le is számol, és nem nulláról indul, ezért lassan változó jelnél gyorsabb.</li>" +
          "<li><strong>SAR:</strong> mikrovezérlők beépített átalakítója, adatgyűjtők, ipari és akkumulátoros mérés. Jellemzően legfeljebb néhány millió minta másodpercenként.</li>" +
          "<li><strong>Flash:</strong> digitális oszcilloszkóp (jelalakot kirajzoló műszer), videojel, radar, nagy sebességű adatátvitel.</li></ul>" +
          "<h3>Hogyan válassz?</h3>" +
          "<p>Két kérdést tegyél fel: <em>milyen gyors a jel</em>, és <em>mekkora lépcső fér bele a hibába</em>? Annál gyorsabbat és finomabbat nem érdemes venni, mint ami kell, mert az árak nagyon eltérnek.</p>" +
          "<ul><li>Hőmérséklet akkumulátoros adatgyűjtőben, 12 bit: SAR.</li><li>Videojel, 8 bit, nagyon sok minta: Flash.</li><li>Az elv bemutatása oktatáshoz: számláló típus.</li></ul>" +
          "<p>Más úton jár a <strong>feszültség–frekvencia átalakító</strong>. Impulzusokat ad, és ezek frekvenciája arányos a feszültséggel. Számlálóval kiegészítve számot is ad. Nem gyors, de egyszerű, olcsó és zavarvédett.</p>",
        keyPoints: [
          "Számláló: egyszerű, de lassú, és az ideje függ a bemenettől. Ma már nem jellemző.",
          "SAR: állandó n ütem, kedvező kompromisszum. Mikrovezérlők, adatgyűjtők.",
          "Flash: a három közül a leggyorsabb, de drága, kis felbontású, nagy fogyasztású. Oszcilloszkóp, videó, radar.",
          "Választás: a szükséges sebesség és felbontás szerint."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "B1–B5; G10",
        title: "Felelet-vázlat: a teljes tétel sorrendben",
        html:
          "<p>Három rajzot tudj fejből. Mindhármat a komparátorral kezdd: a bemenet a + lábra megy, a − lábra az, amivel összehasonlítjuk.</p>" +
          "<p><strong>Bevezető mondat:</strong> az A/D-átalakító illeszti az analóg szenzorjelet a digitális rendszerhez. Két fő jellemzője a konverziós idő és a felbontás (a kimenet bitszáma).</p>" +
          "<h3>1. Számlálóelvű átalakító (1. rajz)</h3>" +
          FIG_CNT +
          "<ul><li><strong>Felépítés:</strong> komparátor, ÉS kapu, n bites számláló, D/A-átalakító, visszavezetés a komparátorra.</li>" +
          "<li><strong>Működés:</strong> Start nulláz. Az órajel lépteti a számlálót, a D/A feszültsége lépcsőzetesen nő. Amikor eléri a bemenetet, a komparátor kimenete 0 lesz, az órajel leáll, a szám kiolvasható.</li></ul>" +
          "<h3>2. FLASH átalakító (2. rajz)</h3>" +
          FIG_FLASH +
          "<ul><li><strong>Felépítés:</strong> ellenállásosztó stabil feszültségről, 2ⁿ − 1 komparátor, prioritáskódoló.</li>" +
          "<li><strong>Működés:</strong> a bemenet egyszerre jut mindegyik komparátorra. Ahol nagyobb a referenciánál, ott 1 a kimenet. A hőmérőkódból a prioritáskódoló bináris számot ad. Órajel és jeltartó nem kell.</li></ul>" +
          "<h3>3. Fokozatos közelítés, SAR (3. rajz)</h3>" +
          FIG_SAR +
          "<ul><li><strong>Felépítés:</strong> jeltartó, komparátor, vezérlő logika, regiszter, D/A-átalakító, visszavezetés.</li>" +
          "<li><strong>Működés:</strong> MSB-től LSB-ig minden bitet próbaképpen 1-re állít. Ha a D/A feszültsége nagyobb a bemenetnél, törli, különben megtartja. Az n. ütem után EOC jelez.</li></ul>" +
          "<h3>4. A konverziós sebességet meghatározó tényezők</h3>" +
          "<ul><li><strong>Számláló:</strong> órajel, bitszám és a mért feszültség. Legfeljebb 2ⁿ − 1, átlagosan kb. 2ⁿ⁻¹ ütem. 8 bit, 10 MHz: legfeljebb 25,5 µs.</li>" +
          "<li><strong>SAR:</strong> órajel és bitszám. Mindig n ütem. 8 bit, 10 MHz: 0,8 µs.</li>" +
          "<li><strong>Flash:</strong> a komparátorok és a kapuk késleltetése, kb. 20 ns vagy kevesebb.</li>" +
          "<li>Az órajelet a D/A beállási ideje, a komparátor és a logika késleltetése korlátozza.</li>" +
          "<li>A sebesség szabja meg a mérhető legnagyobb frekvenciát: legalább kétszeres mintavétel kell (Nyquist–Shannon).</li></ul>" +
          "<h3>5. A felbontást meghatározó tényezők</h3>" +
          "<ul><li>A bitszám. Számlálónál a számláló és a D/A, SAR-nál a regiszter és a D/A bitszáma, Flashnél a komparátorok száma.</li>" +
          "<li>U<sub>LSB</sub> = U<sub>ref</sub> / 2ⁿ. Ideális kerekítő átalakítónál a hiba legfeljebb ±½ LSB.</li>" +
          "<li>A használható felbontást a D/A, az osztó és a komparátorok pontossága, a referencia stabilitása, a zaj és az offsethiba korlátozza.</li></ul>" +
          "<h3>6. Összehasonlítás</h3>" +
          "<ul><li><strong>Számláló:</strong> egyszerű, de lassú, az ideje függ a bemenettől, és bitenként kétszereződik. Ma főleg szemléltetésre való.</li>" +
          "<li><strong>SAR:</strong> állandó idejű, egy további bit egy ütem, de jeltartó kell. Jellemzően 8–18 bit. Mikrovezérlők, adatgyűjtők, ipari és akkumulátoros mérés.</li>" +
          "<li><strong>Flash:</strong> a három közül a leggyorsabb, de bitenként kb. kétszer annyi komparátor kell. Drága, nagy fogyasztású, jellemzően legfeljebb 8 bites. Oszcilloszkóp, videó, radar, gyors adatátvitel.</li></ul>" +
          "<p><strong>Zárás:</strong> a szükséges sebesség és felbontás alapján választunk, mert az ár nagyon eltérő.</p>" +
          "<h3>Gyakori hibák</h3>" +
          "<ul><li>Lemarad a rajzról a D/A visszavezetése a komparátorra.</li><li>A SAR-ról azt mondják, hogy az ideje függ a bemenettől. Ez a számláló típusra igaz.</li><li>A Flashhez 2ⁿ komparátort írnak. A helyes szám 2ⁿ − 1.</li></ul>",
        keyPoints: [
          "Három rajz: számláló és SAR D/A-visszavezetéssel, Flash osztóval és kódolóval.",
          "Idő: legfeljebb 2ⁿ − 1 ütem / n ütem / az elemek késleltetése (számláló / SAR / Flash).",
          "Felbontás: bitszám, a gyakorlatban a pontosság, a referencia és a zaj is korlátozza.",
          "Zárás: a feladat sebesség- és felbontásigénye dönt."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mire való az A/D-átalakító?", a: "Analóg feszültségből számot (digitális értéket) készít, hogy a számítógép dolgozni tudjon vele." },
      { level: "alap", q: "Mi a mintavétel?", a: "A jelet csak bizonyos időpontokban nézzük meg. Egy ilyen rápillantás egy minta." },
      { level: "alap", q: "Mi a felbontás, és hány lépcső van n bittel?", a: "A kimenő szám bitjeinek száma. n bittel 2ⁿ lépcső írható le, például 3 bittel 8." },
      { level: "alap", q: "Mit csinál a komparátor?", a: "Két feszültséget hasonlít össze. A kimenete 1, ha a + bemenet a nagyobb, egyébként 0." },
      { level: "alap", q: "Mit csinál a D/A-átalakító?", a: "Számból feszültséget állít elő. Eggyel nagyobb számra egy lépcsővel nagyobb feszültséget ad." },
      { level: "alap", q: "Hogyan mér a számláló típusú átalakító?", a: "Nulláról egyesével számol felfelé, és megáll, amikor a lépcső eléri a bemenetet." },
      { level: "alap", q: "Hogyan mér a SAR? Magyarázd el a súlyok hasonlatával!", a: "A legnagyobb súlyt teszi fel először. Ha a fent lévő súlyok együtt nehezebbek a testnél, az utoljára feltettet leveszi, különben fent hagyja. Aztán jön a feleakkora súly, ugyanezzel a szabállyal." },
      { level: "alap", q: "Miért gyors a Flash?", a: "Sok komparátor egyszerre hasonlítja össze a bemenetet különböző ismert feszültségekkel, nincs próbálgatás." },
      { level: "halado", q: "Mi a konverziós idő?", a: "Egy érték átalakításának ideje. Minél rövidebb, annál nagyobb a konverziós sebesség." },
      { level: "halado", q: "Mit mond ki a Nyquist–Shannon-szabály?", a: "A jel legnagyobb frekvenciájának legalább kétszeresével kell mintát venni." },
      { level: "halado", q: "Mi az MSB és az LSB?", a: "MSB: a legnagyobb helyiértékű bit, a teljes tartomány felét éri. LSB: a legkisebb helyiértékű bit, egy lépcső." },
      { level: "halado", q: "Mi az offsethiba?", a: "Nulla bemenetnél nem nulla a kimenet. Csökkenti a kihasználható felbontást, általában automatikusan állítható." },
      { level: "halado", q: "Mit jelent a linearitás?", a: "A kimenő szám eggyel (1 LSB-vel) való változásához a teljes tartományban ugyanakkora feszültségváltozás tartozik." },
      { level: "halado", q: "Mi a kódkiesés (kódvesztés), és mikor fordul elő?", a: "Egyes kódok nem jelennek meg a kimeneten. Főleg a megadottnál gyorsabb üzemeltetéskor." },
      { level: "halado", q: "Sorold fel a számláló típusú átalakító részeit!", a: "Komparátor, ÉS kapu, n bites számláló, D/A-átalakító, és a D/A kimenetének visszavezetése a komparátorra." },
      { level: "halado", q: "Mi állítja le a számlálót?", a: "A D/A feszültsége eléri a bemenetet, a komparátor kimenete 0 lesz, és az ÉS kapu nem engedi tovább az órajelet." },
      { level: "halado", q: "Mennyi a számláló típus konverziós ideje?", a: "Legfeljebb 2ⁿ − 1, átlagosan kb. 2ⁿ⁻¹ ütem. Függ az órajeltől, a bitszámtól és a mért feszültségtől." },
      { level: "halado", q: "Sorold fel a SAR-átalakító részeit!", a: "Jeltartó, komparátor, vezérlő logika, n bites regiszter, D/A-átalakító, visszavezetés a komparátorra." },
      { level: "halado", q: "Mi történik egy SAR-ütemben?", a: "A soron következő bit próbaképpen 1 lesz, a D/A előállítja a próbafeszültséget. Ha ez nagyobb a bemenetnél, a bit 0-ra áll vissza, különben 1 marad." },
      { level: "halado", q: "Mennyi a SAR konverziós ideje, és mitől függ?", a: "n ütem. Az órajeltől és a bitszámtól függ, a bemenő feszültség nagyságától nem." },
      { level: "halado", q: "Sorold fel a Flash-átalakító részeit!", a: "Ellenállásosztó stabil feszültségről, 2ⁿ − 1 komparátor, prioritáskódoló." },
      { level: "halado", q: "Mit csinál a prioritáskódoló?", a: "A komparátorok hőmérőkódjában megkeresi a legnagyobb sorszámú 1-est, és a sorszámát bináris számként adja ki." },
      { level: "halado", q: "Mi szabja meg a Flash konverziós idejét?", a: "A komparátorok és a kapuk késleltetése. Kb. 20 ns vagy kevesebb, órajel nélkül." },
      { level: "intenziv", q: "Mekkora feszültség egy LSB? Mennyi 5 V-nál 8 és 12 biten?", a: "A referenciafeszültség osztva 2ⁿ-nel. 8 bit: 19,5 mV, 12 bit: 1,22 mV." },
      { level: "intenziv", q: "Mekkora egy ideális kerekítő átalakító kvantálási hibája?", a: "Legfeljebb ±½ LSB." },
      { level: "intenziv", q: "8 bit, 10 MHz: mennyi idő kell a három átalakítónak?", a: "Számláló: legfeljebb 25,5 µs. SAR: 0,8 µs. Flash: kb. 20 ns vagy kevesebb, órajel nélkül." },
      { level: "intenziv", q: "12 bit, 10 MHz: mennyi idő kell a számláló típusnak és a SAR-nak?", a: "Számláló: legfeljebb 409,5 µs (4095 ütem). SAR: 1,2 µs (12 ütem)." },
      { level: "intenziv", q: "Mi korlátozza az órajel frekvenciáját?", a: "Egy ütem nem lehet rövidebb, mint a D/A beállási ideje, a komparátor és a logika késleltetése együtt." },
      { level: "intenziv", q: "Mi korlátozza a ténylegesen használható felbontást?", a: "A bitszámon túl a D/A (Flashnél az osztó és a komparátorok) pontossága, a referencia stabilitása és a zaj." },
      { level: "intenziv", q: "Miért kell a SAR-hoz jeltartó?", a: "Ha a jel mérés közben fél lépcsőnél többet változik, a már eldöntött felső bitek hibásak maradhatnak." },
      { level: "intenziv", q: "Mennyibe kerül egy további bit a három típusnál?", a: "Számláló: kétszeres idő. SAR: egy ütem. Flash: kb. kétszer annyi komparátor." },
      { level: "intenziv", q: "Miért térhet el eggyel a számláló és a SAR kódja?", a: "A számláló az első lépcsőnél áll meg, amely eléri a bemenetet. A SAR a legnagyobb lépcsőt tartja meg, amely nem nagyobb nála." },
      { level: "intenziv", q: "Mi a Flash előnye, hátránya és alkalmazása?", a: "A három közül a leggyorsabb. Drága, kis felbontású, nagy fogyasztású. Oszcilloszkóp, videojel, radar, nagy sebességű adatátvitel." },
      { level: "intenziv", q: "Hol használunk SAR-t, és hol számláló típust?", a: "SAR: mikrovezérlők, adatgyűjtők, ipari és akkumulátoros mérés. Számláló: ma főleg az elv szemléltetésére." }
    ],

    quiz: [
      { level: "alap", q: "Egy hőérzékelő feszültséget ad. Miért kell A/D-átalakító a mikrovezérlőhöz?", options: ["mert az érzékelő feszültsége túl gyorsan változik", "mert a program számokkal dolgozik, nem feszültséggel", "mert a feszültség túl kicsi ahhoz, hogy mérni lehessen", "mert a program feszültség helyett áramot vár az érzékelőtől"], answer: 1, explain: "A digitális gép számokat tud feldolgozni. Az A/D-átalakító a feszültségből számot készít." },
      { level: "alap", q: "Egy 3 bites átalakítót 4 bitesre cserélünk, a mérési tartomány ugyanaz. Mi változik?", options: ["feleakkora lesz egy lépcső", "eggyel több lépcső lesz", "kétszer annyi minta készül", "nagyobb lesz a mérhető feszültség"], answer: 0, explain: "8 helyett 16 lépcső osztozik ugyanazon a tartományon, ezért egy lépcső fele akkora. A minták számát nem a bitszám adja meg." },
      { level: "alap", q: "Egy számláló típusú átalakító lépcsői 1 V-osak. Először 2 V-ot, azután 6 V-ot mérünk vele. Mit tapasztalunk?", options: ["a 2 V mérése tart tovább, mert ott kevesebb a támpont", "a két mérés egyforma ideig tart, mert azonos a lépcső", "a két mérés egyforma ideig tart, mert azonos a bitszám", "a 6 V mérése tart tovább, mert több lépcsőn át vezet"], answer: 3, explain: "Nulláról egyesével lép felfelé: a 2 V-hoz 2, a 6 V-hoz 6 ütem kell." },
      { level: "alap", q: "Súlyaink 8, 4, 2 és 1 kg-osak, a test 6 kg. Fokozatos közelítéssel melyik súlyok maradnak fent?", options: ["a 8 és a 2 kg-os", "a 2 és az 1 kg-os", "a 4 és a 2 kg-os", "a 4 és az 1 kg-os"], answer: 2, explain: "A 8 nehezebb 6-nál, le kell venni. A 4 marad, a 4 + 2 = 6 is marad, a 7 viszont már sok. Az eredmény 0110." },
      { level: "alap", q: "Mi teszi gyorssá a Flash-átalakítót?", options: ["az összehasonlítások egyszerre történnek", "a keresés a legnagyobb lépcsőnél indul", "a próbák felezik a szóba jövő tartományt", "a számlálója nagyon gyorsan lép felfelé"], answer: 0, explain: "Minden ismert feszültséghez saját komparátor tartozik, ezért nincs egymás utáni próbálgatás. A felezés a fokozatos közelítésre jellemző." },
      { level: "halado", q: "Egy jel legnagyobb frekvenciája 3 kHz. Legalább hány mintát kell venni másodpercenként?", options: ["1500 mintát", "3000 mintát", "6000 mintát", "9000 mintát"], answer: 2, explain: "A Nyquist–Shannon-szabály szerint legalább a legnagyobb frekvencia kétszerese kell: 2 · 3000 = 6000." },
      { level: "halado", q: "Mi állítja le a számláló típusú átalakítót, ha a bemenet a mérési tartomány közepén van?", options: ["a számláló eléri a legnagyobb értékét", "az órajel n ütem után magától megszűnik", "a Start jel a mérés végén újra megérkezik", "a D/A feszültsége eléri a bemenő feszültséget"], answer: 3, explain: "Ekkor a komparátor kimenete 0 lesz, és az ÉS kapu nem engedi tovább az órajelet. n ütem után a SAR végez." },
      { level: "halado", q: "Legfeljebb hány ütem kell egy 10 bites számláló típusú átalakítónak?", options: ["10", "512", "1023", "2047"], answer: 2, explain: "2ⁿ − 1 = 1024 − 1 = 1023. Az átlag kb. 512, a 10 ütem a SAR-ra jellemző." },
      { level: "halado", q: "Egy 8 bites SAR a tartomány tetejéhez közeli feszültséget mér. Hány ütemre van szüksége?", options: ["8 ütemre, ahogy kis feszültségnél is", "kb. 128 ütemre, vagyis az összes felére", "közel 255 ütemre, a nagy feszültség miatt", "16 ütemre, bitenként egy próba és egy döntés"], answer: 0, explain: "A SAR bitenként egy ütemet használ, a feszültség nagyságától függetlenül. A próba és a döntés ugyanabba az ütembe esik." },
      { level: "halado", q: "Egy SAR-ütemben a próbafeszültség nagyobb a bemenetnél. Mit tesz a vezérlő logika?", options: ["meghagyja a bitet, és lezárja az átalakítást", "törli a bitet, és a kisebb helyiértékűvel folytatja", "eggyel csökkenti a regisztert, és újra összehasonlít", "törli a regisztert, és az MSB-vel elölről kezdi"], answer: 1, explain: "A túl nagy próba bitje 0 lesz, a korábban eldöntött bitek nem változnak, és jön a következő bit." },
      { level: "halado", q: "Hány komparátor kell egy 6 bites Flash-átalakítóhoz?", options: ["6", "32", "63", "64"], answer: 2, explain: "2ⁿ − 1 = 64 − 1 = 63. A 64 lépcső között 63 határ van, és minden határhoz egy komparátor tartozik." },
      { level: "halado", q: "Egy 3 bites Flash referenciái 1, 2 … 7 V, a bemenet 5,4 V. Mi jut a prioritáskódolóra, és mi a kimenet?", options: ["öt darab 1-es, a kimenet 101", "egy darab 1-es, a kimenet 101", "öt darab 1-es, a kimenet 110", "hat darab 1-es, a kimenet 110"], answer: 0, explain: "Az 1, 2, 3, 4 és 5 V-os referenciánál nagyobb a bemenet, ezért öt komparátor ad 1-et. Az 5 kettes számrendszerben 101." },
      { level: "halado", q: "Egy átalakító 0 V bemenetnél 00000011 kódot ad. Melyik hibára utal ez?", options: ["linearitási hibára", "offsethibára", "kódkiesésre", "túl ritka mintavételre"], answer: 1, explain: "Nulla bemenetnél nullát kellene adnia. A linearitási hiba a lépcsők egyenlőtlenségét, a kódkiesés egyes kódok hiányát jelenti." },
      { level: "intenziv", q: "Mekkora egy LSB, ha a referenciafeszültség 5 V, és a felbontás 10 bit?", options: ["kb. 0,5 mV", "kb. 19,5 mV", "kb. 50 mV", "kb. 4,9 mV"], answer: 3, explain: "Egy LSB = 5 V / 1024 ≈ 4,9 mV. A 19,5 mV a 8 bites átalakító lépcsője." },
      { level: "intenziv", q: "Egy 10 bites SAR 5 MHz-es órajellel jár. Mennyi a konverziós ideje?", options: ["0,5 µs", "2 µs", "50 µs", "204,6 µs"], answer: 1, explain: "Egy ütem 0,2 µs, tíz ütem 2 µs. A 204,6 µs az ugyanilyen számláló típus leghosszabb ideje (1023 ütem)." },
      { level: "intenziv", q: "4 bites SAR, 0–8 V-os tartomány, a bemenet 5,2 V. Mi a próbafeszültségek sorrendje?", options: ["8 V, 4 V, 6 V, 5 V", "4 V, 5 V, 6 V, 5,5 V", "0,5 V, 1 V, 2 V, 4 V", "4 V, 6 V, 5 V, 5,5 V"], answer: 3, explain: "A 4 V marad. A 4 + 2 = 6 V nagyobb a bemenetnél, törlés. A 4 + 1 = 5 V marad. Az 5 + 0,5 = 5,5 V nagyobb, törlés. Az eredmény 1010, vagyis 5 V." },
      { level: "intenziv", q: "Mi szab alsó határt egy SAR-ütem hosszának?", options: ["a D/A beállása, a komparátor és a logika késése", "a bemenő jel frekvenciája és a mért feszültség", "a referenciafeszültség nagysága és a bitszám", "a jeltartó áramkör feszültsége és a hőmérséklet"], answer: 0, explain: "Egy ütem alatt a D/A-nak be kell állnia, a komparátornak döntenie, a logikának pedig fel kell dolgoznia a választ." },
      { level: "intenziv", q: "4 bites SAR jeltartó nélkül, 0–8 V-os tartomány. A bemenet 4,6 V, de az MSB eldöntése után 2,5 V-ra esik. Mi lesz a kód?", options: ["1001", "0101", "0111", "1000"], answer: 3, explain: "Az MSB 1 marad, mert 4,6 V-nál dőlt el. A 6, az 5 és a 4,5 V-os próba már nagyobb a 2,5 V-os bemenetnél, ezért törlődik. A kód 1000, vagyis 4 V, és egyik bemenetnek sem felel meg." },
      { level: "intenziv", q: "Egy videojelből 10 ns-onként kell minta, 8 bites felbontással. Melyik átalakító illik hozzá, és miért?", options: ["a számláló, mert egyszerű a felépítése", "a Flash, mert nincsenek egymás utáni lépései", "a SAR, mert az ideje állandó", "a SAR, mert egy komparátorral is megoldja"], answer: 1, explain: "Ez másodpercenként 100 millió minta. A SAR jellemzően legfeljebb néhány milliót tud. A Flash gyors elemekkel néhány ns alatt végez, és 8 bit még belefér." },
      { level: "intenziv", q: "Mindhárom átalakítót 8-ról 9 bitre bővítjük, az órajel nem változik. Melyik állítás igaz?", options: ["a számláló leghosszabb ideje egy ütemmel nő", "a SAR két komparátorral dolgozik tovább", "a SAR egy ütemmel hosszabb ideig mér", "a Flash konverziós ideje kétszeresére nő"], answer: 2, explain: "A SAR 8 helyett 9 ütemet használ, továbbra is egy komparátorral. A számláló leghosszabb ideje kb. kétszeres lesz (511 ütem), a Flashnél pedig a komparátorok száma nő kb. kétszeresére." }
    ],

    sources: [
      "docs/forras/NKXBE1HBNF.md: A1, A2, B1–B6, hibatábla H5, H6",
      "docs/forras/NKXBE1HBNF.md: G10 (K69–K77) – jóváhagyott tankönyvi pótlás"
    ]
  };
  window.STUDY_TOPICS["05"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
})();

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
  // The parts are the symbols of FIG_CNT, FIG_FLASH and FIG_SAR; every signal is joined pin to pin.
  function drawings(D) {
    var L = D.L, T = D.T, B = "font-weight:700;", ST = "text-anchor:start;", EN = "text-anchor:end;";
    var LINE = [[0, 0, "nx", "x"], [0, 0, "ny", "y"]];
    // Terminal: name, place, outward direction, then { lead, in, wide, col }.
    function q(id, x, y, dx, dy, o) { return Object.assign({ id: id, x: x, y: y, dx: dx, dy: dy }, o); }
    var IN = { lead: 10, in: true }, OUT = { lead: 10 };
    function part(id, name, w, h, term, inner, o) {
      return Object.assign({ id: id, name: name, g: "part", w: w, h: h, rots: [0], solid: true, mag: LINE, term: term, draw: function (r) { return term.map(function (t) { return D.lead(t, t.col); }).join("") + inner(r); } }, o);
    }
    function box(x, y, w, h, lines, col) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" style="fill:var(--surface);stroke:' + (col || TX) + ';stroke-width:2"/>' +
        lines.map(function (l, i) { return T(x + w / 2, y + h / 2 + (lines.length === 1 ? 5 : -3) + i * 16, l, i ? "" : B); }).join("");
    }
    // Name of an incoming signal; it stays upright when the lead is turned downwards.
    function source(id, name, text, col) {
      return part(id, name, 40, 20, [q("o", 20, 0, 1, 0, { col: col })], function (r) { return r ? D.up(r, 4, 0, text, B + (col ? "fill:" + col : "")) : T(16, 5, text, B + EN + (col ? "fill:" + col : "")); }, { rots: [0, 90], icon: ["-34 -14 60 28", T(-4, 5, text, B + (col ? "fill:" + col : ""))] });
    }
    function sink(id, name, text, w) { return part(id, name, w, 20, [q("i", -w / 2, 0, -1, 0, IN)], function () { return T(-w / 2 + 14, 5, text, B + ST); }); }
    function gate(id, name, path, text, neg) {
      return part(id, name, 60, 60, [q("p", -30, -20, -1, 0, OUT), q("q", -30, 0, -1, 0, OUT), q("n", -30, 20, -1, 0, neg ? null : OUT), q("o", 30, 0, 1, 0)], function () {
        return '<path d="' + path + '" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>' + (neg ? '<circle cx="-25" cy="20" r="5" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>' : "") + T(5, 5, text, B);
      });
    }
    var CMP = '<polygon points="-20,-35 -20,35 30,0" style="fill:var(--surface);stroke:var(--text);stroke-width:2;stroke-linejoin:round"/>' + T(-12, -12, "+", B) + T(-12, 21, "−", B);
    var AND = "M-20 -30H0A30 30 0 0 1 0 30H-20Z", OR = "M-20 -30Q18 -30 30 0Q18 30 -20 30Q-8 0 -20 -30Z";
    var K = {
      va: source("va", "mérendő feszültség", VAs, C1),
      clk: source("clk", "órajel", "órajel"),
      start: source("start", "Start jel", "Start"),
      startS: source("start", "START jel", "START"),
      cmp: part("cmp", "komparátor", 60, 70, [q("p", -30, -20, -1, 0, IN), q("m", -30, 20, -1, 0, IN), q("o", 30, 0, 1, 0)], function () { return CMP; }, { icon: ["-32 -38 66 76", D.lead(q("p", -30, -20, -1, 0, IN)) + D.lead(q("m", -30, 20, -1, 0, IN)) + CMP] }),
      and: gate("and", "ÉS kapu, egyik bemenete negált", AND, "ÉS", true),
      and3: gate("and3", "ÉS kapu negálás nélkül", AND, "ÉS"),
      or: gate("or", "VAGY kapu, egyik bemenete negált", OR, "VAGY", true),
      cnt: part("cnt", "számláló", 140, 80, [q("t", 0, -40, 0, -1, { lead: 15, in: true }), q("r", -70, 0, -1, 0, IN), q("o", 0, 40, 0, 1, { lead: 15, wide: true, col: C3 })], function () {
        return box(-60, -25, 120, 50, ["számláló", "n bites"], C3) + T(9, -31, "léptetés", ST) + T(-66, 17, "nullázás", EN);
      }, { words: "számláló" }),
      da: part("da", "D/A-átalakító", 140, 80, [q("i", 0, -40, 0, -1, { lead: 15, in: true, wide: true }), q("o", -70, 0, -1, 0, { lead: 10, col: C2 })], function () {
        return box(-60, -25, 120, 50, ["D/A-átalakító", "referenciával"], C2) + T(-14, -31, "n bit", EN) + T(-66, -9, VXs, EN + B + "fill:" + C2);
      }, { words: "D/A-átalakító" }),
      sh: part("sh", "jeltartó", 80, 40, [q("i", -40, 0, -1, 0, { lead: 8, in: true }), q("o", 40, 0, 1, 0, { lead: 8, col: C1 })], function () { return box(-32, -20, 64, 40, ["jeltartó"], C1); }, { words: "jeltartó" }),
      log: part("log", "vezérlő logika", 100, 80, [q("a", -30, -40, 0, -1, { lead: 15, in: true }), q("b", 30, -40, 0, -1, { lead: 15, in: true }), q("c", -50, 0, -1, 0, IN), q("e", 50, 0, 1, 0, OUT), q("r", 0, 40, 0, 1, { lead: 15 })], function () { return box(-40, -25, 80, 50, ["vezérlő", "logika"]); }, { words: "vezérlő logika" }),
      reg: part("reg", "regiszter", 160, 80, [q("i", 0, -40, 0, -1, { lead: 23, in: true }), q("o", 0, 40, 0, 1, { lead: 23, wide: true, col: C3 })], function () {
        return '<rect x="-78" y="-17" width="156" height="34" rx="4" style="fill:var(--surface);stroke:' + C3 + ';stroke-width:2"/>' + [-39, 0, 39].map(function (x) { return L(x + ",-17 " + x + ",17", C3, 1.5); }).join("") +
          T(-58, 5, "MSB", B) + T(-19, 5, "…") + T(19, 5, "…") + T(58, 5, "LSB", B) + T(9, -24, "bitek állítása", ST) + T(-14, 32, "n bites regiszter", EN);
      }, { words: "regiszter" }),
      prio: part("prio", "prioritáskódoló", 120, 210, [q("i3", -60, -80, -1, 0, { lead: 20, in: true }), q("i2", -60, 0, -1, 0, { lead: 20, in: true }), q("i1", -60, 80, -1, 0, { lead: 20, in: true })], function () {
        return '<rect x="-40" y="-105" width="80" height="210" rx="8" style="fill:var(--surface);stroke:' + C3 + ';stroke-width:2"/>' + T(-28, -75, "I3") + T(-28, 5, "I2") + T(-28, 85, "I1") + T(0, -46, "prioritás-", B) + T(0, -30, "kódoló", B) +
          L("40,-10 58,-10") + L("52,-14 58,-10 52,-6") + L("40,50 58,50") + L("52,46 58,50 52,54") + T(26, -5, "b1", B) + T(20, 11, "MSB") + T(26, 55, "b0", B) + T(22, 71, "LSB");
      }, { words: "prioritás\u00adkódoló" }),
      out: sink("out", "kimenet", "kimenet", 80),
      eocn: sink("eocn", "átalakítás kész jel, 0: kész", EOCs + " (0: kész)", 120),
      eoc: sink("eoc", "átalakítás kész jel", "EOC", 40),
      ref: part("ref", "10 voltos referencia", 40, 40, [q("o", 0, 20, 0, 1, { lead: 14 })], function () { return T(0, 0, "+10 V", B); }),
      r: Object.assign({}, D.PARTS.resistor, { id: "r", r0: 90, mag: LINE }),
      gnd: Object.assign({}, D.PARTS.ground, { id: "gnd", mag: LINE })
    };
    function parts(ids, more) { return ids.split(" ").map(function (k) { return K[k]; }).concat(more); }
    var steps = [D.label("s0", "legfeljebb 2ⁿ − 1 ütem"), D.label("s1", "mindig n ütem"), D.label("s2", "nincs ütem, csak késleltetés")];
    var dep = [D.label("i0", "az idő függ a bemenettől"), D.label("i1", "az idő nem függ a bemenettől")];
    var GATE = "A Start negálva jut az ÉS kapura: amíg a Start 1, az órajel nem mehet át.";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function pin(p, id) { return p && p.term.filter(function (t) { return t.id === id; })[0]; }
    // links: [[from, to, reason], …] between terminals. Every link must exist, different signals must stay apart.
    // Several lists = equivalent pins; the list with the fewest mistakes counts.
    function joined(b, lists) {
      if (!b.wires.length && b.P.length > 1) { b.issue("wire", "Nincsenek vezetékek: nem látszik, melyik jel hová megy."); return; }
      var net = b.nets(), best = null;
      lists.forEach(function (links) {
        var out = [], src = [], seen = {};
        links.forEach(function (k) {
          if (!k[0] || !k[1]) return;
          if (net(k[0]) !== net(k[1])) { out.push([k[2], k[0], k[1]]); seen[k[0].key] = 1; }
          if (src.indexOf(k[0]) < 0) src.push(k[0]);
        });
        src.forEach(function (a, i) { src.slice(i + 1).forEach(function (z) { if (net(a) === net(z) && !seen[a.key] && !seen[z.key]) out.push(["Két különböző jel van összekötve: " + b.P.filter(function (p) { return p.id === a.piece; })[0].def.name + ", " + b.P.filter(function (p) { return p.id === z.piece; })[0].def.name + ".", a, z]); }); });
        if (!best || out.length < best.length) best = out;
      });
      best.forEach(function (o) { b.issue("wire", o[0], o[1].piece, o[2].piece); });
    }
    // The measured voltage belongs to +, the D/A output to −. Swapped inputs are one mistake.
    function inputs(b, sig, da, c) {
      var net = b.nets(), S = pin(sig, "o"), F = pin(da, "o"), p = pin(c, "p"), m = pin(c, "m");
      if (S && F && c && net(S) === net(m) && net(F) === net(p) && net(S) !== net(F)) { b.issue("wire", "Fordítva van a két bemenet: a mért jel megy a + bemenetre, a D/A feszültsége a − bemenetre.", c); return []; }
      return [[S, p, sig && sig.t === "sh" ? "A jeltartó kimenete megy a komparátor + bemenetére." : "A mért jel a komparátor + bemenetére megy."], [F, m, "A D/A feszültsége visszamegy a komparátor − bemenetére: ez a kör lényege."]];
    }
    var W = function (list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }); };
    function P(list) { return list.map(function (a) { return { id: a[0], t: a[3] || a[0], x: a[1], y: a[2], r: a[4] || 0 }; }); }

    var counter = {
      id: "szamlalo", title: "Számlálós A/D átalakító",
      notes: [["Meddig tart egy átalakítás?", "s0 s1 s2"], ["Függ az idő a bemenettől?", "i0 i1"]], w: 350, h: 400, wires: true,
      task: "Rajzold fel a számlálóelvű A/D átalakító blokkvázlatát! Minden jelet a megfelelő bemenetre köss! A kész jelzést és a kimenetet is rajzold be!",
      parts: parts("va cmp and and3 or clk start cnt da out eocn sh log reg prio", steps.concat(dep)),
      check: function (b) {
        b.foreign({ sh: "Jeltartó a fokozatos közelítésű (SAR) átalakítóhoz kell.", log: "Vezérlő logika a SAR-ban van; itt elég egy ÉS kapu.", reg: "A regiszter a SAR része; itt számláló tárolja az eredményt.", prio: "A prioritáskódoló a Flash része." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), c = one(b, "cmp", "Hiányzik, ami eldönti, elértük-e már a mért értéket."), g = b.choice("and", { and3: GATE, or: "VAGY kapuval az órajel nem állna le. ÉS kapu kell, amelyet a komparátor 0-ja lezár." }, "Hiányzik, ami átengedi vagy leállítja az órajelet."), clk = one(b, "clk", "Hiányzik, ami az ütemet adja."), st = one(b, "start", "Hiányzik, ami a mérést elindítja."), n = one(b, "cnt", "Hiányzik, ami a számot egyesével növeli."), da = one(b, "da", "Hiányzik, ami a számból újra feszültséget csinál."), k = one(b, "out", "Hiányzik a kimenet."), e = one(b, "eocn", "Hiányzik a jelzés, hogy az átalakítás kész.");
        g = g || b.all("and3")[0] || b.all("or")[0]; // a wrong gate is one mistake, its wiring is still read
        var rest = inputs(b, va, da, c).concat([[pin(c, "o"), pin(e, "i"), "A kész jelzés a komparátor kimenete: 0, ha elértük a mért értéket."], [pin(st, "o"), pin(n, "r"), "A Start nullázza a számlálót."], [pin(g, "o"), pin(n, "t"), "Az ÉS kapu kimenete lépteti a számlálót."], [pin(n, "o"), pin(da, "i"), "A számláló értékét a D/A alakítja feszültséggé."], [pin(n, "o"), pin(k, "i"), "A kész szám a számlálóból olvasható ki."]]);
        var plain = !b.all("and").length, legs = plain ? [["p", "q", "n"], ["q", "p", "n"], ["p", "n", "q"], ["n", "p", "q"], ["q", "n", "p"], ["n", "q", "p"]] : [["p", "q", "n"], ["q", "p", "n"]];
        joined(b, legs.map(function (l) { return rest.concat([[pin(c, "o"), pin(g, l[0]), "A komparátor kimenete engedi vagy tiltja az órajelet az ÉS kapun."], [pin(clk, "o"), pin(g, l[1]), "Az órajel az ÉS kapu bemenetére megy, így lehet leállítani."], [pin(st, "o"), pin(g, l[2]), GATE]]); }));
        b.choice("s0", { s1: "Mindig n ütem a SAR-nál van. Itt egyesével számolunk.", s2: "Ütem nélkül a Flash működik." }, "Hiányzik, hány ütem kell.");
        b.choice("i0", { i1: "Nagyobb feszültségig tovább kell számolni, tehát függ tőle." }, "Hiányzik, függ-e az idő a mért feszültségtől.");
      },
      solution: { p: P([["va", 20, 40], ["cmp", 90, 60], ["eocn", 260, 20], ["clk", 150, 80], ["and", 220, 80], ["start", 150, 120], ["cnt", 260, 170], ["da", 260, 290], ["out", 310, 230], ["l3", 170, 330, "s0"], ["l4", 170, 360, "i0"]]),
        w: W([["va.o", "cmp.p"], ["cmp.o", "and.p"], ["cmp.o", "eocn.i"], ["clk.o", "and.q"], ["start.o", "and.n"], ["start.o", "cnt.r"], ["and.o", "cnt.t"], ["cnt.o", "da.i"], ["cnt.o", "out.i"], ["da.o", "cmp.m"]]) },
      say: ["A Start nulláz, az órajel egyesével lépteti a számlálót, a D/A feszültsége lépcsőzetesen nő.", "Amikor eléri a mért jelet, a komparátor 0-t ad, az ÉS kapu leállítja az órajelet, a szám kész.", "Legfeljebb 2ⁿ − 1 ütem, átlagosan ennek a fele: 8 bit, 10 MHz mellett legfeljebb 25,5 µs.", "Egyszerű, de lassú; minden további bit megduplázza az időt."]
    };

    var flash = {
      id: "flash", title: "Flash A/D átalakító",
      notes: [["Hány komparátor kell?", "c0 c1 c2"], ["Meddig tart egy átalakítás?", "s2 s0 s1"]], w: 340, h: 420, wires: true,
      task: "Rajzold fel egy 2 bites Flash A/D átalakító kapcsolását! A felépítése ugyanaz, mint a 3 bitesé, csak kevesebb fokozat van benne. Minden jelet a megfelelő bemenetre köss!",
      parts: parts("va ref r gnd cmp prio and clk start cnt da sh log reg", [D.label("c0", "n bithez 2ⁿ − 1 komparátor"), D.label("c1", "n bithez 2ⁿ komparátor"), D.label("c2", "n bithez n komparátor")].concat(steps)),
      check: function (b) {
        b.foreign({ and: "ÉS kapu a számlálóelvű átalakítóban van.", clk: "A Flash nem ütemenként dolgozik, órajel nem kell.", start: "Indítójel nem kell: a kimenet folyamatosan követi a bemenetet.", cnt: "A Flash nem számol, egyszerre hasonlít össze.", da: "A Flashben nincs visszavezetés, D/A nem kell.", sh: "Jeltartó a SAR-hoz kell; itt az összehasonlítás egy lépés.", log: "Vezérlő logika a SAR-ban van.", reg: "Regiszter a SAR-ban van." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), u = one(b, "ref", "Hiányzik a stabil feszültség, amelyből a határok lesznek."), gnd = one(b, "gnd", "Hiányzik az osztó alsó vége, a 0 V."), pr = one(b, "prio", "Hiányzik, ami a sok kimenetből bináris számot csinál.");
        function count(t, n, none, few, many) { var a = b.all(t); if (a.length < n) b.issue("missing", a.length ? few : none); a.slice(n).forEach(function (p) { b.issue("extra", many, p); }); return a.slice(0, n); }
        var c = count("cmp", 3, "Hiányzik, ami az összehasonlítást végzi.", "Kevés az összehasonlító: 2 bithez négy szint, vagyis három határ tartozik.", "Túl sok az összehasonlító: négy szint közt csak három határ van.");
        var r = count("r", 4, "Hiányzik, ami a határfeszültségeket előállítja.", "Kevés az ellenállás: három leágazáshoz négy kell.", "Négy ellenállás elég: köztük három leágazás van.");
        b.choice("c0", { c1: "2ⁿ szint közt eggyel kevesebb határ van.", c2: "n komparátor csak n határt jelentene." }, "Hiányzik, hány komparátor kell n bithez.");
        b.choice("s2", { s0: "Ennyi ütem a számlálóelvűnél kell.", s1: "n ütem a SAR-nál kell." }, "Hiányzik, mitől függ az idő.");
        if (!b.wires.length && b.P.length > 1) { b.issue("wire", "Nincsenek vezetékek: nem látszik, melyik jel hová megy."); return; }
        // The ladder is followed from the supply to the ground; its joints are the references, the highest first.
        var net = b.nets(), taps = [], V = va && net(pin(va, "o"));
        if (u && gnd && r.length === 4) {
          var at = net(pin(u, "o")), G = net(pin(gnd, "a")), left = r.slice(), bad = left.filter(function (x) { return net(x.term[0]) === net(x.term[1]); })[0], next = !bad;
          if (bad) b.issue("wire", "Ez az ellenállás rövidre van zárva: mindkét vége ugyanarra a jelre csatlakozik.", bad);
          while (next && left.length) {
            next = left.filter(function (x) { return net(x.term[0]) === at || net(x.term[1]) === at; });
            if (next.length !== 1) next = null;
            else { next = next[0]; at = net(next.term[0]) === at ? net(next.term[1]) : net(next.term[0]); left.splice(left.indexOf(next), 1); if (left.length) taps.push(at); }
          }
          if (!bad && (left.length || at !== G)) { b.issue("wire", "A négy ellenállás egy lánc a +10 V és a föld között.", u, gnd); taps = []; }
          if (taps.length && V && (taps.indexOf(V) >= 0 || V === G || V === net(pin(u, "o")))) { b.issue("wire", "A mért jel nem csatlakozik az osztóra, csak a komparátorok + bemenetére.", va); return; }
        }
        var used = {}, legs = ["i3", "i2", "i1"].map(function (k) { return pr && net(pin(pr, k)); }), order = [], twice = false;
        c.forEach(function (x) {
          var p = net(pin(x, "p")), m = net(pin(x, "m")), o = net(pin(x, "o")), k = taps.indexOf(m), l = legs.indexOf(o);
          if (V && m === V && p !== V) { b.issue("wire", "Fordítva van a két bemenet: a mért jel megy a + bemenetre, az osztó feszültsége a − bemenetre.", x); k = taps.indexOf(p); }
          else {
            if (V && p !== V) b.issue("wire", "A mért jel egyszerre jut minden komparátor + bemenetére.", va, x);
            if (taps.length && k < 0) b.issue("wire", "Minden komparátor − bemenete az osztó egyik leágazására megy.", x);
          }
          if (k >= 0) { if (used["t" + k]) b.issue("wire", "Két komparátor ugyanazt a határt kapja. Mindegyiknek saját leágazás kell.", used["t" + k], x); used["t" + k] = x; }
          if (o === V || taps.indexOf(o) >= 0) { b.issue("wire", "A komparátor kimenete csak a prioritáskódolóba megy.", x); return; }
          if (!pr) return;
          if (l < 0) b.issue("wire", "Minden komparátor kimenete a prioritáskódoló egyik bemenetére megy.", x, pr);
          else if (used["l" + l] && (twice = true)) b.issue("wire", "Két komparátor kimenete össze van kötve. Mindegyiknek saját bemenet kell a kódolón.", used["l" + l], x);
          else if (k >= 0 && k !== l) order.push(x);
          if (l >= 0) used["l" + l] = x;
        });
        if (order.length && !twice && c.length === 3) b.issue.apply(null, ["wire", "Rossz a sorrend: a legnagyobb határ komparátora megy az I3-ra, a legkisebbé az I1-re."].concat(order));
      },
      solution: { p: P([["ref", 40, 20], ["r1", 40, 80, "r", 90], ["r2", 40, 160, "r", 90], ["r3", 40, 240, "r", 90], ["r4", 40, 320, "r", 90], ["gnd", 40, 380], ["va", 90, 20, "va", 90], ["c1", 160, 100, "cmp"], ["c2", 160, 180, "cmp"], ["c3", 160, 260, "cmp"], ["prio", 270, 180], ["l2", 170, 320, "c0"], ["l3", 170, 350, "s2"]]),
        w: W([["ref.o", "r1.a"], ["r1.b", "r2.a"], ["r2.b", "r3.a"], ["r3.b", "r4.a"], ["r4.b", "gnd.a"], ["r1.b", "c1.m"], ["r2.b", "c2.m"], ["r3.b", "c3.m"], ["va.o", "c1.p"], ["va.o", "c2.p"], ["va.o", "c3.p"], ["c1.o", "prio.i3"], ["c2.o", "prio.i2"], ["c3.o", "prio.i1"]]) },
      say: ["Az ellenállásosztó adja a határokat, a mért jel egyszerre jut minden komparátorra.", "Alulról sorban 1-esek állnak: ez a hőmérőkód, ebből csinál bináris számot a prioritáskódoló.", "A leggyorsabb (kb. 20 ns vagy kevesebb), mert nincs ütem, csak késleltetés.", "2ⁿ − 1 komparátor kell: 8 bithez 255, ezért drága, és jellemzően legfeljebb 8 bites."]
    };

    var sar = {
      id: "sar", title: "SAR A/D átalakító",
      notes: [["Meddig tart egy átalakítás?", "s1 s0 s2"], ["Függ az idő a bemenettől?", "i1 i0"]], w: 360, h: 400, wires: true,
      task: "Rajzold fel a fokozatos közelítés elvén működő A/D átalakító blokkvázlatát! Minden jelet a megfelelő bemenetre köss! A kész jelzést és a kimenetet is rajzold be!",
      parts: parts("va sh cmp log clk startS reg da out eoc and cnt prio", steps.concat(dep)),
      check: function (b) {
        b.foreign({ and: "ÉS kapu a számlálóelvű átalakítóban van.", cnt: "A SAR nem egyesével számol, hanem bitenként próbál.", prio: "A prioritáskódoló a Flash része." });
        var va = one(b, "va", "Hiányzik, amit mérünk."), sh = one(b, "sh", "Hiányzik, ami a mérés idejére rögzíti a bemenetet."), c = one(b, "cmp", "Hiányzik, ami a próbafeszültséget összeveti a bemenettel."), lo = one(b, "log", "Hiányzik, ami eldönti, hogy a bit marad-e."), clk = one(b, "clk", "Hiányzik, ami az ütemet adja."), st = one(b, "start", "Hiányzik, ami a mérést elindítja."), rg = one(b, "reg", "Hiányzik, amiben az eredmény bitenként felépül."), da = one(b, "da", "Hiányzik, ami a próbakódból feszültséget csinál."), k = one(b, "out", "Hiányzik a kimenet."), e = one(b, "eoc", "Hiányzik a jelzés, hogy az átalakítás kész.");
        var rest = [[pin(va, "o"), pin(sh, "i"), "A mért jel előbb a jeltartóba megy."]].concat(inputs(b, sh, da, c), [[pin(rg, "o"), pin(da, "i"), "A regiszter próbakódja a D/A-ba megy."], [pin(rg, "o"), pin(k, "i"), "A kész szám a regiszterben van."]]);
        var sets = [];
        [["a", "b", "c"], ["a", "c", "b"], ["b", "a", "c"], ["b", "c", "a"], ["c", "a", "b"], ["c", "b", "a"]].forEach(function (l) {
          [["r", "e"], ["e", "r"]].forEach(function (o) {
            sets.push(rest.concat([[pin(st, "o"), pin(lo, l[0]), "A Start a vezérlő logikát indítja."], [pin(clk, "o"), pin(lo, l[1]), "Az órajel a vezérlő logikát lépteti."], [pin(c, "o"), pin(lo, l[2]), "A komparátor válasza alapján dönt a vezérlő logika."], [pin(lo, o[0]), pin(rg, "i"), "A vezérlő logika állítja a regiszter bitjeit."], [pin(lo, o[1]), pin(e, "i"), "A vezérlő logika jelzi, hogy minden bit megvan (EOC)."]]));
          });
        });
        joined(b, sets);
        b.choice("s1", { s0: "Ennyi ütem a számlálóelvűnél kell. A SAR bitenként egy ütem.", s2: "Ütem nélkül a Flash működik." }, "Hiányzik, hány ütem kell.");
        b.choice("i1", { i0: "Minden bithez pontosan egy ütem tartozik, bármekkora a feszültség." }, "Hiányzik, függ-e az idő a mért feszültségtől.");
      },
      solution: { p: P([["va", 20, 70], ["sh", 90, 70], ["cmp", 170, 90], ["log", 260, 90], ["start", 230, 20, "start", 90], ["clk", 290, 20, "clk", 90], ["eoc", 340, 90], ["reg", 260, 180], ["out", 320, 240], ["da", 260, 300], ["l3", 170, 320, "s1"], ["l4", 170, 350, "i1"]]),
        w: W([["va.o", "sh.i"], ["sh.o", "cmp.p"], ["da.o", "cmp.m"], ["cmp.o", "log.c"], ["start.o", "log.a"], ["clk.o", "log.b"], ["log.e", "eoc.i"], ["log.r", "reg.i"], ["reg.o", "da.i"], ["reg.o", "out.i"]]) },
      say: ["Az MSB-től az LSB-ig minden bitet próbaképpen 1-re állít.", "Ha a D/A feszültsége nagyobb a bemenetnél, a bit visszaáll 0-ra, különben marad.", "Mindig n ütem: 8 bit, 10 MHz mellett 0,8 µs. Egy további bit csak egy ütem.", "A jeltartó azért kell, mert egy már eldöntött bitre nem tér vissza."]
    };
    return [counter, flash, sar];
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
    function box(x, y, w, h, txt, col, on) { return K.R(x, y, w, h, col, on ? col : "var(--bg)", 6) + T(x + w / 2, y + h / 2 + 5, txt, (on ? "font-weight:700;fill:var(--bg);" : K.B)); }
    var W4 = [8, 4, 2, 1], KEEP = [1, 0, 1, 1];
    return {
      count: { h: 250, secs: 11, still: 0.5, label: "Számlálóelvű átalakítás: a lépcső egyesével emelkedik, amíg el nem éri a bemenetet.",
        steps: [[0, "Start: a számláló nulláról indul."], [0.12, "Minden órajelre egy lépcső. A bíró, vagyis a komparátor mindig ugyanazt mondja: „Még nem.”"], [0.7, "„Elérte!” A számláló megáll, és ami rajta van, az az eredmény."]],
        draw: function (u) {
          var c = u < 0.12 ? 0 : Math.min(11, 1 + Math.floor((u - 0.12) / 0.58 * 11)), Y = function (v) { return 150 - v * 10; }, X = function (k) { return 52 + k * 20; }, P = [[52, Y(0)]], k, o = "", done = c >= 11 && u > 0.67;
          for (k = 0; k <= 11; k++) o += L([[44, Y(k)], [48, Y(k)]], K.OFF, 1);
          for (k = 1; k <= c; k++) P.push([X(k), Y(k - 1)], [X(k), Y(k)]);
          P.push([X(c) + (done ? 32 : 14), Y(c)]);
          o += L([[48, 150], [326, 150]], K.OFF, 1.5) + L([[48, 22], [48, 150]], K.OFF, 1.5) + T(40, 27, "V", K.MUT, "end") + L([[48, Y(10.6)], [326, Y(10.6)]], K.HI, 2.5) + T(58, Y(10.6) - 8, "a bemenet", K.fc(K.HI), "start") + L(P, K.ELE, 3) + K.DOT(P[P.length - 1][0], Y(c), K.ELE, 5) + T(326, 168, "idő", K.MUT, "end");
          o += K.R(20, 184, 130, 54, K.ELE, "var(--surface)", 8) + T(85, 202, "számláló", K.MUT) + T(85, 228, ("000" + c.toString(2)).slice(-4) + " = " + c, K.B + "font-size:18px;");
          return o + K.R(180, 184, 146, 54, done ? K.HI : K.OFF, "var(--surface)", 8) + T(253, 202, "komparátor", K.MUT) + T(253, 227, done ? "Elérte!" : "Még nem.", K.fc(done ? K.HI : K.ON) + "font-size:17px;");
        } },
      weigh: { h: 268, secs: 14, still: 0.9, label: "Fokozatos közelítés mérleggel: a 8, 4, 2 és 1 kilogrammos súlyokkal megmérjük a 11 kilogrammos testet.",
        steps: [[0, "Felteszem a 8-ast. Könnyebb a testnél, fent marad: az első bit 1."], [0.22, "Rá a 4-est: 12, ez már túl nehéz. Leveszem: a második bit 0."], [0.44, "Jön a 2-es: 10. Fent marad, a bit 1."], [0.62, "Végül az 1-es: pont 11. Egyensúly, a bit 1."], [0.82, "Kész: 1011, vagyis 8 + 2 + 1 = 11. Négy súly, négy próba."]],
        draw: function (u) {
          var S = [0, 0.22, 0.44, 0.62, 0.82], i, cur = 0, on = [], sum = 0, o = ""; for (i = 0; i < 4; i++) if (u >= S[i]) cur = i;
          for (i = 0; i <= cur; i++) { var q = (u - S[i]) / (S[i + 1] - S[i]), there = KEEP[i] ? q > 0.12 : q > 0.12 && q < 0.72; if (there) { on.push(i); sum += W4[i]; } }
          function tilt(t) { var s = 0, k; for (k = 0; k < 4; k++) { if (t < S[k]) break; var q = (t - S[k]) / (S[k + 1] - S[k]); s += W4[k] * (KEEP[k] ? K.ramp(q, 0.12, 0.4) : K.ramp(q, 0.12, 0.4) - K.ramp(q, 0.72, 0.95)); } return K.clamp((s - 11) * 0.03, -0.2, 0.13); }
          var a = tilt(u), cx = 170, cy = 40, R = 98, lx = cx - R * Math.cos(a), ly = cy - R * Math.sin(a), rx = cx + R * Math.cos(a), ry = cy + R * Math.sin(a);
          o += L([[cx, cy], [cx, 168]], K.ON, 5) + L([[cx - 36, 168], [cx + 36, 168]], K.ON, 5) + L([[lx, ly], [rx, ry]], K.ON, 5) + K.C(cx, cy, 6, K.ON, "var(--bg)");
          function pan(x, y) { return L([[x - 44, y + 74], [x, y], [x + 44, y + 74]], K.OFF, 1.5) + L([[x - 50, y + 74], [x + 50, y + 74]], K.ON, 4); }
          o += pan(lx, ly) + pan(rx, ry) + K.R(lx - 24, ly + 36, 48, 36, K.LO, "var(--surface)", 6) + T(lx, ly + 60, "11 kg", K.fc(K.LO));
          var x = rx - 40; on.forEach(function (k) { var w = [30, 24, 19, 15][k], h = [34, 28, 23, 19][k], bad = !KEEP[k]; o += K.R(x, ry + 72 - h, w, h, bad ? K.BAD : K.ELE, bad ? K.BAD : K.ELE, 3, 1) + T(x + w / 2, ry + 72 - h / 2 + 5, W4[k], "font-weight:700;fill:var(--bg);"); x += w + 2; });
          for (i = 0; i < 4; i++) { var known = u >= S[i] + (S[i + 1] - S[i]) * 0.72, X = 62 + i * 58; o += T(X + 20, 200, W4[i] + " kg", i === cur && u < 0.82 ? K.B : K.MUT) + box(X, 208, 40, 34, known ? KEEP[i] : "?", known ? (KEEP[i] ? K.HI : K.OFF) : i === cur ? K.ON : K.OFF, known && KEEP[i]); }
          return o + T(170, 262, sum ? "a serpenyőben: " + sum + " kg" + (sum > 11 ? " – sok" : sum < 11 ? " – kevés" : " – pontos") : "", K.fc(sum > 11 ? K.BAD : sum === 11 ? K.HI : K.ON));
        } },
      flash: { h: 262, secs: 11, still: 0.36, label: "Flash átalakító: hét komparátor egyszerre figyeli a feszültséget, a kódoló a legnagyobb jelzőből számot készít.",
        steps: [[0, "Alacsony a feszültség. Kevés komparátor mond igent."], [0.18, "Nő a feszültség: alulról sorban kigyulladnak, mint a hőmérőben a higanyszál. A szám azonnal követi."], [0.6, "Süllyed, és rögtön kialszanak. Nincs számolás, nincs várakozás, nincs órajel."]],
        draw: function (u, s) {
          var v = 4 - 3.3 * Math.cos((u - 0.06) * 2 * Math.PI), k, o = "", Y = function (q) { return 232 - q * 27; }, c = 0;
          o += K.R(26, Y(7.6), 34, 7.6 * 27, K.ON, "var(--bg)", 6) + K.R(29, Y(v), 28, v * 27 - 3, K.HI, K.HI, 3, 0) + T(43, 18, "bemenet", K.B) + T(43, 252, n(Math.floor(v * 10) / 10, 1) + " V", K.fc(K.HI));
          for (k = 1; k <= 7; k++) { var on = v > k; if (on) c = k; o += L([[60, Y(k)], [116, Y(k)]], on ? K.HI : K.OFF, on ? 2.5 : 1.5, on ? "" : "stroke-dasharray:4 4;") + T(88, Y(k) - 5, k + " V", K.MUT + "font-size:12px;") + box(118, Y(k) - 11, 34, 22, on ? "1" : "0", on ? K.HI : K.OFF, on) + L([[152, Y(k)], [200, Y(k)]], on ? K.HI : K.OFF, on ? 2.5 : 1.5); }
          return o + T(135, 18, "komparátorok", K.B) + K.R(200, Y(7) - 12, 56, 6 * 27 + 24, K.ON, "var(--surface)", 8) + T(228, 122, "kódoló", K.B) + L([[256, 124], [272, 124]], K.ON, 2.5) + K.HEAD(280, 124, "r", K.ON) + T(310, 118, ("00" + c.toString(2)).slice(-3), K.fc(K.ELE) + "font-size:22px;") + T(310, 142, "= " + c, K.B);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["05"] = {
    id: "05",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-miert", level: "alap", src: "A1; B1",
        title: "„Gondoltam egy számra”: miért kell A/D-átalakító?",
        html:
          STORY(`<p>Játsszunk! Gondoltam egy számra 0 és 15 között, te pedig kitalálod. Én csak annyit árulok el, hogy a tipped <strong>elérte-e már</strong>.</p><p>Pontosan ezt játssza az A/D-átalakító a feszültséggel. És ahány stratégia van a játékra, <strong>annyiféle átalakító</strong> van. Az egész tétel erről szól.</p>`) +
          `<h3>Két világ, egy tolmács</h3><p>A hőmérő-érzékelő feszültséget ad: melegben nagyobbat, hidegben kisebbet, és bármilyen közbülső érték is lehet. Ez a jel <strong>analóg</strong>. A számítógép viszont csak számokat ért, nullákból és egyesekből összerakva. Egy ilyen 0 vagy 1 a <strong>bit</strong>. A kettő közé tolmács kell: az <strong>analóg–digitális átalakító</strong>, röviden A/D-átalakító (ADC). Feszültséget kap, és számot ad.</p>` +
          FIG_CHAIN +
          "<h3>Két dolog vész el közben</h3>" +
          "<ul><li><strong>Mintavétel:</strong> az átalakító nem folyamatosan néz, hanem időnként rápillant a jelre. Egy rápillantás egy <strong>minta</strong>. Ami két minta között történik, azt nem látja.</li>" +
          "<li><strong>Lépcsők:</strong> csak véges sok számot tud kiadni, ezért a feszültséget lépcsőkre kerekíti. Minél több bitje van, annál több és annál kisebb a lépcső. Ez a <strong>felbontás</strong>.</li></ul>" +
          "<p>Három bittel 8 számot lehet leírni (000-tól 111-ig), négy bittel 16-ot. Minden új bit megduplázza a lépcsők számát.</p>" +
          TRY(`Állítsd át mindkettőt az ábrán! Mikor hasonlít a lépcsős vonal a hullámra?`) +
          THINK(`3 bites átalakítóból 4 biteset veszel. Hányszor finomabb lesz a mérés?`, `<strong>Kétszer.</strong> 8 lépcső helyett 16 lesz ugyanarra a tartományra. Minden új bit megduplázza a lépcsők számát.`) +
          SAY(`Az A/D-átalakító analóg feszültségből digitális számot készít. Időben mintát vesz, értékben pedig lépcsőkre kerekít. A lépcsők számát a felbontás adja: n bit kettő az n-ediken lépcsőt jelent.`),
        widget: sampleWidget,
        keyPoints: [
          "Az A/D-átalakító analóg feszültségből számot (digitális értéket) készít.",
          "Mintavétel: a jelet csak bizonyos időpontokban nézi meg.",
          "Felbontás: a bitek száma; n bit 2ⁿ lépcsőt jelent."
        ]
      },
      {
        id: "alap-epitokockak", level: "alap", src: "A2 (D/A); B1; B2",
        title: "Két alkatrész a játékhoz: egy bíró és egy mesemondó",
        html:
          STORY(`A játékhoz két szereplő kell. Valaki, aki a tippedet <strong>feszültséggé</strong> változtatja, és valaki, aki megmondja, hogy <strong>elérte-e</strong> a keresettet. Ennyi. Két alkatrész, és már lehet is mérni.`) +
          `<h3>Komparátor: melyik a nagyobb?</h3><p>A <strong>komparátor</strong> a bíró. Két feszültséget kap, egyet a + jelű, egyet a − jelű bemenetére. Egyetlen kérdésre felel: nagyobb-e a + bemenet? Ha igen, a kimenete 1, ha nem, 0. Soha nem mondja, hogy mennyivel.</p>` +
          FIG_COMP +
          `<h3>D/A-átalakító: számból feszültség</h3><p>A <strong>digitális–analóg átalakító</strong> (D/A) az ellenkező irányba fordít: beírsz egy számot, és a számnak megfelelő feszültséget ad. Eggyel nagyobb számra egy lépcsővel nagyobbat.</p>` +
          FIG_DAC +
          "<p>A kettő együtt már mérni tud. A tippet beírjuk a D/A-ba, a komparátor pedig megmondja, hogy a tipp elérte-e már a mérendő feszültséget.</p>" +
          THINK(`Csak egy komparátorod van, D/A nincs. Mit tudsz meg a feszültségről?`, `Csak annyit, hogy egy adott határnál <strong>nagyobb-e</strong>. Ez egyetlen bit. Több bithez vagy a határt kell változtatni (D/A), vagy sok komparátor kell.`) +
          SAY(`A komparátor két feszültséget hasonlít össze, és 1-et ad, ha a plusz bemenete nagyobb. A D/A-átalakító számból állít elő feszültséget. A tippet a D/A-ba írjuk, a komparátor ellenőrzi: így lehet feszültséget mérni.`),
        keyPoints: [
          "Komparátor: 1-et ad, ha a + bemenete nagyobb, különben 0-t.",
          "D/A-átalakító: számból feszültséget állít elő.",
          "Tipp a D/A-ba, ellenőrzés a komparátorral: így lehet feszültséget mérni."
        ]
      },
      {
        id: "alap-szamlalo", level: "alap", src: "B2",
        title: "Első stratégia: „Egy? Kettő? Három?”",
        html:
          STORY(`Gondoltam a 11-re. A legegyszerűbb stratégia: „Egy?” Nem. „Kettő?” Nem. „Három?” … Biztosan eltalálod, csak <strong>unalmas és lassú</strong>. Az első átalakító pont így játszik.`) +
          `<h3>A legtürelmesebb játékos</h3><p>Olyan, mintha egy polc magasságát lépcsőzve mérnéd meg. Fellépsz az első fokra: elérted? Nem, jön a következő. Amikor eléred a polcot, megállsz, és a fokok száma az eredmény.</p>` +
          LOOP("count", `Fent a feszültségek, lent a számláló. A zöld vonal a mérendő feszültség, a kék lépcső a D/A kimenete.`) +
          "<p>A <strong>számlálóelvű</strong> (számláló típusú) átalakító így dolgozik. A <strong>számláló</strong> olyan áramkör, amely minden jelre eggyel nagyobb számot mutat. A számot a D/A feszültséggé alakítja, a komparátor pedig szól, amikor a lépcső elérte a bemenetet.</p>" +
          "<p>Az ütemet az <strong>órajel</strong> adja. Ez egy egyenletesen ismétlődő jel, mint a metronóm kattogása. Egy kattanás egy <strong>ütem</strong>.</p>" +
          TRY(`Játszd le kis és nagy bemenő feszültséggel is! Melyik tart tovább?`) +
          THINK(`Miért tart tovább a 6 V megmérése, mint a 2 V-é?`, `Mert mindig a <strong>nulláról indul</strong>, és a 6 V-ig háromszor annyi lépcső vezet.`) +
          SAY(`A számlálóelvű átalakító nulláról indul, és órajelenként egy lépcsővel feljebb lép. A számot a D/A feszültséggé alakítja, a komparátor jelez, amikor eléri a bemenetet. A számláló állása az eredmény. A nagyobb feszültséget tovább méri.`),
        widget: counterWidget({ bits: [3], simple: true }),
        keyPoints: [
          "Nulláról indul, és ütemenként egy lépcsővel feljebb lép.",
          "Megáll, amikor a lépcső eléri a bemenetet; a számláló állása az eredmény.",
          "Nagyobb feszültséget tovább mér."
        ]
      },
      {
        id: "alap-sar", level: "alap", src: "B3",
        title: "Második stratégia: „Nagyobb, mint a fele?”",
        html:
          STORY(`Megint a 11-re gondoltam. Most okosabb vagy: „Legalább 8?” Igen. „Legalább 12?” Nem. „Legalább 10?” Igen. „Legalább 11?” Igen. <strong>Négy kérdés</strong>, és megvan. Miért ilyen gyors? Mert minden kérdés <strong>megfelezi</strong> a maradékot.`) +
          `<h3>A mérleg és a négy súly</h3><p>Ugyanez súlyokkal: van egy 8, egy 4, egy 2 és egy 1 kg-os súlyod. Mindig a legnagyobbal kezdesz. Ha túl nehéz, leveszed. Ha nem, fent marad.</p>` +
          LOOP("weigh", `A bal serpenyőben az ismeretlen test (11 kg), a jobb oldalon a súlyok. Lent bitenként az eredmény.`) +
          "<p>Négy súly, négy próba, és kész. Egyesével számolva 11 lépés kellett volna. (Ez hasonlat: a gépben a súly egy bit, a mérleg a komparátor.)</p>" +
          "<p>Ez a <strong>fokozatos közelítés</strong> (successive approximation, <strong>SAR</strong>). Minden próba felezi azt a sávot, amelyben az eredmény lehet. A próbák száma mindig annyi, ahány bites az átalakító, akár kicsi, akár nagy a feszültség.</p>" +
          THINK(`Hány kérdés kell, ha 0 és 255 között gondoltam egy számra?`, `<strong>Nyolc</strong>, mert 256 = 2⁸. Egyesével akár 255 kérdés is lehetne. Ezért szeretik ennyire ezt a módszert.`) +
          SAY(`A fokozatos közelítés a legnagyobb helyiértékű bittel kezd. Ha a próba nagyobb a bemenetnél, a bit nulla lesz, különben egy marad. Minden lépés felezi a lehetséges sávot, ezért n bithez mindig n lépés kell.`),
        keyPoints: [
          "A legnagyobb súlyú bittel kezd, és lefelé halad.",
          "Ha a próba nagyobb a bemenetnél, a bit 0 lesz, különben 1 marad.",
          "n bithez mindig n próba kell."
        ]
      },
      {
        id: "alap-flash", level: "alap", src: "B4; B5",
        title: "Harmadik stratégia: mindenki egyszerre kiabál",
        html:
          STORY(`Mi van, ha nem egyedül játszol? Tizenöt barátodnak adsz egy-egy számot, és egyszerre kérdezitek: „Eléri az enyémet?” <strong>Egyetlen pillanat</strong>, és tudod a választ. Csak épp kell hozzá tizenöt barát.`) +
          `<h3>Tizenöt ember, egy pillanat</h3>` +
          LOOP("flash", `Három bit, hét komparátor. A feszültség emelkedik és süllyed, a komparátorok azonnal követik.`) +
          `<p>Ez a <strong>Flash</strong> (FLASH) átalakító. Minden barát egy <strong>komparátor</strong>, saját ismert feszültséggel. Minden összehasonlítás egyszerre történik, ezért nagyon gyors. Cserébe sok alkatrész kell: 3 bithez 7 komparátor, 8 bithez már 255.</p>` +
          FIG_RULER +
          "<h3>A három módszer egymás mellett</h3>" +
          table(["Módszer", "Hogyan keres?", "Idő"], [
            ["<strong>Számláló</strong>", "egyesével felfelé", "nagyobb feszültségnél hosszabb"],
            ["<strong>SAR</strong>", "felezve, bitről bitre", "mindig n ütem"],
            ["<strong>Flash</strong>", "mindent egyszerre", "nagyon rövid"]
          ]) +
          THINK(`Miért nem csinálnak 16 bites Flash átalakítót?`, `65 535 komparátor kellene hozzá. <strong>Minden új bit megduplázza</strong> az alkatrészek számát, az árat és a fogyasztást.`) +
          SAY(`A Flash átalakítóban sok komparátor egyszerre hasonlítja a bemenetet, mindegyik más ismert feszültséghez. Ezért a három közül a leggyorsabb, de n bithez kettő az n-ediken mínusz 1 komparátor kell.`),
        keyPoints: [
          "Flash: sok komparátor egyszerre hasonlít, mindegyik más ismert feszültséggel.",
          "A három közül a Flash a leggyorsabb, de ehhez kell a legtöbb komparátor.",
          "Számláló: egyesével. SAR: felezve. Flash: egyszerre."
        ]
      },
      // ============================== HALADO
      {
        id: "alapfogalmak", level: "halado", src: "B1; G10 K69",
        title: "Gyors, finom vagy hibás? Az alapszavak",
        html:
          STORY(`Átalakítót választasz a boltban. A dobozon: „12 bit, 1 µs, ±1 LSB”. Melyik mit jelent, és melyik a fontos? Ez a kis szótár az összes többi fejezethez kell.`) +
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
          "<li><strong>Kódkiesés (kódvesztés):</strong> egyes kódok nem jelennek meg a kimeneten. A kód a kimeneten megjelenő szám, kettes számrendszerben. Főleg akkor fordul elő, ha az átalakítót a megadottnál gyorsabban járatják.</li></ul>" +
          THINK(`3 kHz-es hangot akarsz felvenni. Hány minta kell másodpercenként?`, `Legalább <strong>6000</strong>, a jel legnagyobb frekvenciájának kétszerese. Ha ennél ritkábban nézel rá, egészen más hangnak látszik.`) +
          SAY(`A konverziós idő egy érték átalakításának ideje. A Nyquist–Shannon-szabály szerint legalább a legnagyobb jelfrekvencia kétszeresével kell mintát venni. A felbontás a kimenet bitszáma. Három jellegzetes hiba: az offsethiba, a linearitási hiba és a kódkiesés.`),
        keyPoints: [
          "Konverziós idő: egy érték átalakításának ideje.",
          "Nyquist–Shannon: a mintavétel legalább a legnagyobb jelfrekvencia kétszerese.",
          "Felbontás: a kimenet bitszáma. MSB a legnagyobb, LSB a legkisebb helyiértékű bit.",
          "Hibák: offsethiba, linearitási hiba, kódkiesés (kódvesztés)."
        ]
      },
      {
        id: "szamlalo-tipus", level: "halado", src: "B2; A2 (D/A)",
        title: "A számláló típusú átalakító rajza",
        html:
          STORY(`„Rajzolja fel a számlálóelvű átalakítót!” Ne a rajzot magold. Kérdezd meg, <strong>ki csinál mit</strong> a játékban: ki számol, ki alakít feszültséggé, ki a bíró, és ki állítja le a számolást.`) +
          `<h3>A szereplők</h3><p>A számláló számol, a D/A feszültséget csinál a számból, a komparátor a bíró. És kell még egy portás, aki beengedi vagy kizárja az órajelet: ez az <strong>ÉS kapu</strong>.</p>` +
          "<p>A <strong>blokkvázlat</strong> dobozokkal és nyilakkal mutatja, melyik jel honnan hová megy. Itt két feszültség fontos: " + VA + " a mérendő bemenet, " + VX + " a D/A kimenete.</p>" +
          FIG_CNT +
          "<p>Két új elem van rajta. Az <strong>ÉS kapu</strong> kimenete akkor 1, ha mindegyik bemenete 1; itt kapcsolóként engedi vagy tiltja az órajelet. A <strong>referencia</strong> egy stabil, ismert feszültség, ehhez méri a D/A a lépcsőit.</p>" +
          TRY(`Léptesd végig, és mondd ki hangosan, mi történik:`) +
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
          "<p>A számláló és a D/A bitszámától. A D/A-ban egymás után kétszereződő ellenállások (R, 2R, 4R …) vannak, bitenként egy, digitálisan vezérelt kapcsolóval. Több bithez több ellenállás és kapcsoló kell.</p>" +
          THINK(`Mi történne, ha hiányozna az ÉS kapu?`, `Senki sem állítaná le a számlálót. Átszaladna az eredményen, és <strong>soha nem tudnád meg</strong>, mikor kellett volna kiolvasni.`) +
          SAY(`A Start nullázza a számlálót. Az órajel az ÉS kapun át lépteti, a D/A lépcsőzetesen növekvő feszültséget ad. Amíg ez kisebb a bemenetnél, a komparátor kimenete 1. Eléréskor 0 lesz, leállítja az órajelet, és a számláló állása az eredmény. Legfeljebb kettő az n-ediken mínusz 1 ütem kell.`),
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
        title: "A SAR-átalakító rajza",
        html:
          STORY(`A SAR rajza majdnem ugyanaz, mint a számlálósé. Egyetlen szereplőt cserélünk le: a buta számláló helyére <strong>okos kérdező</strong> kerül. És kap egy fényképészt is.`) +
          `<h3>A szereplők</h3><p>A fokozatos közelítés elvén működő (SAR) átalakító is D/A-t és egy komparátort használ. Újak benne:</p><ul><li><strong>Regiszter:</strong> a jegyzetlap. Kis tároló, n bitet őriz, ebbe épül fel az eredmény.</li><li><strong>Vezérlő logika:</strong> a kérdező. Ütemenként eldönti, melyik bitet kell 1-re vagy 0-ra állítani.</li><li><strong>Jeltartó</strong> (sample and hold): a fényképész. A mérés kezdetén megjegyzi a bemenő feszültséget, és a végéig változatlanul tartja, hogy a gondolt szám ne változhasson játék közben.</li></ul>` +
          FIG_SAR +
          TRY(`Léptesd végig bitenként:`) +
          "<h3>Működés lépésről lépésre</h3>" +
          "<ol><li><strong>START:</strong> minden bit 0, és kezdés a legnagyobb helyiértékű bittel (MSB).</li>" +
          "<li>A vezérlő logika a bitet próbaképpen 1-re állítja. A D/A előállítja a hozzá tartozó " + VX + " próbafeszültséget.</li>" +
          "<li>A komparátor összeveti a bemenettel. Ha " + VX + " nagyobb " + VA + "-nál, a bit visszaáll 0-ra. Egyébként 1 marad.</li>" +
          "<li>Jön a következő, kisebb helyiértékű bit, egészen az LSB-ig.</li>" +
          "<li>Az n. ütemben az LSB is végleges. Az <strong>EOC</strong> jelez, az eredmény a regiszterben van.</li></ol>" +
          "<h3>Mitől függ a konverziós idő és a felbontás?</h3>" +
          "<ul><li><strong>Idő:</strong> n ütem. Nyolc bithez 8, tizenkettőhöz 12. Az órajeltől és a bitszámtól függ, a bemenő feszültség nagyságától nem. Egy további bit csak egy ütem.</li>" +
          "<li><strong>Felbontás:</strong> a regiszter bitszáma adja, és ugyanennyi bites D/A kell hozzá.</li></ul>" +
          THINK(`Az 1 V-ot vagy a 9 V-ot méri meg hamarabb?`, `<strong>Ugyanannyi ideig</strong> tart mindkettő: mindig n ütem. Ez a nagy különbség a számlálós típushoz képest.`) +
          SAY(`A jeltartó rögzíti a bemenetet. A vezérlő logika a legnagyobb bittel kezdve próbaképpen 1-re állítja a regiszter egy bitjét, a D/A feszültséggé alakítja, a komparátor összeveti a bemenettel. Ha a próba nagyobb, a bit nulla lesz. N bit n ütem, a bemenettől függetlenül.`),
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
        title: "A Flash-átalakító rajza",
        html:
          STORY(`Hét kiabáló barátod van, és mind egyszerre mondja: igen, igen, igen, nem, nem… Valakinek ebből <strong>egyetlen számot</strong> kell csinálnia. Kik kellenek ehhez a csapathoz?`) +
          `<h3>A szereplők</h3>` +
          "<p>A Flash nem próbálgat lépésenként. Minden szóba jövő határhoz külön komparátora van. Az alsó ábrán a teljes blokkvázlatot látod működés közben. Három részből áll:</p>" +
          "<ul><li><strong>Ellenállásosztó</strong> (feszültségosztó): egy stabil feszültségre sorba kötött ellenállások. A leágazásain egyre kisebb, ismert feszültségek vannak. Ezek a <strong>referenciák</strong>. A példában +10 V-ról 3 kΩ, majd hét darab 1 kΩ következik, így 7, 6 … 1 V jön ki.</li>" +
          "<li><strong>Komparátorok:</strong> mindegyik a saját referenciájához hasonlítja a bemenetet. A bemenet a + lábra megy, a referencia a − lábra. A kimenet 1, ha a bemenet nagyobb a referenciánál.</li>" +
          "<li><strong>Prioritáskódoló</strong> (priority encoder): több 1-es bemenete is lehet. Megkeresi a legnagyobb sorszámút, és ezt a sorszámot adja ki kettes számrendszerben.</li></ul>" +
          TRY(`Állítsd a bemenetet, és figyeld a hőmérőkódot:`) +
          "<h3>Működés lépésről lépésre</h3>" +
          "<ol><li>A bemenet <em>egyszerre</em> jut mindegyik komparátorra.</li>" +
          "<li>A bemenetnél kisebb referenciák komparátorai 1-et adnak. Alulról folyamatosan állnak az 1-esek, mint a hőmérőben a higanyszál. Ezért hívják <strong>hőmérőkódnak</strong>.</li>" +
          "<li>A prioritáskódoló ebből bináris (kettes számrendszerbeli) számot készít.</li></ol>" +
          table(["Bemenet", "C7 … C1", "Kód"], [["1 V alatt", "0 0 0 0 0 0 0", "000"], ["1–2 V", "0 0 0 0 0 0 1", "001"], ["2–3 V", "0 0 0 0 0 1 1", "010"], ["3–4 V", "0 0 0 0 1 1 1", "011"], ["4–5 V", "0 0 0 1 1 1 1", "100"], ["5–6 V", "0 0 1 1 1 1 1", "101"], ["6–7 V", "0 1 1 1 1 1 1", "110"], ["7 V felett", "1 1 1 1 1 1 1", "111"]]) +
          "<h3>Mitől függ a konverziós idő és a felbontás?</h3>" +
          "<ul><li><strong>Idő:</strong> a komparátorok és a kódoló kapuinak <strong>késleltetése</strong>, vagyis az az idő, amíg a kimenetük követi a bemenetet. Órajel nem kell. 20 ns alatt is lehet, gyors elemekkel néhány ns.</li>" +
          "<li><strong>Felbontás:</strong> a komparátorok száma szabja meg. n bithez 2ⁿ − 1 kell: 3 bithez 7, 8 bithez 255.</li></ul>" +
          "<p>Jeltartó sem kell, mert nincsenek egymás utáni lépések: mindegyik összehasonlítás egyszerre történik.</p>" +
          THINK(`C1 … C4 kimenete 1, C5-től felfelé 0. Mi a kód, és mit mond ez a feszültségről?`, `A legnagyobb jelző a 4., a kód <strong>100</strong>. A feszültség 4 és 5 V között van.`) +
          SAY(`Az ellenállásosztó ismert referenciafeszültségeket ad, mindegyikhez egy komparátor tartozik. A bemenet egyszerre jut mindre. Alulról folyamatosan állnak az egyesek, ez a hőmérőkód, ebből a prioritáskódoló készít bináris számot. Az idő csak a késleltetés.`),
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
        title: "Verseny számokkal: 409 mikroszekundum vagy 1,2?",
        html:
          STORY(`A három játékos egymás mellé áll, ugyanaz a stopper, ugyanaz az órajel. Mekkorát lépnek, mennyi idő alatt végeznek, és mennyibe kerülnek? Most jönnek a számok.`) +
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
          TRY(`Versenyeztesd meg őket! Figyeld meg, melyik idő változik a bemenettel, és melyik ugrik meg a bitszámmal!`) +
          THINK(`8 bitről 12-re váltasz. Hányszorosára nő a SAR ideje, és hányszorosára a számlálóé?`, `A SAR-é másfélszeresére (8 → 12 ütem). A számlálóé kb. <strong>tizenhatszorosára</strong> (255 → 4095 ütem).`) +
          SAY(`Egy lépcső a referenciafeszültség osztva kettő az n-edikennel: 5 volt és 8 bit esetén 19,5 millivolt. 10 megahertzes órajellel a 8 bites számláló legfeljebb 25,5 mikroszekundum, a SAR 0,8, a Flash kb. 20 nanoszekundum vagy kevesebb.`),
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
        title: "Miért nem mehet gyorsabban? A korlátok",
        html:
          STORY(`Felpörgeted az órajelet a duplájára. Az átalakító vidáman ad számokat, csak épp <strong>rosszakat</strong>. A bíró dönt, mielőtt a tipp feszültsége beállt volna. Mi szabja meg a határt?`) +
          "<h3>Miért nem lehet akármilyen gyors az órajel?</h3>" +
          "<p>A számláló típusnál és a SAR-nál egy ütem alatt három dolognak kell megtörténnie, egymás után:</p>" +
          "<ol><li>a D/A kimenete beáll az új értékre (ez a <strong>beállási idő</strong>),</li><li>a komparátor dönt,</li><li>a logika feldolgozza a választ.</li></ol>" +
          "<p>Egy ütem nem lehet rövidebb, mint a három idő együtt. A megadottnál gyorsabb órajel kódkiesést okozhat. A Flashnél nincs ütem: ott a komparátorok és a kódoló késleltetése adja a határt.</p>" +
          "<h3>Mennyi a valóban használható felbontás?</h3>" +
          "<p>A bitszám csak a lépcsők <em>számát</em> adja meg. Azt, hogy a legkisebb lépcső is megbízható-e, ezek döntik el:</p>" +
          "<ul><li>a D/A pontossága, a Flashnél az ellenállásosztóé és a komparátoroké,</li><li>a referenciafeszültség stabilitása,</li><li>a jelre rakódó <strong>zaj</strong> (véletlenszerű ingadozás),</li><li>az offsethiba, amely szintén csökkenti a kihasználható felbontást.</li></ul>" +
          `<h3>Miért kell a SAR-hoz jeltartó?</h3><p>Képzeld el, hogy a barátod játék közben <strong>másik számra gondol</strong>. Az eddigi válaszai már nem igazak, te viszont azokra építesz.</p>` +
          "<p>A SAR egy már eldöntött bitre nem tér vissza. Ha a bemenet a mérés közben fél lépcsőnél többet változik, a felső bitek hibásak maradhatnak, és a kisebb bitek ezt nem tudják kijavítani. A jeltartó az induláskor rögzített feszültséget adja a komparátornak mind az n ütemben.</p>" +
          TRY(`Kapcsold ki a jeltartót, és játszd le újra! A színes sávból kilóg a bemenet, a kód mégis kész.`) +
          THINK(`16 bites átalakítót veszel, de a jeleden akkora a zaj, mint 16 lépcső. Hány bit ér valamit?`, `Kb. <strong>12</strong>. 16 lépcső 4 bit, az alsó négy bit csak a zajt méri. A dobozra írt bitszám nem azonos a használhatóval.`) +
          SAY(`Egy ütem alatt be kell állnia a D/A kimenetének, döntenie kell a komparátornak, és dolgoznia a logikának, ennél gyorsabb órajel hibás kódot ad. A használható felbontást a pontosság, a referencia stabilitása és a zaj korlátozza. A SAR-hoz jeltartó kell, mert az eldöntött bitre nem tér vissza.`),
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
        title: "Kérdésről kérdésre: egy SAR-mérés számokkal",
        html:
          STORY(`A vizsgáztató mond egy számot, és azt kéri: „Vezesse végig!” Ne ijedj meg, ez a felezős játék nyolc kérdéssel. Minden kérdés fele akkora lépés, mint az előző.`) +
          `<h3>Nyolc kérdés</h3>` +
          "<p>Nyolcbites SAR, a bemenet a <strong>teljes skála</strong> (FS, full scale) 0,716-szerese. A teljes skála a mérési tartomány teljes nagysága, ennek 256-od része egy lépcső. Az MSB a fél skálát éri, minden további bit az előző felét.</p>" +
          FIG_SAR8 +
          "<ol><li>0,5: nem nagyobb a bemenetnél, a bit 1.</li><li>0,5 + 0,25 = 0,75: nagyobb, a bit 0.</li><li>0,5 + 0,125 = 0,625: marad, 1.</li><li>0,625 + 0,0625 = 0,6875: marad, 1.</li><li>0,6875 + 0,03125 = 0,71875: nagyobb, 0.</li><li>0,7031: marad, 1.</li><li>0,7109: marad, 1.</li><li>0,7148: marad, 1.</li></ol>" +
          "<p>Az eredmény <strong>10110111</strong>, vagyis 183, és 183 / 256 = 0,7148. Az utolsó három próbaszint négy tizedesre kerekített érték.</p>" +
          TRY(`Állíts be saját bemenetet, és jósold meg a következő bitet, mielőtt továbblépsz:`) +
          "<h3>Ugyanarra a feszültségre más kód?</h3>" +
          "<p>Előfordul. A számláló típus az <em>első olyan lépcsőnél</em> áll meg, amely már eléri a bemenetet. A SAR a <em>legnagyobb olyan lépcsőt</em> tartja meg, amely még nem nagyobb nála. Két lépcső közé eső feszültségnél a két kód ezért eggyel eltér. Példa: 0,5 V-os lépcsők, 5,3 V. A számláló 11-et ad (5,5 V), a SAR 10-et (5 V).</p>" +
          "<h3>Más rajz, ugyanaz a Flash</h3>" +
          "<p>Létezik olyan Flash-rajz, amelyen a komparátorok kimenete fordított: 1, ha a bemenet a referencia <em>alatt</em> van. Ilyenkor a prioritáskódoló negált (megfordított) bemenetű, és a 0-kat keresi. Az elv és a kimenő kód ugyanaz. A vizsgán egyféle logikát használj végig!</p>" +
          THINK(`4 bit, a teljes skála 16 V, a bemenet 6,5 V. Mi a kód?`, `8? nagyobb, 0. 4? marad, 1. 4 + 2 = 6? marad, 1. 6 + 1 = 7? nagyobb, 0. Az eredmény <strong>0110</strong>, vagyis 6.`) +
          SAY(`A SAR bitenként próbál: először a teljes skála felét, aztán a negyedével, nyolcadával módosít. Ha a próbaszint nagyobb a bemenetnél, a bit nulla, különben egy. A végén a legnagyobb olyan lépcsőt kapom, amely nem nagyobb a bemenetnél.`),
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
        title: "Melyiket vegyem meg?",
        html:
          STORY(`Három vevő áll a boltban: egy hőmérőt építő diák, egy oszcilloszkópgyártó és egy tanár, aki meg akarja mutatni az elvet. Mindegyiknek <strong>más</strong> a legjobb. Neked kell ajánlanod.`) +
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
          "<p>Más úton jár a <strong>feszültség–frekvencia átalakító</strong>. Impulzusokat ad, és ezek frekvenciája arányos a feszültséggel. Számlálóval kiegészítve számot is ad. Nem gyors, de egyszerű, olcsó és zavarvédett.</p>" +
          THINK(`Okosóra pulzusmérőjébe melyik típus való?`, `<strong>SAR.</strong> A pulzus lassú jel, a finom felbontás és a kis fogyasztás számít. A Flash feleslegesen gyors és falánk volna.`) +
          SAY(`A számláló típus egyszerű, de lassú, és az ideje függ a bemenettől. A SAR állandó n ütem alatt végez, jó kompromisszum, ezért ez van a mikrovezérlőkben. A Flash a leggyorsabb, de drága, kis felbontású és nagy fogyasztású: oszcilloszkópba, videóhoz, radarhoz való.`),
        keyPoints: [
          "Számláló: egyszerű, de lassú, és az ideje függ a bemenettől. Ma már nem jellemző.",
          "SAR: állandó n ütem, kedvező kompromisszum. Mikrovezérlők, adatgyűjtők.",
          "Flash: a három közül a leggyorsabb, de drága, kis felbontású, nagy fogyasztású. Oszcilloszkóp, videó, radar.",
          "Választás: a szükséges sebesség és felbontás szerint."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "B1–B5; G10",
        title: "Felelet-vázlat",
        html: `<p><strong>Fonal:</strong> számkitalálós játék. „Egy? Kettő? Három?” → mindenki egyszerre → „Nagyobb, mint a fele?”</p>
<p><strong>Bevezető:</strong> az A/D-átalakító analóg szenzorjelből számot ad. Két fő adata a konverziós idő és a felbontás.</p>
<h3>1. Számlálóelvű átalakító</h3>
<ul class="draft">
<li>rajz: a bemenet a komparátor + lábára, a D/A a − lábra</li>
</ul>
${FIG_CNT}
<ul class="draft">
<li>részei: komparátor, ÉS kapu, n bites számláló, D/A, visszavezetés</li>
<li>működés
<ul><li>Start nulláz</li><li>az órajel léptet, a D/A lépcsőzve nő</li><li>eléri a bemenetet: a komparátor kimenete 0, az órajel leáll, kiolvasható</li></ul></li>
</ul>
<h3>2. FLASH átalakító</h3>
${FIG_FLASH}
<ul class="draft">
<li>részei: ellenállásosztó, <strong>2ⁿ − 1</strong> komparátor, prioritáskódoló</li>
<li>működés
<ul><li>a bemenet egyszerre jut mindre</li><li>1, ahol a bemenet nagyobb a referenciánál: hőmérőkód</li><li>a kódolóból bináris szám</li></ul></li>
<li>órajel és jeltartó nem kell</li>
</ul>
<h3>3. Fokozatos közelítés (SAR)</h3>
${FIG_SAR}
<ul class="draft">
<li>részei: jeltartó, komparátor, vezérlő logika, regiszter, D/A, visszavezetés</li>
<li>működés, MSB-től LSB-ig
<ul><li>a bitet próbaképpen 1-re állítja</li><li>a D/A nagyobb a bemenetnél: törli; különben marad</li><li>az n. ütem után EOC</li></ul></li>
</ul>
<h3>4. Mitől függ a sebesség és a felbontás</h3>
<ul class="draft">
<li><strong>konverziós idő</strong> (8 bit, 10 MHz)
<ul><li>számláló: órajel, bitszám, mért feszültség; legfeljebb 2ⁿ − 1, átlagosan kb. 2ⁿ⁻¹ ütem; ≤ 25,5 µs</li><li>SAR: órajel, bitszám; mindig n ütem; 0,8 µs</li><li>Flash: a komparátorok és a kapuk késleltetése; kb. 20 ns vagy kevesebb</li></ul></li>
<li>az órajel korlátja: D/A beállási ideje, komparátor, logika</li>
<li>Nyquist–Shannon: legalább kétszeres mintavétel</li>
<li><strong>felbontás</strong>: bitszám
<ul><li>számláló: a számláló és a D/A; SAR: a regiszter és a D/A; Flash: a komparátorok száma</li><li>U<sub>LSB</sub> = U<sub>ref</sub> / 2ⁿ, ideálisan ±½ LSB hiba</li><li>rontja: pontatlanság, ingadozó referencia, zaj, offset</li></ul></li>
</ul>
<h3>5. Összehasonlítás, alkalmazás</h3>
<ul class="draft">
<li><strong>számláló</strong>
<ul><li>előny: egyszerű</li><li>hátrány: lassú, a bemenettől függ, +1 bit dupla idő</li><li>hol: szemléltetés</li></ul></li>
<li><strong>SAR</strong>
<ul><li>előny: állandó idő, +1 bit csak egy ütem; jellemzően 8–18 bit</li><li>hátrány: jeltartó kell</li><li>hol: mikrovezérlő, adatgyűjtő, ipari és akkumulátoros mérés</li></ul></li>
<li><strong>Flash</strong>
<ul><li>előny: a három közül a leggyorsabb</li><li>hátrány: +1 bit kb. kétszer annyi komparátor; drága, nagy fogyasztás, legfeljebb 8 bit</li><li>hol: oszcilloszkóp, videó, radar, gyors adatátvitel</li></ul></li>
<li>zárás: a szükséges sebesség és felbontás dönt, mert az ár nagyon eltér</li>
</ul>
<h3>Le ne maradjon</h3>
<ul class="draft">
<li>a D/A visszavezetése a rajzról</li>
<li>a SAR ideje nem függ a bemenettől</li>
<li>Flash: 2ⁿ − 1 komparátor</li>
</ul>`,
        keyPoints: ["Három rajz, mindegyik a komparátorral kezdődik.", "Ütem: 2ⁿ − 1, n, késleltetés.", "8 bit, 10 MHz: 25,5 µs, 0,8 µs, 20 ns."]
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

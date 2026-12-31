/* Topic 02 – Fényérzékelők, EM-spektrum, radar és Doppler. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBE1HBNF.md only (D2, D3, E1, E2, F8, F10, G4–G6 = K21–K45, error table H11, H15, H18, H22).
   Constants: c = 3e8 m/s, h·c = 1240 eV·nm (the rounded values of the source).
   Example values, labelled as such for the learner: W = 2 eV, the light sensor curves and time constants. */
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
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
  }
  function h(tag, attrs, kids) { var e = document.createElement(tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function sv(tag, attrs, kids) { var e = document.createElementNS(SVGNS, tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function touch(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  function press(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function txt(x, y, s, cls, anchor) { return sv("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || null, text: s }); }
  function row(kids) { return h("div", { class: "t02-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t02-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t02w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t02w *{box-sizing:border-box}" +
    ".t02w .t02-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t02w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t02w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t02w button:disabled{opacity:.45;cursor:default}" +
    ".t02w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t02w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t02w svg text.t02-b{font-weight:700}" +
    ".t02w svg text.t02-sm{fill:var(--muted)}" +
    ".t02w svg text.t02-c1{fill:var(--sig1);font-weight:700}" +
    ".t02w svg text.t02-c2{fill:var(--sig2);font-weight:700}" +
    ".t02w svg text.t02-c3{fill:var(--sig3);font-weight:700}" +
    ".t02w svg text.t02-c4{fill:var(--sig4);font-weight:700}" +
    ".t02w svg text.t02-good{fill:var(--good);font-weight:700}" +
    ".t02w .t02-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t02w .t02-sl b{color:var(--accent)}" +
    ".t02w .t02-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t02w .t02-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t02w .t02-box p{margin:0 0 4px}" +
    ".t02w .t02-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t02w .t02-lab{font-weight:700;margin:10px 0 2px}" +
    ".t02w .t02-ok{color:var(--good);font-weight:700}" +
    ".t02w .t02-no{color:var(--bad);font-weight:700}" +
    ".t02w .t02-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t02w .t02-four button{padding:6px 2px;font-size:14px}" +
    ".t02w .t02-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t02w .t02-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t02w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0 0}" +
    ".t02w dt{color:var(--muted)}" +
    ".t02w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t02w" });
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
  function icon(inner) { return '<svg viewBox="0 0 60 60" aria-hidden="true" style="flex:0 0 56px;width:56px;height:56px">' + inner + "</svg>"; }
  function portrait(ic, name, text) {
    return '<div style="display:flex;gap:12px;align-items:center;margin:10px 0">' + ic + '<div style="min-width:0"><strong>' + name + "</strong><br>" + text + "</div></div>";
  }
  // Soft hyphens, so that narrow phone columns can break the long Hungarian compounds.
  var SHY = ["mikro|hullám", "Mikro|hullám", "infra|vörös", "Infra|vörös", "ultra|ibolya", "Ultra|ibolya", "foto|ellenállás", "Foto|ellenállás", "foto|tranzisztor", "Foto|tranzisztor", 
    "fény|elektromos", "vezető|képesség", "alkony|kapcsoló", "megvilágítás|mérés", "fluoresz|cencia", "fertőt|lenítés", "anyag|vizsgálat", "hullám|hossz", "Hullám|hossz", "távolság|mérés", "sebesség|mérés",
    "Tulajdon|ság", "Tarto|mány", "Frek|vencia", "frek|vencia", "elhanya|golható", "folya|matos", "Folya|matos", "Impul|zusos", "modu|lált", "műsor|szórás", "táv|irányító", "mikro|sütő", "sokszo|rozó", "sokszoro|zó", "Sebes|ség", "Érzé|kelő", "lineari|tás", "erősí|tés", "erősí|teni", "töré|keny", "opto|csatoló", "fény|sorompó", "köze|pes", "elekt|ronok", "atom|mag", "frekvencia|különbség", "eltoló|dást", "mag|reakciók", "méréstech|nika", "elektron|héj", "fékező|désük", "nagyság|rend", "hőmér|séklet", "Távol|ság", "roncso|ló"];
  function shy(x) { SHY.forEach(function (w) { x = x.split(w.replace("|", "")).join(w.replace("|", "\u00ad")); }); return x; }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) (nm|µm|mm|m|km|km\/h|m\/s|[kMGTPE]?Hz|k?eV|ns|µs|ms|V|%|[kM]?Ω|°C)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function table(head, rows) {
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }

  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)";
  var AC = "var(--accent)";

  // ---------------------------------------------------------------- physics shared by figures and text
  var LIGHT = 3e8, HC = 1240; // m/s; eV·nm
  function photonEv(nm) { return HC / nm; }
  function sinePts(x0, x1, y, amp, lambda, phase) { // polyline of a sine wave; lambda in drawing units
    var p = [];
    for (var x = x0; x <= x1; x += 1.5) p.push(x.toFixed(1) + "," + (y - amp * Math.sin(2 * Math.PI * (x - x0) / lambda + (phase || 0))).toFixed(1));
    return p.join(" ");
  }
  // Approximate screen colour of a visible wavelength (real spectrum colours, hence not theme variables).
  function rgb(nm) {
    var r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
    else r = 1;
    var k = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.4 + 0.6 * (780 - nm) / 80 : 1;
    return "rgb(" + [r, g, b].map(function (v) { return Math.round(255 * Math.pow(Math.max(0, v * k), 0.8)); }).join(",") + ")";
  }
  function stops(from, to) { // gradient stops from one wavelength to the other
    var s = [];
    for (var i = 0; i <= 20; i++) s.push([i / 20, rgb(from + (to - from) * i / 20)]);
    return s;
  }
  function gradStr(id, from, to) {
    return '<defs><linearGradient id="' + id + '">' + stops(from, to).map(function (s) { return '<stop offset="' + s[0] + '" style="stop-color:' + s[1] + '"/>'; }).join("") + "</linearGradient></defs>";
  }
  function FW(x0, x1, y, amp, lambda, col, w) { return FL(sinePts(x0, x1, y, amp, lambda), col, w || 2.5); }
  function dish(x, y, col) { return '<path d="M' + (x + 6) + " " + (y - 18) + " Q" + (x - 14) + " " + y + " " + (x + 6) + " " + (y + 18) + '" style="fill:none;stroke:' + (col || "var(--text)") + ';stroke-width:4"/>' + FL(x - 4 + "," + y + " " + (x + 8) + "," + y, col || "var(--text)", 3); }
  function carSide(x, y, col) { return '<path d="M' + x + " " + y + " h8 l9 -12 h22 l10 12 h9 v12 h-58 z" + '" style="fill:var(--surface);stroke:' + (col || "var(--text)") + ';stroke-width:2.5;stroke-linejoin:round"/>' + FC(x + 14, y + 13, 5, "var(--text)", "var(--text)") + FC(x + 44, y + 13, 5, "var(--text)", "var(--text)"); }
  function arcs(x, y, rs, a0, a1, col) { // concentric wavefronts, angles in degrees
    return rs.map(function (r) {
      function P(a) { return (x + r * Math.cos(a * Math.PI / 180)).toFixed(1) + " " + (y + r * Math.sin(a * Math.PI / 180)).toFixed(1); }
      return '<path d="M' + P(a0) + " A" + r + " " + r + " 0 0 1 " + P(a1) + '" style="fill:none;stroke:' + col + ';stroke-width:2.5"/>';
    }).join("");
  }

  // ---------------------------------------------------------------- static figures
  var FIG_WAVE = fig(214, "Felül hosszú hullám: kis frekvencia, kis energia. Alul rövid hullám: nagy frekvencia, nagy energia",
    FT(8, 16, "hosszú hullám", BOLD, "start") + FW(8, 332, 60, 22, 108, C1, 3) +
    FL("35,30 35,24 143,24 143,30", BR) + FT(232, 28, "hullámhossz", "") + FA(190, 24, 148, 24, BR) +
    FT(8, 106, "kis frekvencia, kis energiájú adagok", MUT, "start") +
    FL("8,118 332,118", "var(--border)", 2) +
    FT(8, 138, "rövid hullám", BOLD, "start") + FW(8, 332, 168, 22, 27, C3, 3) +
    FT(8, 208, "nagy frekvencia, nagy energiájú adagok", MUT, "start"),
    "Ugyanaz a jelenség, más hullámhosszal. Mindkettő ugyanolyan gyorsan terjed.");

  var LADDER = [
    ["rádióhullám", "műsorszórás", 150, C1], ["mikrohullám", "radar, Wi-Fi, mikrosütő", 62, C1], ["infravörös", "hősugárzás, távirányító", 34, C2],
    ["látható fény", "ezt látja a szem", 22, C4], ["ultraibolya", "a napfény része", 14, C3], ["röntgensugárzás", "orvosi kép", 9, C3], ["gammasugárzás", "sugárkezelés", 6, C3]
  ];
  var FIG_LADDER = fig(330, "Az elektromágneses spektrum hét tartománya a leghosszabb hullámtól a legrövidebbig",
    FT(8, 16, "hosszú hullám, kis energia", MUT, "start") +
    LADDER.map(function (l, i) {
      var y = 28 + i * 40;
      return FR(4, y, 332, 34, l[0] === "látható fény" ? C4 : "var(--border)", "var(--surface)", 6) + FT(12, y + 15, l[0], BOLD, "start") + FT(12, y + 29, l[1], MUT, "start") + FW(190, 328, y + 17, 9, l[2], l[3], 2);
    }).join("") +
    FT(8, 324, "rövid hullám, nagy energia", MUT, "start"),
    "A hullámok nem méretarányosak: a valóságban sokkal nagyobb a különbség köztük.");

  var FIG_LCHAIN = fig(104, "Fény éri az érzékelőt, abból villamos jel lesz, azt a számítógép dolgozza fel",
    FC(34, 46, 12, "var(--warn)", "var(--warn)") + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return FL((34 + 17 * c).toFixed(1) + "," + (46 + 17 * s).toFixed(1) + " " + (34 + 24 * c).toFixed(1) + "," + (46 + 24 * s).toFixed(1), "var(--warn)", 3); }).join("") +
    FT(34, 94, "fény", BOLD) + FA(66, 46, 92, 46) +
    FR(94, 22, 86, 48, C1) + FT(137, 43, "fény-", BOLD) + FT(137, 59, "érzékelő", BOLD) + FA(182, 46, 206, 46) + FT(196, 94, "áram vagy ellenállás", MUT) +
    FL("210,60 222,60 222,34 240,34 240,60 254,60", C3, 3) + FA(260, 46, 280, 46) +
    FR(282, 22, 52, 48, AC) + FT(308, 51, "gép", BOLD),
    "A fényérzékelő a fényből villamos jelet készít.");

  var FIG_ECHO = fig(196, "A radar jelet küld, a tárgy visszaveri, a radar a visszhangot várja",
    FT(8, 16, "1. A jel elindul", BOLD, "start") + dish(24, 52) + arcs(24, 52, [44, 56, 68], -22, 22, C1) + FA(112, 52, 196, 52, C1) + carSide(258, 48) +
    FL("8,92 332,92", "var(--border)", 2) +
    FT(8, 112, "2. A visszhang megérkezik", BOLD, "start") + dish(24, 148) + arcs(258, 148, [40, 52, 64], 158, 202, C2) + FA(180, 148, 60, 148, C2) + carSide(258, 144) +
    FT(170, 188, "oda + vissza = a távolság kétszerese", MUT),
    "Minél később jön a visszhang, annál messzebb van a tárgy.");

  var FIG_SIREN = fig(190, "Haladó autó körül elöl sűrűbbek, hátul ritkábbak a hullámok",
    [[150, 72], [164, 54], [178, 36], [192, 18]].map(function (c) { return '<circle cx="' + c[0] + '" cy="88" r="' + c[1] + '" style="fill:none;stroke:' + C1 + ';stroke-width:2.5"/>'; }).join("") +
    '<rect x="188" y="80" width="30" height="16" rx="4" style="fill:var(--surface);stroke:var(--text);stroke-width:2.5"/>' +
    FA(238, 88, 290, 88, "var(--text)") + FT(290, 76, "halad", MUT) +
    FT(270, 130, "elöl sűrű", BOLD) + FT(270, 147, "magasabb hang", "") + FT(40, 130, "hátul ritka", BOLD) + FT(46, 147, "mélyebb hang", "") +
    FT(170, 182, "a körök a sziréna egymás utáni hullámai", MUT),
    "A mozgó forrás előtt összetorlódnak, mögötte széthúzódnak a hullámok.");

  var FIG_CELL = fig(216, "Fotocella: légüres üvegcső, a fény elektronokat üt ki a katódból, az anód összegyűjti őket, az áramkörben áram folyik",
    FR(56, 34, 228, 88, "var(--text)", "var(--surface)", 40) + FT(170, 22, "légüres üvegcső", MUT) +
    FL("92,54 92,102", C2, 8) + FL("248,54 248,102", "var(--text)", 4) +
    FT(48, 82, "katód", BOLD + "fill:" + C2, "end") + FT(292, 82, "anód", BOLD, "start") +
    FA(190, 42, 104, 66, "var(--warn)") + FA(196, 54, 104, 80, "var(--warn)") + FT(206, 56, "fény", BOLD, "start") +
    [[120, 92], [152, 88], [184, 94], [214, 88]].map(function (p) { return FC(p[0], p[1], 5, C1, C1); }).join("") + FA(122, 110, 226, 110, C1) +
    FL("92,102 92,170 148,170") + FL("158,170 206,170") + FL("248,102 248,170 236,170") +
    FL("148,162 148,178", "var(--text)", 5) + FL("158,155 158,185") + FT(138, 192, "−", BOLD) + FT(168, 192, "+", BOLD) +
    FC(221, 170, 15, C3) + FT(221, 175, "A", BOLD) + FT(153, 210, "feszültségforrás", MUT) + FT(256, 206, "árammérő", MUT, "start"),
    "A kék pontok a kiütött elektronok. Az anód azért vonzza őket, mert pozitív.");

  var FIG_LDR = fig(170, "Balra sötétben kevés szabad töltéshordozó, nagy ellenállás. Jobbra fényben sok, kis ellenállás",
    FT(84, 16, "sötétben", BOLD) + FT(256, 16, "erős fényben", BOLD) +
    FR(16, 44, 136, 56, BR, "var(--surface)", 4) + FR(188, 44, 136, 56, C2, "var(--surface)", 4) +
    [[60, 76], [112, 66]].map(function (p) { return FC(p[0], p[1], 4, C1, C1); }).join("") +
    [[202, 60], [222, 82], [238, 62], [256, 86], [272, 64], [290, 84], [308, 66], [208, 90]].map(function (p) { return FC(p[0], p[1], 4, C1, C1); }).join("") +
    [[214, 70], [246, 76], [264, 92], [282, 74], [300, 92]].map(function (p) { return FC(p[0], p[1], 4, C2); }).join("") +
    FA(216, 22, 226, 40, "var(--warn)") + FA(250, 22, 260, 40, "var(--warn)") + FA(284, 22, 294, 40, "var(--warn)") +
    FT(84, 122, "R: MΩ nagyságrendű", "") + FT(256, 122, "R: néhány száz Ω –", "") + FT(256, 138, "néhány kΩ", "") +
    FC(66, 158, 4, C1, C1) + FT(76, 162, "elektron", MUT, "start") + FC(196, 158, 4, C2) + FT(206, 162, "lyuk", MUT, "start"),
    "A fény szabad töltéshordozókat kelt, ezért az anyag jobban vezet.");

  var FIG_PN = fig(196, "Fotodióda: a fény a pn-átmenetben elektron–lyuk párt kelt, a belső tér szétválasztja őket, a külső körben fényáram folyik",
    FR(40, 44, 100, 72, C2, "var(--surface)", 2) + FR(200, 44, 100, 72, C1, "var(--surface)", 2) + FR(140, 44, 60, 72, BR, "var(--soft)", 2) +
    FT(62, 64, "p", BOLD + "fill:" + C2) + FT(278, 64, "n", BOLD + "fill:" + C1) +
    FA(150, 12, 160, 40, "var(--warn)") + FA(172, 12, 182, 40, "var(--warn)") + FT(192, 24, "fény", BOLD, "start") +
    FC(158, 84, 6, C2) + FA(148, 84, 92, 84, C2) + FT(92, 104, "lyuk", "") +
    FC(182, 84, 6, C1, C1) + FA(192, 84, 246, 84, C1) + FT(244, 104, "elektron", "") +
    FT(170, 134, "pn-átmenet", MUT) +
    FL("40,80 18,80 18,164 150,164") + FL("190,164 322,164 322,80 300,80") + FC(170, 164, 18, C3) + FT(170, 169, "µA", BOLD) + FT(262, 184, "fényáram", ""),
    "Az átmenet belső tere kétfelé húzza a párt, ebből lesz a fényáram.");

  var FIG_PT = fig(150, "Balra fotodióda kis árammal, jobbra fototranzisztor sokszoros árammal",
    FT(84, 16, "fotodióda", BOLD) + FT(256, 16, "fototranzisztor", BOLD) + FL("170,6 170,146", "var(--border)", 2, "stroke-dasharray:4 4") +
    '<polygon points="66,58 102,58 84,86" style="fill:var(--surface);stroke:' + C1 + ';stroke-width:2.5"/>' + FL("66,86 102,86", C1, 3) + FL("84,34 84,58") + FL("84,86 84,112") +
    FA(34, 48, 58, 62, "var(--warn)") + FA(34, 66, 58, 80, "var(--warn)") + FT(84, 138, "kis áram (µA)", "") +
    FC(258, 72, 26, C2) + FL("246,56 246,88", C2, 4) + FL("246,66 268,50 268,30", C2, 3) + FL("246,78 268,94", C2, 3) + FA(256, 85.3, 268, 94, C2) + FL("268,94 268,114", C2, 3) +
    FA(198, 54, 222, 64, "var(--warn)") + FA(198, 74, 222, 82, "var(--warn)") + FT(256, 138, "kb. százszoros áram", ""),
    "A sárga nyíl a fény. A fototranzisztorban a fény veszi át a vezérlőáram szerepét.");

  function specX(nm) { return 20 + (nm - 300) / 3; }
  function eye(nm) { return Math.exp(-Math.pow((nm - 555) / (nm < 555 ? 62 : 60), 2)); }
  var FIG_EYE = (function () {
    var p = [], n;
    for (n = 380; n <= 780; n += 5) p.push(X(n) + "," + (106 - 76 * eye(n)).toFixed(1));
    function X(v) { return (14 + (v - 380) * 0.78).toFixed(1); }
    return fig(200, "A látható fény színei 380 és 780 nanométer között, felette a szem érzékenységi görbéje 555 nanométeres csúccsal",
      gradStr("t02-gv", 380, 780) + FT(8, 14, "a szem érzékenysége", MUT, "start") +
      FL("150.5,30 150.5,136", BR, 1.5, "stroke-dasharray:4 4") + FT(330, 27, "csúcs: kb. 555 nm", BOLD, "end") + FT(330, 44, "(sárgászöld)", "", "end") +
      FL(p.join(" "), "var(--text)", 3) +
      '<rect x="14" y="112" width="312" height="24" style="fill:url(#t02-gv)"/>' +
      FT(14, 152, "380", "", "start") + FT(108, 152, "500", "") + FT(186, 152, "600", "") + FT(264, 152, "700", "") + FT(326, 152, "780 nm", "", "end") +
      FT(14, 174, "ibolya", BOLD, "start") + FT(82, 174, "kék", BOLD) + FT(130, 174, "zöld", BOLD) + FT(170, 174, "sárga", BOLD) + FL("195,157 195,181", BR, 1.5) + FT(195, 194, "narancs", BOLD) + FT(326, 174, "vörös", BOLD, "end"),
      "A görbe jellegre helyes. A színek fokozatosan mennek át egymásba, a feliratok helye közelítő.");
  })();

  var FIG_RANGE = fig(188, "Érzékenységi sávok: a szem 380–780 nm, a CdS fotoellenállás a láthatóban 500–600 nm körüli csúccsal, a szilícium fotodióda 400–1100 nm, 850–950 nm-es csúccsal",
    (function () {
      function bar(y, name, a, b, p0, p1, col, pk) {
        return FT(8, y - 5, name, BOLD, "start") + '<rect x="' + specX(a) + '" y="' + y + '" width="' + (b - a) / 3 + '" height="16" style="fill:var(--soft);stroke:' + col + ';stroke-width:2"/>' +
          '<rect x="' + specX(p0) + '" y="' + y + '" width="' + (p1 - p0) / 3 + '" height="16" style="fill:' + col + '"/>' + FT(332, y - 5, pk, "", "end");
      }
      return bar(22, "szem", 380, 780, 550, 560, C4, "csúcs kb. 555 nm") + bar(66, "CdS fotoellenállás", 380, 780, 500, 600, C2, "csúcs 500–600 nm") +
        bar(110, "Si fotodióda", 400, 1100, 850, 950, C1, "csúcs 850–950 nm") +
        FL("20,140 320,140", BR) + [400, 600, 800, 1000].map(function (v) { return FL(specX(v) + ",136 " + specX(v) + ",144", BR) + FT(specX(v), 160, String(v), ""); }).join("") + FT(334, 160, "nm", "", "end") +
        FL(specX(780) + ",168 " + specX(780) + ",186", BR, 1.5) + FT(specX(780) - 6, 182, "látható", MUT, "end") + FT(specX(780) + 6, 182, "infravörös", MUT, "start");
    })(),
    "A teli rész a legérzékenyebb sáv. A fotoellenállás szélső határai közelítők.");

  var FIG_MODES = fig(206, "Balra záróirányban előfeszített fotodióda: táp és árammérő. Jobbra fényelem: táp nélkül feszültséget ad",
    FT(84, 16, "záróirányú előfeszítés", BOLD) + FT(256, 16, "előfeszítés nélkül", BOLD) + FL("170,24 170,200", "var(--border)", 2, "stroke-dasharray:4 4") +
    FL("60,80 60,46 122,46 122,76") + FL("60,108 60,150 122,150 122,128") +
    '<polygon points="44,108 76,108 60,80" style="fill:var(--surface);stroke:' + C1 + ';stroke-width:2.5"/>' + FL("44,80 76,80", C1, 3) +
    FA(10, 76, 36, 88, "var(--warn)") + FA(10, 94, 36, 106, "var(--warn)") +
    FL("110,82 134,82") + FL("115,90 129,90", "var(--text)", 5) + FL("122,76 122,82") + FL("122,90 122,100") + FT(142, 82, "+", BOLD) + FT(142, 98, "−", BOLD) +
    FC(122, 114, 14, C3) + FT(122, 119, "A", BOLD) +
    FT(84, 176, "arányos fényáram, gyors", "") + FT(84, 194, "(mérés)", MUT) +
    FL("232,80 232,46 294,46 294,76") + FL("232,108 232,150 294,150 294,120") +
    '<polygon points="216,80 248,80 232,108" style="fill:var(--surface);stroke:' + C1 + ';stroke-width:2.5"/>' + FL("216,108 248,108", C1, 3) +
    FA(182, 76, 208, 88, "var(--warn)") + FA(182, 94, 208, 106, "var(--warn)") +
    FC(294, 98, 22, C3) + FT(294, 103, "V", BOLD) + FT(256, 176, "maga ad feszültséget", "") + FT(256, 194, "(fényelem, napelem)", MUT),
    "Ugyanaz az alkatrész, két használat.");

  var FIG_XG = fig(196, "Balra röntgen: az elektronok világából ered. Jobbra gamma: az atommagból ered",
    FT(84, 16, "röntgen", BOLD) + FT(256, 16, "gamma", BOLD) + FL("170,6 170,190", "var(--border)", 2, "stroke-dasharray:4 4") +
    [84, 256].map(function (x) { return FC(x, 84, 46, BR, "none") + FC(x, 84, 26, BR, "none") + FC(x, 84, 10, "var(--text)", x === 84 ? "var(--surface)" : C3); }).join("") +
    FC(84, 38, 6, C1, C1) + FC(58, 84, 6, C1) + FC(256, 130, 6, C1) + FC(256, 58, 6, C1) + FC(84, 58, 6, C1, "var(--surface)") +
    FA(84, 44, 84, 53, C1) + FL(sinePts(92, 156, 48, 5, 9), C3, 2.5) + FL(sinePts(268, 334, 84, 5, 5), C3, 2.5) +
    FT(84, 152, "forrás: elektronok", BOLD) + FT(84, 170, "elektronhéj, fékeződés", MUT) + FT(256, 152, "forrás: atommag", BOLD) + FT(256, 170, "magreakciók", MUT),
    "Nem a hullámhossz, hanem elsősorban a keletkezés helye különbözteti meg őket.");

  var FIG_LIMITS = fig(196, "Idődiagram: rövid adóimpulzusok ismétlődnek, köztük érkezik a visszhang. Az impulzus alatt nem vesz, a következő impulzusig kell megjönnie a visszhangnak",
    FL("8,110 330,110", BR) +
    '<rect x="20" y="50" width="34" height="60" style="fill:' + C1 + '"/><rect x="270" y="50" width="34" height="60" style="fill:' + C1 + '"/>' +
    FT(37, 42, "adás", BOLD) + FT(287, 42, "következő adás", BOLD, "middle") +
    '<rect x="150" y="84" width="34" height="26" style="fill:' + C2 + '"/>' + FT(167, 76, "visszhang", BOLD + "fill:" + C2) +
    FL("20,118 20,128 54,128 54,118", "var(--bad)") + FT(20, 146, "ekkor nem vesz:", "", "start") + FT(20, 162, "legkisebb távolság", BOLD, "start") +
    FL("54,118 54,124", BR) + FL("270,118 270,128 60,128 60,118", "var(--good)") + FT(330, 146, "eddig kell megjönnie:", "", "end") + FT(330, 162, "legnagyobb távolság", BOLD, "end") +
    FA(100, 184, 240, 184, BR) + FT(252, 189, "idő", MUT, "start"),
    "Az adás hossza alulról, a következő impulzus felülről korlátoz.");

  var FIG_TWICE = fig(230, "A kettes szorzó oka: az autó már eltolt frekvenciát kap, és mozgó forrásként veri vissza, ami még egyszer eltolja",
    dish(20, 56) + carSide(266, 52) + FW(48, 240, 56, 9, 24, C1) + FT(8, 20, "1. A jel az autóig", BOLD, "start") + FT(332, 20, "autó: „hall”", MUT, "end") + FT(8, 96, "Az autó a hullámokkal szembe megy, ezért", "", "start") + FT(8, 112, "sűrűbben kapja őket: + v · f₀/c.", "", "start") +
    FL("8,124 332,124", "var(--border)", 2) +
    dish(20, 172) + carSide(266, 168) + FW(48, 240, 172, 9, 16, C2) + FT(8, 142, "2. A jel vissza a radarig", BOLD, "start") + FT(332, 142, "autó: „ad”", MUT, "end") + FT(8, 208, "Visszaverőként mozgó forrás, ez még egyszer", "", "start") + FT(8, 224, "sűríti a hullámokat: + v · f₀/c.", "", "start"),
    "Két eltolódás adódik össze. A hullámok sűrűsödése erősen eltúlzott.");

  // small icons
  var IC_CELL = icon(FR(6, 14, 48, 32, "var(--text)", "var(--surface)", 16) + FL("18,22 18,38", C2, 5) + FL("44,22 44,38", "var(--text)", 3) + FC(27, 30, 3, C1, C1) + FC(35, 30, 3, C1, C1));
  var IC_LDR = icon(FL("4,36 14,36") + FR(14, 27, 32, 18, C2, "var(--surface)", 2) + FL("46,36 56,36") + FA(16, 6, 24, 22, "var(--warn)") + FA(30, 6, 38, 22, "var(--warn)"));
  var IC_PD = icon(FL("4,38 20,38") + '<polygon points="20,26 20,50 40,38" style="fill:var(--surface);stroke:var(--sig1);stroke-width:3"/>' + FL("40,26 40,50", C1, 3) + FL("40,38 56,38") + FA(16, 4, 24, 20, "var(--warn)") + FA(30, 4, 38, 20, "var(--warn)"));
  var IC_PTR = icon(FC(34, 32, 20, C4) + FL("26,20 26,44", C4, 4) + FL("26,28 42,16 42,4", C4, 3) + FL("26,36 42,48 42,58", C4, 3) + FA(2, 18, 13, 25, "var(--warn)") + FA(2, 32, 13, 39, "var(--warn)"));

  // ---------------------------------------------------------------- widget: spectrum explorer
  // lambda in metres: from / to are the rounded band limits; ex is the start position of the band button.
  var BANDS = [
    { n: "rádió", c: "sig1", from: 1e3, to: 1, ex: 100, ion: "nem", p: "nagy a hatótávja, és jól megkerüli az akadályokat", u: "műsorszórás" },
    { n: "mikrohullám", c: "sig4", from: 1, to: 1e-3, ex: 0.0124, ion: "nem", p: "jól irányítható, a vizet melegíti", u: "radar, Wi-Fi, mobil, műhold, mikrosütő" },
    { n: "infravörös", c: "sig2", from: 1e-3, to: 780e-9, ex: 1e-5, ion: "nem", p: "hősugárzásként is ismerjük", u: "hőmérés, távirányító, optikai szál" },
    { n: "látható", c: "good", from: 780e-9, to: 380e-9, ex: 555e-9, ion: "nem", p: "a szem érzékeli", u: "látás, kamera, fényérzékelők" },
    { n: "ultraibolya", c: "sig3", from: 380e-9, to: 1e-8, ex: 250e-9, ion: "csak a legrövidebb hullámú része", p: "kémiai hatása van, fluoreszcenciát kelt, károsítja a bőrt", u: "fertőtlenítés" },
    { n: "röntgen", c: "sig1", from: 1e-8, to: 1e-11, ex: 5e-10, ion: "igen", p: "áthatol a lágy szöveten", u: "orvosi kép, anyagvizsgálat" },
    { n: "gamma", c: "sig2", from: 1e-11, to: 1e-13, ex: 5e-13, ion: "igen", p: "atommagból ered, nagyon nagy az áthatolása", u: "sugárkezelés, anyagvizsgálat" }
  ];
  function lg(v) { return Math.log(v) / Math.LN10; }
  function bandOf(l) { for (var i = 0; i < BANDS.length; i++) if (l > BANDS[i].to * (1 - 1e-9)) return i; return BANDS.length - 1; }
  function sig3(v) { // three significant digits, decimal comma
    var d = Math.max(0, 2 - Math.floor(lg(v) + 1e-9));
    return num(Number(v.toPrecision(3)), Math.min(d, 2));
  }
  function unit(v, list) { for (var i = 0; i < list.length; i++) if (v >= list[i][0] * 0.9995) return sig3(v / list[i][0]) + " " + list[i][1]; return sig3(v / list[list.length - 1][0]) + " " + list[list.length - 1][1]; }
  function fmtLen(l) {
    if (l < 0.9995e-6) { var n = Number((l * 1e9).toPrecision(3)); return num(n, 8).replace(/,?0+$/, "") + " nm"; } // same unit as in the tables
    return unit(l, [[1e3, "km"], [1, "m"], [1e-2, "cm"], [1e-3, "mm"], [1e-6, "µm"]]);
  }
  function fmtHz(f) { return unit(f, [[1e18, "EHz"], [1e15, "PHz"], [1e12, "THz"], [1e9, "GHz"], [1e6, "MHz"], [1e3, "kHz"]]); }
  function fmtEv(e) { return unit(e, [[1e6, "MeV"], [1e3, "keV"], [1, "eV"], [1e-3, "meV"], [1e-6, "µeV"], [1e-9, "neV"]]); }
  function fmtNm(l) { return Math.round(l * 1e9) + " nm"; }
  function waveData(l) { return { f: LIGHT / l, e: photonEv(l * 1e9), band: bandOf(l) }; }

  function spectrumWidget(el, ctx) {
    var r = root(el), lam = 555e-9;
    r.appendChild(h("p", { class: "t02-lab", text: "Válassz tartományt, vagy húzd végig a csúszkát!" }));
    var bs = BANDS.map(function (b) { return btn(b.n, function () { touch(ctx); set(b.ex); }); });
    r.appendChild(h("div", { class: "t02-cols", style: "grid-template-columns:repeat(auto-fit,minmax(100px,1fr))" }, bs));
    function X(l) { return 10 + (3 - lg(l)) * 20; } // 1 km .. 0.1 pm, 16 decades
    var svg = sv("svg", { viewBox: "0 0 340 304", role: "img", "aria-label": "Az elektromágneses spektrum logaritmikus skálán, alatta a látható rész kinagyítva" });
    // chirp: the drawn wavelength shrinks along the scale (illustration only)
    var ph = 0, cp = [];
    for (var x = 10; x <= 330; x += 0.8) { ph += 0.8 * 2 * Math.PI / (70 * Math.pow(0.055, (x - 10) / 320)); cp.push(x.toFixed(1) + "," + (26 - 13 * Math.sin(ph)).toFixed(1)); }
    svg.appendChild(sv("polyline", { points: cp.join(" "), style: "fill:none;stroke:var(--muted);stroke-width:1.5" }));
    var rows = [62, 80, 62, 0, 80, 62, 80];
    var rects = BANDS.map(function (b, i) {
      var a = X(b.from), z = X(b.to), m = (a + z) / 2;
      var q = sv("rect", { x: a, y: 88, width: z - a, height: 30, style: "fill:var(--" + b.c + ")" });
      q.addEventListener("click", function () { touch(ctx); set(b.ex); });
      q.style.cursor = "pointer";
      svg.appendChild(q);
      if (rows[i]) {
        svg.appendChild(txt(i === 4 ? m + 2 : m, rows[i], b.n, "t02-b"));
        if (rows[i] === 62) svg.appendChild(sv("line", { x1: m, x2: m, y1: 66, y2: 88, style: "stroke:var(--border);stroke-width:1.5" }));
      }
      return q;
    });
    [[1e3, "1 km"], [1, "1 m"], [1e-3, "1 mm"], [1e-6, "1 µm"], [1e-9, "1 nm"], [1e-12, "1 pm"]].forEach(function (t, i) {
      svg.appendChild(sv("line", { x1: X(t[0]), x2: X(t[0]), y1: 118, y2: 125, style: "stroke:var(--muted);stroke-width:1.5" }));
      svg.appendChild(txt(i ? X(t[0]) : 4, 138, t[1], "t02-sm", i ? "middle" : "start"));
    });
    // zoom on the visible band; longer waves on the left, as on the main scale
    var zx = function (nm) { return 14 + (780 - nm) * 0.78; };
    var defs = sv("defs"), g = sv("linearGradient", { id: "t02-gw" });
    stops(780, 380).forEach(function (s) { g.appendChild(sv("stop", { offset: s[0], style: "stop-color:" + s[1] })); });
    defs.appendChild(g); svg.appendChild(defs);
    svg.appendChild(sv("path", { d: "M" + X(780e-9) + " 118 L14 196 H326 L" + X(380e-9) + " 118 Z", style: "fill:var(--soft);stroke:none" }));
    svg.appendChild(txt(170, 164, "a látható rész nagyítva", "t02-b"));
    ["vörös|700", "narancs|612", "zöld|530", "ibolya|402"].forEach(function (s) { s = s.split("|"); svg.appendChild(txt(zx(+s[1]), 189, s[0], "")); });
    svg.appendChild(sv("rect", { x: 14, y: 196, width: 312, height: 30, style: "fill:url(#t02-gw)" }));
    ["sárga|580", "kék|465"].forEach(function (s) { s = s.split("|"); svg.appendChild(txt(zx(+s[1]), 243, s[0], "")); });
    svg.appendChild(txt(14, 243, "780 nm", "t02-sm", "start")); svg.appendChild(txt(326, 243, "380 nm", "t02-sm", "end"));
    svg.appendChild(txt(4, 270, "← hosszabb hullám", "t02-sm", "start")); svg.appendChild(txt(336, 270, "nagyobb energia →", "t02-sm", "end"));
    var mk = sv("path", { style: "fill:none;stroke:var(--text);stroke-width:3" }), mz = sv("path", { style: "fill:none;stroke:var(--text);stroke-width:3" });
    addKids(svg, [mk, mz]);
    var big = txt(170, 296, "", "t02-b");
    svg.appendChild(big);
    r.appendChild(svg);
    var s1 = slider(ctx, "Hullámhossz", 0, 16, 0.02, 0, function (v) { return fmtLen(Math.pow(10, 3 - v)); }, function (v) { lam = Math.pow(10, 3 - v); draw(); });
    var s2 = slider(ctx, "A látható részen belül", 0, 400, 5, 225, function (v) { return (780 - v) + " nm"; }, function (v) { lam = (780 - v) * 1e-9; s1.set(3 - lg(lam)); draw(); });
    var off = h("p", { class: "t02-note", text: "A finom csúszka a látható tartományban jelenik meg. Válaszd a „látható” gombot!" });
    addKids(r, [s1.el, s2.el, off]);
    var out = h("div", { class: "t02-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t02-note", text: "Logaritmikus skála: egy-egy osztás ezerszeres különbség. A felső hullámvonal csak szemléltet. A tartományok határai kerekítettek, a színek közelítők, és fokozatosan mennek át egymásba." }));
    function set(l) { lam = l; draw(); }
    function draw() {
      var d = waveData(lam), b = BANDS[d.band], vis = d.band === 3, nm = lam * 1e9;
      s1.set(3 - lg(lam));
      if (vis) s2.set(Math.min(400, Math.max(0, Math.round(780 - nm))));
      s2.el.style.display = vis ? "" : "none"; off.style.display = vis ? "none" : "";
      bs.forEach(function (q, i) { press(q, i === d.band); });
      rects.forEach(function (q, i) { q.style.opacity = i === d.band ? 1 : 0.45; });
      var x = X(lam);
      mk.setAttribute("d", "M" + x + " 84 V122 M" + (x - 5) + " 84 H" + (x + 5) + " M" + (x - 5) + " 122 H" + (x + 5));
      mz.style.display = vis ? "" : "none";
      if (vis) { x = zx(nm); mz.setAttribute("d", "M" + x + " 193 V229 M" + (x - 5) + " 193 H" + (x + 5) + " M" + (x - 5) + " 229 H" + (x + 5)); }
      var ls = vis ? fmtNm(lam) : fmtLen(lam);
      big.textContent = b.n + ": " + ls;
      clear(out);
      out.appendChild(h("p", { class: "t02-lab", text: b.n.charAt(0).toUpperCase() + b.n.slice(1) + (vis && Math.abs(nm - 555) < 3 ? " (itt a legérzékenyebb a szem)" : "") }));
      out.appendChild(h("dl", {}, [["Hullámhossz", ls], ["Frekvencia", fmtHz(d.f)], ["Fotonenergia", fmtEv(d.e)], ["Tulajdonság", b.p], ["Használat", b.u], ["Ionizáló?", b.ion]].reduce(function (a, q) {
        return a.concat([h("dt", { text: q[0] }), h("dd", { text: q[1] })]);
      }, [])));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget: light sensor comparison
  // Idealised example curves; end points follow the orders of magnitude of the source.
  function ldrOhm(p) { return 1e6 / (1 + 999 * Math.pow(p / 100, 0.8)); }    // 1 MΩ dark, 1 kΩ bright
  function pdAmp(p) { return 10e-6 * p / 100; }                              // proportional, 10 µA at full light
  function ptAmp(p) { return 1e-3 * Math.pow(p / 100, 1.2); }                // about 100x at full light, slightly bent
  function fmtOhm(v) { return v >= 999500 ? num(v / 1e6, 0) + " MΩ" : num(Number((v / 1000).toPrecision(2)), v < 9950 ? 1 : 0) + " kΩ"; }
  function fmtAmp(a) { var u = a * 1e6; return u === 0 ? "0" : u >= 999.5 ? num(u / 1000, 0) + " mA" : num(Number(u.toPrecision(2)), u < 9.95 ? 1 : 0) + " µA"; }
  // Flash response: first-order step up at t0, down at t0+w. Times in seconds.
  var FL_LONG = { n: "Hosszú villanás: 200 ms", T: 0.5, t0: 0.1, w: 0.2, u: 1e3, un: "ms", d: 0 };
  var FL_SHORT = { n: "Rövid villanás: 20 µs", T: 1e-4, t0: 2e-5, w: 2e-5, u: 1e6, un: "µs", d: 0 };
  var TAU = [1e-7, 5e-6, 4e-2]; // photodiode, phototransistor, photoresistor (examples)
  function resp(t, m, tau) {
    if (t <= m.t0) return 0;
    if (t <= m.t0 + m.w) return 1 - Math.exp(-(t - m.t0) / tau);
    return (1 - Math.exp(-m.w / tau)) * Math.exp(-(t - m.t0 - m.w) / tau);
  }

  function sensorWidget(el, ctx) {
    var r = root(el), tab = 0, L = 40, mode = FL_LONG, q = 1, raf = 0, last = 0;
    var tb = ["1. Fényerősség", "2. Villanás"].map(function (n, i) { return btn(n, function () { touch(ctx); stop(); tab = i; show(); }); });
    r.appendChild(h("div", { class: "t02-cols" }, tb));
    var A = h("div"), B = h("div");
    addKids(r, [A, B]);

    // --- tab 1: static curves
    var sL = slider(ctx, "Fény", 0, 100, 1, L, function (v) { return v === 0 ? "sötét (0 %)" : v === 100 ? "erős fény (100 %)" : v + " %"; }, function (v) { L = v; drawA(); });
    A.appendChild(sL.el);
    var sa = sv("svg", { viewBox: "0 0 340 330", role: "img", "aria-label": "A három fényérzékelő jele a fény függvényében, mindegyik saját tengellyel" });
    A.appendChild(sa);
    var lamp = sv("rect", { x: 178, y: 6, width: 150, height: 16, rx: 4, style: "fill:var(--warn);stroke:var(--border);stroke-width:1.5" });
    addKids(sa, [txt(6, 19, "ennyi fény éri őket", "t02-sm", "start"), sv("rect", { x: 178, y: 6, width: 150, height: 16, rx: 4, style: "fill:var(--surface);stroke:var(--border);stroke-width:1.5" }), lamp]);
    var ROWS = [
      { n: "fotoellenállás", cl: "t02-c2", c: "sig2", d: "R csökken", f: function (p) { return (lg(ldrOhm(p)) - 3) / 3; }, v: function (p) { return "R = kb. " + fmtOhm(ldrOhm(p)); }, hi: "1 MΩ", lo: "1 kΩ" },
      { n: "fotodióda", cl: "t02-c1", c: "sig1", d: "arányos, kis áram", f: function (p) { return pdAmp(p) / 1e-5; }, v: function (p) { return "I = " + fmtAmp(pdAmp(p)); }, hi: "10 µA", lo: "0" },
      { n: "fototranzisztor", cl: "t02-c4", c: "sig4", d: "nagyobb áram", f: function (p) { return ptAmp(p) / 1e-3; }, v: function (p) { var a = ptAmp(p); return "I = " + (a ? "kb. " : "") + fmtAmp(a); }, hi: "1 mA", lo: "0" }
    ];
    function gx(p) { return 178 + p * 1.5; }
    var live = ROWS.map(function (o, i) {
      var y0 = 34 + i * 88, H = 62, pts = [];
      for (var p = 0; p <= 100; p += p < 10 ? 0.5 : 2) pts.push(gx(p).toFixed(1) + "," + (y0 + H - H * o.f(p)).toFixed(1));
      var val = txt(6, y0 + 32, "", "t02-b", "start"), dot = sv("circle", { r: 6, style: "fill:var(--" + o.c + ");stroke:var(--surface);stroke-width:2" });
      addKids(sa, [sv("rect", { x: 178, y: y0, width: 150, height: H, style: "fill:var(--surface);stroke:var(--border);stroke-width:1.5" }),
        txt(6, y0 + 12, o.n, o.cl, "start"), val, txt(6, y0 + 52, o.d, "t02-sm", "start"),
        txt(173, y0 + 12, o.hi, "t02-sm", "end"), txt(173, y0 + H, o.lo, "t02-sm", "end"),
        i === 0 ? txt(322, y0 + 15, "log. tengely", "t02-sm", "end") : null,
        sv("polyline", { points: pts.join(" "), style: "fill:none;stroke:var(--" + o.c + ");stroke-width:3" }), dot]);
      return function () { val.textContent = o.v(L); dot.setAttribute("cx", gx(L)); dot.setAttribute("cy", y0 + H - H * o.f(L)); };
    });
    addKids(sa, [txt(178, 308, "sötét", "t02-sm", "start"), txt(328, 308, "erős fény", "t02-sm", "end")]);
    var outA = h("div", { class: "t02-box", "aria-live": "polite" });
    A.appendChild(outA);
    A.appendChild(h("p", { class: "t02-note", text: "A görbék jellegre helyesek, a számok kerek példaértékek. A valódi alkatrészek nagyságrendje: fotoellenállás sötétben MΩ, erős fényben néhány száz Ω – néhány kΩ; a fotodióda árama µA; a fototranzisztoré ennek nagyságrendileg százszorosa." }));
    function drawA() {
      lamp.setAttribute("width", Math.max(0.1, 1.5 * L));
      live.forEach(function (f) { f(); });
      outA.textContent = L === 0 ? "Sötétben a fotoellenállás ellenállása nagy, a fotodiódában és a fototranzisztorban ezen az idealizált ábrán nem folyik áram."
        : L < 50 ? "A fotoellenállás már kevés fénynél is sokat esett: a görbéje nem egyenes. A fotodióda árama viszont a fénnyel arányosan nő."
        : "A fotodióda árama most is kicsi, erősíteni kell. A fototranzisztoré sokszoros, de a görbéje kissé hajlik.";
    }

    // --- tab 2: flash
    var mb = [FL_LONG, FL_SHORT].map(function (m) { return btn(nb(m.n), function () { touch(ctx); stop(); mode = m; q = 1; drawB(); }); });
    B.appendChild(h("div", { class: "t02-cols" }, mb));
    var sb = sv("svg", { viewBox: "0 0 340 300", role: "img", "aria-label": "Fényvillanás és a három érzékelő válasza az időben" });
    B.appendChild(sb);
    var sT = slider(ctx, "Idő", 0, 100, 1, 100, function (v) { return num(v / 100 * mode.T * mode.u, mode.d) + " " + mode.un; }, function (v) { stop(); q = v / 100; drawB(); });
    B.appendChild(sT.el);
    var bP = btn("", function () {
      touch(ctx);
      if (raf) stop();
      else if (ctx.reducedMotion) q = q >= 1 ? 0 : Math.min(1, Math.round(q * 10 + 1) / 10);
      else { if (q >= 1) q = 0; raf = requestAnimationFrame(frame); }
      drawB();
    });
    B.appendChild(row([bP, btn("↺ Az elejére", function () { touch(ctx); stop(); q = 0; drawB(); })]));
    var outB = h("div", { class: "t02-box", "aria-live": "polite" }), msg = "";
    B.appendChild(outB);
    B.appendChild(h("p", { class: "t02-note", text: "Idealizált, jellegre helyes válaszok. Példaértékek a reagálás idejére: fotodióda 0,1 µs, fototranzisztor 5 µs, fotoellenállás 40 ms. A lejátszás a hosszú villanást hatszor, a rövidet 30 000-szer lassítva mutatja." }));
    function bx(t) { return 12 + t / mode.T * 316; }
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) {
      if (last) q = Math.min(1, q + (ts - last) / 3000);
      last = ts;
      if (q >= 1) stop(); else raf = requestAnimationFrame(frame);
      drawB();
    }
    function drawB() {
      mb.forEach(function (b, i) { press(b, (i ? FL_SHORT : FL_LONG) === mode); });
      sT.set(q * 100);
      bP.textContent = ctx.reducedMotion ? (q >= 1 ? "Vissza az elejére" : "Lépés: +10 %") : raf ? "⏸ Szünet" : q >= 1 ? "▶ Lejátszás elölről" : q > 0 ? "▶ Folytatás" : "▶ Lejátszás";
      clear(sb);
      var t = q * mode.T;
      [["fény", "t02-b", "var(--warn)", 0], ["fotodióda", "t02-c1", "var(--sig1)", TAU[0]], ["fototranzisztor", "t02-c4", "var(--sig4)", TAU[1]], ["fotoellenállás (vezetőképesség)", "t02-c2", "var(--sig2)", TAU[2]]].forEach(function (o, i) {
        var y = 58 + i * 68, H = 40, p = [], k, n = 400;
        for (k = 0; k <= n; k++) {
          var tt = t * k / n, v = o[3] ? resp(tt, mode, o[3]) : (tt > mode.t0 && tt <= mode.t0 + mode.w ? 1 : 0);
          p.push(bx(tt).toFixed(1) + "," + (y - H * v).toFixed(1));
        }
        addKids(sb, [txt(12, y - H - 4, o[0], o[1], "start"), sv("line", { x1: 12, x2: 328, y1: y, y2: y, style: "stroke:var(--border);stroke-width:1.5" }),
          sv("polyline", { points: p.join(" "), style: "fill:none;stroke-width:3;stroke-linejoin:round;stroke:" + o[2] })]);
      });
      sb.appendChild(sv("line", { x1: bx(t), x2: bx(t), y1: 18, y2: 266, style: "stroke:var(--muted);stroke-width:1.5;stroke-dasharray:3 4" }));
      addKids(sb, [txt(12, 284, "0", "t02-sm", "start"), txt(170, 284, "idő", "t02-sm"), txt(328, 284, num(mode.T * mode.u, 0) + " " + mode.un, "t02-sm", "end")]);
      var m = t <= mode.t0 ? "Még sötét van, mindhárom jel nulla."
        : mode === FL_LONG ? (t <= mode.t0 + mode.w ? "A fotodióda és a fototranzisztor jele ezen a skálán azonnal ugrik, a fotoellenállásé lassan kúszik felfelé." : "A fény megszűnt. A fotoellenállás még jó ideig „emlékszik” rá, a másik kettő már sötétet jelez.")
        : (t <= mode.t0 + mode.w ? "A fotodióda jele szinte együtt ugrik a fénnyel. A fototranzisztoré lekerekedik, a fotoellenállásé alig mozdul." : "A villanás véget ért. A fotodióda szögletesen adta vissza, a fototranzisztor elkenve, a fotoellenállás gyakorlatilag nem vette észre.");
      if (m !== msg) { msg = m; outB.textContent = m; }
    }
    function show() {
      tb.forEach(function (b, i) { press(b, i === tab); });
      A.style.display = tab ? "none" : ""; B.style.display = tab ? "" : "none";
      if (tab) drawB(); else drawA();
    }
    show();
    return stop;
  }

  // ---------------------------------------------------------------- widget: photoelectric effect
  var WORK = 2; // eV, round example value
  function emits(nm) { return photonEv(nm) >= WORK - 1e-9; }

  function photoWidget(el, ctx) {
    var r = root(el), nm = 450, I = 60, T = 0.35, raf = 0, last = 0;
    var svg = sv("svg", { viewBox: "0 0 340 296", role: "img", "aria-label": "Fotocella: a fény a katódra esik, a kilépő elektronok az anódhoz repülnek" });
    r.appendChild(svg);
    function line(d, w, c) { var e = sv("path", { d: d, style: "fill:none;stroke-width:" + (w || 2) + ";stroke:" + (c || "var(--text)") }); svg.appendChild(e); return e; }
    svg.appendChild(sv("rect", { x: 34, y: 34, width: 272, height: 108, rx: 44, style: "fill:var(--surface);stroke:var(--text);stroke-width:2" }));
    line("M66 58 V120", 9, "var(--sig2)"); line("M274 58 V120", 4);
    line("M66 120 V186 H124 M134 186 H200 M252 186 H274 V120");
    line("M124 178 V194", 5); line("M134 171 V201");
    addKids(svg, [txt(6, 22, "katód (−)", "t02-c2", "start"), txt(334, 22, "anód (+)", "t02-b", "end"), txt(114, 211, "−", "t02-b"), txt(144, 211, "+", "t02-b"),
      sv("circle", { cx: 226, cy: 186, r: 26, style: "fill:var(--surface);stroke:var(--sig3);stroke-width:3" })]);
    var am = txt(226, 191, "", "t02-b"), layer = sv("g");
    addKids(svg, [am, txt(195, 178, "áram", "t02-sm", "end"), layer]);
    // energy bars: 32 units per eV
    svg.appendChild(txt(6, 246, "foton energiája", "", "start")); svg.appendChild(txt(6, 276, "kilépési munka", "", "start"));
    var be = sv("rect", { x: 112, y: 233, height: 16 }), te = txt(0, 246, "", "t02-b", "start");
    addKids(svg, [be, te, sv("rect", { x: 112, y: 263, width: 32 * WORK, height: 16, style: "fill:var(--sig2)" }), txt(112 + 32 * WORK + 6, 276, "W = 2 eV (példa)", "t02-b", "start")]);
    line("M" + (112 + 32 * WORK) + " 226 V284", 2, "var(--text)").setAttribute("stroke-dasharray", "4 3");
    function kind(v) { return v < 380 ? "ultraibolya" : v <= 780 ? "látható" : "infravörös"; }
    var sN = slider(ctx, "Hullámhossz", 250, 1000, 10, nm, function (v) { return v + " nm (" + kind(v) + ")"; }, function (v) { nm = v; draw(); });
    var sI = slider(ctx, "Fényerősség", 0, 100, 10, I, function (v) { return v ? v + " %" : "0 % (sötét)"; }, function (v) { I = v; draw(); });
    addKids(r, [sN.el, sI.el]);
    var bP = btn("", function () { touch(ctx); if (raf) stop(); else raf = requestAnimationFrame(frame); draw(); });
    var bS = btn("Léptetés", function () { touch(ctx); stop(); T += 0.12; draw(); });
    r.appendChild(row([ctx.reducedMotion ? null : bP, bS, btn("↺ Alaphelyzet", function () { touch(ctx); stop(); nm = 450; I = 60; T = 0.35; sN.set(nm); sI.set(I); draw(); })]));
    r.appendChild(row([btn("Próba: 450 nm, gyenge fény", function () { touch(ctx); go(450, 20); }), btn("Próba: 700 nm, teljes fényerő", function () { touch(ctx); go(700, 100); })]));
    var out = h("div", { class: "t02-box", "aria-live": "polite" }), msg = "";
    r.appendChild(out);
    r.appendChild(h("p", { class: "t02-note", text: "W = 2 eV kerek példaérték, a valódi érték a katód anyagától függ. Az áram a legnagyobb fényerőhöz viszonyított arány, adott hullámhosszon. A részecskék mérete, száma és sebessége csak szemléltet; az ábra nem mutatja, hogy a küszöb felett az áram a hullámhossztól is függ." }));
    function go(a, b) { nm = a; I = b; sN.set(a); sI.set(b); draw(); }
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) { if (last) T += (ts - last) / 1000 * 0.55; last = ts; raf = requestAnimationFrame(frame); draw(); }
    function draw() {
      var e = photonEv(nm), ok = emits(nm), n = Math.round(I / 10), on = ok && n > 0, i, u;
      var col = nm < 380 ? "var(--sig3)" : nm > 780 ? "var(--bad)" : rgb(nm);
      bP.textContent = raf ? "⏸ Szünet" : "▶ Indítás";
      clear(layer);
      for (i = 0; i < n; i++) { // photons: from upper right down to the cathode
        u = (T * 1.3 + i / n) % 1;
        var ty = 66 + (i * 37 % 50), x0 = 216, y0 = -14, px = x0 + (72 - x0) * u, py = y0 + (ty - y0) * u, a = Math.atan2(ty - y0, 72 - x0) * 180 / Math.PI;
        if (py > 4) layer.appendChild(sv("path", { d: "M-20 0 q2.5 -6 5 0 t5 0 t5 0 t5 0", transform: "translate(" + px.toFixed(1) + " " + py.toFixed(1) + ") rotate(" + a.toFixed(1) + ")", style: "fill:none;stroke-width:2.5;stroke:" + col }));
      }
      if (on) for (i = 0; i < n; i++) {
        u = (T + i / n) % 1;
        layer.appendChild(sv("circle", { cx: (74 + 196 * u).toFixed(1), cy: 66 + (i * 23 % 52), r: 4.5, style: "fill:var(--sig1);stroke:var(--surface);stroke-width:1" }));
      }
      layer.appendChild(txt(226, 22, "fény", "t02-b", "start"));
      am.textContent = (on ? I : 0) + " %";
      be.setAttribute("width", 32 * e); be.setAttribute("style", "fill:" + (ok ? "var(--good)" : "var(--bad)"));
      te.textContent = num(e, 2) + " eV"; te.setAttribute("x", Math.max(112 + 32 * e + 6, 112 + 32 * WORK + 6));
      var m = n === 0 ? "Nincs fény, nincs áram."
        : on ? "A foton energiája eléri a kilépési munkát: elektronok lépnek ki. Több fény több elektront, nagyobb áramot ad."
        : "A foton energiája kevés: egyetlen elektron sem lép ki." + (I >= 100 ? " Teljes fényerőnél sem folyik áram." : " Növeld a fényerősséget: ettől sem indul el az áram.");
      if (m !== msg) { msg = m; clear(out); out.appendChild(h("p", { class: on ? "t02-ok" : "t02-no", text: m })); out.appendChild(h("p", { text: "A példaérték határhullámhossza: 1240 / 2 = 620 nm. Ennél hosszabb hullámmal ez a katód nem működik." })); }
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: pulse radar
  function echoUs(km) { return 2 * km * 1000 / LIGHT * 1e6; }

  function radarWidget(el, ctx) {
    var r = root(el), D = 9, q = ctx.reducedMotion ? 1 : 0, raf = 0, last = 0;
    var svg = sv("svg", { viewBox: "0 0 340 216", role: "img", "aria-label": "Radarimpulzus útja a céltárgyig és vissza, alatta időtengely" });
    r.appendChild(svg);
    var sD = slider(ctx, "A céltárgy távolsága", 1.5, 15, 0.5, D, function (v) { return num(v, 1) + " km"; }, function (v) { stop(); D = v; draw(); });
    var sT = slider(ctx, "Eltelt idő", 0, 100, 1, q * 100, function (v) { return num(v / 100 * echoUs(D), 1) + " µs"; }, function (v) { stop(); q = v / 100; draw(); });
    addKids(r, [sD.el, sT.el]);
    var bP = btn("", function () {
      touch(ctx);
      if (raf) stop();
      else if (ctx.reducedMotion) q = q >= 1 ? 0 : Math.min(1, Math.floor(q * 4 + 1.001) / 4);
      else { if (q >= 1) q = 0; raf = requestAnimationFrame(frame); }
      draw();
    });
    r.appendChild(row([bP, btn("↺ Az elejére", function () { touch(ctx); stop(); q = 0; draw(); })]));
    var out = h("div", { class: "t02-box", "aria-live": "off" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t02-note", text: "A lejátszás kb. 50 000-szeres lassítás. A radar és a repülő mérete nem arányos a távolsággal." }));
    var g = sv("g"), XR = 42;
    function tx(us) { return 16 + us * 3; }
    svg.appendChild(sv("path", { d: "M42 40 Q14 62 42 84 M24 62 H42", style: "fill:none;stroke:var(--text);stroke-width:4" }));
    addKids(svg, [txt(32, 104, "radar", "t02-sm"), g]);
    svg.appendChild(sv("line", { x1: 16, x2: 316, y1: 184, y2: 184, style: "stroke:var(--muted);stroke-width:2" }));
    [0, 50, 100].forEach(function (v) { addKids(svg, [sv("line", { x1: tx(v), x2: tx(v), y1: 180, y2: 190, style: "stroke:var(--muted);stroke-width:2" }), txt(tx(v), 206, v + (v === 100 ? " µs" : ""), "t02-sm")]); });
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) {
      if (last) q = Math.min(1, q + (ts - last) / 1000 * 20 / echoUs(D));
      last = ts;
      if (q >= 1) stop(); else raf = requestAnimationFrame(frame);
      draw();
    }
    function draw() {
      var te = echoUs(D), t = q * te, back = q > 0.5, xt = XR + 24 + D / 15 * 226;
      sT.set(q * 100);
      bP.textContent = ctx.reducedMotion ? (q >= 1 ? "Vissza az elejére" : "Lépés: +negyed út") : raf ? "⏸ Szünet" : q >= 1 ? "▶ Új impulzus" : q > 0 ? "▶ Folytatás" : "▶ Impulzus indítása";
      clear(g);
      g.appendChild(sv("path", { d: "M" + (xt + 2) + " 62 q6 -7 14 -7 h20 l8 -12 h5 l-3 19 z", style: "fill:var(--surface);stroke:var(--text);stroke-width:2.5;stroke-linejoin:round" }));
      g.appendChild(sv("line", { x1: XR + 6, x2: xt, y1: 134, y2: 134, style: "stroke:var(--border);stroke-width:2" }));
      g.appendChild(txt(Math.max(98, (XR + 6 + xt) / 2), 128, "D = " + num(D, 1) + " km", "t02-b"));
      var px = XR + 6 + (xt - XR - 6) * (back ? 2 - 2 * q : 2 * q), c = back ? "var(--sig2)" : "var(--sig1)", s = back ? -1 : 1;
      if (q > 0 && q < 1) [0, 7, 14].forEach(function (o) {
        var x = px - s * o;
        if (x >= XR + 4 && x <= xt + 2) g.appendChild(sv("path", { d: "M" + x + " 48 Q" + (x + s * 7) + " 62 " + x + " 76", style: "fill:none;stroke-width:3.5;stroke:" + c }));
      });
      g.appendChild(txt(60, 22, q === 0 ? "indulásra kész" : q < 0.5 ? "a jel odafelé tart" : q === 0.5 ? "a jel eléri a tárgyat" : q < 1 ? "a visszhang visszafelé tart" : "a visszhang megérkezett", back ? "t02-c2" : "t02-c1", "start"));
      // timeline
      g.appendChild(sv("rect", { x: 14, y: 160, width: 5, height: 24, style: "fill:var(--sig1)" }));
      g.appendChild(txt(12, 154, "adás", "t02-c1", "start"));
      g.appendChild(sv("path", { d: "M" + tx(t) + " 158 V190", style: "stroke:var(--text);stroke-width:2;stroke-dasharray:3 3" }));
      if (q >= 1) {
        g.appendChild(sv("rect", { x: tx(te) - 2.5, y: 166, width: 5, height: 18, style: "fill:var(--sig2)" }));
        g.appendChild(txt(Math.min(300, Math.max(82, tx(te))), 154, "visszhang", "t02-c2"));
      }
      clear(out);
      out.appendChild(h("p", {}, ["Eltelt idő: ", h("strong", { text: num(t, 1) + " µs" }), ", a jel eddig ", h("strong", { text: num(t * 0.3, 1) + " km" }), " utat tett meg."]));
      out.appendChild(q >= 1 ? h("p", { class: "t02-ok", text: "D = c · t / 2 = 300 000 km/s · " + num(te, 1) + " µs / 2 = " + num(te * 0.15, 1) + " km" })
        : h("p", { text: back ? "A jel már visszafelé jön. A távolságot az érkezése pillanatában lehet kiszámolni." : "A radar az indulás óta méri az időt." }));
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: Doppler radar
  var F0 = 24.125e9; // Hz
  function dopplerHz(kmh, deg) { return 2 * kmh / 3.6 * Math.cos(deg * Math.PI / 180) * F0 / LIGHT; }

  function dopplerWidget(el, ctx) {
    var r = root(el), v = 100, a = 0, dir = 1, T = 0, raf = 0, last = 0;
    var bd = [["Közeledik", 1], ["Távolodik", -1]].map(function (d) { return btn(d[0], function () { touch(ctx); dir = d[1]; draw(); }); });
    r.appendChild(h("div", { class: "t02-cols" }, bd));
    var svg = sv("svg", { viewBox: "0 0 340 326", role: "img", "aria-label": "Radar és ferdén haladó jármű, alatta a kibocsátott és a visszavert hullám" });
    r.appendChild(svg);
    var sV = slider(ctx, "Sebesség", 0, 250, 5, v, function (x) { return x + " km/h"; }, function (x) { v = x; draw(); });
    var sA = slider(ctx, "Szög a sugár és a haladás között (α)", 0, 90, 5, a, function (x) { return x + "°"; }, function (x) { a = x; draw(); });
    addKids(r, [sV.el, sA.el]);
    var bP = btn("", function () { touch(ctx); if (raf) stop(); else raf = requestAnimationFrame(frame); draw(); });
    r.appendChild(row([ctx.reducedMotion ? null : bP, btn("Léptetés", function () { touch(ctx); stop(); T += 0.15; draw(); }),
      btn("↺ Alaphelyzet", function () { touch(ctx); stop(); v = 100; a = 0; dir = 1; T = 0; sV.set(v); sA.set(a); draw(); })]));
    var out = h("div", { class: "t02-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t02-note", text: "A rajzolt hullámok sűrűsödése erősen eltúlzott, csak az irányát mutatja: a valódi különbség 24 125 000 000 Hz-hez képest legfeljebb kb. 11 ezer Hz. A számok viszont a képlettel, f₀ = 24,125 GHz-cel készülnek." }));
    var g = sv("g"), CX = 224, CY = 124;
    addKids(svg, [sv("path", { d: "M34 104 Q12 124 34 144 M18 124 H34", style: "fill:none;stroke:var(--text);stroke-width:4" }), txt(26, 166, "radar", "t02-sm"),
      sv("line", { x1: 40, x2: 330, y1: CY, y2: CY, style: "stroke:var(--muted);stroke-width:1.5;stroke-dasharray:5 5" }), txt(46, 116, "radarsugár", "t02-sm", "start"), g]);
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) { if (last) T += (ts - last) / 1000 * 0.7; last = ts; raf = requestAnimationFrame(frame); draw(); }
    function arrow(x1, y1, x2, y2, c, w) {
      var l = Math.hypot(x2 - x1, y2 - y1);
      if (l < 4) return null;
      var k = Math.atan2(y2 - y1, x2 - x1), m = Math.min(11, l * 0.6);
      function p(d) { return (x2 - m * Math.cos(k + d)).toFixed(1) + " " + (y2 - m * Math.sin(k + d)).toFixed(1); }
      return sv("path", { d: "M" + x1 + " " + y1 + " L" + x2.toFixed(1) + " " + y2.toFixed(1) + " M" + p(0.5) + " L" + x2.toFixed(1) + " " + y2.toFixed(1) + " L" + p(-0.5), style: "fill:none;stroke-width:" + w + ";stroke:" + c });
    }
    function draw() {
      var rad = a * Math.PI / 180, len = v / 250 * 100, ux = -dir * Math.cos(rad), uy = -Math.sin(rad), df = dir * dopplerHz(v, a), vr = v * Math.cos(rad);
      if (a === 90) { df = 0; vr = 0; }
      bd.forEach(function (b, i) { press(b, (i ? -1 : 1) === dir); });
      bP.textContent = raf ? "⏸ Szünet" : "▶ Hullámok indítása";
      clear(g);
      var hx = CX + ux * len, hy = CY + uy * len, car = Math.atan2(uy, ux) * 180 / Math.PI;
      g.appendChild(sv("g", { transform: "translate(" + CX + " " + CY + ") rotate(" + car + ")" }, [
        sv("rect", { x: -20, y: -11, width: 40, height: 22, rx: 6, style: "fill:var(--surface);stroke:var(--text);stroke-width:2.5" }), sv("path", { d: "M8 -8 V8", style: "stroke:var(--text);stroke-width:3" })]));
      if (a > 0 && a < 90 && v) g.appendChild(sv("path", { d: "M" + hx + " " + hy + " V" + CY, style: "stroke:var(--muted);stroke-width:1.5;stroke-dasharray:3 3" }));
      addKids(g, [arrow(CX, CY - (a === 0 ? 20 : 0), hx, hy - (a === 0 ? 20 : 0), "var(--sig3)", 4), a < 90 ? arrow(CX, CY + (a === 0 ? 20 : 0), CX + ux * len, CY + (a === 0 ? 20 : 0), "var(--sig4)", 5) : null]);
      if (a >= 25) {
        g.appendChild(sv("path", { d: "M" + (CX - dir * 32) + " " + CY + " A32 32 0 0 " + (dir > 0 ? 1 : 0) + " " + (CX + 32 * ux) + " " + (CY + 32 * uy), style: "fill:none;stroke:var(--text);stroke-width:1.5" }));
        g.appendChild(txt(CX - dir * 46 * Math.cos(rad / 2), CY - 46 * Math.sin(rad / 2) + 5, "α", "t02-b"));
      }
      addKids(g, [sv("path", { d: "M96 166 H120", style: "stroke:var(--sig3);stroke-width:4" }), txt(126, 171, "v: a jármű sebessége", "", "start"),
        sv("path", { d: "M96 186 H120", style: "stroke:var(--sig4);stroke-width:5" }), txt(126, 191, "v · cos α: sugárirányú rész", "", "start")]);
      // waves: base 28 units; exaggerated by up to about 1.6x at 250 km/h
      var L0 = 28, L1 = 28 / (1 + dir * vr / 250 * (dir > 0 ? 0.6 : 0.4));
      addKids(g, [txt(8, 216, "kibocsátott hullám →", "t02-c1", "start"), sv("polyline", { points: sinePts(8, 332, 238, 11, L0, -2 * Math.PI * T), style: "fill:none;stroke:var(--sig1);stroke-width:2.5" }),
        txt(8, 272, Math.abs(df) < 0.5 ? "← visszavert hullám: ugyanolyan" : df > 0 ? "← visszavert hullám: sűrűbb" : "← visszavert hullám: ritkább", "t02-c2", "start"),
        sv("polyline", { points: sinePts(8, 332, 294, 11, L1, 2 * Math.PI * T * L0 / L1), style: "fill:none;stroke:var(--sig2);stroke-width:2.5" })]);
      clear(out);
      var ad = Math.abs(df);
      out.appendChild(h("p", {}, ["Δf ≈ 2 · v · cos α · f₀ / c = ", h("strong", { text: (ad < 0.5 ? "0" : (df > 0 ? "+" : "−") + (ad >= 1000 ? num(ad / 1000, 2) + " kHz" : num(ad, 0) + " Hz")) })]));
      out.appendChild(h("p", {}, ["A radar ezt mutatja: ", h("strong", { text: num(vr, vr < 10 && Math.abs(vr - Math.round(vr)) > 1e-9 ? 1 : 0) + " km/h" }), ", a valódi sebesség " + v + " km/h."]));
      out.appendChild(h("p", { class: v && a ? "t02-no" : "t02-ok", text: v === 0 ? "Álló tárgy: a visszavert frekvencia megegyezik a kibocsátottal."
        : a === 90 ? "A mozgás merőleges a sugárra: a radar nullát mér, pedig a jármű halad."
        : a ? "Ferde mérés: a radar kisebb értéket mutat a valódinál (cos " + a + "° = " + num(Math.cos(rad), 2) + ")."
        : "A jármű pontosan a sugár irányában mozog: a mért érték a valódi sebesség." }));
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, YEL = "var(--warn)", LY = "var(--sig2)", n = function (v, d) { return v.toFixed(d).replace(".", ","); };
    function ray(x1, y1, x2, y2, s, k) { // wavy light ray with moving photons
      var N = 26, P = [], i, len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len; for (i = 0; i <= N; i++) { var t = i / N, w = Math.sin(t * len / 7 - s * 14) * 4; P.push([x1 + (x2 - x1) * t + nx * w, y1 + (y2 - y1) * t + ny * w]); }
      return '<g style="opacity:' + K.f1(k) + '">' + L(P, YEL, 2.5) + K.DOT(x2, y2, YEL, 4) + "</g>";
    }
    return {
      doppler: { h: 214, secs: 11, still: 0.55, label: "Doppler-hatás: a mozgó forrás előtt sűrűbbek, mögötte ritkábbak a hullámok.",
        steps: [[0, "A mentő áll. A hullámok minden irányban egyforma távolságra követik egymást: mindketten ugyanazt a hangot halljátok."], [0.3, "Elindul jobbra. Minden újabb hullámot kicsit előrébb ad ki: elöl összetorlódnak, magasabb a hang."], [0.62, "Hátul ugyanezek a hullámok széthúzódnak: ott mélyebb a hang. A forrás közben végig egyenletesen szirénázott."]],
        draw: function (u, s) {
          var t = u * 11, X = function (q) { return 170 + Math.max(0, Math.min(q, 11) - 3.3) * 11 - (q > 3.3 ? 0 : 0) - 34 * (q > 3.3 ? 1 : 0) * Math.min(1, (q - 3.3)); }, c = 26, o = "", k, q;
          X = function (q) { return q < 3.3 ? 130 : 130 + (q - 3.3) * 13; };
          for (k = Math.floor(t / 0.55); k >= 0 && k > t / 0.55 - 14; k--) { q = k * 0.55; var r = (t - q) * c; if (r < 190) o += '<circle cx="' + K.f1(X(q)) + '" cy="96" r="' + K.f1(r) + '" style="fill:none;stroke:var(--sig1);stroke-width:2;opacity:' + K.f1(Math.max(0.12, 1 - r / 200)) + '"/>'; }
          var x = X(t), mv = t > 3.3; o = '<g style="clip-path:inset(0)">' + o + "</g>" + K.R(x - 17, 88, 34, 16, K.BAD, "var(--surface)", 4, 2.5) + L([[x - 6, 96], [x + 6, 96]], K.BAD, 3) + L([[x, 90], [x, 102]], K.BAD, 3) + (mv ? L([[x + 21, 96], [x + 33, 96]], K.BAD, 3) + K.HEAD(K.f1(x + 40), 96, "r", K.BAD) : "");
          [[22, "mögötte", mv ? "mélyebb" : "ugyanaz"], [318, "előtte", mv ? "magasabb" : "ugyanaz"]].forEach(function (e, i) { o += K.C(e[0], 96, 11, K.ON, "var(--bg)") + K.DOT(e[0] - 4, 94, K.ON, 1.6) + K.DOT(e[0] + 4, 94, K.ON, 1.6) + T(i ? 334 : 6, 176, e[1], K.B, i ? "end" : "start") + T(i ? 334 : 6, 194, e[2] + (mv ? " hang" : " a hang"), mv ? K.fc(i ? K.HI : K.LO) : K.MUT, i ? "end" : "start"); });
          return o;
        } },
      photocell: { h: 248, secs: 11, still: 0.6, label: "Fotocella: a fény elektronokat üt ki a katódból, az anód összegyűjti őket, és áram folyik.",
        steps: [[0, "Sötét van. A katódból nem lép ki elektron, az áramkörben nem folyik áram."], [0.24, "Gyenge fény: néhány foton kiüt egy-egy elektront. A pozitív anód magához vonzza őket."], [0.58, "Erősebb fény: több foton, több elektron, nagyobb áram. A kettő arányos."]],
        draw: function (u, s) {
          var k = u < 0.24 ? 0 : u < 0.58 ? 1 : 2, o = K.R(76, 36, 188, 92, K.OFF, "var(--bg)", 40), i, N = k === 2 ? 9 : k ? 3 : 0;
          o += L([[112, 56], [112, 108]], LY, 7) + L([[228, 56], [228, 108]], K.ON, 4) + T(112, 50, "katód", K.B) + T(228, 50, "anód", K.B) + T(96, 87, "−", K.B + "font-size:18px;") + T(246, 87, "+", K.fc(K.HI) + "font-size:18px;") + T(170, 122, "légüres cső", K.MUT);
          for (i = 0; i < (k === 2 ? 4 : k ? 2 : 0); i++) o += ray(6 + i * 4, 28 + i * 14, 110, 64 + i * 12, s + i, 0.9);
          for (i = 0; i < N; i++) { var f = (s * 0.55 + i / N) % 1; o += K.DOT(118 + 104 * f * f, 62 + (i * 37 % 42) + 0, K.ELE, 4); }
          o += L([[112, 108], [112, 176], [146, 176]]) + L([[228, 108], [228, 176], [206, 176]]) + L([[146, 164], [146, 188]], K.ON, 3) + L([[154, 158], [154, 194]], K.ON, 3) + L([[154, 176], [172, 176]]) + K.C(189, 176, 17, K.ON, "var(--surface)") + T(189, 181, "A", K.B) + T(150, 212, "táp", K.MUT);
          if (k) o += K.FLOW([[228, 112], [228, 176], [206, 176]], s, { col: K.ELE, gap: k === 2 ? 12 : 30, v: 40 }) + K.FLOW([[172, 176], [112, 176], [112, 112]], s, { col: K.ELE, gap: k === 2 ? 12 : 30, v: 40 });
          return o + K.R(238, 196, 92, 12, K.OFF, null, 6, 1.5) + K.R(238, 196, k * 44 + 3, 12, K.HI, K.HI, 6, 1.5) + T(284, 228, "áram", K.fc(K.HI)) + T(8, 18, k === 0 ? "nincs fény" : k === 1 ? "gyenge" : "erős", K.fc(YEL), "start");
        } },
      pn: { h: 232, secs: 11, still: 0.62, label: "Fotodióda: a fény a pn-átmenetben elektron–lyuk párt kelt, a belső tér szétválasztja őket, fényáram folyik.",
        steps: [[0, "Sötétben nincs szabad töltés az átmenetben. Áram nem folyik."], [0.22, "Beérkezik egy foton, és kiszakít egy elektront. Elektron–lyuk pár születik."], [0.42, "A belső tér, mint egy lejtő, azonnal szétrántja őket: az elektron az n, a lyuk a p réteg felé fut."], [0.62, "A külső körön át áram indul. Folyamatos fényben folyamatos a fényáram."]],
        draw: function (u, s) {
          var o = K.R(50, 46, 96, 76, K.OFF, "var(--surface)", 0) + K.R(146, 46, 48, 76, K.OFF, "var(--soft)", 0) + K.R(194, 46, 96, 76, K.OFF, "var(--surface)", 0) + T(84, 66, "p réteg", K.B) + T(256, 66, "n réteg", K.B) + T(170, 140, "pn-átmenet", K.MUT), i, on = u > 0.42, f;
          o += L([[186, 112], [154, 112]], K.OFF, 2) + K.HEAD(152, 112, "l", K.OFF) + T(170, 105, "tér", K.MUT + "font-size:12px;");
          function pair(x, y) { return K.DOT(x[0], y, K.ELE, 5) + K.C(x[1], y, 5, LY, "var(--bg)", 2.5); }
          if (u > 0.2 && u < 0.62) { o += u < 0.36 ? ray(150, 4, 170, 72, s, 1) : ""; if (u > 0.27) { f = u < 0.42 ? 0 : K.ramp(u, 0.42, 0.62); o += pair([174 + 90 * f, 164 - 90 * f], 82); } }
          if (u >= 0.62) { o += ray(140, 4, 160, 70, s, 1) + ray(168, 4, 182, 76, s + 1, 1); for (i = 0; i < 6; i++) { f = (s * 0.5 + i / 6) % 1; o += pair([172 + 96 * f, 168 - 96 * f], 76 + (i % 3) * 14); } }
          o += L([[290, 84], [322, 84], [322, 186], [188, 186]]) + L([[50, 84], [18, 84], [18, 186], [152, 186]]) + K.C(170, 186, 18, K.ON, "var(--surface)") + T(170, 191, "A", K.B);
          if (u > 0.6) o += K.FLOW([[290, 84], [322, 84], [322, 186], [188, 186]], s, { col: K.ELE }) + K.FLOW([[152, 186], [18, 186], [18, 84], [50, 84]], s, { col: K.ELE });
          return o + K.DOT(56, 222, K.ELE, 5) + T(66, 226, "elektron", "", "start") + K.C(146, 222, 5, LY, "var(--bg)", 2.5) + T(156, 226, "lyuk", "", "start") + T(326, 226, u > 0.6 ? "fényáram folyik" : "nincs áram", K.fc(u > 0.6 ? K.HI : K.OFF), "end");
        } },
      ptr: { h: 244, secs: 10, still: 0.6, label: "Fototranzisztor: a fény kelti a bázisáramot, a tranzisztor pedig sokszorosára erősíti.",
        steps: [[0, "Sötétben nincs bázisáram, a tranzisztor zár."], [0.3, "Fény éri a bázist, és kis áramot kelt benne. Olyan, mintha valaki megnyomná a gombot."], [0.46, "A tranzisztor kinyit: a kollektor és az emitter között kb. százszor nagyobb áram folyik."]],
        draw: function (u, s) {
          var lit = u > 0.3 && u < 0.92, on = u > 0.46 && u < 0.94, x = 190, o = K.VCC(x, 18, "táp") + L([[x, 18], [x, 34]]) + K.RES(x, 34) + L([[x, 62], [x, 90]]) + L([[x, 76], [300, 76]], on ? K.LO : K.HI, 3) + K.DOT(x, 76, on ? K.LO : K.HI) + T(304, 66, on ? "kimenet: LOW" : "kimenet: HIGH", K.fc(on ? K.LO : K.HI), "end");
          o += K.NPN(x, 120, on) + '<rect x="' + (x - 40) + '" y="114" width="20" height="12" style="fill:var(--bg)"/>' + L([[x, 150], [x, 192]]) + K.GND(x, 192) + K.C(x - 8, 120, 32, K.OFF, "none", 1.5) + T(x + 32, 124, on ? "vezet" : "zár", K.fc(on ? K.HI : K.OFF), "start") + T(96, 160, "bázis: nincs vezeték,", K.MUT) + T(96, 176, "fény vezérli", K.MUT);
          if (lit) { [0, 1, 2].forEach(function (i) { o += ray(66 + i * 6, 62 + i * 16, x - 22, 112 + i * 7, s + i * 0.7, 1); }); o += K.FLOW([[x - 18, 120], [x, 137], [x, 190]], s, { gap: 34, r: 2.8, col: K.ELE }); }
          if (on) o += K.FLOW([[x, 20], [x, 103], [x - 17, 114], [x - 17, 126], [x, 137], [x, 190]], s, { v: 60, gap: 11, r: 4 });
          return o + T(48, 54, lit ? "fény" : "sötét", K.fc(YEL)) + K.DOT(28, 230, K.ELE, 3) + T(38, 234, "kis bázisáram", "", "start") + K.DOT(180, 230, K.CUR, 4.5) + T(192, 234, "nagy áram", "", "start");
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["02"] = {
    id: "02",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-feny", level: "alap", src: "E1; G5 K36–K37, K39",
        title: "Mi közös a napfényben és a wifiben?",
        html:
          STORY(`<p>Este hazafelé bringázol. Magától felgyullad az utcai lámpa. A bolt ajtaja kinyílik előtted. Az út mellett egy tábla kiírja: „18 km/h”. Senki sem nyomott meg semmit, a gépek <strong>láttak téged</strong>.</p><p>Hogyan lát egy gép, és mit lát, amit mi nem? Erről szól a tétel.</p>`) +
          `<h3>Hullámok, amelyek üres térben is mennek</h3><p>A fény <strong>elektromágneses hullám</strong>. Nem kell hozzá anyag, az űrön is átjut. Képzeld el, hogy a tengerparton ülsz, és nézed a hullámokat. Három dolgot vehetsz észre rajtuk, és ugyanez a három jellemzi a fényt is:</p>` +
          "<ul><li><strong>Hullámhossz:</strong> két szomszédos hullámhegy távolsága. Fénynél nanométerben (nm) adjuk meg; 1 nm a milliméter milliomod része.</li>" +
          "<li><strong>Frekvencia:</strong> hány hullámhegy érkezik egy másodperc alatt. Mértékegysége a hertz (Hz).</li>" +
          "<li><strong>Energia:</strong> a fény apró adagokban adja át az energiáját. Egy ilyen adag neve <strong>foton</strong>.</li></ul>" +
          FIG_WAVE +
          `<p>A három összetartozik, és ezt az egy mondatot vidd magaddal a vizsgára: <strong>rövidebb hullám = nagyobb frekvencia = nagyobb energiájú foton</strong>. Ha a hullámok sűrűbben jönnek, másodpercenként több ér a partra.</p><h3>Egyetlen hosszú skála</h3><p>És most a meglepetés: a rádióhullám, a látható fény és a röntgen <strong>ugyanaz a jelenség</strong>. Csak a hullámhosszuk más. Olyanok, mint a zongora billentyűi: ugyanaz a hangszer, mély hangoktól a magasakig. A teljes skála az <strong>elektromágneses spektrum</strong>, hét tartományra szokás osztani:</p>` +
          FIG_LADDER +
          "<p>A szemünk ennek csak egy keskeny sávját látja. A többit érzékelőkkel tudjuk megmérni.</p>" +
          THINK(`A wifi vagy a röntgen fotonjának nagyobb az energiája?`, `A <strong>röntgené</strong>, mert sokkal rövidebb a hullámhossza. Ezért hatol át a testen, a wifi pedig ezért nem ionizál.`) +
          SAY(`A fény elektromágneses hullám, amelyet a hullámhossza, a frekvenciája és a fotonjainak energiája jellemez. Minél rövidebb a hullám, annál nagyobb a frekvencia és a fotonenergia. A spektrum hét tartománya a hosszútól a rövid hullámig: rádió, mikrohullám, infravörös, látható, ultraibolya, röntgen, gamma.`),
        keyPoints: [
          "A fény elektromágneses hullám; hullámhossz, frekvencia és fotonenergia jellemzi.",
          "Rövidebb hullámhossz: nagyobb frekvencia és nagyobb fotonenergia.",
          "Sorrend a hosszútól a rövid hullámig: rádió, mikrohullám, infravörös, látható, ultraibolya, röntgen, gamma."
        ]
      },
      {
        id: "alap-fenyerzekelo", level: "alap", src: "E2; G4 K21, K25, K29, K33",
        title: "Hogyan lát egy gép? A fényérzékelők",
        html:
          STORY(`Az utcai lámpa nem nézi az órát. Azt „látja”, hogy sötétedik. De hol a szeme? Egy pár milliméteres alkatrész az, és belül mindegyik ugyanazt a trükköt használja.`) +
          `<h3>Az egyetlen közös trükk</h3><p>A <strong>fényérzékelő</strong> a ráeső fényből villamos jelet csinál. A trükk: a becsapódó foton átadja az energiáját egy <strong>elektronnak</strong>, és kimozdítja a helyéről. Mint amikor egy biliárdgolyó meglök egy másikat. Az elmozduló elektronokból lesz az áram.</p>` +
          FIG_LCHAIN +
          `<p>A <strong>félvezető</strong> (például a szilícium) erre különösen jó: magától gyengén vezeti az áramot, de fény hatására jobban.</p>` +
          "<h3>A négy szereplő egy-egy mondatban</h3>" +
          portrait(IC_CELL, "Fotocella", "Légüres üvegcső: a fény elektronokat üt ki egy lemezből, és ezek átrepülnek a másikhoz.") +
          portrait(IC_LDR, "Fotoellenállás", "Olyan ellenállás, amely fényben jobban vezeti az áramot.") +
          portrait(IC_PD, "Fotodióda", "Kis félvezető lapka, amelyben a fény gyorsan követhető, kis áramot indít.") +
          portrait(IC_PTR, "Fototranzisztor", "Hasonló a fotodiódához, de az áramot rögtön fel is erősíti.") +
          "<h3>Hol találkozol velük?</h3>" +
          "<p>Az utcai lámpa este magától felgyullad: fényérzékelő figyeli a sötétedést. A tévé fényérzékelővel veszi a távirányító láthatatlan, infravörös villogását.</p>" +
          THINK(`Miért nem vezet jól a félvezető sötétben?`, `Mert az elektronjai <strong>le vannak kötve</strong>. A foton energiája kell ahhoz, hogy kiszabaduljanak, és szállíthassák az áramot.`) +
          SAY(`A fényérzékelő a fényből mérhető villamos jelet ad. Mindegyik azon alapul, hogy a foton energiája elektront szabadít fel. Négy fő típusa a fotocella, a fotoellenállás, a fotodióda és a fototranzisztor.`),
        keyPoints: [
          "A fényérzékelő a fényből mérhető villamos jelet ad.",
          "Közös alap: a foton energiája elektront mozdít ki a helyéről.",
          "Típusok: fotocella, fotoellenállás, fotodióda, fototranzisztor."
        ]
      },
      {
        id: "alap-radar", level: "alap", src: "D2, D3; G6 K41, K43",
        title: "Visszhang és sziréna: hogyan mér a radar?",
        html:
          STORY(`„18 km/h” – írja ki rólad a tábla az út szélén. Nem ért hozzád, nem is láttad, hogy bármit csinált volna. Mégis tudja. Két hétköznapi jelenség kell hozzá: egy <strong>visszhang</strong> és egy <strong>sziréna</strong>.`) +
          `<h3>Távolság: visszhanggal</h3><p>Kiáltasz egy sziklafal felé, és számolod a másodperceket, amíg visszahallod. Ha tudod, milyen gyors a hang, tudod azt is, milyen messze a fal. A <strong>radar</strong> pontosan így mér, csak hang helyett rádióhullámmal.</p>` +
          FIG_ECHO +
          "<p>A jel kibocsátása és a visszhang megérkezése közti idő a <strong>futásidő</strong>. A radar ezt méri meg.</p>" +
          "<p>A rádióhullám fénysebességgel megy, másodpercenként kb. 300 000 km-t. A visszhang ezért nagyon hamar megjön: 150 méterről egy milliomod másodperc alatt.</p>" +
          `<h3>Sebesség: hangmagassággal</h3><p>Figyeld meg a szirénázó mentőt! Amíg közeledik, magasabb a hangja. Abban a pillanatban, amikor elhalad melletted, mélyebb lesz. Pedig a sziréna végig ugyanazt fújja. A mozgás maga előtt <strong>összetolja</strong>, maga mögött <strong>széthúzza</strong> a hullámokat:</p>` +
          LOOP("doppler", `Felülnézet: a körök a kiadott hullámok hegyei. A forrás végig egyenletes ütemben ad.`) +
          `<p>Ez a <strong>Doppler-hatás</strong> (más néven Doppler-effektus). A sebességmérő radar ezt használja: ismert frekvenciájú hullámot küld, és megnézi, milyen frekvenciával jön vissza. Minél nagyobb a különbség, annál gyorsabban közeledik vagy távolodik a tárgy.</p>` +
          THINK(`A visszhang 1 milliomod másodperc múlva jön meg. 300 vagy 150 méterre van a tárgy?`, `<strong>150 méterre.</strong> A jel ennyi idő alatt 300 métert tesz meg, de oda <strong>és</strong> vissza.`) +
          SAY(`A radar rádióhullámot küld ki. A távolságot a futásidőből kapja, vagyis abból, mennyi idő alatt ér vissza a visszhang. A sebességet a Doppler-hatásból: a közeledő tárgyról nagyobb, a távolodóról kisebb frekvenciájú hullám verődik vissza.`),
        keyPoints: [
          "Távolság: a radar a futásidőt, vagyis a kibocsátás és a visszhang közti időt méri.",
          "A jel oda-vissza megy, ezért az útja a távolság kétszerese.",
          "Sebesség: közeledő tárgyról nagyobb, távolodóról kisebb frekvencia jön vissza (Doppler-hatás)."
        ]
      },
      // ============================== HALADO
      {
        id: "fotocella-fotoellenallas", level: "halado", src: "G4 K21–K28",
        title: "Kiütött elektronok: fotocella és fotoellenállás",
        html:
          STORY(`A foton elindít egy elektront. De <strong>hová</strong> kerül? Két lehetőség van: vagy kirepül az anyagból, vagy bent marad, csak szabadon mozog. Az egyikből lett a fotocella, a másikból a fotoellenállás.`) +
          `<h3>Fotocella: az elektron kilép az anyagból</h3><p>Légüres üvegcsőben ül egy fényérzékeny lemez, a <strong>katód</strong> (negatív elektróda). A fotonok elektronokat ütnek ki belőle, a pozitív <strong>anód</strong> pedig magához vonzza őket. Ez a <strong>külső fényelektromos hatás</strong>:</p>` +
          LOOP("photocell", `A kék pontok az elektronok. Az anód azért vonzza őket, mert pozitív. Több fény több elektront üt ki.`) +
          "<ul><li><strong>Előny:</strong> gyors, és adott hullámhosszon az árama arányos a fény erősségével.</li>" +
          "<li><strong>Hátrány:</strong> nagy, törékeny, kicsi az árama, és külön feszültségforrás kell hozzá.</li>" +
          "<li><strong>Használat:</strong> ma nagyrészt félvezetők váltották fel. Erősített változata a <strong>fotoelektron-sokszorozó</strong>.</li></ul>" +
          "<p>Vigyázat a szóval: a hétköznapokban „fotocellának” hívják a fénysorompót és az alkonykapcsolót is. Ezekben ma félvezetős érzékelő van.</p>" +
          `<h3>Fotoellenállás: az elektron az anyagon belül szabadul fel</h3><p>A <strong>fotoellenállás</strong> (LDR, light dependent resistor) a <strong>belső fényelektromos hatást</strong> használja. Itt az elektron nem repül ki, csak elszabadul a kötéséből. A helyén maradt hiány a <strong>lyuk</strong>, amely úgy viselkedik, mintha pozitív részecske volna. Minden foton egy ilyen <strong>elektron–lyuk párt</strong> kelt. Több szabad töltés jobban vezet, tehát fényben az ellenállás <strong>csökken</strong>.</p>` +
          FIG_LDR +
          "<p>Tipikus anyaga a kadmium-szulfid (CdS). Passzív szenzor: magától nem ad jelet, ezért feszültségosztóban mérjük. Ez két sorba kötött ellenállás; a közös pontjuk feszültsége jelzi a fényt.</p>" +
          "<ul><li><strong>Előny:</strong> olcsó, egyszerű, és a látható tartományban, 500–600 nm körül a legérzékenyebb, így jól közelíti a szem érzékenységét.</li>" +
          "<li><strong>Hátrány:</strong> lassú (tíz–száz ms nagyságrend), nem lineáris (kétszer annyi fényre nem fele az ellenállása), nagy a gyártási szórása (két azonos típusú darab ellenállása is jócskán eltérhet), és függ a hőmérséklettől. A kadmium miatt az EU korlátozza (RoHS).</li>" +
          "<li><strong>Használat:</strong> alkonykapcsoló, durva megvilágításmérés.</li></ul>" +
          THINK(`Miért gyullad fel este a lámpa, ha fotoellenállás figyeli az eget?`, `Sötétedéskor <strong>nő az ellenállása</strong>. Feszültségosztóban emiatt megváltozik a közös pont feszültsége, és ha átlép egy határt, a vezérlés bekapcsolja a lámpát.`) +
          SAY(`A fotocellában külső fényelektromos hatás van: a fény elektronokat üt ki a katódból, az anód összegyűjti őket. A fotoellenállásban belső: a fény elektron–lyuk párokat kelt a félvezetőben, ezért az ellenállás csökken. Az utóbbi olcsó, de lassú és nem lineáris.`),
        keyPoints: [
          "Fotocella: külső fényelektromos hatás, a fény elektront üt ki a katódból, az anód összegyűjti.",
          "Fotocella: gyors és arányos, de nagy, törékeny, kis áramú, feszültségforrás kell hozzá.",
          "Fotoellenállás: belső fényelektromos hatás, fényben csökken az ellenállása (MΩ-ról kΩ nagyságrendre).",
          "Fotoellenállás: olcsó, a szemhez hasonló érzékenységű, de lassú, nem lineáris és szór."
        ]
      },
      {
        id: "fotodioda-fototranzisztor", level: "halado", src: "E2 (o. 8, 16, 31, 47); G4 K29, K31–K33; H13, H18",
        title: "Gyors és erős: fotodióda és fototranzisztor",
        html:
          STORY(`A tévé távirányítója másodpercenként több tízezerszer villog. A fotoellenállás ezt észre sem venné, olyan lassú. Kell valami, ami <strong>milliomod másodperc</strong> alatt reagál.`) +
          `<h3>Fotodióda</h3><p>A fotoellenállásban az elszabadult elektron csak bolyong. A fotodiódában viszont <strong>lejtő</strong> van: két, eltérően kezelt réteg, a p és az n határán, a <strong>pn-átmenetben</strong> állandó belső elektromos tér uralkodik. Amint a fény létrehoz egy elektron–lyuk párt, a tér azonnal szétrántja őket. Ebből lesz a <strong>fényáram</strong>:</p>` +
          LOOP("pn", `Kék: elektron, narancs: lyuk. A középső sáv a pn-átmenet, itt van a belső tér.`) +
          "<ul><li><strong>Előny:</strong> gyors, a válaszideje ns–µs nagyságrendű (a nanoszekundum a másodperc milliárdod, a mikroszekundum a milliomod része). Széles tartományban lineáris: kétszer annyi fényre kétszer akkora áramot ad.</li>" +
          "<li><strong>Hátrány:</strong> kicsi az árama, jellemzően µA, ezért erősíteni kell.</li>" +
          "<li><strong>Használat:</strong> pontos fénymérés, gyors fényjelek vétele, például a távirányító vevőjében.</li></ul>" +
          "<p>A szilícium fotodióda kb. 400–1100 nm között érzékel, 850–950 nm körüli csúccsal. A legérzékenyebb sávja tehát a szemünknek láthatatlan közeli infravörösben van, vagyis az infravörösnek a láthatóval szomszédos részében.</p>" +
          `<h3>Fototranzisztor</h3><p>A fotodióda gyors, de az árama hajszálnyi. Mi lenne, ha rögtön fel is erősítenénk? A <strong>tranzisztorban</strong> egy kis vezérlőáram (a bázisáram) nagy áramot szabályoz. A fototranzisztorban a bázishoz <strong>nem vezeték megy, hanem fény</strong>:</p>` +
          LOOP("ptr", `A fény kelti a kis bázisáramot, a tranzisztor pedig ezt erősíti fel. A méretek nem arányosak.`) +
          "<ul><li><strong>Előny:</strong> árama a fotodiódáénak sokszorosa, nagyságrendileg százszorosa.</li>" +
          "<li><strong>Hátrány:</strong> lassabb (µs nagyságrend) és kevésbé lineáris.</li>" +
          "<li><strong>Használat:</strong> optocsatoló (két áramkört fénnyel köt össze), fénysorompó, enkóder (elfordulást vagy elmozdulást mérő jeladó).</li></ul>" +
          "<h3>Fényérzékelő integrált áramkörben</h3>" +
          "<p>A <strong>TSL235R</strong> egy tokban tartalmaz fotodiódát és áram–frekvencia átalakítót. Kimenete négyszögjel, amelynek frekvenciája a megvilágítással arányos. A gép ezt impulzusszámlálással olvassa be, analóg–digitális átalakító nélkül.</p>" +
          "<p>A kamera képérzékelője (CCD) sok apró fényérzékelő egymás mellett. Azt is megmondja, <em>hol</em> éri a fény, például hová esik egy lézerfolt.</p>" +
          "<p>A távirányítóban infravörös fényt kibocsátó LED van, a vevőben pedig fotodióda. A kettő nem ugyanaz az alkatrész.</p>" +
          THINK(`A távirányító vevőjébe fotodióda vagy fototranzisztor való?`, `<strong>Fotodióda</strong>, mert ns–µs alatt reagál. A fototranzisztor nagyobb áramot ad, de lassabb. Gyorsaság vagy erősség: ez a választás lényege.`) +
          SAY(`A fotodióda pn-átmenetének belső tere szétválasztja a fény keltette elektron–lyuk párokat, ebből fényáram lesz. Gyors és lineáris, de kis áramú. A fototranzisztorban a fény a bázisáramot helyettesíti, ezért kb. százszor nagyobb áramot ad, viszont lassabb és kevésbé lineáris.`),
        keyPoints: [
          "Fotodióda: a pn-átmenet belső tere szétválasztja az elektron–lyuk párokat, fényáram folyik.",
          "Fotodióda: gyors (ns–µs) és lineáris, de kis áramú, ezért erősítő kell.",
          "Fototranzisztor: a fény a bázisáramot helyettesíti; kb. százszoros áram, de lassabb és kevésbé lineáris.",
          "Szilícium: kb. 400–1100 nm, csúcs 850–950 nm (közeli infravörös)."
        ]
      },
      {
        id: "fenyerzekelok-osszevetese", level: "halado", src: "G4 K23, K26–K28, K31, K33, K35",
        title: "Melyiket hova? Fényérzékelők egymás mellett",
        html:
          STORY(`Három feladat: alkonykapcsoló, távirányító vevője, fénysorompó a kapuhoz. És három alkatrész a fiókban. Párosítsd össze őket, de előbb nézd meg, hogyan viselkednek.`) +
          `<h3>Ugyanaz a fény, három válasz</h3><p>Az első ábrán a fény erősségét állíthatod. A másodikon egy villanás mutatja meg, melyik milyen gyors.</p><div data-widget></div>` +
          "<h3>Összefoglaló táblázatok</h3>" +
          table(["Érzékelő", "Elv", "Jel"], [
            ["<strong>Fotocella</strong>", "külső fényelektromos hatás", "kis áram"],
            ["<strong>Fotoellenállás</strong>", "belső hatás, jobban vezet", "nagy ellenállás-változás"],
            ["<strong>Fotodióda</strong>", "belső hatás, pn-átmenet", "kis áram (µA)"],
            ["<strong>Fototranzisztor</strong>", "belső hatás és erősítés", "nagyobb áram"]
          ]) +
          table(["Érzékelő", "Sebesség", "Linearitás"], [
            ["<strong>Fotocella</strong>", "gyors", "jó"],
            ["<strong>Fotoellenállás</strong>", "lassú (10–100 ms)", "gyenge"],
            ["<strong>Fotodióda</strong>", "gyors (ns–µs)", "jó"],
            ["<strong>Fototranzisztor</strong>", "közepes (µs)", "közepes"]
          ]) +
          table(["Érzékelő", "Előny", "Hátrány"], [
            ["<strong>Fotocella</strong>", "gyors, arányos", "nagy, törékeny, külön táp kell"],
            ["<strong>Fotoellenállás</strong>", "olcsó, a szemhez hasonló", "lassú, nem lineáris, szór"],
            ["<strong>Fotodióda</strong>", "gyors, arányos", "erősíteni kell"],
            ["<strong>Fototranzisztor</strong>", "nagyobb áram", "lassabb, kevésbé arányos"]
          ]) +
          "<p>A <strong>linearitás</strong> azt jelenti, hogy a jel mennyire arányos a fénnyel.</p>" +
          "<h3>Mikor melyiket?</h3>" +
          "<ul><li>Elég tudni, hogy este van-e (alkonykapcsoló): <strong>fotoellenállás</strong>.</li><li>Pontos mérés vagy gyors jel (távirányító vevője): <strong>fotodióda</strong>.</li><li>Nagyobb jel, mérsékelt sebességgel (fénysorompó, optocsatoló): <strong>fototranzisztor</strong>.</li><li>A <strong>fotocella</strong> helyett ma többnyire félvezetőt választunk.</li></ul>" +
          THINK(`Miért jó a lassú, pontatlan fotoellenállás az alkonykapcsolóba?`, `Mert az este sem siet, és elég annyit tudni, hogy <strong>sötét van-e már</strong>. A legolcsóbb megoldás is tökéletes, ha a feladat egyszerű.`) +
          SAY(`Alkonykapcsolóba fotoellenállást, pontos méréshez vagy gyors jelhez fotodiódát, fénysorompóba és optocsatolóba fototranzisztort választok. A fotodióda a leggyorsabb és a leglineárisabb, a fototranzisztor ad nagyobb áramot, a fotoellenállás a legolcsóbb.`),
        widget: sensorWidget,
        keyPoints: [
          "Fotoellenállás: az ellenállása változik; fotodióda és fototranzisztor: áramot ad.",
          "Sebesség a félvezetőknél: fotodióda (ns–µs), fototranzisztor (µs), fotoellenállás (10–100 ms).",
          "Linearitás: fotodióda jó, fototranzisztor közepes, fotoellenállás gyenge."
        ]
      },
      {
        id: "lathato-feny", level: "halado", src: "E1; H15; G4 K27, K32; G5 K37, K40",
        title: "Mennyit látunk ebből mi?",
        html:
          STORY(`Irányítsd a távirányítót a telefonod kamerájára, és nyomj meg egy gombot. A kijelzőn sokszor látszik, hogy villog. Szabad szemmel <strong>semmi</strong>. A kamera olyat lát, amit te nem.`) +
          `<h3>A mi kis ablakunk</h3>` +
          "<p>Az emberi szem kb. <strong>380–780 nm</strong> hullámhosszú fényt érzékel. Kerekítve gyakran 400–700 nm-t mondanak. A határ nem éles: a szélek felé a szem fokozatosan veszíti el az érzékenységét.</p>" +
          "<p>A 380 nm-es ibolya frekvenciája kb. 790 THz, a 780 nm-es vörösé kb. 385 THz (1 THz ezermilliárd hertz).</p>" +
          "<h3>A színek sorrendje</h3>" +
          "<p>A rövidebb hullámtól a hosszabb felé: <strong>ibolya, kék, zöld, sárga, narancs, vörös</strong>. Az ibolyán túl az ultraibolya, a vörösön túl az infravörös következik.</p>" +
          FIG_EYE +
          "<p>Nappali látásnál a szem kb. <strong>555 nm-en</strong>, a sárgászöldnél a legérzékenyebb. Azonos teljesítményű vörös vagy kék fényt ennél halványabbnak látunk.</p>" +
          "<h3>Az érzékelő mást lát, mint a szem</h3>" +
          FIG_RANGE +
          "<p>A CdS fotoellenállás csúcsa közel van a szeméhez. A szilícium fotodióda viszont az infravörösben a legérzékenyebb. Ha azt mérnénk vele, mennyire látja világosnak az ember a szobát, az infravörös részt ki kell szűrni.</p>" +
          THINK(`Miért halványabb a szemnek egy ugyanolyan teljesítményű vörös lámpa, mint egy zöld?`, `Mert a szem 555 nm körül, a <strong>sárgászöldnél</strong> a legérzékenyebb. A vörös már a látható tartomány széle felé esik.`) +
          SAY(`Az emberi szem kb. 380 és 780 nanométer közötti fényt érzékel. A színek sorrendje a rövid hullámtól: ibolya, kék, zöld, sárga, narancs, vörös. Nappal 555 nanométernél, a sárgászöldnél vagyunk a legérzékenyebbek.`),
        keyPoints: [
          "Látható fény: kb. 380–780 nm, kerekítve gyakran 400–700 nm; kb. 790–385 THz.",
          "Színek rövidtől hosszúig: ibolya, kék, zöld, sárga, narancs, vörös.",
          "A szem nappal kb. 555 nm-en (sárgászöld) a legérzékenyebb.",
          "A CdS fotoellenállás csúcsa a szeméhez közeli, a szilíciumé az infravörösben van."
        ]
      },
      {
        id: "em-spektrum", level: "halado", src: "E1; F8; G5 K36–K39; H11, H22",
        title: "Hét tartomány, egy jelenség: a teljes spektrum",
        html:
          STORY(`A reggeli rádió, a mikróban melegedő kakaó, a hőkamera, a napozás és a röntgenfelvétel. Mind ugyanannak a skálának egy-egy pontja. Induljunk el az egyik végéről a másikig.`) +
          `<h3>Két képlet az egész skálára</h3><p>Az első azt mondja: minél hosszabb a hullám, annál ritkábban jön.</p>` +
          "<div class='eq' role='math' aria-label='c egyenlő λ szorozva f'><i>c</i> = <i>λ</i> · <i>f</i></div><ul class='eq-parts'><li><strong>c</strong>: a fénysebesség, kb. 3 · 10⁸ m/s; vákuumban mindegyik ezzel terjed</li><li><strong>λ</strong>: (lambda) a hullámhossz</li><li><strong>f</strong>: a frekvencia</li></ul>" +
          `<p>A második azt, hogy a rövid hullám fotonja a nagy energiájú:</p>` +
          "<div class='eq' role='math' aria-label='E egyenlő h szorozva f egyenlő h szorozva c, osztva: λ'><i>E</i> = <i>h</i> · <i>f</i> = <span class='fr'><span><i>h</i> · <i>c</i></span><span><i>λ</i></span></span></div><ul class='eq-parts'><li><strong>E</strong>: egy foton energiája</li><li><strong>h</strong>: a Planck-állandó</li><li><strong>f</strong>: a frekvencia</li><li><strong>c</strong>: a fénysebesség</li><li><strong>λ</strong>: a hullámhossz; minél rövidebb, annál nagyobb az energia</li></ul>" +
          "<p>A fotonenergiát <strong>elektronvoltban</strong> (eV) mérjük, ez az atomok világához illő, nagyon kicsi egység. Fejben is számolható:</p><div class='eq' role='math' aria-label='E közelítőleg 1240, osztva: λ'><i>E</i> ≈ <span class='fr'><span>1240</span><span><i>λ</i></span></span></div><ul class='eq-parts'><li><strong>E</strong>: a fotonenergia eV-ban</li><li><strong>1240</strong>: a h · c szorzat eV·nm-ben</li><li><strong>λ</strong>: a hullámhossz nm-ben</li></ul><p>Például 500 nm-nél 1240/500 = 2,48 eV.</p>" +
          "<p>Előtagok: n = 10⁻⁹, µ = 10⁻⁶, m = 10⁻³, k = 10³, M = 10⁶, G = 10⁹, T = 10¹², P = 10¹⁵, E = 10¹⁸. Vigyázat: meV és MeV nem ugyanaz (az elektronvolt ezredrésze, illetve milliószorosa).</p>" +
          `<h3>Séta a skálán</h3>` +
          TRY(`Járd be a skálát az ábrán, utána nézd át a két táblázatot. Nem a számokat érdemes először megjegyezni, hanem a sorrendet és egy-egy példát.`) +
          table(["Tartomány", "Hullámhossz", "Frekvencia"], [
            ["<strong>rádió</strong>", "1 m felett", "300 MHz alatt"],
            ["<strong>mikrohullám</strong>", "1 mm – 1 m", "300 MHz – 300 GHz"],
            ["<strong>infravörös</strong>", "780 nm – 1 mm", "300 GHz – 385 THz"],
            ["<strong>látható</strong>", "380 – 780 nm", "385 – 790 THz"],
            ["<strong>ultraibolya</strong>", "10 – 380 nm", "790 THz – 30 PHz"],
            ["<strong>röntgen</strong>", "0,01 – 10 nm", "30 PHz – 30 EHz"],
            ["<strong>gamma</strong>", "0,01 nm alatt", "30 EHz felett"]
          ]) +
          "<p>A határok kerekítettek, megállapodás kérdései.</p>" +
          table(["Tartomány", "Tulajdonság", "Használat"], [
            ["<strong>rádió</strong>", "nagy hatótáv, az akadályokat jól megkerüli", "műsorszórás"],
            ["<strong>mikrohullám</strong>", "jól irányítható, a vizet melegíti", "radar, Wi-Fi, mobil, műhold, mikrosütő"],
            ["<strong>infravörös</strong>", "hősugárzás", "hőmérés, távirányító, optikai szál"],
            ["<strong>látható</strong>", "a szem érzékeli", "látás, kamera"],
            ["<strong>ultraibolya</strong>", "kémiai hatás, fluoreszcencia, károsítja a bőrt", "fertőtlenítés"],
            ["<strong>röntgen</strong>", "áthatol a lágy szöveten, ionizáló", "orvosi kép, anyagvizsgálat"],
            ["<strong>gamma</strong>", "atommagból ered, nagyon nagy áthatolás, ionizáló", "sugárkezelés"]
          ]) +
          "<p>Két szó magyarázata: a <strong>fluoreszcencia</strong> az, amikor egy anyag ultraibolya fény hatására láthatóan világít. Az <strong>ionizáló</strong> sugárzás fotonja elektront tud kiszakítani az atomból.</p>" +
          "<h3>Miért hősugárzás az infravörös?</h3>" +
          "<p>Minden test sugároz, amelynek hőmérséklete 0 K (az abszolút nulla fok) felett van. Szobahőmérsékleten a sugárzás csúcsa kb. 10 µm, ez az infravörösben van. Melegebb testnél a csúcs rövidebb hullámhosszra tolódik (<strong>Wien-törvény</strong>). Kb. 800 °C-on még mindig infravörös, kb. 2,7 µm, de a sugárzás egy része már a láthatóba esik, ezért látjuk izzani a vasat.</p>" +
          "<p>A testek sugárzását <strong>piroelektromos detektorral</strong> érzékelhetjük: ha változik a hőmérséklete, töltés keletkezik benne. Ilyen van a mozgásérzékelőkben. A távirányító fotodiódája erre nem jó, mert csak kb. 1,1 µm-ig érzékel.</p>" +
          THINK(`Miért melegít a mikrosütő, a röntgen viszont kiüt elektronokat?`, `A mikrohullám fotonja gyenge, a vizet csak <strong>rezgeti</strong>, ettől melegszik. A röntgenfoton energiája sok milliószor nagyobb, egyetlen foton is elég egy elektron kiszakításához.`) +
          SAY(`Az elektromágneses spektrum tartományai a hosszú hullámtól: rádió, mikrohullám, infravörös, látható, ultraibolya, röntgen, gamma. A hullámhossz és a frekvencia szorzata a fénysebesség, a foton energiája pedig a frekvenciával arányos. Az infravörös a hősugárzás, a mikrohullám jól irányítható, a röntgen és a gamma áthatoló és ionizáló.`),
        widget: spectrumWidget,
        keyPoints: [
          "c = λ · f és E = h · f = h · c / λ; fejben E (eV) ≈ 1240 / λ (nm).",
          "Infravörös: 780 nm – 1 mm, hősugárzás. Ultraibolya: 10–380 nm, kémiai hatás, fertőtlenítés.",
          "Mikrohullám: 1 mm – 1 m, jól irányítható; itt dolgozik a radarok többsége.",
          "Röntgen: 0,01–10 nm, gamma: 0,01 nm alatt; áthatolók és ionizálók."
        ]
      },
      {
        id: "radar-elv", level: "halado", src: "D2, D3; G5 K38; G6 K41, K43; H22",
        title: "A radar munkában: idő és frekvencia",
        html:
          STORY(`A hajó radarja jelet küld a ködbe, és 60 mikroszekundum múlva megjön a visszhang. Mennyire van a másik hajó, és felénk tart-e? Két mérés, két válasz.`) +
          `<h3>Távolság a futásidőből</h3><p>A <strong>futásidő</strong> a kibocsátás és a visszhang érkezése közti idő. A radar rövid rádióimpulzust küld, a tárgy visszaveri, a vevő megméri az időt. A többi egy osztás:</p>` +
          "<div class='eq' role='math' aria-label='D egyenlő c szorozva t, osztva: 2'><i>D</i> = <span class='fr'><span><i>c</i> · <i>t</i></span><span>2</span></span></div><ul class='eq-parts'><li><strong>D</strong>: a tárgy távolsága</li><li><strong>c</strong>: a rádióhullám sebessége, vagyis a fénysebesség: kb. 3 · 10⁸ m/s</li><li><strong>t</strong>: a futásidő a kibocsátástól a visszhang megérkezéséig</li><li><strong>2</strong>: azért osztunk vele, mert a jel oda és vissza is megteszi az utat</li></ul>" +
          "<p>Hüvelykujjszabály: <strong>1 µs futásidő = 150 m távolság</strong>. Példa: 60 µs múlva jön a visszhang, tehát D = 3 · 10⁸ m/s · 60 · 10⁻⁶ s / 2 = 9000 m = 9 km.</p>" +
          TRY(`Indítsd el az impulzust, és figyeld, mikor lehet kimondani a távolságot!`) +
          "<h3>Mire jó?</h3>" +
          "<ul><li><strong>Előny:</strong> a gyors rádióhullám nagy távolságra való, több tíz métertől több kilométerig.</li>" +
          "<li><strong>Nehézség:</strong> mikroszekundumokat kell pontosan mérni.</li>" +
          "<li><strong>Használat:</strong> hajók, repülők; a Föld–Hold távolságot is mérték radarral.</li></ul>" +
          "<p>A radarok többsége <strong>mikrohullámot</strong> használ, mert az jól irányítható. A mikrohullám a tágabb értelemben vett rádióhullámok nagyfrekvenciás része, ezért hívják a radart rádiófrekvenciás mérésnek is.</p>" +
          `<h3>Sebesség a frekvenciából: a Doppler-hatás</h3><p>Emlékszel a szirénára? Ha a visszaverő tárgy mozog, a visszavert hullám frekvenciája eltér a kibocsátottól:</p>` +
          table(["Visszavert frekvencia", "Mit jelent?"], [
            ["ugyanakkora", "a tárgy nem közeledik és nem távolodik"], ["nagyobb", "a tárgy közeledik"], ["kisebb", "a tárgy távolodik"]
          ]) +
          "<p>A különbség a sebességgel <strong>arányos</strong>: kétszer akkora sebesség kétszer akkora eltérést ad.</p>" +
          "<p><strong>Használat:</strong> traffipax, légiforgalmi radar, mozgásérzékelő riasztó. A Doppler-hatással véráramlást is mérnek. Kapható olcsó Doppler-radarmodul is: tápfeszültség és soros vonal kell hozzá, a kimenete digitális.</p>" +
          THINK(`60 µs a futásidő. Mennyire van a hajó? Számold fejben!`, `1 µs = 150 m, tehát 60 · 150 = 9000 m = <strong>9 km</strong>.`) +
          SAY(`A radar rövid rádióimpulzust küld ki, és megméri a visszhang futásidejét. A távolság a fénysebesség és a futásidő szorzatának a fele, mert a jel oda-vissza megy. Egy mikroszekundum 150 métert jelent. A sebességet a visszavert hullám frekvenciaeltolódásából, a Doppler-hatásból kapjuk.`),
        widget: radarWidget,
        keyPoints: [
          "D = c · t / 2; a kettes osztó oka az oda-vissza út.",
          "1 µs futásidő = 150 m távolság.",
          "Doppler-hatás: közeledéskor nagyobb, távolodáskor kisebb a visszavert frekvencia; az eltérés a sebességgel arányos.",
          "A radarok többsége mikrohullámú; ez a tágabb értelemben vett rádióhullámok része."
        ]
      },
      // ============================== INTENZIV
      {
        id: "foton-kuszob", level: "intenziv", src: "G4 K22–K23, K29–K32; G5 K36",
        title: "Miért nem számít az erő? A foton küszöbe",
        html:
          STORY(`Vörös reflektorral világítasz egy fotocellára. Semmi áram. Ráteszel még tíz reflektort. Még mindig semmi. Aztán rávilágítasz egy gyenge <strong>ultraibolya</strong> lámpával, és azonnal megindul az áram. Ezért a felismerésért Nobel-díjat adtak Einsteinnek.`) +
          `<h3>A fotocella küszöbe</h3><p>Képzelj el egy automatát, amely csak legalább <strong>kétszáz forintos</strong> érmével indul, és egyszerre egy érmét fogad. Hiába dobsz be száz darab százast. Az elektron is ilyen: az anyag visszatartja, és <strong>egyetlen</strong> fotontól kell megkapnia a teljes belépőt, a <strong>kilépési munkát</strong> (W). A feltétel:</p>` +
          "<div class='eq' role='math' aria-label='h szorozva f legalább W'><i>h</i> · <i>f</i> ≥ <i>W</i></div><ul class='eq-parts'><li><strong>h · f</strong>: egy foton energiája: Planck-állandó szorozva a frekvenciával</li><li><strong>W</strong>: a kilépési munka: ennyi energia kell, hogy az elektron kilépjen a fémből</li></ul>" +
          "<p>Ebből következik a <strong>határhullámhossz</strong>:</p><div class='eq' role='math' aria-label='λ h egyenlő h szorozva c, osztva: W'><i>λ</i><sub>h</sub> = <span class='fr'><span><i>h</i> · <i>c</i></span><span><i>W</i></span></span></div><ul class='eq-parts'><li><strong>λ<sub>h</sub></strong>: a leghosszabb hullámhossz, amely még elektront vált ki</li><li><strong>h</strong>: a Planck-állandó</li><li><strong>c</strong>: a fénysebesség</li><li><strong>W</strong>: a kilépési munka</li></ul>" +
          `<p>Ennél hosszabb hullámú fény bármilyen erős, nem ad áramot. Az erősebb fény <strong>több</strong> fotont jelent, nem <strong>nagyobbat</strong>.</p>` +
          TRY(`Keresd meg az ábrán a küszöböt, aztán próbáld átlépni erősebb fénnyel!`) +
          `<h3>A szilícium küszöbe</h3><p>A fotodiódában olcsóbb a belépő: az elektronnak nem kell kilépnie, elég, ha a kötéséből kiszabadul. Az ehhez szükséges legkisebb energia a <strong>tiltott sáv</strong> szélessége, szilíciumnál 1,12 eV. A felső határ ebből:</p>` +
          "<div class='eq' role='math' aria-label='λ közelítőleg 1240 nm szorozva eV, osztva: 1,12 eV, közelítőleg 1107 nm'><i>λ</i> ≈ <span class='fr'><span>1240 nm·eV</span><span>1,12 eV</span></span> ≈ 1107 nm</div><ul class='eq-parts'><li><strong>λ</strong>: a leghosszabb hullámhossz, amelyet a szilícium még érzékel</li><li><strong>1240 nm·eV</strong>: a Planck-állandó és a fénysebesség szorzata</li><li><strong>1,12 eV</strong>: a szilícium tiltott sávja: ennyi energia kell egy elektron felszabadításához</li></ul>" +
          "<p>A szilícium fotodióda tehát kb. 1100 nm felett „vak”: az ilyen foton energiája kevés egy elektron–lyuk párhoz.</p>" +
          "<h3>A fotodióda két üzemmódja</h3>" +
          "<p>Az <strong>előfeszítés</strong> azt jelenti, hogy külső feszültséget kapcsolunk a diódára. <strong>Záróirányban</strong> olyan a polaritás, hogy a dióda sötétben alig vezet.</p>" +
          FIG_MODES +
          table(["", "Záróirányú előfeszítés", "Előfeszítés nélkül"], [
            ["<strong>Mit ad?</strong>", "fényáramot, amely széles tartományban arányos a megvilágítással", "saját feszültséget"],
            ["<strong>Kell táp?</strong>", "igen", "nem, ez a <strong>fényelem</strong>"],
            ["<strong>Mire jó?</strong>", "gyors, pontos mérésre", "áramtermelésre: napelem"]
          ]) +
          THINK(`Egy fotodióda elé 1300 nm-es, nagyon erős infravörös lézert teszel. Jelez?`, `<strong>Nem.</strong> A szilícium határa kb. 1100 nm. Az 1300 nm-es foton energiája 1240/1300 = 0,95 eV, ez kevesebb, mint 1,12 eV. Akármennyi jön belőle, egyik sem elég.`) +
          SAY(`A fotocellában csak akkor lép ki elektron, ha a foton energiája eléri a kilépési munkát. Ezért van határhullámhossz: az ennél hosszabb hullámú fény erősítve sem ad áramot. A szilícium fotodiódánál a tiltott sáv, 1,12 elektronvolt szab határt, ez kb. 1100 nanométer.`),
        widget: photoWidget,
        keyPoints: [
          "Elektron csak akkor lép ki, ha h · f ≥ W.",
          "A határhullámhossznál hosszabb hullámú fény erősítve sem ad áramot; a küszöb felett több fény nagyobb áramot ad.",
          "Szilícium: 1240 / 1,12 ≈ 1107 nm a felső határ, a tiltott sáv miatt.",
          "Fotodióda záróirányban: arányos és gyors; előfeszítés nélkül: fényelem, maga ad feszültséget."
        ]
      },
      {
        id: "ionizalo", level: "intenziv", src: "E1; F10; G5 K37, K39",
        title: "Melyik sugárzás veszélyes? Ionizáló sugárzások",
        html:
          STORY(`A röntgenasszisztens kimegy a szobából, mielőtt megnyomja a gombot. A mikrosütő mellett viszont nyugodtan állhatsz. Mindkettő elektromágneses sugárzás. Mi a különbség?`) +
          `<h3>Hol a határ?</h3>` +
          "<p>Az <strong>ionizáló</strong> sugárzás egyetlen fotonja is elég energiájú ahhoz, hogy elektront szakítson ki egy atomból vagy molekulából. Ami marad, az töltött részecske, <strong>ion</strong>. Élő szövetben ez károsodást okozhat.</p>" +
          "<p>A fotocella ennek nem mond ellent. A fém katódból (vagy félvezetőből) néhány eV is elég egy elektron kiszabadításához. Az ionizálás viszont különálló atomból vagy molekulából szakít ki elektront, ehhez jellemzően 10 eV körüli vagy nagyobb energia kell, amit a látható fény (kb. 1,6–3,3 eV) nem ér el.</p>" +
          table(["Ionizáló", "Nem ionizáló"], [
            ["gamma", "látható fény"], ["röntgen", "infravörös"], ["az ultraibolya legrövidebb hullámú része", "mikrohullám, rádióhullám"]
          ]) +
          "<p>A „nem ionizáló” nem azt jelenti, hogy ártalmatlan. A mikrohullám például melegíti a vizet, így az élő szövetet is.</p>" +
          "<h3>Röntgen vagy gamma?</h3>" +
          "<p>A két tartomány <strong>átfed</strong>: a röntgenfoton energiája akár 80 keV is lehet, gammának pedig már 30–50 keV felett is neveznek sugárzást (1 keV ezer eV). A 0,01 nm-es határ ezért csak kerekített. Ami elsősorban megkülönbözteti őket, az a <strong>keletkezés helye</strong>:</p>" +
          FIG_XG +
          table(["", "Röntgen", "Gamma"], [
            ["<strong>Forrás</strong>", "elektronok: az elektronhéj vagy a fékeződésük", "atommag, magreakciók"],
            ["<strong>Frekvencia</strong>", "10¹⁸ Hz nagyságrend", "10²⁰ Hz nagyságrend"],
            ["<strong>Tulajdonság</strong>", "áthatol a lágy szöveten", "nagyon nagy áthatolás, roncsoló"],
            ["<strong>Használat</strong>", "orvosi kép, anyagvizsgálat", "sugárkezelés, anyagvizsgálat, méréstechnika"]
          ]) +
          "<p>Egyiket sem téríti el elektromos vagy mágneses tér, mert elektromágneses hullámok, nem töltött részecskék.</p>" +
          "<h3>Érdekesség: hogyan mérik a gammát?</h3>" +
          "<p>A <strong>Geiger–Müller-cső</strong> kisnyomású gázzal töltött cső, 500–800 V feszültséggel. A sugárzás ionizálja a gázt, és ettől áramimpulzus keletkezik. A műszer azt számolja, hány impulzus jut egy adott időre. A fotonok energiáját nem méri. Minden impulzus után egy nagyon rövid ideig nem észlel, ez a <strong>holtidő</strong>.</p>" +
          THINK(`Ugyanolyan energiájú két foton: az egyik röntgen, a másik gamma. Hogyan lehetséges?`, `A tartományok <strong>átfednek</strong>. Nem az energia, hanem a <strong>születési hely</strong> adja a nevet: a röntgen az elektronoktól, a gamma az atommagból jön.`) +
          SAY(`Ionizáló az a sugárzás, amelynek egyetlen fotonja is ki tud szakítani egy elektront az atomból: a gamma, a röntgen és az ultraibolya legrövidebb hullámú része. A röntgen az elektronoktól, a gamma az atommagból ered.`),
        keyPoints: [
          "Ionizáló: gamma, röntgen és az ultraibolya legrövidebb hullámú része. Látható fény, infravörös, mikrohullám, rádió: nem.",
          "A röntgen és a gamma tartománya átfed.",
          "Röntgen: az elektronoktól ered. Gamma: az atommagból ered."
        ]
      },
      {
        id: "radar-hatarok", level: "intenziv", src: "D2, D3; G6 K41–K42",
        title: "Mit nem lát a radar?",
        html:
          STORY(`A radar látja a húsz kilométerre lévő hajót, de a száz méterre úszó csónakot nem. Furcsa? Teljesen logikus, ha megérted, hogy <strong>egyszerre nem tud kiabálni és hallgatózni</strong>.`) +
          "<h3>Mi szabja meg a mérhető tartományt?</h3>" + FIG_LIMITS +
          "<p><strong>Legkisebb távolság:</strong> az impulzus hossza dönti el. Adás közben a radar nem vesz, ezért a túl közeli tárgy visszhangja elvész. Példa: 1 µs hosszú impulzusnál D = 3 · 10⁸ · 10⁻⁶ / 2 = 150 m alatt nincs mérés.</p>" +
          "<p><strong>Legnagyobb távolság:</strong> több tényező együtt korlátozza.</p>" +
          "<ul><li><strong>Ismétlési idő:</strong> a visszhangnak a következő impulzus előtt meg kell érkeznie, különben nem tudni, melyikhez tartozik. Példa: 1 ms ismétlési időnél legfeljebb 3 · 10⁸ · 10⁻³ / 2 = 150 km.</li>" +
          "<li><strong>Adóteljesítmény:</strong> erősebb adás messzebbről is mérhető visszhangot ad.</li>" +
          "<li><strong>A céltárgy visszaverő felülete:</strong> kicsi felületről gyengébb a visszhang.</li>" +
          "<li><strong>Csillapítás:</strong> a jel az úton gyengül.</li></ul>" +
          "<h3>Melyik radar mit mér?</h3>" +
          "<ul><li><strong>Egyszerű folyamatos hullámú:</strong> szünet nélkül, állandó frekvencián ad.</li>" +
          "<li><strong>Impulzusos:</strong> rövid jeleket ad, köztük szünetekkel.</li>" +
          "<li><strong>Frekvenciamodulált:</strong> adás közben változtatja a frekvenciáját.</li></ul>" +
          table(["Radar", "Távolság", "Sebesség"], [
            ["<strong>Folyamatos hullámú</strong> (egyszerű modul)", "nem", "igen"],
            ["<strong>Impulzusos</strong>", "igen", "igen, ha a frekvenciát is méri"],
            ["<strong>Frekvenciamodulált</strong>", "igen", "igen, ha azt is kiértékeli"]
          ]) +
          "<p>Távolságot a futásidőből, sebességet a frekvenciakülönbségből kapunk. A folyamatos hullám egyenletes, nincs benne „kezdet”, amelytől az időt mérni lehetne. A frekvenciamodulált radarnál a változó frekvenciából derül ki, mikor indult el a visszavert rész.</p>" +
          "<p>Aki a futásidőt és a frekvenciakülönbséget is méri, egyszerre kap távolságot és sebességet. A Doppler-hatást a légiforgalmi radar is használja. A traffipaxhoz a sebesség az elsődleges.</p>" +
          THINK(`Miért nem tud távolságot mérni a legegyszerűbb, folyamatosan sugárzó Doppler-modul?`, `Mert a jele végig ugyanolyan, nincs benne „most indultam” pillanat. <strong>Nincs mihez mérni az időt.</strong> A frekvenciaeltolódást viszont látja, ezért sebességet tud mérni.`) +
          SAY(`A legkisebb mérhető távolságot az impulzus hossza szabja meg, mert adás közben a radar nem vesz. A legnagyobbat az ismétlési idő, az adóteljesítmény, a visszaverő felület és a csillapítás. Az egyszerű folyamatos hullámú radar csak sebességet mér.`),
        keyPoints: [
          "Legkisebb távolság: az impulzus hossza szabja meg, mert adás közben a radar nem vesz.",
          "Legnagyobb távolság: ismétlési idő, adóteljesítmény, visszaverő felület, csillapítás.",
          "Az egyszerű, folyamatos hullámú Doppler-modul csak sebességet mér.",
          "Távolsághoz impulzusos vagy frekvenciamodulált radar kell; a két mérés össze is kapcsolható."
        ]
      },
      {
        id: "doppler-keplet", level: "intenziv", src: "D3; G6 K43–K45",
        title: "Számokkal: mennyit csúszik el a frekvencia?",
        html:
          STORY(`A traffipax 24,125 GHz-en ad, a kocsi 100-zal jön. A visszavert hullám frekvenciája alig 4,5 kHz-cel más: ez két tízmilliomod résznyi eltérés! Mégis ebből lesz a csekk. Számoljuk ki.`) +
          `<h3>A képlet</h3>` +
          "<div class='eq' role='math' aria-label='delta f közelítőleg 2 szorozva v szorozva f 0, osztva: c'>Δ<i>f</i> ≈ <span class='fr'><span>2 · <i>v</i> · <i>f</i><sub>0</sub></span><span><i>c</i></span></span></div><ul class='eq-parts'><li><strong>Δf</strong>: (delta f) a visszavert és a kibocsátott frekvencia különbsége</li><li><strong>v</strong>: a tárgy sebessége a radar irányában</li><li><strong>f<sub>0</sub></strong>: a kibocsátott frekvencia</li><li><strong>c</strong>: a fénysebesség</li><li><strong>2</strong>: a tárgy kétszer számít, lásd lentebb</li></ul><p>A közelítés akkor jó, ha v sokkal kisebb a fénysebességnél; járműveknél ez mindig teljesül.</p>" +
          `<h3>Honnan jön a kettes szorzó?</h3>` +
          FIG_TWICE +
          "<p>A tárgy kétszer számít: előbb mozgó <em>megfigyelőként</em> eltolt frekvenciát „hall”, aztán mozgó <em>forrásként</em> veri vissza. A két egyforma eltolódás összeadódik.</p>" +
          "<h3>Számpélda</h3>" +
          "<ol><li>Adatok: f₀ = 24,125 GHz, v = 100 km/h.</li>" +
          "<li>Átváltás: 100 / 3,6 = 27,8 m/s.</li>" +
          "<li>Δf ≈ 2 · 27,8 · 24,125 · 10⁹ / (3 · 10⁸) ≈ 4470 Hz = <strong>4,47 kHz</strong>.</li></ol>" +
          "<p>Visszafelé, a sebességre rendezve:</p><div class='eq is-step' role='math' aria-label='v egyenlő delta f szorozva c, osztva: 2 szorozva f 0'><i>v</i> = <span class='fr'><span>Δ<i>f</i> · <i>c</i></span><span>2 · <i>f</i><sub>0</sub></span></span></div><p>A sebességhez a két frekvencia különbségét kell ismerni.</p>" +
          `<h3>A szöghiba (koszinuszhiba)</h3><p>A radar csak azt érzékeli, milyen gyorsan változik a <strong>távolság</strong>. Ha pont merőlegesen haladsz el előtte, egy pillanatra nem közeledsz és nem távolodsz: nullát mér. Ha a haladás α szöget zár be a sugárral:</p>` +
          "<div class='eq' role='math' aria-label='delta f közelítőleg 2 szorozva v szorozva cos α szorozva f 0, osztva: c'>Δ<i>f</i> ≈ <span class='fr'><span>2 · <i>v</i> · cos <i>α</i> · <i>f</i><sub>0</sub></span><span><i>c</i></span></span></div><ul class='eq-parts'><li><strong>Δf</strong>: a visszavert és a kibocsátott frekvencia különbsége</li><li><strong>v</strong>: a tárgy valódi sebessége</li><li><strong>α</strong>: a mozgás iránya és a radar iránya közti szög</li><li><strong>f<sub>0</sub></strong>: a kibocsátott frekvencia</li><li><strong>c</strong>: a fénysebesség</li></ul>" +
          table(["α", "cos α", "100 km/h helyett", "Δf"], [
            ["0°", "1", "100 km/h", "4,47 kHz"], ["30°", "0,87", "87 km/h", "3,87 kHz"], ["60°", "0,5", "50 km/h", "2,23 kHz"], ["90°", "0", "0 km/h", "0"]
          ]) +
          "<p>Ferdén mérve a radar tehát a valódinál <strong>kisebb</strong> sebességet mutat, a sugárra merőleges mozgásnál nullát.</p>" +
          TRY(`Állítsd a sebességet és a szöget, és figyeld, mennyit téved a radar:`) +
          THINK(`Jár-e jól a sofőr azzal, hogy a traffipax ferdén méri?`, `<strong>Igen</strong>, a szöghiba mindig a valódinál kisebb sebességet ad. A cos α legfeljebb 1.`) +
          SAY(`A Doppler-eltolódás közelítőleg kétszer a sebesség, szorozva a kibocsátott frekvenciával, osztva a fénysebességgel. A kettes azért kell, mert a tárgy előbb mozgó megfigyelő, aztán mozgó forrás. Ferde mérésnél a koszinusz miatt a radar a valódinál kisebb sebességet mutat.`),
        widget: dopplerWidget,
        keyPoints: [
          "Δf ≈ 2 · v · f₀ / c, ha v sokkal kisebb c-nél.",
          "A 2-es oka: a tárgy mozgó megfigyelő és mozgó forrás is.",
          "24,125 GHz és 100 km/h esetén Δf ≈ 4,47 kHz.",
          "Ferde mérésnél cos α szorzó: a radar a valódinál kisebb sebességet mutat, 90°-nál nullát."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "D2, D3, E1, E2; G4–G6",
        title: "Felelet-vázlat",
        html: `<p><strong>Fonal:</strong> esti bringázás. Utcai lámpa → amit a szemed lát, és amit nem → sebességkijelző tábla</p>
<h3>1. Fényérzékelők: közös elv</h3>
<ul class="draft">
<li>fényből villamos jel: a foton energiája elektront szabadít fel
<ul><li>külső hatás: az elektron kilép (fotocella)</li><li>belső hatás: az anyagban marad (félvezetők)</li></ul></li>
</ul>
<h3>2. Fotocella</h3>
<ul class="draft">
<li>rajz: katód, anód, feszültségforrás, árammérő</li>
</ul>
${FIG_CELL}
<ul class="draft">
<li>a fény elektront üt ki a katódból, az anód összegyűjti</li>
<li>feltétel: h · f ≥ W, tehát van határhullámhossz</li>
<li>előny: gyors, arányos</li>
<li>hátrány: nagy, törékeny, kis áram, táp kell</li>
<li>példa: fotoelektron-sokszorozó</li>
<li>a mai „fotocellás” fénysorompó már félvezetős</li>
</ul>
<h3>3. Fotoellenállás</h3>
<ul class="draft">
<li>félvezető, pn-átmenet nélkül; fényben elektron–lyuk párok, csökken az ellenállás
<ul><li>sötétben MΩ, erős fényben néhány száz Ω – néhány kΩ</li></ul></li>
<li>előny: olcsó, a CdS csúcsa 500–600 nm, közel a szeméhez</li>
<li>hátrány: lassú (10–100 ms), nem lineáris, szór, hőfüggő, RoHS</li>
<li>példa: alkonykapcsoló, feszültségosztóban</li>
</ul>
<h3>4. Fotodióda, fototranzisztor</h3>
<ul class="draft">
<li><strong>fotodióda</strong>: a pn-átmenet belső tere szétválasztja a párokat, fényáram
<ul><li>záróirányban gyors és arányos; előfeszítés nélkül fényelem (napelem)</li><li>előny: ns–µs, lineáris; hátrány: µA-es áram, erősítő kell</li><li>szilícium: 400–1100 nm, csúcs 850–950 nm</li><li>példa: távirányító vevője, TSL235R</li></ul></li>
<li><strong>fototranzisztor</strong>: a fény a bázisáramot helyettesíti
<ul><li>előny: kb. százszoros áram; hátrány: lassabb (µs), kevésbé lineáris</li><li>példa: optocsatoló, fénysorompó, enkóder</li></ul></li>
</ul>
<h3>5. Az emberi szem tartománya</h3>
<ul class="draft">
<li>kb. 380–780 nm, kerekítve 400–700 nm</li>
<li>ibolya, kék, zöld, sárga, narancs, vörös</li>
<li>nappali csúcs: 555 nm, sárgászöld</li>
</ul>
<h3>6. A spektrum felépítése</h3>
<ul class="draft">
<li>rajz: skála, hét tartomány, a látható kiemelve</li>
</ul>
${FIG_LADDER}
<ul class="draft">
<li>c = λ · f, E = h · c / λ</li>
<li>rövidebb hullám: nagyobb frekvencia, nagyobb fotonenergia</li>
</ul>
<h3>7. A tartományok és tulajdonságaik</h3>
<table><thead><tr><th>Tartomány</th><th>Hullámhossz</th><th>Jellemző, példa</th></tr></thead><tbody><tr><td>rádió</td><td>1 m felett</td><td>nagy hatótáv, megkerüli az akadályt; műsorszórás</td></tr><tr><td>mikrohullám</td><td>1 mm – 1 m</td><td>jól irányítható, vizet melegít; radar, Wi-Fi, mobil</td></tr><tr><td>infravörös</td><td>780 nm – 1 mm</td><td>hősugárzás; hőmérés, távirányító, optikai szál</td></tr><tr><td>látható</td><td>380–780 nm</td><td>a szem érzékeli; kamera</td></tr><tr><td>ultraibolya</td><td>10–380 nm</td><td>kémiai hatás, fluoreszcencia; fertőtlenítés</td></tr><tr><td>röntgen</td><td>0,01–10 nm</td><td>elektronoktól, átmegy a lágy szöveten; orvosi kép</td></tr><tr><td>gamma</td><td>0,01 nm alatt</td><td>atommagból, nagyon áthatoló; sugárkezelés</td></tr></tbody></table>
<ul class="draft">
<li>ionizáló: gamma, röntgen, az ultraibolya rövid vége</li>
<li>a röntgen és a gamma átfed, az eredetük más</li>
</ul>
<h3>8. Radaros távolságmérés</h3>
<ul class="draft">
<li>rajz: radar, tárgy, oda-vissza nyíl</li>
</ul>
${FIG_ECHO}
<ul class="draft">
<li>rádióimpulzus, visszhang, futásidő
<ul><li>D = c · t / 2; 1 µs = 150 m</li></ul></li>
<li>alsó határ: az impulzus hossza</li>
<li>felső határ: ismétlési idő, teljesítmény, visszaverő felület, csillapítás</li>
<li>hol: hajó, repülő</li>
</ul>
<h3>9. Sebességmérés Doppler-hatással</h3>
<ul class="draft">
<li>közeledik: nagyobb a visszavert frekvencia; távolodik: kisebb</li>
<li>Δf ≈ 2 · v · cos α · f₀ / c
<ul><li>a 2-es oka: a tárgy előbb mozgó megfigyelő, aztán mozgó forrás</li><li>ferdén kisebbet mér</li></ul></li>
<li>szám: 24,125 GHz, 100 km/h → 4,47 kHz</li>
<li>egyszerű folyamatos hullámú: csak sebesség; impulzusos, frekvenciamodulált: távolság is</li>
<li>hol: traffipax, riasztó, légiforgalmi radar</li>
</ul>
<h3>Le ne maradjon</h3>
<ul class="draft">
<li>a kettes osztó az oda-vissza út miatt</li>
<li>érzékelőnként elv, előny, hátrány, példa</li>
<li>tartományonként hullámhossz és egy felhasználás</li>
</ul>`,
        keyPoints: ["Három rajz: fotocella, spektrum, radar.", "1 µs → 150 m.", "100 km/h → 4,47 kHz."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi az elektromágneses spektrum?", a: "Az elektromágneses hullámok teljes skálája hullámhossz (vagy frekvencia) szerint, a rádióhullámtól a gammasugárzásig." },
      { level: "alap", q: "Hogyan függ össze a hullámhossz, a frekvencia és a foton energiája?", a: "Rövidebb hullámhosszhoz nagyobb frekvencia és nagyobb fotonenergia tartozik." },
      { level: "alap", q: "Sorold fel a spektrum hét tartományát a leghosszabb hullámtól!", a: "Rádió, mikrohullám, infravörös, látható, ultraibolya, röntgen, gamma." },
      { level: "alap", q: "Mi a fényérzékelők közös alapja?", a: "A foton energiája elektront mozdít ki a helyéről, és ebből villamos jel lesz: áram vagy ellenállás-változás." },
      { level: "alap", q: "Hogyan mér távolságot a radar?", a: "Rádióhullámot küld ki, és megméri a futásidőt, vagyis hogy mennyi idő múlva jön vissza a jel a tárgyról. A hullám oda-vissza megy, ezért az útja a távolság kétszerese." },
      { level: "alap", q: "Mi a Doppler-hatás (Doppler-effektus) hétköznapi példája?", a: "A szirénázó mentő: közeledve magasabb, távolodva mélyebb a hangja, mert a mozgás sűríti vagy ritkítja a hullámokat." },
      { level: "halado", q: "Hogyan működik a fotocella?", a: "Külső fényelektromos hatással: a fotonok elektronokat ütnek ki a katódból, a pozitív anód összegyűjti őket, így áram folyik." },
      { level: "halado", q: "Mi a fotocella előnye és hátránya?", a: "Előny: gyors, és adott hullámhosszon az árama arányos a fénnyel. Hátrány: nagy, törékeny, kis áramú, külön feszültségforrás kell hozzá." },
      { level: "halado", q: "Miért félrevezető, ha a fénysorompót vagy az alkonykapcsolót „fotocellának” hívják?", a: "Mert ezekben ma félvezetős érzékelő van, nem légüres fotocella." },
      { level: "halado", q: "Miért csökken a fotoellenállás ellenállása fényben?", a: "A fény elektron–lyuk párokat kelt a félvezetőben (belső fényelektromos hatás). Több a töltéshordozó, ezért jobban vezet." },
      { level: "halado", q: "Mekkora a fotoellenállás ellenállása sötétben és erős fényben?", a: "Sötétben jellemzően MΩ nagyságrendű, erős fényben néhány száz Ω – néhány kΩ." },
      { level: "halado", q: "Mik a CdS fotoellenállás előnyei és hátrányai?", a: "Előny: olcsó, egyszerű, a szemhez hasonló érzékenységű. Hátrány: lassú (10–100 ms), nem lineáris, nagy a gyártási szórása (a darabok eltérnek egymástól), hőfüggő, a kadmium miatt korlátozott." },
      { level: "halado", q: "Hogyan keletkezik a fotodióda fényárama?", a: "A fény a pn-átmenet környezetében elektron–lyuk párokat kelt, az átmenet belső tere pedig szétválasztja őket." },
      { level: "halado", q: "Mi a fotodióda előnye és hátránya?", a: "Előny: gyors (ns–µs) és széles tartományban lineáris. Hátrány: az árama kicsi (jellemzően µA), ezért erősíteni kell." },
      { level: "halado", q: "Miben más a fototranzisztor, mint a fotodióda?", a: "A fény a bázisáramot helyettesíti, és a tranzisztor fel is erősíti. Az árama nagyságrendileg százszoros, viszont lassabb (µs) és kevésbé lineáris." },
      { level: "halado", q: "Mit tartalmaz a TSL235R, és milyen a kimenete?", a: "Fotodiódát és áram–frekvencia átalakítót egy tokban. Kimenete a megvilágítással arányos frekvenciájú négyszögjel." },
      { level: "halado", q: "Milyen hullámhosszakat lát az emberi szem, és hol a legérzékenyebb?", a: "Kb. 380–780 nm-t (kerekítve 400–700 nm). Nappal kb. 555 nm-en, a sárgászöldnél a legérzékenyebb." },
      { level: "halado", q: "Mi a látható színek sorrendje a rövidebb hullámtól a hosszabb felé?", a: "Ibolya, kék, zöld, sárga, narancs, vörös." },
      { level: "halado", q: "Jellemezd a mikrohullámot!", a: "1 mm – 1 m, 300 MHz – 300 GHz. Jól irányítható, a vizet melegíti. Radar, Wi-Fi, mobil, műhold, mikrosütő." },
      { level: "halado", q: "Jellemezd az infravörös tartományt!", a: "780 nm – 1 mm, 300 GHz – 385 THz. Hősugárzás. Hőmérés, távirányító, optikai szál." },
      { level: "halado", q: "Jellemezd az ultraibolya tartományt!", a: "10–380 nm, 790 THz – 30 PHz. Kémiai hatása van, fluoreszcenciát kelt, károsítja a bőrt. Fertőtlenítésre használják." },
      { level: "halado", q: "Mi a radaros távolságmérés képlete, és mekkora távolság felel meg 1 µs futásidőnek?", a: "D = c · t / 2. 1 µs futásidő = 150 m távolság." },
      { level: "halado", q: "Mit mutat a Doppler-radarnál a visszavert frekvencia?", a: "Ha nagyobb a kibocsátottnál, a tárgy közeledik; ha kisebb, távolodik. A különbség arányos a sebességgel." },
      { level: "intenziv", q: "Mikor lép ki elektron a fotocella katódjából?", a: "Ha a foton energiája eléri a kilépési munkát: h · f ≥ W. A határhullámhossznál hosszabb hullámú fény erősítve sem ad áramot." },
      { level: "intenziv", q: "Mi a fotodióda két üzemmódja?", a: "Záróirányú előfeszítéssel: a fényáram arányos a megvilágítással, és gyors. Előfeszítés nélkül: fényelem, maga ad feszültséget (napelem)." },
      { level: "intenziv", q: "Miért nem érzékel a szilícium fotodióda kb. 1100 nm felett?", a: "A foton energiája kisebb a tiltott sávnál: λ ≈ 1240 / 1,12 ≈ 1107 nm a határ." },
      { level: "intenziv", q: "Mely tartományok ionizálók?", a: "A gamma, a röntgen és az ultraibolya legrövidebb hullámú része. A látható fény, az infravörös, a mikrohullám és a rádióhullám nem." },
      { level: "intenziv", q: "A látható fény elektront üt ki a fotocella katódjából. Miért nem számít mégis ionizálónak?", a: "A fém katódból (vagy félvezetőből) néhány eV is elég egy elektron kiszabadításához. Az ionizálás különálló atomból vagy molekulából szakít ki elektront, ehhez jellemzően 10 eV körüli vagy nagyobb energia kell, amit a látható fény (kb. 1,6–3,3 eV) nem ér el." },
      { level: "intenziv", q: "Mi a fő különbség a röntgen- és a gammasugárzás között?", a: "A keletkezés helye: a röntgen az elektronoktól (elektronhéj, fékeződés), a gamma az atommagból ered. A tartományuk átfed." },
      { level: "intenziv", q: "Mi korlátozza az impulzusradar legkisebb és legnagyobb mérhető távolságát?", a: "A legkisebbet az impulzus hossza, mert adás közben nem vesz. A legnagyobbat az ismétlési idő, az adóteljesítmény, a visszaverő felület és a csillapítás." },
      { level: "intenziv", q: "Melyik radar mér távolságot, és melyik csak sebességet?", a: "Az egyszerű, folyamatos hullámú Doppler-modul csak sebességet. Távolsághoz impulzusos vagy frekvenciamodulált radar kell." },
      { level: "intenziv", q: "Mi a Doppler-eltolódás képlete visszavert jelnél, és miért van benne 2-es?", a: "Δf ≈ 2 · v · f₀ / c. A mozgó tárgy eltolt frekvenciát „hall”, majd mozgó forrásként veri vissza, így az eltolódás kétszer lép fel." },
      { level: "intenziv", q: "Mekkora a Doppler-eltolódás 24,125 GHz-en, 100 km/h-nál?", a: "100 km/h = 27,8 m/s, ebből Δf ≈ 2 · 27,8 · 24,125 · 10⁹ / (3 · 10⁸) ≈ 4,47 kHz." },
      { level: "intenziv", q: "Mi a koszinuszhiba?", a: "A radar csak a sugárirányú sebességet érzékeli: Δf ≈ 2 · v · cos α · f₀ / c. Ferdén mérve a valódinál kisebb értéket mutat, merőleges mozgásnál nullát." }
    ],

    quiz: [
      { level: "alap", q: "Melyik sorrend halad a hosszabb hullámhossztól a rövidebb felé?", options: ["rádió, látható, infravörös, röntgen", "infravörös, rádió, röntgen, látható", "rádió, infravörös, látható, röntgen", "látható, röntgen, rádió, infravörös"], answer: 2, explain: "A rádióhullám a leghosszabb, majd a mikrohullám, az infravörös, a látható, az ultraibolya, a röntgen és a gamma következik." },
      { level: "alap", q: "Mi a fényérzékelő feladata?", options: ["Mérhető villamos jelet ad a ráeső fényből.", "Felerősíti, majd továbbsugározza a gyenge fényt.", "Más hullámhosszúvá alakítja a ráeső fényt.", "Összegyűjti és egy pontba vetíti a fényt."], answer: 0, explain: "Az érzékelő áramot indít, vagy megváltozik az ellenállása. A fény erősítése, átalakítása vagy fókuszálása más eszközök dolga." },
      { level: "alap", q: "A radar megméri, mennyi idő múlva jön vissza a jel, és ebből kiszámolja a megtett utat. Miért kell ezt kettővel osztani?", options: ["mert a visszavert jel feleakkora sebességgel halad", "mert az adó és a vevő külön antennát használ", "mert a céltárgy elnyeli a jel energiájának felét", "mert a jel oda és vissza is megteszi a távolságot"], answer: 3, explain: "A mért idő az oda- és a visszaút idejét is tartalmazza, a távolság ennek az útnak a fele. A jel visszafelé is ugyanolyan gyors." },
      { level: "alap", q: "Egy tárgyról a kibocsátottnál kisebb frekvenciájú radarjel jön vissza. Mit tudunk meg ebből?", options: ["A tárgy áll, de nagyon messze van.", "A tárgy távolodik a radartól.", "A tárgy kicsi, gyengén veri vissza a jelet.", "A tárgy a radar körül, azonos távolságban halad."], answer: 1, explain: "Távolodáskor a hullámok széthúzódnak, a frekvencia csökken. A távolság a visszaérkezés idejét, a méret a visszhang erősségét befolyásolja. Azonos távolságban haladó tárgynál nem változna a frekvencia." },
      { level: "halado", q: "Mi történik a fotocellában, ha megfelelő fény éri?", options: ["A katódból elektronok lépnek ki, és az anódhoz jutnak.", "A félvezető réteg ellenállása több nagyságrendet csökken.", "A pn-átmenet belső tere szétválasztja a töltéspárokat.", "A bázisba jutó fényáramot a tranzisztor felerősíti."], answer: 0, explain: "Ez a külső fényelektromos hatás. A többi sorrendben a fotoellenállás, a fotodióda és a fototranzisztor működése." },
      { level: "halado", q: "Sötétből erős fénybe kerül egy CdS fotoellenállás. Mi történik vele?", options: ["Feszültséget kezd termelni, külső táp nélkül is.", "A katódja elektronokat bocsát ki a légüres térbe.", "Több nagyságrenddel jobban kezdi vezetni az áramot.", "A kimenetén a fénnyel arányos frekvencia jelenik meg."], answer: 2, explain: "A fény töltéshordozókat kelt: az ellenállása MΩ-ról néhány száz Ω – néhány kΩ-ra csökken. Passzív szenzor, magától nem ad feszültséget, és frekvenciakimenete sincs." },
      { level: "halado", q: "Melyik a fotoellenállás jellegzetes hátránya?", options: ["µA-es áramát külön erősíteni kell", "tíz–száz ms nagyságrendű válaszideje van", "légüres üvegcsöve könnyen eltörik", "a szem által látott fényre érzéketlen"], answer: 1, explain: "A fotoellenállás lassú. A kis áram a fotodiódára, a törékeny üvegcső a fotocellára jellemző, a látható fényre pedig a CdS éppen érzékeny." },
      { level: "halado", q: "Mi jellemzi a fototranzisztort a fotodiódához képest?", options: ["arányosabb a jele, de törékenyebb a szerkezete", "táp nélkül is feszültséget ad, de erős fényt kér", "kisebb a mérete, de légüres tokot igényel", "nagyobb az árama, de lassabban követi a fényt"], answer: 3, explain: "A tranzisztor felerősíti a fény keltette áramot, nagyságrendileg százszorosra, cserébe lassabb és kevésbé lineáris." },
      { level: "halado", q: "Néhány nanoszekundumos fényimpulzusokat kell venni. Melyik érzékelő való erre?", options: ["fotodióda", "fototranzisztor", "fotoellenállás", "piroelektromos detektor"], answer: 0, explain: "A fotodióda válaszideje ns–µs nagyságrendű. A fototranzisztoré µs, a fotoellenállásé 10–100 ms, a piroelektromos detektor pedig a hőmérséklet változására reagál." },
      { level: "halado", q: "Hol a legérzékenyebb az emberi szem nappali látásnál?", options: ["kb. 450 nm-en, a kéknél", "kb. 650 nm-en, a vörösnél", "kb. 555 nm-en, a sárgászöldnél", "kb. 900 nm-en, az infravörösnél"], answer: 2, explain: "A csúcs 555 nm körül van. A 900 nm nem is látható; a szilícium fotodióda csúcsa van ott." },
      { level: "halado", q: "Melyik tartományban dolgozik a távirányító és az optikai szál?", options: ["ultraibolya", "infravörös", "mikrohullám", "rádióhullám"], answer: 1, explain: "Mindkettő infravörös fényt használ. Az infravörös a 780 nm és 1 mm közötti tartomány." },
      { level: "halado", q: "A radar visszhangja 20 µs múlva érkezik meg. Milyen messze van a tárgy?", options: ["6 km", "1,5 km", "30 km", "3 km"], answer: 3, explain: "D = c · t / 2 = 3 · 10⁸ · 20 · 10⁻⁶ / 2 = 3000 m. A 6 km az oda-vissza út teljes hossza." },
      { level: "intenziv", q: "Egy 2,5 eV kilépési munkájú katódot 620 nm-es (2 eV-os) fény ér, és nem folyik áram. Mivel lehet áramot kapni?", options: ["gyengébb, de 450 nm-es fénnyel", "erősebb, szintén 620 nm-es fénnyel", "hosszabb ideig tartó megvilágítással", "nagyobb katódfelület megvilágításával"], answer: 0, explain: "Egy foton energiájának el kell érnie a kilépési munkát, itt 1240 / 2,5 = 496 nm vagy annál rövidebb hullám kell. A 450 nm-es foton energiája kb. 2,76 eV, ez elég. A többi csak több, de ugyanolyan gyenge fotont jelent." },
      { level: "intenziv", q: "Miért nem érzékel a szilícium fotodióda 1107 nm-nél hosszabb hullámú fényt?", options: ["mert az ilyen fényt a pn-átmenet visszaveri", "mert az ilyen fény csak lassan terjed benne", "mert az ilyen foton energiája kevés a tiltott sávhoz", "mert az ilyen foton ionizálja és telíti az átmenetet"], answer: 2, explain: "1240 / 1,12 ≈ 1107 nm. Hosszabb hullámnál a foton energiája 1,12 eV alatt marad, nem kelt elektron–lyuk párt." },
      { level: "intenziv", q: "Mi történik, ha a fotodiódát előfeszítés nélkül világítjuk meg?", options: ["fotoellenállásként csökken az ellenállása", "fényelemként feszültséget állít elő", "LED-ként infravörös fényt bocsát ki", "tranzisztorként erősíti a fényáramot"], answer: 1, explain: "Előfeszítés nélkül a belső tér által szétválasztott töltésekből feszültség lesz. Ezen alapul a napelem." },
      { level: "intenziv", q: "Mi különbözteti meg elsősorban a röntgen- és a gammasugárzást?", options: ["a terjedés sebessége légüres térben", "az elektronok kiszakításának képessége", "a viselkedés erős mágneses térben", "a sugárzás keletkezésének a helye"], answer: 3, explain: "A röntgen az elektronoktól, a gamma az atommagból ered. Vákuumban egyformán gyorsak, mindkettő ionizáló, és mágneses tér egyiket sem téríti el." },
      { level: "intenziv", q: "Melyik sugárzás ionizáló?", options: ["röntgensugárzás", "infravörös sugárzás", "mikrohullámú sugárzás", "látható fény"], answer: 0, explain: "Ionizáló a gamma, a röntgen és az ultraibolya legrövidebb hullámú része. A másik három fotonjának ehhez kevés az energiája." },
      { level: "intenziv", q: "Mi szab alsó határt az impulzusradar távolságmérésének?", options: ["a céltárgy mérete, mert kis felületről gyenge a visszhang", "a csillapítás, mert a közeg gyengíti a visszavert jelet", "az impulzus hossza, mert adás közben a radar nem vesz", "az ismétlési idő, mert közben új impulzus indulhat el"], answer: 2, explain: "A túl közeli tárgy visszhangja még az adás alatt megjön. A másik három a legnagyobb távolságot korlátozza." },
      { level: "intenziv", q: "Sugárirányban haladó, 100 km/h sebességű autónál Δf = 4,47 kHz. Mennyi lesz, ha a haladás 60°-os szöget zár be a sugárral?", options: ["kb. 4,47 kHz", "kb. 2,23 kHz", "kb. 3,87 kHz", "kb. 8,94 kHz"], answer: 1, explain: "A cos 60° = 0,5 szorzó felezi az eltolódást, a radar 50 km/h-t mutatna. A 3,87 kHz a 30°-os értéke." },
      { level: "intenziv", q: "Miért nem mér távolságot az egyszerű, folyamatos hullámú Doppler-modul?", options: ["A visszavert hullám nem jut el a vevőjéhez.", "A mozgó tárgy megváltoztatja a hullám sebességét.", "A frekvenciája túl nagy a futásidő méréséhez.", "A jelében nincs kezdet, amelytől az idő mérhető."], answer: 3, explain: "Az egyenletes hullámon nem látszik, mikor indult a visszavert rész. Távolsághoz impulzusos vagy frekvenciamodulált radar kell." }
    ],

    sources: [
      "docs/forras/NKXBE1HBNF.md: D2, D3, E1, E2, F8, F10, hibatábla H11, H13, H15, H18, H22",
      "docs/forras/NKXBE1HBNF.md: G4 (K21–K33, K35), G5 (K36–K40), G6 (K41–K45) – jóváhagyott tankönyvi pótlás"
    ]
  };
  // ---------------------------------------------------------------- "Rajz" tab: the three drawings to know by heart
  // Called with window.StudyDraw (assets/draw.js); parts, distractors, grading rules and one solution per drawing.
  function drawings(D) {
    var P = D.PARTS, L = D.L, T = D.T, SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    var ALL8 = [0, 45, 90, 135, 180, 225, 270, 315];

    // ---- 1. photocell
    var tube = { id: "tube", name: "üvegcső", cap: "üvegcső", g: "part", w: 240, h: 100, rots: [0, 90], back: true, draw: function () { return '<rect x="-119" y="-49" width="238" height="98" rx="46" style="' + SF + '"/>'; } };
    var plate = { id: "plate", name: "elektróda", cap: "elektróda", g: "part", w: 20, h: 80, rots: [0, 90, 180, 270], term: [{ id: "a", x: 0, y: 40, dx: 0, dy: 1 }], solid: true, draw: function () { return L("0,-38 0,12", "var(--text)", 7) + L("0,12 0,40"); } };
    var cell = {
      id: "fotocella", title: "Fotocella", w: 340, h: 340, wires: true,
      task: "Rajzold fel a fotocella felépítését és áramkörét, amellyel a fény mérhető! Nevezd meg az elektródákat, és jelöld a fény, valamint a töltéshordozók útját!",
      parts: [tube, plate, P.battery, P.ac, P.ammeter, P.voltmeter, P.resistor, P.capacitor, P.diode, P.coil,
        D.arrow("light", "fény", 90, "var(--warn)", { rots: ALL8 }), D.arrow("electrons", "elektronok", 110, C1, { rots: ALL8 }), D.arrow("holes", "lyukak", 110, C2, { rots: ALL8 }), D.arrow("ions", "protonok", 110, C3, { rots: ALL8 }),
        D.label("cat", "katód"), D.label("an", "anód"), D.label("base", "bázis"), D.label("col", "kollektor"), D.label("em", "emitter"), D.label("pl", "p-réteg"), D.label("nl", "n-réteg")],
      check: function (b) {
        var notHere = "A fotocella alapkapcsolásában nincs rá szükség: ";
        b.foreign({
          resistor: notHere + "ellenállás.", coil: notHere + "tekercs.",
          capacitor: "A kondenzátor nem engedi át az egyenáramot, így a kör megszakadna.",
          diode: "A dióda félvezető, a fotocella viszont légüres cső két elektródával.",
          base: "Bázisa a tranzisztornak van.", col: "Kollektora a tranzisztornak van.", em: "Emittere a tranzisztornak van.",
          pl: "Réteg a félvezetőkben van, a fotocellában nincs.", nl: "Réteg a félvezetőkben van, a fotocellában nincs."
        });
        var cyl = b.need("tube", 1, "Hiányzik, ami a légüres teret körülveszi.")[0];
        var pl = b.need("plate", 2, "Hiányzik egy elektróda.");
        var bat = b.choice("battery", { ac: "Egyenfeszültség kell: váltakozó feszültségnél az anód fél periódusig negatív volna." }, "Hiányzik, ami az elektronokat az anódhoz húzza.");
        var am = b.choice("ammeter", { voltmeter: "Nem feszültségmérő kell: a fény erősségét itt az áram mutatja." }, "Hiányzik a műszer, amelyen a fény erőssége leolvasható.");
        var cat = b.need("cat", 1, "Hiányzik az egyik elektróda neve.")[0], an = b.need("an", 1, "Hiányzik az egyik elektróda neve.")[0];
        var li = b.all("light"), el = b.all("electrons");
        if (!li.length) b.issue("missing", "Hiányzik, ami az elektronokat kiüti.");
        b.choice("electrons", { holes: "A légüres csőben nincsenek lyukak, csak a kilépő elektronok mozognak.", ions: "A fény elektronokat üt ki a katódból, nem protonokat." }, "Hiányzik a töltéshordozók útja.", true);
        if (pl.length < 2) return;
        if (cyl) pl.forEach(function (p) { if (Math.abs(p.x - cyl.x) > cyl.w / 2 || Math.abs(p.y - cyl.y) > cyl.h / 2) b.issue("place", "Ez az elektróda az üvegcsövön kívül van.", p); });

        // Everything below depends on which plate is the cathode. If swapping the two names explains the
        // drawing better, only the names are wrong (one mistake), not all directions.
        function rest(K, A) {
          var out = [];
          function add(kind, text) { out.push([kind, text].concat([].slice.call(arguments, 2))); }
          li.forEach(function (p) {
            if (b.off(p, p.tail, K) > 50) add(b.off(p, p.tail, A) <= 50 ? "place" : "dir", "A fénynek a katódra kell esnie, onnan üti ki az elektronokat.", p);
            else if (b.dist(p.tip, K) > 55) add("place", "A fény nyila nem ér el a katódig.", p);
          });
          el.forEach(function (p) {
            var f = b.frac(p, K, A);
            if (b.off(p, K, A) > 50) add("dir", "Az elektronok a katódból lépnek ki, és az anód felé haladnak.", p);
            else if (f < 0.1 || f > 0.9 || b.dist(p, { x: K.x + (A.x - K.x) * f, y: K.y + (A.y - K.y) * f }) > 50) add("place", "Az elektronok útja a két elektróda között, a csőben van.", p);
          });
          if (bat && am) circuit(K, A, add);
          return out;
        }
        function circuit(K, A, add) {
          var k = K.term[0], a = A.term[0], m = bat.term[0], q = bat.term[1], th = [am].concat(b.all("resistor"));
          if (!b.wires.length) { add("wire", "Az elemek nincsenek összekötve."); return; }
          if (b.linked(am.term[0], am.term[1])) { add("wire", "Az árammérő két kivezetése össze van kötve, így nem mér.", am); return; }
          if (b.linked(m, q)) { add("wire", "A feszültségforrás rövidre van zárva.", bat); return; }
          if (b.linked(k, a)) { add("wire", "A két elektróda össze van kötve, ezért nincs köztük feszültség.", K, A); return; }
          if (b.linked(m, q, [am])) { add("wire", "Az árammérő párhuzamosan van kötve a forrással. Sorosan kell bekötni.", am); return; }
          if (b.linked(k, a, [am])) { add("wire", "Az árammérő párhuzamosan van kötve a csővel. Sorosan kell bekötni.", am); return; }
          var good = b.linked(k, m, th) && b.linked(a, q, th), rev = b.linked(k, q, th) && b.linked(a, m, th);
          if (!good && !rev) { add("wire", "Nem zárt az áramkör: végig kell járni a forrás egyik sarkától a csövön át a másikig."); return; }
          if (rev) add("pol", "Fordított a feszültség: az anódnak kell pozitívnak lennie, hogy vonzza az elektronokat.", bat);
          var plain = good ? b.linked(k, m, th.slice(1)) && b.linked(a, q, th.slice(1)) : b.linked(k, q, th.slice(1)) && b.linked(a, m, th.slice(1));
          if (plain) add("wire", "Az árammérő nincs benne a körben: sorosan kell bekötni.", am);
        }
        function push(list) { list.forEach(function (x) { b.issue.apply(null, x); }); }
        if (cat && an) {
          var K = b.near(cat, pl), A = b.near(an, pl);
          if (K === A) { b.issue("label", "Mindkét név ugyanahhoz az elektródához van közelebb.", cat, an); return; }
          var r1 = rest(K, A), r2 = rest(A, K);
          if (r2.length + 1 < r1.length) { b.issue("label", "A katód és az anód neve fel van cserélve.", cat, an); push(r2); } else push(r1);
        } else {
          var one = cat ? b.near(cat, pl) : an ? pl.filter(function (p) { return p !== b.near(an, pl); })[0] : null;
          var other = function (x) { return pl[0] === x ? pl[1] : pl[0]; };
          if (one) push(rest(one, other(one)));
          else { var q1 = rest(pl[0], pl[1]), q2 = rest(pl[1], pl[0]); push(q1.length <= q2.length ? q1 : q2); }
        }
      },
      solution: {
        p: [{ id: "t", t: "tube", x: 170, y: 90, r: 0 }, { id: "k", t: "plate", x: 90, y: 100, r: 0 }, { id: "a", t: "plate", x: 250, y: 100, r: 0 },
          { id: "l", t: "light", x: 140, y: 60, r: 135 }, { id: "e", t: "electrons", x: 170, y: 110, r: 0 },
          { id: "n1", t: "cat", x: 50, y: 160, r: 0 }, { id: "n2", t: "an", x: 290, y: 160, r: 0 },
          { id: "b", t: "battery", x: 130, y: 230, r: 0 }, { id: "m", t: "ammeter", x: 210, y: 230, r: 0 }],
        w: [{ id: "w1", a: "k.a", b: "b.a" }, { id: "w2", a: "b.b", b: "m.a" }, { id: "w3", a: "m.b", b: "a.a" }]
      },
      say: ["A fény a katódból elektronokat üt ki, ha a foton energiája eléri a kilépési munkát.", "A pozitív anód magához húzza az elektronokat, a körben áram folyik.", "Adott hullámhosszon az áram arányos a fény erősségével, ezt méri az árammérő."]
    };

    // ---- 2. spectrum
    var BANDS = [["radio", "rádióhullám"], ["micro", "mikrohullám"], ["ir", "infravörös"], ["vis", "látható fény"], ["uv", "ultraibolya"], ["xray", "röntgen"], ["gamma", "gamma"]];
    var LIMITS = [["l1", "1 m", 0], ["l2", "1 mm", 1], ["l3", "780 nm", 2], ["l4", "380 nm", 3], ["l5", "10 nm", 4], ["l6", "0,01 nm", 5]];
    function band(id, s) { return { id: id, name: s, g: "part", w: 112, h: 30, rots: [0], text: true, draw: function () { return '<rect x="-55" y="-14" width="110" height="28" rx="6" class="dr-blk"/>' + T(0, 4.5, s, "font-weight:700"); } }; }
    function limit(id, s) { return { id: id, name: "határ: " + s, g: "label", w: 70, h: 20, rots: [0], text: true, draw: function () { return T(0, 4.5, s, "font-weight:700;fill:" + C1); } }; }
    function grow(id, s, col) { return D.arrow(id, s, 170, col); }
    var eye = { id: "eye", name: "a szem ezt látja", g: "label", w: 80, h: 34, rots: [0], text: true, draw: function () { return T(0, -2, "a szem", "font-weight:700;fill:" + C4) + T(0, 12, "ezt látja", "font-weight:700;fill:" + C4); } };
    var foreignBand = { ultra: "Az ultrahang hanghullám, nem elektromágneses sugárzás.", alpha: "Az alfa-sugárzás részecskékből (héliummagokból) áll, nem elektromágneses hullám.", beta: "A béta-sugárzás elektronokból áll, nem elektromágneses hullám.", cathode: "A katódsugárzás elektronok árama, nem elektromágneses hullám." };
    var spectrum = {
      id: "spektrum", title: "Elektromágneses spektrum", w: 340, h: 390,
      task: "Állítsd össze az elektromágneses spektrum skáláját függőlegesen! Jelöld a tartományok határait, azt a részt, amelyet a szem lát, és hogy merre nő a hullámhossz, illetve a fotonenergia!",
      parts: BANDS.map(function (x) { return band(x[0], x[1]); }).concat([band("ultra", "ultrahang"), band("alpha", "alfa-sugárzás"), band("beta", "béta-sugárzás"), band("cathode", "katódsugárzás"),
        grow("lambda", "a hullámhossz nő", C2), grow("energy", "a fotonenergia nő", C3), grow("speed", "a sebesség nő", C1), eye],
        LIMITS.map(function (x) { return limit(x[0], x[1]); }), [limit("x1", "1 km"), limit("x2", "1 cm"), limit("x3", "1 µm"), limit("x4", "555 nm"), limit("x5", "100 nm")]),
      check: function (b) {
        b.foreign(foreignBand);
        b.foreign({ speed: "A terjedési sebesség vákuumban minden tartományban ugyanaz: c.", x1: "Az 1 km nem határ két tartomány között.", x2: "Az 1 cm a mikrohullámon belül van, nem határ.", x3: "Az 1 µm az infravörösön belül van, nem határ.", x4: "Az 555 nm a szem érzékenységi csúcsa, nem határ.", x5: "A 100 nm az ultraibolyán belül van, nem határ." });
        var got = [];
        BANDS.forEach(function (x, i) { var p = b.need(x[0], 1, "Hiányzik egy tartomány.")[0]; if (p) got.push({ p: p, i: i }); });
        var lim = LIMITS.map(function (x) { return { p: b.need(x[0], 1, "Hiányzik egy határérték.")[0], g: x[2] }; }).filter(function (x) { return x.p; });
        var ey = b.need("eye", 1, "Nincs jelölve, melyik részt látja a szem.")[0];
        var arr = { lambda: b.need("lambda", 1, "Nincs jelölve, merre nő a hullámhossz.")[0], energy: b.need("energy", 1, "Nincs jelölve, merre nő a fotonenergia.")[0] };
        if (got.length < 2) return;
        got.sort(function (a, c) { return a.p.y - c.p.y; });
        got.forEach(function (a, i) { if (i && a.p.y - got[i - 1].p.y < 12) b.issue("place", "Két tartomány egymás mellett vagy egymáson van. A skála egy oszlop legyen.", a.p, got[i - 1].p); });
        // Longest run in the right order (either direction); whatever is outside it is misplaced.
        function longest(seq) {
          var runs = [], best = [];
          seq.forEach(function (v, i) {
            var pre = [];
            for (var j = 0; j < i; j++) if (seq[j] < v && runs[j].length > pre.length) pre = runs[j];
            runs.push(pre.concat([i]));
            if (runs[i].length > best.length) best = runs[i];
          });
          return best;
        }
        var down = longest(got.map(function (x) { return x.i; })), upw = longest(got.map(function (x) { return -x.i; }));
        var radioTop = down.length >= upw.length, keep = radioTop ? down : upw;
        got.forEach(function (x, i) { if (keep.indexOf(i) < 0) b.issue("order", "Ez a tartomány nem jó helyen van a sorban.", x.p); });
        if (keep.length === got.length) lim.forEach(function (x) { // limits are judged once the order is right: no double penalty
          var i = got.findIndex(function (q) { return q.i === x.g; }), j = got.findIndex(function (q) { return q.i === x.g + 1; });
          if (i < 0 || j < 0 || Math.abs(i - j) !== 1) return;
          var gap = -1, bd = 1e9;
          for (var k = 1; k < got.length; k++) { var d = Math.abs((got[k - 1].p.y + got[k].p.y) / 2 - x.p.y); if (d < bd) { bd = d; gap = k; } }
          if (gap !== Math.max(i, j)) b.issue("place", "Ez a határ nem e két tartomány közé tartozik.", x.p);
        });
        if (ey) {
          var v = got.filter(function (x) { return x.i === 3; })[0], n = got.slice().sort(function (a, c) { return Math.abs(a.p.y - ey.y) - Math.abs(c.p.y - ey.y); })[0];
          if (v && n !== v) b.issue("place", "Nem ezt a tartományt látja a szem.", ey);
        }
        [["lambda", radioTop ? -1 : 1, "A hullámhossz a rádióhullám felé nő."], ["energy", radioTop ? 1 : -1, "A fotonenergia a gammasugárzás felé nő."]].forEach(function (x) { var p = arr[x[0]]; if (p && p.dir.y * x[1] < 0.5) b.issue("dir", x[2], p); });
      },
      solution: {
        p: BANDS.map(function (x, i) { return { id: "b" + i, t: x[0], x: 140, y: 40 + i * 45 - (i % 2 ? 5 : 0), r: 0 }; })
          .concat(LIMITS.map(function (x, i) { return { id: "l" + i, t: x[0], x: 40, y: 60 + i * 45 + (i % 2 ? 5 : 0), r: 0 }; }))
          .concat([{ id: "e", t: "eye", x: 240, y: 170, r: 0 }, { id: "a1", t: "lambda", x: 290, y: 180, r: 270 }, { id: "a2", t: "energy", x: 320, y: 180, r: 90 }]),
        w: []
      },
      say: ["Mindegyik elektromágneses hullám, vákuumban fénysebességgel terjed; csak a hullámhosszuk más.", "Rövidebb hullám: nagyobb frekvencia és nagyobb fotonenergia (E = h · c / λ).", "A szem kb. 380–780 nm között lát, ez a skála igen keskeny része.", "A röntgen és a gamma átfed; a gamma az atommagból ered."]
    };

    // ---- 3. radar
    var RED = { rots: [0, 90, 180, 270], g: "part" };
    function chip(id, s, w) { return { id: id, name: "felirat: " + s, g: "label", w: w || Math.max(60, s.length * 7.2 + 14), h: 26, rots: [0], text: true, draw: function () { return T(0, 4.5, s, "font-weight:700"); } }; }
    var antenna = { id: "antenna", name: "antenna", cap: "antenna", g: "part", w: 40, h: 60, rots: RED.rots, r0: 90, draw: function () { return '<path d="M8 -26A30 30 0 0 0 8 26" style="fill:none;stroke:var(--text);stroke-width:4;stroke-linecap:round"/>' + L("-7,0 12,0", "var(--text)", 3); } };
    var car = { id: "car", name: "tárgy", cap: "tárgy", g: "part", w: 70, h: 40, rots: [0], draw: function () { return '<path d="M-31 9V-3L-18 -5L-11 -15H9L17 -5L31 -3V9Z" style="' + SF + '"/><circle cx="-16" cy="10" r="6" style="fill:var(--text)"/><circle cx="16" cy="10" r="6" style="fill:var(--text)"/>'; } };
    var speaker = { id: "speaker", name: "hangszóró", cap: "hangszóró", g: "part", w: 40, h: 50, rots: RED.rots, r0: 90, draw: function () { return '<path d="M-14 -8H-4L10 -20V20L-4 8H-14Z" style="' + SF + '"/>'; } };
    var lens = { id: "lens", name: "lencse", cap: "lencse", g: "part", w: 30, h: 60, rots: [0, 90], draw: function () { return '<path d="M0 -27Q14 0 0 27Q-14 0 0 -27Z" style="' + SF + '"/>'; } };
    var radar = {
      id: "radar", title: "Radaros távolságmérés",
      notes: [["Hogyan számolod a távolságot?", "f0 f1 f2 f3 f4"], ["Mit jelent a t?", "t0 t1 t2"], ["Mit jelent a c?", "c0 c1 c2"]], w: 340, h: 340,
      task: "Rajzold fel, hogyan mér a radar távolságot! Jelöld a jel útját oda és vissza!",
      parts: [antenna, car, speaker, lens, P.diode,
        D.arrow("out", "kiküldött impulzus", 150, C1), D.arrow("echo", "visszhang", 150, C2), D.arrow("sound", "hanghullám", 150, C3), D.arrow("shift", "frekvenciaeltolódás", 160, C4),
        chip("f0", "D = c · t / 2"), chip("f1", "D = c · t"), chip("f2", "D = 2 · c · t"), chip("f3", "D = v · t / 2"), chip("f4", "Δf ≈ 2 · v · f₀ / c", 140),
        chip("t0", "t: oda-vissza út ideje"), chip("t1", "t: csak az odaút ideje"), chip("t2", "t: az impulzus hossza"),
        chip("c0", "c: fénysebesség"), chip("c1", "c: hangsebesség"), chip("c2", "c: a tárgy sebessége")],
      check: function (b) {
        b.foreign({ speaker: "A radar rádióhullámot küld, nem hangot.", lens: "A radarhoz nem kell lencse, a rádióhullámot az antenna irányítja.", diode: "Ebben a rajzban nincs áramköri elem.", sound: "A radar jele rádióhullám, nem hang.", shift: "A frekvenciaeltolódás a sebességméréshez kell, a távolságméréshez a futásidő." });
        var a = b.need("antenna", 1, "Hiányzik, ami a jelet kisugározza és veszi.")[0], c = b.need("car", 1, "Hiányzik, amiről a jel visszaverődik.")[0];
        var o = b.need("out", 1, "Hiányzik a jel útja a tárgyig.")[0], e = b.need("echo", 1, "Hiányzik a visszavert jel.")[0];
        b.choice("f0", { f1: "A t alatt a jel oda és vissza is megteszi az utat, ezért felezni kell.", f2: "Nem szorozni, hanem osztani kell 2-vel: a jel az utat kétszer teszi meg.", f3: "A képletben a jel sebessége, c áll, nem a tárgyé.", f4: "Ez a sebességmérés (Doppler) képlete." }, "Hiányzik a távolság képlete.");
        b.choice("t0", { t1: "A radar a visszhang megérkezéséig mér: ez az oda-vissza út ideje.", t2: "Az impulzus hossza a legkisebb mérhető távolságot szabja meg, nem ez a t." }, "Nincs megadva, mit jelent a t.");
        b.choice("c0", { c1: "A rádióhullám fénysebességgel terjed.", c2: "A c a jel terjedési sebessége, nem a tárgyé." }, "Nincs megadva, mit jelent a c.");
        if (!a || !c) return;
        if (b.dist(a, c) < 90) b.issue("place", "Az antenna és a tárgy között legyen hely a jel útjának.", a, c);
        else if (b.off(a, a, c) > 50) b.issue("dir", "Az antenna nem a tárgy felé néz.", a);
        [[o, a, c, "A kiküldött impulzus az antennától a tárgy felé halad."], [e, c, a, "A visszhang a tárgytól az antenna felé halad."]].forEach(function (x) {
          if (!x[0]) return;
          var f = b.frac(x[0], x[1], x[2]);
          if (b.off(x[0], x[1], x[2]) > 50) b.issue("dir", x[3], x[0]);
          else if (f < 0.1 || f > 0.9 || b.dist(x[0], { x: x[1].x + (x[2].x - x[1].x) * f, y: x[1].y + (x[2].y - x[1].y) * f }) > 90) b.issue("place", "A jel útja az antenna és a tárgy között van.", x[0]);
        });
      },
      solution: {
        p: [{ id: "a", t: "antenna", x: 40, y: 80, r: 0 }, { id: "c", t: "car", x: 290, y: 80, r: 0 }, { id: "o", t: "out", x: 160, y: 50, r: 0 }, { id: "e", t: "echo", x: 160, y: 110, r: 180 },
          { id: "f", t: "f0", x: 170, y: 180, r: 0 }, { id: "t", t: "t0", x: 170, y: 220, r: 0 }, { id: "s", t: "c0", x: 170, y: 250, r: 0 }],
        w: []
      },
      say: ["Az antenna rövid rádióimpulzust küld, a tárgy visszaveri.", "A vevő a visszhangig eltelt t időt méri. Ez az oda-vissza út ideje, ezért kell a 2-vel osztás.", "1 µs futásidő 150 m távolságot jelent.", "A sebesség nem ebből, hanem a visszhang frekvenciájának eltolódásából adódik (Doppler-hatás)."]
    };
    return [cell, spectrum, radar];
  }

  window.STUDY_TOPICS["02"].sections.forEach(function (s) { s.html = nb(s.html); });
})();

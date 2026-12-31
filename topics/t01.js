/* Topic 01 – Szenzorok csoportosítása, hőmérsékletmérés, mérőhíd. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBE1HBNF.md only (A2, A3, F1–F8, G1–G3, error table H10, H11, H18–H21).
   Corrected versions used: H10 (diode forward voltage), H11 (800 °C peak stays infrared), H19 (type E = NiCr–CuNi),
   H20 (a thermocouple gives voltage, never resistance), H21 (LM335 output is analogue).
   Idealised curves: NTC exponential through the two read-off end points, PTC smooth step, Pt100 with alpha = 0.004,
   type K with a constant 42 µV/°C. All are labelled "jellegre helyes" for the learner. */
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
  function row(kids) { return h("div", { class: "t01-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t01-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t01w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t01w *{box-sizing:border-box}" +
    ".t01w .t01-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t01w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t01w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t01w button:disabled{opacity:.45;cursor:default}" +
    ".t01w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t01w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t01w svg text.t01-b{font-weight:700}" +
    ".t01w svg text.t01-sm{fill:var(--muted)}" +
    ".t01w svg text.t01-c1{fill:var(--sig1);font-weight:700}" +
    ".t01w svg text.t01-c2{fill:var(--sig2);font-weight:700}" +
    ".t01w svg text.t01-c3{fill:var(--sig3);font-weight:700}" +
    ".t01w svg text.t01-c4{fill:var(--sig4);font-weight:700}" +
    ".t01w svg text.t01-good{fill:var(--good);font-weight:700}" +
    ".t01w .t01-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t01w .t01-sl b{color:var(--accent)}" +
    ".t01w .t01-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t01w .t01-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t01w .t01-box p{margin:0 0 4px}" +
    ".t01w .t01-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t01w .t01-lab{font-weight:700;margin:10px 0 2px}" +
    ".t01w .t01-ok{color:var(--good);font-weight:700}" +
    ".t01w .t01-no{color:var(--bad);font-weight:700}" +
    ".t01w .t01-item{font-size:18px;font-weight:700;text-align:center;border:2px solid var(--accent);background:var(--surface);border-radius:12px;padding:14px 10px;margin:8px 0}" +
    ".t01w .t01-item small{display:block;font-size:14px;font-weight:400;color:var(--muted);margin-top:4px}" +
    ".t01w .t01-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t01w .t01-two button{width:100%;padding:6px 4px;font-size:14px;overflow-wrap:anywhere}" +
    ".t01w .t01-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t01w .t01-four button{padding:6px 2px;font-size:14px}" +
    ".t01w .t01-bin{border:2px dashed var(--border);border-radius:10px;padding:6px;min-height:64px;min-width:0}" +
    ".t01w .t01-bin b{display:block;font-size:13px;margin-bottom:4px}" +
    ".t01w .t01-chip{display:inline-block;font-size:13px;border:1px solid var(--good);border-radius:8px;padding:2px 6px;margin:2px;background:var(--surface);max-width:100%;overflow-wrap:break-word}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t01w" });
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
  var SHY = ["piezo|elektromos", "foto|ellenállás", "nyúlás|mérő", "mérő|kapcsolás", "jel|kondicionálás", "induktivi|tást", "termisz|tor", "önellen|őrzés", "digitali|zálás", "lineari|zálás",
    "feldol|gozó", "mikro|vezérlő", "környe|zetben", "hagyo|mányos", "Hagyo|mányos", "intelli|gens", "Intelli|gens", "generá|toros", "paramé|teres", "elektroni|kája", "feszült|séget", "ellen|állásnál", "ellen|állást", "kalibrá|ciót",
    "kiolvasá|sához", "kiolvasás|hoz", "erősí|teni", "energiá|jából", "radar|modul", "szélső|séges", "tarto|mány", "oxidáló|dik", "ellen|állása", "érzé|keny", "kompen|zálás", "Nullmód|szer", "kiegyen|lített", "Tápfe|szültség", "Kitéré|ses", "kompen|zálva"];
  function shy(x) { SHY.forEach(function (w) { x = x.split(w.replace("|", "")).join(w.replace("|", "\u00ad")); }); return x; }
  function table(head, rows) {
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }

  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)";

  var FIG_CHAIN = fig(216, "Mérőlánc: mért mennyiség, szenzor, villamos jel, illesztés és A/D, számítógép",
    FR(8, 14, 96, 54, C2) + FT(56, 38, "Fizikai világ", BOLD) + FT(56, 57, "pl. 25 °C", MUT) +
    FA(106, 41, 128, 41) +
    FR(130, 14, 80, 54, C1) + FT(170, 38, "Szenzor", BOLD) + FT(170, 57, "érzékel", MUT) +
    FA(212, 41, 234, 41) +
    FR(236, 14, 96, 54, C3) + FT(284, 38, "Villamos jel", BOLD) + FT(284, 57, "pl. 2,98 V", MUT) +
    FA(284, 70, 284, 128) +
    FR(196, 130, 136, 64, C4) + FT(264, 156, "Illesztés, A/D", BOLD) + FT(264, 176, "erősít, számot ad", MUT) +
    FA(194, 162, 138, 162) +
    FR(8, 130, 128, 64, "var(--accent)") + FT(72, 156, "Számítógép", BOLD) + FT(72, 176, "„25 °C van”", MUT),
    "A mérőlánc: a hőmérsékletből előbb villamos jel, majd szám lesz.");

  var FIG_ACTPASS = fig(206, "Balra aktív szenzor: magától ad feszültséget. Jobbra passzív szenzor: tápfeszültség kell a kiolvasásához",
    FT(82, 18, "Aktív", BOLD + "fill:" + C1) + FT(258, 18, "Passzív", BOLD + "fill:" + C2) +
    FL("170,8 170,198", "var(--border)", 2, "stroke-dasharray:4 4") +
    FL("48,76 48,50 122,50 122,76") + FL("48,120 48,146 122,146 122,120") +
    FC(48, 98, 22, C1) + FT(48, 94, "~", BOLD) + FT(48, 109, "jel", "") + FC(122, 98, 22) + FT(122, 103, "V", BOLD) +
    FT(82, 170, "maga termel jelet", "") + FT(82, 188, "táp nem kell", "fill:var(--good);" + BOLD) +
    FL("208,88 208,50 308,50 308,72") + FL("208,108 208,146 308,146 308,124") +
    FL("194,88 222,88") + FL("201,98 215,98", "var(--text)", 4) + FL("208,98 208,108") + FT(232, 97, "táp", "", "start") +
    FR(299, 72, 18, 52, C2, "var(--surface)", 2) + FL("288,122 328,72", C2) +
    FT(258, 170, "az ellenállása változik", "") + FT(258, 188, "táp kell hozzá", "fill:var(--warn);" + BOLD),
    "Bal oldalon generátor, jobb oldalon változó ellenállás.");

  var FIG_SMART = fig(262, "Hagyományos szenzor: a gép oldalán van az erősítés, az A/D és a kalibráció. Intelligens szenzor: mindez a szenzor egységében van",
    FT(8, 18, "Hagyományos", BOLD, "start") +
    FR(8, 30, 82, 62, C1) + FT(49, 66, "érzékelő", BOLD) +
    FA(92, 61, 146, 61, C2) + FT(118, 50, "nyers", "") + FT(118, 80, "analóg", "") +
    FR(148, 30, 184, 62, BR) + FT(240, 50, "külső áramkör + gép:", BOLD) + FT(240, 67, "erősítés, A/D,", "") + FT(240, 83, "kalibráció, számítás", "") +
    FT(8, 126, "Intelligens (smart)", BOLD, "start") +
    FR(8, 136, 218, 112, C4) +
    FR(16, 146, 96, 42, C1) + FT(64, 171, "érzékelő", BOLD) +
    FR(122, 146, 96, 42, BR) + FT(170, 164, "jelkondi-", "") + FT(170, 180, "cionálás, A/D", "") +
    FR(16, 198, 96, 42, BR) + FT(64, 223, "mikrovezérlő", "") +
    FR(122, 198, 96, 42, BR) + FT(170, 216, "digitális", "") + FT(170, 232, "interfész", "") +
    FA(228, 219, 270, 219, C4) + FT(250, 208, "kész", "") + FT(250, 238, "érték", "") +
    FR(272, 190, 60, 58, "var(--accent)") + FT(302, 223, "gép", BOLD),
    "Ugyanaz a munka, más helyen: a gép oldalán vagy a szenzor egységén belül.");

  var FIG_DIV = fig(216, "Feszültségosztó: táp, ellenállás, termisztor, föld; a közös pont feszültségkövetőn át az A/D bemenetre megy",
    FT(70, 16, "tápfeszültség", BOLD) + FL("70,22 70,40") + FR(61, 40, 18, 48, BR, "var(--surface)", 2) + FT(52, 69, "R", BOLD, "end") +
    FL("70,88 70,122") + FC(70, 105, 4, C3, C3) + FL("70,105 150,105", C3) +
    FR(61, 122, 18, 48, C2, "var(--surface)", 2) + FL("50,168 90,124", C2) + FT(98, 146, "termisztor", BOLD, "start") + FT(98, 163, "(NTC vagy PTC)", MUT, "start") +
    FL("70,170 70,186") + FL("54,186 86,186", "var(--text)", 3) + FT(70, 204, "föld", "") +
    FL("150,78 150,132 200,105 150,78") + FA(200, 105, 248, 105, C3) +
    FT(166, 52, "feszültségkövető", "") + FT(166, 68, "(nem terheli az osztót)", MUT) +
    FR(250, 82, 78, 46, C4) + FT(289, 110, "A/D", BOLD),
    "A melegedő termisztor elmozdítja a közös pont feszültségét, ezt olvassa az A/D. Ha a termisztor alul van, mint itt: NTC-nél a feszültség csökken, PTC-nél nő.");

  var FIG_DIODE = fig(180, "Stabilizált táp, soros ellenállás és szilíciumdióda; a dióda feszültsége jelzi a hőmérsékletet",
    FT(62, 16, "+8 V, stabil", BOLD) + FL("62,22 62,38") + FR(53, 38, 18, 44, BR, "var(--surface)", 2) + FT(44, 65, "20 kΩ", "", "end") +
    FL("62,82 62,106") + FC(62, 94, 4, C1, C1) +
    '<polygon points="46,106 78,106 62,130" style="fill:var(--surface);stroke:' + C1 + ';stroke-width:2"/>' + FL("46,130 78,130", C1, 3) +
    FL("62,130 62,150") + FL("46,150 78,150", "var(--text)", 3) + FT(62, 170, "föld", "") +
    FA(66, 94, 112, 94, C1) + FT(118, 90, "nyitó-", "", "start") + FT(118, 106, "feszültség", "", "start") +
    FL("206,20 206,142 330,142", BR) + FL("214,40 262,72 318,109", C1, 3) +
    FT(212, 32, "700 mV", "", "start") + FT(296, 128, "410 mV", "", "end") +
    FT(214, 160, "−50 °C", "", "start") + FT(332, 160, "+100 °C", "", "end"),
    "Állandó áram mellett a dióda nyitófeszültsége egyenletesen csökken a melegedéssel.");

  var FIG_TC = fig(180, "Termoelem: két különböző fém a melegpontban összeér, a hidegpontnál mérjük a feszültséget",
    FL("70,90 200,44", C2, 5) + FL("70,90 200,136", C1, 5) + FC(66, 90, 11, "var(--bad)", "var(--bad)") +
    FT(8, 58, "melegpont", BOLD, "start") + FT(8, 126, "itt mérünk", MUT, "start") +
    FT(126, 42, "A fém", BOLD + "fill:" + C2) + FT(126, 150, "B fém", BOLD + "fill:" + C1) +
    FR(192, 30, 20, 120, "var(--sig1)", "var(--soft)", 4) + FT(202, 18, "hidegpont", BOLD) + FT(202, 168, "ismert hőmérséklet", MUT) +
    FL("212,44 280,44 280,66") + FL("212,136 280,136 280,114") + FC(280, 90, 24) + FT(280, 95, "mV", BOLD),
    "A feszültséget a két végpont hőmérséklet-különbsége hozza létre.");

  var FIG_BASIC = fig(196, "Balra feszültségosztó: táp, két ellenállás, föld, a közös pont feszültsége U. Jobbra kétkarú mérleg: ismeretlen és ismert súly",
    FT(70, 16, "táp: Uₜ", BOLD) + FL("70,22 70,36") + FR(61, 36, 18, 44, BR, "var(--surface)", 2) + FT(52, 63, "felső", "", "end") +
    FL("70,80 70,112") + FC(70, 96, 4, C3, C3) + FA(74, 96, 118, 96, C3) + FT(126, 101, "U", BOLD + "fill:" + C3) +
    FR(61, 112, 18, 44, C2, "var(--surface)", 2) + FT(52, 139, "alsó", "", "end") +
    FL("70,156 70,170") + FL("54,170 86,170", "var(--text)", 3) + FT(70, 190, "föld", "") +
    FL("160,8 160,188", "var(--border)", 2, "stroke-dasharray:4 4") +
    FL("250,58 250,160") + FL("224,160 276,160", "var(--text)", 4) + FL("196,58 304,58", "var(--text)", 3) + FC(250, 58, 5, "var(--text)", "var(--text)") +
    FL("196,58 176,112") + FL("196,58 216,112") + FL("174,112 218,112", C2, 4) +
    FL("304,58 284,112") + FL("304,58 324,112") + FL("282,112 326,112", "var(--muted)", 4) +
    FT(198, 134, "ismeretlen", BOLD + "fill:" + C2) + FT(304, 134, "ismert", BOLD) + FT(250, 30, "egyensúly", BOLD),
    "Balra egy osztó, jobbra a híd hasonlata: a kétkarú mérleg.");

  var FIG_AMP = fig(136, "Szenzor, mérőerősítő, A/D átalakító és számítógép sorba kötve",
    FR(6, 40, 78, 54, C1) + FT(45, 64, "termoelem", BOLD) + FT(45, 82, "µV, mV", MUT) +
    FL("84,54 122,54") + FL("84,80 122,80") +
    '<polygon points="122,28 122,106 192,67" style="fill:var(--surface);stroke:' + C3 + ';stroke-width:2"/>' + FT(131, 58, "+", BOLD) + FT(131, 85, "−", BOLD) + FT(152, 72, "× A", BOLD) +
    FT(157, 18, "mérőerősítő", BOLD) + FT(157, 124, "a szenzorhoz közel", MUT) +
    FA(192, 67, 222, 67) + FT(206, 56, "V", "") +
    FR(224, 44, 46, 46, C4) + FT(247, 72, "A/D", BOLD) + FA(270, 67, 288, 67) +
    FR(290, 44, 44, 46, "var(--accent)") + FT(312, 72, "gép", BOLD),
    "A két bemenet közti kis különbséget erősítjük, a közös zavart nem.");

  var FIG_DIVS = fig(236, "A híd két feszültségosztóként: bal oldalon R1 és R2 közös pontja D, jobb oldalon R3 és Rx közös pontja B",
    FL("80,30 260,30") + FL("80,30 80,50") + FL("260,30 260,50") + FT(170, 20, "A pont: tápfeszültség", BOLD) +
    FR(70, 50, 20, 48, BR, "var(--surface)", 2) + FT(60, 79, "R₁", BOLD, "end") + FL("80,98 80,142") +
    FR(70, 142, 20, 48, C2, "var(--surface)", 2) + FL("58,188 102,144", C2) + FT(50, 171, "R₂", BOLD, "end") +
    FR(250, 50, 20, 48, BR, "var(--surface)", 2) + FT(280, 79, "R₃", BOLD, "start") + FL("260,98 260,142") +
    FR(250, 142, 20, 48, C1, "var(--surface)", 2) + FT(280, 171, "Rₓ", BOLD, "start") +
    FL("80,190 80,210 260,210 260,190") + FT(170, 228, "C pont: 0 V", BOLD) +
    FL("80,120 144,120", C3) + FL("196,120 260,120", C3) + FC(170, 120, 25, C3) + FT(170, 125, "D – B", BOLD) +
    FC(80, 120, 4, C3, C3) + FC(260, 120, 4, C3, C3) + FT(64, 125, "D", BOLD, "end") + FT(276, 125, "B", BOLD, "start") +
    FT(170, 84, "van-e különbség?", MUT),
    "Két osztó egymás mellett: a műszer a D és a B pont feszültségét hasonlítja össze.");

  var FIG_THREE = fig(224, "Háromvezetékes bekötés: az egyik hosszú vezeték R3 hídágában, a másik Rx hídágában van, a harmadik a műszerhez megy",
    FR(6, 14, 154, 200, "var(--border)", "none") + FT(83, 34, "mérőkészülék", BOLD) +
    FR(20, 52, 48, 20, BR, "var(--surface)", 2) + FT(44, 90, "R₃", BOLD) +
    FL("14,62 20,62") + FL("68,62 96,62") + FC(83, 122, 16, C3) + FT(83, 127, "V", BOLD) + FL("99,122 160,122") + FT(52, 127, "D ←", "", "end") + FL("56,122 67,122") +
    FL("60,182 160,182") + FT(52, 187, "C", BOLD, "end") + FL("96,62 160,62") + FT(116, 50, "R₃ hídága", MUT) + FT(112, 172, "Rₓ hídága", MUT) +
    FL("160,62 280,62 280,82", C2, 4) + FL("160,122 262,122 262,82 280,82", C3, 2) + FL("160,182 280,182 280,154", C2, 4) +
    FC(280, 82, 4, "var(--text)", "var(--text)") + FT(292, 80, "B", BOLD, "start") +
    FR(270, 94, 20, 60, C1, "var(--surface)", 2) + FL("280,82 280,94") + FT(298, 128, "Rₓ", BOLD, "start") +
    FT(212, 52, "1. vezeték", BOLD + "fill:" + C2) + FT(212, 140, "3. vezeték", BOLD + "fill:" + C3) + FT(212, 172, "2. vezeték", BOLD + "fill:" + C2),
    "Az 1. és a 2. vezeték egyforma, és szomszédos hídágakba kerül.");

  // small icons
  var IC_BIM = icon(FL("8,12 8,48", "var(--text)", 4) + '<path d="M8 28 Q34 28 50 42" style="fill:none;stroke:var(--sig2);stroke-width:5"/><path d="M8 33 Q32 33 47 46" style="fill:none;stroke:var(--sig1);stroke-width:5"/>');
  var IC_HG = icon(FR(24, 4, 12, 40, "var(--text)", "var(--surface)", 6) + FC(30, 48, 9, "var(--text)", "var(--muted)") + FL("30,46 30,22", "var(--muted)", 5) + FL("52,20 32,20", C3, 2) + FL("52,42 32,42", C3, 2));
  var IC_PT = icon(FL("6,30 14,30 17,16 23,44 29,16 35,44 41,16 45,30 54,30", C4, 3) + FT(30, 58, "Pt", BOLD));
  var IC_TH = icon(FL("4,30 14,30") + FR(14, 21, 32, 18, C2, "var(--surface)", 2) + FL("46,30 56,30") + FL("16,48 44,12", C2, 3));
  var IC_DI = icon(FL("4,30 20,30") + '<polygon points="20,16 20,44 42,30" style="fill:var(--surface);stroke:var(--sig1);stroke-width:3"/>' + FL("42,16 42,44", C1, 3) + FL("42,30 56,30"));
  var IC_TC = icon(FL("12,30 54,12", C2, 4) + FL("12,30 54,48", C1, 4) + FC(12, 30, 6, "var(--bad)", "var(--bad)"));
  var IC_PY = icon(FR(4, 20, 26, 20, "var(--text)") + FL("54,14 46,20 54,26 46,32 54,38 46,44", "var(--bad)", 3) + FL("40,30 32,30", "var(--bad)", 2));

  // ---------------------------------------------------------------- bridge drawing shared by two widgets
  // Wiring: supply A–C; R1 A–D, R2 D–C, R3 A–B, Rx B–C; galvanometer D–B.
  var PA = [46, 150], PC = [294, 150], PD = [170, 46], PB = [170, 254];
  function bridgeU(ut, r1, r2, r3, rx) { return ut * (rx / (r3 + rx) - r2 / (r1 + r2)); }

  function makeBridge(label) {
    var svg = sv("svg", { viewBox: "0 0 340 336", role: "img", "aria-label": label });
    function wire(d) { svg.appendChild(sv("path", { d: d, style: "fill:none;stroke:var(--text);stroke-width:2" })); }
    wire("M46 150 L170 46 L294 150 L170 254 Z");
    wire("M170 46 V108 M170 192 V254");
    wire("M46 150 V304 H160 M178 304 H294 V150");
    svg.appendChild(sv("path", { d: "M160 290 V318", style: "stroke:var(--text);stroke-width:2" }));
    svg.appendChild(sv("path", { d: "M178 297 V311", style: "stroke:var(--text);stroke-width:5" }));
    var ut = txt(170, 333, "", "t01-b");
    svg.appendChild(ut);
    svg.appendChild(txt(148, 299, "+", "t01-b"));
    var arms = {};
    function arm(key, p, q, lx, ly) {
      var ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      var g = sv("g", { transform: "translate(" + mx + " " + my + ") rotate(" + ang + ")" });
      var rect = sv("rect", { x: -27, y: -9, width: 54, height: 18, rx: 3 });
      var arr = sv("path", { d: "M0 16 L0 -16 M-5 -9 L0 -16 L5 -9", style: "fill:none;stroke:var(--sig2);stroke-width:2;display:none" });
      addKids(g, [rect, arr]);
      svg.appendChild(g);
      var a = txt(lx, ly, "", "t01-b"), b = txt(lx, ly + 17, "");
      addKids(svg, [a, b]);
      arms[key] = function (name, val, col, variable) {
        rect.setAttribute("style", "fill:var(--surface);stroke-width:3;stroke:" + (col || "var(--muted)"));
        arr.style.display = variable ? "" : "none";
        a.textContent = name; b.textContent = val;
      };
    }
    arm("r1", PA, PD, 72, 72); arm("r2", PD, PC, 278, 72);
    arm("r3", PA, PB, 82, 236); arm("rx", PB, PC, 256, 236);
    [PA, PB, PC, PD].forEach(function (p) { svg.appendChild(sv("circle", { cx: p[0], cy: p[1], r: 5, style: "fill:var(--text)" })); });
    addKids(svg, [txt(24, 155, "A", "t01-b"), txt(316, 155, "C", "t01-b"), txt(316, 172, "0 V", "t01-sm")]);
    var ua = txt(22, 172, "", "t01-sm"), ud = txt(170, 32, "", "t01-c3"), ub = txt(170, 278, "", "t01-c3");
    addKids(svg, [ua, ud, ub]);
    var ring = sv("circle", { cx: 170, cy: 150, r: 42 });
    svg.appendChild(ring);
    [-60, -30, 0, 30, 60].forEach(function (d) {
      var s = Math.sin(d * Math.PI / 180), c = Math.cos(d * Math.PI / 180);
      svg.appendChild(sv("line", { x1: 170 + 32 * s, y1: 154 - 32 * c, x2: 170 + 38 * s, y2: 154 - 38 * c, style: "stroke:var(--muted);stroke-width:" + (d === 0 ? 3 : 1.5) }));
    });
    var needle = sv("line", { x1: 170, y1: 154, x2: 170, y2: 121, style: "stroke:var(--bad);stroke-width:3;stroke-linecap:round" });
    var read = txt(170, 174, "", "t01-b");
    addKids(svg, [needle, sv("circle", { cx: 170, cy: 154, r: 4, style: "fill:var(--text)" }), read]);
    return {
      svg: svg, arm: arms,
      show: function (utv, vd, vb) {
        var u = vb - vd, zero = Math.abs(u) < 5e-5;
        ut.textContent = "tápfeszültség: " + num(utv, 0) + " V";
        ua.textContent = "+" + num(utv, 0) + " V";
        ud.textContent = "D: " + num(vd, 3) + " V"; ub.textContent = "B: " + num(vb, 3) + " V";
        // square-root scale: more sensitive near zero
        var ang = (u < 0 ? -1 : 1) * Math.min(62, 60 * Math.sqrt(Math.abs(u) / 0.5)) * Math.PI / 180;
        if (zero) ang = 0;
        needle.setAttribute("x2", 170 + 33 * Math.sin(ang)); needle.setAttribute("y2", 154 - 33 * Math.cos(ang));
        needle.style.stroke = zero ? "var(--good)" : "var(--bad)";
        ring.setAttribute("style", "fill:var(--surface);stroke-width:3;stroke:" + (zero ? "var(--good)" : "var(--sig3)"));
        read.textContent = num(u * 1000, Math.abs(u) >= 1 ? 0 : 1) + " mV";
        read.setAttribute("class", zero ? "t01-good" : "t01-b");
        return zero;
      }
    };
  }

  // ---------------------------------------------------------------- widget: balancing the Wheatstone bridge
  var ALPHA = 0.004; // Pt, rounded value of the source table

  function balanceWidget(el, ctx) {
    var r = root(el), t = 10, r2 = 100, r3 = 100, ut = 5, raf = 0;
    var R1 = 100;
    r.appendChild(h("p", { class: "t01-lab", text: "Tekerd R₂-t addig, amíg a műszer nullát mutat!" }));
    var B = makeBridge("Wheatstone-híd állítható R2 ellenállással, Pt100 hőmérővel és galvanométerrel");
    r.appendChild(B.svg);
    var sT = slider(ctx, "A Pt100 hőmérséklete", 0, 100, 1, t, function (v) { return num(v, 0) + " °C"; }, function (v) { stop(); t = v; draw(); });
    var sR = slider(ctx, "R₂ (állítható)", 40, 160, 0.1, r2, function (v) { return num(v, 1) + " Ω"; }, function (v) { stop(); setR2(v); });
    r.appendChild(sT.el); r.appendChild(sR.el);
    function nud(l, d) { return btn(l, function () { touch(ctx); stop(); setR2(r2 + d); }); }
    var bAuto = btn("Automatikus kiegyenlítés", function () { touch(ctx); auto(); });
    r.appendChild(h("div", { class: "t01-four" }, [nud("−1 Ω", -1), nud("−0,1 Ω", -0.1), nud("+0,1 Ω", 0.1), nud("+1 Ω", 1)]));
    r.appendChild(row([bAuto, btn("↺ Alaphelyzet", function () { touch(ctx); stop(); t = 10; r3 = 100; ut = 5; sT.set(t); setR2(100); })]));
    var b3 = [100, 200].map(function (v) { return btn("R₃ = " + v + " Ω", function () { touch(ctx); stop(); r3 = v; draw(); }); });
    var bu = [5, 10].map(function (v) { return btn("Táp: " + v + " V", function () { touch(ctx); stop(); ut = v; draw(); }); });
    var out = h("div", { class: "t01-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t01-lab", text: "Változtasd meg a hidat, és egyenlítsd ki újra:" }));
    r.appendChild(row(b3)); r.appendChild(row(bu));
    r.appendChild(h("p", { class: "t01-note", text: "A Pt100 itt egyszerűsítve, 0,004 1/°C hőfoktényezővel és egyenes karakterisztikával számol. A műszer a nulla közelében érzékenyebb, ahogy a kiegyenlítéshez jó. A B és a D pont feszültségét a C ponthoz képest adjuk meg." }));

    function setR2(v) { r2 = Math.round(Math.min(160, Math.max(40, v)) * 10) / 10; sR.set(r2); draw(); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function auto() {
      stop();
      var target = R1 * 100 * (1 + ALPHA * t) / r3;
      if (ctx.reducedMotion) { setR2(target); return; }
      (function step() {
        var d = target - r2;
        if (Math.abs(d) < 0.05) { raf = 0; setR2(target); return; }
        setR2(r2 + (Math.abs(d) < 0.8 ? (d > 0 ? 0.1 : -0.1) : d * 0.12));
        raf = requestAnimationFrame(step);
      })();
    }
    function draw() {
      var rx = 100 * (1 + ALPHA * t);
      var vd = ut * r2 / (R1 + r2), vb = ut * rx / (r3 + rx);
      B.arm.r1("R₁", "100 Ω"); B.arm.r2("R₂", num(r2, 1) + " Ω", "var(--sig2)", true);
      B.arm.r3("R₃", r3 + " Ω"); B.arm.rx("Rₓ: Pt100", t + " °C", "var(--sig1)");
      var zero = B.show(ut, vd, vb);
      b3.forEach(function (b, i) { press(b, [100, 200][i] === r3); });
      bu.forEach(function (b, i) { press(b, [5, 10][i] === ut); });
      clear(out);
      if (zero) {
        var x = r2 * r3 / R1;
        out.appendChild(h("p", { class: "t01-ok", text: "Kiegyenlítve: D és B feszültsége azonos, a műszeren nem folyik áram." }));
        out.appendChild(h("p", { text: "Rₓ = R₂ · R₃/R₁ = " + num(r2, 1) + " · " + r3 + "/100 = " + num(x, 1) + " Ω" }));
        out.appendChild(h("p", { text: "Ebből a hőmérséklet: (" + num(x, 1) + "/100 − 1) / 0,004 = " + num((x / 100 - 1) / ALPHA, 0) + " °C. Váltsd át a tápot: a nulla a helyén marad." }));
      } else {
        out.appendChild(h("p", { class: "t01-no", text: vb > vd ? "B feszültsége nagyobb, mint D-é: növeld R₂-t!" : "D feszültsége nagyobb, mint B-é: csökkentsd R₂-t!" }));
        out.appendChild(h("p", { text: "Amíg a műszer kitér, Rₓ-et még nem lehet leolvasni." }));
      }
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: temperature compensation
  var KT = 0.001; // example: 0.1 % resistance change per °C
  var CMODE = [
    { n: "Nincs", c: "var(--sig2)", t: "Egyedül Rₓ melegszik, ezért a B pont feszültsége elmozdul, a D ponté nem. A híd nem tudja, hogy a változást a mért hatás vagy a hő okozta." },
    { n: "Szomszédos hídág (R₃)", c: "var(--sig4)", t: "R₃ és Rₓ ugyanannyiszorosára nő. A B pont feszültségét az Rₓ/(R₃ + Rₓ) arány adja, és ebből a közös szorzó kiesik. A melegedés nem látszik, a mért jel igen." },
    { n: "Szemközti hídág (R₁)", c: "var(--sig3)", t: "Rₓ növekedése feljebb viszi a B pontot, R₁ növekedése lejjebb viszi a D pontot. A két pont egymástól távolodik, ezért a két hőhatás összeadódik." }
  ];
  // exact bridge equation, four 100 Ω elements, 5 V
  function compU(mode, sig, heat) {
    var k = 1 + heat;
    return bridgeU(5, mode === 2 ? 100 * k : 100, 100, mode === 1 ? 100 * k : 100, 100 * (1 + sig) * k);
  }

  function compWidget(el, ctx) {
    var r = root(el), mode = 0, s = 0, dt = 40, raf = 0, last = 0;
    r.appendChild(h("p", { class: "t01-lab", text: "1. Hol legyen a kompenzáló elem?" }));
    var mb = CMODE.map(function (m, i) { return btn(m.n, function () { touch(ctx); mode = i; draw(); }); });
    r.appendChild(row(mb));
    var B = makeBridge("Mérőhíd mérő és kompenzáló elemmel");
    r.appendChild(B.svg);
    r.appendChild(h("p", { class: "t01-lab", text: "2. Állítsd be a hatásokat:" }));
    var sS = slider(ctx, "Mért hatás (pl. nyúlás), ΔR/R", 0, 4, 0.5, 0, function (v) { return num(v, 1) + " %"; }, function (v) { s = v; draw(); });
    var sT = slider(ctx, "Zavaró melegedés", 0, 40, 1, dt, function (v) { return (v ? "+" : "") + num(v, 0) + " °C"; }, function (v) { stop(); dt = v; draw(); });
    r.appendChild(sS.el); r.appendChild(sT.el);
    var bPlay = btn("", function () { touch(ctx); if (raf) stop(); else play(); draw(); });
    r.appendChild(row([bPlay, btn("↺ Alaphelyzet", function () { touch(ctx); stop(); mode = 0; s = 0; dt = 40; sS.set(0); sT.set(40); draw(); })]));
    var out = h("div", { class: "t01-box", "aria-live": "polite" });
    r.appendChild(out);
    var plot = sv("svg", { viewBox: "0 0 340 212", role: "img", "aria-label": "A híd kimenete a melegedés függvényében a három elrendezésben" });
    r.appendChild(plot);
    r.appendChild(h("p", { class: "t01-note", text: "Számítás a pontos hídegyenlettel: négy 100 Ω-os elem, 5 V táp. Példaérték: az elemek ellenállása °C-onként 0,1 %-kal nő, tehát +40 °C épp +4 %. A mért hatás a szemléletesség kedvéért nagy." }));

    function X(v) { return 46 + v * 6.5; }
    function Y(mv) { return 172 - mv * 0.94; }
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function play() {
      if (ctx.reducedMotion) { dt = dt >= 40 ? 0 : Math.min(40, dt + 10); sT.set(dt); return; }
      if (dt >= 40) dt = 0;
      raf = requestAnimationFrame(function f(ts) {
        if (last) dt = Math.min(40, dt + (ts - last) * 0.01);
        last = ts; sT.set(Math.round(dt));
        if (dt >= 40) stop(); else raf = requestAnimationFrame(f);
        draw();
      });
    }
    function draw() {
      var heat = KT * dt, sg = s / 100, k = 1 + heat;
      var R1 = mode === 2 ? 100 * k : 100, R3 = mode === 1 ? 100 * k : 100, RX = 100 * (1 + sg) * k;
      mb.forEach(function (b, i) { press(b, i === mode); });
      bPlay.textContent = ctx.reducedMotion ? "Melegítés: +10 °C" : (raf ? "⏸ Szünet" : "▶ Melegítés");
      var cc = "var(--sig4)";
      B.arm.r1(mode === 2 ? "R₁ komp." : "R₁", num(R1, 1) + " Ω", mode === 2 ? cc : null);
      B.arm.r2("R₂", "100,0 Ω");
      B.arm.r3(mode === 1 ? "R₃ komp." : "R₃", num(R3, 1) + " Ω", mode === 1 ? cc : null);
      B.arm.rx("Rₓ mérő", num(RX, 1) + " Ω", "var(--sig1)");
      B.show(5, 5 * 100 / (R1 + 100), 5 * RX / (R3 + RX));
      var u = compU(mode, sg, heat) * 1000, u0 = compU(mode, sg, 0) * 1000, e = u - u0;
      clear(out);
      out.appendChild(h("p", {}, ["Kimenet: ", h("strong", { text: num(u, 1) + " mV" }), " = mért jel " + num(u0, 1) + " mV + hőmérsékleti hiba ",
        h("strong", { class: Math.abs(e) < 0.05 ? "t01-ok" : "t01-no", text: num(e, 1) + " mV" })]));
      out.appendChild(h("p", { text: CMODE[mode].t }));
      clear(plot);
      [0, 50, 100, 150].forEach(function (v) {
        plot.appendChild(sv("line", { x1: 46, x2: 306, y1: Y(v), y2: Y(v), style: "stroke:var(--border);stroke-width:1" }));
        plot.appendChild(txt(36, Y(v) + 4, String(v), "t01-sm", "end"));
      });
      [0, 20, 40].forEach(function (v) { plot.appendChild(txt(X(v), 190, (v ? "+" : "") + v + " °C", "t01-sm")); });
      plot.appendChild(txt(6, 14, "kimenet (mV)", "t01-sm", "start"));
      plot.appendChild(txt(176, 206, "zavaró melegedés", "t01-sm"));
      CMODE.forEach(function (m, i) {
        var p = [];
        for (var q = 0; q <= 40; q += 4) p.push(X(q) + "," + Y(compU(i, sg, KT * q) * 1000).toFixed(1));
        plot.appendChild(sv("polyline", { points: p.join(" "), style: "fill:none;stroke:" + m.c + ";stroke-width:" + (i === mode ? 4 : 2) + (i === mode ? "" : ";stroke-dasharray:5 4") }));
      });
      // direct line labels, placed where the three lines are well apart
      plot.appendChild(txt(X(27), Y(compU(2, sg, KT * 27) * 1000) - 10, "szemközti", "t01-c3", "end"));
      plot.appendChild(txt(X(40), Y(compU(0, sg, KT * 40) * 1000) - 9, "nincs", "t01-c2", "end"));
      plot.appendChild(txt(X(40), Y(compU(1, sg, 0) * 1000) - 7, "szomszédos", "t01-c4", "end"));
      plot.appendChild(sv("circle", { cx: X(dt), cy: Y(u), r: 6, style: "fill:" + CMODE[mode].c + ";stroke:var(--surface);stroke-width:2" }));
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: thermometer curves
  // NTC: exponential through the read-off end points (270 K: 40 kΩ, 480 K: 200 Ω).
  var NTC_B = Math.log(4e4 / 2e2) / (1 / 270 - 1 / 480);
  function ntc(t) { return 4e4 * Math.exp(NTC_B * (1 / (t + 273) - 1 / 270)); }
  // PTC: ~25 Ω, then a jump of several orders of magnitude around 380–400 K.
  function ptc(t) { return Math.pow(10, 1.4 + 2.8 / (1 + Math.exp(-(t + 273 - 390) / 3))); }
  function diode(t) { return t <= 50 ? 600 - 2 * t : 500 - 1.8 * (t - 50); }
  function lg(v) { return Math.log(v) / Math.LN10; }
  function ohm(v) { v = Number(v.toPrecision(2)); return v >= 1000 ? num(v / 1000, v >= 10000 ? 0 : 1) + " kΩ" : num(v, 0) + " Ω"; }
  var CURVES = [
    { n: "NTC", c: "sig2", f: function (t) { return lg(ntc(t)); }, lo: 2, hi: 5, tl: "100 Ω", th: "100 kΩ", v: function (t) { return "kb. " + ohm(ntc(t)); }, d: "R csökken", log: 1 },
    { n: "PTC", c: "sig3", f: function (t) { return lg(ptc(t)); }, lo: 1, hi: 5, tl: "10 Ω", th: "100 kΩ", v: function (t) { return "kb. " + ohm(ptc(t)); }, d: "R ugrásszerűen nő", log: 1 },
    { n: "Pt100", c: "sig4", f: function (t) { return 100 * (1 + ALPHA * t); }, lo: 80, hi: 200, tl: "80 Ω", th: "200 Ω", v: function (t) { return num(100 * (1 + ALPHA * t), 0) + " Ω"; }, d: "R egyenletesen nő" },
    { n: "Si-dióda", c: "sig1", f: diode, lo: 300, hi: 700, tl: "300 mV", th: "700 mV", max: 100, v: function (t) { return "kb. " + num(diode(t), 0) + " mV"; }, d: "U csökken" },
    { n: "Termoelem, K", c: "bad", f: function (t) { return 0.042 * t; }, lo: 0, hi: 10, tl: "0 mV", th: "10 mV", v: function (t) { return "kb. " + num(0.042 * t, 1) + " mV"; }, d: "U nő, de kicsi" }
  ];

  function curveWidget(el, ctx) {
    var r = root(el), t = 25, dir = 1, raf = 0, last = 0;
    var RH = 84, X0 = 180, W = 146, H = 54;
    var sT = slider(ctx, "Hőmérséklet", 0, 200, 1, t, function (v) { return num(v, 0) + " °C"; }, function (v) { stop(); t = v; draw(); });
    r.appendChild(sT.el);
    var bPlay = btn("", function () {
      touch(ctx);
      if (raf) stop();
      else if (ctx.reducedMotion) { t = t >= 200 ? 0 : Math.min(200, t + 25); sT.set(t); }
      else { if (t >= 200) dir = -1; if (t <= 0) dir = 1; raf = requestAnimationFrame(frame); }
      draw();
    });
    r.appendChild(row([bPlay, btn("↺ Alaphelyzet", function () { touch(ctx); stop(); t = 25; dir = 1; sT.set(t); draw(); })]));
    var svg = sv("svg", { viewBox: "0 0 340 452", role: "img", "aria-label": "Öt hőmérő jelleggörbéje, mindegyik saját tengellyel" });
    r.appendChild(svg);
    function X(v) { return X0 + v / 200 * W; }
    var live = CURVES.map(function (c, i) {
      var y0 = i * RH + 12;
      function Y(v) { return y0 + H - (v - c.lo) / (c.hi - c.lo) * H; }
      var p = [], m = c.max || 200;
      for (var q = 0; q <= m; q += 2) p.push(X(q).toFixed(1) + "," + Y(c.f(q)).toFixed(1));
      var cl = c.c === "bad" ? "t01-b" : "t01-c" + c.c.slice(3);
      var val = txt(6, y0 + 28, "", "t01-b", "start");
      var dot = sv("circle", { r: 6, style: "fill:var(--" + c.c + ");stroke:var(--surface);stroke-width:2" });
      addKids(svg, [
        sv("rect", { x: X0, y: y0, width: W, height: H, style: "fill:var(--surface);stroke:var(--border);stroke-width:1.5" }),
        txt(6, y0 + 10, c.n, cl, "start"), val, txt(6, y0 + 46, c.d, "t01-sm", "start"),
        txt(X0 - 5, y0 + 10, c.th, "t01-sm", "end"), txt(X0 - 5, y0 + H, c.tl, "t01-sm", "end"),
        c.log ? txt(X0 + W - 4, y0 + (i === 0 ? 14 : 48), "log", "t01-sm", "end") : null,
        sv("polyline", { points: p.join(" "), style: "fill:none;stroke:var(--" + c.c + ");stroke-width:3" }), dot]);
      return function () {
        var off = t > m;
        val.textContent = off ? "–" : c.v(t);
        dot.style.display = off ? "none" : "";
        if (!off) { dot.setAttribute("cx", X(t)); dot.setAttribute("cy", Y(c.f(t))); }
      };
    });
    var vline = sv("line", { y1: 8, y2: 414, style: "stroke:var(--muted);stroke-width:1.5;stroke-dasharray:3 4" });
    svg.appendChild(vline);
    var none = txt(X(100) + 38, 3 * RH + 12 + 31, "nincs adat", "t01-sm");
    none.setAttribute("style", "paint-order:stroke;stroke:var(--surface);stroke-width:5px");
    svg.appendChild(none);
    [0, 100, 200].forEach(function (v) { svg.appendChild(txt(v === 200 ? 336 : X(v), 430, v + (v === 200 ? " °C" : ""), "t01-sm", v === 200 ? "end" : "middle")); });
    svg.appendChild(txt(X(100), 448, "hőmérséklet", "t01-sm"));
    var out = h("div", { class: "t01-box", "aria-live": "off" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t01-note", text: "A görbék melletti feliratok melegedésre vonatkoznak; hűléskor minden az ellenkező irányban változik. A PTC itt kapcsoló (kerámia) típus. A görbék jellegre helyesek, idealizáltak. Az NTC-nél és a PTC-nél a függőleges tengely logaritmikus. A Pt100 0,004 1/°C, a K típusú termoelem állandó 42 µV/°C érzékenységgel és 0 °C-os hidegponttal számol. A diódához 100 °C-ig van mért érték." }));
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) {
      if (last) t += dir * (ts - last) * 0.03;
      last = ts;
      if (dir > 0 && t >= 200) { t = 200; dir = -1; stop(); } else if (dir < 0 && t <= 0) { t = 0; dir = 1; stop(); } else raf = requestAnimationFrame(frame);
      sT.set(Math.round(t)); draw();
    }
    function draw() {
      bPlay.textContent = ctx.reducedMotion ? "Lépés: +25 °C" : (raf ? "⏸ Szünet" : (t < 200 && (dir > 0 || t <= 0) ? "▶ Melegítés" : "▶ Hűtés"));
      live.forEach(function (f) { f(); });
      vline.setAttribute("x1", X(t)); vline.setAttribute("x2", X(t));
      out.textContent = t < 100 ? "Melegedve az NTC ellenállása meredeken csökken, a kapcsoló PTC-é itt még alig változik. A termoelem jele néhány millivolt, ezért erősíteni kell."
        : t < 130 ? "Figyeld a kapcsoló PTC-t: melegedve az ellenállása szűk sávban nagyságrendekkel nő, míg a Pt100-é csak kis mértékben, egyenletesen."
        : "A PTC már a magas ellenállású oldalon van. A Pt100 és a termoelem széles tartományban is használható.";
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: contact thermometers (hysteresis)
  // Illustrative switching points around 40 °C.
  function contactWidget(el, ctx) {
    var r = root(el), t = 20, dir = 1, raf = 0, last = 0, bi = false, hg = false, msg = "";
    var sT = slider(ctx, "Hőmérséklet", 20, 60, 0.5, t, function (v) { return num(v, 1) + " °C"; }, function (v) { stop(); step(v); draw(); });
    r.appendChild(sT.el);
    var bPlay = btn("", function () {
      touch(ctx);
      if (raf) stop();
      else if (ctx.reducedMotion) { if (t >= 60) dir = -1; if (t <= 20) dir = 1; step(Math.max(20, Math.min(60, t + 5 * dir))); sT.set(t); }
      else { if (t >= 60) dir = -1; if (t <= 20) dir = 1; raf = requestAnimationFrame(frame); }
      draw();
    });
    r.appendChild(row([bPlay, btn("↺ Alaphelyzet", function () { touch(ctx); stop(); t = 20; dir = 1; bi = hg = false; msg = ""; sT.set(t); draw(); })]));
    var svg = sv("svg", { viewBox: "0 0 340 226", role: "img", "aria-label": "Bimetál és higanyos kontakthőmérő kapcsolása" });
    r.appendChild(svg);
    addKids(svg, [
      txt(84, 16, "Bimetál", "t01-b"), txt(262, 16, "Higanyos", "t01-b"),
      sv("line", { x1: 174, x2: 174, y1: 6, y2: 220, style: "stroke:var(--border);stroke-width:2;stroke-dasharray:4 4" }),
      sv("rect", { x: 8, y: 52, width: 12, height: 50, style: "fill:var(--muted)" }),
      txt(26, 48, "A: jobban tágul", "t01-c2", "start"), txt(26, 116, "B: kevésbé", "t01-c1", "start"),
      sv("rect", { x: 122, y: 132, width: 36, height: 8, style: "fill:var(--text)" }), txt(140, 157, "érintkező", "t01-sm")]);
    var pa = sv("path", { style: "fill:none;stroke:var(--sig2);stroke-width:7" }), pb = sv("path", { style: "fill:none;stroke:var(--sig1);stroke-width:7" });
    var tip = sv("circle", { r: 5, style: "fill:var(--text)" });
    addKids(svg, [pa, pb, tip]);
    svg.appendChild(sv("rect", { x: 224, y: 26, width: 18, height: 122, rx: 9, style: "fill:var(--surface);stroke:var(--text);stroke-width:2" }));
    svg.appendChild(sv("circle", { cx: 233, cy: 152, r: 15, style: "fill:var(--muted);stroke:var(--text);stroke-width:2" }));
    var col = sv("rect", { x: 229, width: 8, style: "fill:var(--muted)" });
    addKids(svg, [col,
      sv("path", { d: "M268 84 H234", style: "stroke:var(--sig3);stroke-width:3;fill:none" }), txt(272, 82, "felső", "t01-c3", "start"), txt(272, 97, "elektróda", "t01-c3", "start"),
      sv("path", { d: "M268 130 H234", style: "stroke:var(--sig3);stroke-width:3;fill:none" }), txt(272, 128, "alsó", "t01-c3", "start"), txt(272, 143, "elektróda", "t01-c3", "start")]);
    var s1 = txt(84, 188, "", "t01-b"), s2 = txt(262, 188, "", "t01-b");
    addKids(svg, [s1, s2, txt(84, 208, "zár 44, nyit 36 °C", "t01-sm"), txt(262, 208, "zár 40, nyit 39,5 °C", "t01-sm")]);
    var out = h("div", { class: "t01-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t01-note", text: "A kapcsolási értékek szemléltető példaértékek, 40 °C-os beállításhoz. A lényeg: a bimetál zárási és nyitási pontja távol van egymástól (nagy hiszterézis), a higanyosé közel." }));

    function step(v) {
      t = v;
      if (t >= 44) bi = true; else if (t <= 36) bi = false;
      if (t >= 40) hg = true; else if (t <= 39.5) hg = false;
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) {
      if (last) step(Math.max(20, Math.min(60, t + dir * (ts - last) * 0.008)));
      last = ts;
      if ((dir > 0 && t >= 60) || (dir < 0 && t <= 20)) stop(); else raf = requestAnimationFrame(frame);
      sT.set(t); draw();
    }
    function draw() {
      var up = t >= 60 ? false : t <= 20 ? true : dir > 0;
      bPlay.textContent = raf ? "⏸ Szünet" : (up ? "▶ Melegítés" : "▶ Hűtés") + (ctx.reducedMotion ? " (5 °C)" : "");
      var y = bi ? 127 : 74 + Math.min(44, (t - 20) * 1.75);
      pa.setAttribute("d", "M20 70 Q90 70 142 " + (y - 9)); pb.setAttribute("d", "M20 77 Q88 77 140 " + (y - 2));
      tip.setAttribute("cx", 140); tip.setAttribute("cy", y);
      var top = hg ? 84 - (t - 40) * 1.6 : 88 + Math.min(20, 40 - t) * 1.9;
      top = Math.max(34, top);
      col.setAttribute("y", top); col.setAttribute("height", 146 - top);
      s1.textContent = bi ? "ZÁRVA (1)" : "nyitva (0)"; s1.setAttribute("class", bi ? "t01-good" : "t01-b");
      s2.textContent = hg ? "ZÁRVA (1)" : "nyitva (0)"; s2.setAttribute("class", hg ? "t01-good" : "t01-b");
      var m = bi === hg ? (bi ? "Mindkét kontaktus zárva: a gép annyit tud, hogy a hőmérséklet elérte a küszöböt." : "Mindkét kontaktus nyitva: a hőmérséklet a küszöb alatt van.")
        : (hg ? "A higanyos már zárt, a bimetál még nem: a bimetál a beállított értéken túl kapcsol." : "A higanyos már nyitott, a bimetál még zárva tart: ez a nagy hiszterézis.");
      if (m !== msg) { msg = m; out.textContent = m; }
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: sensor sorter
  var ROUNDS = [
    { n: "1. kör: aktív / passzív", l: ["Aktív", "Passzív"], hint: "Aktív = maga ad villamos jelet. Passzív = egy villamos jellemzője változik, táp kell hozzá.", items: [
      ["Termoelem", "két különböző fém illesztése", 0, "A hőmérséklet-különbségből maga állít elő feszültséget, táp nélkül."],
      ["Termisztor", "félvezető ellenállás-hőmérő", 1, "Az ellenállása változik; ezt csak kívülről adott árammal vagy feszültséggel lehet kiolvasni."],
      ["Nyúlásmérő bélyeg", "nyúlást mérő bélyeg", 1, "Nyúláskor az ellenállása változik, a kiolvasáshoz segédenergia kell."],
      ["Piezoelektromos érzékelő", "röviden: piezo szenzor", 0, "Generátor jellegű: a mért mennyiség energiájából maga ad villamos jelet."],
      ["Fotoellenállás", "fényre reagál", 1, "Fény hatására az ellenállása változik, ezért táplálni kell."],
      ["Fényelem (napelem)", "fényre reagál", 0, "A fény energiájából maga állít elő villamos jelet."],
      ["Pt100", "platina ellenállás-hőmérő", 1, "A fém ellenállása nő a hőmérséklettel; mérőáram nélkül nincs jele."],
      ["Kapacitív érzékelő", "a kapacitása változik", 1, "Villamos jellemzője, a kapacitása változik, a kiolvasásához segédenergia kell."]
    ] },
    { n: "2. kör: hagyományos / intelligens", l: ["Hagyományos", "Intelligens"], hint: "Hagyományos = puszta érzékelő, nyers jellel. Intelligens = helyben feldolgoz, és digitálisan küldi a kész értéket.", items: [
      ["Termisztor", "két kivezetés, változó ellenállás", 0, "Puszta érzékelő elem: a linearizálás, a kalibráció és a digitalizálás a külső áramkör és a gép dolga."],
      ["Doppler-radarmodul", "a jelet feldolgozza, soros vonalon válaszol", 1, "Teljes jelfeldolgozás és digitális kommunikáció van az egységben."],
      ["Termoelem", "két fémszál, mikrovoltos jel", 0, "Nyers analóg jelet ad, erősítés nélkül. A feldolgozás kívül történik."],
      ["Hőmérőmodul I²C kimenettel", "benne A/D, mikrovezérlő, kalibrált érték", 1, "Az érzékelő, az A/D, a feldolgozó egység és a digitális interfész egy egységben van."],
      ["Pt100", "platina ellenállás két vagy három vezetékkel", 0, "Puszta érzékelő elem, a jelét kívül kell mérni és átszámolni."]
    ] }
  ];

  function sortWidget(el, ctx) {
    var r = root(el), rd = 0, i = 0, ok = 0, done = [], fb = null;
    var rb = ROUNDS.map(function (x, k) { return btn(x.n, function () { touch(ctx); start(k); }); });
    r.appendChild(row(rb));
    var body = h("div");
    r.appendChild(body);
    r.appendChild(h("p", { class: "t01-note", text: "Átmenet a második szempont szerint: a TSL235R fényérzékelőben és az LM335 hőmérőben már integrált áramkör van, de jelfeldolgozás nincs. Ezért ezek nem szerepelnek a válogatásban." }));
    function start(k) { rd = k; i = 0; ok = 0; done = []; fb = null; draw(); }
    function answer(a) {
      touch(ctx);
      var it = ROUNDS[rd].items[i], good = a === it[2];
      if (good) ok++;
      done.push(it); fb = { good: good, it: it };
      draw();
    }
    function draw() {
      var R = ROUNDS[rd], n = R.items.length;
      rb.forEach(function (b, k) { press(b, k === rd); });
      clear(body);
      body.appendChild(h("p", { class: "t01-note", text: R.hint }));
      if (fb) {
        body.appendChild(h("div", { class: "t01-item" }, [fb.it[0], h("small", { text: fb.it[1] })]));
        body.appendChild(h("div", { class: "t01-box", role: "status" }, [
          h("p", { class: fb.good ? "t01-ok" : "t01-no", text: (fb.good ? "✓ Jó: " : "✗ Nem: ") + R.l[fb.it[2]].toLowerCase() + "." }), h("p", { text: fb.it[3] })]));
        body.appendChild(row([btn(i < n - 1 ? "Következő ›" : "Eredmény", function () { touch(ctx); fb = null; i++; draw(); })]));
      } else if (i < n) {
        var it = R.items[i];
        body.appendChild(h("p", { class: "t01-lab", text: "Hová tartozik? (" + (i + 1) + "/" + n + ")" }));
        body.appendChild(h("div", { class: "t01-item" }, [it[0], h("small", { text: it[1] })]));
        body.appendChild(h("div", { class: "t01-two" }, [btn(R.l[0], function () { answer(0); }), btn(R.l[1], function () { answer(1); })]));
      } else {
        body.appendChild(h("div", { class: "t01-box", role: "status" }, [h("p", { class: "t01-ok", text: "Kész: " + ok + " / " + n + " elsőre jó." })]));
        body.appendChild(row([btn("↺ Újra", function () { touch(ctx); start(rd); }), rd === 0 ? btn("Jöhet a 2. kör ›", function () { touch(ctx); start(1); }) : null]));
      }
      body.appendChild(h("div", { class: "t01-two" }, [0, 1].map(function (k) {
        return h("div", { class: "t01-bin" }, [h("b", { text: R.l[k] })].concat(done.filter(function (d) { return d[2] === k; }).map(function (d) { return h("span", { class: "t01-chip", text: d[0] }); })));
      })));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, L = D.L;
    function unwired(b, list) { // pieces with a loose terminal; reported as one mistake
      var n = b.nets(), all = [].concat.apply([], b.P.map(function (p) { return p.term; }));
      return list.filter(function (p) { return p.term.some(function (t) { return !all.some(function (u) { return u !== t && n(u) === n(t); }); }); });
    }

    // ---- 1. Wheatstone bridge
    var F = { f1: ["r1", "Rₓ = R₂ · R₃ / R₁"], f2: ["r2", "Rₓ = R₁ · R₃ / R₂"], f3: ["r3", "Rₓ = R₁ · R₂ / R₃"] }; // valid when Rx is opposite to that resistor
    var bridge = {
      id: "mero-hid", title: "Mérőhíd",
      notes: [["Mennyi az ismeretlen ellenállás?", "f1 f2 f3 f4 f5"], ["Mikor van egyensúlyban a híd?", "z0 z1 z2"]], w: 340, h: 370, wires: true,
      task: "Rajzold fel a mérőhidat, amely az Rₓ ellenállást méri!",
      parts: [D.named("r1", "R₁"), D.named("r2", "R₂"), D.named("r3", "R₃"), D.named("rx", "Rₓ"), P.battery, P.galvanometer, P.voltmeter, P.ohmmeter, P.capacitor, P.coil, P.diode,
        D.label("f1", F.f1[1]), D.label("f2", F.f2[1]), D.label("f3", F.f3[1]), D.label("f4", "Rₓ = R₁ + R₂ − R₃"), D.label("f5", "Rₓ = U / I"),
        D.label("z0", "egyensúly: a műszer 0-t mutat"), D.label("z1", "egyensúly: a műszer a tápot mutatja"), D.label("z2", "egyensúly: csak ha mind a 4 egyenlő")],
      check: function (b) {
        b.foreign({ capacitor: "A kondenzátor nem engedi át az egyenáramot; a hídágakban ellenállások vannak.", coil: "A híd négy ága ellenállás, tekercs nem kell.", diode: "A híd négy ága ellenállás, dióda nem kell." });
        var R = ["r1", "r2", "r3", "rx"].map(function (t) { return b.need(t, 1, "Hiányzik egy hídág.")[0]; });
        var bat = b.need("battery", 1, "A híd passzív: valaminek áramot kell hajtania rajta.")[0];
        var g = b.all("galvanometer")[0] || b.all("voltmeter")[0];
        if (g) b.all("galvanometer").concat(b.all("voltmeter")).slice(1).forEach(function (p) { b.issue("extra", "Egyetlen műszer kell.", p); });
        if (g) b.foreign({ ohmmeter: "Az ellenállást itt nem műszer méri, hanem az összehasonlítás adja." });
        else b.choice("galvanometer", { ohmmeter: "Nem ellenállásmérő kell: a két közös pont feszültségét hasonlítjuk össze." }, "Hiányzik, ami jelzi, hogy kiegyenlített-e a híd.");
        b.choice("z0", { z1: "Egyensúlyban a két közös pont feszültsége egyenlő, ezért a műszer nullát mutat.", z2: "Nem kell mind a négynek egyenlőnek lennie, elég, ha a két osztó aránya megegyezik." }, "Nincs megadva, mit mutat a műszer egyensúlyban.");
        var fs = ["f1", "f2", "f3"].map(function (t) { return b.all(t)[0]; }).filter(Boolean), formula = fs[0];
        fs.slice(1).forEach(function (p) { b.issue("extra", "Csak egy képlet illik a rajzodhoz.", p); });
        var bf = { f4: "A híd arányokat hasonlít össze, nem összegeket.", f5: "Ez az Ohm-törvény. A híd éppen azért jó, mert nem kell pontos feszültség és áram." };
        if (formula) b.foreign(bf); else b.choice("f1", bf, "Hiányzik az Rₓ képlete.");

        var opp = null; // the resistor opposite to Rx, once the ring is right
        if (R.every(Boolean) && bat && g) (function () {
          var el = R.concat([bat, g]), n = b.nets(), loose = unwired(b, el);
          function ends(p) { return [n(p.term[0]), n(p.term[1])]; }
          if (!b.wires.length && loose.length === el.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return; }
          if (loose.length) { b.issue.apply(null, ["wire", "Van bekötetlen kivezetés."].concat(loose)); return; }
          var short = el.filter(function (p) { var e = ends(p); return e[0] === e[1]; });
          if (short.length) { b.issue.apply(null, ["wire", "Rövidre zárt elem: a két vége össze van kötve."].concat(short)); return; }
          var nb = {};
          R.forEach(function (p) { var e = ends(p); (nb[e[0]] = nb[e[0]] || []).push(e[1]); (nb[e[1]] = nb[e[1]] || []).push(e[0]); });
          var K = Object.keys(nb);
          if (K.length !== 4 || K.some(function (k) { return nb[k].length !== 2 || nb[k][0] === nb[k][1]; })) { b.issue("wire", "A négy ellenállásnak zárt gyűrűt kell alkotnia: két osztó egymás mellett, közös végekkel."); return; }
          function diag(p) { var e = ends(p); return nb[e[0]] && nb[e[1]] ? nb[e[0]].indexOf(e[1]) < 0 : false; }
          var x = ends(R[3]);
          opp = R.slice(0, 3).filter(function (p) { var e = ends(p); return x.indexOf(e[0]) < 0 && x.indexOf(e[1]) < 0; })[0];
          var bd = diag(bat), gd = diag(g), be = ends(bat);
          if (bd && gd && be.indexOf(ends(g)[0]) >= 0) b.issue("wire", "A műszer ugyanarra a két pontra kerül, mint a táp, így csak a tápfeszültséget mutatja. A másik átlóba kell.", g);
          else {
            if (!bd) b.issue("wire", "A táp a gyűrű két szemközti pontjára kerül, nem egyetlen ellenállásra.", bat);
            if (!gd) b.issue("wire", "A műszer a két osztó közös pontjai közé kerül, nem egyetlen ellenállásra.", g);
          }
        })();
        if (opp && formula && F[formula.t][0] !== opp.t) b.issue("wrong", "Ez a képlet nem illik a rajzodhoz. Az osztóba az kerül, amelyik Rₓ-szel szemben van: nálad " + F[Object.keys(F).filter(function (k) { return F[k][0] === opp.t; })[0]][1] + ".", formula);
      },
      solution: {
        p: [{ id: "b", t: "battery", x: 50, y: 160, r: 270 }, { id: "r1", t: "r1", x: 130, y: 120, r: 90 }, { id: "r2", t: "r2", x: 130, y: 220, r: 90 }, { id: "r3", t: "r3", x: 270, y: 120, r: 90 }, { id: "rx", t: "rx", x: 270, y: 220, r: 90 },
          { id: "g", t: "galvanometer", x: 200, y: 150, r: 0 }, { id: "f", t: "f1", x: 170, y: 310, r: 0 }, { id: "z", t: "z0", x: 170, y: 340, r: 0 }],
        w: [{ id: "w1", a: "b.b", b: "r1.a" }, { id: "w2", a: "r1.a", b: "r3.a" }, { id: "w3", a: "r1.b", b: "r2.a" }, { id: "w4", a: "r3.b", b: "rx.a" }, { id: "w5", a: "g.a", b: "r1.b" }, { id: "w6", a: "g.b", b: "r3.b" }, { id: "w7", a: "r2.b", b: "b.a" }, { id: "w8", a: "rx.b", b: "r2.b" }]
      },
      say: ["A híd két feszültségosztó közös tápon; a műszer a két közös pontot hasonlítja össze.", "Egyensúlyban a két osztó aránya azonos, a műszeren nem folyik áram.", "Nullmódszernél a táp pontos értéke nem számít, csak az ellenállások aránya.", "Kitéréses üzemben a híd feszültsége a jel, ehhez stabil táp és mérőerősítő kell."]
    };

    // ---- 2. thermocouple
    function metal(id, s, col) {
      return { id: id, name: s, g: "part", w: 100, h: 40, rots: [0, 90], solid: true, term: [{ id: "a", x: -50, y: 0, dx: -1, dy: 0 }, { id: "b", x: 50, y: 0, dx: 1, dy: 0 }],
        draw: function (r) { return L("-47,0 47,0", col, 7) + D.up(r, 0, r ? -15 : -13, s, "font-weight:700;fill:" + col); } };
    }
    var thermo = {
      id: "termoelem", title: "Termoelem",
      notes: [["Mitől függ a feszültség?", "u0 u1 u2 u3"]], w: 340, h: 340, wires: true,
      task: "Rajzold fel a termoelemet a jelét mérő műszerrel! Jelöld a mérőhelyet és azt a helyet, amelynek a hőmérsékletét ismerni kell!",
      parts: [metal("ma", "A fém", "var(--sig2)"), metal("mb", "B fém", "var(--sig1)"), P.voltmeter, P.ammeter, P.ohmmeter, P.battery, P.resistor, P.diode, P.thermistor,
        D.label("hot", "melegpont"), D.label("cold", "hidegpont"), D.label("pn", "pn-átmenet"), D.label("zero", "abszolút nulla"),
        D.label("u0", "U függ: T(meleg) − T(hideg)"), D.label("u1", "U függ: csak T(meleg)"), D.label("u2", "U függ: T(meleg) + T(hideg)"), D.label("u3", "U függ: a szálak hosszától")],
      check: function (b) {
        b.foreign({ battery: "Nem kell táp: a termoelem aktív szenzor, maga ad feszültséget.", resistor: "Ellenállás nem kell, a feszültséget közvetlenül mérjük.", diode: "A termoelem két fém, nem félvezető.", thermistor: "A termisztor egy másik, passzív hőmérő.", pn: "A pn-átmenet a félvezetőkben van, itt két fém érintkezik.", zero: "A viszonyítási hely nem abszolút nulla, csak ismert hőmérsékletű." });
        var a = b.all("ma"), c = b.all("mb"), A = a[0], C = c[0];
        if (!A && !C) b.issue("missing", "Hiányzik, ami a feszültséget kelti.");
        else if (!A || !C) {
          if (a.concat(c).length > 1) b.issue("wrong", "Két egyforma fém nem ad feszültséget, két különböző kell.", (a.concat(c))[1]);
          else b.issue("missing", "Egyetlen fém nem elég.");
        } else a.slice(1).concat(c.slice(1)).forEach(function (p) { b.issue("extra", "Fémszálból kettő elég.", p); });
        var m = b.choice("voltmeter", { ammeter: "Feszültséget mérünk, nem áramot.", ohmmeter: "Az ellenállás a Pt100-nál a jel; a termoelem feszültséget ad." }, "Hiányzik a műszer.");
        b.choice("u0", { u1: "A hidegpont hőmérsékletét is ismerni kell, mert a különbség számít.", u2: "Nem az összeg, hanem a különbség számít.", u3: "A szálak hossza nem számít, csak a két pont hőmérséklet-különbsége (és a fémpár)." }, "Nincs megadva, mitől függ a feszültség.");
        var h = b.need("hot", 1, "Nincs megnevezve a két különböző hőmérsékletű hely egyike.")[0], k = b.need("cold", 1, "Nincs megnevezve a két különböző hőmérsékletű hely egyike.")[0];
        if (!A || !C) return;
        var th = b.all("battery").concat(b.all("resistor")), n = b.nets(th), i, j, joined = [];
        for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) if (n(A.term[i]) === n(C.term[j])) joined.push([i, j]);
        if (!joined.length) { b.issue("wire", b.wires.length ? "A két fémnek az egyik végén össze kell érnie." : "Az elemek nincsenek összekötve.", A, C); return; }
        if (joined.length > 1) { b.issue("wire", "A két fém mindkét vége össze van kötve, így nincs hol mérni.", A, C); return; }
        var fa = A.term[1 - joined[0][0]], fc = C.term[1 - joined[0][1]], ja = A.term[joined[0][0]], jc = C.term[joined[0][1]];
        if (m) {
          var v = [n(m.term[0]), n(m.term[1])];
          if (!((v[0] === n(fa) && v[1] === n(fc)) || (v[1] === n(fa) && v[0] === n(fc)))) b.issue("wire", v[0] === v[1] ? "A műszer két kivezetése össze van kötve." : "A műszer a két fémszál szabad vége közé kerül.", m);
        }
        var H = { x: (ja.x + jc.x) / 2, y: (ja.y + jc.y) / 2 }, K = { x: (fa.x + fc.x) / 2, y: (fa.y + fc.y) / 2 };
        var hw = h && b.dist(h, H) > b.dist(h, K), kw = k && b.dist(k, K) > b.dist(k, H);
        if (hw && kw) b.issue("label", "A melegpont és a hidegpont fel van cserélve.", h, k);
        else if (hw) b.issue("label", "A melegpont ott van, ahol a két fém összeér.", h);
        else if (kw) b.issue("label", "A hidegpont a szálak szabad végénél van, ahol a mérővezetékhez csatlakoznak.", k);
      },
      solution: {
        p: [{ id: "a", t: "ma", x: 120, y: 90, r: 0 }, { id: "c", t: "mb", x: 120, y: 190, r: 0 }, { id: "m", t: "voltmeter", x: 270, y: 140, r: 90 }, { id: "h", t: "hot", x: 50, y: 230, r: 0 }, { id: "k", t: "cold", x: 200, y: 230, r: 0 }, { id: "u", t: "u0", x: 170, y: 290, r: 0 }],
        w: [{ id: "w1", a: "a.a", b: "c.a" }, { id: "w2", a: "a.b", b: "m.a" }, { id: "w3", a: "c.b", b: "m.b" }]
      },
      say: ["Két különböző fém illesztését melegítve feszültség keletkezik (Seebeck-hatás).", "A jel a melegpont és a hidegpont hőmérséklet-különbségétől függ, ezért a hidegpontét ismerni kell.", "Aktív szenzor: nem kell hozzá táp.", "A jel nagyon kicsi (K típusnál kb. 42 µV/°C), ezért mérőerősítő kell."]
    };

    // ---- 3. thermistor in a voltage divider
    var IN = [{ id: "a", x: -30, y: 0, dx: -1, dy: 0 }], turn = { rots: [0, 90, 180, 270], h: 40 };
    function conv(id, s) { return D.block(id, s, 60, IN, turn); }
    var follower = D.two("follower", "feszültségkövető", function () { return L("-30,0 -16,0") + L("18,0 30,0") + '<path d="M-16 -18V18L18 0Z" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>'; }, { cap: "követő" });
    var divider = {
      id: "termisztor", title: "Termisztor illesztése",
      notes: [["Mekkora a kimenő feszültség?", "e0 e1 e2"], ["Mi történik, ha az NTC melegszik?", "dn upp same"]], w: 340, h: 370, wires: true,
      task: "Rajzold fel, hogyan jut a termisztor jele a számítógépbe! A mérés ne terhelje a kapcsolást.",
      parts: [P.supply, P.ground, P.resistor, P.thermistor, follower, conv("ad", "A/D"), conv("da", "D/A"), P.capacitor, P.coil, P.diode, P.ammeter,
        D.label("e0", "U = Uₜ · alsó / (felső + alsó)"), D.label("e1", "U = Uₜ · felső / (felső + alsó)"), D.label("e2", "U = Uₜ · (felső + alsó) / alsó"),
        D.label("dn", "az NTC melegszik: U csökken"), D.label("upp", "az NTC melegszik: U nő"), D.label("same", "az NTC melegszik: U nem változik")],
      check: function (b) {
        b.foreign({ capacitor: "Kondenzátor nem kell az osztóba.", coil: "Tekercs nem kell az osztóba.", diode: "A dióda egy másik félvezetős hőmérő.", ammeter: "A közös pont feszültségét mérjük, nem az áramot." });
        var s = b.need("supply", 1, "A termisztor passzív: valami még kell a működéséhez.")[0], g = b.need("ground", 1, "Az áramkör nem záródik: hiányzik az egyik vége.")[0];
        var r = b.need("resistor", 1, "Egyetlen ellenállás-hőmérőből nem lesz osztó.")[0], t = b.need("thermistor", 1, "Hiányzik maga az érzékelő.")[0];
        var f = b.need("follower", 1, "Hiányzik, ami megvédi az osztót a terheléstől.")[0];
        var ad = b.choice("ad", { da: "Analóg jelből kell számot csinálni, a D/A fordítva működik." }, "Hiányzik, ami a feszültségből számot csinál.");
        b.choice("e0", { e1: "A közös pont feszültsége az alsó elemen esik.", e2: "Ez nagyobb volna a tápfeszültségnél, ami egy osztónál lehetetlen." }, "Hiányzik a közös pont feszültségének képlete.");
        var says = ["dn", "upp", "same"].map(function (x) { return b.all(x)[0]; }).filter(Boolean), low = null;
        if (!says.length) b.issue("missing", "Nincs megadva, merre változik a feszültség.");
        says.slice(1).forEach(function (p) { b.issue("extra", "Csak az egyik lehet igaz.", p); });
        if (s && g && r && t) (function () {
          if (!b.wires.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return; }
          var n = b.nets(), S = n(s.term[0]), Z = n(g.term[0]);
          if (S === Z) { b.issue("wire", "A táp rövidre van zárva.", s, g); return; }
          function other(p, net) { var a = n(p.term[0]), c = n(p.term[1]); return a === net && c !== net ? c : c === net && a !== net ? a : null; }
          var mid = other(r, S) && other(r, S) === other(t, Z) ? other(r, S) : null;
          low = mid !== null && mid !== Z;
          if (!low) { mid = other(t, S) && other(t, S) === other(r, Z) ? other(t, S) : null; if (mid === null || mid === Z) { low = null; b.issue("wire", "Az osztó nem teljes: a táp és a föld között egymás után kell állnia a két ellenállásnak.", r, t); return; } }
          if (!ad) return;
          var x = n(ad.term[0]);
          if (!f) { if (x !== mid) b.issue("wire", "Nem a két ellenállás közös pontjának feszültségét méred.", ad); return; }
          var i = n(f.term[0]), o = n(f.term[1]);
          if (i === o) b.issue("wire", "A követő bemenete és kimenete össze van kötve, így nem véd.", f);
          else if (i === mid && o === x) return;
          else if (o === mid && i === x) b.issue("dir", "A követő fordítva van: a hegye mutat a kimenet felé.", f);
          else if (x === mid) b.issue("wire", "Az átalakító közvetlenül az osztóra csatlakozik, a követő kimarad az útból.", ad, f);
          else if (i !== mid) b.issue("wire", "Nem a két ellenállás közös pontjának feszültségét méred.", f);
          else b.issue("wire", "A követő kimenete nem jut el az átalakítóhoz.", f, ad);
        })();
        var y = says[0];
        if (y && y.t === "same") b.issue("wrong", "Az NTC ellenállása melegedve csökken, ezért az osztás aránya, vele a feszültség is változik.", y);
        else if (y && low !== null && (y.t === "dn") !== low) b.issue("wrong", low ? "Nálad az NTC alul van: melegedve csökken az ellenállása, ezért a rajta eső feszültség is csökken." : "Nálad az NTC fölül van: melegedve csökken az ellenállása, ezért az alsó ellenállásra több feszültség jut.", y);
      },
      solution: {
        p: [{ id: "s", t: "supply", x: 70, y: 40, r: 0 }, { id: "r", t: "resistor", x: 70, y: 100, r: 90 }, { id: "t", t: "thermistor", x: 70, y: 200, r: 90 }, { id: "g", t: "ground", x: 70, y: 260, r: 0 },
          { id: "f", t: "follower", x: 170, y: 130, r: 0 }, { id: "ad", t: "ad", x: 270, y: 130, r: 0 }, { id: "e", t: "e0", x: 200, y: 310, r: 0 }, { id: "d", t: "dn", x: 200, y: 340, r: 0 }],
        w: [{ id: "w1", a: "s.a", b: "r.a" }, { id: "w2", a: "r.b", b: "t.a" }, { id: "w3", a: "t.b", b: "g.a" }, { id: "w4", a: "r.b", b: "f.a" }, { id: "w5", a: "f.b", b: "ad.a" }]
      },
      say: ["A termisztor passzív: az ellenállása változik, ezért feszültségosztóban olvassuk ki.", "NTC alul: melegedve csökken az ellenállása, csökken a közös pont feszültsége. PTC-nél vagy fölcserélve fordítva.", "A feszültségkövető nem terheli az osztót, az A/D átalakító ad számot a gépnek."]
    };
    return [bridge, thermo, divider];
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
    function thermo(x, y, h, f, t) { // thermometer: f 0…1
      return K.R(x - 6, y, 12, h, K.ON, "var(--bg)", 6) + '<rect x="' + (x - 3) + '" y="' + K.f1(y + 4 + (h - 8) * (1 - f)) + '" width="6" height="' + K.f1((h - 8) * f + 4) + '" style="fill:var(--bad)"/>' + K.C(x, y + h + 6, 11, K.ON, "var(--bad)") + T(x, y - 8, t, K.B);
    }
    return {
      ntc: { h: 262, secs: 12, still: 0.45, label: "NTC termisztor feszültségosztóban: melegedéskor csökken az ellenállása, ezért a közös pont feszültsége is.",
        steps: [[0, "Hideg van. Az NTC ellenállása nagy, ezért a tápfeszültség nagyobb része rajta marad: a közös pont feszültsége magas."], [0.2, "Melegszik! Az NTC ellenállása csökken, könnyebben átengedi az áramot."], [0.42, "Kisebb ellenállásra kevesebb feszültség jut. A közös pont feszültsége lement, ezt olvassa le az A/D átalakító."], [0.68, "Lehűl, és minden visszafelé játszódik le."]],
        draw: function (u, s) {
          var f = u < 0.2 ? 0 : u < 0.42 ? K.ramp(u, 0.2, 0.42) : u < 0.68 ? 1 : 1 - K.ramp(u, 0.68, 0.92), t = 5 + f * 70, r = 10 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15)), v = 5 * r / (r + 10), i = 5 / (r + 10), x = 150, Y = function (q) { return 214 - q * 30; };
          var o = thermo(40, 44, 130, 0.12 + 0.8 * f, n(t, 0) + " °C") + K.VCC(x, 22, "+5 V") + L([[x, 22], [x, 44]]) + K.RES(x, 44) + T(x + 14, 63, "10 kΩ", "", "start") + L([[x, 72], [x, 136]]) + L([[x, 104], [232, 104]], K.HI, 3) + K.DOT(x, 104, K.HI);
          o += K.R(x - 9, 136, 18, 40, "var(--sig2)", "var(--surface)", 2, 1.5 + 2.5 * f) + L([[x - 18, 180], [x + 18, 132]], "var(--sig2)", 2) + L([[x, 176], [x, 206]]) + K.GND(x, 206) + T(x - 16, 146, "NTC", K.fc("var(--sig2)"), "end") + T(x + 24, 164, n(r, r < 10 ? 1 : 0) + " kΩ", K.fc("var(--sig2)"), "start");
          o += K.FLOW([[x, 24], [x, 204]], s, { v: 16 + i * 90, gap: 14 }) + K.R(234, 88, 66, 32, K.OFF, null, 6) + T(267, 109, "A/D", K.B) + L([[316, Y(5)], [316, Y(0)]], K.OFF, 2) + L([[316, Y(0)], [316, Y(v)]], K.HI, 8) + T(300, Y(v) + 5 + (Math.abs(Y(v) - 104) < 24 ? 32 : 0), n(v, 1) + " V", K.fc(K.HI) + "font-size:15px;", "end");
          return o + T(170, 252, f > 0.5 ? "meleg → kis ellenállás → kis feszültség" : "hideg → nagy ellenállás → nagy feszültség", K.B);
        } },
      tc: { h: 236, secs: 12, still: 0.6, label: "Termoelem: a melegpont hevítésekor a két különböző fém szabad végei között feszültség jelenik meg.",
        steps: [[0, "Mindkét vég egyforma hőmérsékletű. Nincs különbség, nincs feszültség."], [0.18, "A melegpontot hevítjük. A forró végen az elektronok élénkebben mozognak, és a hideg vég felé sodródnak."], [0.5, "A két fémben ez különböző mértékű, ezért a szabad végek között feszültség marad. Minél nagyobb a hőkülönbség, annál nagyobb."], [0.76, "Elvesszük a lángot. A különbség csökken, és vele a feszültség is."]],
        draw: function (u, s) {
          var f = u < 0.18 ? 0 : u < 0.5 ? K.ramp(u, 0.18, 0.5) : u < 0.76 ? 1 : 1 - K.ramp(u, 0.76, 0.98), t = 1000 * f, mv = 0.0413 * t, A = [[62, 104], [130, 74], [262, 74]], B = [[62, 104], [130, 134], [262, 134]];
          var o = L(A, "var(--sig2)", 5) + L(B, "var(--sig1)", 5) + K.C(62, 104, 9, f > 0.3 ? K.BAD : K.ON, f > 0.3 ? "var(--bad)" : null, 3) + T(196, 62, "A fém", K.fc("var(--sig2)")) + T(196, 156, "B fém", K.fc("var(--sig1)")) + T(62, 82, "melegpont", K.B) + T(262, 26, "hidegpont", K.B) + T(262, 43, "0 °C", K.MUT) + L([[262, 50], [262, 142]], K.OFF, 1.2, "stroke-dasharray:4 4;");
          if (f > 0.02) { var h = 16 + 14 * f + Math.sin(s * 9) * 3; o += '<path d="M' + 48 + " 186 Q" + 40 + " " + (180 - h * 0.6) + " 62 " + (170 - h) + " Q" + 84 + " " + (180 - h * 0.6) + " " + 76 + ' 186 Z" style="fill:var(--warn);opacity:' + K.f1(0.35 + f * 0.6) + '"/>'; }
          o += T(62, 214, n(t, 0) + " °C", K.fc(f > 0.3 ? K.BAD : K.ON) + "font-size:15px;") + K.FLOW(A, s, { col: "var(--text)", r: 2.6, v: 40, gap: 12, k: f }) + K.FLOW(B, s, { col: "var(--text)", r: 2.6, v: 14, gap: 24, k: f });
          o += L([[262, 74], [300, 74], [300, 84]]) + L([[262, 134], [300, 134], [300, 124]]) + K.C(300, 104, 20, K.ON, "var(--surface)") + T(300, 109, "mV", K.B) + T(300, 172, n(mv, 1) + " mV", K.fc(K.HI) + "font-size:16px;");
          return o + K.DOT(140, 222, K.ON, 2.6) + T(150, 226, "elektronok sodródása", K.MUT, "start");
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["01"] = {
    id: "01",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-szenzor", level: "alap", src: "F1 (o. 32–33); A1, A3; G2 K11–K15",
        title: "Hogyan érzi meg a gép a meleget? A szenzor",
        html:
          STORY(`<p>Kerámiaműhelyed van. A kemencében közel 1000 °C van, a szárítóban 40, a vezérlő processzora pedig épp melegszik. Szeretnéd, ha egy számítógép mindhármat figyelné. Csak egy baj van: <strong>a számítógép nem érzi a meleget.</strong> Számokkal dolgozik, semmi mással.</p><p>Az egész tétel erről szól: hogyan lesz a melegből szám?</p>`) +
          `<h3>A tolmács: a szenzor</h3><p>Kell valami a meleg világ és a gép közé. Ez a <strong>szenzor</strong> (érzékelő). A mért mennyiség hat rá, ettől megváltozik valamilyen tulajdonsága, és ebből villamos jel lesz. A gép még ezt sem érti közvetlenül, ezért jön utána az <strong>A/D (analóg–digitális) átalakító</strong>, amely a feszültségből számot csinál.</p>` +
          FIG_CHAIN +
          `<p>Nem minden érzékelő villamos: van, amelyik csak elhajlik vagy elmozdul. Számítógéphez azonban villamos jel kell, ezért főleg ilyenekről lesz szó.</p><h3>Két egyszerű kérdés</h3><p>Bármilyen szenzort kapsz a vizsgán, két kérdéssel be tudod sorolni. A kettő <strong>független</strong> egymástól:</p>` +
          table(["Kérdés", "Ha igen", "Ha nem"], [
            ["<strong>Magától ad villamos jelet?</strong>", "<strong>aktív</strong> szenzor, például a termoelem: melegítem, és feszültség jelenik meg rajta", "<strong>passzív</strong> szenzor, például a termisztor: az ellenállása változik, de a kiolvasásához áramot kell átvezetni rajta"],
            ["<strong>Maga dolgozza fel a jelét?</strong>", "<strong>intelligens</strong> szenzor: kész, digitális értéket küld", "<strong>hagyományos</strong> szenzor: a puszta érzékelő, nyers jellel"]
          ]) +
          `<p>Így könnyű megjegyezni: a <strong>biciklidinamó</strong> maga termel áramot, ha forgatod. Ő az aktív. A <strong>hangerőszabályzó gomb</strong> ellenállása változik, ha csavarod, de magától nem ad semmit, csak a rákapcsolt jelet módosítja. Ő a passzív.</p>` +
          THINK(`Egy szenzor magától ad feszültséget, de a jelét neked kell erősítened és digitalizálnod. Melyik két csoportba tartozik?`, `<strong>Aktív és hagyományos.</strong> Aktív, mert nem kell táplálni, és hagyományos, mert nyers jelet ad. Pont ilyen a termoelem.`) +
          SAY(`A szenzor a mért fizikai mennyiségből villamos jelet állít elő. Működési elv szerint lehet aktív, ha maga ad jelet, vagy passzív, ha táplálni kell. Kialakítás szerint lehet hagyományos, ha nyers jelet ad, vagy intelligens, ha maga dolgozza fel, és digitálisan küldi.`),
        keyPoints: ["Szenzor: a mért mennyiségből a gép számára feldolgozható jelet ad.", "Működési elv szerint: aktív (maga ad jelet) vagy passzív (táplálni kell).", "Kialakítás szerint: hagyományos (puszta érzékelő) vagy intelligens (feldolgoz és digitálisan küld).", "A két szempont független egymástól: egy szenzort mindkettő szerint be lehet sorolni."]
      },
      {
        id: "alap-homerok", level: "alap", src: "F2–F8 (o. 32–47); G3 K18–K20",
        title: "Miért nem elég egyféle hőmérő?",
        html:
          STORY(`A boltban azt kérdezed: „Egy hőmérőt kérek.” Az eladó visszakérdez: hány fokig, milyen pontosan, milyen gyorsan, és mennyit szánsz rá? Kiderül, hogy a kemencébe, a szárítóba és a processzorra három teljesen különböző eszköz kell.`) +
          `<h3>Mit kell tudnia?</h3><p>A hőmérséklet szinte minden anyagra hat: a fémek kitágulnak, az ellenállások megváltoznak, a forró testek sugároznak. Mindegyik hatásból lehet hőmérőt csinálni, de egyik sem jó mindenre. Választáskor ezeket nézd: <strong>milyen tartományban</strong> kell mérni, <strong>milyen pontosan</strong>, <strong>milyen gyorsan</strong>, mekkora a jel, kell-e táp, és mennyibe kerül.</p>` +
          "<h3>A hőmérőcsaládok egy-egy mondatban</h3>" +
          portrait(IC_BIM, "Bimetál", "Két összeerősített fém, amely melegedve elhajlik, és akár egy kapcsolót is megnyom.") +
          portrait(IC_HG, "Higanyos kontakthőmérő", "Az üvegcsőben felkúszó higany két elektródát köt össze.") +
          portrait(IC_PT, "Fém ellenállás-hőmérő (Pt100)", "Fémszál, amelynek ellenállása melegedve szép egyenletesen nő.") +
          portrait(IC_TH, "Termisztor", "Félvezető ellenállás, amely a hőmérsékletre nagyon erősen reagál.") +
          portrait(IC_DI, "Dióda hőmérő", "Félvezető, amelyen melegedve egyre kisebb feszültség esik.") +
          portrait(IC_TC, "Termoelem", "Két különböző fém összeérintve: a hőmérséklet-különbségből magától lesz feszültség.") +
          portrait(IC_PY, "Pirométer", "Messziről méri a hőmérsékletet, a test hősugárzásából.") +
          THINK(`Melyiket tennéd a közel 1000 °C-os kemencébe, melyiket a processzorra, és melyiket a szárító termosztátjába?`, `A kemencébe <strong>termoelemet</strong>, mert széles a tartománya. A processzorra <strong>diódát</strong>, mert magára a chipre is rákerülhet. A termosztátba <strong>bimetált</strong>, mert olcsó, és magától kapcsol.`),
        keyPoints: [
          "Többféle fizikai hatásból lehet hőmérőt készíteni, ezért van ennyi típus.",
          "Választási szempont: tartomány, pontosság, sebesség, jelnagyság, táplálás, ár.",
          "A pirométer kivételével mindegyik hozzáér a mért testhez vagy közeghez."
        ]
      },
      {
        id: "alap-mero-hid", level: "alap", src: "F6, F7; G1 K1, K4",
        title: "Két ellenállás, egy feszültség: az osztó és a híd",
        html:
          STORY(`A szárítóba olyan hőmérőt tettél, amelynek az <strong>ellenállása</strong> változik a meleggel. Az A/D átalakító viszont csak <strong>feszültséget</strong> tud olvasni. Hogyan lesz az ellenállásból feszültség?`) +
          `<h3>Feszültségosztó</h3><p>Köss két ellenállást egymás után a táp és a föld közé. A tápfeszültség <strong>megoszlik</strong> rajtuk, és a nagyobbikra jut több. Ha az egyik a szenzor, akkor a közös pont feszültsége együtt mozog a hőmérséklettel. Ezt már be tudod olvasni:</p><div class='eq' role='math' aria-label='U egyenlő U t szorozva R alsó, osztva: R felső plusz R alsó'><i>U</i> = <i>U</i><sub>t</sub> · <span class='fr'><span><i>R</i><sub>alsó</sub></span><span><i>R</i><sub>felső</sub> + <i>R</i><sub>alsó</sub></span></span></div>` +
          "<ul class='eq-parts'><li><strong>U</strong>: a közös pont feszültsége, ezt olvassuk be</li><li><strong>U<sub>t</sub></strong>: a tápfeszültség</li><li><strong>R<sub>alsó</sub></strong>: a föld felőli ellenállás, ezen mérjük a feszültséget</li><li><strong>R<sub>felső</sub></strong>: a táp felőli ellenállás</li></ul>" +
          "<p>Példa: 5 V táp és két 100 Ω-os ellenállás esetén a közös ponton 2,5 V van. Ha az alsó ellenállás 104 Ω-ra nő, kb. 2,55 V.</p>" +
          FIG_BASIC +
          `<h3>A híd: két osztó egymás mellett</h3><p>Nézd meg a számokat: 4 ohmnyi változásból mindössze 0,05 V lett, és az is a 2,5 V tetején ül. Mintha egy ember súlyváltozását úgy mérnéd, hogy közben egy teherautón áll. Jobb volna csak a <strong>különbséget</strong> látni.</p><p>Erre való a <strong>mérőhíd</strong>: két osztó egymás mellett, közös tápon. Az egyikben van az ismeretlen ellenállás, a másik a viszonyítási alap. A műszer a két közös pont feszültségét hasonlítja össze, akár egy <strong>kétkarú mérleg</strong>: az egyik serpenyőben az ismeretlen, a másikban az ismert.</p><p>A híd akkor van <strong>egyensúlyban</strong>, ha a két közös pont feszültsége egyenlő. Vigyázz: ehhez nem az ellenállásoknak kell egyenlőnek lenniük, hanem a két osztó <strong>arányának</strong>.</p>` +
          THINK(`Az egyik osztó két 100 Ω-os ellenállás, a másik két 1000 Ω-os. Egyensúlyban van a híd?`, `<strong>Igen.</strong> Mindkettő felezi a tápfeszültséget, ezért a két közös pont feszültsége egyenlő. Az arány számít, nem az érték.`) +
          SAY(`A feszültségosztó az ellenállás változásából feszültségváltozást csinál. A mérőhíd két ilyen osztó közös tápon, és a két közös pont feszültségét hasonlítja össze. Egyensúlyban van, ha a két osztó aránya megegyezik.`),
        keyPoints: [
          "Feszültségosztó: U = Uₜ · alsó R / (felső R + alsó R).",
          "Mérőhíd: két osztó közös tápon; a műszer a két közös pont feszültségét hasonlítja össze.",
          "A híd összehasonlító mérés: az ismeretlent ismertekhez méri, mint a kétkarú mérleg (hasonlat)."
        ]
      },
      // ============================== HALADO
      {
        id: "aktiv-passziv", level: "halado", src: "F1 (o. 33); G2 K11–K13",
        title: "Maga ad jelet, vagy kérdezni kell? Aktív és passzív",
        html:
          STORY(`Két hőmérő van a kezedben, egyik sincs rákötve semmire. Melegíted mindkettőt. Az egyik kivezetésein <strong>feszültség jelenik meg</strong>, a másikon semmi. Elromlott a második? Nem, csak meg kell kérdezni.`) +
          `<h3>Honnan jön az energia?</h3><p>Ez az egyetlen kérdés dönt: <strong>honnan származik a villamos jel energiája?</strong></p><ul><li>Az <strong>aktív</strong> szenzor a mért mennyiség energiájából maga állít elő jelet, mint a dinamó. Ezért energiaátalakítónak is hívják.</li><li>A <strong>passzív</strong> szenzor csak megváltozik. Áramot kell átvezetned rajta, és abból derül ki, mennyit változott.</li></ul>` +
          FIG_ACTPASS +
          table(["", "Aktív (generátoros)", "Passzív (paraméteres)"], [
            ["<strong>Elv</strong>", "a mért mennyiség energiájából maga állít elő áramot vagy feszültséget", "a mért mennyiség egy villamos jellemzőjét változtatja: ellenállást, kapacitást vagy induktivitást"],
            ["<strong>Táplálás</strong>", "nem kell hozzá", "a kiolvasáshoz segédenergia kell"],
            ["<strong>Példák</strong>", "termoelem, piezoelektromos érzékelő, fényelem (napelem)", "termisztor, Pt100, fotoellenállás, nyúlásmérő bélyeg, kapacitív érzékelő"],
            ["<strong>Előny</strong>", "nem kell hozzá táp, és nincs mérőáram, amely melegítené", "a hatás nagy lehet: a termisztornál kevés erősítés is elég"],
            ["<strong>Hátrány</strong>", "a jel kicsi lehet: a termoelemé mikrovoltos, ezért erősíteni kell", "táp és mérőkapcsolás kell; ellenállásnál a mérőáram melegíti az érzékelőt"]
          ]) +
          `<h3>Vizsgatipp: a szó mindkét irányban él</h3>` +
          "<p>A szakirodalomban fordítva is előfordul: van, ahol azt nevezik aktívnak, amelyik táplálást igényel. Ezért a vizsgán a szó mellé a <strong>definíciót is mondd ki</strong>. Itt végig ezt használjuk: <em>aktív = maga ad jelet, passzív = táplálni kell</em>.</p>" +
          "<p>Van egy harmadik szóhasználat is: „aktív mérés”, amikor a berendezés maga bocsát ki jelet, és a visszaverődést figyeli. Ilyen az ultrahangos és a radaros mérés.</p>" +
          THINK(`Miért baj, hogy a Pt100-on áramot kell átvezetni?`, `Mert az áram <strong>melegíti</strong> az érzékelőt, és az a saját melegét is méri. Ez az önmelegedés, a passzív ellenállásos szenzorok tipikus hibája.`) +
          SAY(`Az aktív szenzor a mért mennyiség energiájából maga állít elő villamos jelet, ilyen a termoelem vagy a piezoelektromos érzékelő. A passzív szenzornak egy villamos jellemzője változik, például az ellenállása, és a kiolvasásához segédenergia kell. Ilyen a termisztor és a Pt100.`),
        keyPoints: [
          "Aktív: generátor jellegű, külső táplálás nélkül ad jelet (termoelem, piezo, fényelem).",
          "Passzív: ellenállása, kapacitása vagy induktivitása változik, segédenergia kell (termisztor, Pt100, nyúlásmérő bélyeg).",
          "Az elnevezés iránya nem egységes, ezért a definíciót is mondd ki."
        ]
      },
      {
        id: "hagyomanyos-intelligens", level: "halado", src: "F1 (o. 16, 29); A2–A3; G2 K14–K17; H21",
        title: "Buta vagy okos? Hagyományos és intelligens szenzorok",
        html:
          STORY(`Két munkatársat küldesz ki mérni. Az egyik visszajön: „Hát, olyan langyos volt.” A másik: „23,4 °C, a műszerem ellenőrizve, a határérték rendben.” Mindkettő kint járt, de a második után <strong>már nincs dolgod</strong>. A szenzorok is ilyenek.`) +
          `<h3>Hol készül el a mért érték?</h3><p>A mérés és a kész szám között három munka van: a <strong>jelkondicionálás</strong> (erősítés, szűrés, illesztés), a <strong>linearizálás</strong> (a görbe jelleggörbe átszámítása egyenesre) és a <strong>kalibráció</strong> (összevetés ismert értékkel). Ezt valakinek el kell végeznie. A kérdés csak az, <strong>hol</strong>: a gép oldalán, vagy már a szenzorban.</p>` +
          FIG_SMART +
          table(["", "Hagyományos", "Intelligens (smart)"], [
            ["<strong>Mi van benne?</strong>", "az érzékelő elem", "egy egységben: érzékelő, jelkondicionálás, A/D átalakító, feldolgozó egység (mikrovezérlő), digitális interfész (pl. I²C, SPI, UART)"],
            ["<strong>Mit ad?</strong>", "többnyire nyers analóg jelet; az erősítés, a linearizálás, a kalibráció és a digitalizálás a külső áramkör és a gép dolga", "kész, kalibrált értéket; gyakran van benne önellenőrzés, azonosító és beállítható határérték"],
            ["<strong>Előny</strong>", "olcsó, egyszerű, közvetlen jelet ad, szélsőséges környezetben is használható", "zajtűrő digitális kapcsolat, könnyű csere, kevesebb teher a központi gépen, több szenzor egy közös buszon"],
            ["<strong>Hátrány</strong>", "zajérzékeny, egyedi illesztést és kalibrációt kíván", "drágább, tápot igényel, az elektronikája szűkebb hőmérséklet-tartományt visel el"],
            ["<strong>Példák</strong>", "termisztor, termoelem", "Doppler-radarmodul: helyben feldolgozza a jelet, és soros vonalon válaszol"]
          ]) +
          "<h3>Átmeneti esetek</h3>" +
          "<p>Vannak szenzorok, amelyekben már integrált áramkör van, de valódi jelfeldolgozás nincs. A <strong>TSL235R</strong> a megvilágítást frekvenciává alakítja, az <strong>LM335</strong> a hőmérséklettel arányos feszültséget ad. Az LM335 kimenete analóg, tehát A/D átalakító kell hozzá. Ezek a két csoport között állnak.</p>" +
          "<p>A frekvencia jó kompromisszum: a jel kétszintű, a gép időméréssel, A/D nélkül olvassa be, és a zaj kevésbé rontja el. Termisztorból is készíthető ilyen jel, ha egy oszcillátor frekvenciáját állítja.</p>" +
          TRY(`Válogasd szét a szenzorokat: előbb a működési elvük, aztán a kialakításuk szerint.`) +
          THINK(`A kemence mellé, 700 °C környékére melyik fajtát tennéd?`, `<strong>Hagyományosat.</strong> Az intelligens szenzor elektronikája ezt a hőt nem viseli el. A puszta érzékelő kerül a melegbe, a feldolgozás hűvös helyen marad.`) +
          SAY(`A hagyományos szenzor csak az érzékelő elem, nyers, többnyire analóg jellel. Az intelligens szenzorban egy egységben van az érzékelő, a jelkondicionálás, az A/D átalakító, a feldolgozó egység és a digitális interfész, ezért kész, kalibrált értéket küld.`),
        widget: sortWidget,
        keyPoints: [
          "Hagyományos: puszta érzékelő, nyers jellel; a feldolgozás kívül történik.",
          "Intelligens: érzékelő + jelkondicionálás + A/D + mikrovezérlő + digitális interfész egy egységben.",
          "Hagyományos: olcsó és strapabíró, de zajérzékeny. Intelligens: zajtűrő és könnyen cserélhető, de drágább.",
          "Az LM335 és a TSL235R átmenet: van bennük áramkör, de jelfeldolgozás nincs."
        ]
      },
      {
        id: "kontakthomero", level: "halado", src: "F2 (o. 32); G3 K18–K20",
        title: "A hőmérő, amelyik magától kapcsol",
        html:
          STORY(`A vasalód nem tud számolni, mégis pontosan tudja, mikor kell kikapcsolnia. Nincs benne processzor, sem program. Csak egy fémszalag, amelyik <strong>elhajlik</strong>.`) +
          `<h3>Mit jelent a kontakthőmérő?</h3><p>Vigyázz, a szónak két jelentése van:</p>` +
          "<ol><li><strong>Szűkebben:</strong> olyan hőmérő, amely egy kapcsoló kontaktust működtet. Ez a szakasz erről szól.</li>" +
          "<li><strong>Tágabban:</strong> minden hőmérő, amely hozzáér a mért testhez, szemben az érintésmentes méréssel. Így a termisztor és a termoelem is kontakthőmérő.</li></ol>" +
          `<h3>Bimetál</h3><p>Két fémszalagot egymáshoz erősítenek. Melegítve az egyik <strong>jobban megnyúlik</strong>, de nem tud elszaladni a társától. Mit tehet? Meghajlik, a kevésbé táguló fém felé. A mozgó vég megnyom egy kapcsolót, spirál alakban pedig mutatót forgat.</p>` +
          "<ul><li><strong>Előny:</strong> olcsó, nem kell hozzá táplálás.</li><li><strong>Hátrány:</strong> kis pontosság és nagy hiszterézis.</li><li><strong>Használat:</strong> termosztát, vasaló, hűtő, fűtéscső ellenőrzése.</li></ul>" +
          "<p>A <strong>hiszterézis</strong> itt azt jelenti, hogy melegedéskor és hűléskor nem ugyanazon a hőmérsékleten kapcsol.</p>" +
          `<h3>Higanyos kontakthőmérő</h3><p>A régi lázmérő rokona. A higany felkúszik az üvegcsőben, és mivel <strong>fém</strong>, vezeti az áramot. Amikor a beállított hőmérsékleten eléri a felső elektródát, zárja az áramkört.</p>` +
          "<ul><li><strong>Előny:</strong> pontosabb és kisebb hiszterézisű, mint a bimetál.</li><li><strong>Hátrány:</strong> törékeny, kis áramot kapcsol, és a higany mérgező.</li></ul>" +
          "<h3>Mit lát belőle a gép?</h3>" +
          "<p>A kapcsoló két állapotot ismer: a küszöb alatt vagy felett van a hőmérséklet. Számértéket nem ad, viszont A/D nélkül, egyetlen digitális bemeneten beolvasható. Egyszerű termosztáthoz ennyi elég.</p>" +
          TRY(`Melegítsd fel, majd hűtsd le a két hőmérőt, és figyeld, mikor kapcsolnak!`) +
          THINK(`A bimetál 60 °C-on kapcsol ki, de csak 52 °C-on kapcsol vissza. Ez hiba?`, `Ez a <strong>hiszterézis</strong>. Pontos mérésnél hátrány. Termosztátnál viszont még jól is jön: nem kapcsolgat folyton a határon.`) +
          SAY(`A bimetál két eltérő hőtágulású, összeerősített fém. Melegedve elhajlik, és kapcsolót működtet. Olcsó, nem kell hozzá táp, de pontatlan, és nagy a hiszterézise. A kontakthőmérő kimenete kétállapotú, ezért A/D átalakító nélkül beolvasható.`),
        widget: contactWidget,
        keyPoints: [
          "Bimetál: két eltérő hőtágulású fém, melegedve elhajlik és kapcsol; olcsó, táp nélküli, de pontatlan és nagy hiszterézisű.",
          "Higanyos: a higanyszál zárja a két elektróda közti áramkört; pontosabb, de törékeny és mérgező.",
          "Kimenete kétállapotú: A/D nélkül beolvasható, hőmérséklet-értéket nem ad.",
          "Tágabb értelemben minden érintkező hőmérő kontakthőmérő."
        ]
      },
      {
        id: "felvezetos", level: "halado", src: "F7 (o. 39–43); A2 (o. 8); H10, H21",
        title: "Érzékeny félvezetők: termisztor, dióda, LM335",
        html:
          STORY(`A laptopod akkumulátorában, a tápegységben és a processzorban is van hőmérő. Pár forintos, rizsszemnyi alkatrész, mégis pár tized fokot is megérez. Mi ez, és mi a hátulütője?`) +
          `<h3>Termisztor</h3><p>A <strong>termisztor</strong> félvezető ellenállás, és nagyon <strong>érzékeny</strong>: a hőmérséklet akár nagyságrendekkel jobban változtatja az ellenállását, mint a fémekét. Két fajtája pont ellentétesen viselkedik:</p>` +
          "<ul><li><strong>NTC</strong> (negatív hőfoktényezőjű, NTK): melegedve az ellenállása <strong>csökken</strong>. Például −3 °C körül kb. 40 kΩ, 207 °C körül már kb. 200 Ω.</li>" +
          "<li><strong>PTC</strong> (pozitív hőfoktényezőjű, PTK): melegedve az ellenállása <strong>nő</strong>. A gyakori <strong>kapcsoló (kerámia) PTC</strong> ellenállása sokáig alig változik, majd egy szűk sávban több nagyságrendet ugrik. Például egy ilyen PTC eleinte kb. 20–30 Ω, majd 107–127 °C körül ugrik 10 kΩ fölé; az ugrás helye típusonként más.</li></ul>" +
          "<p>Emlékeztető: az N mint negatív, vagyis ellentétes irány; a P mint pozitív, vagyis azonos irány.</p>" +
          `<h4>Hogyan lesz belőle jel?</h4><p>Egy ellenállással <strong>feszültségosztót</strong> alkot, és a közös pont feszültségét olvassuk. Figyeld végig, mi mit húz maga után, ha melegszik:</p>` +
          LOOP("ntc", `Az NTC alul van. A számértékek példák: 5 V táp, 10 kΩ felül, az NTC 25 °C-on 10 kΩ. A pöttyök az áramot jelképezik.`) +
          FIG_DIV +
          `<p>A lánc tehát: melegszik → az NTC ellenállása csökken → kevesebb feszültség jut rá → a közös pont feszültsége csökken. PTC-nél mindez fordítva. Ha pedig felcseréled a termisztort és az ellenállást, az irány megint megfordul.</p>` +
          "<ul><li><strong>Előny:</strong> olcsó, nagyon érzékeny, kevés erősítés kell hozzá.</li>" +
          "<li><strong>Hátrány:</strong> nem lineáris, szűk a tartománya, nagy a gyártási szórása (egyedi kalibráció, cserénél új illesztés), és öregszik. Precíziós mérésre nem való.</li>" +
          "<li><strong>Használat:</strong> tápegység, motor, transzformátor, akkumulátor túlmelegedésének figyelése, termosztát, szellőztetés vezérlése.</li></ul>" +
          "<h3>Dióda hőmérő</h3>" +
          "<p>Ha egy szilíciumdiódán állandó áram folyik, a <strong>nyitófeszültsége</strong> a hőmérséklettel lineárisan csökken, kb. 2 mV-ot fokonként.</p>" + FIG_DIODE +
          table(["Hőmérséklet (1N4148, 400 µA)", "Nyitófeszültség, kb."], [["−50 °C", "700 mV"], ["0 °C", "600 mV"], ["+50 °C", "500 mV"], ["+100 °C", "410 mV"]]) +
          `<p>Nézd a táblázatot: 50 fokonként nagyjából 100 mV-tal kevesebb. Ettől szép egyenes, és ez a termisztorhoz képest nagy előny.</p>` +
          "<ul><li><strong>Feltétel:</strong> stabilizált táp, a dióda belső ellenállásához képest nagy soros ellenállás (kb. 10–100 kΩ), és kalibráció.</li>" +
          "<li><strong>Előny:</strong> lineáris, stabil és gyors, mert magára a chipre is rákerülhet. Egy nagy teljesítményű processzornál a hűtőbordán mérni már késő lenne.</li></ul>" +
          "<h3>LM335: hőmérő integrált áramkörben</h3>" +
          "<p>Az <strong>LM335</strong> feszültsége az abszolút hőmérséklettel arányos: <strong>10 mV/K</strong>. 0 °C-on 2,73 V-ot, 25 °C-on kb. 2,98 V-ot ad. Kalibrálható, a kimenete viszont analóg, ezért A/D átalakító kell hozzá.</p>" +
          THINK(`Mit mutat az LM335 a 0 °C-os szárítóban, és mit 25 °C-on?`, `Az abszolút hőmérséklettel arányos, 10 mV/K. 0 °C = 273 K, tehát <strong>2,73 V</strong>. 25 °C = 298 K, tehát <strong>2,98 V</strong>.`) +
          SAY(`A termisztor félvezető ellenállás. Az NTC ellenállása melegedve csökken, a PTC-é nő. Olcsó és nagyon érzékeny, de nem lineáris, és szór. A szilíciumdióda nyitófeszültsége állandó áram mellett fokonként kb. 2 millivolttal csökken, lineárisan. Az LM335 kelvinenként 10 millivoltot ad.`),
        keyPoints: [
          "NTC: melegedve csökken az ellenállása; PTC: melegedve nő.",
          "Termisztor: olcsó és érzékeny, de nem lineáris, szór és öregszik.",
          "Dióda: állandó áram mellett a nyitófeszültsége kb. −2 mV/°C-kal változik, lineárisan.",
          "LM335: 10 mV/K, 0 °C-on 2,73 V, analóg kimenet."
        ]
      },
      {
        id: "termoelem", level: "halado", src: "F3 (o. 33–35); G2 K11; H19",
        title: "Feszültség a semmiből: a termoelem",
        html:
          STORY(`Fogsz két különböző fémdrótot, összecsavarod a végüket, és a kemencébe dugod. Nincs elem, nincs táp, mégis <strong>feszültség</strong> van a szabad végeken. Ezzel mérnek a kohókban is. Honnan jön?`) +
          `<h3>A Seebeck-hatás</h3><p>A forró végen az elektronok élénkebben mozognak, és a hideg vég felé sodródnak. A két fém <strong>különbözőképpen</strong> csinálja ezt, ezért a szabad végeik között feszültség marad. Ez a <strong>hőelektromos (Seebeck-) hatás</strong>. Két azonos drótnál a két hatás kiejtené egymást.</p>` +
          LOOP("tc", `Egyszerűsített kép. A forró vég a melegpont, a szabad végek a hidegpont. A számok egy K típusú termoelem kerekített értékei (kb. 0,04 mV fokonként), 0 °C-os hidegponttal.`) +
          `<p>Az összekötött, mérő vég a <strong>melegpont</strong>. A <strong>hidegpont</strong> az a hely, ahol a két szál szabad vége a mérővezetékekhez csatlakozik.</p>` +
          FIG_TC +
          `<p>A legfontosabb mondat: a feszültség a két pont <strong>hőmérséklet-különbségétől</strong> függ. Ha tehát tudni akarod, hány fok van a kemencében, a hidegpont hőmérsékletét is ismerned kell.</p>` +
          "<ul><li><strong>Előny:</strong> nem kell hozzá táplálás; széles a tartománya; kicsi, ezért kis hőkapacitású: gyors, alig zavarja a mért közeget, és kis térfogatban is mér.</li>" +
          "<li><strong>Hátrány:</strong> nagyon kicsi a jele, ezért mérőerősítő kell. A legérzékenyebb E típus is átlagosan csak kb. 75 µV-ot ad fokonként (100 °C-on 68, 500 °C-on 81 µV-ot).</li></ul>" +
          `<h3>Fémpárok és típusok</h3><p>Ne ijedj meg a táblázattól, nem kell bemagolni. Három dolgot olvass ki belőle: az <strong>E</strong> a legérzékenyebb, a <strong>K</strong> széles tartományban ad jó jelet, a platina alapú <strong>R, S, B</strong> pedig a legforróbb helyekre való, de kicsi a jele.</p>` +
          "<p>Jellegzetes párok: vas–konstantán, réz–konstantán, nikkel–krómnikkel, platina–platinaródium. A betűjel a fémpárt jelöli. A táblázat szerint a konstantán réz–nikkel ötvözet (CuNi).</p>" +
          table(["Típus", "+ szál", "− szál", "Érzékenység (µV/°C) 100 / 500 / 1000 °C-on", "Állandó használat (°C)", "Rövid ideig (°C)"], [
            ["<strong>K</strong>", "NiCr", "NiAl", "42 / 43 / 39", "0…1100", "−180…1350"],
            ["<strong>T</strong>", "Cu", "CuNi", "46 / – / –", "−185…300", "−250…400"],
            ["<strong>J</strong>", "Fe", "CuNi", "54 / 56 / 59", "20…700", "−180…750"],
            ["<strong>N</strong>", "NiCrSi", "NiSi", "30 / 38 / 39", "0…1100", "−270…1300"],
            ["<strong>E</strong>", "NiCr", "CuNi", "68 / 81 / –", "0…800", "−40…900"],
            ["<strong>R</strong>", "Pt13Rh", "Pt", "8 / 10 / 13", "0…1600", "−50…1700"],
            ["<strong>S</strong>", "Pt10Rh", "Pt", "8 / 9 / 11", "0…1550", "−50…1750"],
            ["<strong>B</strong>", "Pt30Rh", "Pt6Rh", "1 / 5 / 9", "100…1600", "100…1820"]
          ]) +
          `<p>Az értékek 0 °C-os hidegpontra vonatkoznak. Vannak volfrám alapú típusok is (G, C, D), rövid ideig 2300–2600 °C-ig.</p>` +
          "<h3>Hogyan válasszunk?</h3>" +
          "<ol><li><strong>Hőmérséklet-tartomány</strong>, főleg a legnagyobb hőmérséklet. Elvben az olvadáspont a határ, a gyakorlatban a tokozás és a maradó alakváltozás miatt kisebb.</li><li><strong>Érzékenység:</strong> hány µV jut egy fokra.</li><li><strong>Korrózióállóság</strong> a mért közegben.</li><li><strong>Reakcióidő.</strong></li></ol>" +
          THINK(`A hidegpont 25 °C-os, a termoelem 975 °C-nak megfelelő feszültséget mutat. Hány fok van a kemencében?`, `A termoelem a <strong>különbséget</strong> méri: 975 + 25 = kb. <strong>1000 °C</strong>. Aki a hidegpontot elfelejti, 25 fokot téved. (A pontos számítás a táblázat szerinti feszültségekkel történik.)`) +
          SAY(`A termoelem két különböző fém összekötve. A melegpont és a hidegpont hőmérséklet-különbsége feszültséget kelt, ez a Seebeck-hatás. Aktív szenzor, táp nem kell hozzá, széles a tartománya és gyors, de a jele csak mikrovoltos fokonként, ezért mérőerősítő kell.`),
        keyPoints: [
          "Seebeck-hatás: a melegpont és a hidegpont hőmérséklet-különbsége feszültséget kelt.",
          "Aktív szenzor: táp nem kell, de a jele mikrovoltos, ezért mérőerősítő kell.",
          "K: NiCr–NiAl, 0…1100 °C, kb. 42 µV/°C. E: a legérzékenyebb. R, S, B: platina alapú, 1550–1600 °C-ig.",
          "Kiválasztás: tartomány, érzékenység, korrózióállóság, reakcióidő."
        ]
      },
      {
        id: "fem-ellenallas-erosito", level: "halado", src: "F4 (o. 35–37); F5 (o. 37–38)",
        title: "Két segéd a hídhoz: Pt100 és mérőerősítő",
        html:
          STORY(`A hídnak két társra lesz szüksége. Az egyik egy megbízható ellenállás, amelyik <strong>kiszámíthatóan</strong> változik a meleggel. A másik valaki, aki a hajszálnyi jelet fel tudja erősíteni úgy, hogy közben <strong>nem rontja el</strong>.`) +
          `<h3>Fém ellenállás-hőmérő</h3><p>Melegben a fém atomjai jobban rezegnek, útban vannak az elektronoknak, ezért az ellenállás <strong>nő</strong>. A 0–100 °C-os tartományban szinte tökéletesen egyenesen:</p><div class='eq' role='math' aria-label='R t egyenlő R 0 szorozva: 1 plusz α szorozva t'><i>R</i><sub>t</sub> = <i>R</i><sub>0</sub> · (1 + <i>α</i> · <i>t</i>)</div>` +
          "<ul class='eq-parts'><li><strong>R<sub>t</sub></strong>: az ellenállás t hőmérsékleten</li><li><strong>R<sub>0</sub></strong>: az ellenállás 0 °C-on</li><li><strong>α</strong>: a hőfoktényező: fokonként ennyied részével nő az ellenállás</li><li><strong>t</strong>: a hőmérséklet °C-ban</li></ul><p>A hőfoktényező két mérésből adódik:</p><div class='eq' role='math' aria-label='α egyenlő R 100 mínusz R 0, osztva: 100 szorozva R 0'><i>α</i> = <span class='fr'><span><i>R</i><sub>100</sub> − <i>R</i><sub>0</sub></span><span>100 · <i>R</i><sub>0</sub></span></span></div><ul class='eq-parts'><li><strong>R<sub>100</sub></strong>: az ellenállás 100 °C-on</li><li><strong>R<sub>0</sub></strong>: az ellenállás 0 °C-on</li><li><strong>100</strong>: a két mérés közti hőmérséklet-különbség °C-ban</li></ul>" +
          `<p>A név mindent elárul: a <strong>Pt100</strong> <strong>pl</strong>a<strong>t</strong>ina, és 0 °C-on <strong>100</strong> Ω. Kerekített α = 0,004 1/°C értékkel fejben is megy: fokonként 0,4 Ω. 10 °C-on tehát 104 Ω, 100 °C-on 140 Ω. (A szabványos Pt100 α értéke pontosabban 0,00385 1/°C.)</p>` +
          table(["", "Platina", "Nikkel", "Réz"], [
            ["<strong>Tartomány (°C)</strong>", "−190…+600", "−100…+300", "0…+150"],
            ["<strong>α, kb. (1/°C)</strong>", "4,0 · 10⁻³", "6,17 · 10⁻³", "4,0 · 10⁻³"],
            ["<strong>R<sub>0</sub> (Ω)</strong>", "100, 500, 1000, 1500", "100", "10"],
            ["<strong>Előny</strong>", "stabil, lineáris, széles tartomány", "érzékeny, olcsó", "olcsó, lineáris"],
            ["<strong>Hátrány</strong>", "drága", "nem lineáris", "oxidálódik, kicsi a fajlagos ellenállása"]
          ]) +
          `<h3>Mérőerősítő</h3><p>A termoelem jele olyan, mint egy <strong>suttogás</strong> zajos szobában. Ha egyszerűen felhangosítod, a zaj is hangosabb lesz. A <strong>mérőerősítő</strong> ügyesebb: a két vezetéken lévő jel <strong>különbségét</strong> erősíti. A zaj mindkét vezetékre egyformán ül rá, ezért a különbségből kiesik.</p>` +
          FIG_AMP +
          "<ul><li><strong>Nagyon nagy bemeneti</strong> és kis kimeneti ellenállása van, így nem terheli a szenzort.</li>" +
          "<li><strong>Szimmetrikus bemenetű:</strong> a két bemenet különbségét erősíti. A két vezetéken egyformán jelen lévő (közös módusú) zavart elnyomja.</li>" +
          "<li>Az erősítése <strong>egyetlen ellenállással</strong> állítható.</li>" +
          "<li>Offsethibája lehet: nulla bemenetre sem pontosan nulla a kimenete.</li>" +
          "<li>A szenzorhoz a lehető legközelebb legyen. Szélsőséges hőmérsékleten viszont az érzékelő egyedül kerül a mérőtérbe.</li></ul>" +
          "<p>Mindkettőre szükség lesz a mérőhídnál: a Pt100 lesz az ismeretlen ellenállás, a mérőerősítő pedig a híd kis kimenő feszültségét növeli meg.</p>" +
          THINK(`Mennyi egy Pt100 ellenállása 50 °C-on, α = 0,004 értékkel?`, `100 · (1 + 0,004 · 50) = 100 · 1,2 = <strong>120 Ω</strong>. Fejben: 50 fok, fokonként 0,4 Ω, az 20 Ω a 100-hoz.`) +
          SAY(`A Pt100 platina ellenállás-hőmérő, 0 fokon 100 ohm, és melegedve egyenletesen nő az ellenállása. A mérőerősítő nagy bemeneti ellenállású, szimmetrikus bemenetű erősítő: a két bemenet különbségét erősíti, a közös zavart elnyomja.`),
        keyPoints: [
          "Rₜ = R₀(1 + αt); a Pt100 0 °C-on 100 Ω, melegedve nő az ellenállása.",
          "Platina: stabil és lineáris, de drága. Nikkel: érzékeny, nem lineáris. Réz: olcsó, de oxidálódik.",
          "Mérőerősítő: nagy bemeneti ellenállás, szimmetrikus bemenet, elnyomott közös módusú zavar.",
          "Az erősítő a szenzorhoz közel legyen."
        ]
      },
      {
        id: "osszehasonlitas", level: "halado", src: "F2–F7; H20; G3 K19–K20",
        title: "Melyiket hova? A hőmérők egymás mellett",
        html:
          STORY(`A vizsgabizottság kedvenc kérdése: „És ön melyiket választaná?” Itt nem a táblázat bemagolása segít, hanem az, ha érted, ki miben jó.`) +
          `<h3>Ugyanaz a melegedés, öt válasz</h3><p>Nézd meg, hogyan válaszol öt hőmérő ugyanarra a melegedésre. A termisztornak és a Pt100-nak az <strong>ellenállása</strong> változik, a dióda és a termoelem <strong>feszültséget</strong> ad, ezért mindegyiknek saját tengelye van.</p><div data-widget></div>` +
          table(["Hőmérő", "Mi változik?", "Kell táp?", "Előny", "Hátrány"], [
            ["<strong>Bimetál</strong>", "elhajlik, kapcsol", "a hőmérőnek nem, a kontaktus beolvasásához igen", "olcsó, egyszerű", "pontatlan, nagy hiszterézis"],
            ["<strong>Higanyos kontakt</strong>", "zárja az áramkört", "a hőmérőnek nem, a kontaktus beolvasásához igen", "pontosabb a bimetálnál", "törékeny, mérgező, kis áramot kapcsol"],
            ["<strong>Termisztor</strong>", "ellenállás, nagyon", "igen", "olcsó, érzékeny", "nem lineáris, szór, öregszik, szűk tartomány"],
            ["<strong>Szilíciumdióda</strong>", "nyitófeszültség, kb. −2 mV/°C", "igen, állandó áram", "lineáris, gyors, chipre integrálható", "kalibrálni kell"],
            ["<strong>LM335</strong>", "feszültség, 10 mV/K", "igen", "arányos, kalibrálható", "analóg kimenet, A/D kell"],
            ["<strong>Pt100</strong>", "ellenállás, egyenletesen", "igen", "stabil, lineáris, −190…+600 °C", "drága, melegíti a mérőáram"],
            ["<strong>Termoelem</strong>", "feszültség, µV/°C", "nem", "széles tartomány, kicsi, gyors", "nagyon kis jel, mérőerősítő kell"]
          ]) +
          "<h3>Mikor melyiket?</h3>" +
          "<ul><li>Egyszerű ki-be kapcsolás: <strong>bimetál</strong>.</li><li>Olcsó túlmelegedés-figyelés: <strong>termisztor</strong>.</li><li>Chip hőmérséklete: <strong>dióda</strong>.</li><li>Pontos, stabil mérés: <strong>Pt100</strong>.</li><li>Nagyon forró vagy nagyon kicsi mérőhely: <strong>termoelem</strong>.</li></ul>" +
          THINK(`Olcsó riasztót építesz: ha a tápegység túlmelegszik, kapcsoljon le. Mit választasz, és mit NEM?`, `<strong>Termisztort</strong>: olcsó, érzékeny, a pontosság itt nem számít. Pt100-at fölösleges, mert drága, termoelemet pedig azért nem, mert a jeléhez mérőerősítő kellene.`) +
          SAY(`Egyszerű kapcsoláshoz bimetált, olcsó túlmelegedés-figyeléshez termisztort, chip hőmérsékletéhez diódát, pontos méréshez Pt100-at, nagyon forró vagy nagyon kis mérőhelyhez termoelemet választok.`),
        widget: curveWidget,
        keyPoints: [
          "A termisztornak és a Pt100-nak az ellenállása változik; a dióda, az LM335 és a termoelem feszültséget ad.",
          "Nagyon érzékeny a termisztor; a platina stabil és lineáris, széles tartományban.",
          "A termoelemhez nem kell táp, de a jele a legkisebb."
        ]
      },
      // ============================== INTENZIV
      {
        id: "hid-elv", level: "intenziv", src: "F5 (o. 38); F6 (o. 38–39); G1 K1–K2",
        title: "A mérleg, amelyik ellenállást mér: a Wheatstone-híd",
        html:
          STORY(`Meg akarod mérni a Pt100-at. Ohm-törvény, áram, feszültség, kész. De a szám minden méréskor kicsit más. Kiderül, hogy <strong>maga a mérés rontja el</strong>, amit mérsz.`) +
          `<h3>Miért nem elég az Ohm-törvény?</h3><p>Áramot vezetünk át a szenzoron, megmérjük a feszültségét, és osztunk:</p><div class='eq' role='math' aria-label='R egyenlő U osztva I'><i>R</i> = <span class='fr'><span><i>U</i></span><span><i>I</i></span></span></div>` +
          "<ul class='eq-parts'><li><strong>R</strong>: a keresett ellenállás</li><li><strong>U</strong>: a szenzoron mért feszültség</li><li><strong>I</strong>: a szenzoron átfolyó áram</li></ul>" +
          `<p>Két ponton is becsap:</p>` +
          "<ul><li><strong>Önmelegedés:</strong> az átfolyó áram az áram négyzetével arányosan fűti a szenzort, így az a saját melegét is méri. Ez főleg kis hőkapacitású közegben zavar. Nagyobb áram nagyobb jelet, de nagyobb melegedést is jelent.</li>" +
          "<li><strong>A feszültségmérő terhelése:</strong> a műszer ellenállása legalább három nagyságrenddel nagyobb legyen a mértnél. Ekkor a hiba legfeljebb kb. 0,1 %.</li></ul>" +
          `<p>A mérőhíd másképp gondolkodik. Nem azt kérdezi, „mennyi?”, hanem azt, „<strong>több vagy kevesebb, mint amit ismerek?</strong>” Pontosan úgy, mint a kétkarú mérleg. (Az önmelegedésre a hídnál is figyelni kell, mert Rₓ-en itt is folyik áram.)</p><h3>A kapcsolás</h3><p>Két feszültségosztó egymás mellett, közös tápon. Az egyik osztó R₁ (A–D) és R₂ (D–C), a másik R₃ (A–B) és Rₓ (B–C). A két közös pont, a D és a B között érzékeny műszer, galvanométer van.</p>` +
          FIG_DIVS +
          "<p>A négy ellenállás mindegyike egy-egy <strong>hídág</strong>. A <strong>szomszédos</strong> hídágaknak van közös csomópontjuk (Rₓ szomszédai R₃ és R₂), a <strong>szemközti</strong> hídágaknak nincs (Rₓ szemközti hídága R₁).</p>" +
          "<h3>Az egyensúly feltétele</h3>" +
          "<ol><li>Ha D és B feszültsége azonos, köztük nem folyik áram, a műszer nullát mutat.</li>" +
          "<li>Ez akkor teljesül, ha a két osztó ugyanolyan arányban oszt:<div class='eq' role='math' aria-label='R 2, osztva: R 1, egyenlő R x, osztva: R 3'><span class='fr'><span><i>R</i><sub>2</sub></span><span><i>R</i><sub>1</sub></span></span> = <span class='fr'><span><i>R</i><sub>x</sub></span><span><i>R</i><sub>3</sub></span></span></div><ul class='eq-parts'><li><strong>R<sub>1</sub>, R<sub>2</sub></strong>: az egyik osztó felső és alsó ellenállása</li><li><strong>R<sub>3</sub>, R<sub>x</sub></strong>: a másik osztó felső és alsó ellenállása; R<sub>x</sub> az ismeretlen</li></ul></li>" +
          "<li>Átrendezve az ismeretlen ellenállás:<div class='eq is-step' role='math' aria-label='R x egyenlő R 2 szorozva R 3, osztva: R 1'><i>R</i><sub>x</sub> = <i>R</i><sub>2</sub> · <span class='fr'><span><i>R</i><sub>3</sub></span><span><i>R</i><sub>1</sub></span></span></div></li></ol>" +
          `<h3>Nullmódszer</h3><p>A mérleghez addig teszel súlyokat, amíg ki nem egyenlíti magát. Itt R₂-t állítod addig, amíg a műszer <strong>nullát</strong> nem mutat, majd leolvasod a skálájáról. Két nagy előnye van:</p>` +
          "<ul><li>A tápfeszültség pontos értéke nem számít, mert egyensúlyban az ellenállások <em>aránya</em> dönt.</li><li>A műszernek nem kell pontos skála, elég, ha a nullát jól jelzi.</li></ul>" +
          TRY(`Mérj meg egy Pt100-at! Állíts be egy hőmérsékletet, és keresd meg hozzá az egyensúlyt.`) +
          THINK(`Mérés közben lemerül az elem, 5 V helyett már csak 4 V-ot ad. Elrontja a nullmódszert?`, `<strong>Nem.</strong> Mindkét osztó ugyanarról a tápról megy, így mindkét pont feszültsége egyformán csökken. Ha egyenlők voltak, egyenlők is maradnak.`) +
          SAY(`A Wheatstone-híd két feszültségosztó közös tápon, köztük érzékeny műszerrel. Egyensúlyban van, ha R2 per R1 egyenlő Rx per R3, ebből Rx egyenlő R2-ször R3 per R1. A nullmódszernél a tápfeszültség pontos értéke nem számít.`),
        widget: balanceWidget,
        keyPoints: [
          "U/I mérés gondja: a mérőáram melegíti a szenzort (I²-tel arányosan), a feszültségmérő pedig terheli.",
          "Híd: két feszültségosztó közös tápon, köztük galvanométer.",
          "Egyensúly: R₂/R₁ = Rₓ/R₃, ebből Rₓ = R₂ · R₃/R₁.",
          "Nullmódszernél a leolvasás nem függ a tápfeszültség pontos értékétől."
        ]
      },
      {
        id: "hid-kiteres", level: "intenziv", src: "G1 K1–K4; F4; F8 (o. 44)",
        title: "Nem egyenlítjük ki: maga a kitérés a jel",
        html:
          STORY(`A kemencét éjjel-nappal figyelni kell. Nem ülhet valaki mellette, aki folyton tekergeti az R₂-t. Akkor inkább <strong>hagyjuk kibillenni</strong> a mérleget, és olvassuk le, mennyire billent ki.`) +
          `<p>A hidat egyszer, alaphelyzetben kiegyenlítjük. Utána már nem nyúlunk hozzá, a <strong>kimeneti feszültségből</strong> látjuk, mennyit változott Rₓ. A jel mérőerősítőn át A/D átalakítóra, onnan a számítógépbe jut. Ez a <strong>kitéréses üzem</strong>.</p>` +
          "<h3>A pontos képlet</h3>" +
          "<p>A kimenet a két osztópont feszültségének különbsége. Uₜ a tápfeszültség:</p>" +
          "<div class='eq' role='math' aria-label='U egyenlő U t szorozva (R x, osztva: R 3 plusz R x, mínusz R 2, osztva: R 1 plusz R 2, )'><i>U</i> = <i>U</i><sub>t</sub> · <span class='pb'>(</span><span class='fr'><span><i>R</i><sub>x</sub></span><span><i>R</i><sub>3</sub> + <i>R</i><sub>x</sub></span></span> − <span class='fr'><span><i>R</i><sub>2</sub></span><span><i>R</i><sub>1</sub> + <i>R</i><sub>2</sub></span></span><span class='pb'>)</span></div><ul class='eq-parts'><li><strong>U</strong>: a híd kimeneti feszültsége, a két közös pont között</li><li><strong>U<sub>t</sub></strong>: a híd tápfeszültsége</li><li><strong>R<sub>x</sub>, R<sub>3</sub></strong>: a mérő osztó: a szenzor és a vele sorba kötött ellenállás</li><li><strong>R<sub>1</sub>, R<sub>2</sub></strong>: a viszonyító osztó ellenállásai</li></ul>" +
          `<h3>Gyors közelítés</h3><p>A hosszú képletet ritkán kell használni. Ha mind a négy ellenállás egyforma, és csak az egyik változik kicsit, marad ennyi:</p>` +
          "<div class='eq' role='math' aria-label='U közelítőleg U t, osztva: 4, szorozva delta R, osztva: R'><i>U</i> ≈ <span class='fr'><span><i>U</i><sub>t</sub></span><span>4</span></span> · <span class='fr'><span>Δ<i>R</i></span><span><i>R</i></span></span></div><ul class='eq-parts'><li><strong>U</strong>: a híd kimeneti feszültsége</li><li><strong>U<sub>t</sub></strong>: a híd tápfeszültsége</li><li><strong>ΔR</strong>: a szenzor ellenállásának kis megváltozása</li><li><strong>R</strong>: a szenzor alapellenállása; a híd mind a négy ága ekkora</li><li><strong>4</strong>: az egyforma ágakkal egyensúlyból induló hídnál adódik</li></ul>" +
          "<h3>Számpélda</h3>" +
          "<p>Négy 100 Ω-os ellenállás, 5 V táp, Rₓ értéke 4 %-kal nő, tehát 104 Ω lesz.</p>" +
          "<ul><li>Pontosan: 5 · (104/204 − 100/200) = 5 · (0,5098 − 0,5) = <strong>49 mV</strong>.</li><li>Közelítéssel: 5/4 · 0,04 = <strong>50 mV</strong>.</li></ul>" +
          `<p>A kettő szinte azonos, tehát a gyors képlet nyugodtan használható. A jel viszont kicsi, ezért kell a mérőerősítő.</p>` +
          "<h3>A két üzemmód összevetése</h3>" +
          table(["", "Nullmódszer (kiegyenlített)", "Kitéréses üzem"], [
            ["<strong>Mit figyelünk?</strong>", "mikor nulla a műszer", "mekkora a kimeneti feszültség"],
            ["<strong>Tápfeszültség</strong>", "a pontos értéke nem számít", "a kimenet arányos vele, ezért stabil legyen"],
            ["<strong>Folyamatos mérés</strong>", "nehézkes, állítani kell", "alkalmas rá, A/D-re vihető"]
          ]) +
          THINK(`Kitéréses üzemben a táp 5 V-ról 4 V-ra esik. Most is mindegy?`, `<strong>Most nem.</strong> A kimenet arányos a tápfeszültséggel, ezért 20%-kal kisebb jelet látnál, pedig a hőmérséklet nem változott. Kitéréses üzemhez stabil táp kell.`) +
          SAY(`Kitéréses üzemben a hidat egyszer kiegyenlítjük, utána a kimeneti feszültsége mutatja az ellenállás változását. Négy egyforma ellenállásnál ez közelítőleg a tápfeszültség negyede szorozva delta R per R-rel. Folyamatos mérésre alkalmas, de stabil táp kell hozzá.`),
        keyPoints: [
          "Kitéréses üzem: egyszer kiegyenlítjük, utána a kimeneti feszültség mutatja ΔR-t.",
          "Négy egyforma ellenállásnál U ≈ Uₜ/4 · ΔR/R.",
          "Példa: 5 V, 100 Ω, +4 % → 49 mV (a közelítés 50 mV).",
          "A kimenet arányos a tápfeszültséggel, ezért a táp legyen stabil."
        ]
      },
      {
        id: "hid-kompenzacio", level: "intenziv", src: "G1 K5–K9",
        title: "Hogyan ejti ki a híd a zavaró meleget?",
        html:
          STORY(`A polcra nyúlásmérőt ragasztottál, hogy lásd, mennyire hajlik meg az edények súlya alatt. Délután kisüt a nap, és a műszer jelez, pedig <strong>senki sem tett semmit a polcra</strong>. A szenzor a meleget is súlynak hitte.`) +
          "<h3>A gond</h3>" +
          "<p>Sok ellenállásos szenzor arra is reagál, amit nem akarunk mérni. A <strong>nyúlásmérő bélyeg</strong> ellenállása nyúlástól nő, de melegedéstől is. A híd önmagában nem tudja, melyik történt.</p>" +
          `<h3>A megoldás ötlete</h3><p>Ha két mérlegserpenyőre <strong>ugyanannyi</strong> plusz súly kerül, a mérleg nem billen el. Tegyünk hát a hídba egy <strong>második, azonos típusú</strong> elemet, amelyet a meleg ugyanúgy ér, a mért hatás viszont nem. Ha ez a mérőelemmel <strong>szomszédos hídágban</strong> van, a két hőhatás kiejti egymást, mert a híd csak az arányokra érzékeny.</p>` +
          "<p>A nyúlásmérőnél a kompenzáló bélyeg a mérőbélyeg mellé kerül: azonos hőmérsékletű, de terheletlen helyre. Mindkettő melegszik, de egyedül az egyik nyúlik, ezért egyedül a nyúlás ad jelet.</p>" +
          TRY(`Próbáld ki mindhárom elrendezést! Előbb melegíts mért hatás nélkül, aztán adj hozzá nyúlást is.`) +
          "<h3>Számpélda (100 Ω-os híd, 5 V)</h3>" +
          table(["Melyik elem ellenállása nő 4 %-kal a hőtől?", "Számítás", "Kimenet"], [
            ["Rₓ egyedül (nincs kompenzálás)", "5 · (104/204 − 100/200)", "<strong>49 mV</strong> hiba"],
            ["Rₓ és a <strong>szomszédos</strong> R₃", "5 · (104/208 − 100/200) = 5 · (0,5 − 0,5)", "<strong>0 mV</strong>, kompenzálva"],
            ["Rₓ és a <strong>szemközti</strong> R₁", "5 · (104/204 − 100/204)", "kb. <strong>98 mV</strong>, dupla hiba"]
          ]) +
          "<h3>Miért adódik össze a szemközti hídágban?</h3>" +
          "<p>Rₓ növekedése a B pont feszültségét <em>emeli</em>. R₁ növekedése a D pont feszültségét <em>csökkenti</em>. A két pont egymástól távolodik, tehát a különbség nő. A szomszédos R₃ viszont Rₓ-szel ugyanabban az osztóban van: ha mindkettő ugyanannyiszorosára nő, az osztás aránya nem változik, a B pont a helyén marad.</p>" +
          "<h3>Háromvezetékes bekötés</h3>" +
          "<p>Ugyanez az elv a <strong>mérővezetéken</strong> is segít. Ha a Pt100 messze van, a hosszú vezeték ellenállása is változik a hőmérséklettel. Három vezetékkel a két egyforma vezeték szomszédos hídágakba kerül (az egyik R₃, a másik Rₓ mellé), így a változásuk kiejti egymást. A harmadik a B pontot köti a műszerhez: egyensúlyban nem folyik rajta áram.</p>" + FIG_THREE +
          THINK(`Miért nem jó, ha a kompenzáló elem a szemközti hídágba kerül?`, `Mert ott a két hatás nem kiejti, hanem <strong>erősíti</strong> egymást. A példában 49 mV hibából 98 mV lesz.`) +
          SAY(`A hőmérséklet-kompenzációhoz egy második, azonos típusú és azonos hőmérsékletű elemet teszünk a szomszédos hídágba. A közös melegedés mindkettőt ugyanolyan arányban változtatja, ezért az osztás aránya és a híd kimenete nem változik. Így csak a mért hatás ad jelet.`),
        widget: compWidget,
        keyPoints: [
          "Elv: azonos típusú, azonos hőmérsékletű kompenzáló elem a szomszédos hídágban.",
          "A közös melegedés azonos arányban változtatja a két elemet, az osztás aránya és a kimenet nem változik.",
          "100 Ω, 5 V, 4 %: kompenzálás nélkül 49 mV, szomszédos hídágban 0, szemközti hídágban kb. 98 mV.",
          "Háromvezetékes bekötés: a két egyforma vezeték szomszédos hídágakba kerül, a hőfüggésük kiesik."
        ]
      },
      {
        id: "erintesmentes", level: "intenziv", src: "F8 (o. 43–47); H11, H18",
        title: "Mérni érintés nélkül: a pirométer",
        html:
          STORY(`A kemence ajtaja nyitva, bent 1000 °C, és te három méterről meg tudod mondani a hőmérsékletét. Régen a kovácsok is tudták: a vas <strong>színéből</strong>.`) +
          `<p>Ezt a tétel nem nevesíti, de jól lezárja az áttekintést. Akkor jön szóba, ha a mért testhez nem lehet hozzáérni.</p><h3>Az alap: hősugárzás</h3><p>Minden test sugároz, amelyik melegebb 0 K-nél. Te is. Minél melegebb, annál <strong>rövidebb hullámhosszon</strong> van a sugárzás csúcsa. Ezért izzik a vas előbb vörösen, aztán sárgán. Ez a <strong>Wien-törvény</strong>:</p>` +
          "<div class='eq' role='math' aria-label='λ max egyenlő 2,896 szorozva 10 a(z) mínusz 3, osztva: T'><i>λ</i><sub>max</sub> = <span class='fr'><span>2,896 · 10<sup>−3</sup></span><span><i>T</i></span></span></div><ul class='eq-parts'><li><strong>λ<sub>max</sub></strong>: az a hullámhossz méterben, ahol a legerősebb a sugárzás</li><li><strong>2,896 · 10<sup>−3</sup></strong>: a Wien-állandó, m·K-ben</li><li><strong>T</strong>: a test hőmérséklete kelvinben</li></ul>" +
          "<ul><li>Szobahőmérsékleten a csúcs kb. 10 µm, ez infravörös.</li><li>800 °C-on kb. 2,7 µm: a csúcs még mindig infravörös, de a sugárzás egy része már látható, ezért izzik a vas.</li></ul>" +
          "<h3>Eszközök</h3>" +
          "<ul><li><strong>Összsugárzási pirométer:</strong> kb. 800 °C felett használják. A sugárzást hőelemre vagy hőellenállásra vetíti; az ellenállás változását általában <strong>mérőhíddal</strong> mérik.</li>" +
          "<li><strong>Részsugárzási pirométer:</strong> szűk hullámhossztartományban hasonlít össze. Az izzószál áramát addig állítjuk, amíg a szál „eltűnik” a tárgy előtt: ekkor azonos a hőmérsékletük.</li>" +
          "<li><strong>Piroelektromos detektor:</strong> a hőmérséklet <em>változására</em> töltés keletkezik benne. Mozgásérzékelőben és távhőmérőben (−50…500 °C) használják.</li></ul>" +
          "<p><strong>Mi zavarhatja?</strong> A felület emissziós tényezője (a fekete testé 1), a környezet hőmérséklete, a közeg elnyelése és a tükröződés.</p>",
        keyPoints: [
          "Minden 0 K feletti test sugároz; melegebb testnél a csúcs rövidebb hullámhosszra tolódik (Wien).",
          "Pirométer: a sugárzásból mér, forró testekhez.",
          "Piroelektromos detektor: a hőmérséklet változására ad töltést.",
          "Zavar: emissziós tényező, környezet, elnyelés, tükröződés."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "F1–F8; G1–G3",
        title: "Felelet-vázlat",
        html: `<p><strong>Fonal:</strong> kerámiaműhely. Milyen szenzorok vannak → mivel mérek hőt → hogyan lesz belőle pontos jel</p>
<h3>1. Szenzorok csoportosítása</h3>
<ul class="draft">
<li>szenzor: a mért mennyiségből villamos jelet ad
<ul><li>lánc: mennyiség → szenzor → erősítés, illesztés → A/D → számítógép</li></ul></li>
<li>két szempont
<ul><li>működési elv: aktív vagy passzív</li><li>kialakítás: hagyományos vagy intelligens</li></ul></li>
</ul>
<h3>2. Aktív és passzív szenzor</h3>
<ul class="draft">
<li><strong>aktív</strong>: maga ad feszültséget vagy áramot, táp nélkül
<ul><li>előny: nem kell táp, nincs melegítő mérőáram</li><li>hátrány: kicsi jel (termoelemnél mikrovoltos)</li><li>példa: termoelem, piezo, fényelem</li></ul></li>
<li><strong>passzív</strong>: ellenállása, kapacitása vagy induktivitása változik, segédenergia kell
<ul><li>előny: nagy lehet a hatás (termisztornál kevés erősítés elég)</li><li>hátrány: táp kell, a mérőáram melegíti</li><li>példa: termisztor, Pt100, fotoellenállás, nyúlásmérő bélyeg</li></ul></li>
<li>az elnevezés nem egységes, a definíciót is kimondani</li>
</ul>
<h3>3. Hagyományos és intelligens szenzor</h3>
<ul class="draft">
<li><strong>hagyományos</strong>: puszta érzékelő, nyers analóg jel
<ul><li>előny: olcsó, szélsőséges helyen is jó</li><li>hátrány: zajérzékeny, egyedi kalibráció</li><li>példa: termisztor, termoelem</li></ul></li>
<li><strong>intelligens</strong>: érzékelő + jelkondicionálás + A/D + mikrovezérlő + digitális interfész
<ul><li>előny: zajtűrő, könnyen cserélhető, buszra köthető</li><li>hátrány: drágább, táp kell, szűkebb hőmérséklet-tartomány</li><li>példa: Doppler-radarmodul</li></ul></li>
<li>átmenet a kettő közt: LM335, TSL235R</li>
</ul>
<h3>4. Hőmérsékletmérés: áttekintés</h3>
<ul class="draft">
<li>miért van ennyi megoldás: tartomány, pontosság, sebesség, jelnagyság, ár</li>
<li>ellenállás változik: termisztor, Pt100</li>
<li>feszültséget ad: dióda, termoelem</li>
<li>kapcsol: bimetál, higanyos</li>
<li>érintés nélkül: pirométer</li>
</ul>
<h3>5. Termisztorok</h3>
<ul class="draft">
<li>NTC: melegedve csökken az ellenállása; PTC: nő</li>
<li>kiolvasás: feszültségosztó</li>
<li>előny: olcsó, nagyon érzékeny</li>
<li>hátrány: nem lineáris, szór, öregszik, szűk tartomány</li>
<li>hol: túlmelegedés-védelem, termosztát</li>
</ul>
<h3>6. Félvezetős hőmérők</h3>
<ul class="draft">
<li>szilíciumdióda, állandó áram: nyitófeszültség kb. −2 mV/°C
<ul><li>lineáris, gyors, chipre integrálható</li></ul></li>
<li>LM335: 10 mV/K, 0 °C-on 2,73 V, analóg kimenet</li>
</ul>
<h3>7. Kontakthőmérők</h3>
<ul class="draft">
<li>kétállapotú kimenet: kapcsol</li>
<li>bimetál: két fém, eltérő hőtágulás, elhajlik
<ul><li>olcsó, táp nélküli, nagy hiszterézis</li></ul></li>
<li>higanyos: a szál zárja az áramkört
<ul><li>pontosabb, de törékeny és mérgező</li></ul></li>
<li>tágabb jelentés: minden érintkező hőmérő</li>
</ul>
<h3>8. Termoelemek</h3>
<ul class="draft">
<li>rajz: két fémszál, melegpont, hidegpont</li>
</ul>
${FIG_TC}
<ul class="draft">
<li>Seebeck-hatás: a melegpont és a hidegpont hőmérséklet-<strong>különbségét</strong> méri</li>
<li>előny: táp nem kell, gyors, széles tartomány</li>
<li>hátrány: µV-os jel, mérőerősítő kell</li>
<li>K típus: NiCr–NiAl, 0…1100 °C, 42 µV/°C</li>
<li>választás: tartomány, érzékenység, korrózióállóság, reakcióidő</li>
</ul>
<h3>9. Mérőhíd</h3>
<ul class="draft">
<li>elv: összehasonlítás, mint a kétkarú mérlegnél</li>
<li>rajz: két feszültségosztó közös tápon, köztük a műszer
<ul><li>táp A–C; R₁ A–D, R₂ D–C, R₃ A–B, Rₓ B–C; műszer D–B</li></ul></li>
</ul>
${FIG_DIVS}
<ul class="draft">
<li>egyensúly: Rₓ = R₂ · R₃ / R₁</li>
<li>nullmódszer: a táp értéke nem számít</li>
<li>kitéréses üzem: U ≈ Uₜ/4 · ΔR/R
<ul><li>stabil táp, mérőerősítő, A/D kell</li></ul></li>
</ul>
<h3>10. Hőmérséklet-kompenzáció híddal</h3>
<ul class="draft">
<li>kompenzáló elem: azonos típus, azonos hőmérséklet, <strong>szomszédos</strong> hídág
<ul><li>az arány nem változik, a kimenet 0</li></ul></li>
<li>szám: 49 mV → 0; szemközti hídágban 98 mV</li>
<li>hol: nyúlásmérő bélyeg, háromvezetékes bekötés</li>
</ul>
<h3>Le ne maradjon</h3>
<ul class="draft">
<li>minden csoporthoz jellemző, előny, hátrány, példa</li>
<li>termoelem: különbséget mér</li>
<li>kompenzáló elem a szomszédos hídágba</li>
</ul>`,
        keyPoints: ["Két rajz: termoelem, mérőhíd.", "Rₓ = R₂ · R₃ / R₁.", "Kompenzáció: 49 mV → 0."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a szenzor feladata?", a: "A mért fizikai mennyiségből olyan (többnyire villamos) jelet ad, amelyet a számítógép illesztés és A/D átalakítás után fel tud dolgozni." },
      { level: "alap", q: "Milyen két szempont szerint csoportosítjuk a szenzorokat?", a: "Működési elv szerint: aktív vagy passzív. Kialakítás szerint: hagyományos vagy intelligens. A két szempont független egymástól." },
      { level: "alap", q: "Mi alapján választunk hőmérőt?", a: "Tartomány, pontosság, sebesség, jelnagyság, táplálás és ár." },
      { level: "alap", q: "Melyik hőmérő mér érintés nélkül?", a: "A pirométer: a test hősugárzásából állapítja meg a hőmérsékletet." },
      { level: "alap", q: "Mit csinál a feszültségosztó?", a: "Két soros ellenálláson a tápfeszültség az ellenállások arányában oszlik meg: a közös ponton U = Uₜ · alsó R / (felső R + alsó R). Így az ellenállás változásából feszültségváltozás lesz." },
      { level: "alap", q: "Miért hasonlít a mérőhíd a kétkarú mérlegre?", a: "Mindkettő összehasonlít: a híd az ismeretlen ellenállást ismertekhez méri. Ez csak hasonlat: a híd akkor van egyensúlyban (a két közös pont feszültsége egyenlő), ha a két osztó aránya megegyezik." },
      { level: "halado", q: "Mi az aktív szenzor? Mondj három példát!", a: "A mért mennyiség energiájából maga állít elő villamos jelet, külső táplálás nélkül. Termoelem, piezoelektromos érzékelő, fényelem (napelem)." },
      { level: "halado", q: "Mi a passzív szenzor? Mondj három példát!", a: "A mért mennyiség egy villamos jellemzőjét (ellenállás, kapacitás, induktivitás) változtatja, a kiolvasásához segédenergia kell. Termisztor, Pt100, nyúlásmérő bélyeg." },
      { level: "halado", q: "Miért mondd ki az aktív/passzív szó mellé a definíciót is?", a: "Mert az elnevezés nem egységes: a szakirodalomban fordítva is használják, aktívnak nevezve azt, amelyik táplálást igényel." },
      { level: "halado", q: "Milyen részekből áll egy intelligens szenzor?", a: "Érzékelő, jelkondicionálás, A/D átalakító, feldolgozó egység (mikrovezérlő) és digitális interfész, mindez egy egységben." },
      { level: "halado", q: "Mi a hagyományos szenzor előnye és hátránya?", a: "Előny: olcsó, egyszerű, szélsőséges környezetben is használható. Hátrány: zajérzékeny, egyedi illesztést és kalibrációt kíván." },
      { level: "halado", q: "Mi az intelligens szenzor előnye és hátránya?", a: "Előny: zajtűrő digitális kapcsolat, könnyű csere, kisebb teher a központi gépen, közös busz. Hátrány: drágább, tápot igényel, szűkebb hőmérséklet-tartományt visel el." },
      { level: "halado", q: "Miért átmeneti eset az LM335 a hagyományos és az intelligens szenzor között?", a: "Integrált áramkör van benne, de jelfeldolgozás nincs. A kimenete analóg feszültség, ezért A/D kell hozzá." },
      { level: "halado", q: "Hogyan működik a bimetál kontakthőmérő?", a: "Két eltérő hőtágulású fém van egymáshoz erősítve. Melegedve a szalag elhajlik, és kapcsolót működtet." },
      { level: "halado", q: "Hasonlítsd össze a bimetál és a higanyos kontakthőmérőt!", a: "Bimetál: olcsó, de pontatlan és nagy hiszterézisű. Higanyos: pontosabb, kisebb hiszterézisű, de törékeny, kis áramot kapcsol, és a higany mérgező." },
      { level: "halado", q: "Mi a kontakthőmérő két jelentése?", a: "Szűkebben: kapcsoló kontaktust működtető hőmérő. Tágabban: minden, a mért testtel érintkező hőmérő." },
      { level: "halado", q: "Mi a különbség az NTC és a PTC termisztor között?", a: "NTC: melegedve csökken az ellenállása. PTC: melegedve nő; a kapcsoló (kerámia) PTC-é egy szűk sávban több nagyságrendet ugrik." },
      { level: "halado", q: "Mik a termisztor hátrányai?", a: "Nem lineáris, szűk a tartománya, nagy a gyártási szórása, és öregszik. Precíziós mérésre nem való." },
      { level: "halado", q: "Hogyan függ a szilíciumdióda nyitófeszültsége a hőmérséklettől?", a: "Állandó áram mellett lineárisan csökken, kb. 2 mV-ot °C-onként. 1N4148-nál 0 °C-on kb. 600 mV, 100 °C-on kb. 410 mV." },
      { level: "halado", q: "Mekkora az LM335 érzékenysége és feszültsége 0 °C-on?", a: "10 mV/K, 0 °C-on 2,73 V." },
      { level: "halado", q: "Mi hozza létre a termoelem feszültségét?", a: "A melegpont és a hidegpont hőmérséklet-különbsége két különböző fém illesztésénél (Seebeck-hatás)." },
      { level: "halado", q: "Milyen fémpár a K és az E típusú termoelem?", a: "K: NiCr–NiAl. E: NiCr–CuNi. Az E a legérzékenyebb, a K állandó használatra 0…1100 °C között jó." },
      { level: "halado", q: "Milyen szempontok szerint választunk termoelemet?", a: "Hőmérséklet-tartomány (főleg a legnagyobb hőmérséklet), érzékenység, korrózióállóság, reakcióidő." },
      { level: "halado", q: "Miért kell mérőerősítő a termoelemhez?", a: "A jele nagyon kicsi (µV/°C nagyságrendű), zajos és nem terhelhető. A mérőerősítő nagy bemeneti ellenállású, és elnyomja a közös módusú zavart." },
      { level: "halado", q: "Hogyan függ a Pt100 ellenállása a hőmérséklettől?", a: "Rₜ = R₀(1 + α·t), ahol R₀ = 100 Ω és α kb. 0,004 1/°C. Melegedve egyenletesen nő." },
      { level: "intenziv", q: "Mi az önmelegedés?", a: "A mérőáram az áram négyzetével arányosan fűti az ellenállás-hőmérőt, ezért az a valódinál magasabb hőmérsékletet mutat." },
      { level: "intenziv", q: "Rajzold fel a Wheatstone-hidat! Mi hová kerül?", a: "Táp A és C között. Egyik osztó: R₁ (A–D), R₂ (D–C). Másik osztó: R₃ (A–B), Rₓ (B–C). Galvanométer D és B között." },
      { level: "intenziv", q: "Mi a mérőhíd egyensúlyának feltétele?", a: "R₂/R₁ = Rₓ/R₃, ebből Rₓ = R₂ · R₃/R₁. Ekkor D és B között nem folyik áram." },
      { level: "intenziv", q: "Miben különbözik a nullmódszer és a kitéréses üzem?", a: "Nullmódszer: R₂-t nullára állítjuk, a táp pontos értéke nem számít. Kitéréses: a kimeneti feszültségből olvassuk le ΔR-t, ezért stabil táp kell; folyamatos mérésre jó." },
      { level: "intenziv", q: "Mekkora a híd kimenete kis ΔR-nél, ha mind a négy ellenállás egyforma?", a: "U ≈ Uₜ/4 · ΔR/R. Például 5 V és 4 % esetén kb. 50 mV (pontosan 49 mV)." },
      { level: "intenziv", q: "Hogyan kompenzálható a hőmérséklet mérőhíddal?", a: "Azonos típusú, azonos hőmérsékletű, de a mért hatástól mentes elemet teszünk a szomszédos hídágba. A melegedés mindkettőt azonos arányban változtatja, így a kimenet nem változik." },
      { level: "intenziv", q: "Miért nem jó a kompenzáló elem a szemközti hídágban?", a: "Ott a két hőhatás összeadódik: 100 Ω-os hídnál, 5 V-on, 4 % változásnál 49 mV helyett kb. 98 mV a hiba." },
      { level: "intenziv", q: "Mire jó a háromvezetékes bekötés?", a: "A két egyforma mérővezeték szomszédos hídágakba kerül, így az ellenállásuk hőfüggése kiejti egymást." },
      { level: "intenziv", q: "Mit mond ki a Wien-törvény?", a: "Melegebb testnél a sugárzás csúcsa rövidebb hullámhosszon van: λₘₐₓ = 2,896 · 10⁻³ / T. Szobahőmérsékleten ez kb. 10 µm." }
    ],

    quiz: [
      { level: "alap", q: "Mi a szenzor szerepe a mérőláncban?", options: ["A gép parancsát mozgássá vagy hővé alakítja át.", "A mért adatokat hosszabb időre eltárolja.", "A mért mennyiségből feldolgozható jelet ad.", "A mérőrendszer tápfeszültségét állítja elő."], answer: 2, explain: "A szenzor a mérőlánc eleje: a fizikai mennyiség hat rá, és ebből jel lesz. A parancsot hatássá alakító eszköz a beavatkozó." },
      { level: "alap", q: "Miről ismerhető fel az aktív (generátoros) szenzor?", options: ["Külső táplálás nélkül is villamos jelet ad.", "A mért hatásra megváltozik az ellenállása.", "A tokjában mikrovezérlő és A/D is van.", "Digitális buszon küldi el a mért értéket."], answer: 0, explain: "A generátoros szenzor a mért mennyiség energiájából maga állít elő jelet. A változó ellenállás a passzív, a mikrovezérlő és a busz az intelligens szenzor jele." },
      { level: "alap", q: "Melyik hőmérő ad feszültséget tápfeszültség nélkül?", options: ["a termisztor", "a termoelem", "a platina ellenállás", "a szilíciumdióda"], answer: 1, explain: "A termoelem a hőmérséklet-különbségből maga kelt feszültséget. A másik hármon áramot kell átvezetni a kiolvasáshoz." },
      { level: "halado", q: "Miért érdemes a definíciót is kimondani, amikor egy szenzort aktívnak nevezünk?", options: ["Mert a besorolás a tápfeszültség nagyságától is függhet.", "Mert az aktív szenzor melegedve passzívvá válhat.", "Mert az elnevezés a gyártótól és a tok méretétől függ.", "Mert a szakirodalomban fordított szóhasználat is él."], answer: 3, explain: "Van, ahol azt nevezik aktívnak, amelyik táplálást igényel. A definícióval egyértelmű, melyik értelemben beszélsz." },
      { level: "halado", q: "Melyik felépítés jellemző az intelligens szenzorra?", options: ["félvezető ellenállás, amelyet külső feszültségosztó olvas ki", "két eltérő fém illesztése, amely hő hatására feszültséget ad", "érzékelő, A/D, mikrovezérlő és digitális interfész együtt", "érzékelő elem, amelynek jelét a központi gép linearizálja"], answer: 2, explain: "Az intelligens szenzor egy egységben tartalmazza a teljes láncot, és kész értéket küld. A többi leírás hagyományos szenzorra illik." },
      { level: "halado", q: "Melyik a hagyományos szenzor előnye az intelligenssel szemben?", options: ["Szélsőséges környezetben is használható.", "Cserekor kevesebb kalibrációt igényel.", "A jele hosszú vezetéken is zajtűrő.", "Több darab köthető egy közös buszra."], answer: 0, explain: "A puszta érzékelőben nincs elektronika, amely szűkítené a hőmérséklet-tartományt. A másik három az intelligens szenzor előnye." },
      { level: "halado", q: "Mi jellemzi a bimetál kontakthőmérőt?", options: ["pontos, de törékeny, és mérgező folyadék van benne", "olcsó, táp nélkül működik, de nagy a hiszterézise", "gyors, de a mikrovoltos jelét erősíteni kell", "érzékeny, de a működéséhez állandó áram kell"], answer: 1, explain: "A bimetál olcsó és tápot nem igényel, de pontatlan, és más hőmérsékleten zár, mint nyit. A törékeny és mérgező a higanyos változat." },
      { level: "halado", q: "Mit tud meg a gép egy kapcsolóként működő kontakthőmérőtől?", options: ["a hőmérséklet Celsius-fokban kifejezett számértékét", "a hőmérséklettel egyenesen arányos, folytonos feszültséget", "a hőmérséklettel arányos frekvenciájú négyszögjelet", "azt, hogy a hőmérséklet a küszöb alatt vagy felett van"], answer: 3, explain: "A kontaktus nyitott vagy zárt, tehát kétállapotú jel. Ezért A/D nélkül beolvasható, de értéket nem ad." },
      { level: "halado", q: "Melyik a termisztor jellegzetes hátránya?", options: ["kis jele van, ezért nagy erősítés kell hozzá", "drága, mert nemesfém huzalból készül", "nem lineáris, és nagy a gyártási szórása", "törékeny, mert üvegcsőben higany van benne"], answer: 2, explain: "A termisztor olcsó és nagyon érzékeny, de a görbéje erősen hajlik, és a darabok eltérnek egymástól, ezért egyedi kalibráció kell." },
      { level: "halado", q: "Egy szilíciumdióda állandó árammal hőmérőként működik. Melyik jellemzőjét mérjük?", options: ["a nyitófeszültségét", "a záróirányú kapacitását", "a rezonanciafrekvenciáját", "a kibocsátott fényét"], answer: 0, explain: "Állandó áram mellett a nyitófeszültség kb. 2 mV-ot csökken fokonként, lineárisan." },
      { level: "halado", q: "Az LM335 érzékenysége 10 mV/K, 0 °C-on 2,73 V-ot ad. Mennyit ad 25 °C-on?", options: ["kb. 0,25 V", "kb. 2,98 V", "kb. 2,48 V", "kb. 5,23 V"], answer: 1, explain: "2,73 V + 25 · 0,01 V = 2,98 V. A feszültség az abszolút hőmérséklettel arányos." },
      { level: "halado", q: "Mitől függ egy adott fémpárból készült termoelem feszültsége?", options: ["a melegpontra kívülről vezetett mérőáramtól", "a két fémszál hosszának és vastagságának arányától", "a hidegpontra kapcsolt tápfeszültség értékétől", "a meleg- és a hidegpont hőmérséklet-különbségétől"], answer: 3, explain: "A hőelektromos feszültséget a két pont hőmérséklet-különbsége kelti, külső áram vagy táp nélkül." },
      { level: "halado", q: "Folyamatosan 1000 °C-on kell mérni, minél nagyobb jellel. Melyik termoelem a jó választás?", options: ["K típus (NiCr–NiAl)", "J típus (Fe–CuNi)", "S típus (Pt10Rh–Pt)", "T típus (Cu–CuNi)"], answer: 0, explain: "A K 1100 °C-ig állandóan használható, és kb. 39 µV/°C-ot ad. Az S is bírja, de a jele kb. 11 µV/°C. A J 700, a T 300 °C-ig jó állandó használatra." },
      { level: "halado", q: "Mire jó a mérőerősítő szimmetrikus bemenete?", options: ["megnöveli a termoelem hőmérséklet-tartományát", "elnyomja a két vezetéken közösen jelen lévő zavart", "kiváltja a jelet digitalizáló A/D átalakítót", "tápfeszültséget ad a hozzá kötött termoelemnek"], answer: 1, explain: "Az erősítő a két bemenet különbségét erősíti. Ami mindkét vezetéken egyformán jelen van, az a különbségből kiesik." },
      { level: "intenziv", q: "Mi történik, ha egy ellenállás-hőmérőn növeljük a mérőáramot?", options: ["változatlan a jel, de gyorsabb lesz a mérés", "lineárissá válik a görbe, de szűkül a tartomány", "nagyobb lesz a jel, de erősebb az önmelegedés", "eltűnik a vezeték hatása, de lassul a mérés"], answer: 2, explain: "A feszültség az árammal, a fejlődő hő az áram négyzetével nő. Nagyobb áramnál könnyebb mérni, de a szenzor jobban fűti saját magát." },
      { level: "intenziv", q: "Kiegyenlített mérőhídban R₁ = 100 Ω, R₃ = 200 Ω, R₂ = 55 Ω. Mekkora Rₓ? (R₂/R₁ = Rₓ/R₃)", options: ["27,5 Ω", "55 Ω", "364 Ω", "110 Ω"], answer: 3, explain: "Rₓ = R₂ · R₃/R₁ = 55 · 200/100 = 110 Ω." },
      { level: "intenziv", q: "Miért nem számít a nullmódszernél a tápfeszültség pontos értéke?", options: ["mert egyensúlyban az ellenállások aránya dönt", "mert egyensúlyban a hídágakban nem folyik áram", "mert a galvanométer a tápfeszültséget is kijelzi", "mert egyensúlyban Rₓ feszültsége nulla lesz"], answer: 0, explain: "A táp mindkét osztópontot azonos arányban emeli, a különbségük nulla marad. A hídágakban továbbra is folyik áram, a műszeren nem." },
      { level: "intenziv", q: "Négy egyforma ellenállásból álló híd 4 V-os tápról megy, az egyik ellenállás értéke 2 %-kal nő. Mekkora a kimenet?", options: ["kb. 80 mV", "kb. 20 mV", "kb. 40 mV", "kb. 10 mV"], answer: 1, explain: "U ≈ Uₜ/4 · ΔR/R = 4/4 · 0,02 = 0,02 V, azaz kb. 20 mV." },
      { level: "intenziv", q: "A hídban Rₓ (B–C) a mérőelem. Hová kerüljön az azonos típusú, hőmérsékletet kompenzáló elem?", options: ["R₁ helyére (A–D), Rₓ-szel azonos hőmérsékletre", "R₃ helyére (A–B), állandó, 0 °C-os közegbe", "R₃ helyére (A–B), Rₓ-szel azonos hőmérsékletre", "a műszer helyére (D–B), Rₓ-szel azonos hőmérsékletre"], answer: 2, explain: "R₃ szomszédos Rₓ-szel. Ha mindkettő ugyanannyira melegszik, az Rₓ/(R₃ + Rₓ) arány nem változik. R₁ a szemközti hídág, ott összeadódna a hatás." },
      { level: "intenziv", q: "Két egyformán melegedő elem szemközti hídágakba kerül. Mi lesz a hőmérsékleti hibával?", options: ["kiesik, a kimenet nulla marad", "megfeleződik egy elemhez képest", "változatlan, mint egyetlen elemnél", "kb. kétszer akkora lesz, mint eggyel"], answer: 3, explain: "Az egyik elem a B pontot emeli, a másik a D pontot süllyeszti, így a különbség nő. Például 100 Ω-os hídnál, 5 V-on, 4 % változásnál 49 mV helyett kb. 98 mV." }
    ],

    sources: [
      "docs/forras/NKXBE1HBNF.md: A1–A3, F1–F8, hibatábla H10, H11, H18–H21",
      "docs/forras/NKXBE1HBNF.md: G1 (K1–K9), G2 (K11–K17), G3 (K18–K20) – jóváhagyott tankönyvi pótlás"
    ]
  };
})();

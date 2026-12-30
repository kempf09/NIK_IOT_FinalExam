/* Topic 03 – Ultrahangos és lézeres távolságmérés, jelátvitel. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBE1HBNF.md only (A1–A3, B6, D1, D4, F4, F10, G7–G8 = K46–K63, error table H3, H6, H9, H14, H17).
   Example values, labelled as such for the learner: 0.2 ms dead time, 25 ms time window, b = 10 cm, f = 10 mm, 5 µm pixel, the noise model. */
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
  function row(kids) { return h("div", { class: "t03-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t03-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t03w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t03w *{box-sizing:border-box}" +
    ".t03w .t03-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t03w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t03w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t03w button:disabled{opacity:.45;cursor:default}" +
    ".t03w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t03w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t03w svg text.t03-b{font-weight:700}" +
    ".t03w svg text.t03-sm{fill:var(--muted)}" +
    ".t03w svg text.t03-c1{fill:var(--sig1);font-weight:700}" +
    ".t03w svg text.t03-c2{fill:var(--sig2);font-weight:700}" +
    ".t03w svg text.t03-c3{fill:var(--sig3);font-weight:700}" +
    ".t03w svg text.t03-c4{fill:var(--sig4);font-weight:700}" +
    ".t03w svg text.t03-good{fill:var(--good);font-weight:700}" +
    ".t03w svg text.t03-bad{fill:var(--bad);font-weight:700}" +
    ".t03w .t03-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t03w .t03-sl b{color:var(--accent)}" +
    ".t03w .t03-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t03w .t03-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t03w .t03-box p{margin:0 0 4px}" +
    ".t03w .t03-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t03w .t03-lab{font-weight:700;margin:10px 0 2px}" +
    ".t03w .t03-ok{color:var(--good);font-weight:700}" +
    ".t03w .t03-no{color:var(--bad);font-weight:700}" +
    ".t03w .t03-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t03w .t03-four button{padding:6px 2px;font-size:14px}" +
    ".t03w .t03-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t03w .t03-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t03w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0 0}" +
    ".t03w dt{color:var(--muted)}" +
    ".t03w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t03w" });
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
  var SHY = ["ampli|túdó", "folyto|nos", "kvázi digi|tális", "Kvázi digi|tális", "köz|vetlen,", "áta|lakító</td>", "formá|tum", "Információ|hordozó", "Információ|hordozója", "feszült|ség", "Feszült|ség", "bit|sorozat", "frek|vencia", "Frek|vencia", "impulzus|szélesség", "Impulzus|szélesség", "periódus|idő", "Periódus|idő",
    "kvantá|lás", "Kvantá|lás", "csilla|pítás", "Csilla|pítás", "szink|ronizáció", "Szink|ronizáció", "sáv|szélesség", "Sáv|szélesség", "újra|formálható", "hiba|felismerés", "termo|elem", "Termo|elem", "ultra|hangos", "Ultra|hangos",
    "köz|vetlenül", "Köz|vetlenül", "számláló|val", "idő|zítő", "háromszö|gelés", "Háromszö|gelés", "vissza|hangidő", "Vissza|hangidő", "bázis|távolság", "fókusz|távolság", "kali|bráció", "Leg|kisebb", "Leg|nagyobb", "távolság|mérés", "ér|zékelő", "fázis|különbség", "Távol|ság", "Geomet|riai", "áram|hurok"];
  function shy(x) { SHY.forEach(function (w) { x = x.split(w.replace("|", "")).join(w.replace("|", "\u00ad")); }); return x; }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) (nm|µm|mm|cm|m|m\/s|k?Hz|µs|ms|s|m?V|mA|%|°C|bit)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function nbf(x) { return nb(x).replace(/ ([·/]) /g, "\u00a0$1\u00a0"); } // keep short formulas together
  function table(head, rows, tight) { // tight: four-column text table on a phone
    var c = tight ? ' style="padding:6px 5px;font-size:.82rem"' : "";
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th" + c + ">" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td" + c + ">" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }

  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)";
  var AC = "var(--accent)";
  // ---------------------------------------------------------------- physics shared by figures and text
  var V20 = 343, DEAD = 0.2, WIN = 25;                       // m/s; ms (8 periods of 40 kHz); ms (example window)
  function soundV(T) { return 331.4 + 0.6 * T; }             // m/s, T in °C
  function echoMs(cm, v) { return 2 * cm / 100 / v * 1000; } // round trip, ms
  var FOC = 10, PIX = 0.005, SENS = 2;                       // mm: focal length, pixel, useful half of the image sensor
  function spotMm(Dm, bMm) { return FOC * bMm / (Dm * 1000); }                       // p = f·b/D
  function errMm(Dm, bMm) { return Math.pow(Dm * 1000, 2) / (FOC * bMm) * PIX; }     // D²/(f·b)·Δp

  function arcs(x, y, rs, a0, a1, col) { // concentric wavefronts, angles in degrees
    return rs.map(function (r) {
      function P(a) { return (x + r * Math.cos(a * Math.PI / 180)).toFixed(1) + " " + (y + r * Math.sin(a * Math.PI / 180)).toFixed(1); }
      return '<path d="M' + P(a0) + " A" + r + " " + r + " 0 0 1 " + P(a1) + '" style="fill:none;stroke:' + col + ';stroke-width:2.5"/>';
    }).join("");
  }
  function steps(x0, w, bits, y0, y1) { // two-level trace of a bit string
    var p = [];
    bits.split("").forEach(function (b, i) { var y = b === "1" ? y1 : y0; p.push((x0 + i * w) + "," + y, (x0 + (i + 1) * w) + "," + y); });
    return p.join(" ");
  }
  function duty(x0, T, n, d, y0, y1) { // n periods, high part d first
    var p = [x0 + "," + y0];
    for (var i = 0; i < n; i++) { var a = x0 + i * T; p.push(a + "," + y1, (a + T * d) + "," + y1, (a + T * d) + "," + y0, (a + T) + "," + y0); }
    return p.join(" ");
  }
  var DASH = "stroke-dasharray:4 4";

  // ---------------------------------------------------------------- static figures
  function sensorBox(y) { return FR(6, y - 22, 34, 44, "var(--text)", "var(--surface)", 5) + FC(32, y, 9, C1, "var(--soft)"); }
  function wall(x, y, hh) { return '<rect x="' + x + '" y="' + (y - hh / 2) + '" width="12" height="' + hh + '" style="fill:var(--muted)"/>'; }

  var FIG_ECHO = fig(206, "Az érzékelő hangot küld a fal felé, a fal visszaveri, a visszhang visszaér az érzékelőhöz",
    FT(8, 16, "1. A hang elindul", BOLD, "start") + sensorBox(52) + arcs(32, 52, [22, 34, 46], -24, 24, C1) + FA(94, 52, 280, 52, C1) + wall(300, 52, 52) +
    FL("8,94 332,94", "var(--border)", 2) +
    FT(8, 114, "2. A visszhang visszaér", BOLD, "start") + sensorBox(150) + arcs(300, 150, [22, 34, 46], 156, 204, C2) + FA(240, 150, 54, 150, C2) + wall(300, 150, 52) +
    FT(170, 198, "oda + vissza = a távolság kétszerese", MUT),
    "Az érzékelő azt az időt méri, amíg a hang oda-vissza megjárja az utat.");

  var FIG_ANGLE = fig(258, "Lézer és alatta kamera. Közeli tárgynál a folt a kép közepétől messze, távoli tárgynál közelebb látszik",
    FR(6, 28, 52, 26, C2) + FT(32, 45, "lézer", BOLD) + FR(6, 94, 60, 28, C1) + FT(36, 112, "kamera", BOLD) +
    FL("58,41 306,41", C2, 3) + '<rect x="146" y="20" width="6" height="44" style="fill:var(--soft);stroke:var(--text);stroke-width:1.5"/><rect x="306" y="20" width="6" height="44" style="fill:var(--muted)"/>' +
    FC(146, 41, 5, C2, C2) + FC(306, 41, 5, C2, C2) + FL("146,41 68,106", C1, 2) + FL("306,41 68,108", C1, 2, DASH) +
    FT(149, 14, "közeli tárgy", "") + FT(334, 14, "távoli tárgy", "", "end") + FT(230, 106, "ebből az irányból", MUT) + FT(230, 122, "látja a foltot", MUT) +
    FL("8,136 332,136", "var(--border)", 2) + FT(170, 154, "ezt látja a kamera", BOLD) +
    [[46, 24, "közeli tárgy"], [194, 9, "távoli tárgy"]].map(function (q) {
      return FR(q[0], 164, 100, 66, "var(--text)", "var(--surface)", 4) + FL(q[0] + 4 + ",197 " + (q[0] + 96) + ",197", BR, 1.5, DASH) + FC(q[0] + 50, 197 - q[1], 5, C2, C2) + FT(q[0] + 50, 248, q[2], "");
    }).join(""),
    "A szaggatott vonal a kép közepe. Távolabbi tárgynál a folt közelebb kerül hozzá.");

  var FIG_WAYS = fig(262, "Ugyanaz a hetes érték háromféleképpen: feszültség magasságával, bitek kódjával és impulzus hosszával",
    FT(8, 16, "1. a feszültség magassága", BOLD, "start") + FT(332, 16, "analóg", "font-weight:700;fill:" + C1, "end") +
    FL("30,72 320,72", BR, 1.5) + FL("30,30 320,30", BR, 1.5, DASH) + FL("30,42.6 320,42.6", C1, 3) + FT(24, 76, "0", MUT, "end") + FT(24, 34, "10", MUT, "end") + FT(170, 60, "a vonal 7-nél áll", "") +
    FT(8, 102, "2. bitek kódja", BOLD, "start") + FT(332, 102, "digitális", "font-weight:700;fill:" + C2, "end") +
    FL(steps(30, 72.5, "0111", 148, 116), C2, 3) + ["0", "1", "1", "1"].map(function (b, i) { return FT(66 + i * 72.5, 166, b, BOLD); }).join("") +
    FT(8, 194, "3. az impulzus hossza", BOLD, "start") + FT(332, 194, "kvázi digitális", "font-weight:700;fill:" + C3, "end") +
    FL("30,240 30,208 233,208 233,240 320,240", C3, 3) + FA(110, 226, 34, 226, BR) + FA(152, 226, 229, 226, BR) + FT(131, 231, "7 rész", "") + FT(276, 231, "3 rész", MUT) + FT(175, 256, "10 részből 7-ig magas", MUT),
    "A mért érték mindhárom sorban 7, egy 0–10-es skálán. A 7 kettes számrendszerben 0111.");

  var FIG_LIM = fig(174, "Időtengely: az elején a holtidő, a végén az időablak vége, köztük mérhető a visszhang",
    '<rect x="16" y="48" width="40" height="40" style="fill:' + C1 + '"/><rect x="56" y="62" width="26" height="26" style="fill:var(--warn)"/><rect x="82" y="48" width="178" height="40" style="fill:var(--soft)"/>' +
    '<rect x="160" y="66" width="24" height="22" style="fill:' + C2 + '"/>' + FL("8,88 326,88", BR) + FL("260,34 260,96", "var(--bad)", 2, DASH) + FA(300, 88, 330, 88, BR) +
    FT(16, 40, "adás", BOLD, "start") + FT(56, 40, "lecsengés", BOLD, "start") + FT(172, 58, "visszhang", "font-weight:700;fill:" + C2) + FT(332, 28, "az időablak vége", BOLD, "end") +
    FL("16,98 16,106 82,106 82,98", BR) + FT(16, 122, "holtidő: a túl", "", "start") + FT(16, 138, "közeli tárgy elvész", "", "start") +
    FL("84,98 84,106 258,106 258,98", "var(--good)") + FT(190, 122, "ebben az időben mérhető", BOLD) + FT(334, 160, "később: nincs eredmény", "", "end") + FA(284, 146, 284, 94, BR),
    "Jelleghelyes rajz, nem méretarányos: a holtidő a valóságban sokkal rövidebb.");

  var FIG_SURF = fig(142, "Szembe forduló kemény felület erős visszhangot ad, a ferde eltereli a hangot, a puha elnyeli",
    [[0, "kemény, szembe"], [114, "ferde"], [228, "puha"]].map(function (q) { return FC(q[0] + 14, 56, 8, C1, "var(--soft)") + FT(q[0] + 54, 104, q[1], BOLD); }).join("") +
    FA(26, 48, 84, 48, C1) + FA(84, 64, 28, 64, C2) + FL("28,60 60,60", C2, 0.1) + wall(90, 56, 60) +
    FA(140, 56, 194, 56, C1) + FL("178,84 216,26", "var(--muted)", 9) + FA(196, 52, 176, 14, C2) +
    FA(254, 56, 304, 56, C1) + '<path d="M308 26 q10 8 0 15 q-10 8 0 15 q10 8 0 15 q-10 8 0 15 h16 v-60 z" style="fill:var(--soft);stroke:var(--muted);stroke-width:2.5"/>' + FL("300,70 276,70", C2, 1.5, DASH) +
    FT(54, 122, "erős visszhang", "") + FT(168, 122, "mellé verődik", "") + FT(282, 122, "gyenge visszhang", ""),
    "A tárgy is befolyásolja, meddig lehet mérni. A kicsi tárgyról is gyenge a visszhang.");

  // Oblique arrangement: rays from two target positions through the lens centre to the sensor plane.
  var FIG_TRI = (function () {
    var L = [226, 104], ax = [118 / 128.2, -50 / 128.2], u = [-ax[1], ax[0]], S = [L[0] + 44 * ax[0], L[1] + 44 * ax[1]];
    function hit(x, y) { var d = [L[0] - x, L[1] - y], k = 44 / (d[0] * ax[0] + d[1] * ax[1]); return [(L[0] + k * d[0]).toFixed(1), (L[1] + k * d[1]).toFixed(1)]; }
    var n = hit(102, 112), f = hit(102, 200);
    // Camera axis through the lens centre; A is where it crosses the laser beam (x = 102).
    var A = [102, L[1] - (L[0] - 102) * ax[1] / ax[0]], AL = 22;
    function axY(x) { return (L[1] + (x - L[0]) * ax[1] / ax[0]).toFixed(1); }
    return fig(248, "Ferde háromszögelés: a lézer lefelé világít, a kamera oldalról, szög alatt nézi a foltot. Közelebbi tárgynál a folt képe máshová esik az érzékelőn",
      FR(72, 6, 60, 28, C2) + FT(102, 25, "lézer", BOLD) + FL("102,34 102,200", C2, 3) +
      FL("60,112 146,112", "var(--text)", 3, DASH) + FL("40,200 164,200", "var(--text)", 4) + FC(102, 112, 5, C2, C2) + FC(102, 200, 5, C2, C2) +
      FL("102,112 " + n.join(","), C1, 2, DASH) + FL("102,200 " + f.join(","), C1, 2) +
      '<ellipse cx="' + L[0] + '" cy="' + L[1] + '" rx="5" ry="20" transform="rotate(-23 ' + L[0] + " " + L[1] + ')" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/>' +
      FL((S[0] - 26 * u[0]).toFixed(1) + "," + (S[1] - 26 * u[1]).toFixed(1) + " " + (S[0] + 26 * u[0]).toFixed(1) + "," + (S[1] + 26 * u[1]).toFixed(1), C3, 5) + FC(+n[0], +n[1], 4, C1, C1) + FC(+f[0], +f[1], 4, C1, C1) +
      FT(228, 144, "lencse", "", "start") + FT(332, 38, "képérzékelő", "font-weight:700;fill:" + C3, "end") + FT(332, 53, "a kamerában", MUT, "end") +
      FL("66," + axY(66) + " " + S[0].toFixed(1) + "," + S[1].toFixed(1), "var(--text)", 1.2, "stroke-dasharray:7 4") +
      '<path d="M102 ' + (A[1] - AL).toFixed(1) + " A" + AL + " " + AL + " 0 0 1 " + (A[0] + AL * ax[0]).toFixed(1) + " " + (A[1] + AL * ax[1]).toFixed(1) + '" style="fill:none;stroke:var(--text);stroke-width:2"/>' + FT(116, 133, "α", BOLD, "start") +
      FT(8, 146, "a kamera", MUT, "start") + FT(8, 161, "tengelye", MUT, "start") +
      FT(50, 103, "közelebb", "", "middle") + FT(50, 190, "távolabb", "", "middle") + FT(170, 232, "más távolság → a folt képe máshová esik", BOLD),
      "A lézersugár és a kamera tengelye szöget (α) zár be, és egymáshoz képest rögzítettek.");
  })();

  var FIG_STRIPE = fig(152, "Balra tárgy egy lépcsővel, rajta fénycsík. Jobbra a kamera képe: a csík a lépcsőnél megtörik",
    FT(80, 16, "a tárgy", BOLD) + FT(256, 16, "a kamera képe", BOLD) +
    '<polygon points="14,120 14,84 62,84 62,54 110,54 110,84 146,84 146,120" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/>' + FL("14,96 62,96 62,66 110,66 110,96 146,96", C2, 3) + FT(80, 142, "lépcsős felület", MUT) +
    FR(186, 28, 140, 96, "var(--text)", "var(--surface)", 4) + FL("190,94 230,94", C2, 4) + FL("234,60 278,60", C2, 4) + FL("282,94 322,94", C2, 4) + FT(256, 142, "a csík megtörik", MUT),
    "A csík magassága a képen a távolságtól függ, a törése a felület alakját mutatja.");

  var FIG_AD = fig(152, "Az analóg jel az A/D átalakítóba megy, onnan bitek jönnek ki",
    FT(58, 16, "analóg jel", "font-weight:700;fill:" + C1) + FL((function () { var p = []; for (var x = 0; x <= 100; x += 3) p.push((8 + x) + "," + (62 - 20 * Math.sin(x / 17) - 7 * Math.sin(x / 8)).toFixed(1)); return p.join(" "); })(), C1, 3) +
    FA(114, 62, 130, 62) + FR(132, 38, 66, 48, AC) + FT(165, 67, "A/D", BOLD) + FA(200, 62, 216, 62) +
    FT(276, 16, "digitális jel", "font-weight:700;fill:" + C2) + FL(steps(222, 18, "010110", 80, 44), C2, 3) + "010110".split("").map(function (b, i) { return FT(231 + i * 18, 98, b, ""); }).join("") +
    FT(67, 124, "minden köztes érték", MUT) + FT(67, 140, "előfordulhat", MUT) + FT(276, 124, "csak két szint van", MUT),
    "A számítógép csak a jobb oldali jelet tudja közvetlenül feldolgozni.");

  var FIG_KV = fig(326, "Három kvázi digitális jel: frekvencia, impulzusszélesség és visszhangimpulzus. Mindháromnál a kisebb és a nagyobb érték jele",
    FT(8, 16, "frekvencia hordozza", "font-weight:700;fill:" + C1, "start") + FT(8, 44, "kis érték", "", "start") + FL(duty(86, 80, 3, 0.5, 48, 28), C1) + FT(8, 80, "nagy érték", "", "start") + FL(duty(86, 26.67, 9, 0.5, 84, 64), C1) +
    FL("8,98 332,98", "var(--border)", 2) +
    FT(8, 120, "kitöltési tényező hordozza (PWM)", "font-weight:700;fill:" + C2, "start") + FT(8, 148, "25 %", "", "start") + FL(duty(86, 80, 3, 0.25, 152, 132), C2) + FT(8, 184, "75 %", "", "start") + FL(duty(86, 80, 3, 0.75, 188, 168), C2) +
    FT(126, 215, "T", BOLD) + FL("86,194 86,200 166,200 166,194", BR) + FT(174, 207, "a periódusidő állandó", MUT, "start") +
    FL("8,220 332,220", "var(--border)", 2) +
    FT(8, 242, "impulzus hossza hordozza (ultrahangos modul)", "font-weight:700;fill:" + C3, "start") + FT(8, 270, "közel", "", "start") + FL("86,274 98,274 98,254 138,254 138,274 326,274", C3) + FT(8, 306, "messze", "", "start") + FL("86,310 98,310 98,290 268,290 268,310 326,310", C3),
    "A jelszint mindenhol csak kétféle. Az érték az időzítésben van.");

  var FIG_SIM = fig(226, "Két hasonló háromszög: a nagy oldalai D és b, a kicsié f és p",
    FT(8, 16, "lézer", "font-weight:700;fill:" + C2, "start") + FL("70,34 300,34", C2, 3) + '<rect x="300" y="14" width="8" height="40" style="fill:var(--muted)"/>' + FC(300, 34, 5, C2, C2) + FT(312, 72, "tárgy", MUT, "middle") +
    '<polygon points="110,120 110,34 300,34" style="fill:var(--soft);stroke:none"/>' + FL("70,34 300,34", C2, 3) + FL("110,34 110,120", "var(--text)", 2, DASH) + FL("300,34 40,151.7", C1, 2) +
    FL("20,120 320,120", BR, 1.5, DASH) + FT(330, 138, "a kamera tengelye", MUT, "end") +
    '<polygon points="110,120 40,120 40,151.7" style="fill:var(--soft);stroke:' + C3 + ';stroke-width:2"/>' + FL("40,104 40,174", C3, 5) + FC(110, 120, 6, "var(--text)") + FT(118, 156, "lencse", "", "start") + FL("112,128 122,144", BR, 1.5) +
    FT(204, 28, "D", BOLD + "font-size:15px;") + FT(100, 82, "b", BOLD + "font-size:15px;", "end") + FT(76, 112, "f", BOLD + "font-size:15px;") + FT(32, 142, "p", BOLD + "font-size:15px;", "end") + FT(8, 192, "képérzékelő", "font-weight:700;fill:" + C3, "start") +
    FT(170, 216, "b / D = p / f, ebből D = f · b / p", BOLD),
    "Jelleghelyes rajz. A két beszínezett háromszög hasonló, az oldalaik aránya egyezik.");

  var FIG_LOOP = fig(176, "Felül feszültségjel: a hosszú vezeték végén kisebb feszültség érkezik. Alul áramjel: ugyanaz a 12 milliamper érkezik",
    [[20, "feszültségként", "3,0 V", "2,8 V", C2, "a vezetéken esik belőle"], [106, "áramként (4–20 mA)", "12 mA", "12 mA", C1, "ugyanaz az áram folyik végig"]].map(function (q) {
      var y = q[0];
      return FT(8, y - 4, q[1], "font-weight:700;fill:" + q[4], "start") + FR(8, y + 6, 66, 36, q[4]) + FT(41, y + 29, q[2], BOLD) + FL("74," + (y + 24) + " 124," + (y + 24), q[4], 3) + FR(124, y + 15, 86, 18, BR, "var(--surface)", 2) + FT(167, y + 29, "vezeték", "") + FA(210, y + 24, 264, y + 24, q[4]) + FR(266, y + 6, 66, 36, q[4]) + FT(299, y + 29, q[3], BOLD) + FT(170, y + 60, q[5], MUT);
    }).join(""),
    "Példaértékek. A vezeték ellenállása a feszültséget rontja, az áramot nem.");

  // ---------------------------------------------------------------- widget: ultrasonic sensor (full = with air temperature)
  function usState(D, v) { // D in cm
    var te = echoMs(D, v), sc = D <= 30 ? { cm: 30, ms: 2.2, t: [0, 1, 2] } : D <= 150 ? { cm: 150, ms: 10, t: [0, 5, 10] } : { cm: 500, ms: 32, t: [0, 10, 20, 30] };
    var st = te < DEAD ? "near" : te > WIN ? "far" : "ok";
    return { te: te, sc: sc, st: st, end: st === "near" ? sc.ms : te + DEAD, calc: te * V20 / 20 };
  }
  function ultraWidget(full) {
    return function (el, ctx) {
      var r = root(el), D = full ? 200 : 100, T = full ? 0 : 20, v, S, q = ctx.reducedMotion ? 1 : 0, raf = 0, last = 0, X0 = 20, XW = 304;
      var svg = sv("svg", { viewBox: "0 0 340 330", role: "img", "aria-label": "Ultrahangos érzékelő és tárgy, alatta négy idődiagram: trigger, adott csomag, vett csomag, visszhangimpulzus" });
      r.appendChild(h("p", { class: "t03-lab", text: "Válassz távolságot, majd indítsd el a mérést!" }));
      var PRE = [[2, "Túl közel: 2 cm"], [20, "20 cm"], [100, "1 m"], [200, "2 m"], [480, "Túl messze: 4,8 m"]];
      var pbs = PRE.map(function (p) { return btn(p[1], function () { touch(ctx); stop(); D = p[0]; sD.set(D); draw(); }); });
      r.appendChild(row(pbs));
      r.appendChild(svg);
      var sD = slider(ctx, "A tárgy távolsága", 2, 500, 1, D, function (x) { return x + " cm"; }, function (x) { stop(); D = x; draw(); });
      r.appendChild(sD.el);
      if (full) r.appendChild(slider(ctx, "A levegő hőmérséklete", -10, 40, 1, T, function (x) { return num(x, 0) + " °C"; }, function (x) { stop(); T = x; draw(); }).el);
      var sT = slider(ctx, "Eltelt idő", 0, 1000, 1, q * 1000, function (x) { return num(x / 1000 * usState(D, speed()).end, 2) + " ms"; }, function (x) { stop(); q = x / 1000; draw(); });
      r.appendChild(sT.el);
      var bP = btn("", function () {
        touch(ctx);
        if (raf) stop();
        else if (ctx.reducedMotion) q = q >= 1 ? 0 : Math.min(1, Math.floor(q * 4 + 1.001) / 4);
        else { if (q >= 1) q = 0; raf = requestAnimationFrame(frame); }
        draw();
      });
      r.appendChild(row([bP, btn("↺ Az elejére", function () { touch(ctx); stop(); q = 0; draw(); })]));
      var out = h("div", { class: "t03-box", "aria-live": "off" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t03-note", text: "Modell egyetlen, közös adó-vevővel; külön vevővel közelebbről is lehet mérni. Példaértékek: 0,2 ms holtidő (ennyi ideig nem észlel visszhangot; itt csak a csomag hossza, a lecsengés nélkül) és 25 ms időablak (ennyi ideig vár a visszhangra). A lejátszás erősen lassított. A trigger szélessége jelképes, a 0,2 ms-os csomag a nagyobb időléptékeknél szélesítve látszik." +
        (full ? " A hangsebesség itt 331,4 + 0,6 · T, ami 20 °C-on 343,4 m/s. A kerekített 343 m/s emiatt ott is kb. 0,1 % eltérést ad." : "") }));
      var g = sv("g"); svg.appendChild(g);
      function speed() { return full ? soundV(T) : V20; }
      function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
      function frame(ts) {
        if (last) q = Math.min(1, q + (ts - last) / 4000);
        last = ts;
        if (q >= 1) stop(); else raf = requestAnimationFrame(frame);
        draw();
      }
      function P(d, c, w, extra) { g.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (w || 2.5) + ";" + (extra || "") })); }
      function R(x, y, w, hh, f, extra) { g.appendChild(sv("rect", { x: x, y: y, width: Math.max(0, w), height: hh, style: "fill:" + f + ";" + (extra || "") })); }
      function draw() {
        v = speed(); S = usState(D, v);
        var t = q * S.end, sc = S.sc, near = sc.cm === 30, far = sc.cm === 500;
        sT.set(Math.round(q * 1000));
        PRE.forEach(function (p, i) { press(pbs[i], p[0] === D); });
        bP.textContent = ctx.reducedMotion ? (q >= 1 ? "Vissza az elejére" : "Lépés: +negyed mérés") : raf ? "⏸ Szünet" : q >= 1 ? "▶ Új mérés" : q > 0 ? "▶ Folytatás" : "▶ Mérés indítása";
        clear(g);
        // --- scene
        var sx = function (cm) { return 46 + cm / sc.cm * 268; }, xo = sx(D), dz = DEAD * v / 20, wz = WIN * v / 20;
        if (near) R(46, 28, sx(dz) - 46, 60, "var(--warn)", "opacity:.35");
        if (far) R(sx(wz), 28, 332 - sx(wz), 60, "var(--bad)", "opacity:.25");
        R(6, 36, 34, 44, "var(--surface)", "stroke:var(--text);stroke-width:2");
        g.appendChild(sv("circle", { cx: 33, cy: 58, r: 9, style: "fill:var(--soft);stroke:var(--sig1);stroke-width:2.5" }));
        R(xo, 30, 12, 56, "var(--muted)");
        var gap = Math.max(DEAD / 4, 6 / 268 * sc.cm / 100 / v * 1000), i, back = false;
        for (i = 0; i < 4; i++) {
          var p = (t - i * gap) * v / 10; // cm travelled
          if (t <= 0 || p < 0 || p > 2 * D) continue;
          var b = p > D, x = sx(b ? 2 * D - p : p), s = b ? -1 : 1;
          if (b) back = true;
          P("M" + x + " 42 Q" + (x + s * 7) + " 58 " + x + " 74", b ? "var(--sig2)" : "var(--sig1)", 3);
        }
        var msg = q === 0 ? "indulásra kész" : S.st === "near" ? (t < S.te ? "adás közben…" : "a visszhang az adás alatt jött: elveszett") :
          t < S.te / 2 ? "a hangcsomag odafelé tart" : S.st === "far" && t > WIN ? "lejárt az időablak, nincs eredmény" : q >= 1 ? "a visszhang megérkezett" : back ? "a visszhang visszafelé tart" : "a hang eléri a tárgyat";
        g.appendChild(txt(6, 16, msg, q > 0 && (S.st === "near" && t >= S.te || S.st === "far" && t > WIN) ? "t03-bad" : back || q >= 1 ? "t03-c2" : "t03-c1", "start"));
        if (near) { g.appendChild(txt(44, 104, "sáv: a holtidő zónája", "t03-sm", "start")); g.appendChild(txt(334, 104, "D = " + D + " cm", "t03-b", "end")); }
        else { g.appendChild(txt(46, 104, "D = " + D + " cm", "t03-b", "start")); if (far) g.appendChild(txt(334, 104, "sáv: időablakon túli zóna", "t03-sm", "end")); }
        // --- timing diagram
        var tx = function (ms) { return X0 + ms / sc.ms * XW; }, now = tx(t), bw = Math.max(5, tx(DEAD) - X0);
        function level(y, a, b) { // high between a and b, drawn up to the current time
          var d = "M" + (X0 - 12) + " " + y;
          if (a !== null && now > a) { d += " H" + a + " V" + (y - 20) + " H" + Math.min(now, b); if (now >= b) d += " V" + y + " H" + now; }
          else d += " H" + Math.max(X0 - 12, now);
          return d;
        }
        function packet(x, y, w, c) { // 8 periods if there is room
          var ww = Math.min(w, now - x);
          if (ww <= 0) return;
          if (w < 24) { R(x, y - 20, ww, 20, c); return; }
          var d = "M" + x + " " + y;
          for (var k = 0; k < 8; k++) { var a = x + k * w / 8; if (a > now) break; d += " V" + (y - 20) + " H" + Math.min(now, a + w / 16) + " V" + y + " H" + Math.min(Math.max(now, a + w / 16), a + w / 8); }
          P(d, c, 2);
        }
        var Y = [148, 192, 236, 280], xe = tx(S.te);
        if (q > 0) P("M4 " + Y[0] + " H8 V" + (Y[0] - 20) + " H14 V" + Y[0] + " H" + Math.max(20, now), "var(--text)");
        else P("M4 " + Y[0] + " H14", "var(--text)");
        P("M8 " + Y[1] + " H" + Math.max(8, now), "var(--sig1)", 2); packet(X0, Y[1], bw, "var(--sig1)");
        R(X0, Y[2] - 22, bw, 24, "var(--warn)", "opacity:.45");
        P("M8 " + Y[2] + " H" + Math.max(8, now), "var(--sig2)", 2); packet(xe, Y[2], bw, S.st === "ok" ? "var(--sig2)" : "var(--bad)");
        var fall = S.st === "ok" ? xe + bw : S.st === "far" ? tx(WIN) + bw : 1e9;
        P(level(Y[3], X0 + bw, fall), "var(--sig3)", 3);
        if (far) P([Y[2], Y[3]].map(function (y) { return "M" + (tx(WIN) + bw) + " " + (y - 22) + " V" + (y + 5); }).join(" "), "var(--bad)", 2, DASH);
        g.appendChild(txt(4, Y[0] - 26, "1. trigger (indító impulzus)", "", "start"));
        g.appendChild(txt(4, Y[1] - 26, "2. adó: 40 kHz-es csomag", "t03-c1", "start"));
        g.appendChild(txt(4, Y[2] - 26, "3. vevő: visszavert csomag", "t03-c2", "start"));
        g.appendChild(txt(336, Y[2] - 26, far ? "időablak: 25 ms" : "halvány sáv: holtidő", "t03-sm", "end"));
        g.appendChild(txt(4, Y[3] - 26, "4. kimenet: visszhangimpulzus", "t03-c3", "start"));
        if (S.st === "ok" && q >= 1) g.appendChild(txt(336, Y[3] - 26, "t = " + num(S.te, 2) + " ms", "t03-b", "end"));
        P("M" + X0 + " 296 H330", "var(--muted)", 2);
        sc.t.forEach(function (m, k) { P("M" + tx(m) + " 292 V300", "var(--muted)", 2); g.appendChild(txt(Math.min(336, tx(m) + (k === sc.t.length - 1 && tx(m) > 310 ? 12 : 0)), 316, m + (k === sc.t.length - 1 ? " ms" : ""), "t03-sm", k === sc.t.length - 1 && tx(m) > 310 ? "end" : "middle")); });
        P(Y.map(function (y) { return "M" + now + " " + (y - 21) + " V" + (y + 4); }).join(" "), "var(--text)", 1.5, "stroke-dasharray:3 3");
        // --- result
        clear(out);
        out.appendChild(h("p", {}, ["Eltelt idő: ", h("strong", { text: num(t, 2) + " ms" }), ". A rajz jobb széle: " + (sc.cm >= 150 ? num(sc.cm / 100, 1) + " m" : sc.cm + " cm") + "."]));
        if (q < 1) out.appendChild(h("p", { text: "Az eredmény a mérés végén jelenik meg." }));
        else if (S.st === "near") out.appendChild(h("p", { class: "t03-no", text: "Nincs eredmény. A visszhang már " + num(S.te, 3) + " ms múlva visszaért, de az érzékelő 0,2 ms-ig még adott. Ebben a közös adó-vevős modellben " + (full ? "ezen a hőmérsékleten " : "") + "a határ kb. " + num(dz, 1) + " cm; külön vevővel kb. 2 cm is mérhető." }));
        else if (S.st === "far") out.appendChild(h("p", { class: "t03-no", text: "Nincs eredmény. A visszhang csak " + num(S.te, 2) + " ms múlva érne vissza, de az időablak 25 ms-nál lezárult. Ez " + (full ? "ezen a hőmérsékleten" : "itt") + " kb. " + num(wz / 100, 1) + " m-es határ." }));
        else {
          out.appendChild(h("p", { class: "t03-ok", text: "D = v · t / 2 = 343 m/s · " + num(S.te, S.te < 1 ? 3 : 2) + " ms / 2 = " + num(S.calc, 1) + " cm" }));
          if (full) {
            var e = (S.calc / D - 1) * 100;
            out.appendChild(h("p", {}, ["A hang valódi sebessége: " + num(v, 1) + " m/s. A valódi távolság " + D + " cm, az eltérés ", h("strong", { text: (e > 0 ? "+" : "") + num(e, 1) + " %" }), "."]));
          }
        }
      }
      draw();
      return stop;
    };
  }

  // ---------------------------------------------------------------- widget: laser triangulation
  function fmtMm(x) { return num(x, x < 9.95 ? 1 : 0).replace(",0", "") + " mm"; }
  function laserWidget(el, ctx) {
    var r = root(el), D = 1, B = 100, s1, s2, s3;
    r.appendChild(h("p", { class: "t03-lab", text: "Told távolabb a tárgyat, és figyeld a foltot az érzékelőn!" }));
    var bd = [1, 2, 5].map(function (x) { return btn(x + " m", function () { touch(ctx); D = x; sD.set(D); draw(); }); });
    r.appendChild(row(bd));
    var sD = slider(ctx, "A tárgy távolsága", 0.5, 5, 0.1, D, function (x) { return num(x, 1) + " m"; }, function (x) { D = x; draw(); });
    r.appendChild(sD.el);
    var bb = [100, 200].map(function (x) { return btn("b = " + x / 10 + " cm", function () { touch(ctx); B = x; draw(); }); });
    r.appendChild(h("p", { class: "t03-lab", text: "Bázistávolság:" }));
    r.appendChild(row(bb));
    function panel(title, vb, lab) { r.appendChild(h("p", { class: "t03-lab", text: title })); var s = sv("svg", { viewBox: vb, role: "img", "aria-label": lab }); r.appendChild(s); return s; }
    s1 = panel("A sugarak útja", "0 0 340 186", "Lézersugár, tárgy, lencse és képérzékelő; a sugár a folttól a lencsén át az érzékelőre jut");
    s2 = panel("A folt az érzékelőn (nagyítva)", "0 0 340 104", "Az érzékelő nagyított képe a folt helyével, a vonalkák félméterenként jelölik a távolságot");
    s3 = panel("Egy képpontnyi hiba ennyit jelent a távolságban", "0 0 340 176", "Hiba a távolság függvényében: a görbe egyre meredekebben emelkedik");
    var out = h("div", { class: "t03-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t03-note", text: "Példaértékek: f = 10 mm, egy képpont 5 µm, az érzékelő hasznos szélessége 2 mm. Egyszerűsített elrendezés: a kamera tengelye párhuzamos a lézerrel. A felső rajz jelleghelyes, nem méretarányos." }));
    function L(s, d, c, w, e) { s.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (w || 2) + ";" + (e || "") })); }
    function dot(s, x, y, c) { s.appendChild(sv("circle", { cx: x, cy: y, r: 5.5, style: "fill:" + c + ";stroke:var(--surface);stroke-width:1.5" })); }
    function draw() {
      var p = spotMm(D, B), out2 = p > SENS + 1e-9, e = errMm(D, B), p2 = spotMm(D + 0.5, B), x, k;
      [1, 2, 5].forEach(function (x, i) { press(bd[i], x === D); });
      [100, 200].forEach(function (x, i) { press(bb[i], x === B); });
      // rays: exact similar triangles in drawing units
      clear(s1);
      var ly = 24, bh = B * 0.42, cy = ly + bh, lx = 84, sx = 64, xt = lx + D * 46, py = (lx - sx) * bh / (xt - lx);
      L(s1, "M52 " + ly + " H" + xt, "var(--sig2)", 3);
      s1.appendChild(sv("rect", { x: 6, y: ly - 13, width: 46, height: 26, rx: 4, style: "fill:var(--surface);stroke:var(--sig2);stroke-width:2" })); s1.appendChild(txt(29, ly + 5, "lézer", ""));
      s1.appendChild(sv("rect", { x: xt, y: 6, width: 8, height: 36, style: "fill:var(--muted)" }));
      L(s1, "M" + (sx - 12) + " " + cy + " H330", "var(--muted)", 1.5, DASH);
      L(s1, "M" + lx + " " + (ly + 3) + " V" + (cy - 8), "var(--text)", 1.5, DASH);
      s1.appendChild(txt(lx - 8, (ly + cy) / 2 + 9, "b", "t03-b", "end"));
      var ye = Math.min(cy + py, cy + 43), xe = lx - (ye - cy) * (xt - lx) / bh; // an out-of-range ray is cut at the edge
      L(s1, "M" + xt + " " + ly + " L" + xe.toFixed(1) + " " + ye.toFixed(1), out2 ? "var(--bad)" : "var(--sig1)", 2);
      L(s1, "M" + sx + " " + (cy - 8) + " V" + (cy + 38), "var(--sig3)", 5);
      s1.appendChild(sv("ellipse", { cx: lx, cy: cy, rx: 4, ry: 11, style: "fill:var(--soft);stroke:var(--text);stroke-width:2" }));
      s1.appendChild(txt(lx + 10, cy + 22, "lencse", "", "start"));
      s1.appendChild(txt(332, cy - 6, "a kamera tengelye", "t03-sm", "end"));
      if (!out2) dot(s1, sx, cy + py, "var(--sig1)");
      s1.appendChild(txt(6, cy + 58, "képérzékelő", "t03-c3", "start"));
      s1.appendChild(txt(334, cy + 40, "D = " + num(D, 1) + " m", "t03-b", "end"));
      // sensor strip
      clear(s2);
      var X = function (mm) { return 20 + mm * 150; };
      s2.appendChild(sv("rect", { x: 20, y: 34, width: 300, height: 26, style: "fill:var(--soft);stroke:var(--sig3);stroke-width:2" }));
      for (k = 1; k <= 10; k++) { x = spotMm(k / 2, B); if (x <= SENS + 1e-9) L(s2, "M" + X(x) + " 28 V60", "var(--muted)", 1.5); }
      [0.5, 1, 2, 5].forEach(function (m) { var q = spotMm(m, B); if (q <= SENS + 1e-9) s2.appendChild(txt(Math.min(X(q), 318), 22, num(m, m < 1 ? 1 : 0) + " m", "t03-sm")); });
      if (out2) s2.appendChild(txt(320, 82, "a folt az érzékelőn kívülre esne", "t03-bad", "end"));
      else {
        L(s2, "M" + X(p) + " 66 H" + X(p2), "var(--sig1)", 4);
        dot(s2, X(p), 47, "var(--sig1)");
        s2.appendChild(txt(X(p) < 170 ? 20 : 320, 82, "p = " + num(p, 3) + " mm", "t03-b", X(p) < 170 ? "start" : "end"));
      }
      s2.appendChild(txt(20, 100, "a kép közepe (p = 0)", "t03-sm", "start"));
      // error curve
      clear(s3);
      var gx = function (d) { return 44 + d * 56; }, gy = function (v) { return 142 - v * 0.92; };
      L(s3, "M44 14 V142 H332", "var(--muted)", 2);
      [0, 50, 100].forEach(function (v) { if (v) L(s3, "M44 " + gy(v) + " H326", "var(--border)", 1); s3.appendChild(txt(38, gy(v) + 4, String(v), "t03-sm", "end")); });
      s3.appendChild(txt(6, 12, "mm", "t03-sm", "start"));
      [1, 2, 3, 4, 5].forEach(function (m) { s3.appendChild(txt(gx(m), 158, m + (m === 5 ? " m" : ""), "t03-sm")); });
      s3.appendChild(txt(188, 173, "a tárgy távolsága", "t03-sm"));
      function curve(b) { var d = "", m; for (m = b === 100 ? 0.5 : 1; m <= 5.001; m += 0.1) d += (d ? " L" : "M") + gx(m).toFixed(1) + " " + gy(errMm(m, b)).toFixed(1); return d; }
      if (B === 200) L(s3, curve(100), "var(--muted)", 2, DASH);
      L(s3, curve(B), "var(--bad)", 3);
      if (!out2) { dot(s3, gx(D), gy(e), "var(--bad)"); s3.appendChild(txt(D < 1.6 ? gx(D) - 6 : gx(D) - 10, gy(e) - 10, fmtMm(e), "t03-bad", D < 1.6 ? "start" : "end")); }
      clear(out);
      if (out2) out.appendChild(h("p", { class: "t03-no", text: "Ennél a bázistávolságnál 1 m-nél közelebb nem lehet mérni: a folt nem fér rá az érzékelőre. A nagyobb bázis pontosabb, de szűkíti a mérhető tartományt." }));
      else addKids(out, [
        h("p", {}, ["A folt helye: p = f · b / D = ", h("strong", { text: num(p, 3) + " mm" }), ", ez " + num(p / PIX, 1).replace(",0", "") + " képpont."]),
        h("p", {}, ["Ha a tárgy 0,5 m-rel távolabb kerül, a folt ", h("strong", { text: num((p - p2) / PIX, 1).replace(",0", "") + " képponttal" }), " mozdul el."]),
        h("p", {}, ["1 képpont leolvasási hiba: ", h("strong", { text: "kb. " + fmtMm(e) }), " távolsághiba, a távolság " + num(e / D / 10, 1) + " %-a."])
      ]);
    }
    draw();
  }

  // ---------------------------------------------------------------- widget: one value, three signals, noise
  function noise(i, seed) { var x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (x - Math.floor(x)) * 1.998 - 0.999; } // repeatable, |n| < 1
  function signals(val, amp, bits, seed) { // val: 0..50 °C, amp: noise peak in V, 5 V signals, 2.5 V threshold
    var N = 74, full = Math.pow(2, bits), code = Math.min(full - 1, Math.round(val / 50 * full)), bin = code.toString(2);
    while (bin.length < bits) bin = "0" + bin;
    function nz(ch, u) { var a = u * N, i = Math.min(N - 1, Math.floor(a)), k = a - i; return amp * ((1 - k) * noise(i + ch * 100, seed) + k * noise(i + 1 + ch * 100, seed)); } // u: 0..1 along the line
    var lv = [
      function () { return val / 10; },
      function (u) { return bin.charAt(Math.min(bits - 1, Math.floor(u * bits))) === "1" ? 5 : 0; },
      function (u) { var c = (u * 2) % 1; return c < val / 50 - 1e-9 ? 5 : 0; }
    ];
    function rec(ch, u) { return lv[ch](u) + nz(ch, u); }
    // analog: one sample at the first noise node from the middle on that is at least half of the peak
    var i0 = 30; while (Math.abs(noise(i0, seed)) < 0.5 && i0 < 60) i0++;
    var ua = i0 / N, rb = "", k, hi = 0;
    for (k = 0; k < bits; k++) rb += rec(1, (k + 0.5) / bits) >= 2.5 ? "1" : "0";
    for (k = 0; k < 1000; k++) if (rec(2, (k + 0.5) / 1000) >= 2.5) hi++;
    return { bin: bin, ua: ua, rb: rb, rec: rec, lv: lv, a: rec(0, ua) * 10, d: parseInt(rb, 2) * 50 / full, sent: code * 50 / full, q: hi / 1000 * 50, step: 50 / full };
  }
  function signalWidget(el, ctx) {
    var r = root(el), val = 22, amp = 1, bits = 4, SEEDS = [5, 8, 29, 14, 31, 2], si = 0;
    r.appendChild(h("p", { class: "t03-lab", text: "Egy hőmérséklet háromféle jelként. Növeld a zajt!" }));
    r.appendChild(slider(ctx, "Mért érték", 5, 45, 1, val, function (x) { return x + " °C"; }, function (x) { val = x; draw(); }).el);
    r.appendChild(slider(ctx, "A zaj csúcsértéke", 0, 4, 0.1, amp, function (x) { return num(x, 1) + " V"; }, function (x) { amp = x; draw(); }).el);
    var bb = [4, 8].map(function (n) { return btn(n + " bites kód", function () { touch(ctx); bits = n; draw(); }); });
    r.appendChild(row(bb.concat([btn("Másik zajminta", function () { touch(ctx); si = (si + 1) % SEEDS.length; draw(); })])));
    var svg = sv("svg", { viewBox: "0 0 340 366", role: "img", "aria-label": "Három zajos jel egymás alatt: analóg feszültség, bitek, impulzusszélesség-modulált jel" });
    r.appendChild(svg);
    var out = h("div", { class: "t03-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t03-note", text: "Modell: a 0–50 °C-os tartomány 0–5 V-nak felel meg, a zaj előre kiszámított, ismételhető minta. A szintváltás pillanatszerű, az analóg jelet leolvasó A/D átalakítót hibátlannak vettük. A vevő küszöbe 2,5 V, ez itt a zajtartalék is. A modell elhanyagolja, hogy a zaj az élek idejét kissé eltolhatja, ezért a kvázi digitális érték itt a zajtartalékig pontos." }));
    var X = function (u) { return 36 + u * 296; };
    function draw() {
      var s = signals(val, amp, bits, SEEDS[si]), k, ch;
      [4, 8].forEach(function (n, i) { press(bb[i], n === bits); });
      clear(svg);
      function L(d, c, w, e) { svg.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + w + ";stroke-linejoin:round;" + (e || "") })); }
      var names = ["1. analóg: " + num(val / 10, 1) + " V", "2. digitális: kód " + s.bin, "3. kvázi digitális: PWM, kitöltés " + num(val * 2, 0) + " %"];
      for (ch = 0; ch < 3; ch++) {
        var y0 = 86 + ch * 122, Y = function (v) { return y0 - v * 7; };
        svg.appendChild(txt(4, y0 - 70, names[ch], "t03-c" + (ch + 1), "start"));
        [0, 5].forEach(function (v) { L("M36 " + Y(v) + " H332", "var(--border)", 1.5); svg.appendChild(txt(32, Y(v) + 4, v + " V", "t03-sm", "end")); });
        var d = "", d0 = "";
        for (k = 0; k <= 592; k++) { var u = Math.min(k / 592, 0.99999); d += (k ? " L" : "M") + X(u).toFixed(1) + " " + Y(s.rec(ch, u)).toFixed(1); d0 += (k ? " L" : "M") + X(u).toFixed(1) + " " + Y(s.lv[ch](u)).toFixed(1); }
        L(d, "var(--sig" + (ch + 1) + ")", amp > 0 ? 1.5 : 3);
        if (amp > 0) L(d0, "var(--text)", 1.2, "opacity:.55");
        if (ch) L("M36 " + Y(2.5) + " H332", "var(--bad)", 1.5, "stroke-dasharray:5 4");
        if (!ch) { L("M" + X(s.ua) + " " + Y(9) + " V" + Y(-3), "var(--text)", 1.5, "stroke-dasharray:3 3"); mark(X(s.ua), Y(s.rec(0, s.ua)), true); }
        if (ch === 1) for (k = 0; k < bits; k++) { var ub = (k + 0.5) / bits; mark(X(ub), Y(s.rec(1, ub)), s.rb.charAt(k) === s.bin.charAt(k)); }
      }
      function mark(x, y, ok) { svg.appendChild(sv("circle", { cx: x, cy: y, r: 4.5, style: "fill:" + (ok ? "var(--good)" : "var(--bad)") + ";stroke:var(--surface);stroke-width:1.5" })); }
      function line(n, t, x, ok) { return h("p", {}, [h("strong", { text: n + ": " }), t + " ", h("span", { class: ok ? "t03-ok" : "t03-no", text: x })]); }
      function dev(x) { var e = x - val; return Math.abs(e) < 0.05 ? "eltérés 0" : "eltérés " + (e > 0 ? "+" : "") + num(e, 1) + " °C"; }
      clear(out);
      out.appendChild(h("p", { class: "t03-lab", text: "Visszaolvasott érték (küldött: " + val + " °C)" }));
      out.appendChild(line("Analóg", num(s.a, 1) + " °C,", dev(s.a), Math.abs(s.a - val) < 0.05));
      out.appendChild(line("Digitális", s.rb + " → " + num(s.d, 1) + " °C,", dev(s.d) + (s.rb === s.bin ? " (csak kvantálás, a kód hibátlan)" : " (hibás bit)"), s.rb === s.bin));
      out.appendChild(line("Kvázi digitális", num(s.q, 1) + " °C,", dev(s.q), Math.abs(s.q - val) < 0.05));
      var flips = s.rb !== s.bin, bad = Math.abs(s.q - val) >= 0.05;
      out.appendChild(h("p", { text: amp === 0 ? "Zaj nélkül csak a kvantálás kerekítése látszik." : amp <= 2.5 ? "A zaj a 2,5 V-os zajtartalékon belül van: az analóg értéket elrontja, a két kétszintű jelet nem." :
        flips || bad ? "A zaj átlépte a zajtartalékot: a vevő helyenként rossz szintet olvas." : "A zaj meghaladja a zajtartalékot. Ennél a mintánál épp nem lett belőle hiba, de lehetne: próbálj másik zajmintát!" }));
      out.appendChild(h("p", { class: "t03-note", text: "Zöld pont: a leolvasás helye. Piros pont: hibásan olvasott bit. Piros szaggatott: a küszöb. Egy kvantálási lépcső most " + num(s.step, 2) + " °C." }));
    }
    draw();
  }

  // ---------------------------------------------------------------- widget: sorter
  var TYPES = ["analóg", "digitális", "kvázi digitális"];
  var ITEMS = [
    ["Termoelem feszültsége: melegben nagyobb, hidegben kisebb", 0, "Az értéket a feszültség nagysága hordozza, folytonosan."],
    ["Radarmodul soros kimenete: a mért adat bitek sorozataként jön", 1, "Az értéket bitek kódja hordozza."],
    ["Frekvenciakimenetű fényérzékelő: több fényre sűrűbb impulzusokat ad", 2, "Két szintje van, de az értéket a frekvencia hordozza, amely folytonosan változhat."],
    ["Ultrahangos modul visszhangimpulzusa: messzebbi tárgynál hosszabb", 2, "Két szintje van, az értéket az impulzus szélessége hordozza."],
    ["Áramhurok: 4 és 20 mA közötti áram jelzi a mért értéket", 0, "Az értéket az áram nagysága hordozza, folytonosan. Az áram is lehet analóg jel."],
    ["A/D átalakító 8 bites kimenete", 1, "Az értéket a nyolc bit kódja hordozza, 256 lehetséges érték van."],
    ["PWM-jel: állandó periódusidő, változó impulzusszélesség", 2, "Két szintje van, az értéket a kitöltési tényező hordozza."],
    ["Lámpa kapcsolójele: 1 = be, 0 = ki", 1, "Egyetlen bit: a szint maga a kód, és csak két értéke lehet."],
    ["Forgásjeladó (enkóder) impulzusai, a sebességet a frekvenciájukból mérjük", 2, "Két szintje van, a sebességet az impulzusok frekvenciája hordozza."]
  ];
  function sortWidget(el, ctx) {
    var r = root(el), i = 0, good = 0, pick = null;
    var head = h("p", { class: "t03-lab" }), card = h("div", { class: "t03-box", style: "font-weight:600;min-height:64px" }), fb = h("div", { class: "t03-box", "aria-live": "polite", style: "min-height:96px" });
    var bs = TYPES.map(function (t, k) { return btn(t, function () { if (pick !== null || i >= ITEMS.length) return; touch(ctx); pick = k; if (k === ITEMS[i][1]) good++; draw(); }); });
    var nx = btn("", function () { touch(ctx); if (i >= ITEMS.length) { i = 0; good = 0; } else i++; pick = null; draw(); });
    addKids(r, [head, card, h("div", { class: "t03-cols" }, bs), fb, row([nx])]);
    function draw() {
      var end = i >= ITEMS.length;
      head.textContent = end ? "Kész" : (i + 1) + ". példa a " + ITEMS.length + "-ből. Mi hordozza az értéket?";
      card.textContent = end ? "Eredmény: " + good + " / " + ITEMS.length + " jó válasz." : ITEMS[i][0];
      bs.forEach(function (b, k) { b.disabled = end || pick !== null; press(b, !end && pick === k); });
      nx.textContent = end ? "↺ Újra" : i === ITEMS.length - 1 ? "Eredmény →" : "Következő →";
      nx.disabled = !end && pick === null;
      clear(fb);
      if (end) fb.appendChild(h("p", { text: "Segítő kérdés minden jelhez: a nagyság, a bitek kódja vagy az időzítés viszi az értéket?" }));
      else if (pick === null) fb.appendChild(h("p", { text: "Válassz jeltípust! Utána itt jelenik meg az indoklás." }));
      else addKids(fb, [h("p", { class: pick === ITEMS[i][1] ? "t03-ok" : "t03-no", text: pick === ITEMS[i][1] ? "✓ Jó: " + TYPES[pick] + "." : "✗ Nem: ez " + TYPES[ITEMS[i][1]] + "." }), h("p", { text: ITEMS[i][2] })]);
    }
    draw();
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";

    // ---- 1. ultrasonic timing diagram. Signals carry a faint base line across the whole sheet.
    var BASE = L("-400,14 400,14", "var(--border)", 1.5);
    function sig(id, name, w, inner) { var k = id.slice(0, 2) === "hi" ? "+b" : "-b"; return { id: id, name: name, mag: [[-w / 2, 0, k, "x"], [w / 2, 0, k, "x"]], vw: 190, g: "part", w: w, h: 40, rots: [0], draw: function () { return BASE + inner; } }; }
    function pulse(w) { var e = w / 2; return L(-e + ",14 " + -e + ",-14 " + e + ",-14 " + e + ",14", TX, 2.5); }
    function waves(w, a) { var p = [], e = w / 2; for (var x = 0; x <= w; x++) p.push((x - e) + "," + (-a * Math.sin(x * Math.PI / 5)).toFixed(1)); return L(p.join(" "), TX, 2); }
    var echo = {
      id: "ultrahang", title: "Ultrahangos távolságmérés",
      notes: [["Hogyan számolod a távolságot?", "f0 f1 f2"], ["Mit jelent a v?", "v0 v1 v2"]], w: 340, h: 380,
      task: "Rajzold fel az ultrahangos távolságmérés idődiagramját egymás alatti sorokban! Nevezd meg a jeleket! Jelöld az idő irányát és a mért időt!",
      parts: [sig("trig", "rövid impulzus", 20, pulse(20)), sig("burst", "erős rezgéscsomag", 60, waves(60, 14)), sig("back", "gyenge rezgéscsomag", 60, waves(60, 6)),
        sig("hi60", "magas szakasz, rövid", 60, pulse(60)), sig("hi120", "magas szakasz, közepes", 120, pulse(120)), sig("hi180", "magas szakasz, hosszú", 180, pulse(180)),
        sig("cont", "folyamatos rezgés", 240, waves(240, 14)), sig("saw", "fűrészjel", 120, L("-60,14 -20,-14 -20,14 20,-14 20,14 60,-14 60,14", TX, 2)),
        D.arrow("time", "idő", 90, TX), D.arrow("dist", "távolság", 90, "var(--sig2)"),
        D.label("n1", "trigger"), D.label("n2", "kibocsátott hang"), D.label("n3", "visszhang"), D.label("n4", "kimenet"), D.label("n5", "órajel"), D.label("n6", "PWM-jel"),
        D.label("t", "t: futásidő"), D.label("t1", "t: holtidő"), D.label("t2", "t: periódusidő"),
        D.label("f0", "D = t · v / 2"), D.label("f1", "D = t · v"), D.label("f2", "D = f · b / p"), D.label("v0", "v: hangsebesség"), D.label("v1", "v: fénysebesség"), D.label("v2", "v: a tárgy sebessége")],
      check: function (b) {
        b.foreign({ cont: "A mérés rövid csomaggal dolgozik: folyamatos hangnál nem látszana, mikor indult a visszhang.", saw: "Ilyen jel nincs ebben a mérésben.", n5: "Órajel nincs ebben a mérésben.", n6: "A PWM-jel periódusideje állandó, itt egyetlen impulzus hossza számít.", dist: "A vízszintes tengely az idő, nem a távolság." });
        var tr = b.need("trig", 1, "Hiányzik, ami a mérést elindítja.")[0], bu = b.need("burst", 1, "Hiányzik, amit az adó kibocsát.")[0], ba = b.need("back", 1, "Hiányzik, ami a tárgyról visszajön.")[0];
        var his = b.all("hi60").concat(b.all("hi120"), b.all("hi180")), hi = his[0];
        if (!hi) b.issue("missing", "Hiányzik az a jel, amelynek a hosszát a vezérlő megméri.");
        his.slice(1).forEach(function (p) { b.issue("extra", "Egyetlen mért impulzus van.", p); });
        b.choice("f0", { f1: "A hang oda és vissza is megteszi az utat, ezért felezni kell.", f2: "Ez a lézeres háromszögelés képlete." }, "Hiányzik a távolság képlete.");
        b.choice("v0", { v1: "Az ultrahang hang: kb. 343 m/s, nem fénysebesség.", v2: "A v a hang sebessége, nem a tárgyé." }, "Nincs megadva, mit jelent a v.");
        var ti = b.need("time", 1, "Nincs jelölve az idő iránya.")[0], t = b.choice("t", { t1: "A holtidő a mérés elején van, amikor az érzékelő még nem vesz. Nem ebből számolunk.", t2: "Itt nem ismétlődés idejét mérjük, hanem egyetlen impulzusét." }, "Nincs jelölve, melyik időt mérjük.");
        if (ti && ti.dir.x < 0.5) b.issue("dir", "Az idő balról jobbra telik.", ti);
        var rows = [["n1", tr], ["n2", bu], ["n3", ba], ["n4", hi]], have = rows.map(function (r) { return r[1]; }).filter(Boolean);
        have.forEach(function (p, i) { have.slice(i + 1).forEach(function (q) { if (Math.abs(p.y - q.y) < 30) b.issue("place", "Két jel ugyanabban a sorban van. Mindegyik kapjon külön sort.", p, q); }); });
        rows.forEach(function (r) {
          var n = b.need(r[0], 1, "Hiányzik egy jel neve.")[0];
          if (n && r[1] && have.length > 1 && have.slice().sort(function (p, q) { return Math.abs(p.y - n.y) - Math.abs(q.y - n.y); })[0] !== r[1]) b.issue("label", "Ez a név nem ahhoz a jelhez tartozik, amelyik mellett áll.", n);
        });
        if (t && hi && have.length > 1 && !b.at(t, hi, have)) b.issue("label", "A futásidő a kimenet magas szakaszának a hossza.", t);
        function from(p) { return p.x - p.w / 2; } function to(p) { return p.x + p.w / 2; }
        if (tr && bu && from(bu) < to(tr) - 14) b.issue("order", "Előbb jön az indítás, utána szól az adó.", bu);
        if (bu && ba && from(ba) < to(bu) + 2) b.issue("order", "A visszhang a kibocsátott csomag után érkezik.", ba);
        else {
          if (bu && hi && Math.abs(from(hi) - to(bu)) > 22) b.issue("place", "A kimenet a kibocsátott csomag végén vált magasra.", hi);
          if (ba && hi && Math.abs(to(hi) - from(ba)) > 22) b.issue("place", "A kimenet akkor vált alacsonyra, amikor a visszhang megérkezik. (A visszhangot is eltolhatod.)", ba);
        }
      },
      solution: {
        p: [{ id: "a", t: "trig", x: 40, y: 50, r: 0 }, { id: "b", t: "burst", x: 90, y: 110, r: 0 }, { id: "c", t: "back", x: 270, y: 170, r: 0 }, { id: "d", t: "hi120", x: 180, y: 230, r: 0 },
          { id: "n1", t: "n1", x: 110, y: 50, r: 0 }, { id: "n2", t: "n2", x: 220, y: 110, r: 0 }, { id: "n3", t: "n3", x: 80, y: 170, r: 0 }, { id: "n4", t: "n4", x: 60, y: 230, r: 0 },
          { id: "t", t: "t", x: 180, y: 260, r: 0 }, { id: "i", t: "time", x: 280, y: 280, r: 0 }, { id: "f", t: "f0", x: 100, y: 330, r: 0 }, { id: "v", t: "v0", x: 240, y: 330, r: 0 }],
        w: []
      },
      say: ["A trigger indít, az adó rövid, 40 kHz-es csomagot bocsát ki.", "A kimenet a csomag végén vált magasra, és a visszhang érkezésekor alacsonyra: a hossza a futásidő.", "A 2-vel osztás oka az oda-vissza út. 20 °C-on v kb. 343 m/s.", "Túl közel a holtidő, túl messze az időablak és a gyenge visszhang a határ."]
    };

    // ---- 2. laser triangulation; "wires" are light rays (straight lines)
    function optic(id, s, inner, extra) {
      return Object.assign({ id: id, name: s, cap: s, icon: ["-30 -42 60 62", inner], g: "part", w: 60, h: 80, rots: [0, 45, 90, 135, 180, 225, 270, 315], term: [{ id: "a", x: 0, y: -10, dx: 0, dy: 0 }],
        draw: function (r) { return inner + D.up(r, 0, 32, s, "font-weight:600"); } }, extra);
    }
    var laser = { id: "laser", name: "lézer", g: "part", w: 60, h: 40, rots: [0, 90, 180, 270], r0: 90, term: [{ id: "a", x: 30, y: 0, dx: 1, dy: 0 }], draw: function (r) { return '<path d="M-28 -14H18L30 -5V5L18 14H-28Z" style="' + SF + '"/>' + D.up(r, -4, 0, "lézer", BO); } };
    var tri = {
      id: "haromszogeles", title: "Lézeres háromszögelés",
      notes: [["Hogyan számolod a távolságot?", "f0 f1 f2 f3"], ["Hogyan változik a hiba a távolsággal?", "e0 e1 e2"]], w: 340, h: 380, wires: true, rays: true,
      task: "Rajzold fel a geometriai elven működő lézeres távolságmérést, és húzd be a fény útját! Jelöld a D, b, f és p mennyiségeket!",
      parts: [laser,
        optic("target", "tárgy", L("0,-36 0,16", "var(--muted)", 8)), optic("lens", "lencse", '<ellipse cx="0" cy="-10" rx="8" ry="26" style="' + SF + '"/>'), optic("sensor", "képérzékelő", L("0,-36 0,16", "var(--sig3)", 8), { w: 80 }),
        optic("mirror", "tükör", L("0,-36 0,16", TX, 3) + L("0,-30 6,-36") + L("0,-18 6,-24") + L("0,-6 6,-12") + L("0,6 6,0") + L("0,16 6,10")), optic("prism", "prizma", '<path d="M0 -36L24 12H-24Z" style="' + SF + '"/>'),
        optic("clock", "időmérő", '<circle cy="-10" r="20" style="' + SF + '"/>' + L("0,-22 0,-10 8,-6")), optic("sonar", "ultrahangadó", '<circle cy="-10" r="18" style="' + SF + '"/><circle cy="-10" r="10" style="' + SF + '"/>', { w: 84, cap: "hangadó" }),
        D.label("D", "D"), D.label("b", "b"), D.label("f", "f"), D.label("p", "p"), D.label("tt", "t"), D.label("la", "λ"),
        D.label("f0", "D = f · b / p"), D.label("f1", "D = f · p / b"), D.label("f2", "D = b · p / f"), D.label("f3", "D = c · t / 2"),
        D.label("e0", "hiba: D² szerint nő"), D.label("e1", "hiba: D-vel arányos"), D.label("e2", "hiba: D-től független")],
      check: function (b) {
        b.foreign({ mirror: "Nem kell tükör: a tárgyról szóródó fényt nézzük.", prism: "A prizma színekre bont, itt nincs rá szükség.", clock: "Itt nem időt, hanem irányt (szöget) mérünk.", sonar: "Ez a mérés fénnyel dolgozik, nem hanggal.", tt: "Futásidő nem szerepel a geometriai mérésben.", la: "A hullámhossz nem szerepel a távolság képletében." });
        var la = b.need("laser", 1, "Hiányzik a fényforrás.")[0], ta = b.need("target", 1, "Hiányzik, aminek a távolságát mérjük.")[0], le = b.need("lens", 1, "Hiányzik, ami a visszaverődő fényt összegyűjti.")[0], se = b.need("sensor", 1, "Hiányzik, ahol a folt képe megjelenik.")[0];
        b.choice("f0", { f1: "A p a nevezőben van: messze kicsi a p, és nagy a D.", f2: "Nézd a két hasonló háromszöget: b / D = p / f.", f3: "Ez a futásidős mérés képlete." }, "Hiányzik a távolság képlete.");
        b.choice("e0", { e1: "Kétszer akkora távolságon nem kétszer, hanem négyszer akkora a hiba.", e2: "Ez a futásidős lézerre jellemző; itt messze a folt alig mozdul." }, "Hiányzik, hogyan függ a hiba a távolságtól.");
        var lab = {}; ["D", "b", "f", "p"].forEach(function (x) { lab[x] = b.need(x, 1, "Hiányzik egy jelölés a rajzról.")[0]; });
        if (!la || !ta || !le || !se) return;
        var A = la.term[0], S = ta.term[0], C = le.term[0], E = se.term[0], names = {}; names[A.key] = "A"; names[S.key] = "S"; names[C.key] = "C"; names[E.key] = "E";
        var ray = {}; b.wires.forEach(function (w) { var k = [names[w.a], names[w.b]].sort().join(""); if (names[w.a] && names[w.b]) ray[k] = w.id; });
        if (!b.wires.length) b.issue("missing", "Nincs behúzva a fény útja.");
        else {
          [["AS", "A lézer a tárgyra vetít foltot: ez a sugár hiányzik."], ["CS", "A folttól a lencsébe jutó sugár hiányzik."], ["CE", "A lencsétől a képérzékelőig tartó sugár hiányzik."]].forEach(function (x) { if (!ray[x[0]]) b.issue("missing", x[1]); });
          [["AC", "A lézer nem a lencsébe világít, hanem a tárgyra."], ["AE", "A lézer nem az érzékelőre világít, hanem a tárgyra."], ["ES", "A fény a lencsén át jut az érzékelőre."]].forEach(function (x) { if (ray[x[0]]) b.issue("extra", x[1], ray[x[0]]); });
        }
        if (b.off(la, la, S) > 50) b.issue("dir", "A lézer nem a tárgy felé néz.", la);
        var f = b.frac(C, A, S), foot = { x: A.x + (S.x - A.x) * f, y: A.y + (S.y - A.y) * f }, B0 = b.dist(C, foot);
        if (B0 < 45) { b.issue("place", "A kamerának a lézersugártól távolabb kell állnia, különben a folt nem vándorol a képen.", le); return; }
        // the ray through the middle of the lens goes straight on
        var a1 = Math.atan2(C.y - S.y, C.x - S.x), a2 = Math.atan2(E.y - C.y, E.x - C.x), d = Math.abs(Math.atan2(Math.sin(a1 - a2), Math.cos(a1 - a2))) * 180 / Math.PI;
        if (d > 90) { b.issue("place", "A képérzékelő a lencse mögött van, a tárggyal ellentétes oldalon.", se); return; }
        if (d > 25) b.issue("place", "A lencse közepén átmenő sugár egyenesen halad tovább, nem törik meg.", se);
        var at = { D: { x: (A.x + S.x) / 2, y: (A.y + S.y) / 2 }, b: { x: (C.x + foot.x) / 2, y: (C.y + foot.y) / 2 }, f: { x: (C.x + E.x) / 2, y: (C.y + E.y) / 2 }, p: E };
        var why = { D: "A D a lézer és a tárgy közti távolság.", b: "A b a lézersugár és a lencse távolsága.", f: "Az f a lencse és a képérzékelő távolsága.", p: "A p a folt helye a képérzékelőn." };
        ["D", "b", "f", "p"].forEach(function (x) {
          if (!lab[x]) return;
          var n = Object.keys(at).sort(function (u, v) { return b.dist(lab[x], at[u]) - b.dist(lab[x], at[v]); })[0];
          if (n !== x) b.issue("label", why[x], lab[x]);
        });
      },
      solution: {
        p: [{ id: "l", t: "laser", x: 40, y: 50, r: 0 }, { id: "t", t: "target", x: 300, y: 60, r: 0 }, { id: "c", t: "lens", x: 170, y: 160, r: 0 }, { id: "s", t: "sensor", x: 60, y: 240, r: 0 },
          { id: "D", t: "D", x: 190, y: 30, r: 0 }, { id: "b", t: "b", x: 150, y: 90, r: 0 }, { id: "f", t: "f", x: 110, y: 170, r: 0 }, { id: "p", t: "p", x: 30, y: 230, r: 0 },
          { id: "k", t: "f0", x: 90, y: 330, r: 0 }, { id: "e", t: "e0", x: 240, y: 330, r: 0 }],
        w: [{ id: "w1", a: "l.a", b: "t.a" }, { id: "w2", a: "t.a", b: "c.a" }, { id: "w3", a: "c.a", b: "s.a" }]
      },
      say: ["Háromszögelés: nem időt mérünk, hanem azt, milyen irányban látszik a folt.", "A lézer és a kamera egymáshoz rögzített, köztük a b bázistávolság.", "Két hasonló háromszögből b / D = p / f, ezért D = f · b / p.", "Messze a folt alig mozdul, ezért a hiba a távolság négyzetével nő."]
    };

    // ---- 3. the value 7 (scale 0–10) as three kinds of signal
    function wave(id, name, inner) { return { id: id, name: name, g: "part", w: 200, h: 44, rots: [0], solid: true, draw: function () { return inner; } }; }
    function level(v) { var y = (16 - 3.2 * v).toFixed(1); return L("-76,16 90,16", "var(--muted)", 1.5) + L("-76,-16 90,-16", "var(--muted)", 1.5, "stroke-dasharray:4 4;") + T(-88, 20, "0") + T(-88, -12, "10") + L("-76," + y + " 90," + y, TX, 3); }
    function bits(s) { var p = [], g = ""; s.split("").forEach(function (c, i) { var y = c === "1" ? -14 : 14; p.push((-80 + i * 40) + "," + y, (-40 + i * 40) + "," + y); if (i) g += L((-80 + i * 40) + ",-19 " + (-80 + i * 40) + ",19", "var(--border)", 1.5, "stroke-dasharray:3 3;"); }); return g + L(p.join(" "), TX, 3); }
    function duty(n) { var g = ""; for (var i = 0; i <= 10; i++) g += L((-80 + i * 16) + ",18 " + (-80 + i * 16) + ",22", "var(--muted)", 1.5); return g + L("-80,14 -80,-14 " + (-80 + n * 16) + ",-14 " + (-80 + n * 16) + ",14 80,14 80,-14", TX, 3); }
    var three = {
      id: "harom-jel", title: "Három jeltípus",
      names: {"a7": "magas vízszintes szint", "a3": "alacsony vízszintes szint", "d7": "négy bit: 0111", "d5": "négy bit: 0101", "d14": "négy bit: 1110", "q7": "hosszú impulzus", "q3": "rövid impulzus"}, w: 340, h: 400,
      task: "Rajzold fel egymás alá ugyanazt az értéket, a 7-et (0–10-es skálán) háromféle jelként! Írd mindegyik mellé a nevét, azt, hogy mi hordozza az információt, és hogyan olvassa be a gép!",
      parts: [wave("a7", "vízszintes szint", level(7)), wave("a3", "vízszintes szint", level(3)), wave("d7", "négy bit", bits("0111")), wave("d5", "négy bit", bits("0101")), wave("d14", "négy bit", bits("1110")), wave("q7", "impulzus", duty(7)), wave("q3", "impulzus", duty(3)),
        D.label("n1", "analóg"), D.label("n2", "digitális"), D.label("n3", "kvázi digitális"), D.label("n4", "optikai"), D.label("n5", "logaritmikus"),
        D.label("i1", "amplitúdó"), D.label("i2", "bitsorozat"), D.label("i3", "időzítés"), D.label("i4", "a jel sebessége"), D.label("i5", "a vezeték hossza"),
        D.label("r1", "A/D átalakító"), D.label("r2", "közvetlenül"), D.label("r3", "számláló, időzítő"), D.label("r4", "D/A átalakító")],
      check: function (b) {
        b.foreign({ n4: "Az optikai az átvitel közege, nem a három jelfajta egyike.", n5: "Ilyen jelfajta nincs a három között.", i4: "A terjedési sebesség nem hordoz értéket.", i5: "A vezeték hossza nem hordoz értéket, legfeljebb rontja a jelet." });
        function row(right, wrongs, miss) { var w = Object.keys(wrongs).map(function (k) { return b.all(k)[0]; }).filter(Boolean)[0]; return b.choice(right, wrongs, miss) || w || null; }
        var R = [row("a7", { a3: "Ez a szint 3-nál áll, nem 7-nél." }, "Hiányzik az egyik jelfajta."), row("d7", { d5: "Ez 0101, vagyis 5.", d14: "Ez 1110, vagyis 14. A legnagyobb helyi értékű bit van elöl." }, "Hiányzik az egyik jelfajta."), row("q7", { q3: "Ez a jel tíz részből csak 3-ig magas." }, "Hiányzik az egyik jelfajta.")];
        var have = R.filter(Boolean);
        have.forEach(function (p, i) { have.slice(i + 1).forEach(function (q) { if (Math.abs(p.y - q.y) < 40) b.issue("place", "A jelek egymás alatt legyenek, elég hellyel a feliratoknak.", p, q); }); });
        var why = [["n1", "n2", "n3"], ["i1", "i2", "i3"], ["r1", "r2", "r3"]], miss = ["Hiányzik egy jelfajta neve.", "Nincs megadva, mi hordozza az információt.", "Nincs megadva a beolvasás módja."];
        var text = [["Az analóg jel szintje folytonos.", "A digitális jel bitekből áll.", "A kvázi digitális jel kétszintű, de az értéke az időben van."],
          ["Az analóg jelnél a nagyság (amplitúdó) hordozza az értéket.", "A digitális jelnél a bitek kódja hordozza az értéket.", "A kvázi digitális jelnél az időzítés, itt az impulzus hossza hordozza az értéket."],
          ["Az analóg jelhez A/D átalakító kell.", "A digitális jelet a gép közvetlenül olvassa.", "A kvázi digitális jelet számláló vagy időzítő olvassa."]];
        if (b.all("r4").length) b.issue(b.all("r1").length ? "extra" : "wrong", "A D/A átalakító számból csinál feszültséget; beolvasáshoz A/D kell.", b.all("r4")[0]);
        why.forEach(function (ids, k) {
          ids.forEach(function (id, i) {
            if (id === "r1" && !b.all("r1").length && b.all("r4").length) return;
            var n = b.need(id, 1, miss[k])[0];
            if (n && R[i] && have.length > 1 && have.slice().sort(function (p, q) { return Math.abs(p.y - n.y) - Math.abs(q.y - n.y); })[0] !== R[i]) b.issue("label", text[k][i], n);
          });
        });
      },
      solution: {
        p: [["a7", "n1", "i1", "r1"], ["d7", "n2", "i2", "r2"], ["q7", "n3", "i3", "r3"]].map(function (r, i) {
          var y = 60 + i * 130;
          return [{ id: "w" + i, t: r[0], x: 120, y: y, r: 0 }, { id: "n" + i, t: r[1], x: 280, y: y, r: 0 }, { id: "i" + i, t: r[2], x: 90, y: y + 40, r: 0 }, { id: "r" + i, t: r[3], x: 240, y: y + 40, r: 0 }];
        }).reduce(function (a, c) { return a.concat(c); }, []),
        w: []
      },
      say: ["Az analógnál a nagyság, a digitálisnál a kód, a kvázi digitálisnál az időzítés viszi az értéket.", "Az analóg jelet a zaj és a csillapítás közvetlenül rontja; a két kétszintű jel zajtűrő.", "A digitálisnak kvantálási hibája van, a kvázi digitálishoz mérési idő kell.", "Az ultrahangos modul kimenete kvázi digitális: az impulzus hossza a futásidő."]
    };
    return [echo, tri, three];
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
    function wave(x, y, dir, col) { return [0, 9, 18].map(function (d) { return '<path d="M' + K.f1(x - dir * d) + " " + (y - 16) + " q" + dir * 9 + " 16 0 32" + '" style="fill:none;stroke:' + col + ';stroke-width:3"/>'; }).join(""); }
    return {
      echo: { h: 236, secs: 11, still: 0.42, label: "Ultrahangos mérés: a hangcsomag elmegy a falig és visszaverődik, közben az érzékelő kimenete magas.",
        steps: [[0, "Az érzékelő kiad egy rövid hangcsomagot, és elindítja a stoppert: a kimenete magas lesz."], [0.12, "A hang megy a fal felé. A stopper ketyeg."], [0.42, "Visszaverődik, és jön visszafelé ugyanazon az úton."], [0.72, "Megérkezett! A kimenet alacsony lesz, a stopper megáll. Az idő feléből megvan a távolság."]],
        draw: function (u, s) {
          var a = 0.08, b = 0.42, c = 0.74, X0 = 66, X1 = 292, y = 66, run = u >= 0.04 && u < c, p = u < b ? (u - a) / (b - a) : 1 - (u - b) / (c - b), ms = 8.75 * K.clamp((u - 0.04) / (c - 0.04), 0, 1), o = "";
          o += K.R(12, 40, 44, 52, K.ON, "var(--surface)", 8) + K.C(44, 54, 7, K.ELE, "var(--bg)", 3) + K.C(44, 78, 7, K.LO, "var(--bg)", 3) + T(34, 110, "érzékelő", K.B) + K.R(300, 22, 16, 92, K.OFF, "var(--soft)", 0) + T(308, 132, "fal", K.B);
          if (u >= a && u < c) o += wave(X0 + (X1 - X0) * K.clamp(p, 0, 1), y, u < b ? 1 : -1, u < b ? K.ELE : K.LO);
          o += T(180, 26, run ? n(ms, 1) + " ms" : u >= c ? "8,75 ms → 1,5 m" : "", K.fc(u >= c ? K.HI : K.ON) + "font-size:" + (u >= c ? 17 : 15) + "px;");
          o += L([[66, 120], [292, 120]], K.OFF, 1.2) + K.HEAD(292, 120, "r", K.OFF) + K.HEAD(66, 120, "l", K.OFF) + T(180, 137, "1,5 m", K.MUT);
          return o + K.SCOPE(76, 166, 252, 48, [["kimenet", function (q) { return q >= 0.04 && q < c ? 1 : 0; }, K.HI]], u) + T(76 + 252 * 0.39, 230, "ez a szakasz a futásidő", K.MUT) + T(328, 230, "idő", K.MUT, "end");
        } },
      laser: { h: 230, secs: 12, still: 0.2, label: "Háromszögelés: a tárgy közeledik és távolodik, a lézerfolt képe közben elmozdul a kamera képén.",
        steps: [[0, "A tárgy közel van. A kamera meredek szögben látja a foltot, a képe messze van a kép közepétől."], [0.25, "A tárgy távolodik. A folt képe eleinte gyorsan csúszik a közép felé."], [0.52, "Messze van. Ugyanakkora elmozdulás már alig látszik a képen: itt pontatlan a mérés."], [0.75, "Visszajön, és a folt képe megint egyre nagyobbat ugrik."]],
        draw: function (u) {
          var d = u < 0.25 ? 0 : u < 0.52 ? K.ramp(u, 0.25, 0.52) : u < 0.75 ? 1 : 1 - K.ramp(u, 0.75, 1), x = 92 + d * 128, yl = 52, yc = 128, cx = 30, p = 38 * (62 / (x - cx)), o = "", sx = 268, sy = 118;
          o += K.R(10, yl - 11, 40, 22, K.BAD, "var(--surface)", 4) + T(30, yl - 18, "lézer", K.B) + K.R(10, yc - 13, 34, 26, K.ON, "var(--surface)", 4) + K.C(44, yc, 6, K.ON, "var(--bg)") + T(30, yc + 32, "kamera", K.B);
          o += L([[50, yl], [x, yl]], K.BAD, 2.5) + L([[48, yc - 2], [x, yl]], "var(--sig1)", 2, "stroke-dasharray:6 4;") + K.R(x, 26, 14, 112, K.OFF, "var(--soft)", 0) + K.DOT(x, yl, K.BAD, 5.5) + T(x + 8, 156, "tárgy", K.B);
          o += K.R(sx, 40, 62, 156, K.ON, "var(--bg)", 6) + T(sx + 31, 30, "a kép", K.B) + L([[sx, sy], [sx + 62, sy]], K.OFF, 1.5, "stroke-dasharray:5 4;") + K.DOT(sx + 31, sy + p * 1.7, K.BAD, 6.5) + L([[sx + 31, sy], [sx + 31, sy + p * 1.7]], K.BAD, 1.5);
          return o + T(130, 192, "távolság: " + (d < 0.08 ? "kicsi" : d > 0.92 ? "nagy" : u < 0.6 ? "nő" : "csökken"), K.B) + T(130, 212, "a folt eltolódása: " + (d < 0.08 ? "nagy" : d > 0.92 ? "alig látszik" : u < 0.6 ? "csökken" : "nő"), K.fc(K.BAD));
        } },
      quasi: { h: 214, secs: 12, still: 0.3, label: "Kvázi digitális jelek: a mért érték nő és csökken, felül a frekvencia, alul az impulzusszélesség követi.",
        steps: [[0, "Kicsi az érték. Felül ritkán villog a jel, alul rövidek a magas szakaszok."], [0.3, "Az érték nő. Felül sűrűsödik a villogás, alul hosszabbodnak a magas szakaszok, a periódus közben állandó."], [0.6, "Nagy az érték: sűrű villogás, hosszú impulzusok. A feszültség végig csak kétféle volt."]],
        draw: function (u, s) {
          var v = u < 0.3 ? 0.12 : u < 0.6 ? 0.12 + 0.76 * K.ramp(u, 0.3, 0.6) : u < 0.9 ? 0.88 : 0.88 - 0.76 * K.ramp(u, 0.9, 1), W = 236, x0 = 92, A = [], B = [], i, N = 236, ph = s * 0.9;
          function hi(q, per, duty) { return ((q % per) + per) % per < per * duty; }
          var per = 62 - 48 * v, pr = null, o = K.R(6, 34, 66, 14, K.OFF, null, 7, 1.5) + K.R(6, 34, 66 * v, 14, K.HI, K.HI, 7, 1.5) + T(39, 24, "érték", K.B);
          for (i = 0; i <= N; i++) { var a = hi(i + ph * 30, per, 0.5) ? 62 : 96, b = hi(i + ph * 30, 40, 0.1 + 0.8 * v) ? 130 : 164; if (i && a !== pr[0]) A.push([x0 + i, pr[0]]); if (i && b !== pr[1]) B.push([x0 + i, pr[1]]); A.push([x0 + i, a]); B.push([x0 + i, b]); pr = [a, b]; }
          o += L(A, K.ELE, 2.5) + L(B, K.LO, 2.5) + T(84, 76, "FM", K.fc(K.ELE), "end") + T(84, 93, "sűrűség", K.MUT + "font-size:12px;", "end") + T(84, 144, "PWM", K.fc(K.LO), "end") + T(84, 161, "hossz", K.MUT + "font-size:12px;", "end");
          return o + T(170, 196, "csak két szint, mégis bármilyen érték átmegy", K.B);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["03"] = {
    id: "03",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-visszhang", level: "alap", src: "D1; G7 K46–K47",
        title: "Kiáltás a falnak: távolság visszhangból",
        html:
          STORY(`<p>Kis robotot építesz, amely magától gurul a szobában. Első próba: teljes sebességgel nekimegy a falnak. Szemet kell adnod neki, vagy inkább <strong>fület</strong>.</p><p>Az egész tétel ezé a roboté: hogyan méri meg a távolságot hanggal, hogyan fénnyel, és hogyan küldi el a mért számot az agyának.</p>`) +
          `<h3>A visszhang trükkje</h3><p>Kiálts egy sziklafal felé! Ha messze van a fal, később jön a visszhang. Az időből tehát kiszámolható a távolság. A denevér is így repül a sötétben. Az <strong>ultrahangos távolságmérő</strong> ugyanezt csinálja olyan magas hanggal, <strong>ultrahanggal</strong>, amelyet az emberi fül már nem hall.</p>` +
          LOOP("echo", `A hang útját lassítva látod. Az idő és a távolság 343 m/s hangsebességgel számolt érték.`) +
          `<p>A hang levegőben kb. 343 métert tesz meg másodpercenként. Szorozd meg az idővel, és megkapod a teljes utat. De vigyázz, a hang <strong>oda is, vissza is</strong> megtette, ezért a távolság ennek <strong>a fele</strong>.</p>` +
          "<p>Példa: a visszhang 0,01 másodperc múlva jön. A hang útja 343 · 0,01 = 3,43 m, a tárgy tehát kb. 1,7 méterre van.</p>" +
          "<h3>Miért nem mérhető akármilyen távolság?</h3>" +
          "<ul><li><strong>Túl közel:</strong> az érzékelő még maga is szól, amikor a visszhang már visszaér, ezért nem veszi észre.</li>" +
          "<li><strong>Túl messze:</strong> a visszhang elhalkul, vagy az érzékelő már nem vár rá tovább.</li></ul>" +
          THINK(`A visszhang 0,02 másodperc múlva ér vissza. Mennyire van a fal?`, `343 · 0,02 = 6,86 m az oda-vissza út, a fele <strong>3,43 m</strong>. Aki elfelejti a felezést, kétszer olyan messzire hiszi a falat, mint amilyen messze van.`) +
          SAY(`Az ultrahangos távolságmérő rövid hangimpulzust bocsát ki, és megméri, mennyi idő múlva ér vissza a visszhang. A távolság a hangsebesség és az idő szorzatának a fele, mert a hang oda-vissza megy.`),
        keyPoints: [
          "Az ultrahangos mérő a kibocsátás és a visszhang közti időt méri.",
          "Távolság = hangsebesség · idő / 2, mert a hang oda-vissza megy.",
          "Túl közel az érzékelő saját hangja zavar, túl messziről nem jön értékelhető visszhang."
        ]
      },
      {
        id: "alap-lezer", level: "alap", src: "D4; G7 K51–K52",
        title: "Egy fényfolt elárulja: távolság szögből",
        html:
          STORY(`A robotnak most fényt adsz. A fény viszont olyan gyors, hogy egy szobányi utat milliárdod másodpercek alatt megtesz. Ezt nehéz stopperrel mérni. Mérjünk inkább <strong>irányt</strong>!`) +
          `<h3>Az ujj, amelyik ugrál</h3><p>Tartsd fel a hüvelykujjadat, és nézd felváltva a bal és a jobb szemeddel! Az ujjad ide-oda ugrik a háttér előtt. Tartsd közelebb: nagyobbat ugrik. Az agyad pontosan így becsli a távolságot, mert a két szemed <strong>két különböző helyről</strong> néz.</p><p>A robotnál az egyik „szem” egy lézer, amely apró fényfoltot tesz a tárgyra. A másik egy <strong>kamera</strong>, kicsit arrébb. A folt <strong>helye a képen</strong> elárulja a távolságot:</p>` +
          LOOP("laser", `A lézer és a kamera távolsága állandó. Jobbra a kamera képe: a szaggatott vonal a kép közepe.`) +
          `<p>Itt nem időt mérünk, hanem szöget. Ezért hívják <strong>geometriai elven működő</strong> mérésnek.</p>` +
          "<h3>Miért pontatlanabb messze?</h3>" +
          "<p>Közel egy kis távolságváltozás is jól láthatóan odébb viszi a foltot. Messze ugyanakkora változás alig mozdítja. Ha a kamera ilyenkor csak egy hajszálnyit téved, az már nagy távolsághibát jelent.</p>" +
          THINK(`Mi történne, ha a kamera pontosan a lézer helyén ülne?`, `A folt mindig ugyanott látszana, bármilyen messze is van a tárgy. <strong>Eltolás nélkül nincs mérés</strong>, ahogy fél szemmel is nehezebb távolságot becsülni.`) +
          SAY(`A geometriai elvű lézeres távolságmérésnél a lézer foltot vetít a tárgyra, és egy tőle eltolt kamera nézi. A folt helye a képen a távolságtól függ. Messze a folt alig mozdul el, ezért ott nagyobb a mérési hiba.`),
        keyPoints: [
          "A lézerfoltot kamera nézi, a folt helye a képen a távolságtól függ.",
          "Ez szögmérésen, vagyis geometrián alapul, nem időmérésen.",
          "Messze a folt alig mozdul, ezért ott nagyobb a mérési hiba."
        ]
      },
      {
        id: "alap-jelek", level: "alap", src: "A1, A3; G8 K56, K60, K62",
        title: "Hogyan viszünk át egy számot egy dróton?",
        html:
          STORY(`A robot szeme megmérte: 7. Ezt a hetest el kell juttatni az agyáig egyetlen vezetéken. A dróton viszont csak feszültség fér el, számjegy nem. Te hogyan csinálnád?`) +
          `<h3>Három módszer ugyanarra a számra</h3><p>A <strong>jel</strong> olyan változó mennyiség (legtöbbször feszültség), amely információt hordoz. Képzeld el, hogy éjjel, zseblámpával kell elküldened a hetest a szomszédnak:</p><ul><li><strong>Analóg jel:</strong> hét tized <strong>fényerővel</strong> világítasz. Az értéket a nagyság hordozza, bármilyen köztes állás lehet.</li><li><strong>Digitális jel:</strong> <strong>kódot</strong> villogsz le: sötét, fény, fény, fény, vagyis 0111. Csak két szint van, 1 és 0. Egy ilyen jegy neve <strong>bit</strong>.</li><li><strong>Kvázi digitális jel:</strong> hét másodpercig <strong>nyomva tartod</strong> a gombot. Ez is csak ki és be, de az értéket az <strong>idő</strong> hordozza. A „kvázi” szó jelentése: „mintha”.</li></ul>` +
          FIG_WAYS +
          "<h3>Mi történik, ha zavar éri a vezetéket?</h3>" +
          "<p>A <strong>zaj</strong> véletlenszerű zavar, amely hozzáadódik a jelhez. Az analóg értéket rögtön elrontja, hiszen ott minden kis eltérés számít. A két kétszintű jelnél kis zaj mellett is jól látszik, hogy a szint magas vagy alacsony.</p>" +
          THINK(`Ködös az este, a szomszéd halványabban látja a lámpádat. Melyik módszernél olvas le rossz számot?`, `Az <strong>analógnál</strong>: a hét tized fényerő ötnek látszik. A másik kettőnél csak azt kell eldöntenie, hogy ég-e a lámpa, ezt a köd nem rontja el.`) +
          SAY(`Analóg jelnél az információt a jel nagysága hordozza. Digitálisnál a bitek kódja, két szinttel. Kvázi digitálisnál szintén két szint van, de az értéket az időzítés viszi, például az impulzus hossza vagy a frekvencia. A zaj az analóg értéket rontja el a legkönnyebben.`),
        keyPoints: [
          "Analóg: az értéket a jel nagysága hordozza.",
          "Digitális: az értéket bitek kódja hordozza, két szinttel.",
          "Kvázi digitális: két szint van, de az értéket az időzítés hordozza.",
          "A zaj az analóg értéket közvetlenül rontja, a kétszintű jelek jobban tűrik."
        ]
      },
      // ============================== HALADO
      {
        id: "ultrahang-lepesek", level: "halado", src: "D1; A3; G8 K57",
        title: "Egyetlen mérés, lassított felvételen",
        html:
          STORY(`A robot másodpercenként tízszer-hússzor „kiált” a fal felé. Nézzünk meg egyetlen ilyen kiáltást lassítva, lépésről lépésre. Ezt a sorrendet a vizsgán is el kell tudnod mondani.`) +
          `<h3>Öt lépés</h3><p>Az eljárás neve <strong>futásidő-mérés</strong>. Rövid jelekkel, vagyis <strong>impulzusokkal</strong> dolgozik.</p>` +
          "<ol><li><strong>Trigger:</strong> a vezérlő rövid indító impulzust ad az érzékelőnek. Ez a jel mondja meg, mikor kezdődjön a mérés.</li>" +
          "<li><strong>Impulzuscsomag</strong> (burst): az adó rövid, 40 kHz-es hangrezgést bocsát ki. A 40 kHz másodpercenként 40 000 rezgést jelent.</li>" +
          "<li><strong>A kimenet magasra vált:</strong> a csomag végén az érzékelő kimenete magas szintű lesz, és elindul az időmérés.</li>" +
          "<li><strong>Várakozás:</strong> a hang eléri a tárgyat, visszaverődik, és jön visszafelé.</li>" +
          "<li><strong>A kimenet alacsonyra vált:</strong> megérkezett a visszhang. A magas szakasz hossza a futásidő.</li></ol>" +
          TRY(`Játszd le, és figyeld közben az érzékelő kimenetét:`) +
          "<p>Ezt a magas szakaszt <strong>visszhangimpulzusnak</strong> (echo) nevezzük: elektromos jel az érzékelő kimenetén, nem maga a visszhang.</p>" +
          "<p>A távolság a futásidőből:</p><div class='eq' role='math' aria-label='D egyenlő t szorozva v, osztva kettővel'><i>D</i> = <span class='fr'><span><i>t</i> · <i>v</i></span><span>2</span></span></div><ul class='eq-parts'><li><strong>D</strong>: a tárgy távolsága</li><li><strong>t</strong>: a futásidő: a kimenet magas szakaszának hossza</li><li><strong>v</strong>: a hang sebessége, kb. 343 m/s 20 °C-on; a levegő hőmérsékletétől, nyomásától és páratartalmától függ</li><li><strong>2</strong>: azért osztunk vele, mert a hang oda és vissza is megteszi az utat</li></ul>" +
          "<p>A visszhangimpulzus hossza arányos a távolsággal. A vezérlő közvetlenül, időméréssel olvassa be. Nem kell hozzá olyan áramkör, amely feszültséget alakít számmá.</p>" +
          "<h3>Miért éppen ultrahang?</h3>" +
          "<ul><li>Nem halljuk, tehát nem zavaró.</li>" +
          "<li>A nagyobb frekvencia miatt jobban irányítható, így pontosabban ismert, merre mérünk.</li></ul>" +
          "<p>Az adó és a vevő lehet két külön egység vagy egyetlen közös is.</p>" +
          THINK(`Miért nem kell ide A/D átalakító?`, `Mert az érzékelő nem feszültségben, hanem <strong>időben</strong> adja meg az eredményt: addig magas a kimenet, amíg a hang úton van. Időt mérni a vezérlő közvetlenül is tud.`) +
          SAY(`A vezérlő triggerimpulzust ad, az adó 40 kilohertzes impulzuscsomagot bocsát ki, és a kimenet magasra vált. Amikor megjön a visszhang, a kimenet alacsonyra vált. A magas szakasz hossza a futásidő, és ez arányos a távolsággal.`),
        widget: ultraWidget(false),
        keyPoints: [
          "Sorrend: trigger → 40 kHz-es impulzuscsomag → a kimenet magas → visszhang → a kimenet alacsony.",
          "A visszhangimpulzus szélessége a futásidő, ez arányos a távolsággal.",
          "D = t · v / 2, v kb. 343 m/s 20 °C-on.",
          "Az ultrahang nem hallható, és a nagy frekvencia miatt jobban irányítható."
        ]
      },
      {
        id: "ultrahang-hatarok", level: "halado", src: "D1; G7 K46–K48; H9",
        title: "Túl közel, túl messze: mikor süket a szonár?",
        html:
          STORY(`A robotod szépen megáll a faltól fél méterre. De ha egy centire teszed a kezed az érzékelő elé, úgy tesz, mintha ott sem lennél. A függönynek pedig vidáman nekimegy. Miért?`) +
          FIG_LIM +
          `<h3>Mi szabja meg a legkisebbet?</h3><p>Próbálj meg valakit meghallani, miközben te magad kiabálsz! Amíg az adó szól, és amíg utána a rezgése le nem cseng, az érzékelő nem tudja elkülöníteni a visszhangot a saját hangjától. Ez az idő a <strong>holtidő</strong>. Amelyik visszhang ezalatt ér vissza, az elvész.</p>` +
          "<p>A legkisebb távolságot a holtidő (a csomag hossza + a lecsengés) szabja meg; a trigger hosszát is ide szokás sorolni.</p>" +
          "<ul><li>Az impulzuscsomag hossza: hosszabb csomag, hosszabb holtidő.</li>" +
          "<li>Az adó lecsengése: a megütött harang is szól még egy ideig.</li>" +
          "<li>Az elrendezés: külön vevővel közelebbről is lehet mérni, mint közös adó-vevővel.</li></ul>" +
          `<h3>Mi szabja meg a legnagyobbat?</h3><p>Minden, amitől a visszhang <strong>elhalkul</strong>, és az, hogy az érzékelő meddig <strong>türelmes</strong>:</p>` +
          "<ul><li><strong>Időablak:</strong> az érzékelő csak meghatározott ideig vár. Ha addig nincs visszhang, nincs eredmény.</li>" +
          "<li><strong>Szétterjedés:</strong> a hang egyre nagyobb felületen oszlik el, ezért gyengül.</li>" +
          "<li><strong>Elnyelés:</strong> a levegő elnyeli a hang egy részét, a nagyobb frekvenciájúét jobban.</li>" +
          "<li><strong>A tárgy:</strong> a kicsi, a puha (hangelnyelő) vagy a ferde felület gyenge visszhangot ad.</li></ul>" +
          "<p>A gyenge visszhang végül elvész a zajban: a vevő nem tudja megkülönböztetni a véletlen zavartól.</p>" +
          FIG_SURF +
          "<p>Az egyszerű, külön adóval és vevővel készült modulok kb. 2 cm-től néhány méterig mérnek, a gyakorlatban inkább 1–2 m-ig.</p>" +
          table(["Távolság", "Visszhangidő"], [["2 cm", "0,117 ms"], ["1 m", "5,83 ms"], ["2 m", "11,7 ms"], ["10 m", "58,3 ms"]]) +
          "<p>A visszhangidők 343 m/s-mal számolt értékek. A 10 m csak számpélda, az egyszerű modulok ilyen messziről nem mérnek megbízhatóan.</p>" +
          THINK(`Miért megy neki a robot a függönynek?`, `Mert a függöny <strong>puha</strong>, elnyeli a hangot. A visszhang olyan gyenge, hogy elvész a zajban, a robot pedig azt hiszi, szabad az út.`) +
          SAY(`A legkisebb mérhető távolságot a holtidő szabja meg: a csomag hossza és az adó lecsengése. A legnagyobbat az időablak és a visszhang gyengülése: a hang szétterjed, a levegő elnyeli, és a kicsi, puha vagy ferde tárgyról kevés jön vissza.`),
        keyPoints: [
          "A legkisebb távolságot a holtidő (a csomag hossza + a lecsengés) szabja meg; a trigger hosszát is ide szokás sorolni.",
          "Legnagyobb távolság: az időablak, valamint a szétterjedés és az elnyelés miatt gyengülő visszhang.",
          "A kicsi, puha vagy ferde tárgy rontja a hatótávot.",
          "Külön adóval és vevővel jellemzően kb. 2 cm-től néhány méterig, a gyakorlatban inkább 1–2 m-ig."
        ]
      },
      {
        id: "lezer-haromszogeles", level: "halado", src: "D4; H17; G7 K54",
        title: "Háromszög lézerből és kamerából",
        html:
          STORY(`A régi földmérők úgy mérték meg egy torony távolságát, hogy két pontból megcélozták, és a szögekből számoltak. Nem kellett odamenniük. A lézeres mérő ugyanezt csinálja, csak tenyérnyi méretben.`) +
          `<h3>Mitől háromszög?</h3><p>A lézer, a folt és a kamera egy háromszög három csúcsa. Ha tudod, milyen messze van egymástól a lézer és a kamera, és megméred, milyen <strong>szögben</strong> látszik a folt, a távolság kiszámolható. Ezért a módszer neve <strong>háromszögelés</strong> (triangulation).</p>` +
          "<h3>Miért lézer?</h3>" +
          "<p>A lézerfény közel egyetlen hullámhosszú és <strong>koherens</strong>, vagyis a hullámai azonos ütemben rezegnek. Emiatt nagyon jól irányítható, és a sugara hosszú, merev mérőrúdként használható.</p>" +
          "<h3>Az elrendezés</h3>" + FIG_TRI +
          "<ul><li>A lézer foltot vetít a tárgyra.</li>" +
          "<li>A visszaverődő fényt lencse gyűjti össze a kamera <strong>képérzékelőjén</strong>. Ez sok apró fényérzékelőből áll, egy ilyen elem a <strong>képpont</strong>.</li>" +
          "<li>A folt képének helyéből számoljuk a távolságot.</li></ul>" +
          "<p><strong>Feltétel:</strong> a kamera tengelye és a lézersugár szöget zárjon be, és a kettő egymáshoz képest legyen rögzítve. Ha egymáshoz képest elmozdulnak, a számítás érvényét veszti.</p>" +
          "<h3>A folt nem egyenletesen mozog</h3>" +
          "<p>A folt elmozdulása a képen <strong>nem lineáris</strong> függvénye a távolságnak: egyforma távolságlépésekhez nem egyforma elmozdulás tartozik. Közel nagyot mozdul, messze egyre kisebbet. Ennek két következménye van:</p>" +
          "<ul><li>Több ponton kell <strong>kalibrálni</strong>: ismert távolságokra állítjuk a tárgyat, és feljegyezzük, hol a folt. Ehhez hasonlítjuk később a mérést.</li>" +
          "<li>Ugyanakkora leolvasási hiba messze nagyobb távolsághibát okoz.</li></ul>" +
          "<p>A módszer kb. 0,1–20 m között használatos.</p>" +
          "<h3>Pont helyett minta: strukturált megvilágítás</h3>" +
          FIG_STRIPE +
          "<p>Ha pont helyett mintát, például fénycsíkot vetítünk a tárgyra, egyszerre sok pont távolságát kapjuk meg. Ez a <strong>strukturált megvilágítás</strong> (structured light), amellyel gyorsan felmérhető egy felület térbeli alakja.</p>" +
          THINK(`A robot nekikoccan valaminek, és a kamera egy hajszálnyit elmozdul a lézerhez képest. Mi lesz?`, `Minden mérés <strong>hibás</strong> lesz, amíg újra nem kalibrálod. A számítás arra épül, hogy a lézer és a kamera egymáshoz képest rögzített.`) +
          SAY(`A háromszögelésnél a lézerfolt, a lézer és a kamera háromszöget alkot. A kamera tengelye szöget zár be a sugárral, és egymáshoz rögzítettek. A folt helye a képen a távolságtól függ, de nem lineárisan, ezért több ponton kell kalibrálni.`),
        keyPoints: [
          "Háromszögelés: a lézerfolt helye a kamera képén a távolságtól függ.",
          "Feltétel: a lézersugár és a kamera tengelye szöget zár be, és egymáshoz rögzítettek.",
          "A folt elmozdulása nem lineáris, ezért többpontos kalibráció kell.",
          "Strukturált megvilágítás: vetített csíkból egy egész felület alakja felmérhető."
        ]
      },
      {
        id: "jel-analog-digitalis", level: "halado", src: "A1, A2, A3; F4; G8 K60, K62",
        title: "Vízszint vagy számjegy? Analóg és digitális jel",
        html:
          STORY(`A robot hőmérője millivoltokat suttog, az agya csak nullát és egyest ért. Mintha az egyik lefesti, a másik leírja ugyanazt a tájat. Mi a két nyelv, és ki fordít?`) +
          `<h3>Analóg jel</h3><p>Olyan, mint a víz szintje egy pohárban: két állás között minden köztes állás is létezik. Az <strong>analóg jel</strong> időben és nagyságban is folytonos. Az információt az <strong>amplitúdó</strong> hordozza, vagyis a jel nagysága, például feszültség vagy áram.</p>` +
          "<p>Példa: a <strong>termoelem</strong>. Két különböző fém összekötve, amely a hőmérséklettel változó feszültséget ad.</p>" +
          "<p>Az ilyen gyenge, zajos jel nehezen bírja az utat. Ezért <strong>mérőerősítő</strong> kell hozzá, a szenzorhoz a lehető legközelebb: így a vezetékre már erős jel kerül, és az útközben hozzáadódó zaj arányaiban kisebb.</p>" +
          `<h3>Digitális jel</h3><p>Olyan, mint a számjegyekkel leírt szám: vagy ez, vagy az, köztes nincs. A <strong>digitális jel</strong> itt bináris, vagyis kétszintű. Az információt a <strong>bitsorozat</strong>, azaz a kód hordozza. Minden új bit <strong>megduplázza</strong>, hányféle értéket tudsz leírni:</p>` +
          "<div class='eq' role='math' aria-label='N egyenlő kettő az n-ediken'><i>N</i> = 2<sup><i>n</i></sup></div><ul class='eq-parts'><li><strong>N</strong>: ennyi különböző érték írható le</li><li><strong>n</strong>: a bitek száma; 4 bittel 16, 8 bittel 256 érték</li></ul>" +
          "<p>Példák: egy n bites átalakító kimenete, egy radarmodul soros kimenete (a bitek egymás után jönnek), vagy egyetlen ki-be kapcsoló jel.</p>" +
          "<h3>Átjárás a kettő között</h3>" + FIG_AD +
          "<p>A számítógép az analóg jelet közvetlenül általában nem tudja feldolgozni. Beolvasáshoz <strong>A/D átalakító</strong> kell: olyan áramkör, amely a feszültséget számmá alakítja. A visszautat a D/A átalakító végzi.</p>" +
          "<p>Mivel véges sok számérték van, az A/D átalakító a legközelebbi lépcsőre kerekít. Ez a <strong>kvantálás</strong>, az eltérés neve kvantálási hiba.</p>" +
          "<p>A digitális jelet a gép közvetlenül olvassa be. Csak azt kell eldöntenie, hogy a szint magas vagy alacsony.</p>" +
          THINK(`4 bittel 16 érték írható le. Hány bit kell 100 különböző értékhez?`, `<strong>7 bit.</strong> 6 bittel csak 64 érték van, 7 bittel már 128.`) +
          SAY(`Az analóg jel folytonos, az információt az amplitúdója hordozza, és A/D átalakító kell a beolvasásához. A digitális jel kétszintű, az információt a bitsorozat hordozza, ezért közvetlenül beolvasható. N bit kettő az n-ediken értéket ír le, a kerekítés hibája a kvantálási hiba.`),
        keyPoints: [
          "Analóg: folytonos, az amplitúdó hordozza az információt, beolvasáshoz A/D átalakító kell.",
          "Gyenge analóg jelet (termoelem) a szenzorhoz közel kell erősíteni.",
          "Digitális: két szint, a bitsorozat hordozza az információt, közvetlenül beolvasható.",
          "n bit 2ⁿ értéket ír le; a kerekítés hibája a kvantálási hiba."
        ]
      },
      {
        id: "jel-kvazi", level: "halado", src: "A2, A3; B6; F10; G8 K56–K58; H3, H6, H14",
        title: "Se nem ez, se nem az: a kvázi digitális jel",
        html:
          STORY(`A vasalód lámpája vagy ég, vagy nem. Mégis el tudná árulni a pontos hőmérsékletet, ha <strong>annál sűrűbben villogna</strong>, minél melegebb. Két állapot, végtelen sok érték. Ez a trükk.`) +
          `<h3>Két szint, de az idő beszél</h3>` +
          "<p>A <strong>kvázi digitális jel</strong> amplitúdója kétszintű, mint a digitálisé. Az információt viszont egy <strong>folytonosan változó időjellemző</strong> hordozza: frekvencia, periódusidő, impulzusszélesség, kitöltési tényező vagy fáziskülönbség (két azonos frekvenciájú jel időbeli eltolódása).</p>" +
          LOOP("quasi", `Mindkét sorban csak két feszültségszint van. A mért érték felül a villogás sűrűségében, alul a magas szakasz hosszában jelenik meg.`) +
          FIG_KV +
          "<h3>Frekvencia hordozza: FM-jel</h3>" +
          "<p>A <strong>frekvenciamodulált</strong> (FM) kétszintű jelnél a ki-be kapcsolás gyakorisága viszi az értéket. A kiolvasáshoz elég két egymást követő felfutó él közti időt megmérni; a <strong>felfutó él</strong> az a pillanat, amikor a jel alacsonyról magasra vált.</p>" +
          "<p>Példa: a TSL235R fényérzékelő több fényre nagyobb frekvenciát ad. A <strong>feszültség–frekvencia átalakító</strong> analóg feszültségből készít ilyen jelet: nagyobb feszültség, nagyobb frekvencia. Nem gyors, de egyszerű, olcsó, és a kimenete zavarvédett.</p>" +
          "<h3>Impulzusszélesség hordozza: PWM-jel</h3>" +
          "<p>Az <strong>impulzusszélesség-modulált</strong> (PWM) jelnél a <strong>periódusidő</strong> (T, egy teljes ismétlődés ideje) állandó, a magas szakasz hossza (t₁) változik. A kettő aránya a <strong>kitöltési tényező</strong>:</p><div class='eq' role='math' aria-label='kitöltési tényező egyenlő t egy osztva nagy T-vel'>kitöltési tényező = <span class='fr'><span><i>t</i><sub>1</sub></span><span><i>T</i></span></span></div><ul class='eq-parts'><li><strong>kitöltési tényező</strong>: 0 és 100 % között; ez hordozza az értéket</li><li><strong>t<sub>1</sub></strong>: a magas szakasz hossza, ez változik</li><li><strong>T</strong>: a periódusidő, vagyis egy teljes ismétlődés ideje, ez állandó</li></ul>" +
          "<p>Példa: 5 V-os PWM-jel középértéke 25 %-nál 1,25 V, 50 %-nál 2,5 V, 75 %-nál 3,75 V. A szervomotor (megadott helyzetbe álló motor) impulzusa 0,5 és 2,5 ms közötti, a hossza adja meg a kívánt helyzetet.</p>" +
          "<h3>Beolvasás</h3>" +
          "<p>A/D átalakító nem kell. A mikrovezérlő <strong>számlálója</strong> az impulzusokat számolja, <strong>időzítője</strong> (timer) az élek közti időt méri. Az ultrahangos modul visszhangimpulzusát is így olvassuk be.</p>" +
          "<p>Impulzust számol a sugárzásmérő Geiger–Müller-cső elektronikája is: ott az időegységre jutó impulzusok száma az információ, nem a nagyságuk.</p>" +
          TRY(`Döntsd el, melyik típus!`) +
          THINK(`Az ultrahangos modul kimenete magas vagy alacsony. Akkor digitális jelet ad?`, `<strong>Kvázi digitálisat.</strong> Két szintje van, de nem bitek kódja viszi a távolságot, hanem az, hogy <strong>meddig</strong> magas.`) +
          SAY(`A kvázi digitális jel kétszintű, de az információt egy folytonosan változó időjellemző hordozza: frekvencia, periódusidő vagy impulzusszélesség. Ilyen az FM- és a PWM-jel. Számlálóval vagy időzítővel olvasható be, A/D átalakító nélkül.`),
        widget: sortWidget,
        keyPoints: [
          "Kvázi digitális: kétszintű jel, az információt folytonosan változó időjellemző hordozza.",
          "FM: a frekvencia, PWM: a kitöltési tényező hordozza az értéket.",
          "Beolvasás számlálóval vagy időzítővel, A/D átalakító nélkül.",
          "Példa: frekvenciakimenetű fényérzékelő, PWM-jel, ultrahangos modul visszhangimpulzusa."
        ]
      },
      // ============================== INTENZIV
      {
        id: "ultrahang-szamok", level: "intenziv", src: "D1; G7 K46, K49, K50",
        title: "Ultrahang számokkal",
        html:
          STORY(`A robot télen a hideg garázsban másfél centivel arrébb látja a falat, mint nyáron. A fal nem mozdult. A <strong>levegő</strong> változott meg.`) +
          "<h3>A legkisebb távolság kiszámítása</h3>" +
          "<p>A visszhangnak a holtidő után kell megérkeznie:</p><div class='eq' role='math' aria-label='d min közelítőleg v szorozva t holt, osztva kettővel'><i>d</i><sub>min</sub> ≈ <span class='fr'><span><i>v</i> · <i>t</i><sub>holt</sub></span><span>2</span></span></div><ul class='eq-parts'><li><strong>d<sub>min</sub></strong>: a legkisebb mérhető távolság</li><li><strong>v</strong>: a hang sebessége, kb. 343 m/s</li><li><strong>t<sub>holt</sub></strong>: a holtidő: a csomag hossza és a lecsengés együtt</li><li><strong>2</strong>: az oda-vissza út miatt kell</li></ul><p>Számpélda:</p>" +
          "<ol><li>Egy csomag legyen például 8 rezgés 40 kHz-en: 8 / 40 000 s = 200 µs.</li>" +
          "<li>d<sub>min</sub> ≈ 343 · 0,0002 / 2 = 0,034 m, vagyis kb. <strong>3,4 cm</strong>.</li>" +
          "<li>A lecsengés ezt növeli. Közös adó-vevőnél ez tehát alsó becslés, külön vevővel ennél kisebb távolság is elérhető.</li></ol>" +
          "<h3>A legnagyobb távolság az időablakból</h3>" +
          "<p>A visszhangnak az időablakon belül kell megérkeznie:</p><div class='eq' role='math' aria-label='d max közelítőleg v szorozva t ablak, osztva kettővel'><i>d</i><sub>max</sub> ≈ <span class='fr'><span><i>v</i> · <i>t</i><sub>ablak</sub></span><span>2</span></span></div><ul class='eq-parts'><li><strong>d<sub>max</sub></strong>: az időablak szerinti legnagyobb távolság</li><li><strong>v</strong>: a hang sebessége, kb. 343 m/s</li><li><strong>t<sub>ablak</sub></strong>: az időablak: eddig vár az érzékelő a visszhangra</li><li><strong>2</strong>: az oda-vissza út miatt kell</li></ul><p>Ha az érzékelő például legfeljebb 25 ms-ig vár, a határ 343 · 0,025 / 2 ≈ 4,3 m. Ez csak felső korlát: a gyenge visszhang ennél közelebbről is elveszhet.</p>" +
          `<h3>A levegő hőmérséklete</h3><p>Melegben élénkebbek a levegő részecskéi, gyorsabban adják tovább a hangot:</p>` +
          "<div class='eq' role='math' aria-label='v közelítőleg 331,4 plusz 0,6 szorozva T'><i>v</i> ≈ 331,4 + 0,6 · <i>T</i></div><ul class='eq-parts'><li><strong>v</strong>: a hang sebessége a levegőben (m/s)</li><li><strong>331,4</strong>: a hang sebessége 0 °C-on (m/s)</li><li><strong>0,6</strong>: ennyi m/s-mal nő a sebesség fokonként</li><li><strong>T</strong>: a levegő hőmérséklete (°C)</li></ul>" +
          "<p>Melegebb levegőben gyorsabb a hang, a visszhang hamarabb ér vissza. Ha a műszer közben 20 °C-os sebességgel számol, a valódinál kisebb távolságot mutat. Hidegben fordítva. 20 °C eltérés kb. <strong>3,5 %</strong> hiba, 2 m-en ez kb. 7 cm. Hőmérővel javítható.</p>" +
          TRY(`Állítsd a távolságot és a hőmérsékletet is:`) +
          "<h3>A frekvencia kompromisszum</h3>" +
          table(["", "Nagyobb frekvencia", "Kisebb frekvencia"], [
            ["Irányítás", "jobb", "gyengébb"], ["Felbontás", "jobb", "gyengébb"], ["Elnyelés a levegőben", "erősebb", "gyengébb"], ["Hatótáv", "kisebb", "nagyobb"]
          ]) +
          "<p>A <strong>felbontás</strong> itt azt jelenti, milyen kis távolságkülönbséget lehet még megkülönböztetni.</p>" +
          THINK(`Nagyobb távolságra szeretnél mérni. Kisebb vagy nagyobb frekvenciát választasz?`, `<strong>Kisebbet.</strong> A levegő a magas hangot jobban elnyeli, a mélyebb messzebbre jut. Ezért hallod a szomszéd zenéjéből is csak a basszust. Az ára: gyengébb irányítás és felbontás.`) +
          SAY(`A legkisebb távolság a hangsebesség és a holtidő szorzatának a fele, 200 mikroszekundumnál kb. 3,4 centiméter. A hangsebesség fokonként 0,6 méter per szekundummal nő, ezért 20 fok eltérés kb. 3,5 százalék hibát okoz. Nagyobb frekvenciánál jobb a felbontás, de kisebb a hatótáv.`),
        widget: ultraWidget(true),
        keyPoints: [
          "Legkisebb távolság ≈ hangsebesség · holtidő / 2; 200 µs holtidő kb. 3,4 cm.",
          "Az időablakból felső korlát adódik: 25 ms kb. 4,3 m.",
          "v ≈ 331,4 + 0,6 · T; 20 °C eltérés kb. 3,5 % távolsághiba.",
          "Nagyobb frekvencia: jobb irányítás és felbontás, de kisebb hatótáv."
        ]
      },
      {
        id: "lezer-hiba", level: "intenziv", src: "D4; G7 K51–K55",
        title: "Kétszer messzebb, négyszer pontatlanabb",
        html:
          STORY(`A robot egy méterről fél centi pontossággal látja a falat. Öt méterről már <strong>tizenkét centit</strong> téved. Ugyanaz a lézer, ugyanaz a kamera. Miért romlik el ennyire?`) +
          `<h3>Az egyszerűsített elrendezés</h3>` +
          "<p>Vegyünk egyszerűsített elrendezést: a kamera tengelye párhuzamos a lézersugárral. (Ferde kameránál bonyolultabb a képlet, de távol a hiba ugyanígy nő.)</p>" +
          "<p>A gyakorlati elrendezésben a kamera ferdén áll, de párhuzamos tengellyel is működik a mérés: a kamera b távolságra van a lézertől, ezért a folttól a lencsébe jutó sugár így is szöget zár be a lézersugárral. A képlet ilyenkor egyszerűbb.</p>" +
          FIG_SIM +
          "<p>A két háromszög arányából a távolság:</p><div class='eq' role='math' aria-label='D egyenlő f szorozva b, osztva p-vel'><i>D</i> = <span class='fr'><span><i>f</i> · <i>b</i></span><span><i>p</i></span></span></div><ul class='eq-parts'><li><strong>D</strong>: a tárgy távolsága</li><li><strong>f</strong>: fókusztávolság, itt a lencse és a képérzékelő távolsága</li><li><strong>b</strong>: bázistávolság, a lézer és a lencse távolsága</li><li><strong>p</strong>: a folt helye az érzékelőn, a kép közepétől mérve</li></ul>" +
          "<p>A D tehát fordítottan arányos p-vel. Nagy távolságnál p nagyon kicsi, és ilyenkor p apró változása is sokat változtat az osztás eredményén.</p>" +
          "<h3>A hiba képlete</h3>" +
          "<div class='eq' role='math' aria-label='delta D nagysága közelítőleg D négyzet osztva f szorozva b-vel, szorozva delta p-vel'>|Δ<i>D</i>| ≈ <span class='fr'><span><i>D</i><sup>2</sup></span><span><i>f</i> · <i>b</i></span></span> · Δ<i>p</i></div><ul class='eq-parts'><li><strong>|ΔD|</strong>: a távolság hibája</li><li><strong>D</strong>: a tárgy távolsága; négyzeten van, ezért nő gyorsan a hiba</li><li><strong>f</strong>: fókusztávolság</li><li><strong>b</strong>: bázistávolság</li><li><strong>Δp</strong>: a leolvasás hibája: ennyit tévedünk a folt helyében</li></ul><p>Adott Δp mellett a hiba a távolság <strong>négyzetével</strong> arányos: kétszer akkora távolságon négyszer akkora.</p>" +
          "<h3>Honnan jön ez a képlet?</h3>" +
          "<ol><li>Ha p-t Δp hibával olvassuk le, a távolság hibája a D(p) függvény meredeksége szorozva Δp-vel:<div class='eq is-step' role='math' aria-label='delta D nagysága közelítőleg f szorozva b, osztva p négyzettel, szorozva delta p-vel'>|Δ<i>D</i>| ≈ <span class='fr'><span><i>f</i> · <i>b</i></span><span><i>p</i><sup>2</sup></span></span> · Δ<i>p</i></div></li>" +
          "<li>A p-t kifejezzük a távolság képletéből:<div class='eq is-step' role='math' aria-label='p egyenlő f szorozva b, osztva D-vel'><i>p</i> = <span class='fr'><span><i>f</i> · <i>b</i></span><span><i>D</i></span></span></div></li>" +
          "<li>Ezt az első képletbe helyettesítve megkapjuk a fenti eredményt.</li></ol>" +
          TRY(`Húzd messzebb a tárgyat, és figyeld, hogyan nő a hiba:`) +
          "<h3>Számpélda</h3>" +
          "<p>Legyen b = 10 cm, f = 10 mm, és tévedjünk egy képpontot, Δp = 5 µm. Ekkor f · b = 0,001 m².</p>" +
          table(["Távolság", "A folt helye (p)", "Hiba", "Arány"], [["1 m", "1 mm", "5 mm", "0,5 %"], ["2 m", "0,5 mm", "20 mm", "1 %"], ["5 m", "0,2 mm", "125 mm", "2,5 %"]]) +
          "<h3>Hogyan csökkenthető?</h3>" +
          "<ul><li>nagyobb bázistávolsággal,</li><li>nagyobb fókusztávolsággal,</li><li>finomabb képérzékelővel (kisebb képpontokkal).</li></ul>" +
          "<p>Ennek ára van: a mérhető tartomány szűkül, vagy nagyobb lesz a műszer.</p>" +
          "<p><strong>Összevetés:</strong> a futásidős lézermérő a fény oda-vissza útjának idejét méri. A hibája nagyrészt az időmérés pontosságától függ, ezért a távolsággal alig nő.</p>" +
          THINK(`1 m-en 5 mm a hiba. Mennyi 3 m-en? Képlet nélkül!`, `A hiba a távolság négyzetével nő: háromszoros távolságon kilencszeres, tehát <strong>45 mm</strong>.`) +
          SAY(`A háromszögelésnél a távolság a fókusztávolság és a bázistávolság szorzata osztva a folt helyével. Ebből az következik, hogy azonos leolvasási hibánál a távolsághiba a távolság négyzetével nő: kétszer messzebb négyszeres. Nagyobb bázistávolsággal és finomabb érzékelővel csökkenthető.`),
        widget: laserWidget,
        keyPoints: [
          "Egyszerűsített modell: D = f · b / p.",
          "|ΔD| ≈ D² / (f · b) · Δp: azonos leolvasási hibánál a távolsághiba D²-tel arányos.",
          "Példa: 1 m → 5 mm, 2 m → 20 mm, 5 m → 125 mm.",
          "Csökkentés: nagyobb b, nagyobb f, finomabb érzékelő; ára a szűkebb tartomány vagy a nagyobb méret.",
          "A futásidős lézermérés hibája a távolsággal alig nő."
        ]
      },
      {
        id: "jelek-zajban", level: "intenziv", src: "A1–A3; G8 K58–K62",
        title: "Ki bírja a zajt? Három jel egy versenyen",
        html:
          STORY(`Bekapcsolod a robot motorját, és a vezetékeken elszabadul a pokol: tele lesznek zavarral. Ugyanazt a hőmérsékletet három csatornán küldöd. Melyik ér célba?`) +
          `<h3>A verseny</h3>` +
          "<ul><li><strong>Analóg:</strong> a zaj hozzáadódik az értékhez. Szűréssel csökkenthető, de az a része, amely ugyanabba a frekvenciasávba esik, mint a jel, utólag nem választható le. A <strong>csillapítás</strong>, vagyis a jel gyengülése a vezetéken, szintén a mért értéket rontja.</li>" +
          "<li><strong>Digitális:</strong> a vevő egy küszöbhöz hasonlítja a feszültséget. Amíg a zaj kisebb, mint a jelszint és a küszöb közti távolság, a bit jó marad. Ez a távolság a <strong>zajtartalék</strong>.</li>" +
          "<li><strong>Kvázi digitális:</strong> itt is csak a két szintet kell megkülönböztetni, ezért ugyanez a tartalék védi a szintet. Az érték viszont az élek idejében van, és ezt a zaj kissé eltolhatja.</li></ul>" +
          "<p>A kétszintű jel útközben <strong>újraformálható</strong>: egy áramkör a zajos jelből ismét tiszta 0-t és 1-et készít. A digitális bitekben a zaj így nem halmozódik; a kvázi digitális jel már eltolódott élét viszont ez nem teszi vissza a helyére. Az analóg jel erősítésekor a zaj is erősödik.</p>" +
          "<p>A digitális kódhoz ellenőrző biteket is lehet tenni. Ezekkel a vevő <strong>felismerheti</strong>, sőt bizonyos esetekben <strong>kijavíthatja</strong> a hibát.</p>" +
          TRY(`Növeld a zajt 2,5 V fölé, és nézd meg, ki mikor adja fel:`) +
          THINK(`Egy digitális jelet tíz állomáson át továbbítasz, és mindegyik szakaszon kap egy kis zajt. A végén tízszeres a zaj?`, `<strong>Nem</strong>, ha minden állomás <strong>újraformálja</strong>: a zajos 1-ből tiszta 1-et ír. Analóg jelnél viszont minden szakasz zaja hozzáadódik.`) +
          SAY(`Az analóg jelnél a zaj közvetlenül az értéket rontja, és utólag nem választható le teljesen. A kétszintű jelek a zajtartalékig hibátlanul olvashatók, és útközben újraformálhatók. Digitális kódnál a hiba fel is ismerhető és ki is javítható.`),
        widget: signalWidget,
        keyPoints: [
          "Az analóg értéket a zaj és a csillapítás közvetlenül rontja.",
          "A digitális jel a zajtartalékig hibátlanul olvasható; a kvázi digitálisnál a szint jó marad, legfeljebb az él ideje tolódik el kissé.",
          "A kétszintű jel újraformálható: a szint zaja nem halmozódik, az él eltolódását viszont ez nem javítja.",
          "Digitális kódnál hibafelismerés és hibajavítás is lehetséges."
        ]
      },
      {
        id: "jelek-osszevetes", level: "intenziv", src: "A2, A3; B6; G8 K58–K63",
        title: "Három módszer mérlege: melyiket válaszd?",
        html:
          STORY(`A robot kész, a főnököd megkérdezi: „És miért pont így küldi az adatot?” Erre kell egy jó mondat minden módszerről: egy előny, egy hátrány.`) +
          `<h3>Mi hordozza az információt?</h3>` +
          "<p>Az <strong>információt hordozó jellemző</strong> a jelnek az a tulajdonsága, amely az értéket viszi.</p>" +
          table(["", "Analóg", "Digitális", "Kvázi digitális"], [
            ["<strong>Infor&shy;mációt hordozó jel&shy;lemző</strong>", "amplitúdó (feszültség, áram)", "bitsorozat (kód)", "frekvencia, periódusidő, impulzusszélesség, fázis"],
            ["<strong>Szint</strong>", "folytonos", "két szint", "két szint"],
            ["<strong>Zaj&shy;tűrés</strong>", "gyenge", "jó", "jó"],
            ["<strong>Beol&shy;vasás</strong>", "A/D átalakító", "közvetlen, illesztőn át", "számláló, időzítő"],
            ["<strong>Korlát</strong>", "zaj, csillapítás", "kvantálás, protokoll", "mérési idő"]
          ], true) +
          "<p>Az <strong>illesztő</strong> (interfész) két eszközt összekapcsoló áramkör. A <strong>protokoll</strong> előre rögzített közös szabály arra, hogyan következnek a bitek.</p>" +
          "<h3>Analóg: egyszerű, de érzékeny</h3>" +
          "<ul><li><strong>Előny:</strong> egyszerű, folytonos, nincs kvantálási hibája, kicsi a késleltetése.</li>" +
          "<li><strong>Hátrány:</strong> a zaj és a csillapítás közvetlenül az értéket rontja, beolvasáshoz A/D átalakító kell.</li></ul>" +
          "<p>Nagyobb távolságra áramként érdemes küldeni. A <strong>4–20 mA-es áramhurok</strong> a mérési tartomány alját 4, a tetejét 20 mA-rel jelzi. Az áramot a vezeték ellenállása nem változtatja meg. Ha 0 mA folyik, elszakadt a vezeték, hiszen a legkisebb mért értékhez is 4 mA tartozik.</p>" +
          FIG_LOOP +
          "<h3>Digitális: zajtűrő, de több kell hozzá</h3>" +
          "<ul><li><strong>Előny:</strong> a zajtartalékig hibátlan, újraformálható, a hiba felismerhető és javítható, az adat közvetlenül tárolható.</li>" +
          "<li><strong>Hátrány:</strong> analóg érzékelőhöz A/D átalakító kell, van kvantálási hiba, sávszélesség és szinkronizáció szükséges.</li></ul>" +
          "<p>A <strong>sávszélesség</strong> azt a frekvenciatartományt jelenti, amelyet a vonal át tud vinni; másodpercenként több bithez szélesebb kell. A <strong>szinkronizáció</strong> azt jelenti, hogy a vevő tudja, mikor kezdődik egy-egy bit.</p>" +
          "<p>A kvantálás lépcsőjének nagysága:</p><div class='eq' role='math' aria-label='egy lépcső egyenlő U osztva kettő az n-edikennel'>egy lépcső = <span class='fr'><span><i>U</i></span><span>2<sup><i>n</i></sup></span></span></div><ul class='eq-parts'><li><strong>egy lépcső</strong>: a legkisebb feszültségkülönbség, amelyet az átalakító még megkülönböztet</li><li><strong>U</strong>: a mérési tartomány, például 5 V</li><li><strong>n</strong>: a bitek száma; több bittel finomabb a lépcső</li></ul><p>Példa: 5 V-os tartomány 8 biten 256 lépcső, egy lépcső 5 / 256 V ≈ 20 mV.</p>" +
          "<h3>Kvázi digitális: zajtűrő és egyszerű, de időt kér</h3>" +
          "<ul><li><strong>Előny:</strong> kis zajérzékenység, ezért ipari környezetben és nagyobb távolságra is jó. Nem kell A/D átalakító. Optocsatolóval könnyen leválasztható: a jelet fény viszi át, így a két áramkör között nincs vezetékes kapcsolat.</li>" +
          "<li><strong>Hátrány:</strong> a pontos méréshez idő kell.</li></ul>" +
          "<p>A <strong>kapuidő</strong> az az idő, ameddig az impulzusokat számoljuk. A frekvencia felbontása:</p><div class='eq' role='math' aria-label='delta f egyenlő egy osztva t kapu'>Δ<i>f</i> = <span class='fr'><span>1</span><span><i>t</i><sub>kapu</sub></span></span></div><ul class='eq-parts'><li><strong>Δf</strong>: a legkisebb frekvenciakülönbség, amelyet még észreveszünk (Hz)</li><li><strong>t<sub>kapu</sub></strong>: a kapuidő: ennyi ideig számoljuk az impulzusokat</li></ul>" +
          table(["Kapuidő", "Felbontás"], [["1 s", "1 Hz"], ["0,1 s", "10 Hz"]]) +
          "<p>Tízszer gyorsabb mérés tehát tízszer durvább. Hasonlóan az ultrahangos modulnál is meg kell várni a visszhangot.</p>" +
          "<h3>Melyiket válasszuk?</h3>" +
          "<p>A fogadó eszköz és a környezet dönt. Rövid, csendes vezetéken az analóg jel a legegyszerűbb lehet. Zajos környezetbe kétszintű jel való. Ha az adatot tárolni, ellenőrizni kell, digitális.</p>" +
          THINK(`A 4–20 mA-es hurkon hirtelen 0 mA jön. Mínusz végtelen fok van kint?`, `Nem, <strong>elszakadt a vezeték</strong>. A legkisebb mért értékhez is 4 mA tartozik. Ezért nem nulláról indul a skála: a hiba így azonnal látszik.`) +
          SAY(`Analóg jelnél az amplitúdó, digitálisnál a bitsorozat, kvázi digitálisnál az időjellemző hordozza az információt. Az analóg egyszerű, de zajérzékeny. A digitális zajtűrő és javítható, de kvantál, és protokoll kell hozzá. A kvázi digitális zajtűrő, A/D nélkül olvasható, de a pontossághoz idő kell.`),
        keyPoints: [
          "Az információt hordozó jellemző: amplitúdó, bitsorozat, illetve időjellemző.",
          "Analóg: egyszerű és gyors, de zajérzékeny; messzire 4–20 mA-es áramhurok.",
          "Digitális: zajtűrő, javítható, tárolható, de kvantál, sávszélességet és szinkronizációt igényel.",
          "Kvázi digitális: zajtűrő, A/D nélkül olvasható, de a pontossághoz idő kell.",
          "Frekvenciamérés felbontása = 1 / kapuidő: 1 s → 1 Hz, 0,1 s → 10 Hz."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "A1–A3, D1, D4; G7–G8",
        title: "Felelet-vázlat",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a robotra: <strong>füle</strong> van (ultrahang, futásidő, holtidő) → <strong>szeme</strong> van (lézer, háromszög, négyzetes hiba) → és <strong>beszél</strong> (analóg, digitális, kvázi digitális).`) +
          "<p>A szóbeli felelet a tétel minden pontjára, a kérdés sorrendjében:</p>" +
          table(["Tételpont", "Mit mondj el"], [
            ["Ultrahangos mérés: működési elv", "Futásidő-mérés. Trigger → 40 kHz-es impulzuscsomag → a kimenet magas → visszhang → a kimenet alacsony. D = t · v / 2, v kb. 343 m/s 20 °C-on; a kettes az oda-vissza út miatt. Az ultrahang nem hallható és jól irányítható. Rajzold mellé az idődiagramot."],
            ["A legkisebb távolság tényezői", "A legkisebb távolságot a holtidő (a csomag hossza + a lecsengés) szabja meg; a trigger hosszát is ide szokás sorolni. Amíg az adó szól, a visszhang nem különül el. d<sub>min</sub> ≈ v · t<sub>holt</sub> / 2. Példa: 8 rezgés 40 kHz-en = 200 µs, legalább kb. 3,4 cm. Külön vevővel kisebb is lehet."],
            ["A legnagyobb távolság tényezői", "Időablak: a mérési idő maximált. A hang szétterjed, a levegő elnyeli, a visszhang a zajba vész. Rontja a kicsi, puha vagy ferde tárgy. Nagyobb frekvencia: jobb irányítás, kisebb hatótáv. Külön vevővel kb. 2 cm-től néhány méterig, inkább 1–2 m-ig."],
            ["Ultrahang: pontosság", "v ≈ 331,4 + 0,6 · T. 20 °C eltérés kb. 3,5 % hiba, ha nem korrigáljuk."],
            ["Geometriai lézeres mérés: módszer", "Háromszögelés, nem futásidő. A lézerfoltot kamera nézi, a folt helye a képen a távolságtól függ. Feltétel: a lézer és a kamera tengelye szöget zár be, egymáshoz rögzítettek. A folt mozgása nem lineáris, ezért többpontos kalibráció kell. Kiterjesztése a strukturált megvilágítás."],
            ["A mérési hiba távolságfüggése", "Egyszerűsített modell: D = f · b / p. Messze a folt alig mozdul, ezért |ΔD| ≈ D² / (f · b) · Δp: a hiba a távolság négyzetével nő. Példa: 1 m → 5 mm, 2 m → 20 mm, 5 m → 125 mm. Csökkenti a nagyobb bázis, a nagyobb fókusz, a finomabb érzékelő. Futásidős lézernél a hiba alig nő."],
            ["Analóg jel", "Információt hordozó jellemző: amplitúdó (feszültség, áram). Előny: egyszerű, folytonos, nincs kvantálási hiba, kis késleltetés. Hátrány: a zaj és a csillapítás az értéket rontja, A/D átalakító kell. Példa: termoelem erősítővel; messzire 4–20 mA-es áramhurok."],
            ["Digitális jel", "Információt hordozó jellemző: bitsorozat. Előny: a zajtartalékig hibátlan, újraformálható, hibafelismerés és hibajavítás, tárolható. Hátrány: kvantálási hiba, sávszélesség, szinkronizáció, analóg érzékelőhöz A/D átalakító. Példa: A/D kimenete, radarmodul soros kimenete."],
            ["Kvázi digitális jel", "Két szint; az információt hordozó jellemző egy időjellemző: frekvencia, periódusidő, impulzusszélesség, kitöltési tényező, fázis. Előny: zajtűrő (a szint jó marad, az él ideje kissé eltolódhat), számlálóval vagy időzítővel olvasható, A/D nem kell, könnyen leválasztható. Hátrány: mérési idő; 1 s → 1 Hz, 0,1 s → 10 Hz. Példa: TSL235R, PWM, ultrahangos modul visszhangimpulzusa."],
            ["Összehasonlítás, zárás", "Egy mondat: az analógnál a nagyság, a digitálisnál a kód, a kvázi digitálisnál az időzítés visz értéket. Kösd össze a tétel két felét: az ultrahangos modul kimenete kvázi digitális."]
          ]) +
          "<h3>Három rajz, amelyet érdemes fejből tudni</h3>" +
          "<ol><li>Az ultrahangos mérés idődiagramja: trigger, csomag, visszhang, visszhangimpulzus.</li><li>A lézer, a tárgy, a lencse és a képérzékelő háromszöge, b, f, p és D jelöléssel.</li><li>Ugyanaz az érték háromféle jelként, egymás alatt.</li></ol>",
        keyPoints: [
          "Sorrend: ultrahang elve → legkisebb és legnagyobb távolság → lézeres háromszögelés → a hiba oka → három jeltípus.",
          "Minden jeltípushoz mondj információt hordozó jellemzőt, előnyt, hátrányt és példát.",
          "Számpéldák: 200 µs → kb. 3,4 cm; 1 m → 5 mm, 2 m → 20 mm, 5 m → 125 mm.",
          "A lézeres hiba kulcsmondata: messze a folt alig mozdul, ezért a hiba D²-tel nő."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mit mér meg az ultrahangos távolságmérő?", a: "Azt az időt, amely a hang kibocsátása és a visszhang megérkezése között eltelik." },
      { level: "alap", q: "Miért kell kettővel osztani a visszhangos mérésnél?", a: "Mert a hang oda és vissza is megteszi az utat, a távolság ennek a fele." },
      { level: "alap", q: "Hogyan mér távolságot a lézerfolt és egy kamera?", a: "A kamera kicsit arrébbról nézi a foltot. A folt helye a képen a távolságtól függ, ebből számolható a távolság." },
      { level: "alap", q: "Mi hordozza az értéket az analóg jelben?", a: "A jel nagysága, például a feszültség vagy az áram értéke." },
      { level: "alap", q: "Mi hordozza az értéket a digitális jelben?", a: "A bitek kódja. A jelnek két szintje van: 1 és 0." },
      { level: "alap", q: "Miben hasonlít a kvázi digitális jel a digitálishoz, és miben tér el tőle?", a: "Hasonlít: két szintje van. Más: az értéket nem kód, hanem az időzítés hordozza." },
      { level: "alap", q: "Mit tesz a zaj az analóg jellel?", a: "Hozzáadódik, és közvetlenül elrontja a mért értéket." },
      { level: "halado", q: "Sorold fel az ultrahangos mérés lépéseit!", a: "Trigger, 40 kHz-es impulzuscsomag, a kimenet magasra vált, várakozás, a visszhangkor a kimenet alacsonyra vált." },
      { level: "halado", q: "Mi az ultrahangos mérés képlete?", a: "D = t · v / 2, ahol v kb. 343 m/s (20 °C-on). A sebesség függ a hőmérséklettől, a nyomástól és a páratartalomtól." },
      { level: "halado", q: "Miért ultrahangot használunk, nem hallható hangot?", a: "Nem hallható, így nem zavaró, és a nagyobb frekvencia miatt jobban irányítható." },
      { level: "halado", q: "Mi a holtidő az ultrahangos érzékelőnél?", a: "Az az idő, amíg az adó szól és lecseng; ezalatt a visszhang nem különíthető el. A legkisebb távolságot a holtidő (a csomag hossza + a lecsengés) szabja meg; a trigger hosszát is ide szokás sorolni." },
      { level: "halado", q: "Mi korlátozza a legnagyobb ultrahanggal mérhető távolságot?", a: "A maximált mérési idő (időablak), továbbá a hang szétterjedése és elnyelése a levegőben. Rontja a kicsi, puha vagy ferde tárgy is." },
      { level: "halado", q: "Mekkora a visszhangidő 2 cm-ről és 2 m-ről?", a: "Kb. 0,117 ms, illetve kb. 11,7 ms (343 m/s-mal számolva)." },
      { level: "halado", q: "Milyen távolságot mérnek az egyszerű ultrahangos modulok?", a: "A külön adóval és vevővel készültek kb. 2 cm-től néhány méterig, a gyakorlatban inkább 1–2 m-ig." },
      { level: "halado", q: "Mi a geometriai elven működő lézeres mérés két feltétele?", a: "A lézersugár és a kamera tengelye szöget zár be, és a kettő egymáshoz képest rögzített." },
      { level: "halado", q: "Miért kell a lézeres háromszögelőt több ponton kalibrálni?", a: "Mert a folt elmozdulása a képen nem lineáris függvénye a távolságnak." },
      { level: "halado", q: "Mi a strukturált megvilágítás?", a: "Pont helyett mintát, például csíkot vetítünk. A csík magassága a távolságtól függ, a törése a felület alakját mutatja." },
      { level: "halado", q: "Miért kell a termoelem jelét a szenzorhoz közel erősíteni?", a: "Mert gyenge és zajos. Erősítve megy a vezetékre, így az útközben hozzáadódó zaj arányaiban kisebb." },
      { level: "halado", q: "Mi a kvázi digitális jel?", a: "Kétszintű jel, amelyben az információt folytonosan változó időjellemző hordozza: frekvencia, periódusidő, impulzusszélesség, kitöltési tényező vagy fáziskülönbség." },
      { level: "halado", q: "Mi a kitöltési tényező, és mi állandó a PWM-jelben?", a: "A magas szakasz és a periódusidő aránya: t₁ / T. A periódusidő állandó." },
      { level: "halado", q: "Hogyan olvasunk be kvázi digitális jelet?", a: "Számlálóval vagy időzítővel. A/D átalakító nem kell." },
      { level: "halado", q: "Mondj három példát kvázi digitális jelre!", a: "Frekvenciakimenetű fényérzékelő (TSL235R), PWM-jel, az ultrahangos modul visszhangimpulzusa." },
      { level: "intenziv", q: "Hogyan számolható a legkisebb ultrahangos távolság? Mondj példát!", a: "Kb. hangsebesség · holtidő / 2. Például 8 rezgés 40 kHz-en 200 µs, ez legalább kb. 3,4 cm; a lecsengés növeli, külön vevővel kisebb is elérhető." },
      { level: "intenziv", q: "Hogyan hat a levegő hőmérséklete az ultrahangos mérésre?", a: "v ≈ 331,4 + 0,6 · T m/s. 20 °C eltérés kb. 3,5 % távolsághibát okoz, ha nem korrigáljuk." },
      { level: "intenziv", q: "Miért kompromisszum az ultrahang frekvenciája?", a: "Nagyobb frekvencián jobb az irányítás és a felbontás, de a levegő jobban elnyeli, ezért kisebb a hatótáv." },
      { level: "intenziv", q: "Mi a lézeres háromszögelés egyszerűsített képlete?", a: "D = f · b / p. f a fókusztávolság, b a bázistávolság, p a folt helye az érzékelőn." },
      { level: "intenziv", q: "Miért mérhető a távolság akkor is, ha a kamera tengelye párhuzamos a lézersugárral?", a: "Mert a kamera b távolságra van a lézertől, így a folttól a lencsébe jutó sugár szöget zár be a lézersugárral. A párhuzamos elrendezés képlete egyszerűbb; a gyakorlatban a kamera ferdén áll." },
      { level: "intenziv", q: "Hogyan függ a háromszögelés hibája a távolságtól, és miért?", a: "|ΔD| ≈ D² / (f · b) · Δp, a távolság négyzetével nő. Messze ugyanakkora távolságváltozás alig mozdítja a foltot, így egy képpont hibája sokat jelent." },
      { level: "intenziv", q: "Mekkora a hiba 1, 2 és 5 m-en, ha b = 10 cm, f = 10 mm, Δp = 5 µm?", a: "5 mm, 20 mm és 125 mm." },
      { level: "intenziv", q: "Hogyan csökkenthető a háromszögelés hibája, és mi az ára?", a: "Nagyobb bázistávolsággal, nagyobb fókusztávolsággal, finomabb képérzékelővel. Ára: szűkebb mérhető tartomány vagy nagyobb méret." },
      { level: "intenziv", q: "Miért alig nő a távolsággal a futásidős lézermérés hibája?", a: "Mert nagyrészt az időmérés pontosságától függ, nem egy folt helyének leolvasásától." },
      { level: "intenziv", q: "Miért jó a 4–20 mA-es áramhurok?", a: "Az áramot a vezeték ellenállása nem változtatja meg, a 0 mA pedig vezetékszakadást jelez." },
      { level: "intenziv", q: "Mik a digitális átvitel előnyei és hátrányai?", a: "Előny: a zajtartalékig hibátlan, újraformálható, hibafelismerés és hibajavítás, tárolható. Hátrány: kvantálási hiba, sávszélesség- és szinkronizációigény, analóg érzékelőhöz A/D átalakító." },
      { level: "intenziv", q: "Mi a kvázi digitális jel fő hátránya? Mondj számpéldát!", a: "A pontos méréshez idő kell. A frekvencia felbontása 1 / kapuidő: 1 s alatt 1 Hz, 0,1 s alatt 10 Hz." }
    ],

    quiz: [
      { level: "alap", q: "Egy sziklafal visszhangja 2 másodperc múlva ér vissza hozzád. A hang másodpercenként kb. 340 métert tesz meg. Milyen messze van a fal?", options: ["kb. 170 m", "kb. 340 m", "kb. 680 m", "kb. 1020 m"], answer: 1, explain: "A hang 2 s alatt 680 m-t tett meg, de oda-vissza. A távolság ennek a fele, 340 m." },
      { level: "alap", q: "Kamera figyel egy lézerfoltot, kicsit arrébbról, mint ahonnan a lézer világít. Miből derül ki a tárgy távolsága?", options: ["a folt színéből a képen", "a folt fényerejéből a képen", "a folt helyéből a képen", "a folt megjelenésének idejéből"], answer: 2, explain: "Más távolságú tárgyon a kamera más irányban látja a foltot, ezért az máshová esik a képen. A fényerő a tárgy anyagától is függ." },
      { level: "alap", q: "Mi adja meg az értéket egy analóg jelben?", options: ["a feszültség vagy az áram nagysága", "az egymás után érkező bitek kódja", "a két szint közti váltások sűrűsége", "a magas szintű szakasz időtartama"], answer: 0, explain: "Az analóg jelnél a nagyság hordozza az értéket. A bitek kódja a digitális, a sűrűség és az időtartam a kvázi digitális jelre jellemző." },
      { level: "alap", q: "Egy vezetéken csak magas vagy alacsony szint lehet. Minél nagyobb a mért érték, annál tovább marad magas a jel. Milyen jel ez?", options: ["analóg, mert folytonosan változik", "digitális, mert két szintje van", "digitális, mert bitek kódja viszi", "kvázi digitális, mert az idő viszi"], answer: 3, explain: "A két szint önmagában nem dönt. Az számít, mi hordozza az értéket: itt a magas szakasz hossza." },
      { level: "halado", q: "Egy ultrahangos modul visszhangimpulzusa 10 ms hosszú. Milyen messze van a tárgy, ha v = 343 m/s?", options: ["kb. 0,86 m", "kb. 1,72 m", "kb. 3,43 m", "kb. 6,86 m"], answer: 1, explain: "D = 343 · 0,01 / 2 ≈ 1,72 m. A 3,43 m az oda-vissza út." },
      { level: "halado", q: "Mi szól az ultrahang mellett a hallható hanggal szemben?", options: ["gyorsabban terjed, és hangosabb is", "kevésbé nyelődik el a levegőben", "nem zavaró, és jobban irányítható", "nem függ a levegő hőmérsékletétől"], answer: 2, explain: "Nem halljuk, és a nagyobb frekvencia miatt jobban irányítható. A levegő a nagyobb frekvenciájú hangot éppen jobban elnyeli, a sebessége pedig a hőmérséklettől függ." },
      { level: "halado", q: "Miért nem mér egy ultrahangos érzékelő közvetlenül maga előtt?", options: ["mert a visszhang még a holtidő alatt visszaér", "mert a közeli visszhang túl gyenge a vevőnek", "mert a rövid impulzust a vezérlő nem tudja megmérni", "mert a közeli tárgy a hang nagy részét elnyeli"], answer: 0, explain: "Ez a holtidő: ezalatt a visszhang nem különíthető el az érzékelő saját rezgésétől." },
      { level: "halado", q: "Egy ultrahangos érzékelő a falat 2 m-ről jól méri, a helyére akasztott vastag függönyt nem. Mi a valószínű ok?", options: ["a függöny lelassítja a visszavert hangot", "a függöny meghosszabbítja a holtidőt", "a függöny megváltoztatja a hang frekvenciáját", "a függöny elnyeli a hang nagy részét"], answer: 3, explain: "A puha felület hangelnyelő, ezért gyenge a visszhangja. A holtidő az adótól függ, nem a tárgytól." },
      { level: "halado", q: "Melyik feltételnek kell teljesülnie a geometriai elven működő lézeres távolságmérésnél?", options: ["a lézer és a kamera közös tengelyen legyen", "a kamera pontosan mérje a fény futásidejét", "a lézer és a kamera legyen egymáshoz rögzítve", "a tárgy felülete tükörként verje vissza a fényt"], answer: 2, explain: "A rögzített, szöget bezáró elrendezésből számolható a távolság. Közös tengelynél a folt nem mozdulna el a képen, futásidőt pedig ez a módszer nem mér." },
      { level: "halado", q: "Miért kell a lézeres háromszögelő mérőt több ismert távolságon kalibrálni?", options: ["mert a lézer hullámhossza távolabb megváltozik", "mert a folt nem egyenletesen mozdul el a képen", "mert a fény késése közelről nem mérhető", "mert a kamera látószöge mérés közben változik"], answer: 1, explain: "Egyforma távolságlépésekhez nem egyforma elmozdulás tartozik, ezért két pontból nem lehet egyenessel számolni." },
      { level: "halado", q: "Melyik jel kvázi digitális?", options: ["frekvenciakimenetű fényérzékelő jele", "termoelem erősített feszültsége", "A/D átalakító nyolcbites kimenete", "radarmodul soros kimenete"], answer: 0, explain: "Két szintje van, és a frekvencia hordozza az értéket. A termoelem jele analóg, a másik kettő digitális." },
      { level: "halado", q: "Egy PWM-jel periódusideje 2 ms, ebből 0,5 ms-ig magas. Mekkora a kitöltési tényezője?", options: ["50 %", "20 %", "75 %", "25 %"], answer: 3, explain: "0,5 / 2 = 0,25, vagyis 25 %. A 75 % az alacsony szakasz aránya." },
      { level: "intenziv", q: "Egy közös adó-vevő holtideje 1 ms. Mekkora a legkisebb mérhető távolsága?", options: ["kb. 34 cm", "kb. 17 cm", "kb. 8,6 cm", "kb. 3,4 cm"], answer: 1, explain: "Hangsebesség · holtidő / 2 = 343 · 0,001 / 2 ≈ 0,17 m. A 34 cm-ből hiányzik a kettővel osztás, a 3,4 cm a 0,2 ms-os példa eredménye." },
      { level: "intenziv", q: "A levegő 40 °C-os, a műszer viszont a 20 °C-hoz tartozó hangsebességgel számol. Mi lesz a következmény?", options: ["Erősebb a visszhang, ezért nagyobb a hatótáv.", "Gyengébb a visszhang, ezért nem lesz mérési eredmény.", "Hamarabb jön a visszhang, ezért kisebb távolságot mutat.", "Hosszabb a holtidő, ezért a közeli tárgy vész el."], answer: 2, explain: "Melegebb levegőben gyorsabb a hang. A rövidebb időből a műszer kb. 3,5 %-kal kisebb távolságot számol." },
      { level: "intenziv", q: "Az ultrahangos érzékelő frekvenciáját megnöveljük, más nem változik. Mi várható?", options: ["jobb irányítás, de kisebb hatótáv", "gyorsabb terjedés, de több zaj", "gyengébb elnyelés, de szélesebb nyaláb", "kisebb hőfokfüggés, de lassabb mérés"], answer: 0, explain: "A nagyobb frekvencia jobban irányítható, de a levegő jobban elnyeli." },
      { level: "intenziv", q: "Egy háromszögelő lézermérőnél egy képpont leolvasási hiba 1 m-en 5 mm-es távolsághibát ad. Mennyit ad 3 m-en?", options: ["kb. 5 mm", "kb. 15 mm", "kb. 135 mm", "kb. 45 mm"], answer: 3, explain: "A hiba a távolság négyzetével nő: 3² · 5 mm = 45 mm. A 15 mm egyenes arányosságot feltételezne." },
      { level: "intenziv", q: "Mivel csökkenthető a lézeres háromszögelés hibája, ha a távolság adott?", options: ["nagyobb bázistávolsággal", "nagyobb képpontokkal", "rövidebb fókusztávolsággal", "pontosabb időméréssel"], answer: 0, explain: "|ΔD| ≈ D² / (f · b) · Δp: a nagyobb b csökkenti. A nagyobb képpont és a rövidebb fókusz növeli a hibát, időt pedig ez a módszer nem mér." },
      { level: "intenziv", q: "Digitális vonalon a zaj csúcsértéke kisebb a zajtartaléknál. Mi történik a vett adattal?", options: ["A zaj arányában eltér a küldöttől.", "Néhány bitje az ellenkezőjére változik.", "Nagyobb lesz a kvantálási hibája.", "Megegyezik a küldött bitsorozattal."], answer: 3, explain: "A zaj nem viszi át a szintet a küszöbön, ezért minden bit jó marad. A kvantálási hiba már az átalakításkor keletkezett, a vonal nem növeli." },
      { level: "intenziv", q: "Miért érdemes messzire 4–20 mA-es áramként küldeni az analóg jelet?", options: ["mert az áramjelet a gép A/D nélkül olvassa be", "mert az áram a vezeték ellenállásától nem változik", "mert az áramjel kétszintű, így újraformálható", "mert az áramjel kvantálási hibája kisebb"], answer: 1, explain: "Az áram végig ugyanakkora, a feszültségből viszont a vezetéken esik. A jel ettől még analóg: folytonos, és A/D átalakító kell hozzá." },
      { level: "intenziv", q: "Frekvenciakimenetű érzékelő impulzusait 0,1 s-os kapuidővel számoljuk. Mekkora a frekvencia felbontása?", options: ["0,1 Hz", "1 Hz", "10 Hz", "100 Hz"], answer: 2, explain: "A felbontás 1 / kapuidő = 1 / 0,1 s = 10 Hz. 1 Hz-hez 1 s kellene." }
    ],

    sources: [
      "docs/forras/NKXBE1HBNF.md: A1–A3, B6, D1, D4, F4, F10, hibatábla H3, H6, H9, H14, H17",
      "docs/forras/NKXBE1HBNF.md: G7 (K46–K55), G8 (K56–K63) – jóváhagyott tankönyvi pótlás"
    ]
  };
  window.STUDY_TOPICS["03"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
})();

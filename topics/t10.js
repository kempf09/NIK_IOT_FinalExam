/* Topic 10 – CAN bus. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBP1HBNF.md only (E, G5 P42–P52, G6), corrected by H14, H25–H42, H50, H51.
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
  var RJ = /([A-Z0-9%])-([HL]|[a-záéíóöőúüű]{1,4})(?![A-Za-záéíóöőúüű])/g; // applied twice, so that "CAN-H-ra" gets both joiners
  function glue(s) { // keeps "CAN-H-ra" and "5 V" on one line; works on text only, never inside a tag
    return s.split(/(<[^>]*>)/).map(function (p, i) {
      return i % 2 ? p : p.replace(RJ, "$1-\u2060$2").replace(RJ, "$1-\u2060$2").replace(/([A-Z]{3}|s) = (\d)/g, "$1\u00a0=\u00a0$2").replace(/(\d{3}) (?=\d{3})/g, "$1\u00a0").replace(/s \+ n/g, "s\u00a0+\u00a0n").replace(/(\d) (V|Ω|m|µs|bit|bájt|kbit\/s|Mbit\/s)(?![A-Za-záéíóöőúüű])/g, "$1\u00a0$2");
    }).join("");
  }
  function num(x, d) { return x.toFixed(d).replace(".", ","); }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t10w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t10w *{box-sizing:border-box}" +
    ".t10w .t10g{display:grid;gap:8px;margin:8px 0}" +
    ".t10w .t10g2{grid-template-columns:1fr 1fr}" +
    ".t10w .t10g3{grid-template-columns:repeat(3,1fr)}" +
    ".t10w .t10g4{grid-template-columns:repeat(4,1fr)}" +
    ".t10w button{min-height:44px;min-width:44px;padding:6px 4px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t10w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t10w button:disabled{opacity:.45;cursor:default}" +
    ".t10w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t10w .t10box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t10w .t10box p{margin:0 0 4px}" +
    ".t10w .t10note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t10w .t10ok{color:var(--good);font-weight:700}" +
    ".t10w .t10no{color:var(--bad);font-weight:700}" +
    ".t10w label{display:block;font-weight:600;font-size:14px}" +
    ".t10w input{display:block;width:100%;min-height:44px;margin:0;accent-color:var(--accent)}" +
    ".t10w input[type=text]{font:inherit;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:16px;letter-spacing:1px;padding:4px 8px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text)}" +
    ".t10w [hidden]{display:none}";

  function root(el) {
    el.textContent = "";
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t10w" });
    el.appendChild(r);
    return r;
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

  var HC = "var(--sig1)", LC = "var(--sig2)", DC = "var(--sig4)", DOM = "var(--accent)", OFF = "var(--muted)", ON = "var(--text)", BAD = "var(--bad)", GOOD = "var(--good)";
  function RES(x, y, col) { return R(x - 6, y, 12, 28, col || ON, "var(--bg)", 0); } // resistor, 28 high
  function GND(x, y) { return L((x - 10) + "," + y + " " + (x + 10) + "," + y) + L((x - 6) + "," + (y + 4) + " " + (x + 6) + "," + (y + 4)) + L((x - 2) + "," + (y + 8) + " " + (x + 2) + "," + (y + 8)); }
  function TINT(x, y, w, hh, col, op) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" style="fill:' + col + ";opacity:" + op + '"/>'; }
  function steps(bits, x0, w, yR, yD) { // points of a two-level signal: 1 (recessive) at yR, 0 (dominant) at yD
    return bits.map(function (b, i) { var y = b ? yR : yD; return (x0 + i * w) + "," + y + " " + (x0 + (i + 1) * w) + "," + y; }).join(" ");
  }
  function HBUS(y, col) { return L("8," + y + " 332," + y, col, 4); }

  // ---------------------------------------------------------------- figure: many cables or one bus
  function drawBundle() {
    var s = "", P = [[38, 52], [128, 52], [38, 152], [128, 152]], N = ["motor", "ABS", "ajtó", "lámpa"];
    s += T(83, 14, "külön vezetékek", B) + T(256, 14, "közös busz", B);
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) [-3, 3].forEach(function (d) { var k = P[i][0] === P[j][0] ? [d, 0] : P[i][1] === P[j][1] ? [0, d] : [d, d * (P[i][0] < P[j][0] ? -1 : 1)]; s += L((P[i][0] + k[0]) + "," + (P[i][1] + k[1]) + " " + (P[j][0] + k[0]) + "," + (P[j][1] + k[1]), OFF, 1.5); });
    s += L("186,98 328,98", HC, 4) + L("186,108 328,108", LC, 4);
    [[222, 52], [292, 52], [222, 152], [292, 152]].forEach(function (q, i) { var y = q[1] < 100 ? 68 : 136; s += L((q[0] - 6) + "," + y + " " + (q[0] - 6) + ",98", HC) + L((q[0] + 6) + "," + y + " " + (q[0] + 6) + ",108", LC) + DOT(q[0] - 6, 98, HC) + DOT(q[0] + 6, 108, LC) + R(q[0] - 30, q[1] - 16, 60, 32) + T(q[0], q[1] + 5, N[i], B); });
    P.forEach(function (q, i) { s += R(q[0] - 30, q[1] - 16, 60, 32) + T(q[0], q[1] + 5, N[i], B); });
    return svg(176, "Balra négy egység minden párja külön kábellel van összekötve, jobbra ugyanaz a négy egység egyetlen közös vezetékpáron", s);
  }

  // ---------------------------------------------------------------- figure: block diagram of a node
  function drawNode(full) {
    var s = "", n = full ? ["TXD", "RXD"] : ["küldés", "olvasás"];
    s += R(48, 4, 168, 112) + T(132, 22, "mikrovezérlő", B) + T(132, 42, "a program", MUT) + R(60, 58, 144, 44, "var(--accent)") + T(132, 85, "CAN controller", B);
    s += L("104,102 104,158", ON) + HEAD(104, 160, "d") + L("160,160 160,106", ON) + HEAD(160, 104, "u") + T(98, 137, n[0], B, "end") + T(166, 137, n[1], B, "start");
    s += R(48, 160, 168, 44, "var(--accent)") + T(132, 187, "CAN transceiver", B);
    s += L("104,204 104,240", HC, 3) + L("160,204 160,262", LC, 3) + HBUS(240, HC) + HBUS(262, LC) + DOT(104, 240, HC) + DOT(160, 262, LC) + T(8, 232, "CAN-H", B, "start") + T(8, 280, "CAN-L", B, "start") + T(332, 232, "a busz", "", "end");
    (full ? [["keret, CRC,", 74], ["arbitráció,", 91], ["nyugta, hibák", 108], ["TXD: adás", 132], ["RXD: vétel", 149]] : [["a szabályok:", 76], ["ki, mikor, mit", 93]]).concat(full ? [["logikai jel ↔", 178], ["két feszültség", 195]] : [["a feszültségek", 178], ["a vezetéken", 195]]).forEach(function (q) { s += T(224, q[1], q[0], "", "start"); });
    return svg(286, "Egy CAN csomópont blokkvázlata: a mikrovezérlőben a CAN controller, alatta a CAN transceiver, köztük két vonal (" + n.join(" lefelé, ") + " felfelé), alul a CAN-H és a CAN-L buszvezeték", s);
  }

  // ---------------------------------------------------------------- figure: dominant wins
  function drawDom(b) {
    var s = "", low = b.indexOf(0) > -1, c = low ? DOM : OFF;
    b.forEach(function (v, i) {
      var x = 58 + i * 106;
      s += R(x - 48, 6, 96, 50, v ? OFF : DOM, "", 8, v ? 2 : 3) + T(x, 26, "ABC"[i] + " csomópont", B) + T(x, 45, "küld: " + v);
      s += v ? L(x + ",56 " + x + ",100", OFF, 2, "stroke-dasharray:4 4;") + T(x + 8, 82, "elengedi", MUT, "start") : L(x + ",56 " + x + ",92", DOM, 4) + HEAD(x, 100, "d", DOM) + T(x + 8, 82, "hajtja", B, "start");
    });
    s += '<rect x="10" y="100" width="320" height="38" rx="6" style="fill:' + (low ? DOM : "var(--surface)") + ";stroke:" + c + ';stroke-width:2"/>' + T(170, 124, low ? "a busz: 0, domináns" : "a busz: 1, recesszív", B + (low ? "fill:var(--surface);" : ""));
    return svg(144, "Három csomópont küldött bitje: A " + b[0] + ", B " + b[1] + ", C " + b[2] + ". A busz állapota: " + (low ? "0, domináns" : "1, recesszív"), s);
  }

  // ---------------------------------------------------------------- figure: wired AND model with three transistors
  function NFET(x, y, c) { // drain at y-30, source at y+30, gate at x-38
    return L((x - 22) + "," + (y - 16) + " " + (x - 22) + "," + (y + 16), c, 3) + [-13, 0, 13].map(function (d) { return L((x - 16) + "," + (y + d - 5) + " " + (x - 16) + "," + (y + d + 5), c, 3); }).join("") + L(x + "," + (y - 30) + " " + x + "," + (y - 13) + " " + (x - 16) + "," + (y - 13), c) + L((x - 16) + "," + (y + 13) + " " + x + "," + (y + 13) + " " + x + "," + (y + 30), c) + L((x - 38) + "," + y + " " + (x - 22) + "," + y, c) + L((x - 10) + "," + y + " " + x + "," + y + " " + x + "," + (y + 13), c, 1.5) + HEAD(x - 14, y, "l", c);
  }
  function drawAnd(b) {
    var low = b.indexOf(0) > -1, c = low ? DOM : OFF, s = T(14, 14, "táp", "", "start") + L("14,22 54,22", ON, 3) + L("34,22 34,34") + RES(34, 34) + L("34,62 34,76") + T(46, 53, "felhúzó", "", "start") + L("34,76 332,76", c, 4) + DOT(34, 76, c) + T(332, 66, "közös vonal: " + (low ? "0, domináns" : "1, recesszív"), B, "end");
    b.forEach(function (v, i) {
      var x = 122 + i * 92, k = v ? OFF : DOM;
      s += L(x + ",76 " + x + ",90", k) + DOT(x, 76, k) + NFET(x, 120, k) + L(x + ",150 " + x + ",156", k) + GND(x, 156) + T(x - 42, 108, "ABC"[i], B) + T(x - 14, 186, "küld: " + v, B) + T(x - 14, 203, v ? "nem vezet" : "vezet", v ? MUT : "");
    });
    return svg(208, "Szemléltető modell: közös vonal felhúzó ellenállással és három tranzisztorral. A küldött bitek: " + b.join(", ") + ". A vonal: " + (low ? "0, domináns" : "1, recesszív"), s);
  }

  // ---------------------------------------------------------------- figure: waveforms on one time axis
  function wob(t) { return 0.6 * Math.sin(t * 5.1) + 0.4 * Math.sin(t * 11.7 + 1); } // between -1 and 1
  function sample(bits, amp, both, t) { // t in bit times: voltages and difference at one moment
    var s = bits[Math.min(bits.length - 1, Math.floor(t))] ? 0 : 1, n = amp * wob(t);
    return { h: 2.5 + s + n, l: 2.5 - s + (both ? n : 0) };
  }
  function drawWave(bits, amp, both) {
    var x0 = 54, w = 280 / bits.length, s = "", a = amp > 0, ph = "", pl = "", pd = "";
    var yc = a ? 176 : 150, yd = yc + (a ? 118 : 102), hh = yd + (a ? 30 : 12); // yc: 0.5 V (1.5 V without noise) of the middle panel, yd: 0 V of the difference
    function Y(v) { return a ? yc - (v - 0.5) * 24 : yc - (v - 1.5) * 28; }
    function D(v) { return yd - v * (a ? 22 : 26); }
    bits.forEach(function (b, i) { var x = x0 + i * w; if (!b) s += TINT(x, 4, w, hh - 8, DOM, 0.13); s += L(x + ",4 " + x + "," + (hh - 4), "var(--border)", 1) + T(x + w / 2, 16, b, B); });
    s += T(50, 16, "bit", B, "end") + T(50, 32, "5 V", MUT, "end") + T(50, 56, "0 V", MUT, "end") + L(steps(bits, x0, w, 27, 52), ON, 2.5);
    s += T(50, Y(3.5) - 3, "CAN-H", B + "fill:" + HC + ";", "end") + T(50, Y(3.5) + 11, "3,5 V", MUT, "end") + T(50, Y(2.5) + 6, "2,5 V", MUT, "end") + T(50, Y(1.5) + 3, "1,5 V", MUT, "end") + T(50, Y(1.5) + 17, "CAN-L", B + "fill:" + LC + ";", "end");
    [3.5, 2.5, 1.5].forEach(function (v) { s += L(x0 + "," + Y(v) + " 334," + Y(v), "var(--border)", 1, "stroke-dasharray:3 3;"); });
    bits.forEach(function (b, i) {
      for (var k = 0; k <= 12; k++) { // the last sample of a bit still belongs to it, so the edges are vertical and aligned
        var t = i + Math.min(k / 12, 0.9999), q = sample(bits, amp, both, t), x = (x0 + (i + k / 12) * w).toFixed(1);
        ph += x + "," + Y(q.h).toFixed(1) + " "; pl += x + "," + Y(q.l).toFixed(1) + " "; pd += x + "," + D(q.h - q.l).toFixed(1) + " ";
      }
    });
    s += L(pl.trim(), LC, 2.5) + L(ph.trim(), HC, 2.5, bits.indexOf(1) > -1 && !a ? "stroke-dasharray:7 4;" : "");
    s += L(x0 + "," + D(0) + " 334," + D(0), "var(--border)", 1, "stroke-dasharray:3 3;") + L(x0 + "," + D(2) + " 334," + D(2), "var(--border)", 1, "stroke-dasharray:3 3;");
    s += T(50, D(2) - 16, "különb-", B + "fill:" + DC + ";", "end") + T(50, D(2) - 3, "ség", B + "fill:" + DC + ";", "end") + T(50, D(2) + 11, "2 V", MUT, "end") + T(50, D(0) + 5, "0 V", MUT, "end") + L(pd.trim(), DC, 3);
    return svg(hh, "Jelalakok közös időtengelyen a " + bits.join("") + " bitsorozatra: logikai jel, CAN-H és CAN-L, alul a két vezeték különbsége. Domináns bitnél CAN-H 3,5 V, CAN-L 1,5 V, a különbség 2 V; recesszívnél mindkettő 2,5 V, a különbség 0 V", s);
  }

  // ---------------------------------------------------------------- figure: bus line with terminations
  function drawBus(o) {
    var s = HBUS(84, HC) + HBUS(112, LC);
    [["motor", 64], ["váltó", 130], ["ABS", 210], ["lámpa", 276]].forEach(function (q) { s += L((q[1] - 8) + ",38 " + (q[1] - 8) + ",84", HC) + L((q[1] + 8) + ",38 " + (q[1] + 8) + ",112", LC) + DOT(q[1] - 8, 84, HC) + DOT(q[1] + 8, 112, LC) + R(q[1] - 30, 6, 60, 32) + T(q[1], 27, q[0], B); });
    s += T(170, 78, "CAN-H", B + "fill:" + HC + ";") + T(170, 128, "CAN-L", B + "fill:" + LC + ";") + T(170, 58, "leágazás", MUT);
    [[14, o.l, "start", 4], [326, o.r, "end", 336]].forEach(function (q) { s += q[1] ? RES(q[0], 84) + T(q[3], 138, "120 Ω", B, q[2]) : '<ellipse cx="' + q[0] + '" cy="98" rx="12" ry="22" style="fill:none;stroke:var(--bad);stroke-width:2;stroke-dasharray:4 3"/>' + T(q[3], 138, "nyitott vég", "", q[2]); });
    s += L("14,152 326,152", ON, 1.5) + HEAD(8, 152, "l") + HEAD(332, 152, "r") + T(170, 169, o.len || "a busz hossza", B);
    if (o.wave) { // schematic received signal: the more open ends, the more ringing
      var n = (o.l ? 0 : 1) + (o.r ? 0 : 1), p = "", bits = [1, 0, 1, 0, 0, 1];
      s += T(8, 196, n ? "vett jel (vázlat): torz" : "vett jel (vázlat): tiszta", B, "start");
      bits.forEach(function (b, i) { for (var k = 0; k <= 24; k++) { var ch = i && bits[i - 1] !== b ? (b ? 1 : -1) * n * 8 * Math.exp(-k / 7) * Math.cos(k * 0.9) : 0; p += (8 + (i + k / 24) * 54).toFixed(1) + "," + ((b ? 226 : 252) - ch).toFixed(1) + " "; } });
      s += L(p.trim(), n ? BAD : GOOD, 2.5);
    }
    return svg(o.wave ? 274 : 174, "Vonalas busz négy csomóponttal, rövid leágazásokkal. Bal vég: " + (o.l ? "120 ohmos ellenállás" : "nyitott") + ", jobb vég: " + (o.r ? "120 ohmos ellenállás" : "nyitott") + (o.len ? ". " + o.len : ""), s);
  }

  // ---------------------------------------------------------------- figure: the message as a labelled envelope
  function drawEnvelope() {
    var s = L("10,34 170,6 330,34", OFF) + R(10, 34, 320, 104, OFF, "", 6);
    [["azonosító:", "motorhőmérséklet", 54], ["adat:", "90 °C", 76], ["ellenőrző szám:", "0110 1011 …", 98], ["nyugta:", "volt, aki hibátlanul vette", 120]].forEach(function (q) { s += T(120, q[2] + 4, q[0], B, "end") + T(128, q[2] + 4, q[1], "", "start"); });
    [["kezdés", 2, 48], ["azonosító", 52, 66], ["adat", 120, 50], ["ellenőrzés", 172, 70], ["nyugta", 244, 48], ["vége", 294, 44]].forEach(function (q, i) { s += R(q[1], 154, q[2], 30, i === 1 ? HC : OFF, "", 4) + T(q[1] + q[2] / 2, 174, q[0], i > 0 && i < 5 ? "" : MUT); });
    return svg(190, "Egy CAN üzenet mint felcímkézett boríték: azonosító, adat, ellenőrző szám és nyugta. Alatta a részek sorrendje: kezdés, azonosító, adat, ellenőrzés, nyugta, vége", s);
  }

  // ---------------------------------------------------------------- figures: the frame and its identifier fields
  // name, long name, bits, level pattern: d dominant, r recessive, v varies
  var FIELDS = [["SOF", 30, "1"], ["ARB.", 58, ""], ["VEZ.", 44, "6"], ["ADAT", 54, "0–64"], ["CRC", 44, "15+1"], ["ACK", 40, "1+1"], ["EOF", 34, "7"], ["IFS", 32, "3"]];
  function cells(ext, rtr) { // the arbitration and the control field bit by bit: name, width, bits, value, is control
    return ext ? [["ID", 56, 11, "0/1"], ["SRR", 40, 1, "1"], ["IDE", 38, 1, "1"], ["ID", 62, 18, "0/1"], ["RTR", 40, 1, rtr ? "1" : "0"], ["r1", 26, 1, "0", 1], ["r0", 26, 1, "0", 1], ["DLC", 48, 4, "0–8", 1]]
      : [["ID", 112, 11, "0/1"], ["RTR", 50, 1, rtr ? "1" : "0"], ["IDE", 50, 1, "0", 1], ["r0", 44, 1, "0", 1], ["DLC", 80, 4, "0–8", 1]];
  }
  function drawCells(y, ext, rtr, sel) { // 88 high
    var x = 2, c = cells(ext, rtr), arb = 0, s = "";
    c.forEach(function (q) {
      var col = q[4] ? LC : HC, hot = sel === undefined || (sel === 2) === !!q[4];
      if (!q[4]) arb += q[1];
      s += '<g style="opacity:' + (hot ? 1 : 0.45) + '">' + R(x, y + 20, q[1], 46, col, "", 0) + T(x + q[1] / 2, y + 37, q[0], B) + T(x + q[1] / 2, y + 56, q[2]) + T(x + q[1] / 2, y + 82, q[3], MUT) + "</g>"; x += q[1];
    });
    return T(2, y + 13, "arbitrációs mező: " + (ext ? 32 : 12), B + "fill:" + HC + ";", "start") + T(338, y + 13, "vezérlőmező: 6", B + "fill:" + LC + ";", "end") + s;
  }
  function drawFrame(ext, rtr, sel, det) {
    var x = 2, s = "", hi = "", px = [];
    FIELDS.forEach(function (f, i) {
      var n = i === 1 ? (ext ? "32" : "12") : i === 3 && rtr ? "0" : f[2], w = f[1], on = sel === i, c = i === 1 ? HC : i === 2 ? LC : OFF, op = i === 3 && rtr ? 0.4 : 1;
      px.push(x);
      s += '<g style="opacity:' + op + '">' + R(x, 4, w, 46, on ? "var(--accent)" : c, on ? "var(--bg)" : "", 0, on ? 4 : 2) + T(x + w / 2, 22, f[0], B) + T(x + w / 2, 41, n) + "</g>";
      function lev(a, b, k) { return k === "v" ? TINT(a, 62, b - a, 22, OFF, 0.25) + L(a + ",62 " + b + ",62", OFF, 1.5) + L(a + ",84 " + b + ",84", OFF, 1.5) : L(a + "," + (k === "r" ? 62 : 84) + " " + b + "," + (k === "r" ? 62 : 84), ON, 3); }
      if (i === 0) s += lev(x, x + w, "d");
      else if (i < 4) s += i === 3 && rtr ? "" : lev(x, x + w, "v");
      else if (i === 4) s += lev(x, x + w - 12, "v") + lev(x + w - 12, x + w, "r");
      else if (i === 5) s += L(x + ",62 " + x + ",84", ON, 3) + lev(x, x + w / 2, "d") + L((x + w / 2) + ",62 " + (x + w / 2) + ",84", ON, 3) + lev(x + w / 2, x + w, "r");
      else s += lev(x, x + w, "r");
      x += w;
    });
    if (sel > -1) hi = HEAD(px[sel] + FIELDS[sel][1] / 2, 52, "u", "var(--accent)");
    if (det) s += L(px[1] + ",90 2,103", HC, 1, "stroke-dasharray:3 3;") + L(px[3] + ",90 338,103", LC, 1, "stroke-dasharray:3 3;") + drawCells(104, ext, rtr, sel === 1 || sel === 2 ? sel : undefined);
    return svg(det ? 192 : 92, (ext ? "Kiterjesztett" : "Szabványos") + (rtr ? " adatkérő keret" : " adatkeret") + " mezői és bitszámai: SOF 1, arbitrációs mező " + (ext ? 32 : 12) + ", vezérlőmező 6, adatmező " + (rtr ? "nincs" : "0–64") + ", CRC 15+1, ACK 1+1, EOF 7, utána IFS 3", s + hi);
  }
  function drawIds() { return svg(222, "Szabványos keret: 11 bites azonosító, RTR, majd IDE = 0, r0, DLC. Kiterjesztett keret: 11 bit, SRR = 1, IDE = 1, 18 bit, RTR, majd r1, r0, DLC", T(2, 14, "szabványos (11 bit)", B, "start") + drawCells(16, false, false) + T(2, 128, "kiterjesztett (11 + 18 = 29 bit)", B, "start") + drawCells(130, true, false)); }

  // ---------------------------------------------------------------- figure: arbitration
  function arbSim(ids, k) { // first k bits: SOF, then the identifier from bit 10 down to bit 0
    var bits = ids.map(function (q) { return [0].concat(q.split("").map(Number)); }), lost = ids.map(function () { return -1; }), bus = [];
    for (var p = 0; p < k; p++) {
      var b = 1;
      bits.forEach(function (q, i) { if (lost[i] < 0 && !q[p]) b = 0; });
      bus.push(b);
      bits.forEach(function (q, i) { if (lost[i] < 0 && q[p] && !b) lost[i] = p; });
    }
    return { bits: bits, lost: lost, bus: bus };
  }
  function drawArb(ids, k, still) { // still: finished picture, no current bit marked
    var q = arbSim(ids, k), x0 = 38, w = 25, s = "", ys = [24, 68, 112, 160];
    for (var i = 0; i < 12; i++) s += T(x0 + (i + 0.5) * w, 14, i ? 11 - i : "S", MUT);
    if (k && !still) s += TINT(x0 + (k - 1) * w, 2, w, 204, "var(--accent)", 0.16);
    ids.forEach(function (id, r) {
      var y = ys[r], l = q.lost[r], n = l < 0 ? k : l + 1;
      s += T(6, y + 24, "ABC"[r], B + "font-size:15px;", "start") + L("4," + (y + 41) + " 338," + (y + 41), "var(--border)", 1);
      for (var p = 0; p < n; p++) s += T(x0 + (p + 0.5) * w, y + 13, q.bits[r][p], B + (p === l ? "fill:var(--bad);" : ""));
      if (n) s += L(steps(q.bits[r].slice(0, n), x0, w, y + 19, y + 35), HC, 2.5);
      if (l > -1) s += TINT(x0 + l * w, y, w, 39, BAD, 0.18) + (l + 1 < k ? L((x0 + (l + 1) * w) + "," + (y + 19) + " " + (x0 + k * w) + "," + (y + 19), OFF, 2, "stroke-dasharray:4 4;") : "") + (k - l > 2 ? T(x0 + (l + 1) * w + 4, y + 13, "vevő", MUT, "start") : "");
    });
    s += T(4, ys[3] + 24, "busz", B, "start");
    for (var j = 0; j < k; j++) s += T(x0 + (j + 0.5) * w, ys[3] + 13, q.bus[j], B);
    if (k) s += L(steps(q.bus, x0, w, ys[3] + 19, ys[3] + 35), DC, 3);
    return svg(204, "Arbitráció: az A, a B és a C csomópont bitjei és a busz, " + k + " bit után. S a keretkezdő bit, 10 a legnagyobb helyi értékű azonosítóbit", s);
  }

  // ---------------------------------------------------------------- figure: ACK slot
  function drawAck() {
    var s = "", x0 = 54, w = 42, N = [["CRC", "vége"], ["elvá-", "lasztó"], ["ACK-", "rés"], ["elvá-", "lasztó"], ["EOF", "eleje"], ["", ""]];
    s += TINT(x0 + 2 * w, 0, w, 166, "var(--accent)", 0.16);
    N.forEach(function (q, i) { s += T(x0 + (i + 0.5) * w, 14, q[0], i === 2 ? B : MUT) + T(x0 + (i + 0.5) * w, 30, q[1], i === 2 ? B : MUT); });
    [["adó", [1, 1, 1, 1, 1], HC], ["vevő", [1, 1, 0, 1, 1], LC], ["busz", [1, 1, 0, 1, 1], DC]].forEach(function (q, r) {
      var y = 44 + r * 42;
      s += T(50, y + 20, q[0], B, "end") + (r !== 1 ? TINT(x0, y + 4, w, 26, OFF, 0.25) + L(x0 + "," + (y + 4) + " " + (x0 + w) + "," + (y + 4), OFF, 1.5) + L(x0 + "," + (y + 30) + " " + (x0 + w) + "," + (y + 30), OFF, 1.5) + L(steps(q[1].slice(1), x0 + w, w, y + 4, y + 30), q[2], 3) : L(steps(q[1], x0, w, y + 4, y + 30), q[2], 3));
      q[1].forEach(function (b, i) { if (i) s += T(x0 + (i + 0.5) * w, b ? y + 20 : y + 24, b, b ? MUT : B); });
      s += T(x0 + 5 * w + 6, y + 20, ["elenged", "0-ra húz", "domináns"][r], "", "start");
    });
    return svg(168, "A nyugtázás: az ACK-résben az adó recesszívet küld, a hibátlanul vevő csomópont dominánst, ezért a busz domináns. Előtte és utána recesszív elválasztó van", s);
  }

  // ---------------------------------------------------------------- figure: bit stuffing
  function stuff(bits) { // sender: [bit, is it stuffed]
    var o = [], run = 0, last = -1;
    bits.forEach(function (b) { run = b === last ? run + 1 : 1; last = b; o.push([b, 0]); if (run === 5) { last = 1 - b; run = 1; o.push([last, 1]); } });
    return o;
  }
  function unstuff(bits) { // receiver: kind 0 data, 1 stuffed, 2 error; stops at the sixth equal bit
    var o = [], run = 0, last = -1, i;
    for (i = 0; i < bits.length; i++) {
      var b = bits[i];
      if (run === 5) { if (b === last) { o.push([b, 2]); break; } o.push([b, 1]); last = b; run = 1; continue; }
      run = b === last ? run + 1 : 1; last = b; o.push([b, 0]);
    }
    return o;
  }
  function plain(o) { return o.filter(function (q) { return !q[1]; }); }
  function drawStuff(rows) { // rows: [caption, cells]; stuffed bits are filled, the error bit is red
    var n = Math.max.apply(null, rows.map(function (r) { return r[1].length; })), w = Math.min(20, 334 / Math.max(1, n)), s = "";
    rows.forEach(function (r, i) {
      var y = i * 52;
      s += T(3, y + 14, r[0], B, "start");
      r[1].forEach(function (q, k) { var x = 3 + k * w, c = q[1] === 2 ? BAD : DOM; s += '<rect x="' + x.toFixed(1) + '" y="' + (y + 20) + '" width="' + w.toFixed(1) + '" height="24" style="fill:' + (q[1] ? c : "var(--surface)") + ';stroke:var(--muted);stroke-width:1"/>' + T((x + w / 2).toFixed(1), y + 37, q[0], q[1] ? B + "fill:var(--surface);" : ""); });
      if (!r[1].length) s += T(3, y + 37, "üres", MUT, "start");
    });
    return svg(rows.length * 52 - 4, rows.map(function (r) { return r[0] + ": " + r[1].map(function (q) { return q[0]; }).join(""); }).join(". "), s);
  }

  // ---------------------------------------------------------------- figures: error frame and overload frame
  function drawEF(over) { // the frame as seen on the bus
    var S = over ? [["EOF", "vége", 44, "r"], ["jelző", "6", 66, "d"], ["válasz", "0–6", 58, "m"], ["elválasztó", "8", 78, "r"], ["IFS", "3", 38, "r"], ["új keret", "", 52, "n"]] : [["keret", "hibáig", 44, "v"], ["hibajelző", "6", 66, "d"], ["válasz", "0–6", 58, "m"], ["elválasztó", "8", 78, "r"], ["IFS", "3", 38, "r"], ["újra", "", 52, "n"]];
    var x = 2, s = "", prev = 0, R1 = 58, D1 = 84;
    S.forEach(function (q, i) {
      var w = q[2], hot = i > 0 && i < 4, e = x + w;
      s += T(x + w / 2, 14, q[0], hot ? B : MUT) + T(x + w / 2, 32, q[1] + (/^[0-9]/.test(q[1]) ? " bit" : ""), hot ? "" : MUT);
      if (hot) s += TINT(x, 40, w, 58, over ? LC : BAD, 0.13);
      if (q[3] === "v") s += TINT(x, R1, w, D1 - R1, OFF, 0.25) + L(x + "," + R1 + " " + e + "," + R1, OFF, 1.5) + L(x + "," + D1 + " " + e + "," + D1, OFF, 1.5);
      if (q[3] === "r") s += L((prev ? x + "," + D1 + " " : "") + x + "," + R1 + " " + e + "," + R1, ON, 3);
      if (q[3] === "d") s += L(x + "," + R1 + " " + x + "," + D1 + " " + e + "," + D1, ON, 3);
      if (q[3] === "m") s += L(x + "," + D1 + " " + e + "," + D1, ON, 3, "stroke-dasharray:6 4;");
      if (q[3] === "n") s += L(x + "," + R1 + " " + x + "," + D1 + " " + (x + 12) + "," + D1, ON, 3) + T(x + 16, D1, "SOF", MUT, "start");
      prev = q[3] === "m";
      x = e;
    });
    s += L("46,104 46,110 170,110 170,104", ON, 1.5) + T(108, 125, "6–12 domináns", B) + T(209, 125, "8 recesszív", B, "middle");
    return svg(130, (over ? "Túlterhelési keret az EOF után, az IFS alatt" : "Hibakeret: a megszakadt keret után") + ": 6 domináns jelző, 0–6 domináns válasz, 8 recesszív elválasztó, 3 bit IFS, utána " + (over ? "az új keret" : "a keret újraküldése"), s);
  }
  // rows: name, sent bits before the flag, own flag delay (-1: none); bus bits before the flag; mark: column where the error shows
  var ERR = {
    bit: { n: "bithiba", pre: [1, 0, 1, 1], mark: 3, rows: [["adó (0-t küld, 1-et lát)", [1, 0, 1, 0], 0], ["vevők", [1, 1, 1, 1], 6]] },
    stuff: { n: "bitbeszúrási hiba", pre: [0, 0, 0, 0, 0, 0], mark: 5, rows: [["adó (a 6. bit nála 1 volt)", [0, 0, 0, 0, 0, 1], 0], ["vevők", [1, 1, 1, 1, 1, 1], 0]] },
    crc: { n: "CRC-hiba", pre: [1, 0, 1], mark: 0, rows: [["adó", [1, 1, 1], 1], ["A vevő (más CRC-t számolt)", [1, 1, 1], 0], ["B vevő (jól vette)", [1, 0, 1], 1]] },
    ack: { n: "ACK-hiba", pre: [1, 1], mark: 1, rows: [["adó (nem lát nyugtát)", [1, 1], 0]] },
    form: { n: "formai hiba", pre: [0], mark: 0, rows: [["adó (1-et küldött)", [1], 0], ["vevők", [1], 0]] }
  };
  function errBits(k) { // full bit rows until the end of the IFS
    var e = ERR[k], p = e.pre.length, d = Math.max.apply(null, e.rows.map(function (r) { return r[2]; })) + 6, n = p + d + 11, i;
    var rows = e.rows.map(function (r) { var o = r[1].slice(); for (i = 0; i < d + 11; i++) o.push(i >= r[2] && i < r[2] + 6 ? 0 : 1); return o; });
    var bus = e.pre.slice();
    for (i = p; i < n; i++) bus.push(rows.some(function (o) { return !o[i]; }) ? 0 : 1);
    return { p: p, d: d, n: n, rows: rows, bus: bus };
  }
  function drawErr(k) {
    var e = ERR[k], q = errBits(k), x0 = 4, w = 332 / q.n, s = "", y = 20, end = 20 + e.rows.length * 46 + 46;
    s += TINT(x0 + e.mark * w, 18, w, end - 18, BAD, 0.3) + T(x0, 13, "piros: itt derül ki a hiba (" + { bit: "adatbit", stuff: "6. azonos bit", crc: "CRC-elválasztó", ack: "ACK-rés", form: "CRC-elválasztó" }[k] + ")", "fill:var(--bad);", "start");
    e.rows.concat([["busz"]]).forEach(function (r, i) {
      var b = i < e.rows.length ? q.rows[i] : q.bus, last = i === e.rows.length, c = last ? DC : HC;
      s += T(x0 + 2, y + 13, r[0], B, "start") + L(steps(b, x0, w, y + 20, y + 38), c, last ? 3 : 2.5);
      if (!last) s += TINT((x0 + (q.p + r[2]) * w).toFixed(1), y + 18, (6 * w).toFixed(1), 22, DOM, 0.3);
      y += 46;
    });
    [[q.p, q.d, q.d + " D"], [q.p + q.d, 8, "8 R"], [q.p + q.d + 8, 3, "IFS"]].forEach(function (g) { var a = x0 + g[0] * w + 1, z = a + g[1] * w - 2; s += L(a.toFixed(1) + "," + (y + 2) + " " + a.toFixed(1) + "," + (y + 7) + " " + z.toFixed(1) + "," + (y + 7) + " " + z.toFixed(1) + "," + (y + 2), ON, 1.5) + T(((a + z) / 2).toFixed(1), y + 22, g[2], B); });
    return svg(y + 28, e.n + ": a buszon " + q.d + " domináns bit, majd 8 recesszív elválasztó és 3 bit IFS", s);
  }
  function drawFlags() {
    var s = "", w = 20;
    [["aktív hibajelző: 6 domináns bit", 0, 0], ["passzív hibajelző: 6 recesszív bit", 1, 56]].forEach(function (q) { s += T(4, q[2] + 14, q[1] ? q[0] : q[0], B, "start") + TINT(4 + 3 * w, q[2] + 20, 6 * w, 26, q[1] ? OFF : BAD, 0.2) + L(steps([1, 1, 1, q[1], q[1], q[1], q[1], q[1], q[1], 1, 1, 1, 1, 1, 1, 1, 1], 0 + 4, w * 0.98, q[2] + 24, q[2] + 42), ON, 3); });
    return svg(106, "Az aktív hibajelző 6 domináns bit, a passzív hibajelző 6 recesszív bit, ez a recesszív buszon nem látszik", s);
  }

  // ---------------------------------------------------------------- figure: error states
  function stOf(t, r) { return t > 255 ? 2 : t > 127 || r > 127 ? 1 : 0; }
  var STN = ["hibaaktív", "hibapasszív", "bus-off"];
  function drawStates(st) {
    var c = [GOOD, "var(--warn)", BAD], s = "";
    [[4, 40, "hibaaktív", "teljes jogú"], [222, 40, "hibapasszív", "korlátozott"], [113, 146, "bus-off", "leválasztott"]].forEach(function (q, i) { s += '<rect x="' + q[0] + '" y="' + q[1] + '" width="114" height="50" rx="10" style="fill:' + c[i] + ";fill-opacity:" + (st === i ? 0.35 : 0.07) + ";stroke:" + c[i] + ";stroke-width:" + (st === i ? 4 : 1.5) + '"/>' + T(q[0] + 57, q[1] + 22, q[2], B + "font-size:15px;") + T(q[0] + 57, q[1] + 40, q[3]); });
    s += L("118,54 214,54") + HEAD(222, 54, "r") + L("222,76 126,76") + HEAD(118, 76, "l") + L("279,90 279,171 235,171") + HEAD(227, 171, "l") + L("113,171 61,171 61,98") + HEAD(61, 90, "u");
    s += T(170, 14, "TEC &gt; 127 vagy REC &gt; 127", B) + L("170,20 170,48", OFF, 1, "stroke-dasharray:3 3;") + T(170, 98, "TEC ≤ 127", B) + T(170, 114, "és REC ≤ 127", B) + T(286, 128, "TEC", B, "start") + T(286, 144, "&gt; 255", B, "start") + T(4, 214, "újrainicializálás, majd 128 × 11 recesszív bit", "", "start") + L("61,172 61,201", OFF, 1, "stroke-dasharray:3 3;");
    return svg(220, "Hibaállapotok: hibaaktív, hibapasszív, bus-off" + (st === undefined ? "" : ". Most: " + STN[st]), s);
  }
  function drawBars(t, r) {
    var s = "", k = 280 / 256;
    [["TEC", t, 6], ["REC", r, 40]].forEach(function (q) { s += T(4, q[2] + 18, q[0], B, "start") + '<rect x="40" y="' + q[2] + '" width="280" height="24" style="fill:var(--surface);stroke:var(--muted)"/>' + TINT(40, q[2], (Math.min(256, q[1]) * k).toFixed(1), 24, q[1] > 255 ? BAD : q[1] > 127 ? "var(--warn)" : GOOD, 0.6) + T(180 + (q[1] > 127 ? -40 : 40), q[2] + 17, q[1], B); });
    return svg(88, "TEC: " + t + ", REC: " + r, s + L((40 + 128 * k) + ",2 " + (40 + 128 * k) + ",68", ON, 1.5, "stroke-dasharray:4 3;") + T(40 + 128 * k, 83, "128", MUT) + T(320, 83, "256", MUT) + T(40, 83, "0", MUT));
  }

  // ---------------------------------------------------------------- figure: why the length limits the speed
  function drawTrip() {
    var s = R(4, 22, 62, 40) + T(35, 47, "A", B) + R(274, 22, 62, 40) + T(305, 47, "B", B) + L("66,34 264,34", HC, 3) + HEAD(272, 34, "r", HC) + L("274,54 76,54", LC, 3) + HEAD(68, 54, "l", LC) + T(170, 26, "A bitje elindul és odaér", B) + T(170, 72, "B bitje (0) visszaér", B);
    s += T(4, 96, "egy bit ideje A-nál", B, "start") + R(4, 104, 332, 30, ON, "", 0) + TINT(5, 105, 118, 28, HC, 0.35) + TINT(123, 105, 118, 28, LC, 0.35) + T(64, 124, "oda", B) + T(182, 124, "vissza", B) + T(288, 124, "leolvasás", B);
    return svg(138, "Az A csomópont bitje eljut a legtávolabbi B csomópontig, és B bitje vissza is ér, még mielőtt A a bitet leolvassa", s);
  }

  // ---------------------------------------------------------------- interactive figures
  function frame(el, ctx, o) { // picture on top, controls, status box, note; o.draw() returns [svg, html]
    var r = root(el), pic = h("div"), box = h("div", { class: "t10box", "aria-live": "polite" });
    r.appendChild(pic);
    o.controls.forEach(function (c) { r.appendChild(c); });
    r.appendChild(box);
    (o.after || []).forEach(function (c) { r.appendChild(c); });
    if (o.note) r.appendChild(h("p", { class: "t10note", text: o.note }));
    return function () { var q = o.draw(); pic.innerHTML = q[0]; box.innerHTML = glue(q[1]); };
  }
  function grid(cols, kids) { return h("div", { class: "t10g" + (cols > 1 ? " t10g" + cols : "") }, kids); }
  function slider(ctx, min, max, step, val, name, cb) { // the label text is set by the caller
    var t = h("span"), i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": name, oninput: function () { touch(ctx); cb(); } });
    return { el: h("label", {}, [t, i]), t: t, i: i, v: function () { return +i.value; } };
  }
  var OK = '<span class="t10ok">', NO = '<span class="t10no">', E = "</span>";
  function az(n) { return (n === "A" ? "az " : "a ") + n; }
  function andList(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " és " + a[a.length - 1]; }

  // 1. two wires, noise and the difference
  function diffWidget(el, ctx) {
    var bits = [1, 0, 1, 1, 0, 0, 1, 0], both = true, n = slider(ctx, 0, 1, 0.1, 0.5, "A zaj nagysága voltban", paint);
    var bb = bits.map(function (x, i) { return btn("", function () { touch(ctx); bits[i] ^= 1; paint(); }); });
    var b1 = btn("Mindkét érre egyformán hat", function () { touch(ctx); both = true; paint(); }), b2 = btn("Csak a CAN-\u2060H érre hat", function () { touch(ctx); both = false; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(4, bb), n.el, grid(2, [b1, b2])],
      note: "Színes oszlop: domináns bit. „Különbség” = CAN-\u2060H mínusz CAN-\u2060L. Az élek itt függőlegesek; a valóságban a váltáshoz idő kell.",
      draw: function () {
        var a = n.v(), s;
        if (a === 0) s = "<p>Nincs zaj. Domináns bitnél a két vezeték szétválik (3,5 V és 1,5 V), a különbség 2 V. Recesszívnél mindkettő 2,5 V, a különbség 0 V.</p>";
        else if (both) s = "<p>" + OK + "A zaj eltűnt a különbségből." + E + " A CAN-H és a CAN-L ugyanúgy hullámzik, ezért a kivonás kiejti: (s + n) − (−s + n) = 2s. Az alsó jel ugyanolyan, mint zaj nélkül.</p>";
        else s = "<p>" + NO + "A zaj megmaradt a különbségben." + E + " Csak az egyik eret érte, ezért a kivonás nem ejti ki. A valóságban a két eret összesodorják, hogy a zaj közel egyformán érje őket.</p>";
        return [drawWave(bits, a, both), s];
      }
    });
    function paint() { bb.forEach(function (b, i) { b.textContent = (i + 1) + ". bit: " + bits[i]; press(b, !bits[i]); }); n.t.textContent = "Zaj: legfeljebb ±" + num(n.v(), 1) + " V"; press(b1, both); press(b2, !both); show(); }
    paint();
    return function () {};
  }

  // 2. dominant wins
  function domWidget(el, ctx) {
    var b = [1, 0, 1], bb = b.map(function (x, i) { return btn("", function () { touch(ctx); b[i] ^= 1; paint(); }); });
    var show = frame(el, ctx, {
      controls: [grid(3, bb)],
      note: "Nyolc eset van. Keresd meg azt az egyet, amikor a busz recesszív.",
      draw: function () {
        var d = "ABC".split("").filter(function (x, i) { return !b[i]; }), s;
        if (!d.length) s = "<p><strong>Recesszív, 1.</strong> Senki sem hajtja a buszt, mindhárom elengedi. A nyolc eset közül csak ez ilyen.</p>";
        else if (d.length === 3) s = "<p><strong>Domináns, 0.</strong> Mindhárom csomópont dominánst küld. Ebből nincs baj: ugyanazt a szintet hajtják.</p>";
        else { var o = "ABC".split("").filter(function (x, i) { return b[i]; }); s = "<p><strong>Domináns, 0.</strong> Dominánst küld: " + andList(d) + ". Ez elég. " + andList(o) + " recesszívet (1) " + (o.length > 1 ? "küldenek, de a buszon 0-t látnak." : "küld, de a buszon 0-t lát.") + "</p>"; }
        return [drawDom(b), s];
      }
    });
    function paint() { bb.forEach(function (x, i) { x.textContent = "ABC"[i] + " küld: " + b[i]; press(x, !b[i]); }); show(); }
    paint();
    return function () {};
  }

  // 3. terminations and length
  var LENS = [10, 20, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000], RATE = [[40, "1 Mbit/s", "1 µs"], [100, "500 kbit/s", "2 µs"], [250, "250 kbit/s", "4 µs"], [500, "125 kbit/s", "8 µs"], [1000, "50 kbit/s", "20 µs"]];
  function rateOf(m) { return RATE.filter(function (r) { return m <= r[0]; })[0]; }
  function busWidget(el, ctx) {
    var l = true, r = true, len = slider(ctx, 0, LENS.length - 1, 1, 6, "A busz hossza", paint);
    var bl = btn("", function () { touch(ctx); l = !l; paint(); }), br = btn("", function () { touch(ctx); r = !r; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(2, [bl, br]), len.el],
      note: "A vett jel vázlat: csak azt mutatja, hogy a visszaverődés torzít. Az ellenállást kikapcsolt buszon, a CAN-\u2060H és a CAN-\u2060L között mérjük. A sebességek ökölszabályok.",
      draw: function () {
        var m = LENS[len.v()], q = rateOf(m), n = (l ? 1 : 0) + (r ? 1 : 0), s;
        if (n === 2) s = "<p>" + OK + "Mérhető: 60 Ω." + E + " A két 120 Ω párhuzamosan ennyi. A jel mindkét végen elnyelődik.</p>";
        else if (n === 1) s = "<p>" + NO + "Mérhető: 120 Ω." + E + " Csak az egyik ellenállás van meg. A " + (l ? "jobb" : "bal") + " végről a jel visszaverődik, és torzítja a biteket.</p>";
        else s = "<p>" + NO + "Mérhető: nagyon nagy ellenállás, nem 60 Ω." + E + " Nincs lezárás, a jel mindkét végről visszaverődik, és torzítja a biteket.</p>";
        s += "<p><strong>" + m + " m</strong> hosszú buszon a szokásos legnagyobb sebesség <strong>" + q[1] + "</strong>, egy bit ideje ekkor " + q[2] + (n < 2 ? ". Ez hibátlan lezárással igaz." : ".") + "</p>";
        return [drawBus({ l: l, r: r, len: "hossz: " + m + " m", wave: true }), s];
      }
    });
    function paint() { bl.textContent = l ? "Bal ellenállás: bent" : "Bal ellenállás: kivéve"; br.textContent = r ? "Jobb ellenállás: bent" : "Jobb ellenállás: kivéve"; press(bl, l); press(br, r); len.t.textContent = "A busz hossza: " + LENS[len.v()] + " m"; show(); }
    paint();
    return function () {};
  }

  // 4. frame explorer
  function fieldText(i, ext, rtr) {
    return [
      "<strong>SOF</strong> (start of frame, keretkezdet): 1 bit, mindig domináns. Jelzi, hogy keret indul, és mindenki az élére szinkronizál.",
      "<strong>Arbitrációs mező:</strong> " + (ext ? "32 bit. 11 azonosítóbit, SRR (1), IDE (1), további 18 azonosítóbit és az RTR." : "12 bit. 11 azonosítóbit és az RTR.") + " Az azonosító mondja meg, miről szól az üzenet, és mekkora a prioritása. RTR = " + (rtr ? "1: ez adatkérő keret." : "0: ez adatkeret."),
      "<strong>Vezérlőmező:</strong> 6 bit. " + (ext ? "Két fenntartott bit (r1, r0)" : "IDE (0: szabványos keret), egy fenntartott bit (r0)") + " és a 4 bites DLC. " + (rtr ? "A DLC itt a <em>kért</em> adat bájtjainak száma." : "A DLC az adatbájtok száma, 0–8."),
      rtr ? "<strong>Adatmező:</strong> az adatkérő keretben nincs. A kért adatot egy másik csomópont küldi el, külön adatkeretben." : "<strong>Adatmező:</strong> 0–8 bájt, vagyis 0–64 bit. Ez a hasznos tartalom.",
      "<strong>CRC mező:</strong> 15 bites ellenőrző kód és 1 recesszív elválasztó. A vevő ebből látja, hogy sérült-e a keret.",
      "<strong>ACK mező:</strong> 2 bit. Az első az ACK-rés: az adó recesszívet küld, a hibátlanul vevők 0-ra húzzák (a rajz ezt mutatja). A második a recesszív elválasztó.",
      "<strong>EOF</strong> (end of frame, keretvég): 7 recesszív bit.",
      "<strong>IFS</strong> (interframe space, keretköz): legalább 3 recesszív bit. Már nem a keret része. A vevők ekkor dolgozzák fel az adatot, új keret még nem indulhat."
    ][i];
  }
  function frameWidget(el, ctx) {
    var N = ["SOF", "Arbitrációs", "Vezérlő", "Adat", "CRC", "ACK", "EOF", "IFS"], sel = 1, ext = false, rtr = false;
    var bf = N.map(function (n, i) { return btn(n, function () { touch(ctx); sel = i; paint(); }); });
    var e0 = btn("Szabványos", function () { touch(ctx); ext = false; paint(); }), e1 = btn("Kiterjesztett", function () { touch(ctx); ext = true; paint(); }), r0 = btn("Adatkeret", function () { touch(ctx); rtr = false; paint(); }), r1 = btn("Adatkérő keret", function () { touch(ctx); rtr = true; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(2, [e0, e1, r0, r1]), grid(3, bf)],
      note: "Az ábra felső sorában a szám a bitek száma. A jelvonal felül recesszív (1), alul domináns (0); a sáv a tartalomtól függő bitek helye. A mezők szélessége nem arányos. A második sor az arbitrációs mezőt és a vezérlőmezőt bontja bitekre.",
      draw: function () { return [drawFrame(ext, rtr, sel, true), "<p>" + fieldText(sel, ext, rtr) + "</p>"]; }
    });
    function paint() { bf.forEach(function (b, i) { press(b, i === sel); }); press(e0, !ext); press(e1, ext); press(r0, !rtr); press(r1, rtr); show(); }
    paint();
    return function () {};
  }

  // 5. arbitration, bit by bit
  function arbText(ids, k) {
    if (!k) return "<p>A busz szabad, mindhárom csomópont egyszerre kezd. Lépj bitenként.</p>";
    var q = arbSim(ids, k), p = k - 1, N = "ABC".split(""), s, now = N.filter(function (x, i) { return q.lost[i] === p; }), left = N.filter(function (x, i) { return q.lost[i] < 0; });
    if (!p) return "<p><strong>SOF:</strong> mindenki dominánst küld. Ez a keret kezdete, itt még senki sem veszíthet.</p>";
    s = "<p><strong>" + (11 - p) + ". bit:</strong> a busz " + (q.bus[p] ? "recesszív (1), mert " + (left.length > 1 ? "minden versenyző" : left[0]) + " 1-et küld." : "domináns (0).") + "</p>";
    if (now.length) s += "<p>" + NO + andList(now) + " kiesik:" + E + " 1-et küld" + (now.length > 1 ? "tek" : "ött") + ", de 0-t lát" + (now.length > 1 ? "nak" : "") + ". Innentől vevő" + (now.length > 1 ? "k" : "") + ", és ha a busz felszabadul, újra próbálkoz" + (now.length > 1 ? "nak" : "ik") + ".</p>";
    else s += "<p>" + (left.length > 1 ? "Senki sem esik ki: akik versenyben vannak, azonos bitet küldenek." : "Már csak " + az(left[0]) + " ad.") + "</p>";
    if (left.length === 1) s += "<p>" + OK + "Nyertes: " + left[0] + "." + E + " Övé a legkisebb azonosító. Az üzenete sértetlen, nem kell elölről kezdenie.</p>";
    else if (k === 12) s += "<p>" + NO + "Az azonosító nem döntött:" + E + " " + andList(left.map(az)) + " azonosítója egyforma. Adatkeretben ilyen nem lehet: ugyanazt az azonosítót csak egy csomópont használhatja. Ha az egyik adatkeret, a másik adatkérő keret, a következő bit, az RTR dönt: az adatkeret nyer.</p>";
    return s;
  }
  function arbWidget(el, ctx) {
    var DEF = ["11001011111", "11001111111", "11001010001"], ids = DEF.slice(), k = 0, msg = "";
    var inp = ids.map(function (v, i) {
      var t = h("input", { type: "text", value: v, inputmode: "numeric", maxlength: "11", autocomplete: "off", "aria-label": "ABC"[i] + " azonosítója, 11 bit" });
      t.addEventListener("input", function () { touch(ctx); var c = t.value.replace(/[^01]/g, "").slice(0, 11); if (c !== t.value) t.value = c; if (c.length === 11) { ids[i] = c; k = 0; } paint(); });
      return t;
    });
    function set(a) { touch(ctx); ids = a.slice(); inp.forEach(function (t, i) { t.value = ids[i]; }); k = 0; paint(); }
    function go(n) { return function () { touch(ctx); k = Math.max(0, Math.min(12, n(k))); paint(); }; }
    var bP = btn("◀ Vissza", go(function (x) { return x - 1; })), bN = btn("Következő bit ▶", go(function (x) { return x + 1; })), b0 = btn("Elölről", go(function () { return 0; })), bE = btn("Végig", go(function () { return 12; }));
    var show = frame(el, ctx, {
      controls: [grid(2, [bP, bN, b0, bE])],
      after: [grid(1, inp.map(function (t, i) { return h("label", {}, ["ABC"[i] + " azonosítója (11 bit)", t]); })), grid(2, [btn("Alappélda", function () { set(DEF); }), btn("Két azonos azonosító", function () { set(["00110100101", "00110100101", "00110110000"]); })])],
      note: "S: a keretkezdő bit (SOF). A bitek számozása: 10 a legnagyobb helyi értékű (MSB), ezt küldik először; 0 a legkisebb. A szinkronizáláshoz beszúrt biteket nem rajzoltuk, a döntést nem befolyásolják.",
      draw: function () { return [drawArb(ids, k), (msg ? "<p>" + NO + msg + E + "</p>" : "") + arbText(ids, k)]; }
    });
    function paint() {
      msg = inp.map(function (t, i) { return t.value.length === 11 ? "" : "ABC"[i] + " azonosítója most " + t.value.length + " bit, pontosan 11 kell. Addig a rajz a korábbi értékkel (" + ids[i] + ") számol."; }).filter(Boolean).join(" ");
      bP.disabled = b0.disabled = k === 0; bN.disabled = bE.disabled = k === 12; show();
    }
    paint();
    return function () {};
  }

  // 6. bit stuffing
  function stuffWidget(el, ctx) {
    var tx = true, inp = h("input", { type: "text", value: "0000011110001", inputmode: "numeric", maxlength: "20", autocomplete: "off", "aria-label": "Bitsorozat, legfeljebb 20 bit" }), lab = h("span");
    inp.addEventListener("input", function () { touch(ctx); var c = inp.value.replace(/[^01]/g, "").slice(0, 20); if (c !== inp.value) inp.value = c; paint(); });
    function set(t, v) { return function () { touch(ctx); tx = t; inp.value = v; paint(); }; }
    var b1 = btn("Adó: beszúr", set(true, "0000011110001")), b2 = btn("Vevő: eltávolít", set(false, "000001111100001")), b3 = btn("Hat azonos bit", set(false, "10100000011"));
    var show = frame(el, ctx, {
      controls: [grid(3, [b1, b2, b3]), h("label", {}, [lab, inp])],
      note: "Színes: a beszúrt bit. A számolás itt a beírt sorozat első bitjénél kezdődik; a keretben a SOF-nál.",
      draw: function () {
        var bits = inp.value.split("").filter(Boolean).map(Number), o, n, s;
        if (tx) {
          o = stuff(bits); n = o.length - bits.length;
          s = !bits.length ? "<p>Írj be néhány bitet.</p>" : n ? "<p>Az adó <strong>" + n + " bitet szúrt be</strong>, mindig 5 azonos bit után, ellenkező értékkel. " + bits.length + " bitből " + o.length + " lett a buszon. A beszúrt bit is beleszámít a következő sorozatba.</p>" : "<p>Nem kellett beszúrni: sehol sincs egymás után 5 azonos bit.</p>";
          return [drawStuff([["az adó bitjei: " + bits.length, bits.map(function (b) { return [b, 0]; })], ["a buszon: " + o.length, o], ["a vevő eltávolítás után: " + plain(unstuff(o.map(function (q) { return q[0]; }))).length, plain(unstuff(o.map(function (q) { return q[0]; })))]]), s];
        }
        o = unstuff(bits); n = o.filter(function (q) { return q[1] === 1; }).length;
        var err = o.length && o[o.length - 1][1] === 2;
        s = !bits.length ? "<p>Írj be néhány bitet.</p>" : err ? "<p>" + NO + "Bitbeszúrási hiba:" + E + " a " + o.length + ". helyen a 6. azonos bit jött. Itt a keretben ellenkező bitnek kellene lennie. A vevő a következő bitben hibajelzőt küld, a többi bitet már nem értelmezi.</p>" : "<p>" + (n ? "A vevő <strong>" + n + " bitet eltávolított</strong>: 5 azonos bit után a következő, ellenkező bit mindig beszúrt." : "Nincs beszúrt bit, a vevő mindent megtart.") + "</p>";
        return [drawStuff([["a buszon vett bitek: " + bits.length, o.concat(bits.slice(o.length).map(function (b) { return [b, 0]; }))], [err ? "a hibáig megtartott bitek: " + plain(o).length : "eltávolítás után: " + plain(o).length, plain(o)]]), s];
      }
    });
    function paint() { press(b1, tx); press(b2, !tx && inp.value !== "10100000011"); press(b3, !tx && inp.value === "10100000011"); lab.textContent = (tx ? "Az adó bitjei" : "A buszon vett bitek") + " (0 és 1, legfeljebb 20):"; show(); }
    paint();
    return function () {};
  }

  // 7. what happens after an error
  var ERRT = {
    bit: ["az adó", "az adó 0-t küldött az adatmezőben, de zavar miatt 1-et olvas vissza", "a hiba utáni következő bitben", "A vevők csak a 6. domináns bitnél veszik észre, hogy baj van (6 azonos bit szabálytalan), ezért a válaszuk a hibajelző után jön: összesen 12 domináns bit."],
    stuff: ["minden csomópont, amelyik hat azonos bitet lát", "az adó az 5 domináns bit után beszúrta az ellenkező bitet, de zavar miatt az is domináns lett", "a hiba utáni következő bitben", "Mindenki ugyanakkor veszi észre, ezért a hibajelzők egybeesnek: 6 domináns bit."],
    crc: ["az a vevő, amelyik más CRC-t számolt", "az A vevő rosszul vette a keretet, a B jól, ezért B nyugtáz", "az ACK-elválasztó után, az EOF helyén", "A többiek az EOF helyén 0-t látnak, ezért egy bittel később ők is jeleznek: összesen 7 domináns bit."],
    ack: ["az adó", "az ACK-rés recesszív maradt: senki sem nyugtázott, például mert nincs más működő csomópont a buszon", "a hiba utáni következő bitben, vagyis az ACK-elválasztó helyén", "Ha nincs más csomópont, válasz sincs: 6 domináns bit."],
    form: ["minden csomópont, amelyik látja", "a CRC-elválasztónak recesszívnek kell lennie, de zavar miatt domináns lett", "a hiba utáni következő bitben", "Mindenki ugyanakkor veszi észre, ezért a hibajelzők egybeesnek: 6 domináns bit."]
  };
  function errWidget(el, ctx) {
    var K = ["crc", "ack", "bit", "stuff", "form"], k = "bit", bb = K.map(function (x) { return btn({ crc: "CRC-hiba", ack: "ACK-hiba", bit: "Bithiba", stuff: "Bitbeszúrási hiba", form: "Formai hiba" }[x], function () { touch(ctx); k = x; paint(); }); });
    var show = frame(el, ctx, {
      controls: [grid(2, bb)],
      note: "Példák hibaaktív csomópontokkal. Felső vonal: recesszív, alsó: domináns. Színes sáv: hibajelző. D: domináns, R: recesszív bit.",
      draw: function () { var t = ERRT[k]; return [drawErr(k), "<ul style=\"margin:0;padding-left:18px\"><li><strong>Mi történt?</strong> " + t[1][0].toUpperCase() + t[1].slice(1) + ".</li><li><strong>Ki veszi észre?</strong> " + t[0][0].toUpperCase() + t[0].slice(1) + ".</li><li><strong>Mikor indul a hibajelző?</strong> " + t[2][0].toUpperCase() + t[2].slice(1) + ".</li><li><strong>A többiek:</strong> " + t[3] + "</li><li><strong>Utána:</strong> 8 recesszív bit, 3 bit szünet, és az adó újraküldi a keretet.</li></ul>"]; }
    });
    function paint() { bb.forEach(function (b, i) { press(b, K[i] === k); }); show(); }
    paint();
    return function () {};
  }

  // 8. error states
  function countStep(q, kind) { // one event; simplified counting
    if (stOf(q.t, q.r) === 2) return q;
    return { t: kind === "txbad" ? q.t + 8 : kind === "txok" ? Math.max(0, q.t - 1) : q.t, r: kind === "rxbad" ? Math.min(255, q.r + 1) : kind === "rxok" ? Math.max(0, q.r - 1) : q.r };
  }
  function stateWidget(el, ctx) {
    var q = { t: 0, r: 0 }, ten = false, msg = "Bekapcsolás után mindkét számláló 0, a csomópont hibaaktív.";
    var EV = { txbad: ["Hibás adás", "TEC\u00a0+8", "adási hiba"], txok: ["Sikeres adás", "TEC\u00a0−1", "sikeres adás"], rxbad: ["Hibás vétel", "REC\u00a0+1", "vételi hiba"], rxok: ["Sikeres vétel", "REC\u00a0−1", "sikeres vétel"] };
    function ev(kind) {
      return btn(EV[kind][0] + ": " + EV[kind][1], function () {
        touch(ctx);
        var a = stOf(q.t, q.r), n = 0, m = ten ? 10 : 1;
        while (n < m && stOf(q.t, q.r) < 2) { q = countStep(q, kind); n++; }
        var b = stOf(q.t, q.r);
        msg = n + " " + EV[kind][2] + " után." + (a !== b ? " Állapotváltás: " + STN[a] + " → " + STN[b] + "." : "");
        paint();
      });
    }
    var be = Object.keys(EV).map(ev), bt = btn("", function () { touch(ctx); ten = !ten; paint(); });
    var bi = btn("Újrainicializálás", function () { touch(ctx); q = { t: 0, r: 0 }; msg = "Újrainicializálás és 128 × 11 recesszív bit kivárása után a csomópont újra hibaaktív."; paint(); }), bz = btn("Elölről", function () { touch(ctx); q = { t: 0, r: 0 }; msg = "Bekapcsolás után mindkét számláló 0, a csomópont hibaaktív."; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(2, be.concat([bt, bi])), grid(1, [bz])],
      note: "Egyszerűsített számolás: adási hiba +8, vételi hiba +1, sikeres átvitel −1. A REC itt 255-nél megáll. Az újrainicializálás csak bus-\u2060off állapotban választható.",
      draw: function () {
        var s = stOf(q.t, q.r);
        return [drawStates(s) + drawBars(q.t, q.r), "<p>" + msg + "</p><p><strong>" + ["Hibaaktív:</strong> adhat, vehet, a hibajelzője 6 domináns bit.", "Hibapasszív:</strong> adhat és vehet, de a hibajelzője 6 recesszív bit. Akkor lesz újra hibaaktív, ha TEC és REC is legfeljebb 127.", "Bus-off:</strong> nem vesz részt a forgalomban. Csak újrainicializálás után térhet vissza."][s] + "</p>"];
      }
    });
    function paint() { var off = stOf(q.t, q.r) === 2; be.forEach(function (b) { b.disabled = off; }); bi.disabled = !off; bt.textContent = ten ? "Egy gombnyomás: 10 esemény" : "Egy gombnyomás: 1 esemény"; press(bt, ten); show(); }
    paint();
    return function () {};
  }

  // ---------------------------------------------------------------- content
  var MISS = "<strong>Gyakori tévedés</strong>, hogy ", SKIP = " <em>Ha kevés az idő, ez kimaradhat.</em>", COURSE = ["11001011111", "11001111111", "11001010001"];
  var BITS = [1, 0, 1, 1, 0, 0, 1];
  function FIG_WAVE() { return fig(drawWave(BITS, 0, true), "Felül a logikai jel, középen a két vezeték, alul a különbségük (CAN-H mínusz CAN-L). Színes oszlop: domináns bit. Recesszívnél a két vezeték 2,5 V-on együtt fut."); }
  function FIG_BUS(len) { return fig(drawBus({ l: true, r: true, len: len }), "Két vezeték, mindkét végén 120 Ω a CAN-H és a CAN-L között. A csomópontok rövid leágazással csatlakoznak. A pont jelöli az összekötést."); }
  function FIG_EF() { return fig(drawEF(false), "A hibakeret a buszon. Felső vonal: recesszív, alsó: domináns. A szaggatott rész csak akkor van, ha a többiek később válaszolnak."); }

  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, N = D.node, L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function W(list, any) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + (any || ""), b: e[1] + (any || "") }; }); }

    // ---- 1. node
    var node = {
      id: "csomopont", title: "CAN csomópont", w: 340, h: 370, wires: true, flow: true,
      task: "Rajzold fel egy CAN csomópont blokkvázlatát nyilakkal a programtól a két buszvezetékig! Nevezd meg a két belső jelet, és írd mindkét CAN-egység mellé, mi a dolga!",
      parts: [N("prog", "program", 100), N("ctl", "CAN controller", 120), N("trx", "CAN transceiver", 120), N("h", "CAN-H", 60), N("l", "CAN-L", 60), N("clk", "órajelvezeték", 100), N("mst", "busz-master", 100), N("baud", ["paritás-", "képző"], 80),
        D.label("tx", "TXD"), D.label("rx", "RXD"), D.label("ss", "SS"), D.label("sc", "SCL"), D.label("rc", "keret, arbitráció, CRC"), D.label("rt", "logikai jel ↔ feszültség"), D.label("rn", "címek kiosztása")],
      check: function (b) {
        b.foreign({ clk: "A CAN-nek nincs külön órajelvezetéke, a csomópontok az élekhez igazodnak.", mst: "A CAN-nek nincs központja, minden csomópont egyenrangú.", baud: "A CAN CRC-t használ, nem paritást.", ss: "Az SS az SPI jele.", sc: "Az SCL az I²C órajele.", rn: "A csomópontoknak nincs címük, az üzenetnek van azonosítója." });
        var p = one(b, "prog", "Hiányzik, ami az üzenetet adja."), c = one(b, "ctl", "Hiányzik, ami a protokollt kezeli."), t = one(b, "trx", "Hiányzik, ami a vezetékeket meghajtja."), h = one(b, "h", "Hiányzik az egyik buszvezeték."), l = one(b, "l", "Hiányzik az egyik buszvezeték.");
        var A = b.arrows(), either = []; // these links work both ways: one arrow in any direction is enough
        function link(x, y, text) { either.push([x, y], [y, x]); return x && y && A.some(function (a) { return a[0] === y && a[1] === x; }) && !A.some(function (a) { return a[0] === x && a[1] === y; }) ? [y, x, text] : [x, y, text]; }
        b.flow([link(p, c, "A program a controllernek adja át az üzenetet."), [c, t, "Adáskor a controller logikai jele a transceiverbe megy."], [t, c, "A transceiver a busz állapotát visszaadja a controllernek, adás közben is."], link(t, h, "A transceiver mindkét buszvezetékre csatlakozik."), link(t, l, "A transceiver mindkét buszvezetékre csatlakozik.")], either);
        var down = A.filter(function (a) { return a[0] === c && a[1] === t; })[0], up = A.filter(function (a) { return a[0] === t && a[1] === c; })[0], n1 = one(b, "tx", "Hiányzik egy belső jel neve."), n2 = one(b, "rx", "Hiányzik egy belső jel neve.");
        if (down && up) {
          var x = n1 && b.toWire(n1, down[2]) > b.toWire(n1, up[2]) + 9, y = n2 && b.toWire(n2, up[2]) > b.toWire(n2, down[2]) + 9;
          if (x || y) b.issue.apply(null, ["label", "TXD-n megy az adás a transceiver felé, RXD-n jön vissza a busz állapota."].concat(x ? n1 : [], y ? n2 : []));
        }
        [["rc", "ctl", "A keretet, az arbitrációt és a CRC-t a controller kezeli."], ["rt", "trx", "A logikai jelet a transceiver alakítja két feszültséggé és vissza."]].forEach(function (q) { var r = one(b, q[0], "Hiányzik az egyik CAN-egység feladata."); if (r && c && t && !b.at(r, q[1] === "ctl" ? c : t, [c, t])) b.issue("label", q[2], r); });
      },
      solution: { p: S([["p", 90, 40, "prog"], ["c", 90, 110, "ctl"], ["t", 90, 210, "trx"], ["h", 40, 310], ["l", 150, 310], ["n1", 60, 160, "tx"], ["n2", 200, 160, "rx"], ["r1", 250, 85, "rc"], ["r2", 250, 240, "rt"]]), w: W([["p", "c"], ["c", "t"], ["t", "c"], ["t", "h"], ["t", "l"]], ".*") },
      say: ["A controller a protokollt kezeli (adatkapcsolati réteg): keret, arbitráció, CRC, nyugta, hibák.", "A transceiver a fizikai réteg: a logikai jelből két feszültséget csinál, és vissza.", "TXD-n megy az adás, RXD-n visszajön a busz állapota, adás közben is; ez kell az arbitrációhoz.", "Nincs központ, és az üzenetnek van azonosítója, nem a csomópontnak."]
    };

    // ---- 2. waveforms for the bits 1 0 1 1 0
    function wave(bits, hi, lo) { var p = []; bits.split("").forEach(function (c, i) { var x = -100 + i * 40, y = c === "1" ? hi : lo; p.push(x + "," + y, x + 40 + "," + y); }); return p.join(" "); }
    function grid(h) { return [1, 2, 3, 4].map(function (i) { return L(-100 + i * 40 + "," + -h + " " + (-100 + i * 40) + "," + h, "var(--border)", 1); }).join(""); }
    function tile(id, name, h, body) { return { id: id, mag: [[0, 0, "col", "x"]], name: name, g: "part", w: 200, h: h, vw: 200, rots: [0], solid: true, draw: function () { return grid(h / 2 - 4) + body; } }; }
    function pair(id, a, c) { return tile(id, "két vezeték jele", 80, L(a, "var(--sig1)", 3) + L(c, "var(--sig2)", 3, "stroke-dasharray:7 4;")); }
    var B1 = "10110", BI = "01001";
    var waves = {
      id: "jelalak", title: "Domináns és recesszív jel",
      names: {"lg": "jel: 1 0 1 1 0", "df": "jel: 0 1 0 0 1", "lx": "jel: 1 0 0 1 0", "ok": "két vezeték, a 2. és az 5. bitnél szétválnak", "inv": "két vezeték, az 1., a 3. és a 4. bitnél szétválnak", "same": "két vezeték, együtt mozognak"},
      notes: [["Mit jelent a domináns állapot?", "d0 d1 d2"], ["Mit jelent a recesszív állapot?", "r0 r1"]], w: 340, h: 390,
      task: "Rajzold egymás alá az 1 0 1 1 0 bitsorozat logikai jelét, a két buszvezeték jelét, majd a kettő különbségét! Nevezd meg a jeleket!",
      parts: [tile("lg", "jelalak", 44, L(wave(B1, -14, 14), TX, 3)), tile("df", "jelalak", 44, L(wave(BI, -14, 14), TX, 3)), tile("lx", "jelalak", 44, L(wave("10010", -14, 14), TX, 3)), pair("ok", wave(B1, 0, -26), wave(B1, 0, 26)), pair("inv", wave(BI, 0, -26), wave(BI, 0, 26)), pair("same", wave(B1, -4, -26), wave(B1, 26, 4)),
        D.label("nl", "logikai jel"), D.label("nh", "CAN-H"), D.label("nm", "CAN-L"), D.label("nd", "H − L"), D.label("ns", "H + L"),
        D.label("d0", "domináns = 0: H 3,5 V, L 1,5 V"), D.label("d1", "domináns = 1: H 3,5 V, L 1,5 V"), D.label("d2", "domináns = 0: H 1,5 V, L 3,5 V"), D.label("r0", "recesszív: mindkettő 2,5 V"), D.label("r1", "recesszív: mindkettő 0 V")],
      check: function (b) {
        b.foreign({ lx: "Ez nem a feladat bitsorozata.", ns: "A vevő a különbséget nézi: ebből esik ki a zaj." });
        b.choice("d0", { d1: "A domináns bit a logikai 0.", d2: "Domináns bitnél a CAN-H megy fel és a CAN-L megy le." }, "Hiányzik, mit jelent a domináns állapot.");
        b.choice("r0", { r1: "Recesszívnél senki sem hajtja a buszt, mindkét vezeték 2,5 V-on áll." }, "Hiányzik, mit jelent a recesszív állapot.");
        var lg = one(b, "lg", "Hiányzik maga a bitsorozat."), df = one(b, "df", "Hiányzik, amit a vevő kiértékel."), k = b.choice("ok", { inv: "Fordítva: a két vezeték a 0 (domináns) bitnél válik szét, 1-nél együtt fut.", same: "Itt a két vezeték együtt mozog, a különbség mindig ugyanakkora volna." }, "Hiányzik a két buszvezeték jele."), q = k || b.all("inv")[0] || b.all("same")[0], rows = [lg, q, df].filter(Boolean);
        if (rows.some(function (p) { return Math.abs(p.x - rows[0].x) > 5; })) b.issue("place", "A jelek közös időtengelyen vannak: a bitek pontosan egymás alatt legyenek.");
        function row(l) { return rows.slice().sort(function (x, y) { return Math.max(0, Math.abs(x.y - l.y) - x.h / 2) - Math.max(0, Math.abs(y.y - l.y) - y.h / 2); })[0]; }
        [["nl", lg, "A logikai jel 1-nél magas, 0-nál alacsony."], ["nd", df, "A különbség domináns bitnél 2 V, recesszívnél 0 V: éppen a logikai jel fordítottja."], ["nh", q, "A CAN-H név a vezetékpár jele mellé kerül."], ["nm", q, "A CAN-L név a vezetékpár jele mellé kerül."]].forEach(function (x) { var l = one(b, x[0], "Hiányzik egy jel neve."); if (l && x[1] && rows.length > 1 && row(l) !== x[1]) b.issue("label", x[2], l); });
        var h = b.all("nh")[0], m = b.all("nm")[0]; if (h && m && q && row(h) === q && row(m) === q && h.y >= m.y) b.issue("label", "A CAN-H (High) megy fel, a CAN-L (Low) megy le.", h, m);
      },
      solution: { p: S([["a", 220, 50, "lg"], ["b", 220, 140, "ok"], ["c", 220, 230, "df"], ["n1", 60, 50, "nl"], ["n2", 60, 120, "nh"], ["n3", 60, 160, "nm"], ["n4", 60, 230, "nd"], ["l1", 170, 310, "d0"], ["l2", 170, 350, "r0"]]), w: [] },
      say: ["Recesszív, 1: mindkét vezeték 2,5 V, a különbség 0 V, senki sem hajtja a buszt.", "Domináns, 0: CAN-H 3,5 V, CAN-L 1,5 V, a különbség 2 V.", "A zaj a két érre egyformán hat, a különbségből ezért kiesik.", "Huzalozott ÉS: egyetlen domináns bit elég, hogy a busz domináns legyen."]
    };

    // ---- 3. the bus with its terminators
    var chip = { id: "cs", name: "csomópont", cap: "csomópont", icon: ["-40 -34 80 68", '<rect x="-30" y="-22" width="60" height="44" rx="7" class="dr-blk"/>'], g: "part", w: 80, h: 60, rots: [0], solid: true, term: [{ id: "H", x: -20, y: 30, dx: 0, dy: 1 }, { id: "L", x: 20, y: 30, dx: 0, dy: 1 }],
      draw: function () { return '<rect x="-39" y="-29" width="78" height="58" rx="8" class="dr-blk"/>' + T(0, -8, "csomópont", "font-weight:600;font-size:12px") + T(-20, 22, "H", BO) + T(20, 22, "L", BO); } };
    function res(id, s) { return D.two(id, s + " ellenállás", function (r) { return L("-30,0 -18,0") + L("18,0 30,0") + '<rect x="-18" y="-17" width="36" height="34" rx="2" style="' + SF + '"/>' + D.up(r, 0, 0, s, "font-weight:700;font-size:11px"); }); }
    var bus = {
      id: "busz", title: "CAN busz lezárással",
      notes: [["Milyen a topológia?", "t0 t1"], ["Milyen hosszú lehet a legnagyobb sebességnél?", "h0 h1"], ["Mit mérsz a két vezeték között?", "m0 m1 m2"]], w: 340, h: 380, wires: true, colors: true,
      task: "Köss három csomópontot egy CAN buszra! A szükséges ellenállásokat is tedd a helyükre!",
      parts: [chip, res("r120", "120"), res("r60", "60"), res("r4k", "4,7k"), P.supply, P.ground, P.capacitor, P.diode,
        D.label("t0", "vonalas busz, rövid leágazások"), D.label("t1", "csillag, hosszú leágazások"), D.label("h0", "1 Mbit/s: kb. 40 m"), D.label("h1", "1 Mbit/s: kb. 1000 m"), D.label("m0", "H és L között mérve: 60 Ω"), D.label("m1", "H és L között mérve: 240 Ω"), D.label("m2", "H és L között mérve: 120 Ω")],
      check: function (b) {
        b.foreign({ r60: "A két lezárás együtt ad 60 Ω-ot, egyenként ennél nagyobbak.", r4k: "A 4,7 kΩ az I²C felhúzó ellenállása.", supply: "A buszvezetékeket nem húzzuk tápra, a szinteket a transceiver adja.", ground: "A két buszvezeték egyike sem föld.", capacitor: "Kondenzátor nem kell.", diode: "Dióda nem kell." });
        b.choice("t0", { t1: "A hosszú leágazások végéről a jel visszaverődik." }, "Hiányzik a topológia.");
        b.choice("h0", { h1: "1000 m csak kb. 50 kbit/s mellett megy." }, "Hiányzik a hossz.");
        b.choice("m0", { m1: "A két ellenállás párhuzamosan van, nem sorosan.", m2: "Két ellenállás van párhuzamosan, így a fele mérhető." }, "Hiányzik, mit mérsz a két vezeték között.");
        var c = b.need("cs", 3, "Három csomópont kell."), R = b.need("r120", 2, "Hiányzik, ami a jel visszaverődését megakadályozza a busz végén.");
        if (c.length < 2) return;
        if (!b.wires.length) { b.issue("wire", "Nincsenek bekötve a csomópontok."); return; }
        var n = b.nets(), H = n(c[0].term[0]), Z = n(c[0].term[1]);
        if (H === Z) { b.issue("wire", "A CAN-H és a CAN-L össze van kötve: ez rövidzár.", c[0]); return; }
        var sw = c.filter(function (p) { return n(p.term[0]) === Z && n(p.term[1]) === H; }), off = c.filter(function (p) { return sw.indexOf(p) < 0 && (n(p.term[0]) !== H || n(p.term[1]) !== Z); });
        if (sw.length) b.issue.apply(null, ["wire", "Fel van cserélve a két vezeték: a H a H-hoz, az L az L-hez megy."].concat(sw));
        if (off.length) b.issue.apply(null, ["wire", "Minden csomópont mindkét közös vezetékre csatlakozik."].concat(off));
        var bad = R.filter(function (r) { var x = n(r.term[0]), y = n(r.term[1]); return !((x === H && y === Z) || (x === Z && y === H)); });
        if (bad.length) b.issue.apply(null, ["wire", "A lezárás a CAN-H és a CAN-L közé kerül."].concat(bad));
        else if (R.length === 2) {
          var ends = ["x", "y"].some(function (k) { var v = R.map(function (r) { return r[k]; }).sort(function (p, q) { return p - q; }); return c.every(function (p) { return p[k] > v[0] && p[k] < v[1]; }); });
          if (!ends) b.issue("place", "A lezárás a busz két végén van, a csomópontok a kettő között.", R[0], R[1]);
        }
      },
      solution: { p: S([["r1", 30, 170, "r120", 90], ["r2", 310, 170, "r120", 90], ["a", 80, 60, "cs"], ["b", 170, 60, "cs"], ["c", 260, 60, "cs"], ["l1", 170, 270, "t0"], ["l2", 170, 305, "h0"], ["l3", 170, 340, "m0"]]), w: W([["r1.a", "r2.a"], ["a.H", "r1.a"], ["b.H", "r2.a"], ["c.H", "r2.a"], ["r1.b", "r2.b"], ["a.L", "r2.b"], ["b.L", "r2.b"], ["c.L", "r2.b"]]) },
      say: ["Minden csomópont ugyanarra a sodrott érpárra csatlakozik, rövid leágazással.", "Mindkét végén 120 Ω, hogy a jel ne verődjön vissza; párhuzamosan 60 Ω mérhető.", "1 Mbit/s kb. 40 m, 125 kbit/s 500 m, 50 kbit/s 1000 m.", "Egy bit ideje alatt a jelnek a legtávolabbi csomópontig és vissza is el kell érnie."]
    };

    // ---- 4 and 6. frames: fields in reading order, with the number of bits under each
    function field(id, s, w) { return { id: id, name: s, mag: [[0, 0, "row", "y"]], g: "part", w: w, h: 34, rots: [0], text: true, draw: function () { return '<rect x="' + (1 - w / 2) + '" y="-15" width="' + (w - 2) + '" height="30" rx="5" class="dr-blk"/>' + T(0, 4.5, s, "font-weight:600"); } }; }
    function counts(b, list, ok) { // list: [label, field, reason]
      var f = b.P.filter(function (p) { return list.some(function (x) { return x[1] === p.t; }); });
      list.forEach(function (x) {
        var l = one(b, x[0], "Hiányzik egy mező hossza."); if (!l || !f.some(function (p) { return p.t === x[1]; })) return;
        if (ok && !b.at(l, f.filter(function (p) { return p.t === x[1]; }), f)) b.issue("label", x[2], l);
      });
    }
    var frame = {
      id: "adatkeret", title: "Adatkeret",
      notes: [["Hány bites az azonosító?", "i0 i1"], ["Mit jelent a nyugta?", "k0 k1"]], w: 340, h: 370,
      task: "Rakd sorba a szabványos CAN adatkeret mezőit az elejétől, a két keret közötti kötelező szünettel együtt! Balról jobbra haladj, több sorban is folytathatod. Írd mindegyik alá, hány bites!",
      parts: [field("sof", "SOF", 46), field("arb", "arbitráció", 86), field("ctl", "vezérlő", 68), field("dat", "adat", 60), field("crc", "CRC", 50), field("ack", "ACK", 50), field("eof", "EOF", 50), field("ifs", "IFS", 46), field("adr", "címzett", 66), field("par", "paritás", 64), field("sto", "STOP", 54),
        D.label("n1", "1 bit"), D.label("n12", "12 bit"), D.label("n11", "11 bit"), D.label("n6", "6 bit"), D.label("n64", "0–64 bit"), D.label("n15", "15 + 1 bit"), D.label("n2", "1 + 1 bit"), D.label("n7", "7 bit"), D.label("n3", "3 bit"), D.label("n8", "8 bit"),
        D.label("i0", "azonosító: 11 bit, kiterjesztve 29"), D.label("i1", "azonosító: 8 bit, kiterjesztve 16"), D.label("k0", "ACK: legalább egy csomópont jól vette"), D.label("k1", "ACK: a címzett jól vette")],
      check: function (b) {
        b.foreign({ adr: "A CAN üzenetnek nincs címzettje; az azonosító a tartalmat jelöli.", par: "A CAN CRC-vel ellenőriz, nem paritással.", sto: "STOP az UART-ban és az I²C-ben van; a CAN keretet 7 recesszív bit zárja.", n8: "Ilyen hosszú mező nincs a keretben." });
        b.choice("n12", { n11: "Az azonosító 11 bit, de az arbitrációs mezőben az RTR bit is benne van." }, "Hiányzik egy mező hossza.");
        b.choice("i0", { i1: "A szabványos azonosító 11 bit, a kiterjesztett 11 + 18." }, "Hiányzik, mennyi az azonosító.");
        b.choice("k0", { k1: "Nincs címzett: bárki nyugtázhat, aki hibátlanul vette a keretet." }, "Hiányzik, mit jelent a nyugta.");
        var ok = b.sequence([["sof", "A keretet egy domináns bit kezdi, ez szinkronizál is."], ["arb", "A keret elején dől el, ki adhat: itt van az azonosító."], ["ctl", "Az adat előtt meg kell mondani, hány bájt jön."], ["dat", "Hiányzik maga az üzenet tartalma."], ["crc", "Az adat után jön az ellenőrző összeg."], ["ack", "Az ellenőrző összeg után jön a nyugta."], ["eof", "A keretet recesszív bitek zárják."], ["ifs", "Két keret között kötelező szünet van."]]);
        var K = [["n1", "sof", "Egyetlen bit a SOF."], ["n6", "ctl", "A vezérlőmező 6 bit: IDE, r0 és a 4 bites DLC."], ["n64", "dat", "Az adatmező 0–8 bájt, azaz 0–64 bit."], ["n15", "crc", "A CRC 15 bit és egy elválasztó."], ["n2", "ack", "Az ACK egy nyugtázó bit és egy elválasztó."], ["n7", "eof", "Az EOF 7 recesszív bit."], ["n3", "ifs", "Az IFS legalább 3 bit."]];
        if (b.all("n12").length) K.push(["n12", "arb", "Az arbitrációs mező 12 bit: 11 bit azonosító és az RTR."]);
        counts(b, K, ok);
      },
      solution: { p: S([["f1", 40, 50, "sof"], ["f2", 120, 50, "arb"], ["f3", 210, 50, "ctl"], ["f4", 290, 50, "dat"], ["f5", 50, 150, "crc"], ["f6", 140, 150, "ack"], ["f7", 220, 150, "eof"], ["f8", 290, 150, "ifs"], ["a1", 40, 85, "n1"], ["a2", 120, 85, "n12"], ["a3", 210, 85, "n6"], ["a4", 290, 85, "n64"], ["a5", 50, 185, "n15"], ["a6", 140, 185, "n2"], ["a7", 220, 185, "n7"], ["a8", 290, 185, "n3"], ["l1", 170, 270, "i0"], ["l2", 170, 310, "k0"]]), w: [] },
      say: ["Az arbitrációs mező az azonosító és az RTR; a kisebb azonosító nyer.", "A vezérlőmezőben a DLC mondja meg az adatbájtok számát (0–8).", "A CRC-t a vevők újraszámolják; aki hibátlanul vette a keretet, dominánsra húzza az ACK bitet.", "Bitbeszúrás: 5 azonos bit után egy ellentétes jön, hogy legyen él a szinkronizáláshoz."]
    };

    // ---- 5. arbitration
    function bits(id, s) { return tile(id, "öt bit", 44, L(wave(s.replace(/-/g, ""), -14, 14), TX, 3) + (s.indexOf("-") < 0 ? "" : L(-100 + 40 * s.indexOf("-") + ",-14 100,-14", TX, 2.5, "stroke-dasharray:5 4;"))); }
    var arb = {
      id: "arbitracio", title: "Arbitráció",
      names: {"a": "jel: 1 0 1, majd elengedve", "ax": "jel: 1 0 1 1 0", "bb": "jel: 1 0 0 1 1", "c": "jel: 1 0 0 1 0", "o": "jel: 1 0 1 1 1", "z": "jel: 1 0 0 0 0"},
      notes: [["Melyik azonosító nyer?", "r0 r1"], ["Mi lesz a keretekkel?", "s0 s1"]], w: 340, h: 400,
      task: "Három csomópont egyszerre kezd adni: az A azonosítója 10110, a B-é 10011, a C-é 10010 (rövidítve). Rajzold egymás alá a három adó jelét és a buszt! Nevezd meg a sorokat! Jelöld, hol esik ki az A és hol a B!",
      parts: [bits("a", "101--"), bits("ax", "10110"), bits("bb", "10011"), bits("c", "10010"), bits("o", "10111"), bits("z", "10000"), D.label("n1", "A"), D.label("n2", "B"), D.label("n3", "C"), D.label("n4", "busz"), D.label("n5", "SCL"), D.label("ka", "↑ A kiesik"), D.label("kb", "↑ B kiesik"), D.label("kc", "↑ C kiesik"),
        D.label("r0", "a kisebb azonosító nyer"), D.label("r1", "a nagyobb azonosító nyer"), D.label("s0", "a nyertes kerete sértetlen"), D.label("s1", "ütközés után mindenki újrakezdi")],
      check: function (b) {
        b.foreign({ o: "Ez VAGY kapcsolat volna. A busz huzalozott ÉS: egyetlen domináns 0 is elég.", z: "Ilyen jel nincs: a 4. bitnél minden adó, amelyik még bent van, 1-et küld.", n5: "A CAN-nek nincs órajelvezetéke.", kc: "A C végig azt látja a buszon, amit küld: ő nyer." });
        b.choice("r0", { r1: "A 0 a domináns, ezért a kisebb szám marad bent." }, "Hiányzik, ki nyer.");
        b.choice("s0", { s1: "Az arbitráció nem roncsoló: a nyertes folytatja, a vesztesek később próbálják újra." }, "Hiányzik, mi lesz a nyertes keretével.");
        var a = b.choice("a", { ax: "Az A a 3. bitnél veszít, utána elengedi a buszt, és vevő lesz." }, "Hiányzik az egyik adó jele.") || b.all("ax")[0], x = one(b, "bb", "Hiányzik az egyik adó jele."), c = b.need("c", 2, "Hiányzik egy sor: három adó és a busz kell."), rows = [a, x].concat(c).filter(Boolean);
        if (rows.length > 1 && rows.some(function (p) { return Math.abs(p.x - rows[0].x) > 5; })) { b.issue("place", "A sorok pontosan egymás alatt legyenek, különben nem hasonlíthatók össze a bitek."); return; }
        function row(l) { return rows.slice().sort(function (p, q) { return Math.abs(p.y - l.y) - Math.abs(q.y - l.y); })[0]; }
        var nm = {}; [["n1", a, "Az A az 101 után elengedi a buszt."], ["n2", x, "A B jele 10011."], ["n3", 0, "A C jele 10010."], ["n4", 0, "A buszon a nyertes bitjei látszanak: 10010."]].forEach(function (q) { var l = nm[q[0]] = one(b, q[0], "Hiányzik egy sor neve."); if (!l || rows.length < 2) return; var r = row(l); if (q[1] ? r !== q[1] : q[1] === 0 && c.length && c.indexOf(r) < 0) b.issue("label", q[2], l); });
        if (nm.n3 && nm.n4 && c.length > 1 && row(nm.n3) === row(nm.n4) && c.indexOf(row(nm.n3)) >= 0) b.issue("label", "A C és a busz külön sor.", nm.n4);
        [["ka", 0, "Az A a 3. bitnél 1-et küld, de a busz 0."], ["kb", 80, "A B az 5. bitnél 1-et küld, de a busz 0."]].forEach(function (q) { var l = one(b, q[0], "Nincs jelölve, hol esik ki az egyik vesztes."); if (l && rows[0] && Math.abs(l.x - rows[0].x - q[1]) > 24) b.issue("place", q[2], l); });
      },
      solution: { p: S([["a", 200, 40, "a"], ["b", 200, 100, "bb"], ["c", 200, 160, "c"], ["d", 200, 220, "c"], ["n1", 50, 40], ["n2", 50, 100], ["n3", 50, 160], ["n4", 50, 220], ["k1", 200, 260, "ka"], ["k2", 280, 285, "kb"], ["l1", 170, 330, "r0"], ["l2", 170, 365, "s0"]]), w: [] },
      say: ["Mindenki az azonosítóját küldi, a legnagyobb helyi értékű bittel kezdve, és közben figyeli a buszt.", "Aki 1-et (recesszívet) küld, de 0-t (dominánsat) lát, kiesik és vevő lesz.", "A kisebb azonosító nyer, a kerete sértetlen marad; a vesztesek később újra próbálják."]
    };

    // ---- 6. error frame
    var err = {
      id: "hibakeret", title: "Hibakeret",
      notes: [["Miért veszi észre mindenki a hibát?", "w0 w1"], ["Ki küldi újra az üzenetet?", "s0 s1"]], w: 340, h: 360,
      task: "Egy hibaaktív csomópont hibát talál adás közben. Rakd sorba, mi történik a buszon a megszakadt kerettől az újraküldésig! Írd a hibakeret részei és a szünet alá a biteket!",
      parts: [field("cut", "megszakadt keret", 124), field("flg", "hibajelző", 80), field("ans", "válasz", 64), field("del", "elválasztó", 86), field("ifs", "IFS", 46), field("rep", "a keret újra", 100), field("ack", "ACK", 50), field("ovl", "túlterhelési jelző", 126),
        D.label("n6", "6 domináns"), D.label("nx", "6 recesszív"), D.label("n0", "0–6 domináns"), D.label("n8", "8 recesszív"), D.label("n3", "3 recesszív"), D.label("n7", "7 recesszív"), D.label("w0", "6 azonos bit sérti a bitbeszúrást"), D.label("w1", "6 azonos bit szabályos adat"), D.label("s0", "az adó magától újraküldi"), D.label("s1", "a vevő külön üzenetben kéri újra")],
      check: function (b) {
        b.foreign({ ack: "Hiba után a keret azonnal megszakad, nyugta már nincs.", ovl: "A túlterhelési keret időt kér két keret között, nem hibát jelez.", n7: "7 recesszív bit az EOF; a hibakeret elválasztója 8." });
        b.choice("n6", { nx: "Ez a hibapasszív csomópont jelzője; a hibaaktívé domináns, ezért rontja el a keretet." }, "Hiányzik egy rész hossza.");
        b.choice("w0", { w1: "Bitbeszúrás miatt 5 azonos bit után ellentétesnek kellene jönnie." }, "Hiányzik, miért veszi észre mindenki.");
        b.choice("s0", { s1: "Külön kérés nem kell: az adó is látja a hibajelzést." }, "Hiányzik, ki küldi újra az üzenetet.");
        var ok = b.sequence([["cut", "A rajz a hibás kerettel kezdődik."], ["flg", "A hibát találó csomópont azonnal jelez."], ["ans", "A többi csomópont is jelezhet, kicsit később."], ["del", "A hibakeretet recesszív bitek zárják."], ["ifs", "Az új keret előtt kötelező szünet van."], ["rep", "Az elrontott üzenetet újra el kell küldeni."]]);
        var K = [["n0", "ans", "A többiek válasza 0–6 domináns bit."], ["n8", "del", "Az elválasztó 8 recesszív bit."], ["n3", "ifs", "Az IFS legalább 3 recesszív bit."]];
        if (b.all("n6").length) K.push(["n6", "flg", "A hibajelző 6 domináns bit."]);
        counts(b, K, ok);
      },
      solution: { p: S([["f1", 80, 50, "cut"], ["f2", 200, 50, "flg"], ["f3", 290, 50, "ans"], ["f4", 60, 150, "del"], ["f5", 160, 150, "ifs"], ["f6", 260, 150, "rep"], ["a2", 185, 85, "n6"], ["a3", 285, 85, "n0"], ["a4", 60, 185, "n8"], ["a5", 160, 185, "n3"], ["l1", 170, 260, "w0"], ["l2", 170, 300, "s0"]]), w: [] },
      say: ["Öt hiba van: bithiba, bitbeszúrási, CRC-, ACK- és formai hiba.", "A 6 domináns bit sérti a bitbeszúrást, ezért mindenki eldobja a keretet; az adó újraküldi.", "CRC-hibánál a jelzés az ACK-elválasztó után, a többinél a következő bitben indul.", "Hibaaktív 127-ig, fölötte hibapasszív, TEC 255 fölött bus-off."]
    };
    return [node, waves, bus, frame, arb, err];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, H = "var(--sig2)", LW = "var(--sig1)", n = function (v, d) { return v.toFixed(d).replace(".", ","); };
    var ID = [["A", [0, 1, 1, 0]], ["B", [0, 0, 1, 1]], ["C", [0, 0, 1, 0]]], BUS = [0, 0, 1, 0], OUT = [1, 3, 9];
    return {
      drive: { h: 336, secs: 12, still: 0.7, label: "CAN transceiver: domináns bitnél a felső tranzisztor felfelé, az alsó lefelé húzza a két vezetéket; recesszívnél mindkettő elenged.",
        steps: [[0, "TXD = 1, recesszív. Mindkét tranzisztor zár, senki sem hajtja a buszt. A két vezeték együtt áll 2,5 V-on."], [0.35, "TXD = 0, domináns. Mindkettő kinyit: a felső felhúzza a CAN-H-t, az alsó lehúzza a CAN-L-t. A különbség 2 V."], [0.8, "Újra 1: elengedi. Az ellenálláson át a két vezeték kiegyenlítődik."]],
        draw: function (u, s) {
          var on = u >= 0.35 && u < 0.8, k = u < 0.35 ? 0 : u < 0.8 ? K.ramp(u, 0.35, 0.39) : 1 - K.ramp(u, 0.8, 0.86), x = 124, yH = 100, yL = 164, vh = 2.5 + k, vl = 2.5 - k, o = K.VCC(x, 18, "5 V");
          o += L([[x, 18], [x, 30]]) + K.PFET(x, 58, on) + L([[x, 88], [x, yH]]) + L([[x, yH], [332, yH]], H, 4) + K.DOT(x, yH, H) + L([[x, yL], [332, yL]], LW, 4) + K.DOT(x, yL, LW) + L([[x, yL], [x, 176]]) + K.NFET(x, 206, on) + L([[x, 236], [x, 244]]) + K.GND(x, 244);
          o += L([[246, yH], [246, 118]]) + K.RES(246, 118) + L([[246, 146], [246, yL]]) + T(258, 137, "60 Ω", "", "start");
          o += K.R(6, 114, 66, 40, on ? K.LO : K.OFF, "var(--surface)", 8) + T(39, 131, "TXD", K.B) + T(39, 148, on ? "0" : "1", K.fc(on ? K.LO : K.ON) + "font-size:16px;") + L([[39, 114], [39, 58], [86, 58]], on ? K.HI : K.OFF) + L([[39, 154], [39, 206], [86, 206]], on ? K.HI : K.OFF);
          o += T(332, yH - 12, "CAN-H: " + n(vh, 1) + " V", K.fc(H), "end") + T(332, yL + 22, "CAN-L: " + n(vl, 1) + " V", K.fc(LW), "end") + T(332, 226, on ? "domináns = 0" : "recesszív = 1", K.fc(on ? K.LO : K.ON) + "font-size:16px;", "end");
          if (on) o += K.FLOW([[x, 18], [x, 45], [x - 16, 45], [x - 16, 71], [x, 71], [x, yH], [246, yH], [246, yL], [x, yL], [x, 193], [x - 16, 193], [x - 16, 219], [x, 219], [x, 244]], s, { k: k });
          function kk(q) { return q < 0.35 ? 0 : q < 0.8 ? K.ramp(q, 0.35, 0.39) : 1 - K.ramp(q, 0.8, 0.86); }
          var X = function (q) { return 76 + q * 252; }, A = [], B = [], i; for (i = 0; i <= 84; i++) { var q = i / 84; A.push([X(q), 294 - kk(q) * 24]); B.push([X(q), 298 + kk(q) * 24]); }
          return o + L(A, H, 3) + L(B, LW, 3) + L([[X(u), 264], [X(u), 328]], K.OFF, 1.2, "stroke-dasharray:4 4;") + K.DOT(X(u), 294 - k * 24, H, 4.5) + K.DOT(X(u), 298 + k * 24, LW, 4.5) + T(66, 280, "H", K.fc(H), "end") + T(66, 322, "L", K.fc(LW), "end");
        } },
      noise: { h: 238, secs: 12, still: 0.55, label: "Zaj a két vezetéken: mindkettő együtt ugrál, a különbségük nem változik.",
        steps: [[0, "Nyugodt vonal. A két vezeték szétnyílik, összezár, a különbség tisztán mutatja a biteket."], [0.3, "Jön a zavar! Mindkét vezetéket ugyanannyira rángatja, fel is, le is."], [0.65, "A vevő kivonja egymásból a kettőt, és a rángatás eltűnik. Alul a bitek érintetlenek."]],
        draw: function (u, s) {
          var amp = K.ramp(u, 0.3, 0.36) * (1 - K.ramp(u, 0.94, 1)), A = [], B = [], D = [], i, BT = [1, 0, 1, 1, 0, 0, 1, 0], o = "";
          for (i = 0; i <= 250; i++) { var t = i / 36 + s * 0.9, b = Math.floor(t), f = t - b, v = BT[b % 8] ? 0 : 1, p = BT[(b + 7) % 8] ? 0 : 1, q = p + (v - p) * Math.min(1, f / 0.1), z = amp * (9 * Math.sin(t * 5.3) + 7 * Math.sin(t * 13.1 + 1) + 4 * Math.sin(t * 29)); A.push([80 + i, 74 - q * 18 - z]); B.push([80 + i, 78 + q * 18 - z]); D.push([80 + i, 200 - q * 42]); }
          o += L(A, H, 2.5) + L(B, LW, 2.5) + L([[80, 200], [330, 200]], "var(--border)", 1.2) + L(D, K.HI, 3) + T(72, 62, "CAN-H", K.fc(H), "end") + T(72, 100, "CAN-L", K.fc(LW), "end") + T(72, 176, "H − L", K.fc(K.HI), "end") + T(72, 194, "0 V / 2 V", K.MUT + "font-size:12px;", "end") + L([[8, 134], [332, 134]], "var(--border)", 1);
          return o + (amp > 0.2 ? T(330, 22, "zavar!", K.fc(K.BAD), "end") : T(330, 22, "csend", K.MUT, "end")) + T(205, 228, amp > 0.2 ? "a különbség tiszta marad" : "", K.fc(K.HI));
        } },
      term: { h: 232, secs: 10, still: 0.58, label: "Visszaverődés: nyitott vezetékvégről a jel visszajön, a 120 ohmos lezárás elnyeli.",
        steps: [[0, "Elindul egy bit mindkét vezetéken jobbra."], [0.38, "A nyitott végről visszapattan. A lezárt végen az ellenállás elnyeli, nyoma sincs."], [0.56, "Indul a következő bit. Fent összetalálkozik a visszhanggal, és eltorzul. Lent zavartalan."]],
        draw: function (u) {
          var X0 = 34, X1 = 284, o = "", v = 250 / 0.4;
          [[78, "nyitott vég", 0], [180, "120 Ω a végén", 1]].forEach(function (r) {
            var P = [], R = [], i, g = function (x, c) { var d = (x - c) / 15; return Math.exp(-d * d * d * d); };
            for (i = 0; i <= 250; i += 2) { var x = X0 + i, a = g(x, X0 - 20 + u * v) + g(x, X0 - 20 + (u - 0.66) * v), b = r[2] ? 0 : 0.75 * g(x, 2 * X1 - (X0 - 20 + u * v)); P.push([x, r[0] - 30 * (a + b)]); R.push([x, r[0] - 30 * b, b]); }
            o += T(8, r[0] - 50, r[1], K.B, "start") + L(P, K.HI, 3); var S = R.filter(function (q) { return q[2] > 0.03; }); if (S.length > 1) o += L(S, K.BAD, 3) + (u > 0.44 && u < 0.72 ? T(170, r[0] + 22, "← visszhang", K.fc(K.BAD)) : "");
            o += K.R(8, r[0] - 14, 26, 28, K.ON, "var(--surface)", 4) + L([[34, r[0] + 6], [X1, r[0] + 6]], K.OFF, 1.5) + (r[2] ? L([[X1, r[0]], [X1 + 14, r[0]], [X1 + 14, r[0] - 14]]) + K.RES(X1 + 14, r[0] - 42) + L([[X1 + 14, r[0] - 42], [X1 + 14, r[0] - 50], [X1 + 30, r[0] - 50]]) : L([[X1, r[0] - 8], [X1, r[0] + 14]], K.BAD, 3));
          });
          return o + T(170, 222, u > 0.7 && u < 0.83 ? "fent a két jel összeadódik: torz bit" : "", K.fc(K.BAD));
        } },
      arb: { h: 268, secs: 14, still: 0.9, label: "Arbitráció: a három csomópont bitenként küldi az azonosítóját; aki 1-et küld, de 0-t hall, kiesik. A C nyer.",
        steps: [[0, "1. bit: mindhárman 0-t küldenek, mindenki kopog. Nincs különbség."], [0.22, "2. bit: az A hallgat (1), de kopogást hall (0). Kiszáll, és vevő lesz."], [0.44, "3. bit: a B és a C is 1-et küld, csend van. Mindketten maradnak."], [0.64, "4. bit: a B hallgat, a C kopog. A B kiszáll."], [0.84, "A C nyert: az övé a legkisebb azonosító, és az üzenete végig sértetlen."]],
        draw: function (u, s) {
          var S = [0, 0.22, 0.44, 0.64, 0.84], b = 0, i, j, o = ""; for (i = 0; i < 4; i++) if (u >= S[i]) b = i; var q = (u - S[b]) / (S[b + 1] - S[b]); if (u >= 0.84) q = 1;
          for (i = 0; i < 4; i++) o += T(76 + i * 50, 22, (i + 1) + ". bit", i === b && u < 0.84 ? K.B : K.MUT);
          for (j = 0; j < 4; j++) { var y = 34 + j * 54, bus = j === 3; o += T(14, y + 26, bus ? "busz" : ID[j][0], K.B + (bus ? "" : "font-size:18px;"), "start");
            for (i = 0; i < 4; i++) { var out = !bus && i > OUT[j], fail = !bus && i === OUT[j], show = i < b || i === b && (!bus || q > 0.3), v = bus ? BUS[i] : ID[j][1][i], bad = fail && (i < b || q > 0.5), c = bus ? K.LO : bad ? K.BAD : K.HI; if (!show || out) { o += K.R(56 + i * 50, y, 40, 38, "var(--border)", null, 5, 1.2, "") + (out && show ? T(76 + i * 50, y + 25, "–", K.MUT) : ""); continue; } o += K.R(56 + i * 50, y, 40, 38, c, v ? "var(--bg)" : c, 5, 2.5) + T(76 + i * 50, y + 25, v, "font-size:18px;font-weight:700;fill:" + (v ? c : "var(--bg)") + ";"); }
            if (!bus) { var dead = OUT[j] < b || OUT[j] === b && q > 0.5; o += T(334, y + 25, dead ? "kiesett" : u >= 0.84 ? "nyert!" : ID[j][1][b] ? "hallgat" : "kopog", K.fc(dead ? K.BAD : u >= 0.84 ? K.HI : K.ON), "end"); } else o += T(334, y + 25, u < 0.84 && q > 0.3 ? (BUS[b] ? "csend" : "kopogás") : "", K.fc(K.LO), "end"); }
          return o + T(170, 262, "0 = kopog (domináns)  ·  1 = hallgat (recesszív)", K.MUT);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["10"] = {
    id: "10",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "attekintes", level: "alap", title: "Egy autó, ötven számítógép", src: "E1, E2; G5 P42; H26, H27",
        html: STORY(`<p>100-zal mész az autópályán, és rátaposol a fékre. Ugyanabban a pillanatban a fékegység blokkolásgátlót indít, a motor elveszi a gázt, hátul felgyullad a féklámpa, a tempomat kikapcsol. Négy külön számítógép, a kocsi négy sarkában.</p><p>Honnan tudták mind, hogy fékezel? És mi lenne, ha a szélvédőtörlő épp akkor akart volna „beszélni”?</p>`) +
          `<h3>A megoldás: egyetlen közös vezetékpár</h3><p>Ha mindegyik egységet mindegyikkel külön kábel kötné össze, vastag, drága kábelköteg lenne belőle. A <strong>CAN</strong> (Controller Area Network) ehelyett egyetlen <strong>közös vezetékpárra</strong> fűzi fel őket. A közös vezeték neve <strong>busz</strong>, a rákötött egységé <strong>csomópont</strong> (node).</p>` +
          fig(drawBundle(), "Ugyanaz a négy egység külön vezetékekkel és közös busszal.") +
          "<h3>Hasonlat: csoportos beszélgetés</h3><p>Képzelj el egy csevegőcsoportot, ahol minden üzenetet mindenki megkap, és mindenki a témával kezdi az üzenetét. Mindenki maga dönti el, hogy a téma érdekli-e. A csoport a busz, a tagok a csomópontok, a téma az üzenet <strong>azonosítója</strong>. A CAN ezért <strong>üzenetalapú</strong>: nem címzettnek küldünk, hanem témát jelölünk meg.</p>" +
          "<h3>Egy csomópont három része</h3>" + fig(drawNode(false), "A CAN controller sokszor a mikrovezérlőben van, de lehet külön áramkör is.") +
          "<ul><li><strong>Mikrovezérlő:</strong> a program itt fut. Ez dönti el, mit kell üzenni.</li><li><strong>CAN controller</strong> (vezérlő): a szabályokat ismeri. Összeállítja az üzenetet, kivárja a sorát, ellenőrzi a vett biteket.</li><li><strong>CAN transceiver</strong> (adó-vevő): a biteket feszültséggé alakítja a vezetéken, és vissza.</li></ul><p>A CAN-t a Bosch fejlesztette járművekbe, szabványa az ISO 11898. <strong>Soros</strong> busz: a biteket egymás után viszi át. Olcsó, zavartűrő és könnyen bővíthető, sebessége legfeljebb 1 Mbit/s (másodpercenként egymillió bit). Nincs központ: minden csomópont egyenrangú.</p>" +
          THINK(`A fékegység „fékeznek” üzenetet küld. Kinek címezi?`, `<strong>Senkinek.</strong> A témát írja rá, nem a címzettet. A motor, a féklámpa és a tempomat maga dönti el, hogy ez érdekli.`) +
          SAY(`A CAN soros busz, amelyen sok egyenrangú csomópont osztozik egyetlen vezetékpáron. Üzenetalapú: az üzenetnek azonosítója van, és mindenki megkapja. Egy csomópont mikrovezérlőből, CAN controllerből és CAN transceiverből áll. A controller a szabályokat, a transceiver a feszültségeket kezeli.`),
        keyPoints: ["Sok egység egyetlen közös vezetékpáron: ez a CAN busz.", "Üzenetalapú: az üzenetnek van azonosítója, és mindenki megkapja.", "Csomópont = mikrovezérlő + CAN controller + CAN transceiver.", "Controller: szabályok. Transceiver: feszültségek."]
      },
      {
        id: "ket-vezetek-alap", level: "alap", title: "Kopogás az asztalon: domináns és recesszív", src: "E2; G5 P43; H25",
        html: STORY(`Hatan ültök egy asztalnál, csukott szemmel. Aki 0-t akar mondani, <strong>kopog</strong>. Aki 1-et, <strong>csendben marad</strong>. Ha akár egyvalaki kopog, mindenki kopogást hall. A csend csak akkor csend, ha <strong>mindenki</strong> hallgat. Ha ezt érted, a CAN felét érted.`) +
          `<h3>Két összesodort vezeték</h3>` +
          "<p>A busz két összesodort vezeték: a <strong>CAN-H</strong> és a <strong>CAN-L</strong> (H: magas, L: alacsony). A bitet a két vezeték feszültségének <strong>különbsége</strong> hordozza. Ez a <strong>differenciális jelátvitel</strong>.</p>" +
          "<h3>Miért jó a különbség?</h3><p>Az autóban sok a zavar, ez a vezetékekben apró feszültségingadozást, <strong>zajt</strong> kelt. A két vezeték egymás mellett fut, ezért a zaj mindkettőt közel ugyanannyira emeli meg. A különbségük közben nem változik.</p>" +
          "<h3>Hasonlat: két ember a liftben</h3><p>Akármerre megy a lift, a két ember közti magasságkülönbség ugyanannyi. A lift mozgása a zaj, a két ember a két vezeték, a magasságkülönbségük a jel.</p>" +
          `<h3>A két állapot</h3><p>A kopogás a <strong>domináns</strong> állapot, a csend a <strong>recesszív</strong>:</p>` +
          table(["Állapot", "Bit", "A két vezeték", "Ki hajtja?"], [["<strong>domináns</strong>", "0", "eltér, 2 V-tal", "aki 0-t küld"], ["<strong>recesszív</strong>", "1", "egyforma", "senki"]]) +
          "<p>A csomópont a dominánst <strong>hajtja</strong> (ráadja a két feszültséget), a recesszívnél <strong>elengedi</strong> a buszt. Ezért ha bárki dominánst küld, a busz domináns. Nyugalomban a busz recesszív.</p>" +
          `<p>Nézd meg, mi történik a transceiverben:</p>` +
          LOOP("drive", `Egyszerűsített rajz. Az ellenállás a két lezáróellenállás együtt (60 Ω). A pöttyök az áram útját mutatják.`) +
          TRY(`Próbáld ki több csomóponttal:`) +
          THINK(`Az egyik csomópont 1-et küld, a másik ugyanakkor 0-t. Mi van a buszon?`, `<strong>0.</strong> A kopogás elnyomja a csendet, ezért hívják dominánsnak.`) +
          SAY(`A bitet a CAN-H és a CAN-L feszültségkülönbsége hordozza. Dominánsnál, ami a nulla, 2 volt a különbség, ezt az adó hajtja. Recesszívnél, ami az egy, nincs különbség, a buszt mindenki elengedi. Ha bárki dominánst küld, a busz domináns. A zaj mindkét vezetéket egyformán éri, ezért a különbségből kiesik.`),
        widget: domWidget,
        keyPoints: ["A bitet a CAN-H és a CAN-L különbsége hordozza.", "A zaj mindkét vezetéket közel egyformán éri, ezért a különbségből kiesik.", "Domináns = 0: van különbség. Recesszív = 1: nincs különbség.", "Ha bárki dominánst küld, a busz domináns."]
      },
      {
        id: "vonal-alap", level: "alap", title: "A vonal, amelyik visszhangzik", src: "E3; G5 P44, P46; H29",
        html: STORY(`Üres szobában tapsolsz: visszhangzik. Függönyös szobában: néma csend. A vezeték végén a jel is „tapsol”, és ha nincs ott függöny, <strong>visszajön a saját visszhangja</strong>, és összezavarja a következő bitet.`) +
          `<h3>Egyetlen hosszú vonal</h3>` +
          "<p>A CAN <strong>busztopológiája</strong> (elrendezése) egyetlen hosszú vonal. A csomópontok rövid darabbal, <strong>leágazással</strong> csatlakoznak hozzá.</p>" + FIG_BUS("a busz hossza") +
          `<h3>Mire való a lezáróellenállás?</h3><p>Nézd meg ugyanazt a bitet függöny nélkül és függönnyel:</p>` +
          LOOP("term", `Fent nyitott a vezeték vége, lent 120 Ω zárja le. A zöld a kiküldött jel, a piros a visszavert.`) +
          `<p>A vonal két végén ezért egy-egy <strong>120 Ω</strong>-os <strong>lezáróellenállás</strong> van: ez a függöny, elnyeli a jelet.</p>` +
          "<h3>Hosszabb busz, lassabb adás</h3><p>A jelnek idő kell, hogy végigérjen. Minél hosszabb a vezeték, annál tovább kell tartania egy bitnek, tehát annál kisebb lehet a sebesség:</p><ul><li><strong>1 Mbit/s</strong>: kb. 40 m-ig,</li><li><strong>125 kbit/s</strong> (nyolcadannyi): kb. 500 m-ig.</li></ul>" +
          THINK(`Miért csak a két végére kell ellenállás, a közepén lévő csomópontokhoz nem?`, `Mert visszaverődés ott van, ahol a vezeték <strong>véget ér</strong>. Középen a jel egyszerűen továbbmegy.`) +
          SAY(`A CAN busztopológiája egyetlen vonal rövid leágazásokkal. A két végén egy-egy 120 ohmos lezáróellenállás van, hogy a jel ne verődjön vissza. Minél hosszabb a busz, annál kisebb a sebesség: 1 megabit per szekundum kb. 40 méterig, 125 kilobit kb. 500 méterig.`),
        keyPoints: ["Topológia: egyetlen vonal, rövid leágazásokkal.", "Mindkét végén 120 Ω, hogy a jel ne verődjön vissza.", "Hosszabb busz: kisebb sebesség.", "1 Mbit/s kb. 40 m-ig, 125 kbit/s kb. 500 m-ig."]
      },
      {
        id: "keret-alap", level: "alap", title: "A felcímkézett boríték: az adatkeret", src: "E4, E5, E6; H34",
        html: STORY(`A fékegység két bájtot akar elküldeni. Ha csak úgy kidobná a buszra, senki sem tudná, miről szól, hol kezdődik, és hogy nem sérült-e meg útközben. <strong>Boríték kell köré.</strong>`) +
          `<h3>Mi van a borítékon?</h3>` +
          "<p>A csomópont nem csupasz adatot küld, hanem <strong>adatkeretet</strong> (data frame): az adat köré kötött sorrendben szolgálati biteket tesz. Az éppen küldő csomópont az <strong>adó</strong>, a többi a <strong>vevő</strong>.</p><p><strong>Hasonlat:</strong> egy boríték, amelyre nem a címzett nevét írják, hanem azt, miről szól a levél.</p>" +
          fig(drawEnvelope(), "A keret legfontosabb részei és sorrendjük. A tartalom példa. A nyugtát nem az adó, hanem a vevők adják.") +
          "<ul><li><strong>Azonosító</strong> (identifier): miről szól az üzenet, és mennyire fontos.</li><li><strong>Adat:</strong> 0–8 bájt (1 bájt = 8 bit). Előtte néhány vezérlőbit mondja meg, hány bájt jön.</li><li><strong>CRC:</strong> ellenőrző szám. Az adó a keret elejéből és az adatból számolja, a vevő ugyanúgy újraszámolja. Ha nem egyezik, a keret megsérült.</li><li><strong>ACK</strong> (nyugta): aki hibátlanul vette a keretet, egy domináns bittel jelzi.</li></ul>" +
          "<h3>Szabványos és kiterjesztett azonosító</h3><p>Kétféle hosszúságú azonosító van: a <strong>szabványos</strong> 11 bites, a <strong>kiterjesztett</strong> 29 bites. A hosszabbal több különböző üzenet jelölhető.</p><p>" + MISS + "a csomópontoknak címük van. Valójában az azonosító az üzeneté: minden csomópont minden üzenetet megkap, és az azonosító alapján dönti el, kell-e neki.</p>" +
          THINK(`Két csomópont közül melyik az „azonosító” tulajdonosa: a küldő vagy a fogadó?`, `<strong>Egyik sem.</strong> Az azonosító az üzeneté. Ugyanaz a csomópont többféle azonosítóval is küldhet, például „fordulatszám” és „hűtővíz-hőmérséklet”.`) +
          SAY(`Az adatkeret részei sorrendben: keretkezdet, azonosító, vezérlőbitek, legfeljebb nyolc bájt adat, CRC, nyugta és keretvég. Az azonosító az üzenet témáját és prioritását jelöli, nem címet. A szabványos azonosító 11, a kiterjesztett 29 bites.`),
        keyPoints: ["Keret: kezdés, azonosító, vezérlőbitek, adat, CRC, ACK, vége.", "Az azonosító az üzenetet jelöli, nem a csomópontot.", "Szabványos: 11 bit. Kiterjesztett: 29 bit.", "CRC: sérült-e? ACK: vette-e valaki hibátlanul?"]
      },
      {
        id: "verseny-alap", level: "alap", title: "Ketten egyszerre szólalnak meg", src: "E5, E8; G5 P48, P52",
        html: STORY(`Fékezel, és ugyanabban az ezredmásodpercben az ablaktörlő is üzenni akar. Ha egyszerre beszélnek, az emberek beszéde összefolyik. A CAN-en viszont a fontosabb üzenet <strong>sértetlenül átmegy</strong>, mintha a másik ott sem lett volna.`) +
          `<h3>Ketten egyszerre kezdenek</h3><p>Emlékszel a kopogós játékra? Mindenki bitenként küldi az azonosítóját: 0-nál kopog, 1-nél hallgat, és közben <strong>figyel</strong>. Aki hallgat, de kopogást hall, tudja: van nála fontosabb. Csendben kiszáll.</p>` +
          LOOP("arb", `Rövidített, négybites azonosítók. Zöld cella: a csomópont versenyben van. A busz sora azt mutatja, amit mindenki hall.`) +
          "<p>Ha a busz foglalt, mindenki vár. Ha szabad, és ketten egyszerre kezdenek, a <strong>kisebb azonosító nyer</strong>. Ez a <strong>prioritásalapú buszarbitráció</strong> (prioritás = fontosság, arbitráció = döntés a busz használatáról).</p>" +
          "<p>Nem kell hozzá bíró. Mindkét csomópont az azonosítóját küldi, bitenként, és közben figyeli a buszt. Aki 1-et küld, de 0-t lát, tudja, hogy fontosabb üzenet is van. Abbahagyja, és vevő lesz.</p>" +
          "<p>B üzenete eközben nem sérül meg, neki nem kell újrakezdenie. Az A csomópont később újra próbálja.</p>" +
          table(["", "1. bit", "2. bit", "3. bit"], [["A küld", "0", "1", "<strong>1</strong>, kiesik"], ["B küld", "0", "1", "<strong>0</strong>, nyer"], ["a busz", "0", "1", "0"]]) +
          "<h3>Hiba: hibakeret</h3><p>Minden csomópont ellenőrzi a kereteket. Ha valamelyik hibát talál, <strong>hibakeretet</strong> (error frame) küld: több domináns bitet egymás után. Ezzel szándékosan elrontja a keretet, így a többiek is eldobják. Az adó utána <strong>újraküldi</strong>.</p>" +
          "<h3>Túlterhelés: „várjatok egy kicsit”</h3><p>Ha egy csomópont még az előző keret feldolgozásával van elfoglalva, két keret között <strong>túlterhelési keretet</strong> (overload frame) küldhet. Ez a következő keretet késlelteti, de semmit sem tesz tönkre, ezért nem kell újraküldeni semmit.</p><p>" + MISS + "egy központi egység keresi a hibákat. Valójában minden csomópont maga ellenőriz.</p>" +
          THINK(`Melyik azonosítót adnád a féknek, és melyiket az ablaktörlőnek: 0x010 vagy 0x400?`, `A féknek a <strong>kisebbet</strong>, a 0x010-et. A kisebb szám elején több a 0, vagyis a „kopogás”, ezért az nyer.`) +
          SAY(`Ha ketten egyszerre kezdenek, a kisebb azonosító nyer, és az üzenete sértetlen marad. Aki egyet küld, de nullát lát, abbahagyja, és vevő lesz. Hiba esetén hibakeret teszi érvénytelenné a keretet, és az adó újraküldi. A túlterhelési keret csak időt kér két keret között.`),
        keyPoints: ["Egyszerre kezdésnél a kisebb azonosító nyer, az üzenete sértetlen.", "Aki 1-et küld, de 0-t lát, abbahagyja és vevő lesz.", "Hibakeret: a hibás keretet mindenki eldobja, az adó újraküldi.", "Túlterhelési keret: időkérés két keret között, újraküldés nélkül."]
      },

      // ============================== HALADO
      {
        id: "blokkvazlat", level: "halado", title: "A titkár és a hangosbemondó: controller és transceiver", src: "E1, E2; G5 P42; G6; H26",
        html: STORY(`A vizsgán rákérdeznek: „Mi a különbség a controller és a transceiver között?” Képzelj el egy irodát: az egyik <strong>tudja a szabályokat</strong>, a másiknak <strong>nagy hangja van</strong>.`) +
          `<h3>Ki mit csinál?</h3><p>A mikrovezérlő a főnök: ő tudja, mit kell üzenni. A controller a titkár: megírja a levelet a szabályok szerint, kivárja a sorát, ellenőrzi a választ. A transceiver a hangosbemondó: érti a papírt, és feszültségként kikiabálja a vezetékre.</p>` +
          fig(drawNode(true), "A mikrovezérlő, benne a CAN controller, alatta a CAN transceiver és a buszpár. A nyíl a jel irányát mutatja.") +
          table(["Rész", "Feladata"], [["<strong>mikro~vezérlő</strong>", "a program: előállítja és felhasználja az adatot"], ["<strong>CAN controller</strong>", "a protokoll (a kommunikáció szabályai): keret, arbitráció, CRC, nyugta, hibakezelés, hibaszámlálás"], ["<strong>CAN trans~ceiver</strong>", "a jelszintek: logikai jelből (0 vagy 1) két feszültség a buszon, és vissza"]]) +
          "<h3>A két vonal köztük</h3><ul><li><strong>TXD</strong> (adás): a controller ezen adja a biteket a transceivernek. TXD = 0: a transceiver dominánsra hajtja a buszt. TXD = 1: elengedi.</li><li><strong>RXD</strong> (vétel): a transceiver ezen adja vissza a busz állapotát.</li></ul><p>Az RXD <strong>adás közben is</strong> a busz valódi állapotát mutatja. A controller így összeveti, amit küldött, azzal, ami a buszon van. Ebből látja, hogy elvesztette-e az arbitrációt, megjött-e a nyugta, és hibás-e egy bit.</p>" +
          "<h3>Hol van ez a rétegek között?</h3><p>Az <strong>OSI-modell</strong> hét rétegre osztja a kommunikációt. A CAN a két alsót írja le: a <strong>fizikai</strong> réteget (vezeték, feszültség) és az <strong>adatkapcsolati</strong> réteget (keret, hibaellenőrzés). A felsőbbeket a gyártók határozzák meg.</p><p>" + MISS + "mindkét réteg a controllerben van. Valójában a controller az adatkapcsolati rétegé, a jelszinteket a transceiver adja.</p>" +
          THINK(`Miért olvas a controller akkor is, amikor ő maga ad?`, `Mert csak így veszi észre, ha a buszon <strong>más van, mint amit küldött</strong>: valaki fontosabb beszél, megjött a nyugta, vagy hiba történt.`) +
          SAY(`A CAN controller végzi a keretezést, az arbitrációt, a CRC-t, a nyugtázást és a hibakezelést. A transceiver a logikai jelet alakítja két buszfeszültséggé és vissza. A TXD-n megy az adás, az RXD-n a busz valódi állapota jön vissza, adás közben is.`),
        keyPoints: ["Controller: keret, arbitráció, CRC, nyugta, hibakezelés.", "Transceiver: logikai jel ↔ két feszültség.", "TXD: adás, 0 = domináns. RXD: a busz állapota, adás közben is.", "OSI: fizikai és adatkapcsolati réteg."]
      },
      {
        id: "differencialis", level: "halado", title: "Miért nem zavarja a gyújtás? A differenciális jel", src: "E2; G5 P43; G6; H14, H25",
        html: STORY(`A CAN-kábel a motortérben fut, a gyújtás mellett. Ott minden szikra <strong>rákiabál</strong> a vezetékre. Egy egyszerű vezetéken a jel elveszne. A CAN-en meg sem érzi. Mi a trükk?`) +
          `<h3>A két vezeték feszültsége</h3>` +
          table(["Állapot", "CAN-H", "CAN-L", "Különb~ség"], [["recesszív, 1", "2,5 V", "2,5 V", "0 V"], ["domináns, 0", "3,5 V", "1,5 V", "2 V"]]) + FIG_WAVE() +
          "<p>Domináns bitnél a CAN-H 1 V-tal feljebb, a CAN-L 1 V-tal lejjebb megy: a jel a két éren egymás ellentettje. Recesszívnél senki sem hajtja a vonalat, a két vezeték 2,5 V-on együtt fut.</p>" +
          `<h3>Miért esik ki a zaj?</h3><p>Két ember áll egy liftben. Hiába rángatja őket a lift, a <strong>magasságkülönbségük</strong> ugyanaz. A lift a zaj, a két ember a két vezeték:</p>` +
          LOOP("noise", `Felül a két vezeték, alul a különbségük. A zavar mindkét vezetéken egyforma.`) +
          "<p>A transceiver egyik része, a <strong>differenciálerősítő</strong>, kivonja egymásból a két vezeték jelét:</p><div class='eq' role='math' aria-label='(s plusz n) mínusz ( mínusz s plusz n) egyenlő 2 szorozva s'>(<i>s</i> + <i>n</i>) − (−<i>s</i> + <i>n</i>) = 2 · <i>s</i></div><ul class='eq-parts'><li><strong>s</strong>: a jel: a vezeték eltérése a 2,5 V-tól</li><li><strong>n</strong>: a zaj, amely mindkét vezetéken egyforma</li><li><strong>s + n</strong>: az eltérés a CAN-H vezetéken</li><li><strong>−s + n</strong>: az eltérés a CAN-L vezetéken</li></ul><p>A zaj kiesik, a jel kétszeres lesz: domináns bitnél s = 1 V, a különbség 2 V. Ez akkor igaz, ha a zaj a két éren egyforma. Ezt segíti a <strong>sodrott érpár</strong>. A kábel lehet árnyékolt (fémburkolatú) vagy árnyékolatlan. Összeadásnál épp a jel esne ki.</p>" +
          "<h3>Huzalozott ÉS</h3><p>A busz csak akkor 1, ha az első <strong>és</strong> a második <strong>és</strong> minden további csomópont 1-et küld. Az ÉS műveletet maga a közös vezeték adja. Szemléltető modellje:</p>" + fig(drawAnd([1, 0, 1]), "Egyetlen közös vonal felhúzó ellenállással és három tranzisztorral. A tranzisztor elektronikus kapcsoló: ha 0-t küld a csomópont, vezet, és a földre (0 V-ra) húzza a vonalat. A felhúzó ellenállás a tápfeszültségre köti a vonalat, ezért a vonal értéke 1, amíg senki sem húzza le. Itt B vezet, ezért a vonal domináns.") +
          "<p>A felhúzó és a három tranzisztor <strong>csak modell</strong>. A valódi transceiver két vonalat hajt: a CAN-H-t fel, a CAN-L-t le.</p><p>" + MISS + "a CAN aszimmetrikus, vagyis egy vezetéken, a földhöz képest viszi a jelet. Valójában szimmetrikus, differenciális: két vezeték különbségét méri.</p>" +
          TRY(`Kapcsold a biteket, és állítsd a zajt:`) +
          THINK(`Miért sodorják össze a két eret?`, `Hogy a zaj <strong>mindkettőt egyformán</strong> érje. Ha az egyik közelebb lenne a zavarforráshoz, a különbségben is maradna zaj.`) +
          SAY(`Recesszív állapotban mindkét vezeték 2,5 volton van, a különbség nulla. Domináns állapotban a CAN-H 3,5, a CAN-L 1,5 volt, a különbség 2 volt. A vevő kivonja egymásból a kettőt, ezért az egyforma zaj kiesik, a jel pedig megduplázódik. A busz huzalozott ÉS-ként működik.`),
        widget: diffWidget,
        keyPoints: ["Recesszív (1): 2,5 / 2,5 V, különbség 0 V.", "Domináns (0): 3,5 / 1,5 V, különbség 2 V.", "(s + n) − (−s + n) = 2s: az egyforma zaj kiesik.", "Huzalozott ÉS: a busz csak akkor 1, ha mindenki 1-et küld."]
      },
      {
        id: "topologia", level: "halado", title: "Vonal, lezárás, hossz: a számok", src: "E3; G5 P44, P46; H29",
        html: STORY(`Egy szerelő multiméterrel mér a két vezeték között. 60 Ω: elégedetten bólint. 120 Ω: „hiányzik az egyik!” <strong>Honnan tudta?</strong>`) +
          `<h3>A vonal szabályai</h3>` +
          "<ul><li><strong>Vonalas busz:</strong> egy fővezeték, rövid leágazásokkal. 1 Mbit/s-nál egy leágazás legfeljebb kb. <strong>0,4 m</strong>.</li><li><strong>Lezárás:</strong> 120 Ω a CAN-H és a CAN-L között, <strong>csak a két végen</strong>. Közbülső csomópontnál nincs.</li><li><strong>Miért 120 Ω?</strong> Ekkora a kábel hullámimpedanciája, vagyis ekkorának „érzi” a jel a vezetéket. Ha a végén ugyanekkora ellenállás van, a jel nem verődik vissza. Ez az <strong>impedanciaillesztés</strong>.</li><li><strong>Ellenőrzés:</strong> a két 120 Ω párhuzamosan <strong>60 Ω</strong>. Kikapcsolt buszon ennyi mérhető a CAN-H és a CAN-L között.</li></ul>" +
          "<h3>Sebesség és hossz</h3>" + table(["Sebesség", "Hossz, kb.", "1 bit ideje"], [["1 Mbit/s", "40 m", "1 µs"], ["500 kbit/s", "100 m", "2 µs"], ["250 kbit/s", "250 m", "4 µs"], ["125 kbit/s", "500 m", "8 µs"], ["50 kbit/s", "1000 m", "20 µs"]]) +
          "<p>Ezek ökölszabályok, a pontos érték a késleltetésektől függ. 1 Mbit/s-nál a 40 m a szokásos szám, de van, aki csak 30 m-t enged. A busz akár 1000 m is lehet, csak lassabban.</p>" +
          TRY(`Vedd ki az ellenállásokat, és állítsd a hosszt:`) +
          THINK(`És ha a szerelő 40 Ω-ot mér?`, `Akkor <strong>három</strong> 120 Ω-os ellenállás van bekötve párhuzamosan. Valaki tett egyet egy közbülső csomóponthoz is.`) +
          SAY(`Vonalas busz, 1 megabitnél legfeljebb kb. 0,4 méteres leágazásokkal. A lezárás 120 ohm mindkét végen, mert ekkora a kábel hullámimpedanciája, a kettő párhuzamosan 60 ohm. Ökölszabály: 1 megabit 40 méter, 500 kilobit 100 méter, 125 kilobit 500 méter.`),
        widget: busWidget,
        keyPoints: ["Vonalas busz, leágazás 1 Mbit/s-nál legfeljebb kb. 0,4 m.", "120 Ω mindkét végen, együtt 60 Ω.", "Lezárás nélkül a jel visszaverődik és torzul.", "1 Mbit/s: 40 m; 500: 100 m; 250: 250 m; 125: 500 m; 50 kbit/s: 1000 m."]
      },
      {
        id: "adatkeret", level: "halado", title: "A keret mezőről mezőre", src: "E4; G6; H30, H33, H51",
        html: STORY(`Ezt a sort kérik fel a táblára. Hét mező, mindegyiknek <strong>egyetlen feladata</strong> van. Ne a rövidítést tanuld, hanem a kérdést, amire válaszol.`) +
          `<h3>A hét mező</h3><p>Kezdődik? (SOF) Miről szól? (arbitrációs) Milyen hosszú? (vezérlő) Mi az? (adat) Ép? (CRC) Megkaptátok? (ACK) Vége? (EOF)</p>` +
          fig(drawFrame(false, false, -1, false), "A szabványos adatkeret. A szám a bitek száma. A vonal felül recesszív (1), alul domináns (0), a sáv a tartalomtól függ. ARB.: arbitrációs mező, VEZ.: vezérlőmező.") +
          table(["Mező", "Bit", "Szerepe"], [["<strong>SOF</strong>", "1", "keretkezdet, domináns; ehhez szinkroni~zálnak"], ["<strong>Arbitrá~ciós</strong>", "12 vagy 32", "azonosító és RTR: téma, prioritás, kerettípus"], ["<strong>Vezérlő</strong>", "6", "IDE, fenntartott bit, DLC (az adat hossza)"], ["<strong>Adat</strong>", "0–64", "0–8 bájt hasznos tartalom"], ["<strong>CRC</strong>", "15 + 1", "hibaellen~őrzés, majd recesszív elválasztó"], ["<strong>ACK</strong>", "1 + 1", "nyugtázó bit, majd recesszív elválasztó"], ["<strong>EOF</strong>", "7", "keretvég, recesszív"]]) +
          "<p>Az <strong>RTR</strong> bit mutatja, hogy a keret adatot visz vagy adatot kér, az <strong>IDE</strong> bit azt, hogy szabványos vagy kiterjesztett az azonosító. A <strong>fenntartott bit</strong> későbbi célra van félretéve, az értéke 0. A részletek az adatkeret fejezetében jönnek.</p><p>A keret után <strong>IFS</strong> (keretköz) jön: legalább 3 recesszív bit. A vevők ekkor dolgozzák fel az adatot. Új keret ekkor még nem indulhat, csak túlterhelési keret.</p>" +
          "<p>A <strong>DLC</strong> (data length code) 4 bites szám: hány adatbájt jön. Ebből tudja a vevő, hol kezdődik a CRC.</p>" +
          "<p>Külön órajelvezeték nincs. A csomópontok a jel recesszív → domináns éleihez (szintváltásaihoz) igazítják a saját órájukat, először a SOF élénél.</p><p>" + MISS + "a control field ellenőrző mező. Valójában <strong>vezérlőmező</strong>, ellenőrzésre a CRC való.</p>" +
          TRY(`Járd végig a keretet:`) +
          THINK(`0 bájtos adatkeretet küldesz. Van értelme?`, `<strong>Van.</strong> Maga az azonosító is üzenet lehet, például „nyitva az ajtó”. A DLC ilyenkor 0, és a CRC rögtön a vezérlőmező után jön.`) +
          SAY(`A mezők sorrendje: SOF, arbitrációs mező, vezérlőmező, adatmező, CRC, ACK, EOF, utána keretköz. A bitszámok: 1, 12 vagy 32, 6, 0–64, 15 plusz 1, 1 plusz 1, 7, és legalább 3. A DLC adja meg az adatbájtok számát. Órajelvezeték nincs, a csomópontok az élekhez szinkronizálnak.`),
        widget: frameWidget,
        keyPoints: ["Sorrend: SOF, arbitrációs, vezérlő, adat, CRC, ACK, EOF, utána IFS.", "Bitszám: 1, 12 (32), 6, 0–64, 15 + 1, 1 + 1, 7, utána 3.", "DLC: az adatbájtok száma (0–8).", "Nincs órajelvezeték: a recesszív → domináns élekre szinkronizálnak."]
      },
      {
        id: "azonositok", level: "halado", title: "11 vagy 29 bit? Kétféle azonosító", src: "E4; H32",
        html: STORY(`2048 féle üzenet. Soknak hangzik? Egy teherautóban, ahol minden gyártó a saját üzeneteit akarja, gyorsan elfogy. Kellett egy <strong>hosszabb</strong> azonosító, de úgy, hogy a régi eszközök se akadjanak meg.`) +
          `<h3>Rövid és hosszú</h3>` +
          fig(drawIds(), "Az arbitrációs mező és a vezérlőmező bitjei adatkeretben. Középen a bitszám, alul az érték. ID: azonosító, r0, r1: fenntartott bitek.") +
          table(["", "Szabvá~nyos", "Kiter~jesztett"], [["változat", "CAN 2.0A", "CAN 2.0B"], ["azonosító", "11 bit", "11 + 18 = 29 bit"], ["üzenetek", "2<sup>11</sup> = 2048", "2<sup>29</sup> = 536 870 912"], ["IDE", "0, domináns", "1, recesszív"], ["arbitrációs mező", "12 bit", "32 bit"]]) +
          "<ul><li><strong>IDE</strong> (identifier extension): megmutatja, melyik fajta. Szabványosnál a vezérlőmezőben van, kiterjesztettnél az arbitrációs mezőben.</li><li><strong>SRR</strong>: recesszív helykitöltő bit a kiterjesztett keretben, ott, ahol a szabványosban az RTR van.</li><li><strong>r0, r1:</strong> fenntartott bitek, az adó 0-t küld bennük.</li></ul>" +
          "<h3>Adatkeret vagy adatkérő keret?</h3><p>Az <strong>RTR</strong> (remote transmission request) bit dönti el:</p><ul><li><strong>RTR = 0, domináns: adatkeret</strong> (data frame). Adatot visz.</li><li><strong>RTR = 1, recesszív: adatkérő keret</strong> (remote frame). Adatot kér: az azonosító mondja meg, mit. Nincs adatmezője, ezért a kért adat hosszával rövidebb.</li></ul><p>Ha azonos azonosítóval egyszerre indul egy adatkeret és egy adatkérő keret, az adatkeret nyer, mert az RTR bitje domináns.</p>" +
          THINK(`Az adatkérő keretben nincs adat. Akkor mire jó?`, `Olyan, mint egy <strong>üres boríték</strong>, rajta: „kérem a hűtővíz hőmérsékletét”. Akinél megvan, elküldi adatkeretben, ugyanazzal az azonosítóval.`) +
          SAY(`A szabványos azonosító 11 bites, ez 2048 féle üzenet, az IDE bit nulla. A kiterjesztett 29 bites, az IDE egy. Az RTR bit dönti el, hogy adatkeret vagy adatkérő keret: nullánál adatot visz, egynél adatot kér, és nincs adatmezője.`),
        keyPoints: ["Szabványos: 11 bit, 2048 azonosító, IDE = 0.", "Kiterjesztett: 11 + 18 = 29 bit, IDE = 1, SRR = 1.", "RTR = 0: adatkeret. RTR = 1: adatkérő keret, adatmező nélkül.", "Arbitrációs mező: 12, illetve 32 bit."]
      },
      {
        id: "arbitracio", level: "halado", title: "A verseny bitről bitre", src: "E5; G5 P48; G6; H31",
        html: STORY(`A vizsgán felírnak három azonosítót: „Ki nyer, és ki hol esik ki?” Ha tudsz kopogni, tudod a választ is. <strong>Soronként egy bit</strong>, balról jobbra.`) +
          `<h3>A szabály</h3>` +
          "<p>Az azonosító egyben a prioritás: <strong>a kisebb azonosító a fontosabb</strong>. Ennek oka, hogy a 0 domináns, és felülírja az 1-et.</p><ol><li>A versenyzők a SOF után az azonosítót küldik, a legnagyobb helyi értékű bittel (<strong>MSB</strong>) kezdve.</li><li>Mindegyik minden bitnél visszaolvassa a buszt.</li><li>Aki recesszívet küldött, de dominánst lát, <strong>kiesik</strong>, és vevő lesz.</li><li>Aki a végén marad, zavartalanul befejezi a keretét.</li></ol>" +
          "<h3>Példa három csomóponttal</h3><p>A bitek számozása: 10 az MSB, 0 az utolsó.</p>" + fig(drawArb(COURSE, 12, true), "A: 11001011111, B: 11001111111, C: 11001010001. S: SOF. Felső vonal: 1, alsó: 0. A piros bitnél esik ki a csomópont.") +
          "<ul><li>10–6. bit: mindhárman azonosat küldenek, senki sem esik ki.</li><li><strong>5. bit:</strong> a B csomópont 1-et küld, a busz 0, ezért kiesik.</li><li><strong>3. bit:</strong> az A csomópont 1-et küld, a busz 0, ezért kiesik.</li><li>C nyer: az övé a legkisebb azonosító.</li></ul>" +
          "<h3>Következmények</h3><ul><li>Az arbitráció <strong>nem roncsoló</strong>: a nyertes kerete sértetlen, nem veszett el idő. A vesztesek a busz felszabadulása után automatikusan újra próbálják.</li><li>Ugyanazt az azonosítót adatkeretben csak egy csomópont használhatja, különben az arbitráció nem tudna dönteni.</li><li>Sok üzenetnél a kis prioritásúak ritkán jutnak szóhoz.</li></ul><p>" + MISS + "az eszköznek van prioritása. Valójában az üzenetnek: egy csomópont fontos és kevésbé fontos üzenetet is küldhet.</p>" +
          TRY(`Írj be saját azonosítókat, és jósold meg a győztest:`) +
          THINK(`Miért nem tűnik fel a nyertesnek, hogy versenyzett?`, `Mert minden bitnél <strong>azt olvasta vissza, amit küldött</strong>. Az ő szemszögéből végig egyedül volt a buszon.`) +
          SAY(`A kisebb azonosító a fontosabb, mert a nulla domináns, és felülírja az egyet. Mindenki az azonosítóját küldi, a legnagyobb bittel kezdve, és visszaolvassa a buszt. Aki recesszívet küldött, de dominánst lát, kiesik. Az arbitráció nem roncsoló: a nyertes kerete sértetlen, a többiek később újra próbálják.`),
        widget: arbWidget,
        keyPoints: ["Kisebb azonosító = nagyobb prioritás.", "Aki 1-et küld, de 0-t lát, kiesik és vevő lesz.", "Példa: B az 5., A a 3. bitnél esik ki, C nyer.", "Nem roncsoló: a nyertes kerete sértetlen."]
      },

      // ============================== INTENZIV
      {
        id: "crc-ack", level: "intenziv", title: "„Ép?” és „Megkaptátok?” – CRC és ACK", src: "E6; G5 P49; H34, H35, H36",
        html: STORY(`Csomagot küldesz. Két dolog érdekel: <strong>nem tört-e el</strong>, és <strong>átvette-e valaki</strong>. A CAN-keret végén pontosan ez a két kérdés áll.`) +
          `<h3>CRC: megsérült-e a keret?</h3><p>Olyan, mint amikor a csomagra ráírod: „17 darab”. A címzett is megszámolja. Ha 16 van benne, baj történt útközben.</p>` +
          "<p>A <strong>CRC</strong> (cyclic redundancy check, ciklikus redundancia-ellenőrzés) 15 bites kód. Az adó a SOF-ból, az arbitrációs mezőből, a vezérlőmezőből és az adatmezőből számolja, és a keretbe teszi. A vevő ugyanazzal a szabállyal újraszámolja. Ha a kettő nem egyezik, a keret hibás.</p>" +
          "<p>Aki eltérést talál, hibakeretet küld, és a keretet mindenki eldobja. Ha minden vevő hibásnak látja, valószínűleg az adó a hibás, de a vezeték zavara is lehet az ok.</p>" +
          "<h3>ACK: vette-e valaki hibátlanul?</h3>" + fig(drawAck(), "Az ACK mező a kiemelt ACK-rés és az utána álló elválasztó. Felső vonal: recesszív, alsó: domináns. A vevő küld, az adó figyel.") +
          "<ol><li>Az adó az <strong>ACK-résben</strong> (ACK slot) recesszívet küld, vagyis elengedi a buszt.</li><li>Minden csomópont, amelyik hibátlanul vette a keretet, dominánsra húzza. Az is, amelyiknek az üzenet nem kell.</li><li>Az adó 0-t olvas vissza: megvan a nyugta. Ha 1-et lát, <strong>ACK-hiba</strong> van, és újraküldi a keretet.</li></ol>" +
          "<h3>Mit bizonyít a nyugta?</h3><ul><li><strong>Igen:</strong> legalább egy csomópont hibátlanul vette a keretet.</li><li><strong>Nem:</strong> nem mondja meg, ki volt az, és azt sem, hogy megkapta-e, akinek szántuk.</li></ul><p>" + MISS + "az ACK mező második bitje a nyugta. Valójában az első; a második a mindig recesszív elválasztó.</p>" +
          THINK(`Egyetlen csomópont van a buszon, és küld egy keretet. Mi történik?`, `Senki sem nyugtázza, ezért <strong>ACK-hiba</strong> van, és újra meg újra elküldi. Kezdők gyakran órákig keresik ezt a „hibát” az asztalon.`) +
          SAY(`A CRC 15 bites ellenőrző kód: az adó kiszámolja, a vevő újraszámolja, eltérésnél hibás a keret. Az ACK-résben az adó recesszívet küld, a hibátlanul vevő csomópontok dominánsra húzzák. A nyugta azt bizonyítja, hogy legalább egy csomópont hibátlanul vette, azt nem, hogy melyik.`),
        keyPoints: ["CRC: 15 bit, a SOF-tól az adatmező végéig számolva; a vevő újraszámolja.", "ACK-rés: az adó 1-et küld, a hibátlanul vevők 0-ra húzzák.", "ACK = legalább egy csomópont hibátlanul vette.", "Nincs nyugta: ACK-hiba, újraküldés."]
      },
      {
        id: "bitstuffing", level: "intenziv", title: "Öt egyforma után egy csalás: a bitbeszúrás", src: "E4, E7; G5 P50; H30, H37",
        html: STORY(`Valaki csukott szemmel számolja a másodperceket, és minden kopogásnál igazít az óráján. Ha viszont fél percig <strong>nincs kopogás</strong>, elcsúszik. Hogyan éred el, hogy sose legyen túl hosszú csend?`) +
          `<h3>Ha túl sokáig nem történik semmi</h3>` +
          "<p>A CAN <strong>NRZ</strong> kódolású (non-return-to-zero): a szint a bit alatt végig állandó. Sok azonos bit alatt ezért egyetlen <strong>él</strong> (szintváltás) sincs. A csomópontok viszont éppen a recesszív → domináns élekhez igazítják az órájukat. Él nélkül az órák lassan elcsúsznának egymástól.</p>" +
          "<h3>A szabály</h3><p><strong>Bitbeszúrás</strong> (bit stuffing): 5 azonos bit után az adó beszúr egy <strong>ellentétes</strong> bitet. A vevő tudja ezt, és eltávolítja. Így mindig van él, és az adat sem változik.</p>" +
          fig(drawStuff([["az adó bitjei: 13", plain(stuff([0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1])).map(function (q) { return [q[0], 0]; })], ["a buszon: 15", stuff([0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1])], ["a vevő eltávolítás után: 13", plain(stuff([0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1]))]]), "0000011110001 → 000001111100001 → 0000011110001. Színes: a beszúrt bit.") +
          "<ul><li>Öt 0 után egy 1 kerül be.</li><li>Ez a beszúrt 1 és az utána jövő négy 1 megint öt azonos bit, ezért most egy 0 kerül be. <strong>A beszúrt bit is beleszámít</strong> a következő sorozatba.</li></ul>" +
          "<h3>Hol érvényes?</h3><p>A SOF-tól a CRC kódjának végéig. Az elválasztók, az ACK és az EOF kötött formájú, oda nem kerül beszúrt bit.</p><p>Hat azonos bit ezen a szakaszon <strong>szabálytalan</strong>. Erre épül a hibajelzés: a hibakeret eleje a <strong>hibajelző</strong>. Az ép (hibaaktív) csomópont ilyenkor szándékosan 6 domináns bitet küld, így minden csomópont észreveszi.</p><p>" + MISS + "az NRZ jelenti a bitbeszúrást. Valójában az NRZ csak azt mondja ki, hogy a szint a bit alatt állandó; a beszúrás külön szabály.</p>" +
          `<div data-widget></div>` +
          THINK(`Az adó ezt küldené: 111111 (hat egyes). Mi megy ki a buszra?`, `<strong>1111101</strong>: öt egyes után egy beszúrt nulla, aztán a hatodik egyes. A vevő kiveszi a nullát.`) +
          SAY(`A csomópontok a jel éleihez igazítják az órájukat. Hogy mindig legyen él, az adó öt azonos bit után beszúr egy ellentétes bitet, a vevő pedig eltávolítja. A szabály a SOF-tól a CRC végéig él, ott hat azonos bit hibát jelent, és erre épül a hibajelzés.`),
        widget: stuffWidget,
        keyPoints: ["5 azonos bit után egy ellentétes bit jön, a vevő eltávolítja.", "Célja: legyen elég él a szinkronizáláshoz.", "A beszúrt bit beleszámít a következő sorozatba.", "Érvényes: SOF-tól a CRC végéig. 6 azonos bit itt hiba."]
      },
      {
        id: "sebesseg-hossz", level: "intenziv", title: "Miért lassabb a hosszú busz? És három ravasz kérdés", src: "E3, E5; G5 P43, P45, P47, P51",
        html: STORY(`Az asztal 40 méter hosszú. Kopogsz a végén. Mire a túloldalon meghallják, és ők visszakopognak, <strong>idő telik el</strong>. Ha te addigra már a következő bitnél jársz, lemaradsz a válaszról.`) +
          "<h3>Miért függ a sebesség a hossztól?</h3><p>Az arbitrációnál és a nyugtánál a válasznak <strong>még ugyanazon a biten belül</strong> meg kell érkeznie. Ezért egy bit alatt a jelnek el kell jutnia a legtávolabbi csomópontig, és onnan a válasznak vissza is kell érnie:</p>" + fig(drawTrip(), "Az A csomópont 1-et küld, a legtávolabbi B 0-t. Az A csak akkor veszi észre, ha B bitje a leolvasás előtt visszaér. Az arányok nem mérethűek.") +
          "<p>Hosszabb busz → hosszabb oda-vissza út → hosszabb bitidő → kisebb sebesség. 1 Mbit/s-nál egy bit 1 µs, 125 kbit/s-nál 8 µs: több idő jut az útra.</p>" +
          "<h3>Szabványos és kiterjesztett keret azonos kezdettel</h3><p>Ha az első 11 azonosítóbit egyforma, a <strong>szabványos nyer</strong> a kiterjesztett ellen:</p>" + table(["A 11 bit után", "1. bit", "2. bit"], [["szabványos adatkeret", "RTR = <strong>0</strong>", "IDE = 0"], ["kiterjesztett keret", "SRR = <strong>1</strong>", "IDE = 1"], ["a busz", "0", "0"]]) +
          "<p>A kiterjesztett már az SRR-nél kiesik. Ha a szabványos adatkérő keret (RTR = 1), akkor az IDE dönt, ugyanúgy a szabványos javára.</p>" +
          "<h3>Mikor nem hiba, ha mást látok, mint amit küldtem?</h3><p>Bithiba az, ha az adó mást olvas vissza, mint amit küldött. A keret küldése közben két kivétel van, mindkettőben recesszívet küld és dominánst lát:</p><ul><li>az arbitrációs mezőben: elvesztette az arbitrációt;</li><li>az ACK-résben: megjött a nyugta.</li></ul>" +
          "<h3>Mikor domináns a jel a vevőnek?</h3><p>Ha a különbség legalább <strong>0,9 V</strong>, domináns; ha legfeljebb <strong>0,5 V</strong>, recesszív. A 2 V és a 0 V mindkettőtől távol van, ezért marad tartalék a zajra.</p>" +
          THINK(`Megduplázod a busz hosszát. Mit kell tenned a sebességgel?`, `Kb. <strong>felezni</strong>. Kétszer akkora úthoz kétszer annyi idő kell egy biten belül. (A táblázat ökölszabályai is nagyjából így viselkednek.)`) +
          SAY(`Az arbitráció és a nyugta miatt egy biten belül a jelnek el kell érnie a legtávolabbi csomópontig és vissza. Ezért hosszabb buszhoz hosszabb bitidő, vagyis kisebb sebesség tartozik. Azonos első 11 bitnél a szabványos keret nyer a kiterjesztett ellen.`),
        keyPoints: ["Egy bit alatt a jelnek oda és vissza is kell érnie.", "Azonos 11 bitnél a szabványos keret nyer, mert az SRR és az IDE a kiterjesztettben recesszív.", "Nem bithiba: elvesztett arbitráció és nyugta.", "Vevőküszöb: 0,9 V-tól domináns, 0,5 V-ig recesszív."]
      },
      {
        id: "hibakeret", level: "intenziv", title: "„Állj, ez rossz!” – a hibakeret", src: "E8; G5 P50; G6; H28, H36, H38, H39",
        html: STORY(`A hatból egyvalaki rosszul hallott egy bitet. Nem szól oda halkan, hanem <strong>dörömböl az asztalon</strong>. Mindenki eldobja, amit addig leírt, és az üzenet jön elölről. Durva, de így senkinél sem marad hibás adat.`) +
          "<h3>Az öt hibatípus</h3>" + table(["Hiba", "Mi történt?", "Ki veszi észre?"], [["<strong>bithiba</strong>", "a busz más, mint a küldött bit", "az adó"], ["<strong>bit~beszúrási</strong>", "6 azonos bit a SOF és a CRC vége között", "bármelyik csomópont"], ["<strong>CRC-hiba</strong>", "a számolt CRC más, mint a kapott", "a vevő"], ["<strong>ACK-hiba</strong>", "az ACK-rés recesszív maradt", "az adó"], ["<strong>formai</strong>", "kötötten recesszív helyen (elválasztó, EOF) domináns bit", "bármelyik csomópont"]]) +
          "<h3>A hibakeret felépítése</h3>" + FIG_EF() +
          "<ol><li><strong>Hibajelző</strong> (error flag): ép csomópontnál 6 domináns bit. Szándékosan megsérti a bitbeszúrás szabályát.</li><li><strong>A többiek válasza:</strong> 0–6 további domináns bit. Ők is elküldik a saját hibajelzőjüket. Ha egyszerre vették észre a hibát, a jelzők egybeesnek, és nincs többletbit.</li><li><strong>Elválasztó</strong> (error delimiter): 8 recesszív bit.</li></ol><p>Összesen tehát 6–12 domináns és 8 recesszív bit. A folyamatban lévő keret megsemmisül, mindenki eldobja, az adó pedig <strong>újraküldi</strong>.</p>" +
          "<h3>Mikor indul?</h3><ul><li>CRC-hibánál az <strong>ACK-elválasztó után</strong>.</li><li>A többi hibánál a hiba utáni <strong>következő bitben</strong>.</li></ul>" +
          "<h3>Aktív és passzív hibajelző</h3>" + fig(drawFlags(), "A passzív hibajelző recesszív, ezért más csomópont keretét nem tudja elrontani.") +
          "<p>Az ép csomópont aktív, domináns hibajelzőt küld. Az a csomópont, amelyik már sokat hibázott, csak passzívat. Hogy melyik mikor, azt a hibaállapot dönti el.</p>" +
          `<div data-widget></div>` +
          THINK(`Miért pont hat domináns bit a hibajelző?`, `Mert öt azonos után <strong>muszáj</strong> lenne egy ellentétes bitnek jönnie. A hatodik azonos bit szabálytalan, ezért mindenki biztosan észreveszi.`) +
          SAY(`Öt hibatípus van: bithiba, bitbeszúrási, CRC-, ACK- és formai hiba. A hibakeret hat domináns bitből, a többiek legfeljebb hat domináns bitnyi válaszából és nyolc recesszív bitből áll. A hibás keretet mindenki eldobja, az adó pedig újraküldi.`),
        widget: errWidget,
        keyPoints: ["Öt hiba: bit-, bitbeszúrási, CRC-, ACK- és formai hiba.", "Hibakeret: 6 domináns + 0–6 domináns válasz + 8 recesszív.", "CRC-hibánál az ACK-elválasztó után, másnál a következő bitben indul.", "A keret megsemmisül, az adó újraküldi."]
      },
      {
        id: "hibaallapotok", level: "intenziv", title: "Aki sokat téved, hallgasson", src: "E8; H40, H41, H50",
        html: STORY(`És ha az elromlott valaki maga a dörömbölő? Folyton „hibát” kiált, és senki sem jut szóhoz. A CAN-ben erre is van szabály: <strong>büntetőpontok</strong>. Aki sokat gyűjt, elhallgat, végül kiküldik.`) +
          `<h3>A büntetőpontok</h3>` +
          "<p>Egy elromlott csomópont a hibajelzőivel az egész buszt megbéníthatná. Ezért minden controller számolja a hibáit, és fokozatosan visszavonul.</p><ul><li><strong>TEC</strong> (transmit error counter): adási hibaszámláló.</li><li><strong>REC</strong> (receive error counter): vételi hibaszámláló.</li></ul><p>A számlálás súlyozott: adási hiba <strong>+8</strong>, vételi hiba jellemzően <strong>+1</strong>, sikeres átvitel <strong>−1</strong>.</p>" + fig(drawStates(), "A három állapot és az átmenetek feltételei.") +
          table(["Állapot", "Feltétel", "Mit tehet?"], [["<strong>hiba~aktív</strong> (error active)", "TEC és REC legfeljebb 127", "mindent; hibajelzője 6 domináns bit"], ["<strong>hiba~passzív</strong> (error passive)", "TEC vagy REC több, mint 127", "ad és vesz; hibajelzője 6 recesszív bit"], ["<strong>bus-off</strong> (leválasz~tott)", "TEC több, mint 255", "nem vesz részt a forgalom~ban"]]) +
          "<ul><li><strong>Hibapasszívból vissza:</strong> ha TEC és REC is újra legfeljebb 127. A számlálók nem nullázódnak, sikeres átvitelenként csökkennek.</li><li><strong>Bus-offból vissza:</strong> újrainicializálás kell (a program újraindítja a controllert), majd 128-szor 11 recesszív bit kivárása.</li></ul><p>" + MISS + "a hibapasszív csomópont nem adhat. Valójában adhat és vehet, csak domináns hibajelzőt nem küldhet.</p>" +
          `<div data-widget></div>` +
          THINK(`Miért +8 az adási hiba, és csak −1 a siker?`, `Hogy a hibás csomópont <strong>gyorsan</strong> visszavonuljon, és lassan nyerje vissza a bizalmat. Ha kilenc átvitelből egynél több rossz, a pontjai nőnek.`) +
          SAY(`Minden controller számolja az adási és a vételi hibáit. 127-ig hibaaktív, domináns hibajelzőt küld. 127 felett hibapasszív: adhat és vehet, de a hibajelzője recesszív. Ha az adási számláló meghaladja a 255-öt, bus-off, leválik a buszról, és újrainicializálás után térhet vissza.`),
        widget: stateWidget,
        keyPoints: ["TEC: adási, REC: vételi hibaszámláló; hiba +8, illetve +1, siker −1.", "Hibapasszív: TEC > 127 vagy REC > 127. Bus-off: TEC > 255.", "A hibapasszív is adhat, de a hibajelzője recesszív.", "Bus-offból újrainicializálás és 128 × 11 recesszív bit után térhet vissza."]
      },
      {
        id: "tulterheles", level: "intenziv", title: "„Egy pillanat, még írom!” – a túlterhelési keret", src: "E8; G5 P52; H38, H42",
        html: STORY(`Diktálnak neked, és nem győzöd leírni. Nem az a baj, hogy rossz a szöveg, csak <strong>egy lélegzetvételnyi szünet</strong> kell. Fölteszed a kezed. Ez a túlterhelési keret.`) +
          `<h3>Időkérés két keret között</h3>` +
          "<p>A <strong>túlterhelési keret</strong> (overload frame) időkérés: a csomópont még nem készült fel a következő keretre.</p>" + fig(drawEF(true), "A túlterhelési keret az EOF után, az IFS alatt kezdődik. Utána új, teljes IFS jön. A formája olyan, mint a hibakereté.") +
          "<ul><li>6 domináns bites <strong>túlterhelési jelző</strong>, a többiek válaszával együtt 6–12 bit, majd 8 recesszív bit.</li><li>Egymás után legfeljebb <strong>kettő</strong> küldhető.</li><li>Az előző keret már sértetlenül megérkezett, ezért <strong>nincs újraküldés</strong>.</li></ul>" +
          "<h3>Hibakeret és túlterhelési keret</h3>" + table(["", "Hibakeret", "Túlterhelési"], [["forma", "6–12 domináns + 8 recesszív", "ugyanaz"], ["oka", "hiba egy keretben", "idő kell a feldolgo~záshoz"], ["mikor?", "a hibás keret közben", "keretek között, az IFS alatt"], ["hatása", "a keret meg~semmisül", "a következő keret késik"], ["újra~küldés", "van", "nincs"]]) +
          "<p>A kettőt tehát nem az alakja, hanem a <strong>helye</strong> különbözteti meg. Az IFS-ben megjelenő domináns bit ezért nem formai hiba.</p>" +
          THINK(`Ugyanúgy hat domináns bittel kezdődik, mint a hibakeret. Miből tudja a többi csomópont, melyik az?`, `A <strong>helyéből</strong>. A hibakeret egy keret közben jön, a túlterhelési két keret között, a keretközben.`) +
          SAY(`A túlterhelési keret időkérés a következő keret előtt. Alakja a hibakeretével azonos: hat-tizenkét domináns és nyolc recesszív bit. A keretközben kezdődik, egymás után legfeljebb kettő küldhető, és mivel semmit sem ront el, nincs újraküldés.`),
        keyPoints: ["Időkérés a következő keret előtt.", "Alakja a hibakereté: 6–12 domináns + 8 recesszív bit.", "Az IFS alatt kezdődik, egymás után legfeljebb kettő.", "Nem ront el keretet, nincs újraküldés."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "E1–E8; G5 P42–P52; G6",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a fékezésre és az asztalra: <strong>közös asztal</strong> (busz) → <strong>titkár és hangosbemondó</strong> (controller, transceiver) → <strong>kopogás és csend</strong> (domináns, recesszív) → <strong>függöny a két végén</strong> (lezárás) → <strong>boríték</strong> (keret) → <strong>aki hallgat, de kopogást hall, kiszáll</strong> (arbitráció) → <strong>dörömbölés</strong> (hibakeret).`) +
          "<p>Mondd végig hangosan, és közben rajzold le a hat ábrát. A szöveg kimondva 5–6 perc, a hat rajz egyenként kb. egy perc, együtt tehát nagyjából 11–12 perc. Ha sürget az idő, a hibakeretet elég szóban elmondani rajz nélkül, ezzel kb. egy percet nyersz.</p>" +
          "<h3>1. Fizikai felépítés és működési elv</h3><p>A CAN a Bosch által járművekbe fejlesztett soros busz, a sok külön vezeték kiváltására. Szabványa az ISO 11898, sebessége legfeljebb 1 Mbit/s. Minden csomópont ugyanarra a sodrott érpárra csatlakozik. Üzenetalapú: az üzenetnek van azonosítója, nem a csomópontnak. Minden csomópont minden üzenetet vesz, és az azonosító alapján dönt, kell-e neki. Nincs központ.</p>" +
          "<h3>2. Controller és transceiver</h3><p><strong>Első rajz:</strong> a csomópont blokkvázlata.</p>" + fig(drawNode(true), "Mikrovezérlő, benne a controller, alatta a transceiver, majd a két buszvezeték.") +
          "<ul><li><strong>CAN controller:</strong> a protokollt kezeli: keret, arbitráció, CRC, nyugta, hibakezelés. Ez az adatkapcsolati réteg.</li><li><strong>CAN transceiver:</strong> a logikai jelet két feszültséggé alakítja és vissza. Ez a fizikai réteg.</li><li>TXD-n megy az adás, RXD-n jön vissza a busz állapota, adás közben is.</li></ul>" +
          "<h3>3. Differenciális jelátvitel, domináns és recesszív állapot</h3><p><strong>Második rajz:</strong> a jelalakok közös időtengelyen.</p>" + FIG_WAVE() +
          "<ul><li><strong>Recesszív, 1:</strong> mindkét vezeték 2,5 V, a különbség 0 V, senki sem hajtja.</li><li><strong>Domináns, 0:</strong> CAN-H 3,5 V, CAN-L 1,5 V, a különbség 2 V.</li><li>A zaj a két érre egyformán hat: (s + n) − (−s + n) = 2s, tehát kiesik.</li><li><strong>Huzalozott ÉS:</strong> egyetlen domináns bit elég, hogy a busz domináns legyen.</li></ul>" +
          "<h3>4. Topológia, lezárás, sebesség és hossz</h3><p><strong>Harmadik rajz:</strong> a busz a két lezárással.</p>" + FIG_BUS("1 Mbit/s: kb. 40 m") +
          "<ul><li>Vonalas busz, rövid leágazásokkal, 1 Mbit/s-nál legfeljebb kb. 0,4 m.</li><li>Mindkét végén 120 Ω lezáróellenállás, hogy a jel ne verődjön vissza. Együtt 60 Ω mérhető.</li><li>1 Mbit/s kb. 40 m, 500 kbit/s 100 m, 125 kbit/s 500 m, 50 kbit/s 1000 m.</li><li>Ok: egy bit alatt a jelnek a legtávolabbi csomópontig és vissza is el kell érnie.</li></ul>" +
          "<h3>5. Az adatkeret, a mezők és az azonosítók</h3><p><strong>Negyedik rajz:</strong> a keret mezői bitszámokkal.</p>" + fig(drawFrame(false, false, -1, false), "Szabványos adatkeret, utána az IFS. Kiterjesztettnél az arbitrációs mező 32 bit.") +
          "<ul><li><strong>SOF:</strong> 1 domináns bit, keretkezdet és szinkronizálás. <strong>Arbitrációs mező:</strong> azonosító és RTR. <strong>Vezérlőmező:</strong> IDE, r0 és a 4 bites DLC, az adatbájtok száma. <strong>Adat:</strong> 0–8 bájt. <strong>CRC:</strong> 15 bit és elválasztó. <strong>ACK:</strong> nyugtázó bit és elválasztó. <strong>EOF:</strong> 7 recesszív bit. Utána legalább 3 bit <strong>IFS</strong>.</li><li><strong>Szabványos azonosító:</strong> 11 bit, 2048 üzenet, IDE = 0. <strong>Kiterjesztett:</strong> 11 + 18 = 29 bit, IDE = 1, és van benne SRR bit.</li><li><strong>RTR:</strong> 0: adatkeret, 1: adatkérő keret, adatmező nélkül.</li><li>Bitbeszúrás: 5 azonos bit után egy ellentétes jön, hogy legyen él a szinkronizáláshoz.</li></ul>" +
          "<h3>6. Prioritásalapú buszarbitráció</h3><p><strong>Ötödik rajz:</strong> három azonosító és a busz.</p>" + fig(drawArb(COURSE, 12, true), "B az 5., A a 3. bitnél esik ki, C nyer. A bitek számozása: 10 az MSB, 0 az utolsó.") +
          "<ul><li>Egyszerre kezdésnél mindenki az azonosítóját küldi, MSB-vel kezdve, és figyeli a buszt. Aki 1-et küld, de 0-t lát, kiesik, és vevő lesz.</li><li>A kisebb azonosító nyer. Nem roncsoló: a nyertes kerete sértetlen, a vesztesek később újra próbálják.</li><li>Azonos 11 bites kezdetnél a szabványos keret megelőzi a kiterjesztettet." + SKIP + "</li></ul>" +
          "<h3>7. CRC és ACK</h3><ul><li><strong>CRC:</strong> az adó a SOF-tól az adat végéig számolja, a vevő újraszámolja. Eltérésnél hibakeretet küld.</li><li><strong>ACK:</strong> az adó recesszívet küld, a hibátlanul vevők dominánsra húzzák. Azt jelenti, hogy legalább egy csomópont jól vette, nem azt, hogy a címzett. Nyugta nélkül ACK-hiba van.</li></ul>" +
          "<h3>8. Hibakeret és túlterhelési keret</h3><p><strong>Hatodik rajz:</strong> a hibakeret.</p>" + FIG_EF() +
          "<ul><li><strong>Öt hiba:</strong> bithiba, bitbeszúrási, CRC-, ACK- és formai hiba.</li><li><strong>Hibakeret:</strong> 6 domináns hibajelző, 0–6 domináns válasz, 8 recesszív elválasztó. A keret megsemmisül, az adó újraküldi. CRC-hibánál az ACK-elválasztó után, a többinél a következő bitben indul.</li><li><strong>Hibaállapotok:</strong> a TEC az adási, a REC a vételi hibákat számolja. Ha mindkettő legfeljebb 127, a csomópont hibaaktív; ha valamelyik több, hibapasszív, ilyenkor a hibajelzője recesszív. TEC 255 fölött bus-off." + SKIP + "</li><li><strong>Túlterhelési keret:</strong> ugyanilyen alakú, de az IFS alatt indul. Időt kér a következő keret előtt, egymás után legfeljebb kétszer. Nem ront el keretet, nincs újraküldés.</li></ul>" +
          "<h3>Zárómondat</h3><p>A CAN két vezetéken, központ nélkül ad megbízható kommunikációt: a különbségi jel véd a zaj ellen, a domináns bit dönti el az arbitrációt, a CRC, a nyugta és a hibakeret pedig kiszűri a hibás kereteket.</p>",
        keyPoints: ["Sorrend: elv, controller és transceiver, jelek, topológia, keret, arbitráció, CRC és ACK, hiba- és túlterhelési keret.", "Hat rajz: blokkvázlat, jelalakok, busz lezárással, keret, arbitráció, hibakeret.", "Fejből: 2,5 / 3,5 / 1,5 V; 120 Ω; 40 m; 1–12–6–(0–64)–15+1–1+1–7–3; 6 + 0–6 + 8."]
      }
    ],

    cards: [
      { level: "alap", q: "Mire való a CAN busz?", a: "Sok egység (például egy autóban) egyetlen közös vezetékpáron cserél adatot, külön kábelek helyett." },
      { level: "alap", q: "Mit jelent, hogy a CAN üzenetalapú?", a: "Az üzenetnek van azonosítója, nem a csomópontnak. Mindenki megkapja, és maga dönti el, kell-e neki." },
      { level: "alap", q: "Melyik három részből áll egy CAN csomópont?", a: "Mikrovezérlő, CAN controller és CAN transceiver." },
      { level: "alap", q: "Mi a differenciális jelátvitel lényege?", a: "A bitet két vezeték, a CAN-H és a CAN-L feszültségének különbsége hordozza." },
      { level: "alap", q: "Mit jelent a domináns és a recesszív állapot?", a: "Domináns: 0, a két vezeték eltér. Recesszív: 1, a két vezeték egyforma. A domináns győz." },
      { level: "alap", q: "Mi történik, ha egy csomópont dominánst, a többi recesszívet küld?", a: "A busz domináns lesz, mert a recesszívet küldők nem hajtják." },
      { level: "alap", q: "Milyen a CAN busztopológiája?", a: "Egyetlen vonal, amelyhez a csomópontok rövid leágazással csatlakoznak. A két végén 120 Ω van." },
      { level: "alap", q: "Mi a lezáróellenállás szerepe?", a: "Elnyeli a vezeték végére érő jelet, így az nem verődik vissza." },
      { level: "alap", q: "Milyen hosszú a szabványos és a kiterjesztett azonosító?", a: "Szabványos: 11 bit. Kiterjesztett: 29 bit." },
      { level: "alap", q: "Két csomópont egyszerre kezd adni. Ki nyer?", a: "Akinek a kisebb az azonosítója. A másik abbahagyja, és később újra próbálja." },
      { level: "alap", q: "Mi a hibakeret, és mi a túlterhelési keret?", a: "Hibakeret: elrontja a hibás keretet, amelyet az adó újraküld. Túlterhelési keret: időt kér a következő keret előtt." },

      { level: "halado", q: "Mi a CAN controller feladata?", a: "A protokoll: keret összeállítása, arbitráció, CRC, nyugta, hibakezelés és hibaszámlálás." },
      { level: "halado", q: "Mi a CAN transceiver feladata?", a: "A logikai jelet a CAN-H és a CAN-L feszültségeivé alakítja, és a busz jelét vissza logikai jellé." },
      { level: "halado", q: "Mire való a TXD és az RXD?", a: "TXD: a controller adja a biteket (0 = domináns). RXD: a transceiver visszaadja a busz állapotát, adás közben is." },
      { level: "halado", q: "Mennyi a CAN-H és a CAN-L feszültsége recesszív és domináns bitnél?", a: "Recesszív: 2,5 V és 2,5 V. Domináns: 3,5 V és 1,5 V, a különbség 2 V." },
      { level: "halado", q: "Vezesd le, miért esik ki a zaj!", a: "(s + n) − (−s + n) = 2s. A két éren azonos zaj a kivonásnál kiesik, a jel kétszeres lesz." },
      { level: "halado", q: "Mekkora ellenállás mérhető egy kikapcsolt, jól lezárt buszon?", a: "60 Ω: a két 120 Ω párhuzamosan." },
      { level: "halado", q: "Milyen hosszú lehet a busz 1 Mbit/s, 500, 250, 125 és 50 kbit/s sebességnél?", a: "Kb. 40 m, 100 m, 250 m, 500 m és 1000 m." },
      { level: "halado", q: "Sorold fel az adatkeret mezőit sorrendben!", a: "SOF, arbitrációs mező, vezérlőmező, adatmező, CRC, ACK, EOF. Utána IFS." },
      { level: "halado", q: "Hány bites az adatkeret egyes mezői?", a: "SOF 1, arbitrációs 12 vagy 32, vezérlő 6, adat 0–64, CRC 15 + 1, ACK 1 + 1, EOF 7. Utána legalább 3 bit IFS." },
      { level: "halado", q: "Mit ad meg a DLC?", a: "Az adatbájtok számát, 0–8. 4 bites, a vezérlőmezőben van." },
      { level: "halado", q: "Mit mutat az RTR bit?", a: "0: adatkeret. 1: adatkérő keret, amelynek nincs adatmezője." },
      { level: "halado", q: "Mit mutat az IDE bit?", a: "0: szabványos, 1: kiterjesztett azonosító." },
      { level: "halado", q: "A: 11001011111, B: 11001111111, C: 11001010001. Ki mikor esik ki? (10 az MSB, 0 az utolsó bit)", a: "B az 5. bitnél, A a 3. bitnél. C nyer." },
      { level: "halado", q: "Miért nem roncsoló az arbitráció?", a: "A nyertes kerete sértetlen, mert a buszon végig az ő bitjei voltak. A vesztesek később újra próbálják." },

      { level: "intenziv", q: "Miből készül a CRC?", a: "A SOF-ból, az arbitrációs, a vezérlő- és az adatmezőből. 15 bites, a vevő újraszámolja." },
      { level: "intenziv", q: "Mi történik az ACK-résben?", a: "Az adó recesszívet küld. Aki hibátlanul vette a keretet, dominánsra húzza. Az adó ezt olvassa vissza." },
      { level: "intenziv", q: "Mit nem bizonyít a nyugta?", a: "Azt, hogy a címzett is megkapta. Csak annyit jelent, hogy legalább egy csomópont hibátlanul vette." },
      { level: "intenziv", q: "Mi a bitbeszúrás szabálya és célja?", a: "5 azonos bit után egy ellentétes bit jön, a vevő eltávolítja. Így mindig van él a szinkronizáláshoz." },
      { level: "intenziv", q: "Mi lesz a 0000011110001 sorozatból a buszon?", a: "000001111100001. Az 5 nulla után egy 1, majd az 5 egyes után egy 0 a beszúrt bit." },
      { level: "intenziv", q: "Miért függ a sebesség a busz hosszától?", a: "Egy bit alatt a jelnek el kell jutnia a legtávolabbi csomópontig és vissza, mert az arbitrációnál és a nyugtánál a válasznak még ugyanazon a biten belül meg kell érkeznie." },
      { level: "intenziv", q: "Azonos 11 bites kezdetnél miért nyer a szabványos keret?", a: "A kiterjesztett keretben itt az SRR és az IDE is recesszív, a szabványosban az IDE domináns, és adatkeretnél az RTR is." },
      { level: "intenziv", q: "Mi az öt hibatípus?", a: "Bithiba, bitbeszúrási hiba, CRC-hiba, ACK-hiba, formai hiba." },
      { level: "intenziv", q: "Miből áll a hibakeret?", a: "6 domináns bites hibajelző, 0–6 domináns bit válasz, 8 recesszív bites elválasztó." },
      { level: "intenziv", q: "Mi a három hibaállapot feltétele?", a: "Hibaaktív: TEC és REC legfeljebb 127. Hibapasszív: valamelyik több, mint 127. Bus-off: TEC több, mint 255." },
      { level: "intenziv", q: "Miben tér el a hibapasszív csomópont a hibaaktívtól?", a: "Adhat és vehet, de a hibajelzője 6 recesszív bit, ezért vevőként nem rontja el a többiek keretét." },
      { level: "intenziv", q: "Miben tér el a túlterhelési keret a hibakerettől?", a: "Alakja ugyanaz, de keretek között, az IFS alatt indul, nem tesz tönkre keretet, és nincs újraküldés." }
    ],

    quiz: [
      { level: "alap", q: "Melyik rész alakítja a biteket a két buszvezeték feszültségévé?", options: ["A mikrovezérlő", "A CAN controller", "A lezáróellenállás", "A CAN transceiver"], answer: 3, explain: "A controller a szabályokat kezeli és a biteket adja, a transceiver csinál belőlük feszültséget, és olvassa vissza a buszt." },
      { level: "alap", q: "Három csomópont egyszerre küld: 1, 1, 0. Mi lesz a buszon?", options: ["1, mert ketten küldik", "0, mert a 0 domináns", "1, mert a busz nyugalomban is 1", "Hiba, mert a bitek eltérnek"], answer: 1, explain: "A recesszív 1-nél a csomópont elengedi a buszt, a domináns 0-t viszont hajtja. Egyetlen domináns bit elég." },
      { level: "alap", q: "Mire való a busz két végén az ellenállás?", options: ["Megakadályozza, hogy a jel visszaverődjön", "Csökkenti a csomópontok tápfeszültségét", "Kiválasztja, melyik csomópont adhat éppen", "Megtartja a recesszív állapotot domináns bitnél"], answer: 0, explain: "A nyitott végről a jel visszaverődne, és torzítaná a következő biteket. A 120 Ω-os lezárás elnyeli." },
      { level: "alap", q: "Ki kap meg egy buszra küldött CAN üzenetet?", options: ["Az, akinek a címe az üzenetben szerepel", "Az, amelyik a legközelebb van az adóhoz", "Minden csomópont, és az azonosítóból dönt", "Minden csomópont, amelyik előre kérte"], answer: 2, explain: "Az üzenetben nincs címzett, csak azonosító. Mindenki veszi, és maga dönti el, szüksége van-e rá." },
      { level: "alap", q: "Két csomópont egyszerre kezd adatkeretet küldeni egy szabad buszon, mindkettő szabványos azonosítóval. Melyik csomópont üzenete megy át elsőként?", options: ["Amelyik több adatbájtot küld", "Amelyik a busz végéhez közelebb van", "Amelyiknek rövidebb a leágazása", "Amelyik kisebb azonosítót küld"], answer: 3, explain: "Az első eltérő helyen a kisebb azonosítóban 0 áll, és a 0 domináns. A másik csomópont ezt látja, és abbahagyja." },

      { level: "halado", q: "Mekkora feszültség van a két vezetéken domináns bitnél?", options: ["CAN-H 2,5 V, CAN-L 2,5 V", "CAN-H 3,5 V, CAN-L 1,5 V", "CAN-H 1,5 V, CAN-L 3,5 V", "CAN-H 5,0 V, CAN-L 0,0 V"], answer: 1, explain: "Dominánsnál a CAN-H 1 V-tal feljebb, a CAN-L 1 V-tal lejjebb megy a 2,5 V-hoz képest. A különbség 2 V." },
      { level: "halado", q: "A zaj a CAN-H és a CAN-L feszültségét is 0,4 V-tal megemeli. Mekkora a különbségük domináns bitnél?", options: ["2,0 V", "2,4 V", "1,6 V", "2,8 V"], answer: 0, explain: "3,9 V − 1,9 V = 2,0 V. A két éren azonos zaj a kivonásnál kiesik." },
      { level: "halado", q: "Kikapcsolt buszon a CAN-H és a CAN-L között 120 Ω mérhető 60 Ω helyett. Mi a legvalószínűbb ok?", options: ["Három lezáróellenállás van a buszon", "A leágazások a megengedettnél hosszabbak", "Az egyik lezáróellenállás hiányzik", "A két vezeték valahol összeér"], answer: 2, explain: "Két 120 Ω párhuzamosan 60 Ω. Ha csak 120 Ω mérhető, az egyik nincs bekötve. Három ellenállásnál 40 Ω, összeérő vezetékeknél közel 0 Ω volna." },
      { level: "halado", q: "Egy 220 m hosszú buszhoz a szokásos ökölszabály szerint melyik a legnagyobb választható sebesség?", options: ["1 Mbit/s", "500 kbit/s", "125 kbit/s", "250 kbit/s"], answer: 3, explain: "250 kbit/s-hoz kb. 250 m tartozik, ez még elég. 500 kbit/s-nál csak kb. 100 m a határ. A 125 kbit/s is működne, de nem az a legnagyobb." },
      { level: "halado", q: "Melyik mezőből tudja meg a vevő, hány adatbájt következik?", options: ["A vezérlőmezőből", "Az arbitrációs mezőből", "A CRC mezőből", "Az ACK mezőből"], answer: 0, explain: "A vezérlőmezőben van a 4 bites DLC, amely az adatbájtok számát adja meg." },
      { level: "halado", q: "Egy keretben RTR = 1 és IDE = 0. Milyen keret ez?", options: ["Kiterjesztett adatkérő keret", "Szabványos adatkérő keret", "Kiterjesztett adatkeret", "Szabványos adatkeret"], answer: 1, explain: "Az RTR = 1 adatkérő keretet jelent, az IDE = 0 pedig 11 bites, szabványos azonosítót." },
      { level: "halado", q: "Három csomópont egyszerre kezd. Azonosítójuk eleje: A: 0110…, B: 0101…, C: 0111…. Melyik nyer?", options: ["A nyer", "C nyer", "B nyer", "Még nem dőlt el"], answer: 2, explain: "Az első két bit azonos. A harmadiknál B 0-t küld, a másik kettő 1-et, ezért ők kiesnek." },
      { level: "halado", q: "Mit tesz az a csomópont, amelyik elvesztette az arbitrációt?", options: ["Hibakeretet küld, és elölről kezdi az adást", "Megvárja, amíg a nyertes átadja neki a buszt", "Folytatja az adást, de recesszív bitekkel", "Vevő lesz, és szabad busznál újra próbálja"], answer: 3, explain: "Az elvesztett arbitráció nem hiba. A csomópont abbahagyja az adást, veszi a nyertes keretét, majd automatikusan újra próbálkozik." },

      { level: "intenziv", q: "Az adó domináns bitet olvas az ACK-résben, és a buszon nincs zavar. Mit jelent ez?", options: ["Minden csomópont hibátlanul vette a keretet", "Legalább egy csomópont hibátlanul vette", "A címzett csomópont feldolgozta az adatot", "Egyik vevő sem fog hibakeretet küldeni"], answer: 1, explain: "A nyugtát bármelyik hibátlanul vevő csomópont adhatja, egy is elég. Közben más vevő találhat CRC-hibát, és hibakeretet küldhet." },
      { level: "intenziv", q: "Az adó bitjei a SOF-tól: 0 0 0 0 0 0 1. Mi kerül a buszra bitbeszúrással?", options: ["0 0 0 0 0 1 0 1", "0 0 0 0 0 0 1 1", "0 0 0 0 1 0 0 1", "0 0 0 0 0 1 1"], answer: 0, explain: "Az ötödik 0 után egy 1 kerül be, majd folytatódik az eredeti sorozat: 0, 1. A hét bitből nyolc lesz." },
      { level: "intenziv", q: "Egy vevő CRC-hibát talál. Mikor kezdi küldeni a hibajelzőt?", options: ["A CRC utolsó bitje után azonnal", "Az EOF hetedik bitje után", "Az ACK-elválasztó után", "Az ACK-rés helyén"], answer: 2, explain: "CRC-hibánál a hibakeret az ACK-elválasztó után kezdődik. A többi hibatípusnál a hiba utáni következő bitben." },
      { level: "intenziv", q: "Minden csomópont hibaaktív. Az egyik 6 domináns bites hibajelzőt küld, és a többiek csak a 6. bitnél veszik észre a hibát. Hány domináns bit lesz a hibakeretben?", options: ["6", "8", "14", "12"], answer: 3, explain: "A többiek ezután küldik el a saját 6 bites jelzőjüket, ezért 6 + 6 = 12. Ez a legtöbb; ha egyszerre vennék észre, 6 volna. A 8 a recesszív elválasztó hossza." },
      { level: "intenziv", q: "Egy csomópontnál TEC = 130, REC = 5. Mit tehet?", options: ["Vehet, de adni nem adhat, amíg TEC nem nulla", "Adhat és vehet, hibajelzője 6 domináns bit", "Adhat és vehet, hibajelzője 6 recesszív bit", "Sem adni, sem venni nem tud újraindításig"], answer: 2, explain: "TEC több, mint 127, de nem több, mint 255: a csomópont hibapasszív. Részt vesz a forgalomban, de domináns hibajelzőt nem küldhet." },
      { level: "intenziv", q: "Mi történik az előző keret adataival, ha egy csomópont túlterhelési keretet küld?", options: ["Érvényesek maradnak, a következő keret késik", "Elvesznek, és az adó rögtön újraküldi őket", "Csak a túlterhelt csomópont veszíti el őket", "A CRC-vel újra kell őket ellenőrizni"], answer: 0, explain: "A túlterhelési keret két keret között, az IFS alatt indul. Az előző keret már rendben megérkezett, újraküldés nincs." },
      { level: "intenziv", q: "Egy szabványos adatkeret és egy kiterjesztett adatkeret egyszerre indul, az első 11 azonosítóbitjük azonos. Mi történik?", options: ["A kiterjesztett nyer, mert több bitje van", "A szabványos nyer, mert az RTR bitje 0", "Hibakeret jön, mert a hosszuk eltér", "A kiterjesztett nyer, mert az SRR bitje 1"], answer: 1, explain: "A 11 bit után a szabványos adatkeret az RTR = 0 bitet küldi, a kiterjesztett az SRR = 1 bitet. A 0 domináns, ezért a kiterjesztett kiesik." }
    ],

    sources: ["docs/forras/NKXBP1HBNF.md: E (CAN), G5 P42–P52, G6, H14, H25–H42, H50, H51"]
  };
  window.STUDY_TOPICS["10"].sections.forEach(function (s) { s.html = glue(s.html); s.keyPoints = s.keyPoints.map(glue); });
  window.STUDY_TOPICS["10"].cards.forEach(function (c) { c.q = glue(c.q); c.a = glue(c.a); });
  window.STUDY_TOPICS["10"].quiz.forEach(function (q) { q.q = glue(q.q); q.options = q.options.map(glue); q.explain = glue(q.explain); });
})();

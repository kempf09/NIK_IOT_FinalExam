/* Topic 09 – digital outputs, logic levels, level shifting. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBP1HBNF.md only (D, G4 P29–P41, G6), corrected by H14–H24, H48, H49.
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
  function glue(s) { return s.replace(/([A-Z0-9%])-([a-záéíóöőúüű]{1,4})(?![a-záéíóöőúüű])/g, "$1-\u2060$2").replace(/(\d) (V|kΩ|Ω|mA|ns|µs|pF|°C)(?![A-Za-z])/g, "$1\u00a0$2"); } // keeps "VOH-t" and "5 V" on one line
  function num(x, d) { return x.toFixed(d).replace(".", ","); }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t09w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t09w *{box-sizing:border-box}" +
    ".t09w .t09g{display:grid;gap:8px;margin:8px 0}" +
    ".t09w .t09g2{grid-template-columns:1fr 1fr}" +
    ".t09w .t09g3{grid-template-columns:repeat(3,1fr)}" +
    ".t09w button{min-height:44px;min-width:44px;padding:6px 4px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t09w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t09w button:disabled{opacity:.45;cursor:default}" +
    ".t09w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t09w .t09box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t09w .t09box p{margin:0 0 4px}" +
    ".t09w .t09note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t09w .t09ok{color:var(--good);font-weight:700}" +
    ".t09w .t09no{color:var(--bad);font-weight:700}" +
    ".t09w label{display:block;font-weight:600;font-size:14px}" +
    ".t09w input{display:block;width:100%;min-height:44px;margin:0;accent-color:var(--accent)}" +
    ".t09w [hidden]{display:none}";

  function root(el) {
    el.textContent = "";
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t09w" });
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
  function RES(x, y, col) { return R(x - 6, y, 12, 28, col || "var(--text)", "var(--bg)", 0); } // resistor, 28 high
  function GND(x, y) { return L((x - 10) + "," + y + " " + (x + 10) + "," + y) + L((x - 6) + "," + (y + 4) + " " + (x + 6) + "," + (y + 4)) + L((x - 2) + "," + (y + 8) + " " + (x + 2) + "," + (y + 8)); }

  var HI = "var(--good)", LO = "var(--sig3)", CUR = "var(--warn)", OFF = "var(--muted)", ON = "var(--text)";
  function RESH(x, y) { return R(x, y - 6, 28, 12, ON, "var(--bg)", 0); } // resistor lying down, 28 wide
  function FLOW(pts) { return L(pts, CUR, 3, "stroke-dasharray:5 4;"); } // path of the current
  function SW(x, y1, y2, on, col, side) { // switch between two contacts; open: the blade swings out to the side
    return DOT(x, y1, col) + DOT(x, y2, col) + (on ? L(x + "," + y1 + " " + x + "," + y2, col, 4) : L(x + "," + y2 + " " + (x + (side || -1) * 16) + "," + (y1 + 4), col, 3));
  }
  // Transistors: the upper lead ends at y-30, the lower one at y+30, the control lead at x-38.
  function CHAN(x, y, c) { return L((x - 22) + "," + (y - 16) + " " + (x - 22) + "," + (y + 16), c, 3) + [-13, 0, 13].map(function (d) { return L((x - 16) + "," + (y + d - 5) + " " + (x - 16) + "," + (y + d + 5), c, 3); }).join("") + L(x + "," + (y - 30) + " " + x + "," + (y - 13) + " " + (x - 16) + "," + (y - 13), c) + L((x - 16) + "," + (y + 13) + " " + x + "," + (y + 13) + " " + x + "," + (y + 30), c); }
  function NFET(x, y, c) { return CHAN(x, y, c) + L((x - 38) + "," + y + " " + (x - 22) + "," + y, c) + L((x - 10) + "," + y + " " + x + "," + y + " " + x + "," + (y + 13), c, 1.5) + HEAD(x - 14, y, "l", c); }
  function PFET(x, y, c) { return CHAN(x, y, c) + L((x - 38) + "," + y + " " + (x - 31) + "," + y, c) + '<circle cx="' + (x - 27) + '" cy="' + y + '" r="3.5" style="fill:var(--bg);stroke:' + c + ';stroke-width:1.5"/>' + L((x - 16) + "," + y + " " + x + "," + y + " " + x + "," + (y - 13), c, 1.5) + HEAD(x - 2, y, "r", c); }
  function NPN(x, y, c) {
    return L((x - 38) + "," + y + " " + (x - 18) + "," + y, c) + L((x - 18) + "," + (y - 14) + " " + (x - 18) + "," + (y + 14), c, 3.5) + L((x - 18) + "," + (y - 6) + " " + x + "," + (y - 17) + " " + x + "," + (y - 30), c) + L((x - 18) + "," + (y + 6) + " " + x + "," + (y + 17) + " " + x + "," + (y + 30), c) +
      '<polygon points="' + (x - 1) + "," + (y + 16.4) + " " + (x - 11.3) + "," + (y + 15.5) + " " + (x - 6.6) + "," + (y + 7.8) + '" style="fill:' + c + '"/>';
  }
  function DIODE(x, yA, yK, c, zener) { // vertical, conducts upwards: anode at yA (bottom), cathode at yK (top)
    var m = (yA + yK) / 2;
    return L(x + "," + yA + " " + x + "," + (m + 8), c) + L(x + "," + (m - 8) + " " + x + "," + yK, c) + '<polygon points="' + (x - 9) + "," + (m + 8) + " " + (x + 9) + "," + (m + 8) + " " + x + "," + (m - 8) + '" style="fill:' + c + '"/>' +
      L((zener ? (x - 9) + "," + (m - 3) + " " : "") + (x - 9) + "," + (m - 8) + " " + (x + 9) + "," + (m - 8) + (zener ? " " + (x + 9) + "," + (m - 13) : ""), c, 3);
  }

  // ---------------------------------------------------------------- figure: one output stage in a 170 wide cell
  // kind: TP TS OC OD; st: H L Z, or "" for a neutral drawing; tr: transistor symbols instead of switches.
  function cell(o, y, kind, st, tr, title, cap) {
    var x = o + 98, open = kind[0] === "O", up = !st || st === "H", dn = !st || st === "L", s = "";
    var lev = open && st === "Z" ? "H" : st, lc = lev === "H" ? HI : lev === "L" ? LO : ON;
    var cu = !st ? ON : up ? HI : OFF, cd = !st ? ON : dn ? LO : OFF;
    s += T(o + 85, y + 14, title, B) + L((x - 14) + "," + (y + 32) + " " + (x + 14) + "," + (y + 32), ON, 3) + T(x + 20, y + 36, "táp", "", "start") + GND(x, y + 162);
    if (open) s += L(x + "," + (y + 32) + " " + x + "," + (y + 50)) + RES(x, y + 50) + L(x + "," + (y + 78) + " " + x + "," + (y + 97)) + T(x + 12, y + 69, "felhúzó", "", "start");
    else if (tr) s += PFET(x, y + 64, cu) + L(x + "," + (y + 94) + " " + x + "," + (y + 97), cu) + L(x + "," + (y + 32) + " " + x + "," + (y + 35), cu);
    else s += L(x + "," + (y + 32) + " " + x + "," + (y + 50), cu) + SW(x, y + 50, y + 80, st && up, cu) + L(x + "," + (y + 80) + " " + x + "," + (y + 97), cu);
    if (tr) s += (kind === "OC" ? NPN : NFET)(x, y + 130, cd) + L(x + "," + (y + 97) + " " + x + "," + (y + 100), cd) + L(x + "," + (y + 160) + " " + x + "," + (y + 162), cd);
    else s += L(x + "," + (y + 97) + " " + x + "," + (y + 114), cd) + SW(x, y + 114, y + 144, st && dn, cd) + L(x + "," + (y + 144) + " " + x + "," + (y + 162), cd);
    s += L(x + "," + (y + 97) + " " + (o + 162) + "," + (y + 97), lc, 3) + DOT(x, y + 97, lc) + T(o + 164, y + 90, st === "Z" && !open ? "szabad" : lev === "H" ? "HIGH" : lev === "L" ? "LOW" : "kimenet", B + "fill:" + lc + ";", "end");
    if (!tr) { if (open) s += T(x - 20, y + 124, kind === "OC" ? "bipoláris" : "FET", "", "end") + (kind === "OC" ? T(x - 20, y + 140, "tranzisztor", "", "end") : ""); }
    else if (kind === "TP") s += L((o + 60) + "," + (y + 64) + " " + (o + 54) + "," + (y + 64) + " " + (o + 54) + "," + (y + 130) + " " + (o + 60) + "," + (y + 130)) + L((o + 6) + "," + (y + 97) + " " + (o + 54) + "," + (y + 97)) + DOT(o + 54, y + 97) + T(o + 6, y + 90, "gate", "", "start") + (st ? T(o + 6, y + 114, st === "H" ? "LOW" : "HIGH", B + "fill:" + (st === "H" ? LO : HI) + ";", "start") : "");
    else if (kind === "TS") s += R(o + 36, y + 48, 24, 98, ON, "var(--surface)", 3) + L((o + 4) + "," + (y + 82) + " " + (o + 36) + "," + (y + 82)) + L((o + 4) + "," + (y + 118) + " " + (o + 36) + "," + (y + 118)) + T(o + 4, y + 76, "adat", "", "start") + T(o + 4, y + 112, "OE", B, "start") + (st ? T(o + 4, y + 134, st === "Z" ? "= 0" : "= 1", B, "start") : "");
    else s += L((o + 6) + "," + (y + 130) + " " + (o + 60) + "," + (y + 130)) + T(o + 6, y + 123, kind === "OC" ? "bázis" : "gate", "", "start") + (st ? T(o + 6, y + 147, st === "L" ? "HIGH" : "LOW", B + "fill:" + (st === "L" ? HI : LO) + ";", "start") : "");
    (cap || []).forEach(function (q, i) { s += T(o + 85, y + 192 + i * 17, q, tr ? (i ? MUT : B) : MUT); });
    return s;
  }
  function drawFour(tr) {
    return svg(tr ? 366 : 440, "A négy kimenettípus: totem-pole két kapcsolóval, tri-state két kikapcsolható kapcsolóval, open-collector és open-drain felhúzó ellenállással és egy alsó kapcsolóval",
      cell(0, 0, "TP", "", tr, "totem-pole", tr ? null : ["HIGH-ra és", "LOW-ra is kapcsol"]) + cell(170, 0, "TS", "", tr, "tri-state", tr ? null : ["ugyanez, de mind-", "kettő kikapcsolható"]) +
      cell(0, tr ? 186 : 222, "OC", "", tr, "open-collector", tr ? null : ["csak LOW-ra", "kapcsol"]) + cell(170, tr ? 186 : 222, "OD", "", tr, "open-drain", tr ? null : ["csak LOW-ra", "kapcsol"]));
  }

  // ---------------------------------------------------------------- figure: output explorer
  var KIND = [["TP", "totem-pole"], ["TS", "tri-state"], ["OC", "open-collector"], ["OD", "open-drain"]];
  function drive(k, d) { return k > 1 ? (d.b ? "Z" : "L") : k === 1 && !d.e ? "Z" : d.b ? "H" : "L"; }
  function lineOf(k, ds) {
    var a = ds.map(function (d) { return drive(k, d); }), hi = a.indexOf("H") > -1, lo = a.indexOf("L") > -1;
    return hi && lo ? "X" : lo ? "L" : hi || k > 1 ? "H" : "Z";
  }
  function drawOut(k, ds) {
    var lv = lineOf(k, ds), xs = [70, 270], two = ds.length > 1, open = k > 1, s = "", c = { H: HI, L: LO, Z: OFF, X: "var(--bad)" }[lv];
    s += T(14, 17, "táp: 5 V", B, "start") + L("14,26 326,26", ON, 3);
    if (open) s += L("170,26 170,50") + RES(170, 50) + L("170,78 170,112") + DOT(170, 26) + T(182, 69, "Rp", B, "start") + T(326, 17, "Rp: felhúzó ellenállás", "", "end");
    s += L("70,112 " + (two ? 270 : 332) + ",112", c, 4, lv === "Z" ? "stroke-dasharray:6 5;" : "") + (open ? DOT(170, 112, c) : "");
    if (!two) s += T(332, 102, "kimenet", B, "end");
    ds.forEach(function (d, i) {
      var x = xs[i], q = drive(k, d), side = i ? 1 : -1, cu = q === "H" ? HI : OFF, cd = q === "L" ? LO : OFF;
      s += '<rect x="' + (x - 62) + '" y="38" width="124" height="172" rx="8" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:5 4"/>' + T(x - side * 52, 56, i ? "B" : "A", B + "font-size:15px;", i ? "start" : "end");
      if (!open) s += L(x + ",26 " + x + ",54", cu) + DOT(x, 26) + SW(x, 54, 84, q === "H", cu, side) + L(x + ",84 " + x + ",112", cu) + T(x + side * 20, 76, "felső", MUT, i ? "start" : "end");
      s += L(x + ",112 " + x + ",134", cd) + SW(x, 134, 164, q === "L", cd, side) + L(x + ",164 " + x + ",184", cd) + GND(x, 184) + DOT(x, 112, c) + T(x + side * 20, 156, "alsó", MUT, i ? "start" : "end");
      s += T(x, 228, "küldött bit: " + d.b, B) + T(x, 245, q === "H" ? "HIGH-ra hajt" : q === "L" ? (open ? "lehúzza" : "LOW-ra hajt") : open ? "elengedi" : "kikapcsolva", MUT);
    });
    ds.forEach(function (d, i) {
      if (drive(k, d) !== "L" || !(open || lv === "X")) return;
      var from = open ? 170 : xs[1 - i];
      s += FLOW(from + ",29 " + from + ",112 " + xs[i] + ",112 " + xs[i] + ",174") + HEAD(xs[i], 183, "d", CUR);
    });
    s += T(170, 134, "vonal:") + T(170, 152, { H: "HIGH", L: "LOW", Z: "lebeg", X: "ütközés" }[lv], B + "fill:" + (lv === "Z" ? ON : c) + ";") + T(170, 170, { H: "kb. 5 V", L: "kb. 0 V", Z: "", X: "rövidzár" }[lv]);
    return svg(252, KIND[k][1] + " kimenet kapcsolókkal, a vonal állapota: " + { H: "HIGH", L: "LOW", Z: "lebeg", X: "ütközés, rövidzár" }[lv], s);
  }

  // ---------------------------------------------------------------- figures: logic levels
  var OUTS = [
    { n: "5 V-os TTL", ol: 0.5, oh: 2.7, v: 5 },
    { n: "5 V-os CMOS", ol: 0.05, oh: 4.95, v: 5 },
    { n: "3,3 V-os CMOS", ol: 0.4, oh: 2.4, v: 3.3 }
  ], INS = [
    { n: "5 V-os TTL", il: 0.8, ih: 2, m: 5 },
    { n: "5 V-os CMOS", il: 1.5, ih: 3.5, m: 5 },
    { n: "3,3 V-os", il: 0.8, ih: 2, m: 3.3 },
    { n: "3,3 V-os, 5 V-tűrő", il: 0.8, ih: 2, m: 5 }
  ];
  function volt(v) { return num(v, v * 10 % 1 > 0.01 && v * 10 % 1 < 0.99 ? 2 : 1) + " V"; }
  function check(o, i) { return { h: o.oh - i.ih, l: i.il - o.ol, hOk: o.oh >= i.ih, lOk: o.ol <= i.il, vOk: o.v <= i.m }; }
  function bar(x, w, lo, hi, top, y0, k) { // the LOW, forbidden and HIGH band of one output or input
    function Y(v) { return y0 - v * k; }
    function b(a, z, c, op) { return '<rect x="' + x + '" y="' + Y(z).toFixed(1) + '" width="' + w + '" height="' + ((z - a) * k).toFixed(1) + '" style="fill:' + c + ";opacity:" + op + '"/>'; }
    return b(hi, top, HI, 0.32) + b(lo, hi, OFF, 0.16) + b(0, lo, LO, 0.42) + '<rect x="' + x + '" y="' + Y(top).toFixed(1) + '" width="' + w + '" height="' + (top * k).toFixed(1) + '" style="fill:none;stroke:var(--text);stroke-width:1.5"/>' +
      ((top - hi) * k > 15 ? T(x + w / 2, (Y((top + hi) / 2) + 5).toFixed(1), "HIGH", B) : "") + (lo * k > 15 ? T(x + w / 2, (Y(lo / 2) + 5).toFixed(1), "LOW", B) : "");
  }
  function drawBands(o, i) {
    var q = check(o, i), s = "", k = 40, y0 = 242;
    function Y(v) { return y0 - v * k; }
    s += T(120, 16, "kimenet", B) + T(224, 16, "bemenet", B) + bar(92, 56, o.ol, o.oh, o.v, y0, k) + bar(196, 56, i.il, i.ih, i.m, y0, k);
    if (i.m < 5) s += '<rect x="196" y="' + Y(5) + '" width="56" height="' + ((5 - i.m) * k) + '" style="fill:var(--bad);opacity:.25"/><rect x="196" y="' + Y(5) + '" width="56" height="' + ((5 - i.m) * k) + '" style="fill:none;stroke:var(--bad);stroke-dasharray:4 3"/>' + T(224, Y(4.2), "túl nagy", "");
    [[o.oh, i.ih, q.hOk], [o.ol, i.il, q.lOk]].forEach(function (e) { // from the output limit to the input limit
      var a = Y(e[0]), z = Y(e[1]), c = e[2] ? HI : "var(--bad)";
      s += L("148," + a + " 172," + a, c, 1.5, "stroke-dasharray:3 3;") + L("172," + z + " 196," + z, c, 1.5, "stroke-dasharray:3 3;") + L("172," + a + " 172," + z, c, 3) + HEAD(172, z, z > a ? "d" : "u", c);
    });
    if (!q.vOk) s += L("148," + (Y(o.v) + 6) + " 186," + (Y(o.v) + 6), "var(--bad)", 3) + HEAD(195, Y(o.v) + 6, "r", "var(--bad)");
    s += T(88, Y(o.v) + (o.v - o.oh < 0.5 ? -4 : 6), "táp " + volt(o.v), MUT, "end") + T(88, Y(o.oh) + (o.v - o.oh < 0.5 ? 12 : 5), "VOH " + volt(o.oh), B, "end") + T(88, Y(o.ol) + 5, "VOL " + volt(o.ol), B, "end");
    s += T(256, Y(i.m) + 5, "max. " + volt(i.m), MUT, "start") + T(256, Y(i.ih) + 5, "VIH " + volt(i.ih), B, "start") + T(256, Y(i.il) + 5, "VIL " + volt(i.il), B, "start") + T(256, Y((i.il + i.ih) / 2) + 5, "tiltott", MUT, "start") + T(88, Y((o.ol + o.oh) / 2) + 5, "tiltott", MUT, "end") + L("92," + y0 + " 252," + y0, ON, 2) + T(172, y0 + 15, "0 V", MUT);
    return svg(262, o.n + " kimenet és " + i.n + " bemenet feszültségsávjai. VOH " + volt(o.oh) + ", VIH " + volt(i.ih) + ", VOL " + volt(o.ol) + ", VIL " + volt(i.il), s);
  }
  function drawLevels() {
    var s = "", k = 36, y0 = 216;
    [["TTL", "kimenet", 0.5, 2.7], ["TTL", "bemenet", 0.8, 2], ["CMOS", "kimenet", 0.05, 4.95], ["CMOS", "bemenet", 1.5, 3.5]].forEach(function (q, i) {
      var x = 4 + i * 85;
      s += T(x + 24, 14, q[0], B) + T(x + 24, 30, q[1], MUT) + bar(x, 46, q[2], q[3], 5, y0, k);
      s += T(x + 50, y0 - q[3] * k + 5, num(q[3], i === 2 ? 2 : 1), B, "start") + T(x + 50, y0 - q[2] * k + (i === 2 ? 2 : 5), num(q[2], i === 2 ? 2 : 1), B, "start");
      s += T(x + 24, y0 + 17, i % 2 ? "fent VIH" : "fent VOH") + T(x + 24, y0 + 33, i % 2 ? "lent VIL" : "lent VOL");
    });
    s += T(170, y0 + 53, "sávhatárok voltban, 5 V-os táp", MUT);
    return svg(274, "Feszültségsávok 5 V-os tápnál. TTL kimenet: LOW legfeljebb 0,5 V, HIGH legalább 2,7 V. TTL bemenet: 0,8 és 2,0 V. CMOS kimenet: 0,05 és 4,95 V. CMOS bemenet: 1,5 és 3,5 V", s);
  }

  // ---------------------------------------------------------------- figure: edge with the rise and fall time
  function drawEdge() {
    var y0 = 146, k = 24, s = "";
    function Y(v) { return y0 - v * k; }
    s += '<rect x="34" y="' + Y(2) + '" width="300" height="' + 1.2 * k + '" style="fill:var(--warn);opacity:.25"/>' + T(196, Y(1.4) + 5, "tiltott", B);
    s += T(30, Y(2) + 3, "VIH", B, "end") + T(30, Y(0.8) + 7, "VIL", B, "end") + T(30, Y(5) + 5, "5 V", MUT, "end") + T(30, y0 + 5, "0 V", MUT, "end");
    s += L("34," + y0 + " 60," + y0 + " 150," + Y(5) + " 230," + Y(5) + " 320," + y0 + " 334," + y0, "var(--sig1)", 3);
    [[0.8, 2, 60, 1], [0.8, 2, 320, -1]].forEach(function (e) {
      var a = e[2] + e[3] * 18 * e[0], b = e[2] + e[3] * 18 * e[1];
      s += L(a + "," + Y(e[0]) + " " + a + ",166", CUR, 1.5, "stroke-dasharray:3 2;") + L(b + "," + Y(e[1]) + " " + b + ",166", CUR, 1.5, "stroke-dasharray:3 2;") + L(a + ",166 " + b + ",166", CUR, 4);
    });
    s += T(85, 184, "felfutási idő", B) + T(285, 184, "lefutási idő", B);
    return svg(190, "Felfutó és lefutó él. A felfutási és a lefutási idő az az idő, amíg a jel a VIL és a VIH szint között, vagyis a tiltott tartományban van", s);
  }

  // ---------------------------------------------------------------- figure: slow, noisy signal; plain input and Schmitt trigger
  var NS = 220, NOISE = (function () { var a = 90417, o = []; for (var i = 0; i <= NS; i++) { a = (a * 48271) % 2147483647; o.push(a / 1073741823.5 - 1); } return o; })();
  function vIn(i, amp) { var t = i / NS, v = t < 0.1 ? 0.3 : t < 0.45 ? 0.3 + 4.4 * (t - 0.1) / 0.35 : t < 0.52 ? 4.7 : t < 0.87 ? 4.7 - 4.4 * (t - 0.52) / 0.35 : 0.3; return v + amp * NOISE[i]; }
  function sense(amp, hys) { // both receivers over the whole signal; returns their output and the number of changes
    var up = 2.5 + hys / 2, dn = 2.5 - hys / 2, p = [0], q = [0], np = 0, nq = 0;
    for (var i = 1; i <= NS; i++) {
      var v = vIn(i, amp), a = v > 2.5 ? 1 : 0, b = v > up ? 1 : v < dn ? 0 : q[i - 1];
      if (a !== p[i - 1]) np++;
      if (b !== q[i - 1]) nq++;
      p.push(a); q.push(b);
    }
    return { p: p, q: q, np: np, nq: nq, up: up, dn: dn };
  }
  function drawSch(amp, hys, plain) {
    var r = sense(amp, hys), x0 = 40, dx = 296 / NS, s = "", pts = "", k = 21, y0 = 134, c = Y(2.5);
    function Y(v) { return y0 - v * k; }
    function X(i) { return (x0 + i * dx).toFixed(1); }
    function row(a, y, col) { var o = X(0) + "," + (y + (a[0] ? 0 : 20)); for (var i = 1; i <= NS; i++) if (a[i] !== a[i - 1]) o += " " + X(i) + "," + (y + (a[i - 1] ? 0 : 20)) + " " + X(i) + "," + (y + (a[i] ? 0 : 20)); return L(o + " " + X(NS) + "," + (y + (a[NS] ? 0 : 20)), col, 2.5); }
    s += T(x0, 14, amp ? "bemenő jel: lassú és zajos" : "bemenő jel: lassú, zaj nélkül", B, "start") + L("40,22 40,134 336,134", OFF, 1.5);
    if (hys > 0) s += '<rect x="40" y="' + Y(r.up).toFixed(1) + '" width="296" height="' + (hys * k).toFixed(1) + '" style="fill:var(--accent);opacity:.14"/>';
    s += L("40," + Y(r.up).toFixed(1) + " 336," + Y(r.up).toFixed(1), "var(--accent)", 1.5) + L("40," + Y(r.dn).toFixed(1) + " 336," + Y(r.dn).toFixed(1), "var(--accent)", 1.5);
    if (plain) s += L("40," + c + " 336," + c, "var(--bad)", 1.5, "stroke-dasharray:5 4;");
    s += T(36, Math.min(Y(r.up) + 5, c - 3).toFixed(1), "VT+", B, "end") + T(36, Math.max(Y(r.dn) + 5, c + 11).toFixed(1), "VT−", B, "end");
    for (var i = 0; i <= NS; i++) pts += X(i) + "," + Y(vIn(i, amp)).toFixed(1) + " ";
    s += L(pts.trim(), "var(--sig1)", 2);
    var y = 170;
    if (plain) { s += T(x0, y - 8, "sima bemenet: " + r.np + " váltás", B, "start") + T(34, y + 7, "1", MUT, "end") + T(34, y + 23, "0", MUT, "end") + row(r.p, y, r.np > 2 ? "var(--bad)" : HI); y += 50; }
    s += T(x0, y - 8, "Schmitt-trigger: " + r.nq + " váltás", B, "start") + T(34, y + 7, "1", MUT, "end") + T(34, y + 23, "0", MUT, "end") + row(r.q, y, r.nq > 2 ? "var(--bad)" : HI);
    return svg(y + 28, "Lassú, zajos bemenő jel a VT+ és a VT− küszöbbel. " + (plain ? "A sima bemenet kimenete " + r.np + "-szer, a" : "A") + " Schmitt-trigger kimenete " + r.nq + "-szer vált", s);
  }

  // ---------------------------------------------------------------- figure: what a level shifter does (alap)
  function drawShift() {
    var s = "";
    [["egyirányú", 26, "5 V", "3,3 V", 0], ["kétirányú", 112, "3,3 V", "5 V", 1]].forEach(function (q) {
      var y = q[1];
      s += T(170, y - 8, q[0], B) + R(6, y, 84, 54) + R(124, y, 92, 54, "var(--accent)") + R(250, y, 84, 54) + T(48, y + 22, q[2] + "-os", B) + T(48, y + 40, "eszköz") + T(170, y + 22, "szint-", B) + T(170, y + 40, "illesztő", B) + T(292, y + 22, q[3] + "-os", B) + T(292, y + 40, "eszköz");
      s += L("90," + (y + 27) + " 116," + (y + 27), ON, 3) + HEAD(123, y + 27, "r") + L("216," + (y + 27) + " 242," + (y + 27), ON, 3) + HEAD(249, y + 27, "r");
      if (q[4]) s += HEAD(91, y + 27, "l") + HEAD(217, y + 27, "l");
    });
    return svg(174, "Egyirányú szintillesztő: a jel csak az 5 V-os eszköztől megy a 3,3 V-os felé. Kétirányú szintillesztő: a jel mindkét irányba mehet", s);
  }

  // ---------------------------------------------------------------- figure: voltage divider
  function divide(u, r1, r2) { return Math.round(u * r2 / (r1 + r2) * 100) / 100; }
  function drawDiv(u, r1, r2, gauge) {
    var v = divide(u, r1, r2), s = "", c = !gauge ? HI : v > 3.3 ? "var(--bad)" : v < 2 ? CUR : HI, ox = gauge ? 0 : 60;
    s += T(ox + 20, 16, "bemenő jel: " + num(u, 1) + " V", B, "start") + L((ox + 50) + ",24 " + (ox + 50) + ",44") + '<circle cx="' + (ox + 50) + '" cy="24" r="4" style="fill:var(--bg);stroke:var(--text);stroke-width:2"/>' + RES(ox + 50, 44) + T(ox + 62, 63, "R1 = " + r1 + " kΩ", "", "start");
    s += L((ox + 50) + ",72 " + (ox + 50) + ",128") + RES(ox + 50, 128) + T(ox + 62, 147, "R2 = " + r2 + " kΩ", "", "start") + L((ox + 50) + ",156 " + (ox + 50) + ",178") + GND(ox + 50, 178);
    s += L((ox + 50) + ",100 " + (ox + 166) + ",100", c, 3) + DOT(ox + 50, 100, c) + T(ox + 166, 93, "kimenet: " + num(v, 2) + " V", B, "end");
    if (gauge) {
      var Y = function (x) { return 186 - x * 18; };
      s += '<rect x="262" y="' + Y(9) + '" width="24" height="' + (5.7 * 18) + '" style="fill:var(--bad);opacity:.3"/><rect x="262" y="' + Y(3.3) + '" width="24" height="' + (1.3 * 18) + '" style="fill:var(--good);opacity:.4"/><rect x="262" y="' + Y(2) + '" width="24" height="36" style="fill:var(--warn);opacity:.3"/><rect x="262" y="' + Y(9) + '" width="24" height="162" style="fill:none;stroke:var(--text)"/>';
      s += T(290, Y(3.3), "3,3 V", B, "start") + T(290, Y(2) + 7, "2,0 V", B, "start") + T(290, Y(9) + 6, "9 V", MUT, "start") + T(290, 188, "0 V", MUT, "start") + HEAD(261, Y(v), "r", c) + L("232," + Y(v) + " 252," + Y(v), c, 3) + T(228, Y(v) + 5, "itt", B, "end");
    }
    return svg(198, "Feszültségosztó: a bemenő jel és a föld között R1 és R2 sorosan, a kimenet a közös pontjuk. Bemenet " + num(u, 1) + " V, kimenet " + num(v, 2) + " V", s);
  }

  // ---------------------------------------------------------------- figure: transistor level shifter
  function drawTr(fet, hi) {
    var x = 190, s = "", c = hi ? LO : HI, ci = hi ? HI : LO, ct = hi ? ON : OFF;
    s += L("172,26 208,26", ON, 3) + T(214, 30, "+5 V", B, "start") + L("190,26 190,42") + RES(x, 42) + L("190,70 190,98") + T(178, 60, "10 kΩ", "", "end");
    s += L("190,88 332,88", c, 3) + DOT(x, 88, c) + T(332, 80, hi ? (fet ? "LOW, közel 0 V" : "LOW, 0,1–0,2 V") : "HIGH, 5 V", B + "fill:" + c + ";", "end");
    s += (fet ? NFET : NPN)(x, 128, ct) + L("190,158 190,168", ct) + GND(x, 168) + T(8, 119, "bemenő jel", "", "start") + T(8, 147, hi ? "HIGH, 3,3 V" : "LOW, 0 V", B + "fill:" + ci + ";", "start");
    s += L("8,128 " + (fet ? 152 : 98) + ",128", ci, 2.5) + (fet ? "" : RESH(98, 128) + L("126,128 152,128", ci, 2.5) + T(112, 114, "10 kΩ"));
    s += T(200, 112, fet ? "D (drain)" : "C (kollektor)", "", "start") + T(200, 158, fet ? "S (source)" : "E (emitter)", "", "start") + T(fet ? 142 : 150, 119, fet ? "G" : "B", B);
    if (hi) s += FLOW("190,29 190,158") + HEAD(190, 167, "d", CUR) + T(200, 62, "kb. 0,5 mA", B, "start") + (fet ? "" : T(112, 164, "0,26 mA", B) + HEAD(145, 128, "r", CUR));
    return svg(182, (fet ? "N-csatornás MOSFET-es" : "NPN tranzisztoros") + " szintillesztő, bemenet " + (hi ? "HIGH, kimenet LOW" : "LOW, kimenet HIGH"), s);
  }

  // ---------------------------------------------------------------- figures: Zener and two-diode limiter
  function zener(u) { return { out: Math.min(u, 3.3), i: Math.max(0, (u - 3.3) / 10) }; } // V, mA; ideal 3,3 V Zener, 10 kOhm
  function drawZen(u) {
    var z = zener(u), on = z.i > 0.0001, s = "", c = z.out >= 2 ? HI : z.out <= 0.8 ? LO : CUR;
    s += T(8, 24, "bemenő jel", "", "start") + T(8, 68, (u ? num(u, 1) : "0") + " V", B, "start") + L("8,48 84,48") + RESH(84, 48) + T(98, 34, "10 kΩ") + L("112,48 332,48", c, 3) + DOT(190, 48, c) + T(332, 38, "kimenet: " + (u ? num(z.out, 1) : "0") + " V", B, "end");
    s += DIODE(190, 122, 48, on ? ON : OFF, true) + L("190,122 190,132", on ? ON : OFF) + GND(190, 132) + T(206, 82, "Zener-dióda", B, "start") + T(206, 99, "3,3 V-os", "", "start") + T(176, 72, "katód", MUT, "end") + T(176, 112, "anód", MUT, "end");
    if (on) s += FLOW("10,48 190,48 190,122") + HEAD(190, 131, "d", CUR) + T(206, 122, "áram: " + num(z.i, 2) + " mA", B, "start");
    return svg(146, "Zener-diódás szintillesztő: soros 10 kiloohm, a kimenet és a föld között záróirányú Zener-dióda, katódja a jelvezetéken. Bemenet " + num(u, 1) + " V, kimenet " + num(z.out, 1) + " V", s);
  }
  function drawClamp() {
    var s = "";
    s += T(8, 82, "bemenő jel", "", "start") + L("8,92 94,92") + RESH(94, 92) + T(108, 78, "470 Ω") + L("122,92 332,92", ON, 3) + DOT(200, 92) + T(332, 84, "kimenet", B, "end");
    s += L("182,26 218,26", ON, 3) + T(224, 30, "+3,3 V", B, "start") + DIODE(200, 92, 26, ON) + DIODE(200, 152, 92, ON) + L("200,152 200,160") + GND(200, 160) + T(216, 56, "felső dióda", "", "start") + T(216, 134, "alsó dióda", "", "start");
    return svg(174, "Kétdiódás határoló: soros 470 ohm, a kimenetről egy dióda a 3,3 V-os tápra, egy dióda a föld felől a kimenetre", s);
  }

  // ---------------------------------------------------------------- figure: bidirectional MOSFET level shifter
  // vs, vd: text of the two line voltages; gs: V(GS); ch: channel conducts; di: body diode conducts; f: current paths.
  var BI = {
    idle: { vs: "3,3 V", vd: "5 V", gs: "0 V", ch: 0, di: 0, cs: HI, cd: HI, t: "Senki sem húz le.", x: "A gate és a source is 3,3 V-on van, ezért VGS = 0, a csatorna nem vezet. A testdióda sem: a katódja (5 V) magasabban van, mint az anódja (3,3 V). Mindkét oldalt a saját felhúzója tartja HIGH szinten." },
    lv: { vs: "közel 0 V", vd: "közel 0 V", gs: "kb. 3,3 V", ch: 1, di: 0, cs: LO, cd: LO, t: "A 3,3 V-os oldal lehúz.", x: "A source 0 V közelébe kerül, a gate 3,3 V-on marad. VGS nagy, a csatorna vezet, és az 5 V-os oldalt is lehúzza." },
    hv1: { vs: "kb. 0,7 V", vd: "közel 0 V", gs: "még 0, de nőni kezd (kb. 2,6 V felé)", ch: 0, di: 1, cs: CUR, cd: LO, t: "Az 5 V-os oldal lehúz, első pillanat.", x: "A csatorna még nem vezet, de a testdióda kinyit: a source felől a drain felé folyik rajta áram. A bal oldal kb. 0,7 V-ra (a dióda nyitófeszültségére) esik, ezért VGS megnő. Lépj tovább!" },
    hv3: { vs: "közel 0 V", vd: "közel 0 V", gs: "kb. 3,3 V", ch: 1, di: 0, cs: LO, cd: LO, t: "Már csak az 5 V-os oldal húz le.", x: "A csatorna eddig is vezetett, és most is vezet. Ezen át az 5 V-os oldal a 3,3 V-os oldalt is LOW szinten tartja." },
    hv2: { vs: "közel 0 V", vd: "közel 0 V", gs: "kb. 3,3 V", ch: 1, di: 0, cs: LO, cd: LO, t: "Az 5 V-os oldal lehúz, rögtön utána.", x: "A megnőtt VGS miatt a csatorna is vezet, és átveszi az áramot a testdiódától. A bal oldal is közel 0 V lesz." },
    both: { vs: "közel 0 V", vd: "közel 0 V", gs: "kb. 3,3 V", ch: 1, di: 0, cs: LO, cd: LO, t: "Mindkét oldal lehúz.", x: "Mindkét vonal LOW. Ez sem baj: senki sem hajt HIGH-ra, az áramot a két felhúzó korlátozza." },
    rel: { vs: "nő", vd: "nő", gs: "csökken", ch: 1, di: 0, cs: CUR, cd: CUR, t: "Elengedték a vonalat, a jel felfut.", x: "A felhúzók emelik a két vonalat. Az elején a csatorna még vezet, de ahogy a source feszültsége nő, VGS csökken, és a csatorna megszűnik vezetni. Lépj tovább!" }
  };
  function drawBi(k, lv, hv) {
    var q = BI[k], s = "", cc = q.ch ? HI : OFF, dc = q.di ? CUR : OFF;
    s += L("16,28 182,28", ON, 3) + T(16, 18, "+3,3 V", B, "start") + L("236,28 326,28", ON, 3) + T(326, 18, "+5 V", B, "end");
    [[84, "end", 74], [256, "start", 268]].forEach(function (p) { s += L(p[0] + ",28 " + p[0] + ",62") + RES(p[0], 62) + L(p[0] + ",90 " + p[0] + ",150") + T(p[2], 81, "10 kΩ", "", p[1]); });
    s += L("10,150 149,150", q.cs, 3.5) + L("191,150 330,150", q.cd, 3.5) + DOT(84, 150, q.cs) + DOT(256, 150, q.cd) + T(10, 141, q.vs, B, "start") + T(330, 141, q.vd, B, "end");
    s += L("170,28 170,110") + DOT(170, 28) + L("146,110 194,110", ON, 3) + [[143, 155], [163, 177], [185, 197]].map(function (z) { return L(z[0] + ",119 " + z[1] + ",119", cc, 4); }).join("") + L("149,119 149,150", ON) + L("191,119 191,150", ON) + L("149,136 170,136 170,128", ON, 1.5) + HEAD(170, 121, "u") + DOT(149, 136);
    s += T(178, 103, "G", B, "start") + T(140, 134, "S", B, "end") + T(200, 134, "D", B, "start") + DOT(149, 150) + DOT(191, 150);
    s += L("149,150 149,180 163,180", dc) + L("178,180 191,180 191,150", dc) + '<polygon points="162,171 162,189 177,180" style="fill:' + dc + '"/>' + L("178,171 178,189", dc, 3) + T(170, 206, "testdióda", q.di ? B : MUT);
    [[34, lv, -1], [306, hv, 1]].forEach(function (p) { s += L(p[0] + ",150 " + p[0] + ",170") + DOT(p[0], 150, p[2] < 0 ? q.cs : q.cd) + SW(p[0], 170, 198, p[1], p[1] ? LO : ON, p[2]) + L(p[0] + ",198 " + p[0] + ",212") + GND(p[0], 212); });
    s += T(6, 240, "3,3 V-os oldal", B, "start") + T(334, 240, "5 V-os oldal", B, "end");
    var F = [];
    if (k === "lv" || k === "both" || (k === "hv2" || k === "hv3") || k === "hv1") {
      var mid = q.ch ? "149,150 149,124 191,124 191,150" : "149,150 149,180 191,180 191,150";
      if (lv) F.push("84,31 84,150 34,150 34,202"); else F.push("84,31 84,150 " + mid + " 306,150");
      if (hv) F.push("256,31 256,150 306,150 306,202"); else F.push("256,31 256,150 " + mid.split(" ").reverse().join(" ") + " 34,150");
    } else if (k === "rel") F.push("84,31 84,140", "256,31 256,140");
    F.forEach(function (p) { s += FLOW(p); });
    if (lv) s += HEAD(34, 211, "d", CUR);
    if (hv) s += HEAD(306, 211, "d", CUR);
    return svg(246, "Kétirányú MOSFET-es szintillesztő: gate a 3,3 V-os tápon, source a 3,3 V-os, drain az 5 V-os oldalon, mindkét oldalon felhúzó. " + q.t, s);
  }

  // ---------------------------------------------------------------- interactive figures
  function frame(el, ctx, o) { // picture on top, controls, status box, note; o.draw() returns [svg, html]
    var r = root(el), pic = h("div"), box = h("div", { class: "t09box", "aria-live": "polite" });
    r.appendChild(pic);
    o.controls.forEach(function (c) { r.appendChild(c); });
    r.appendChild(box);
    if (o.note) r.appendChild(h("p", { class: "t09note", text: o.note }));
    return function () { var q = o.draw(); pic.innerHTML = q[0]; box.innerHTML = glue(q[1]); };
  }
  function grid(cols, kids) { return h("div", { class: "t09g" + (cols > 1 ? " t09g" + cols : "") }, kids); }
  function slider(ctx, min, max, step, val, name, cb) { // the label text is set by the caller
    var t = h("span"), i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": name, oninput: function () { touch(ctx); cb(); } });
    return { el: h("label", {}, [t, i]), t: t, i: i, v: function () { return +i.value; } };
  }
  var OK = '<span class="t09ok">', NO = '<span class="t09no">', E = "</span>";

  function outWidget(two) {
    return function (el, ctx) {
      var k = two ? 2 : 0, ds = [{ b: two ? 0 : 1, e: 1 }, { b: 1, e: 1 }], sec = two;
      var bk = KIND.map(function (q, i) { return btn(q[1], function () { touch(ctx); k = i; paint(); }); });
      function tog(i, key) { return btn("", function () { touch(ctx); ds[i][key] ^= 1; paint(); }); }
      var bA = tog(0, "b"), eA = tog(0, "e"), bB = tog(1, "b"), eB = tog(1, "e"), b2 = btn("", function () { touch(ctx); sec = !sec; paint(); });
      var show = frame(el, ctx, {
        controls: [grid(2, bk), grid(2, [bA, bB, eA, eB])].concat(two ? [grid(1, [b2])] : []),
        note: "A szaggatott keret a kimenetet tartalmazó eszköz. A felhúzó ellenállás ezen kívül van. A színes szaggatott vonal az áram útja, a szürke szaggatott vonal lebeg. A feszültségek példák. A kapcsolókat az eszköz belseje vezérli a küldött bit szerint.",
        draw: function () { var a = sec ? ds : [ds[0]]; return [drawOut(k, a), say(a)]; }
      });
      function say(a) {
        var lv = lineOf(k, a), d = a.map(function (x) { return drive(k, x); }), en = a.filter(function (x) { return x.e; }).length;
        if (!sec) {
          if (k > 1) return lv === "L" ? "<p><strong>LOW:</strong> az alsó kapcsoló a földre húzza a vonalat. A felhúzó ellenálláson át kis áram folyik, az ellenállás korlátozza.</p>" : "<p><strong>HIGH:</strong> a kimenet elengedte a vonalat. A HIGH szintet nem a kimenet, hanem a felhúzó ellenállás adja.</p>";
          if (lv === "Z") return "<p><strong>Nagyimpedanciás állapot:</strong> OE = 0, mindkét kapcsoló ki van kapcsolva. A kimenet gyakorlatilag leválik a vonalról, a vonal szintje bizonytalan, lebeg.</p>";
          return "<p><strong>" + (lv === "H" ? "HIGH:</strong> a felső kapcsoló vezet, a vonal a tápra" : "LOW:</strong> az alsó kapcsoló vezet, a vonal a földre") + " kapcsolódik. A másik kapcsoló nem vezet.</p>";
        }
        if (k > 1) {
          var n = d.filter(function (x) { return x === "L"; }).length;
          return n ? "<p>" + OK + "Szabad összekötni." + E + " A vonal LOW, mert " + (n === 2 ? "mindkét kimenet lehúzza" : (d[0] === "L" ? "az A" : "a B") + " kimenet lehúzza") + ". Az áramot a felhúzó ellenállás korlátozza.</p>" : "<p>" + OK + "Szabad összekötni." + E + " Mindkét kimenet elengedte a vonalat, a felhúzó HIGH-ra viszi. A vonal csak így lehet 1: ez a huzalozott ÉS.</p>";
        }
        if (lv === "X") return "<p>" + NO + "Ütközés!" + E + " Az egyik kimenet HIGH-ra, a másik LOW-ra hajt. Az áram a két vezető kapcsolón át szinte akadály nélkül folyik a tápról a földre: rövidzár, a kimenetek tönkremehetnek.</p>";
        if (k === 0) return "<p>" + NO + "Tilos így összekötni." + E + " Most csak azért nincs baj, mert mindkettő ugyanazt a szintet adja. Amint eltérnek, rövidzár lesz. Próbáld ki!</p>";
        if (en === 2) return "<p>" + NO + "Hiba:" + E + " egyszerre csak az egyik lehet engedélyezve. Most véletlenül ugyanazt a szintet adják, de ha eltérnek, rövidzár lesz.</p>";
        if (en === 1) return "<p>" + OK + "Így jó." + E + " Csak " + (a[0].e ? "az A" : "a B") + " kimenet van engedélyezve, ő adja a szintet. A másik nagyimpedanciás, nem zavar.</p>";
        return "<p><strong>A vonal lebeg:</strong> egyik kimenet sincs engedélyezve. Ütközés nincs, de a szint bizonytalan. Ezért szoktak ilyen vonalra is felhúzó ellenállást tenni.</p>";
      }
      function paint() {
        bk.forEach(function (b, i) { press(b, i === k); });
        [[bA, eA, 0, "A"], [bB, eB, 1, "B"]].forEach(function (q) {
          var d = ds[q[2]], n = sec ? q[3] + " " : "";
          q[0].textContent = (n ? q[3] + " küldött bitje: " : "Küldött bit: ") + d.b; q[1].textContent = (n ? q[3] + " engedélyezése" : "Engedélyezés") + ": OE = " + d.e;
          q[0].hidden = q[2] === 1 && !sec; q[1].hidden = k !== 1 || (q[2] === 1 && !sec);
          press(q[0], !!d.b); press(q[1], !!d.e);
        });
        b2.textContent = sec ? "Vedd le a második kimenetet" : "Köss rá egy második kimenetet";
        show();
      }
      paint();
      return function () {};
    };
  }

  function bandWidget(el, ctx) {
    var o = 0, i = 1;
    var bo = OUTS.map(function (q, n) { return btn(q.n, function () { touch(ctx); o = n; paint(); }); }), bi = INS.map(function (q, n) { return btn(q.n, function () { touch(ctx); i = n; paint(); }); });
    var show = frame(el, ctx, {
      controls: [h("p", { class: "t09note", text: "Kimenet:" }), grid(3, bo), h("p", { class: "t09note", text: "Bemenet:" }), grid(2, bi)],
      note: "Zöld nyíl: a feltétel teljesül, piros nyíl: nem. A kimenet HIGH szintje az ábrán a tápfeszültségig érhet. A bemenet legnagyobb megengedett feszültségét egyszerűsítve a tápjával vesszük egyenlőnek, az 5 V-tűrő bemenetnél 5 V-nak. A 3,3 V-os CMOS kimenet VOH értéke 2 mA terhelésre vonatkozik.",
      draw: function () {
        var O = OUTS[o], I = INS[i], q = check(O, I);
        var a = "<p>1. HIGH: VOH = " + volt(O.oh) + (q.hOk ? " ≥ " : " &lt; ") + "VIH = " + volt(I.ih) + ": " + (q.hOk ? OK + "jó" + E + ", tartalék " + volt(q.h) : NO + "kevés" + E + ", hiányzik " + volt(-q.h)) + ".</p>" +
          "<p>2. LOW: VOL = " + volt(O.ol) + " ≤ VIL = " + volt(I.il) + ": " + OK + "jó" + E + ", tartalék " + volt(q.l) + ".</p>" +
          "<p>3. Feszültség: a kimenet legfeljebb " + volt(O.v) + ", a bemenet " + volt(I.m) + "-ot visel el: " + (q.vOk ? OK + "jó" + E : NO + "károsodhat" + E) + ".</p>";
        return [drawBands(O, I), a + "<p><strong>" + (q.hOk && q.lOk && q.vOk ? "Közvetlenül összeköthető." : !q.vOk ? "Illesztés kell, mert a feszültség túl nagy a bemenetnek." : O.v < I.m ? "Illesztés kell: a teljes " + volt(O.v) + " is kevesebb, mint a VIH." : "Nem garantált, hogy a bemenet HIGH-nak olvassa. Illesztés kell.") + "</strong></p>"];
      }
    });
    function paint() { bo.forEach(function (b, n) { press(b, n === o); }); bi.forEach(function (b, n) { press(b, n === i); }); show(); }
    paint();
    return function () {};
  }

  function schWidget(el, ctx) {
    var a = slider(ctx, 0, 0.6, 0.05, 0.4, "A zaj nagysága", paint), y = slider(ctx, 0, 2, 0.1, 1.2, "Hiszterézis", paint);
    var show = frame(el, ctx, {
      controls: [a.el, y.el],
      note: "Példaértékek: a sima bemenet egyetlen küszöbe 2,5 V (szaggatott piros vonal), a Schmitt-trigger két küszöbe ettől felfelé és lefelé egyforma távolságra van.",
      draw: function () {
        var n = a.v(), g = y.v(), r = sense(n, g), pp = 2 * n, s = "<p>A jel egyszer felfut, egyszer lefut, tehát <strong>2 váltás</strong> a helyes. Küszöbök: VT+ = " + num(r.up, 2) + " V, VT− = " + num(r.dn, 2) + " V.</p>";
        if (n === 0) s += "<p>Zaj nélkül mindkét bemenet jól működik.</p>";
        else if (g === 0) s += "<p>" + NO + "Nincs hiszterézis:" + E + " a két küszöb egybeesik, ezért ez most ugyanúgy viselkedik, mint a sima bemenet.</p>";
        else if (g > pp + 1e-9) s += "<p>" + OK + "A zaj teljes ingadozása (" + num(pp, 1) + " V) kisebb, mint a hiszterézis (" + num(g, 1) + " V)," + E + " ezért a Schmitt-trigger élenként pontosan egyszer vált.</p>";
        else s += "<p>" + NO + "A zaj teljes ingadozása (" + num(pp, 1) + " V) nem kisebb, mint a hiszterézis (" + num(g, 1) + " V)." + E + " " + (r.nq > 2 ? "A Schmitt-trigger is fölöslegesen váltogat." : "Most épp nincs fölösleges váltás, de ez nem garantált.") + "</p>";
        return [drawSch(n, g, true), s];
      }
    });
    function paint() { a.t.textContent = "Zaj: ±" + num(a.v(), 2) + " V"; y.t.textContent = "Hiszterézis (VT+ − VT−): " + num(y.v(), 1) + " V"; show(); }
    paint();
    return function () {};
  }

  function divWidget(el, ctx) {
    var u = slider(ctx, 2, 9, 0.5, 5, "Bemenő feszültség", paint), a = slider(ctx, 1, 47, 1, 10, "R1", paint), b = slider(ctx, 1, 47, 1, 15, "R2", paint);
    var show = frame(el, ctx, {
      controls: [u.el, a.el, b.el, grid(1, [btn("Vissza a példához: 5 V, 10 kΩ, 15 kΩ", function () { touch(ctx); u.i.value = 5; a.i.value = 10; b.i.value = 15; paint(); })])],
      note: "Zöld sáv: ezt a 3,3 V-os bemenet biztosan HIGH-nak olvassa, és el is viseli. Fölötte a feszültség túl nagy, alatta nem biztos HIGH. A számítás terheletlen kimenetre igaz.",
      draw: function () {
        var U = u.v(), p = a.v(), q = b.v(), v = divide(U, p, q), i = U / (p + q);
        return [drawDiv(U, p, q, true), "<p>" + num(U, 1) + " V · " + q + " / (" + p + " + " + q + ") = <strong>" + num(v, 2) + " V</strong></p><p>" + (v > 3.3 ? NO + "Túl nagy:" + E + " a 3,3 V-os bemenet károsodhat." : v < 2 ? NO + "Túl kicsi:" + E + " nem éri el a 2,0 V-os VIH-t, ezért nem biztos HIGH." : OK + "Jó:" + E + " legalább 2,0 V (VIH), és nem több 3,3 V-nál.") + "</p><p>Az osztón HIGH szintnél folyamatosan " + num(i, 2) + " mA folyik. LOW-nál (0 V) a kimenet is 0 V.</p>"];
      }
    });
    function paint() { u.t.textContent = "Bemenő HIGH szint: " + num(u.v(), 1) + " V"; a.t.textContent = "R1 = " + a.v() + " kΩ"; b.t.textContent = "R2 = " + b.v() + " kΩ"; show(); }
    paint();
    return function () {};
  }

  function trWidget(el, ctx) {
    var fet = false, hi = true;
    var bt = ["NPN tranzisztor", "N-csatornás MOSFET"].map(function (n, i) { return btn(n, function () { touch(ctx); fet = !!i; paint(); }); }), bi = ["Bemenet: HIGH", "Bemenet: LOW"].map(function (n, i) { return btn(n, function () { touch(ctx); hi = !i; paint(); }); });
    var show = frame(el, ctx, {
      controls: [grid(2, bt), grid(2, bi)],
      note: "Példaértékek. A szaggatott vonal az áram útja. A kimenetre kötött bemenet elhanyagolható áramot vesz fel.",
      draw: function () {
        return [drawTr(fet, hi), hi ? "<p>" + (fet ? "A gate 3,3 V-on van, a source a földön, ezért a FET <strong>vezet</strong>. A gate-be állandósult állapotban szinte nem folyik áram, ezért ide nem kell az a soros ellenállás, amely az NPN bázisához kötelező." : "A bázisba (3,3 V − 0,7 V) / 10 kΩ = 0,26 mA folyik, ez kinyitja a tranzisztort: <strong>vezet</strong>.") + "</p><p>A kimenet LOW. A felhúzón kb. 5 V / 10 kΩ = 0,5 mA folyik a földre.</p>"
          : "<p>" + (fet ? "A gate és a source között nincs feszültség, a FET <strong>nem vezet</strong>." : "Bázisáram nincs, a tranzisztor <strong>nem vezet</strong>.") + "</p><p>A felhúzó 5 V-ra emeli a kimenetet: HIGH. A felhúzón szinte nem folyik áram, ezért nem is esik rajta feszültség.</p>"];
      }
    });
    function paint() { bt.forEach(function (b, i) { press(b, fet === !!i); }); bi.forEach(function (b, i) { press(b, hi === !i); }); show(); }
    paint();
    return function () {};
  }

  function zenWidget(el, ctx) {
    var u = slider(ctx, 0, 5, 0.1, 5, "Bemenő feszültség", paint);
    var bs = [["LOW: 0 V", 0], ["HIGH: 5 V", 5]].map(function (q) { return btn(q[0], function () { touch(ctx); u.i.value = q[1]; paint(); }); });
    var show = frame(el, ctx, {
      controls: [grid(2, bs), u.el],
      note: "Ideális Zener-diódával számolva: pontosan 3,3 V-nál kezd vezetni. A valódi dióda feszültsége ilyen kis áramnál a névlegesnél kisebb lehet.",
      draw: function () {
        var z = zener(u.v());
        return [drawZen(u.v()), z.i > 0.0001 ? "<p>A dióda <strong>vezet</strong>, és kb. 3,3 V-on tartja a kimenetet. A maradék " + num(u.v() - 3.3, 1) + " V az ellenálláson esik.</p><p>Áram: (" + num(u.v(), 1) + " V − 3,3 V) / 10 kΩ = <strong>" + num(z.i, 2) + " mA</strong>.</p>"
          : "<p>A bemenő feszültség nem haladja meg a 3,3 V-ot, ezért a dióda <strong>nem vezet</strong>. Az ellenálláson nem folyik áram, így a kimenet ugyanakkora, mint a bemenet: " + num(z.out, 1) + " V.</p>"];
      }
    });
    function paint() { u.t.textContent = "Bemenő feszültség: " + num(u.v(), 1) + " V"; press(bs[0], u.v() === 0); press(bs[1], u.v() === 5); show(); }
    paint();
    return function () {};
  }

  function biNext(lv, hv, l0, h0) { // phases that follow a change of the two switches
    return lv && hv ? ["both"] : lv ? ["lv"] : hv ? (l0 ? ["hv3"] : ["hv1", "hv2"]) : l0 || h0 ? ["rel", "idle"] : ["idle"];
  }
  function biWidget(el, ctx) {
    var lv = false, hv = false, seq = ["idle"], n = 0;
    function set(a, b) { touch(ctx); seq = a === lv && b === hv ? seq : biNext(a, b, lv, hv); lv = a; hv = b; n = 0; paint(); }
    var bL = btn("", function () { set(!lv, hv); }), bH = btn("", function () { set(lv, !hv); }), bN = btn("Tovább", function () { touch(ctx); n++; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(2, [bL, bH]), grid(1, [bN])],
      note: "Példaértékek. A szaggatott vonal az áram útja; elengedéskor a felhúzók a vonalak kapacitását töltik. Vastag színes csatorna: vezet.",
      draw: function () {
        var q = BI[seq[n]];
        return [drawBi(seq[n], lv, hv), "<p><strong>" + q.t + "</strong></p><p>VGS: <strong>" + q.gs + "</strong> · csatorna: <strong>" + (seq[n] === "rel" ? "előbb még vezet" : q.ch ? "vezet" : seq[n] === "hv1" ? "még nem vezet, de mindjárt" : "nem vezet") + "</strong> · testdióda: <strong>" + (q.di ? "vezet" : "nem vezet") + "</strong></p><p>" + q.x + "</p>"];
      }
    });
    function paint() { bL.textContent = "3,3 V-os oldal: " + (lv ? "lehúzza" : "elengedi"); bH.textContent = "5 V-os oldal: " + (hv ? "lehúzza" : "elengedi"); press(bL, lv); press(bH, hv); bN.disabled = n >= seq.length - 1; show(); }
    paint();
    return function () {};
  }

  // ---------------------------------------------------------------- static figures used more than once
  var MISS = "<strong>Gyakori tévedés</strong>, hogy ", SKIP = " <em>Ha kevés az idő, ez kimaradhat.</em>";
  function pair(kind, a, b, la, lb, label) { return svg(230, label, cell(0, 0, kind, a, true, la[0], la.slice(1)) + cell(170, 0, kind, b, true, lb[0], lb.slice(1))); }
  function FIG_LEVELS() { return fig(drawLevels(), "Felül a HIGH, alul a LOW sáv, köztük a tiltott tartomány. A CMOS kimenet LOW sávja (0,05 V-ig) és HIGH sávja (4,95 V-tól) olyan keskeny, hogy alig látszik."); }
  function FIG_SCH() { return fig(drawSch(0.4, 1.2, false), "Színes sáv: a két küszöb (VT− és VT+) közti rész. Itt a kimenet megtartja a korábbi értékét."); }
  function FIG_DIV() { return fig(drawDiv(5, 10, 15, false), "Példa: 5 V · 15 / (10 + 15) = 3 V."); }
  function FIG_NPN() { return fig(drawTr(false, true), "A HIGH bemenet állapota. LOW bemenetnél a tranzisztor nem vezet, és a felhúzó 5 V-ra emeli a kimenetet. A szaggatott vonal az áram útja."); }
  function FIG_ZEN() { return fig(drawZen(5), "A Zener-dióda katódja a jelvezetéken, anódja a földön van."); }
  function FIG_BI() { return fig(drawBi("idle", false, false), "G: gate, S: source, D: drain. A testdióda anódja a source-on, katódja a drainen van. A két alsó kapcsoló a két oldal eszközeit jelképezi."); }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + t + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + a + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }

  // ---------------------------------------------------------------- figure: water tank with two taps next to the two switches
  function drawTank(up, dn, pull) { // up, dn: tap open; pull: thin pipe instead of the upper tap
    var lv = dn ? (up && !pull ? -1 : 0) : up || pull ? 1 : null, wc = "var(--sig1)", s = "", h1 = lv === 1 ? 78 : lv === 0 ? 5 : lv === -1 ? 30 : 42, y0 = 162;
    var fu = up || pull, name = lv === 1 ? "HIGH" : lv === 0 ? "LOW" : lv === -1 ? "zárlat" : "?", col = lv === 1 ? HI : lv === 0 ? LO : lv === -1 ? "var(--bad)" : OFF;
    s += T(84, 16, "víztartály", B) + T(256, 16, "kimenet", B) + L("170,8 170,226", "var(--border)", 1.5);
    // tank
    s += '<rect x="42" y="' + (y0 - h1) + '" width="84" height="' + h1 + '" style="fill:' + wc + ";opacity:" + (lv === null ? 0.25 : 0.55) + '"/>' + L("42,76 42,162 126,162 126,76", ON, 3);
    s += L("10,42 84,42 84,54", OFF, pull ? 4 : 9) + L("84," + (pull ? 54 : 66) + " 84,72", OFF, pull ? 4 : 9) + L("84,166 84,170", OFF, 11) + L("84,186 84,196", OFF, 11);
    if (fu) s += L("84,72 84," + (y0 - h1), wc, pull ? 2.5 : 7);
    if (dn) s += L("84,188 84,212", wc, up && !pull ? 9 : 7);
    if (!pull) s += tap(84, 60, up); else s += T(92, 62, "töltőcső", "", "start");
    s += tap(84, 178, dn);
    function tap(x, y, o) { return R(x - 13, y - 9, 26, 18, o ? HI : ON, o ? HI : "var(--surface)", 4) + T(x + 18, y + 5, o ? "nyitva" : "zárva", o ? B + "fill:" + HI + ";" : MUT, "start"); }
    s += T(84, y0 - 40, lv === null ? "ki tudja?" : "", B);
    // switches
    s += L("242,30 270,30", ON, 3) + T(276, 34, "táp", "", "start") + L("256,30 256,48");
    if (pull) s += RES(256, 54) + L("256,48 256,54") + L("256,82 256,112") + T(270, 72, "felhúzó", "", "start"); else s += SW(256, 48, 80, up, up ? HI : ON) + L("256,80 256,112", up ? HI : ON);
    s += L("256,112 256,130", dn ? LO : ON) + SW(256, 130, 162, dn, dn ? LO : ON) + L("256,162 256,180") + GND(256, 180);
    s += L("256,112 322,112", col, 4) + DOT(256, 112, col) + T(324, 102, name, B + "font-size:15px;fill:" + col + ";", "end");
    if (dn && fu) s += FLOW("256,32 256,178") + HEAD(256, 180, "d", CUR);
    if (lv === -1) s += T(196, 116, "rövidzár!", B + "fill:var(--bad);");
    return svg(230, "Víztartály és kimenet: " + (pull ? "felül vékony töltőcső" : "felső csap " + (up ? "nyitva" : "zárva")) + ", alsó csap " + (dn ? "nyitva" : "zárva") + ". A vonal: " + (lv === null ? "bizonytalan" : name), s);
  }
  function tankWidget(el, ctx) {
    var up = 1, dn = 0, pull = 0;
    var a = btn("", function () { touch(ctx); up ^= 1; paint(); }), b = btn("", function () { touch(ctx); dn ^= 1; paint(); }), c = btn("", function () { touch(ctx); pull ^= 1; paint(); });
    var show = frame(el, ctx, {
      controls: [grid(2, [a, b]), grid(1, [c])],
      note: "A vízszint a vonal feszültségét jelképezi, a csapok a két kapcsolót. A hasonlat egyszerűsít: a valóságban a vonal ezredmásodpercnél sokkal gyorsabban vált.",
      draw: function () {
        var f = up || pull, t = pull ? (dn ? "<p><strong>LOW:</strong> az alsó csap sokkal bővebb, mint a vékony cső, ezért a tartály kiürül. A csövön át kevés víz mindig folyik: ez a felhúzó ellenállás kis árama.</p>" : "<p><strong>HIGH:</strong> senki sem ereszti le, a vékony cső lassan teletölti. Így ad HIGH-t a felhúzó ellenállás.</p>")
          : up && dn ? "<p>" + NO + "Rövidzár:" + E + " a víz csak átfolyik. Az áramkörben a táp egyenesen a földre kapcsolódik, nagyon nagy áram folyik. Ezt mindig el kell kerülni!</p>"
          : f ? "<p><strong>HIGH:</strong> a felső kapcsoló a tápra köti a vonalat. A tartály tele van.</p>"
          : dn ? "<p><strong>LOW:</strong> az alsó kapcsoló a földre köti a vonalat. A tartály üres.</p>"
          : "<p><strong>Bizonytalan:</strong> a kimenet elengedte a vonalat. A szintjét egyik kapcsoló sem szabja meg, bárki más beállíthatja.</p>";
        return [drawTank(up, dn, pull), t];
      }
    });
    function paint() {
      a.textContent = pull ? "Felül: töltőcső" : "Felső csap: " + (up ? "nyitva" : "zárva"); a.disabled = !!pull; press(a, !pull && !!up);
      b.textContent = "Alsó csap: " + (dn ? "nyitva" : "zárva"); press(b, !!dn); c.textContent = pull ? "Tedd vissza a felső csapot" : "Cseréld a felső csapot vékony töltőcsőre"; show();
    }
    paint();
    return function () {};
  }

  // ---------------------------------------------------------------- figure: how loud is the signal?
  function drawTalk(v) {
    var k = 36, y0 = 206, y = y0 - v * k, st = v >= 2 ? 1 : v <= 0.8 ? 0 : -1, c = st > 0 ? HI : st === 0 ? LO : "var(--bad)", s = "", i, n = Math.max(1, Math.round(v));
    // speaker: mouth and sound waves
    s += '<circle cx="42" cy="112" r="26" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/><circle cx="35" cy="104" r="2.5" style="fill:var(--text)"/><circle cx="50" cy="104" r="2.500" style="fill:var(--text)"/><ellipse cx="46" cy="121" rx="6" ry="' + (1.5 + v * 1.7).toFixed(1) + '" style="fill:var(--text)"/>';
    for (i = 0; i < n; i++) s += '<path d="M' + (76 + i * 9) + " " + (102 - i * 5) + " q" + (6 + i) + " " + (10 + i * 5) + " 0 " + (20 + i * 10) + '" style="fill:none;stroke:' + c + ';stroke-width:2.500"/>';
    s += T(42, 158, "kimenet", B) + T(42, 176, v < 0.9 ? "suttog" : v < 2 ? "motyog" : v < 3.5 ? "hangos" : "kiabál", MUT);
    s += T(170, 14, "bemenet sávjai", B) + bar(146, 48, 0.8, 2, 5, y0, k) + T(170, y0 - 1.4 * k + 5, "tiltott", MUT) + T(140, y0 - 2 * k + 5, "2,0 V", "", "end") + T(140, y0 - 0.8 * k + 5, "0,8 V", "", "end") + T(170, y0 + 18, "0–5 V", MUT);
    s += L("112," + y + " 138," + y, c, 4) + HEAD(145, y, "r", c) + L("146," + y + " 194," + y, c, 1.5, "stroke-dasharray:3 3;");
    // listener
    s += '<circle cx="290" cy="146" r="26" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/><circle cx="282" cy="138" r="2.500" style="fill:var(--text)"/><circle cx="297" cy="138" r="2.500" style="fill:var(--text)"/>' + (st < 0 ? L("281,158 286,154 291,158 296,154 300,157", ON, 2) : '<path d="M281 153 q9 9 18 0" style="fill:none;stroke:var(--text);stroke-width:2"/>');
    s += R(228, 58, 104, 38, c, null, 12) + '<polygon points="282,96 298,96 290,110" style="fill:' + c + '"/>' + T(280, 82, st > 0 ? "Ez 1!" : st === 0 ? "Ez 0!" : "Mit mondtál?", B + "fill:" + c + ";") + T(290, 192, "bemenet", B);
    return svg(230, "A kimenet " + volt(v) + " feszültséget ad, a bemenet " + (st > 0 ? "HIGH-nak olvassa" : st === 0 ? "LOW-nak olvassa" : "nem tudja eldönteni, mi az"), s);
  }
  function talkWidget(el, ctx) {
    var sl = slider(ctx, 0, 5, 0.1, 3.4, "Feszültség", paint), pre = [["0,2 V", 0.2], ["1,4 V", 1.4], ["3,4 V", 3.4]].map(function (q) { return btn(q[0], function () { touch(ctx); sl.i.value = q[1]; paint(); }); });
    var show = frame(el, ctx, {
      controls: [sl.el, grid(3, pre)], note: "Az ábra egy 5 V-os TTL bemenet határait mutatja. A tiltott tartományban a valódi bemenet is olvas valamit, csak előre nem tudni, hogy 0-t vagy 1-et.",
      draw: function () {
        var v = sl.v();
        return [drawTalk(v), v >= 2 ? "<p>" + OK + "HIGH." + E + " " + volt(v) + " több, mint 2,0 V. Hogy pontosan mennyi, az a bemenetnek mindegy.</p>" : v <= 0.8 ? "<p>" + OK + "LOW." + E + " " + volt(v) + " nem több, mint 0,8 V. Nem kell nullának lennie.</p>" : "<p>" + NO + "Tiltott tartomány." + E + " " + volt(v) + " se nem HIGH, se nem LOW. Az egyik eszköz 0-nak, a másik 1-nek olvashatja.</p>"];
      }
    });
    function paint() { sl.t.textContent = "A kimenet feszültsége: " + volt(sl.v()); show(); }
    paint();
    return function () {};
  }

  // ---------------------------------------------------------------- choosing a level shifter by questions
  var PICK = {
    osz: ["feszültség-", "osztó", "Feszültségosztó.", "Két ellenállás, a legolcsóbb megoldás. Lassabb, stabil jelhez jó. Nem fordítja meg a jelet."],
    zen: ["Zener-", "diódás", "Zener-diódás illesztő.", "Ha a bemenő feszültség megnő, az osztó kimenete is nőne. A Zener-dióda viszont 3,3 V körül megfogja."],
    tra: ["tranzisz-", "toros", "Tranzisztoros illesztő.", "Felfelé csak olyan kapcsolás jó, amelyben a HIGH-t az 5 V-os felhúzó adja. Megfordítja a jelet: ha ez baj, inverter kell elé."],
    mos: ["MOSFET-", "es", "Kétirányú, MOSFET-es illesztő.", "Mindkét oldal beszélhet, például I²C-n. Mindkét oldalon saját felhúzó kell."],
    non: ["nem kell", "illesztő", "Nem kell illesztő.", ""]
  };
  function pickWidget(el, ctx) {
    var a = 0, tol = 0, vary = 0, ttl = 0;
    var A = ["5 V → 3,3 V", "3,3 V → 5 V", "oda-vissza"].map(function (t, i) { return btn(t, function () { touch(ctx); a = i; paint(); }); });
    function yn(text, get, set) { var y = btn("igen", function () { touch(ctx); set(1); paint(); }), n = btn("nem", function () { touch(ctx); set(0); paint(); }), g = h("div", { role: "group", "aria-label": text }, [h("p", { class: "t09note", text: text }), grid(2, [y, n])]); return { g: g, show: function () { press(y, !!get()); press(n, !get()); } }; }
    var q1 = yn("2. 5 V-tűrő a bemenet?", function () { return tol; }, function (v) { tol = v; }), q2 = yn("3. Megnőhet a bemenő feszültség 5 V fölé?", function () { return vary; }, function (v) { vary = v; }), q3 = yn("2. TTL szintű az 5 V-os bemenet (VIH = 2,0 V)?", function () { return ttl; }, function (v) { ttl = v; });
    var show = frame(el, ctx, {
      controls: [h("p", { class: "t09note", text: "1. Merre megy a jel?" }), grid(3, A), q1.g, q2.g, q3.g],
      note: "Egyszerűsített döntési segédlet. A valóságban számít a jel sebessége és az is, mennyire terhelhető a kimenet.",
      draw: function () {
        var k = a === 2 ? "mos" : a === 1 ? (ttl ? "non" : "tra") : tol ? "non" : vary ? "zen" : "osz", p = PICK[k], y = 30, s = "", l = a === 1 ? ["3,3 V", "5 V"] : a === 2 ? ["3,3 V", "5 V"] : ["5 V", "3,3 V"], c = k === "non" ? HI : "var(--accent)";
        s += R(6, y, 84, 54) + R(124, y, 92, 54, c, null, 8, 3) + R(250, y, 84, 54) + T(48, y + 32, l[0] + "-os", B) + T(292, y + 32, l[1] + "-os", B) + T(170, y + 22, p[0], B) + T(170, y + 40, p[1], B);
        s += L("90," + (y + 27) + " 116," + (y + 27), ON, 3) + HEAD(123, y + 27, "r") + L("216," + (y + 27) + " 242," + (y + 27), ON, 3) + HEAD(249, y + 27, "r"); if (a === 2) s += HEAD(91, y + 27, "l") + HEAD(217, y + 27, "l");
        return [svg(104, "Javasolt kapcsolás: " + p[2], s), "<p><strong>" + p[2] + "</strong> " + (k === "non" ? (a ? "A 3,3 V-os CMOS kimenet legalább 2,4 V-ot ad, a TTL bemenetnek 2,0 V is elég." : "Az 5 V-tűrő bemenet elviseli az 5 V-os jelet.") : p[3]) + "</p>"];
      }
    });
    function paint() { A.forEach(function (b, i) { press(b, i === a); }); q1.g.hidden = a !== 0; q2.g.hidden = a !== 0 || !!tol; q3.g.hidden = a !== 1; [q1, q2, q3].forEach(function (q) { q.show(); }); show(); }
    paint();
    return function () {};
  }

  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function one(b, t, m) { return b.need(t, 1, m)[0]; }
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }); }
    function lines(a) { return a.map(function (p) { return L(p); }).join(""); }

    // ---- parts
    var ROT = [0, 90, 180, 270];
    function three(id, name, ids, draw) { // control on the left, first pin on top, second at the bottom
      return { id: id, name: name, g: "part", w: 80, h: 80, big: true, rots: ROT, solid: true, term: [{ id: ids[0], x: -40, y: 0, dx: -1, dy: 0 }, { id: ids[1], x: 20, y: -40, dx: 0, dy: -1 }, { id: ids[2], x: 20, y: 40, dx: 0, dy: 1 }],
        draw: function (r) { return draw() + D.up(r, -28, -12, ids[0], BO) + D.up(r, 33, -28, ids[1], BO) + D.up(r, 33, 28, ids[2], BO); } };
    }
    function fet(p) {
      return three(p ? "pfet" : "nfet", "térvezérlésű tranzisztor", p ? ["G", "S", "D"] : ["G", "D", "S"], function () {
        return (p ? L("-40,0 -18,0") + '<circle cx="-13" r="4.500" style="' + SF + '"/>' : L("-40,0 -8,0")) + L("-8,-16 -8,16", TX, 3) + L("0,-20 0,-8", TX, 3) + L("0,-5 0,5", TX, 3) + L("0,8 0,20", TX, 3) + lines(["0,-14 20,-14 20,-40", "0,14 20,14 20,40"]) +
          (p ? L("20,-14 20,0 0,0") + '<path d="M17 0L8 -4.500V4.500Z" style="fill:var(--text)"/>' : L("20,14 20,0 4,0") + '<path d="M2 0L11 -4.500V4.500Z" style="fill:var(--text)"/>'); });
    }
    function bjt(pnp) {
      return three(pnp ? "pnp" : "npn", "bipoláris tranzisztor", pnp ? ["B", "E", "C"] : ["B", "C", "E"], function () {
        return L("-40,0 -4,0") + L("-4,-18 -4,18", TX, 3) + lines(["-4,-7 20,-22 20,-40", "-4,7 20,22 20,40"]) + (pnp ? '<path d="M3 -11.500L13.500 -12L8 -20.500Z" style="fill:var(--text)"/>' : '<path d="M17 20L6.500 19.500L12 11Z" style="fill:var(--text)"/>'); });
    }
    function port(id, s, w, side) { // side 1: terminal on the right
      return { id: id, name: s, cap: s, icon: ["-20 -14 40 28", '<circle r="5" style="' + SF + '"/>' + L(side > 0 ? "5,0 20,0" : "-20,0 -5,0")], g: "part", w: w, h: 40, rots: [0], solid: true, term: [{ id: "a", x: side * w / 2, y: 0, dx: side, dy: 0 }],
        draw: function () { return '<circle cx="' + side * (w / 2 - 5) + '" cy="0" r="4" style="' + SF + '"/>' + T(-5 * side, 4.5, s, BO); } };
    }
    function rail(id, s) { return { id: id, name: "táp " + s, g: "part", w: 60, h: 40, rots: [0], solid: true, term: [{ id: "a", x: 0, y: 20, dx: 0, dy: 1 }], draw: function () { return L("0,20 0,4") + L("-20,4 20,4", TX, 3) + T(0, -6, s, BO); } }; }
    var V5 = rail("v5", "+5 V"), V3 = rail("v3", "+3,3 V"), NF = fet(false), PF = fet(true), NPN = bjt(false), PNP = bjt(true), IN = port("in", "bemenet", 80, 1), OUT = port("out", "kimenet", 80, -1);
    var ZEN = Object.assign({}, P.diode, { id: "zener", name: "dióda, letörésre tervezett", draw: function () { return L("-30,0 -11,0") + L("11,0 30,0") + '<path d="M-11 -12V12L11 0Z" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>' + L("16,-16 11,-12 11,12 6,16"); } });

    // Net list of the board: N(part, "pin") and tests on two-terminal parts.
    function wired(b, parts) {
      if (parts.some(function (p) { return !p; })) return null;
      if (!b.wires.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return null; }
      var n = b.nets();
      function N(p, id) { return n(p.term.filter(function (t) { return t.id === (id || "a"); })[0]); }
      return { N: N, between: function (r, x, y) { var a = N(r, "a"), c = N(r, "b"); return x !== y && ((a === x && c === y) || (a === y && c === x)); } };
    }

    // ---- 1. totem-pole
    var totem = {
      id: "totem-pole", title: "Totem-pole kimenet",
      names: {"nfet": "FET, a nyíl a csatorna felé mutat", "pfet": "FET, kis körrel a gate-en"},
      notes: [["Mit ad a kimenet LOW vezérlőjelre?", "a0 a1"], ["Mi történik, ha két ilyen kimenetet összekötsz?", "b0 b1"], ["Mivel tud többet a tri-state?", "c0 c1"]], w: 340, h: 390, wires: true,
      task: "Rajzold fel egy totem-pole kimenet belsejét!",
      parts: [NF, PF, NPN, P.resistor, P.diode, P.capacitor, P.supply, P.ground, port("gate", "vezérlőjel", 100, 1), OUT,
        D.label("a0", "vezérlőjel LOW: a kimenet HIGH"), D.label("a1", "vezérlőjel LOW: a kimenet LOW"), D.label("b0", "két kimenet összekötve: rövidzár"), D.label("b1", "két kimenet összekötve: huzalozott ÉS"), D.label("c0", "tri-state: mindkettő kikapcsolható"), D.label("c1", "tri-state: a felső helyett ellenállás")],
      check: function (b) {
        b.foreign({ resistor: "Itt a HIGH szintet is tranzisztor adja. Felhúzó ellenállás az open-collector és az open-drain kimenethez kell.", npn: "A két FET elég; a harmadik tranzisztor fölösleges.", diode: "Dióda nem kell.", capacitor: "Kondenzátor nem kell." });
        var p = one(b, "pfet", "Hiányzik, ami a kimenetet a tápra kapcsolja."), n = one(b, "nfet", "Hiányzik, ami a kimenetet a földre kapcsolja."), v = one(b, "supply", "Hiányzik a táp."), g = one(b, "ground", "Hiányzik a föld."), i = one(b, "gate", "Hiányzik, ami a kapcsolókat vezérli."), o = one(b, "out", "Hiányzik a kimenet.");
        b.choice("a0", { a1: "LOW vezérlőjelre a felső, P-csatornás FET vezet: a tápra kapcsol." }, "Hiányzik, mit ad LOW vezérlőjelre.");
        b.choice("b0", { b1: "Huzalozott ÉS csak open-collector vagy open-drain kimenettel van: itt az egyik a tápra, a másik a földre kapcsolhat." }, "Hiányzik, mi történik, ha két kimenetet összekötsz.");
        b.choice("c0", { c1: "Ez az open-drain. A tri-state-nél megvan mindkét tranzisztor, de az OE mindkettőt kikapcsolhatja." }, "Hiányzik, mivel tud többet a tri-state.");
        var c = wired(b, [p, n, v, g, i, o]); if (!c) return;
        var N = c.N, V = N(v), G = N(g), O = N(o), I = N(i);
        if (V === G) { b.issue("wire", "A táp rövidre van zárva a földdel.", v, g); return; }
        if (N(p, "G") !== I || N(n, "G") !== I || I === O) b.issue("wire", "Ugyanaz a vezérlőjel megy mindkét gate-re.", i);
        if ((N(p, "S") === G || N(p, "D") === G) && (N(n, "S") === V || N(n, "D") === V)) { b.issue("wire", "A két FET helyet cserélt: a P-csatornás a tápra, az N-csatornás a földre kapcsol.", p, n); return; }
        if (N(p, "D") === V && N(p, "S") === O) b.issue("wire", "A felső FET fordítva van: a source (S) megy a tápra.", p); else { if (N(p, "S") !== V) b.issue("wire", "A P-csatornás FET source-a a tápra megy.", p); if (N(p, "D") !== O) b.issue("wire", "A kimenet a két FET közös pontja: a felső drainje ide megy.", p, o); }
        if (N(n, "D") === G && N(n, "S") === O) b.issue("wire", "Az alsó FET fordítva van: a source (S) megy a földre.", n); else { if (N(n, "S") !== G) b.issue("wire", "Az N-csatornás FET source-a a földre megy.", n); if (N(n, "D") !== O) b.issue("wire", "A kimenet a két FET közös pontja: az alsó drainje ide megy.", n, o); }
      },
      solution: { p: S([["v", 200, 30, "supply"], ["p", 180, 90, "pfet"], ["n", 180, 190, "nfet"], ["g", 200, 260, "ground"], ["i", 50, 140, "gate"], ["o", 300, 140, "out"], ["l1", 170, 305, "a0"], ["l2", 170, 335, "b0"], ["l3", 170, 365, "c0"]]), w: W([["v.a", "p.S"], ["p.D", "n.D"], ["n.S", "g.a"], ["p.D", "o.a"], ["i.a", "p.G"], ["i.a", "n.G"]]) },
      say: ["Felül P-, alul N-csatornás FET: az egyik a tápra, a másik a földre kapcsol, ezért mindkét él gyors.", "Két ilyen kimenetet tilos összekötni, mert rövidzár lehet.", "Tri-state: az OE = 0 mindkettőt kikapcsolja, a kimenet nagyimpedanciás.", "Open-collector és open-drain: csak alsó kapcsoló van, a HIGH-t felhúzó adja, ezért összeköthetők."]
    };

    // ---- 2. level bands, 40 units per volt
    function bar(id, lo, hi) {
      return { id: id, lo: lo, hi: hi, name: "szintsávok", mag: [[0, 0, "row", "y"]], g: "part", w: 30, h: 200, big: true, rots: [0], solid: true, draw: function () {
        function r(a, z, f) { return '<rect x="-15" y="' + (100 - z * 40) + '" width="30" height="' + (z - a) * 40 + '" style="' + f + '"/>'; }
        return r(0, 5, "fill:var(--surface)") + r(0, lo, "fill:var(--sig3);fill-opacity:.5") + r(hi, 5, "fill:var(--sig4);fill-opacity:.45") + r(0, 5, "fill:none;stroke:var(--text);stroke-width:1.500") + [1, 2, 3, 4].map(function (v) { return L("-15," + (100 - 40 * v) + " -8," + (100 - 40 * v), TX, 1.5); }).join(""); } };
    }
    var VAL = { voh: "VOH 2,7 V", vol: "VOL 0,5 V", vih: "VIH 2,0 V", vil: "VIL 0,8 V", cih: "VIH 3,5 V", cil: "VIL 1,5 V" };
    var levels = {
      id: "szintek", title: "Logikai szintek",
      names: {"to": "sávok: LOW 0,5 V-ig, HIGH 2,7 V-tól", "ti": "sávok: LOW 0,8 V-ig, HIGH 2,0 V-tól", "ci": "sávok: LOW 1,5 V-ig, HIGH 3,5 V-tól", "co": "sávok: LOW 0,05 V-ig, HIGH 4,95 V-tól", "xx": "sávok: LOW 0,8 V-ig, HIGH 3,5 V-tól"},
      notes: [["Köthető-e TTL kimenet TTL bemenetre?", "r0 r1"], ["Köthető-e TTL kimenet 5 V-os CMOS bemenetre?", "s0 s1"]], w: 340, h: 370,
      task: "Tedd egymás mellé az 5 V-os TTL kimenet, a TTL bemenet és az 5 V-os CMOS bemenet szintsávjait! (Egy beosztás 1 V, felül a HIGH, alul a LOW sáv.) Nevezd meg az oszlopokat! Írd a határértékeket a megfelelő magasságba!",
      parts: [bar("to", 0.5, 2.7), bar("ti", 0.8, 2), bar("ci", 1.5, 3.5), bar("co", 0.05, 4.95), bar("xx", 0.8, 3.5), D.label("nto", "TTL kimenet"), D.label("nti", "TTL bemenet"), D.label("nci", "CMOS bemenet"), D.label("nco", "CMOS kimenet")].concat(Object.keys(VAL).map(function (k) { return D.label(k, VAL[k]); }), [
        D.label("r0", "TTL → TTL: jó"), D.label("r1", "TTL → TTL: nem garantált"), D.label("s0", "TTL → CMOS: nem garantált"), D.label("s1", "TTL → CMOS: jó")]),
      check: function (b) {
        b.foreign({ co: "Ez a CMOS kimenet: 0,05 és 4,95 V-nál vannak a határok.", xx: "Ilyen szintsáv nincs a feladatban: keverednek benne a TTL és a CMOS bemenet határai.", nco: "A CMOS kimenet nem része a feladatnak." });
        b.choice("r0", { r1: "2,7 V több, mint 2,0 V, és 0,5 V kevesebb, mint 0,8 V: mindkét feltétel teljesül." }, "Hiányzik a döntés a TTL kimenet és a TTL bemenet párosáról.");
        b.choice("s0", { s1: "A HIGH feltétel nem teljesül: 2,7 V kevesebb, mint 3,5 V." }, "Hiányzik a döntés a TTL kimenet és a CMOS bemenet párosáról.");
        var bars = {}, all = [];
        ["to", "ti", "ci"].forEach(function (t) { bars[t] = one(b, t, "Hiányzik egy oszlop."); if (bars[t]) all.push(bars[t]); });
        if (all.length && all.some(function (p) { return Math.abs(p.y - all[0].y) > 5; })) b.issue("place", "Az oszlopok alja, a 0 V egy magasságban legyen, különben a szintek nem hasonlíthatók össze.");
        var why = { nto: "A TTL kimenet határai: 0,5 és 2,7 V.", nti: "A TTL bemenet határai: 0,8 és 2,0 V.", nci: "Az 5 V-os CMOS bemenet határai: 0,3 és 0,7 · VDD, azaz 1,5 és 3,5 V." };
        ["to", "ti", "ci"].forEach(function (t) {
          var n = one(b, "n" + t, "Hiányzik egy oszlop neve."); if (!n || !bars[t] || all.length < 2) return;
          var dx = all.map(function (p) { return Math.abs(p.x - n.x); }), i = dx.indexOf(Math.min.apply(null, dx)); if (all[i] !== bars[t]) b.issue("label", why["n" + t], n);
        });
        [["voh", "to", "hi"], ["vol", "to", "lo"], ["vih", "ti", "hi"], ["vil", "ti", "lo"], ["cih", "ci", "hi"], ["cil", "ci", "lo"]].forEach(function (x) {
          var l = one(b, x[0], "Hiányzik egy határérték."), p = bars[x[1]]; if (!l || !p) return;
          if (Math.abs(l.x - p.x) > 85) b.issue("label", "Ez az érték nem ehhez az oszlophoz tartozik: " + VAL[x[0]] + ".", l);
          else if (Math.abs(l.y - (p.y + 100 - 40 * p.def[x[2]])) > 20) b.issue("place", "Nem a jó magasságban van: " + VAL[x[0]] + ".", l);
        });
      },
      solution: { p: S([["a", 20, 120, "to"], ["b", 130, 120, "ti"], ["c", 240, 120, "ci"], ["v1", 76, 112, "voh"], ["v2", 76, 200, "vol"], ["v3", 186, 140, "vih"], ["v4", 186, 188, "vil"], ["v5", 296, 80, "cih"], ["v6", 296, 160, "cil"], ["n1", 48, 245, "nto"], ["n2", 150, 245, "nti"], ["n3", 265, 245, "nci"], ["r", 170, 300, "r0"], ["s", 170, 335, "s0"]]), w: [] },
      say: ["VOH: a kimenet HIGH-ja legalább ennyi. VIH: a bemenet ettől fölfelé biztosan HIGH-nak veszi.", "Két feltétel: VOH ≥ VIH és VOL ≤ VIL; a bemenet közben nem kaphat túl nagy feszültséget.", "TTL-nél a zajtávolság 0,7 V fent és 0,3 V lent.", "A két sáv között tiltott tartomány van, ott a bemenet értéke bizonytalan."]
    };

    // ---- 3. Schmitt trigger: outputs are computed from the drawn signal
    var sig = [], UP = 15; // thresholds at ±15 around the middle, noise peak to peak 16
    (function () { var j = [3, -8, 6, -3, 8, -6, 2, -7, 7, -4, 5, -8, 8, -2]; for (var i = 0; i <= 120; i++) { var x = i * 2 - 120, s = Math.max(0, Math.min(1, (105 - Math.abs(x)) / 95)); sig.push([x, 40 - 80 * s + j[i % 14] * (i % 3 ? 1 : 0.6)]); } })();
    function out(on, off, flip) { // on/off: tests on the height above the middle
      var s = 0, p = [], y; sig.forEach(function (q) { var n = s ? (off(-q[1], q[0]) ? 0 : 1) : (on(-q[1], q[0]) ? 1 : 0); y = function (v) { return (flip ? 1 - v : v) ? -12 : 12; }; if (!p.length) p.push(q[0] + "," + y(s)); if (n !== s) { p.push(q[0] + "," + y(s), q[0] + "," + y(n)); s = n; } }); p.push("120," + y(s)); return p.join(" ");
    }
    function trace(id, pts, w) { return { id: id, name: "kimenőjel", mag: [[0, 0, "col", "x"]], g: "part", w: 240, h: 40, rots: [0], solid: true, draw: function () { return L(pts, TX, w || 2.5); } }; }
    var schmitt = {
      id: "schmitt", title: "Schmitt-trigger",
      names: {"ok": "egy impulzus, később kezdődik", "early": "egy impulzus, korábban kezdődik", "bounce": "sokszor váltó jel", "inv": "egy impulzus lefelé"},
      notes: [["Mikor vált a kimenet?", "r0 r1"], ["Mi a hiszterézis?", "h0 h1"]], w: 340, h: 370,
      task: "Egy lassú, zajos jel megy egy Schmitt-triggerre. Tedd fel a bemenő jelet, és nevezd meg a két küszöböt! Rajzold alá időben illesztve a kimenetet!",
      parts: [{ id: "in", name: "lassú, zajos bemenő jel két küszöbbel", mag: [[0, 0, "col", "x"]], g: "part", w: 240, h: 100, rots: [0], solid: true, draw: function () { return L("-120,-15 120,-15", "var(--muted)", 1.5, "stroke-dasharray:6 4;") + L("-120,15 120,15", "var(--muted)", 1.5, "stroke-dasharray:6 4;") + L(sig.map(function (q) { return q[0] + "," + Math.round(q[1] * 10) / 10; }).join(" "), TX, 2); } },
        trace("ok", out(function (v) { return v > UP; }, function (v) { return v < -UP; })), trace("early", out(function (v, x) { return v > -UP && x < 0; }, function (v, x) { return v < UP && x > 0; })), trace("bounce", out(function (v) { return v > UP; }, function (v) { return v <= UP; }), 1.25), trace("inv", out(function (v) { return v > UP; }, function (v) { return v < -UP; }, true)),
        D.label("tp", "VT+"), D.label("tm", "VT−"), D.label("vh", "VIH"), D.label("r0", "1-re VT+ fölött, 0-ra VT− alatt vált"), D.label("r1", "1-re VT− fölött, 0-ra VT+ alatt vált"), D.label("h0", "hiszterézis = VT+ − VT−"), D.label("h1", "hiszterézis = a zaj nagysága")],
      check: function (b) {
        b.foreign({ vh: "A két vonal a Schmitt-trigger két küszöbe." });
        var i = one(b, "in", "Hiányzik a bemenő jel."), o = b.choice("ok", { early: "Felfelé menet az alsó küszöb még nem elég, lefelé menet a felső még nem számít.", bounce: "Ez egyetlen küszöbbel váltana így, sokszor. A Schmitt-trigger a két küszöb között megtartja az értékét.", inv: "Ez az invertált kimenet; itt a magas bemenetre 1 a válasz." }, "Hiányzik a kimenet.");
        b.choice("r0", { r1: "Fordítva: a kimenet 1-re csak a felső küszöb fölött, 0-ra csak az alsó alatt vált." }, "Hiányzik a szabály.");
        b.choice("h0", { h1: "A hiszterézis a két küszöb különbsége. Akkor jó, ha a zaj teljes ingadozásánál nagyobb." }, "Hiányzik, mi a hiszterézis.");
        var q = o || b.all("early")[0] || b.all("bounce")[0] || b.all("inv")[0];
        if (i && q) { if (Math.abs(i.x - q.x) > 5) b.issue("place", "A két jel ugyanakkor kezdődjön: a váltás a küszöb átlépése alatt legyen.", q); else if (q.y < i.y) b.issue("place", "A kimenetet a bemenet alá rajzold.", q); }
        ["tp", "tm"].forEach(function (t) {
          var l = one(b, t, "Hiányzik egy küszöb neve."); if (!l || !i) return; var d = l.y - i.y, want = t === "tp" ? -UP : UP;
          if (Math.abs(d + want) < Math.abs(d - want)) b.issue("label", "A VT+ a felső, a VT− az alsó küszöb.", l); else if (Math.abs(d - want) > 26) b.issue("place", "A név a küszöb vonala mellé kerüljön.", l);
        });
      },
      solution: { p: S([["i", 200, 70, "in"], ["o", 200, 170, "ok"], ["a", 45, 50, "tp"], ["c", 45, 90, "tm"], ["l1", 170, 260, "r0"], ["l2", 170, 310, "h0"]]), w: [] },
      say: ["Két küszöb van; a köztük lévő sávban a kimenet megtartja a korábbi értékét.", "A különbségük a hiszterézis. Ha a zaj ingadozása ennél kisebb, élenként egyetlen váltás van.", "Lassú jelhez kell: nyomógomb, lassú szenzor. TTL-nél az élek 50 ns-nál rövidebbek legyenek."]
    };

    // ---- 4–6. one-way level shifters
    var ANY = [P.capacitor, P.coil, P.battery];
    var FORE = { capacitor: "Kondenzátor nem kell, csak lassítaná az éleket.", coil: "Tekercs nem kell a jelszintillesztéshez.", battery: "Külön forrás nem kell." };
    function res(id, s) { return D.two(id, s + " ellenállás", function (r) { return L("-30,0 -18,0") + L("18,0 30,0") + '<rect x="-18" y="-15" width="36" height="30" rx="2" style="' + SF + '"/>' + D.up(r, 0, 0, s, "font-weight:700;font-size:12px"); }); }
    function noFore(b, more) { b.foreign(Object.assign({}, FORE, more)); }
    var divider = {
      id: "oszto", title: "Feszültségosztós illesztő",
      notes: [["Mekkora a kimenő feszültség?", "f0 f1"], ["Melyik irányban használható?", "d0 d1"]], w: 340, h: 370, wires: true,
      task: "Csinálj 5 V-os jelből 3 V-osat ellenállásokkal!",
      parts: [IN, OUT, res("r10", "10k"), res("r15", "15k"), res("r30", "30k"), P.ground, V5, V3, P.diode].concat(ANY, [D.label("f0", "Uki = Ube · alsó / (felső + alsó)"), D.label("f1", "Uki = Ube · felső / (felső + alsó)"), D.label("d0", "csak nagyobbról kisebbre jó"), D.label("d1", "mindkét irányban jó")]),
      check: function (b) {
        noFore(b, { r30: "10k és 30k mellett 3,75 V vagy 1,25 V lenne; a 15k-val 3 V jön ki.", v5: "Az osztót maga a jel táplálja, külön táp nem kell.", v3: "Az osztót maga a jel táplálja, külön táp nem kell.", diode: "Dióda nem kell az osztóba." });
        var i = one(b, "in", "Hiányzik a bemenő jel."), o = one(b, "out", "Hiányzik a kimenet."), g = one(b, "ground", "Hiányzik a föld."), a = one(b, "r10", "Két ellenállás kell, 2 : 3 arányban."), c = one(b, "r15", "Két ellenállás kell, 2 : 3 arányban.");
        b.choice("f0", { f1: "A kimenet az alsó ellenállás feszültsége, ezért az kerül a számlálóba." }, "Hiányzik a képlet.");
        b.choice("d0", { d1: "Az ellenállások csak leosztani tudnak: 3,3 V-ból nem lesz 5 V." }, "Hiányzik, melyik irányban használható.");
        var w = wired(b, [i, o, g, a, c]); if (!w) return;
        var I = w.N(i), O = w.N(o), G = w.N(g);
        if (I === O) { b.issue("wire", "A kimenet közvetlenül a bemenetre van kötve: ott a teljes 5 V megjelenik.", i, o); return; }
        if (w.between(a, O, G) && w.between(c, I, O)) b.issue("order", "Így 5 V · 10 / 25 = 2 V jön ki. A nagyobb ellenállás legyen alul.", a, c);
        else { if (!w.between(a, I, O)) b.issue("wire", "Az egyik ellenállás a bemenet és a kimenet közé kerül.", a); if (!w.between(c, O, G)) b.issue("wire", "A másik ellenállás a kimenet és a föld közé kerül.", c); }
      },
      solution: { p: S([["i", 50, 50, "in"], ["a", 160, 90, "r10", 90], ["c", 160, 190, "r15", 90], ["g", 160, 260, "ground"], ["o", 280, 140, "out"], ["l1", 170, 310, "f0"], ["l2", 170, 345, "d0"]]), w: W([["i.a", "a.a"], ["a.b", "c.a"], ["a.b", "o.a"], ["c.b", "g.a"]]) },
      say: ["A kimenet az alsó ellenálláson esik: 5 V · 15 / (10 + 15) = 3 V.", "Csak lefelé jó: a kisebb feszültségből nem csinál nagyobbat.", "Folyamatosan folyik rajta áram, és a bemenet kapacitásával együtt lassítja az éleket."]
    };
    var shifter = {
      id: "tranzisztoros", title: "Tranzisztoros illesztő",
      names: {"npn": "tranzisztor, a nyíl kifelé mutat", "pnp": "tranzisztor, a nyíl befelé mutat"},
      notes: [["Mit ad HIGH bemenetre?", "a0 a1"], ["Mi állítja elő az 5 V-ot a kimeneten?", "b0 b1"]], w: 340, h: 390, wires: true,
      task: "Csinálj 3,3 V-os jelből 5 V-osat egyetlen bipoláris tranzisztorral!",
      parts: [IN, OUT, NPN, PNP, P.resistor, P.ground, V5, V3, ZEN].concat(ANY, [D.label("a0", "bemenet HIGH: a kimenet LOW"), D.label("a1", "bemenet HIGH: a kimenet HIGH"), D.label("b0", "az 5 V-ot a felhúzó adja"), D.label("b1", "az 5 V-ot a tranzisztor adja")]),
      check: function (b) {
        noFore(b, { v3: "A kimenetnek 5 V-ig kell felmennie.", zener: "A Zener-dióda lefelé illeszt, itt fölfelé kell." });
        var i = one(b, "in", "Hiányzik a bemenő jel."), o = one(b, "out", "Hiányzik a kimenet."), g = one(b, "ground", "Hiányzik a föld."), v = one(b, "v5", "Hiányzik, ahonnan a nagyobb szint jön."), q = b.choice("npn", { pnp: "A kimenetet a földre kell lehúzni, ehhez NPN való." }, "Hiányzik a kapcsoló."), R = b.need("resistor", 2, "Két ellenállás kell: egy korlátoz, egy felhúz.");
        b.choice("a0", { a1: "HIGH bemenetre a tranzisztor vezet, és a földre húzza a kimenetet: az áramkör invertál." }, "Hiányzik, mit ad HIGH bemenetre.");
        b.choice("b0", { b1: "A tranzisztor csak lehúzni tud." }, "Hiányzik, mi adja az 5 V-ot.");
        var w = wired(b, [i, o, g, v, q].concat(R.length < 2 ? [null] : R)); if (!w) return;
        var I = w.N(i), O = w.N(o), G = w.N(g), V = w.N(v), B = w.N(q, "B"), C = w.N(q, "C"), E = w.N(q, "E");
        if (V === G) { b.issue("wire", "A táp rövidre van zárva a földdel.", v, g); return; }
        if (C === G && E === O) b.issue("wire", "A tranzisztor fordítva van: az emitter (E) megy a földre, a kollektor (C) a kimenetre.", q);
        else { if (E !== G) b.issue("wire", "Az emitter (E) a földre megy.", q); if (C !== O) b.issue("wire", "A kimenet a kollektoron (C) van.", q, o); }
        if (I === B) b.issue("wire", "A bemenet közvetlenül a bázisra megy: a bázisáramot korlátozni kell.", i, q);
        else if (!R.some(function (r) { return w.between(r, I, B); })) b.issue("wire", "A bemenet és a bázis (B) közé ellenállás kerül.", i, q);
        if (O === V) b.issue("wire", "A kimenet közvetlenül a tápon van: a tranzisztor rövidre zárná.", o, v);
        else if (!R.some(function (r) { return w.between(r, V, O); })) b.issue("wire", "A táp és a kimenet közé felhúzó ellenállás kell.", v, o);
      },
      solution: { p: S([["v", 210, 40, "v5"], ["u", 210, 100, "resistor", 90], ["q", 190, 200, "npn"], ["g", 210, 270, "ground"], ["i", 40, 200, "in"], ["r", 120, 200, "resistor"], ["o", 290, 150, "out"], ["l1", 170, 325, "a0"], ["l2", 170, 360, "b0"]]), w: W([["v.a", "u.a"], ["u.b", "q.C"], ["u.b", "o.a"], ["q.E", "g.a"], ["i.a", "r.a"], ["r.b", "q.B"]]) },
      say: ["HIGH bemenetre a tranzisztor vezet, a kimenet LOW. LOW bemenetre zár, a felhúzó 5 V-ra emel.", "Tehát invertál; egy inverter visszaállítja.", "A bázisellenállás az áramot korlátozza. N-csatornás MOSFET-tel is működik.", "Ugyanez a kapcsolás az open-collector kimenet: csak lehúzni tud."]
    };
    var zener = {
      id: "zener", title: "Zener-diódás illesztő",
      notes: [["Hogyan dolgozik a Zener-dióda?", "a0 a1"], ["Mire való az ellenállás?", "b0 b1"]], w: 340, h: 350, wires: true,
      task: "Korlátozz egy 5 V-os jelet 3,3 V-ra Zener-diódával!",
      parts: [IN, OUT, ZEN, P.diode, P.resistor, P.ground, V5, V3, NPN].concat(ANY, [D.label("a0", "5 V-nál letörésben vezet"), D.label("a1", "5 V-nál nyitó irányban vezet"), D.label("b0", "az ellenállás korlátozza az áramot"), D.label("b1", "az ellenállás felhúz a tápra")]),
      check: function (b) {
        noFore(b, { v5: "Táp nem kell: a jel maga adja az áramot.", v3: "A 3,3 V-ot a Zener-dióda letörése adja, táp nem kell. (A kétdiódás határolóhoz kellene.)", npn: "Tranzisztor nem kell." });
        var i = one(b, "in", "Hiányzik a bemenő jel."), o = one(b, "out", "Hiányzik a kimenet."), g = one(b, "ground", "Hiányzik a föld."), z = b.choice("zener", { diode: "Ez sima dióda. A Zener-dióda jelén a katódnál megtört a vonal." }, "Hiányzik, ami a feszültséget korlátozza."), r = one(b, "resistor", "Hiányzik, ami az áramot korlátozza.");
        b.choice("a0", { a1: "Nyitó irányban kb. 0,7 V-ra fogná le a jelet. A Zener-dióda záró irányban, letörésben tart 3,3 V-ot." }, "Hiányzik, hogyan dolgozik a Zener-dióda.");
        b.choice("b0", { b1: "Az ellenállás a jel útjában van, nem a tápra megy." }, "Hiányzik, mire való az ellenállás.");
        var w = wired(b, [i, o, g, z, r]); if (!w) return;
        var I = w.N(i), O = w.N(o), G = w.N(g);
        if (I === O) b.issue("wire", "A bemenet és a kimenet közvetlenül össze van kötve, az áramot semmi nem korlátozza.", i, o);
        else if (!w.between(r, I, O)) b.issue("wire", "Az ellenállás a bemenet és a kimenet közé kerül.", r);
        if (!w.between(z, O, G)) b.issue("wire", "A Zener-dióda a kimenet és a föld közé kerül.", z);
        else if (w.N(z, "a") === O) b.issue("pol", "Fordítva van: így nyitó irányban kb. 0,7 V-ra húzná le a jelet. A katód a jelvezetékre, az anód a földre megy.", z);
      },
      solution: { p: S([["i", 50, 80, "in"], ["r", 130, 80, "resistor"], ["z", 200, 140, "zener", 270], ["g", 200, 210, "ground"], ["o", 290, 80, "out"], ["l1", 170, 280, "a0"], ["l2", 170, 315, "b0"]]), w: W([["i.a", "r.a"], ["r.b", "o.a"], ["r.b", "z.b"], ["z.a", "g.a"]]) },
      say: ["A Zener-dióda katódja a jelvezetéken, anódja a földön van.", "5 V-nál letörésben vezet, és kb. 3,3 V-on tartja a kimenetet; LOW-nál nem vezet.", "Az ellenálláson esik a maradék: 1,7 V / 10 kΩ = 0,17 mA.", "Csak lefelé illeszt, egy irányban."]
    };

    // ---- 7. two-way MOSFET shifter
    var both = {
      id: "ketiranyu", title: "Kétirányú MOSFET-es illesztő",
      names: {"nfet": "FET, a nyíl a csatorna felé mutat", "pfet": "FET, kis körrel a gate-en"},
      notes: [["Mi van, ha senki sem húz le?", "a0 a1"], ["Milyen kimenetekhez való?", "b0 b1"]], w: 340, h: 390, wires: true,
      task: "Rajzold fel a kétirányú MOSFET-es szintillesztőt a 3,3 V-os és az 5 V-os oldal között! A FET testdiódáját is rajzold be!",
      parts: [NF, PF, NPN, P.resistor, P.diode, V3, V5, P.ground, port("s3", "3,3 V-os oldal", 120, 1), port("s5", "5 V-os oldal", 120, -1), P.capacitor, ZEN,
        D.label("a0", "senki sem húz le: a FET nem vezet"), D.label("a1", "senki sem húz le: a FET vezet"), D.label("b0", "open-drain buszhoz (I²C)"), D.label("b1", "totem-pole kimenetekhez")],
      check: function (b) {
        b.foreign({ npn: "Ehhez MOSFET kell: a testdiódája is részt vesz a működésben.", ground: "Itt nincs földre menő elem: a vonalat a két oldal eszközei húzzák le.", capacitor: "Kondenzátor nem kell.", zener: "A Zener-dióda csak egy irányba illeszt." });
        var f = b.choice("nfet", { pfet: "N-csatornás FET kell: akkor vezet, ha a source lehúzásakor a gate magasabban van." }, "Hiányzik a két oldalt összekötő kapcsoló."), R = b.need("resistor", 2, "Mindkét oldalt fel kell húzni a saját tápjára."), d = one(b, "diode", "Hiányzik a testdióda."), v3 = one(b, "v3", "Hiányzik az egyik táp."), v5 = one(b, "v5", "Hiányzik az egyik táp."), a = one(b, "s3", "Hiányzik az egyik oldal."), c = one(b, "s5", "Hiányzik az egyik oldal.");
        b.choice("a0", { a1: "Ekkor a gate és a source is 3,3 V-on van: VGS = 0, a FET nem vezet." }, "Hiányzik, mi van, ha senki sem húz le.");
        b.choice("b0", { b1: "A totem-pole kimenet HIGH-ra is hajt; ez a kapcsolás a felhúzókra épít." }, "Hiányzik, milyen kimenethez való.");
        var w = wired(b, [f, d, v3, v5, a, c].concat(R.length < 2 ? [null] : R)); if (!w) return;
        var A = w.N(a), C = w.N(c), X = w.N(v3), Y = w.N(v5), G = w.N(f, "G"), So = w.N(f, "S"), Dr = w.N(f, "D");
        if (X === Y) { b.issue("wire", "A két táp össze van kötve.", v3, v5); return; }
        if (A === C) { b.issue("wire", "A két oldal közvetlenül össze van kötve: az 5 V átjut a 3,3 V-os oldalra.", a, c); return; }
        if (So === C && Dr === A) b.issue("wire", "A FET fordítva van: a source (S) a 3,3 V-os, a drain (D) az 5 V-os oldalon van.", f);
        else { if (So !== A) b.issue("wire", "A source (S) a 3,3 V-os oldalra megy.", f, a); if (Dr !== C) b.issue("wire", "A drain (D) az 5 V-os oldalra megy.", f, c); }
        if (G === Y) b.issue("wire", "5 V-os gate-tel a FET akkor is vezethetne, ha senki sem húz le: VGS = 1,7 V lenne.", f, v5); else if (G !== X) b.issue("wire", "A gate (G) a 3,3 V-os tápra megy.", f, v3);
        if (R.some(function (r) { return w.between(r, X, C); }) || R.some(function (r) { return w.between(r, Y, A); })) b.issue("wire", "Mindkét oldal a saját tápjára húz: a 3,3 V-os a 3,3 V-ra, az 5 V-os az 5 V-ra.", R[0], R[1]);
        else { if (!R.some(function (r) { return w.between(r, X, A); })) b.issue("wire", "A 3,3 V-os oldalhoz felhúzó kell a saját tápjára.", a, v3); if (!R.some(function (r) { return w.between(r, Y, C); })) b.issue("wire", "Az 5 V-os oldalhoz felhúzó kell a saját tápjára.", c, v5); }
        if (!w.between(d, So, Dr)) b.issue("wire", "A testdióda a source és a drain között van.", d, f); else if (w.N(d, "a") !== So) b.issue("pol", "A testdióda anódja a source-on, katódja a drainen van. Fordítva az 5 V-os oldal áramot hajtana a 3,3 V-os oldalra.", d);
      },
      solution: { p: S([["v3", 80, 30, "v3"], ["v5", 270, 30, "v5"], ["r1", 80, 110, "resistor", 90], ["r2", 270, 110, "resistor", 90], ["f", 170, 150, "nfet", 90], ["d", 170, 220, "diode"], ["a", 70, 270, "s3"], ["c", 270, 270, "s5"], ["l1", 170, 330, "a0"], ["l2", 170, 365, "b0"]]), w: W([["v3.a", "r1.a"], ["v5.a", "r2.a"], ["v3.a", "f.G"], ["r1.b", "f.S"], ["r2.b", "f.D"], ["d.a", "f.S"], ["d.b", "f.D"], ["a.a", "d.a"], ["c.a", "d.b"]]) },
      say: ["Gate a 3,3 V-os tápon, source a 3,3 V-os, drain az 5 V-os oldalon; mindkét oldal a saját tápjára húz.", "Senki sem húz le: VGS = 0, a FET nem vezet, mindkét oldal a saját HIGH szintjén van.", "A 3,3 V-os oldal húz le: VGS megnő, a FET vezet, a másik oldal is LOW.", "Az 5 V-os oldal húz le: előbb a testdióda vezet, ettől VGS megnő, majd a csatorna is vezet."]
    };
    return [totem, levels, schmitt, divider, shifter, zener, both];
  }



  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["09"] = {
    id: "09",
    drawings: drawings,
    sections: [
      // ============================== ALAP
      {
        id: "ket-kapcsolo", level: "alap", title: "Mi van egy kimenet mögött? Két kapcsoló", src: "D1; G4 P29",
        html: STORY(`<p>Előkerül a fiókból egy régi, <strong>5 V-os vezérlőpanel</strong>, amely ma is hibátlanul működik. Vettél hozzá egy új, <strong>3,3 V-os szenzort</strong>. Össze akarod kötni őket egy vezetékkel. Mi baj lehet?</p><p>Három dolog, és ez a három rész maga a tétel: <strong>ki kapcsolja a vezetéket</strong>, <strong>értik-\u2060e egymást</strong>, és ha nem, <strong>ki fordít</strong> köztük.</p>`) +
          `<h3>Egy láb, két szint</h3><p>A digitális eszközök 0-kat és 1-eket küldenek egymásnak. A vezetéken a 0 alacsony feszültség, a neve <strong>LOW</strong>. Az 1 magas feszültség, a neve <strong>HIGH</strong>. A lábat, amelyik beszél, <strong>kimenetnek</strong> hívjuk, amelyik hallgat, <strong>bemenetnek</strong>.</p>` +
          `<h3>Két kapcsoló, semmi más</h3><p>Hogyan ad ki egy láb magas vagy alacsony feszültséget? Meglepően egyszerűen, két kapcsolóval:</p><ul><li>a <strong>felső</strong> a vonalat a tápra köti (például 5 V-ra): HIGH;</li><li>az <strong>alsó</strong> a földre köti (0 V-ra): LOW.</li></ul>` +
          `<p>Képzelj el egy <strong>víztartályt</strong>. A vízszint a feszültség. A felső csap tölt, az alsó leereszt. Nyitogasd a csapokat, és közben figyeld a kapcsolókat is:</p><div data-widget></div>` +
          `<h3>A két furcsa eset</h3><p>Amíg pontosan az egyik csap van nyitva, minden világos. Ami érdekes, az a másik kettő:</p><ul><li><strong>Mindkettő nyitva:</strong> a víz csak átfolyik, és kárba vész. Az áramkörben ez a <strong>rövidzár</strong>: a táp és a föld szinte ellenállás nélkül összeér, nagyon nagy áram folyik, és valami tönkremehet.</li><li><strong>Mindkettő zárva:</strong> a vízszintet egyik csap sem szabja meg. A kimenet <strong>elengedte</strong> a vonalat. Ez hasznos, ha más is szeretné használni.</li></ul>` +
          `<p>Van egy olcsó trükk is: a felső csap helyett tehetünk egy vékony, mindig nyitott <strong>töltőcsövet</strong>. Ez lassan tölt, de az alsó csap sokkal bővebb nála, ezért nyitva mindig leüríti a tartályt. Az áramkörben ez a <strong>felhúzó ellenállás</strong>.</p>` +
          THINK("Két kimenetet ugyanarra a vezetékre kötsz. Az egyik HIGH-t ad, a másik LOW-t. Mi történik?", `<p>Az egyik felső és a másik alsó kapcsolója egyszerre van bekapcsolva. Ez pont a „mindkét csap nyitva” eset: <strong>rövidzár</strong>. Ezért fontos, milyen <strong>típusú</strong> a kimenet. Erről szól a következő fejezet.</p>`) +
          SAY("A digitális kimenet lényegében kapcsoló: a vonalat vagy a tápra köti, ez a HIGH, vagy a földre, ez a LOW. A kimenettípusok abban különböznek, hogy melyik kapcsoló van meg bennük, és ki lehet-e kapcsolni mindkettőt."),
        widget: tankWidget,
        keyPoints: ["A kimenet kapcsoló: a vonalat a tápra (HIGH) vagy a földre (LOW) köti.", "Ha mindkét kapcsoló vezet: rövidzár.", "Ha egyik sem vezet: a kimenet elengedte a vonalat.", "Felső kapcsoló helyett állhat felhúzó ellenállás is."]
      },
      {
        id: "kimeneti-fokozatok", level: "alap", title: "Négy kimenettípus, négy viselkedés", src: "D1; G4 P29–P32",
        html: STORY(`<p>A katalógusban négyféle kimenettel találkozol: totem-pole, tri-state, open-collector, open-drain. Ijesztő nevek, pedig csak annyi a kérdés: <strong>melyik kapcsoló van meg</strong>, és <strong>el tudja-e engedni</strong> a vonalat?</p>`) +
          `<h3>A négy kimenettípus</h3>` + fig(drawFour(false), "Mindegyik ábrán felül a táp, alul a föld, jobbra megy ki a vonal.") +
          `<ul><li><strong>Totem-pole:</strong> aki mindig határozott. Két kapcsoló van egymás fölött, és mindig az egyik vezet. A HIGH-t és a LOW-t is maga <strong>hajtja</strong> (adja).</li><li><strong>Tri-state</strong> (háromállapotú): ugyanilyen határozott, de el is tud hallgatni. Mindkét kapcsolója kikapcsolható. Ez a harmadik, <strong>nagyimpedanciás</strong> állapot.</li><li><strong>Open-collector</strong> (nyitott kollektoros): aki csak lehúzni tud. Nincs felső kapcsolója, ezért a HIGH szintet egy <strong>felhúzó ellenállás</strong> adja.</li><li><strong>Open-drain</strong> (nyitott drain): pontosan ugyanez, csak a kapcsoló másfajta tranzisztor.</li></ul>` +
          `<p>A <strong>tranzisztor</strong> elektronikus kapcsoló: egy jel kapcsolja be és ki. Két fajtája a bipoláris tranzisztor (open-collector) és a FET (open-drain). Nevüket a nyitva hagyott lábukról kapták: a bipolárisé a kollektor, a FET-é a drain.</p>` +
          TRY("Próbáld ki mind a négyet. Mindegyiknél nézd meg a 0-t és az 1-et is:") +
          THINK("Melyik típusnál igaz, hogy a kimenet az 1-et nem is adja ki, csak hagyja, hogy a vonal felmenjen?", `<p>Az <strong>open-collectornál</strong> és az <strong>open-drainnél</strong>. Ők csak lehúznak vagy elengednek. A HIGH-t a felhúzó ellenállás adja.</p>`) +
          SAY("A totem-pole mindkét szintet hajtja. A tri-state ezen felül nagyimpedanciás állapotba is kapcsolható, vagyis elengedi a vonalat. Az open-collector és az open-drain csak lehúzni tud, a HIGH szintet felhúzó ellenállás adja."),
        widget: outWidget(false),
        keyPoints: ["A négy típust az különbözteti meg, melyik kapcsoló van meg, és elengedhető-e a vonal.", "Totem-pole: mindkét szintet hajtja. Tri-state: ezen felül el is tudja engedni a vonalat.", "Open-collector, open-drain: csak lehúz; a HIGH-t a felhúzó ellenállás adja."]
      },
      {
        id: "szintek-alap", level: "alap", title: "Mennyi az annyi? HIGH és LOW mint sáv", src: "D2, D3; G4 P33",
        html: STORY(`<p>A régi panel kimenetén a műszer HIGH-nál nem 5 V-ot mutat, hanem csak 3,4-et. Elromlott? Nem. A HIGH sosem egyetlen szám, hanem egy <strong>sáv</strong>.</p>`) +
          `<h3>Kiabálás és suttogás</h3><p>Két ember így jelez egymásnak: a kiabálás az 1, a suttogás a 0. Nem számít, <em>pontosan</em> milyen hangos a kiabálás, csak érteni lehessen. De mi van, ha valaki közepes hangerőn beszél? Senki sem tudja, melyiknek szánta.</p><p>Állítsd be a hangerőt, vagyis a feszültséget, és nézd, mit ért belőle a bemenet:</p><div data-widget></div>` +
          `<h3>Ígéret és elvárás</h3><p>Hogy ne legyen félreértés, a beszélő és a hallgató is vállal valamit:</p><ul><li>a <strong>kimenet ígér</strong>: „a HIGH jelem legalább ennyi, a LOW jelem legfeljebb ennyi lesz”;</li><li>a <strong>bemenet elvár</strong>: „ettől fölfelé biztosan HIGH-nak, ettől lefelé biztosan LOW-nak olvasom”.</li></ul>` +
          fig(drawBands(OUTS[0], INS[0]), "Példa 5 V-os tápnál. A kimenet HIGH sávja a bemenet HIGH sávján belül van, a LOW sávja a bemenet LOW sávján belül. Ezért értik egymást.") +
          `<p>Az ábrán négy feszültség látszik. A nevük elsőre rejtjelnek tűnik, pedig betűnként olvasható: <strong>V</strong> = feszültség, <strong>O</strong> = kimenet (output), <strong>I</strong> = bemenet (input), <strong>H</strong> = HIGH, <strong>L</strong> = LOW. Tehát <strong>VOH, VOL</strong> a kimenet ígérete, <strong>VIH, VIL</strong> a bemenet elvárása.</p><p>A két sáv közötti rész a <strong>tiltott feszültségtartomány</strong>, a „közepes hangerő”. Ott nem tudni, mit olvas a bemenet.</p>` +
          `<h3>Nem mindenki ugyanazt a sávot használja</h3><p>Két elterjedt szintrendszer van, a <strong>TTL</strong> és a <strong>CMOS</strong>. Olyanok, mint két nyelvjárás: máshol húzzák meg a határt. Ráadásul a tápfeszültség is lehet 5 V vagy 3,3 V. Két eszköz szintjei akkor <strong>kompatibilisek</strong> (illenek össze), ha</p><ul><li>a kimenet HIGH-ja elég magas a bemenetnek,</li><li>a kimenet LOW-ja elég alacsony,</li><li>és a feszültség nem teszi tönkre a bemenetet.</li></ul>` +
          `<p>A mi két eszközünknél mindkét irány gyanús. A 3,3 V-os szenzor HIGH jele <strong>kevés lehet</strong> egy 5 V-os bemenetnek. Az 5 V-os panel jele pedig <strong>tönkreteheti</strong> a 3,3 V-os bemenetet.</p>` +
          THINK("A bemeneten 0,6 V-ot mérsz egy 5 V-os TTL eszköznél. Ez hibás jel?", `<p><strong>Nem</strong>, ez szabályos LOW. Gyakori tévedés, hogy a LOW pontosan 0 V. Valójában egy sáv: 5 V-os TTL bemenetnél minden 0 és 0,8 V közötti feszültség LOW.</p>`) +
          SAY("A HIGH és a LOW egy-egy feszültségsáv. A VOH és a VOL azt mondja meg, mit garantál a kimenet, a VIH és a VIL azt, mit vár el a bemenet. A kettő között van a tiltott feszültségtartomány, ahol a szint bizonytalan."),
        widget: talkWidget,
        keyPoints: ["A HIGH és a LOW egy-egy feszültségsáv.", "VOH, VOL: a kimenet ígérete. VIH, VIL: a bemenet elvárása.", "Köztük van a tiltott feszültségtartomány.", "Összeköthető, ha a HIGH elég magas, a LOW elég alacsony, és a feszültség nem túl nagy."]
      },
      {
        id: "zajos-jel-alap", level: "alap", title: "Egy váltás, tíz jelzés: a zajos jel", src: "D3; G4 P36, P37",
        html: STORY(`<p>A szenzor jele lassan emelkedik 0-ról 1-re. Egyetlen váltást vársz, de a panel tízet számol. Honnan jött a többi kilenc?</p>`) +
          `<h3>A gond: a jel remeg a határon</h3><p>A jel nem ugrik egyik szintről a másikra. A váltáshoz idő kell, ez a <strong>jelváltozási idő</strong>. Közben a feszültség átmászik a tiltott tartományon.</p><p>A vezetéken mindig van egy kis <strong>zaj</strong>, vagyis apró feszültségingadozás. Ha a jel lassú, sokáig időzik annál a feszültségnél (<strong>küszöbnél</strong>), ahol a bemenet vált. A remegés miatt hol fölötte van, hol alatta. Minden átlépés egy újabb hamis váltás.</p>` +
          `<h3>A megoldás ott van a fűtésben</h3><p>Gondolj a <strong>termosztátra</strong>. Ha egyetlen határa volna, 21 °C, akkor 21 fok körül folyton ki-be kapcsolna. Ezért kettő van: 20 °C alatt bekapcsol, 22 °C fölött ki. A kettő között nem csinál semmit, marad, ami volt.</p>` +
          `<p>A <strong>Schmitt-trigger</strong> ugyanez feszültséggel: olyan bemenet, amelynek nem egy, hanem <strong>két küszöbe</strong> van. 1-re csak a felső fölött vált, 0-ra csak az alsó alatt. A kis remegés a kettő között elvész.</p>` +
          LOOP("schmitt", "Ugyanaz a jel két bemeneten. A sima bemenetnek egy küszöbe van (szaggatott vonal), a Schmitt-triggernek kettő (VT+ és VT−). A számok példák.") +
          THINK("Hol volna a határa annak, amit a Schmitt-trigger kivéd? Mekkora zajnál hibázna mégis?", `<p>Ha a remegés akkora, hogy a <strong>két küszöb távolságát</strong> is átéri. Ezért a két küszöböt a várható zajnál távolabb kell tenni egymástól.</p>`) +
          SAY("Lassú jelnél a zaj miatt a feszültség többször átlépheti a küszöböt, így egy váltásból több lesz. A Schmitt-trigger ezt két küszöbbel védi ki: a felső fölött vált 1-re, az alsó alatt 0-ra, közötte tartja az értékét."),
        keyPoints: ["A jelváltáshoz idő kell, közben a jel átmegy a tiltott tartományon.", "Lassú jelnél a zaj miatt egy váltásból sok lehet.", "A Schmitt-trigger két küszöbbel ad tiszta váltást."]
      },
      {
        id: "szintillesztes-alap", level: "alap", title: "Tolmács kell: mi az a szintillesztés?", src: "D4, D5",
        html: STORY(`<p>A mérleg: az 5 V-os panel jele tönkretenné a 3,3 V-os szenzort. Közvetlenül nem köthetők össze. Kell közéjük valaki, aki mindkettőjük nyelvét beszéli.</p>`) +
          `<h3>A tolmács</h3><p>A <strong>szintillesztő</strong> olyan kapcsolás, amely a jel <strong>feszültségét</strong> alakítja át. Az üzenetet nem változtatja meg, vagy legfeljebb megfordítja (0-ból 1, 1-ből 0). Mint a tolmács: ugyanazt mondja, csak a másik nyelvén.</p><p>És ahogy tolmácsból is kétféle van, itt is ez az első kérdés: <strong>csak egy irányba</strong> kell fordítani, vagy <strong>oda-vissza</strong>?</p>` +
          fig(drawShift(), "Az irány dönti el, melyik kapcsolás jó. A feszültségek példák.") +
          `<h3>Egyirányú jelszintillesztés</h3><p>A jel mindig ugyanattól az eszköztől jön. Három egyszerű kapcsolás van rá:</p><ul><li><strong>feszültségosztó:</strong> két ellenállás, amely a feszültségnek csak egy részét engedi tovább;</li><li><strong>tranzisztoros:</strong> a bejövő jel egy tranzisztort kapcsol, az pedig a másik feszültségű vonalat húzza le;</li><li><strong>Zener-diódás:</strong> a <strong>Zener-dióda</strong> olyan, mint a túlfolyó a kádon: egy adott feszültségnél (itt 3,3 V-nál) vezetni kezd, és nem engedi följebb a vonalat.</li></ul>` +
          `<h3>Kétirányú jelszintillesztés</h3><p>Van vonal, amelyen mindkét eszköz beszélhet, például az I²C busz adatvonala. Ide <strong>kétirányú MOSFET-alapú</strong> kapcsolás való. A <strong>MOSFET</strong> egy tranzisztorfajta, itt egy <strong>magától nyíló ajtó</strong> a két oldal között:</p><ul><li>Ha bármelyik oldal lehúzza a vonalat, az ajtó kinyílik, és a másik oldal is LOW lesz.</li><li>Ha senki sem húzza le, az ajtó zárva van. Mindkét oldalt a saját felhúzója viszi HIGH-ra: az egyiket 3,3 V-ra, a másikat 5 V-ra.</li></ul>` +
          THINK("Az I²C adatvonalára miért nem elég egy feszültségosztó?", `<p>Mert az osztó csak <strong>egy irányba</strong>, lefelé fordít. Az I²C adatvonalán viszont mindkét eszköz beszél.</p>`) +
          SAY("A szintillesztő a jel feszültségét alakítja át két eltérő szintű eszköz között. Egyirányú vonalra feszültségosztó, tranzisztoros vagy Zener-diódás kapcsolás való, kétirányúra MOSFET-es, mindkét oldalon felhúzó ellenállással."),
        keyPoints: ["A szintillesztő a jel feszültségét alakítja át két eszköz között.", "Egyirányú: feszültségosztó, tranzisztoros, Zener-diódás kapcsolás.", "Kétirányú: MOSFET-es kapcsolás, mindkét oldalon felhúzóval."]
      },

      // ============================== HALADO
      {
        id: "totem-pole", level: "halado", title: "Totem-pole: aki mindig határozott", src: "D1; G4 P29",
        html: STORY(`<p>A régi panel lábainak többsége <strong>totem-pole</strong> kimenet. Gyors és erős. Egyetlen dolgot nem tűr: ha valaki ellentmond neki. Nézzük meg belülről, mert a kapcsolási vázlatot a vizsgán is kérik.</p>`) +
          `<h3>A kapcsoló: tranzisztor</h3><p>A kapcsolókat valójában tranzisztorok adják. Mindegyiknek van egy <strong>vezérlő</strong> lába (a „nyomógomb”) és két lába, amelyek között vezet vagy nem vezet:</p>` +
          table(["Fajta", "Vezérlő láb", "A másik kettő", "Mikor vezet?"], [["<strong>NPN</strong> bipolá~ris", "bázis", "kollek~tor, emitter", "ha a bázisba kis áram folyik"], ["<strong>N-csa~tornás</strong> FET", "gate", "drain, source (a földön)", "ha a gate HIGH"], ["<strong>P-csa~tornás</strong> FET", "gate", "drain, source (a tápon)", "ha a gate LOW"]]) +
          `<p>Ha csak egyet jegyzel meg: <strong>az N a HIGH-ra nyit, a P a LOW-ra.</strong></p><p>Így működik belülről egy N-csatornás FET:</p>` + LOOP("fet", "Keresztmetszet, egyszerűsítve. A gate-et vékony szigetelő választja el a kristálytól, ezért áram nem folyik bele: elég a feszültsége.") +
          `<p>A bipoláris NPN másképp nyit: <strong>áram</strong> kell a bázisába, nem csak feszültség.</p>` + LOOP("npn", "A méretek nem arányosak. A valóságban a kollektoráram a bázisáram sokszorosa is lehet.") +
          `<h3>A kapcsolás</h3><p>Két tranzisztor áll egymás fölött, mint a totemoszlop figurái. A kimenet a közös pontjuk. Itt a mai, CMOS változat látható: felül P-, alul N-csatornás FET, <strong>közös vezérléssel</strong>. Mivel a P és az N ellentétesen viselkedik, mindig pontosan az egyik vezet. Ezt általában <strong>push-pull</strong> kimenetnek hívják.</p>` +
          fig(pair("TP", "H", "L", ["HIGH állapot", "a felső FET vezet", "az alsó nem"], ["LOW állapot", "az alsó FET vezet", "a felső nem"], "Totem-pole kimenet két állapotban. Gate LOW: a felső P-csatornás FET vezet, a kimenet HIGH. Gate HIGH: az alsó N-csatornás FET vezet, a kimenet LOW"), "Színes: a vezető tranzisztor, halvány: amelyik nem vezet. A kör a P-csatornás FET gate-jén: LOW szintre vezet.") +
          LOOP("totem", "A pöttyök az áramot jelképezik. Az áramtüskét a láthatóság kedvéért erősen megnyújtottuk, a valóságban nagyon rövid.") +
          `<ul><li><strong>Előny:</strong> mindkét szintet tranzisztor hajtja, ezért a felfutó és a lefutó <strong>él</strong> (szintváltás) is gyors.</li><li><strong>Hátrány:</strong> átváltáskor rövid ideig mindkét tranzisztor vezethet. Egy pillanatra „mindkét csap nyitva van”, és ez rövid áramlökést (<strong>áramtüskét</strong>) okoz a tápon.</li><li><strong>Használat:</strong> olyan vonal, amelyet egyetlen eszköz hajt.</li></ul>` +
          `<p><strong>Két totem-pole kimenetet nem szabad összekötni.</strong> Ha az egyik HIGH-ra, a másik LOW-ra hajt, az áram a két vezető tranzisztoron át a tápról egyenesen a földre folyik: rövidzár.</p>` +
          THINK("Összekötöttél két totem-pole kimenetet, és semmi baj nincs. Akkor mégis szabad?", `<p><strong>Nem.</strong> Csak szerencséd van: éppen mindkettő ugyanazt a szintet adja. Az első pillanatban, amikor eltérnek, jön a rövidzár.</p>`) +
          SAY("A totem-pole kimenetben két tranzisztor van egymás fölött, a kimenet a közös pontjuk. Ha a felső vezet, a kimenet HIGH, ha az alsó, LOW. Mindkét él gyors, de két ilyen kimenetet tilos összekötni, mert rövidzár lehet."),
        keyPoints: ["Felső tranzisztor vezet: HIGH. Alsó vezet: LOW.", "Előny: mindkét él gyors. Hátrány: áramtüske átváltáskor.", "Két ilyen kimenetet nem szabad összekötni.", "CMOS változata: felül P-, alul N-csatornás FET (push-pull)."]
      },
      {
        id: "tri-state", level: "halado", title: "Tri-state: a némítógomb", src: "D1; G4 P30",
        html: STORY(`<p>Videóhívás húsz emberrel. Ha mindenkinek be van kapcsolva a mikrofonja, káosz van. A megoldás mindenki előtt ott van: <strong>némítás</strong>. Egyszerre csak annak szól a mikrofonja, akié a szó.</p>`) +
          `<h3>Egy kimenet, amely el tud hallgatni</h3><p>A <strong>tri-state</strong> felépítése olyan, mint a totem-pole kimeneté, de van rajta némítógomb: egy <strong>engedélyező</strong> bemenet, a jele <strong>OE</strong> (output enable). Ez mindkét tranzisztort ki tudja kapcsolni.</p>` +
          fig(pair("TS", "H", "Z", ["OE = 1, adat = 1", "a felső FET vezet", "a kimenet HIGH"], ["OE = 0", "egyik sem vezet", "nagyimpedanciás"], "Tri-state kimenet. OE = 1 és adat = 1: a felső FET vezet, a kimenet HIGH. OE = 0: egyik FET sem vezet, a kimenet nagyimpedanciás"), "A téglalap az a kis áramkör, amely az adat és az OE alapján vezérli a két FET-et. A „szabad” vonalat a kimenet nem hajtja.") +
          table(["OE", "Adat", "Vezet", "Kimenet"], [["1", "1", "a felső", "HIGH"], ["1", "0", "az alsó", "LOW"], ["0", "bármi", "egyik sem", "nagy~impedan~ciás"]]) +
          `<p>A harmadik sor adja a nevét: ez a harmadik állapot. A <strong>nagyimpedanciás</strong> kimenet nagyon nagy ellenállású, gyakorlatilag leválik a vonalról. Sem HIGH-ra, sem LOW-ra nem hajt.</p>` + LOOP("tristate", "Két eszköz ugyanazon a vezetéken. A pöttyök az áram irányát jelképezik.") +
          `<h3>Mire jó, és mire kell figyelni?</h3><ul><li><strong>Előny:</strong> több eszköz is használhat egy közös vonalat, és az élek gyorsak maradnak.</li><li><strong>Hátrány:</strong> egyszerre <strong>csak egy</strong> lehet engedélyezve, különben rövidzár lehet. Erre a vezérlésnek kell vigyáznia.</li><li>Ha <strong>mindenki</strong> némítva van, a vonal <strong>lebeg</strong>: a szintje bizonytalan. Ezért sokszor felhúzó ellenállás is kell.</li></ul>` +
          `<p><strong>Használat:</strong> közös adatvonalak, például az SPI <strong>MISO</strong> vonala. Ezen a slave-ek válaszolnak, és mindig csak a kiválasztott hajtja. Itt a felhúzó rendszerint elhagyható, mert a master csak kiválasztott slave mellett olvas.</p>` +
          THINK("Mi a különbség a LOW és a nagyimpedanciás állapot között? Hiszen egyik sem ad feszültséget.", `<p>LOW-nál a kimenet <strong>erősen a földre húzza</strong> a vonalat, más nem tud rajta 1-et adni. Nagyimpedanciás állapotban <strong>hozzá sem ér</strong>, a vonalat bárki más szabadon használhatja.</p>`) +
          SAY("A tri-state kimenetnek három állapota van: HIGH, LOW és nagyimpedanciás. Az utóbbiban egyik tranzisztor sem vezet, a kimenet leválik a vonalról. Így több eszköz osztozhat egy vonalon, de egyszerre csak egy lehet engedélyezve."),
        keyPoints: ["Három állapot: HIGH, LOW, nagyimpedanciás.", "OE = 0: egyik tranzisztor sem vezet, a kimenet leválik.", "Közös vonalon egyszerre csak egy lehet engedélyezve.", "Ha egyik sincs engedélyezve, a vonal lebeg."]
      },
      {
        id: "open-collector-drain", level: "halado", title: "Open-collector és open-drain: aki csak lehúzni tud", src: "D1; G4 P31, P32",
        html: STORY(`<p>Tíz eszköz, egyetlen vészjelző vonal, és bármelyiknek szabad riasztania, akár egyszerre is. Totem-pole-lal rövidzár lenne, tri-state-tel valakinek osztania kellene a szót. Van egyszerűbb: vegyük ki a <strong>felső</strong> kapcsolót.</p>`) +
          `<h3>Csak az alsó tranzisztor marad</h3><p>Ha senki sem tud HIGH-ra kapcsolni, nem lehet összeveszni sem. <strong>Open-collectornál</strong> az alsó kapcsoló NPN tranzisztor, a kollektora a kimenet. <strong>Open-drainnél</strong> N-csatornás FET, a drainje a kimenet. A név innen jön: ez a láb „nyitott”, belül semmi sem köti a tápra.</p>` +
          fig(svg(230, "Balra open-collector kimenet LOW állapotban: a bázis HIGH, az NPN tranzisztor vezet. Jobbra open-drain kimenet HIGH állapotban: a gate LOW, a FET nem vezet, a felhúzó ad HIGH szintet", cell(0, 0, "OC", "L", true, "open-collector", ["vezet: lehúzza", "a vonal LOW"]) + cell(170, 0, "OD", "Z", true, "open-drain", ["nem vezet: elengedi", "a felhúzó ad HIGH-t"])), "Balra a lehúzó, jobbra az elengedő állapot. Mindkét kimenet mindkettőre képes. A felhúzó az eszközön kívül van.") +
          LOOP("opendrain", "A pöttyök az áramot jelképezik. A vonal gyorsan esik, de lassan emelkedik, mert felfelé csak az ellenállás viszi.") +
          `<ul><li><strong>Előny:</strong> több kimenet is ugyanarra a vonalra köthető. A HIGH szintet a felhúzó tápja szabja meg, ez más is lehet, mint az eszköz saját tápja, ha a kimenet elviseli. Ezért szintillesztésre is jó.</li><li><strong>Hátrány:</strong> a felfutó él lassú, mert a vonalat csak az ellenállás tölti, mint a vékony cső a tartályt. Kisebb felhúzóval gyorsabb, de LOW szinten nagyobb áram folyik.</li><li><strong>Használat:</strong> közös vonalak, például az I²C busz (open-drain).</li></ul>` +
          `<h3>Huzalozott ÉS</h3><p>Ha több ilyen kimenet van egy vonalon, a vonal csak akkor 1, ha az első <strong>és</strong> a második <strong>és</strong> minden további elengedi. Bármelyik egymaga lehúzhatja 0-ra. A logikát maga a vezeték végzi el, ezért <strong>huzalozott ÉS</strong> a neve.</p>` + LOOP("wiredand", "A=1 azt jelenti, hogy az A elengedi a vonalat. Lent a négy lehetséges eset, kiemelve az éppen látható.") +
          `<h3>Mit szabad összekötni?</h3><p>Itt áll össze a három fejezet. Ezt a táblázatot szinte biztosan megkérdezik:</p>` +
          table(["Típus", "HIGH-t adja", "Közös vonalon"], [["totem-pole", "felső tranzisz~tor", "<strong>soha</strong>"], ["tri-state", "felső tranzisz~tor", "igen, de egyszerre csak egy lehet engedé~lyezve"], ["open-collector, open-drain", "felhúzó ellen~állás", "<strong>mindig</strong> szabad, közös felhúzó~val"]]) +
          TRY("Próbáld ki mindegyiket két kimenettel is. Hozz létre rövidzárat, aztán nézd meg, melyik típusnál nem sikerül:") +
          SAY("Az open-collector és az open-drain csak lehúz vagy elenged, a HIGH szintet a felhúzó ellenállás adja. Ezért több is köthető egy vonalra. Ez a huzalozott ÉS: a vonal csak akkor 1, ha mindenki elengedi. Az ára a lassú felfutó él."),
        widget: outWidget(true),
        keyPoints: ["Csak lehúz vagy elenged; a HIGH-t a felhúzó adja.", "Open-collector: NPN kollektora. Open-drain: FET drainje.", "Huzalozott ÉS: a vonal csak akkor 1, ha mindenki elengedi.", "Előny: összeköthető, szintillesztésre jó. Hátrány: lassú felfutó él."]
      },
      {
        id: "logikai-szintek", level: "halado", title: "Két nyelvjárás: TTL és CMOS szintek", src: "D2; G4 P35; H15, H17",
        html: STORY(`<p>A vizsgán számokat is kérnek: VOH, VOL, VIH, VIL, TTL-re és CMOS-ra. Nyolc szám. Magolni reménytelen, de van bennük <strong>rendszer</strong>, és azt elég megjegyezni.</p>`) +
          `<h3>A két család</h3><ul><li><strong>TTL</strong> (Transistor-Transistor Logic): a régebbi. Bipoláris tranzisztorokból épül, a küszöbei <strong>rögzített</strong> feszültségek.</li><li><strong>CMOS</strong> (Complementary Metal-Oxide-Semiconductor): a mai. P- és N-csatornás MOSFET-ek párjaiból épül, a bemeneti határai a <strong>tápfeszültséggel arányosak</strong>: 30% és 70%.</li></ul>` +
          `<div class='eq' role='math' aria-label='VIL egyenlő 0,3 szorozva VDD; VIH egyenlő 0,7 szorozva VDD'>VIL = 0,3 · VDD<br>VIH = 0,7 · VDD</div><ul class='eq-parts'><li><strong>VIL</strong>: eddig biztosan LOW a bemenetnek</li><li><strong>VIH</strong>: ettől biztosan HIGH a bemenetnek</li><li><strong>VDD</strong>: a tápfeszültség (TTL-nél Vcc)</li></ul><p>5 V-nál ez 1,5 V és 3,5 V.</p>` +
          `<h3>A négy határ</h3><ul><li><strong>VOH:</strong> a kimenet HIGH szintje legalább ennyi.</li><li><strong>VOL:</strong> a kimenet LOW szintje legfeljebb ennyi.</li><li><strong>VIH:</strong> a bemenet ettől fölfelé biztosan HIGH-t olvas.</li><li><strong>VIL:</strong> a bemenet ettől lefelé biztosan LOW-t olvas.</li></ul>` + FIG_LEVELS() +
          table(["5 V-os táp", "TTL", "CMOS"], [["<strong>VOL</strong> legfeljebb", "0,5 V", "0,05 V"], ["<strong>VIL</strong> legfeljebb", "0,8 V", "1,5 V"], ["<strong>VIH</strong> legalább", "2,0 V", "3,5 V"], ["<strong>VOH</strong> legalább", "2,7 V", "4,95 V"]]) +
          `<p><strong>Mankó:</strong> olvasd a táblázatot fentről lefelé, a számok végig nőnek. <strong>Kívül van a kimenet (O), belül a bemenet (I).</strong> Ez nem véletlen: a beszélőnek mindig egy kicsit többet kell nyújtania, mint amennyit a hallgató elvár. A CMOS pedig a két szélre lapul: majdnem 0 és majdnem 5 V.</p>` +
          `<p>A TTL VOL értéke egyes típusoknál 0,4 V. A CMOS kimenet 0,05 és 4,95 V-ja szinte terheletlen kimenetre igaz: ha a kimenetnek áramot kell adnia vagy elvezetnie, VOL nő, VOH csökken.</p>` +
          `<h3>3,3 V-os eszközök</h3><p>Az új szenzorunk 3,3 V-os. Itt kellemes meglepetés vár:</p><ul><li>Bemenet: VIL = 0,8 V, VIH = 2,0 V. Rögzített határok, <strong>ugyanazok, mint a TTL-nél</strong>.</li><li>CMOS kimenet: VOL legfeljebb 0,4 V, VOH legalább 2,4 V, 2 mA terhelésnél. Kis terhelésnél VOH legalább 3,0 V.</li></ul>` +
          `<p>${MISS}a mai mikrovezérlők bipoláris, TTL áramkörök. Valójában CMOS technológiával készülnek; a bemenetük viszont sokszor TTL szintekkel is működik.</p>` +
          THINK("Fejből: mennyi egy 5 V-os CMOS bemenet két határa, ha elfelejtetted a számokat?", `<p>A táp 30%-a és 70%-a: 0,3 · 5 V = <strong>1,5 V</strong> és 0,7 · 5 V = <strong>3,5 V</strong>. Ezért jobb a szabályt tudni, mint a számot.</p>`) +
          SAY("A TTL bipoláris, a küszöbei rögzítettek: a kimeneten 0,5 és 2,7 volt, a bemeneten 0,8 és 2,0 volt. A CMOS MOSFET-párokból áll, a bemeneti határai a táp 30 és 70 százaléka, 5 voltnál 1,5 és 3,5 volt."),
        keyPoints: ["TTL: bipoláris, rögzített küszöbök. CMOS: MOSFET-pár, a táppal arányos küszöbök.", "TTL: VOL 0,5, VOH 2,7, VIL 0,8, VIH 2,0 V.", "5 V-os CMOS: VOL 0,05, VOH 4,95, VIL 1,5, VIH 3,5 V.", "3,3 V-os bemenet: VIL 0,8, VIH 2,0 V."]
      },
      {
        id: "zajtavolsag-kompatibilitas", level: "halado", title: "Összeköthetem őket? A három feltétel", src: "D2; G4 P33; H18",
        html: STORY(`<p>Kezedben a két adatlap: a panelé és a szenzoré. Három kérdést kell feltenned, ebben a sorrendben. Ha mindháromra igen a válasz, mehet a vezeték.</p>`) +
          `<h3>A három kérdés</h3><ol><li><strong>Elég hangosan kiabál?</strong> A kimenet leggyengébb HIGH-ja is HIGH a bemenetnek.</li><li><strong>Elég halkan suttog?</strong> A kimenet legrosszabb LOW-ja is LOW a bemenetnek.</li><li><strong>Nem süketíti meg?</strong> A kimenet feszültsége <strong>nem haladja meg</strong> a bemenet legnagyobb megengedett feszültségét.</li></ol><p>Az első kettő képlettel:</p><div class='eq' role='math' aria-label='VOH legalább VIH; VOL legfeljebb VIL'>VOH ≥ VIH<br>VOL ≤ VIL</div><ul class='eq-parts'><li><strong>VOH</strong>: a kimenet legkisebb HIGH szintje</li><li><strong>VIH</strong>: a bemenet ettől látja HIGH-nak a jelet</li><li><strong>VOL</strong>: a kimenet legnagyobb LOW szintje</li><li><strong>VIL</strong>: a bemenet eddig látja LOW-nak a jelet</li></ul><p>A közös föld is szükséges, mert mindkét eszköz ahhoz méri a feszültséget.</p>` +
          TRY("Válassz kimenetet és bemenetet. A nyilak a kimenet határától a bemenet határáig mutatnak:") +
          `<h3>Az öt tipikus eset</h3>` + table(["Kimenet → bemenet", "LOW", "HIGH", "Ered~mény"], [["5 V TTL → 5 V CMOS", "jó", "2,7 V &lt; 3,5 V", "nem garan~tált"], ["5 V CMOS → 5 V TTL", "jó", "4,95 V &gt; 2,0 V", "jó"], ["3,3 V CMOS → 5 V TTL", "jó", "2,4 V &gt; 2,0 V", "jó"], ["3,3 V CMOS → 5 V CMOS", "jó", "3,3 V &lt; 3,5 V", "illesz~tés kell"], ["5 V → 3,3 V", "jó", "túl nagy feszült~ség", "illesz~tés kell"]]) +
          `<p>Vedd észre: a LOW mindenhol jó. <strong>A baj mindig a HIGH-nál van.</strong></p><ul><li>A „nem garantált” azt jelenti: lehet, hogy működik, de nem számíthatunk rá.</li><li>3,3 V-ról 5 V-os CMOS-ra a teljes tápfeszültség (3,3 V) sem elég, a garantált VOH pedig ennél is kisebb.</li><li>5 V-ról 3,3 V-ra a fő veszély a <strong>túlfeszültség</strong>: a bemenet károsodhat. Kivétel az olyan 3,3 V-os bemenet, amelyet 5 V elviselésére terveztek (<strong>5 V-tűrő</strong>).</li></ul>` +
          THINK("Mindkét eszköz 5 V-os, mégsem értik egymást biztosan. Hogy lehet ez?", `<p>Ha a kimenet <strong>TTL</strong>, a bemenet pedig <strong>CMOS</strong>. A TTL csak 2,7 V-ot garantál, a CMOS viszont 3,5 V-ot vár. Az azonos tápfeszültség tehát még nem elég.</p>`) +
          SAY("Két eszköz akkor köthető össze, ha a VOH legalább akkora, mint a VIH, a VOL legfeljebb akkora, mint a VIL, és a kimenet feszültsége nem nagyobb, mint amennyit a bemenet elvisel. 5 volt TTL-ről 5 volt CMOS-ra például nem garantált, mert 2,7 kisebb, mint 3,5."),
        widget: bandWidget,
        keyPoints: ["VOH ≥ VIH, VOL ≤ VIL, és a feszültség nem lehet túl nagy a bemenetnek.", "5 V TTL → 5 V CMOS: nem garantált (2,7 V < 3,5 V).", "3,3 V CMOS → 5 V TTL: jó; 3,3 V CMOS → 5 V CMOS: illesztés kell.", "5 V → 3,3 V: illesztés kell, kivéve 5 V-tűrő bemenet."]
      },
      {
        id: "schmitt-trigger", level: "halado", title: "Számokkal: tiltott sáv, felfutás, hiszterézis", src: "D3; G4 P36, P37; H16, H19",
        html: STORY(`<p>Az elvet már tudod: remegő jel, két küszöb. Most jönnek a számok és a szakszavak, hogy a vizsgán ne csak a termosztátról tudj mesélni.</p>`) +
          `<h3>Tiltott feszültségtartomány</h3><p>A LOW és a HIGH sáv közötti rész. 5 V-os TTL-nél a <strong>bemeneten 0,8–2,0 V</strong>, a <strong>kimeneten 0,5–2,7 V</strong>. Az ilyen bemenő jel értelmezése bizonytalan: 0-nak és 1-nek is olvasható. CMOS bemenetnél ráadásul a fogyasztás is nő. Áthaladni rajta szabad, minden szintváltás ezt teszi. <strong>Megállni</strong> rajta nem.</p>` +
          `<h3>Jelváltozási idők</h3><p>Ezért fontos, milyen <strong>gyorsan</strong> megy át rajta a jel:</p>` + fig(drawEdge(), "A felfutási és a lefutási idő a VIL és a VIH szint között mérve. Példa TTL bemenettel.") +
          `<p>TTL jelnél az elvárt felfutási és lefutási idő <strong>50 ns-nál kisebb</strong>, a VIL és a VIH szint között mérve. Másik szokásos mérés: a jel 10%-áról a 90%-áig. Ha a vonalat ellenállás tölti, a felfutási idő:</p><div class='eq' role='math' aria-label='t r közelítőleg 2,2 szorozva R szorozva C'><i>t</i><sub>r</sub> ≈ 2,2 · <i>R</i> · <i>C</i></div><ul class='eq-parts'><li><strong>t<sub>r</sub></strong>: a felfutási idő 10%-tól 90%-ig</li><li><strong>R</strong>: a vonalat töltő ellenállás</li><li><strong>C</strong>: a vonal kapacitása, vagyis töltéstároló képessége</li></ul><p>Például 4,7 kΩ és 100 pF esetén kb. 1 µs. Ez jóval lassabb, mint a TTL-nél elvárt 50 ns, pedig csak egy felhúzó ellenállásról van szó.</p>` +
          `<h3>Schmitt-trigger</h3>` + FIG_SCH() +
          `<ul><li>Felső küszöb: <strong>VT+</strong>. A kimenet csak e fölött vált 1-re.</li><li>Alsó küszöb: <strong>VT−</strong>. A kimenet csak ez alatt vált 0-ra.</li></ul><p>A kettő távolságának neve <strong>hiszterézis</strong>. Ez a biztonsági sáv, ekkora remegést nyel el:</p><div class='eq' role='math' aria-label='hiszterézis egyenlő VT plusz mínusz VT mínusz'>hiszterézis = VT+ − VT−</div><ul class='eq-parts'><li><strong>hiszterézis</strong>: a két küszöb távolsága</li><li><strong>VT+</strong>: a felső küszöb</li><li><strong>VT−</strong>: az alsó küszöb</li></ul><p>Ha a zaj teljes ingadozása a hiszterézisnél kisebb, egy él pontosan egy váltást okoz.</p>` +
          TRY("Állítsd a zajt és a hiszterézist, és számold a váltásokat. Mikor kezd el hibázni?") +
          `<p>Használat: nyomógomb, lassú szenzorjel. A mikrovezérlők bemenetein gyakori.</p><p>${MISS}a Schmitt-trigger két küszöbe a VIL és a VIH. Valójában saját küszöbei vannak: a VT− és a VT+.</p>` +
          SAY("A tiltott tartományban a bemenet értéke bizonytalan, ezért a jelnek gyorsan kell áthaladnia rajta, TTL-nél 50 nanoszekundumon belül. Lassú vagy zajos jelhez Schmitt-trigger kell: két küszöbe van, a távolságuk a hiszterézis, és az ennél kisebb zaj nem okoz hamis váltást."),
        widget: schWidget,
        keyPoints: ["TTL tiltott tartomány: bemeneten 0,8–2,0 V, kimeneten 0,5–2,7 V.", "TTL jelnél a felfutási és a lefutási idő legyen 50 ns alatt.", "Schmitt-trigger: 1-re VT+ fölött, 0-ra VT− alatt vált.", "Hiszterézis = VT+ − VT−; ha a zaj teljes ingadozása kisebb nála, élenként egy váltás van."]
      },
      {
        id: "szintillesztes-oszto", level: "halado", title: "Első tolmács: két ellenállás", src: "D4; G4 P38",
        html: STORY(`<p>A panel 5 V-ot ad, a szenzor 3,3 V-ot visel el. Egyelőre csak a panel beszél. A legolcsóbb megoldás két ellenállás, pár forintból.</p>`) +
          `<h3>Az ötlet: osszuk el a feszültséget</h3><p>Kössünk két ellenállást egymás után a jel és a föld közé. Az 5 V <strong>megoszlik</strong> rajtuk, méghozzá arányosan: a nagyobb ellenállásra jut a több. A két ellenállás közös pontján így már csak az alsóra jutó rész látszik. Ez a <strong>feszültségosztó</strong>.</p>` + FIG_DIV() +
          `<p>Számoljunk fejben: összesen 10 + 15 = 25 rész. Az alsóra ebből 15 jut, vagyis az 5 V háromötöde: <strong>3 V</strong>. A képlet pontosan ezt írja le:</p><div class='eq' role='math' aria-label='U ki egyenlő U be szorozva R 2, osztva: R 1 plusz R 2'><i>U</i><sub>ki</sub> = <i>U</i><sub>be</sub> · <span class='fr'><span><i>R</i><sub>2</sub></span><span><i>R</i><sub>1</sub> + <i>R</i><sub>2</sub></span></span></div><ul class='eq-parts'><li><strong>U<sub>ki</sub></strong>: a kimenő feszültség, a két ellenállás közös pontján</li><li><strong>U<sub>be</sub></strong>: a bemenő feszültség</li><li><strong>R<sub>1</sub></strong>: a bemenő jel felőli ellenállás</li><li><strong>R<sub>2</sub></strong>: a föld felőli ellenállás, ezen mérjük a kimenetet</li></ul><p>A 3 V jó egy 3,3 V-os bemenetnek: több, mint a VIH (2,0 V), és kevesebb, mint a megengedett 3,3 V. LOW-nál a bemenő 0 V-ból 0 V lesz.</p>` +
          TRY("Keress jó ellenállásokat. Mi történik, ha a bemenő feszültség nagyobb, mint amire méretezted?") +
          `<h3>Mit tud, és mit nem?</h3><ul><li><strong>Előny:</strong> olcsó, két alkatrész, nem fordítja meg a jelet.</li><li><strong>Csak lefelé</strong> illeszt: a feszültséget csökkenteni tudja, növelni nem. <strong>Kétirányú vonalra nem jó.</strong></li><li><strong>Lassít:</strong> a bemenet kapacitását az ellenállásokon át kell tölteni, ezért gyors jelhez kevésbé való.</li><li>HIGH szintnél <strong>folyamatosan áram folyik</strong> rajta: a példában 5 V / 25 kΩ = 0,2 mA.</li></ul>` +
          THINK("Felcseréled a két ellenállást: felül 15 kΩ, alul 10 kΩ. Mennyi lesz a kimenet, és jó-e?", `<p>5 V · 10 / 25 = <strong>2 V</strong>. Ez éppen a VIH határa, semmi tartalék nincs benne. Nem ezt akartuk: a kimenet mindig az <strong>alsó</strong> ellenálláson van, legyen az a nagyobb.</p>`) +
          SAY("A feszültségosztó két soros ellenállás a jel és a föld között, a kimenet a közös pontjuk. 5 voltból 10 és 15 kiloohmmal 3 volt lesz. Olcsó, de csak lefelé és egy irányba jó, lassít, és HIGH szintnél folyamatosan áram folyik rajta."),
        widget: divWidget,
        keyPoints: ["Uki = Ube · R2 / (R1 + R2); R2 van a föld felől.", "Példa: 5 V, 10 kΩ, 15 kΩ → 3 V.", "Csak lefelé és csak egy irányba.", "Lassít, és HIGH-nál folyamatosan áram folyik rajta."]
      },

      // ============================== INTENZIV
      {
        id: "szintillesztes-tranzisztor", level: "intenziv", title: "Második tolmács: egy tranzisztor", src: "D4; G4 P39; H20, H21, H48",
        html: STORY(`<p>Most a szenzor beszél, és a panel hallgatja. A szenzor csak 3,3 V-ot tud, a panel (ha CMOS) 3,5 V-ot vár. A feszültségosztó itt nem segít, mert <strong>növelni</strong> nem tud. Ki emeli meg a jelet?</p>`) +
          `<h3>Az ötlet: a gyenge jel csak kapcsol</h3><p>Olyan ez, mint a villanykapcsoló: nem az ujjad világít, te csak megnyomod a gombot. A 3,3 V-os jel egy <strong>tranzisztort kapcsol</strong>, a magas szintet pedig egy <strong>5 V-ra kötött felhúzó</strong> adja. A kapcsolás az open-collector (NPN) vagy az open-drain (MOSFET) kimenettel azonos.</p>` + LOOP("npnshift", "Kék pöttyök: bázisáram, barnák: a felhúzó árama. Lent a bemenet és a kimenet az idő függvényében: mindig ellentétesek.") +
          `<h3>Működés NPN tranzisztorral</h3><ul><li><strong>Bemenet HIGH (3,3 V):</strong> a bázis és az emitter között kb. 0,7 V esik, a többi a bázisellenálláson. A bázisáram (3,3 V − 0,7 V) / 10 kΩ = <strong>0,26 mA</strong>. A tranzisztor vezet, lehúzza a vonalat, a kimenet kb. 0,1–0,2 V: <strong>LOW</strong>.</li><li><strong>Bemenet LOW:</strong> nincs bázisáram, a tranzisztor nem vezet. A felhúzó 5 V-ra emeli a kimenetet: <strong>HIGH</strong>.</li></ul><p>Észrevetted? <strong>Fordítva jön ki.</strong> A kapcsolás <strong>invertál</strong> (megfordítja a jelet). Ha ez baj, egy elé tett inverter (jelfordító) visszaállítja.</p>` +
          TRY("Kapcsold a bemenetet, és kövesd az áram útját:") +
          `<h3>NPN vagy MOSFET?</h3><ul><li>Az NPN-hez <strong>bázisellenállás</strong> kell, mert enélkül a bázisáramot semmi sem korlátozná.</li><li>Az N-csatornás MOSFET gate-je állandósult állapotban szinte nem vesz fel áramot, ide nem kell ilyen ellenállás. Olyan FET kell, amelyik 3,3 V-os gate-feszültségnél már jól vezet.</li></ul>` +
          `<h3>Tulajdonságok</h3><ul><li>Egyirányú, de <strong>felfelé és lefelé is</strong> illeszt: a kimenet HIGH szintjét a felhúzó tápja szabja meg.</li><li>Több ilyen kimenet köthető egy vonalra (huzalozott ÉS).</li><li>A felfutó él lassabb, mert csak a felhúzó tölti a vonalat.</li></ul>` +
          THINK("A szenzor 1-et küld, a panel 0-t olvas. Hibás a kapcsolás?", `<p><strong>Nem</strong>, ez a dolga: invertál. Vagy eléteszel egy invertert, vagy a programban veszed figyelembe, hogy a 0 jelenti az 1-et.</p>`) +
          SAY("A bejövő jel egy tranzisztort kapcsol, a kimenet HIGH szintjét az 5 voltra kötött felhúzó adja. HIGH bemenetnél a tranzisztor vezet, a kimenet LOW, tehát a kapcsolás invertál. Felfelé és lefelé is illeszt, de csak egy irányba."),
        widget: trWidget,
        keyPoints: ["Bemenet HIGH: vezet, a kimenet LOW. Bemenet LOW: nem vezet, a felhúzó HIGH-ra emel.", "Invertál; elé tett inverter visszaállítja.", "NPN: bázisellenállás kell, példa 0,26 mA. MOSFET-nél nem kell.", "A HIGH szintet a felhúzó tápja szabja meg."]
      },
      {
        id: "szintillesztes-zener", level: "intenziv", title: "Harmadik tolmács: a túlfolyó", src: "D4; G4 P40; H22, H49",
        html: STORY(`<p>A feszültségosztó arányosan oszt: ha a bemenet 5 helyett 6 V, a kimenet is megnő. A fürdőkádon viszont van egy <strong>túlfolyó</strong>: akárhogy ömlik a víz, egy szintnél feljebb nem megy. Létezik ilyen feszültséghez is. Ez a <strong>Zener-dióda</strong>.</p>`) +
          `<h3>A dióda és a Zener</h3><p>A <strong>dióda</strong> egyirányú szelep: az anódtól a katód felé vezet, visszafelé nem. Vezetéskor kb. 0,7 V esik rajta, ez a <strong>nyitófeszültsége</strong>.</p><p>A <strong>Zener-dióda</strong> visszafelé is kinyílik, ha a rá jutó feszültség elér egy meghatározott értéket. Ez a <strong>letörés</strong>. A neve ijesztő, de nem árt neki, amíg az áramot ellenállás korlátozza. Éppen ezt használjuk ki, ezért kötjük <strong>záróirányban</strong>: a katódja a jelvezetéken, az anódja a földön.</p>` + LOOP("zener", "Szaggatott: a bemenet, folytonos: a kimenet. A dióda katódja a jelvezetéken, anódja a földön van.") +
          `<ul><li><strong>Bemenet HIGH (5 V):</strong> a dióda letörésben vezet, és kb. 3,3 V-on tartja a kimenetet. Ez a túlfolyó.</li><li><strong>Bemenet LOW:</strong> a dióda nem vezet, a kimenet közel 0 V.</li><li>Munkamegosztás: az <strong>ellenállás</strong> az áramot korlátozza, a <strong>dióda</strong> a feszültséget.</li></ul>` +
          TRY("Emeld a bemenő feszültséget, és figyeld, hol áll meg a kimenet:") +
          THINK("Mekkora áram folyik 5 V-os bemenetnél a 10 kΩ-os ellenálláson? Vigyázz, sokan elrontják!", `<p>Nem 5 V / 10 kΩ = 0,5 mA. A diódán 3,3 V van, az ellenállásra csak a <strong>különbség</strong>, 1,7 V jut: (5 V − 3,3 V) / 10 kΩ = <strong>0,17 mA</strong>.</p>`) +
          `<p>Csak lefelé és egy irányba illeszt, nem invertál. Kis áramnál a tényleges feszültség a névleges 3,3 V-nál kisebb lehet.</p>` +
          `<h3>Kétdiódás határoló</h3><p>Ugyanez a gondolat két közönséges diódával: egy őr fent, egy őr lent.</p>` + fig(drawClamp(), "Mindkét dióda katódja van felül: csak felfelé, a táp irányába vezethet. A 3,3 V és a 470 Ω példa.") +
          `<p>Ha a bemenő jel jóval 3,3 V fölé megy, a felső dióda vezet. Ha 0 V alá, az alsó. A kimenet így a föld és a 3,3 V <strong>közelében</strong> marad: legfeljebb a dióda nyitófeszültségével lépi túl őket. A soros ellenállás itt is az áramot korlátozza. A mikrovezérlők bemenetén hasonló védelem van.</p>` +
          SAY("Soros ellenállás után egy záróirányú, 3,3 voltos Zener-dióda van a földre kötve. 5 voltos bemenetnél letörésben vezet, és kb. 3,3 volton tartja a kimenetet. Az ellenállás az áramot korlátozza, a dióda a feszültséget. Csak lefelé jó, és nem invertál."),
        widget: zenWidget,
        keyPoints: ["Soros ellenállás + záróirányú 3,3 V-os Zener-dióda a földre.", "HIGH: a dióda letörésben vezet, a kimenet kb. 3,3 V. LOW: nem vezet, kb. 0 V.", "Áram: (5 − 3,3) V / 10 kΩ = 0,17 mA.", "Kétdiódás határoló: felső dióda a 3,3 V-os tápra, alsó a földről."]
      },
      {
        id: "ketiranyu-mosfet", level: "intenziv", title: "Oda-vissza tolmács: a MOSFET-es kapcsolás", src: "D5; G4 P41; H23, H24",
        html: STORY(`<p>A panel és a szenzor I²C-n beszélget: hol az egyik szól, hol a másik, ugyanazon a vezetéken. Az eddigi három tolmács mind csak egy irányba tud. Ez az utolsó kapcsolás a legszebb: <strong>egyetlen MOSFET</strong>, és magától rájön, melyik irányba kell fordítani.</p>`) +
          `<h3>A kapcsolás</h3><p>Olyan vonalhoz való, amelyet <strong>mindkét oldalról</strong> csak lehúznak vagy elengednek, tehát open-drain buszhoz.</p>` + LOOP("bidir", "S: source, D: drain. A két alsó kapcsoló a két oldal eszközeit jelképezi. A pöttyök az áramot mutatják, a felhúzók 10 kΩ-osak.") +
          `<ul><li><strong>gate:</strong> az alacsonyabb tápon, itt 3,3 V-on, fixen;</li><li><strong>source:</strong> a 3,3 V-os oldal jelén;</li><li><strong>drain:</strong> az 5 V-os oldal jelén;</li><li>mindkét oldalon felhúzó (10 kΩ) a <strong>saját</strong> tápra;</li><li>az N-csatornás MOSFET belsejében eleve van egy <strong>testdióda</strong>, amely a source-tól a drain felé vezet. Mindjárt nagy szerepe lesz.</li></ul>` +
          `<p>Egyetlen szabály kell a megértéséhez: a FET akkor vezet, ha a gate és a source közötti feszültség (<strong>VGS</strong>) elég nagy. A gate fixen 3,3 V, tehát minden azon múlik, <strong>hol van a source</strong>. A drain és a source közötti vezető út neve <strong>csatorna</strong>.</p>` +
          TRY("Húzd le hol az egyik, hol a másik oldalt, és kövesd, mi mit indít el:") +
          `<h3>A három állapot</h3><ol><li><strong>Senki sem húz le:</strong> a source is 3,3 V-on van, tehát VGS = 0. Az ajtó zárva. Mindkét oldal HIGH, a <strong>saját szintjén</strong>: 3,3 V és 5 V.</li><li><strong>A 3,3 V-os oldal húz le:</strong> a source kb. 0 V-ra esik, VGS kb. 3,3 V lesz. A FET kinyit, és az 5 V-os oldalt is lehúzza.</li><li><strong>Az 5 V-os oldal húz le:</strong> itt a trükk. A source még fent van, az ajtó elvileg zárva. De a <strong>testdióda</strong> kinyit, és a source-ot kb. 0,7 V-ra húzza. Emiatt VGS megnő, a <strong>csatorna</strong> is vezetni kezd, és a 3,3 V-os oldal is közel 0 V lesz.</li></ol><p>A felfutás itt is a felhúzóktól függ. A kapcsolás nem invertál.</p>` +
          THINK("Mi történne, ha a gate-et 5 V-ra kötnéd?", `<p>Nyugalomban a source 3,3 V-on van, így VGS = 5 − 3,3 = <strong>1,7 V</strong> volna. A FET már ekkor vezethetne, és összekötné a két eltérő feszültségű oldalt. Ezért a gate mindig az <strong>alacsonyabb</strong> tápra megy.</p>`) +
          `<p>${MISS}az 5 V-os oldal lehúzásakor a másik oldalon végig megmarad a testdióda nyitófeszültsége. Valójában csak az első pillanatban, mert utána a csatorna is vezet.</p>` +
          SAY("A gate az alacsonyabb tápon, a source a 3,3 voltos, a drain az 5 voltos oldalon van, mindkét oldalon felhúzóval. Ha senki sem húz le, a FET zár. Ha a 3,3 voltos oldal húz le, a VGS megnő, és a FET vezet. Ha az 5 voltos, előbb a testdióda, majd a csatorna nyit."),
        widget: biWidget,
        keyPoints: ["Gate: alacsonyabb táp; source: alacsonyabb oldal; drain: magasabb oldal; két felhúzó a saját tápra.", "Nyugalom: VGS = 0, nem vezet, mindkét oldal a saját HIGH szintjén.", "3,3 V-os oldal lehúz: VGS nagy, a FET vezet.", "5 V-os oldal lehúz: előbb a testdióda, majd a csatorna vezet."]
      },
      {
        id: "osszefoglalo-valasztas", level: "intenziv", title: "Melyiket válasszam? És mennyi a tartalék?", src: "D2, D4; G4 P34, P38–P41; H16, H49",
        html: STORY(`<p>Négy tolmácsot ismersz. A mérnök nem mindet építi meg, hanem feltesz néhány kérdést, és választ. Tedd fel te is őket.</p>`) +
          `<h3>Melyik módszert válasszam?</h3><p>Négy szempont dönt: egy- vagy kétirányú-e a vonal, milyen gyors a jel, milyen típusú a kimenet (totem-pole vagy open-drain), és mennyire terhelhető (ezt a kimeneti impedanciája, vagyis a belső ellenállása szabja meg).</p>` +
          TRY("Válaszolj a kérdésekre, és nézd meg, mi jön ki:") +
          table(["Módszer", "Irány", "Fordít?", "Mikor jó?"], [["feszült~ség~osztó", "csak lefelé", "nem", "lassabb jel, a legolcsóbb"], ["tranzisz~toros", "le vagy fel", "igen", "felfelé is, több kimenet~hez is"], ["Zener-diódás", "csak lefelé", "nem", "a feszült~séget kell korlátoz~ni"], ["MOSFET-es", "két~irányú", "nem", "open-drain busz, pl. I²C"]]) +
          `<p>Az első három egyirányú: a jel mindig ugyanabból az irányból jön.</p>` +
          `<h3>5 V-tűrő bemenet: kell-e egyáltalán illeszteni?</h3><p>Mielőtt építkezni kezdesz, nézd meg az adatlapot. Van olyan 3,3 V-os eszköz, amelynek bizonyos lábaira 5 V-os jel is köthető. Ez az <strong>5 V-tűrő</strong> (five-volt tolerant) bemenet. A szokásos bemenet felső védődiódája a 3,3 V-os tápra megy, ezért 5 V-nál vezetne. Az 5 V-tűrő lábnál ez a dióda külön, 5 V-ot elviselő pontra csatlakozik, így nem vezet. 5 V-ról 3,3 V-ra ilyenkor nem kell illesztő.</p>` +
          `<h3>Zajtávolság: mennyi a tartalék?</h3><p>Ha két eszköz összeköthető, még mindig kérdés, <strong>mennyire biztonságosan</strong>. A <strong>zajtávolság</strong> az a zaj, amelyet a jel a kimenettől a bemenetig még elvisel. Vagyis: mennyivel ígér többet a kimenet, mint amennyit a bemenet elvár?</p><div class='eq' role='math' aria-label='HIGH-nál: VOH mínusz VIH; LOW-nál: VIL mínusz VOL'>HIGH-nál: VOH − VIH<br>LOW-nál: VIL − VOL</div><ul class='eq-parts'><li><strong>VOH</strong>: a kimenet legkisebb HIGH szintje</li><li><strong>VIH</strong>: a bemenet ettől látja HIGH-nak a jelet</li><li><strong>VIL</strong>: a bemenet eddig látja LOW-nak a jelet</li><li><strong>VOL</strong>: a kimenet legnagyobb LOW szintje</li></ul><p>5 V-os TTL-nél:</p><ul><li>HIGH-nál 2,7 V − 2,0 V = <strong>0,7 V</strong>;</li><li>LOW-nál 0,8 V − 0,5 V = <strong>0,3 V</strong>.</li></ul><p>A <strong>kisebb</strong> számít, itt a 0,3 V: a lánc a leggyengébb szemnél szakad.</p><p>${MISS}a zajtávolság maga a tiltott tartomány. Valójában a kimeneti és a bemeneti határ különbsége.</p>` +
          THINK("Számold ki az 5 V-os CMOS zajtávolságát! (VOL 0,05; VIL 1,5; VIH 3,5; VOH 4,95 V)", `<p>HIGH-nál 4,95 − 3,5 = 1,45 V, LOW-nál 1,5 − 0,05 = 1,45 V. Tehát <strong>1,45 V</strong>, majdnem ötször annyi, mint a TTL 0,3 V-ja. Ez a CMOS egyik nagy előnye.</p>`) +
          SAY("Kétirányú, open-drain vonalra MOSFET-es kapcsolás kell. Egy irányba, lefelé feszültségosztó vagy Zener-dióda, felfelé tranzisztoros kapcsolás. 5 volt-tűrő bemenethez nem kell illesztő."),
        widget: pickWidget,
        keyPoints: ["Zajtávolság: VOH − VIH és VIL − VOL; TTL-nél 0,7 V és 0,3 V, a kisebb számít.", "5 V-tűrő bemenet: 3,3 V-os eszköz, amelyre 5 V-os jel is köthető.", "Kétirányú, open-drain vonalra: MOSFET-es kapcsolás.", "Felfelé, egy irányba: tranzisztoros kapcsolás."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "D1–D5; G4 P29–P41; G6",
        html: STORY("<p>Vizsgán vagy, előtted egy üres lap. Ha elakadsz, gondolj a régi 5 V-os panelre és az új 3,3 V-os szenzorra, és a három kérdésre: <strong>ki kapcsolja a vezetéket</strong> (négy kimenettípus) → <strong>értik-⁠e egymást</strong> (szintek, feltételek, zaj) → <strong>ki fordít köztük</strong> (négy illesztő).</p>") + "<p>Mondd végig hangosan, és közben rajzold le a hét ábrát. A szöveg kimondva 5–6 perc, a hét rajzzal együtt nagyjából 10–12 perc. Ha sürget az idő, a rajzokon spórolhatsz a legtöbbet: a feszültségosztós és a Zener-diódás kapcsolást elég szóban elmondani, ezzel kb. egy percet nyersz.</p>" +
          "<h3>1. A digitális kimenetek típusai és működésük</h3><p>A kimenet kapcsoló: a vonalat a tápra (HIGH) vagy a földre (LOW) köti.</p><p><strong>Első rajz:</strong> a négy kimenet.</p>" + fig(drawFour(true), "A tri-state téglalapja az engedélyező áramkör. Felül P-csatornás, alul N-csatornás FET van; az open-collectornál NPN tranzisztor.") +
          "<ul><li><strong>Totem-pole:</strong> felső tranzisztor: HIGH, alsó: LOW. Mindkét él gyors. Átváltáskor áramtüske lehet. Két ilyen kimenetet tilos összekötni, mert rövidzár lehet.</li><li><strong>Tri-state:</strong> ugyanez OE engedélyező bemenettel. OE = 0: egyik tranzisztor sem vezet, a kimenet nagyimpedanciás, vagyis gyakorlatilag leválik a vonalról. Közös vonalon egyszerre csak egy lehet engedélyezve. Példa: az SPI MISO vonala.</li><li><strong>Open-collector:</strong> csak alsó NPN tranzisztor, a HIGH-t felhúzó ellenállás adja. A felfutó él lassabb.</li><li><strong>Open-drain:</strong> ugyanez FET-tel, például az I²C-nél.</li><li>Az utóbbi kettő összeköthető, ez a <strong>huzalozott ÉS</strong>: a vonal csak akkor 1, ha mindenki elengedi.</li></ul>" +
          "<h3>2. TTL és CMOS szintek, feszültségtartományok</h3><p><strong>Második rajz:</strong> a szintsávok.</p>" + FIG_LEVELS() +
          "<ul><li><strong>TTL:</strong> bipoláris, rögzített küszöbök. <strong>CMOS:</strong> P- és N-csatornás MOSFET-pár, a küszöbök a táppal arányosak (5 V-os CMOS-nál 0,3 és 0,7 · VDD).</li><li><strong>VOH:</strong> a kimenet HIGH-ja legalább ennyi. <strong>VOL:</strong> a LOW-ja legfeljebb ennyi. <strong>VIH:</strong> ettől fölfelé biztosan HIGH a bemeneten. <strong>VIL:</strong> ettől lefelé biztosan LOW.</li><li>TTL: 0,5 és 2,7 V a kimeneten, 0,8 és 2,0 V a bemeneten. 5 V-os CMOS: 0,05 és 4,95 V, illetve 1,5 és 3,5 V.</li></ul>" +
          "<h3>3. A kompatibilitás feltételei</h3><ul><li>VOH ≥ VIH; VOL ≤ VIL; és a kimenet feszültsége nem lehet nagyobb, mint amennyit a bemenet elvisel.</li><li>5 V TTL → 5 V CMOS: nem garantált, mert 2,7 V kisebb, mint 3,5 V. Fordítva jó.</li><li>3,3 V CMOS → 5 V TTL: jó, mert 2,4 V több, mint 2,0 V. 3,3 V CMOS → 5 V CMOS: illesztés kell, mert a teljes 3,3 V is kevesebb, mint 3,5 V.</li><li>5 V → 3,3 V: túlfeszültség, illesztés kell, kivéve 5 V-tűrő bemenet.</li><li>Zajtávolság: VOH − VIH = 0,7 V, VIL − VOL = 0,3 V TTL-nél." + SKIP + "</li></ul>" +
          "<h3>4. Tiltott feszültségtartomány, jelváltozási idők, Schmitt-trigger</h3><ul><li><strong>Tiltott tartomány:</strong> a LOW és a HIGH sáv közötti rész, TTL bemenetnél 0,8–2,0 V. Itt a bemenet értéke bizonytalan.</li><li><strong>Jelváltozási idő:</strong> a jel nem ugrik. TTL-nél a felfutás és a lefutás a VIL és a VIH között 50 ns-nál rövidebb legyen. Lassú jelnél a zaj több váltást okozhat.</li></ul><p><strong>Harmadik rajz:</strong> a Schmitt-trigger.</p>" + FIG_SCH() +
          "<ul><li>1-re csak VT+ fölött, 0-ra csak VT− alatt vált. A különbség a hiszterézis. Ha a zaj teljes ingadozása ennél kisebb, élenként egy váltás van. Használat: nyomógomb, lassú szenzorjel.</li></ul>" +
          "<h3>5. Egyirányú jelszintillesztés</h3><p><strong>Negyedik rajz:</strong> feszültségosztó.</p>" + FIG_DIV() +
          "<ul><li>U<sub>ki</sub> = U<sub>be</sub> · R2 / (R1 + R2). 5 V-ból 3 V lesz. Csak lefelé jó, lassít, és áram folyik rajta.</li></ul><p><strong>Ötödik rajz:</strong> tranzisztoros illesztő.</p>" + FIG_NPN() +
          "<ul><li>Bemenet HIGH: a tranzisztor vezet, a kimenet LOW. Bemenet LOW: nem vezet, a felhúzó 5 V-ra emeli. Tehát invertál; egy inverter visszaállítja.</li><li>NPN-hez bázisellenállás kell. N-csatornás MOSFET-tel is működik.</li><li>A bázisáram 0,26 mA, a felhúzóé 0,5 mA." + SKIP + "</li></ul><p><strong>Hatodik rajz:</strong> Zener-diódás illesztő.</p>" + FIG_ZEN() +
          "<ul><li>5 V-nál a Zener-dióda letörésben vezet, és kb. 3,3 V-on tartja a kimenetet. LOW-nál nem vezet. Az ellenállás az áramot korlátozza: 1,7 V / 10 kΩ = 0,17 mA.</li><li>Kétdiódás határoló: egy dióda a 3,3 V-os tápra, egy a földről." + SKIP + "</li></ul>" +
          "<h3>6. Kétirányú MOSFET-alapú jelszintillesztés</h3><p><strong>Hetedik rajz:</strong> a MOSFET-es kapcsolás.</p>" + FIG_BI() +
          "<ul><li>N-csatornás MOSFET: gate a 3,3 V-os tápon, source a 3,3 V-os, drain az 5 V-os oldalon. Mindkét oldalon felhúzó a saját tápra.</li><li><strong>Senki sem húz le:</strong> VGS = 0, a FET nem vezet, a két oldal 3,3 V és 5 V.</li><li><strong>A 3,3 V-os oldal lehúz:</strong> VGS kb. 3,3 V, a FET vezet, a másik oldal is LOW.</li><li><strong>Az 5 V-os oldal lehúz:</strong> előbb a testdióda vezet, ettől VGS megnő, majd a csatorna is vezet, a másik oldal is LOW.</li><li>Open-drain buszokhoz való, például I²C-hez.</li></ul>" +
          "<h3>Zárómondat</h3><p>A kimenet típusa dönti el, mit szabad összekötni. A feszültségsávok döntik el, hogy a két eszköz érti-e egymást. Ha nem, szintillesztő kell: egy irányba osztó, tranzisztor vagy Zener-dióda, két irányba MOSFET.</p>",
        keyPoints: ["Sorrend: négy kimenet, szintek, kompatibilitás, tiltott tartomány és Schmitt-trigger, egyirányú, kétirányú illesztés.", "Hét rajz: négy kimenet, szintsávok, Schmitt-trigger, osztó, tranzisztor, Zener, MOSFET.", "TTL fejből: 0,5 – 0,8 – 2,0 – 2,7 V. CMOS (5 V): 0,05 – 1,5 – 3,5 – 4,95 V."]
      }
    ],

    cards: [
      { level: "alap", q: "Mit csinál egy digitális kimenet belül?", a: "Kapcsolóként a vonalat a tápra (HIGH) vagy a földre (LOW) köti, vagy elengedi, ha a típusa ezt tudja." },
      { level: "alap", q: "Mi a totem-pole kimenet lényege?", a: "Két kapcsoló van egymás fölött. A HIGH és a LOW szintet is maga hajtja." },
      { level: "alap", q: "Mivel tud többet a tri-state kimenet a totem-pole-nál?", a: "Mindkét kapcsolóját ki tudja kapcsolni. Ez a nagyimpedanciás állapot: elengedi a vonalat." },
      { level: "alap", q: "Mi adja a HIGH szintet open-collector és open-drain kimenetnél?", a: "A felhúzó ellenállás. A kimenet csak lehúzni vagy elengedni tudja a vonalat." },
      { level: "alap", q: "Mit jelent a VOH, VOL, VIH, VIL?", a: "O: kimenet, I: bemenet; H: HIGH, L: LOW. A kimenet által ígért és a bemenet által elvárt feszültséghatárok." },
      { level: "alap", q: "Mi a tiltott feszültségtartomány?", a: "A LOW és a HIGH sáv közötti rész. Itt nem tudni, 0-nak vagy 1-nek olvassa-e a bemenet a jelet." },
      { level: "alap", q: "Mi a gond, ha 5 V-os jelet kötünk egy 3,3 V-os bemenetre?", a: "A túl nagy feszültség tönkreteheti a bemenetet, ha azt nem erre tervezték." },
      { level: "alap", q: "Mit csinál a Schmitt-trigger?", a: "Két küszöbbel dolgozik: 1-re csak a felső fölött, 0-ra csak az alsó alatt vált. Így a kis zaj nem okoz fölösleges váltást." },
      { level: "alap", q: "Mi a szintillesztő feladata?", a: "A jel feszültségét átalakítja két eltérő szintű eszköz között." },
      { level: "alap", q: "Sorolj fel három egyirányú és egy kétirányú szintillesztőt!", a: "Egyirányú: feszültségosztós, tranzisztoros, Zener-diódás. Kétirányú: MOSFET-alapú." },

      { level: "halado", q: "Miért nem szabad két totem-pole kimenetet összekötni?", a: "Ha az egyik HIGH-ra, a másik LOW-ra hajt, a két vezető tranzisztoron át rövidzár lesz a táp és a föld között." },
      { level: "halado", q: "Mi az előnye és a hátránya a totem-pole kimenetnek?", a: "Előny: mindkét él gyors. Hátrány: átváltáskor rövid áramtüske lehet, és nem köthető össze másik ilyen kimenettel." },
      { level: "halado", q: "Mi történik tri-state kimenetnél, ha OE = 0?", a: "Egyik tranzisztor sem vezet, a kimenet nagyimpedanciás, gyakorlatilag leválik a vonalról." },
      { level: "halado", q: "Mikor köthető több tri-state kimenet egy vonalra?", a: "Ha egyszerre csak egy van engedélyezve. Ha egyik sincs, a vonal lebeg, ezért sokszor felhúzó is kell." },
      { level: "halado", q: "Mi a különbség az open-collector és az open-drain között?", a: "Open-collector: NPN tranzisztor kollektora a kimenet. Open-drain: N-csatornás FET drainje a kimenet." },
      { level: "halado", q: "Mi a huzalozott ÉS?", a: "Közös vonal felhúzóval és több open-collector vagy open-drain kimenettel. Csak akkor 1, ha mindegyik elengedi." },
      { level: "halado", q: "Mi a fő különbség a TTL és a CMOS között?", a: "TTL: bipoláris tranzisztorok, rögzített küszöbök. CMOS: P- és N-csatornás MOSFET-pár, a tápfeszültséggel arányos küszöbök." },
      { level: "halado", q: "Mik az 5 V-os TTL szintek?", a: "VOL legfeljebb 0,5 V, VOH legalább 2,7 V, VIL 0,8 V, VIH 2,0 V." },
      { level: "halado", q: "Mik az 5 V-os CMOS szintek?", a: "VOL legfeljebb 0,05 V, VOH legalább 4,95 V (alig terhelve), VIL 1,5 V, VIH 3,5 V." },
      { level: "halado", q: "Mi a logikai szintek kompatibilitásának három feltétele?", a: "VOH ≥ VIH; VOL ≤ VIL; és a kimenet feszültsége nem haladja meg a bemenet megengedett legnagyobb feszültségét." },
      { level: "halado", q: "Összeköthető-e egy 5 V-os TTL kimenet egy 5 V-os CMOS bemenettel?", a: "Nem garantált: a VOH csak 2,7 V, a VIH viszont 3,5 V." },
      { level: "halado", q: "Mennyi legyen a TTL jel felfutási és lefutási ideje?", a: "Kevesebb, mint 50 ns, a VIL és a VIH szint között mérve." },
      { level: "halado", q: "Mi a Schmitt-trigger hiszterézise?", a: "A két küszöb különbsége: VT+ − VT−. Ha a zaj teljes ingadozása ennél kisebb, egy él egy váltást okoz." },
      { level: "halado", q: "Írd fel a feszültségosztó képletét, és számolj 5 V-tal, R1 = 10 kΩ, R2 = 15 kΩ értékkel!", a: "Uki = Ube · R2 / (R1 + R2) = 5 V · 15 / 25 = 3 V." },
      { level: "halado", q: "Mire nem jó a feszültségosztó?", a: "Felfelé illesztésre és kétirányú vonalra. Gyors jelhez kevésbé való, mert lassít." },

      { level: "intenziv", q: "Mennyi a TTL zajtávolsága?", a: "HIGH-nál 2,7 − 2,0 = 0,7 V, LOW-nál 0,8 − 0,5 = 0,3 V. A kisebb számít." },
      { level: "intenziv", q: "Hogyan működik az NPN tranzisztoros szintillesztő?", a: "HIGH bemenetnél vezet, a kimenet LOW. LOW bemenetnél nem vezet, a felhúzó a saját tápjára emeli a kimenetet. Invertál." },
      { level: "intenziv", q: "Miért kell bázisellenállás az NPN-hez, és miért nem kell a MOSFET-hez?", a: "A bázisáramot korlátozni kell. A MOSFET gate-je állandósult állapotban szinte nem vesz fel áramot." },
      { level: "intenziv", q: "Hogyan van bekötve a Zener-dióda a szintillesztőben?", a: "Soros ellenállás után, záróirányban: katódja a jelvezetéken, anódja a földön." },
      { level: "intenziv", q: "Mekkora áram folyik a 3,3 V-os Zener-diódán 5 V-os bemenetnél, 10 kΩ-mal?", a: "(5 V − 3,3 V) / 10 kΩ = 0,17 mA, mert az ellenálláson csak a különbség esik." },
      { level: "intenziv", q: "Mi az az 5 V-tűrő bemenet?", a: "3,3 V-os eszköz olyan bemenete, amelyre 5 V-os jel is köthető. A felső védődiódája külön, 5 V-ot elviselő pontra csatlakozik." },
      { level: "intenziv", q: "Hová kötjük a kétirányú illesztő MOSFET-jének lábait?", a: "Gate: az alacsonyabb táp. Source: az alacsonyabb feszültségű oldal. Drain: a magasabb feszültségű oldal. Mindkét oldalon felhúzó." },
      { level: "intenziv", q: "Mi történik a MOSFET-es illesztőben, ha a 3,3 V-os oldal húz le?", a: "A source 0 V közelébe kerül, VGS kb. 3,3 V, a FET vezet, és az 5 V-os oldalt is lehúzza." },
      { level: "intenziv", q: "Mi történik a MOSFET-es illesztőben, ha az 5 V-os oldal húz le?", a: "Először a testdióda vezet, és lehúzza a source-ot. Ettől VGS megnő, a csatorna is vezet, a 3,3 V-os oldal közel 0 V lesz." }
    ],

    quiz: [
      { level: "alap", q: "Melyik kimenet tudja a HIGH és a LOW szintet is maga hajtani, de elengedni nem tudja a vonalat?", options: ["Tri-state", "Totem-pole", "Open-drain", "Open-collector"], answer: 1, explain: "A totem-pole kimenetben mindig vezet az egyik kapcsoló. A tri-state el is tudja engedni a vonalat, a másik kettő csak lehúzni vagy elengedni tudja." },
      { level: "alap", q: "Mitől lesz HIGH a vonal egy open-drain kimenetnél?", options: ["A kimenet felső kapcsolója a tápra köti", "A vonal magától az 5 V-ra töltődik", "A kimenet alsó kapcsolója a tápra köti", "A felhúzó ellenállás a táp felé húzza"], answer: 3, explain: "Az open-drain kimenetnek csak a földre kapcsoló alsó kapcsolója van. Ha elengedi a vonalat, a felhúzó ellenállás viszi HIGH-ra." },
      { level: "alap", q: "Egy 5 V-os TTL bemenetre 0,6 V jut. A bemenet LOW határa (VIL) 0,8 V. Mit olvas?", options: ["Biztosan LOW-t, mert a határ alatt van", "Bizonytalan, mert nem pontosan 0 V", "Biztosan HIGH-t, mert nagyobb, mint 0 V", "Bizonytalan, tiltott tartományban van"], answer: 0, explain: "A LOW nem egyetlen érték, hanem sáv: itt 0 és 0,8 V között minden feszültség LOW." },
      { level: "alap", q: "Miért vált fölöslegesen sokat egy sima bemenet egy lassú, zajos jelnél?", options: ["A lassú jel feszültsége nagyobb a tápnál", "A lassú jel nem éri el a HIGH szintet", "A zaj többször átviszi a jelet a küszöbön", "A zaj miatt a bemenetnek két küszöbe lesz"], answer: 2, explain: "A lassú jel sokáig van a küszöb közelében, így egy kis ingadozás is többször átlépi. Két küszöbe a Schmitt-triggernek van, és az éppen segít." },
      { level: "alap", q: "Két eszköz közös adatvonalon felváltva küld, mindkettő csak lehúzni vagy elengedni tudja a vonalat. Az egyik 3,3 V-os, a másik 5 V-os. Melyik szintillesztő való ide?", options: ["A Zener-diódás kapcsolás", "A feszültségosztós kapcsolás", "A MOSFET-alapú kapcsolás", "A jelfordító tranzisztoros kapcsolás"], answer: 2, explain: "A vonal kétirányú. A felsoroltak közül csak a MOSFET-alapú kapcsolás viszi át a jelet mindkét irányba, a többi egyirányú." },

      { level: "halado", q: "Két összekötött totem-pole kimenet közül az egyik HIGH-ra, a másik LOW-ra hajt. Mi történik?", options: ["A vonal LOW lesz, mert a LOW szint az erősebb", "Rövidzár lesz a két vezető tranzisztoron át", "A vonal lebeg, mert a két kimenet kioltja egymást", "A vonal HIGH lesz, mert a táp az erősebb"], answer: 1, explain: "Az egyik felső és a másik alsó tranzisztora egyszerre vezet, így a tápról szinte akadály nélkül folyik az áram a földre." },
      { level: "halado", q: "Egy tri-state kimenetnél OE = 0, az adat = 1. Mi a kimenet állapota?", options: ["LOW, az alsó tranzisztor vezet", "HIGH, a felső tranzisztor vezet", "Rövidzár, mindkettő vezet", "Nagyimpedanciás, egyik sem vezet"], answer: 3, explain: "OE = 0 esetén a kimenet nincs engedélyezve, ezért az adat értéke nem számít: mindkét tranzisztor ki van kapcsolva." },
      { level: "halado", q: "Három open-drain kimenet közös, felhúzós vonalon van. Kettő elengedi, egy lehúzza. Milyen a vonal?", options: ["LOW, mert egyetlen lehúzó is elég", "HIGH, mert a többség elengedte", "Bizonytalan, mert a kimenetek ütköznek", "HIGH, mert a felhúzó az erősebb"], answer: 0, explain: "Ez a huzalozott ÉS: a vonal csak akkor 1, ha mind a három kimenet elengedi. Ütközés nincs, mert senki sem hajt HIGH-ra." },
      { level: "halado", q: "Mit ad meg a VOH?", options: ["A bemenet által még LOW-nak olvasott legnagyobb értéket", "A kimenet HIGH szintjének legnagyobb értékét", "A kimenet HIGH szintjének legkisebb garantált értékét", "A bemenet által már HIGH-nak olvasott legkisebb értéket"], answer: 2, explain: "O: kimenet, H: HIGH. A kimenet azt ígéri, hogy a HIGH jele legalább ekkora. A bemenet megfelelő határa a VIH." },
      { level: "halado", q: "Miért nem garantált az 5 V-os TTL kimenet és az 5 V-os CMOS bemenet kapcsolata?", options: ["A TTL LOW szintje, 0,5 V, több az 1,5 V-os VIL-nél", "A 2,7 V-os VOH kisebb, mint a 3,5 V-os VIH", "A TTL kimenet 5 V-ja károsítja a CMOS bemenetet", "A 2,0 V-os VIH kisebb, mint a 4,95 V-os VOH"], answer: 1, explain: "A VOH ≥ VIH feltétel nem teljesül. A LOW szinttel nincs gond, mert 0,5 V kisebb, mint 1,5 V, és a feszültség sem túl nagy." },
      { level: "halado", q: "Egy 3,3 V-os CMOS kimenet VOH értéke 2,4 V, VOL értéke 0,4 V. Melyik 5 V-os bemenettel köthető össze közvetlenül?", options: ["TTL-lel igen, CMOS-szal nem", "CMOS-szal igen, TTL-lel nem", "Mindkettővel összeköthető", "Egyikkel sem köthető össze"], answer: 0, explain: "TTL: 2,4 V > 2,0 V és 0,4 V < 0,8 V, tehát jó. CMOS: 3,5 V kellene, de a teljes 3,3 V is kevés." },
      { level: "halado", q: "Egy Schmitt-trigger küszöbei: VT+ = 3 V, VT− = 2 V. A kimenete 1, a bemenő jel 3,4 V-ról 2,5 V-ra esik. Mi lesz a kimenettel?", options: ["0-ra vált, mert a jel 3 V alá esett", "Bizonytalan lesz, amíg a jel 2 és 3 V között van", "1 marad, mert a jel nem esett 2 V alá", "0-ra vált, majd zaj hatására visszavált"], answer: 2, explain: "0-ra csak a VT− alatt vált. A két küszöb között megtartja a korábbi értékét, ami itt 1." },
      { level: "halado", q: "Egy feszültségosztóban R1 = 10 kΩ, R2 = 10 kΩ (a föld felől), a bemenő jel 5 V. Mennyi a terheletlen kimenet?", options: ["3,3 V", "5,0 V", "1,7 V", "2,5 V"], answer: 3, explain: "5 V · 10 / (10 + 10) = 2,5 V. Ez egy 3,3 V-os bemenetnek jó, mert több a 2,0 V-os VIH-nál." },
      { level: "halado", q: "Miért lassítja a feszültségosztó a jel éleit?", options: ["A bemenet kapacitása az ellenállásokon át töltődik", "HIGH szintnél folyamatosan áram folyik az osztón", "Az osztó a bemenő feszültségnek csak egy részét adja", "Az osztó kimenete LOW szintnél lebeg a föld fölött"], answer: 0, explain: "A bemenetnek kis kapacitása (töltéstároló képessége) van. Az ellenállások korlátozzák a töltőáramot, ezért a feszültség lassabban éri el a végértékét." },

      { level: "intenziv", q: "Egy kimenet: VOH = 2,4 V, VOL = 0,4 V. A bemenet: VIH = 2,0 V, VIL = 0,8 V. Mekkora a HIGH szint zajtávolsága?", options: ["2,0 V", "1,6 V", "1,2 V", "0,4 V"], answer: 3, explain: "HIGH-nál VOH − VIH = 2,4 V − 2,0 V = 0,4 V. A 2,0 V a két kimeneti határ, az 1,2 V a két bemeneti határ távolsága." },
      { level: "intenziv", q: "NPN tranzisztoros szintillesztő kimenetén 5 V-ra kötött felhúzó van. A bemenet LOW. Mi a kimenet?", options: ["LOW, mert a tranzisztor vezet", "HIGH, mert a tranzisztor nem vezet", "LOW, mert a jelet nem fordítja meg", "HIGH, mert a tranzisztor vezet"], answer: 1, explain: "Nincs bázisáram, a tranzisztor nem vezet, a felhúzó 5 V-ra emeli a kimenetet. A kapcsolás invertál." },
      { level: "intenziv", q: "Egy 3,3 V-os Zener-dióda elé 1 kΩ-os ellenállást teszünk, a bemenet 5 V. Kb. mekkora áram folyik a diódán, ha a kimenetet más nem terheli?", options: ["5 mA", "3,3 mA", "1,7 mA", "8,3 mA"], answer: 2, explain: "Az ellenálláson 5 V − 3,3 V = 1,7 V esik, ezért az áram 1,7 V / 1 kΩ = 1,7 mA." },
      { level: "intenziv", q: "Miért a 3,3 V-os tápra kötjük a gate-et a 3,3 V és 5 V közötti kétirányú MOSFET-es illesztőben?", options: ["Hogy lehúzáskor a FET ne vezessen", "Hogy a testdióda nyugalomban is vezessen", "Hogy nyugalomban VGS nulla legyen", "Hogy nyugalomban a drain is 3,3 V legyen"], answer: 2, explain: "Nyugalomban a source is 3,3 V-on van, így VGS = 0, és a FET nem vezet. 5 V-os gate mellett VGS 1,7 V volna, a FET vezethetne." },
      { level: "intenziv", q: "A kétirányú MOSFET-es illesztő nyugalomban van, majd az 5 V-os oldal lehúzza a vonalat. Mi vezet az első pillanatban?", options: ["A testdióda, a source felől a drain felé", "A csatorna, mert a gate 5 V-ra emelkedik", "Semmi, a 3,3 V-os oldal HIGH marad", "A csatorna, mert VGS nyugalomban is nagy"], answer: 0, explain: "A testdióda anódja a source-on van. Lehúzza a source-ot, emiatt VGS megnő, és a csatorna is vezetni kezd." },
      { level: "intenziv", q: "Egyirányú, 3,3 V-os jelet kell egy 5 V-os CMOS bemenetre illeszteni. Nem baj, ha a kapcsolás invertálja a jelet. Melyik kapcsolás jó?", options: ["Feszültségosztó, R2 a föld felől", "Tranzisztor, felhúzó ellenállással", "Zener-dióda, soros ellenállással", "Két dióda, a tápra és a földre kötve"], answer: 1, explain: "Felfelé kell illeszteni. A tranzisztoros kapcsolásnál a felhúzó tápja adja a HIGH szintet, a többi csak csökkenteni vagy korlátozni tudja a feszültséget. Közben invertálja a jelet, ami itt megengedett." }
    ],

    sources: ["docs/forras/NKXBP1HBNF.md: D (kimenetek, szintek, illesztés), G4 P29–P41, G6, H14–H24, H48, H49"]
  };
  window.STUDY_TOPICS["09"].sections.forEach(function (s) { s.html = glue(s.html); s.keyPoints = s.keyPoints.map(glue); });
  window.STUDY_TOPICS["09"].cards.forEach(function (c) { c.q = glue(c.q); c.a = glue(c.a); });
  window.STUDY_TOPICS["09"].quiz.forEach(function (q) { q.q = glue(q.q); q.options = q.options.map(glue); q.explain = glue(q.explain); });
})();

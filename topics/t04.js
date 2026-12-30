/* Topic 04 – PID-szabályozó és szervomotor. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NKXBE1HBNF.md only (A2, C1–C3, G9 = K64–K66, error table H1–H3, H7, H8, H14).
   Simulated model: actuator lag + second-order plant, all time constants 1 s, static gain 1: 1/(s+1)^3.
   Its P responses match the curves described in C3 (kp = 1, 2, 5: peaks 0.57, 0.87, 1.37; final kp/(1+kp)). */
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
  function row(kids) { return h("div", { class: "t04-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t04-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t04w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t04w *{box-sizing:border-box}" +
    ".t04w .t04-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t04w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t04w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t04w button:disabled{opacity:.45;cursor:default}" +
    ".t04w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t04w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t04w svg text.t04-b{font-weight:700}" +
    ".t04w svg text.t04-sm{fill:var(--muted)}" +
    ".t04w svg text.t04-c1{fill:var(--sig1);font-weight:700}" +
    ".t04w svg text.t04-c2{fill:var(--sig2);font-weight:700}" +
    ".t04w svg text.t04-c3{fill:var(--sig3);font-weight:700}" +
    ".t04w svg text.t04-c4{fill:var(--sig4);font-weight:700}" +
    ".t04w svg text.t04-val{fill:var(--accent);font-weight:700;font-size:15px}" +
    ".t04w svg text.t04-good{fill:var(--good);font-weight:700}" +
    ".t04w svg text.t04-bad{fill:var(--bad);font-weight:700}" +
    ".t04w .t04-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t04w .t04-sl b{color:var(--accent)}" +
    ".t04w .t04-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t04w .t04-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t04w .t04-box p{margin:0 0 4px}" +
    ".t04w .t04-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t04w .t04-lab{font-weight:700;margin:10px 0 2px}" +
    ".t04w .t04-ok{color:var(--good);font-weight:700}" +
    ".t04w .t04-no{color:var(--bad);font-weight:700}" +
    ".t04w .t04-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t04w .t04-four button{padding:6px 2px;font-size:14px}" +
    ".t04w .t04-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t04w .t04-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t04w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0 0}" +
    ".t04w dt{color:var(--muted)}" +
    ".t04w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t04w" });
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
  var SHY = ["potenció|méter", "Potenció|méter", "inkre|mentális", "Inkre|mentális", "mikro|vezérlő", "Mikro|vezérlő", "össze|hasonlító", "Össze|hasonlítás", "referencia|pont", "Referencia|pont", "helyzet|érzékelő", "Helyzet|érzékelő", "Be|kapcsoláskor", "be|kapcsoláskor", "feszült|ség", "Feszült|ség",
    "túl|lövés", "Túl|lövés", "gyor|sabb", "Gyor|sabb", "meg|szűnik", "szám|láló", "Szám|láló", "egyér|telmű", "műveleti erő|sítő", "módosít|ható", "megbíz|hatóbb", "maradó hi|ba", "csillapo|dik", "vál|tozik", "cél|érték"];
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
  var DASH = "stroke-dasharray:4 4";

  // ---------------------------------------------------------------- static figures
  function BX(x, y, w, hh, lines, col, fill) { // box with 1-2 centred lines, the first one bold
    var n = lines.length, y0 = y + hh / 2 + (n === 1 ? 5 : -3);
    return FR(x, y, w, hh, col, fill) + lines.map(function (l, i) { return FT(x + w / 2, y0 + i * 16, l, i ? "" : BOLD); }).join("");
  }

  var FIG_BASIC = fig(196, "Körfolyamat: a cél és a mért érték összevetése, javítás, a rendszer válasza, majd újra mérés",
    BX(8, 26, 96, 48, ["összevetés", "cél és mért"], C1) + BX(122, 26, 96, 48, ["javítás", "beavatkozás"], C2) + BX(236, 26, 96, 48, ["rendszer", "változik"], "var(--text)") +
    FA(104, 50, 120, 50) + FA(218, 50, 234, 50) + BX(122, 118, 96, 48, ["mérés", "mennyi most?"], C4) +
    FL("284,74 284,142 240,142") + FA(240, 142, 220, 142) + FL("122,142 56,142") + FA(56, 142, 56, 77) +
    FT(56, 16, "cél megadva", MUT) + FT(170, 188, "a mért érték visszatér: visszacsatolás", MUT),
    "A kör újra és újra lefut. A visszatérő ág a visszacsatolás.");

  var FIG_THREE = fig(210, "A hiba három ágra megy: P, I és D, majd az összegük adja a beavatkozást",
    BX(2, 72, 72, 48, ["hiba", "cél − mért"], BR) + FL("74,96 88,96") + FL("88,34 88,160") +
    FA(88, 34, 104, 34, C1) + FA(88, 97, 104, 97, C2) + FA(88, 160, 104, 160, C3) +
    BX(106, 10, 122, 48, ["P", "mekkora most?"], C1) + BX(106, 73, 122, 48, ["I", "mióta tart?"], C2) + BX(106, 136, 122, 48, ["D", "hogyan változik?"], C3) +
    FL("228,34 258,34 258,82", C1) + FA(228, 97, 242, 97, C2) + FL("228,160 258,160 258,112", C3) + FC(258, 97, 14) + FT(248, 79, "+", BOLD) + FT(236, 92, "+", BOLD) + FT(248, 126, "+", BOLD) +
    FA(272, 97, 288, 97) + FT(312, 93, "javítás", BOLD) + FT(312, 109, "(összeg)") + FT(170, 204, "a három válasz összege irányít", MUT),
    "Mindhárom tag ugyanazt a hibát kapja, de más kérdésre válaszol.");

  var FIG_SERVO = fig(214, "Szervomotor: vezérlő elektronika, motor, tengely a karral és helyzetérzékelő zárt körben",
    FR(4, 26, 246, 150, AC, "none", 12) + FT(250, 18, "szervomotor", "font-weight:700;fill:" + AC, "end") + FT(14, 14, "célpozíció", BOLD, "start") + FA(40, 19, 40, 38) +
    BX(14, 40, 98, 50, ["vezérlő", "elektronika"], C1) + FA(112, 65, 138, 65) + BX(140, 40, 98, 50, ["motor", "(áttétellel)"], C2) +
    FL("238,65 296,65", "var(--text)", 4) + FC(296, 65, 9, "var(--text)", "var(--soft)") + '<rect x="291" y="22" width="10" height="40" rx="5" style="fill:' + C2 + '"/>' + FT(298, 92, "tengely", "") + FT(298, 107, "és kar", "") +
    BX(140, 116, 98, 50, ["pozíció-", "érzékelő"], C4) + FL("264,65 264,141 242,141", "var(--muted)", 2, DASH) + FA(140, 141, 116, 141) + FL("116,141 63,141") + FA(63, 141, 63, 93) +
    FT(68, 132, "itt áll", "", "start") + FT(170, 200, "Addig hajt, amíg a kar a célpozícióba ér.", "fill:var(--muted);"),
    "A szaggatott vonal mechanikai kapcsolat: az érzékelő együtt mozog a tengellyel.");

  // The block diagram exists once: static in the outline, live (data-k) in the walkthrough.
  function blockSvg() {
    function g(k, inner) { return '<g data-k="' + k + '">' + inner + "</g>"; }
    return '<g transform="translate(0,18)">' + g("ref", BX(254, 8, 82, 44, ["célérték", "(alapjel)"], "var(--text)") + FA(254, 30, 226, 30) + FT(238, 22, "+", BOLD)) +
      g("diff", FC(208, 30, 15) + FT(208, 2, "különbségképző")) +
      g("err", FL("208,45 208,86") + FL("132,86 284,86") + FA(132, 86, 132, 100) + FA(208, 86, 208, 100) + FA(284, 86, 284, 100) + FT(202, 66, "hiba e", BOLD, "end") + FT(202, 80, "(rendelkező jel)", "", "end")) +
      g("p", BX(97, 102, 70, 46, ["P", "k<tspan dy=\"3\" style=\"font-size:10.5px\">p</tspan><tspan dy=\"-3\"> · e</tspan>"], C1)) +
      g("i", BX(173, 102, 70, 46, ["I", "k<tspan dy=\"3\" style=\"font-size:10.5px\">i</tspan><tspan dy=\"-3\"> · ∫e dt</tspan>"], C2)) +
      g("d", BX(249, 102, 70, 46, ["D", "k<tspan dy=\"3\" style=\"font-size:10.5px\">d</tspan><tspan dy=\"-3\"> · de/dt</tspan>"], C3)) +
      g("sum", FL("132,148 132,176") + FA(132, 176, 191, 176, C1) + FA(208, 148, 208, 160, C2) + FL("284,148 284,176") + FA(284, 176, 225, 176, C3) + FC(208, 176, 15) + FT(184, 170, "+", BOLD) + FT(218, 158, "+", BOLD) + FT(232, 170, "+", BOLD) + FT(216, 196, "összegző", "", "start")) +
      g("u", FA(208, 191, 208, 222) + FT(216, 211, "beavatkozó jel U", BOLD, "start")) +
      g("act", BX(126, 224, 164, 44, ["beavatkozó szerv", "motorvezérlő"], "var(--text)")) +
      g("plant", FA(208, 268, 208, 288) + BX(126, 290, 164, 44, ["szabályozott szakasz", "motor és terhelés"], "var(--text)")) +
      g("dist", FA(314, 284, 294, 304, "var(--bad)") + FT(336, 280, "zavarás", "font-weight:700;fill:var(--bad)", "end")) +
      g("out", FL("208,334 208,356") + FA(208, 356, 332, 356) + FC(208, 356, 3, "var(--text)", "var(--text)") + FT(336, 374, "szabályozott jellemző (pozíció)", BOLD, "end")) +
      g("sens", FL("208,356 44,356") + FA(44, 356, 44, 270) + BX(6, 226, 76, 42, ["érzékelő"], C4)) +
      g("fb", FL("44,226 44,30") + FA(44, 30, 191, 30) + FT(52, 22, "ellenőrző jel", BOLD, "start") + FT(182, 48, "−", "font-weight:700;font-size:17px;") + FT(52, 48, "visszacsatolás", MUT, "start")) + "</g>";
  }
  var FIG_BLOCK = fig(398, "PID-szabályozó blokkvázlata: célérték, különbségképző, hiba, P, I és D ág, összegző, beavatkozó jel, motorvezérlő, szakasz, zavarás, szabályozott jellemző, érzékelő, ellenőrző jel", blockSvg(),
    "A mínuszjel a negatív visszacsatolás: a célértékből kivonjuk a mért értéket.");

  function M(x, y) { return FC(x, y, 18, C2) + FT(x, y + 5, "M", BOLD); }
  function pot(x, y) { return FR(x, y, 12, 60, "var(--text)", "var(--soft)", 2) + FT(x + 6, y - 6, "+5 V", MUT) + FT(x + 6, y + 75, "0 V", MUT); }
  var FIG_ANA = fig(246, "Analóg szervo: két potenciométer feszültsége a komparátorba megy, az a motorvezérlőn át hajtja a motort, a motor tengelye forgatja az egyik potenciométert",
    pot(26, 24) + pot(26, 140) + FL("38,54 118,54 118,104", C1) + FA(118, 104, 134, 104, C1) + FL("38,170 118,170 118,130", C4) + FA(118, 130, 134, 130, C4) + FC(38, 54, 3, C1, C1) + FC(38, 170, 3, C4, C4) +
    FT(48, 46, "cél", "font-weight:700;fill:" + C1, "start") + FT(48, 162, "tényleges", "font-weight:700;fill:" + C4, "start") + FT(48, 188, "pozíció", "font-weight:700;fill:" + C4, "start") +
    '<polygon points="134,86 134,148 188,117" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>' + FT(144, 110, "+", BOLD) + FT(144, 135, "−", BOLD) + FT(164, 76, "komparátor", BOLD) +
    FA(188, 117, 206, 117) + BX(208, 94, 82, 46, ["motor-", "vezérlő"], "var(--text)") + FA(290, 117, 300, 117) + M(320, 117) +
    FT(250, 168, "előre / stop / hátra", BOLD) + FL("196,121 196,154", "var(--muted)", 1.5) +
    FL("320,135 320,212 60,212 60,196 40,196", "var(--muted)", 2, "stroke-dasharray:6 4") + FT(190, 230, "közös tengely (mechanikai kapcsolat)", MUT),
    "Két feszültséget hasonlít össze. A pont a potenciométer csúszkája, vagyis a középső kivezetése. Az alsó potenciométert maga a motor forgatja.");

  var FIG_DIG = fig(282, "Digitális szervo: a jeladó impulzusait számláló számolja, a digitális összehasonlító a célszámmal veti össze, a motorvezérlő hajtja a motort",
    FT(6, 14, "inkrementális", BOLD, "start") + FT(6, 30, "jeladó", BOLD, "start") + FC(46, 74, 30, C4, "var(--soft)") +
    [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var a = i * Math.PI / 4; return FL((46 + 19 * Math.cos(a)).toFixed(1) + "," + (74 + 19 * Math.sin(a)).toFixed(1) + " " + (46 + 28 * Math.cos(a)).toFixed(1) + "," + (74 + 28 * Math.sin(a)).toFixed(1), "var(--text)", 4); }).join("") + FC(46, 74, 4, "var(--text)", "var(--text)") +
    FA(76, 74, 116, 74, C4) + FL("82,66 82,56 88,56 88,66 94,66 94,56 100,56 100,66 106,66", C4, 2) +
    FR(108, 42, 200, 146, AC, "none", 12) + FT(161, 119, "mikrovezérlő", "font-weight:700;fill:" + AC) +
    BX(118, 52, 86, 44, ["számláló", "A szám"], C4) + BX(118, 132, 86, 44, ["célpozíció", "B szám"], C1) +
    FT(140, 16, "nullázás a referenciapontnál", "", "start") + FA(161, 22, 161, 50) +
    FR(232, 52, 64, 124, "var(--text)") + FT(264, 80, "A > B", BOLD) + FT(264, 119, "A = B", BOLD) + FT(264, 158, "A < B", BOLD) + FA(204, 74, 230, 74, C4) + FA(204, 154, 230, 154, C1) +
    FL("296,75 332,75 332,212 292,212") + FA(292, 212, 292, 226) + FL("296,114 324,114 324,204 260,204") + FA(260, 204, 260, 226) + FL("296,153 316,153 316,196 228,196") + FA(228, 196, 228, 226) +
    BX(210, 228, 100, 44, ["motorvezérlő"], "var(--text)") + FA(210, 250, 188, 250) + M(168, 250) +
    FL("150,250 46,250 46,106", "var(--muted)", 2, "stroke-dasharray:6 4") + FT(98, 242, "közös tengely", MUT),
    "Két egész számot hasonlít össze. A keretezett részeket rendszerint egy mikrovezérlő valósítja meg.");

  function quad(y0, y1, sh) { // 4 periods of 60 units, shifted right by sh
    var p = ["20," + (sh > 30 ? y1 : y0)], x;
    for (x = 20 + sh - 60; x < 290; x += 60) { if (x >= 20) p.push(x + "," + y0, x + "," + y1); if (x + 30 >= 20 && x + 30 < 290) p.push((x + 30) + "," + y1, (x + 30) + "," + y0); }
    var last = p[p.length - 1].split(",")[1]; p.push("290," + last);
    return p.join(" ");
  }
  var FIG_QUAD = fig(238, "Két négyszögjel negyed periódussal eltolva; előre forgásnál az 1. jel siet, hátra forgásnál a 2. jel",
    [[0, "egyik irány: az 1. jel vált előbb", 10, 25], [118, "másik irány: a 2. jel vált előbb", 25, 10]].map(function (q) {
      var y = q[0];
      return FT(8, y + 14, q[1], BOLD, "start") + FL(quad(y + 52, y + 28, q[2]), C1, 2.5) + FL(quad(y + 92, y + 68, q[3]), C2, 2.5) + FT(334, y + 46, "1. jel", "font-weight:700;fill:" + C1, "end") + FT(334, y + 86, "2. jel", "font-weight:700;fill:" + C2, "end") +
        FL((20 + q[2] + 60) + "," + (y + 24) + " " + (20 + q[2] + 60) + "," + (y + 98), "var(--muted)", 1.5, DASH) + FL((20 + q[3] + 60) + "," + (y + 24) + " " + (20 + q[3] + 60) + "," + (y + 98), "var(--muted)", 1.5, DASH);
    }).join("") + FL("8,109 332,109", "var(--border)", 2) + FT(170, 233, "a két szaggatott vonal közt negyed periódus van", MUT),
    "A sorrend mutatja az irányt. Egyetlen jelből ez nem derülne ki.");

  var FIG_GRAY = (function () {
    var s = "", W = 17, X0 = 62;
    [["bináris", function (i) { return i; }, 26], ["Gray", function (i) { return i ^ (i >> 1); }, 122]].forEach(function (q) {
      s += FT(8, q[2] + 38, q[0], BOLD, "start");
      for (var r = 0; r < 4; r++) for (var i = 0; i < 16; i++) {
        var on = q[1](i) >> (3 - r) & 1;
        s += '<rect x="' + (X0 + i * W) + '" y="' + (q[2] + r * 15) + '" width="' + W + '" height="15" style="fill:' + (on ? "var(--text)" : "var(--surface)") + ';stroke:var(--border);stroke-width:1"/>';
      }
      s += FL((X0 + 8 * W) + "," + (q[2] - 5) + " " + (X0 + 8 * W) + "," + (q[2] + 65), "var(--bad)", 3);
    });
    s += FT(X0 + 8 * W, 14, "7 | 8", BOLD) + FT(X0 + 8 * W, 108, "itt 4 bit vált egyszerre", "") + FT(X0 + 8 * W, 204, "itt 1 bit vált", "");
    return fig(212, "Négy gyűrű kiterítve, tizenhat pozíció. Bináris kódnál a hetes és nyolcas határán négy bit vált, Gray-kódnál egy", s, "Kiterített kódtárcsa: egy sor egy gyűrű, egy oszlop egy pozíció. A kitöltött mező 1, az üres 0.");
  })();

  // ---------------------------------------------------------------- simulator core
  // Actuator lag (1 s) + two 1 s lags, static gain 1; load = constant push at the plant input from t = LOAD_T.
  var TEND = 50, HS = 0.01, LOAD_T = 25, LOAD = -0.3;
  function simulate(kp, ki, kd, load) {
    var s = [0, 0, 0, 0], o = { y: [], p: [], i: [], d: [], u: [] }, n = Math.round(TEND / HS), k;
    function uu(q) { return kp * (1 - q[2]) + ki * q[3] - kd * (q[1] - q[2]); } // de/dt = −dy/dt, the target step itself is left out
    function f(q, L) { return [uu(q) - q[0], q[0] + L - q[1], q[1] - q[2], 1 - q[2]]; }
    function ad(q, a, c) { return [q[0] + c * a[0], q[1] + c * a[1], q[2] + c * a[2], q[3] + c * a[3]]; }
    for (k = 0; k <= n; k++) {
      if (k % 5 === 0) { o.y.push(s[2]); o.p.push(kp * (1 - s[2])); o.i.push(ki * s[3]); o.d.push(-kd * (s[1] - s[2])); o.u.push(uu(s)); }
      var L = load && k * HS >= LOAD_T - 1e-9 ? LOAD : 0, a = f(s, L), b = f(ad(s, a, HS / 2), L), c = f(ad(s, b, HS / 2), L), e = f(ad(s, c, HS), L);
      s = [0, 1, 2, 3].map(function (j) { return s[j] + HS / 6 * (a[j] + 2 * b[j] + 2 * c[j] + e[j]); });
    }
    return o; // one sample per 0.05 s
  }
  function measure(kp, ki, kd) { // step response without load
    var y = simulate(kp, ki, kd, false).y, F = ki > 0 ? 1 : kp / (1 + kp), a = 3 * (3 + kd) - (1 + kp), m = ki > 0 ? a * (1 + kp) - 9 * ki : a; // Routh
    if (ki > 0 && a <= 0) m = -1;
    var pk = 0, ip = 0, ts = 0;
    y.forEach(function (v, k) { if (v > pk) { pk = v; ip = k; } if (Math.abs(v - F) > 0.05 * F) ts = k; });
    var set = m > 1e-9 && F > 0 && ts * 0.05 < TEND - 1;
    return { F: F, grow: m < -1e-9, osc: Math.abs(m) <= 1e-9, stable: m > 1e-9, settled: set, ts: (ts + 1) * 0.05, pk: pk, tp: ip * 0.05, over: F > 0 && pk > F * 1.005 ? (pk / F - 1) * 100 : 0 };
  }

  var GAIN = { kp: ["P erősítés, kp", 12, 0.5], ki: ["I erősítés, ki", 3, 0.1], kd: ["D erősítés, kd", 6, 0.5] };
  var PCOL = { p: "var(--sig1)", i: "var(--sig2)", d: "var(--sig3)", u: "var(--text)" };
  var uid = 0;
  // cfg: {gains:["kp",…], presets:[[label,kp,ki,kd],…], start:index, goal:bool}
  function pidWidget(cfg) {
    return function (el, ctx) {
      var r = root(el), G = { kp: cfg.presets[cfg.start][1], ki: cfg.presets[cfg.start][2], kd: cfg.presets[cfg.start][3] }, load = false, t = TEND, raf = 0, last = 0, S, Q, SC, id = "t04clip" + (++uid);
      var parts = ["p"].concat(cfg.gains.indexOf("ki") >= 0 ? ["i"] : [], cfg.gains.indexOf("kd") >= 0 ? ["d"] : []);
      var one = parts.length === 1, z0 = 264, HB = one ? 0 : 50, YR = one ? 206 : 334, H = YR + (parts.length + (one ? 0 : 1)) * 26 + 10;
      r.appendChild(h("p", { class: "t04-lab", text: cfg.goal ? "Hangold be! Cél: túllövés legfeljebb 10 %, beállás legfeljebb 6 s, maradó hiba nélkül." : "Válassz beállítást, vagy állítsd az erősítést:" }));
      var pb = cfg.presets.map(function (p) { return btn(p[0], function () { touch(ctx); stop(); G = { kp: p[1], ki: p[2], kd: p[3] }; cfg.gains.forEach(function (g) { sl[g].set(G[g]); }); calc(); }); });
      r.appendChild(h("div", { class: pb.length === 4 ? "t04-four" : "t04-row" }, pb));
      var svg = sv("svg", { viewBox: "0 0 340 " + H, role: "img", "aria-label": "A pozíció időbeli alakulása a célhoz képest, alatta a tagok hozzájárulása" });
      r.appendChild(svg);
      var sT = slider(ctx, "Időpont", 0, TEND, 0.1, t, function (x) { return num(x, 1) + " s"; }, function (x) { stop(); t = x; draw(); });
      r.appendChild(sT.el);
      var bP = btn("", function () {
        touch(ctx);
        if (raf) stop();
        else if (ctx.reducedMotion) t = t >= TEND ? 0 : Math.min(TEND, Math.floor(t / 5 + 1.0001) * 5);
        else { if (t >= TEND) t = 0; raf = requestAnimationFrame(frame); }
        draw();
      });
      var bL = btn("Zavarás 25 s-tól", function () { touch(ctx); stop(); load = !load; calc(); });
      r.appendChild(row([bP, bL]));
      var sl = {};
      cfg.gains.forEach(function (g) { sl[g] = slider(ctx, GAIN[g][0], 0, GAIN[g][1], GAIN[g][2], G[g], function (x) { return num(x, 1); }, function (x) { stop(); G[g] = x; calc(); }); r.appendChild(sl[g].el); });
      var out = h("div", { class: "t04-box", "aria-live": "polite" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t04-note", text: "Jellegre helyes modell, nem egy valódi motor adatai. A cél 0 s-kor ugrik 0-ról 1-re. A motor rugószerű terhelés ellen dolgozik: a helyben tartáshoz is tartós jel kell, 1 egységnyi jel 1 egységnyi pozíciót tart meg. A motorvezérlő késve, 1 s-os időállandóval követi a jelet. A zavarás állandó, visszafelé ható erő." +
        (cfg.gains.indexOf("kd") >= 0 ? " Mérési zaj nincs benne, ezért a nagy kd zajerősítése itt nem látszik. A D tag rövid tüskéjét a cél ugrásakor kihagytuk." : "") + " A beállást akkor vesszük késznek, amikor a pozíció tartósan a végérték ±5 %-án belül marad." }));
      function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
      function frame(ts) {
        if (last) t = Math.min(TEND, t + (ts - last) / 1000 * 5);
        last = ts;
        if (t >= TEND) stop(); else raf = requestAnimationFrame(frame);
        draw();
      }
      function calc() {
        S = simulate(G.kp, G.ki, G.kd, load); Q = measure(G.kp, G.ki, G.kd);
        var m = 0; parts.concat(["u"]).forEach(function (p) { S[p].forEach(function (v) { m = Math.max(m, Math.abs(v)); }); });
        SC = [1, 2, 3, 5, 10, 15].filter(function (x) { return x >= m; })[0] || 15; // growing curves are cut at the edge
        draw(); report();
      }
      var X = function (s) { return 34 + s * 5.9; }, Y = function (v) { return 146 - v * 58; };
      function draw() {
        sT.set(Number(t.toFixed(1)));
        bP.textContent = ctx.reducedMotion ? (t >= TEND ? "Vissza az elejére" : "Lépés: +5 s") : raf ? "⏸ Szünet" : t >= TEND ? "▶ Lejátszás elölről" : t > 0 ? "▶ Folytatás" : "▶ Lejátszás";
        bL.textContent = load ? "Zavarás ki" : "Zavarás 25 s-tól"; press(bL, load);
        cfg.presets.forEach(function (p, k) { press(pb[k], G.kp === p[1] && G.ki === p[2] && G.kd === p[3]); });
        clear(svg);
        function L(d, c, w, e, par) { (par || svg).appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (w || 2) + ";stroke-linejoin:round;" + (e || "") })); }
        svg.appendChild(sv("defs", {}, [sv("clipPath", { id: id }, [sv("rect", { x: 34, y: 20, width: 296, height: 146 })]), sv("clipPath", { id: id + "b" }, [sv("rect", { x: 34, y: z0 - HB - 1, width: 296, height: 2 * HB + 2 })])]));
        var g = sv("g", { "clip-path": "url(#" + id + ")" }), g2 = sv("g", { "clip-path": "url(#" + id + "b)" });
        // --- response
        if (load) { svg.appendChild(sv("rect", { x: X(25), y: 20, width: X(50) - X(25), height: 146, style: "fill:var(--bad);opacity:.1" })); svg.appendChild(txt(328, 160, "zavarás alatt", "t04-bad", "end")); }
        L("M34 20 V166 H332", "var(--muted)", 2);
        [0, 0.5, 1, 1.5, 2].forEach(function (v) { if (v !== 1) L("M34 " + Y(v) + " H330", "var(--border)", 1); svg.appendChild(txt(29, Y(v) + 4, num(v, v % 1 ? 1 : 0), "t04-sm", "end")); });
        svg.appendChild(txt(4, 12, "pozíció", "t04-c4", "start"));
        L("M34 " + Y(1) + " H330", "var(--good)", 2, "stroke-dasharray:7 4"); svg.appendChild(Q.stable ? txt(334, 12, "szaggatott: cél = 1", "t04-good", "end") : txt(334, 12, Q.grow ? "gerjedés: növekvő lengés" : "gerjedés: a lengés nem hal el", "t04-bad", "end"));
        var n = S.y.length, k, d = "", d2 = "", at = Math.round(t / 0.05), cl = function (v) { return Math.max(-3, Math.min(5, v)); };
        for (k = 0; k < n; k += 2) d += (k ? " L" : "M") + X(k * 0.05).toFixed(1) + " " + Y(cl(S.y[k])).toFixed(1);
        for (k = 0; k <= at; k += (k + 2 <= at ? 2 : at - k || 1)) d2 += (k ? " L" : "M") + X(k * 0.05).toFixed(1) + " " + Y(cl(S.y[k])).toFixed(1);
        L(d, "var(--sig4)", 1.5, "opacity:.45", g); L(d2, "var(--sig4)", 3, "", g); svg.appendChild(g);
        if (Q.settled && !load) {
          var fin = 1 - Q.F, x = X(Q.ts);
          L("M" + x + " 166 V" + Y(Q.F), "var(--text)", 1.5, "stroke-dasharray:3 3");
          svg.appendChild(txt(x > 240 ? x - 5 : x + 5, 160, "beállt: " + num(Q.ts, 1) + " s", "t04-b", x > 240 ? "end" : "start"));
          if (Q.over >= 1) { L("M" + (X(Q.tp) + 9) + " " + Y(Q.pk) + " V" + Y(Q.F), "var(--warn)", 3); L("M" + (X(Q.tp) + 4) + " " + Y(Q.pk) + " h10", "var(--warn)", 2); L("M" + (X(Q.tp) + 4) + " " + Y(Q.F) + " h10", "var(--warn)", 2); svg.appendChild(txt(X(Q.tp) + 18, Math.max(33, Math.min(Y(Q.pk) + 4, Y(1) - 8)), "túllövés: " + num(Q.over, 0) + " %", "t04-b", "start")); }
          if (fin > 0.005) { L("M322 " + Y(1) + " V" + Y(Q.F), "var(--bad)", 5); svg.appendChild(txt(316, Y(Q.F) + 17, "maradó hiba: " + num(fin, 2), "t04-bad", "end")); }
        }
        for (k = 0; k <= 5; k++) svg.appendChild(txt(k === 5 ? 334 : X(k * 10), 182, k * 10 + (k === 5 ? " s" : ""), "t04-sm", k === 5 ? "end" : "middle"));
        var vy = S.y[at], inside = vy > -0.35 && vy < 2.15;
        L("M" + X(t) + " 20 V166", "var(--text)", 1.2, "opacity:.6");
        if (inside) svg.appendChild(sv("circle", { cx: X(t), cy: Y(vy), r: 5.5, style: "fill:var(--sig4);stroke:var(--surface);stroke-width:1.5" }));
        // --- contributions over time
        if (!one) {
          var Z = function (v) { return z0 - v / SC * HB; };
          L("M34 " + (z0 - HB) + " V" + (z0 + HB), "var(--muted)", 2); L("M34 " + z0 + " H330", "var(--muted)", 1);
          svg.appendChild(txt(29, z0 - HB + 9, "+" + SC, "t04-sm", "end")); svg.appendChild(txt(29, z0 + 4, "0", "t04-sm", "end")); svg.appendChild(txt(29, z0 + HB, "−" + SC, "t04-sm", "end"));
          parts.forEach(function (p) { var q = ""; for (k = 0; k < n; k += 2) q += (k ? " L" : "M") + X(k * 0.05).toFixed(1) + " " + Z(Math.max(-3 * SC, Math.min(3 * SC, S[p][k]))).toFixed(1); L(q, PCOL[p], 2.5, "", g2); });
          svg.appendChild(g2); svg.appendChild(txt(334, z0 - HB - 7, "a tagok jele az idő során", "t04-sm", "end"));
          L("M" + X(t) + " " + (z0 - HB) + " V" + (z0 + HB), "var(--text)", 1.2, "opacity:.6");
        }
        // --- bars at the chosen time
        var rows = one ? ["p"] : parts.concat(["u"]), cx = 160, bw = 100;
        svg.appendChild(txt(334, YR, "a jel a kiválasztott időpontban", "t04-sm", "end"));
        rows.forEach(function (p, j) {
          var y = YR + 20 + j * 26, v = S[p][at], w = Math.max(-bw, Math.min(bw, v / SC * bw));
          L("M" + cx + " " + (y - 11) + " V" + (y + 11), "var(--muted)", 1.5);
          svg.appendChild(sv("rect", { x: w < 0 ? cx + w : cx, y: y - 7, width: Math.abs(w), height: 14, style: "fill:" + PCOL[p] }));
          svg.appendChild(txt(4, y + 5, p === "u" ? "összeg" : p.toUpperCase() + " tag", p === "u" ? "t04-b" : { p: "t04-c1", i: "t04-c2", d: "t04-c3" }[p], "start"));
          svg.appendChild(txt(334, y + 5, Math.abs(v) > 99 ? (v > 0 ? "99 fölött" : "−99 alatt") : num(v, 2), "t04-b", "end"));
        });
      }
      function report() {
        clear(out);
        var ty = load && Q.stable ? 1 - (Q.F + (G.ki > 0 ? 0 : LOAD / (1 + G.kp))) : 1 - Q.F, tx = [];
        var there = load ? S.y.slice(-20).every(function (v) { return Math.abs(v - (1 - ty)) <= 0.05; }) : Q.settled; // is the curve near its final value in the last second?
        if (G.kp === 0 && G.ki === 0) tx.push(parts.indexOf("d") >= 0 ? "P és I tag nélkül nincs mi elindítsa a motort: állandó hibára a D tag 0-t ad." : "Nulla erősítésnél nincs beavatkozó jel, ezért semmi nem indítja el a motort.");
        else if (Q.grow) tx.push(["t04-no", "Gerjedés: a lengés egyre nagyobb. Valódi motornál ez tönkreteheti a berendezést. Csökkentsd az erősítést!"]);
        else if (Q.osc) tx.push(["t04-no", "Gerjedés határán: a lengés nem csillapodik."]);
        else {
          tx.push("Végérték" + (load ? " a zavarással" : "") + ": " + num(1 - ty, 2) + ". Maradó hiba: " + (ty > 0.005 ? num(ty, 2) : "nincs") + (there ? "" : ", de 50 s-ig még nem áll be oda") + ".");
          tx.push((load ? "Az induláskor: t" : "T") + "úllövés: " + (Q.over >= 1 ? num(Q.over, 0) + " %" : "nincs számottevő") + ". Beállási idő: " + (Q.settled ? num(Q.ts, 1) + " s" : "50 s-nál több") + ".");
          if (!load && G.ki === 0) tx.push("P taggal a végérték kp / (1 + kp) = " + num(G.kp, 1) + " / " + num(1 + G.kp, 1) + " = " + num(Q.F, 2) + ".");
          if (load) tx.push(G.ki > 0 ? "Az I tag addig növeli a jelet, amíg a zavarást is ellensúlyozza: a pozíció visszatér a célhoz." : "A zavarás tovább növelte a maradó hibát, mert I tag nélkül semmi nem gyűjti össze.");
        }
        if (cfg.goal) { var ok = Q.settled && Q.over <= 10 && Q.ts <= 6 && G.ki > 0; tx.push([ok ? "t04-ok" : "t04-no", ok ? "✓ Mindhárom feltétel teljesül." : "Még nem jó: " + [Q.over > 10 || !Q.stable ? "túllövés" : "", !Q.settled || Q.ts > 6 ? "beállási idő" : "", G.ki > 0 ? "" : "maradó hiba"].filter(Boolean).join(", ") + "."]); }
        tx.forEach(function (x) { out.appendChild(typeof x === "string" ? h("p", { text: x }) : h("p", { class: x[0], text: x[1] })); });
      }
      calc();
      return stop;
    };
  }

  // ---------------------------------------------------------------- widget: one error curve, three questions
  function errAt(t) { return 1 + 7 * Math.exp(-t / 1.6) + 3.2 * Math.exp(-(t - 6) * (t - 6) / 0.35); } // example curve, degrees
  function errSlope(t) { return -7 / 1.6 * Math.exp(-t / 1.6) - 3.2 * 2 * (t - 6) / 0.35 * Math.exp(-(t - 6) * (t - 6) / 0.35); }
  function errSum(t) { var n = 400, s = 0, k; for (k = 0; k < n; k++) s += errAt((k + 0.5) * t / n); return s * t / n; }
  function errorWidget(el, ctx) {
    var r = root(el), t = 1, raf = 0, last = 0, SP = [[0.5, "Indulás után"], [3, "Közel a célhoz"], [5.6, "Lökés közben"], [9.5, "Jóval később"]];
    r.appendChild(h("p", { class: "t04-lab", text: "Mozgasd a „most” vonalat a hiba görbéjén!" }));
    var pb = SP.map(function (p) { return btn(p[1], function () { touch(ctx); stop(); t = p[0]; draw(); }); });
    r.appendChild(h("div", { class: "t04-cols" }, pb));
    var svg = sv("svg", { viewBox: "0 0 340 226", role: "img", "aria-label": "A hiba az idő függvényében. P: a görbe magassága most, I: a görbe alatti terület eddig, D: a görbe meredeksége most" });
    r.appendChild(svg);
    var sT = slider(ctx, "Most", 0, 10, 0.1, t, function (x) { return num(x, 1) + " s"; }, function (x) { stop(); t = x; draw(); });
    r.appendChild(sT.el);
    var bP = btn("", function () {
      touch(ctx);
      if (raf) stop();
      else if (ctx.reducedMotion) t = t >= 10 ? 0 : Math.min(10, Math.floor(t + 1.0001));
      else { if (t >= 10) t = 0; raf = requestAnimationFrame(frame); }
      draw();
    });
    r.appendChild(row([bP]));
    var out = h("div", { class: "t04-box", "aria-live": "off" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t04-note", text: "Példagörbe: egy kar 8 fokkal a cél előtt indul, 6 s körül valaki meglöki. A halvány rész a „most” utáni idő: azt a szabályozó még nem ismeri." }));
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
    function frame(ts) { if (last) t = Math.min(10, t + (ts - last) / 1000); last = ts; if (t >= 10) stop(); else raf = requestAnimationFrame(frame); draw(); }
    function draw() {
      var X = function (s) { return 34 + s * 29; }, Y = function (v) { return 186 - v * 19; }, k, e = errAt(t), m = errSlope(t), s = errSum(t), d = "", f = "", a = "M" + X(0) + " " + Y(0);
      sT.set(Number(t.toFixed(1)));
      SP.forEach(function (p, i) { press(pb[i], Math.abs(p[0] - t) < 0.01); });
      bP.textContent = ctx.reducedMotion ? (t >= 10 ? "Vissza az elejére" : "Lépés: +1 s") : raf ? "⏸ Szünet" : t >= 10 ? "▶ Lejátszás elölről" : t > 0 ? "▶ Folytatás" : "▶ Lejátszás";
      clear(svg);
      function L(q, c, w, x) { svg.appendChild(sv("path", { d: q, style: "fill:none;stroke:" + c + ";stroke-width:" + w + ";" + (x || "") })); }
      for (k = 0; k <= 200; k++) { var u = k * 0.05; f += (k ? " L" : "M") + X(u) + " " + Y(errAt(u)).toFixed(1); }
      for (k = 0; k <= 100; k++) { var v = k * t / 100; d += (k ? " L" : "M") + X(v).toFixed(1) + " " + Y(errAt(v)).toFixed(1); a += " L" + X(v).toFixed(1) + " " + Y(errAt(v)).toFixed(1); }
      svg.appendChild(sv("path", { d: a + " L" + X(t) + " " + Y(0) + " Z", style: "fill:var(--sig2);opacity:.28" }));
      L(f, "var(--text)", 1.5, "opacity:.35"); L(d, "var(--text)", 3);
      L("M34 22 V186 H332", "var(--muted)", 2);
      [0, 2, 4, 6, 8].forEach(function (q) { svg.appendChild(txt(28, Y(q) + 4, String(q), "t04-sm", "end")); });
      [0, 2, 4, 6, 8, 10].forEach(function (q) { svg.appendChild(txt(q === 10 ? 336 : X(q), 202, q + (q === 10 ? " s" : ""), "t04-sm", q === 10 ? "end" : "middle")); });
      svg.appendChild(txt(4, 12, "hiba (fok)", "t04-b", "start"));
      L("M" + X(t) + " " + Y(0) + " V" + Y(e), "var(--sig1)", 5);
      var l = 34 / Math.sqrt(29 * 29 + 19 * 19 * m * m); // tangent of constant drawn length
      L("M" + (X(t) - l * 29) + " " + (Y(e) + l * 19 * m) + " L" + (X(t) + l * 29) + " " + (Y(e) - l * 19 * m), "var(--sig3)", 4);
      svg.appendChild(sv("circle", { cx: X(t), cy: Y(e), r: 5, style: "fill:var(--text);stroke:var(--surface);stroke-width:1.5" }));
      svg.appendChild(txt(110, 34, "P: magasság", "t04-c1", "start")); svg.appendChild(txt(110, 52, "I: beszínezett terület", "t04-c2", "start")); svg.appendChild(txt(110, 70, "D: a vonal meredeksége", "t04-c3", "start"));
      svg.appendChild(txt(X(t) > 300 ? 336 : X(t), 220, "most", "t04-b", X(t) > 300 ? "end" : "middle"));
      clear(out);
      function ln(c, a1, b1) { out.appendChild(h("p", {}, [h("strong", { style: "color:var(--sig" + c + ")", text: a1 }), " " + b1])); }
      ln(1, "P:", "a hiba most " + num(e, 1) + " fok. " + (e > 3 ? "Nagy, ezért erősen hajt." : e > 1.3 ? "Kisebb, ezért gyengébben hajt." : "Kicsi, a P már alig hajt."));
      ln(2, "I:", "eddig összegyűlt " + num(s, 1) + " (fok · másodperc). " + (t > 8.5 ? "A kis hiba is gyűlik, ezért az I tovább növeli a jelet." : "Amíg a hiba pozitív, ez nő."));
      ln(3, "D:", Math.abs(m) < 0.15 ? "a hiba alig változik, a D szinte 0." : "a hiba másodpercenként " + num(Math.abs(m), 1) + " fokkal " + (m < 0 ? "csökken. A D fékez." : "nő. A D rásegít."));
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: walk round the block diagram
  var WALK = [
    ["ref", "Célérték (alapjel)", "Ide szeretnénk jutni. A példában a kar célpozíciója 90°.", ["90°", 295, 69, "middle"]],
    ["diff", "Különbségképző", "Kivonja a célértékből a mért értéket: 90° − 60° = 30°. A mínuszjel a negatív visszacsatolás."],
    ["err", "Hiba (rendelkező jel)", "e = cél − tényleges = 30°. Ez a jel mondja meg, merre és mennyit kell még menni. Mindhárom ág ezt kapja.", ["30°", 216, 70, "start"]],
    ["p", "P ág: arányos", "A mostani hibát szorozza: 0,1 V/fok · 30 fok = 3 V."],
    ["i", "I ág: integráló", "Az eddig összegyűlt hibát szorozza. Ez most 20 fok · s: 0,05 · 20 = 1 V."],
    ["d", "D ág: differenciáló", "A hiba változásának sebességét szorozza. A hiba most másodpercenként 10 fokkal csökken: 0,1 · (−10) = −1 V. Fékez."],
    ["sum", "Összegző", "Összeadja a három ágat: 3 + 1 − 1 = 3 V."],
    ["u", "Beavatkozó jel (U)", "A szabályozó kimenete, a példában 3 V. Az előjele az irányt, a nagysága az erőt adja.", ["3 V", 200, 211, "end"]],
    ["act", "Beavatkozó szerv", "A motorvezérlő. A gyenge jelből akkora teljesítményt ad, amely a motort meg tudja hajtani."],
    ["plant", "Szabályozott szakasz", "Az, amit irányítunk: a motor és a rákötött terhelés. A kar elfordul."],
    ["dist", "Zavarás", "Külső hatás, amelyet nem mi adunk: például valaki nyomja a kart. A szakaszra hat, és eltéríti."],
    ["out", "Szabályozott jellemző", "Az a mennyiség, amelyet a célon akarunk tartani: a pozíció. A példában a kar 60°-ról 63°-ra jutott.", ["63°", 200, 350, "end"]],
    ["sens", "Érzékelő", "Megméri a pozíciót, például potenciométerrel vagy jeladóval. Az eredmény 63°."],
    ["fb", "Ellenőrző jel (visszacsatolás)", "A mért érték visszatér a különbségképzőhöz. Az új hiba 90° − 63° = 27°, és a kör újraindul.", ["63°", 52, 64, "start"]]
  ];
  function blockWidget(el, ctx) {
    var r = root(el), i = 0, tm = 0;
    r.appendChild(h("style", { text: ".t04w g[data-k]{opacity:.55;transition:opacity .2s}.t04w g[data-k].on{opacity:1}.t04w g[data-k].now{opacity:1}.t04w g[data-k].now rect,.t04w g[data-k].now circle{fill:var(--soft)!important;stroke-width:4!important}.t04w g[data-k].now polyline{stroke-width:4!important}" + (ctx.reducedMotion ? ".t04w g[data-k]{transition:none}" : "") }));
    r.appendChild(h("p", { class: "t04-lab", text: "Kövesd végig a jelet! A példában a kar 60°-on áll, a cél 90°." }));
    var svg = sv("svg", { viewBox: "0 0 340 398", role: "img", "aria-label": "PID-szabályozó blokkvázlata, a kiemelt elem magyarázata alul olvasható" });
    svg.innerHTML = blockSvg();
    r.appendChild(svg);
    var vals = sv("g", { transform: "translate(0,18)" }); svg.appendChild(vals);
    var out = h("div", { class: "t04-box", "aria-live": "polite", style: "min-height:118px" });
    r.appendChild(out);
    var bB = btn("← Vissza", function () { touch(ctx); stop(); i--; draw(); }), bN = btn("Tovább →", function () { touch(ctx); stop(); i++; draw(); }), bP = btn("", function () {
      touch(ctx);
      if (tm) stop(); else { if (i >= WALK.length - 1) i = 0; tm = setInterval(function () { i++; if (i >= WALK.length - 1) stop(); draw(); }, 2600); }
      draw();
    });
    r.appendChild(row([bB, bN, ctx.reducedMotion ? null : bP, btn("↺ Az elejére", function () { touch(ctx); stop(); i = 0; draw(); })].filter(Boolean)));
    r.appendChild(h("p", { class: "t04-note", text: "A számok példaértékek, a három erősítés is." }));
    function stop() { clearInterval(tm); tm = 0; }
    function draw() {
      WALK.forEach(function (w, k) { svg.querySelector('[data-k="' + w[0] + '"]').setAttribute("class", k === i ? "now" : k < i ? "on" : ""); });
      clear(vals);
      WALK.forEach(function (w, k) { if (k <= i && w[3]) vals.appendChild(txt(w[3][1], w[3][2], w[3][0], "t04-val", w[3][3])); });
      clear(out);
      addKids(out, [h("p", { class: "t04-lab", style: "margin-top:0", text: (i + 1) + " / " + WALK.length + ". " + WALK[i][1] }), h("p", { text: WALK[i][2] })]);
      bB.disabled = i === 0; bN.disabled = i === WALK.length - 1;
      bP.textContent = tm ? "⏸ Szünet" : i >= WALK.length - 1 ? "▶ Lejátszás elölről" : i ? "▶ Folytatás" : "▶ Lejátszás";
    }
    draw();
    return stop;
  }

  // ---------------------------------------------------------------- widget: servo, analog and digital view
  // One encoder count = 5°, working range 0..270°, 5 V over the range. Constant motor speed, exact stop (no overshoot).
  var DEG = 5, RANGE = 270, TICK = 1 / 120, SPEED = 45;
  function servoWidget(first) {
    return function (el, ctx) {
      var r = root(el), view = first, th = 90, tg = 180, homed = true, homing = false, push = 0, raf = 0, last = 0, acc = 0, hist = [], paused = !!ctx.reducedMotion, c = th / DEG, base = 0, k;
      for (k = 0; k < 150; k++) hist.push(th);
      r.appendChild(h("p", { class: "t04-lab", text: "Állíts be célpozíciót, lökd meg a tengelyt, vagy kapcsold ki-be a tápot!" }));
      var bv = [["a", "Analóg"], ["d", "Digitális"]].map(function (v) { return btn(v[1], function () { touch(ctx); view = v[0]; go(); }); });
      r.appendChild(h("div", { class: "t04-cols" }, bv));
      var svg = sv("svg", { viewBox: "0 0 340 318", role: "img", "aria-label": "A célpozíció és a tengely állása két számlapon, alatta a szervo belső jelei" });
      r.appendChild(svg);
      var sT = slider(ctx, "Célpozíció", 0, RANGE, DEG, tg, function (x) { return x + "°"; }, function (x) { tg = x; go(); });
      r.appendChild(sT.el);
      var bPush = btn("Meglököm a tengelyt", function () { touch(ctx); push = th + 40 <= RANGE ? 40 : -40; if (ctx.reducedMotion) while (push) tick(); go(); });
      var bPow = btn("Táp ki-be", function () { touch(ctx); homed = false; homing = false; base = c; push = 0; go(); });
      var bHome = btn("Referenciapont keresése", function () { touch(ctx); homing = true; go(); });
      var bPl = btn("", function () { touch(ctx); if (ctx.reducedMotion) { var n = 0; while (moving() && n++ < 5000) tick(); } else paused = !paused; go(); });
      var bSt = btn("Lépés", function () { touch(ctx); paused = true; var a = th, n = 0; while (moving() && Math.abs(th - a) < DEG - 1e-6 && n++ < 200) tick(); go(); });
      r.appendChild(row([bPush, bPow, bHome])); r.appendChild(row([bPl, bSt]));
      var out = h("div", { class: "t04-box", "aria-live": "off" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t04-note", text: "Modell: a motor egyenletes sebességgel jár és pontosan megáll, a túllövést a PID-ábrák mutatják. Példaértékek: 0–270°-os tartomány, 0–5 V, egy impulzus 5°. A számláló csak teljes impulzust lát, ezért a digitális nézet 5°-nál kisebb eltérést nem vesz észre. A két nézet ugyanazt a szervót mutatja kétféle belső megoldással." }));
      // The counter changes when the shaft reaches the next 5° mark in either direction, so it cannot flicker on a boundary.
      function count() { while (th >= (c + 1) * DEG - 1e-6) c++; while (th <= (c - 1) * DEG + 1e-6) c--; }
      function dir() { // −1, 0, +1: what the motor does now
        if (push) return 0;
        if (view === "d") return !homed ? (homing ? -1 : 0) : Math.sign(tg / DEG - c); // only the two numbers decide
        return Math.abs(tg - th) < 1e-6 ? 0 : tg > th ? 1 : -1;
      }
      function moving() { return !!push || dir() !== 0; }
      function tick() {
        var v = SPEED * TICK, d;
        if (push) { d = Math.min(Math.abs(push), 3 * v) * (push > 0 ? 1 : -1); th += d; push -= d; if (Math.abs(push) < 1e-6) push = 0; }
        else if (view === "d" && !homed) { th = Math.max(0, th - v); if (th === 0) { homed = true; homing = false; c = 0; } }
        else { d = tg - th; th += Math.abs(d) <= v ? d : d > 0 ? v : -v; }
        count();
        hist.push(th); hist.shift();
      }
      function go() { if (view === "a" && homing) homing = false; draw(); if (!raf && !paused && moving()) { last = 0; raf = requestAnimationFrame(frame); } }
      function frame(ts) {
        raf = 0;
        if (paused) return;
        acc += last ? Math.min(0.1, (ts - last) / 1000) : TICK; last = ts;
        while (acc >= TICK) { if (moving()) tick(); acc -= TICK; }
        draw();
        if (moving()) raf = requestAnimationFrame(frame); else acc = 0;
      }
      function stop() { cancelAnimationFrame(raf); raf = 0; }
      function L(d, c, w, e) { svg.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (w || 2) + ";" + (e || "") })); }
      function R(x, y, w, hh, c, f) { svg.appendChild(sv("rect", { x: x, y: y, width: Math.max(0, w), height: hh, rx: 5, style: "fill:" + (f || "var(--surface)") + ";stroke:" + c + ";stroke-width:2" })); }
      function dial(cx, a, c, name, val) {
        var q = function (d, rr) { var z = (d - 225) * Math.PI / 180; return (cx + rr * Math.cos(z)).toFixed(1) + " " + (66 + rr * Math.sin(z)).toFixed(1); }; // 0° lower left, 270° lower right
        L("M" + q(0, 40) + " A40 40 0 1 1 " + q(270, 40), "var(--muted)", 3);
        [0, 90, 180, 270].forEach(function (d) { L("M" + q(d, 36) + " L" + q(d, 44), "var(--muted)", 2); });
        L("M" + cx + " 66 L" + q(a, 33), c, 6, "stroke-linecap:round"); svg.appendChild(sv("circle", { cx: cx, cy: 66, r: 6, style: "fill:" + c }));
        svg.appendChild(txt(cx, 14, name, "t04-b")); svg.appendChild(txt(cx, 116, val, "t04-b"));
      }
      function bin(n) { var s = n.toString(2); while (s.length < 6) s = "0" + s; return s; }
      function lamps(y, items) { items.forEach(function (q, i) { var x = 6 + i * 111; R(x, y, 106, 40, q[2] ? "var(--good)" : "var(--border)", q[2] ? "var(--soft)" : "var(--surface)"); svg.appendChild(txt(x + 53, y + 17, q[0], q[2] ? "t04-good" : "t04-sm")); svg.appendChild(txt(x + 53, y + 33, q[1], q[2] ? "t04-good" : "t04-sm")); }); }
      function draw() {
        var D = dir(), dig = view === "d", bad = dig && !homed, m = moving();
        sT.set(tg); press(bv[0], !dig); press(bv[1], dig);
        bHome.style.display = dig ? "" : "none"; bHome.disabled = homed || homing;
        bPl.textContent = ctx.reducedMotion ? "Ugrás a végére" : paused ? "▶ Futtatás" : "⏸ Szünet"; bPl.disabled = !m && !(paused && !ctx.reducedMotion); bSt.disabled = !m;
        clear(svg);
        dial(76, tg, "var(--sig1)", "célpozíció", tg + "°"); dial(264, th, "var(--sig4)", "tengely (tényleges)", num(th, 0) + "°");
        svg.appendChild(txt(170, 58, push ? "lökés" : D > 0 ? "előre" : D < 0 ? "hátra" : "áll", push ? "t04-bad" : "t04-b")); svg.appendChild(txt(170, 78, push ? "!" : D > 0 ? "→" : D < 0 ? "←" : "■", "t04-b"));
        L("M6 128 H334", "var(--border)", 2);
        if (!dig) {
          var vt = tg / RANGE * 5, va = th / RANGE * 5;
          [["célfeszültség", vt, "var(--sig1)", "t04-c1", 150], ["a tengely potenciométerének feszültsége", va, "var(--sig4)", "t04-c4", 200]].forEach(function (q) {
            svg.appendChild(txt(6, q[4], q[0], q[3], "start")); R(6, q[4] + 7, 260, 16, "var(--muted)"); svg.appendChild(sv("rect", { x: 7, y: q[4] + 8, width: 258 * q[1] / 5, height: 14, style: "fill:" + q[2] })); svg.appendChild(txt(334, q[4] + 20, num(q[1], 2) + " V", "t04-b", "end"));
          });
          svg.appendChild(txt(6, 252, "komparátor kimenete:", "t04-b", "start"));
          var s = tg - th;
          lamps(260, [["HÁTRA", "cél kisebb", s < -1e-6], ["STOP", "egyenlő", Math.abs(s) <= 1e-6], ["ELŐRE", "cél nagyobb", s > 1e-6]]);
        } else {
          var P = function (sh, y) { var d = "", o = null; hist.forEach(function (a, j) { var f = a / DEG - sh; f -= Math.floor(f + 1e-9); var v = f < 0.5 ? y - 18 : y, x = 56 + j * 1.86; d += j ? (v !== o ? " H" + x.toFixed(1) + " V" + v : "") : "M" + x + " " + v; o = v; }); return d + " H334"; };
          svg.appendChild(txt(6, 161, "1. jel", "t04-c4", "start")); L(P(0, 166), "var(--sig4)", 2);
          svg.appendChild(txt(6, 190, "2. jel", "t04-c2", "start")); L(P(0.25, 195), "var(--sig2)", 2);
          svg.appendChild(txt(334, 140, "a jeladó jelei; jobbra: most", "t04-sm", "end"));
          var A = homed ? c : c - base, B = tg / DEG;
          R(6, 204, 160, 46, bad ? "var(--bad)" : "var(--sig4)"); svg.appendChild(txt(86, 222, "A: számláló", "t04-b")); svg.appendChild(txt(86, 241, bad ? num(A, 0) + " (nem érvényes)" : A + " = " + bin(A), bad ? "t04-bad" : "t04-b"));
          R(174, 204, 160, 46, "var(--sig1)"); svg.appendChild(txt(254, 222, "B: célpozíció", "t04-b")); svg.appendChild(txt(254, 241, B + " = " + bin(B), "t04-b"));
          lamps(262, [["A > B", "hátra", !bad && A > B], ["A = B", "stop", !bad && A === B], ["A < B", "előre", !bad && A < B]]);
        }
        clear(out);
        var msg;
        if (push) msg = dig ? "Külső erő forgatja a tengelyt. A jeladó ezt is számolja." : "Külső erő forgatja a tengelyt, és vele a potenciométert is.";
        else if (bad && homing) msg = "A motor hátrafelé keresi a referenciapontot. Amikor odaér, a számláló nullázódik.";
        else if (bad) msg = "Bekapcsolás után a számláló 0-ról indul, de a tengely nem biztos, hogy ott áll: most " + num(th, 0) + "°-on van. Amíg nincs meg a referenciapont, a szám nem jelent pozíciót, ezért a motor nem indul a cél felé.";
        else if (D) msg = (D > 0 ? "A cél nagyobb a tényleges pozíciónál" : "A cél kisebb a tényleges pozíciónál") + ", a motor " + (D > 0 ? "előre" : "hátra") + " forog.";
        else msg = dig ? "A két szám egyenlő, a motor áll. Ha elmozdítják, a számláló értéke eltér, és a motor visszaviszi a tengelyt." : "A két feszültség egyenlő, a motor áll. Ha elmozdítják, a feszültség eltér, és a motor visszaviszi a tengelyt.";
        out.appendChild(h("p", { text: msg }));
        if (paused && m && !ctx.reducedMotion) out.appendChild(h("p", { class: "t04-note", text: "A mozgás szünetel. Folytatás: Futtatás vagy Lépés." }));
        if (!dig && !homed) out.appendChild(h("p", { class: "t04-ok", text: "Táp ki-be után is azonnal tudja, hol áll: a potenciométer feszültsége megadja a pozíciót." }));
      }
      if (first === "d") homed = false;
      base = c;
      go();
      return stop;
    };
  }

  // ---------------------------------------------------------------- widget: hobby servo pulse width
  function pwmWidget(el, ctx) {
    var r = root(el), w = 1.5, PR = [[0.5, "−90°"], [1, "−45°"], [1.5, "0°"], [2.5, "+90°"]];
    r.appendChild(h("p", { class: "t04-lab", text: "Változtasd az impulzus szélességét, és figyeld a kart!" }));
    var pb = PR.map(function (p) { return btn(p[1], function () { touch(ctx); w = p[0]; s.set(w); draw(); }); });
    r.appendChild(h("div", { class: "t04-four" }, pb));
    var svg = sv("svg", { viewBox: "0 0 340 330", role: "img", "aria-label": "Szervokar állása, alatta a húsz milliszekundumos periódusú jel és nagyított eleje" });
    r.appendChild(svg);
    var s = slider(ctx, "Impulzusszélesség", 0.5, 2.5, 0.05, w, function (x) { return num(x, 2) + " ms"; }, function (x) { w = x; draw(); });
    r.appendChild(s.el);
    var out = h("div", { class: "t04-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t04-note", text: "Középállásnak a 0°-ot vesszük. Ha a tartományt 0-tól 180°-ig számozzuk, 0,5 ms = 0°, 1,5 ms = 90°, 2,5 ms = 180°. Az ábra a kar beállt helyzetét mutatja, a mozgás idejét nem." }));
    function L(d, c, ww, e) { svg.appendChild(sv("path", { d: d, style: "fill:none;stroke:" + c + ";stroke-width:" + (ww || 2) + ";" + (e || "") })); }
    function draw() {
      var a = (w - 1.5) * 90, z = (a - 90) * Math.PI / 180, cx = 170, cy = 100;
      PR.forEach(function (p, i) { press(pb[i], Math.abs(p[0] - w) < 1e-9); });
      clear(svg);
      L("M88 100 A82 82 0 0 1 252 100", "var(--border)", 2);
      [[-90, 40, 104, "−90°", "middle"], [0, 170, 12, "0°", "middle"], [90, 300, 104, "+90°", "middle"]].forEach(function (q) { var y = (q[0] - 90) * Math.PI / 180; L("M" + (cx + 76 * Math.cos(y)) + " " + (cy + 76 * Math.sin(y)) + " L" + (cx + 88 * Math.cos(y)) + " " + (cy + 88 * Math.sin(y)), "var(--muted)", 2); });
      svg.appendChild(txt(76, 104, "−90°", "t04-sm", "end")); svg.appendChild(txt(188, 14, "0°", "t04-sm", "start")); svg.appendChild(txt(264, 104, "+90°", "t04-sm", "start"));
      svg.appendChild(sv("rect", { x: 130, y: 88, width: 80, height: 50, rx: 6, style: "fill:var(--soft);stroke:var(--text);stroke-width:2" }));
      L("M" + cx + " " + cy + " L" + (cx + 66 * Math.cos(z)).toFixed(1) + " " + (cy + 66 * Math.sin(z)).toFixed(1), "var(--sig4)", 10, "stroke-linecap:round");
      svg.appendChild(sv("circle", { cx: cx, cy: cy, r: 7, style: "fill:var(--surface);stroke:var(--text);stroke-width:2" }));
      svg.appendChild(txt(170, 131, (a > 0.01 ? "+" : "") + num(a, 1).replace(",0", "") + "°", "t04-b"));
      // full period
      var X = function (ms) { return 12 + ms * 14.4; };
      svg.appendChild(txt(6, 160, "a teljes jel (méretarányos)", "t04-b", "start"));
      L("M12 200 V172 H" + X(w) + " V200 H" + X(20) + " V172 H" + X(20 + w) + " V200 H334", "var(--sig1)", 2.5);
      L("M12 206 V214 H" + X(20) + " V206", "var(--muted)", 2); svg.appendChild(txt(156, 229, "periódusidő: 20 ms, állandó", "t04-sm"));
      // zoom
      var Z = function (ms) { return 12 + ms * 106; };
      svg.appendChild(txt(6, 252, "az első 3 ms nagyítva", "t04-b", "start"));
      svg.appendChild(sv("rect", { x: Z(0.5), y: 262, width: Z(2.5) - Z(0.5), height: 38, style: "fill:var(--soft)" }));
      L("M12 300 V266 H" + Z(w) + " V300 H330", "var(--sig1)", 3);
      L("M12 300 H330", "var(--muted)", 1);
      [0, 0.5, 1.5, 2.5].forEach(function (q) { L("M" + Z(q) + " 300 v5", "var(--muted)", 2); svg.appendChild(txt(q ? Z(q) : 6, 319, q ? num(q, 1) + (q === 2.5 ? " ms" : "") : "0", "t04-sm", q ? "middle" : "start")); });
      svg.appendChild(txt(334, 252, "sáv: itt végződhet az impulzus", "t04-sm", "end"));
      clear(out);
      addKids(out, [h("p", {}, ["Impulzus: ", h("strong", { text: num(w, 2) + " ms" }), " → a kar célpozíciója ", h("strong", { text: (a > 0.01 ? "+" : "") + num(a, 1).replace(",0", "") + "°" }), "."]),
        h("p", { text: "Kitöltési tényező: " + num(w, 2) + " ms / 20 ms = " + num(w * 5, 2).replace(/,?0+$/, "") + " %. A periódus többi részében a jel alacsony." })]);
    }
    draw();
  }

  var KP = "k<sub>p</sub>", KI = "k<sub>i</sub>", KD = "k<sub>d</sub>";

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var T = D.T, BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    var motor = { id: "motor", name: "motor", g: "part", w: 40, h: 40, rots: [0], solid: true, node: true, draw: function () { return '<circle r="20" style="' + SF + '"/>' + T(0, 5, "M", BO + ";font-size:15px"); } };
    function hits(b, list) { return list.filter(function (e) { return e[0] && e[1] && b.arrows().some(function (a) { return a[0] === e[0] && a[1] === e[1]; }); }).length; }
    // Two identical parts with different roles: take the assignment that fits the arrows better.
    function roles(b, list, make) { if (list.length < 2) return list; return hits(b, make(list[1], list[0])) > hits(b, make(list[0], list[1])) ? [list[1], list[0]] : list; }

    // ---- 1. PID block diagram
    var circle = { id: "sum", name: "különbségképző vagy összegző kör", g: "part", w: 40, h: 40, rots: [0], solid: true, node: true, draw: function () { return '<circle r="20" style="' + SF + '"/>'; } };
    var pid = {
      id: "pid", title: "PID-szabályozó", w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel a PID-szabályozó teljes blokkvázlatát nyilakkal, a külső hatással együtt! Írd oda a hiba, a beavatkozó jel és az ellenőrző jel nevét, az előjeleket a visszacsatolásnál, és hogy melyik tag melyik időre figyel!",
      parts: [D.node("ref", "célérték", 80), circle, D.node("P", "P", 60), D.node("I", "I", 60), D.node("D", "D", 60), D.node("act", ["beavatkozó", "szerv"], 100), D.node("plant", ["szabályozott", "szakasz"], 100), D.node("sens", "érzékelő", 80), D.node("dist", "zavarás", 80),
        D.node("comp", "komparátor", 100), D.node("cnt", "számláló", 80), D.node("psu", "tápegység", 80), D.node("mem", "memória", 80),
        D.label("plus", "+"), D.label("minus", "−"), D.label("e", "hiba"), D.label("u", "beavatkozó jel"), D.label("y", "ellenőrző jel"), D.label("clk", "órajel"), D.label("nul", "nullimpulzus"),
        D.label("now", "jelen"), D.label("past", "múlt"), D.label("fut", "jövő")],
      check: function (b) {
        b.foreign({ comp: "A komparátor csak azt mondja meg, melyik a nagyobb. A PID a hiba nagyságával is számol.", cnt: "A számláló a digitális szervo helyzetmérésének része.", psu: "A tápegység nem jelet visz, a blokkvázlatban nincs helye.", mem: "A múltat az I tag összegzi, külön memória nem kell a vázlatba.", clk: "Órajel nincs a vázlaton.", nul: "A nullimpulzus az inkrementális jeladóé." });
        function one(t, m) { return b.need(t, 1, m)[0]; }
        var ref = one("ref", "Hiányzik, amihez a mért értéket hasonlítjuk."), P = one("P", "Hiányzik egy tag."), I = one("I", "Hiányzik egy tag."), Dd = one("D", "Hiányzik egy tag."),
          act = one("act", "Hiányzik, ami a jelből teljesítményt ad."), plant = one("plant", "Hiányzik, amit irányítunk."), sens = one("sens", "Hiányzik, ami a visszacsatolt értéket méri."), dist = one("dist", "Hiányzik a külső hatás.");
        var J = b.need("sum", 2, "Két kör kell: ahol a hiba keletkezik, és ahol a tagok összeadódnak.");
        function edges(a, z) {
          return [[ref, a, "A célérték a különbségképzőbe megy."], [sens, a, "Az érzékelő jele a különbségképzőbe tér vissza: ez a visszacsatolás."],
            [a, P, "Mindhárom tag ugyanazt a hibát kapja."], [a, I, "Mindhárom tag ugyanazt a hibát kapja."], [a, Dd, "Mindhárom tag ugyanazt a hibát kapja."],
            [P, z, "A tagok kimenete összeadódik."], [I, z, "A tagok kimenete összeadódik."], [Dd, z, "A tagok kimenete összeadódik."],
            [z, act, "Az összeg a beavatkozó szervbe megy."], [act, plant, "A beavatkozó szerv hajtja a szabályozott szakaszt."], [plant, sens, "Az érzékelő a szabályozott szakasz kimenetét méri."], [dist, plant, "A zavarás a szabályozott szakaszra hat."]];
        }
        J = roles(b, J, edges);
        var A = J[0], Z = J[1];
        if (A || Z) b.flow(edges(A || null, Z || null));
        var arr = b.arrows();
        function id(from, to) { return arr.filter(function (e) { return e[0] === from && to.indexOf(e[1]) >= 0; }).map(function (e) { return e[2]; }); }
        [["e", id(A, [P, I, Dd]), "A hiba a különbségképző kimenete, ez megy a három tagba."], ["u", id(Z, [act]), "A beavatkozó jel a három tag összege, a beavatkozó szerv kapja."], ["y", id(sens, [A]), "Az ellenőrző jel az érzékelőtől a különbségképzőhöz tér vissza."]].forEach(function (x) {
          var p = b.need(x[0], 1, "Hiányzik egy jel neve.")[0];
          if (!p || !x[1].length) return;
          var own = Math.min.apply(null, x[1].map(function (w) { return b.toWire(p, w); })), any = Math.min.apply(null, arr.filter(function (e) { return !b.issues.some(function (q) { return q.ids.indexOf(e[2]) >= 0; }); }).map(function (e) { return b.toWire(p, e[2]); }));
          if (own > any + 14) b.issue("label", x[2], p);
        });
        var m = b.need("minus", 1, "Hiányzik egy előjel: a visszacsatolás negatív.")[0], pl = b.all("plus");
        if (!pl.length) b.issue("missing", "Hiányzik a célérték előjele.");
        var fb = id(sens, [A])[0], rf = id(ref, [A])[0];
        if (fb && rf) {
          var F = b.endOf(fb), Rf = b.endOf(rf);
          var mw = m && b.dist(m, F) > b.dist(m, Rf), pw = pl.length && !pl.some(function (p) { return b.dist(p, Rf) < b.dist(p, F); });
          if (mw || pw) b.issue.apply(null, ["label", "A célértékből vonjuk ki a mértet: a célérték +, a visszatérő jel −."].concat(mw ? m : [], pw ? pl[0] : []));
        }
        var tags = [P, I, Dd].filter(Boolean);
        [["now", P, "A P a jelenlegi hibára hat."], ["past", I, "Az I a múltbeli hibák összegére hat."], ["fut", Dd, "A D a hiba változásából a várható jövőre reagál."]].forEach(function (x) {
          var p = b.need(x[0], 1, "Hiányzik, hogy egy tag melyik időre figyel.")[0];
          if (p && x[1] && tags.length > 1 && !b.at(p, x[1], tags)) b.issue("label", x[2], p);
        });
      },
      solution: {
        p: [{ id: "r", t: "ref", x: 290, y: 40, r: 0 }, { id: "a", t: "sum", x: 200, y: 40, r: 0 }, { id: "P", t: "P", x: 110, y: 120, r: 0 }, { id: "I", t: "I", x: 200, y: 120, r: 0 }, { id: "D", t: "D", x: 290, y: 120, r: 0 },
          { id: "z", t: "sum", x: 200, y: 200, r: 0 }, { id: "c", t: "act", x: 200, y: 270, r: 0 }, { id: "s", t: "plant", x: 200, y: 340, r: 0 }, { id: "m", t: "sens", x: 40, y: 270, r: 0 }, { id: "d", t: "dist", x: 300, y: 290, r: 0 },
          { id: "l1", t: "plus", x: 230, y: 20, r: 0 }, { id: "l2", t: "minus", x: 170, y: 20, r: 0 }, { id: "l3", t: "e", x: 230, y: 70, r: 0 }, { id: "l4", t: "u", x: 270, y: 230, r: 0 }, { id: "l5", t: "y", x: 100, y: 60, r: 0 },
          { id: "l6", t: "now", x: 80, y: 160, r: 0 }, { id: "l7", t: "past", x: 170, y: 160, r: 0 }, { id: "l8", t: "fut", x: 310, y: 160, r: 0 }],
        w: [["r", "a"], ["m", "a"], ["a", "I"], ["a", "P"], ["a", "D"], ["I", "z"], ["P", "z"], ["D", "z"], ["z", "c"], ["c", "s"], ["d", "s"], ["s", "m"]].map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; })
      },
      say: ["Negatív visszacsatolás: e = célérték − mért érték, és a kör folyamatosan ismétlődik.", "P a jelenlegi hibával arányos, marad utána hiba. I összegzi a hibát, és megszünteti a maradót.", "D a változás sebességére hat: csillapít, de a zajt erősíti.", "A kimenet: U = kp · e + ki · ∫e dt + kd · de/dt."]
    };

    // ---- 2–3. digital and analog position servo; both share one set of parts, so each is a distractor for the other
    var servo = [D.node("enc", ["inkrementális", "jeladó"], 100), D.node("cnt", "számláló", 80), D.node("zero", "referenciapont", 110, { w: 120 }), D.node("dcmp", ["digitális", "összehasonlító"], 120), D.node("acmp", "komparátor", 100), D.node("pot", "potenciométer", 120), D.node("goal", "célpozíció", 100), D.node("drv", "motorvezérlő", 120), motor, D.node("ad", "A/D átalakító", 100), D.node("cam", "kamera", 80)];
    var dir = [D.label("d0", "tényleges < cél: előre"), D.label("d1", "tényleges < cél: hátra"), D.label("d2", "tényleges < cél: stop")];
    var form = [D.label("k0", "a pozíció alakja: n bites szám"), D.label("k1", "a pozíció alakja: feszültség")];
    var on = [D.label("s0", "bekapcsolva ismeri a helyzetét"), D.label("s1", "bekapcsolva nem tudja, hol áll")];
    var dirWhy = { d1: "A motornak addig kell mennie a cél felé, amíg el nem éri: ha kisebb a tényleges, előre.", d2: "Megállni akkor kell, amikor a kettő egyenlő." };
    var digital = {
      id: "digitalis-szervo", title: "Digitális szervo",
      notes: [["Merre forog a motor, ha még nem ért a célba?", "d0 d1 d2"], ["Milyen alakú a pozíció?", "k0 k1"], ["Mit tud bekapcsoláskor?", "s1 s0"]], w: 340, h: 400, wires: true, flow: true,
      task: "Rajzold fel a pozíciószabályozott szervomotor digitális megvalósítását nyilakkal!",
      parts: servo.concat(dir, form, on),
      check: function (b) {
        b.foreign({ ad: "A jeladó impulzusokat ad, ezeket számolni kell, nem átalakítani.", cam: "A helyzetet a tengelyen lévő jeladó méri." });
        function one(t, m) { return b.need(t, 1, m)[0]; }
        var enc = b.choice("enc", { pot: "A potenciométer az analóg szervo helyzetérzékelője." }, "Hiányzik, ami a tengely forgását érzékeli.");
        var cnt = one("cnt", "Hiányzik, ami az impulzusokból pozíciót csinál."), zero = one("zero", "Az inkrementális jeladó csak elmozdulást mér: valami még hiányzik."), cmp = b.choice("dcmp", { acmp: "A komparátor feszültségeket hasonlít össze, itt számokat kell." }, "Hiányzik, ami a célt és a tényleges értéket összeveti.");
        var goal = one("goal", "Hiányzik, hová kell állnia."), drv = one("drv", "Hiányzik, ami a motornak teljesítményt ad."), m = one("motor", "Hiányzik, ami forgatja a tengelyt.");
        b.flow([[enc, cnt, "A jeladó impulzusait a számláló számolja."], [cnt, cmp, "A számláló értéke (a tényleges pozíció) az összehasonlítóba megy."], [goal, cmp, "A célpozíció az összehasonlítóba megy."], [cmp, drv, "Az összehasonlító mondja meg a motorvezérlőnek: előre, stop vagy hátra."], [drv, m, "A motorvezérlő hajtja a motort."], [m, enc, "A motor tengelye forgatja a jeladót: így záródik a kör."], [zero, cnt, "A referenciapont a számlálót nullázza."]]);
        b.choice("d0", dirWhy, "Hiányzik, merre indul a motor.");
        b.choice("k0", { k1: "Feszültség az analóg szervónál van; a számláló számot ad." }, "Hiányzik, milyen alakú a pozíció.");
        b.choice("s1", { s0: "Az inkrementális jeladó csak elmozdulást mér, ezért előbb meg kell keresni a referenciapontot." }, "Hiányzik, mit tud bekapcsoláskor.");
      },
      solution: {
        p: [{ id: "z", t: "zero", x: 170, y: 40, r: 0 }, { id: "c", t: "cnt", x: 170, y: 110, r: 0 }, { id: "e", t: "enc", x: 60, y: 110, r: 0 }, { id: "q", t: "dcmp", x: 170, y: 180, r: 0 }, { id: "g", t: "goal", x: 280, y: 110, r: 0 }, { id: "d", t: "drv", x: 170, y: 250, r: 0 }, { id: "m", t: "motor", x: 60, y: 250, r: 0 },
          { id: "l1", t: "d0", x: 170, y: 310, r: 0 }, { id: "l2", t: "k0", x: 170, y: 340, r: 0 }, { id: "l3", t: "s1", x: 170, y: 370, r: 0 }],
        w: [["z", "c"], ["e", "c"], ["c", "q"], ["g", "q"], ["q", "d"], ["d", "m"], ["m", "e"]].map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; })
      },
      say: ["A jeladó impulzusait a számláló számolja, az értéke a tényleges pozíció.", "A digitális összehasonlító a célszámmal veti össze: előre, stop vagy hátra.", "Bekapcsolás után meg kell keresni a referenciapontot, mert a jeladó csak elmozdulást mér.", "Olcsóbb, megbízhatóbb és rugalmasan módosítható; a számlálót és az összehasonlítót rendszerint mikrovezérlő valósítja meg."]
    };
    var analog = {
      id: "analog-szervo", title: "Analóg szervo",
      notes: [["Merre forog a motor, ha még nem ért a célba?", "d0 d1 d2"], ["Milyen alakú a pozíció?", "k1 k0"], ["Mit tud bekapcsoláskor?", "s0 s1"]], w: 340, h: 400, wires: true, flow: true,
      task: "Rajzold fel a pozíciószabályozott szervomotor analóg megvalósítását nyilakkal! Jelöld, hol van a kívánt és hol a mért helyzet!",
      parts: servo.filter(function (p) { return p.id !== "goal"; }).concat([D.label("want", "célpozíció"), D.label("real", "tényleges pozíció")], dir, form, on),
      check: function (b) {
        b.foreign({ cnt: "Számláló a digitális szervóban van, itt nincs mit számolni.", zero: "A potenciométer azonnal megmutatja a helyzetet, referenciapont nem kell.", ad: "Az analóg szervo végig feszültséggel dolgozik, átalakító nem kell.", cam: "A helyzetet a tengelyre szerelt érzékelő méri." });
        function one(t, m) { return b.need(t, 1, m)[0]; }
        var pots;
        if (b.all("enc").length) { pots = b.all("pot").slice(0, 2); b.issue(pots.length < 2 ? "wrong" : "extra", "Az inkrementális jeladó a digitális szervo érzékelője.", b.all("enc")[0]); if (!pots.length) b.issue("missing", "A kívánt helyzetet is be kell állítani valamivel."); }
        else pots = b.need("pot", 2, "Két feszültséget kell összehasonlítani: az egyiknek hiányzik a forrása.");
        var cmp = b.choice("acmp", { dcmp: "A digitális összehasonlító számokat vet össze, itt feszültségek vannak." }, "Hiányzik, ami a két feszültséget összeveti."), drv = one("drv", "Hiányzik, ami a motornak teljesítményt ad."), m = one("motor", "Hiányzik, ami forgatja a tengelyt.");
        function edges(g, r) { return [[g, cmp, "A célpozíció feszültsége a komparátorba megy."], [r, cmp, "A tényleges pozíció feszültsége a komparátorba megy."], [cmp, drv, "A komparátor mondja meg a motorvezérlőnek: előre, stop vagy hátra."], [drv, m, "A motorvezérlő hajtja a motort."], [m, r, "A motor tengelye forgatja az egyik potenciométert: így záródik a kör."]]; }
        pots = roles(b, pots, edges);
        b.flow(edges(pots[0] || null, pots[1] || null));
        var w = b.need("want", 1, "Nincs jelölve a kívánt helyzet.")[0], r = b.need("real", 1, "Nincs jelölve a mért helyzet.")[0];
        if (pots.length === 2 && b.arrows().some(function (e) { return e[0] === m && e[1] === pots[1]; })) {
          var ww = w && b.near(w, pots) !== pots[0], rw = r && b.near(r, pots) !== pots[1];
          if (ww && rw) b.issue("label", "A kívánt és a tényleges helyzet fel van cserélve: a ténylegest a motor forgatja.", w, r);
          else if (ww) b.issue("label", "A célpozíciót a szabadon állítható potenciométer adja.", w);
          else if (rw) b.issue("label", "A tényleges pozíciót a motor tengelyén lévő potenciométer adja.", r);
        }
        b.choice("d0", dirWhy, "Hiányzik, merre indul a motor.");
        b.choice("k1", { k0: "Szám a digitális szervónál van; a potenciométer feszültséget ad." }, "Hiányzik, milyen alakú a pozíció.");
        b.choice("s0", { s1: "A potenciométer feszültsége bekapcsoláskor azonnal mutatja a helyzetet." }, "Hiányzik, mit tud bekapcsoláskor.");
      },
      solution: {
        p: [{ id: "g", t: "pot", x: 80, y: 40, r: 0 }, { id: "r", t: "pot", x: 80, y: 160, r: 0 }, { id: "q", t: "acmp", x: 250, y: 90, r: 0 }, { id: "d", t: "drv", x: 250, y: 160, r: 0 }, { id: "m", t: "motor", x: 250, y: 230, r: 0 },
          { id: "w", t: "want", x: 60, y: 80, r: 0 }, { id: "y", t: "real", x: 80, y: 260, r: 0 }, { id: "l1", t: "d0", x: 170, y: 310, r: 0 }, { id: "l2", t: "k1", x: 170, y: 340, r: 0 }, { id: "l3", t: "s0", x: 170, y: 370, r: 0 }],
        w: [["g", "q"], ["r", "q"], ["q", "d"], ["d", "m"], ["m", "r"]].map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; })
      },
      say: ["Két potenciométer: az egyik a célt adja, a másikat a motor tengelye forgatja.", "A komparátor (műveleti erősítő) a két feszültséget veti össze, a motor addig forog, amíg egyenlők nem lesznek.", "Bekapcsoláskor azonnal ismeri a helyzetét, nem kell referenciapont.", "Egyszerű, de a zaj közvetlenül rontja a feszültséget."]
    };
    return [pid, digital, analog];
  }

  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, D2R = Math.PI / 180;
    // arm with a spring load: step to 1, at tz a push. Returns positions over N points
    function sim(kp, ki, kd, tEnd, tz) { var N = 240, o = [], x = 0, v = 0, I = 0, dt = tEnd / N / 20, k, i, e = 1, pe = 1; for (k = 0; k <= N; k++) { o.push(x); for (i = 0; i < 20; i++) { var t = (k + i / 20) * tEnd / N; e = 1 - x; I += e * dt; var u = kp * e + ki * I + kd * -v, z = tz && t > tz && t < tz + 0.5 ? -7 : 0; v += (9 * (u - x + z * 0.25) - 1.6 * v) * dt; x += v * dt; } } return o; }
    var R3 = [["P", sim(3, 0, 0, 7), K.BAD, "leng, és nem éri el"], ["PI", sim(0.5, 0.55, 0, 7), "var(--sig2)", "eléri, de lassan"], ["PID", sim(4, 3, 1.1, 7), K.HI, "gyors és pontos"]], SV = sim(3.2, 2.4, 1.6, 7, 3.25);
    function arm(x, y, a, r, col, w) { return L([[x, y], [x + r * Math.cos(a), y - r * Math.sin(a)]], col, w || 6) + K.C(x, y, 6, K.ON, "var(--surface)"); }
    return {
      race: { h: 292, secs: 12, still: 0.7, label: "P, PI és PID szabályozó ugyanazzal a célugrással: a P leng és hibája marad, a PI lassan éri el, a PID gyorsan és pontosan.",
        steps: [[0, "Rajt! A cél mindháromnak ugyanaz (szaggatott vonal). A P nagyot lendül."], [0.3, "A P még mindig hintázik. A PID már alig mozog, a D időben lefékezte."], [0.6, "A PI és a PID elérte a célt. A P megállt alatta: ez a maradó hiba, és magától már sosem tűnik el."]],
        draw: function (u) {
          var k = Math.round(K.clamp(u / 0.88, 0, 1) * 240), o = "";
          R3.forEach(function (q, i) {
            var y0 = 86 + i * 92, Y = function (v) { return y0 - v * 52; }, X = function (j) { return 118 + j * 210 / 240; };
            o += L([[118, y0], [328, y0]], "var(--border)", 1) + L([[118, Y(1)], [328, Y(1)]], K.HI, 1.4, "stroke-dasharray:5 4;") + L(q[1].map(function (v, j) { return [X(j), Y(v)]; }), "var(--border)", 1.5) + L(q[1].slice(0, k + 1).map(function (v, j) { return [X(j), Y(v)]; }).concat([[X(k), Y(q[1][k])]]), q[2], 3) + K.DOT(X(k), Y(q[1][k]), q[2], 5);
            o += T(8, y0 - 46, q[0], K.fc(q[2]) + "font-size:17px;", "start") + arm(38, y0 - 4, q[1][k] * 60 * D2R, 34, q[2]) + L([[38 + 38 * Math.cos(60 * D2R), y0 - 4 - 38 * Math.sin(60 * D2R)], [38 + 46 * Math.cos(60 * D2R), y0 - 4 - 46 * Math.sin(60 * D2R)]], K.HI, 3) + (u > 0.6 ? T(328, y0 - 8, q[3], K.fc(q[2]), "end") : "");
          });
          return o + T(328, 288, "idő", K.MUT, "end");
        } },
      servo: { h: 226, secs: 12, still: 0.52, label: "Szervo: a kar beáll a célra, meglökik, és magától visszatér.",
        steps: [[0, "Új cél! A mért pozíció messze van tőle: nagy a hiba, a motor erősen hajt."], [0.2, "Beállt. A hiba nulla, a kar a helyén marad."], [0.45, "Valaki meglöki! Az érzékelő azonnal észreveszi, hogy eltért a céltól."], [0.56, "A motor visszaviszi. Senki sem szólt neki, a visszacsatolás miatt tudta."]],
        draw: function (u, s) {
          var k = Math.round(K.clamp(u - 0.02, 0, 1) * 240), v = SV[k], e = 1 - v, a = v * 120 * D2R, x = 86, y = 122, g = 120 * D2R, o = "", push = u > 0.475 && u < 0.56;
          o += L([[x, y], [x + 78 * Math.cos(g), y - 78 * Math.sin(g)]], K.HI, 2.5, "stroke-dasharray:6 4;") + T(x + 84 * Math.cos(g) - 8, y - 84 * Math.sin(g) - 4, "cél", K.fc(K.HI)) + K.R(x - 26, y - 10, 52, 40, K.ON, "var(--surface)", 6) + T(x, y + 48, "szervo", K.B) + arm(x, y, a, 68, K.ELE, 9);
          if (push) o += L([[8, 88], [34, 88]], K.BAD, 4) + K.HEAD(44, 88, "r", K.BAD) + T(4, 78, "lökés", K.fc(K.BAD), "start");
          [["hiba", K.clamp(e, -1, 1), K.BAD], ["motor", K.clamp(e * 1.6 + (u > 0.44 && u < 0.62 ? 0.1 : 0), -1, 1), K.LO]].forEach(function (q, i) { var Y = 44 + i * 44, m = 250; o += T(184, Y + 5, q[0], K.fc(q[2]), "end") + K.R(192, Y - 9, 136, 18, "var(--border)", "var(--bg)", 4, 1.5) + L([[m + 10, Y - 12], [m + 10, Y + 12]], K.OFF, 1.5) + K.R(q[1] >= 0 ? m + 10 : m + 10 + q[1] * 64, Y - 6, Math.abs(q[1]) * 64, 12, q[2], q[2], 2, 0); });
          var X = function (j) { return 176 + j * 152 / 240; }, YY = function (w) { return 186 - w * 56; };
          o += L([[176, YY(1)], [328, YY(1)]], K.HI, 1.3, "stroke-dasharray:5 4;") + L([[176, 186], [328, 186]], "var(--border)", 1) + L(SV.map(function (w, j) { return [X(j), YY(w)]; }), "var(--border)", 1.5) + L(SV.slice(0, k + 1).map(function (w, j) { return [X(j), YY(w)]; }).concat([[X(k), YY(v)]]), K.ELE, 3) + K.DOT(X(k), YY(v), K.ELE, 5) + T(328, 204, "idő", K.MUT, "end") + T(176, 204, "a pozíció", K.MUT, "start");
          return o;
        } },
      enc: { h: 262, secs: 14, still: 0.3, label: "Kétfázisú jeladó: a réselt tárcsa forgásakor két eltolt négyszögjel keletkezik, a sorrendjük mutatja az irányt.",
        steps: [[0, "Előre forog. Az 1. jel siet: mindig ő vált előbb. A számláló minden résnél eggyel nő."], [0.5, "Irányt vált. Most a 2. jel siet, ezért a számláló visszafelé számol."]],
        draw: function (u, s) {
          var fw = u < 0.5, ph = fw ? u * 16 : (1 - u) * 16, x = 82, y = 84, R = 62, NS = 12, o = K.C(x, y, R, K.ON, "var(--surface)"), i, a0 = ph * 2 * Math.PI / NS;
          for (i = 0; i < NS; i++) { var a = a0 + i * 2 * Math.PI / NS, w = Math.PI / NS / 2; o += L([[x + 44 * Math.cos(a - w), y + 44 * Math.sin(a - w)], [x + 56 * Math.cos(a - w), y + 56 * Math.sin(a - w)], [x + 56 * Math.cos(a + w), y + 56 * Math.sin(a + w)], [x + 44 * Math.cos(a + w), y + 44 * Math.sin(a + w)], [x + 44 * Math.cos(a - w), y + 44 * Math.sin(a - w)]], K.OFF, 1.5, "fill:var(--bg);"); }
          function lit(q, off) { var f = ((q + off) % 1 + 1) % 1; return f < 0.5 ? 1 : 0; } // slot in front of the sensor
          var s1 = lit(ph, 0.25), s2 = lit(ph, 0), P = [[x + 50, y], [x + 50 * Math.cos(-Math.PI * 2 / NS * 1.75), y + 50 * Math.sin(-Math.PI * 2 / NS * 1.75)]];
          [[P[0], s1, K.ELE, "1", 16, 5], [P[1], s2, K.LO, "2", 14, -6]].forEach(function (q) { o += K.C(q[0][0], q[0][1], 6, q[2], q[1] ? q[2] : "var(--bg)", 2.5) + T(q[0][0] + q[4] + 6, q[0][1] + q[5], q[3], K.fc(q[2]) + "font-size:15px;"); });
          o += K.C(x, y, 7, K.ON, "var(--bg)") + T(x, 166, fw ? "előre ↻" : "hátra ↺", K.B);
          var X = function (k) { return 172 + k * 156 / 120; }, tr = function (off, yy, col) { var A = [], pr = null; for (i = 0; i <= 120; i++) { var q = (fw ? 1 : -1) * (i - 120) / 120 * 3 + ph, v = lit(q, off), Y = yy - v * 26; if (pr !== null && Y !== pr) A.push([X(i), pr]); A.push([X(i), Y]); pr = Y; } return L(A, col, 2.5); };
          o += tr(0.25, 66, K.ELE) + tr(0, 112, K.LO) + T(164, 58, "1", K.fc(K.ELE), "end") + T(164, 104, "2", K.fc(K.LO), "end") + T(328, 132, "most", K.MUT, "end") + L([[328, 32], [328, 118]], K.OFF, 1.2, "stroke-dasharray:3 3;");
          return o + K.R(150, 178, 178, 62, K.OFF, null, 10) + T(239, 200, "számláló", K.MUT) + T(239, 228, String(100 + Math.floor(ph)), K.fc(K.HI) + "font-size:24px;") + T(82, 214, fw ? "az 1. siet" : "a 2. siet", K.fc(fw ? K.ELE : K.LO) + "font-size:15px;");
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["04"] = {
    id: "04",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-visszacsatolas", level: "alap", src: "C3; G9 K64",
        title: "A zuhany, amelyik mindent megtanít",
        html:
          STORY(`<p>Zuhanyozni készülsz. Kézzel megérzed, milyen a víz: hideg. Tekersz a csapon. Újra megérzed: még mindig hideg. Tekersz megint. Most forró! Vissza egy kicsit. Végre jó.</p><p>Gratulálok, az előbb <strong>szabályozóként működtél</strong>. A tempomat, a drón és a robotkar is pontosan ezt csinálja, csak másodpercenként több százszor.</p>`) +
          `<h3>Három lépés, újra meg újra</h3><p>Ez a <strong>szabályozás</strong>. Figyeld meg, mit csináltál a zuhany alatt:</p>` +
          "<ol><li><strong>Mérés:</strong> mennyi most az érték?</li><li><strong>Összevetés:</strong> mennyire tér el a céltól? Ez az eltérés a <strong>hiba</strong>.</li><li><strong>Javítás:</strong> olyan beavatkozás, amely csökkenti a hibát.</li></ol>" +
          FIG_BASIC +
          `<p>A mért érték visszajut az elejére, és hat a következő javításra. Ezt hívják <strong>visszacsatolásnak</strong>. Az ilyen kör neve <strong>zárt hurok</strong>. Visszacsatolás nélkül olyan volnál, mint aki csukott szemmel, kesztyűben állítja a csapot: ha közben hidegebb víz jön a csőből, észre sem veszed.</p>` +
          "<h3>Mit jelent a hiba?</h3>" +
          "<p>A hiba itt nem meghibásodás, csak egy különbség:</p><div class='eq' role='math' aria-label='hiba egyenlő cél mínusz tényleges érték'>hiba = cél − tényleges érték</div><ul class='eq-parts'><li><strong>hiba</strong>: ennyi van még hátra</li><li><strong>cél</strong>: amit el akarunk érni</li><li><strong>tényleges érték</strong>: amit az érzékelő most mér</li></ul><p>Ha a kar célja 90 fok, és most 60 foknál áll, a hiba 30 fok.</p>" +
          THINK(`A kenyérpirító három percig pirít, aztán kikapcsol. Szabályozás ez?`, `<strong>Nem</strong>, mert nem nézi meg, milyen lett a kenyér. Nincs mérés, nincs visszacsatolás. Ha a kenyér fagyasztott volt, sápadt marad.`) +
          SAY(`A szabályozás zárt hurokban működik: mérjük a tényleges értéket, összevetjük a célértékkel, és a különbség, vagyis a hiba alapján beavatkozunk. A mért érték visszajut a bemenetre, ez a visszacsatolás.`),
        keyPoints: [
          "Szabályozás: mérés, összevetés a céllal, javítás, majd elölről.",
          "Visszacsatolás: a mért érték visszatér a bemenetre, így a kör zárt.",
          "Hiba = cél − tényleges érték."
        ]
      },
      {
        id: "alap-harom-tag", level: "alap", src: "C3; G9 K64–K65",
        title: "Három tanácsadó: P, I és D",
        html:
          STORY(`Vezetsz, és 90-nel szeretnél menni. Mennyire nyomd a gázt? Ha a legkisebb eltérésre is padlógázt adsz, rángatni fog az autó. Ha csak hozzáérsz, sosem éred el a 90-et. Jó volna pár tanácsadó az anyósülésre.`) +
          `<h3>A három tanácsadó</h3><p>A <strong>PID-szabályozó</strong> három kérdést tesz fel a hibáról. A három válasz egy-egy <strong>tag</strong>, és az összegük adja a beavatkozást:</p><ul><li><strong>P, arányos tag: „Mekkora a hiba most?”</strong> Ő a jelenben él. Nagy hibára erősen, kis hibára gyengén javít.</li><li><strong>I, integráló tag: „Mióta tart ez már?”</strong> Ő a múltra emlékszik. Olyan, mint egy persely: amíg van hiba, egyre több kerül bele. A kicsi, de makacs hibát is legyőzi.</li><li><strong>D, differenciáló tag: „Milyen gyorsan közeledünk?”</strong> Ő a jövőbe néz. Ha túl gyorsan rohansz a cél felé, fékezni kezd, hogy ne szaladj túl.</li></ul>` +
          FIG_THREE +
          TRY(`Lent egy hiba görbéjét látod. A P a görbe magasságát nézi, az I a görbe alatti területet, a D pedig azt, milyen meredek a görbe. Húzd végig az időt:`) +
          THINK(`85-tel mész, a cél 90, és percek óta nem gyorsulsz. Melyik tanácsadó kezd el türelmetlenkedni?`, `Az <strong>I</strong>. A P mindig ugyanazt a kis javítást kéri, a D szerint nem változik semmi. Az I perselye viszont egyre telik, és egyre több gázt követel.`) +
          SAY(`A PID-szabályozó három tag összege. A P a pillanatnyi hibával arányos, az I a hiba eddigi összegével, a D a hiba változásának sebességével. A P hajt a cél felé, az I megszünteti a maradó hibát, a D csillapít.`),
        widget: errorWidget,
        keyPoints: [
          "P: mekkora a hiba most.",
          "I: mennyi hiba gyűlt össze eddig.",
          "D: milyen gyorsan változik a hiba; a célhoz közeledve fékez.",
          "A javítás a három tag összege."
        ]
      },
      {
        id: "alap-szervo", level: "alap", src: "C2",
        title: "A motor, amelyik tudja, hol áll",
        html:
          STORY(`Mondd egy sima motornak: „Fordulj 90 fokra!” Pörögni kezd, és soha nem áll meg. Fogalma sincs, hol tart. A <strong>szervomotor</strong> viszont odafordul, megáll, és ha meglököd, dacosan visszatér.`) +
          `<h3>Mitől okos?</h3><p>Nem a motor okosabb. Csak kapott egy <strong>szemet</strong> és egy <strong>agyat</strong>: egy érzékelőt, amely méri a tengely állását, vagyis a <strong>pozíciót</strong>, és egy elektronikát, amely ezt összeveti a céllal.</p>` +
          FIG_SERVO +
          `<p>Ismerős? Ez megint a zuhany: mérés, összevetés, javítás. Nézd, mi történik, ha valaki meglöki:</p>` +
          LOOP("servo", `A kék kar a tengely állása, a szaggatott vonal a cél. A folyamatot lassítva látod.`) +
          "<h3>Kétféleképpen lehet elkészíteni</h3>" +
          "<ul><li><strong>Analóg szervo:</strong> a pozíciót egy <em>feszültség</em> mutatja. Ha a tengely elfordul, a feszültség folyamatosan változik, nem lépésekben.</li>" +
          "<li><strong>Digitális szervo:</strong> a pozíciót egy <em>szám</em> mutatja. Forgás közben az érzékelő apró jeleket ad, és ezeket számoljuk.</li></ul>" +
          "<p>Szervomotor mozgatja például a modellrepülők kormánylapjait, a drónok és a robotok egyes részeit, és a szerszámgépeket.</p>" +
          THINK(`Fogod a szervo karját, és elfordítod. Miért zümmög, és miért fáraszt el?`, `Mert a szervo <strong>méri</strong>, hogy elmozdítottad, és áramot ad a motornak, hogy visszavigye. Amíg fogod, van hiba, tehát folyamatosan dolgozik ellened.`) +
          SAY(`A szervomotor motorból, pozícióérzékelőből és vezérlő elektronikából áll, zárt hurokban. Beáll a megadott pozícióba, és külső erő ellenében is megtartja. Analóg változatban feszültség, digitálisban szám mutatja a pozíciót.`),
        keyPoints: [
          "Szervomotor = motor + pozícióérzékelő + vezérlő elektronika, zárt hurokban.",
          "Beáll a megadott pozícióba, és meg is tartja.",
          "Analóg változatban feszültség, digitálisban szám mutatja a pozíciót."
        ]
      },
      // ============================== HALADO
      {
        id: "pid-blokkvazlat", level: "halado", src: "G9 K64; C3",
        title: "A rajz, amit biztosan kérnek: a blokkvázlat",
        html:
          STORY(`A vizsgán ez a mondat szinte biztosan elhangzik: „Rajzolja fel a PID-szabályozó blokkvázlatát!” Nem kell bemagolni. Elég végigkövetni <strong>egy jel útját</strong> a tempomatban.`) +
          `<h3>A jel útja</h3><p>Beállítod a 90-et: ez a <strong>célérték</strong>. A sebességmérő 85-öt mutat. A kettő különbsége 5, ez a <strong>hiba</strong>. A három tanácsadó megmondja a véleményét, összeadjuk őket: ez a <strong>beavatkozó jel</strong>. Megy a gáz, gyorsul az autó, és a mérő új értéket küld vissza. Kör bezárva.</p>` +
          TRY(`Lépkedj végig a jel útján, és mondd ki hangosan minden nyíl nevét:`) +
          `<p>Ugyanez a hivatalos nevekkel:</p>` +
          "<ul><li><strong>Célérték (alapjel):</strong> amit el akarunk érni.</li>" +
          "<li><strong>Hiba (rendelkező jel):</strong> célérték − mért érték. A különbségképző állítja elő.</li>" +
          "<li><strong>Beavatkozó jel:</strong> a P, az I és a D ág összege, a szabályozó kimenete.</li>" +
          "<li><strong>Zavarás:</strong> külső hatás, például egy nyomaték (forgató hatás), amely elmozdítja a tengelyt.</li>" +
          "<li><strong>Szabályozott jellemző:</strong> amit irányítunk, a szervónál a pozíció.</li>" +
          "<li><strong>Ellenőrző jel:</strong> az érzékelő által mért érték, amely visszatér a különbségképzőhöz.</li></ul>" +
          "<p>A dobozok közül kettő szorul magyarázatra. A <strong>beavatkozó szerv</strong> adja a motornak a teljesítményt, ez a motorvezérlő. A <strong>szabályozott szakasz</strong> az, amit irányítunk: a motor a terhelésével.</p>" +
          THINK(`Emelkedőhöz érsz. A blokkvázlat melyik pontján lép be az emelkedő?`, `<strong>Zavarásként</strong>, a szabályozott szakasznál, vagyis az autónál. A szabályozó nem látja magát az emelkedőt, csak azt veszi észre, hogy csökken a sebesség.`) +
          SAY(`A célértékből kivonjuk a mért értéket, ez a hiba. A hibát párhuzamosan megkapja a P, az I és a D ág, az összegük a beavatkozó jel. Ez a beavatkozó szerven át hat a szabályozott szakaszra, az érzékelő pedig negatív előjellel csatolja vissza a mért értéket. A zavarás a szakaszra hat.`),
        widget: blockWidget,
        keyPoints: [
          "Célérték → különbségképző → hiba → P, I, D ág → összegző → beavatkozó jel → motorvezérlő → szakasz → pozíció.",
          "Az érzékelő az ellenőrző jelet negatív előjellel csatolja vissza.",
          "A három ág párhuzamos: mindegyik ugyanazt a hibát kapja.",
          "A zavarás a szakaszra hat."
        ]
      },
      {
        id: "p-tag", level: "halado", src: "C3 (P, H1, H2); G9 K65",
        title: "P: minél messzebb, annál erősebben",
        html:
          STORY(`Egy gumiszalaggal húzol egy játékautót egy pont felé. Ha messze van, a gumi nagyon feszül, erősen húz. Közel hozzá már alig. A P tag egy <strong>láthatatlan gumiszalag</strong> a cél és a mostani állás között.`) +
          `<h3>A szabály</h3>` +
          "<p>A P tag kimenete a hiba szorozva egy állandóval. Az állandó neve <strong>erősítés</strong>, jele " + KP + ".</p>" +
          "<div class='eq' role='math' aria-label='U P egyenlő k p szorozva e'><i>U</i><sub>P</sub> = <i>k</i><sub>p</sub> · <i>e</i></div><ul class='eq-parts'><li><strong>U<sub>P</sub></strong>: a P tag kimenete</li><li><strong>k<sub>p</sub></strong>: az arányos tag erősítése</li><li><strong>e</strong>: a hiba, vagyis a cél mínusz a tényleges érték</li></ul>" +
          "<p>Kétszer akkora hibára kétszer akkora jelet ad.</p>" +
          TRY(`Állítsd a kp-t, és figyeld a görbét. Mikor kezd el lengeni?`) +
          "<h3>Mit látunk, ha a cél ugrik?</h3>" +
          "<ul><li><strong>Felfutás:</strong> milyen gyorsan jut a kimenet először a végérték közelébe, vagyis oda, ahol végül megáll.</li>" +
          "<li><strong>Túllövés:</strong> a pozíció átmenetileg nagyobb lesz annál az értéknél, ahol végül megáll.</li>" +
          "<li><strong>Beállási idő:</strong> ennyi idő múlva marad tartósan a végérték közelében.</li>" +
          "<li><strong>Maradó hiba (offset):</strong> megállt, de nem a célon. A végső pozíció és a cél közti különbség.</li>" +
          "<li><strong>Gerjedés:</strong> a rendszer magától leng, és a lengés nem hal el, vagy egyre nagyobb.</li></ul>" +
          `<h3>A P tag előnye és gyengéi</h3>` +
          "<p>Egyszerű. Nagyobb " + KP + " mellett gyorsabban indul el a pozíció, és kisebb a maradó hiba, de nagyobb a túllövés és több a lengés. Túl nagy értéknél gerjedés lép fel. Egy P-vel működő, rosszul beállított tempomat emiatt „rángatja” az autót.</p>" +
          `<p>És itt a legfontosabb gyengéje. Képzeld el a tempomatot emelkedőn: a 90 tartásához <strong>gáz kell</strong>. A P viszont csak akkor ad gázt, ha van hiba. Ha elérné a 90-et, elvenné a gázt, és visszaesne. Ezért megáll valahol 87-nél, ahol a hiba épp elég a gázhoz. Ez a <strong>maradó hiba</strong>.</p>` +
          THINK(`Kétszeresére növeled a kp-t. Eltűnik a maradó hiba?`, `<strong>Nem</strong>, csak kisebb lesz. Most kisebb hiba is elég ugyanahhoz a gázhoz, de nulla hibához nulla gáz tartozik. Ráadásul nő a túllövés.`) +
          SAY(`A P tag a hibával arányos jelet ad. Nagyobb erősítésnél gyorsabb a felfutás és kisebb a maradó hiba, de nő a túllövés, túl nagy értéknél gerjedés lép fel. Gyengéje a maradó hiba: a tartáshoz jel kell, a P azt csak hibából tudja adni.`),
        widget: pidWidget({ gains: ["kp"], start: 1, presets: [["kp = 1", 1, 0, 0], ["kp = 2", 2, 0, 0], ["kp = 5", 5, 0, 0], ["kp = 10", 10, 0, 0]] }),
        keyPoints: [
          "P tag jele = kp · e: a jelenlegi hibával arányos.",
          "Nagyobb kp: gyorsabb felfutás, kisebb maradó hiba, de nagyobb túllövés és lengés.",
          "Gyengéje a maradó (offset) hiba.",
          "Túl nagy kp gerjedést okoz."
        ]
      },
      {
        id: "d-tag", level: "halado", src: "C3 (D, H1); G9 K65",
        title: "D: a fék, amelyik előre néz",
        html:
          STORY(`Piros lámpa 100 méterre. Nem a lámpánál kezdesz fékezni, hanem már előtte, mert <strong>látod, milyen gyorsan közeledik</strong>. A P ezt nem tudja: ő csak a távolságot nézi. Ezért szalad túl.`) +
          `<h3>A szabály</h3>` +
          "<p>A D tag a hiba változásának sebességét szorozza a " + KD + " erősítéssel. A változás sebességét <strong>deriváltnak</strong> hívják. A görbén ez a meredekség. A gép egyszerűen kivonja az előző hibát a mostaniból:</p>" +
          "<div class='eq' role='math' aria-label='U D egyenlő k d szorozva (e most mínusz e előző)'><i>U</i><sub>D</sub> = <i>k</i><sub>d</sub> · (<i>e</i><sub>most</sub> − <i>e</i><sub>előző</sub>)</div><ul class='eq-parts'><li><strong>U<sub>D</sub></strong>: a D tag kimenete</li><li><strong>k<sub>d</sub></strong>: a differenciáló tag erősítése</li><li><strong>e<sub>most</sub></strong>: a mostani hiba</li><li><strong>e<sub>előző</sub></strong>: az előző mérésnél kapott hiba</li></ul>" +
          "<p>Példa: a hiba az előbb 5 fok volt, most 3 fok. A különbség 3 − 5 = −2, tehát a D tag <em>negatív</em>. A P tag közben pozitív, hiszen még van hiba. A kettő egymás ellen dolgozik: a D fékez.</p>" +
          TRY(`Növeld a kd-t, és nézd meg, mi lesz a túllövéssel:`) +
          "<h3>Hatása</h3>" +
          "<ul><li><strong>Csillapít:</strong> mérsékli a túllövést és a lengést, ezért a rendszer hamarabb beáll.</li>" +
          "<li><strong>Előre tekint:</strong> abból, merre tart a hiba, a várható jövőre reagál.</li></ul>" +
          "<h3>Gyengéi</h3>" +
          "<ul><li>Állandó hibára 0-t ad, ezért a maradó hibát <strong>nem szünteti meg</strong>.</li>" +
          "<li>A mérési <strong>zajt</strong> (apró, véletlenszerű ugrásokat) felerősíti, mert a zaj gyors változás.</li></ul>" +
          "<p>Általában a P taggal együtt használjuk. Ez a <strong>PD-szabályozó</strong>.</p>" +
          THINK(`A kar megállt 3 fokkal a cél előtt. Mit mond a D tag?`, `<strong>Nullát.</strong> A hiba nem változik, tehát szerinte minden rendben. Az álló hibát nem látja, ahhoz az I kell.`) +
          SAY(`A D tag a hiba változásának sebességével arányos. A célhoz közeledve ellentétes előjelű a P taggal, ezért fékez: csökkenti a túllövést és a lengést. A maradó hibát nem szünteti meg, és a mérési zajt felerősíti.`),
        widget: pidWidget({ gains: ["kp", "kd"], start: 1, presets: [["kd = 0 (csak P)", 5, 0, 0], ["kd = 1", 5, 0, 1], ["kd = 3", 5, 0, 3]] }),
        keyPoints: [
          "D tag jele = kd · (mostani hiba − előző hiba): a változás sebességére reagál.",
          "A célhoz közeledve fékez: csökken a túllövés és a lengés.",
          "A maradó hibát nem szünteti meg.",
          "A mérési zajt felerősíti."
        ]
      },
      {
        id: "i-tag", level: "halado", src: "C3 (I); G9 K65",
        title: "I: a persely, amelyik nem felejt",
        html:
          STORY(`A tempomat 87-nél megállt, és elégedett. Te nem. Minden másodpercben bedobsz egy érmét egy perselybe: „még mindig nincs 90”. Amikor már sok érme gyűlt össze, valaki végre rálép a gázra. Ez az I tag.`) +
          `<h3>A szabály</h3>` +
          "<p>Az I tag folyamatosan összeadja a hibát, és az összeget szorozza a " + KI + " erősítéssel. A folytonos összegzés neve <strong>integrálás</strong>. A görbén ez a görbe alatti terület. Az összegzés jele Σ (szigma):</p>" +
          "<div class='eq' role='math' aria-label='U I egyenlő k i szorozva összeg e'><i>U</i><sub>I</sub> = <i>k</i><sub>i</sub> · Σ<i>e</i></div><ul class='eq-parts'><li><strong>U<sub>I</sub></strong>: az I tag kimenete</li><li><strong>k<sub>i</sub></strong>: az integráló tag erősítése</li><li><strong>Σe</strong>: az eddigi hibák összege</li></ul>" +
          `<p>Amíg a hiba pozitív, az összeg nő, és vele nő a beavatkozó jel is. Csak akkor áll meg, ha a hiba nulla. És most a lényeg: ilyenkor az I tag <strong>nem nullázódik</strong>. A persely tele marad, és pont annyi gázt ad tovább, amennyi a 90 tartásához kell.</p>` +
          TRY(`Adj hozzá ki-t, és figyeld, hogy a végén eléri-e a célt:`) +
          "<h3>Hatása</h3>" +
          "<ul><li><strong>Megszünteti a maradó hibát.</strong> A maradó hiba pozitív és negatív is lehet, attól függően, honnan indult a rendszer. Az I tag mindkettőt összegzi, előjelesen.</li></ul>" +
          "<h3>Gyengéi</h3>" +
          "<ul><li>A P taggal együtt (<strong>PI-szabályozó</strong>) a beállás lassú: idő kell, mire a hiba összegyűlik.</li>" +
          "<li>Túl nagy " + KI + " túllövést, lengést, végül gerjedést okoz: az összeg a cél elérésekor is nagy, ezért továbbhajtja a motort.</li></ul>" +
          THINK(`Miért szalad túl a cél fölé, ha túl nagy a ki?`, `Mert a cél elérésekor a persely még <strong>tele van</strong>. Hiába nulla a hiba, az I tovább nyomja a gázt, és csak akkor kezd ürülni, amikor már túlszaladtál.`) +
          SAY(`Az I tag a hiba összegével, vagyis integráljával arányos. Amíg van hiba, nő a jele, ezért megszünteti a maradó hibát, és nulla hibánál is megtartja a szükséges jelet. A beállás viszont lassabb, túl nagy erősítésnél pedig túllövés és gerjedés jön.`),
        widget: pidWidget({ gains: ["kp", "ki"], start: 1, presets: [["ki = 0 (csak P)", 2, 0, 0], ["ki = 0,3", 2, 0.3, 0], ["ki = 1", 2, 1, 0], ["ki = 2,5", 2, 2.5, 0]] }),
        keyPoints: [
          "I tag jele = ki · Σe: a múltban összegyűlt hibára reagál.",
          "Megszünteti a maradó (offset) hibát.",
          "A PI-szabályozó lassabban áll be.",
          "Túl nagy ki túllövést és gerjedést okoz."
        ]
      },
      {
        id: "pid-osszevetes", level: "halado", src: "C3; G9 K65",
        title: "Verseny: P, PD, PI és PID",
        html:
          STORY(`Négy sofőr, ugyanaz az autó, ugyanaz az emelkedő. Mindnek 90-re kell gyorsulnia. Fogadj, ki ér oda először, és ki áll be pontosan!`) +
          `<h3>Ki nyer?</h3><p>A P hajt, a D csillapít, az I eltünteti a maradó hibát. Nézd meg a három jellegzetes viselkedést egymás alatt:</p>` +
          LOOP("race", `Három szabályozó ugyanazt a terhelt kart állítja a célra. A görbék egyszerűsített modell számításai.`) +
          table(["Típus", "Beállás", "Maradó hiba", "Megjegyzés"], [
            ["<strong>P</strong>", "lengés után", "van", "egyszerű"],
            ["<strong>PD</strong>", "gyors", "van", "kisebb lengés"],
            ["<strong>PI</strong>", "lassú", "nincs", "pontos, de lomha"],
            ["<strong>PID</strong>", "gyors", "nincs", "három erősítést kell beállítani"]
          ], true) +
          "<p>A táblázat jól beállított szabályozókra vonatkozik.</p>" +
          "<p>Miért ennyire elterjedt a PID? Sok a tapasztalat vele, a működése érthető, és könnyen megvalósítható.</p>" +
          TRY(`Most te próbáld ki. Az ábrán mindegyik típusnál kp = 3. Figyeld meg, melyik vonal tartja a jelet a végén, és kapcsold be a zavarást is!`) +
          THINK(`Olyan feladatod van, ahol a kis maradó hiba nem baj, de lengeni nem szabad. Melyiket választod?`, `A <strong>PD-t</strong>. Gyors, nyugodt, és csak két erősítést kell beállítani.`) +
          SAY(`A P egyszerű, de van maradó hibája, és leng. A PD gyorsan, kis lengéssel áll be, de a maradó hiba megmarad. A PI-nél nincs maradó hiba, de lassabb. A PID gyors és pontos, cserébe három erősítést kell beállítani.`),
        widget: pidWidget({ gains: ["kp", "ki", "kd"], start: 3, presets: [["P", 3, 0, 0], ["PD", 3, 0, 2], ["PI", 3, 0.5, 0], ["PID", 3, 0.8, 2]] }),
        keyPoints: [
          "P: egyszerű, de van maradó hibája.",
          "PD: gyorsabban beáll, a maradó hiba megmarad.",
          "PI: nincs maradó hiba, de lassabb.",
          "PID: gyors, és nincs maradó hibája."
        ]
      },
      {
        id: "szervo-analog", level: "halado", src: "C2 (analóg)",
        title: "Két gomb, egy motor: az analóg szervo",
        html:
          STORY(`Két hangerőszabályzó gomb. Az egyiket te tekered, a másikat egy motor. Mit csinál a motor? Addig forgatja a sajátját, amíg <strong>ugyanott nem áll, ahol a tied</strong>. Kész is van az analóg szervo.`) +
          `<h3>Két feszültség versenye</h3>` +
          "<p>A <strong>potenciométer</strong> forgatható ellenállás három kivezetéssel. Ha a két szélső kivezetésére feszültséget kapcsolunk, a középsőn a forgatás szögével arányos feszültséget kapunk.</p>" +
          "<p>Az analóg szervóban két potenciométer van:</p>" +
          "<ul><li>Az egyiket <strong>kézzel</strong> állítjuk. Ennek feszültsége a célpozíció, vagyis a referenciajel.</li>" +
          "<li>A másikat a <strong>motor tengelye</strong> forgatja, közvetlenül vagy fogaskerekeken át. Ennek feszültsége a tényleges pozíció.</li></ul>" +
          FIG_ANA +
          TRY(`Tekerd el a célt, vagy lökd meg a tengelyt, és nézd, mit csinál a motor:`) +
          "<p>A <strong>komparátor</strong> olyan áramkör, amely két feszültséget hasonlít össze. Itt egy műveleti erősítő (feszültségek különbségét erősítő áramkör) látja el a feladatot. A motorvezérlő háromféle utasítást kap:</p>" +
          table(["Mit mér?", "Utasítás"], [["a célfeszültség nagyobb", "<strong>előre</strong>"], ["a kettő egyenlő", "<strong>stop</strong>"], ["a célfeszültség kisebb", "<strong>hátra</strong>"]]) +
          "<p>A motor addig forog, amíg a két feszültség újra egyenlő nem lesz. Ugyanez történik, ha a célt állítjuk át, vagy ha külső erő mozdítja el a tengelyt. A szervo tehát <strong>ellentart</strong> a külső erőnek.</p>" +
          THINK(`Miért áll meg a motor pont a jó helyen? Senki sem mondja neki, hogy „most állj”.`, `Mert forgás közben a <strong>saját potenciométerét</strong> is viszi. Amikor a két feszültség egyenlő lesz, a komparátor kimenete „stop”.`) +
          SAY(`Az analóg szervóban két potenciométer van: az egyik a célpozíciót, a másik a tengely tényleges pozícióját adja feszültségként. A komparátor összehasonlítja a kettőt, és előre, stop vagy hátra utasítást ad. A motor addig forog, amíg a két feszültség egyenlő nem lesz.`),
        widget: servoWidget("a"),
        keyPoints: [
          "Két potenciométer: az egyik a cél, a másik a tengely pozíciója.",
          "A komparátor összeveti a két feszültséget: előre, stop vagy hátra.",
          "Egyenlőségnél a motor áll.",
          "Külső erő hatására a feszültség eltér, és a motor visszaviszi a tengelyt."
        ]
      },
      {
        id: "szervo-digitalis", level: "halado", src: "C2 (digitális); C1",
        title: "Számoljuk a réseket: a digitális szervo",
        html:
          STORY(`Sötét szobában mész végig a folyosón. Nem látod, hol vagy, de <strong>számolod a lépéseidet</strong>. Tíz lépés: itt az ajtó. A digitális szervo is így tudja, hol áll. Egy baj van csak: honnan indultál?`) +
          `<h3>A réselt tárcsa</h3>` +
          "<p>Itt a tengelyen potenciométer helyett <strong>inkrementális jeladó</strong> (enkóder) van. Ez egy réselt tárcsa: egyik oldalán fényforrás, a másikon fényérzékelő. Forgás közben a rések felvillanó fényt adnak, és ebből <strong>impulzusok</strong>, rövid jelek lesznek. Az „inkrementális” jelentése: lépésenként növekvő.</p>" +
          FIG_DIG +
          `<p>Így születnek az impulzusok, és így derül ki belőlük az irány is:</p>` +
          LOOP("enc", `Két érzékelő negyed periódussal eltolva. A sorrend árulja el az irányt, a számláló a pozíciót.`) +
          "<ol><li>A jeladó impulzusait a <strong>számláló</strong> számolja. A jeladó két, egymáshoz képest eltolt jelet ad, ezek sorrendje mutatja a forgásirányt. Egyik irányban felfelé, a másikban lefelé számol.</li>" +
          "<li>A számláló értéke (A szám) a tényleges pozíció, kettes számrendszerben.</li>" +
          "<li>A <strong>digitális összehasonlító</strong> összeveti a célpozíció számával (B szám). Három kimenete van: A&nbsp;&gt;&nbsp;B, A&nbsp;=&nbsp;B, A&nbsp;&lt;&nbsp;B.</li>" +
          "<li>A motorvezérlő ebből tudja, hogy hátra, stop vagy előre.</li></ol>" +
          "<h3>Referenciapont</h3>" +
          "<p>A számláló csak <em>elmozdulást</em> számol. Bekapcsoláskor nem tudja, hol áll a tengely. Ezért kell egy, és csak egy <strong>referenciapont</strong>: egy ismert hely, ahol a számláló nullázódik. Bekapcsolás után ezt meg kell keresni.</p>" +
          "<p>A számlálót, az összehasonlítót és a vezérlést rendszerint egyetlen <strong>mikrovezérlő</strong> (kis, programozható számítógép egy tokban) valósítja meg.</p>" +
          TRY(`Az ábra bekapcsolás utáni állapotból indul. Előbb keresd meg a referenciapontot!`) +
          THINK(`Miért forgatja körbe a szerszámgép minden tengelyét, amikor reggel bekapcsolod?`, `A <strong>referenciapontot</strong> keresi. A számláló kikapcsoláskor elfelejtette, hol tartott, és csak elmozdulást tud számolni.`) +
          SAY(`A digitális szervóban inkrementális jeladó van a tengelyen. Az impulzusait számláló számolja, ez a tényleges pozíció. A digitális összehasonlító a célszámmal veti össze, és előre, stop vagy hátra jelet ad a motorvezérlőnek. Bekapcsolás után egy referenciapontot kell keresni.`),
        widget: servoWidget("d"),
        keyPoints: [
          "Inkrementális jeladó → számláló → digitális összehasonlító → motorvezérlő → motor.",
          "A: számláló értéke, B: célpozíció; kimenetek: A > B, A = B, A < B.",
          "Bekapcsolás után egyetlen referenciapont nullázza a számlálót.",
          "Rendszerint egyetlen mikrovezérlő végzi."
        ]
      },
      {
        id: "szervo-kis", level: "halado", src: "C2 (kis szervo, H3); A2 (PWM)",
        title: "A gyufásdoboznyi szervo és a titkos jele",
        html:
          STORY(`A modellrepülő szárnyában egy gyufásdoboznyi szervo ül, három vezetékkel. Kettő a táp. Egyetlen vezeték marad arra, hogy megmondd neki: „állj 37 fokra”. Hogyan?`) +
          `<h3>Mi van a dobozban?</h3>` +
          "<p>A kis szervóban egy tokban van a motor, a fogaskerekek, a potenciométer és a vezérlő. Pozíciótartó üzemben működik: beáll a kért szögbe, és tartja. Analóg és digitális változatban is készül.</p>" +
          "<p>Három vezetéke van: <strong>GND</strong> (0 V, közös pont), <strong>+5 V</strong> (táp) és <strong>PWM</strong> (a célpozíció).</p>" +
          "<h3>Mi a PWM?</h3>" +
          "<p>A <strong>PWM</strong> (pulse width modulation) magyarul impulzusszélesség-moduláció. A jel csak magas vagy alacsony lehet. Azonos időnként, vagyis állandó <strong>periódusidővel</strong> ismétlődik, és a magas szakasz hossza változik. A <strong>kitöltési tényező</strong> megmutatja, hogy a periódus hányad része magas.</p>" +
          `<h3>A szervo különleges PWM-jele</h3><p>A trükk: <strong>nem az számít, milyen erős a jel, hanem az, meddig tart</strong>. A periódusidő 20 ms, de csak egy rövid szakasz hordoz információt. Az impulzus szélessége mondja meg a célszöget:</p>` +
          table(["Impulzus", "Pozíció", "Kitöltés"], [["0,5 ms", "−90° (vagy 0°)", "2,5 %"], ["1,5 ms", "0° (vagy 90°)", "7,5 %"], ["2,5 ms", "+90° (vagy 180°)", "12,5 %"]]) +
          "<p>A zárójeles érték ugyanaz a hely, ha a tartományt 0-tól 180 fokig számozzuk.</p>" +
          TRY(`Állítsd az impulzus szélességét, és nézd, hová fordul a kar:`) +
          "<p>Ne keverd össze a motorok fordulatszámát állító PWM-mel! Ott a kitöltési tényező a jel középértékét, így a motor sebességét változtatja. A kis szervónál az impulzus szélessége <em>célpozíciót</em> üzen.</p>" +
          THINK(`Kétszer olyan széles impulzust küldesz: 0,75 ms helyett 1,5 ms-ot. Gyorsabban forog?`, `<strong>Nem</strong>, hanem máshová áll: középre, 0 fokra. A kis szervónál az impulzus szélessége pozíciót jelent, nem sebességet.`) +
          SAY(`A kis szervónak három vezetéke van: föld, 5 volt és a PWM-jel. A periódusidő 20 milliszekundum, az impulzus szélessége adja meg a célpozíciót: 0,5 milliszekundum az egyik szélső állás, 1,5 a közép, 2,5 a másik szélső állás.`),
        widget: pwmWidget,
        keyPoints: [
          "Egy tokban: motor, fogaskerekek, potenciométer, vezérlő.",
          "Három vezeték: GND, +5 V, PWM.",
          "20 ms-os periódus; 0,5 ms = −90°, 1,5 ms = 0°, 2,5 ms = +90°.",
          "Az impulzus szélessége a célpozíciót adja meg, nem a sebességet."
        ]
      },
      // ============================== INTENZIV
      {
        id: "pid-keplet", level: "intenziv", src: "C3 (H1); G9 K64–K65",
        title: "A három tanácsadó képletben",
        html:
          STORY(`Eddig meséltünk róluk, most írjuk le őket. Meg fogsz lepődni: a rettegett PID-képlet <strong>három összeadott mondat</strong>, amelyeket már ismersz.`) +
          `<h3>A teljes képlet</h3>` +
          "<p>A teljes képlet a három tag összege:</p>" +
          "<div class='eq' role='math' aria-label='U(t) egyenlő k p szorozva e(t) plusz k i szorozva integrál e(t) dt plusz k d szorozva de(t), osztva: dt'><i>U</i>(<i>t</i>) = <i>k</i><sub>p</sub> · <i>e</i>(<i>t</i>) + <i>k</i><sub>i</sub> · ∫<i>e</i>(<i>t</i>) dt + <i>k</i><sub>d</sub> · <span class='fr'><span>de(<i>t</i>)</span><span>dt</span></span></div><ul class='eq-parts'><li><strong>U(t)</strong>: a beavatkozó jel, vagyis a szabályozó kimenete</li><li><strong>e(t)</strong>: a hiba: célérték mínusz tényleges érték</li><li><strong>k<sub>p</sub>, k<sub>i</sub>, k<sub>d</sub></strong>: a három tag erősítése</li><li><strong>∫e(t) dt</strong>: az eddigi hiba összege (integrál)</li><li><strong>de(t)/dt</strong>: a hiba változásának sebessége (derivált)</li></ul>" +
          `<p>Olvasd így: <em>„ennyi a hiba most”, meg „ennyi gyűlt össze”, meg „így változik”</em>. A három időre is gondolhatsz: jelen, múlt, jövő.</p>` +
          table(["Tag", "Melyik időre néz?", "Fő szerepe", "Gyengéje"], [
            ["<strong>P</strong>", "jelen", "hajt a cél felé", "maradó hiba"],
            ["<strong>I</strong>", "múlt", "maradó hiba megszüntetése", "lassít, túllövés"],
            ["<strong>D</strong>", "várható jövő", "csillapítás", "zajt erősít"]
          ], true) +
          "<h3>Ahogy a mikrovezérlő számolja</h3>" +
          "<p>A program szabályos időközönként mér, ez a <strong>mintavétel</strong>. A képlet mintavételes alakja a következő. Az n. mérésnél:</p>" +
          "<ol><li>e<sub>n</sub> = célérték − mért érték</li><li>összeg = összeg + e<sub>n</sub></li><li>a kimenet kiszámítása a lenti képlettel</li><li>e<sub>n</sub> eltárolása a következő körhöz</li></ol><div class='eq' role='math' aria-label='U n egyenlő k p szorozva e n plusz k i szorozva összeg plusz k d szorozva (e n mínusz e n mínusz 1)'><i>U</i><sub>n</sub> = <i>k</i><sub>p</sub> · <i>e</i><sub>n</sub> + <i>k</i><sub>i</sub> · összeg + <span style='white-space:nowrap'><i>k</i><sub>d</sub> · (<i>e</i><sub>n</sub> − <i>e</i><sub>n−1</sub>)</span></div><ul class='eq-parts'><li><strong>U<sub>n</sub></strong>: a kimenet az n. mérésnél</li><li><strong>e<sub>n</sub></strong>: a mostani hiba</li><li><strong>e<sub>n−1</sub></strong>: az előző hiba</li><li><strong>összeg</strong>: az eddigi hibák összege</li><li><strong>k<sub>p</sub>, k<sub>i</sub>, k<sub>d</sub></strong>: a három tag erősítése</li></ul>" +
          "<p>A két mérés közti idő állandó, ezért beleszámítjuk a " + KI + " és a " + KD + " értékébe.</p>" +
          "<p>Számpélda: " + KP + " = 2, " + KI + " = 0,5, " + KD + " = 1. Az eddigi hibák: 5, majd 3. Most P = 2 · 3 = 6, I = 0,5 · (5 + 3) = 4, D = 1 · (3 − 5) = −2. Az összeg U = 8.</p>" +
          "<h3>Miért marad hiba a P-szabályozónál?</h3>" +
          "<p>A maradó hiba oka: a terhelés megtartásához tartós beavatkozó jel kell, azt pedig a P tag csak hibából tudja adni. Ha a hiba nulla lenne, a jel is nulla lenne, és a terhelés, például egy rugó vagy a súly, elhúzná a tengelyt. Egy ideális, terheletlen motornál, amely jel nélkül is helyben marad, ez az ok nem áll fenn.</p>" +
          "<p>Ha 1 egységnyi jel 1 egységnyi pozíciót tart meg, és a cél 1, akkor a végérték:</p><div class='eq' role='math' aria-label='végérték egyenlő k p, osztva: 1 plusz k p'>végérték = <span class='fr'><span><i>k</i><sub>p</sub></span><span>1 + <i>k</i><sub>p</sub></span></span></div><ul class='eq-parts'><li><strong>végérték</strong>: ahol a kimenet megáll; a cél itt 1</li><li><strong>k<sub>p</sub></strong>: az arányos tag erősítése; minél nagyobb, annál közelebb kerül a végérték az 1-hez</li></ul>" +
          table(["kp", "Végérték", "Maradó hiba"], [["1", "0,5", "0,5"], ["2", "0,67", "0,33"], ["5", "0,83", "0,17"]]) +
          "<p>Nagyobb " + KP + " tehát csökkenti a hibát, de nem tünteti el. Az I tag eltünteti, mert nulla hiba mellett is megtartja az összegyűlt jelet.</p>" +
          THINK(`kp = 2, ki = 0,5, kd = 1. A hibák eddig: 4, majd 2. Mennyi most a kimenet?`, `P = 2 · 2 = 4. I = 0,5 · (4 + 2) = 3. D = 1 · (2 − 4) = −2. Összesen <strong>5</strong>. Figyeld meg, hogy a D itt is fékez.`) +
          SAY(`A beavatkozó jel egyenlő kp-szer a hiba, plusz ki-szer a hiba integrálja, plusz kd-szer a hiba deriváltja. Mikrovezérlőben mintavételesen számoljuk: az integrál helyett a hibák összegét, a derivált helyett a mostani és az előző hiba különbségét vesszük.`),
        keyPoints: [
          "U = kp · e + ki · ∫e dt + kd · de/dt, ahol e = célérték − tényleges érték.",
          "Mintavételes alak: ki-vel az összeg, kd-vel a mostani és az előző hiba különbsége szorzódik.",
          "P: jelen, I: múlt, D: várható jövő.",
          "A P maradó hibája terhelésnél: a tartáshoz jel kell, a P azt csak hibából adja."
        ]
      },
      {
        id: "pid-hangolas", level: "intenziv", src: "C3 (hangolás); G9 K66",
        title: "Három gomb hangolása",
        html:
          STORY(`Három gomb előtted: kp, ki, kd. Tekersz az egyiken, jobb lesz valami, és elromlik valami más. Mint egy erősítő hangszínszabályzója. Van benne rendszer?`) +
          `<h3>Mit csinál a három gomb?</h3>` +
          "<p>A <strong>hangolás</strong> a három erősítés beállítása. A <strong>felfutás</strong> azt mutatja, milyen gyorsan jut a kimenet először a végérték közelébe, vagyis oda, ahol végül megáll.</p>" +
          table(["Növeljük", "Felfutás", "Túllövés", "Beállási idő"], [
            ["<strong>" + KP + "</strong>", "gyorsabb", "nő", "nem egyértelmű*"],
            ["<strong>" + KI + "</strong>", "gyorsabb", "nő", "nő"],
            ["<strong>" + KD + "</strong>", "alig változik", "csökken", "csökken"]
          ], true) +
          table(["Növeljük", "Maradó hiba"], [["<strong>" + KP + "</strong>", "csökken"], ["<strong>" + KI + "</strong>", "megszűnik"], ["<strong>" + KD + "</strong>", "nem változik"]]) +
          "<p>* Kis " + KP + "-ről indulva a beállás gyorsul, nagy " + KP + "-nél a lengés miatt ismét hosszabb.</p>" +
          "<p>A táblázat <strong>irányelv</strong>, nem minden rendszerre érvényes szabály. Egyetlen erősítés növelését mutatja, a másik kettő közben változatlan. Az ábrán is találsz kivételt: nagyon kis " + KI + " mellett a pozíció lassan kúszik a cél felé, ezért a " + KI + " növelése eleinte rövidíti a beállást.</p>" +
          "<p>Bármelyik erősítés túl nagy értéke <strong>gerjedést</strong> okozhat.</p>" +
          TRY(`Hangold be te! Próbáld elérni, hogy gyors legyen, de ne lengjen:`) +
          "<h3>Milyen egy jó szervo?</h3>" +
          "<p>Három jellemzőt nézünk: a <strong>beállás pontosságát</strong>, a <strong>beállás sebességét</strong> és a <strong>pozíciótartás erejét</strong>. A sebesség és a lengésmentesség egymás ellen dolgozik, ezért a hangolás kompromisszum.</p>" +
          "<h3>Több, egymásra ható szabályozó</h3>" +
          "<p>Egy robotrepülőn külön PID szabályozza a magasságot, a sebességet, az irányt és a dőlést. Ezek egymásra is hatnak: ha a gép megdől, a magassága is változhat. Az egyik hangolása elronthatja a másikat, ezért az ilyen rendszert nehéz jól beállítani.</p>" +
          THINK(`A kar szépen beáll, de előtte háromszor túllendül. Melyik gombhoz nyúlsz?`, `A <strong>kd-t</strong> növeled: fékez, csökkenti a túllövést. Ha ez kevés, a kp-t vagy a ki-t csökkented.`) +
          SAY(`A kp növelése gyorsít, és csökkenti a maradó hibát, de nő a túllövés. A ki megszünteti a maradó hibát, de növeli a túllövést és a beállási időt. A kd csökkenti a túllövést és a beállási időt. Ez irányelv, és bármelyik túl nagy értéke gerjedést okozhat.`),
        widget: pidWidget({ gains: ["kp", "ki", "kd"], start: 0, goal: true, presets: [["Kiindulás", 5, 0, 0], ["Túl nagy ki", 3, 2.5, 0], ["Egy megoldás", 3, 0.8, 2]] }),
        keyPoints: [
          "kp növelése: gyorsabb, nagyobb túllövés, kisebb maradó hiba.",
          "ki növelése: a maradó hiba megszűnik, de nő a túllövés és a beállási idő.",
          "kd növelése: kisebb túllövés és rövidebb beállás, a maradó hiba nem változik.",
          "Ez irányelv; bármelyik túl nagy erősítés gerjedést okozhat.",
          "Egymásra ható szabályozóknál (repülő) nehezebb a hangolás."
        ]
      },
      {
        id: "szervo-kulonbseg", level: "intenziv", src: "C1 (H7); C2 (H8); C3; A2",
        title: "Analóg vagy digitális szervo? A részletek",
        html:
          STORY(`Megkérdezik: „És mi a különbség a kettő között?” Itt azok a részletek jönnek, amelyekkel jeles lesz a felelet: honnan tudja az irányt, és mit felejt el éjszakára.`) +
          "<h3>Irány két jelből</h3>" +
          "<p>Az egyfázisú jeladónak egy jele van: ebből sebesség és út számolható, irány nem. A <strong>kétfázisú jeladó</strong> két jelet ad azonos frekvenciával, negyed periódussal (90°-kal) eltolva. A két jelet gyakran A-nak és B-nek hívják; itt 1. és 2. jel a nevük, hogy ne keveredjenek az összehasonlító A és B számával.</p>" +
          FIG_QUAD +
          "<h3>Referenciapont vagy abszolút kódtárcsa</h3>" +
          "<p>Az inkrementális jeladó bekapcsoláskor nem ismeri a helyzetét. Ezért gyakran van egy harmadik kimenete, a <strong>nullimpulzus</strong>, amely a referenciapontot jelzi.</p>" +
          "<p>Az <strong>abszolút kódtárcsán</strong> több réselt gyűrű van, gyűrűnként egy érzékelővel. Nyolc gyűrű 8 bit, vagyis 256 pozíció. Bekapcsoláskor azonnal megadja a pozíciót, de drágább. Két pozíció határán viszont félre lehet olvasni.</p>" +
          "<p>A tárcsán ezért érdemes <strong>Gray-kódot</strong> használni: ebben két szomszédos pozíció egyetlen bitben tér el. Ha a tárcsa épp a határon áll, és az érzékelő ezt a váltó bitet rosszul olvassa, a hiba legfeljebb egy pozíció. Bináris kódnál a határon több bit válthat egyszerre, és a legnagyobb helyiértékű bit félreolvasása a teljes tartomány felét is jelentheti.</p>" +
          FIG_GRAY +
          "<h3>A két szervo összevetése</h3>" +
          table(["", "Analóg", "Digitális"], [
            ["<strong>Pozíció&shy;érzékelő</strong>", "potenciométer", "inkrementális jeladó és számláló"],
            ["<strong>Pozíció alakja</strong>", "feszültség", "n bites szám"],
            ["<strong>Össze&shy;hasonlítás</strong>", "műveleti erősítő, komparátorként", "digitális összehasonlító"],
            ["<strong>Be&shy;kapcso&shy;láskor</strong>", "azonnal ismeri a pozíciót", "referenciapont kell"],
            ["<strong>Előny</strong>", "egyszerű", "olcsóbb, megbízhatóbb, rugalmasan módosítható"],
            ["<strong>Hátrány</strong>", "a zaj közvetlenül rontja a feszültséget", "a referenciapontot meg kell keresni"]
          ], true) +
          "<p>A két megvalósítás <strong>működése egyenértékű</strong>: mér, összevet, hajt. A digitális olcsóbb, mert a számlálót és az összehasonlítót egy mikrovezérlő programja adja, és a pozíciót eleve számként kapja. Ha a két potenciométer jelét csupán számmá alakítjuk, az nem biztos, hogy jó út: a legegyszerűbb felépítésre érdemes törekedni.</p>" +
          `<h3>Hol van a szervóban a PID?</h3><p>Az előre / stop / hátra döntés olyan, mint a zuhany, amelyiknek csak két állása van: jéghideg és forró. Ha a motor a legkisebb eltérésre is teljes feszültséget kap, túlfut, és lengeni kezd.</p>` +
          "<p>Az előre / stop / hátra döntés csak az irányt adja meg. Ha a motor a legkisebb eltérésre is teljes feszültséget kap, túlfut és lengeni kezd. Ezért a puszta összehasonlítás helyett kivonjuk a célból a tényleges pozíciót, és ezt a hibát PID-szabályozóba vezetjük: ennek a jele az <em>irány</em> mellett a <em>mértéket</em> is megadja. A motort ezzel PWM-en át hajthatjuk, a célhoz közeledve kisebb kitöltéssel.</p>" +
          THINK(`Gray-kódnál a tárcsa pont két pozíció határán áll, és az érzékelő rosszul olvas. Mekkora a hiba?`, `Legfeljebb <strong>egy pozíció</strong>, mert a szomszédos kódok egyetlen bitben térnek el. Bináris kódnál akár a fél tartományt is tévedheti.`) +
          SAY(`A kétfázisú jeladó két, negyed periódussal eltolt jelének sorrendje adja az irányt. Az inkrementális jeladóhoz referenciapont kell, az abszolút kódtárcsához nem. Az analóg szervo potenciométert, feszültséget és komparátort használ, a digitális jeladót, számlálót és digitális összehasonlítót.`),
        keyPoints: [
          "Kétfázisú jeladó: negyed periódussal eltolt két jel, a sorrendjük adja az irányt.",
          "Inkrementális jeladóhoz referenciapont kell, az abszolút kódtárcsához nem.",
          "Gray-kód: szomszédos pozíciók egyetlen bitben térnek el.",
          "Analóg: potenciométer, feszültség, komparátor. Digitális: jeladó, szám, digitális összehasonlító.",
          "A PID az irány mellett a beavatkozás mértékét is megadja."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "C1–C3; G9 K64–K66",
        title: "Felelet-vázlat: a teljes tétel sorrendben",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a <strong>zuhanyra</strong> (mérés, összevetés, javítás), a <strong>három tanácsadóra</strong> (most, múlt, jövő) és a <strong>két gombra</strong>, amelyek közül az egyiket a motor tekeri.`) +
          "<p>Két rajzot tudj fejből: a <strong>PID blokkvázlatát</strong> és a <strong>digitális szervo vázlatát</strong>. Az analóg szervót a másodikból származtasd: a tengelyen jeladó és számláló helyett potenciométer van, a célpozíciót is potenciométer adja, számok helyett feszültségeket hasonlítunk össze, a digitális összehasonlító helyén komparátor (műveleti erősítő) áll, a nullázás és a mikrovezérlő kerete pedig elmarad.</p>" +
          "<h3>1. A PID felépítése és működési elve (1. rajz)</h3>" +
          FIG_BLOCK +
          "<ol><li>Rajzold fel a kört, és nevezd meg a jeleket: célérték (alapjel), hiba (rendelkező jel), beavatkozó jel, zavarás, szabályozott jellemző, ellenőrző jel.</li>" +
          "<li>Mondd ki az elvet: e = célérték − tényleges érték, negatív visszacsatolás, a kör folyamatosan ismétlődik.</li>" +
          "<li>Írd fel: U = " + KP + " · e + " + KI + " · ∫e dt + " + KD + " · de/dt.</li></ol>" +
          "<h3>2. A tagok szerepe és hatása</h3>" +
          "<ul><li><strong>Arányos (P):</strong> a jelenlegi hibára hat. Nagyobb " + KP + ": gyorsabb, de nagyobb túllövés. Marad offset hiba.</li>" +
          "<li><strong>Integráló (I):</strong> az összegyűlt hibára hat. Megszünteti a maradó hibát, de lassítja a beállást, és növeli a túllövést.</li>" +
          "<li><strong>Differenciáló (D):</strong> a változás sebességére hat. Csillapít, a maradó hibán nem segít, a zajt erősíti.</li>" +
          "<li>Hangolás: bármelyik túl nagy erősítés gerjedést okozhat. A PID gyors, és nincs maradó hibája.</li></ul>" +
          "<h3>3. A pozíciószabályozott szervomotor (2. rajz)</h3>" +
          FIG_DIG +
          "<ol><li>Fogalom: motor, pozícióérzékelő és vezérlő elektronika zárt hurokban. Beáll a célra, és ellentart a külső erőnek.</li>" +
          "<li><strong>Analóg:</strong> két potenciométer, komparátor, előre / stop / hátra.</li>" +
          "<li><strong>Digitális:</strong> inkrementális jeladó, számláló, referenciapont, digitális összehasonlító (A&nbsp;&gt;&nbsp;B, A&nbsp;=&nbsp;B, A&nbsp;&lt;&nbsp;B), mikrovezérlő.</li>" +
          "<li>Példa: kis szervo, 20 ms-os PWM, 0,5 / 1,5 / 2,5 ms = −90° / 0° / +90°.</li>" +
          "<li><strong>PID a szervóban:</strong> a puszta összehasonlítás helyett kivonjuk a célból a tényleges pozíciót, és ezt a hibát PID-szabályozóba vezetjük. Ennek a jele az irány mellett a mértéket is megadja.</li></ol>" +
          "<h3>4. Jellemzők és különbségek</h3>" +
          "<p>A párokban elöl az analóg, utána a digitális megoldás áll.</p>" +
          "<ul><li><strong>Érzékelő:</strong> potenciométer / inkrementális jeladó és számláló.</li>" +
          "<li><strong>A pozíció alakja:</strong> feszültség / n bites szám.</li>" +
          "<li><strong>Összehasonlítás:</strong> komparátor / digitális összehasonlító.</li>" +
          "<li><strong>Bekapcsoláskor:</strong> azonnal ismeri a pozíciót / referenciapont kell.</li>" +
          "<li><strong>Előny és hátrány:</strong> egyszerű, de zajérzékeny / olcsóbb, megbízhatóbb és módosítható, de a referenciapontot meg kell keresni.</li></ul>" +
          "<p>Zárásként: a két változat működése egyenértékű, a digitális olcsóbb, megbízhatóbb és rugalmasabban módosítható, de referenciapont kell hozzá.</p>" +
          "<h3>Gyakori hibák</h3>" +
          "<ul><li>A visszacsatolás mínuszjele lemarad a rajzról.</li><li>A D tagról azt mondják, hogy megszünteti a maradó hibát. Ez az I tag dolga.</li><li>A digitális szervónál kimarad a referenciapont.</li></ul>",
        keyPoints: [
          "1. rajz: PID blokkvázlat minden jel nevével és a mínuszjellel.",
          "2. rajz: digitális szervo; az analóg ebből levezethető.",
          "P: jelen, offset marad. I: múlt, offset megszűnik. D: várható jövő, csillapít.",
          "Zárás: egyenértékű működés, eltérő érzékelő, jelalak és bekapcsolási viselkedés."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a szabályozás három ismétlődő lépése?", a: "Mérés, összevetés a céllal, javítás." },
      { level: "alap", q: "Mi a visszacsatolás?", a: "A mért érték visszatér a bemenetre, és hat a következő beavatkozásra. Így zárt hurok jön létre." },
      { level: "alap", q: "Hogyan számoljuk a hibát?", a: "Hiba = cél − tényleges érték." },
      { level: "alap", q: "Mit néz a P tag?", a: "Azt, hogy mekkora a hiba most. Nagy hibára erősen, kicsire gyengén javít." },
      { level: "alap", q: "Mit néz az I tag?", a: "Azt, hogy mennyi hiba gyűlt össze eddig. A kicsi, de tartós hibát is legyőzi." },
      { level: "alap", q: "Mit néz a D tag?", a: "Azt, hogy milyen gyorsan változik a hiba. A célhoz gyorsan közeledve fékez." },
      { level: "alap", q: "Miből áll egy szervomotor?", a: "Motorból, pozícióérzékelőből és vezérlő elektronikából, zárt hurokban." },
      { level: "alap", q: "Mi mutatja a pozíciót az analóg és mi a digitális szervóban?", a: "Az analógban egy feszültség, a digitálisban egy szám." },
      { level: "halado", q: "Sorold fel a PID blokkvázlatának jeleit!", a: "Célérték (alapjel), hiba (rendelkező jel), beavatkozó jel, zavarás, szabályozott jellemző, ellenőrző jel." },
      { level: "halado", q: "Mi a szabályozott szakasz, és mi a beavatkozó szerv a szervónál?", a: "A szakasz a motor a terhelésével, a beavatkozó szerv a motorvezérlő." },
      { level: "halado", q: "Mi a P tag képlete, és mi a gyengéje?", a: "U = kp · e. Gyengéje a maradó (offset) hiba; nagy kp-nél a túllövés és a lengés." },
      { level: "halado", q: "Mi a túllövés?", a: "A kimenet átmenetileg túlmegy azon az értéken, ahol végül megáll." },
      { level: "halado", q: "Mi a maradó hiba (offset)?", a: "A beállás után is megmaradó különbség a cél és a tényleges érték között." },
      { level: "halado", q: "Mi a gerjedés?", a: "A rendszer magától leng, és a lengés nem hal el, vagy egyre nagyobb. Túl nagy erősítés okozhatja." },
      { level: "halado", q: "Mi a D tag képlete, és miért fékez?", a: "U = kd · (mostani hiba − előző hiba). A célhoz közeledve a hiba csökken, ezért a D negatív, a P-vel ellentétes." },
      { level: "halado", q: "Mi a D tag két gyengéje?", a: "A maradó hibát nem szünteti meg, a mérési zajt pedig felerősíti." },
      { level: "halado", q: "Mi az I tag képlete, és mire jó?", a: "U = ki · Σe. Megszünteti a maradó hibát, mert addig változtatja a jelet, amíg van hiba." },
      { level: "halado", q: "Hasonlítsd össze a P-, PD-, PI- és PID-szabályozót!", a: "P: egyszerű, van maradó hiba. PD: gyorsan beáll, a maradó hiba megmarad. PI: nincs maradó hiba, de lassú. PID: gyors, és nincs maradó hiba." },
      { level: "halado", q: "Hogyan működik az analóg szervo?", a: "Az egyik potenciométer a célt, a tengelyre kötött másik a tényleges pozíciót adja feszültségként. A komparátor kimenete: előre, stop vagy hátra." },
      { level: "halado", q: "Sorold fel a digitális szervo jelútját!", a: "Inkrementális jeladó → számláló (A) → digitális összehasonlító, célpozíció (B) → motorvezérlő → motor." },
      { level: "halado", q: "Mire kell a referenciapont?", a: "Az inkrementális jeladó csak elmozdulást ad. Az egyetlen, ismert helyen nullázott számláló értéke már abszolút pozíció." },
      { level: "halado", q: "Mi történik, ha meglöknek egy beállt szervót?", a: "A mért pozíció eltér a céltól, ezért a motor visszaviszi a tengelyt. A szervo ellentart a külső erőnek." },
      { level: "halado", q: "Milyen jel vezérli a kis (modellező) szervót?", a: "20 ms periódusú PWM. 0,5 ms = −90°, 1,5 ms = 0°, 2,5 ms = +90°. Vezetékei: GND, +5 V, PWM." },
      { level: "intenziv", q: "Írd fel a PID teljes képletét, és mondd meg, mi az e!", a: "U(t) = kp · e(t) + ki · ∫e(t) dt + kd · de(t)/dt, ahol e = célérték − tényleges érték." },
      { level: "intenziv", q: "Melyik tag melyik időre reagál?", a: "P: a jelenlegi, I: a múltban összegyűlt, D: a várható jövőbeli hibára." },
      { level: "intenziv", q: "Miért marad hiba a P-szabályozónál, ha a motornak terhelést kell tartania?", a: "A terhelés megtartásához tartós beavatkozó jel kell, és azt a P tag csak hibából tudja adni. Ha 1 egységnyi jel 1 egységnyi pozíciót tart meg, és a cél 1, a végérték kp / (1 + kp)." },
      { level: "intenziv", q: "Mi a hatása kp, ki és kd növelésének a túllövésre és a maradó hibára?", a: "kp: túllövés nő, maradó hiba csökken. ki: túllövés nő, maradó hiba megszűnik. kd: túllövés csökken, maradó hiba nem változik. Ez irányelv." },
      { level: "intenziv", q: "Miért nehéz egy robotrepülő PID-szabályozóit hangolni?", a: "Külön PID szabályozza a magasságot, a sebességet, az irányt és a dőlést, és ezek egymásra is hatnak." },
      { level: "intenziv", q: "Melyik három jellemző minősít egy szervót?", a: "A beállás pontossága, a beállás sebessége és a pozíciótartás ereje." },
      { level: "intenziv", q: "Hogyan állapítja meg a kétfázisú jeladó az irányt?", a: "Két jele negyed periódussal (90°-kal) eltolt. Az irányt az adja, melyik jel siet a másikhoz képest." },
      { level: "intenziv", q: "Mi a különbség az inkrementális jeladó és az abszolút kódtárcsa között?", a: "Az inkrementálishoz referenciapont kell. Az abszolút bekapcsoláskor azonnal megadja a pozíciót (8 gyűrű = 256 pozíció), de drágább." },
      { level: "intenziv", q: "Mi a Gray-kód előnye?", a: "Szomszédos pozíciók egyetlen bitben térnek el. Az átmenetkor félreolvasott bit legfeljebb egy pozíció hibát okoz." },
      { level: "intenziv", q: "Hasonlítsd össze az analóg és a digitális szervót!", a: "Analóg: potenciométer, feszültség, komparátor, azonnal ismeri a pozíciót, egyszerű. Digitális: jeladó és számláló, n bites szám, digitális összehasonlító, referenciapont kell; olcsóbb, megbízhatóbb, rugalmasan módosítható." }
    ],

    quiz: [
      { level: "alap", q: "Egy fűtés óránként mindig ugyanannyi ideig megy, akármilyen meleg van. Mitől lenne visszacsatolt szabályozás?", options: ["a fűtési idő pontosabb beállításától", "a fűtés teljesítményének növelésétől", "a mért érték és a cél összevetésétől", "a be- és kikapcsolás sűrítésétől"], answer: 2, explain: "A visszacsatoláshoz mérni kell az eredményt, és a céltól való eltérés alapján javítani. A többi változtatás után is vakon működne a fűtés." },
      { level: "alap", q: "Egy kar közel a célhoz megállt, és egy kis hiba hosszú ideje nem változik. Melyik tag növeli emiatt tovább a jelet?", options: ["a P tag, mert a hiba kicsi", "az I tag, mert a hiba gyűlik", "a D tag, mert a hiba állandó", "a D tag, mert a hiba kicsi"], answer: 1, explain: "Az I tag összegzi a hibát, ezért a kis, tartós hibára is egyre nagyobb jelet ad. A P jele nem változik, a D pedig állandó hibára 0-t ad." },
      { level: "alap", q: "Egy kar gyorsan közeledik a célhoz. Mit tesz ekkor a D tag?", options: ["erősebben hajt, mert a hiba még nagy", "nullát ad, mert a cél nem változik", "tovább nő, mert a hiba összegyűlik", "fékez, mert a hiba egyre csökken"], answer: 3, explain: "A D tag a hiba változására reagál. Csökkenő hibánál a P taggal ellentétesen hat, így mérsékli a túlszaladást." },
      { level: "alap", q: "Miben több a szervomotor egy egyszerű motornál?", options: ["méri a tengelye állását, és a célhoz igazítja", "nagyobb sebességgel forog azonos feszültségen", "érzékelő nélkül is megáll a megadott szögben", "a hibát a motor feszültségéből számolja ki"], answer: 0, explain: "A szervóban pozícióérzékelő és vezérlő elektronika is van, zárt hurokban." },
      { level: "halado", q: "Hová érkezik az ellenőrző jel a PID-szabályozó blokkvázlatában?", options: ["a három ág összegzőjére", "a különbségképzőre", "a motorvezérlőre", "a szabályozott szakaszra"], answer: 1, explain: "Az érzékelő mért értékét a különbségképző vonja ki a célértékből. Így keletkezik a hiba." },
      { level: "halado", q: "Mi a neve a P, az I és a D ág összegének?", options: ["rendelkező jel", "ellenőrző jel", "alapjel", "beavatkozó jel"], answer: 3, explain: "A beavatkozó jel a szabályozó kimenete, ez megy a motorvezérlőhöz. A rendelkező jel a hiba, az ellenőrző jel a mért érték, az alapjel a célérték." },
      { level: "halado", q: "Rugó ellen dolgozó kart P-szabályozó állít. A kp-t 2-ről 5-re növeljük, a rendszer stabil marad. Mi a jellemző változás?", options: ["kisebb maradó hiba és nagyobb túllövés", "eltűnő maradó hiba és lassabb felfutás", "változatlan maradó hiba és kisebb túllövés", "nagyobb maradó hiba és gyorsabb felfutás"], answer: 0, explain: "Nagyobb kp-vel erősebben hajt, ezért kisebb hiba is elég a tartáshoz, de nő a túllövés. A maradó hibát P taggal csak csökkenteni lehet." },
      { level: "halado", q: "Egy terhelt kar P-szabályozóval 2 fokkal a cél előtt áll meg. Melyik tagot adjuk hozzá, hogy a kar elérje a célt, és miért?", options: ["a D tagot, mert a hiba változását méri", "a D tagot, mert felerősíti a kis hibát", "az I tagot, mert összegzi a megmaradt hibát", "az I tagot, mert a várható hibára reagál"], answer: 2, explain: "Az I tag összege addig nő, amíg a hiba el nem tűnik. A várható hibára a D tag reagál, de állandó hibánál nullát ad." },
      { level: "halado", q: "Mit várunk, ha egy lengő P-szabályozót jól beállított D taggal egészítünk ki?", options: ["nincs maradó hiba, de lassabb a beállás", "kisebb a zajhatás, de nagyobb a lengés", "gyorsabb a felfutás, de nő a maradó hiba", "kisebb a lengés, de megmarad a maradó hiba"], answer: 3, explain: "A PD csillapít, ezért hamarabb beáll, a maradó hibán viszont nem változtat. A maradó hiba nélküli, de lassabb beállás a PI-szabályozóra illik." },
      { level: "halado", q: "Egy analóg szervóban a célfeszültség 2 V, a tengely potenciométere 3 V-ot ad. Mit tesz a motor?", options: ["hátra forog, amíg a tengelyé is 0 V lesz", "hátra forog, amíg a tengelyé is 2 V lesz", "előre forog, amíg a tengelyé is 5 V lesz", "áll, mert mindkét feszültség pozitív"], answer: 1, explain: "A célfeszültség kisebb, ezért a komparátor hátrát jelez. A motor egyenlőségnél, 2 V-nál áll meg." },
      { level: "halado", q: "Egy digitális szervo számlálója 12-n áll, a célpozíció száma 30. Előre forgáskor a számláló értéke nő. Mit jelez az összehasonlító, és mit tesz a motor?", options: ["A < B, a motor előre forog", "A > B, a motor hátra forog", "A < B, a motor hátra forog", "A = B, a motor nem forog"], answer: 0, explain: "A a számláló, B a cél: 12 < 30. A pozíciónak nőnie kell, ezért a motor előre forog." },
      { level: "halado", q: "Egy kis szervo 20 ms-os periódusú jelet kap, az impulzus 2 ms széles. Melyik pozícióba áll, ha 1,5 ms a 0°?", options: ["−45°", "0°", "+45°", "+90°"], answer: 2, explain: "1,5 ms és 2,5 ms között a szög 0°-ról +90°-ra nő. A 2 ms a kettő közepe, tehát +45°." },
      { level: "intenziv", q: "P-szabályozó rugó ellen dolgozik, 1 egységnyi jel 1 egységnyi pozíciót tart meg. A cél 1, kp = 4. Hol áll meg a pozíció?", options: ["0,25-nál", "0,75-nál", "0,8-nál", "1-nél"], answer: 2, explain: "kp / (1 + kp) = 4 / 5 = 0,8. A maradó hiba 0,2, és a P tag ebből adja a tartáshoz szükséges 4 · 0,2 = 0,8 jelet." },
      { level: "intenziv", q: "Mi a maradó hiba oka a P-szabályozónál, ha a motornak terhelést kell tartania?", options: ["a tartáshoz jel kell, és a P azt hibából képzi", "a P a változásra felel, az tartáskor nulla", "a P a régi hibákat is összegzi, és azok gyűlnek", "az érzékelő késik, és a P a régi értékkel számol"], answer: 0, explain: "Nulla hibánál a P jele is nulla lenne, és a terhelés elmozdítaná a tengelyt. A változásra a D, a régi hibákra az I reagál." },
      { level: "intenziv", q: "Az előző mérésnél a hiba 5 fok volt, most 3 fok. Mekkora a D tag, ha kd = 2, és a mérések közti időt már beleszámoltuk?", options: ["+16", "+4", "−16", "−4"], answer: 3, explain: "D = kd · (mostani − előző) = 2 · (3 − 5) = −4. A negatív előjel fékezést jelent." },
      { level: "intenziv", q: "Az eddigi hibák sorban: 4, 2, 1, −1. Mekkora az I tag, ha ki = 0,5, és a mérések közti időt már beleszámoltuk?", options: ["−0,5", "3", "4", "6"], answer: 1, explain: "Az összeg előjelesen 4 + 2 + 1 − 1 = 6, ennek fele 3. A 4 akkor jönne ki, ha a −1 előjelét elhagynánk." },
      { level: "intenziv", q: "Egy PID-szabályozó túllövése túl nagy. Melyik lépés csökkenti jellemzően?", options: ["a kp óvatos növelése", "a kd óvatos csökkentése", "a ki óvatos csökkentése", "a kp és a ki együttes növelése"], answer: 2, explain: "Az irányelv szerint a kp és a ki növelése növeli, a kd növelése csökkenti a túllövést. A kisebb ki ezért segít." },
      { level: "intenziv", q: "Egy inkrementális jeladós szervo tengelyét kikapcsolt állapotban elforgatták. Mi kell bekapcsolás után a helyes pozícióhoz?", options: ["a referenciapont megkeresése, ott nullázás", "a célpozíció újbóli elküldése a vezérlőnek", "a jeladó két jelének felcserélése egymással", "a tengely potenciométerének kiolvasása"], answer: 0, explain: "A számláló kikapcsolva nem követte a mozgást. Csak az ismert ponton végzett nullázás után jelent a szám pozíciót. Ebben a szervóban nincs potenciométer." },
      { level: "intenziv", q: "Miért használnak Gray-kódot az abszolút kódtárcsán?", options: ["mert kevesebb gyűrű is elég ugyanannyi pozícióhoz", "mert a leolvasott kódból a forgás sebessége is kiderül", "mert az elromlott érzékelő hibáját a kód kijavítja", "mert szomszédos pozíciók közt egyetlen bit változik"], answer: 3, explain: "Ezért a határon félreolvasott bit legfeljebb egy pozíció hibát ad. Elromlott érzékelő ennél nagyobb hibát is okozhat, a gyűrűk száma pedig ugyanannyi, mint bináris kódnál." },
      { level: "intenziv", q: "Mi az analóg, potenciométeres szervo előnye az inkrementális jeladóssal szemben?", options: ["a működését programmal lehet módosítani", "bekapcsoláskor azonnal ismeri a pozícióját", "a pozícióját n bites számként tárolja", "a külső erővel szemben is tartja a célt"], answer: 1, explain: "A potenciométer feszültsége rögtön megadja a pozíciót, nem kell referenciapont. A külső erőnek mindkét változat ellentart, a másik két tulajdonság a digitálisé." }
    ],

    sources: [
      "docs/forras/NKXBE1HBNF.md: A2, C1–C3, hibatábla H1–H3, H7, H8, H14",
      "docs/forras/NKXBE1HBNF.md: G9 (K64–K66) – jóváhagyott tankönyvi pótlás"
    ]
  };
  window.STUDY_TOPICS["04"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
})();

/* Topic 18 – Robotprogramozás és koordinátarendszerek. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only (A1, A2, D, F, G3 R18–R24, G4 R25–R30, G5 R31–R36, R72, R38, R39, R41, H17, H18, H28;
   real examples: G9 U1, U2, U6, U24 = Universal Robots exercise; G10 V1–V13 = simulated colour-sorting cell, Delta Electronics arm. Never mix the two).
   Conventions: "bázis" = frame at the robot's foot. All frames are right-handed. Top views: X right, Y up, Z out of the page (dot).
   Side views: X right, Z up, Y into the page (cross). Tool frame: Z in the working direction. Dimensions and loads are example values unless a "Példa" box gives them. */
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
  function row(kids) { return h("div", { class: "t18-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t18-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t18w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t18w *{box-sizing:border-box}" +
    ".t18w .t18-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t18w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t18w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t18w button:disabled{opacity:.45;cursor:default}" +
    ".t18w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t18w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t18w .t18-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t18w .t18-sl b{color:var(--accent)}" +
    ".t18w .t18-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t18w .t18-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t18w .t18-box p{margin:0 0 4px}" +
    ".t18w .t18-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t18w .t18-lab{font-weight:700;margin:10px 0 2px}" +
    ".t18w .t18-ok{color:var(--good);font-weight:700}" +
    ".t18w .t18-no{color:var(--bad);font-weight:700}" +
    ".t18w .t18-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t18w .t18-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t18w .t18-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t18w dl{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:4px 10px;margin:4px 0 8px}" +
    ".t18w .t18-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t18w .t18-four button{padding:6px 2px;font-size:14px}" +
    ".t18w .t18-three{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}" +
    ".t18w .t18-three button{padding:6px 2px;font-size:14px}" +
    ".t18w .t18-tab{width:100%;border-collapse:collapse;margin:8px 0;font-size:14px}" +
    ".t18w .t18-tab th,.t18w .t18-tab td{border:1px solid var(--border);padding:6px 5px;text-align:left}" +
    ".t18w .t18-tab td.n{text-align:right;white-space:nowrap}" +
    ".t18w .t18-tab tr.sel{background:var(--soft)}" +
    ".t18w dt{color:var(--muted)}" +
    ".t18w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t18w" });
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
  // Real example, visibly separate from the theory.
  function EX(inner, title) { return '<div style="border-left:4px solid var(--border);padding:2px 0 2px 12px;margin:14px 0"><h4 style="margin:0 0 6px">Példa: ' + title + "</h4>" + inner + "</div>"; }
  function shy(x) { return x.replace(/~/g, "\u00ad"); } // "~" in table cells marks a soft hyphen
  function table(head, rows, tight) { // tight: four-column text table on a phone
    var c = tight ? ' style="padding:6px 5px;font-size:.82rem"' : "";
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th" + c + ">" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td" + c + ">" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) (mm\/s|mm|cm|kg|N·m|N|m|%|fok|fokos|fokkal|pont|ponttal)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function nbf(x) { return nb(x).replace(/ ([·/−]) /g, "\u00a0$1\u00a0"); } // keep short formulas together
  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)", GO = "var(--good)", BA = "var(--bad)", TX = "var(--text)";
  var AC = "var(--accent)";
  var DASH = "stroke-dasharray:4 4";
  function fc(c) { return "font-weight:700;fill:" + c + ";"; }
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
    p.el = h("div", { class: "t18-four2" }, [bB, bN, bP, bR]);
    p.stop = stop;
    p.run = function () { stop(); p.fin = false; if (ctx && ctx.reducedMotion) p.pos = o.end(); else { p.pos = 0; raf = requestAnimationFrame(frame); } o.draw(); }; // from the start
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

  // ---------------------------------------------------------------- planar geometry (mm, degrees, counter-clockwise positive)
  var D2R = Math.PI / 180;
  function cs(a) { return Math.cos(a * D2R); }
  function sn(a) { return Math.sin(a * D2R); }
  function f1(v) { return v.toFixed(1); }
  function clip(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rot(p, a) { return [p[0] * cs(a) - p[1] * sn(a), p[0] * sn(a) + p[1] * cs(a)]; }
  function plus(p, q, k) { k = k === undefined ? 1 : k; return [p[0] + k * q[0], p[1] + k * q[1]]; }
  function dist(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  // Frame F = {o: origin, a: angle of X, m: -1 if the second drawn axis is mirrored (Z points the other way), else 1}, all in the parent frame.
  function out(F, p) { return plus(F.o, rot([p[0], p[1] * (F.m || 1)], F.a)); }                    // local -> parent
  function into(F, p) { var q = rot(plus(p, F.o, -1), -F.a); return [q[0], q[1] * (F.m || 1)]; }   // parent -> local
  function mm(v) { return num(v, 0) + " mm"; }
  function deg(v) { return num(v, 0) + "°"; }
  function xy(p) { return f1(p[0]) + "," + f1(p[1]); }

  // ---------------------------------------------------------------- drawing parts (SVG strings)
  var HALO = "paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round;";
  // Labels: every label tries a few places around its anchor and takes the first free one.
  function Labels(W, H) {
    var used = [], s = "";
    function hit(r) { var b = 0; used.forEach(function (u) { var x = Math.min(r[2], u[2]) - Math.max(r[0], u[0]), y = Math.min(r[3], u[3]) - Math.max(r[1], u[1]); if (x > 0 && y > 0) b += x * y * (u[4] || 1); }); return b; }
    this.block = function (x, y, r, w) { used.push([x - r, y - r, x + r, y + r, w || 0.3]); };
    this.put = function (x, y, t, st, gap) {
      var w = t.replace(/<[^>]*>/g, "").length * 7.4 + 4, g = gap || 8, best = null;
      [[0, -g - 1, 0], [g, 4, 1], [-g, 4, -1], [0, g + 11, 0], [g, -g, 1], [-g, -g, -1], [g, g + 9, 1], [-g, g + 9, -1], [0, -g - 15, 0], [0, g + 25, 0], [g + 14, 4, 1], [-g - 14, 4, -1], [g + 8, -g - 16, 1], [-g - 8, -g - 16, -1], [g + 8, g + 24, 1], [-g - 8, g + 24, -1]].forEach(function (k, i) {
        var X = x + k[0] + (k[2] < 0 ? -w : k[2] ? 0 : -w / 2), Y = y + k[1];
        X = clip(X, 2, W - w - 2); Y = clip(Y, 13, H - 4);
        var r = [X - 1, Y - 12, X + w + 1, Y + 4], b = hit(r) + i * 1.5;
        if (best === null || b < best[0]) best = [b, X + w / 2, Y, r];
      });
      used.push(best[3]); s += FT(f1(best[1]), f1(best[2]), t, st + HALO);
    };
    this.svg = function () { return s; };
  }
  function DOT(x, y, c) { return FC(f1(x), f1(y), 6.5, c) + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="2.2" style="fill:' + c + '"/>'; } // axis towards the viewer
  function CROSS(x, y, c) { return FC(f1(x), f1(y), 6.5, c) + FL(f1(x - 4) + "," + f1(y - 4) + " " + f1(x + 4) + "," + f1(y + 4), c, 1.8) + FL(f1(x - 4) + "," + f1(y + 4) + " " + f1(x + 4) + "," + f1(y - 4), c, 1.8); } // away from the viewer
  // Axes at screen point p. u, v: unit vectors on the screen; third: "dot" | "cross"; n: [u letter, v letter, third letter]
  function AXES(p, u, v, len, c, third, n, L) {
    function end(d) { return [p[0] + d[0] * len, p[1] + d[1] * len]; }
    var a = end(u), b = end(v);
    var s = FL(xy(p) + " " + xy(a), c, 3) + FA(+f1(p[0]), +f1(p[1]), +f1(a[0]), +f1(a[1]), c) + FL(xy(p) + " " + xy(b), c, 3) + FA(+f1(p[0]), +f1(p[1]), +f1(b[0]), +f1(b[1]), c) + (third === "dot" ? DOT : CROSS)(p[0], p[1], c);
    if (L) { L.block(p[0], p[1], 8, 1); L.block(a[0], a[1], 5, 1); L.block(b[0], b[1], 5, 1); L.block((p[0] + a[0]) / 2, (p[1] + a[1]) / 2, 5); L.block((p[0] + b[0]) / 2, (p[1] + b[1]) / 2, 5);
      L.put(a[0], a[1], n[0], fc(c)); L.put(b[0], b[1], n[1], fc(c)); if (n[2]) L.put(p[0], p[1], n[2], fc(c), 9); }
    return s;
  }
  function SYM(n, p) { return FC(f1(p[0]), f1(p[1]), n ? 13 : 6, TX) + (n ? FT(f1(p[0]), f1(p[1] + 4.7), n, BOLD) : ""); } // rotary joint: circle
  function TUBE(a, b, w) { return FL(xy(a) + " " + xy(b), TX, (w || 8) + 4, "stroke-linecap:round;") + FL(xy(a) + " " + xy(b), "var(--soft)", w || 8, "stroke-linecap:round;"); }
  function TCPM(p, hollow) { return '<path d="M' + f1(p[0]) + " " + f1(p[1] - 6) + ' l6 6 l-6 6 l-6 -6 z" style="fill:' + (hollow ? "var(--surface)" : C4) + ";stroke:" + (hollow ? C4 : "var(--surface)") + ";stroke-width:" + (hollow ? 2 : 1) + '"/>'; }
  function GROUND(x1, x2, y) { var s = FL(x1 + "," + y + " " + x2 + "," + y, TX, 2), x; for (x = x1 + 6; x <= x2; x += 12) s += FL(x + "," + y + " " + (x - 6) + "," + (y + 7), BR, 1.2); return s; }
  function FOOT(x, y) { return '<path d="M' + (x - 24) + " " + y + " h48 l-11 -9 h-26 z\" style=\"fill:var(--muted)\"/>"; }
  function FLANGE(p, d) { return FL(f1(p[0] - d[1] * 9) + "," + f1(p[1] + d[0] * 9) + " " + f1(p[0] + d[1] * 9) + "," + f1(p[1] - d[0] * 9), TX, 5); } // plate across direction d
  function GRIP(p, q) { // gripper from the flange p to the TCP q
    var L = dist(p, q), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-d[1], d[0]], c = plus(p, d, L * 0.45), g = Math.min(8, L * 0.2);
    return FL(xy(p) + " " + xy(c), C3, 3.5) + FL([plus(plus(c, n, g), d, L * 0.55), plus(c, n, g), plus(c, n, -g), plus(plus(c, n, -g), d, L * 0.55)].map(xy).join(" "), C3, 3.5);
  }
  function PEN(p, q) { // pointed tool from the flange p to the tip q
    var L = dist(p, q), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-d[1], d[0]], c = plus(p, d, L * 0.72);
    return '<polygon points="' + [plus(p, n, 6), plus(c, n, 6), q, plus(c, n, -6), plus(p, n, -6)].map(xy).join(" ") + '" style="fill:var(--surface);stroke:' + C3 + ';stroke-width:2.5;stroke-linejoin:round"/>';
  }
  function dashed(a, b, c) { return FL(xy(a) + " " + xy(b), c, 2, "stroke-dasharray:5 4;"); }

  // ---------------------------------------------------------------- static figures
  var FIG_WAYS = fig(232, "Három út a kész programhoz: megmutatjuk a roboton, leírjuk szövegként, vagy számítógépen próbáljuk ki először",
    [["Megmutatjuk", "odavisszük, és elmentjük a helyét"], ["Leírjuk", "utasítások szövegként, sorban"], ["Kipróbáljuk", "előbb 3D modellben, robot nélkül"]].map(function (t, i) {
      var y = 8 + i * 76;
      return FR(4, y, 332, 66, i === 0 ? C1 : i === 1 ? C2 : C4) + FT(100, y + 27, t[0], BOLD + "font-size:15px;", "start") + FT(100, y + 48, t[1], "", "start");
    }).join("") +
    TUBE([22, 62], [38, 32], 4) + TUBE([38, 32], [66, 34], 4) + SYM("", [22, 62]) + SYM("", [38, 32]) + SYM("", [66, 34]) + GRIP([66, 40], [66, 62]) +
    FR(18, 94, 60, 46, TX, "var(--bg)", 4) + [[26, 62], [32, 54], [32, 68], [26, 48]].map(function (l, i) { return FL(l[0] + "," + (102 + i * 10) + " " + l[1] + "," + (102 + i * 10), C2, 3); }).join("") +
    FR(18, 168, 60, 38, TX, "var(--bg)", 4) + FL("48,206 48,214", TX, 4) + FL("34,216 62,216", TX, 4) + TUBE([30, 200], [38, 184], 2) + TUBE([38, 184], [60, 184], 2) + FL("60,184 60,196", C3, 3),
    "A három alapötlet. A gyakorlatban gyakran keverik őket.");

  var FIG_SIGNS = fig(178, "Balra felülnézet: X jobbra, Y felfelé, Z feléd mutat, jele kör közepén ponttal. Jobbra oldalnézet: X jobbra, Z felfelé, Y tőled elfelé mutat, jele kör kereszttel",
    (function () {
      var L = new Labels(340, 178);
      var s = FT(85, 16, "felülnézet", BOLD) + FT(255, 16, "oldalnézet", BOLD) + FL("170,8 170,170", "var(--border)", 1.5) +
        AXES([50, 118], [1, 0], [0, -1], 66, TX, "dot", ["X", "Y", ""], L) + AXES([220, 118], [1, 0], [0, -1], 66, TX, "cross", ["X", "Z", ""], L);
      return s + L.svg() + FT(50, 146, "Z feléd mutat", "", "middle") + FT(236, 146, "Y tőled el, a lapba") + FT(85, 168, "a nyíl hegye: pont", MUT) + FT(255, 168, "a nyíl tolla: kereszt", MUT);
    })(),
    "Ugyanaz a három tengely két nézetben. A pont a feléd repülő nyíl hegye, a kereszt a távolodó nyíl tolla.");

  // Side view with the frames of the topic. world: draw the world frame as well.
  function framesScene(world) {
    var L = new Labels(340, 298), foot = [104, 236], sh = [104, 160], el = [150, 80], wr = [262, 88], fl = [262, 107], tcp = [262, 152];
    [foot, sh, el, wr].forEach(function (p) { L.block(p[0], p[1], 14, 1); });
    var s = GROUND(6, 334, 272) + FR(76, 238, 56, 33, BR, "var(--soft)", 2) + FOOT(104, 238) +
      TUBE([104, 226], sh) + TUBE(sh, el) + TUBE(el, wr) + TUBE(wr, fl, 6) + SYM("R1", [104, 194]) + SYM("R2", sh) + SYM("R3", el) + SYM("R5", wr) + FLANGE([262, 109], [0, 1]) + GRIP([262, 111], tcp) +
      FR(196, 220, 138, 9, BR, "var(--soft)", 1) + FL("208,229 208,271", BR, 4) + FL("322,229 322,271", BR, 4) + FR(240, 199, 44, 20, TX, "var(--bg)", 2) + FT(262, 213.5, "darab", "font-size:12.5px;") +
      AXES([104, 238], [1, 0], [0, -1], 30, C1, "cross", ["X", "", ""]) + FT(146, 242, "X", fc(C1)) + FT(96, 220, "Z", fc(C1), "end") + FT(140, 268, "bázis", fc(C1), "start") +
      AXES([198, 220], [1, 0], [0, -1], 42, C2, "cross", ["", "", ""]) + FT(236, 243, "X", fc(C2)) + FT(187, 184, "Z", fc(C2)) + FT(214, 262, "felhasználói", fc(C2), "start") +
      AXES(tcp, [1, 0], [0, 1], 36, C4, "dot", ["", "", ""]) + FT(306, 157, "X", fc(C4)) + FT(249, 192, "Z", fc(C4)) + FT(252, 140, "TCP", fc(C4), "end") + FT(338, 124, "szerszám", fc(C4), "end") + FT(338, 104, "végperem", "", "end");
    if (world) s += AXES([26, 272], [1, 0], [0, -1], 38, BR, "cross", ["", "", ""]) + FT(63, 262, "X", fc(BR)) + FT(26, 226, "Z", fc(BR)) + FT(6, 296, "világ", fc(BR) + HALO, "start") +
      FT(11, 266, "Y", fc(BR) + HALO) + FT(92, 255, "Y", fc(C1) + HALO) + FT(186, 238, "Y", fc(C2) + HALO) + FT(249, 162, "Y", fc(C4) + HALO);
    return '<g transform="translate(0 -56)">' + s + '</g>'; // nothing above the elbow: crop
  }
  var FIG_THREE = fig(228, "Robotkar oldalnézetben három kerettel: bázis a robot talpánál, szerszámkeret a szerszám csúcsánál, felhasználói keret az asztal sarkán", framesScene(false),
    "A bázis és a felhasználói keret Y tengelye a lapba mutat, a szerszámé a lapból feléd. (A csukló a kar egy mozgatható tengelye, R1–R6 a forgó csuklók sorszáma a talptól. Az R4 és R6 csuklót nem rajzoltuk.)");
  var FIG_FOUR = fig(246, "Robotkar oldalnézetben négy kerettel: világ a cella sarkában, bázis a robot talpánál, szerszámkeret a TCP-nél, felhasználói keret az asztal sarkán", framesScene(true),
    "Ezt a rajzot tudd fejből: négy keret, mindegyik jobbkezes (a jobbkéz-szabályt követi). Az Y a lapra merőleges: a világ, a bázis és a felhasználói keretben a lapba mutat (kereszt), a szerszámkeretben feléd (pont). A szerszám Z tengelye a munkadarab felé mutat.");

  var FIG_BAGS = fig(150, "Két ember azonos szatyrot tart: egyik a teste mellett, a másik nyújtott karral, ott nagyobb a forgatóhatás a vállon",
    [[0, 64, "közel tartva", "könnyű", GO], [170, 128, "nyújtott karral", "nehéz", BA]].map(function (q) {
      var x = q[0] + 34, hx = q[0] + (q[1] === 64 ? 66 : 122);
      return FC(x, 30, 11, TX) + FL(x + ",41 " + x + ",92 " + (x - 10) + ",128", TX, 4) + FL(x + ",92 " + (x + 10) + ",128", TX, 4) + (q[1] === 64 ? FL(x + ",50 " + (x + 10) + ",72 " + hx + ",62", TX, 4) : FL(x + ",50 " + hx + ",50", TX, 4)) +
        FL(hx + "," + (q[1] === 64 ? 62 : 50) + " " + hx + ",78", TX, 2) + FR(hx - 13, 78, 26, 26, C2, "var(--soft)", 4) + FT(q[0] + 85, 146, q[2] + ": " + q[3], fc(q[4]));
    }).join("") + FL("170,8 170,130", "var(--border)", 1.5),
    "Ugyanaz a szatyor. A válladnak kinyújtott karral nehezebb megtartani.");

  // Flange, bent tool, TCP offset and centre of gravity
  var FIG_OFFSET = fig(262, "Végperem alulról kiálló, hajlított szerszámmal: a TCP helye X és Z távolsággal mérve a végperem közepétől, a súlypont külön jelölve",
    TUBE([120, 6], [120, 34], 14) + FL("88,42 152,42", TX, 6) + FT(82, 46, "végperem", BOLD, "end") +
    FL("120,46 120,130 200,206", C3, 8, "stroke-linecap:round;") + AXES([120, 42], [1, 0], [0, 1], 62, TX, "dot", ["", "", ""]) + FT(190, 38, "X") + FT(108, 108, "Z") +
    AXES([200, 206], [0.725, -0.688], [0.688, 0.725], 40, C4, "dot", ["", "", ""]) + FT(238, 176, "X", fc(C4)) + FT(236, 240, "Z", fc(C4)) + FT(190, 228, "TCP", fc(C4), "end") +
    FL("126,42 296,42", BR, 1, DASH) + FL("208,206 296,206", BR, 1, DASH) + FA(284, 124, 284, 43) + FA(284, 124, 284, 205) + FT(292, 128, "Z", BOLD, "start") +
    FL("120,112 120,252", BR, 1, DASH) + FL("200,214 200,252", BR, 1, DASH) + FA(160, 246, 121, 246) + FA(160, 246, 199, 246) + FT(160, 259, "X", BOLD) +
    FC(140, 142, 8, C2) + '<path d="M140 142 v-8 a8 8 0 0 1 8 8 z M140 142 v8 a8 8 0 0 1 -8 -8 z" style="fill:' + C2 + '"/>' + FT(154, 136, "súlypont", fc(C2), "start"),
    "TCP-beállítás: a csúcs helye és iránya a végperemtől mérve. Ennél a hajlított szerszámnál az X távolság sem nulla, és a szerszám kerete el is fordul. A súlypont a terhelési adatok közé tartozik.");

  // Worked example, scale 0.5 px/mm: user origin (400; 200), 30 degrees, local (100; 50)
  var FIG_TRANS = (function () {
    var S = 0.56, X0 = 26, Y0 = 212, P = function (p) { return [X0 + p[0] * S, Y0 - p[1] * S]; }, F = { o: [400, 200], a: 30 };
    var o = P(F.o), p = P(out(F, [100, 50])), q = P(out(F, [100, 0])), L = new Labels(340, 240);
    var s = AXES(P([0, 0]), [1, 0], [0, -1], 60, C1, "dot", ["X", "Y", ""]) + FT(92, 206, "X", fc(C1)) + FT(38, 156, "Y", fc(C1), "start") + FT(14, 234, "bázis", fc(C1), "start") +
      dashed(P([0, 0]), o, C1) + FT(116, 138, "(400; 200)", fc(C1)) + AXES(o, [cs(30), -sn(30)], [-sn(30), -cs(30)], 78, C2, "dot", ["", "", ""]) + FT(328, 58, "X", fc(C2)) + FT(196, 30, "Y", fc(C2)) + FT(262, 122, "felhasználói", fc(C2), "start") +
      dashed(q, p, TX) + FC(p[0], p[1], 5, C3, C3) + FT(p[0] + 4, p[1] - 12, "P", BOLD + "font-size:15px;", "start") + FL(o[0] + "," + o[1] + " " + (o[0] + 74) + "," + o[1], BR, 1, DASH) +
      FT(o[0] + 60, o[1] - 7, "30°") + FT(128, 172, "P a felhasználóiban: (100; 50)", fc(C2), "start") + FT(128, 192, "P a bázisban: (461,6; 293,3)", fc(C1), "start") + FT(128, 212, "ugyanaz a pont, két számpár", MUT, "start");
    return fig(240, "Bázis és hozzá képest eltolt, 30 fokkal elforgatott felhasználói keret felülnézetben, a P pont mindkét keretben megadva", s, "Felülnézet, milliméterben. A Z tengely mindkét keretben feléd mutat.");
  })();

  // Colour-sorting cell, top view, 0.27 px/mm: World (0; 0), Base (0; -900) turned by +90 degrees, Part (0; -331.51)
  var FIG_CELL = (function () {
    var K = 0.27, W = [112, 52], B = [112, 295], T = [112, 141.5], q = [T[0] + 150 * K, T[1] + 150 * K], h1 = 215 * K;
    var s = FR(f1(T[0] - h1), f1(T[1] - h1), f1(2 * h1), f1(2 * h1), BR, "var(--soft)", 3) + FR(B[0] - 20, B[1] - 20, 40, 40, BR, "var(--soft)", 5) +
      FL("120,52 326,52", BR, 1, DASH) + FL("120,141.5 252,141.5", BR, 1, DASH) + FL("134,295 326,295", BR, 1, DASH) +
      FA(186, 96, 186, 53) + FA(186, 96, 186, 140.5) + FT(192, 100, "331,51", "", "start") + FA(186, 218, 186, 142.5) + FA(186, 218, 186, 294) + FT(192, 222, "568,49", "", "start") + FA(268, 170, 268, 53) + FA(268, 170, 268, 294) + FT(274, 174, "900", "", "start") +
      AXES(W, [1, 0], [0, -1], 36, TX, "dot", ["", "", ""]) + FT(156, 46, "X") + FT(124, 22, "Y") + FT(100, 57, "World", BOLD, "end") +
      AXES(T, [1, 0], [0, -1], 40, C2, "dot", ["", "", ""]) + FT(149, 134, "X", fc(C2)) + FT(124, 112, "Y", fc(C2)) + FT(102, 146, "Part", fc(C2), "end") +
      AXES(B, [0, -1], [-1, 0], 46, C1, "dot", ["", "", ""]) + FT(124, 254, "X", fc(C1)) + FT(62, 285, "Y", fc(C1)) + FT(112, 331, "Base (a robot talpa)", fc(C1)) +
      FC(f1(q[0]), f1(q[1]), 4.5, C3, C3) + FT(f1(q[0] - 9), f1(q[1] + 4), "K", BOLD + "font-size:15px;", "end");
    return fig(340, "Színválogató cella felülnézetben: a World keret fent, alatta a Part keret a tálca közepén, legalul a Base a robot talpánál, a Base elfordítva", s, "Felülnézet, távolságok milliméterben. A szürke négyzet a tálca (körvonala vázlatos). Mindhárom Z tengely feléd mutat.");
  })();

  // Empty gripper and gripper with part, 1 px/mm: flange, centre of gravity, TCP
  var FIG_COG = (function () {
    function G(x, y) { return FC(x, y, 7, C2) + '<path d="M' + x + " " + y + " v-7 a7 7 0 0 1 7 7 z M" + x + " " + y + " v7 a7 7 0 0 1 -7 -7 z\" style=\"fill:" + C2 + '"/>'; }
    function one(x, t, m) { return FT(x + 14, 16, t, BOLD) + FT(x + 14, 34, m, fc(C2)) + TUBE([x, 48], [x, 56], 12) + FL((x - 24) + ",62 " + (x + 24) + ",62", TX, 6) + FL(x + ",65 " + x + ",106", C3, 9) + FL((x - 16) + ",164 " + (x - 16) + ",106 " + (x + 16) + ",106 " + (x + 16) + ",164", C3, 6); }
    return fig(226, "Megfogó üresen és tárggyal: a súlypont üresen 50 mm-re, tárggyal 100 mm-re van a végperemtől", one(46, "üres megfogó", "0,5 kg") + G(46, 112) + FT(70, 106, "súlypont", fc(C2), "start") + FT(70, 122, "50 mm", fc(C2), "start") +
      FL("170,8 170,218", "var(--border)", 1.5) + one(222, "tárggyal", "1,5 kg") + FR(208.5, 152, 27, 60, TX, "var(--bg)", 2) + G(222, 162) + FT(246, 158, "súlypont", fc(C2), "start") + FT(246, 174, "100 mm", fc(C2), "start") + FT(242, 206, "tárgy", MUT, "start") + FT(74, 66, "végperem", MUT, "start") + FT(250, 66, "végperem", MUT, "start"),
      "A súlypont távolsága a végperem közepétől mérve. A megfogott tárgy nemcsak növeli a terhelést, hanem a közös súlypontot is kijjebb viszi.");
  })();

  // Several-point TCP measurement: same tip, different orientations
  var FIG_TIP = fig(226, "Egy rögzített mérőcsúcshoz négy különböző irányból visszük a szerszámcsúcsot; a végperem helye mindig más, a csúcs ugyanott van",
    [-58, -20, 22, 60].map(function (a, i) {
      var T = [170, 172], d = [sn(a), -cs(a)], f = plus(T, d, 118), e = plus(T, d, 146);
      return TUBE(f, e, 7) + PEN(f, T) + FLANGE(f, d) + FT(f1(T[0] + d[0] * 160 + (i === 0 ? -2 : i === 3 ? 2 : 0)), f1(T[1] + d[1] * 160 + 4), (i + 1) + ".", BOLD);
    }).join("") + '<polygon points="170,172 161,206 179,206" style="fill:var(--muted)"/>' + GROUND(110, 230, 206) + TCPM([170, 172]) + FT(240, 190, "rögzített", "", "start") + FT(240, 206, "mérőcsúcs", "", "start") + FT(100, 190, "közös pont", fc(C4)),
    "Négy állás, egy közös pont. A vezérlő megkeresi, hol kell lennie a csúcsnak a végperemhez képest, hogy mind a négy állásban ugyanoda essen.");
  // ---------------------------------------------------------------- 3D figures (assets/solid.js, assets/solid-kit.js)
  var K = window.Solid && Solid.kit, AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1], DN = [0, 0, -1], NY = [0, -1, 0];
  function fig3(name, html) { return html.replace('<div style="margin:14px 0">', '<div class="solid-fig" data-solid="' + name + '">').replace("<p style", "<p data-cap style"); }
  function three(box, sk, spec, ctx) { if (!K) { box.appendChild(sk); return null; } return K.into(box, sk, spec, function () { touch(ctx); }); }
  function at(p, v, k) { return [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k]; }
  function p3(p, z) { return [p[0], p[1], z]; }
  function dir2(a) { return [cs(a), sn(a), 0]; }
  // Frame F of the plane drawings as arrows at height z; F.m = -1: Z points down
  function flat3(b, F, z, L, col, kind, names) { K.frame(b, p3(F.o, z), dir2(F.a), dir2(F.a + 90 * (F.m || 1)), [0, 0, F.m || 1], L, col, kind, names); }
  function name3(b, p, t, kind, dx, dy) { b.label(p, t, kind, dx, dy); }
  // Six-axis arm of the side view: joints from fkSide-like points [x, z]
  function sideArm(b, k, o) { K.arm(b, { s: k.s, e: k.e, w: k.w, f: k.f }, o); }

  function person(b, x, far) {
    var c = b.c, s = [x, 0, 140], hand = far ? [x + 66, 0, 138] : [x + 24, 0, 84], col = far ? c.bad : c.good;
    b.ball([x, 0, 171], 14, c.steel); b.rod([x, 0, 92], [x, 0, 150], 15, c.body); b.ball([x, 0, 150], 15, c.body); b.ball([x, 0, 92], 15, c.body);
    [-9, 9].forEach(function (y) { b.rod([x, y, 90], [x, y, 6], 8, c.dark); b.block([x + 6, y, 4], AX, AZ, [30, 14, 8], c.dark); });
    b.ball(at(s, NY, 15), 9, col); if (far) b.rod(at(s, NY, 15), at(hand, NY, 15), 6.5, c.body); else { b.rod(at(s, NY, 15), [x + 12, -15, 110], 6.5, c.body); b.ball([x + 12, -15, 110], 6.5, c.body); b.rod([x + 12, -15, 110], at(hand, NY, 15), 6.5, c.body); }
    var hd = at(hand, NY, 15); b.ball(hd, 8, c.steel); b.rod(hd, at(hd, DN, 26), 1.6, c.dark); b.block(at(hd, DN, 42), AX, AZ, [32, 22, 34], c.T);
    b.arrow(at(hd, DN, 58), at(hd, DN, 88), 2.4, c.bad); b.label([x + (far ? 30 : 0), 0, -8], far ? "kinyújtva: nehéz" : "közel: könnyű", far ? "bad" : "good", 0, 12);
  }
  // Bent tool under the flange; sizes in mm
  var BT = { bend: [0, 0, -132], tip: [120, 0, -246], cog: [30, 0, -150], x: [0.725, 0, 0.688], z: [0.688, 0, -0.725] };
  // Four positions of the tool at the measuring tip: tilt from the vertical and direction of the tilt
  var TIPS = [[52, 190], [30, 265], [34, 15], [58, -35]];
  function tipDir(q) { return [sn(q[0]) * cs(q[1]), sn(q[0]) * sn(q[1]), cs(q[0])]; }
  function tipTool(b, d, n, a) { var T = [0, 0, 0], f = at(T, d, 150); K.pen(b, f, T, { a: a, k: 0.9 }); K.wrist(b, f, [-d[0], -d[1], -d[2]], { a: a, l: 62, k: 0.9 }); if (n) b.label(at(T, d, 226), n, ""); }
  function spike(b, h2) { b.cone([0, 0, -h2], [0, 0, 0], 15, 0.8, b.c.dark); b.drum([0, 0, -h2 + 4], AZ, 46, 8, b.c.steel); }

  // Colour-sorting cell, world coordinates; the robot stands at (0; -900) and is turned by 90 degrees
  var CB3 = [0, -900], CT = [0, -331.51], CK = [150, -481.51];

  var SOLIDS = {
    bags: { label: "Két ember azonos szatyrot tart: egyik a teste mellett, a másik nyújtott karral, ott nagyobb a forgatóhatás a vállon.", cap: "Ugyanaz a szatyor. A válladnak (színes pont) kinyújtott karral nehezebb megtartani.", ratio: 1.45, cam: { yaw: -72, pitch: 8, at: [22, 0, 84], r: 128 },
      build: function (b) { person(b, -72, false); person(b, 62, true); } },
    three: { label: "Robotkar három kerettel: bázis a robot talpánál, szerszámkeret a szerszám csúcsánál, felhasználói keret az asztal sarkán.", ratio: 1.25, cam: { yaw: -66, pitch: 16, at: [330, 0, 365], r: 545 },
      cap: "Kék: bázis. Narancs: felhasználói keret az asztal sarkán. Zöld: szerszámkeret, a Z tengelye a munkadarab felé mutat. (A csukló a kar egy mozgatható tengelye, R1–R6 a forgó csuklók sorszáma a talptól. Az R4 és R6 csuklót nem rajzoltuk.)",
      state: { x: 0 }, build: function (b, s) {
        var c = b.c, k = fkSide(ikSide([610 + s.x, 330], -90)), u = [400, -190, 170];
        sideArm(b, k, { names: { R1: 1, R2: 1, R3: 1, R5: 1 } }); K.grip(b, p3([k.f[0], 0], k.f[1]), [k.t[0], 0, k.t[1]], AX, 34);
        K.table(b, { o: [u[0], u[1]], a: 0 }, 500, 0, 380, u[2]); b.block([620, -20, u[2] + 32], AX, AZ, [90, 90, 64], c.warn); b.label([620, -65, u[2] + 30], "darab", "", 62, 14);
        K.frame(b, [0, 0, 0], AX, AY, AZ, 210, c.R, "blue"); b.label([0, -98, 0], "bázis", "blue", -6, 16);
        K.frame(b, u, AX, AY, AZ, 170, c.T, "orange"); b.label(u, "felhasználói", "orange", 34, 22);
        K.frame(b, [k.t[0], 0, k.t[1]], AX, NY, DN, 130, c.tcp, "tcp"); b.label([k.t[0], 0, k.t[1]], "szerszám (TCP)", "tcp", 62, -22);
      }, play: { secs: 5, steps: 4, at: function (v) { return { x: Math.sin(v * 2 * Math.PI) * 130 }; }, text: function () { return "A szerszámkeret a szerszámmal megy, a másik kettő áll."; } } },
    offset: { label: "Végperemre szerelt, hajlított szerszám: a TCP helye X és Z távolsággal mérve a végperem közepétől, a súlypont külön jelölve.", ratio: 1.15, floor: false, cam: { yaw: -68, pitch: 12, at: [52, 0, -122], r: 192 },
      cap: "TCP-beállítás: a csúcs helye és iránya a végperemtől mérve. Ennél a hajlított szerszámnál az X távolság sem nulla, és a szerszám kerete (zöld) el is fordul. A súlypont (narancs) a terhelési adatok közé tartozik.",
      build: function (b) {
        var c = b.c, o = [0, 0, 0], t = BT.tip;
        K.wrist(b, o, DN, { l: 60 }); b.rod(o, BT.bend, 10, c.G); b.ball(BT.bend, 10, c.G); b.rod(BT.bend, at(t, BT.z, -34), 10, c.G); b.cone(at(t, BT.z, -34), t, 10, 1.5, c.G);
        K.frame(b, o, AX, NY, DN, 82, c.text, ""); K.frame(b, t, BT.x, NY, BT.z, 58, c.tcp, "tcp"); K.cog(b, BT.cog, 9); b.label(BT.cog, "súlypont", "orange", 42, -10); b.label([-32, 0, -4], "végperem", "", -30, 0); b.label(t, "TCP", "tcp", -26, 10);
        K.dim(b, [184, 0, 0], [184, 0, t[2]], "Z távolság", "", 1.8); K.dim(b, [0, 0, -282], [t[0], 0, -282], "X távolság", "", 1.8, 0, 14);
        [[[96, 0, 0], [184, 0, 0]], [t, [184, 0, t[2]]], [[0, 0, -100], [0, 0, -282]], [t, [t[0], 0, -282]]].forEach(function (q) { b.tube(q, 0.9, c.line, 7); });
      } },
    trans: { label: "Bázis és hozzá képest eltolt, 30 fokkal elforgatott felhasználói keret, a P pont mindkét keretben megadva.", cap: "Milliméterben. A két keret egy síkban van, a Z tengelyük felfelé mutat. Felülről nézve ugyanaz, mint a vázlat.", ratio: 1.5, cam: { yaw: -80, pitch: 46, at: [290, 160, 40], r: 262 }, floor: { r: 620 },
      build: function (b) {
        var c = b.c, F = { o: [400, 200], a: 30 }, p = out(F, [100, 50]), q = out(F, [100, 0]);
        K.table(b, { o: out(F, [-30, -30]), a: 30 }, 270, 0, 200, 0, { t: 10, a: 0.22, col: c.T });
        flat3(b, { o: [0, 0], a: 0 }, 0, 130, c.R, "blue"); flat3(b, F, 0, 170, c.T, "orange"); b.label([0, 0, 0], "bázis", "blue", -8, 18); b.label([400, 200, 0], "felhasználói", "orange", 52, 18);
        b.tube([[0, 0, 2], [400, 200, 2]], 3, c.R, 16); b.label([200, 100, 0], "(400; 200)", "blue", 8, 18); b.tube([p3(q, 2), p3(p, 2)], 3, c.text, 9); b.tube([[400, 200, 1], [560, 200, 1]], 2, c.line, 10);
        b.turn([400, 200, 0], AZ, 92, 3, 0, 30, c.dark, AX); b.label([505, 226, 0], "30°", "", 40, 4);
        b.over = true; b.ball(p3(p, 4), 10, c.G); b.over = false; b.label(p3(p, 0), "P (100; 50)", "orange", 62, -34); b.label(p3(p, 0), "P (461,6; 293,3)", "blue", 74, -14);
      } },
    cell: { label: "Színválogató cella: a World keret hátul, előtte a Part keret a tálca közepén, legelöl a Base a robot talpánál, a Base elfordítva.", ratio: 1.15, cam: { yaw: -62, pitch: 38, at: [40, -420, 40], r: 610 }, floor: { r: 1050 },
      cap: "Távolságok milliméterben. A lap a tálca (alakja vázlatos), a kar helyzete példa. Mindhárom Z tengely felfelé mutat, a Base az X és Y irányában el van fordulva.",
      build: function (b) {
        var c = b.c; K.table(b, { o: [-215, CT[1] - 215], a: 0 }, 430, 0, 430, 0, { t: 12 });
        K.place(b, p3(CB3, 0), 90, function () { var t = [CK[1] + 900, -CK[0], 24], J = K.down(t); K.arm(b, J, { k: 0.72 }); K.grip(b, [t[0], t[1], J.f[1]], t, unit2(t), 38, { k: 0.9 }); });
        flat3(b, { o: [0, 0], a: 0 }, 2, 170, c.text, ""); flat3(b, { o: CT, a: 0 }, 2, 170, c.T, "orange"); flat3(b, { o: CB3, a: 90 }, 2, 210, c.R, "blue");
        b.label([0, 0, 0], "World", "", 22, 26); b.label(p3(CT, 0), "Part", "orange", -28, 12); b.label(p3(CB3, 0), "Base (a robot talpa)", "blue", 0, 34);
        b.over = true; b.ball(p3(CK, 6), 12, c.G); b.over = false; b.label(p3(CK, 0), "K", "purple", 18, 8);
        [[0, CT[1], 330, "331,51"], [CT[1], -900, 330, "568,49"], [0, -900, 460, "900"]].forEach(function (d) { K.dim(b, [d[2], d[0], 2], [d[2], d[1], 2], d[3], "", 3.5); });
        [[0, 460], [CT[1], 330], [-900, 460]].forEach(function (d) { b.tube([[d[0] === CT[1] ? 215 : 90, d[0], 1], [d[1] + 20, d[0], 1]], 1.6, c.line, 14); });
      } },
    tip: { label: "Egy rögzített mérőcsúcshoz négy különböző irányból visszük a szerszámcsúcsot; a végperem helye mindig más, a csúcs ugyanott van.", ratio: 1.2, cam: { yaw: -75, pitch: 14, at: [0, 0, 70], r: 205 }, floor: { z: -62 },
      cap: "Négy állás, egy közös pont. A vezérlő megkeresi, hol kell lennie a csúcsnak a végperemhez képest, hogy mind a négy állásban ugyanoda essen.",
      state: {}, build: function (b, s) {
        spike(b, 62); b.label([0, 0, -34], "rögzített mérőcsúcs", "", 66, 4);
        TIPS.forEach(function (q, i) { tipTool(b, tipDir(q), i + 1 + ".", s.d ? 0.22 : undefined); }); if (s.d) tipTool(b, s.d);
        b.over = true; b.ball([0, 0, 0], 6, b.c.tcp); b.over = false; b.label([0, 0, 0], "közös pont", "tcp", -52, 8);
      }, play: { secs: 7, steps: 4, at: function (u) { var x = u * 4, i = Math.min(3, Math.floor(x)), f = clip((x - i - 0.45) / 0.55, 0, 1), a = tipDir(TIPS[i]), d = tipDir(TIPS[(i + 1) % 4]); f = f * f * (3 - 2 * f); return { d: Solid.unit([0, 1, 2].map(function (k) { return a[k] + (d[k] - a[k]) * f; })) }; }, text: function (u) { return Math.min(4, Math.floor(u * 4) + 1) + ". állás: a csúcs a helyén marad"; } } },
    cog: { label: "Megfogó üresen és tárggyal: a súlypont üresen 50 mm-re, tárggyal 100 mm-re van a végperemtől.", cap: "A súlypont (narancs) távolsága a végperem közepétől mérve. A megfogott tárgy nemcsak növeli a terhelést, hanem a közös súlypontot is kijjebb viszi.", ratio: 1.4, floor: false, cam: { yaw: -80, pitch: 8, at: [0, 0, -40], r: 142 },
      build: function (b) { K.cogPair(b, false); } }
  };
  function unit2(v) { return Solid.unit([-v[1], v[0], 0]); }

  // ---------- parts of the interactive figures ----------
  var TT = 120; // height of the table tops in the top-view widgets
  // SCARA of the top views: B base, tcp in base coordinates, dir: direction of the tool; false: out of reach
  function scara3(b, B, tcp, dir, A, z, hz) {
    var fl = plus(tcp, [cs(dir), sn(dir)], -TO), q = ikTop(fl, A); if (!q) { b.drum(p3(B, 12), AZ, 84, 24, b.c.dark); b.cone(p3(B, 24), p3(B, 270), 58, 50, b.c.body); return false; }
    K.planar(b, B, q, { l1: A, l2: A, z: hz || 330, tz: z, tool: { dir: dir, len: TO }, names: true }); return true;
  }
  function holes3(b, F, list, z) { list.forEach(function (q) { b.drum(p3(out(F, q), z), AZ, 9, 3, b.c.dark); }); }
  function desk3(b, s) {
    var c = b.c, p = [s[0], s[1], 0]; b.block([60, 30, -2], AX, AZ, [124, 64, 4], c.body); [[4, 4], [116, 4], [116, 56], [4, 56]].forEach(function (q) { b.rod([q[0], q[1], -34], [q[0], q[1], -4], 2, c.dark); });
    b.cone(p, [p[0], p[1], 10], 3.6, 4.4, c.G); b.turn([p[0] + 4, p[1], 5.4], AY, 3.2, 0.7, -100, 100, c.G, AX);
    K.frame(b, [0, 0, 0], AX, AY, AZ, 26, c.R, "blue"); K.frame(b, [120, 60, 0], [-1, 0, 0], NY, AZ, 26, c.T, "orange"); b.label([0, 0, 0], "te itt ülsz", "blue", 6, 20); b.label([120, 60, 0], "a barátod itt ül", "orange", -20, -44);
    [[[0, 0], [s[0], 0], s, c.R], [[120, 60], [s[0], 60], s, c.T]].forEach(function (q) { b.tube([p3(q[0], 0.6), p3(q[1], 0.6), p3(q[2], 0.6)], 0.7, q[3], 4); }); b.label([p[0], p[1], 10], "bögre", "", 0, -12);
  }
  function frame3(b, s) { // s: {F: four frames, x, y, dir, sel, V: coordinates of P}
    var c = b.c, F = s.F, p = p3(out(F.u, HOLE), TT), Z = { w: 0, b: 0, u: TT, t: TT + 70 }, C = { w: c.text, b: c.R, u: c.T, t: c.tcp }, Q = { w: "", b: "blue", u: "orange", t: "tcp" }, N = { w: "világ", b: "bázis", u: "felhasználói", t: "szerszám" };
    K.table(b, F.u, 300, 0, 190, TT); holes3(b, F.u, [HOLE], TT); scara3(b, F.b.o, [s.x, s.y], s.dir, ARM, Z.t);
    Object.keys(F).forEach(function (k) {
      if (s.sel !== "all" && s.sel !== k) return; var f = F[k];
      flat3(b, f, Z[k], k === "t" ? 95 : 130, C[k], Q[k]); b.label(p3(f.o, Z[k]), N[k], Q[k], k === "t" ? 34 : -20, k === "t" ? -14 : 18);
      if (s.sel === k) { b.over = true; b.tube([p3(f.o, Z[k]), p3(out(f, [s.V[k][0], 0]), Z[k]), p3(p, Z[k]), p], 4, C[k], 20); b.over = false; }
    });
    b.over = true; b.ball(p, 11, c.G); b.over = false; b.label(p, "P", "purple", 14, 12);
  }
  function jog3(b, s) { // s: {q, frame, trail}
    var c = b.c, k = fkSide(s.q), F = { o: UO, a: SL }, U = [cs(SL), 0, sn(SL)], W = [-sn(SL), 0, cs(SL)], t = [k.t[0], 0, k.t[1]], a = [UO[0], UO[1]], e = out(F, [260, 0]), w = 90, uo = [UO[0], -w, UO[1]];
    b.block([680, 0, 30], AX, AZ, [520, 340, 60], c.steel, 1, 4); var L = [[a[0], -w, 60], [e[0], -w, 60], [e[0], -w, e[1]], [a[0], -w, a[1]]], R = L.map(function (p) { return [p[0], w, p[2]]; });
    b.surface([L, R.slice().reverse(), [L[3], L[2], R[2], R[3]], [L[1], R[1], R[2], L[2]], [L[0], L[3], R[3], R[0]]], c.warn);
    sideArm(b, k, { names: { R2: 1, R3: 1, R5: 1 }, joint: s.frame === "j" ? c.R : c.steel }); K.pen(b, [k.f[0], 0, k.f[1]], t);
    if (s.trail.length > 1) { b.over = true; b.tube(s.trail.map(function (p) { return [p[0], 0, p[1]]; }), 4, c.G, 14); b.over = false; }
    if (s.frame === "j") { b.over = true; b.ball(t, 11, c.tcp); b.over = false; b.label(t, "TCP", "tcp", 28, 0); return; }
    var X = { b: [AX, AY, AZ], u: [U, AY, W], t: [[k.x[0], 0, k.x[1]], NY, [k.z[0], 0, k.z[1]]] }[s.frame], C = { b: c.R, u: c.T, t: c.tcp }[s.frame], n = { b: "blue", u: "orange", t: "tcp" }[s.frame];
    if (s.frame !== "t") { var o = s.frame === "b" ? [0, 0, 0] : uo; K.frame(b, o, X[0], X[1], X[2], 170, C, n, null); b.label(o, s.frame === "b" ? "bázis" : "felhasználói", n, s.frame === "b" ? 0 : -18, 18); } else b.label(t, "szerszám", "tcp", -44, 0);
    K.frame(b, t, X[0], X[1], X[2], 150, C, n, ["+X", "", "+Z"]);
  }
  function table3(b, s) { // s: {R: real frame, S0: stored frame, tc: TCP, dir, ok, pts, T, H}
    var c = b.c, z = TT; K.table(b, s.R, 300, -95, 95, z); holes3(b, s.R, s.H, z);
    if (s.m > 0) scara3(b, s.B, plus(s.tc, s.B, -1), s.dir, 265, z + 4, 270); else { b.drum(p3(s.B, 12), AZ, 84, 24, c.dark); b.cone(p3(s.B, 24), p3(s.B, 210), 58, 50, c.body); }
    flat3(b, s.S0, z + 2, 115, c.T, "orange"); b.label(p3(s.S0.o, z), "tárolt keret", "orange", -30, 18);
    s.T.forEach(function (q) { K.xmark(b, p3(q, z + 5), 15, s.ok ? c.good : c.bad); });
    s.pts.forEach(function (q, i) { b.over = true; b.ball(p3(q, z + 6), 9, c.G); b.over = false; b.label(p3(q, z), i + 1 + ".", "purple", 12, 12); });
  }
  function tray3(b, s) { // everything in Base; s: {R: real tray frame, F: frame of the drawing, T: points of the robot, bad, PT}
    var c = b.c, O = { o: [0, 0], a: 0 }, X = dir2(s.R.a); K.table(b, { o: out(s.R, [-215, -215]), a: s.R.a }, 430, 0, 430, 12, { t: 12 });
    s.PT.forEach(function (q, k) {
      var p = out(s.R, q); if (k < 6) b.block(p3(p, 40), X, AZ, [54, 54, 54], k ? c.warn : c.G); else [[-34, -34], [34, -34], [34, 34], [-34, 34]].forEach(function (v, i, A) { b.tube([p3(out(s.R, plus(q, v)), 15), p3(out(s.R, plus(q, A[(i + 1) % 4])), 15)], 2.2, c.line, 12); });
      K.xmark(b, p3(s.T[k], k < 6 ? 72 : 18), 20, s.bad.indexOf(k) < 0 ? c.good : c.bad);
    });
    var t = p3(s.T[0], 82), J = K.down(t); K.arm(b, J, { k: 0.8 }); K.grip(b, [t[0], t[1], J.f[1]], t, unit2(t), 38, { tcp: false });
    flat3(b, O, 2, 200, c.R, "blue", ["X", "Y", ""]); b.label([0, 0, 0], "Base", "blue", 0, 26); flat3(b, s.F, 74, 120, c.T, "orange", ["X", "Y", ""]); b.label(p3(s.F.o, 74), "Part", "orange", 26, 14); b.label(p3(out(s.R, s.PT[0]), 40), "K", "purple", 26, 6);
  }
  function tcp3(b, s) { // s: {M: tcpModel, up: [x, z], eps, tr: path of the real tip}
    var c = b.c, M = s.M, f = [M.f[0], 0, M.f[1]], t = [M.tip[0], 0, M.tip[1]], q = [M.bel[0], 0, M.bel[1]];
    spike(b, 52); b.label([0, 0, -34], "rögzített mérőcsúcs", "", 78, 6); K.pen(b, f, t); K.wrist(b, f, [-s.up[0], 0, -s.up[1]], { l: 52 });
    b.over = true; if (s.eps) { b.tube(s.tr.map(function (p) { return [p[0], 0, p[1]]; }), 1.4, c.bad, 6); b.tube([f, q], 1.4, c.tcp, 7); } b.ball(t, 5, c.G); b.ball(q, s.eps ? 6 : 7, c.tcp); b.over = false;
    if (s.eps) { b.label(q, "beállított TCP", "tcp", q[0] < t[0] ? -56 : 56, 10); b.label(t, "valódi csúcs", "purple", q[0] < t[0] ? 52 : -52, 0); } else b.label(q, "a kettő egybeesik", "tcp", 0, 22);
  }
  function load3(b, s) { // s: {m, d, sag}; metres to mm
    var c = b.c, J = [0, 0, 0], u = [cs(s.sag), 0, -sn(s.sag)], L = s.d * 1000, p = at(J, u, L), r = Math.round(24 + Math.sqrt(s.m) * 12), e = at(J, u, Math.max(L, 60));
    b.beam([-260, 0, 0], J, AY, 44, 38, 62, c.body); b.drum(J, AY, 42, 92, c.R); b.label(at(J, NY, 48), "R5", "R"); b.rod(J, e, 22, c.body);
    if (s.sag) b.tube([J, [440, 0, 0]], 2, c.line, 14); b.block(p, u, [sn(s.sag), 0, cs(s.sag)], [r * 1.5, r * 1.5, r * 1.5], c.T); b.over = true; b.ball(p, 7, c.text); b.over = false;
    b.arrow(at(p, DN, r * 0.75), at(p, DN, r * 0.75 + 34 + s.m * 9), 6, c.bad); b.label(at(p, DN, r * 0.75 + 34 + s.m * 9), "súly", "bad", 24, -4);
    K.dim(b, [0, 0, 95], [L, 0, 95], num(s.d, 2) + " m", "", 3, 0, -12); b.tube([[0, 0, 45], [0, 0, 112]], 1.5, c.line); b.tube([[L, 0, p[2] + r * 0.75], [L, 0, 112]], 1.5, c.line);
    b.turn(J, AY, 82, 5, 60, 150, c.bad, AZ);
  }
  // ---------------------------------------------------------------- end of 3D figures
  // ---------------------------------------------------------------- interactive figures
  function svgBox(hh, label) { return sv("svg", { viewBox: "0 0 340 " + hh, role: "img", "aria-label": label }); }
  function picker(ctx, label, list, cls, on) { // [[key, text]]
    var bs = {}, el = h("div", { class: cls, role: "group", "aria-label": label }, list.map(function (t) {
      bs[t[0]] = btn(t[1], function () { touch(ctx); set(t[0]); on(t[0]); }); return bs[t[0]];
    }));
    function set(k) { list.forEach(function (t) { press(bs[t[0]], t[0] === k); }); }
    return { el: el, set: set };
  }
  function live() { return h("div", { class: "t18-box", "aria-live": "polite" }); }
  function say(box, lines) { clear(box); lines.forEach(function (l) { box.appendChild(h("p", { class: l[1] || null, text: l[0] })); }); }

  // --- 1. everyday example: a cup on a desk, seen from two corners
  function deskWidget(el, ctx) {
    var r = root(el), c = [80, 20], pic = h("div"), v3, svg = svgBox(220, "Asztal felülnézetben, rajta egy bögre és két sarokból induló tengelyek"), box = live();
    r.appendChild(pic);
    v3 = three(pic, svg, { label: "Asztal, rajta egy bögre és két sarokból induló tengelyek.", ratio: 1.45, floor: { z: -34 }, topYaw: -90, cam: { yaw: -72, pitch: 32, at: [60, 28, -4], r: 66 }, state: c, build: desk3 }, ctx);
    var s1 = slider(ctx, "bögre jobbra", 10, 110, 5, c[0], function (v) { return num(v, 0) + " cm"; }, function (v) { c[0] = v; draw(); });
    var s2 = slider(ctx, "bögre a barátod felé", 10, 50, 5, c[1], function (v) { return num(v, 0) + " cm"; }, function (v) { c[1] = v; draw(); });
    r.appendChild(s1.el); r.appendChild(s2.el); r.appendChild(box);
    function draw() {
      var S = 2.3, x0 = 32, y0 = 186, P = function (p) { return [x0 + p[0] * S, y0 - p[1] * S]; }, m = P(c), a = P([0, 0]), b = P([120, 60]), L = new Labels(340, 220);
      L.block(m[0], m[1], 11, 2);
      var s = FR(x0, y0 - 60 * S, 120 * S, 60 * S, BR, "var(--soft)", 3) +
        dashed(P([0, c[1]]), m, C1) + dashed(P([c[0], 0]), m, C1) + dashed(P([120, c[1]]), m, C2) + dashed(P([c[0], 60]), m, C2) +
        AXES(a, [1, 0], [0, -1], 52, C1, "dot", ["X", "Y", ""], L) + AXES(b, [-1, 0], [0, 1], 52, C2, "dot", ["X", "Y", ""], L) + FC(m[0], m[1], 9, C3, "var(--surface)") + FC(m[0], m[1], 4, C3, C3);
      L.put(m[0], m[1], "bögre", BOLD, 13);
      svg.innerHTML = s + L.svg() + FT(4, 214, "te itt ülsz", fc(C1), "start") + FT(336, 16, "a barátod itt ül", fc(C2), "end");
      say(box, [["Tőled mérve: " + c[0] + " cm jobbra, " + c[1] + " cm előre."], ["A barátodtól mérve: " + (120 - c[0]) + " cm jobbra, " + (60 - c[1]) + " cm előre."],
        [c[0] === 60 && c[1] === 30 ? "A bögre most az asztal közepén áll, ezért kivételesen egyformák a számok." : "Egy bögre, két számpár. Mindkettő helyes, csak más saroktól, más irányba mér."]]);
      if (v3) v3.set(c);
    }
    draw();
    return function () { if (v3) v3.stop(); };
  }

  // --- top view: SCARA arm (R1, R2, R4), base at B (world), tool offset TO along the tool direction
  var ARM = 320, TO = 80; // both links have the same length
  function ikTop(p, A) { // flange position in the base frame -> joint angles, elbow on the left; null: out of reach
    var d = Math.hypot(p[0], p[1]), c = d * d / (2 * A * A) - 1;
    if (c > 1 || c < -1 || d < 60) return null;
    var q2 = -Math.acos(c) / D2R, q1 = Math.atan2(p[1], p[0]) / D2R - q2 / 2;
    return [q1, q2];
  }
  function armTop(P, B, tcp, dir, L, A) { A = A || ARM; // B: base origin, tcp in base coordinates, dir: tool direction in the base; returns svg or null
    var fl = plus(tcp, [cs(dir), sn(dir)], -TO), q = ikTop(fl, A); if (!q) return null;
    var b = P(B), e = P(plus(B, [A * cs(q[0]), A * sn(q[0])])), w = P(plus(B, fl)), t = P(plus(B, tcp));
    if (L) { L.block(b[0], b[1], 14, 1); L.block(e[0], e[1], 14, 1); L.block(w[0], w[1], 14, 1); L.block(t[0], t[1], 8, 1); L.block((b[0] + e[0]) / 2, (b[1] + e[1]) / 2, 9); L.block((e[0] + w[0]) / 2, (e[1] + w[1]) / 2, 9); }
    return FR(b[0] - 19, b[1] - 19, 38, 38, BR, "var(--soft)", 5) + TUBE(b, e) + TUBE(e, w) + FL(xy(w) + " " + xy(t), C3, 5) + SYM("R1", b) + SYM("R2", e) + SYM("R4", w) + TCPM(t);
  }
  function tableTop(P, F, y0, y1, len, holes, solid) { // table outline and holes given in the user frame F (in P's coordinates)
    var c = [[0, y0], [len, y0], [len, y1], [0, y1]].map(function (p) { return xy(P(out(F, p))); }).join(" ");
    return '<polygon points="' + c + '" style="fill:var(--soft);stroke:' + BR + ';stroke-width:2"/>' + (holes || []).map(function (q) { var p = P(out(F, q)); return FC(f1(p[0]), f1(p[1]), 5.5, TX); }).join("");
  }

  // --- 2. frame explorer
  var HOLE = [150, 90];
  function frameWidget(el, ctx) {
    var NAMES = { w: "Világ", b: "Bázis", u: "Felhasználói", t: "Szerszám" }, COL = { w: BR, b: C1, u: C2, t: C4 };
    var r = root(el), pic = h("div"), v3, st, sel = "b", what = "asztal", snap, svg = svgBox(292, "Cella felülnézetben: robotkar, asztal, rajta a P pont, és a választott koordináta-rendszer"), tab = h("div"), box = live(), ctl = h("div");
    var pk = picker(ctx, "Melyik keretet rajzoljuk?", [["w", "Világ"], ["b", "Bázis"], ["u", "Felhasználói"], ["t", "Szerszám"], ["all", "Mind a négy"]], "t18-cols", function (k) { sel = k; draw(); });
    var pw = picker(ctx, "Mit mozgatunk?", [["asztal", "Asztal"], ["kar", "Szerszám"], ["talp", "Robot talpa"]], "t18-three", function (k) { what = k; mark(); build(); draw(); });
    r.appendChild(h("p", { class: "t18-lab", text: "Melyik keretet rajzoljuk?" })); r.appendChild(pk.el); r.appendChild(pic); r.appendChild(tab);
    v3 = three(pic, svg, { label: "Cella: robotkar, asztal, rajta a P pont, és a választott koordináta-rendszer.", ratio: 1.25, cam: { yaw: -70, pitch: 42, at: [420, 240, 130], r: 450 }, build: frame3 }, ctx);
    r.appendChild(h("p", { class: "t18-lab", text: "Mit mozgatunk?" })); r.appendChild(pw.el); r.appendChild(ctl); r.appendChild(box);
    r.appendChild(h("div", { class: "t18-row" }, btn("↺ Alaphelyzet", function () { touch(ctx); reset(); })));
    r.appendChild(h("p", { class: "t18-note", text: "SCARA robot (vízszintes síkban hajló kar), a TCP a szerszám vége. A P pont a munkadarab egyik furata, az asztallal együtt mozog. A szerszámkeret Z tengelye lefelé, a munkadarab felé mutat, a többié felfelé." }));
    function reset() { st = { dx: 0, ta: 15, x: 260, y: 330, dir: 20, bx: 0 }; what = "asztal"; sel = "b"; pw.set(what); pk.set(sel); mark(); build(); draw(); }
    function frames() { // all in world coordinates
      var B = [330 + st.bx, 130];
      return { w: { o: [0, 0], a: 0 }, b: { o: B, a: 0 }, u: { o: [540 + st.dx, 250], a: st.ta }, t: { o: plus(B, [st.x, st.y]), a: st.dir, m: -1 } };
    }
    function values() { var F = frames(), p = out(F.u, HOLE), o = {}; Object.keys(F).forEach(function (k) { o[k] = into(F[k], p); }); return o; }
    function mark() { snap = values(); }
    function build() {
      clear(ctl);
      var D = { asztal: [["asztal eltolása jobbra", 0, 60, 10, "dx", mm], ["asztal elfordítása", -15, 35, 5, "ta", deg]], kar: [["TCP a bázisban, X", 60, 300, 20, "x", mm], ["TCP a bázisban, Y", 230, 430, 20, "y", mm], ["szerszám elfordítása", -40, 80, 10, "dir", deg]], talp: [["robot talpának eltolása", -100, 100, 10, "bx", mm]] }[what];
      D.forEach(function (d) { ctl.appendChild(slider(ctx, d[0], d[1], d[2], d[3], st[d[4]], d[5], function (v) { st[d[4]] = v; draw(); }).el); });
    }
    function draw() {
      var F = frames(), V = values(), S = 0.325, P = function (p) { return [24 + p[0] * S, 262 - p[1] * S]; }, L = new Labels(340, 292), p = P(out(F.u, HOLE)), s, ax = "";
      L.block(p[0], p[1], 7, 2);
      s = tableTop(P, F.u, 0, 190, 300, [HOLE]) + armTop(P, F.b.o, [st.x, st.y], st.dir, L);
      Object.keys(F).forEach(function (k) {
        if (sel !== "all" && sel !== k) return;
        var f = F[k], o = P(f.o), u = [cs(f.a), -sn(f.a)], v = [-sn(f.a) * (f.m || 1), -cs(f.a) * (f.m || 1)];
        if (sel === k) { var q = P(out(f, [V[k][0], 0])); ax += dashed(o, q, COL[k]) + dashed(q, p, COL[k]); }
        ax += AXES(o, u, v, k === "t" ? 34 : 42, COL[k], k === "t" ? "cross" : "dot", ["X", "Y", ""], L);
      });
      s += ax + FC(f1(p[0]), f1(p[1]), 5.5, C3, C3);
      L.put(p[0], p[1], "P", BOLD + "font-size:15px;");
      if (sel === "all") Object.keys(F).forEach(function (k) { var o = P(F[k].o); L.put(o[0], o[1], { w: "világ", b: "bázis", u: "felhasználói", t: "szerszám" }[k], fc(COL[k]), 16); });
      svg.innerHTML = s + L.svg();
      if (v3) v3.set({ F: F, x: st.x, y: st.y, dir: st.dir, sel: sel, V: V });
      clear(tab);
      var ch = {}; Object.keys(V).forEach(function (k) { ch[k] = dist(V[k], snap[k]) > 0.5; });
      tab.appendChild(h("table", { class: "t18-tab" }, [h("thead", {}, h("tr", {}, ["P pont itt", "X (mm)", "Y (mm)", "változott?"].map(function (t) { return h("th", { text: t }); }))),
        h("tbody", {}, ["w", "b", "u", "t"].map(function (k) { return h("tr", { class: sel === k ? "sel" : null }, [h("td", { text: NAMES[k] }), h("td", { class: "n", text: num(V[k][0], 0) }), h("td", { class: "n", text: num(V[k][1], 0) }), h("td", { class: ch[k] ? "t18-no" : "t18-ok", text: ch[k] ? "igen" : "nem" })]); }))]));
      var moved = ch.w || ch.b || ch.u || ch.t, T = {
        asztal: "Az asztal viszi magával a munkadarabot és a felhasználói keretet. A felhasználói keretben P számai nem változnak, a másik háromban igen.",
        kar: "A robot csak a szerszámát mozgatta. P a helyén maradt, ezért csak a szerszámkeretben mért számai változtak.",
        talp: "A robot talpa mozdult el, a szerszám vele ment. P a cellában nem mozdult: a világ- és a felhasználói számai maradtak, a bázisban és a szerszámkeretben mért számok változtak."
      };
      say(box, [[moved ? T[what] : "Húzd valamelyik csúszkát, és figyeld, melyik sor változik meg a táblázatban!"], [sel === "all" ? "Mind a négy keret látszik. Egyet kiválasztva szaggatott vonal mutatja, hogyan jön ki P két száma." : "A szaggatott vonal: a " + { w: "világ", b: "bázis", u: "felhasználói keret", t: "szerszámkeret" }[sel] + " origójától előbb X, majd Y irányban jutunk el P-hez."]]);
    }
    reset();
    return function () { if (v3) v3.stop(); };
  }

  // --- 3. jogging: articulated arm in side view (X right, Z up), base origin at the foot
  var J0 = 320, J1 = 430, J2 = 400, JT = 190, SL = 20, UO = [520, 90];                       // mm, slope angle, origin of the user frame in the base
  function fkSide(q) { // q: R2, R3 and R5 as absolute-free joint angles; returns points in the base frame
    var a = q[0], b = a + q[1], t = b + q[2], s = [0, J0], e = plus(s, [cs(a), sn(a)], J1), w = plus(e, [cs(b), sn(b)], J2), z = [cs(t), sn(t)];
    return { s: s, e: e, w: w, f: plus(w, z, 70), t: plus(w, z, JT), dir: t, z: z, x: [-z[1], z[0]] };
  }
  function ikSide(tcp, dir) { // elbow up; null: out of reach
    var w = plus(tcp, [cs(dir), sn(dir)], -JT), d = plus(w, [0, J0], -1), L2 = d[0] * d[0] + d[1] * d[1], c = (L2 - J1 * J1 - J2 * J2) / (2 * J1 * J2);
    if (c > 1 || c < -1) return null;
    var q3 = -Math.acos(c) / D2R, q2 = Math.atan2(d[1], d[0]) / D2R - Math.atan2(J2 * sn(q3), J1 + J2 * cs(q3)) / D2R;
    return [q2, q3, dir - q2 - q3];
  }
  var JLIM = [[25, 125, "R2"], [-150, -8, "R3"], [-125, 60, "R5"]];
  function surface(x) { // height of the solid below x: table and the sloping fixture on it
    var u = (x - UO[0]) / cs(SL); return u >= 0 && u <= 260 ? UO[1] + u * sn(SL) : x > 420 ? 60 : 0;
  }
  function hitsSurface(k) { // TCP, flange, wrist and elbow must stay above the solid
    return [k.t, k.f, k.w, k.e].some(function (p, i) { return p[1] < surface(p[0]) + (i ? 25 : 2); });
  }
  function jogStep(q, frame, axis, sign) { // -> {q} or {err}
    var k = fkSide(q), n;
    if (frame === "j") { n = q.slice(); n[axis] += 5 * sign; }
    else {
      var d = { b: [[1, 0], [0, 1]], u: [[cs(SL), sn(SL)], [-sn(SL), cs(SL)]], t: [k.x, k.z] }[frame][axis];
      n = ikSide(plus(k.t, d, 20 * sign), k.dir);
      if (!n) return { err: "Ezt a pontot a kar nem éri el, ezért nem indul el. Válassz másik irányt!" };
      n[2] = ((n[2] + 180) % 360 + 360) % 360 - 180;
    }
    for (var i = 0; i < 3; i++) if (n[i] < JLIM[i][0] - 1e-9 || n[i] > JLIM[i][1] + 1e-9) return { err: "A(z) " + JLIM[i][2] + " csukló elérte a mozgáshatárát, ezért a kar nem lép tovább. Válassz másik irányt!" };
    if (hitsSurface(fkSide(n))) return { err: "Megállítva: a következő lépés az asztalnak vagy a munkadarabnak ütközne. Egy valódi robot ezt magától nem feltétlenül veszi észre!", hit: true };
    return { q: n };
  }
  function jogHome(dir) { return ikSide(plus(out({ o: UO, a: SL }, [130, 0]), [cs(dir), sn(dir)], -130), dir); }
  function jogWidget(el, ctx) {
    var r = root(el), pic = h("div"), v3, q, frame = "b", trail, msg, svg = svgBox(300, "Robotkar oldalnézetben ferde munkadarab fölött, a szerszám csúcsánál a választott keret irányai"), box = live(), keys = h("div");
    var pk = picker(ctx, "Melyik keret szerint mozgatunk?", [["b", "Bázis"], ["t", "Szerszám"], ["u", "Felhasználói"], ["j", "Csukló"]], "t18-cols", function (k) { frame = k; msg = null; build(); draw(); });
    r.appendChild(h("p", { class: "t18-lab", text: "Melyik keret szerint mozgatunk?" })); r.appendChild(pk.el); r.appendChild(pic); r.appendChild(keys); r.appendChild(box);
    v3 = three(pic, svg, { label: "Robotkar ferde munkadarab fölött, a szerszám csúcsánál a választott keret irányai.", ratio: 1.2, cam: { yaw: -76, pitch: 12, at: [430, 0, 400], r: 520 }, build: jog3 }, ctx);
    var bh = btn("↺ Merőleges szerszám", function () { touch(ctx); home(-90 + SL); }), bv = btn("↺ Függőleges szerszám", function () { touch(ctx); home(-90); });
    r.appendChild(h("div", { class: "t18-cols" }, [bh, bv]));
    r.appendChild(h("p", { class: "t18-note", text: "Hattengelyes kar; csak azt a három csuklót jelöltük, amelyik a kar függőleges síkjában mozgat (R2, R3, R5). A munkadarab felülete 20 fokos lejtő, a felhasználói keret ehhez igazodik. Egy lépés 20 mm vagy 5 fok. Az Y irány erre a síkra merőleges, ezért itt nem mozgatjuk." }));
    function home(dir) { q = jogHome(dir); trail = [fkSide(q).t]; msg = null; draw(); }
    function build() {
      clear(keys);
      var N = frame === "j" ? ["R2", "R3", "R5"] : ["X", "Z"], list = [];
      N.forEach(function (n, i) { [1, -1].forEach(function (g) { list.push(btn((g > 0 ? "+" : "−") + n, function () { touch(ctx); go(i, g, n); })); }); });
      keys.appendChild(h("div", { class: frame === "j" ? "t18-four2" : "t18-four" }, list));
    }
    function inView(z) { // joints, flange, tool tip and room for the +Z arrow stay inside the 340 x 300 drawing
      var k = fkSide(z), P = function (p) { return [44 + p[0] * 0.29, 268 - p[1] * 0.29]; };
      return [[k.s, 16], [k.e, 16], [k.w, 16], [k.f, 12], [k.t, 8]].every(function (e) { var u = P(e[0]); return u[0] >= e[1] && u[0] <= 340 - e[1] && u[1] >= e[1]; }) && P(k.t)[1] >= 58;
    }
    function go(i, g, n) {
      var a = fkSide(q), o = jogStep(q, frame, i, g);
      if (o.err) { msg = { bad: true, t: o.err.replace("A(z) R", "Az R") }; draw(); return; }
      if (!inView(o.q)) { msg = { bad: true, t: "Itt véget ér a rajz, ezért nem lépünk tovább. A robot ebben az irányban még mozoghatna. Lépj visszafelé!" }; draw(); return; }
      q = o.q; var b = fkSide(q); trail.push(b.t); if (trail.length > 30) trail.shift();
      var d = plus(b.t, a.t, -1), up = d[1], lab = (g > 0 ? "+" : "−") + n, w = [];
      if (up > 1) w.push(num(up, 0) + " mm-t emelkedett"); if (up < -1) w.push(num(-up, 0) + " mm-t süllyedt");
      if (d[0] > 1) w.push(num(d[0], 0) + " mm-t távolodott a talptól"); if (d[0] < -1) w.push(num(-d[0], 0) + " mm-t közeledett a talp felé");
      msg = { t: lab + (frame === "j" ? ": egyetlen csukló fordult 5 fokot. A TCP " : " a választott keretben. A TCP ") + (w.length ? w.join(" és ") : "alig mozdult") + (frame === "j" ? ", közben a szerszám is elfordult." : ". A szerszám dőlése nem változott.") };
      draw();
    }
    function draw() {
      var S = 0.29, P = function (p) { return [44 + p[0] * S, 268 - p[1] * S]; }, k = fkSide(q), L = new Labels(340, 300), t = P(k.t), F = { o: UO, a: SL }, u, v, c, s;
      [[0, 60], k.s, k.e, k.w].forEach(function (p) { var z = P(p); L.block(z[0], z[1], 15, 1); }); var fp = P(k.f); L.block(fp[0], fp[1], 9, 1); L.block(t[0], t[1], 6, 1);
      [[k.s, k.e], [k.e, k.w]].forEach(function (z) { var a = P(z[0]), b = P(z[1]); [0.25, 0.5, 0.75].forEach(function (g) { L.block(a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, 7); }); });
      var poly = [[420, 0], [420, 60], [940, 60], [940, 0]], fix = [out(F, [0, 0]), out(F, [260, 0]), [out(F, [260, 0])[0], 60], [UO[0], 60]];
      s = GROUND(6, 334, 268) + [poly, fix].map(function (g, i) { return '<polygon points="' + g.map(P).map(xy).join(" ") + '" style="fill:' + (i ? "var(--bg)" : "var(--soft)") + ";stroke:" + (i ? TX : BR) + ';stroke-width:2"/>'; }).join("") +
        FT(292, 263, "asztal", MUT) + FOOT(44, 268) + TUBE(P([0, 40]), P(k.s)) + TUBE(P(k.s), P(k.e)) + TUBE(P(k.e), P(k.w)) + TUBE(P(k.w), P(k.f), 6) + SYM("R2", P(k.s)) + SYM("R3", P(k.e)) + SYM("R5", P(k.w));
      s += PEN(fp, t) + FLANGE(fp, [k.z[0], -k.z[1]]);
      if (trail.length > 1) s += FL(trail.map(P).map(xy).join(" "), C3, 2, "stroke-dasharray:2 3;") + trail.slice(0, -1).map(function (p) { var z = P(p); return FC(f1(z[0]), f1(z[1]), 2, C3, C3); }).join("");
      if (frame !== "j") {
        c = { b: C1, u: C2, t: C4 }[frame]; u = { b: [1, 0], u: [cs(SL), -sn(SL)], t: [k.x[0], -k.x[1]] }[frame]; v = { b: [0, -1], u: [-sn(SL), -cs(SL)], t: [k.z[0], -k.z[1]] }[frame];
        if (frame !== "t") s += AXES(P(frame === "b" ? [0, 0] : UO), u, v, 40, c, "cross", ["", "", ""]);
        s += AXES(t, u, v, 42, c, frame === "t" ? "dot" : "cross", ["+X", "+Z", ""], L);
        L.put.apply(L, P(frame === "b" ? [0, 0] : frame === "u" ? UO : k.t).concat([{ b: "bázis", u: "felhasználói", t: "szerszám" }[frame], fc(c), 14]));
      } else s += TCPM(t);
      svg.innerHTML = s + L.svg(); if (v3) v3.set({ q: q.slice(), frame: frame, trail: trail.slice() });
      var ds = k.dir + 90, tip = { b: "A bázis +Z iránya függőlegesen felfelé visz, akárhogy dől a szerszám.", t: "A szerszám +Z iránya a szerszám csúcsa felé, vagyis előre, a munkadarab felé visz. Visszahúzni itt a −Z gombbal kell.", u: "A felhasználói +Z a lejtőre merőlegesen, a felülettől elfelé visz.", j: "Csuklónként mozgatva a TCP ív mentén megy, és a szerszám dőlése is változik." }[frame];
      say(box, [[msg ? msg.t : "Nyomj meg egy iránygombot, és figyeld, merre megy a szerszám csúcsa!", msg && msg.bad ? "t18-no" : null], [tip], [Math.abs(ds - SL) < 0.5 ? "A szerszám most merőleges a felületre: a szerszám −Z és a felhasználói +Z iránya ugyanaz." : Math.abs(ds) < 0.5 ? "A szerszám most függőleges: a szerszám −Z és a bázis +Z iránya ugyanaz." : "A szerszám " + deg(Math.abs(ds)) + "-kal dől a függőlegeshez képest."]]);
      box.firstChild.className = msg && msg.bad ? "t18-no" : "";
    }
    pk.set(frame); build(); home(-90 + SL);
    return function () { if (v3) v3.stop(); };
  }

  // --- 4. the table is moved; three-point measurement; the third point may be taken on the wrong side
  function frameFrom3(o, x, y) { // origin, point on +X, point on the +Y side; all in the base frame, taken in the plane of the table
    var a = Math.atan2(x[1] - o[1], x[0] - o[0]) / D2R, d = rot(plus(y, o, -1), -a);
    return { o: o, a: a, m: d[1] >= 0 ? 1 : -1 };
  }
  function tableWidget(el, ctx) {
    var y0 = -95, y1 = 95, HO = [[80, 25], [80, 70], [240, 70], [240, -45]];
    var UP = { "1": [0, 0], "2": [270, 0], "3": [130, 95], "4": [130, -95] }, B = [250, 110];
    var st = { dx: 0, a: 0 }, S0, got = [], pts = [], note = "", svg = svgBox(318, "Asztal felülnézetben négy furattal; keresztek mutatják, hová menne a robot"), box = live(), r = root(el), pic = h("div"), v3;
    function real() { return { o: plus([185, 330], [st.dx, st.dx * 0.4]), a: 10 + st.a }; }
    function restart() { st.dx = 0; st.a = 0; S0 = Object.assign({ m: 1 }, real()); got = []; pts = []; note = ""; }
    restart();
    var p = player(ctx, { end: function () { return 3; }, ms: function () { return 1100; }, cont: true, draw: function () { draw(); }, next: function (x) { return Math.floor(x + 1e-6) + 1; }, prev: function (x) { return Math.ceil(x - 1e-6) - 1; } });
    p.pos = 0; p.fin = false;
    var s1 = slider(ctx, "asztal eltolása", 0, 100, 10, 0, mm, function (v) { st.dx = v; moved(); }), s2 = slider(ctx, "asztal elfordítása", -15, 25, 5, 0, deg, function (v) { st.a = v; moved(); });
    function moved() { p.stop(); if (got.length) note = got.length === 3 ? "Az asztal a mérés óta újra elmozdult." : "Az asztal mérés közben elmozdult, a három pontot elölről kell felvenni."; got = []; pts = []; draw(); }
    function tap(k) {
      p.stop(); note = "";
      if (got.length === 3) { got = []; pts = []; }
      var need = got.length + 1, n = Number(k);
      if (n !== need && !(need === 3 && n === 4)) note = "Sorrendben haladj: most a(z) " + need + ". pont jön (" + ["az origó", "egy pont a +X tengelyen", "egy pont az XY síkban, a +Y oldalon"][need - 1] + ").";
      else { got.push(k); pts.push(out(real(), UP[k])); if (got.length === 3) { S0 = frameFrom3(pts[0], pts[1], pts[2]); if (k === "4") S0.m = -1; } }
      draw();
    }
    r.appendChild(pic); r.appendChild(s1.el); r.appendChild(s2.el);
    v3 = three(pic, svg, { label: "Asztal négy furattal; keresztek mutatják, hová menne a robot.", ratio: 1.25, cam: { yaw: -48, pitch: 56, at: [330, 270, 130], r: 350 }, build: table3 }, ctx);
    r.appendChild(h("p", { class: "t18-lab", text: "A felhasználói keret mérése három ponttal" }));
    var tb = {}; [["1", "1. origó"], ["2", "2. +X tengely"], ["3", "3. +Y oldal"], ["4", "3. túloldal"]].forEach(function (t) { tb[t[0]] = btn(t[1], function () { touch(ctx); tap(t[0]); }); });
    r.appendChild(h("div", { class: "t18-four2" }, Object.keys(tb).map(function (k) { return tb[k]; })));
    r.appendChild(box);
    r.appendChild(h("p", { class: "t18-lab", text: "A robot végigmegy a négy ponton" })); r.appendChild(p.el);
    r.appendChild(h("div", { class: "t18-row" }, btn("↺ Mindent alaphelyzetbe", function () { touch(ctx); p.stop(); p.pos = 0; restart(); s1.set(0); s2.set(0); draw(); })));
    r.appendChild(h("p", { class: "t18-note", text: "Kör: a furat valódi helye. Kereszt: ahová a robot a tárolt kerettel menne. Számozott pont: a mérésnél megérintett pont." }));
    function draw() {
      var R = real(), S = 0.46, P = function (q) { return [54 + q[0] * S, 298 - q[1] * S]; }, L = new Labels(340, 318), er = 0, s, i;
      var T = HO.map(function (q) { return out(S0, q); }); HO.forEach(function (q, j) { er = Math.max(er, dist(out(R, q), T[j])); });
      i = Math.min(2, Math.floor(p.pos)); var g = p.pos - i, tc = plus(plus(T[i], T[i], -g), T[i + 1], g), dir = S0.a + 60, ok = S0.m > 0 && er < 0.5, a = S0.m > 0 ? armTop(P, B, plus(tc, B, -1), dir, L, 265) : null;
      s = tableTop(P, R, y0, y1, 300, HO); HO.forEach(function (q) { var z = P(out(R, q)); L.block(z[0], z[1], 7, 1); });
      var bp = P(B); if (!a) s += FR(bp[0] - 19, bp[1] - 19, 38, 38, BR, "var(--soft)", 5) + SYM("R1", bp);
      s += AXES(P(S0.o), [cs(S0.a), -sn(S0.a)], [-sn(S0.a) * S0.m, -cs(S0.a) * S0.m], 44, C2, S0.m > 0 ? "dot" : "cross", ["X", "Y", ""], L);
      if (a) s += a;
      s += T.map(function (q) { var z = P(q); return FL(f1(z[0] - 6) + "," + f1(z[1] - 6) + " " + f1(z[0] + 6) + "," + f1(z[1] + 6), ok ? GO : BA, 3) + FL(f1(z[0] - 6) + "," + f1(z[1] + 6) + " " + f1(z[0] + 6) + "," + f1(z[1] - 6), ok ? GO : BA, 3); }).join("");
      pts.forEach(function (q, j) { var z = P(q); s += FC(f1(z[0]), f1(z[1]), 4, C3, C3); L.block(z[0], z[1], 5, 1); L.put(z[0], z[1], (j + 1) + ".", fc(C3)); });
      if (got.length === 3) { var zo = P(S0.o); s += (S0.m > 0 ? DOT : CROSS)(zo[0], zo[1], C2); } // Z mark above measured point 1
      svg.innerHTML = s + L.svg(); if (v3) v3.set({ R: R, S0: S0, m: S0.m, tc: tc, dir: dir, ok: ok, pts: pts.slice(), T: T, H: HO, B: B });
      Object.keys(tb).forEach(function (k) { press(tb[k], got.indexOf(k) >= 0); });
      var l = [];
      if (note) l.push([note.replace("a(z) 1", "az 1").replace("a(z)", "a")]);
      if (S0.m < 0) l.push(["A 3. pont a túloldalra esett, ezért a tárolt +Y arra mutat, a +Z pedig a jobbkéz-szabály szerint az asztalba (kereszt).", "t18-no"], ["A pontok tükrözve jelennek meg, és a robot alulról, az asztal felől próbálná elérni őket. Mérd újra a három pontot!"]);
      else if (ok) l.push([got.length === 3 ? "A keret újra a helyén van. Mind a négy pont stimmel, pedig egyiket sem tanítottuk újra." : "A tárolt keret az asztal helyén van, minden pont stimmel. Told el vagy fordítsd el az asztalt!", "t18-ok"]);
      else l.push(["A robot mellémegy, legfeljebb " + num(er, 0) + " mm-rel.", "t18-no"], ["A tárolt keret (a narancs tengelyek) még a régi helyet mutatja. " + (got.length ? "Folytasd a mérést: " + got.length + " pont kész a háromból." : "Érintsd meg sorban a három mérőpontot!")]);
      if (!a && S0.m > 0) l.push(["Az egyik pontot a kar innen nem éri el."]);
      say(box, l); p.ui(); if (!a) p.el.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
    }
    draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 4b. tray of the colour-sorting cell: points stored in Part or in Base (all values in Base, mm; Base X up, Y left on the screen)
  function trayWidget(el, ctx) {
    var O = [568.49, 0], PT = [[150, -150], [0, -150], [-150, -150], [150, 0], [0, 0], [-150, 0], [150, 150], [0, 150], [-150, 150]];
    var r = root(el), pic = h("div"), v3, mode, dx, ta, S0, base, done, svg = svgBox(326, "Színválogató cella felülnézetben: lent a robot talpa, fent a tálca kilenc hellyel; keresztek mutatják, hová menne a robot"), box = live(), tab = h("div");
    var pk = picker(ctx, "Melyik keretben tároltuk a pontokat?", [["p", "Part keretben"], ["b", "Base keretben"]], "t18-four2", function (k) { mode = k; draw(); });
    var s1 = slider(ctx, "tálca eltolása jobbra", 0, 100, 10, 0, mm, function (v) { dx = v; moved(); }), s2 = slider(ctx, "tálca elfordítása", -20, 20, 5, 0, deg, function (v) { ta = v; moved(); });
    var bf = btn("", function () {
      touch(ctx); var R = real();
      if (mode === "p") { S0 = R; done = true; } else { var k = wrong(base)[0]; base[k] = out(R, PT[k]); }
      draw();
    });
    r.appendChild(h("p", { class: "t18-lab", text: "Melyik keretben tároltuk a pontokat?" })); r.appendChild(pk.el); r.appendChild(pic); r.appendChild(s1.el); r.appendChild(s2.el);
    v3 = three(pic, svg, { label: "Színválogató cella: a robot, előtte a tálca kilenc hellyel; keresztek mutatják, hová menne a robot.", ratio: 1.15, sideYaw: 180, cam: { yaw: 128, pitch: 40, at: [390, -20, 90], r: 460 }, floor: { r: 900 }, build: tray3 }, ctx);
    r.appendChild(h("div", { class: "t18-four2" }, [bf, btn("↺ Alaphelyzet", function () { touch(ctx); reset(); })])); r.appendChild(box); r.appendChild(tab);
    r.appendChild(h("p", { class: "t18-note", text: "A példaprojekt méreteivel. K: a kiemelt kocka. Négyzet: egy kocka valódi helye (szaggatott: üres lerakóhely). Kereszt: ahová a robot a tárolt adatok szerint menne. A tálca körvonala vázlatos, a kar csak a térbeli ábrán látszik: oda nyúl, ahol szerinte a K van. Mindkét keret Z tengelye felfelé mutat." }));
    function real() { return { o: [O[0], -dx], a: -90 + ta }; }
    function wrong(T) { var R = real(), o = []; T.forEach(function (q, k) { if (dist(q, out(R, PT[k])) > 0.5) o.push(k); }); return o; }
    function moved() { done = false; draw(); }
    function reset() { mode = "p"; dx = 0; ta = 0; S0 = real(); base = PT.map(function (q) { return out(S0, q); }); done = false; pk.set(mode); s1.set(0); s2.set(0); draw(); }
    function draw() {
      var S = 0.33, P = function (q) { return [170 - q[1] * S, 294 - q[0] * S]; }, R = real(), L = new Labels(340, 326), T = mode === "p" ? PT.map(function (q) { return out(S0, q); }) : base, bad = wrong(T), er = 0, F = mode === "p" ? S0 : R, s;
      function sq(c, d) { return [[-d, -d], [d, -d], [d, d], [-d, d]].map(function (v) { return xy(P(out(R, plus(c, v)))); }).join(" "); }
      s = '<polygon points="' + sq([0, 0], 215) + '" style="fill:var(--soft);stroke:' + BR + ';stroke-width:2"/>' + PT.map(function (c, k) { var z = P(out(R, c)); er = Math.max(er, dist(T[k], out(R, c))); return '<polygon points="' + sq(c, 50) + '" style="fill:var(--surface);stroke:' + (k ? BR : C3) + ";stroke-width:" + (k ? 1.5 : 3) + (k > 5 ? ";stroke-dasharray:4 3" : "") + '"/>'; }).join("");
      s += FR(151, 275, 38, 38, BR, "var(--soft)", 5) + AXES([170, 294], [0, -1], [-1, 0], 46, C1, "dot", ["X", "Y", ""], L) + FT(196, 299, "Base (a robot talpa)", fc(C1), "start");
      // Part axes without the Z mark, because a cross of the figure sits on the origin
      var o = P(F.o), a = F.a, ax = [o[0] - sn(a) * 30, o[1] - cs(a) * 30], ay = [o[0] - cs(a) * 30, o[1] + sn(a) * 30];
      s += [ax, ay].map(function (e) { return FL(xy(o) + " " + xy(e), C2, 3) + FA(+f1(o[0]), +f1(o[1]), +f1(e[0]), +f1(e[1]), C2); }).join("");
      T.forEach(function (q, k) { var z = P(q), c = bad.indexOf(k) < 0 ? GO : BA; L.block(z[0], z[1], 7, 1); s += FL(f1(z[0] - 6) + "," + f1(z[1] - 6) + " " + f1(z[0] + 6) + "," + f1(z[1] + 6), c, 3) + FL(f1(z[0] - 6) + "," + f1(z[1] + 6) + " " + f1(z[0] + 6) + "," + f1(z[1] - 6), c, 3); });
      var e1 = P(out(R, [215, -150])); s += FT(f1(Math.min(e1[0] + 12, 326)), f1(e1[1] + 5), "K", BOLD + "font-size:15px;" + HALO);
      L.put(ax[0], ax[1], "X", fc(C2)); L.put(ay[0], ay[1], "Y", fc(C2));
      svg.innerHTML = s + L.svg() + FT(6, 308, "narancs:", fc(C2), "start") + FT(6, 322, mode === "p" ? "a tárolt Part keret" : "a tálca Part kerete", fc(C2), "start");
      if (v3) v3.set({ R: R, F: F, T: T.slice(), bad: bad, PT: PT });
      bf.textContent = mode === "p" ? "Part keret újramérése" : "Egy pont újratanítása"; bf.disabled = !bad.length;
      var l = [];
      if (!bad.length) l.push([mode === "p" && done ? "Egyetlen keretet mértünk újra, és mind a kilenc pont jó. A pontok számaihoz nem nyúltunk." : mode === "b" && (dx || ta) ? "Mind a kilenc pont jó, de ehhez a rossz pontokat egyenként kellett újratanítani." : "A tálca ott van, ahol a program várja: mind a kilenc pont jó. Told el vagy fordítsd el a tálcát!", "t18-ok"]);
      else {
        l.push([bad.length === 1 ? "Egy pont még rossz, " + num(er, 0) + " mm-rel megy mellé." : "A robot " + bad.length + " pontnál megy mellé, legfeljebb " + num(er, 0) + " mm-rel.", "t18-no"]);
        l.push([mode === "p" ? "A pontok a Part keretben tárolva jók, csak a keret tárolt helye régi. Mérd újra a keretet!" : "A pontok a robot talpához képest vannak tárolva, ezért nem követik a tálcát. Egyenként kell újratanítani őket."]);
      }
      say(box, l); clear(tab);
      var bb = out(R, PT[0]), t0 = T[0], c2 = function (q) { return "(" + num(q[0], 0) + "; " + num(q[1], 0) + ")"; };
      tab.appendChild(h("table", { class: "t18-tab" }, [h("thead", {}, h("tr", {}, ["K pont (mm)", "valójában", "a robot szerint"].map(function (x) { return h("th", { text: x }); }))),
        h("tbody", {}, [["Part keretben", PT[0], mode === "p" ? PT[0] : into(R, t0)], ["Base keretben", bb, t0]].map(function (q) { var ok = dist(q[1], q[2]) < 0.5; return h("tr", {}, [h("td", { text: q[0] }), h("td", { class: "n", text: c2(q[1]) }), h("td", { class: "n " + (ok ? "t18-ok" : "t18-no"), text: c2(q[2]) })]); }))]));
    }
    reset();
    return function () { if (v3) v3.stop(); };
  }

  // --- 5. TCP error: flange turned about the point the controller believes to be the TCP
  var TL = 200;
  function tcpModel(eps, th) { // spike at the origin; y up. At th = 0 the real tip was jogged onto the spike.
    var b0 = [0, -TL], t0 = [TL * sn(eps), -TL * cs(eps)], bel = plus(b0, t0, -1), f = plus(bel, rot(b0, th), -1); // flange so that the believed TCP stays at "bel"
    var tip = plus(f, rot(t0, th)); return { bel: bel, f: f, tip: tip, err: dist(b0, t0), wander: Math.hypot(tip[0], tip[1]) };
  }
  function tcpWidget(el, ctx) {
    var r = root(el), pic = h("div"), v3, eps = 5, svg = svgBox(270, "Szerszám egy rögzített mérőcsúcsnál: a vezérlő a beállított TCP körül forgatja, a valódi csúcs rossz beállításnál elvándorol"), box = live(), A = 40;
    function ang() { return p.pos <= 1 ? -A * p.pos : -A + 2 * A * (p.pos - 1); }
    var p = player(ctx, { end: function () { return 2; }, ms: function () { return 1800; }, cont: true, draw: function () { draw(); }, next: function (x) { return Math.floor(x * 2 + 1e-6) / 2 + 0.5; }, prev: function (x) { return Math.ceil(x * 2 - 1e-6) / 2 - 0.5; } });
    var pr = picker(ctx, "A beállított szerszámirány hibája", [["0", "Jó TCP"], ["1", "1° hiba"], ["5", "5° hiba"], ["10", "10° hiba"]], "t18-four", function (k) { eps = Number(k); se.set(eps); draw(); });
    var se = slider(ctx, "a beállított szerszámirány hibája", 0, 10, 1, eps, deg, function (v) { eps = v; draw(); });
    var sa = slider(ctx, "szerszám döntése", -A, A, 1, 0, deg, function (v) { p.stop(); p.pos = v <= 0 && p.pos <= 1 ? -v / A : 1 + (v + A) / (2 * A); draw(); });
    [pr.el, se.el, pic, sa.el, p.el, box].forEach(function (e) { r.appendChild(e); });
    r.appendChild(h("p", { class: "t18-note", text: "200 mm hosszú szerszám, példaérték. Kiinduláskor a valódi csúcsot kézzel a rögzített mérőcsúcshoz vittük, utána a robot a beállított TCP körül forgatja a szerszámot. A beállított TCP helyét a 200 mm-es hosszból, a hibás iránnyal számoltuk. A valóságban az elvándorló csúcs a mérőcsúcsnak is ütközhet." }));
    v3 = three(pic, svg, { label: "Szerszám egy rögzített mérőcsúcsnál: a vezérlő a beállított TCP körül forgatja.", ratio: 1.25, floor: { z: -52 }, cam: { yaw: -78, pitch: 10, at: [0, 0, 92], r: 168 }, build: tcp3 }, ctx);
    function draw() {
      var th = ang(), M = tcpModel(eps, th), S = 0.72, P = function (q) { return [170 + q[0] * S, 200 - q[1] * S]; }, L = new Labels(340, 270), i, tr = [];
      if (Math.abs(th) < 1e-9) th = 0;
      for (i = -A; i <= A; i += 4) tr.push(xy(P(tcpModel(eps, i).tip)));
      var f = P(M.f), t = P(M.tip), b = P(M.bel), up = [sn(-th), -cs(th)], e = plus(f, up, 26);
      L.block(t[0], t[1], 7, 1); L.block(b[0], b[1], 8, 1); L.block(170, 214, 9, 1); L.block((f[0] + t[0]) / 2, (f[1] + t[1]) / 2, 12); L.block(t[0] + (f[0] - t[0]) * 0.2, t[1] + (f[1] - t[1]) * 0.2, 9);
      var s = '<polygon points="170,200 160,238 180,238" style="fill:var(--muted)"/>' + GROUND(100, 240, 238) + (eps ? FL(tr.join(" "), BA, 2, DASH) : "") + TUBE(f, e, 10) + dashed(f, b, C4) + PEN(f, t) + FLANGE(f, up) + FC(f1(t[0]), f1(t[1]), 3.5, C3, C3) + TCPM(b, true);
      if (eps) { L.put(b[0], b[1], "beállított TCP", fc(C4), 14); L.put(t[0], t[1], "valódi csúcs", fc(C3), 14); } else L.put(b[0], b[1], "a kettő egybeesik", fc(C4), 14);
      svg.innerHTML = s + L.svg() + FT(188, 256, "rögzített mérőcsúcs", MUT, "middle");
      if (v3) { var T3 = []; for (i = -A; i <= A; i += 4) T3.push(tcpModel(eps, i).tip); v3.set({ M: M, up: [up[0], -up[1]], eps: eps, tr: T3 }); }
      sa.set(Math.round(th)); ["0", "1", "5", "10"].forEach(function (k) { press(pr.el.children[["0", "1", "5", "10"].indexOf(k)], Number(k) === eps); });
      say(box, [["A beállított TCP és a valódi csúcs távolsága: " + num(M.err, 1) + " mm."], [eps ? "A valódi csúcs most " + num(M.wander, 1) + " mm-re van a mérőcsúcstól." : "A valódi csúcs a mérőcsúcson marad, bármerre dől a szerszám.", eps && M.wander > 0.05 ? "t18-no" : "t18-ok"],
        [!eps ? "A robot pontosan a csúcs körül forgat." : M.wander > 0.05 ? "A robot a beállított TCP-t tartja egy helyben, ezért a valódi csúcs köríven vándorol körülötte." : "Ebben az állásban még nem látszik a hiba. Döntsd meg a szerszámot!"]]);
      p.ui();
    }
    draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 6. load data: torque about a wrist joint, horizontal arm
  var GR = 9.81, SHOCK = 5; // N·m; SHOCK: made-up threshold of the model
  function torque(m, d) { return m * GR * d; }
  function loadWidget(el, ctx) {
    var r = root(el), m = 5, d = 0.15, set = { m: 5, d: 0.15 }, svg = svgBox(166, "Vízszintes kar a csuklóval és a teherrel"), bars = svgBox(82, "Két sáv: a valóban szükséges és a vezérlő által számolt nyomaték"), pic = h("div"), v3, box = live();
    var fd = function (v) { return num(v, 2) + " m"; }, fk = function (v) { return num(v, 1) + " kg"; };
    var pr = picker(ctx, "Valódi teher", [["a", "5 kg; 0,15 m"], ["b", "5 kg; 0,30 m"], ["c", "üres megfogó"]], "t18-three", function (k) { m = k === "c" ? 2 : 5; d = k === "a" ? 0.15 : k === "b" ? 0.3 : 0.1; sm.set(m); sd.set(d); draw(); });
    var sm = slider(ctx, "a teher tömege", 0.5, 10, 0.5, m, fk, function (v) { m = v; draw(); }), sd = slider(ctx, "a súlypont távolsága a csuklótól", 0.05, 0.4, 0.01, d, fd, function (v) { d = v; draw(); });
    var b1 = btn("Beállítás = valóság", function () { touch(ctx); set = { m: m, d: d }; draw(); }), b2 = btn("Beállítás: üres megfogó", function () { touch(ctx); set = { m: 2, d: 0.1 }; draw(); });
    r.appendChild(h("p", { class: "t18-lab", text: "A valódi teher" })); r.appendChild(pr.el); r.appendChild(sm.el); r.appendChild(sd.el); r.appendChild(pic); r.appendChild(bars);
    v3 = three(pic, svg, { label: "Vízszintes kar a csuklóval és a teherrel.", ratio: 1.6, floor: false, cam: { yaw: -72, pitch: 12, at: [80, 0, -18], r: 215 }, build: load3 }, ctx);
    r.appendChild(h("p", { class: "t18-lab", text: "A vezérlőben megadott teher" })); r.appendChild(h("div", { class: "t18-cols" }, [b1, b2])); r.appendChild(box);
    r.appendChild(h("p", { class: "t18-note", text: "Egyszerűsített modell: álló, vízszintes kar, csak a teher súlya számít. Az „üres megfogó” itt 2 kg, súlypontja 0,10 m-re van a csuklótól; szándékosan nagy érték, hogy látsszon a hatás. A kar elhajlása erősen nagyítva látszik, az ütközésjelzés 5 N·m-es küszöbe kitalált érték." }));
    function draw() {
      var t = torque(m, d), c = torque(set.m, set.d), df = t - c, sag = clip(df * 0.5, -12, 12), S = 480, J = [70, 70], u = [cs(sag), sn(sag)], w = plus(J, u, d * S), e = plus(J, u, Math.max(d * S, 60)), sz = 9 + Math.sqrt(m) * 4, L = new Labels(340, 130);
      var same = Math.abs(df) < 0.05, xw = function (v) { return Math.max(2, v / 40 * 250); }, ar = 24 + m * 2.4, y2 = Math.min(162, w[1] + sz + ar);
      var s = TUBE([14, 70], J, 12) + (same ? "" : FL("84,70 " + (70 + 0.4 * S + 10) + ",70", BR, 1.5, DASH)) + TUBE(J, e, 7) + FR(f1(w[0] - sz), f1(w[1] - sz), f1(2 * sz), f1(2 * sz), C2, "var(--bg)", 4) + FC(f1(w[0]), f1(w[1]), 4, C2, C2) + SYM("R5", J) +
        FA(+f1(w[0]), +f1(w[1] + sz), +f1(w[0]), +f1(y2), BA) + FT(f1(w[0] + 8), f1(y2 - 4), "súly", fc(BA), "start") +
        FL("70,34 70,54", BR, 1) + FL(f1(w[0]) + ",24 " + f1(w[0]) + "," + f1(w[1] - sz), BR, 1) + FL("70,30 " + f1(w[0]) + ",30", TX, 1.5) + FT(f1(w[0] + 6), 28, fd(d), BOLD, "start");
      bars.innerHTML = [["szükséges:", t, C2], ["számolt:", c, C1]].map(function (q, i) { var y = 14 + i * 34; return FT(4, y, q[0] + " " + num(q[1], 1) + " N·m", fc(q[2]), "start") + '<rect x="4" y="' + (y + 5) + '" width="' + f1(xw(q[1])) + '" height="9" style="fill:' + q[2] + '"/>'; }).join("");
      svg.innerHTML = s; if (v3) v3.set({ m: m, d: d, sag: same ? 0 : sag });
      press(pr.el.children[0], m === 5 && d === 0.15); press(pr.el.children[1], m === 5 && d === 0.3); press(pr.el.children[2], m === 2 && d === 0.1);
      press(b1, set.m === m && set.d === d); press(b2, set.m === 2 && set.d === 0.1);
      var l = [["Megadva: " + fk(set.m) + ", " + fd(set.d) + ". A valódi terhelés tartásához kell: " + num(m, 1) + " · 9,81 · " + num(d, 2) + " = " + num(t, 1) + " N·m."]];
      if (same) l.push([set.m === m && set.d === d ? "A beállítás egyezik a valósággal: a vezérlő a jó nyomatékkal tart." : "A két nyomaték most egyforma, pedig a megadott adat más. Tartáskor nem látszik a hiba, gyorsításkor kiderülhet.", "t18-ok"]);
      else {
        l.push([df > 0 ? "A valódi teher nagyobb nyomatékot kíván, mint amennyit a vezérlő számol: a kar kissé besüllyed." : "A vezérlő a kelleténél nagyobb nyomatékkal számol: a kar kissé feljebb áll be.", "t18-no"]);
        l.push([df > 0 ? "Kézi vezetésnél a kar lefelé mászhat el." : "Kézi vezetésnél a kar felfelé mászhat el."]);
        if (Math.abs(df) > SHOCK) l.push(["A különbség " + num(Math.abs(df), 1) + " N·m, a modell küszöbénél nagyobb: a vezérlő ütközésnek vélheti, és megállhat.", "t18-no"]);
      }
      say(box, l);
    }
    draw();
    return function () { if (v3) v3.stop(); };
  }

  // --- 7. method chooser
  var METHODS = [["t", "Betanító pultos"], ["k", "Kézi vezetés"], ["s", "Szöveges"], ["o", "Offline"], ["v", "Vegyes"]];
  var CASES = [ // verdict 2: fits well, 1: defensible, 0: not the right tool here
    ["Egyetlen kész robot tíz pont között rakodik. A celláról nincs 3D modell, néhány óra leállás belefér.", { t: [2, "Kevés pont, egyszerű pálya, a valódi helyzetet használja."], k: [1, "Ha a robot tud kézi vezetést, a pontokat így is fel lehet venni."], s: [1, "A programot meg lehet írni szövegként, de a pontok helyét ekkor is a roboton kell felvenni."], o: [0, "Ehhez a cella pontos modellje kellene, és az nincs."], v: [1, "Megoldható: a program vázát előre megírjuk, a pontokat a roboton vesszük fel."] }],
    ["Egy tapasztalt festő kézmozdulatát kell átadni a robotnak.", { t: [0, "A folyamatos, lendületes pályát pontonként felvenni nagyon lassú."], k: [2, "A mozdulatot végigvezetjük, a vezérlő rögzíti. Festésnél gyakori."], s: [0, "Egy kézmozdulat pályáját nehéz számokkal leírni."], o: [1, "Pontos 3D modellből is készülhet festőpálya, de akkor nem a mester mozdulatát vesszük át."], v: [1, "A program váza offline elkészülhet, a festőmozdulatot a roboton vesszük fel."] }],
    ["A robotot csak két hónap múlva szállítják, de a cella 3D modellje már kész.", { t: [0, "A betanító pulthoz ott kellene lennie a robotnak."], k: [0, "Nincs még mit kézzel vezetni."], s: [1, "A program váza megírható, de a mozgást így nem próbáltuk ki."], o: [2, "A modellben a program elkészülhet, az ütközés és a ciklusidő is vizsgálható."], v: [2, "Most elkészül a program a modellben, a helyszínen pontosítjuk a pontokat."] }],
    ["Több száz pont egy autókarosszérián. A gyártósor csak rövid időre állhat le, a modell pontos.", { t: [0, "Több száz pont felvétele alatt sokáig állna a gyártás."], k: [0, "Ehhez is hosszú időre le kellene állítani a sort."], s: [1, "A program logikájához jó, a pontok helye viszont a modellből jöjjön."], o: [2, "A pontok a modellből jönnek, a gyártás közben mehet. A helyszínen kalibrálni kell."], v: [2, "A modellben készül el, a rövid leállás elég a pontok igazításához."] }],
    ["Kis műhely kollaboratív robottal. Gyakran váltanak terméket, nincs programozójuk.", { t: [2, "Egyszerű feladatnál gyorsan megtanulható."], k: [2, "A kart kézzel odaviszik a pontokhoz, programnyelv nem kell hozzá."], s: [0, "Programnyelvet kellene tanulniuk hozzá."], o: [0, "Minden új termékhez modellt kellene készíteni, és ahhoz szakember kell."], v: [1, "Akkor jó, ha a program vázát egyszer elkészíti nekik valaki."] }],
    ["A robot számolja a darabokat, a selejtet külön dobozba teszi, és egy érzékelő jelére vár.", { t: [1, "A pontokhoz jó, a számláláshoz és az elágazáshoz utasítások is kellenek."], k: [0, "A kézi vezetés pályát rögzít. Döntést és számlálást nem ír le."], s: [2, "Változó, elágazás, ciklus és bemenet: erre való a programnyelv."], o: [1, "Megoldható, ha van modell: a logika a szimulációban is megírható."], v: [2, "A logika offline készül és kipróbálható, a pontokat a roboton pontosítjuk."] }]
  ];
  function methodWidget(el, ctx) {
    var r = root(el), i = 0, ans = CASES.map(function () { return null; }), head = h("p", { class: "t18-lab" }), q = h("div", { class: "t18-box" }), fb = live();
    var pk = picker(ctx, "Programozási módszer", METHODS, "t18-cols", function (k) { ans[i] = k; draw(); });
    var bp = btn("← Előző", function () { touch(ctx); i--; draw(); }), bn = btn("Következő →", function () { touch(ctx); i++; draw(); });
    [head, q, pk.el, fb, h("div", { class: "t18-four2" }, [bp, bn])].forEach(function (e) { r.appendChild(e); });
    function draw() {
      var c = CASES[i], a = ans[i]; head.textContent = "Helyzet: " + (i + 1) + " / " + CASES.length; q.textContent = c[0]; pk.set(a); bp.disabled = i === 0; bn.disabled = i === CASES.length - 1;
      if (!a) { say(fb, [["Melyik módszert választanád? Több jó válasz is lehet."]]); return; }
      var v = c[1][a], good = METHODS.filter(function (m) { return c[1][m[0]][0] === 2; }).map(function (m) { return m[1].toLowerCase(); });
      say(fb, [[["Itt nem célszerű.", "Megvédhető választás.", "Jól illik ide."][v[0]], v[0] ? "t18-ok" : "t18-no"], [v[1]]].concat(v[0] === 2 && good.length < 2 ? [] : [[(v[0] === 2 ? "Jól illik ide: " : "Ide jobban illik: ") + good.join(", ") + "."]]));
    }
    draw();
  }
  // ---------------------------------------------------------------- content
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, T = D.T, TX = "var(--text)", MU = "var(--muted)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function poly(pts, f) { return '<polygon points="' + pts + '" style="' + f + '"/>'; }
    // Coordinate frame; the origin is the centre of the part. v: name and direction (1 up, -1 down) of the second axis, n: name of the third, out: towards the viewer
    function triad(id, v, dir, n, out, col) {
      function draw() {
        var y = -40 * dir, e = 7 * dir;
        return L("0,0 40,0", col, 2.5) + L("34,-5 40,0 34,5", col, 2.5) + L("0,0 0," + y, col, 2.5) + L("-5," + (y + e) + " 0," + y + " 5," + (y + e), col, 2.5) + '<circle r="7" style="fill:var(--surface);stroke:' + col + ';stroke-width:2"/>' + (out ? '<circle r="2.500" style="fill:' + col + '"/>' : L("-4,-4 4,4", col, 2) + L("-4,4 4,-4", col, 2)) +
          T(38, dir > 0 ? 17 : -9, "X", BO) + T(-13, y + 6 * dir + 4, v, BO) + T(-14, dir > 0 ? 16 : -7, n, BO);
      }
      return { id: id, name: "keret", mag: [[0, 0, "+o"], [0, 0, "-p"], [40, 0, "-p"], [0, -40, "-p"], [0, 0, "-x", "y"]], g: "part", w: 60, h: 60, big: true, icon: ["-26 -52 78 104", draw()], rots: [0], draw: draw };
    }

    // ---- 1. four frames in the cell (side view)
    var AT = { world: [-148, 115], base: [-60, 82], tool: [95, -5], user: [35, 62] }; // relative to the centre of the cell
    var CELL = { id: "cell", name: "robotcella oldalról", mag: [AT.world, AT.base, AT.tool, AT.user, [-60, 5], [-15, -75], [95, -67], [160, 62], [135, 42]].map(function (p) { return [p[0], p[1], "-o"]; }), g: "part", w: 330, h: 240, vw: 330, big: true, rots: [0], back: true, draw: function () {
      function j(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="9" style="' + SF + '"/>'; }
      return L("-163,115 163,115", MU, 2) + '<rect x="-88" y="82" width="56" height="33" style="fill:var(--border);stroke:var(--muted)"/>' + L("-60,82 -60,5 -15,-75 95,-67 95,-48", MU, 7, "opacity:.55;") + L("80,-46 110,-46", TX, 4) + L("95,-46 95,-28", "var(--sig3)", 4) + L("87,-6 87,-28 103,-28 103,-6", "var(--sig3)", 3) + j(-60, 40) + j(-60, 5) + j(-15, -75) + j(95, -67) +
        '<rect x="35" y="62" width="125" height="7" style="fill:var(--border);stroke:var(--muted)"/>' + L("48,69 48,115", MU, 3) + L("148,69 148,115", MU, 3) + '<rect x="118" y="42" width="34" height="20" rx="3" style="' + SF + '"/>'; } };
    var UP = triad("up", "Z", 1, "Y", false, "var(--fig)"), DOWN = triad("down", "Z", -1, "Y", true, "var(--fig)"), UPL = triad("upl", "Z", 1, "Y", true, "var(--fig)"), DOWNL = triad("downl", "Z", -1, "Y", false, "var(--fig)");
    var frames = {
      id: "negy-keret", title: "A négy koordináta-rendszer",
      names: {"up": "keret: Z felfelé, Y a lapba", "down": "keret: Z lefelé, Y feléd", "upl": "keret: Z felfelé, Y feléd", "downl": "keret: Z lefelé, Y a lapba"},
      notes: [["Mit kell újramérni, ha az asztal elmozdul?", "a0 a1"], ["Merre mutat a szerszám Z tengelye?", "b0 b1"]], w: 340, h: 390,
      task: "Tedd fel a robotcellát, és rajzold bele a négy koordináta-rendszert a helyére! A keretek jobbkezesek legyenek (kör ponttal: a tengely feléd mutat, kereszttel: a lapba). Nevezd meg őket!",
      parts: [CELL, UP, DOWN, UPL, DOWNL, D.label("world", "világ"), D.label("base", "bázis"), D.label("tool", "szerszám"), D.label("user", "felhasználói"), D.label("joint", "csukló"),
        D.label("a0", "elmozdult asztal: a felhasználóit mérjük újra"), D.label("a1", "elmozdult asztal: a bázist mérjük újra"), D.label("b0", "a szerszám Z tengelye a munkairány"), D.label("b1", "a szerszám Z tengelye mindig felfelé áll")],
      check: function (b) {
        b.foreign({ upl: "Ez balkezes keret: ha X jobbra és Z felfelé mutat, az Y a lapba mutat.", downl: "Ez balkezes keret: ha X jobbra és Z lefelé mutat, az Y feléd mutat.", joint: "Csuklókoordináták is vannak, de azok szögek, nem egy keret a cellában." });
        b.choice("a0", { a1: "A bázis a robot talpához rögzített, az asztallal nem mozdul." }, "Hiányzik, mit kell újramérni, ha az asztal elmozdul.");
        b.choice("b0", { b1: "A szerszámkeret a szerszámmal együtt fordul." }, "Hiányzik, merre mutat a szerszám Z tengelye.");
        var c = b.one("cell", "Hiányzik maga a cella."), F = b.all("up").concat(b.all("down"), b.all("upl"), b.all("downl")); if (!c) { ["world", "base", "tool", "user"].forEach(function (k) { b.one(k, "Hiányzik egy keret neve."); }); return; }
        function dist(p, k) { return Math.hypot(p.x - c.x - AT[k][0], p.y - c.y - AT[k][1]); }
        var used = [], miss = { world: "Hiányzik a cella közös, rögzített kerete a sarokban.", base: "Hiányzik a robot talpához rögzített keret.", tool: "Hiányzik a szerszám munkapontjához rögzített keret.", user: "Hiányzik az asztal sarkához rögzített keret." };
        Object.keys(AT).forEach(function (k) {
          var f = F.filter(function (p) { return used.indexOf(p) < 0 && dist(p, k) <= 18; })[0];
          if (!f) b.issue("missing", miss[k]); else { used.push(f); if (k === "tool" && f.t === "up") b.issue("dir", "A szerszám Z tengelye a munkadarab felé mutat.", f); if (k !== "tool" && f.t === "down") b.issue("dir", "Ennek a keretnek a Z tengelye felfelé mutat.", f); }
          var l = b.one(k, "Hiányzik egy keret neve."); if (l && dist(l, k) > Math.min.apply(null, Object.keys(AT).map(function (x) { return dist(l, x); })) + 18) b.issue("label", { world: "A világkeret a cella rögzített sarkában van.", base: "A bázis a robot talpánál van.", tool: "A szerszámkeret origója a TCP.", user: "A felhasználói keret az asztalhoz tartozik." }[k], l);
        });
        F.filter(function (p) { return used.indexOf(p) < 0 && p.t.slice(-1) !== "l"; }).forEach(function (p) { b.issue("place", "Itt nincs koordináta-rendszer. A helyük: a cella sarka, a robot talpa, a TCP és az asztal sarka.", p); });
      },
      solution: { p: S([["c", 170, 135, "cell"], ["w", 22, 250, "up"], ["b", 110, 217, "up"], ["t", 265, 130, "down"], ["u", 205, 197, "up"], ["n1", 35, 282, "world"], ["n2", 118, 268, "base"], ["n3", 208, 100, "tool"], ["n4", 258, 225, "user"], ["l1", 170, 325, "a0"], ["l2", 170, 360, "b0"]]), w: [] },
      say: ["Világ: a cella közös, rögzített kerete. Bázis: a robot talpához rögzített, ebben számol a robot.", "Szerszám: az origója a TCP, vele mozog; a Z tengelye a munkairányba mutat.", "Felhasználói: az asztalhoz vagy munkadarabhoz rögzített; ha elmozdul, csak ezt mérjük újra.", "Vigyázat: az asztaltól felfelé a felhasználói keretben +Z, a szerszámkeretben −Z."]
    };

    // ---- 2. three-point method (top view)
    var TABLE = { id: "table", name: "asztal felülről", g: "part", w: 260, h: 170, vw: 260, big: true, rots: [0], back: true, draw: function () { return '<rect x="-129" y="-84" width="258" height="168" rx="6" style="fill:var(--border);fill-opacity:.35;stroke:var(--muted);stroke-width:2"/>' + T(80, 72, "asztal", "fill:var(--muted)"); } };
    function dot(id, s) { return { id: id, name: s + ". bemért pont", mag: [[0, 0, "+p"], [0, 0, "+x", "y"]], g: "part", w: 30, h: 30, rots: [0], solid: true, draw: function () { return '<circle r="11" style="fill:var(--bad)"/>' + T(0, 4.5, s, "font-weight:700;fill:var(--surface)"); } }; }
    var TOP = triad("top", "Y", 1, "Z", true, "var(--fig)"), TOPX = triad("topx", "Y", 1, "Z", false, "var(--fig)");
    var three = {
      id: "harom-pont", title: "Keret bemérése három ponttal",
      names: {"top": "keret: Y felfelé, Z feléd", "topx": "keret: Y felfelé, Z a lapba"},
      notes: [["Miből lesz a Z tengely?", "z0 z1"], ["Hogyan válaszd az első két pontot?", "d0 d1"], ["Mivel érinted meg a pontokat?", "t0 t1"]], w: 340, h: 370,
      task: "Mérj be felhasználói keretet egy asztalon! Rajzold fel felülnézetben az asztalt és a kapott keretet! Tedd fel a három pontot a mérés sorrendjében: origó, X tengely, Y oldal!",
      parts: [TABLE, TOP, TOPX, dot("p1", "1"), dot("p2", "2"), dot("p3", "3"), dot("p4", "4"), D.label("z0", "+Z: a jobbkéz-szabályból"), D.label("z1", "+Z: a negyedik pontból"), D.label("d0", "az 1. és a 2. pont legyen távol"), D.label("d1", "az 1. és a 2. pont legyen közel"), D.label("t0", "a TCP-vel érintjük meg a pontokat"), D.label("t1", "a végperemmel érintjük meg a pontokat")],
      check: function (b) {
        b.foreign({ topx: "Ez balkezes keret: felülnézetben, ha X jobbra és Y felfelé mutat, a Z feléd néz.", p4: "Három pont elég: hely, irány és oldal." });
        b.choice("z0", { z1: "A Z tengelyt nem mérjük: X-ből és Y-ból a jobbkéz-szabály adja." }, "Hiányzik, miből lesz a Z tengely.");
        b.choice("d0", { d1: "Rövid szakaszon ugyanaz az érintési hiba nagyobb szöghibát ad." }, "Hiányzik, milyen messze legyen az első két pont.");
        b.choice("t0", { t1: "A robot a TCP helyét jegyzi meg, ezért jól beállított TCP kell hozzá." }, "Hiányzik, mivel érintjük meg a pontokat.");
        var a = b.one("table", "Hiányzik az asztal."), f = b.one("top", "Hiányzik a bemért keret."), p = ["p1", "p2", "p3"].map(function (k) { return b.one(k, "Hiányzik egy bemért pont."); });
        if (f && a && (Math.abs(f.x - a.x) > 130 || Math.abs(f.y - a.y) > 85)) b.issue("place", "A felhasználói keret az asztalhoz tartozik, az origója rajta van.", f);
        if (!f) return;
        if (p[0] && Math.hypot(p[0].x - f.x, p[0].y - f.y) > 18) b.issue("place", "Az 1. pont maga az origó.", p[0]);
        if (p[1]) { if (Math.abs(p[1].y - f.y) > 16 || p[1].x < f.x + 20) b.issue("place", "A 2. pont az X tengely pozitív felén van.", p[1]); else if (p[1].x < f.x + 80) b.issue("place", "A 2. pont túl közel van az origóhoz.", p[1]); }
        if (p[2] && p[2].y > f.y - 20) b.issue("place", "A 3. pont az XY síkban, a pozitív Y oldalon van.", p[2]);
      },
      solution: { p: S([["a", 170, 105, "table"], ["f", 80, 150, "top"], ["p1", 80, 150], ["p2", 260, 150], ["p3", 150, 60], ["l1", 170, 235, "z0"], ["l2", 170, 280, "d0"], ["l3", 170, 325, "t0"]]), w: [] },
      say: ["Az origó a helyet, a 2. pont az X irányát, a 3. pont a síkot és az Y oldalát adja.", "A 3. pontnak nem kell az Y tengelyen lennie. Ha a túloldalra kerül, a +Z is megfordul.", "Szöghibánál minél messzebb van egy pont az origótól, annál nagyobb az eltérése."]
    };

    // ---- 3. TCP and load data on a bent tool
    var FL = [-40, -80], TIP = [30, 60];
    var BENT = { id: "bent", name: "hajlított szerszám a végperemen", mag: [[30, 60, "-t"], [-40, -80, "-t"], [-40, -10, "-t"], [0, -80, "-v", "y"], [0, 60, "-v", "y"], [0, -10, "-v", "y"], [-40, 0, "-u", "x"], [30, 0, "-u", "x"]], g: "part", w: 140, h: 180, big: true, rots: [0], back: true, draw: function () { return '<rect x="-47" y="-90" width="14" height="10" style="fill:var(--border);stroke:var(--text)"/>' + L("-66,-80 -14,-80", TX, 5) + L("-40,-78 -40,-10 30,60", "var(--sig3)", 7); } };
    function mark(id, name, cap, draw) { return { id: id, name: name, cap: cap, mag: [[0, 0, "+t"]], g: "part", w: 24, h: 24, rots: [0], solid: true, draw: draw }; }
    function dim(id, s, len, v) { return { id: id, name: "méret: " + s, mag: v ? [[0, -len / 2, "+v", "y"], [0, len / 2, "+v", "y"]] : [[-len / 2, 0, "+u", "x"], [len / 2, 0, "+u", "x"]], g: "arrow", w: v ? 30 : len, h: v ? len : 30, rots: [0], arrow: true, draw: function () { var h = len / 2, a = L(-h + ",0 " + h + ",0", TX, 2) + L(5 - h + ",-4 " + -h + ",0 " + (5 - h) + ",4", TX, 2) + L(h - 5 + ",-4 " + h + ",0 " + (h - 5) + ",4", TX, 2); return (v ? '<g transform="rotate(90)">' + a + "</g>" + T(12, 5, s, BO) : a + T(0, 16, s, BO)); } }; }
    var DZ = dim("dz", "Z", 140, true), DX = dim("dx", "X", 70, false), WX = dim("wx", "X", 140, true), WZ = dim("wz", "Z", 70, false); WX.name += ", függőleges"; DZ.name += ", függőleges"; DX.name += ", vízszintes"; WZ.name += ", vízszintes";
    [DZ, DX, WX, WZ].forEach(function (d) { d.g = "part"; d.arrow = false; if (d.h > 60) { d.big = true; d.icon = ["-22 -42 54 84", L("0,-38 0,38", TX, 2) + L("-4,-33 0,-38 4,-33", TX, 2) + L("-4,33 0,38 4,33", TX, 2) + T(14, 6, d.name.charAt(7), "font-weight:700;font-size:17px")]; } });
    var tcp = {
      id: "tcp-teher", title: "TCP és terhelés",
      notes: [["Miből áll a TCP-beállítás?", "a0 a1"], ["Miből áll a terhelési adat?", "b0 b1"], ["Mi változik a tárgy megfogásakor?", "c0 c1"]], w: 340, h: 360,
      task: "Egy hajlított szerszám van a végperemen. Jelöld a TCP-t és a súlypontot! Mérd be a TCP helyét a végperem közepétől!",
      parts: [BENT, mark("tcp", "TCP jele", "TCP", function () { return '<path d="M0 -9L9 0L0 9L-9 0Z" style="fill:var(--sig4)"/>'; }), mark("cog", "súlypont jele", "súlypont", function () { return '<circle r="9" style="fill:var(--surface);stroke:var(--sig2);stroke-width:2"/><path d="M0 0V-9A9 9 0 0 1 9 0ZM0 0V9A9 9 0 0 1 -9 0Z" style="fill:var(--sig2)"/>'; }), mark("org", "origó jele", "világ origó", function () { return '<circle r="8" style="' + SF + '"/>' + L("-4,-4 4,4") + L("-4,4 4,-4"); }), DZ, DX, WX, WZ,
        D.label("a0", "TCP: X, Y, Z és három szög"), D.label("a1", "TCP: csak X, Y, Z"), D.label("b0", "terhelés: tömeg, súlypont, tehetetlenség"), D.label("b1", "terhelés: csak a tömeg"), D.label("c0", "tárgy megfogásakor a terhelés változik"), D.label("c1", "tárgy megfogásakor a TCP változik")],
      check: function (b) {
        b.foreign({ org: "A TCP-t a végperemtől mérjük, nem a világ origójától.", wx: "A Z tengely merőleges a végperemre, tehát a függőleges méret a Z.", wz: "A vízszintes eltolás az X; a Z a végperemre merőleges." });
        b.choice("a0", { a1: "A szerszám irányát is meg kell adni: hat szám kell." }, "Hiányzik, miből áll a TCP-beállítás.");
        b.choice("b0", { b1: "A súlypont távolsága ugyanúgy beleszól a nyomatékba, és gyorsításhoz a tehetetlenségi nyomaték is kell." }, "Hiányzik, miből áll a terhelési adat.");
        b.choice("c0", { c1: "A munkapont ugyanott marad, de a tömeg és a súlypont más lesz: át kell váltani a terhelést." }, "Hiányzik, mi változik a tárgy megfogásakor.");
        var s = b.one("bent", "Hiányzik a szerszám."), t = b.one("tcp", "Nincs jelölve a munkapont."), g = b.one("cog", "Nincs jelölve, hol hat a teher súlya."), z = b.one("dz", "Hiányzik az egyik méret."), x = b.one("dx", "Hiányzik az egyik méret."); if (!s) return;
        if (t && Math.hypot(t.x - s.x - TIP[0], t.y - s.y - TIP[1]) > 18) b.issue("place", "A TCP a szerszám munkapontja: a csúcsa.", t);
        if (g && Math.hypot(g.x - s.x + 30, g.y - s.y) > 50) b.issue("place", "A súlypont a szerszám testének közepe táján van, nem a csúcsán és nem a végperemen.", g);
        if (z && Math.abs(z.y - s.y - (FL[1] + TIP[1]) / 2) > 16) b.issue("place", "A Z a végperem síkjától a csúcs magasságáig tart.", z);
        if (x && Math.abs(x.x - s.x - (FL[0] + TIP[0]) / 2) > 16) b.issue("place", "Az X a végperem közepétől a csúcsig tart oldalirányban.", x);
      },
      solution: { p: S([["s", 150, 110, "bent"], ["t", 180, 170, "tcp"], ["g", 116, 106, "cog"], ["z", 235, 100, "dz"], ["x", 145, 200, "dx"], ["l1", 170, 250, "a0"], ["l2", 170, 290, "b0"], ["l3", 170, 330, "c0"]]), w: [] },
      say: ["A TCP-beállítás a munkapont helye és iránya a végperemhez képest: hat szám.", "Lineáris és körmozgásnál a pálya és a sebesség is a TCP-re vonatkozik.", "A terhelési adat tömeg, súlypont és tehetetlenségi nyomaték; ebből számolja a vezérlő a nyomatékot.", "Rossz terhelésnél pontatlan pálya, lengés, hibás ütközésérzékelés vagy védelmi leállás jön."]
    };
    return [frames, three, tcp];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, PI = Math.PI;
    function rot(p, a, c) { var s = Math.sin(a), q = Math.cos(a); return [c[0] + p[0] * q - p[1] * s, c[1] + p[0] * s + p[1] * q]; }
    function poly(P, col, fill, w) { return '<polygon points="' + P.map(function (p) { return K.f1(p[0]) + "," + K.f1(p[1]); }).join(" ") + '" style="fill:' + (fill || "none") + ";stroke:" + col + ";stroke-width:" + (w || 2.5) + '"/>'; }
    return {
      tray: { h: 262, secs: 14, still: 0.85, label: "Elmozdult tálca: a bázistól mért számok megváltoznak, a tálcától mért számok ugyanazok maradnak.",
        steps: [[0, "Ugyanazt a pontot kétféleképpen is felírtuk: a robot talpától és a tálca sarkától."], [0.28, "Valaki meglöki a tálcát. A pont vele megy."], [0.5, "A robottól mért számok megváltoztak, a tálcától mértek nem. A pont a tálcán ugyanott van!"], [0.72, "A régi bázisszámokkal a robot a levegőbe nyúl. A tálca keretét újramérve mindegyik pont jó."]],
        draw: function (u, s) {
          var k = K.ramp(u, 0.3, 0.46), a = 0.32 * k, c = [150 + 34 * k, 52 + 8 * k], B = [46, 196], pt = rot([82, 40], a, c), p0 = [232, 92], o = "", W = 122, H = 74, i, j;
          if (k > 0.05) o += poly([[150, 52], [272, 52], [272, 126], [150, 126]], "var(--border)", null, 2);
          o += poly([[0, 0], [W, 0], [W, H], [0, H]].map(function (p) { return rot(p, a, c); }), K.HI, "var(--soft)", 3); for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) { var q = rot([22 + i * 30, 18 + j * 22], a, c); o += K.DOT(q[0], q[1], K.OFF, 3); }
          var ex = rot([42, 0], a, c), ey = rot([0, 34], a, c); o += L([c, ex], K.HI, 4) + L([c, ey], K.HI, 4) + K.DOT(c[0], c[1], K.HI, 5) + T(c[0] - 6, c[1] - 10, "tálca", K.fc(K.HI), "middle");
          o += L([B, [B[0] + 46, B[1]]], K.BAD, 4) + L([B, [B[0], B[1] - 40]], K.BAD, 4) + K.C(B[0], B[1], 13, K.ON, "var(--surface)", 3) + K.DOT(B[0], B[1], K.BAD, 5) + T(B[0], 224, "robot", K.fc(K.BAD));
          var go = u > 0.72, tgt = go ? (Math.floor((u - 0.72) / 0.07) % 2 ? pt : p0) : pt; o += L([B, go ? tgt : pt], go && tgt === p0 ? K.BAD : K.OFF, go ? 7 : 1.8, go ? "opacity:.75;" : "stroke-dasharray:5 5;") + K.C(pt[0], pt[1], 8, K.LO, K.LO) + T(pt[0] + 14, pt[1] - 8, "P", K.fc(K.LO) + "font-size:16px;", "start");
          if (go) o += L([[p0[0] - 7, p0[1] - 7], [p0[0] + 7, p0[1] + 7]], K.BAD, 4) + L([[p0[0] + 7, p0[1] - 7], [p0[0] - 7, p0[1] + 7]], K.BAD, 4);
          var bx = Math.round((pt[0] - B[0]) * 2), by = Math.round((B[1] - pt[1]) * 2);
          return o + K.R(98, 176, 112, 56, K.BAD, "var(--surface)", 8, 2) + T(154, 196, "a robottól", K.MUT) + T(154, 220, "(" + bx + "; " + by + ")", K.fc(k > 0.05 ? K.BAD : K.ON) + "font-size:16px;") + K.R(220, 176, 112, 56, K.HI, "var(--surface)", 8, 2) + T(276, 196, "a tálcától", K.MUT) + T(276, 220, "(164; 80)", K.fc(K.HI) + "font-size:16px;") + T(170, 254, u < 0.5 ? "" : go ? "piros X: a régi hely, ott már nincs semmi" : "a zöld számok nem változtak", K.B);
        } },
      payload: { h: 268, secs: 12, still: 0.62, label: "Terhelési adat: ha a vezérlő tud a megfogott tárgyról, a kar vízszintes marad; ha nem tud róla, lesüllyed.",
        steps: [[0, "Mindkét robot üres megfogóval tartja a karját. A motorok éppen annyira húznak, amennyi kell."], [0.28, "Megfogják a dobozt. Fent a program szól: „most nehezebb”. Lent elfelejtették."], [0.45, "Fent a motor erősebben tart. Lent a régi erővel, ezért a kar lesüllyed, vagy a robot leáll."]],
        draw: function (u, s) {
          var o = "", got = u > 0.28; [[62, "a vezérlő tudja", 1], [180, "a vezérlő nem tudja", 0]].forEach(function (r) {
            var y = r[0], sag = r[2] ? 0.05 * (K.ramp(u, 0.28, 0.33) - K.ramp(u, 0.33, 0.4)) : 0.12 * K.ramp(u, 0.3, 0.5), k = got && r[2] ? K.ramp(u, 0.3, 0.38) : 0, B = [56, y], E = [B[0] + 170 * Math.cos(sag), B[1] + 170 * Math.sin(sag)];
            o += L([[30, y + 58], [320, y + 58]], K.OFF, 1.5) + L([B, [226, y]], K.OFF, 1.5, "stroke-dasharray:5 5;") + K.R(42, y, 28, 58, K.ON, "var(--surface)", 4, 3) + L([B, E], K.ELE, 12) + K.C(B[0], B[1], 13, K.ON, "var(--bg)", 3) + L([E, [E[0], E[1] + 14]], K.LO, 4) + L([[E[0] - 11, E[1] + 14], [E[0] + 11, E[1] + 14]], K.LO, 4) + L([[E[0] - 11, E[1] + 14], [E[0] - 11, E[1] + 24]], K.LO, 4) + L([[E[0] + 11, E[1] + 14], [E[0] + 11, E[1] + 24]], K.LO, 4);
            if (got) o += K.R(E[0] - 9, E[1] + 16, 18, 18, K.CUR, K.CUR, 2, 1);
            var R = 25, an = -0.6 - 1.5 * (0.35 + 0.65 * k); o += '<path d="M' + K.f1(B[0] + R * Math.cos(-0.35)) + " " + K.f1(B[1] + R * Math.sin(-0.35)) + " A" + R + " " + R + " 0 0 0 " + K.f1(B[0] + R * Math.cos(an)) + " " + K.f1(B[1] + R * Math.sin(an)) + '" style="fill:none;stroke:var(--good);stroke-width:' + K.f1(3 + 4 * k) + '"/>';
            o += T(94, y - 26, r[1], K.fc(r[2] ? K.HI : K.BAD), "start") + T(330, y - 12, u < 0.45 ? "" : r[2] ? "a helyén marad" : "lesüllyed", K.fc(r[2] ? K.HI : K.BAD), "end") + K.R(256, y + 4, 74, 26, r[2] && got ? K.HI : K.OFF, "var(--surface)", 5, 2) + T(293, y + 22, r[2] && got ? "1,5 kg" : "0,5 kg", r[2] && got ? K.fc(K.HI) : K.MUT);
          }); return o + T(170, 260, "zöld ív: amekkora erővel a motor tart", K.MUT);
        } },
      spin: { h: 250, secs: 10, still: 0.22, label: "TCP-próba: jó TCP-nél döntéskor a csúcs egy helyben marad, rossznál elvándorol.",
        steps: [[0, "Azt kérjük: „döntsd a szerszámot a TCP körül”. Bal oldalon jó a TCP: a hegy meg sem moccan."], [0.5, "Jobb oldalon rövidebbnek hiszi a szerszámot. Egy másik pontot tart egy helyben, a valódi hegy pedig ide-oda kaszál."]],
        draw: function (u, s) {
          var a = 0.5 * Math.sin(u * 4 * PI), o = ""; [[86, 0, "jó TCP"], [254, 26, "rossz TCP"]].forEach(function (r) {
            var piv = [r[0], 170 - r[1]], up = [Math.sin(a), -Math.cos(a)], F = [piv[0] + up[0] * (92 - r[1]), piv[1] + up[1] * (92 - r[1])], tip = [piv[0] - up[0] * r[1], piv[1] - up[1] * r[1]], n = [Math.cos(a), Math.sin(a)], P = [], i;
            o += L([[r[0] - 66, 204], [r[0] + 66, 204]], K.OFF, 2) + poly([[r[0] - 13, 204], [r[0] + 13, 204], [r[0], 174]], K.ON, "var(--surface)", 2.5);
            if (r[1]) { for (i = -12; i <= 12; i++) { var b = 0.5 * i / 12; P.push([piv[0] - Math.sin(b) * r[1], piv[1] + Math.cos(b) * r[1]]); } o += L(P, K.BAD, 3, "stroke-dasharray:4 4;"); }
            o += L([[F[0] + up[0] * 34, F[1] + up[1] * 34], F], K.ELE, 16) + L([[F[0] - n[0] * 16, F[1] - n[1] * 16], [F[0] + n[0] * 16, F[1] + n[1] * 16]], K.ON, 5) + L([F, [tip[0] + up[0] * 22, tip[1] + up[1] * 22]], K.LO, 8) + L([[tip[0] + up[0] * 24, tip[1] + up[1] * 24], tip], K.LO, 3.5) + K.DOT(tip[0], tip[1], K.BAD, 5);
            o += K.C(piv[0], piv[1], 8, K.HI, "none", 2.5) + T(r[0], 26, r[2], K.fc(r[1] ? K.BAD : K.HI) + "font-size:16px;") + T(r[0], 226, r[1] ? "a hegy elvándorol" : "a hegy áll", K.fc(r[1] ? K.BAD : K.HI));
          }); return o + T(170, 246, "zöld kör: ezt hiszi a robot a hegynek", K.MUT);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["18"] = {
    id: "18",
    drawings: drawings,
    solids: SOLIDS,
    loops: LOOPS,
    sections: [
      {
        id: "alap-tanitas", level: "alap", title: "A bekötött szemű szakács", src: "A1; G3 R18–R24",
        html: STORY(`<p>Játék a konyhában: bekötöd a barátod szemét, és neked kell irányítanod. „Nyúlj előre 30 centit! Jobbra! Most fogd meg!” Hamar kiderül, hogy a „jobbra” <strong>nem egyértelmű</strong>. Hogy nem tudja, milyen hosszú a fakanál a kezében. És ha váratlanul nehéz lábast adsz neki, leesik a karja.</p><p>A robot pontosan ilyen bekötött szemű szakács. Ez a tétel arról szól, <strong>hogyan beszélj hozzá</strong>.</p>`) +
          `<h3>Három módja van a tanításnak</h3>` +
          "<p>A robot magától nem tudja, mit kell csinálnia. A teendőit egy <strong>program</strong> írja le: hová menjen, milyen sorrendben, és mikor zárja vagy nyissa a megfogót. A programot a <strong>vezérlő</strong> hajtja végre, ez a robot számítógépe.</p>" +
          "<p>Az ipari robotok programozásának alapvető módszerei három egyszerű ötletből nőnek ki:</p>" + FIG_WAYS +
          "<ul><li><strong>Megmutatjuk.</strong> A robotot odavisszük a ponthoz, és elmentjük, hol áll. Vihetjük gombokkal, egy kézben tartott <strong>betanító pulttal</strong> (teach pendant), vagy a kart megfogva, kézzel vezetve.</li>" +
          "<li><strong>Leírjuk.</strong> Szöveges utasításokat írunk egymás alá, mint egy receptet.</li>" +
          "<li><strong>Kipróbáljuk számítógépen.</strong> A robot és a környezete 3D modelljében készítjük el a programot, a valódi robot nélkül.</li></ul>" +
          "<p>Hasonló ahhoz, ahogy valakinek megtanítasz egy útvonalat: végigmész vele, leírod neki, vagy térképen tervezitek meg előre. A térkép csak akkor segít, ha egyezik a valósággal, és ez a 3D modellre is igaz.</p>" +
          "<p>A robotot és a környezetét (az asztalt, a gépeket, a kerítést) együtt <strong>cellának</strong> hívjuk.</p>" +
          THINK(`Az új kollégát végigvezeted a raktáron, és ő jegyzetel. Melyik alapötletnek felel ez meg?`, `A <strong>megmutatásnak</strong>. Ott, a valódi helyen tanul, a valódi polcokkal. Cserébe addig egyikőtök sem dolgozik.`) +
          SAY(`A robotot háromféleképpen taníthatjuk. Megmutatjuk neki, betanító pulttal vagy kézi vezetéssel. Leírjuk, szöveges programmal. Vagy számítógépen, 3D modellben próbáljuk ki először. A gyakorlatban ezeket gyakran keverik. A robot és a környezete együtt a cella.`),
        keyPoints: ["Három alapötlet: megmutatjuk, leírjuk, vagy számítógépen próbáljuk ki először.", "Megmutatni betanító pulttal vagy kézi vezetéssel lehet.", "A módszereket a gyakorlatban gyakran keverik."]
      },
      {
        id: "alap-keret", level: "alap", title: "„Jobbra!” – Kinek a jobbjára?", src: "D; G4 R25",
        html: STORY(`Szemben ülsz a barátoddal. Azt mondod: „A bögre jobbra van!” Ő a <strong>saját</strong> jobbjára nyúl, és leveri a vázát. Senki sem hibázott. Csak nem beszéltétek meg, <strong>honnan mérjük</strong>.`) +
          "<p>„A bögre 80 centire van.” Ez így kevés: honnan mérve, és merre? Egy hely megadásához két dolog kell:</p><ul><li><strong>origó:</strong> a pont, ahonnan mérünk;</li><li><strong>irányok:</strong> merre mutat az X, az Y és a Z tengely.</li></ul>" +
          "<p>A kettő együtt a <strong>koordináta-rendszer</strong>, rövidebb nevén <strong>keret</strong> (frame). A tengelyek mentén mért számok a pont <strong>koordinátái</strong>.</p>" +
          "<p>Hétköznapi példa: két ember ül egy asztal két átellenes sarkánál. Ugyanazt a bögrét nézik, de mindenki a saját sarkától méri. Húzd arrébb a bögrét!</p>" +
          `<div data-widget></div>` +
          THINK(`A bögre nálad (30; 20), a barátodnál (90; 60). Ki téved?`, `<strong>Senki.</strong> Ugyanaz a bögre, két keretből nézve. A szám önmagában semmit sem jelent, csak a kerettel együtt.`) +
          SAY(`A koordináta-rendszer, röviden keret, egy origóból és az irányokból áll. Ugyanannak a pontnak más keretben általában mások a koordinátái, pedig a pont nem mozdult. Ezért egy számhármashoz mindig hozzátartozik, melyik keretben értjük.`),
        widget: deskWidget,
        keyPoints: ["Keret (koordináta-rendszer): origó és irányok.", "Ugyanannak a pontnak más keretben általában mások a számai, pedig a pont nem mozdult.", "Egy számhármas csak akkor jelent valamit, ha tudjuk, melyik keretben értjük."]
      },
      {
        id: "alap-harom-keret", level: "alap", title: "Három hely, ahonnan mérhetsz", src: "A2; D; G4 R27–R29; G5 R31",
        html: STORY(`A szakácsnak háromféleképpen mondhatod: „30 centire <strong>a lábadtól</strong>”, „10 centit <strong>a fakanál irányába</strong>”, „a <strong>vágódeszka</strong> bal sarkánál”. Mindhárom jó, csak másra való.`) +
          `<h3>Láb, kéz, asztal</h3>` +
          "<p>A robotnál három helyről szoktunk mérni.</p>" + fig3("three", FIG_THREE) +
          "<ul><li><strong>Bázis-koordinátarendszer</strong> (base): a robot talpánál van. A robot innen számolja, hová nyúl.</li>" +
          "<li><strong>Szerszám-koordinátarendszer</strong> (tool): a szerszám csúcsánál (megfogónál a két pofa között) van, és vele együtt mozog. Az origója a <strong>TCP</strong> (Tool Center Point), a szerszám munkapontja.</li>" +
          "<li><strong>Felhasználói koordinátarendszer</strong> (user), más néven munkadarab-koordinátarendszer: az asztalnál vagy a munkadarabnál van. Mi, a felhasználók adjuk meg.</li></ul>" +
          "<p>A robot a TCP-re gondol, amikor egy pontba megy. Ha azt kérjük: „menj a furathoz”, akkor a szerszám csúcsát (megfogónál a két pofa közti pontot) viszi oda, nem a kar végét. A kar végén lévő felület a <strong>végperem</strong> (szerszámkarima), a TCP ettől odébb van.</p>" +
          "<h3>Hogyan olvasd a rajzokat?</h3>" + FIG_SIGNS +
          "<p>A három tengely mindig ugyanúgy követi egymást. Hajlítsd a <strong>jobb kezed</strong> ujjait az X tengelytől az Y tengely felé, a rövidebb úton: a kinyújtott hüvelykujjad a Z irányába mutat. Ez a <strong>jobbkéz-szabály</strong>.</p>" +
          THINK(`„Húzd vissza egy kicsit a kést, pont abba az irányba, ahonnan beszúrtad.” Melyik keretben a legkönnyebb ezt megmondani?`, `A <strong>szerszámkeretben</strong>: ott ez egyetlen Z irányú mozgás, akárhogy áll is a kés.`) +
          SAY(`A bázis-koordinátarendszer a robot talpánál van, ebben számol a robot. A szerszám-koordinátarendszer origója a TCP, a szerszám munkapontja, és vele együtt mozog. A felhasználói koordinátarendszer az asztalhoz vagy a munkadarabhoz tartozik, ezt mi adjuk meg.`),
        keyPoints: ["Bázis: a robot talpánál. Szerszám: a TCP-nél, vele mozog. Felhasználói: az asztalnál vagy a munkadarabnál.", "TCP: a szerszám munkapontja, ezt viszi a robot a célpontra.", "A végperem és a TCP nem ugyanaz a pont.", "Rajzon: pont a körben feléd, kereszt a körben tőled el mutat."]
      },
      {
        id: "alap-tcp-teher", level: "alap", title: "Mi van a kezedben, szakács?", src: "G5 R31, R32, R35, R36; F",
        html: STORY(`Fakanalat adsz a barátod kezébe, de azt hiszi, kiskanál. A levesestál helyett a <strong>plafont keveri</strong>. Aztán egy teli lábast adsz neki szó nélkül: a karja <strong>lerogy</strong>. Két dolgot felejtettél el megmondani.`) +
          "<p>A robot nem látja, milyen szerszámot csavaroztunk rá. Két dolgot kell közölnünk vele.</p>" +
          "<h3>1. Hol van a szerszám csúcsa? (TCP-beállítás)</h3><p>Képzeld el, hogy becsukott szemmel kell egy pontra bökni egy pálcával. Ha a pálcát rövidebbnek hiszed, mint amilyen, túl messzire nyúlsz vele. A robot is így jár, ha egy pontot számokkal adunk meg neki: rossz TCP-vel a csúcs mellémegy. (Megfogónál a TCP a két pofa között van.)</p><p>Ha viszont egy pontot ugyanezzel a rossz TCP-vel tanítottunk be és játszunk vissza, a csúcs pontosan odaér, mert a végperem ugyanoda tér vissza. A hiba a pontok közti egyenes vagy íves úton jön elő, amikor a szerszám átfordul.</p>" +
          `<h3>2. Milyen nehéz, és hol a súlya? (terhelési adatok)</h3>` +
          LOOP("payload", `Fent a vezérlő ismeri a terhet, lent azt hiszi, üres a megfogó. A lesüllyedés felnagyított.`) +
          fig3("bags", FIG_BAGS) +
          "<p>Nem mindegy, mekkora a teher, és az sem, milyen messze van. A forgató hatást <strong>nyomatéknak</strong> hívjuk: a súly és a távolság együtt adja. A robot motorjai is ezt tartják. A vezérlő előre kiszámolja, mennyire kell erősen tartania a kart, és ehhez ismernie kell a terhet.</p>" +
          "<ul><li>Ha könnyebbnek hiszi a terhet a valódinál, a kar kissé besüllyedhet.</li><li>Ha nehezebbnek hiszi, a kelleténél erősebben tartja, és a kar kissé felfelé térhet el.</li></ul>" +
          "<p>Amikor a robot megfog egy darabot, a teher megváltozik, ezt is jelezni kell neki.</p>" +
          THINK(`Miért emelkedik fel kissé a kar, ha a robot nehezebbnek hiszi a terhet?`, `Mert <strong>túl erősen tartja</strong>. Mint amikor egy tele hitt, de üres tejesdobozt kapsz fel: a kezed felrándul.`) +
          SAY(`A robotnak két dolgot kell megmondani a szerszámról. A TCP-beállítás azt, hogy hol van a munkapontja. A terhelési adatok azt, hogy milyen nehéz, és hol van a súlypontja. Rossz TCP-nél a csúcs mellémegy, rossz terhelésnél pontatlan a mozgás. Megfogáskor a terhet át kell állítani.`),
        keyPoints: ["A TCP-beállítás megmondja, hol van a szerszám munkapontja.", "A terhelési adatok megmondják, milyen nehéz a szerszám és a darab, és hol van a súlyuk.", "Rossz TCP: számmal megadott pontnál és a szerszám átfordulásakor a csúcs mellémegy. Rossz terhelés: pontatlanabb mozgás."]
      },

      {
        id: "online-modszerek", level: "halado", title: "Kézen fogva: tanítás a roboton", src: "G3 R18–R20",
        html: STORY(`Megfogod a bekötött szemű barátod csuklóját, odaviszed a sóhoz: „Itt van. Jegyezd meg!” Egyszerű és biztos. Csak <strong>közben nem készül az ebéd</strong>.`) +
          "<p>A módszereket aszerint osztjuk két csoportra, hogy kell-e hozzájuk a valódi robot:</p><ul><li><strong>Online</strong> programozás: magán a roboton történik. A termelés közben áll.</li><li><strong>Offline</strong> programozás: számítógépen, a robot nélkül.</li></ul><p>(Az online szó itt nem az internetet jelenti.)</p><p>A betanító pultos (teach-in) és a kézi vezetéses (lead-through) módszer online, a szimulációs programozás offline. A szöveges a program leírásának módja, a pontjait gyakran online tanítják be. A vegyes az online és az offline munkát egyesíti.</p>" +
          "<h3>Betanító pultos programozás (teach-in)</h3><ol><li>A kezelő a betanító pult gombjaival a ponthoz viszi a robotot.</li><li>Elmenti a pontot.</li><li>Ugyanígy felveszi a többi pontot.</li><li>A pontokhoz mozgásutasítást rendel: milyen úton és milyen gyorsan menjen oda a robot.</li></ol>" +
          "<ul><li><strong>Előny:</strong> egyszerű, és a valódi helyzetet használja: ahol a darab tényleg van, ott lesz a pont.</li><li><strong>Hátrány:</strong> közben áll a gyártás, összetett pályánál pedig lassú.</li><li><strong>Hol jó:</strong> kevés pontnál, például egyszerű átrakásnál.</li></ul>" +
          "<h3>Kézi vezetés (lead-through, playback)</h3><p>A robotot vagy a szerszámot kézzel végigvezetjük a pályán. A vezérlő rögzíti, majd visszajátssza a mozgást, innen a playback név.</p>" +
          "<ul><li><strong>Előny:</strong> egy ember mozdulata közvetlenül átvehető, programnyelv nélkül.</li><li><strong>Hátrány:</strong> ez is a roboton történik, és a felvett pálya csak olyan jó, mint a vezető keze.</li><li><strong>Hol jó:</strong> festésnél, illetve kollaboratív robotnál. A kollaboratív robot (cobot) emberrel közös térben való munkára készült.</li></ul>" +
          THINK(`Egy fényezőmester mozdulatát kell megtanítani a robotnak. Betanító pult vagy kézi vezetés?`, `<strong>Kézi vezetés.</strong> Egy lendületes festőmozdulatot gombokkal, pontonként összerakni reménytelen volna.`) +
          SAY(`Online programozásnál magán a roboton dolgozunk, közben áll a termelés. A betanító pulttal odavisszük a robotot a ponthoz, elmentjük, és mozgásutasítást rendelünk hozzá: egyszerű, de összetett pályánál lassú. Kézi vezetésnél végigvezetjük a pályán, a vezérlő rögzíti: festésnél és kollaboratív robotnál jó.`),
        keyPoints: ["Online: a roboton, közben áll a termelés. Offline: számítógépen, robot nélkül.", "Teach-in: odaviszem, elmentem, mozgásutasítást rendelek hozzá. Egyszerű, de összetett pályánál lassú.", "Kézi vezetés: végigvezetem, a vezérlő rögzíti. Festés, kollaboratív robot."]
      },
      {
        id: "szoveges-offline-vegyes", level: "halado", title: "Recept, szimulátor és a kettő keveréke", src: "A1; G3 R21–R23",
        html: STORY(`Ha az ebédet nem lehet félbehagyni, akkor <strong>előre</strong> kell kitalálni mindent: leírni receptként, vagy eljátszani egy számítógépes konyhában. De vajon a valódi konyhában is ott lesz a só, ahol a gépen?`) +
          "<h3>Szöveges programozás</h3><p>A programot a robotgyártó nyelvén írjuk. Ugyanazok az elemek vannak benne, mint más programnyelvben: változók, elágazás, ciklus. Emellett kezeli a <strong>ki- és bemeneteket</strong>, vagyis a megfogót, a lámpákat, az érzékelők jeleit.</p>" +
          "<p>Egy ilyen program szavakkal elmondva: ismételd tízszer; várj, amíg az érzékelő darabot jelez; menj a felvételi pontra, fogd meg; menj a lerakási pontra, engedd el. A sorrendet és a feltételeket leírjuk, a két pont helyét viszont gyakran betanítással adják meg.</p>" +
          "<ul><li><strong>Előny:</strong> döntés, számlálás, érzékelő kezelése is leírható.</li><li><strong>Hátrány:</strong> ismerni kell a gyártó nyelvét, és a pontok helyét külön kell megadni.</li><li><strong>Hol jó:</strong> összetett feladatlogikánál.</li></ul>" +
          "<h3>Offline, szimulációs programozás</h3><p>A program a cella 3D modelljében készül, és ott ki is próbálható.</p>" +
          "<ul><li><strong>Előny:</strong> nem áll a gyártás. Előre, veszély nélkül vizsgálható az ütközés, a robot útja és a <strong>ciklusidő</strong> (egy teljes munkamenet ideje). Összetett pálya a munkadarab tervezőprogramban készült, úgynevezett CAD-modelljéből is előállítható.</li>" +
          "<li><strong>Hátrány:</strong> pontos modell kell hozzá, a helyszínen pedig <strong>kalibrálni</strong> kell: a modellt a valódi méretekhez igazítjuk, és a pontokat kiigazítjuk.</li><li><strong>Hol jó:</strong> sok pontnál, összetett pályánál, vagy ha a gyártósor nem állhat le sokáig.</li></ul>" +
          "<p><strong>Miért kell kalibrálni?</strong> A betanított pontot a valódi robot valódi helyén vettük fel. Az offline pontot viszont számok adják meg egy modellben. Ha a valódi asztal nem pontosan ott áll, ahol a modellben, vagy a szerszám csúcsa máshol van, a robot mellémegy.</p>" +
          EX("<p>Egy színválogató cella csak számítógépen, 3D modellben készült el, valódi robot nélkül. Egy hattengelyes Delta Electronics kar leveszi egy tálca fedelét, majd hat kockát szín szerint három helyre rak, színenként kettőt egymásra. A szimuláció a teljes munkamenetre előre megadta az út hosszát, <strong>17,1 m</strong>, és az időt, <strong>46,8 s</strong>. Mindkettő a modellre igaz. Egy valódi cellában ugyanezt a programot kalibrálni kellene.</p>", "program valódi robot nélkül") +
          "<h3>Vegyes (hibrid) módszer</h3><p>A program szerkezete offline készül, a pontokat a valódi roboton pontosítják. A gyakorlatban ez gyakori: rövid a leállás, és a pontok a valósághoz igazodnak. Cserébe a modell és a robot is kell hozzá.</p>" +
          table(["Módszer", "Előny", "Hátrány"], [["Betanító pultos", "egyszerű, valódi hely~zet", "áll a gyártás, lassú"], ["Kézi vezetés", "mozdulat át~vehető", "a kéz pontos~ságán múlik"], ["Szöveges", "logika, ki- és bemenet", "nyelvet kell tudni"], ["Offline", "nem áll a gyártás", "modell és kalibrá~lás kell"], ["Vegyes", "rövid leállás, pontos hely", "modell és robot is kell"]], true) +
          `<h3>Melyiket választanád?</h3>` +
          TRY(`Hat helyzet, öt módszer. Válassz, és olvasd el az indoklást! Próbáld ki a többi módszert is.`) +
          THINK(`A szimulációban tökéletes a program, a valóságban minden pont 4 mm-rel odébb van. Mi maradt el?`, `A <strong>kalibrálás</strong>: a modellt hozzá kell igazítani a valódi asztalhoz és szerszámhoz.`) +
          SAY(`Szöveges programozásnál a gyártó nyelvén írunk, változókkal, elágazással, ciklussal, be- és kimenetekkel. Offline programozásnál 3D modellben készül a program, a gyártás nem áll, előre látszik az ütközés és a ciklusidő, de kalibrálni kell. A vegyes módszernél a váz offline készül, a pontokat a roboton pontosítják.`),
        widget: methodWidget,
        keyPoints: ["Szöveges: gyártói nyelv, változók, elágazás, ciklus, ki- és bemenetek.", "Offline: 3D modellben, a gyártás közben is; ütközés, út és ciklusidő előre vizsgálható, de kalibrálni kell.", "Vegyes: a váz offline készül, a pontokat a roboton pontosítják."]
      },
      {
        id: "keretek", level: "halado", title: "A keretek, ahogy a vizsgán kérik", src: "D; G4 R25–R29; H17; G9 U1, U2; G10 V1, V3, V5",
        html: STORY(`Most jönnek a pontos szavak. Mindegyik kerethez <strong>három kérdést</strong> tegyél fel: hol van, mi mozdítja el, és mire jó. Ha ez a kilenc válasz megvan, megvan a tétel közepe.`) +
          "<h3>Csuklókoordináták és derékszögű koordináták</h3><p>A robot helyzetét kétféleképpen adhatjuk meg:</p><ul><li><strong>Csuklókoordináták:</strong> a csuklók szögei, csúszó csuklónál az elmozdulása. Hattengelyes karnál hat szám.</li><li><strong>Derékszögű (Descartes-) koordináták:</strong> a TCP helye (X, Y, Z) és <strong>orientációja</strong>, vagyis hogy merre fordul és dől a szerszám. Ez három szög. Itt mindig meg kell mondani, melyik keretben értjük.</li></ul><p>A hely és az irány együtt a <strong>póz</strong> (pose). Universal Robots karnál ez hat szám: x, y, z milliméterben, majd rx, ry, rz radiánban. Az utóbbi három itt nem három külön szög, hanem egy <strong>forgásvektor</strong>: az iránya a forgás tengelye, a hossza az elfordulás szöge radiánban (180° = 3,14 radián).</p>" +
          "<h3>Hol van, mi mozdítja el, mire jó?</h3>" +
          "<ul><li><strong>Világ-koordinátarendszer</strong> (world): a cella közös, rögzített kerete. Több robotnál ez a közös alap. Egy robotnál gyakran egybeesik a bázissal.</li>" +
          "<li><strong>Bázis-koordinátarendszer</strong> (base): a robot talpához rögzített. Ebben számol a robot. Csak akkor mozdul el, ha a robotot áthelyezzük. Ilyenkor minden benne megadott pont vele megy, a környezethez képest tehát elcsúszik.</li>" +
          "<li><strong>Szerszám-koordinátarendszer</strong> (tool): az origója a TCP, a szerszámmal együtt mozog. A Z tengelye szokásosan a szerszám munkairányába mutat. Ezért a megközelítés és a visszahúzás egyszerű Z irányú mozgás, és a szerszámot a TCP körül lehet átfordítani.</li>" +
          "<li><strong>Felhasználói (munkadarab-) koordinátarendszer</strong> (user, work object): az asztalhoz, a befogó készülékhez vagy a raklaphoz rögzítjük, és mi adjuk meg. Ha az asztal elmozdul, elég ezt az egy keretet újramérni.</li></ul>" +
          '<p style="border:2px solid var(--warn);border-radius:10px;padding:10px 12px"><strong>Vigyázz, csapda!</strong> A „bázis” szót nem minden gyártó használja egyformán. Van, ahol a munkadarab keretét hívják így. A vizsgán a bázis a robot talpához rögzített keret; ezt mondd is ki.</p>' +
          EX("<p>A színválogató cella három álló keretét nézzük: a <strong>World</strong> a világkeret, a <strong>Base</strong> a robot bázisa, a <strong>Part</strong> a tálca közepén felvett felhasználói keret. A negyedik, a szerszámkeret a megfogóval együtt mozog, ezért nincs a rajzon.</p>" + fig3("cell", FIG_CELL) +
            "<p>A K pontból veszi fel a robot az egyik kockát. A helye a Part keretben (150; −150; 110), a Base keretben (418,49; −150; −4,4): <strong>egy pont, két számhármas</strong>. A −4,4 azt jelenti, hogy a pont 4,4 mm-rel a Base origója alatt van.</p><p>A robotprogramban is meg kell adni, melyik keretben értjük a pontokat. Universal Robots karnál ennek a neve Active Feature (aktív keret). Ha ez a Base, a pontok számait a robot talpától mérjük.</p>", "három keret egy cellában") +
          "<h3>Próbáld ki: egy pont, négy számpár</h3><p>Válassz keretet, majd mozgasd az asztalt, a szerszámot vagy a robot talpát. Mielőtt húzod a csúszkát, tippeld meg, melyik sor változik!</p>" +
          `<div data-widget></div>` +
          THINK(`Arrébb tolod a robot talpát 10 centivel, az asztal marad. Melyik keretben változnak meg a tálca pontjainak a számai?`, `A <strong>bázisban</strong>. A felhasználói keretben nem, hiszen a tálcához képest semmi sem mozdult.`) +
          SAY(`A robot helyzetét csuklókoordinátákkal vagy derékszögű koordinátákkal adjuk meg. A világkeret a cella közös kerete. A bázis a robot talpához rögzített, ebben számol a robot. A szerszámkeret origója a TCP, Z tengelye szokásosan a munkairányba mutat. A felhasználói keretet az asztalhoz, készülékhez vagy raklaphoz rögzítjük.`),
        widget: frameWidget,
        keyPoints: ["Csuklókoordináták: a csuklók állása. Derékszögű koordináták: a TCP helye és orientációja egy megadott keretben.", "Világ: a cella közös kerete. Bázis: a robot talpán, ebben számol a robot.", "Szerszám: origója a TCP, Z szokásosan a munkairányba mutat.", "Felhasználói: az asztalhoz, készülékhez, raklaphoz rögzített, a felhasználó adja meg.", "A bázis szó gyártótól függően a munkadarab keretét is jelentheti; a tételben a robot talpa."]
      },
      {
        id: "kezi-mozgatas", level: "halado", title: "Ugyanaz a gomb, két irány", src: "G3 R24; G4 R25, R27–R29; R41; H17",
        html: STORY(`Betanítás közben felfelé akarod vinni a szerszámot. Megnyomod a <strong>+Z</strong> gombot. A robot <strong>lefelé</strong> indul, bele az asztalba. Nem romlott el. Csak másik keret volt kiválasztva.`) +
          "<h3>Két üzemmód</h3><ul><li><strong>Kézi, csökkentett sebességű üzem:</strong> ebben tanítunk be. A TCP legfeljebb 250 mm/s sebességgel mozoghat, és csak addig, amíg a kezelő nyomva tartja az <strong>engedélyező gombot</strong>.</li><li><strong>Automata üzem:</strong> a program magától fut. A védőtér (a robot körüli elzárt terület) zárva van, ember nem tartózkodik benne. Kollaboratív alkalmazásnál más védelem is lehet, ezt a kockázatértékelés (a veszélyek előzetes felmérése) határozza meg.</li></ul>" +
          "<p>Gyakori tévedés, hogy a 250 mm/s a kollaboratív robotok sebességhatára. Valójában a kézi üzemé.</p>" +
          "<h3>Kézi mozgatás (jogging): melyik keret szerint?</h3><p>A betanító pulton kiválasztjuk a keretet, és utána nyomjuk a +X, −X, +Z, −Z gombot. Ugyanaz a gomb más keretben másfelé viszi a szerszámot.</p>" +
          "<ul><li><strong>Csuklónként:</strong> egyszerre egy tengely fordul. Jó, ha a kart egy kényelmes állásba akarjuk hajtani.</li><li><strong>Bázis szerint:</strong> egyenesen fel, le, előre, oldalra, a robot talpához igazodva.</li><li><strong>Szerszám szerint:</strong> a szerszám saját irányában. Ferde szerszámmal ez a jó a behatoláshoz és a visszahúzáshoz.</li><li><strong>Felhasználói szerint:</strong> az asztal vagy a munkadarab éleivel párhuzamosan.</li></ul>" +
          "<p>Az utolsó háromnál a vezérlő számolja ki, melyik csuklónak mennyit kell fordulnia. Ez az <strong>inverz kinematika</strong>: a TCP helyzetéből csuklószögek.</p>" +
          '<p style="border:2px solid var(--bad);border-radius:10px;padding:10px 12px"><strong>Vigyázz, ütközésveszély!</strong> Az asztal fölött álló szerszámnál ugyanaz a felfelé mozgás a felfelé mutató Z tengelyű felhasználói keretben <strong>+Z</strong>, a munkadarab felé mutató Z tengelyű szerszámkeretben viszont <strong>−Z</strong>. Ha felcseréled őket, a szerszám a munkadarabnak megy. Mozgatás előtt nézd meg, melyik keret van kiválasztva!</p>' +
          EX("<p>Universal Robots kar asztalon, a szerszám lefelé néz. A megfogót 100 mm-rel feljebb akarjuk vinni. A Base keretben ez Z irányban <strong>+100 mm</strong>, a szerszámkeretben <strong>−100 mm</strong>.</p>", "ugyanaz a mozdulat két előjellel") +
          `<div data-widget></div>` +
          THINK(`Miért csak 250 mm/s a kézi üzem határa?`, `Mert ilyenkor <strong>ember van a közelben</strong>, és meg is kell tudni állítani időben: elég elengedni az engedélyező gombot.`) +
          SAY(`Kézi, csökkentett sebességű üzemben tanítunk be: a TCP legfeljebb 250 milliméter per szekundum, nyomva tartott engedélyező gombbal. Automata üzemben a program magától fut, zárt védőtérrel. Kézi mozgatásnál ki kell választani a keretet: asztaltól felfelé a felhasználói keretben plusz Z, a szerszámkeretben mínusz Z.`),
        widget: jogWidget,
        keyPoints: ["Kézi üzem: a TCP legfeljebb 250 mm/s, nyomva tartott engedélyező gombbal. Automata: a program magától fut, zárt védőtérrel.", "Ugyanaz a gomb más keretben más irányba visz.", "Az asztaltól felfelé: felhasználói +Z, de szerszám −Z. A keverésből ütközés lesz."]
      },
      {
        id: "asztal-elmozdul", level: "halado", title: "Valaki meglökte a tálcát", src: "G4 R27, R29, R30; G10 V1, V3–V5",
        html: STORY(`Kétszáz pontot tanítottál be egy tálcán. Két nap munka. Reggel a takarító <strong>meglökte a tálcát</strong>. Újra kétszáz pont? Vagy elég három?`) +
          `<h3>Honnan mértél?</h3>` +
          LOOP("tray", `Felülnézet. A piros számok a robot talpától mérnek, a zöldek a tálca sarkától. A számok csak példák.`) +
          "<p>A robot egy tálcáról dolgozik, és sok pontot ismer rajta. Valaki meglöki a tálcát. Mi lesz a pontokkal? Ez attól függ, <strong>melyik keretben tároltuk őket</strong>.</p>" +
          "<ul><li><strong>Bázisban:</strong> a számok a robot talpától mérnek. Nem követik a tálcát, ezért mindegyik pontot újra kell tanítani.</li><li><strong>Felhasználói keretben:</strong> a számok a tálcától mérnek, és a tálcához képest semmi sem változott. Elég a <strong>keretet</strong> újramérni.</li></ul>" +
          "<p>A keretet szokásosan <strong>három ponttal</strong> mérjük be, mindegyiket a TCP-vel érintjük meg: az origó, egy pont az X tengely pozitív felén, és egy pont az XY síkban, a pozitív Y oldalon. (A pontok szerepe gyártónként eltérhet.)</p>" +
          "<h3>További előny: több azonos munkahely</h3><p>Ugyanaz a program fut mindenhol, csak másik kerettel. A pontokat egyszer kell megadni.</p>" +
          "<h3>Mire nem jó?</h3><p>A keret az egész tálcát egyben igazítja. Ha a tálca a helyén van, és csak egy darab csúszott el rajta, azon a keret újramérése nem segít.</p>" +
          EX("<p>A színválogató cellában a tálca minden helye a <strong>Part</strong> keretben van megadva: hat felvételi hely és három lerakási hely. A K pont X és Y koordinátája itt mindig (150; −150), akárhol áll a tálca. Tárold a pontokat előbb a Part, majd a Base keretben, told el a tálcát, és hasonlítsd össze, mennyi munka a javítás!</p>", "kilenc hely egy tálcán") +
          `<div data-widget></div>` +
          THINK(`A tálca áll, de az egyik kocka elcsúszott rajta. Újraméred a keretet. Megoldódott?`, `<strong>Nem.</strong> A keret az egész tálcát igazítja. Egyetlen elcsúszott darabhoz azt az egy pontot kell javítani, vagy kamera kell.`) +
          SAY(`Ha a pontokat a felhasználói keretben tároltuk, a tálca elmozdulása után elég ezt az egy keretet újramérni, három ponttal: origó, plusz X irány, plusz Y oldal. A bázisban tárolt pontokat mind javítani kellene. Több azonos munkahelynél ugyanaz a program futhat, másik kerettel.`),
        widget: trayWidget,
        keyPoints: ["Ha a pontokat a felhasználói keretben tároltuk, az asztal vagy a tálca elmozdulása után elég a keretet újramérni, a pontokat nem kell újratanítani.", "A bázisban tárolt pontok nem követik a tálcát: mindegyiket javítani kell.", "Bemérés három ponttal: origó, +X tengely, +Y oldal.", "Több azonos munkahely: ugyanaz a program, másik felhasználói keret."]
      },
      {
        id: "tcp-teher-adatok", level: "halado", title: "Hat szám és három adat", src: "A2; F; G5 R31, R34, R35; G9 U1, U6; G10 V4",
        html: STORY(`A robot beállítóképernyőjén üres mezők várnak. Mit írsz beléjük? Kevesebb, mint gondolnád: <strong>hat szám</strong> a hegyről, <strong>három adat</strong> a súlyról.`) +
          "<h3>TCP-beállítás: hat szám</h3><p>A szerszám munkapontjának helye és iránya a <strong>végperemhez</strong> képest:</p><ul><li><strong>X, Y, Z:</strong> mennyivel van odébb a TCP a végperem közepétől;</li><li><strong>három szög:</strong> merre fordul a szerszám kerete a végperem keretéhez képest.</li></ul>" + fig3("offset", FIG_OFFSET) +
          "<p>Beállítás nélkül a vezérlő nem tudja, hol a szerszám csúcsa. Két különböző szerszámnak két külön TCP-adata van.</p>" +
          EX("<ul><li>Laborgyakorlat Universal Robots karral: <strong>[0, 0, 100, 0, 0, 0]</strong>. Az első három szám a hely milliméterben, a másik három az elfordulás. A munkapont tehát 100 mm-re van a végperem közepétől, egyenesen előre, a perem Z tengelye mentén, a szerszám kerete pedig nem fordul el a végpereméhez képest.</li><li>Színválogató cella, vákuumos (szívókorongos) megfogó: <strong>(0; 0; 130)</strong> mm, elfordítás nélkül. A TCP itt 130 mm-re van a peremtől.</li></ul>", "két egyenes szerszám") +
          "<h3>Terhelési adatok (Payload): három dolog</h3><ul><li><strong>Tömeg</strong> (kg): mekkora a teher.</li><li><strong>Súlypont</strong> helye (X, Y, Z): az a pont, ahová a teher súlya egyetlen erőként összevonható.</li><li><strong>Tehetetlenségi nyomaték</strong> (kg·m²): mennyire áll ellen a teher annak, hogy elforgassuk. A forgástengelytől távolabbi tömeg többet számít. Kinyújtott karral nehezebb gyorsan megpördülni, mint a testhez húzott karral.</li></ul>" +
          "<p>Két dolog terheli a robotot: a <strong>szerszám</strong> és a <strong>megfogott munkadarab</strong>. A vezérlőtől függ, hogy ezeket külön vagy összevontan kell megadni.</p>" +
          table(["Mikor?", "Mi a teher?"], [["üres megfogóval", "csak a szerszám"], ["megfogás után", "szerszám + munka~darab"], ["elengedés után", "újra csak a szerszám"]]) +
          THINK(`A robot megfog egy kockát. A TCP-t vagy a terhelést kell átállítani?`, `A <strong>terhelést</strong>. A megfogó pofái ugyanott vannak, a TCP tehát nem változott, a súly viszont igen.`) +
          SAY(`A TCP-beállítás hat szám: X, Y, Z és három szög, a végperemhez képest. A terhelési adat három dolog: a tömeg, a súlypont helye és a tehetetlenségi nyomaték. Megfogáskor és elengedéskor a terhelést át kell váltani, a TCP helye ettől nem változik.`),
        keyPoints: ["TCP-beállítás: X, Y, Z és három szög, a végperemhez képest.", "Terhelési adatok: tömeg, súlypont helye, tehetetlenségi nyomaték.", "Megfogáskor és elengedéskor át kell váltani a terhelést. A TCP helye ettől nem változik."]
      },

      {
        id: "transzformacio", level: "intenziv", title: "Tolmácsolás két keret között", src: "D; H18, H19, H28; R31, R41, R72; G10 V3, V5",
        html: STORY(`Te azt mondod: „a vágódeszka sarkától 10 centi jobbra”. A robot csak a saját lábától tud mérni. Kell valaki, aki <strong>lefordítja</strong>. Ez a fordítás két lépés: elfordítás, aztán eltolás.`) +
          `<h3>Két lépés: fordíts, aztán tolj</h3>` +
          "<p>Egy tárgy helyzete két részből áll: <strong>pozíció</strong> (hol van) és <strong>orientáció</strong> (merre fordul). Térben ez 3 + 3 adat. Két keret viszonyát <strong>transzformáció</strong> írja le: egy eltolás és egy forgatás.</p>" +
          "<p>Itt a transzformációt <strong>passzívan</strong> értelmezzük: a pont nem mozdul, csak másik keretben írjuk le. (Aktív értelmezésnél a tárgyat mozgatnánk.)</p>" +
          "<h3>Kézzel, síkban</h3><p>A felhasználói keret origója a bázisban (400; 200), és a keret 30°-kal el van forgatva. A P pont a felhasználói keretben (100; 50). Hol van P a bázisban?</p>" + fig3("trans", FIG_TRANS) +
          "<div class='eq' role='math' aria-label='p bázis egyenlő origó bázis plusz R szorozva p felhasználói'><i>p</i><sub>bázis</sub> = origó<sub>bázis</sub> + <i>R</i> · <i>p</i><sub>felhasználói</sub></div><ul class='eq-parts'><li><strong>p<sub>bázis</sub></strong>: a pont helye a báziskeretben, ezt keressük</li><li><strong>origó<sub>bázis</sub></strong>: a felhasználói keret origója a báziskeretben</li><li><strong>R</strong>: a forgatás; a szöge γ, ennyivel fordul el a felhasználói keret a bázishoz képest</li><li><strong>p<sub>felhasználói</sub></strong>: a pont helye a felhasználói keretben</li></ul><p>Előbb elforgatjuk a helyi számokat, aztán hozzáadjuk az origót.</p>" +
          "<p>A forgatás síkban:</p><div class='eq' role='math' aria-label='x′ egyenlő x szorozva cos γ mínusz y szorozva sin γ; y′ egyenlő x szorozva sin γ plusz y szorozva cos γ'><i>x</i>′ = <i>x</i> · cos <i>γ</i> − <i>y</i> · sin <i>γ</i><br><i>y</i>′ = <i>x</i> · sin <i>γ</i> + <i>y</i> · cos <i>γ</i></div><ul class='eq-parts'><li><strong>x, y</strong>: a pont helye a felhasználói keretben</li><li><strong>x′, y′</strong>: az elforgatott számok</li><li><strong>γ</strong>: a két keret közti szög</li></ul><p>Behelyettesítve:</p><ol><li>Forgatás:<br>x′ = 100 · 0,866 − 50 · 0,5 = 61,6<br>y′ = 100 · 0,5 + 50 · 0,866 = 93,3</li><li>Eltolás:<br>X = 400 + 61,6 = 461,6<br>Y = 200 + 93,3 = 293,3</li></ol>" +
          "<p>Gyors ellenőrzés: a forgatás nem változtat hosszt. √(100² + 50²) = 111,8 és √(61,6² + 93,3²) = 111,8.</p>" +
          "<p><strong>Visszafelé</strong> fordított a sorrend: előbb kivonjuk az origót, aztán −30°-kal forgatunk. (461,6 − 400; 293,3 − 200) = (61,6; 93,3), ebből újra (100; 50).</p>" +
          EX("<p>A színválogató cellában a Part origója a Base keretben (568,49; 0; −114,4), a Part pedig −90°-kal van elforgatva a Base-hez képest. Ez a két keret World-beli helyéből számolható. A Base origója (0; −900; 914,4), a Part origója (0; −331,51; 800). A Base X tengelye a World Y irányába mutat, ezért a Base-ben X = −331,51 − (−900) = 568,49, a magasság pedig Z = 800 − 914,4 = −114,4. A Base +90°-kal fordult el a World-höz képest, a Part nem, ezért a Part a Base-hez képest −90°-kal áll.</p><p>A K pont a Part keretben (150; −150; 110).</p><ol><li>Forgatás −90°-kal: x′ = y = −150, y′ = −x = −150.</li><li>Eltolás: X = 568,49 − 150 = 418,49 és Y = 0 − 150 = −150.</li><li>A Z tengelyek párhuzamosak, ezért ott csak összeadunk: 110 − 114,4 = −4,4.</li></ol><p>K a Base keretben tehát (418,49; −150; −4,4).</p>", "Part keretből Base keretbe") +
          "<h3>Térben</h3><p>A forgatást 3×3-as mátrix írja le. Z tengely <em>körüli</em> forgatásnál:</p><div class='eq' role='math' aria-label='R z gamma, 3-szor 3-as mátrix. Első sor: koszinusz gamma, mínusz szinusz gamma, 0. Második sor: szinusz gamma, koszinusz gamma, 0. Harmadik sor: 0, 0, 1'><i>R</i><sub>z</sub>(<i>γ</i>) = <span class='mx'><span>cos <i>γ</i></span><span>−sin <i>γ</i></span><span>0</span><span>sin <i>γ</i></span><span>cos <i>γ</i></span><span>0</span><span>0</span><span>0</span><span>1</span></span></div><ul class='eq-parts'><li><strong>R<sub>z</sub>(γ)</strong>: a Z tengely körüli forgatás mátrixa</li><li><strong>γ</strong>: a forgatás szöge</li><li><strong>utolsó sor és oszlop</strong>: a Z irány nem változik</li></ul><p>Az oszlopai az elforgatott keret tengelyei, a másik keretben felírva. Az inverze a transzponáltja, a determinánsa +1. A pozitív forgásirány a jobbkéz-szabályból adódik.</p>" +
          "<h3>Homogén mátrix: lánc szorzással</h3><p>A 4×4-es <strong>homogén transzformáció</strong> a forgatást (R) és az eltolást (d) egy mátrixba teszi: bal felül a 3×3-as R áll, mellette a d oszlop, az alsó sor 0, 0, 0, 1. Így a keretek egymás után <strong>összeszorozhatók</strong>. A robot ezt az egyenlőséget oldja meg, amikor egy betanított ponthoz megy:</p>" +
          "<div class='eq is-step' role='math' aria-label='bázis–végperem szorozva végperem–TCP egyenlő bázis–felhasználói szorozva felhasználói–pont'>(bázis → végperem) · (végperem → TCP)<br>=<br>(bázis → felhasználói) · (felhasználói → pont)</div>" +
          "<p>Bal oldalon a második tag a TCP-beállítás, jobb oldalon az első tag a felhasználói keret. Ha egy betanított pontot ugyanazzal a TCP-vel és kerettel játszunk vissza, mint amellyel felvettük, a csúcs akkor is odaér, ha azok pontatlanok, mert a végperem ugyanoda tér vissza. Ha viszont a TCP vagy a keret adata megváltozik, miközben a valódi szerszám és asztal nem, vagy a pontot számmal adtuk meg (például offline programból), és a TCP vagy a keret adata hibás, a szerszám rossz helyre kerül. A végperem így kapott helyzetéből az inverz kinematika adja a csuklószögeket.</p>" +
          THINK(`A felhasználói keret origója (300; 100), és nincs elforgatva. Hol van a bázisban a keret (20; 5) pontja?`, `Forgatás nélkül csak össze kell adni: <strong>(320; 105)</strong>.`) +
          SAY(`A transzformáció egy forgatás és egy eltolás. A pont a bázisban egyenlő a felhasználói keret origója plusz a forgatás szorozva a pont felhasználói koordinátáival. Előbb forgatunk, aztán eltolunk, visszafelé fordított a sorrend. A négyszer négyes homogén mátrix a kettőt egybefogja, így a keretek összeszorozhatók.`),
        keyPoints: ["Helyzet = pozíció + orientáció. Transzformáció = forgatás és eltolás.", "p (bázis) = origó + R · p (felhasználói): előbb forgat, aztán eltol.", "Vissza: előbb kivonjuk az origót, aztán visszaforgatunk.", "A 4×4-es homogén mátrix egybefogja a kettőt, így a keretek szorzással láncolhatók."]
      },
      {
        id: "harom-pont", level: "intenziv", title: "Három érintés, és megvan a keret", src: "G4 R30; D",
        html: STORY(`Tegyél le az asztalra egy papírlapot, és mondd el telefonon valakinek, pontosan hogyan fekszik. Hány pontot kell megadnod? <strong>Pont hármat.</strong>`) +
          "<p>Miért éppen három pont kell? Mert mindegyik mást rögzít:</p><ol><li><strong>Origó:</strong> megadja a helyet.</li><li><strong>Pont a +X tengelyen:</strong> az origóból ide mutat az X tengely.</li><li><strong>Pont az XY síkban, a +Y oldalon:</strong> megadja a síkot, és azt, hogy melyik oldalon van a pozitív Y. Nem kell pontosan az Y tengelyre esnie: a vezérlő az X-re merőlegesen veszi fel az Y-t.</li></ol>" +
          "<p>A Z tengelyt nem mérjük. Az iránya a <strong>jobbkéz-szabályból</strong> adódik: ha az ujjaid X-től Y felé hajlanak, a hüvelykujjad mutatja a +Z-t.</p>" +
          `<div data-widget></div>` +
          "<h3>Mi lesz, ha a 3. pont a túloldalra kerül?</h3><p>Akkor a +Y megfordul, és vele együtt a +Z is. Asztalnál ez azt jelenti, hogy a felfelé várt Z az asztalba mutat. Próbáld ki az ábrán a „3. túloldal” gombbal!</p>" +
          "<p><strong>Ha a keretet pontatlanul mérjük be,</strong> minden benne megadott pont vele együtt tolódik vagy fordul el. Szöghibánál minél messzebb van egy pont az origótól, annál nagyobb az eltérése.</p><p>Két gyakorlati tanács:</p><ul><li>A pontokat jól beállított TCP-vel kell felvenni, mert a robot a TCP helyét jegyzi meg.</li><li>Az első két pont legyen távol egymástól. Rövid szakaszon ugyanaz az érintési hiba nagyobb szöghibát ad.</li></ul>" +
          "<p>(A pontok szerepe gyártónként eltérhet.)</p>" +
          THINK(`Miért nem elég két pont?`, `Kettő megadja, hol van a sarok és merre fut az egyik éle, de a lap még <strong>átfordulhatna</strong> e körül az él körül, mint egy ajtó.`) +
          SAY(`A felhasználói keretet három ponttal mérjük be. Az első az origó, a második az X tengely irányát adja, a harmadik az XY síkot és a pozitív Y oldalát. A Z tengelyt nem mérjük, a jobbkéz-szabályból adódik. Ha a harmadik pont a rossz oldalra kerül, az Y és a Z is megfordul.`),
        widget: tableWidget,
        keyPoints: ["1. pont: origó. 2. pont: az X tengely iránya. 3. pont: az XY sík és a +Y oldala.", "A +Z a jobbkéz-szabályból adódik, nem mérjük.", "Rossz oldalon felvett 3. pont: +Y és +Z is megfordul."]
      },
      {
        id: "tcp-bemeres", level: "intenziv", title: "Honnan tudod, milyen hosszú a fakanál?", src: "G5 R31, R33, R34; G9 U6; G10 V13",
        html: STORY(`Két út van. <strong>Megméred vonalzóval</strong>, és bemondod. Vagy megkéred a szakácsot, hogy érintse meg ugyanazt a sótartót a kanál hegyével négyféle kéztartásból, és <strong>számolja ki maga</strong>.`) +
          "<p>A vezérlőnek hat szám kell: a munkapont helye és iránya a végperemhez képest. Ezekhez két úton jutunk.</p>" +
          "<h3>1. út: megadás számokkal</h3><p>A hat adatot a szerszám rajzából vagy ismert méreteiből beírjuk.</p><ul><li><strong>Előny:</strong> gyors, és az irányt is megadja.</li><li><strong>Hátrány:</strong> csak akkor jó, ha a valódi szerszám megegyezik a rajzzal. A kopást, az elhajlást vagy a pontatlan felszerelést a rajz nem mutatja.</li></ul>" +
          "<h3>2. út: bemérés több ponttal</h3><ol><li>A szerszám csúcsát egy <strong>rögzített mérőcsúcshoz</strong> visszük, és elmentjük az állást.</li><li>Megismételjük többször, jól eltérő orientációval. A csúcs mindig ugyanott van, a végperem mindig máshol.</li><li>A vezérlő ezekből kiszámolja, hol van a csúcs a végperemhez képest.</li></ol>" + fig3("tip", FIG_TIP) +
          "<ul><li>Gyakran négy pontot vesznek fel (<strong>négypontos módszer</strong>), de a szám gyártófüggő.</li><li>Ez csak a TCP <strong>helyét</strong> adja meg (X, Y, Z). A szerszám <strong>irányát</strong> külön kell megadni: számmal, vagy a szerszám tengelyei mentén felvett további pontokkal.</li><li><strong>Előny:</strong> a valódi, felszerelt szerszámot méri. <strong>Hátrány:</strong> a robotnál kell elvégezni, és a pontossága azon is múlik, milyen pontosan érintjük a mérőcsúcsot.</li></ul>" +
          "<p>Miért kell jól eltérő orientáció? Ha mindig ugyanúgy állna a szerszám, a végperem is mindig ugyanott lenne, és az új állásokból a vezérlő semmi újat nem tudna meg.</p>" +
          "<h3>Szerszámcsere, kopás</h3><p>Új vagy megkopott szerszámnál a TCP-t újra be kell mérni, vagy másik, már megadott szerszámadatot kell kiválasztani. Ha a pontokat jól beállított TCP-vel tanították be, maradhatnak, mert a TCP helyét írják le, nem a végperemét.</p>" +
          EX("<p>A laborgyakorlaton, Universal Robots karon az első utat használtuk: a megfogó TCP-jét számokkal írtuk be, például [0, 0, 100, 0, 0, 0]. Több pontos bemérés nem volt.</p>", "TCP begépelve") +
          THINK(`Négyszer hozzáérsz a mérőcsúcshoz, de mindig pontosan ugyanolyan tartással. Mi lesz az eredmény?`, `<strong>Semmi használható.</strong> A végperem mindig ugyanott volt, a vezérlő nem tudott meg semmi újat.`) +
          SAY(`A TCP-t kétféleképpen adhatjuk meg. Számokkal, a szerszám rajzából: gyors, de a kopást nem mutatja. Vagy beméréssel: a csúcsot egy rögzített mérőcsúcshoz visszük, gyakran négy, jól eltérő orientációval, és a vezérlő kiszámolja a helyét. Az irányt ilyenkor külön kell megadni.`),
        keyPoints: ["Két út: számokkal a szerszám rajzából, vagy beméréssel egy rögzített mérőcsúcson.", "Bemérés: ugyanaz a mérőcsúcs, jól eltérő orientációk; gyakran négy pont, gyártófüggő.", "A több pontos módszer csak a TCP helyét adja, az irányt külön kell megadni.", "Szerszámcsere után: új bemérés vagy másik szerszámadat, a pontok maradhatnak."]
      },
      {
        id: "tcp-hiba", level: "intenziv", title: "A rossz TCP alattomos: hol jó, hol nem", src: "G5 R32, R34, R72; G6 R38, R39",
        html: STORY(`Rossz a TCP, mégis minden betanított pont tökéletes. Megnyugszol. Aztán ragasztani kezd egy íven, és a csík <strong>hullámzik</strong>. Miért csak most?`) +
          `<h3>A próba: fordítsd át a hegy körül!</h3>` +
          LOOP("spin", `Mindkét szerszámot ugyanúgy döntjük. A piros nyom a valódi csúcs útja. A hiba felnagyított.`) +
          "<h3>Miért fontos a mozgásoknál?</h3><ul><li><strong>Lineáris</strong> mozgásnál a TCP egyenesen, <strong>körmozgásnál</strong> köríven halad. Az előírt pálya a TCP-re vonatkozik.</li><li>A <strong>programozott sebesség</strong> ilyenkor szintén a TCP sebessége.</li></ul>" +
          "<p>Rossz TCP-nél a vezérlő egy másik pontot visz az előírt pályán, az előírt sebességgel. Ha menet közben a szerszám iránya is változik, a valódi csúcs más pályán és más sebességgel mozog. Egy varratnál vagy ragasztócsíknál ez a kész munkán is meglátszhat.</p>" +
          "<h3>Mikor látszik a hiba, és mikor nem?</h3><p>Gyakori tévedés, hogy rossz TCP-vel a robot minden pontot elvét. Valójában az ugyanazzal a rossz TCP-vel betanított és visszajátszott pontot a csúcs pontosan eléri, mert a végperem ugyanabba a helyzetbe tér vissza. A hiba ezekben az esetekben látszik:</p>" +
          "<ul><li><strong>útközben:</strong> a szerszám átfordul egy lineáris vagy körpálya pontjai között, ekkor a csúcs útja és sebessége is eltér a programozottól;</li><li><strong>számmal megadott pontnál:</strong> a pontot begépeltük, vagy offline programból jön;</li><li><strong>javítás után:</strong> a pontot rossz TCP-vel tanították be, és azóta a TCP-adatot kijavították, vagy szerszámot cseréltek.</li></ul>" +
          "<h3>Mekkora a hiba?</h3><p>Tegyük fel, hogy a csúcs X, Y, Z helyét a szerszám hosszából számolták, de a szerszám irányát 1°-kal elvétették. 200 mm-es szerszámnál a megadott TCP ekkor ennyivel kerül odébb a valódi csúcstól: 200 mm · tg 1° ≈ <strong>3,5 mm</strong>. Hosszabb szerszámnál arányosan nagyobb.</p>" +
          "<h3>Ellenőrzés: átfordítás a TCP körül</h3><p>Vidd a csúcsot egy rögzített mérőcsúcshoz, és döntsd a szerszámot a TCP körül. Jó beállításnál a csúcs a helyén marad. Rossznál elvándorol, mert a robot egy másik pontot tart egy helyben. Játszd le!</p>" +
          `<div data-widget></div>` +
          THINK(`Kijavítod a rossz TCP-t. Utána az összes régi pont elcsúszik. Rosszabb lett?`, `Nem: a pontokat a <strong>rossz</strong> adattal tanították be, és a két hiba eddig kiejtette egymást. Most kell őket egyszer jól felvenni.`) +
          SAY(`Lineáris és körmozgásnál a pálya és a sebesség is a TCP-re vonatkozik. Ugyanazzal a rossz TCP-vel betanított pontot a csúcs pontosan eléri. A hiba akkor látszik, ha a szerszám útközben átfordul, ha a pontot számmal adtuk meg, vagy ha a TCP-t kijavították, illetve szerszámot cseréltek.`),
        widget: tcpWidget,
        keyPoints: ["Lineáris és körmozgásnál a pálya és a sebesség is a TCP-re vonatkozik.", "Ugyanazzal a rossz TCP-vel betanított és visszajátszott pontot a csúcs pontosan eléri.", "Látszik a hiba: útközben átforduló szerszámnál, számmal vagy offline megadott pontnál, a TCP javítása vagy szerszámcsere után.", "Ha a csúcs helyét a hosszból, 1° iránybeli hibával számolták: 200 mm-es szerszámnál kb. 3,5 mm az eltérés."]
      },
      {
        id: "terhelesi-adatok", level: "intenziv", title: "Mennyire tartsam? A terhelési adatok", src: "F; G5 R35, R36; G9 U4, U6, U24",
        html: STORY(`A robot hirtelen megáll, és a kijelzőn: <strong>„Védelmi leállás.”</strong> Semmihez sem ért hozzá. Csak épp megfogott egy másfél kilós tárgyat, és erről senki sem szólt neki.`) +
          "<h3>Mire használja a vezérlő?</h3><p>Ezekből számolja, mekkora <strong>nyomatékot</strong> kell adniuk a motoroknak. Két dologra kell nyomaték:</p><ul><li><strong>tartásra:</strong> a teher súlya ellen, ehhez a tömeg és a súlypont kell;</li><li><strong>gyorsításra:</strong> a teher lendületbe hozásához és megállításához, ehhez a tehetetlenségi nyomaték is kell.</li></ul>" +
          "<h3>A súlypont távolsága is számít</h3><p>A súly nyomatéka egy csuklótengelyen:</p><div class='eq' role='math' aria-label='M egyenlő m szorozva g szorozva r'><i>M</i> = <i>m</i> · <i>g</i> · <i>r</i></div><ul class='eq-parts'><li><strong>M</strong>: a nyomaték, amelyet a csuklónak meg kell tartania</li><li><strong>m</strong>: a teher tömege</li><li><strong>g</strong>: a nehézségi gyorsulás, 9,81 m/s²</li><li><strong>r</strong>: a súlypont vízszintes távolsága a csukló tengelyétől</li></ul>" +
          table(["Tömeg", "Távolság", "Nyomaték"], [["5 kg", "0,15 m", "7,4 N·m"], ["5 kg", "0,30 m", "14,7 N·m"]]) +
          "<p>Ugyanaz a tömeg kétszer olyan messze kétszer akkora nyomatékot ad. Gyakori tévedés, hogy elég a tömeget megadni. Valójában a súlypont helye ugyanúgy beleszól a nyomatékba.</p>" +
          "<h3>Mi történik hibás adatnál?</h3><ul><li>pontatlan pálya, lengés;</li><li>túlterhelés és gyorsabb kopás;</li><li><strong>hibás vagy elmaradó ütközésérzékelés:</strong> ha a vezérlő a számolt és a valódi nyomaték eltéréséből ismeri fel az ütközést, a rossz terhelés is ütközésnek látszhat, vagy eltakarhat egy valódit;</li><li>kézi vezetésnél a kar elmászhat: magától süllyed vagy emelkedik.</li></ul><p>Universal Robots karnál a rossz terhelési adat jellemző jele a pontatlan, nyugtalan mozgás és a <strong>védelmi leállás</strong> (protective stop): a robot magától megáll.</p>" +
          "<h3>Honnan vannak az adatok?</h3><ul><li>katalógusból vagy a CAD-modellből;</li><li>méréssel;</li><li>sok vezérlőnél <strong>automatikus terhelésazonosítással:</strong> a robot próbamozgásokat végez, és ezekből megbecsüli a terhet.</li></ul>" +
          "<h3>Átváltás megfogáskor</h3><p>Megfogás után a szerszám és a darab együtt a teher, elengedés után megint csak a szerszám. A programban mindkét helyen át kell váltani.</p>" +
          EX(fig3("cog", FIG_COG) + "<p>Laborgyakorlat Universal Robots karral. Az üres megfogó 0,5 kg, a súlypontja 50 mm-re van a végperemtől. A megfogott tárggyal együtt 1,5 kg, a súlypont 100 mm-re. A tömeg háromszoros, a távolság kétszeres. Vízszintesen tartott szerszámnál tehát a súly nyomatéka a végperemnél <strong>hatszoros</strong>.</p>", "terhelés üresen és tárggyal") +
          "<p>Az ábrán állítsd be a valódi terhet, és nézd meg, mi történik, ha a vezérlőben az üres megfogó adata marad!</p>" +
          `<div data-widget></div>` +
          THINK(`2 kg van 0,4 m-re. Mekkora a nyomaték, és mi lenne 0,2 m-en?`, `2 · 9,81 · 0,4 ≈ <strong>7,8 N·m</strong>. Fele olyan messze a fele: kb. 3,9 N·m.`) +
          SAY(`A vezérlő a tömegből, a súlypontból és a tehetetlenségi nyomatékból számolja, mekkora nyomaték kell a tartáshoz és a gyorsításhoz. A súly nyomatéka m-szer g-szer r. Hibás adatnál pontatlan a pálya, leng a kar, rossz az ütközésérzékelés, és védelmi leállás jöhet. Az adat katalógusból, CAD-ből, mérésből vagy automatikus azonosításból származik.`),
        widget: loadWidget,
        keyPoints: ["A vezérlő a tömegből, a súlypontból és a tehetetlenségi nyomatékból számolja a szükséges nyomatékot.", "5 kg 0,15 m-en kb. 7,4 N·m, 0,30 m-en kb. 14,7 N·m.", "Hibás adat: pontatlan pálya, lengés, túlterhelés, kopás, rossz ütközésérzékelés, kézi vezetésnél elmászó kar. Universal Robots karnál védelmi leállás.", "Honnan: katalógus, CAD, mérés vagy automatikus terhelésazonosítás. Megfogáskor és elengedéskor váltani kell."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "G3–G5; D; F; H17, H18; G9 U2, U6, U24; G10 V1–V5, V9, V13",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a bekötött szemű szakácsra: <strong>megmutatom, leírom, eljátszom gépen</strong> (módszerek) → <strong>lábtól, kéztől, asztaltól</strong> (bázis, szerszám, felhasználói) → <strong>meglökték a tálcát</strong> (miért jó a felhasználói keret) → <strong>milyen hosszú a fakanál</strong> (TCP) → <strong>milyen nehéz a lábas</strong> (terhelés).`) +
          "<p>Mondd végig hangosan, és rajzold fel közben a négy keretet. A rajzolással együtt körülbelül 8–10 perc. A példák elhagyhatók, ha kevés az idő.</p>" +
          "<h3>1. Az ipari robotok programozásának alapvető módszerei</h3><p>Két csoport: <strong>online</strong> (a roboton, közben áll a termelés) és <strong>offline</strong> (számítógépen, robot nélkül).</p>" +
          "<ul><li><strong>Betanító pultos (teach-in):</strong> a pulttal a ponthoz viszem a robotot, elmentem, mozgásutasítást rendelek hozzá. Egyszerű, és a valódi helyzetet használja. Viszont áll a gyártás, és összetett pályánál lassú. Kevés pontnál jó.</li>" +
          "<li><strong>Kézi vezetés (lead-through, playback):</strong> kézzel végigvezetem a robotot, a vezérlő rögzíti és visszajátssza. Nem kell hozzá programnyelv, de a pálya csak olyan jó, mint a vezető keze. Festésnél és kollaboratív robotnál gyakori.</li>" +
          "<li><strong>Szöveges:</strong> a gyártó nyelvén írom, változókkal, elágazással, ciklussal, ki- és bemenetekkel. Összetett logikánál jó. Ismerni kell a nyelvet, a pontokat pedig gyakran betanítással adják meg.</li>" +
          "<li><strong>Offline, szimulációs:</strong> a cella 3D modelljében készül és próbálható ki. Nem áll a gyártás, ütközés és ciklusidő előre vizsgálható, a pálya CAD-modellből is készülhet. Viszont pontos modell és helyszíni kalibrálás kell. Sok pontnál, összetett pályánál jó, vagy ha a gyártósor nem állhat le sokáig.</li>" +
          "<li><strong>Vegyes (hibrid):</strong> a program szerkezete offline készül, a pontokat a valódi roboton pontosítják. Rövid a leállás, a pontok a valósághoz igazodnak; a gyakorlatban gyakori. Cserébe a modell és a robot is kell hozzá.</li></ul>" +
          "<p><strong>Példa:</strong> egy színválogató cella programja valódi robot nélkül, 3D modellben készült el. A szimuláció előre megadta az utat (17,1 m) és az időt (46,8 s).</p>" +
          "<p><strong>Üzemmódok:</strong> kézi (a TCP legfeljebb 250 mm/s, nyomva tartott engedélyező gombbal) és automata (a program magától fut, zárt védőtérrel; kollaboratív alkalmazásnál a kockázatértékelés szerinti más védelemmel).</p>" +
          "<h3>2. A bázis-, szerszám- (TCP) és felhasználói koordinátarendszer szerepe</h3><p>Koordináta-rendszer (keret): origó és irányok. Helyzet = pozíció + orientáció. A robot állása megadható <strong>csuklókoordinátákkal</strong>, vagy a TCP <strong>derékszögű koordinátáival</strong> egy adott keretben.</p>" + FIG_FOUR +
          "<ul><li><strong>Világ</strong> (röviden): a cella közös, rögzített kerete. Egy robotnál gyakran egybeesik a bázissal.</li><li><strong>Bázis</strong> (Base): a robot talpához rögzített, ebben számol a robot. Áthelyezéskor a benne megadott pontok a robottal mennek. Mondd ki: van gyártó, ahol a bázis szó a munkadarab keretét jelenti.</li>" +
          "<li><strong>Szerszám:</strong> origója a TCP, a szerszámmal mozog. Z szokásosan a munkairányba mutat, ezért a megközelítés és a visszahúzás Z irányú mozgás, és a TCP körül át lehet fordítani a szerszámot.</li><li><strong>Felhasználói (munkadarab-):</strong> az asztalhoz, készülékhez, raklaphoz rögzítjük. Ha az asztal elmozdul, csak ezt mérjük újra. Több azonos munkahelyen ugyanaz a program fut másik kerettel.</li></ul>" +
          "<p>Megadása három ponttal: origó, pont a +X tengelyen, pont a +Y oldalon; a +Z a jobbkéz-szabályból adódik. Átszámítás: p (bázis) = origó + R · p (felhasználói). A kereteket homogén mátrixok szorzásával láncoljuk.</p>" +
          "<p>Figyelmeztetés: az asztaltól felfelé a felhasználói keretben +Z, a szerszámkeretben −Z. A keverésből ütközés lesz.</p>" +
          "<p><strong>Példa:</strong> a színválogató cellában mind a kilenc hely a tálca keretében van megadva. Ha a tálca elmozdul, egy keretet mérek újra. Bázisban tárolva mind a kilenc pont rossz lenne.</p>" +
          "<h3>3. A TCP beállításának jelentősége</h3><ul><li><strong>Mi az?</strong> A munkapont helye és iránya a végperemhez képest: X, Y, Z és három szög.</li><li><strong>Hogyan?</strong> Számokkal a szerszám rajzából, vagy beméréssel: rögzített mérőcsúcs, több, jól eltérő orientáció, gyakran négy pont (gyártófüggő). A bemérés a helyet adja, az irányt külön kell megadni.</li>" +
          "<li><strong>Miért fontos?</strong> Lineáris és körmozgásnál a pálya és a sebesség a TCP-re vonatkozik.</li><li><strong>Mikor látszik, ha rossz?</strong> Ha a szerszám pálya közben átfordul; ha a pontot számmal vagy offline adták meg; ha a rossz TCP-vel betanított pontok után a TCP-t kijavítják, vagy szerszámot cserélnek. Az ugyanazzal a rossz TCP-vel betanított és visszajátszott pontot viszont a csúcs eléri, mert a végperem ugyanoda tér vissza.</li>" +
          "<li><strong>Szerszámcsere, kopás:</strong> új bemérés vagy másik szerszámadat; jól beállított TCP mellett a pontok maradhatnak.</li></ul>" +
          "<p><strong>Példa:</strong> a laborgyakorlaton számokkal adtuk meg, például [0, 0, 100, 0, 0, 0], vagyis a munkapont 100 mm-re van a végperemtől, elfordítás nélkül.</p>" +
          "<h3>4. A terhelési adatok beállításának jelentősége</h3><ul><li><strong>Mi az?</strong> Tömeg, súlypont, tehetetlenségi nyomaték; a szerszámé és a munkadarabé.</li><li><strong>Miért fontos?</strong> Ebből számolja a vezérlő a tartáshoz és gyorsításhoz szükséges nyomatékot. A súlypont távolsága is számít: 5 kg 0,15 m-en kb. 7,4 N·m, 0,30 m-en kb. 14,7 N·m.</li>" +
          "<li><strong>Hibás adatnál:</strong> pontatlan pálya, lengés, túlterhelés, gyorsabb kopás, hibás vagy elmaradó ütközésérzékelés, kézi vezetésnél elmászó kar. Universal Robots karnál védelmi leállás.</li><li><strong>Honnan?</strong> Katalógus, CAD-modell, mérés vagy automatikus terhelésazonosítás. Megfogáskor és elengedéskor át kell váltani.</li></ul>" +
          "<p><strong>Példa:</strong> üres megfogó 0,5 kg, súlypont 50 mm; tárggyal 1,5 kg, súlypont 100 mm.</p>" +
          "<h3>Zárómondat</h3><p>A felhasználói keret megmondja, hol a munka, a TCP azt, hol a szerszám csúcsa, a terhelési adat pedig azt, mekkora terhet mozgat a robot.</p>",
        keyPoints: ["Sorrend: módszerek, keretek rajzzal, TCP-beállítás, terhelési adatok.", "Minden módszernél: hogyan működik, előny, hátrány, hol jó.", "Minden keretnél: hol van, mi mozdítja el, mire jó.", "Részenként legfeljebb egy rövid példa; előbb mindig az elmélet."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a koordináta-rendszer (keret, frame)?", a: "Egy origó, ahonnan mérünk, és az X, Y, Z tengely iránya." },
      { level: "alap", q: "Miért mások egy pont számai két különböző keretben?", a: "Mert máshonnan és más irányokban mérünk. Maga a pont nem mozdult." },
      { level: "alap", q: "Mi a TCP?", a: "Tool Center Point: a szerszám munkapontja, például a megfogó két pofája közti pont. A robot ezt viszi a célpontra." },
      { level: "alap", q: "Hol van a bázis-, a szerszám- és a felhasználói koordinátarendszer?", a: "Bázis: a robot talpánál. Szerszám: a TCP-nél, a szerszámmal együtt mozog. Felhasználói: az asztalnál vagy a munkadarabnál." },
      { level: "halado", q: "Mit nevezünk a robotnál póznak (pose)?", a: "A TCP helyét és irányát együtt. Universal Robots karnál hat szám: x, y, z milliméterben és rx, ry, rz radiánban (forgásvektor)." },
      { level: "alap", q: "Hogyan adja meg a jobbkéz-szabály a +Z irányát?", a: "A jobb kéz ujjai X-től Y felé hajlanak a rövidebb úton, a hüvelykujj a +Z irányába mutat." },
      { level: "alap", q: "Miért kell a robotnak tudnia, milyen nehéz a szerszáma?", a: "Ebből számolja, mekkora nyomatékkal tartsa és mozgassa a kart. Rossz adatnál a kar besüllyedhet vagy felfelé térhet el." },

      { level: "halado", q: "Mi a különbség az online és az offline robotprogramozás között?", a: "Online: magán a roboton történik, a termelés közben áll. Offline: számítógépen, a robot nélkül." },
      { level: "halado", q: "Mik a betanító pultos (teach-in) programozás lépései?", a: "Odaviszem a robotot a ponthoz, elmentem a pontot, majd mozgásutasítást rendelek hozzá." },
      { level: "halado", q: "Mi a betanító pultos módszer előnye és hátránya?", a: "Előny: egyszerű, a valódi helyzetet használja. Hátrány: áll a gyártás, összetett pályánál lassú." },
      { level: "halado", q: "Mi a kézi vezetés (lead-through, playback), és hol gyakori?", a: "A robotot vagy a szerszámot kézzel végigvezetjük, a vezérlő rögzíti a pályát. Festésnél és kollaboratív robotnál gyakori." },
      { level: "halado", q: "Mit tud a szöveges robotprogram, amit a puszta pontfelvétel nem?", a: "Változókat, elágazást, ciklust kezel, és írja, olvassa a ki- és bemeneteket." },
      { level: "halado", q: "Mi az offline, szimulációs programozás előnye és hátránya?", a: "Előny: nem áll a gyártás, az ütközés és a ciklusidő előre vizsgálható, a pálya CAD-modellből is készülhet. Hátrány: pontos modell kell, a helyszínen kalibrálni és a pontokat igazítani kell." },
      { level: "halado", q: "Miért kell egy offline készült programot a helyszínen kalibrálni?", a: "A pontjait számok adják meg egy modellben. Ha a valódi asztal vagy szerszámcsúcs máshol van, mint a modellben, a robot mellémegy." },
      { level: "halado", q: "Mi a vegyes (hibrid) programozás?", a: "A program szerkezete offline készül, a pontokat a valódi roboton pontosítják. A gyakorlatban gyakori." },
      { level: "halado", q: "Mi jellemzi a kézi, csökkentett sebességű üzemet?", a: "Ebben tanítunk be: a TCP legfeljebb 250 mm/s sebességgel mozog, és az engedélyező gombot nyomva kell tartani." },
      { level: "halado", q: "Csuklókoordináták és derékszögű koordináták: mit adnak meg?", a: "Csukló: a csuklók szögét vagy elmozdulását. Derékszögű: a TCP helyét (X, Y, Z) és orientációját (három szög) egy megadott keretben." },
      { level: "halado", q: "Mi a világ-koordinátarendszer?", a: "A cella közös, rögzített kerete. Több robotnál a közös alap, egy robotnál gyakran egybeesik a bázissal." },
      { level: "halado", q: "Mi a bázis-koordinátarendszer szerepe, és milyen elnevezési csapda van vele?", a: "A robot talpához rögzített, ebben számol a robot. Van gyártó, ahol a bázis szó a munkadarab keretét jelenti; a tételben a robot talpa értendő." },
      { level: "halado", q: "Miért hasznos, hogy a szerszámkeret Z tengelye a munkairányba mutat?", a: "A megközelítés és a visszahúzás egyszerű Z irányú mozgás, dőlt szerszámnál is." },
      { level: "halado", q: "Elmozdult a tálca. Mi a teendő, ha a pontokat a felhasználói keretben, és mi, ha a bázisban tároltuk?", a: "Felhasználói keretben: egyetlen keretet kell újramérni. Bázisban: minden pontot újra kell tanítani, mert a számok a robot talpától mérnek." },
      { level: "halado", q: "Függőleges szerszám áll az asztal fölött. Melyik gomb emeli fel felhasználói, és melyik szerszámkeretben?", a: "Felfelé mutató Z tengelyű felhasználói keretben a +Z, a munkadarab felé mutató Z tengelyű szerszámkeretben a −Z." },
      { level: "halado", q: "Mit tartalmaz a TCP-beállítás?", a: "A munkapont helyét és irányát a végperemhez képest: X, Y, Z és három szög." },
      { level: "halado", q: "Mik a terhelési adatok?", a: "Tömeg, a súlypont helye és a tehetetlenségi nyomaték, a szerszámra és a megfogott munkadarabra." },

      { level: "intenziv", q: "Hogyan számolunk át egy pontot a felhasználói keretből a bázisba?", a: "p (bázis) = origó (bázis) + R · p (felhasználói). Előbb forgatunk, aztán eltolunk." },
      { level: "intenziv", q: "Mire jó a 4×4-es homogén mátrix?", a: "Egybefogja a forgatást és az eltolást, így a keretek szorzással láncolhatók." },
      { level: "intenziv", q: "Melyik három ponttal szokás bemérni a felhasználói keretet?", a: "Origó, egy pont a +X tengelyen, egy pont az XY síkban a +Y oldalon. A +Z a jobbkéz-szabályból adódik. (Gyártónként eltérhet.)" },
      { level: "intenziv", q: "Milyen két úton adható meg a TCP?", a: "Számokkal, a szerszám rajzából vagy ismert méreteiből, illetve beméréssel, egy rögzített mérőcsúcson felvett több ponttal." },
      { level: "intenziv", q: "Hogyan mérjük be a TCP helyét több ponttal?", a: "A csúcsot ugyanahhoz a rögzített mérőcsúcshoz visszük több, jól eltérő orientációval. A vezérlő ebből számolja a helyét. Gyakran négy pont kell, de ez gyártófüggő." },
      { level: "intenziv", q: "Mit nem ad meg a több pontos TCP-bemérés?", a: "A szerszám irányát. Azt számmal, vagy a szerszám tengelyei mentén felvett további pontokkal adjuk meg." },
      { level: "intenziv", q: "Mikor látszik, hogy rossz a TCP?", a: "Ha a szerszám lineáris vagy körmozgás közben átfordul; ha a pontot számmal vagy offline adták meg; ha a betanítás után a TCP-t javítják, vagy szerszámot cserélnek." },
      { level: "intenziv", q: "Miért ér célba a robot, ha egy pontot ugyanazzal a rossz TCP-vel tanítottak be és játszanak vissza?", a: "Mert a végperem ugyanabba a helyzetbe tér vissza, így a csúcs is." },
      { level: "intenziv", q: "Mi a teendő szerszámcserekor?", a: "Újra bemérjük a TCP-t, vagy másik szerszámadatot választunk. A jól beállított TCP-vel betanított pontok maradhatnak. A terhelési adatokat is frissítjük." },
      { level: "intenziv", q: "Miért kell a tömeg mellett a súlypontot is megadni?", a: "A súly nyomatéka a vízszintes távolsággal is arányos: 5 kg 0,15 m-en kb. 7,4 N·m, 0,30 m-en kb. 14,7 N·m." },
      { level: "intenziv", q: "Mi történhet hibás terhelési adatoknál?", a: "Pontatlan pálya, lengés, túlterhelés, gyorsabb kopás, hibás vagy elmaradó ütközésérzékelés, kézi vezetésnél elmászó kar. Universal Robots karnál védelmi leállás." },
      { level: "intenziv", q: "Honnan szerezhetők be a terhelési adatok, és mikor kell átváltani?", a: "Katalógusból, CAD-modellből, méréssel vagy automatikus terhelésazonosítással. Váltani megfogáskor és elengedéskor kell." }
    ],

    quiz: [
      { level: "alap", q: "A kezelő gombokkal egy ponthoz viszi a robotot, és elmenti a helyét. Milyen eszköz van a kezében?", options: ["szerszámkarima", "betanító pult", "3D modell", "robotvezérlő"], answer: 1, explain: "A betanító pulttal (teach pendant) mozgatjuk a robotot, és mentjük a pontokat. A vezérlő a robot számítógépe, a karima a kar végén lévő felület." },
      { level: "alap", q: "Egy végig mozdulatlan bögre tőled mérve 40 cm-re, a barátodtól mérve 70 cm-re van, és mindketten jól mértétek. Mi a különbség oka?", options: ["különböző az X tengelyetek iránya", "más magasságból nézitek a bögrét", "nem vízszintes az asztal lapja", "más-más origóból mértetek"], answer: 3, explain: "Mindkét szám helyes, mert mindketten a saját helyetektől mértek. Az origó a keret része." },
      { level: "alap", q: "Melyik keret mozog együtt a megfogóval?", options: ["a szerszámkeret", "a bázis", "a felhasználói keret", "az asztal kerete"], answer: 0, explain: "A szerszám-koordinátarendszer origója a TCP, ezért minden mozdulatnál a szerszámmal tart. A bázis a robot talpánál marad, a felhasználói keret az asztalnál." },
      { level: "alap", q: "Egy jobbkezes keret rajzán X jobbra, Y felfelé mutat. Merre mutat a Z?", options: ["balra, a lap síkjában", "lefelé, a lap síkjában", "a lapból feléd", "a lapba, tőled el"], answer: 2, explain: "Hajlítsd a jobb kezed ujjait X-től Y felé: a hüvelykujjad feléd mutat. A jele körben pont." },
      { level: "alap", q: "A robot egy 6 kg-os darabot tart, de a vezérlő 1 kg-osnak hiszi. Mi várható?", options: ["a kar kissé feljebb emelkedik", "a kar kissé besüllyed", "a TCP adatai átíródnak", "a megfogó magától kinyílik"], answer: 1, explain: "A vezérlő kisebb nyomatékkal számol a szükségesnél, ezért a kar kissé besüllyedhet. A TCP helyét és a megfogót ez az adat nem állítja át." },

      { level: "halado", q: "Egy üzemben a gyártás alatt, a robot leállítása nélkül kell új programot készíteni. Melyik módszer való erre?", options: ["kézi vezetés", "teach-in", "offline programozás", "playback"], answer: 2, explain: "Offline a cella modelljében dolgozunk, ehhez a robot nem kell. A teach-in és a kézi vezetés (playback) a valódi roboton történik." },
      { level: "halado", q: "Egy 3D modellben, ütközés nélkül lefutott a program. Mi a következő teendő a valódi cellában?", options: ["a keretek törlése és a világkeret használata", "a teljes program újraírása a betanító pulton", "a sebességhatár megemelése kézi üzemben", "a kalibrálás és a pontok igazítása"], answer: 3, explain: "A modell és a valóság méretei eltérnek, ezért a helyszínen kalibrálunk, és a pontokat kiigazítjuk. A program szerkezete megmarad." },
      { level: "halado", q: "Mire vonatkozik a 250 mm/s-os határ?", options: ["a TCP sebességére kézi, csökkentett üzemben", "a csuklók sebességére automata üzemben", "a kollaboratív robotok sebességére automata üzemben", "a szalag sebességére palettázás közben"], answer: 0, explain: "Betanításkor a TCP legfeljebb 250 mm/s sebességgel mozoghat. Kollaboratív alkalmazásnál a megengedett sebességet a kockázatértékelés adja." },
      { level: "halado", q: "A robot talpát 100 mm-rel arrébb, elfordítás nélkül csavarozzák fel, az asztal a helyén marad. Mi történik a bázisban megadott pontokkal?", options: ["az asztalhoz képest a helyükön maradnak", "az asztalhoz képest 100 mm-rel elcsúsznak", "a TCP-hez rögzülnek, és azzal mozognak", "a vezérlő az új helyhez igazítja a számaikat"], answer: 1, explain: "A bázis a talppal együtt mozdul, a benne megadott pontok is vele mennek. A számaik nem változnak, ezért a valódi helyük csúszik el." },
      { level: "halado", q: "Ferdén álló hegesztőpisztolyt a saját tengelye mentén akarunk visszahúzni. Melyik keret szerint a legegyszerűbb?", options: ["a bázis szerint", "a világkeret szerint", "a szerszámkeret szerint", "csuklónként mozgatva"], answer: 2, explain: "A szerszámkeret Z tengelye szokásosan a munkairányba mutat, így a visszahúzás egyetlen −Z mozgás. A többi esetben több irányt kellene összehangolni." },
      { level: "halado", q: "A szerszám függőlegesen áll az asztal fölött, Z tengelye a munkadarab felé mutat. A pulton a szerszámkeret van kiválasztva. Mit tesz a +Z gomb?", options: ["süllyeszti a szerszámot a darab felé", "felemeli a szerszámot a darabtól", "oldalra viszi az asztal éle mentén", "elforgatja a függőleges tengely körül"], answer: 0, explain: "A +Z a tengely irányába visz, ez most lefelé mutat. Felemelni a −Z gombbal lehet. A felfelé mutató Z tengelyű felhasználói keretben éppen a +Z emelne." },
      { level: "halado", q: "Húsz pontot a felhasználói keretben tanítottak be, majd az asztalt a rajta lévő darabokkal együtt elfordították. Mi a legkevesebb munkával járó helyes lépés?", options: ["mind a húsz pont újratanítása", "a TCP újbóli bemérése", "a robot talpának elfordítása", "a felhasználói keret újramérése"], answer: 3, explain: "A pontok számai az asztalhoz képest jók maradtak, csak a keret helye változott meg. A TCP-vel nincs gond, mert a szerszám ugyanaz." },
      { level: "intenziv", q: "A megfogott darab tömege nem változik, de a súlypontja kétszer olyan messze kerül a csuklótengelytől, vízszintesen mérve. Hogyan változik a megtartásához szükséges nyomaték?", options: ["nem változik, mert a tömeg ugyanannyi", "a felére csökken, mert nagyobb az erőkar", "a négyszeresére nő, mint a távolság négyzete", "a kétszeresére nő, ahogyan a távolság"], answer: 3, explain: "A súly nyomatéka tömeg · g · vízszintes távolság, tehát egyenesen arányos a távolsággal. Ezért kell a tömeg mellett a súlypontot is megadni." },
      { level: "halado", q: "Melyik adat tartozik a TCP-beállításhoz?", options: ["a szerszám tömege", "a szerszám iránya", "a súlypont helye", "az asztal helye"], answer: 1, explain: "A TCP-beállítás a munkapont helye és iránya a végperemhez képest. A tömeg és a súlypont a terhelési adatokhoz, az asztal helye a felhasználói kerethez tartozik." },

      { level: "intenziv", q: "A felhasználói keret origója a bázisban (300; 100), a keret 90°-kal el van forgatva (X-től Y felé). Hol van a bázisban a helyi (50; 20) pont?", options: ["(350; 120)", "(320; 50)", "(280; 150)", "(250; 80)"], answer: 2, explain: "90°-os forgatásnál x′ = −y = −20 és y′ = x = 50. Az origót hozzáadva: (300 − 20; 100 + 50) = (280; 150)." },
      { level: "intenziv", q: "Vízszintes asztal bemérésekor a 3. pontot véletlenül az X tengely másik oldalán veszik fel. Mi lesz a tárolt kerettel?", options: ["a Z tengelye az asztalba mutat", "az X tengelye ellenkező irányba fordul", "az origója átkerül a 3. pontba", "a tengelyei nem lesznek merőlegesek"], answer: 0, explain: "A +Y a mért oldalra kerül, tehát megfordul, és a jobbkéz-szabály miatt vele fordul a +Z is. Az origó és az X tengely az első két pontból adódik." },
      { level: "intenziv", q: "Mi derül ki abból, hogy a szerszámcsúcsot négy különböző dőléssel ugyanahhoz a rögzített mérőcsúcshoz visszük?", options: ["a szerszám tömege és súlypontja", "a szerszám munkairányának három szöge", "a felhasználói keret origója és síkja", "a TCP helye a végperemhez képest"], answer: 3, explain: "A közös pontból a csúcs helye számolható ki. Az irányt külön kell megadni, a terhelési adatokhoz más mérés kell." },
      { level: "intenziv", q: "Egy pontot hibás TCP-vel tanítottak be. A beállításokat és a szerszámot nem változtatták meg. Mi történik a pont visszajátszásakor?", options: ["a csúcs a TCP hibájával megy a pont mellé", "a csúcs pontosan a betanított helyre ér", "a csúcs minden körben odébb kerül", "a robot a pont előtt hibával megáll"], answer: 1, explain: "A végperem ugyanabba a helyzetbe tér vissza, és vele a csúcs is. A hiba akkor jön elő, ha a szerszám útközben átfordul, a pontot számmal adják meg, vagy a TCP-adat később megváltozik." },
      { level: "intenziv", q: "A TCP rosszul van beállítva. Lineáris mozgás közben a szerszám iránya is változik. Mi várható a valódi csúcsnál?", options: ["egyenesen halad, csak lassabban a megadottnál", "az előírt pályán halad, csak késve ér a célba", "az előírttól eltérő pályán és sebességgel halad", "a mozgás elején megáll, mert hibás az adat"], answer: 2, explain: "A vezérlő egy másik pontot visz egyenesen, az előírt sebességgel. A valódi csúcs közben ehhez képest el is fordul, ezért más pályán és más sebességgel halad." },
      { level: "intenziv", q: "A robot minden megfogás után, ütközés nélkül is ütközést jelez, üres megfogóval viszont hibátlanul fut. Mit ellenőrizzünk először?", options: ["átvált-e a program a darabbal növelt terhelésre", "jól van-e megadva a felhasználói keret iránya", "elég pontos-e a szerszám rajza a TCP-hez", "egybeesik-e a világkeret a robot bázisával"], answer: 0, explain: "Megfogáskor nő a teher. Ha a beállítás az üres megfogónál marad, a vezérlő a többletnyomatékot ütközésnek vélheti. A keretek és a TCP adatai a megfogástól nem változnak." }
    ],

    sources: ["docs/forras/NBXRT1HBNF.md: A1, A2, D, F, hibatábla H17–H19, H28", "docs/forras/NBXRT1HBNF.md: G3 (R18–R24), G4 (R25–R30), G5 (R31–R36, R72), R38, R39, R41 – jóváhagyott tankönyvi pótlás", "docs/forras/NBXRT1HBNF.md: G9 (U1, U2, U4, U6, U24), G10 (V1–V9, V13) – valós példák"]
  };
  window.STUDY_TOPICS["18"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
  window.STUDY_TOPICS["18"].cards.forEach(function (c) { c.q = nb(c.q); c.a = nb(c.a); });
})();

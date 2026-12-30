/* Topic 17 – Robotcsukló dinamikája, PD/PID, hajtások. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only (B, C, R12–R17, R67, R68, error table H1–H13, H24–H27).
   Notation: hiba = cél − tényleges; k = spring stiffness = P gain; b = damping = D-tag gain; the letter D in formulas
   is the damping ratio only; km = motor constant. Mass, gains and motor data are example values. */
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
  function row(kids) { return h("div", { class: "t17-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t17-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t17w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t17w *{box-sizing:border-box}" +
    ".t17w .t17-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t17w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t17w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t17w button:disabled{opacity:.45;cursor:default}" +
    ".t17w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t17w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t17w .t17-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t17w .t17-sl b{color:var(--accent)}" +
    ".t17w .t17-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t17w .t17-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t17w .t17-box p{margin:0 0 4px}" +
    ".t17w .t17-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t17w .t17-lab{font-weight:700;margin:10px 0 2px}" +
    ".t17w .t17-ok{color:var(--good);font-weight:700}" +
    ".t17w .t17-no{color:var(--bad);font-weight:700}" +
    ".t17w .t17-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t17w .t17-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t17w .t17-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t17w dl{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:4px 10px;margin:4px 0 8px}" +
    ".t17w .t17-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t17w .t17-four button{padding:6px 2px;font-size:14px}" +
    ".t17w .t17-warn{border:3px solid var(--bad)}" +
    ".t17w dt{color:var(--muted)}" +
    ".t17w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t17w" });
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
  function shy(x) { return x.replace(/~/g, "\u00ad"); } // "~" in table cells marks a soft hyphen
  function table(head, rows, tight) { // tight: four-column text table on a phone
    var c = tight ? ' style="padding:6px 5px;font-size:.82rem"' : "";
    return shy("<table><thead><tr>" + head.map(function (x) { return "<th" + c + ">" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td" + c + ">" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
  }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) (mm|ms|mJ|kg|kHz|Hz|N|V|A|W|J|Ω|s|m|%|rad|fok|fokot|1\/min|osztás|lépés|lépést|impulzus|perc)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function nbf(x) { return nb(x).replace(/\b([A-D]) \+ ([A-D])\b/g, "$1\u00a0+\u00a0$2").replace(/\bD (=|&lt;|&gt;|<|>) (\d)/g, "D\u00a0$1\u00a0$2").replace(/ ([·/−]) /g, "\u00a0$1\u00a0"); } // keep short formulas together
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
    p.el = h("div", { class: "t17-four2" }, [bB, bN, bP, bR]);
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

  // ---------------------------------------------------------------- physics core
  // Step to the target: x(0) = 0, at rest, target XD. Motion of a mass on a spring (P) and a damper (D), RK4.
  // State: x, v, energy taken out by the damper (integral of b·v²), so the energy sum is a real check, not an identity.
  var MASS = 2, GR = 9.81, XD = 0.1, H = 0.001, KEEP = 5;
  function simulate(k, b, tend) {
    var s = [0, 0, 0], o = { x: [], v: [], q: [], dt: H * KEEP }, n = Math.round(tend / H), i;
    function f(q) { return [q[1], (k * (XD - q[0]) - b * q[1]) / MASS, b * q[1] * q[1]]; }
    function ad(q, a, c) { return [q[0] + c * a[0], q[1] + c * a[1], q[2] + c * a[2]]; }
    for (i = 0; i <= n; i++) {
      if (i % KEEP === 0) { o.x.push(s[0]); o.v.push(s[1]); o.q.push(s[2]); }
      var a = f(s), c = f(ad(s, a, H / 2)), d = f(ad(s, c, H / 2)), e = f(ad(s, d, H));
      s = [0, 1, 2].map(function (j) { return s[j] + H / 6 * (a[j] + 2 * c[j] + 2 * d[j] + e[j]); });
    }
    return o;
  }
  // The same mass with dry friction mu and an integral gain that is switched on at t = ton. Event based: the mass either slides (friction has a
  // fixed sign inside the step) or sticks (v = 0) until the drive exceeds mu·m·g, so there is no chatter around v = 0.
  function simFriction(k, b, mu, gain, ton, tend) {
    var x = 0, v = 0, z = 0, dir = 0, o = { x: [], v: [], fi: [], fp: [], stuck: [], dt: H * KEEP }, n = Math.round(tend / H), lim = mu * MASS * GR, i;
    function step(q, g, dt) {
      function f(p) { return [p[1], (k * (XD - p[0]) + it * p[2] - b * p[1] - g * lim) / MASS, XD - p[0]]; }
      function ad(p, a, c) { return [p[0] + c * a[0], p[1] + c * a[1], p[2] + c * a[2]]; }
      var a = f(q), c = f(ad(q, a, dt / 2)), d = f(ad(q, c, dt / 2)), e = f(ad(q, d, dt));
      return [0, 1, 2].map(function (j) { return q[j] + dt / 6 * (a[j] + 2 * c[j] + 2 * d[j] + e[j]); });
    }
    for (i = 0; i <= n; i++) {
      var it = i * H >= ton - 1e-9 ? gain : 0;
      if (!it) z = 0;
      var F = k * (XD - x) + it * z;
      if (dir && Math.abs(v) < 1e-5 && Math.abs(F) <= lim * 1.001) { dir = 0; v = 0; }  // crept to a stop at the edge of the band
      if (!dir && (Math.abs(F) > lim * 1.001 || (lim === 0 && F !== 0))) dir = F > 0 ? 1 : -1;
      if (i % KEEP === 0) { o.x.push(x); o.v.push(v); o.fp.push(k * (XD - x)); o.fi.push(it * z); o.stuck.push(!dir); }
      if (!dir) { z += (XD - x) * H; continue; }
      var q = step([x, v, z], dir, H);
      if (q[1] * dir < 0 && lim > 0) { // the speed crosses zero inside the step: stop exactly there
        var fr = Math.abs(v) / (Math.abs(v) + Math.abs(q[1])), r = step([x, v, z], dir, H * fr);
        x = r[0]; v = 0; z = r[2]; dir = 0;
      } else { x = q[0]; v = q[1]; z = q[2]; if (lim === 0) dir = v < 0 ? -1 : 1; }
    }
    return o;
  }

  // ---------------------------------------------------------------- drawing parts shared by static and live figures (strings)
  function sub(a, b) { return a + '<tspan dy="3" style="font-size:12px">' + b + '</tspan><tspan dy="-3">&#8203;</tspan>'; }
  function f1(v) { return v.toFixed(1); }
  function clip(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function spring(x1, x2, y) { // zigzag between two points, 7 teeth
    var p = [x1 + "," + y, (x1 + 8) + "," + y], n = 14, w = (x2 - x1 - 16) / n, i;
    for (i = 0; i < n; i++) p.push(f1(x1 + 8 + (i + 0.5) * w) + "," + (y + (i % 2 ? 8 : -8)));
    p.push(f1(x2 - 8) + "," + y, f1(x2) + "," + y);
    return FL(p.join(" "), C1, 2.5);
  }
  function damper(x1, x2, y, cyl, rod) { // cylinder fixed at x1, piston rod fixed at x2
    var c = x1 + 6, p = x2 - rod;
    return FL(x1 + "," + y + " " + c + "," + y, C2, 2.5) + FL((c + cyl) + "," + (y - 10) + " " + c + "," + (y - 10) + " " + c + "," + (y + 10) + " " + (c + cyl) + "," + (y + 10), C2, 2.5) +
      FL(f1(p) + "," + (y - 8) + " " + f1(p) + "," + (y + 8), C2, 4) + FL(f1(p) + "," + y + " " + f1(x2) + "," + y, C2, 2.5);
  }
  function wall(x, y1, y2) {
    var s = FL(x + "," + y1 + " " + x + "," + y2, TX, 3), y;
    for (y = y1 + 8; y <= y2; y += 12) s += FL(x + "," + y + " " + (x - 9) + "," + (y + 8), BR, 1.5);
    return s;
  }
  // Mass on spring and damper; x in metres (0 … 0.2), target at 0.1. The spring is relaxed when the mass is on the target.
  function mx(x) { return 136 + 470 * clip(x, -0.004, 0.204); }
  function massScene(y, x, cap) {
    var X = mx(x);
    return wall(16, y - 4, y + 72) + FL("16," + (y + 72) + " 330," + (y + 72), BR, 2) + spring(16, X, y + 18) + damper(16, X, y + 50, 108, 108) +
      '<rect x="' + f1(X) + '" y="' + y + '" width="44" height="68" rx="5" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/>' + FT(f1(X + 11), y + 18, "m", BOLD) +
      FL("205," + (y - 8) + " 205," + (y + 80), GO, 2, DASH) + FT(205, y + 94, cap || "cél", fc(GO)) + FL(f1(X + 22) + "," + (y + 58) + " " + f1(X + 22) + "," + (y + 72), TX, 3);
  }

  function BX(x, y, w, hh, lines, col, fill) { // box with 1-3 centred lines, the first one bold
    var n = lines.length, y0 = y + hh / 2 + 5 - (n - 1) * 8;
    return FR(x, y, w, hh, col, fill) + lines.map(function (l, i) { return FT(x + w / 2, y0 + i * 16, l, i ? "" : BOLD); }).join("");
  }
  function arc(cx, cy, r, a1, a2, col, w, head) { // degrees, counter-clockwise positive, y up
    var d = Math.PI / 180, p = [], i, n = 24;
    for (i = 0; i <= n; i++) { var a = (a1 + (a2 - a1) * i / n) * d; p.push(f1(cx + r * Math.cos(a)) + "," + f1(cy - r * Math.sin(a))); }
    var s = FL(p.join(" "), col, w || 2);
    if (head) { var e = p[n].split(","), q = p[n - 3].split(","), t = Math.atan2(e[1] - q[1], e[0] - q[0]); s += FL([-0.5, 0.5].map(function (u) { return f1(+e[0] - 8 * Math.cos(t + u)) + "," + f1(+e[1] - 8 * Math.sin(t + u)); }).join(" " + p[n] + " "), col, w || 2); }
    return s;
  }

  // ---- alap
  var FIG_GOAL = fig(186, "Csukló oldalról: a kar 30 fokon áll, a cél 70 fok, a kettő közti szög a hiba",
    FL("20,160 320,160", BR, 2) + FL("110,140 300,140", BR, 1.5, DASH) + FL("110,140 90,160 130,160 110,140", TX, 2) +
    FL("110,140 157,11", GO, 3, "stroke-dasharray:7 5") + FL("110,140 257,55", TX, 9, "stroke-linecap:round;") + FC(110, 140, 10, TX, "var(--soft)") +
    arc(110, 140, 82, 30, 70, BA, 3, true) + FT(186, 58, "hiba: 40°", fc(BA), "start") + FT(170, 20, "cél: 70°", fc(GO), "start") + FT(268, 60, "itt áll:", BOLD, "start") + FT(268, 76, "30°", BOLD, "start") +
    arc(110, 140, 112, 0, 30, BR, 1.5) + FT(110, 178, "csukló"),
    "A hiba a cél és a tényleges helyzet különbsége: 70° − 30° = 40°.");

  var FIG_DOOR = fig(196, "Lengőajtó felülnézetben: a zsanérnál rugó húzza csukott állás felé, csillapító fékezi",
    FL("10,150 62,150", BR, 10) + FL("236,150 330,150", BR, 10) + FL("66,150 234,150", GO, 3, "stroke-dasharray:7 5") + FL("64,150 172,22", TX, 8) + FC(64, 150, 7, TX, "var(--soft)") +
    arc(64, 150, 150, 46, 14, TX, 2, true) + FT(222, 70, "csukódik", "", "start") + FT(150, 172, "cél: csukott ajtó", fc(GO)) + FT(182, 24, "ajtólap", BOLD, "start") + FT(64, 172, "zsanér") +
    FT(8, 24, "ajtócsukó:", BOLD, "start") + FT(8, 41, "rugó: becsuk", fc(C1), "start") + FT(8, 58, "csillapító: fékez", fc(C2), "start") + FT(100, 190, "fal", MUT, "end"),
    "Lengőajtó felülnézetben. Az ajtócsukóban rugó és csillapító dolgozik együtt.");

  var FIG_MODEL = fig(196, "Fal és m tömeg között párhuzamosan rugó és csillapító; a tömeg az x tengely mentén mozog, a cél az x_d hely",
    wall(16, 30, 112) + FL("16,112 330,112", BR, 2) + spring(16, 136, 52) + damper(16, 136, 90, 84, 72) + FR(136, 36, 48, 72, TX, "var(--soft)", 5) + FT(160, 77, "m", "font-weight:700;font-size:15px;") +
    FT(76, 32, "rugó (k)", fc(C1)) + FT(70, 73, "csillapító (b)", fc(C2)) + FA(16, 134, 330, 134) + FT(330, 126, "x", BOLD, "end") +
    FL("160,108 160,140", TX, 2) + FT(160, 156, "x (itt áll)", BOLD) + FL("262,24 262,140", GO, 2, DASH) + FT(262, 156, sub("x", "d") + " (cél)", fc(GO)) + FT(262, 18, "ide kell jutnia", fc(GO)) +
    FA(160, 170, 262, 170, BA) + FT(211, 190, "hiba: " + sub("x", "e") + " = " + sub("x", "d") + " − x", fc(BA)),
    "A rugó és a csillapító párhuzamosan köti a tömeget a falhoz. A rugó akkor feszültségmentes, amikor a tömeg a célnál áll.");

  function swapRow(y, x, t1, p, k) {
    var X = mx(x);
    return wall(16, y, y + 40) + FL("16," + (y + 40) + " 236," + (y + 40), BR, 2) + spring(16, X - 40, y + 20) + FR(X - 40, y + 4, 36, 36, TX, "var(--soft)", 4) + FL("161," + (y - 4) + " 161," + (y + 46), GO, 1.5, DASH) +
      FT(18, y - 8, t1, BOLD, "start") + [["helyzeti", p, C1], ["mozgási", k, C2]].map(function (q, i) { return FT(248, y + 10 + i * 30, q[0], fc(q[2]), "start") + '<rect x="248" y="' + (y + 14 + i * 30) + '" width="84" height="7" style="fill:none;stroke:var(--border)"/><rect x="248" y="' + (y + 14 + i * 30) + '" width="' + 84 * q[1] + '" height="7" style="fill:' + q[2] + '"/>'; }).join("");
  }
  var FIG_SWAP = fig(220, "Három pillanat: induláskor csak helyzeti energia, a célnál csak mozgási energia, a túlsó fordulópontnál megint csak helyzeti energia",
    swapRow(24, 0, "1. induláskor áll", 1, 0) + swapRow(94, 0.1, "2. átfut a célon, itt a leggyorsabb", 0, 1) + swapRow(164, 0.2, "3. a túloldalon egy pillanatra megáll", 1, 0),
    "Csillapítás nélkül a két energia veszteség nélkül alakul egymásba. A szaggatott vonal a cél.");

  function curve(o, X, Y, tmax) { var p = [], i, n = Math.round(tmax / o.dt), st = Math.max(1, Math.round(n / 150)); for (i = 0; i <= n; i += st) p.push(f1(X(i * o.dt)) + "," + f1(Y(o.x[i]))); return p.join(" "); }
  function panel(x0, y0, title, o, tmax, col, extra) { // small position-time graph
    var X = function (t) { return x0 + 12 + t / tmax * 138; }, Y = function (x) { return y0 + 84 - x * 370; };
    return FT(x0 + 81, y0, title, BOLD) + FL((x0 + 12) + "," + (y0 + 8) + " " + (x0 + 12) + "," + (y0 + 84) + " " + (x0 + 154) + "," + (y0 + 84), BR, 1.5) +
      FL((x0 + 12) + "," + Y(XD) + " " + (x0 + 152) + "," + Y(XD), GO, 1.5, DASH) + FL(curve(o, X, Y, tmax), col || C4, 2.5) + FT(x0 + 154, y0 + 98, "idő", MUT, "end") + FT(x0 + 6, y0 + 20, "x", "", "end") + (extra ? extra(X, Y) : "");
  }
  function respFig(titles, cap) {
    return fig(230, "Négy válaszgörbe: csillapítás nélkül állandó lengés, kis csillapításnál csillapodó lengés, kritikusnál túllövés nélküli beállás, túl nagynál lassú beállás",
      [0, 8, 40, 160].map(function (b, i) { return panel(i % 2 * 172 + 4, 14 + (i >> 1) * 112, titles[i], simulate(200, b, 2), 2); }).join(""), cap);
  }
  var FIG_RESP = respFig(["csak rugó", "kevés csillapítás", "éppen jó", "túl sok"], "A helyzet (x) az idő függvényében. A szaggatott vonal a cél.");
  var FIG_RESPD = respFig(["D = 0", "0 &lt; D &lt; 1", "D = 1", "D &gt; 1"], "Ugyanaz a rugó és tömeg, négyféle csillapítás. A szaggatott vonal a cél.");

  var FIG_FRIC = fig(128, "Két görbe súrlódással: I tag nélkül a tömeg a cél előtt megáll, I taggal eléri a célt",
    panel(4, 14, "PD: megáll előtte", simFriction(200, 40, 0.3, 0, 1, 5), 5, C4, function (X, Y) { return FL(X(4.6) + "," + Y(XD) + " " + X(4.6) + "," + Y(0.0706), BA, 4) + FT(X(4.4), Y(0.03), "maradó hiba", fc(BA), "end"); }) +
    panel(176, 14, "PID: odaér", simFriction(200, 40, 0.3, 200, 1.2, 5), 5, C4),
    "Balra PD, jobbra PID, mindkettő súrlódással. Az I tag a megállás után tolja tovább a tömeget a célig.");

  var FIG_CHAIN = fig(238, "Az aktív csukló részei: a vezérlő jelet ad a teljesítményelektronikának, az áramot ad a motornak, a motor hajtóművön át forgatja a kart, az útmérő visszajelzi a helyzetet",
    FT(54, 14, "cél", fc(GO)) + FA(54, 19, 54, 36, GO) + BX(4, 38, 100, 54, ["vezérlő", "kiszámolja", "a jelet"], C1) + FA(104, 65, 120, 65) + BX(122, 38, 106, 54, ["elektronika", "H-híd: áramot", "kapcsol"], C2) + FA(228, 65, 244, 65) + BX(246, 38, 90, 54, ["motor", "gyorsan", "forog"], C3) +
    FA(291, 92, 291, 124) + BX(246, 126, 90, 54, ["hajtómű", "lassít", "(áttétel)"], TX) + FA(246, 153, 230, 153) + BX(122, 126, 106, 54, ["kar", "a csuklóval", "elfordul"], TX) + FA(122, 153, 106, 153, C4) + BX(4, 126, 100, 54, ["útmérő", "megméri", "a helyzetet"], C4) + FA(54, 126, 54, 94, C4) +
    FT(62, 114, "tényleges helyzet", fc(C4), "start") + FT(170, 206, "Kör: mérés, összevetés, hajtás,") + FT(170, 222, "majd újra mérés."),
    "Rugó és csillapító nincs a robotban. A szerepüket ez a kör játssza el.");

  // ---- H-bridge schematic: st = {A,B,C,D} closed?, path = [points], rot = rotor angle (deg) or null
  function sw(x, y1, y2, on, name, side, hot) {
    var c = hot ? BA : on ? AC : TX;
    return FL(on ? x + "," + y1 + " " + x + "," + y2 : (x + side * 20) + "," + (y1 + 6) + " " + x + "," + y2, c, on ? 5 : 3) + FC(x, y1, 4, c, on ? c : "var(--surface)") + FC(x, y2, 4, c, c) +
      FT(x + side * 34, (y1 + y2) / 2 + 6, name, "font-weight:700;font-size:17px;fill:" + c);
  }
  var PATH = { f: "170,24 80,24 80,111 260,111 260,198 170,198", r: "170,24 260,24 260,111 80,111 80,198 170,198", sl: "170,24 80,24 80,198 170,198", sr: "170,24 260,24 260,198 170,198",
    tf: "80,111 80,24 260,24 260,111 80,111", tr: "260,111 260,24 80,24 80,111 260,111", bf: "80,111 80,198 260,198 260,111 80,111", br: "260,111 260,198 80,198 80,111 260,111" };
  function heads(pts, col) { // arrow heads in the middle of the long pieces
    var p = pts.split(" ").map(function (q) { return q.split(",").map(Number); }), s = "";
    for (var i = 1; i < p.length; i++) {
      var dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], L = Math.hypot(dx, dy), f = dy === 0 && L > 120 ? 0.18 : dy !== 0 ? (L > 120 ? 0.5 : 0.12) : 0.5;
      if (dy !== 0 && L < 120) f = (dy > 0) === (p[i - 1][1] !== 111) ? 0.93 : 0.12;
      var mxx = p[i - 1][0] + dx * f, my = p[i - 1][1] + dy * f, a = Math.atan2(dy, dx);
      s += '<polygon points="' + [0, 2.5, -2.5].map(function (u, k) { var r = k ? 9 : 7; return f1(mxx + r * Math.cos(a + u)) + "," + f1(my + r * Math.sin(a + u)); }).join(" ") + '" style="fill:' + col + '"/>';
    }
    return s;
  }
  function bridge(st, paths, col, rot, flow) {
    var s = FL("80,45 80,24 260,24 260,45", TX, 2) + FL("80,177 80,198 260,198 260,177", TX, 2) + FL("80,87 80,135", TX, 2) + FL("260,87 260,135", TX, 2) + FL("80,111 260,111", TX, 2) +
      FL("170,24 170,16", TX, 2) + FL("170,198 170,206", TX, 2);
    paths.forEach(function (q) { s += FL(PATH[q], col, 5, "opacity:.55;" + (flow === null || flow === undefined ? "" : "stroke-dasharray:12 7;stroke-dashoffset:" + f1(-flow) + ";")) + heads(PATH[q], col); });
    s += sw(80, 45, 87, st.A, "A", -1) + sw(260, 45, 87, st.B, "B", 1) + sw(80, 135, 177, st.C, "C", -1) + sw(260, 135, 177, st.D, "D", 1);
    s += FC(170, 111, 27, C3) + (rot === null || rot === undefined ? FT(170, 116, "M", "font-weight:700;font-size:16px;") : "") + FT(170, 13, "+ tápfeszültség", BOLD) + FT(170, 220, "0 V", BOLD);
    if (rot !== null && rot !== undefined) { var a = rot * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); s += FL(f1(170 - 20 * n) + "," + f1(111 + 20 * c) + " " + f1(170 + 20 * n) + "," + f1(111 - 20 * c), C3, 4) + FC(f1(170 + 20 * n), f1(111 - 20 * c), 4, C3, C3); }
    return s;
  }
  var FIG_BRIDGE = fig(226, "H-híd: négy kapcsoló, A bal felső, B jobb felső, C bal alsó, D jobb alsó; a motor a két oldal közepe között; A és D zárva, az áram balról jobbra folyik a motoron", bridge({ A: 1, D: 1 }, ["f"], C2, null),
    "A és D zárva: az áram balról jobbra folyik át a motoron. B-vel és C-vel jobbról balra folyna.");

  function pwmRow(y, d, lab, dims) {
    var p = [], i, x = 40;
    for (i = 0; i < 3; i++) p.push((x + i * 84) + "," + y, (x + i * 84) + "," + (y - 36), f1(x + i * 84 + 84 * d) + "," + (y - 36), f1(x + i * 84 + 84 * d) + "," + y);
    p.push("292," + y);
    return FL("40," + (y - 42) + " 40," + y + " 296," + y, BR, 1.5) + FL(p.join(" "), C1, 2.5) + FL("40," + (y - 36 * d) + " 292," + (y - 36 * d), C2, 2.5, DASH) + FT(336, y - 14, lab, BOLD, "end") +
      (dims ? FA(60, y + 14, 41, y + 14) + FA(80, y + 14, 40 + 84 * d - 1, y + 14) + FT(70, y + 18, "d", BOLD) + FA(158, y + 14, 125, y + 14) + FA(174, y + 14, 207, y + 14) + FT(166, y + 18, "T", BOLD) + FL("124," + y + " 124," + (y + 20), BR, 1) + FL("208," + y + " 208," + (y + 20), BR, 1) + FL(40 + 84 * d + "," + y + " " + (40 + 84 * d) + "," + (y + 20), BR, 1) : "");
  }
  var FIG_PWM = fig(224, "Három négyszögjel azonos T periódusidővel: 75, 50 és 25 százalékos kitöltés; a szaggatott vonal az átlagfeszültség",
    pwmRow(46, 0.75, "75 %", true) + pwmRow(124, 0.5, "50 %") + pwmRow(184, 0.25, "25 %") + FT(34, 14, "U", BOLD, "end") + FT(34, 50, "0", "", "end") + FT(170, 212, "folytonos: feszültség, szaggatott: átlag", MUT),
    "d a bekapcsolt idő, T a teljes periódus. A periódus állandó, csak a bekapcsolt rész hossza változik.");

  // ---- haladó
  var FIG_FORCES = fig(132, "Szabadtest-ábra: a tömeg jobbra, a cél felé mozog; a rugóerő jobbra, a csillapító ereje balra hat rá",
    FR(140, 40, 60, 56, TX, "var(--soft)", 5) + FT(170, 73, "m", "font-weight:700;font-size:15px;") + FA(200, 68, 296, 68, C1) + FT(206, 58, "rugóerő", fc(C1), "start") + FT(206, 86, "k · " + sub("x", "e"), fc(C1), "start") +
    FA(140, 68, 84, 68, C2) + FT(134, 58, "csillapító ereje", fc(C2), "end") + FT(134, 86, "b · ẋ nagyságú", fc(C2), "end") + FA(146, 24, 194, 24) + FT(170, 16, "ẋ: a sebesség", BOLD) +
    FL("316,30 316,104", GO, 2, DASH) + FT(316, 120, "cél", fc(GO)) + FL("30,96 330,96", BR, 1.5),
    "A tömeg a cél felé tart. A rugóerő a cél felé húz, a csillapító ereje a sebességgel ellentétes.");

  var FIG_ROT = (function () {
    var p = [], i;
    for (i = 0; i <= 60; i++) { var a = (745 - 565 * i / 60) * Math.PI / 180, r = 12 + 18 * i / 60; p.push(f1(100 + r * Math.cos(a)) + "," + f1(140 - r * Math.sin(a))); }
    return fig(202, "Forgó csukló: a kart spirálrugó és csillapító köti az állványhoz, a spirálrugó egyik vége az állványon, a másik a karon van; a szög φ, a cél φ_d",
      wall(34, 100, 176) + FL("34,140 100,140", TX, 5) + FL("20,176 330,176", BR, 2) + FL("100,140 290,140", BR, 1.5, DASH) + FL("100,140 178,18", GO, 3, "stroke-dasharray:7 5") + FT(188, 22, "cél: " + sub("φ", "d"), fc(GO), "start") +
      FL("100,140 284,54", TX, 8, "stroke-linecap:round;") + FT(296, 50, "kar (J)", BOLD) + FL(p.join(" "), C1, 2.5) + FC(100, 140, 6, TX, "var(--soft)") + FC(70, 140, 3.5, C1, C1) + FC(110.9, 134.9, 3.5, C1, C1) +
      FL("215,176 215,164", C2, 2.5) + FL("204,122 204,164 226,164 226,122", C2, 2.5) + FL("206,136 224,136", C2, 4) + FL("215,136 215,86", C2, 2.5) +
      arc(100, 140, 76, 0, 25, TX, 2, true) + FT(186, 130, "φ", "font-weight:700;font-size:15px;") + FT(100, 194, "torziós rugó (" + sub("k", "t") + ")", fc(C1)) + FT(234, 158, "csillapító (" + sub("b", "t") + ")", fc(C2), "start"),
      "A forgó változat. A torziós rugó egyik vége az állványon, a másik a karon van, és a cél szöge felé forgatja a kart. A csillapító a forgást fékezi.");
  })();

  function coil(cx, cy, a, on) { // stator pole with winding, at angle a around the motor centre
    var hot = on ? C2 : BR;
    return '<g transform="rotate(' + (90 - a) + " " + cx + " " + cy + ')"><rect x="' + (cx - 9) + '" y="' + (cy - 47) + '" width="18" height="15" rx="2" style="fill:var(--surface);stroke:' + hot + ';stroke-width:2"/>' +
      [-43, -39, -35].map(function (d) { return FL((cx - 9) + "," + (cy + d) + " " + (cx + 9) + "," + (cy + d), hot, 2); }).join("") + "</g>";
  }
  function star(cx, cy, n, r1, r2, off) { var p = [], i; for (i = 0; i < n * 4; i++) { var a = (off + i * 90 / n - 45 / n) * Math.PI / 180, r = i % 4 < 2 ? r1 : r2; p.push(f1(cx + r * Math.cos(a)) + "," + f1(cy - r * Math.sin(a))); } return '<polygon points="' + p.join(" ") + '" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/>'; }
  var FIG_MOTORS = (function () {
    var x1 = 86, x2 = 254, y1 = 76, y2 = 238, s = "";
    function cap(x, y, a, b, c) { return FT(x, y - 60, a, BOLD) + FT(x, y + 65, b) + FT(x, y + 81, c); }
    function mag(x, y, d) { return '<path d="M' + (x + d * 20) + " " + (y - 42) + " A46 46 0 0 " + (d > 0 ? 1 : 0) + " " + (x + d * 20) + " " + (y + 42) + '" style="fill:none;stroke:' + (d > 0 ? C1 : BA) + ';stroke-width:10"/>'; }
    s += mag(x1, y1, -1) + mag(x1, y1, 1) + FC(x1, y1, 30, TX, "var(--soft)") + [0, 60, 120].map(function (a) { var c = Math.cos(a * Math.PI / 180) * 25, n = Math.sin(a * Math.PI / 180) * 25; return FL(f1(x1 - c) + "," + f1(y1 - n) + " " + f1(x1 + c) + "," + f1(y1 + n), C2, 3); }).join("") +
      FC(x1, y1, 10, TX) + FL(x1 + "," + (y1 - 10) + " " + x1 + "," + (y1 + 10), TX, 2) + FR(x1 - 17, y1 - 4, 6, 8, TX, TX, 1) + FR(x1 + 11, y1 - 4, 6, 8, TX, TX, 1) + cap(x1, y1, "kefés DC", "áll: mágnes", "forog: tekercs");
    s += FC(x2, y1, 49, BR, "none") + [90, 0, 180, 270].map(function (a) { return coil(x2, y1, a, a === 90 || a === 270); }).join("") + star(x2, y1, 6, 28, 21, 30) + FC(x2, y1, 4, TX, TX) + cap(x2, y1, "léptető", "áll: tekercsek", "forog: fogazott rész");
    s += FC(x1, y2, 49, BR, "none") + [90, 210, 330].map(function (a) { return coil(x1, y2, a, true); }).join("") + '<path d="M' + (x1 - 26) + " " + y2 + " A26 26 0 0 1 " + (x1 + 26) + " " + y2 + ' Z" style="fill:' + C1 + '"/><path d="M' + (x1 - 26) + " " + y2 + " A26 26 0 0 0 " + (x1 + 26) + " " + y2 + ' Z" style="fill:' + BA + '"/>' + FC(x1, y2, 5, TX, "var(--surface)") + cap(x1, y2, "BLDC / PMSM", "áll: 3 fázisú tekercs", "forog: mágnes");
    s += FC(x2, y2, 49, BR, "none") + [90, 210, 330].map(function (a) { return coil(x2, y2, a, true); }).join("") + FC(x2, y2, 28, TX, "var(--soft)") + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var a = i * Math.PI / 4; return FC(f1(x2 + 21 * Math.cos(a)), f1(y2 + 21 * Math.sin(a)), 3, TX, TX); }).join("") + FC(x2, y2, 5, TX, "var(--surface)") + cap(x2, y2, "aszinkron", "áll: 3 fázisú tekercs", "forog: kalicka");
    return fig(326, "Négy motor vázlata: kefés egyenáramú, léptető, BLDC vagy PMSM, aszinkron; mindegyiknél jelölve, mi áll és mi forog", s, "Vázlatok szemből. A piros és a kék rész a mágnes két pólusa.");
  })();

  var FIG_PLACE = fig(150, "Motor, hajtómű és csukló egy tengelyen: közvetett mérés a motortengelyen, közvetlen mérés a csuklónál",
    BX(8, 40, 74, 44, ["motor"], C3) + FL("82,62 136,62", TX, 4) + BX(136, 40, 78, 44, ["hajtómű"], TX) + FL("214,62 274,62", TX, 4) + FC(288, 62, 16, TX, "var(--soft)") + FL("288,62 328,26", TX, 7, "stroke-linecap:round;") + FT(300, 96, "csukló", BOLD) +
    FR(102, 48, 12, 28, C4, C4, 2) + FL("108,76 108,112", C4, 2) + FT(84, 128, "útmérő a motornál:", fc(C4)) + FT(84, 144, "közvetett mérés", fc(C4)) + FR(238, 48, 12, 28, C1, C1, 2) + FT(330, 128, "útmérő a csuklónál:", fc(C1), "end") + FT(330, 144, "közvetlen mérés", fc(C1), "end") + FL("244,76 244,114", C1, 2),
    "Közvetett mérésnél a csukló szögét az áttételből számoljuk, ezért a hajtómű hibája benne marad.");

  function quadFig(dir) { // dir = +1: A leads; 9 quarter steps
    var S = dir > 0 ? [0, 2, 3, 1] : [0, 1, 3, 2], a = [], b = [], s = "", i, W = 30, x0 = 44;
    for (i = 0; i < 9; i++) { var q = S[i % 4], x = x0 + i * W; a.push(x + "," + (q & 2 ? 36 : 62), (x + W) + "," + (q & 2 ? 36 : 62)); b.push(x + "," + (q & 1 ? 78 : 104), (x + W) + "," + (q & 1 ? 78 : 104)); s += FT(x + W / 2, 126, (q >> 1) + "" + (q & 1)) + (i ? FL(x + ",30 " + x + ",110", "var(--border)", 1) : ""); }
    return s + FL(a.join(" "), C1, 2.5) + FL(b.join(" "), C2, 2.5) + FT(34, 54, "A", fc(C1), "end") + FT(34, 96, "B", fc(C2), "end") + FT(34, 126, "AB", MUT, "end");
  }
  var FIG_QUAD = fig(288, "Kétcsatornás enkóder jelei negyed periódus eltolással: egyik irányban 00, 10, 11, 01, a másikban 00, 01, 11, 10",
    FT(8, 18, "egyik irány (+1): előbb az A vált", BOLD, "start") + quadFig(1) + '<g transform="translate(0,146)">' + FT(8, 18, "másik irány (−1): előbb a B vált", BOLD, "start") + quadFig(-1) + "</g>",
    "Az alsó számpár a két csatorna állapota. Lépésenként egyetlen jel vált.");

  // ---- intenzív
  var FIG_SGN = fig(138, "A súrlódási erő a sebesség függvényében: pozitív sebességnél mínusz μ·m·g, negatívnál plusz μ·m·g, nullánál ugrás",
    FA(30, 70, 316, 70) + FA(170, 126, 170, 8) + FT(334, 88, "ẋ", BOLD, "end") + FT(162, 18, sub("F", "s"), BOLD, "end") + FL("40,36 170,36", BA, 4) + FL("170,104 300,104", BA, 4) + FL("170,36 170,104", BA, 2, DASH) + FT(180, 40, "+μ·m·g", fc(BA), "start") + FT(160, 109, "−μ·m·g", fc(BA), "end"),
    "Álló tömegnél a tapadás a két szint között bármekkora lehet: épp annyi, amennyi az egyensúlyhoz kell.");

  var FIG_CASC = fig(186, "Kaszkád szabályozás: kívül a pozíció, benne a sebesség, legbelül az áram hurka, utána a motor",
    FT(2, 40, "cél", fc(GO), "start") + FA(6, 52, 24, 52, GO) + BX(26, 28, 68, 48, ["pozíció", "hurok"], C4) + FA(94, 52, 106, 52) + BX(108, 28, 72, 48, ["sebesség", "hurok"], C1) + FA(180, 52, 192, 52) + BX(194, 28, 58, 48, ["áram", "hurok"], C2) + FA(252, 52, 264, 52) + BX(266, 28, 66, 48, ["motor", "és csukló"], TX) +
    FL("280,76 280,102 223,102", C2) + FA(223, 102, 223, 78, C2) + FT(252, 98, "áram", "fill:" + C2) + FL("300,76 300,130 144,130", C1) + FA(144, 130, 144, 78, C1) + FT(222, 126, "mért sebesség", "fill:" + C1) + FL("320,76 320,158 60,158", C4) + FA(60, 158, 60, 78, C4) + FT(190, 154, "mért pozíció", "fill:" + C4) + FT(170, 14, "mindegyik hurok a következőnek ad célt", MUT),
    "Három egymásba ágyazott kör. Legbelül az áram, vagyis a nyomaték hurka fut.");

  var FIG_DEAD = (function () {
    var y = [44, 100];
    return fig(144, "Az A és a C kapcsoló jele: A kinyit, a holtidő alatt mindkettő nyitva, csak utána zár a C",
      FT(8, 22, "A", BOLD, "start") + FL("40," + (y[0] - 28) + " 150," + (y[0] - 28) + " 150," + y[0] + " 320," + y[0], C1, 3) + FT(8, 90, "C", BOLD, "start") + FL("40," + y[1] + " 190," + y[1] + " 190," + (y[1] - 28) + " 320," + (y[1] - 28), C2, 3) +
      '<rect x="150" y="12" width="40" height="92" style="fill:var(--warn);opacity:.2"/>' + FT(170, 122, "holtidő: mindkettő nyitva", fc("var(--warn)")) + FT(94, 34, "zárva") + FT(250, 90, "zárva") + FT(250, 38, "nyitva") + FT(94, 94, "nyitva") + FT(334, 140, "idő", MUT, "end"),
      "Azonos oldali kapcsolók váltása. A magas szint a zárt, vezető kapcsolót jelenti.");
  })();

  // ---------------------------------------------------------------- figure: mass on spring and damper (mode 0: presets, 1: sliders, 2: with D and roots)
  var TSIM = 3;
  function critB(k) { return 2 * Math.sqrt(k * MASS); }
  function dampCase(k, b) {
    var al = Math.sqrt(k / MASS), D = b / (2 * MASS * al);
    return { al: al, D: D, c: b === 0 ? 0 : Math.abs(D - 1) < 0.005 ? 2 : D < 1 ? 1 : 3 };
  }
  function timeUi(ctx, end, step, ms, draw) { // player + time slider, position in seconds
    var P = player(ctx, { end: function () { return end; }, ms: function () { return ms; }, draw: function () { draw(); }, cont: true, next: function (x) { return Math.round((x + step) * 1000) / 1000; }, prev: function (x) { return Math.round((x - step) * 1000) / 1000; } });
    var S = slider(ctx, "Időpont", 0, end, step / 5, P.pos, function (x) { return num(x, 2) + " s"; }, function (x) { P.stop(); P.pos = x; draw(); });
    return { p: P, s: S, sync: function () { S.set(P.pos); P.ui(); }, idx: function (o) { return Math.min(o.x.length - 1, Math.round(P.pos / o.dt)); } };
  }
  function axes(y0, y1, ylab, tmax, yt, Y, ticks) { // graph frame for x = 40 … 330
    var s = FL("40," + y0 + " 40," + y1 + " 332," + y1, BR, 2) + FT(4, y0 - 8, ylab, BOLD, "start"), i;
    yt.forEach(function (v) { s += FT(34, Y(v) + 4, num(v, v % 1 ? 1 : 0), MUT, "end"); });
    for (i = 0; i <= ticks; i++) s += FT(i === ticks ? 336 : 40 + 290 * i / ticks, y1 + 16, num(tmax * i / ticks, tmax * i / ticks % 1 ? 1 : 0) + (i === ticks ? " s" : ""), MUT, i === ticks ? "end" : "middle");
    return s;
  }
  function tx(t, tmax) { return 40 + 290 * t / tmax; }

  function simWidget(mode) {
    return function (el, ctx) {
      var r = root(el), K = 200, B = 40, S, M, full;
      var PR = [["Csak rugó", 0], ["Kevés csillapítás", 0.2], [mode === 2 ? "Kritikus csillapítás" : "Éppen jó", 1], ["Túl sok", 2]];
      r.appendChild(h("p", { class: "t17-lab", text: mode ? "Állítsd a rugót és a csillapítást!" : "Mennyi csillapítás kell? Próbáld ki mind a négyet!" }));
      var pb = PR.map(function (q) { return btn(q[0], function () { touch(ctx); B = q[1] * critB(K); sync(); calc(); T.p.run(); }); });
      r.appendChild(h("div", { class: "t17-cols" }, pb));
      var svg = sv("svg", { viewBox: "0 0 340 330", role: "img", "aria-label": "Rugóval és csillapítóval a falhoz kötött tömeg mozgása a cél felé, alatta a helyzet az idő függvényében" });
      r.appendChild(svg);
      var T = timeUi(ctx, TSIM, 0.1, 2000, draw);
      r.appendChild(T.p.el); r.appendChild(T.s.el);
      var sK, sB;
      if (mode) {
        sK = slider(ctx, "Rugómerevség, k (P tag)", 50, 400, 10, K, function (x) { return num(x, 0) + " N/m"; }, function (x) { K = x; calc(); draw(); });
        sB = slider(ctx, "Csillapítás, b (D tag)", 0, 120, 1, B, function (x) { return num(x, x % 1 ? 1 : 0) + " N·s/m"; }, function (x) { B = x; calc(); draw(); });
        r.appendChild(sK.el); r.appendChild(sB.el);
      }
      var out = h("div", { class: "t17-box", "aria-live": "polite" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t17-note", text: "Példa: " + (mode ? "m = 2 kg, " : "") + "a tömeg 0-ról indul, a cél 100 mm-re van, súrlódás nincs. A lejátszás kétszeresen lassított." }));
      function sync() { if (mode) { sK.set(K); sB.set(B); } }
      var Y = function (v) { return 304 - v * 0.7; };
      function calc() {
        S = simulate(K, B, TSIM); M = dampCase(K, B);
        full = curve(S, function (t) { return tx(t, TSIM); }, function (x) { return Y(x * 1000); }, TSIM);
        var pk = 0, ts = 0; S.x.forEach(function (x, i) { if (x > pk) pk = x; if (Math.abs(x - XD) > 0.002) ts = i; });
        M.over = Math.max(0, (pk - XD) * 1000); M.ts = ts < S.x.length - 40 ? (ts + 1) * S.dt : null;
        report();
      }
      function arrow(y, F, lab, col) { // force on the mass, 20 N (k = 200) = 60 px
        var X = mx(S.x[T.idx(S)]) + 22, L = clip(F / (K * XD) * 60, -100, 100);
        return FT(4, y + 5, lab, fc(col), "start") + (Math.abs(L) < 3 ? FC(f1(X), y, 2.5, col, col) : FL(f1(X) + "," + y + " " + f1(X + L) + "," + y, col, 4) + FA(X, y, X + L, y, col)) + FT(336, y + 5, num(F, 1) + " N", fc(col), "end");
      }
      function draw() {
        T.sync();
        PR.forEach(function (q, i) { press(pb[i], Math.abs(B - q[1] * critB(K)) < 1e-6); });
        var i = T.idx(S), x = S.x[i], t = T.p.pos, p = [], j;
        for (j = 0; j < i; j += 3) p.push(f1(tx(j * S.dt, TSIM)) + "," + f1(Y(S.x[j] * 1000)));
        p.push(f1(tx(t, TSIM)) + "," + f1(Y(x * 1000)));
        svg.innerHTML = arrow(12, K * (XD - x), "rugó", C1) + arrow(32, -B * S.v[i], "csillapító", C2) + massScene(58, x) +
          axes(164, 304, "", TSIM, [0, 50, 100, 150, 200], Y, 6) + FT(4, 149, "helyzet (mm)", BOLD, "start") + FL("40," + Y(100) + " 330," + Y(100), GO, 2, "stroke-dasharray:7 4") +
          FL(full, C4, 1.5, "opacity:.45") + FL(p.join(" "), C4, 3) + FC(f1(tx(t, TSIM)), f1(Y(x * 1000)), 5.5, C4, C4);
      }
      var SAY = [
        "Csillapítás nélkül a tömeg túlfut a célon, visszafordul, és ez vég nélkül ismétlődik.",
        "Kevés csillapítás: a tömeg túlfut a célon, és leng, mielőtt megáll.",
        mode === 2 ? "Kritikus csillapítás: túllövés nélkül áll be, a lengésmentes esetek közül a leggyorsabban." : "Éppen jó: túllövés nélkül, gyorsan áll be.",
        "Túl sok csillapítás: nem fut túl, de lassan simul be."];
      function report() {
        clear(out);
        out.appendChild(h("p", { text: M.c === 1 && M.over < 0.1 ? "Alig marad el a kritikus csillapítástól: a túllövés szemmel nem látható." : M.c === 1 && M.over < 5 ? "Kicsivel kevesebb a kritikusnál: apró túllövés, gyors beállás." : SAY[M.c] }));
        if (!mode) return;
        var dl = [["Túllövés", M.over >= 0.1 ? num(M.over, 1) + " mm" : M.c === 1 ? "0,1 mm alatt" : "nincs"], ["A cél ±2 mm-es sávjában marad", M.ts !== null ? num(M.ts, 2) + " s-tól" : M.c === 0 ? "soha" : "3 s után"]];
        if (mode === 2) {
          var re = -M.D * M.al;
          dl.push(["α = √(k/m)", num(M.al, 1) + " rad/s"], ["D = b/(2·m·α)", num(M.D, 2)], ["Eset", ["D = 0: állandó lengés", "0 < D < 1: csillapodó lengés", "D = 1: kritikus", "D > 1: túlcsillapított"][M.c]],
            ["Gyökök (1/s)", M.c === 2 ? "kétszer " + num(re, 1) : M.c === 3 ? num(re + M.al * Math.sqrt(M.D * M.D - 1), 1) + " és " + num(re - M.al * Math.sqrt(M.D * M.D - 1), 1) : (M.c ? num(re, 1) + " " : "") + "± " + num(M.al * Math.sqrt(1 - M.D * M.D), 1) + "·i"]);
        } else dl.push(["Kritikus b ehhez a rugóhoz", num(critB(K), critB(K) % 1 ? 1 : 0) + " N·s/m"]);
        out.appendChild(h("dl", {}, dl.reduce(function (a, q) { return a.concat([h("dt", { text: q[0] }), h("dd", { text: q[1] })]); }, [])));
      }
      if (ctx.reducedMotion) T.p.pos = TSIM;
      calc(); draw();
      return T.p.stop;
    };
  }

  // ---------------------------------------------------------------- figure: energy of the same motion
  function barRow(y, lab, v, max, col, val) { // label, bar from x = 118, value at the right end
    var w = clip(Math.abs(v) / max, 0, 1) * 130;
    return FT(4, y + 5, lab, fc(col), "start") + '<rect x="118" y="' + (y - 7) + '" width="130" height="14" style="fill:none;stroke:var(--border)"/><rect x="118" y="' + (y - 7) + '" width="' + f1(w) + '" height="14" style="fill:' + col + '"/>' + FT(336, y + 5, val, BOLD, "end");
  }
  function energies(S, i, k) { var e = XD - S.x[i]; return { p: k * e * e / 2, m: MASS * S.v[i] * S.v[i] / 2, d: S.q[i] }; }
  function energyWidget(el, ctx) {
    var r = root(el), K = 200, B = 8, S, area;
    var PR = [["Nincs csillapítás", 0], ["Kevés", 0.2], ["Kritikus", 1]];
    r.appendChild(h("p", { class: "t17-lab", text: "Hová lesz az energia? Válassz csillapítást!" }));
    var pb = PR.map(function (q) { return btn(q[0], function () { touch(ctx); B = q[1] * critB(K); sB.set(B); calc(); T.p.run(); }); });
    r.appendChild(h("div", { class: "t17-row" }, pb));
    var svg = sv("svg", { viewBox: "0 0 340 398", role: "img", "aria-label": "A mozgási, a helyzeti és a csillapító által elvont energia egymásra rakva az idő függvényében, az összegük állandó" });
    r.appendChild(svg);
    var T = timeUi(ctx, TSIM, 0.1, 2000, draw);
    r.appendChild(T.p.el); r.appendChild(T.s.el);
    var sK = slider(ctx, "Rugómerevség, k", 50, 400, 10, K, function (x) { return num(x, 0) + " N/m"; }, function (x) { K = x; calc(); draw(); });
    var sB = slider(ctx, "Csillapítás, b", 0, 80, 1, B, function (x) { return num(x, x % 1 ? 1 : 0) + " N·s/m"; }, function (x) { B = x; calc(); draw(); });
    r.appendChild(sK.el); r.appendChild(sB.el);
    var out = h("div", { class: "t17-box", "aria-live": "off" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t17-note", text: "Példa: m = 2 kg, indulás 100 mm-rel a cél előtt. A lejátszás kétszeresen lassított. A függőleges skála teteje mindig az induló energia." }));
    function calc() {
      S = simulate(K, B, TSIM);
      var E0 = K * XD * XD / 2, a = [], b = [], n = S.x.length, i;
      for (i = 0; i < n; i += 4) { var e = energies(S, i, K), X = f1(tx(i * S.dt, TSIM)); a.push(X + "," + f1(270 - 130 * e.m / E0)); b.push(X + "," + f1(270 - 130 * (e.m + e.p) / E0)); }
      function poly(p, col) { return '<polygon points="' + p.join(" ") + '" style="fill:' + col + ';opacity:.6"/>'; }
      area = poly(["40,140", "330,140", "330,270", "40,270"], C3) + '<polygon points="' + b.concat(["330,270", "40,270"]).join(" ") + '" style="fill:var(--bg)"/>' + poly(b.concat(a.slice().reverse()), C1) + poly(a.concat(["330,270", "40,270"]), C2);
    }
    function draw() {
      T.sync();
      PR.forEach(function (q, i) { press(pb[i], Math.abs(B - q[1] * critB(K)) < 1e-6); });
      var i = T.idx(S), e = energies(S, i, K), E0 = K * XD * XD / 2, X = f1(tx(T.p.pos, TSIM)), J = function (v) { return num(v, 2) + " J"; };
      svg.innerHTML = massScene(10, S.x[i]) + area + axes(140, 270, "", TSIM, [], null, 6) + FT(4, 126, "energia", BOLD, "start") + FT(34, 146, num(E0, 2), MUT, "end") + FT(34, 274, "0", MUT, "end") +
        FL("40,140 330,140", TX, 2, "stroke-dasharray:7 4") + FL(X + ",136 " + X + ",270", TX, 2) +
        barRow(308, "elvont (hő)", e.d, E0, C3, J(e.d)) + barRow(332, "helyzeti", e.p, E0, C1, J(e.p)) + barRow(356, "mozgási", e.m, E0, C2, J(e.m)) + barRow(382, "összesen", e.p + e.m + e.d, E0, TX, J(e.p + e.m + e.d));
      clear(out);
      out.appendChild(h("p", { text: B === 0 ? "Csillapítás nélkül nincs, ami energiát vegyen el: a helyzeti és a mozgási energia oda-vissza alakul, az összegük állandó." : "A csillapító minden mozgásnál energiát von el. A három rész összege végig az induló energia: " + J(E0) + "." }));
      if (B > 0) out.appendChild(h("p", { text: "Eddig elvont rész: " + num(100 * e.d / E0, 0) + " %." + (e.d / E0 > 0.995 ? " A tömeg gyakorlatilag megállt a célnál." : "") }));
    }
    if (ctx.reducedMotion) T.p.pos = 1;
    calc(); draw();
    return T.p.stop;
  }

  // ---------------------------------------------------------------- figure: dry friction and the I tag
  var FR_T = 10, FR_ON = 2;
  function frictionWidget(el, ctx) {
    var r = root(el), MU = 0.1, G = 0, S, full, R;
    var PR = [["Nincs súrlódás", 0, 0], ["Súrlódás, I tag nélkül", 0.1, 0], ["Súrlódás, mérsékelt I tag", 0.1, 200], ["Súrlódás, túl nagy I tag", 0.1, 5000]];
    r.appendChild(h("p", { class: "t17-lab", text: "Odaér-e a tömeg a célhoz? Az I tag a 2. másodpercben kapcsol be." }));
    var pb = PR.map(function (q) { return btn(q[0], function () { touch(ctx); MU = q[1]; G = q[2]; sM.set(MU); sG.set(G); calc(); T.p.run(); }); });
    r.appendChild(h("div", { class: "t17-cols" }, pb));
    var svg = sv("svg", { viewBox: "0 0 340 384", role: "img", "aria-label": "A tömeg mozgása súrlódással, alatta a hiba az idő függvényében a súrlódási sávval, alul az erők" });
    r.appendChild(svg);
    var T = timeUi(ctx, FR_T, 0.25, 1000, draw);
    r.appendChild(T.p.el); r.appendChild(T.s.el);
    var sM = slider(ctx, "Súrlódási együttható, μ", 0, 0.2, 0.01, MU, function (x) { return num(x, 2); }, function (x) { MU = x; calc(); draw(); });
    var sG = slider(ctx, "I tag erősítése", 0, 5000, 100, G, function (x) { return num(x, 0) + " N/(m·s)"; }, function (x) { G = x; calc(); draw(); });
    r.appendChild(sM.el); r.appendChild(sG.el);
    var out = h("div", { class: "t17-box", "aria-live": "off" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t17-note", text: "Példa: m = 2 kg, k = 200 N/m, b = 40 N·s/m (kritikus). A tapadási és a csúszási súrlódás együtthatója itt egyenlő. A grafikon a cél környékét nagyítja: a hiba 100 mm-ről indul, az eleje kilóg." }));
    var Y = function (e) { return 208 - clip(e, -36, 46) * 1.8; };
    function calc() {
      S = simFriction(200, 40, MU, G, FR_ON, FR_T);
      var p = [], i, n = S.x.length;
      for (i = 0; i < n; i += 5) { var e = (XD - S.x[i]) * 1000; if (e <= 46) p.push(f1(tx(i * S.dt, FR_T)) + "," + f1(Y(e))); }
      full = p.join(" ");
      function amp(a, b) { var m = 0, j; for (j = Math.round(a / S.dt); j <= Math.round(b / S.dt); j++) m = Math.max(m, Math.abs(XD - S.x[j]) * 1000); return m; }
      function turns(a) { var c = 0, d = 0, j; for (j = Math.round(a / S.dt); j < n; j++) { var q = S.v[j] > 1e-4 ? 1 : S.v[j] < -1e-4 ? -1 : 0; if (q && d && q !== d) c++; if (q) d = q; } return c; }
      R = { end: (XD - S.x[n - 1]) * 1000, late: amp(8, 10), mid: amp(3, 5), turns: turns(FR_ON), band: MU * MASS * GR / 200 * 1000 };
    }
    function verdict() {
      if (MU === 0) return ["t17-ok", "Súrlódás nélkül a PD-szabályozó magától a célba ér, az I tagnak itt nincs dolga."];
      if (G === 0) return ["t17-no", "I tag nélkül a tömeg a cél előtt megáll. Maradó hiba: " + num(R.end, 1) + " mm."];
      if (R.late > 2 && R.turns > 3) return ["t17-no", R.late > R.mid ? "Túl nagy I tag: a lengés egyre nagyobb. A szabályozás instabil." : "Nagy I tag: a tömeg a 10. másodpercben is a cél körül leng."];
      if (R.turns > 0) return ["t17-ok", "Az I tag a cél közelébe viszi a tömeget, de közben " + (R.turns > 1 ? "többször " : "") + "túlfut rajta. A 10. másodpercben a hiba " + num(Math.abs(R.end), 1) + " mm."];
      return ["t17-ok", "Az I tag a célhoz viszi a tömeget. A 10. másodpercben a hiba " + num(Math.abs(R.end), 1) + " mm."];
    }
    function draw() {
      T.sync();
      PR.forEach(function (q, i) { press(pb[i], MU === q[1] && G === q[2]); });
      var i = T.idx(S), e = (XD - S.x[i]) * 1000, t = T.p.pos, lim = MU * MASS * GR, p = [], j, N = function (v) { return num(v, 2) + " N"; }, hh = R.band * 1.8;
      for (j = 0; j < i; j += 5) { var q = (XD - S.x[j]) * 1000; if (q <= 46) p.push(f1(tx(j * S.dt, FR_T)) + "," + f1(Y(q))); }
      if (e <= 46) p.push(f1(tx(t, FR_T)) + "," + f1(Y(e)));
      svg.innerHTML = massScene(10, S.x[i]) + (hh ? '<rect x="40" y="' + f1(208 - hh) + '" width="290" height="' + f1(2 * hh) + '" style="fill:var(--warn);opacity:.22"/>' : "") +
        axes(125, 274, "", FR_T, [-20, 0, 20, 40], Y, 5) + FT(4, 118, "hiba (mm)", BOLD, "start") + FL("40,208 330,208", GO, 2, "stroke-dasharray:7 4") +
        (hh ? FT(336, 118, "sárga: súrlódási sáv, ±" + num(R.band, 1) + " mm", "fill:var(--warn)", "end") : "") + (G ? FL(tx(FR_ON, FR_T) + ",128 " + tx(FR_ON, FR_T) + ",274", C3, 1.5, DASH) + FT(tx(FR_ON, FR_T) + 6, 138, "I tag be", fc(C3), "start") : "") +
        FL(full, C4, 1.5, "opacity:.45") + (p.length > 1 ? FL(p.join(" "), C4, 3) : "") + (e <= 46 ? FC(f1(tx(t, FR_T)), f1(Y(e)), 5.5, C4, C4) : "") +
        barRow(312, "P tag ereje", S.fp[i], 6, C1, N(S.fp[i])) + barRow(338, "I tag ereje", S.fi[i], 6, C3, N(S.fi[i])) + barRow(364, "tapadás", lim, 6, "var(--warn)", "≤ " + num(lim, 2) + " N");
      clear(out);
      var v = verdict(), sum = S.fp[i] + S.fi[i];
      out.appendChild(h("p", { class: v[0], text: v[1] }));
      out.appendChild(h("p", { text: t === 0 ? "Indulás előtt: a P tag 20 N erővel húz" + (lim > 0 ? ", ez legyőzi a tapadást." : ", súrlódás nincs.") : S.stuck[i] && Math.abs(e) < 0.05 ? "A célnál áll, a hiba 0,0 mm. A megmaradt " + N(Math.abs(sum)) + " hajtóerőt a tapadás megtartja." : S.stuck[i] ? "Most áll, a hiba " + num(e, 1) + " mm. A hajtóerő " + N(Math.abs(sum)) + ", ez nem elég a tapadás legyőzéséhez." : Math.abs(S.v[i]) < 0.0005 ? "Most alig mozog, a hiba " + num(e, 1) + " mm." : "Most mozog, a hiba " + num(e, 1) + " mm." }));
    }
    if (ctx.reducedMotion) T.p.pos = FR_T;
    calc(); draw();
    return T.p.stop;
  }

  // ---------------------------------------------------------------- figure: H-bridge (mode 0: directions, 1: with the PWM wave)
  function bridgeState(st) {
    var l = st.A && st.C, r = st.B && st.D;
    if (l || r) return l && r ? "short2" : l ? "shortL" : "shortR";
    if (st.A && st.D) return "fwd";
    if (st.B && st.C) return "rev";
    if (st.A && st.B) return "brakeT";
    if (st.C && st.D) return "brakeB";
    return "coast";
  }
  function bridgeWidget(mode) {
    return function (el, ctx) {
      var r = root(el), st = { A: false, B: false, C: false, D: false }, du = 60, w = 0, rot = 0, flow = 0, raf = 0, last = 0, paused = false, NM = ["A", "B", "C", "D"];
      var PR = [["A + D", "AD"], ["B + C", "BC"], ["Fék: C + D", "CD"], ["Mind nyitva", ""]];
      r.appendChild(h("p", { class: "t17-lab", text: "Koppints a kapcsolókra a rajzon vagy a gombokon!" }));
      var svg = sv("svg", { viewBox: "0 0 340 " + (mode ? 360 : 256), role: "img", "aria-label": "H-híd négy kapcsolóval és a motorral, az áram útja kiemelve" });
      var live = sv("g"), hit = sv("g");
      [["A", 14, 30], ["B", 226, 30], ["C", 14, 122], ["D", 226, 122]].forEach(function (q) { hit.appendChild(sv("rect", { x: q[1], y: q[2], width: 100, height: 72, style: "fill:transparent;cursor:pointer", onclick: function () { flip(q[0]); } })); });
      svg.appendChild(live); svg.appendChild(hit); r.appendChild(svg);
      var sb = NM.map(function (n) { return btn("", function () { flip(n); }); });
      r.appendChild(h("div", { class: "t17-four" }, sb));
      r.appendChild(h("p", { class: "t17-lab", text: "Kész állások:" }));
      var pb = PR.map(function (q) { return btn(q[0], function () { touch(ctx); NM.forEach(function (n) { st[n] = q[1].indexOf(n) >= 0; }); kick(); }); });
      r.appendChild(h("div", { class: "t17-four2" }, pb));
      var sD = slider(ctx, mode ? "Kitöltési tényező (d/T)" : "A bekapcsolt idő aránya", 0, 100, 5, du, function (x) { return num(x, 0) + " %"; }, function (x) { du = x; kick(); });
      r.appendChild(sD.el);
      var bP = btn("", function () { touch(ctx); paused = !paused; kick(); });
      if (!ctx.reducedMotion) r.appendChild(row([bP]));
      var out = h("div", { class: "t17-box", "aria-live": "polite" });
      r.appendChild(out);
      r.appendChild(h("p", { class: "t17-note", text: "Egyszerűsített ábra terheletlen motorral. Átlós állásnál a felső kapcsoló (A vagy B) gyorsan ki-be jár a beállított arányban, a másik zárva marad; a kikapcsolt szakaszban a motor kapcsain 0 V van. A rajz a bekapcsolt szakaszt mutatja, 0 %-nál ilyen nincs. A kapcsolókkal párhuzamos diódákat (csak egy irányba vezető alkatrészek, nevük szabadonfutó dióda) nem rajzoltuk. Ezeken át egyetlen zárt kapcsoló is fékezhet, ezért a szabad kifutáshoz mind a négy kapcsolót nyitni kell. A forgást lassítva rajzoljuk." }));
      function flip(n) { touch(ctx); st[n] = !st[n]; kick(); }
      // In a diagonal state only the upper switch (A or B) is pulsed, the other one stays closed.
      function pulsed(s) { return s === "fwd" ? "A" : s === "rev" ? "B" : ""; }
      function closed() { return NM.filter(function (n) { return st[n]; }); }
      // With one closed switch the (not drawn) freewheel diode closes the loop for one direction of rotation only.
      function diodeBrake() { var c = closed(); return c.length === 1 && (w > 0.01 ? c[0] === "B" || c[0] === "C" : w < -0.01 && (c[0] === "A" || c[0] === "D")); }
      function goal() { // [target speed, time constant]
        var s = bridgeState(st), d = s === "fwd" ? 1 : s === "rev" ? -1 : 0;
        if (d) return [d * du / 100, du ? 0.5 : w * d < 0 ? 0.35 : 2.5];
        return [0, s.slice(0, 5) === "brake" || diodeBrake() ? 0.35 : 2.5];
      }
      function kick() { // settle at once with reduced motion, otherwise run until the motor stands still
        cancelAnimationFrame(raf); raf = 0; last = 0;
        if (ctx.reducedMotion) { w = goal()[0]; }
        else if (!paused) raf = requestAnimationFrame(frame);
        draw(); report();
      }
      function frame(ts) {
        var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0, g = goal(); last = ts;
        w += (g[0] - w) * (1 - Math.exp(-dt / g[1])); if (Math.abs(g[0] - w) < 0.004) w = g[0];
        rot = (rot + w * 300 * dt) % 360; flow = (flow + dt * 40) % 19;
        raf = w === 0 && g[0] === 0 ? 0 : requestAnimationFrame(frame);
        draw(); if (!raf || Math.abs(w) > 0) say();
      }
      function paths(s) {
        if (s === "short2") return [["sl", "sr"], BA];
        if (s === "shortL") return [["sl"], BA];
        if (s === "shortR") return [["sr"], BA];
        if (s === "fwd" || s === "rev") return [du ? [s === "fwd" ? "f" : "r"] : [], C2];
        if (s === "brakeT" || s === "brakeB") return [Math.abs(w) > 0.01 ? [(s === "brakeT" ? "t" : "b") + (w > 0 ? "f" : "r")] : [], C4];
        return [[], C2];
      }
      function draw() {
        var s = bridgeState(st), p = paths(s), sh = s.slice(0, 5) === "short", W = Math.round(Math.abs(w) * 100), dir = W ? w > 0 ? "jobbra" : "balra" : "";
        var shown = {};
        NM.forEach(function (n) { shown[n] = st[n] && !(du === 0 && n === pulsed(s)); });
        live.innerHTML = bridge(shown, p[0], p[1], rot, flow) + (W ? arc(170, 111, 35, w > 0 ? 140 : 40, w > 0 ? 40 : 140, C3, 3, true) : "") + (sh ? FT(170, 60, "RÖVIDZÁR!", "font-weight:700;font-size:17px;fill:" + BA) : "") +
          FT(4, 246, "fordulatszám", fc(C3), "start") + '<rect x="106" y="235" width="130" height="14" style="fill:none;stroke:var(--border)"/><rect x="106" y="235" width="' + W * 1.3 + '" height="14" style="fill:' + C3 + '"/>' + FT(336, 246, W ? W + " % " + dir : "áll", BOLD, "end") + (mode ? wave(s) : "");
        NM.forEach(function (n, i) { sb[i].textContent = n + (shown[n] ? ": zárva" : ": nyitva"); press(sb[i], shown[n]); });
        PR.forEach(function (q, i) { press(pb[i], NM.filter(function (n) { return st[n]; }).join("") === q[1]); });
        bP.textContent = paused ? "▶ Folytatás" : "⏸ Szünet";
      }
      function wave(s) {
        var on = s === "fwd" || s === "rev", d = on ? du / 100 : 0, p = ["40," + (d ? 296 : 340)], i;
        if (d === 0 || d === 1) p.push("292," + (d ? 296 : 340)); else { p = []; for (i = 0; i < 6; i++) p.push(f1(40 + i * 42) + ",340", f1(40 + i * 42) + ",296", f1(40 + i * 42 + 42 * d) + ",296", f1(40 + i * 42 + 42 * d) + ",340"); p.push("292,340"); }
        return FT(4, 280, "a hídtól kapott feszültség, szaggatva az átlag:", "", "start") + FT(336, 280, on ? num(du, 0) + " %" : "–", fc(C2), "end") + FL("40,290 40,340 296,340", BR, 1.5) + FT(34, 302, "U", "", "end") + FT(34, 344, "0", "", "end") + FL(p.join(" "), C1, 2.5) + FL("40," + f1(340 - 44 * d) + " 292," + f1(340 - 44 * d), C2, 2.5, DASH) + FT(292, 356, "idő", MUT, "end");
      }
      var said = "";
      function say() { // rewrite the text only when the message changes
        var s = bridgeState(st), mv = Math.abs(w) > 0.01, m, bad = false;
        if (s.slice(0, 5) === "short") { bad = true; m = (s === "shortL" ? "A és C" : s === "shortR" ? "B és D" : "Mind a négy kapcsoló") + " zárva: a tápfeszültség a motort megkerülve rövidre záródik. Ez tiltott állás, valódi hídban a kapcsolók tönkremehetnek. Védelem kell ellene."; }
        else if (s === "fwd" || s === "rev") {
          var on = s === "fwd" ? "A kapcsoló" : "B kapcsoló", art = s === "fwd" ? "az " : "a ", other = s === "fwd" ? "a D" : "a C";
          m = du === 0 ? "0 %: " + art + on + " végig nyitva, " + other + " zárva; a motor nem kap feszültséget." : (s === "fwd" ? "A és D: az áram balról jobbra folyik a motoron, a motor jobbra forog. " : "B és C: az áram jobbról balra folyik a motoron, a motor balra forog. ") + (du === 100 ? "100 %: " + art + on + " végig zárva, a motor a teljes tápfeszültséget kapja." : (s === "fwd" ? "Az " : "A ") + on + " gyorsan ki-be jár, " + other + " zárva marad: a motor átlagosan a tápfeszültség " + num(du, 0) + " %-át kapja.") + (du && w * (s === "fwd" ? 1 : -1) < -0.01 ? " Előbb lelassul, aztán fordul meg." : "");
        }
        else if (s.slice(0, 5) === "brake") m = "A motor két kapcsa össze van kötve. " + (mv ? "A forgó motor feszültsége áramot hajt a hurokban, ez fékez." : "A motor áll, ezért nem folyik áram.");
        else if (closed().length === 1) m = "Csak " + (closed()[0] === "A" ? "az A" : "a " + closed()[0]) + " kapcsoló van zárva: a kapcsolókon át nincs zárt áramkör. " + (!mv ? "A motor áll." : diodeBrake() ? "A be nem rajzolt szabadonfutó diódán át viszont zárul a kör, ezért a motor most fékeződik." : "Ebben a forgásirányban a diódán át sem folyik áram, a motor kifut.");
        else m = "Nincs zárt áramkör a motoron át. " + (mv ? "A motor szabadon kifut." : "A motor áll.");
        if (m === said) return; said = m;
        clear(out); out.setAttribute("class", "t17-box" + (bad ? " t17-warn" : ""));
        out.appendChild(h("p", { class: bad ? "t17-no" : null, text: (bad ? "Rövidzár! " : "") + m }));
      }
      function report() { said = ""; say(); }
      st.A = st.D = true; kick();
      return function () { cancelAnimationFrame(raf); raf = 0; };
    };
  }

  // ---------------------------------------------------------------- figure: two-channel incremental encoder
  var EN_L = 16, EN_P = 96;
  function encBits(n) { var q = ((n % 4) + 4) % 4; return { a: q === 1 || q === 2 ? 1 : 0, b: q === 2 || q === 3 ? 1 : 0 }; } // state after n quarter steps
  function encoderWidget(el, ctx) {
    var r = root(el), n = 0, pos = 0.5, ref = 0, cnt = 0, dir = 0, hist = [encBits(0)], raf = 0, last = 0, run = 0;
    r.appendChild(h("p", { class: "t17-lab", text: "Mozgasd a réselt szalagot mindkét irányba!" }));
    var svg = sv("svg", { viewBox: "0 0 340 366", role: "img", "aria-label": "Réselt szalag két fénykapuval, alatta a két jel és az állapotsor" });
    r.appendChild(svg);
    var bL = btn("← 1 lépés", function () { touch(ctx); stop(); to(n - 1); }), bR = btn("1 lépés →", function () { touch(ctx); stop(); to(n + 1); });
    var pL = btn("", function () { play(-1); }), pR = btn("", function () { play(1); }), bZ = btn("Számláló nullázása", function () { touch(ctx); cnt = 0; draw(); }), b0 = btn("↺ Alaphelyzet", function () { touch(ctx); stop(); n = 0; pos = 0.5; cnt = 0; dir = 0; hist = [encBits(0)]; draw(); });
    r.appendChild(h("div", { class: "t17-four2" }, [bL, bR].concat(ctx.reducedMotion ? [] : [pL, pR], [bZ, b0])));
    var sP = slider(ctx, "A szalag helyzete", -EN_L, EN_L, 1, 0, function (x) { return num(x, 0) + " lépés"; }, function (x) { stop(); to(x); });
    r.appendChild(sP.el);
    var out = h("div", { class: "t17-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t17-note", text: "Egy lépés negyed osztás; egy osztás egy rés és egy takaró rész együtt. Ha a fény átjut a résen, a kapu jele 1. A lila takaró rész csak a mozgás követését segíti." }));
    function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; if (run) { run = 0; pos = n + 0.5; } }
    function count(m) { // walk through every quarter step, as real electronics would see it
      while (n !== m) {
        var p = encBits(n), d = m > n ? 1 : -1; n += d; var q = encBits(n);
        cnt += decode(p, q); dir = d; hist.push(q); if (hist.length > 15) hist.shift();
      }
    }
    function to(m) { count(clip(m, -EN_L, EN_L)); pos = n + 0.5; draw(); }
    function play(d) { touch(ctx); if (run === d) { stop(); draw(); return; } stop(); if (n === d * EN_L) { n = -d * EN_L; pos = n + 0.5; hist = [encBits(n)]; cnt = 0; } run = d; raf = requestAnimationFrame(frame); draw(); }
    function frame(ts) {
      if (last) { pos += run * Math.min(0.1, (ts - last) / 1000) * 1.6; count(clip(Math.floor(pos), -EN_L, EN_L)); }
      last = ts;
      if (n === run * EN_L) stop(); else raf = requestAnimationFrame(frame);
      draw();
    }
    function draw() {
      var s = pos * EN_P / 4, xa = 158, xb = xa + EN_P / 4, ph = xa - 72, q = encBits(n), i, g = "";
      // strip: open where ((x − s − ph) mod P) < P/2; a dot marks one slot so that the movement is visible
      for (i = -10; i < 12; i++) { var x0 = ph + s + i * EN_P + EN_P / 2, a = clip(x0, 20, 320), b = clip(x0 + EN_P / 2, 20, 320); if (b > a) g += '<rect x="' + f1(a) + '" y="52" width="' + f1(b - a) + '" height="26" style="fill:' + (i === 0 ? C3 : TX) + '"/>'; }
      g += FL("20,52 320,52", TX, 2) + FL("20,78 320,78", TX, 2);
      [[xa, "A", q.a, C1], [xb, "B", q.b, C2]].forEach(function (k, j) {
        g = FL(k[0] + ",30 " + k[0] + "," + (k[2] ? 98 : 52), "var(--warn)", 5) + g + FC(k[0], 26, 6, "var(--warn)", "var(--warn)") + FR(k[0] - 8, 98, 16, 14, k[3], k[2] ? k[3] : "var(--surface)", 2) + FT(k[0] + (j ? 14 : -14), 108, k[1] + " = " + k[2], fc(k[3]), j ? "start" : "end");
      });
      g += FT(140, 30, "fényforrások", MUT, "end") + FT(320, 46, "réselt szalag", MUT, "end");
      g += FT(4, 142, "A", fc(C1), "start") + FT(4, 180, "B", fc(C2), "start") + FT(4, 218, "AB", MUT, "start") + FT(336, 124, "időben balról jobbra", MUT, "end");
      var pa = [], pb = [], W = 20.4, m = hist.length;
      hist.forEach(function (z, j) { var x = 28 + j * W; pa.push(f1(x) + "," + (z.a ? 130 : 150), f1(x + W) + "," + (z.a ? 130 : 150)); pb.push(f1(x) + "," + (z.b ? 168 : 188), f1(x + W) + "," + (z.b ? 168 : 188)); g += FT(f1(x + W / 2), 218, z.a + "" + z.b, j === m - 1 ? "font-weight:700;fill:" + AC : ""); });
      g += '<rect x="' + f1(28 + (m - 1) * W) + '" y="126" width="' + W + '" height="98" rx="4" style="fill:none;stroke:' + AC + ';stroke-width:2"/>' + FL(pa.join(" "), C1, 2.5) + FL(pb.join(" "), C2, 2.5);
      ["00", "10", "11", "01"].forEach(function (z, j) { var x = 26 + j * 80, on = z === q.a + "" + q.b; g += '<rect x="' + x + '" y="268" width="48" height="32" rx="8" style="fill:' + (on ? AC : "var(--surface)") + ";stroke:" + (on ? AC : BR) + ';stroke-width:2"/>' + FT(x + 24, 289, z, "font-weight:700;" + (on ? "fill:var(--surface);" : "")) + (j < 3 ? FA(x + 50, 284, x + 78, 284, C1) : ""); });
      g += FL("290,300 290,318 50,318", C1, 2) + FA(50, 318, 50, 302, C1) + FT(170, 248, "állapotsor (AB)", BOLD) + FT(170, 337, "nyíl irányban: +1", fc(C1)) + FT(170, 356, "nyíllal szemben: −1", fc(C2));
      svg.innerHTML = g;
      sP.set(n); bL.disabled = n <= -EN_L; bR.disabled = n >= EN_L;
      pR.textContent = run === 1 ? "⏸ Szünet" : n >= EN_L ? "▶ Jobbra elölről" : "▶ Jobbra"; pL.textContent = run === -1 ? "⏸ Szünet" : n <= -EN_L ? "◀ Balra elölről" : "◀ Balra";
      clear(out);
      out.appendChild(h("p", {}, ["Számláló: ", h("strong", { text: num(cnt, 0) }), dir ? ". Az utolsó lépés iránya: " + (dir > 0 ? "jobbra, +1." : "balra, −1.") : ". A szalag áll."]));
      out.appendChild(h("p", { text: dir > 0 ? "Jobbra mozgáskor az A jel vált előbb, a B negyed osztással később követi." : dir < 0 ? "Balra mozgáskor a B jel vált előbb, az A negyed osztással később követi." : "Állapot: 00, mindkét kaput takarja a szalag." }));
    }
    draw();
    return stop;
  }
  // +1, −1 or 0 from two successive states, using only the two signals
  function decode(p, q) { var O = ["00", "10", "11", "01"], d = (O.indexOf(q.a + "" + q.b) - O.indexOf(p.a + "" + p.b) + 4) % 4; return d === 1 ? 1 : d === 3 ? -1 : 0; }

  // ---------------------------------------------------------------- figure: DC motor in steady state
  var MO = { R: 1, km: 0.05 };
  function motorAt(U, L) { // friction-type load torque L; stands still while the stall torque is not larger than the load
    var stall = MO.km * U / MO.R;
    if (stall <= L + 1e-12) return { w: 0, I: U / MO.R, Ui: 0, run: false, T: stall };
    var I = L / MO.km, Ui = U - I * MO.R;
    return { w: Ui / MO.km, I: I, Ui: Ui, run: true, T: L };
  }
  function motorWidget(el, ctx) {
    var r = root(el), U = 12, L = 0.2;
    r.appendChild(h("p", { class: "t17-lab", text: "Állítsd a feszültséget és a terhelést!" }));
    var svg = sv("svg", { viewBox: "0 0 340 300", role: "img", "aria-label": "A motor nyomatéka a szögsebesség függvényében, a terhelés és a munkapont, alatta a feszültség megoszlása" });
    r.appendChild(svg);
    var sU = slider(ctx, "Kapocsfeszültség, U", 0, 12, 0.5, U, function (x) { return num(x, 1) + " V"; }, function (x) { U = x; draw(); });
    var sL = slider(ctx, "Terhelő nyomaték", 0, 0.6, 0.01, L, function (x) { return num(x, 2) + " N·m"; }, function (x) { L = x; draw(); });
    r.appendChild(sU.el); r.appendChild(sL.el);
    var out = h("div", { class: "t17-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t17-note", text: "Példa: R = 1 Ω, motorállandó 0,05 N·m/A, saját veszteség nélkül. A terhelés fékező jellegű, álló motort nem forgat vissza. A beállt, állandó fordulatszámú állapotot mutatjuk." }));
    function draw() {
      var X = function (w) { return 44 + w * 1.15; }, Y = function (t) { return 190 - t * 270; }, m = motorAt(U, L), st = MO.km * U / MO.R, w0 = U / MO.km, s = "", k = 270 / 12;
      s += FL("44,22 44,190 334,190", BR, 2) + FT(4, 14, "nyomaték (N·m)", BOLD, "start") + FT(336, 222, "szögsebesség (rad/s)", BOLD, "end");
      [0, 0.2, 0.4, 0.6].forEach(function (v) { s += FT(38, Y(v) + 4, num(v, v ? 1 : 0), MUT, "end"); });
      [0, 60, 120, 180, 240].forEach(function (v) { s += FT(X(v), 206, String(v), MUT); });
      if (U < 12) s += FL("44," + Y(0.6) + " " + X(240) + "," + Y(0), C1, 1.5, "stroke-dasharray:4 4;opacity:.6");
      if (U > 0) s += FL("44," + f1(Y(st)) + " " + f1(X(w0)) + "," + Y(0), C1, 3);
      s += FL("44," + f1(Y(L)) + " 330," + f1(Y(L)), BA, 2.5, "stroke-dasharray:8 4") + FC(f1(X(m.w)), f1(Y(m.T)), 7, TX, "var(--warn)") + FT(336, 40, "motor (" + num(U, 1) + " V)", fc(C1), "end") + FT(336, 58, "terhelés", fc(BA), "end") + FT(336, 76, "munkapont", BOLD, "end") + FC(254, 72, 5, TX, "var(--warn)");
      s += FT(4, 246, "kapocsfeszültség =", BOLD, "start") + FT(336, 246, num(m.Ui, 1) + " V + " + num(m.I * MO.R, 1) + " V", BOLD, "end") + '<rect x="35" y="256" width="270" height="18" style="fill:none;stroke:var(--border)"/><rect x="35" y="256" width="' + f1(m.Ui * k) + '" height="18" style="fill:' + C4 + '"/><rect x="' + f1(35 + m.Ui * k) + '" y="256" width="' + f1(m.I * MO.R * k) + '" height="18" style="fill:' + C2 + '"/>' + FT(35, 292, "indukált feszültség", fc(C4), "start") + FT(305, 292, "az ellenálláson esik", fc(C2), "end");
      svg.innerHTML = s;
      clear(out);
      out.appendChild(h("p", { text: U === 0 ? "Nincs feszültség: a motor áll, nem folyik áram." : !m.run ? "A motor nem indul el: álló helyzetben " + num(st, 2) + " N·m nyomatékot ad, a terhelés ennél nem kisebb." : L === 0 ? "Terhelés nélkül az indukált feszültség eléri a kapocsfeszültséget, ezért az áram nulla." : "Beállt állapot: a motor nyomatéka egyenlő a terheléssel." }));
      var dl = [["Áram, I", num(m.I, 1) + " A"], ["Szögsebesség, ω", num(m.w, 0) + " rad/s"], ["Fordulatszám", num(m.w * 30 / Math.PI, 0) + " 1/min"]];
      out.appendChild(h("dl", {}, dl.reduce(function (a, q) { return a.concat([h("dt", { text: q[0] }), h("dd", { text: q[1] })]); }, [])));
    }
    draw();
  }

  // ---------------------------------------------------------------- content
  var Xe = "x<sub>e</sub>", Xd = "x<sub>d</sub>", dXe = "ẋ<sub>e</sub>", KM = "k<sub>m</sub>", UI = "U<sub>ind</sub>", IT = "I<sub>t</sub>";
  function F(s) { return '<p style="text-align:center;font-size:1.08rem;margin:10px 0"><strong>' + s + "</strong></p>"; }

  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var P = D.PARTS, L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke:var(--text);stroke-width:2";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0], b: e[1] }; }); }

    // ---- 1. mass, spring, damper
    function hatch(x) { return [-70, -50, -30, -10, 10, 30, 50, 70].map(function (y) { return L(x + "," + y + " " + (x - 8) + "," + (y + 8), TX, 1.5); }).join(""); }
    var WALL = { id: "wall", name: "fal", g: "part", w: 20, h: 160, rots: [0], solid: true, big: true, icon: ["-34 -80 60 160", L("0,-78 0,78", TX, 4) + hatch(0)], term: [{ id: "a", x: 10, y: -40, dx: 1, dy: 0 }, { id: "b", x: 10, y: 40, dx: 1, dy: 0 }], draw: function () { return L("4,-78 4,78", TX, 4) + hatch(4) + L("4,-40 10,-40") + L("4,40 10,40"); } };
    var MASS = { id: "mass", name: "tömeg", g: "part", w: 60, h: 140, rots: [0], solid: true, icon: ["-36 -36 72 72", '<rect x="-32" y="-32" width="64" height="64" rx="5" style="' + SF + '"/>' + T(0, 7, "m", "font-weight:700;font-size:22px")], term: [{ id: "a", x: -30, y: -40, dx: -1, dy: 0 }, { id: "b", x: -30, y: 40, dx: -1, dy: 0 }], draw: function () { return '<rect x="-29" y="-69" width="58" height="138" rx="6" style="' + SF + '"/>' + T(0, 6, "m", "font-weight:700;font-size:17px"); } };
    var SPRING = D.two("spring", "rugó", function () { return L("-30,0 -20,0 -17,-9 -11,9 -5,-9 1,9 7,-9 13,9 17,0 30,0"); }), DAMP = D.two("damp", "csillapító", function () { return L("-30,0 -14,0") + L("14,-11 -14,-11 -14,11 14,11") + L("4,-8 4,8", TX, 4) + L("4,0 30,0"); });
    var goal = { id: "goal", name: "a cél helye", cap: "cél", g: "part", w: 20, h: 180, icon: ["-20 -20 40 40", L("0,-18 0,18", "var(--good)", 2.5, "stroke-dasharray:6 4;")], rots: [0], draw: function () { return L("0,-90 0,74", "var(--good)", 2.5, "stroke-dasharray:6 4;") + T(0, 90, "cél", BO + ";fill:var(--good)"); } };
    var model = {
      id: "modell", title: "Tömeg, rugó, csillapító",
      notes: [["Melyik a mozgásegyenlet?", "e0 e1 e2"]], w: 340, h: 390, wires: true,
      task: "Rajzold fel egy csúszó csukló egyszerűsített modelljét a PD-szabályozás szerint, a fallal és a cél helyével együtt! Írd az elemek mellé, melyik szabályozótagnak felelnek meg! Jelöld nyíllal a hibát!",
      parts: [WALL, MASS, SPRING, DAMP, goal, P.coil, P.capacitor, P.resistor, D.arrow("err", "hiba", 80, "var(--bad)"),
        D.label("tp", "P tag"), D.label("td", "D tag"), D.label("ti", "I tag"), D.label("e0", "m·ẍ + b·ẋ + k·x = 0"), D.label("e1", "m·ẍ + b·x + k·ẋ = 0"), D.label("e2", "m·ẍ = b·ẋ + k·x")],
      check: function (b) {
        b.foreign({ coil: "Ez elektromos tekercs, itt mechanikai elem kell.", capacitor: "Ez kondenzátor, itt mechanikai elem kell.", resistor: "Ez ellenállás, itt mechanikai elem kell.", ti: "Az I tagnak nincs ilyen egyszerű megfelelője: az eddigi hibát összegzi." });
        var w = b.one("wall", "Hiányzik, amihez a rugó és a csillapító rögzül."), m = b.one("mass", "Hiányzik, ami mozog."), s = b.one("spring", "Hiányzik, ami a cél felé húz."), d = b.one("damp", "Hiányzik, ami a mozgást fékezi."), g = b.one("goal", "Hiányzik a cél helye."), e = b.one("err", "Hiányzik a hiba jelölése.");
        b.tags([["tp", "spring", "A rugó ereje a hibával arányos: ez a P tag."], ["td", "damp", "A csillapító ereje a sebességgel arányos: ez a D tag."]], "Hiányzik, melyik szabályozótagnak felel meg az egyik elem.");
        b.choice("e0", { e1: "A rugóerő a helyzettel (k·x), a csillapítóerő a sebességgel (b·ẋ) arányos.", e2: "Mindkét erő a kitérés, illetve a mozgás ellen hat, ezért jobb oldalon negatívak." }, "Hiányzik a mozgásegyenlet.");
        if (m && g && w && (g.x - m.x) * (w.x - m.x) > 0) b.issue("place", "A cél legyen a tömeg szabad oldalán, hogy a hiba látszódjon.", g);
        else if (e && m && g) { var dx = Math.cos(e.r * Math.PI / 180); if (Math.abs(dx) < 0.5 || dx * (g.x - m.x) < 0) b.issue("dir", "A hiba = cél − helyzet: a nyíl a tömegtől a cél felé mutat.", e); }
        if (!w || !m) return; if (!b.wires.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return; }
        var n = b.nets(), WN = w.term.map(n), MN = m.term.map(n);
        function on(p) { var a = n(p.term[0]), c = n(p.term[1]); return (WN.indexOf(a) >= 0 && MN.indexOf(c) >= 0) || (WN.indexOf(c) >= 0 && MN.indexOf(a) >= 0); }
        if (WN.some(function (x) { return MN.indexOf(x) >= 0; })) { b.issue("wire", "A tömeg mereven a falhoz van kötve, így nem mozdulhat.", w, m); return; }
        if (s && d && !on(s) && !on(d) && [n(s.term[0]), n(s.term[1])].some(function (x) { return x === n(d.term[0]) || x === n(d.term[1]); })) b.issue("wire", "A rugó és a csillapító sorosan van. Párhuzamosan kell, mert a két erő összeadódik.", s, d);
        else { if (s && !on(s)) b.issue("wire", "A rugó a fal és a tömeg közé kerül.", s); if (d && !on(d)) b.issue("wire", "A csillapító a fal és a tömeg közé kerül.", d); }
      },
      solution: { p: S([["w", 30, 120, "wall"], ["s", 100, 80, "spring"], ["d", 100, 160, "damp"], ["m", 190, 120, "mass"], ["g", 300, 120, "goal"], ["e", 257, 100, "err"], ["l1", 100, 45, "tp"], ["l2", 100, 195, "td"], ["l3", 170, 300, "e0"]]), w: W([["w.a", "s.a"], ["w.b", "d.a"], ["s.b", "m.a"], ["d.b", "m.b"]]) },
      say: ["A rugó és a csillapító párhuzamosan köti a tömeget a falhoz.", "Rugó: P tag, ereje k·hiba. Csillapító: D tag, a sebesség ellen fékez.", "Normálalakban α = √(k/m) a saját körfrekvencia, D = b/(2·m·α) a relatív csillapítás.", "Forgó csuklónál ugyanez: tömeg helyett tehetetlenségi nyomaték, x helyett φ."]
    };

    // ---- 2. step responses
    function curve(id, f) {
      return { id: id, name: "válaszgörbe", g: "part", w: 120, h: 90, vw: 112, big: true, rots: [0], solid: true, draw: function () {
        var p = []; for (var i = 0; i <= 100; i++) p.push((i - 48) + "," + Math.round((34 - 34 * f(i / 100 * 6 * Math.PI)) * 10) / 10);
        return '<rect x="-59" y="-44" width="118" height="88" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:1.500"/>' + L("-48,-38 -48,36 54,36", "var(--muted)", 1.5) + L("-48,0 52,0", "var(--good)", 1.5, "stroke-dasharray:4 3;") + L(p.join(" "), TX, 2.5); } };
    }
    var CUR = { c0: function (t) { return 1 - Math.cos(t); }, c1: function (t) { return 1 - Math.exp(-0.2 * t) * Math.cos(t); }, c2: function (t) { return 1 - Math.exp(-t) * (1 + t); }, c3: function (t) { return 1 - Math.exp(-0.13 * t); }, cu: function (t) { return 1 - 0.12 * Math.exp(0.11 * t) * Math.cos(t); }, cs: function (t) { return 0.6 * (1 - Math.exp(-t) * (1 + t)); } };
    var resp = {
      id: "valaszgorbek", title: "Válaszgörbék",
      names: {"c0": "görbe: egyforma hullámok", "c1": "görbe: elhaló hullámok", "c2": "görbe: gyorsan beáll a célra", "c3": "görbe: lassan közelít a célhoz", "cu": "görbe: egyre nagyobb hullámok", "cs": "görbe: a cél alatt áll meg"}, w: 340, h: 390,
      task: "Válaszd ki a négy görbét, amely a relatív csillapítás (D) négy esetéhez tartozik! Írd mindegyik mellé a D értékét és a viselkedést! A zöld szaggatott vonal a cél.",
      parts: Object.keys(CUR).map(function (k) { return curve(k, CUR[k]); }).concat([D.label("d0", "D = 0"), D.label("d1", "0 < D < 1"), D.label("d2", "D = 1"), D.label("d3", "D > 1"), D.label("d4", "D < 0"), D.label("v0", "állandó lengés"), D.label("v1", "csillapodó lengés"), D.label("v2", "erre hangolunk"), D.label("v3", "lassú"), D.label("v4", "instabil")]),
      check: function (b) {
        b.foreign({ cu: "Ez a lengés egyre nő: instabil rendszer, nem a csillapítás négy esetének egyike.", cs: "Ez a görbe a cél alatt megáll: maradó hiba, a száraz súrlódás hatása.", d4: "Negatív csillapítás nincs a négy eset között.", v4: "A négy eset egyike sem instabil." });
        ["c0", "c1", "c2", "c3"].forEach(function (k) { b.one(k, "Hiányzik az egyik eset görbéje."); });
        b.tags([["d0", "c0", "D = 0: nincs csillapítás, az energia megmarad."], ["d1", "c1", "0 < D < 1: túllendül, de a lengés elhal."], ["d2", "c2", "D = 1: a leggyorsabb beállás túllendülés nélkül."], ["d3", "c3", "D > 1: nem lendül túl, de lassan ér oda."]], "Hiányzik az egyik D érték.");
        b.tags([["v0", "c0", "Csillapítás nélkül a lengés nem hal el."], ["v1", "c1", "Kevés csillapításnál a lengés elhal."], ["v2", "c2", "A kritikus csillapításra (D = 1) hangolunk."], ["v3", "c3", "Túl sok csillapításnál lassú a beállás."]], "Hiányzik az egyik eset viselkedése.");
      },
      solution: { p: S([["a", 80, 60, "c0"], ["b", 250, 60, "c1"], ["c", 80, 250, "c2"], ["d", 250, 250, "c3"], ["n0", 80, 118, "d0"], ["n1", 250, 118, "d1"], ["n2", 80, 308, "d2"], ["n3", 250, 308, "d3"], ["m0", 80, 138, "v0"], ["m1", 250, 138, "v1"], ["m2", 80, 328, "v2"], ["m3", 250, 328, "v3"]]), w: [] },
      say: ["Csak P tag: D = 0, állandó lengés. Kevés D tag: csillapodó lengés.", "D = 1 a kritikus csillapítás: a leggyorsabb beállás túllendülés nélkül, erre hangolunk.", "D > 1: nem lendül túl, de lassú.", "A csillapító energiát von el: dE/dt = −b·ẋ², ezért hal el a lengés."]
    };

    // ---- 3. H bridge
    var MOT = D.two("motor", "motor", function (r) { return L("-30,0 -17,0") + L("17,0 30,0") + '<circle r="17" style="' + SF + '"/>' + D.up(r, 0, 1, "M", "font-weight:700;font-size:16px"); });
    var OPEN = D.two("open", "nyitott kapcsoló", function () { return L("-30,0 -16,0") + L("16,0 30,0") + L("-16,0 13,-14", TX, 3) + '<circle cx="-16" r="3" style="fill:var(--text)"/><circle cx="16" r="3" style="' + SF + '"/>'; }), CLOSED = D.two("closed", "zárt kapcsoló", function () { return L("-30,0 30,0") + L("-16,0 16,0", "var(--fig)", 6) + '<circle cx="-16" r="4" style="fill:var(--text)"/><circle cx="16" r="4" style="fill:var(--text)"/>'; });
    var bridge = {
      id: "h-hid", title: "H-híd",
      notes: [["Mi történik, ha a két felső kapcsoló zár?", "a0 a1"], ["Mi történik, ha egy oldalon mindkét kapcsoló zár?", "b0 b1"], ["Mi szabja meg az irányt és a sebességet?", "c0 c1"]], w: 340, h: 400, wires: true,
      task: "Rajzold fel a H-hidat a motorral, a táppal és a földdel, olyan állásban, amikor a motor forog!",
      parts: [OPEN, CLOSED, MOT, P.supply, P.ground, P.resistor, P.capacitor, P.ac, P.voltmeter,
        D.label("a0", "két felső zárva: fékez"), D.label("a1", "két felső zárva: rövidzár"), D.label("b0", "egy oldalon mindkettő: rövidzár"), D.label("b1", "egy oldalon mindkettő: fékez"), D.label("c0", "irány: átló, sebesség: PWM"), D.label("c1", "irány: PWM, sebesség: átló")],
      check: function (b) {
        b.foreign({ resistor: "Ellenállás nem kell: csak veszteséget okozna.", capacitor: "Kondenzátor nem része a hídnak.", ac: "A híd egyenfeszültségű tápról megy.", voltmeter: "Műszer nem kell a hídba." });
        b.choice("a0", { a1: "A felső két kapcsoló a motor két kapcsát köti össze: a forgó motor fékez, a táp nincs rövidre zárva." }, "Hiányzik, mi történik, ha a két felső kapcsoló zár.");
        b.choice("b0", { b1: "Egy oldal két kapcsolója a tápot köti a földhöz: ez tiltott." }, "Hiányzik, mi történik, ha egy oldalon mindkettő zár.");
        b.choice("c0", { c1: "Az átló az áram irányát, a kitöltési tényező az átlagfeszültséget állítja." }, "Hiányzik, mi szabja meg az irányt és a sebességet.");
        var m = b.one("motor", "Hiányzik, amit a híd hajt."), v = b.one("supply", "Hiányzik a táp."), g = b.one("ground", "Hiányzik a föld."), K = b.all("open").concat(b.all("closed"));
        for (var i = K.length; i < 4; i++) b.issue("missing", "A hídhoz négy kapcsoló kell."); K.slice(4).forEach(function (p) { b.issue("extra", "Négy kapcsoló elég.", p); }); K = K.slice(0, 4);
        if (!m || !v || !g || K.length < 4) return; if (!b.wires.length) { b.issue("wire", "Az elemek nincsenek összekötve."); return; }
        var n = b.nets(), V = n(v.term[0]), G = n(g.term[0]), X = n(m.term[0]), Y = n(m.term[1]), at = {}, bad = [];
        if (V === G) { b.issue("wire", "A táp rövidre van zárva a földdel.", v, g); return; } if (X === Y) { b.issue("wire", "A motor két kapcsa össze van kötve.", m); return; }
        if ([X, Y].some(function (q) { return q === V || q === G; })) { b.issue("wire", "A motor nem a két oldal közepe között van: kapcsolón át jut a táphoz és a földhöz.", m); return; }
        K.forEach(function (k) { var e = [n(k.term[0]), n(k.term[1])], hit = [["VX", V, X], ["VY", V, Y], ["XG", X, G], ["YG", Y, G]].filter(function (q) { return (e[0] === q[1] && e[1] === q[2]) || (e[0] === q[2] && e[1] === q[1]); })[0]; if (hit && !at[hit[0]]) at[hit[0]] = k; else bad.push(k); });
        if (bad.length) { b.issue.apply(null, ["wire", "Mindkét motorkapocs egy-egy kapcsolóval a tápra és a földre is köthető: négy ág van."].concat(bad)); return; }
        var on = Object.keys(at).filter(function (k) { return at[k].t === "closed"; }).sort().join("+");
        if (on === "VX+YG" || on === "VY+XG") return;
        var C = K.filter(function (k) { return k.t === "closed"; });
        b.issue.apply(null, ["wrong", /VX.*XG|VY.*YG/.test(on) ? "Egy oldalon mindkét kapcsoló zárva van: rövidre zárod a tápot." : on === "VX+VY" || on === "XG+YG" ? "Így a motor két kapcsa össze van kötve: fékez, nem forog." : "A forgáshoz egy átló két kapcsolója zár, a másik kettő nyitva van."].concat(C.length ? C : K));
      },
      solution: { p: S([["v", 170, 30, "supply"], ["a", 80, 100, "closed", 90], ["b", 260, 100, "open", 90], ["m", 170, 160, "motor"], ["c", 80, 220, "open", 90], ["d", 260, 220, "closed", 90], ["g", 170, 290, "ground"], ["l1", 170, 325, "a0"], ["l2", 170, 353, "b0"], ["l3", 170, 381, "c0"]]), w: W([["v.a", "a.a"], ["v.a", "b.a"], ["a.b", "c.a"], ["b.b", "d.a"], ["m.a", "a.b"], ["m.b", "b.b"], ["c.b", "g.a"], ["d.b", "g.a"]]) },
      say: ["Egy átló zárva: a motor forog; a másik átló: ellenkező irányba.", "Két felső vagy két alsó zárva: fékez, mert a forgó motor generátorként hajt áramot.", "Egy oldalon mindkettő zárva: rövidzár, ezért váltáskor holtidő kell.", "A tekercs áramát a szabadonfutó dióda vezeti tovább."]
    };

    // ---- 4. PWM; one period is 60 units, rising edges at -90, -30, 30
    function pwm(id, duty, per, top) {
      return { id: id, duty: duty, name: "jel", mag: [[0, 0, "col", "x"]].concat([-90, -30, 30, 90].reduce(function (a, x) { return a.concat([[x, 0, "-e", "x", 60], [x + per * duty, 0, "-e", "x", 60]]); }, [])), g: "part", w: 200, h: 44, vw: 200, rots: [0], solid: true, draw: function () { var p = ["-98,16"]; for (var x = -90; x < 89; x += per) { var e = x + per * duty; p.push(x + ",16", x + "," + top, e + "," + top, e + ",16"); } p.push("98,16"); return L("-98,16 98,16", "var(--border)", 1.5) + L(p.join(" "), TX, 2.5); } };
    }
    function span(id, s, w) { return { id: id, name: "nyíl: " + s, mag: [[-w / 2, 0, "+e", "x"]], g: "arrow", w: w, h: 30, vw: 60, rots: [0], draw: function () { var h = w / 2; return L(-h + ",-6 " + h + ",-6", "var(--sig2)", 2) + L(-h + 5 + ",-10 " + -h + ",-6 " + (5 - h) + ",-2", "var(--sig2)", 2) + L(h - 5 + ",-10 " + h + ",-6 " + (h - 5) + ",-2", "var(--sig2)", 2) + T(0, 11, s, BO + ";fill:var(--sig2)"); } }; }
    var pw = {
      id: "pwm", title: "PWM-jel",
      names: {"p75": "jel: a periódus háromnegyedében magas", "p50": "jel: a periódus felében magas", "p25": "jel: a periódus negyedében magas", "pf": "jel: kétszer olyan sűrű impulzusok", "pa": "jel: fele olyan magas impulzusok", "d": "hosszabb nyíl: d", "dx": "rövid nyíl: d", "T": "leghosszabb nyíl: T"},
      notes: [["Mi állandó, és mi változik?", "s0 s1"]], w: 340, h: 390,
      task: "Egy 12 V-os tápról PWM-mel hajtott motor jelét rajzold fel egymás alá 75, 50 és 25 %-os kitöltésnél! Írd mindegyik mellé a kitöltést és az átlagfeszültséget! Jelöld a legfelső jel alatt a bekapcsolt időt és a periódust!",
      parts: [pwm("p75", 0.75, 60, -16), pwm("p50", 0.5, 60, -16), pwm("p25", 0.25, 60, -16), pwm("pf", 0.5, 30, -16), pwm("pa", 0.5, 60, 0), span("d", "d", 45), span("T", "T", 60), span("dx", "d", 15),
        D.label("k75", "75 %"), D.label("k50", "50 %"), D.label("k25", "25 %"), D.label("u9", "9 V"), D.label("u6", "6 V"), D.label("u3", "3 V"), D.label("u12", "12 V"), D.label("s0", "T állandó, d változik"), D.label("s1", "d állandó, T változik")],
      check: function (b) {
        b.foreign({ pf: "Itt a periódus is más. A PWM-nél a periódusidő állandó.", pa: "Itt a jel magassága változott. A PWM a teljes tápfeszültséget kapcsolja ki-be.", u12: "12 V átlag csak 100 %-os kitöltésnél lenne.", dx: "A d a bekapcsolt idő, nem a szünet." });
        b.choice("s0", { s1: "Az információt a d/T arány hordozza, állandó periódus mellett." }, "Hiányzik, mi állandó és mi változik.");
        var R = {}; ["p75", "p50", "p25"].forEach(function (k) { R[k] = b.one(k, "Hiányzik az egyik jel."); });
        b.tags([["k75", "p75", "75 %: a periódus háromnegyedében van bekapcsolva."], ["k50", "p50", "50 %: a periódus felében van bekapcsolva."], ["k25", "p25", "25 %: a periódus negyedében van bekapcsolva."]], "Hiányzik az egyik kitöltési tényező.");
        b.tags([["u9", "p75", "Az átlag a táp d/T-szerese: 12 V · 0,75 = 9 V."], ["u6", "p50", "Az átlag a táp d/T-szerese: 12 V · 0,5 = 6 V."], ["u3", "p25", "Az átlag a táp d/T-szerese: 12 V · 0,25 = 3 V."]], "Hiányzik az egyik átlagfeszültség.");
        var all = ["p75", "p50", "p25"].map(function (k) { return R[k]; }).filter(Boolean); if (all.length === 3 && all.some(function (p) { return Math.abs(p.x - all[0].x) > 5; })) b.issue("place", "A jelek pontosan egymás alatt legyenek, hogy a közös periódus látszódjon.");
        var t = R.p75, d = b.one("d", "Hiányzik a bekapcsolt idő jelölése."), q = b.one("T", "Hiányzik a periódus jelölése."); if (!t) return;
        function edge(x, off) { return [-90, -30, 30, 90].some(function (r) { return Math.abs(t.x + r + off - x) <= 7; }); }
        if (d && b.at(d, t, all) && !edge(d.x - 22.5, 0)) b.issue("place", "A d a felfutó éltől a lefutó élig tart.", d);
        if (d && !b.at(d, t, all)) b.issue("place", "Ez a d a 75 %-os jelhez tartozik: ott ilyen hosszú a bekapcsolt idő.", d);
        if (q && !edge(q.x - 30, 0) && !edge(q.x - 30, 45)) b.issue("place", "A T egy teljes periódus: felfutó éltől a következő felfutó élig tart.", q);
      },
      solution: { p: S([["a", 120, 50, "p75"], ["b", 120, 150, "p50"], ["c", 120, 230, "p25"], ["d", 53, 92, "d"], ["q", 120, 92, "T"], ["k1", 265, 50, "k75"], ["k2", 265, 150, "k50"], ["k3", 265, 230, "k25"], ["u1", 310, 50, "u9"], ["u2", 310, 150, "u6"], ["u3", 310, 230, "u3"], ["s", 170, 310, "s0"]]), w: [] },
      say: ["Állandó periódus (T), változó bekapcsolt idő (d); a kitöltési tényező d/T.", "A motorra jutó átlagfeszültség a táp d/T-szerese.", "A tekercs induktivitása és a forgórész tehetetlensége simítja ki a kapcsolgatást.", "Az irányt a H-híd átlója, a sebességet a kitöltés adja."]
    };
    return [model, resp, bridge, pw];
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
    function sim(D) { var o = [], x = 0, v = 0, w = 6.2, dt = 6 / 240 / 20, k, i; for (k = 0; k <= 240; k++) { o.push(x); for (i = 0; i < 20; i++) { v += (w * w * (1 - x) - 2 * D * w * v) * dt; x += v * dt; } } return o; }
    var SM = [["gyenge fék: leng", sim(0.09), "var(--bad)"], ["pont jó: gyors és nyugodt", sim(1), "var(--good)"], ["túl erős fék: lassú", sim(4.2), "var(--sig2)"]];
    function spring(x0, x1, y, col) { var P = [[x0, y], [x0 + 8, y]], n = 9, i, w = x1 - x0 - 16; for (i = 0; i <= n; i++) P.push([x0 + 8 + w * (i + 0.5) / (n + 1), y + (i % 2 ? 7 : -7)]); P.push([x1 - 8, y], [x1, y]); return L(P, col || K.ELE, 2.2); }
    function wheel(x, y, r, a, col, sp) { var o = K.C(x, y, r, col, "var(--surface)", 3), i; for (i = 0; i < 3; i++) o += L([[x + (r - 4) * Math.cos(a + i * 2 * PI / 3), y + (r - 4) * Math.sin(a + i * 2 * PI / 3)], [x, y]], col, 3); return o + K.C(x, y, 5, col, col); }
    function arc(x, y, r, dir, col) { return dir ? '<path d="M' + K.f1(x - r * 0.7) + " " + K.f1(y - r * 0.7) + " A" + r + " " + r + " 0 0 1 " + K.f1(x + r * 0.7) + " " + K.f1(y - r * 0.7) + '" style="fill:none;stroke:' + col + ';stroke-width:3"/>' + K.HEAD(K.f1(x + dir * (r * 0.7 + 3)), K.f1(y - r * 0.7 + 5), "d", col) : ""; }
    function ch(x, y) { return [[x, y - 30], [x, y - 13], [x - 16, y - 13], [x - 16, y + 13], [x, y + 13], [x, y + 30]]; }
    return {
      spring: { h: 266, secs: 11, still: 0.3, label: "Rugós, fékezett tömeg három csillapítással: gyenge féknél leng, jónál gyorsan beáll, túl erősnél lassan ér oda.",
        steps: [[0, "Elengedjük mindhármat. A rugó húzza őket a cél felé."], [0.14, "Fent túlszalad, visszajön, megint túl. Középen már a célnál áll. Lent még úton van."], [0.6, "Lent is odaért, fent még mindig rezeg. A középső a kritikus csillapítás: ezt keressük."]],
        draw: function (u) {
          var k = Math.round(K.clamp((u - 0.02) / 0.9, 0, 1) * 240), o = "";
          SM.forEach(function (m, i) { var y = 48 + i * 84, x = 90 + 128 * m[1][k]; o += L([[12, y - 22], [12, y + 24]], K.ON, 4) + L([[12, y + 24], [330, y + 24]], K.OFF, 1.5) + L([[218, y - 28], [218, y + 24]], K.HI, 2, "stroke-dasharray:5 4;") + spring(14, x - 22, y - 8) + L([[14, y + 10], [(14 + x) / 2 - 20, y + 10]], K.LO, 2.2) + K.R((14 + x) / 2 - 20, y + 3, 24, 14, K.LO, "var(--bg)", 2, 2.2) + L([[(14 + x) / 2 - 6, y + 10], [x - 22, y + 10]], K.LO, 2.2) + L([[(14 + x) / 2 - 6, y + 5], [(14 + x) / 2 - 6, y + 15]], K.LO, 2.5) + K.R(x - 22, y - 20, 44, 44, m[2], "var(--surface)", 5, 3) + T(x, y + 7, "m", K.fc(m[2]) + "font-size:16px;") + T(20, y - 24, m[0], K.fc(m[2]), "start"); });
          return o + T(218, 262, "cél", K.fc(K.HI));
        } },
      friction: { h: 246, secs: 13, still: 0.62, label: "Súrlódás: a PD-szabályozóval a tömeg megáll a cél előtt, a PID I tagja addig növeli az erőt, míg eléri.",
        steps: [[0, "Mindkettő elindul a cél felé, és ahogy közeledik, a rugó egyre gyengébben húzza."], [0.24, "Megálltak a cél előtt. A kis erő nem győzi le a tapadást. Fent ez így is marad."], [0.36, "Lent az I tag gyűjti a hibát: a nyíl egyre hosszabb, pedig a tömeg áll."], [0.72, "Átlépte a határt: megindul, és eléri a célt."]],
        draw: function (u) {
          var o = "", st = 0.78; [["PD", 0], ["PID", 1]].forEach(function (r) {
            var y = 62 + r[1] * 108, go = K.ease(K.clamp(u / 0.24, 0, 1)) * st, p = go + (r[1] ? (1 - st) * K.ramp(u, 0.72, 0.8) : 0), x = 60 + 190 * p, f = u < 0.24 ? 1.5 * (1 - go) + 0.05 : 0.33, lim = 0.78; if (r[1]) f = u < 0.24 ? f : u < 0.72 ? 0.33 + 0.47 * K.clamp((u - 0.36) / 0.36, 0, 1) : u < 0.8 ? 0.8 : 0.4; f = Math.min(f, 1.2);
            o += T(8, y - 40, r[0], K.B + "font-size:16px;", "start") + L([[20, y + 20], [330, y + 20]], K.ON, 3); for (var i = 0; i < 20; i++) o += L([[24 + i * 16, y + 28], [30 + i * 16, y + 21]], K.OFF, 1.5);
            o += L([[250, y - 38], [250, y + 20]], K.HI, 2, "stroke-dasharray:5 4;") + K.R(x - 20, y - 20, 40, 38, r[1] && u > 0.8 ? K.HI : K.ELE, "var(--surface)", 5, 3) + T(250, y - 44, "cél", K.fc(K.HI));
            o += L([[x, y - 2], [x + 14 + 56 * f, y - 2]], K.LO, 5) + K.HEAD(K.f1(x + 22 + 56 * f), y - 2, "r", K.LO);
            if (u > 0.24) o += T(8, y + 46, r[1] ? (u > 0.8 ? "elérte a célt" : u > 0.72 ? "megindul!" : u > 0.36 ? "az I tag gyűjt, nő az erő" : "áll") : "áll, és állva is marad", K.fc(r[1] ? (u > 0.72 ? K.HI : K.LO) : K.BAD), "start");
            o += K.R(212, y + 36, 118, 11, K.OFF, null, 5, 1.5) + K.R(212, y + 36, 118 * Math.min(1, f), 11, K.LO, K.LO, 5, 1) + L([[212 + 118 * lim, y + 31], [212 + 118 * lim, y + 52]], K.BAD, 3);
          }); return o + T(330, 238, "erő és a tapadás határa", K.MUT + "font-size:12px;", "end");
        } },
      field: { h: 226, secs: 14, still: 0.4, label: "Forgó mágneses mező: a léptetőmotor lépésenként, a szinkronmotor együtt, az aszinkronmotor kissé lemaradva követi.",
        steps: [[0, "Léptető: a mező ugrik egyet, a forgórész utánaugrik, és ott megáll. Lépésről lépésre."], [0.34, "Kefe nélküli (szinkron): a mező egyenletesen forog, a mágnes pontosan vele együtt."], [0.67, "Aszinkron: a forgórész mindig kicsit lemarad. Éppen ez a lemaradás, a szlip kelt benne áramot."]],
        draw: function (u, s) {
          var o = "", hl = u < 0.34 ? 0 : u < 0.67 ? 1 : 2; [["léptető", "ugrik"], ["szinkron", "együtt fut"], ["aszinkron", "lemarad"]].forEach(function (m, i) {
            var x = 60 + i * 110, y = 104, a, b, on = i === hl; if (i === 0) { var q = s / 0.8, k = Math.floor(q), f = q - k; a = k * PI / 4; b = (k - 1) * PI / 4 + PI / 4 * (1 - Math.exp(-f * 7) * Math.cos(f * 16)); } else { a = s * 1.7; b = i === 1 ? a : s * 1.7 * 0.88; } a -= PI / 2; b -= PI / 2;
            o += K.C(x, y, 47, on ? K.ON : K.OFF, "var(--surface)", on ? 3.5 : 2) + K.C(x, y, 33, "var(--border)", "var(--bg)", 1.5);
            for (var j = 0; j < (i ? 6 : 8); j++) { var c = j * 2 * PI / (i ? 6 : 8) - PI / 2, near = Math.cos(c - a) > (i ? 0.8 : 0.95); o += K.C(x + 40 * Math.cos(c), y + 40 * Math.sin(c), 5, near ? K.CUR : K.OFF, near ? K.CUR : "var(--bg)", 1.8); }
            o += L([[x + 12 * Math.cos(a), y + 12 * Math.sin(a)], [x + 58 * Math.cos(a), y + 58 * Math.sin(a)]], K.CUR, 3) + '<g transform="rotate(' + K.f1(a * 180 / PI) + " " + K.f1(x + 60 * Math.cos(a)) + " " + K.f1(y + 60 * Math.sin(a)) + ')">' + K.HEAD(K.f1(x + 60 * Math.cos(a)), K.f1(y + 60 * Math.sin(a)), "r", K.CUR) + "</g>";
            if (i < 2) o += L([[x, y], [x + 26 * Math.cos(b), y + 26 * Math.sin(b)]], K.BAD, 13) + L([[x, y], [x - 26 * Math.cos(b), y - 26 * Math.sin(b)]], K.ELE, 13); else { o += K.C(x, y, 24, K.ELE, "none", 3); for (j = 0; j < 6; j++) o += K.DOT(x + 24 * Math.cos(b + j * PI / 3), y + 24 * Math.sin(b + j * PI / 3), j ? K.ELE : K.BAD, j ? 4 : 6); }
            o += T(x, 24, m[0], on ? K.fc(K.HI) + "font-size:15px;" : K.B) + T(x, 184, m[1], on ? K.B : K.MUT);
          }); return o + T(170, 216, "narancs: az állórész mezeje", K.fc(K.CUR));
        } },
      bridge: { h: 288, secs: 16, still: 0.15, label: "H-híd tranzisztorokkal: A és D vezet, a motor jobbra forog; B és C vezet, balra; C és D összekötve fékez; A és C együtt rövidzár.",
        steps: [[0, "A és D vezet. Az áram balról jobbra megy át a motoron, a motor az egyik irányba forog."], [0.3, "Átváltás: most B és C vezet. Az áram megfordul a motoron, és a motor is."], [0.6, "C és D vezet: a motor két kapcsa össze van kötve. A forgó motor saját árama lefékezi."], [0.8, "A és C együtt: rövidzár! Az áram a motort kikerülve rohan át. Ezt a vezérlés sosem engedheti."]],
        draw: function (u, s) {
          var m = u < 0.27 ? 1 : u < 0.31 ? 0 : u < 0.58 ? 2 : u < 0.62 ? 0 : u < 0.8 ? 3 : 4, xl = 96, xr = 262, yt = 66, yb = 178, on = { A: m === 1 || m === 4, B: m === 2, C: m === 2 || m === 3 || m === 4, D: m === 1 || m === 3 }, o = "", c4 = K.BAD, a, t = u * 16, br = K.clamp((u - 0.6) / 0.14, 0, 1);
          a = u < 0.31 ? t * 5 : u < 0.6 ? -(t - 4.96) * 5 : -(4.64 * 5) - (t - 9.6) * 5 * (1 - br * 0.5) * (br < 1 ? 1 : 0) - (br >= 1 ? 2.24 * 2.5 : 0);
          o += L([[xl, 20], [xr, 20]], K.ON, 3) + T(170, 14, "táp +", K.B) + L([[xl, 20], [xl, 36]]) + L([[xr, 20], [xr, 36]]) + L([[xl, 96], [xl, 148]]) + L([[xr, 96], [xr, 148]]) + L([[xl, 122], [xr, 122]]) + L([[xl, 208], [xl, 226], [xr, 226], [xr, 208]]) + K.GND(179, 226);
          [["A", xl, yt], ["B", xr, yt], ["C", xl, yb], ["D", xr, yb]].forEach(function (q) { var bad = m === 4 && on[q[0]]; o += K.NFET(q[1], q[2], on[q[0]], bad ? K.BAD : undefined) + T(q[1] + 14, q[2] + 5, q[0], K.fc(bad ? K.BAD : on[q[0]] ? K.HI : K.OFF) + "font-size:18px;", "start"); });
          var P1 = [[xl, 20]].concat(ch(xl, yt), [[xl, 122], [xr, 122]], ch(xr, yb), [[xr, 226], [179, 226]]), P2 = [[xr, 20]].concat(ch(xr, yt), [[xr, 122], [xl, 122]], ch(xl, yb), [[xl, 226], [179, 226]]), P3 = [[xl, 122], [xr, 122]].concat(ch(xr, yb), [[xr, 226], [xl, 226]], ch(xl, yb).reverse(), [[xl, 122]]), P4 = [[xl, 20]].concat(ch(xl, yt), ch(xl, yb), [[xl, 226], [179, 226]]);
          if (m === 1) o += K.FLOW(P1, s, { v: 60 }); if (m === 2) o += K.FLOW(P2, s, { v: 60 }); if (m === 3 && br < 1) o += K.FLOW(P3, s, { v: 50, k: 1 - br }); if (m === 4) o += K.FLOW(P4, s, { v: 210, r: 5, gap: 13, col: K.BAD });
          o += wheel(179, 122, 25, a, m === 1 || m === 2 ? K.ELE : K.ON) + arc(179, 122, 36, m === 1 ? 1 : m === 2 ? -1 : 0, K.ELE);
          return o + T(170, 268, m === 1 ? "A + D: egyik irány" : m === 2 ? "B + C: másik irány" : m === 3 ? "C + D: fék" : m === 4 ? "A + C: rövidzár, TILOS!" : "váltás: egy pillanatra mind zár", K.fc(m === 4 ? K.BAD : m ? K.HI : K.ON) + "font-size:16px;");
        } },
      pwm: { h: 246, secs: 14, still: 0.5, label: "PWM: minél hosszabb a bekapcsolt szakasz, annál nagyobb az átlagfeszültség, és annál gyorsabban forog a motor.",
        steps: [[0, "25 % kitöltés: rövid lökések. Átlagosan 3 V, a motor lassan forog."], [0.34, "50 %: az idő felében be van kapcsolva. Átlagosan 6 V."], [0.67, "75 %: alig van szünet. Átlagosan 9 V, gyors forgás. A periódus végig ugyanaz maradt."]],
        draw: function (u, s) {
          var i = u < 0.34 ? 0 : u < 0.67 ? 1 : 2, d = [0.25, 0.5, 0.75][i], per = 46, x0 = 40, W = 290, A = [], pr = null, k, ph = s * 30, o = "", Y = function (v) { return 86 - v * 54; }, t = u * 14, an = 1.6 * t * [1, 2, 3][i] + [0, -1.6 * 4.76, -1.6 * 4.76 - 1.6 * 9.38][i], I = [], cur = 0;
          for (k = 0; k <= W; k++) { var q = (((k + ph) % per) + per) % per < per * d ? 1 : 0; if (pr !== null && q !== pr) A.push([x0 + k, Y(pr)]); A.push([x0 + k, Y(q)]); pr = q; }
          cur = d; for (k = -120; k <= W; k++) { q = (((k + ph) % per) + per) % per < per * d ? 1 : 0; cur += (q - cur) * 0.022; if (k >= 0) I.push([x0 + k, 156 - cur * 46]); }
          o += L([[x0, 86], [x0 + W, 86]], K.OFF, 1.2) + L(A, K.ELE, 2.5) + L([[x0, Y(d)], [x0 + W, Y(d)]], K.HI, 2.5, "stroke-dasharray:7 5;") + T(34, 38, "12 V", K.MUT, "end") + T(34, 91, "0", K.MUT, "end") + T(x0, 20, "a motor feszültsége", K.fc(K.ELE), "start") + T(x0 + W, 20, "átlag: " + 12 * d + " V", K.fc(K.HI), "end");
          o += L([[x0, 156], [x0 + W, 156]], K.OFF, 1.2) + L(I, K.CUR, 3) + T(x0, 106, "a motor árama: kisimul", K.fc(K.CUR), "start");
          return o + wheel(84, 204, 27, an, K.ON) + T(128, 198, "kitöltés: " + d * 100 + " %", K.B + "font-size:17px;", "start") + T(128, 220, ["lassan forog", "közepesen", "gyorsan forog"][i], K.fc(K.HI), "start");
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["17"] = {
    id: "17",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-feladat", level: "alap", src: "A2; B1; B2; C1",
        title: "A robot, amelyik kávét tölt",
        html:
          STORY(`<p>Egy robotkar kávét visz a poharadhoz. Gyorsan odalendül, <strong>túlszalad</strong>, visszajön, megint túl, és közben a kávé fele az asztalon van. A főnök dühös. Finomabban hajtod: most meg <strong>két centivel a pohár előtt megáll</strong>, és oda önti.</p><p>Hogyan lehet elérni, hogy gyors is legyen, ne is lengjen, és pont a pohárnál álljon meg? Ez az egész tétel.</p>`) +
          `<h3>A csukló feladata</h3>` +
          "<p>A robotkar merev darabokból áll, köztük <strong>csuklókkal</strong>. A csukló a gép ízülete: elfordul, vagy egyenesen csúszik. A feladata egyszerűen hangzik: <strong>menjen a megadott helyzetbe, és maradjon ott.</strong></p>" +
          FIG_GOAL +
          "<p>A <strong>hiba</strong> az, ami még hátravan:</p>" + "<div class='eq' role='math' aria-label='hiba egyenlő cél mínusz tényleges helyzet'>hiba = cél − tényleges helyzet</div><ul class='eq-parts'><li><strong>hiba</strong>: ennyi van még hátra</li><li><strong>cél</strong>: ahová a csuklónak mennie kell</li><li><strong>tényleges helyzet</strong>: ahol most áll, ezt az útmérő méri</li></ul>" +
          "<p>A csuklót egy <strong>szabályozó</strong> irányítja. Ez egy program, amely ezt a kört ismétli:</p>" +
          "<ol><li>megméri, hol áll a csukló,</li><li>kiszámolja a hibát,</li><li>megmondja a motornak, merre és mekkora erővel hajtson.</li></ol>" +
          "<p>Három követelmény van: a mozgás legyen <strong>gyors</strong>, <strong>pontos</strong> és <strong>stabil</strong>, vagyis ne kezdjen el egyre jobban lengeni.</p>" +
          "<p>Ez nehezebb, mint amilyennek látszik. A karnak tömege van, tehát lendülete is: ha teljes erővel hajtjuk a célig, túlszalad rajta. Ha óvatosan toljuk, a súrlódás megállíthatja a cél előtt.</p>" +
          "<p>Az egész témát egyetlen képpel fogjuk megérteni: a csuklót úgy képzeljük el, mint egy <strong>rugóra kötött, fékezett tömeget</strong>.</p>" +
          THINK(`A kar 90 fokon áll, a cél 60 fok. Mennyi a hiba, és mit jelent az előjele?`, `60 − 90 = <strong>−30 fok</strong>. A mínusz azt jelenti, hogy <strong>visszafelé</strong> kell hajtani.`) +
          SAY(`A robotcsukló feladata, hogy a megadott helyzetbe menjen, és ott maradjon. A szabályozó újra és újra megméri a helyzetet, kiszámolja a hibát, vagyis a cél és a tényleges helyzet különbségét, és ez alapján hajtja a motort. Követelmény, hogy gyors, pontos és stabil legyen.`),
        keyPoints: ["A csukló feladata: a megadott helyzetbe menni és ott maradni.", "Hiba = cél − tényleges helyzet.", "A szabályozó méri a helyzetet, kiszámolja a hibát, és hajtja a motort, újra és újra.", "Követelmény: gyors, pontos, stabil."]
      },
      {
        id: "alap-rugo-csillapito", level: "alap", src: "B1; B2; H24",
        title: "Az ajtócsukó titka: rugó és fék",
        html:
          STORY(`Egy irodaajtót kinyitsz, és elengeded. Ha rossz a csukója, <strong>becsapódik</strong>. Vagy ide-oda leng, mint a kocsmaajtó a westernfilmekben. A jó viszont szépen, gyorsan, hang nélkül becsukódik. Mi van benne, ami a rosszban nincs?`) +
          "<h3>A lengőajtó</h3>" +
          "<p>Sok bejárati ajtón van ajtócsukó. Kinyitod, elengeded, és magától becsukódik. Két alkatrész dolgozik benne:</p>" +
          "<ul><li>A <strong>rugó</strong> a csukott állás felé húzza az ajtót. Minél nagyobbra nyitod, annál erősebben húz.</li>" +
          "<li>A <strong>csillapító</strong> fékezi a mozgást. Minél gyorsabban mozog az ajtó, annál erősebben fékez. Ha az ajtó áll, nem csinál semmit.</li></ul>" +
          FIG_DOOR +
          "<h3>A robotcsukló egyszerűsített dinamikai modellje</h3>" +
          "<p>A <strong>dinamika</strong> azt írja le, hogyan mozog egy test az erők hatására. A robotcsuklóra ugyanezt a képet használjuk: egy tömeg rugóval és csillapítóval van a falhoz kötve.</p>" +
          FIG_MODEL +
          "<p>Egyszerűsített a modell, mert egyszerre egy csuklót nézünk, a többi hatása nélkül.</p>" +
          "<h3>Mi köze ehhez a szabályozónak?</h3>" +
          "<p>A robotban nincs igazi rugó. A program számol úgy, mintha volna, a motor pedig kifejti a kiszámolt erőt. A szabályozó részeit <strong>tagoknak</strong> hívjuk:</p>" +
          "<ul><li><strong>P tag</strong> (arányos) = a <strong>rugó</strong>. Nagy hibánál erősen, kicsinél gyengén húz a cél felé.</li>" +
          "<li><strong>D tag</strong> (differenciáló) = a <strong>csillapító</strong>. A mozgás ellen fékez.</li></ul>" +
          "<p>A kettő együtt a <strong>PD-szabályozó</strong>. Az ajtócsukó is ilyen, állandó céllal: a cél mindig a csukott állás. A robotnál a célt a program adja, és menet közben is változhat.</p>" +
          LOOP("spring", `Három egyforma tömeg és rugó, csak a fék erőssége más. A szaggatott vonal a cél.`) +
          TRY(`Most te állítsd! A tömeg fölötti nyilak a két erőt mutatják.`) +
          THINK(`A kocsmaajtóban melyik alkatrész hiányzik?`, `A <strong>csillapító</strong>. Rugója van, ezért visszajön, de semmi sem fékezi, ezért leng. A robotnál ez a D tag hiánya.`) +
          SAY(`A robotcsuklót egyszerűsítve rugóra kötött, fékezett tömegnek képzeljük. A rugó szerepét a szabályozó P tagja játssza: a hibával arányosan húz a cél felé. A csillapítóét a D tag: a sebességgel arányosan fékez. A kettő együtt a PD-szabályozó.`),
        widget: simWidget(0),
        keyPoints: ["Modell: tömeg, rugó és csillapító, egyszerre egy csukló.", "P tag = rugó: a hibával arányosan húz a cél felé.", "D tag = csillapító: a sebességgel arányosan fékez.", "Kevés csillapítás: leng. Sok: lassú. Jó beállítás: gyors, és nem leng."]
      },
      {
        id: "alap-energia-surlodas", level: "alap", src: "B2; B4; R12; H25",
        title: "Miért leng, és miért áll meg túl korán?",
        html:
          STORY(`Két bajunk volt a kávéval. Az egyik: túllendül. A másik: megáll a pohár előtt. Az elsőnek az <strong>energia</strong> az oka, a másodiknak a <strong>súrlódás</strong>. Nézzük sorban.`) +
          "<h3>Energetikai viszonyok: miért leng, és mitől áll meg?</h3>" +
          "<p>Az energia itt két alakban van jelen:</p>" +
          "<ul><li><strong>helyzeti energia</strong>: a megfeszített rugóban tárolt energia,</li><li><strong>mozgási energia</strong>: a mozgó tömeg energiája.</li></ul>" +
          FIG_SWAP +
          "<p>A célnál a rugó már laza, de a tömeg éppen ott a leggyorsabb. Nem tud megállni, túlfut. Csillapítás nélkül ez vég nélkül ismétlődik.</p>" +
          "<p>A <strong>csillapító energiát vesz el</strong> a mozgó tömegtől, és hővé alakítja. Ettől hal el a lengés.</p>" +
          "<h3>A száraz súrlódás hatása</h3>" +
          "<p>A <strong>száraz súrlódás</strong> az egymáson csúszó, kenetlen felületek közti ellenállás. Tolj egy könyvet az asztalon: egy darabig hiába nyomod, csak egy bizonyos erő fölött indul meg.</p>" +
          "<p>A csuklóban ez bajt okoz. A célhoz közel a hiba kicsi, ezért a rugó is csak gyengén húz. Ha ez az erő nem győzi le a súrlódást, a tömeg <strong>megáll a cél előtt</strong>. Ami megmarad, az a <strong>maradó hiba</strong>.</p>" +
          `<h3>Hogyan küszöböljük ki? Az I taggal</h3><p>Emlékszel a beragadt fiókra? Húzod. Nem mozdul. Húzod <strong>egyre erősebben</strong>. És egyszer csak enged. Az I tag ilyen türelmes:</p>` +
          LOOP("friction", `Fent PD, lent PID, mindkettő súrlódással. A nyíl a szabályozó összes ereje, a piros sáv a tapadás határa.`) +
          "<p>Az <strong>I tag</strong> (integráló) összegyűjti a hibát. Olyan, mint egy türelmes ember a beragadt fióknál: amíg nem mozdul, egyre erősebben húzza. Ha a hiba kicsi, de nem tűnik el, az I tag ereje akkor is folyamatosan nő, míg a tömeg meg nem indul.</p>" +
          FIG_FRIC +
          "<p>A P tag, az I tag és a D tag együtt a <strong>PID-szabályozó</strong>. Az I tagnak ára van: ha túl erős, lengésbe viszi a csuklót.</p>" +
          THINK(`Miért nem segít a D tag a beragadt karon?`, `Mert a D csak a <strong>mozgást</strong> látja. Ha a kar áll, a sebessége nulla, a D tag is nullát mond.`) +
          SAY(`Lengéskor a rugó helyzeti energiája és a tömeg mozgási energiája alakul egymásba, a csillapító energiát von el, ettől hal el a lengés. Száraz súrlódásnál a PD-szabályozó megállhat a cél előtt, mert a kis rugóerő nem győzi le a súrlódást. Az I tag összegyűjti a hibát, és addig növeli az erőt, míg a tömeg meg nem indul.`),
        keyPoints: ["Lengéskor a helyzeti és a mozgási energia egymásba alakul.", "A csillapító energiát von el, ezért hal el a lengés.", "Száraz súrlódásnál a PD-szabályozó megállhat a cél előtt: maradó hiba.", "Az I tag gyűjti a hibát, az ereje addig nő, míg le nem győzi a súrlódást."]
      },
      {
        id: "alap-hajtas", level: "alap", src: "C1; C2; C6",
        title: "Ki játssza el a rugót? A valódi alkatrészek",
        html:
          STORY(`Szétszeded a robotkart, és keresed a rugót. <strong>Nincs benne.</strong> Csak egy motor, egy hajtómű, egy mérő és egy kis számítógép. Ők együtt <strong>úgy tesznek</strong>, mintha lenne ott rugó és fék.`) +
          "<p>A rugó és a csillapító csak a fejünkben létezik. A valóságban ezek a részek játsszák el a szerepüket:</p>" + FIG_CHAIN +
          "<ul><li>A <strong>vezérlő</strong> egy kis számítógép, ezen fut a szabályozó.</li>" +
          "<li>A <strong>teljesítményelektronika</strong> a vezérlő gyenge jeléből a motornak elég nagy áramot kapcsol.</li>" +
          "<li>A <strong>motor</strong> forgat. Gyorsan forog, a kar viszont lassan mozog.</li>" +
          "<li>A <strong>hajtómű</strong> ezért lassít, és közben megnöveli a forgatóerőt. Ennek mértéke az <strong>áttétel</strong>.</li>" +
          "<li>Az <strong>útmérő</strong> megméri, hol áll a csukló.</li></ul>" +
          "<h3>Milyen motorok jöhetnek szóba?</h3>" +
          "<ul><li><strong>Kefés egyenáramú (DC) motor:</strong> egyszerűen hajtható, de a benne súrlódó szénkefe kopik.</li>" +
          "<li><strong>Léptetőmotor:</strong> apró lépésekben fordul, ezért mérés nélkül is tudjuk, hol jár. Túl nagy terhelésnél lépést veszít.</li>" +
          "<li><strong>Kefe nélküli motor:</strong> BLDC (kefe nélküli egyenáramú motor, brushless DC) vagy PMSM (állandó mágneses szinkronmotor, permanent magnet synchronous motor). Erős a méretéhez képest, nincs benne kopó kefe. A korszerű robotokban ez a jellemző.</li>" +
          "<li><strong>Aszinkron motor:</strong> egyszerű és strapabíró ipari motor, lassú és nagyon pontos mozgásra kevésbé jó.</li></ul>" +
          "<h3>Útmérő rendszerek</h3>" +
          "<p>Az útmérő háromféleképpen csoportosítható. Az egyik legfontosabb kérdés, hogy mit tud bekapcsoláskor:</p>" +
          "<ul><li>Az <strong>abszolút</strong> útmérő azonnal megmondja a helyzetet, mint egy falióra a pontos időt.</li>" +
          "<li>Az <strong>inkrementális</strong> útmérő csak a változást számolja, mint amikor a megtett lépéseidet számolod. Tudni kell, honnan indultál.</li></ul>" +
          "<p>A másik két szempont a jel fajtája (<strong>analóg</strong>, vagyis folytonosan változó, vagy <strong>digitális</strong>, vagyis csak két szintje van) és a mérés helye (<strong>közvetlenül</strong> a csuklón, vagy <strong>közvetve</strong>, például a motornál).</p>" +
          THINK(`A bicikli legkisebb fokozatában gyorsan tekersz, lassan haladsz, és könnyen felmész a dombra. Mi a párhuzam?`, `A <strong>hajtómű</strong>: a motor gyorsan forog, a kar lassan, cserébe megnő a forgatóerő.`) +
          SAY(`Az aktív csukló köre: vezérlő, teljesítményelektronika, motor, hajtómű és útmérő. A motor gyors, a kar lassú, ezért áttétel kell. Szóba jövő motorok: kefés egyenáramú, léptető, kefe nélküli és aszinkron. Az útmérő lehet abszolút vagy inkrementális, analóg vagy digitális, közvetlen vagy közvetett.`),
        keyPoints: ["Az aktív csukló köre: vezérlő, teljesítményelektronika, motor, hajtómű, útmérő.", "A motor gyors, a kar lassú: áttétel kell.", "Motortípusok: kefés DC, léptető, kefe nélküli (BLDC, PMSM), aszinkron.", "Útmérő: abszolút vagy inkrementális, analóg vagy digitális, közvetlen vagy közvetett."]
      },
      {
        id: "alap-hid-pwm", level: "alap", src: "C4; C5; R17",
        title: "Négy kapcsoló és egy motor: a H-híd",
        html:
          STORY(`Elemmel megforgatsz egy kis motort. Ha visszafelé akarod, <strong>megcseréled a két drótot</strong>. Jó, de ki cserélgeti a drótokat a robotban, másodpercenként többször? Négy kapcsoló.`) +
          "<p>Az egyenáramú motor iránya azon múlik, merre folyik rajta az áram. A sebessége főleg azon, mekkora feszültséget kap. A <strong>digitális hajtástechnika</strong> mindkettőt pusztán <strong>kapcsolókkal</strong> oldja meg: minden kapcsoló vagy zárva van, vagy nyitva, és egy számítógép vezérli őket.</p>" +
          `<h3>Irány: a H-híd</h3>` +
          LOOP("bridge", `A kapcsolók itt tranzisztorok: zöld, ha vezet. A pöttyök az áram útját mutatják.`) +
          "<p>Négy kapcsoló és középen a motor: a rajz egy H betűre hasonlít, innen a <strong>H-híd</strong> név. (Zárt kapcsoló: vezeti az áramot. Nyitott: nem vezeti.) Az A, B, C, D itt csak a négy kapcsoló neve, a D kapcsolónak nincs köze a D taghoz.</p>" +
          FIG_BRIDGE +
          "<ul><li>Átlósan <strong>A és D</strong> zárva: az áram az egyik irányba folyik, a motor az egyik irányba forog.</li>" +
          "<li>Átlósan <strong>B és C</strong> zárva: az áram megfordul, és a motor is.</li>" +
          "<li><strong>A és C</strong>, illetve <strong>B és D</strong> együtt <strong>tilos</strong>: az áram a motort kikerülve, akadály nélkül rohan át. Ez a rövidzár.</li></ul>" +
          `<h3>Sebesség: gyors ki-be kapcsolgatás</h3><p>És hogyan megy lassabban? Pörgesd meg a biciklid kerekét úgy, hogy <strong>néha meglököd</strong>. Ha ritkán lököd, lassan forog, ha sűrűn, gyorsan. Közben nem áll meg, mert lendülete van.</p>` +
          LOOP("pwm", `Erősen lassított rajz, a valóságban másodpercenként sok ezer impulzus van. 12 V-os táp.`) +
          "<p>Az átlóban a felső kapcsolót (A vagy B) kapcsolgatjuk, az alsó (D vagy C) zárva marad. Ha a felsőt másodpercenként sok ezerszer ki-be kapcsoljuk, a motor nem rángat, mert ilyen gyorsan nem tudja követni. Csak az <strong>átlagot</strong> érzi. A kikapcsolt szakaszban a motor kapcsain 0 V van, ezért ha a felső kapcsoló az idő felében zárva van, a motor olyan, mintha fele akkora feszültséget kapna. Ez az <strong>impulzusszélesség-moduláció</strong> (PWM): az impulzus, vagyis a bekapcsolt szakasz hosszát változtatjuk.</p>" +
          TRY(`Fordítsd meg a motort, lassítsd le, és nézd meg a tiltott állást is!`) +
          THINK(`Miért jobb kapcsolgatni, mint egy ellenállással elvenni a felesleges feszültséget?`, `Mert az ellenállás <strong>hővé égetné</strong> a maradékot. A kapcsoló vagy teljesen zárt, vagy teljesen nyitott, alig melegszik.`) +
          SAY(`A H-híd négy kapcsolóból áll, középen a motorral. Az irányt az átló adja: A és D, vagy B és C. Azonos oldalon a kettő együtt rövidzár, ez tilos. A sebességet PWM-mel állítjuk: a felső kapcsolót gyorsan ki-be kapcsoljuk, a motor a feszültség átlagát érzi.`),
        widget: bridgeWidget(0),
        keyPoints: ["Az irányt a H-híd átlója adja: A + D vagy B + C.", "Azonos oldali két kapcsoló (A + C, B + D) együtt rövidzár, tilos.", "A sebességet a gyors kapcsolgatás aránya adja: impulzusszélesség-moduláció (PWM).", "PWM-nél az átló felső kapcsolója jár ki-be, a másik zárva marad."]
      },
      // ============================== HALADÓ
      {
        id: "modell-pd", level: "halado", src: "B1; B2; B3; H1; H6; H24",
        title: "Ugyanez betűkkel: m, k, b",
        html:
          STORY(`Eddig ajtóról beszéltünk, a vizsgán viszont <strong>képletet</strong> kérnek. Jó hír: a képletben is ugyanaz a három szereplő van, csak betűt kaptak: <strong>m</strong> a tömeg, <strong>k</strong> a rugó, <strong>b</strong> a fék.`) +
          "<p>Egy csukló kétféle lehet, ezért a modellnek két változata van. A kettő matematikailag azonos, csak a mennyiségek neve más.</p>" +
          table(["Szerep", "Csúszó csukló", "Forgó csukló"], [
            ["helyzet", "x (m)", "φ (rad)"],
            ["tehetetlen~ség", "m tömeg (kg)", "J tehetetlenségi nyomaték (kg·m²)"],
            ["rugó", "k merevség (N/m)", "k<sub>t</sub> torziós merevség (N·m/rad)"],
            ["csillapító", "b csillapítás (N·s/m)", "b<sub>t</sub> torziós csillapítás (N·m·s/rad)"],
            ["hajtás", "erő (N)", "nyomaték (N·m)"]
          ], true) +
          "<p>A <strong>nyomaték</strong> a forgató hatás mértéke, a <strong>tehetetlenségi nyomaték</strong> pedig azt mondja meg, mennyire nehéz egy testet forgásba hozni. A <strong>torziós rugó</strong> csavarás ellen dolgozik, mint a ruhacsipesz rugója.</p>" +
          FIG_ROT +
          "<h3>Az erők</h3>" +
          "<p>Az elvárt helyzet " + Xd + ", a tényleges x. A hiba a kettő különbsége:</p><div class='eq' role='math' aria-label='x e egyenlő x d mínusz x'><i>x</i><sub>e</sub> = <i>x</i><sub>d</sub> − <i>x</i></div><ul class='eq-parts'><li><strong>x<sub>e</sub></strong>: a hiba (error)</li><li><strong>x<sub>d</sub></strong>: az elvárt helyzet (desired)</li><li><strong>x</strong>: a tényleges helyzet</li></ul><p>A sebesség jele ẋ (x pont): a helyzet változása másodpercenként.</p>" +
          "<ul><li><strong>Rugóerő (P tag): k · " + Xe + "</strong>. A hibával arányos, a cél felé húz. A k a merevség: hány newton erő jut egy méter hibára.</li>" +
          "<li><strong>Csillapítóerő (D tag): b · " + dXe + "</strong>. A hiba változásának sebességével arányos. Ha a cél áll, a hiba éppen olyan ütemben fogy, ahogy a tömeg közeledik, ezért ez az erő −b · ẋ: a mozgással ellentétes.</li></ul>" +
          FIG_FORCES +
          "<div class='eq' role='math' aria-label='F egyenlő k szorozva x e plusz b szorozva x pont e'><i>F</i> = <i>k</i> · <i>x</i><sub>e</sub> + <i>b</i> · <i>ẋ</i><sub>e</sub></div><ul class='eq-parts'><li><strong>F</strong>: a szabályozó által kifejtett erő</li><li><strong>k</strong>: a rugóállandó, vagyis a P tag erősítése</li><li><strong>x<sub>e</sub></strong>: a hiba</li><li><strong>b</strong>: a csillapítási tényező, vagyis a D tag erősítése</li><li><strong>ẋ<sub>e</sub></strong>: a hiba változásának sebessége</li></ul>" +
          "<h3>Mit csinál a csillapítás?</h3>" + FIG_RESP +
          "<ul><li><strong>Csak P tag:</strong> csillapítatlan lengés. A tömeg a lendülete miatt túlfut a célon.</li>" +
          "<li><strong>Kevés csillapítás:</strong> van <strong>túllövés</strong> (túlmegy a célon), és sokáig leng.</li>" +
          "<li><strong>Kritikus csillapítás:</strong> éppen annyi, hogy már ne lengjen. A lengésmentes beállások közül ez a leggyorsabb.</li>" +
          "<li><strong>Túl sok csillapítás:</strong> nem leng, de lassan simul be.</li></ul>" +
          "<p>A gyakorlatban a kritikus közelébe hangolnak. Egy alig látható túllövés többnyire még elfogadható.</p>" +
          `<div data-widget></div>` +
          THINK(`A tömeg éppen áthalad a célon, teljes sebességgel. Melyik erő nulla, és melyik nem?`, `A <strong>rugóerő</strong> nulla, mert nincs hiba. A <strong>csillapítóerő</strong> viszont itt a legnagyobb, mert itt a leggyorsabb. Pont jókor fékez.`) +
          SAY(`A szabályozó ereje k-szor a hiba plusz b-szer a hiba változásának sebessége. Csak P taggal csillapítatlan lengést kapunk. Kevés csillapításnál túllövés és lengés van, túl soknál lassú a beállás. A kritikus csillapítás a leggyorsabb lengésmentes beállás. Forgó csuklónál tömeg helyett tehetetlenségi nyomaték, erő helyett nyomaték van.`),
        widget: simWidget(1),
        keyPoints: ["Csúszó csukló: m, k, b, x. Forgó csukló: J, torziós merevség, torziós csillapítás, φ.", "Rugóerő: k · hiba. Csillapítóerő: a sebességgel arányos és vele ellentétes.", "Csak P tag: csillapítatlan lengés. P és D tag: beáll.", "Kritikus csillapítás: a leggyorsabb lengésmentes beállás."]
      },
      {
        id: "energia", level: "halado", src: "B2; R12; H6",
        title: "Hinta: a két energia tánca",
        html:
          STORY(`Ülj fel egy hintára. A legmagasabb ponton egy pillanatra megállsz. Alul száguldasz. Fent megint megállsz. Az energiád közben nem veszett el, csak <strong>átöltözött</strong>.`) +
          "<p>A rendszerben kétféle energia van:</p>" +
          "<p><strong>Helyzeti (potenciális) energia</strong> a rugóban; a céltól távol nagy, a célnál nulla:</p><div class='eq' role='math' aria-label='E h egyenlő fél szorozva k szorozva x e négyzet'><i>E</i><sub>h</sub> = ½ · <i>k</i> · <i>x</i><sub>e</sub><sup>2</sup></div><ul class='eq-parts'><li><strong>E<sub>h</sub></strong>: a helyzeti energia</li><li><strong>k</strong>: a rugóállandó</li><li><strong>x<sub>e</sub></strong>: a hiba, vagyis a távolság a céltól</li></ul>" +
          "<p><strong>Mozgási (kinetikus) energia</strong>; álló tömegnél nulla:</p><div class='eq' role='math' aria-label='E m egyenlő fél szorozva m szorozva x pont négyzet'><i>E</i><sub>m</sub> = ½ · <i>m</i> · <i>ẋ</i><sup>2</sup></div><ul class='eq-parts'><li><strong>E<sub>m</sub></strong>: a mozgási energia</li><li><strong>m</strong>: a tömeg</li><li><strong>ẋ</strong>: a sebesség</li></ul>" +
          "<h3>Csak rugóval: az összeg állandó</h3>" +
          "<p>A két energia veszteség nélkül alakul egymásba. Induláskor minden energia a rugóban van. A célon áthaladva a helyzeti energia nulla, a mozgási a legnagyobb. A túloldalon újra a rugó tárolja az egészet. Az összeg állandó, ezért a lengés sem csökken.</p>" +
          "<h3>Csillapítóval: az összeg fogy</h3>" +
          "<p>A csillapító a mozgással ellentétes erő, ezért <strong>energiát von el</strong>, és hővé alakítja. Az ilyen erőt <strong>nem konzervatívnak</strong> hívjuk: az elvont energiát nem adja vissza. (A rugó ereje konzervatív, mert a rugó visszaadja, amit eltárolt.) A lengés akkor hal el, amikor a csillapító az induló energiát már mind elvitte.</p>" +
          "<p>Szabályozott csuklónál a rugó energiája csak számolt mennyiség, és a fékezést a motor végzi. A gondolatmenet ettől ugyanaz marad.</p>" +
          "<p>Az ábrán a színes sávok magassága egy-egy energia. A szaggatott felső vonal az összegük: ez nem mozdul.</p>" +
          `<div data-widget></div>` +
          THINK(`Kétszer akkora hibával indul a lengés. Hányszor akkora az energia?`, `<strong>Négyszer</strong>, mert a hiba négyzete szerepel a képletben: ½ · k · xₑ².`) +
          SAY(`A helyzeti energia fél k-szor a hiba négyzete, a mozgási fél m-szer a sebesség négyzete. Csillapítás nélkül az összegük állandó, ezért a lengés nem csökken. A csillapító nem konzervatív erő: a mozgásból energiát von el, és hővé alakítja, ettől áll be a rendszer.`),
        widget: energyWidget,
        keyPoints: ["Helyzeti energia: ½ · k · hiba². Mozgási energia: ½ · m · sebesség².", "Csillapítás nélkül az összegük állandó: a lengés nem csökken.", "A célon áthaladva a helyzeti energia nulla, a mozgási a legnagyobb.", "A csillapító nem konzervatív erő: a mozgásból energiát von el."]
      },
      {
        id: "surlodas-i-tag", level: "halado", src: "B4; B5; R14; H25",
        title: "Két milliméterrel a cél előtt: a maradó hiba",
        html:
          STORY(`A kar ott áll a cél előtt, és <strong>nem mozdul</strong>. A motor zümmög, próbálkozik, de az a kis hiba csak kis erőt ad. Mint amikor egy ujjal tolnál el egy szekrényt.`) +
          "<h3>Miben más, mint a csillapító?</h3>" +
          table(["", "Csillapító", "Száraz súrlódás"], [
            ["Nagysága", "a sebességgel nő", "nem függ a sebességtől"],
            ["Iránya", "a mozgással ellentétes", "a mozgással ellentétes"],
            ["Álló tömegnél", "nulla", "helyben tarthatja a tömeget"]
          ]) +
          "<p>Energiát a súrlódás is von el, a lengést tehát nem ő okozza. A baj az utolsó sor: a <strong>tapadás</strong> az álló tömeget megfogja.</p>" +
          "<h3>A maradó hiba</h3>" +
          "<p>Ahogy a hiba csökken, a rugóerő (k · " + Xe + ") is csökken. Ha a tömeg megáll, és a rugóerő ott nem nagyobb a tapadásnál, ott is marad. A cél körül így egy <strong>sáv</strong> alakul ki: ha a tömeg ezen belül megáll, onnan a P tag már nem mozdítja ki. A D tag sem segít, mert álló tömegnél nulla.</p>" +
          "<p>A P tag nagyobb erősítése (merevebb rugó) szűkíti a sávot, de nem tünteti el. Ez az erősítés ráadásul nem növelhető minden határon túl, mert a valódi, számítógépes szabályozás egy bizonyos P tag erősítés fölött instabil lehet.</p>" +
          "<h3>A megoldás: I tag</h3>" +
          "<p>Az I tag az eddigi hibát összegzi az időben (integrálja), és ezzel arányos erőt ad. Amíg van hiba, ez az erő nő, és végül legyőzi a tapadást. Így lesz a PD-ből PID.</p>" +
          "<p><strong>Az ára:</strong> az I tag úgy viselkedik, mint egy képzeletbeli energiatároló. Amikor a tömeg a célhoz ér, az összegyűlt erő még tolja tovább, ezért nő a lengésre való hajlam. Rosszul beállítva a rendszer instabil. Ezért gyakori a PD, és I tagot csak szükség esetén, korlátok között használnak.</p>" +
          "<h3>Más módszerek</h3>" +
          "<ul><li><strong>Súrlódáskompenzáció:</strong> a szabályozó a mozgás irányába előre hozzáad annyi erőt, amennyit a súrlódás elvesz.</li>" +
          "<li><strong>Gépészeti úton:</strong> jobb csapágyazás, kenés, kisebb súrlódású hajtómű.</li></ul>" +
          `<div data-widget></div>` +
          THINK(`Miért nem állítjuk egyszerűen nagyra a P tagot, és kész?`, `Mert a sáv csak <strong>szűkül</strong>, nem tűnik el, és túl nagy P mellett a valódi, számítógépes szabályozás instabil lesz, vagyis lengeni kezd.`) +
          SAY(`A száraz súrlódás nagysága nem függ a sebességtől, iránya a mozgással ellentétes, és álló tömegnél tapadásként tart. PD-szabályozónál ezért maradó hiba lehet. Az I tag összegzi a hibát, és legyőzi a tapadást. Ára a nagyobb lengési hajlam. Segít még a súrlódáskompenzáció és a jobb csapágyazás.`),
        widget: frictionWidget,
        keyPoints: ["A száraz súrlódás nagysága nem függ a sebességtől, iránya a mozgással ellentétes.", "PD mellett maradó hiba lehet, mert a kis rugóerő nem győzi le a tapadást.", "Az I tag összegzi a hibát, és addig növeli az erőt, míg a tömeg meg nem indul.", "Az I tag ára: nagyobb lengési hajlam, rossz beállításnál instabilitás."]
      },
      {
        id: "motorok", level: "halado", src: "C1; C3; C6; H9; H11; H12",
        title: "Négy motor, egy ötlet: mágnes kergeti a mágnest",
        html:
          STORY(`Vegyél két mágnest. Az egyikkel <strong>húzd körbe</strong> a másikat az asztalon. Majdnem minden motor ezt csinálja. A különbség csak az, ki húz kit, és hogyan.`) +
          "<p>Minden itt tárgyalt motorban van egy álló rész (<strong>állórész</strong>, sztátor) és egy forgó rész (<strong>forgórész</strong>, rotor). A forgást mágneses erő kelti: mágneses térben az áramjárta vezetőre erő hat. A típusok abban különböznek, hol van a mágnes és hol a tekercs.</p>" +
          FIG_MOTORS +
          LOOP("field", `A narancs nyíl az állórész mágneses mezeje, a kék–piros rész a forgórész. Lassított, egyszerűsített rajz.`) +
          "<h3>Kefés egyenáramú (DC) motor</h3>" +
          "<p>Az állórész adja a mágneses teret (állandó mágnessel vagy külön tekerccsel), a forgórészen van a tekercs. Az áramot szénkefék vezetik a <strong>kommutátorra</strong>. Ez a tengelyen ülő, részekre osztott gyűrű mindig megfordítja a tekercs áramát, ezért a nyomaték iránya állandó marad.</p>" +
          "<h3>Léptetőmotor</h3>" +
          "<p>Az állórész tekercseit sorban kapcsoljuk be, és a forgórész mindig a bekapcsolt tekercshez igazodik. Egy kapcsolás egy lépés; gyakori lépésszög az 1,8°, ez 200 lépés fordulatonként. Mérés nélkül, <strong>nyílt hurokban</strong> (visszacsatolás nélkül) is pozicionál. A <strong>billenőnyomaték</strong> az a legnagyobb terhelés, amelynél még lép. E fölött lépést veszít, és ezt útmérő nélkül nem veszi észre. A billenőnyomaték a sebességgel csökken.</p>" +
          "<h3>Kefe nélküli motor: BLDC és PMSM</h3>" +
          "<p>Itt a forgórészen van az állandó mágnes, az állórészen a háromfázisú tekercs. A <strong>háromfázisú</strong> azt jelenti, hogy három, egymáshoz képest eltolt áram táplálja. Ezek forgó mágneses mezőt keltenek, a forgórész pedig <strong>szinkronban</strong>, vagyis azonos fordulatszámmal követi. A tekercseket elektronika kapcsolja, ehhez ismerni kell a forgórész helyzetét.</p>" +
          "<ul><li><strong>BLDC:</strong> hat lépésben kapcsolják a tekercseket, gyakran <strong>Hall-szenzorral</strong> (mágneses mezőt érzékelő alkatrész).</li>" +
          "<li><strong>PMSM:</strong> szinuszosan változó áramot kap, enkóderrel vagy rezolverrel (elektromágneses szögmérővel). Egyenletesebb a nyomatéka.</li></ul>" +
          "<h3>Aszinkron motor</h3>" +
          "<p>A háromfázisú állórész itt is forgó mezőt kelt. A forgórészben nincs mágnes, csak rövidre zárt vezető rudak, a <strong>kalicka</strong>. Ebben áram indul, de csak akkor, ha a forgórész kissé lemarad a mezőtől. Ez a lemaradás a <strong>szlip</strong>. A fordulatszámát <strong>frekvenciaváltóval</strong> állítják, amely a tápláló áram frekvenciáját változtatja.</p>" +
          "<h3>Összehasonlítás</h3>" +
          table(["Motor", "Előny", "Hátrány", "Hol"], [
            ["<strong>Kefés DC</strong>", "egyszerű hajtás, szenzor nélkül is megy", "kopik a kefe, a forgó tekercs rosszul hűl", "kis teljesít~mény, pl. ablak~emelő"],
            ["<strong>Lép~tető</strong>", "olcsó, robusz~tus, nyílt hurokban is pozicio~nál", "állva is áramot vesz fel, lépést veszthet, külön meghajtó kell", "3D nyom~tató, kis asztali gép"],
            ["<strong>BLDC, PMSM</strong>", "nagy teljesít~mény~sűrűség, nincs kefe, jól hűthető", "kell a forgórész helyzete, bonyo~lult vezérlés", "korszerű robot, szerszám~gép"],
            ["<strong>Aszink~ron</strong>", "egyszerű, robusz~tus, nincs kom~mutátor", "lassú, pontos feladatra kevésbé jó", "ipari hajtás, lift"]
          ], true) +
          "<p>(Teljesítménysűrűség: mekkora teljesítmény jut egységnyi tömegre vagy térfogatra.)</p>" +
          "<h3>Szervomotor</h3>" +
          "<p>Nem külön motorfajta: <strong>motor, mérőrendszer, szabályozó és teljesítményvezérlő</strong> együtt. Bármelyik fenti motorból készíthető. A robotokban villanymotor mellett hidraulikus és pneumatikus hajtás is előfordul, és a csuklóban <strong>fék</strong> is van, amely kikapcsoláskor tartja a kart.</p>" +
          THINK(`3D nyomtatóba, korszerű robotkarba, liftbe. Melyik motor hová?`, `Nyomtató: <strong>léptető</strong>. Robotkar: <strong>kefe nélküli</strong> (BLDC, PMSM). Lift: <strong>aszinkron</strong>.`) +
          SAY(`A kefés egyenáramú motor egyszerűen hajtható, de kopik a keféje. A léptető nyílt hurokban is pozicionál, de túlterhelve lépést veszít. A kefe nélküli motorban a mágnes a forgórészen van, nagy a teljesítménysűrűsége, a korszerű robotokban ez jellemző. Az aszinkron robusztus, kalickás forgórésze szlippel követi a mezőt.`),
        keyPoints: ["Kefés DC: egyszerű hajtás, kopó kefe.", "Léptető: nyílt hurokban is pozicionál, de a billenőnyomaték fölött lépést veszít.", "BLDC, PMSM: mágnes a forgórészen, nagy teljesítménysűrűség; korszerű robotok.", "Aszinkron: kalickás forgórész, szlip, frekvenciaváltó.", "Szervomotor = motor + mérés + szabályozó + teljesítményvezérlő."]
      },
      {
        id: "utmeres", level: "halado", src: "C1; C2; H13; H26",
        title: "Honnan tudja a kar, hol jár?",
        html:
          STORY(`Behunyt szemmel is meg tudod érinteni az orrod hegyét. Valami megsúgja, hol a kezed. A robotnak ezt a „valamit” <strong>meg kell venni</strong>, és többféle van belőle.`) +
          "<p>A szabályozáshoz a legfontosabb mért mennyiség a helyzet. A sebességet mérhetjük közvetlenül (tachogenerátorral, amely a forgással arányos feszültséget ad), vagy kiszámoljuk a helyzet változásából.</p>" +
          "<h3>Három felosztás</h3>" +
          table(["Szempont", "Egyik", "Másik"], [
            ["<strong>Jel</strong>", "analóg: folytonos kimenet (potencio~méter, rezolver)", "digitális: kétállapotú kimenetek (enkóder)"],
            ["<strong>Hely</strong>", "közvetlen: magán a csuklón mér", "közvetett: a hajtáslánc más pontján, pl. a motor~tengelyen"],
            ["<strong>Tartalom</strong>", "abszolút: azonnal a helyzetet adja", "inkrementális: a változást adja, számolni kell"]
          ], true) +
          "<p>A <strong>potenciométer</strong> elfordítható ellenállás: a szöggel arányos feszültséget ad. Az <strong>enkóder</strong> (jeladó, encoder) réselt vagy kódolt tárcsával, digitálisan mér.</p>" +
          FIG_PLACE +
          "<p>A közvetlen mérés pontosabb. Pontos szerszámgépeken üvegléces útmérő ül magán a mozgó asztalon. Sok gép mégis a motortengelyen mér.</p>" +
          "<h3>Inkrementális enkóder két csatornával</h3>" +
          "<p>Egy réselt tárcsa vagy szalag két <strong>optikai kapu</strong> (fényforrás és fényérzékelő) között mozog. A két kapu, A és B, <strong>negyed periódussal</strong> van eltolva. (Egy periódus egy rés és egy takaró rész együtt.)</p>" +
          "<ul><li>Az <strong>élek</strong>, vagyis a jelváltások adják a lépéseket. Ezeket számoljuk.</li>" +
          "<li>A két jel <strong>sorrendje</strong> adja az irányt: amelyik előbb vált, az jelzi, merre megyünk.</li></ul>" +
          "<p>Az elv neve <strong>kvadratúra</strong>. Az állapotok sora egyik irányban 00 → 10 → 11 → 01 → 00, a másikban fordított.</p>" +
          "<h3>Referenciafelvétel</h3>" +
          "<p>Az inkrementális enkóder olcsó, de kikapcsolás után nem tudja, hol áll. Bekapcsoláskor ezért <strong>referenciát</strong> kell felvenni: a csukló elmegy egy ismert pontig, és ott nullázza a számlálót. Az ismert pontot végálláskapcsoló jelzi, vagy egy harmadik, <strong>index</strong> nevű csatorna, amely fordulatonként egyszer ad jelet.</p>" +
          "<p>Az <strong>abszolút</strong> enkóder tárcsáján több gyűrű van. Mindegyik egy bitet ad, együtt a helyzet kódját. A <strong>Gray-kód</strong> szomszédos helyzetei egyetlen bitben térnek el. A korszerű robotokon jellemzően abszolút enkóder van, nem kell referenciát felvenniük.</p>" +
          "<p><strong>Ökölszabály:</strong> az útmérő egy tizedesjeggyel legyen pontosabb az elvárásnál. Ha 1 mm pontosság kell, 0,1 mm-t tudjon mérni.</p>" +
          `<div data-widget></div>` +
          THINK(`Áramszünet van. Az egyik robot azonnal folytatja, a másik előbb végigjárja a tengelyeit. Melyikben milyen enkóder van?`, `Az elsőben <strong>abszolút</strong>, a másodikban <strong>inkrementális</strong>, annak referenciát kell keresnie.`) +
          SAY(`Az útmérőket három szempont szerint csoportosítjuk: analóg vagy digitális, közvetlen vagy közvetett, abszolút vagy inkrementális. Az inkrementális enkóder két csatornája negyed periódussal eltolt: az élek a lépést, a sorrend az irányt adja. Bekapcsoláskor referenciafelvétel kell hozzá. Az abszolút enkóder azonnal tudja a helyzetet.`),
        widget: encoderWidget,
        keyPoints: ["Analóg vagy digitális, közvetlen vagy közvetett, abszolút vagy inkrementális.", "Két csatorna negyed periódus eltolással: az élek a lépést, a sorrend az irányt adja.", "Az inkrementális enkóderhez referenciafelvétel kell.", "Korszerű robotokon jellemző az abszolút enkóder."]
      },
      {
        id: "h-hid-pwm", level: "halado", src: "C4; C5; R17; H8",
        title: "A H-híd minden állása, és a PWM pontosan",
        html:
          STORY(`„Mi történik, ha A és B van zárva?” Ez a kedvenc beugratós kérdés. Ne a táblázatot idézd, hanem <strong>kövesd az ujjaddal az áramot</strong>.`) +
          "<h3>A H-híd működése</h3>" +
          "<p>A híd négy kapcsolója <strong>FET</strong> vagy <strong>IGBT</strong>: ezek elektronikusan vezérelt, teljesítményre készült félvezető kapcsolók. A bal felső az A, a jobb felső a B, a bal alsó a C, a jobb alsó a D. A motor a bal és a jobb oldal közepe közé van kötve.</p>" +
          table(["Zárva", "Mi történik?"], [
            ["<strong>A + D</strong>", "a motor egyik irányba forog"],
            ["<strong>B + C</strong>", "a motor másik irányba forog"],
            ["<strong>A + B</strong> vagy <strong>C + D</strong>", "a motor két kapcsa össze van kötve: forgó motornál fékez, állónál nem folyik áram"],
            ["<strong>egyik sem</strong>", "a motor szabadon kifut"],
            ["<strong>A + C</strong> vagy <strong>B + D</strong>", "<strong>tiltott</strong>: rövidre zárja a tápfeszültséget"]
          ]) +
          "<p>Miért fékez az összekötött motor? Mert a forgó motor generátorként is működik: feszültség keletkezik benne. Ha a kapcsai össze vannak kötve, ez áramot hajt, és ennek az áramnak a nyomatéka a forgás ellen hat.</p>" +
          "<h3>Impulzusszélesség-moduláció (PWM, pulse width modulation)</h3>" + FIG_PWM +
          "<p>A jel <strong>periódusideje</strong> (T) állandó. Csak az változik, mennyi ideig van bekapcsolva (d). Az információt ez az arány hordozza:</p>" +
          "<div class='eq' role='math' aria-label='kitöltési tényező egyenlő d, osztva: T'>kitöltési tényező = <span class='fr'><span><i>d</i></span><span><i>T</i></span></span></div><ul class='eq-parts'><li><strong>kitöltési tényező</strong>: 0 és 100 % között; ez szabja meg az átlagfeszültséget</li><li><strong>d</strong>: a bekapcsolt szakasz hossza, ez változik</li><li><strong>T</strong>: a periódusidő, ez állandó</li></ul>" +
          "<p>A hídon átlós állásnál csak a felső kapcsolót (A vagy B) kapcsolgatjuk gyorsan, az alsó (D vagy C) zárva marad. A kikapcsolt szakaszban a motor árama az alsó ágban kering tovább: a zárt alsó kapcsolón és a másik alsó kapcsolóval párhuzamos diódán (szabadonfutó dióda) át. A motor kapcsain ilyenkor 0 V van.</p>" +
          "<p>A kitöltési tényezőt sokszor D betűvel jelölik. Itt végig szóval írjuk, hogy ne keveredjen a D taggal és a D kapcsolóval.</p>" +
          "<p>Kellően nagy frekvencián a motor úgy viselkedik, mintha a tápfeszültség d / T-szeresét kapná: 12 V-os tápnál 25 % kitöltés átlagosan 3 V. Ennek két oka van:</p>" +
          "<ul><li>a tekercs <strong>induktivitása</strong> miatt az áram nem tud ugrásszerűen változni,</li><li>a forgórész <strong>tehetetlensége</strong> miatt a fordulatszám sem.</li></ul>" +
          "<p>Mire jó az analóg, folytonos szabályozással szemben? A kapcsoló vagy teljesen zárt, vagy teljesen nyitott, ezért kevésbé melegszik.</p>" +
          "<p><strong>Összerakva:</strong> az irányt a H-híd átlója, a sebességet a PWM kitöltési tényezője adja.</p>" +
          `<div data-widget></div>` +
          THINK(`24 V-os táp, a kitöltési tényező 75 %. Mennyit érez a motor?`, `0,75 · 24 = <strong>18 V</strong> átlagosan.`) +
          SAY(`A plusz D és B plusz C a két forgásirány. A plusz B vagy C plusz D összeköti a motor kapcsait, ez fékez. Ha egyik sem zár, a motor kifut. A plusz C és B plusz D rövidzár. PWM-nél a periódusidő állandó, a bekapcsolt szakasz hossza változik, az átlagfeszültség a kitöltési tényező és a tápfeszültség szorzata.`),
        widget: bridgeWidget(1),
        keyPoints: ["A + D és B + C: két forgásirány. A + B vagy C + D: fékezés. Egyik sem: kifutás.", "A + C vagy B + D: rövidzár, tiltott.", "PWM: állandó T, változó d; kitöltési tényező = d / T.", "Átlós állásban a felső kapcsoló jár ki-be, az alsó zárva; kikapcsolt szakaszban a motor kapcsain 0 V.", "Átlagfeszültség = kitöltési tényező · tápfeszültség.", "Az induktivitás és a tehetetlenség simítja ki."]
      },
      // ============================== INTENZÍV
      {
        id: "mozgasegyenlet", level: "intenziv", src: "B3; H2; H3; H4; H5",
        title: "A mozgásegyenlet, félelem nélkül",
        html:
          STORY(`Ez a fejezet elsőre ijesztő: gyökök, komplex számok. Pedig egyetlen kérdésre felel: <strong>leng vagy nem leng?</strong> Ha ezt nem felejted el, a képletek is a helyükre kerülnek.`) +
          "<h3>Felírás</h3>" +
          "<p>Tegyük a célt nullára: " + Xd + " = 0. Ekkor x a céltól mért kitérés, és " + Xe + " = −x. Newton második törvénye szerint a tömeg és a gyorsulás (ẍ) szorzata az erők összege. A rugó visszahúz, a csillapító a sebesség ellen hat, ezért mindkettő előjele negatív:</p>" +
          "<div class='eq' role='math' aria-label='m szorozva x két pont egyenlő mínusz k szorozva x mínusz b szorozva x pont'><i>m</i> · <i>ẍ</i> = −<i>k</i> · <i>x</i> − <i>b</i> · <i>ẋ</i></div><ul class='eq-parts'><li><strong>m</strong>: a tömeg</li><li><strong>ẍ</strong>: a gyorsulás (x két pont)</li><li><strong>k</strong>: a rugóállandó</li><li><strong>x</strong>: a kitérés a céltól</li><li><strong>b</strong>: a csillapítási tényező</li><li><strong>ẋ</strong>: a sebesség (x pont)</li></ul>" + "<p>Egy oldalra rendezve:</p>" + "<div class='eq is-step' role='math' aria-label='m szorozva x két pont plusz b szorozva x pont plusz k szorozva x egyenlő 0'><i>m</i> · <i>ẍ</i> + <i>b</i> · <i>ẋ</i> + <i>k</i> · <i>x</i> = 0</div>" +
          "<p>Ez a <strong>csillapított szabad lengés</strong> egyenlete: másodrendű, lineáris, homogén, állandó együtthatós, közönséges differenciálegyenlet. Ugyanaz, mint a PD-törvény, hiszen F = k · " + Xe + " + b · " + dXe + " = −k · x − b · ẋ.</p>" +
          "<h3>Normálalak</h3><p>Osszuk el m-mel, és vezessünk be két új mennyiséget:</p>" +
          "<div class='eq' role='math' aria-label='x két pont plusz 2 szorozva D szorozva α szorozva x pont plusz α négyzet szorozva x egyenlő 0'><i>ẍ</i> + 2 · <i>D</i> · <i>α</i> · <i>ẋ</i> + <i>α</i><sup>2</sup> · <i>x</i> = 0</div><ul class='eq-parts'><li><strong>x, ẋ, ẍ</strong>: a kitérés, a sebesség és a gyorsulás</li><li><strong>α</strong>: a saját körfrekvencia</li><li><strong>D</strong>: a relatív csillapítási tényező</li></ul><p>A csillapítatlan rendszer <strong>saját körfrekvenciája</strong>; ilyen gyorsan lengene csillapítás nélkül:</p><div class='eq' role='math' aria-label='α egyenlő négyzetgyök k, osztva: m'><i>α</i> = √<span class='rt'><i>k</i> / <i>m</i></span></div><ul class='eq-parts'><li><strong>α</strong>: a saját körfrekvencia (rad/s)</li><li><strong>k</strong>: a rugóállandó</li><li><strong>m</strong>: a tömeg</li></ul><p>A <strong>relatív csillapítási tényező</strong> azt mondja meg, a csillapítás hányszorosa a kritikusnak:</p><div class='eq' role='math' aria-label='D egyenlő b, osztva: 2 szorozva m szorozva α'><i>D</i> = <span class='fr'><span><i>b</i></span><span>2 · <i>m</i> · <i>α</i></span></span></div><ul class='eq-parts'><li><strong>D</strong>: a relatív csillapítási tényező, mértékegység nélküli szám</li><li><strong>b</strong>: a csillapítási tényező</li><li><strong>m</strong>: a tömeg</li><li><strong>α</strong>: a saját körfrekvencia</li></ul>" +
          "<p>Képletben a D betű itt mindig ezt a számot jelenti. A szabályozó D tagja más: annak az erősítése a b.</p>" +
          "<h3>A gyökök döntenek</h3><p>A megoldást e<sup>λ·t</sup> alakban keresve kapjuk a <strong>karakterisztikus egyenletet</strong>:</p>" +
          "<div class='eq' role='math' aria-label='λ négyzet plusz 2 szorozva D szorozva α szorozva λ plusz α négyzet egyenlő 0'><i>λ</i><sup>2</sup> + 2 · <i>D</i> · <i>α</i> · <i>λ</i> + <i>α</i><sup>2</sup> = 0</div><ul class='eq-parts'><li><strong>λ</strong>: a keresett gyök, a megoldás kitevőjében áll</li><li><strong>D</strong>: a relatív csillapítási tényező</li><li><strong>α</strong>: a saját körfrekvencia</li></ul><p>A két gyök:</p><div class='eq' role='math' aria-label='λ 1,2 egyenlő mínusz D szorozva α plusz-mínusz α szorozva négyzetgyök D négyzet mínusz 1'><i>λ</i><sub>1,2</sub> = −<i>D</i> · <i>α</i> ± <i>α</i> · √<span class='rt'><i>D</i><sup>2</sup> − 1</span></div><ul class='eq-parts'><li><strong>λ<sub>1,2</sub></strong>: a két gyök; ezek döntik el, leng-e a rendszer</li><li><strong>D<sup>2</sup> − 1</strong>: ha negatív, a gyökök komplexek, és a rendszer leng</li></ul>" + FIG_RESPD +
          table(["Eset", "Gyökök", "Viselkedés"], [
            ["<strong>D = 0</strong>", "tiszta képzetes: ±i·α", "állandó lengés (csak P tag)"],
            ["<strong>0 &lt; D &lt; 1</strong>", "komplex konjugált pár", "csillapodó lengés, körfrek~venciája γ = α·√(1 − D²)"],
            ["<strong>D = 1</strong>", "két egyforma valós: −α", "kritikus: lengés nélkül a leggyorsabb"],
            ["<strong>D &gt; 1</strong>", "két különböző negatív valós", "túlcsilla~pított: nem leng, de lassabb"]
          ], true) +
          "<h3>Számpélda</h3><p>m = 2 kg, k = 200 N/m. Ekkor α = √(200 / 2) = <strong>10 rad/s</strong>. A kritikus csillapításhoz D = 1 kell, tehát b = 2 · m · α = 2 · 2 · 10 = <strong>40 N·s/m</strong>. Ha b csak 8 N·s/m, akkor D = 0,2, és a tömeg leng.</p>" +
          "<h3>Miért nem lehet a P tag erősítése akármekkora?</h3>" +
          "<p>A képlet szerint a PD minden pozitív k és b mellett stabil. A számítógép viszont <strong>mintavételesen</strong> szabályoz: csak bizonyos időközönként mér, és két mérés között tartja a régi erőt. A P tag nagy erősítésénél a tömeg ezalatt nagyot mozdul, a szabályozó tehát elavult hibára, késve hat. Ez lengést gerjeszthet, ezért a P tag túl nagy erősítésénél a valódi rendszer instabil lehet.</p>" +
          `<div data-widget></div>` +
          THINK(`D = 0,5. Leng? És ha D = 1,5?`, `0,5-nél <strong>igen</strong>, csillapodva. 1,5-nél <strong>nem</strong>, de lassabb, mint D = 1-nél. Az 1 a határ.`) +
          SAY(`A mozgásegyenlet: m-szer a gyorsulás plusz b-szer a sebesség plusz k-szor a kitérés egyenlő nulla. A saját körfrekvencia gyök alatt k per m, a relatív csillapítás b per 2 m alfa. Ha D egynél kisebb, a gyökök komplexek, és a rendszer leng. Ha D egy, kritikus csillapítás van, ha nagyobb, túlcsillapított.`),
        widget: simWidget(2),
        keyPoints: ["m · ẍ + b · ẋ + k · x = 0, normálalakban ẍ + 2 · D · α · ẋ + α² · x = 0.", "α = √(k/m), D = b / (2 · m · α).", "0\u00a0< D < 1: komplex gyökpár, lengés. D = 1: két egyforma valós. D > 1: két különböző valós.", "Példa: 2 kg, 200 N/m, α = 10 rad/s, kritikus b = 40 N·s/m.", "A mintavételezés miatt a P tag erősítése nem növelhető akármeddig."]
      },
      {
        id: "torveny-hangolas", level: "intenziv", src: "B4; B5; R12; R13; R14; R67; R68; H7; H24; H25",
        title: "A teljes PID, és hogyan hangoljuk",
        html:
          STORY(`Itt áll össze minden: a rugó, a fék és a türelmes harmadik. És egy új gond: mi van, ha valaki <strong>megfogja a kart</strong>? Az I tag csak gyűjt, gyűjt… és amikor elengeded, a kar repül.`) +
          "<h3>Energiamérleg képlettel</h3><p>Az összenergia a mozgási és a helyzeti energia összege:</p><div class='eq' role='math' aria-label='E egyenlő fél szorozva m szorozva x pont négyzet plusz fél szorozva k szorozva x e négyzet'><i>E</i> = ½ · <i>m</i> · <i>ẋ</i><sup>2</sup> + ½ · <i>k</i> · <i>x</i><sub>e</sub><sup>2</sup></div><ul class='eq-parts'><li><strong>E</strong>: az összenergia</li><li><strong>m</strong>: a tömeg</li><li><strong>ẋ</strong>: a sebesség</li><li><strong>k</strong>: a rugóállandó</li><li><strong>x<sub>e</sub></strong>: a hiba, vagyis a rugó megnyúlása</li></ul><p>Álló célnál, külső erő nélkül a változási sebessége:</p><div class='eq' role='math' aria-label='dE, osztva: dt, egyenlő mínusz b szorozva x pont négyzet'><span class='fr'><span>dE</span><span>dt</span></span> = −<i>b</i> · <i>ẋ</i><sup>2</sup></div><ul class='eq-parts'><li><strong>dE/dt</strong>: az energia változása másodpercenként</li><li><strong>b</strong>: a csillapítási tényező</li><li><strong>ẋ</strong>: a sebesség</li><li><strong>−</strong>: az energia csak fogyhat</li></ul>" +
          "<p>A négyzet miatt ez sosem pozitív: a csillapító minden mozgásnál fogyasztja az energiát. Ha b = 0, az energia állandó.</p>" +
          "<h3>A száraz súrlódás képlete</h3>" + "<div class='eq' role='math' aria-label='F s egyenlő mínusz μ szorozva m szorozva g szorozva sgn(x pont)'><i>F</i><sub>s</sub> = −<i>μ</i> · <i>m</i> · <i>g</i> · sgn(<i>ẋ</i>)</div><ul class='eq-parts'><li><strong>F<sub>s</sub></strong>: a súrlódási erő</li><li><strong>μ</strong>: (mű) a súrlódási együttható</li><li><strong>m · g</strong>: a tömeg súlya, ennyi erővel nyomja a felületet</li><li><strong>sgn(ẋ)</strong>: a sebesség előjele: +1 vagy −1</li><li><strong>−</strong>: az erő mindig a mozgás ellen hat</li></ul>" +
          "<p>Ez vízszintesen csúszó tömegre igaz, ahol g = 9,81 m/s². Az előjel nullánál ugrik, ezért a súrlódás <strong>nem lineáris</strong>.</p>" + FIG_SGN +
          "<p>Ha a tömeg <strong>már áll</strong>, akkor marad állva, ha a rugóerő nem nagyobb a tapadásnál. (A tapadási és a csúszási együtthatót egyenlőnek vesszük.) Tehát k · |" + Xe + "| ≤ μ · m · g, vagyis:</p>" + "<div class='eq' role='math' aria-label='abszolút érték x e abszolút érték legfeljebb μ szorozva m szorozva g, osztva: k'>|<i>x</i><sub>e</sub>| ≤ <span class='fr'><span><i>μ</i> · <i>m</i> · <i>g</i></span><span><i>k</i></span></span></div><ul class='eq-parts'><li><strong>|x<sub>e</sub>|</strong>: a maradó hiba nagysága</li><li><strong>μ · m · g</strong>: a legnagyobb súrlódási erő</li><li><strong>k</strong>: a P tag erősítése; minél nagyobb, annál szűkebb a sáv</li></ul>" +
          "<p>Példa: μ = 0,1, m = 2 kg, k = 200 N/m: 0,1 · 2 · 9,81 / 200 ≈ 0,0098 m. A maradó hiba legfeljebb kb. <strong>9,8 mm</strong>. Bármekkora véges k mellett marad ilyen sáv.</p>" +
          "<h3>A teljes PID-törvény</h3>" + "<div class='eq' role='math' aria-label='F egyenlő k szorozva x e plusz I t szorozva integrál x e dt plusz b szorozva x pont e'><i>F</i> = <i>k</i> · <i>x</i><sub>e</sub> + <i>I</i><sub>t</sub> · ∫<i>x</i><sub>e</sub> dt + <i>b</i> · <i>ẋ</i><sub>e</sub></div><ul class='eq-parts'><li><strong>F</strong>: a szabályozó által kifejtett erő</li><li><strong>k · x<sub>e</sub></strong>: a P tag, a mostani hibával arányos; k a rugómerevség (N/m)</li><li><strong>I<sub>t</sub> · ∫x<sub>e</sub> dt</strong>: az I tag, az eddig összegyűlt hibával arányos; I<sub>t</sub> az erősítése (N/(m·s))</li><li><strong>b · ẋ<sub>e</sub></strong>: a D tag, a hiba változásával arányos; b a csillapítás (N·s/m)</li></ul>" +
          "<h3>Hangolás</h3>" +
          table(["Tag", "Mire jó?", "Mi az ára?"], [["<strong>P</strong> (rugó)", "gyorsít", "túllendít"], ["<strong>D</strong> (csillapító)", "fékez, nyugtat", "túl sok belőle lassít"], ["<strong>I</strong>", "megszünteti a maradó hibát", "lengésre hajlamosít"]]) +
          "<p>Sorrend: előbb a P tag és a D tag, a kritikus csillapítás közelébe, utána kevés I tag.</p>" +
          "<p><strong>Anti-windup</strong> (túltöltődés elleni védelem): ha a kar elakad, a hiba tartós, és az I tag összege óriásira nő. Elengedéskor a kar nagyot lendülne. Ezért az összeget korlátozzuk.</p>" +
          "<h3>Gravitáció</h3>" +
          "<p>A kar súlya tartós terhelés. PD-vel ezért <strong>lehajlás</strong> marad: a rugónak meg kell nyúlnia, hogy tartani tudja. Két megoldás van: az I tag, vagy a <strong>gravitációkompenzáció</strong>, amikor a vezérlő a modellből kiszámolja a tartáshoz szükséges nyomatékot, és előre hozzáadja.</p>" +
          "<h3>Meddig igaz a modell?</h3>" +
          "<p>A valódi kar mozgásegyenlete <strong>csatolt</strong> (a csuklók hatnak egymásra) és <strong>nem lineáris</strong> (a tehetetlenség és a súly nyomatéka a kar helyzetétől függ). A csuklónkénti modell egyszerűsítés. Nagy áttételnél ezek a hatások a motor oldalán kicsik, ezért jól használható.</p>" +
          "<h3>Kaszkád szabályozás</h3>" + FIG_CASC +
          "<p>A korszerű csuklóban három hurok van egymásba ágyazva: kívül a <strong>pozíció</strong>, benne a <strong>sebesség</strong>, legbelül a <strong>nyomaték</strong>, amelyet az áramon át szabályoznak. Kevésbé kényes feladatnál egyetlen hurok is elég.</p>" +
          THINK(`A kávéval teli kancsó nehezebb, mint üresen. Melyik tag veszi észre, hogy a kar lejjebb lóg?`, `Az <strong>I tag</strong>: a súly tartós hibát okoz, ezt összegzi, és lassan visszaemeli. A gravitációkompenzáció gyorsabb, de tudnia kell, mennyi kávé van benne.`) +
          SAY(`A PID-törvény: k-szor a hiba, plusz az I tag erősítése szorozva a hiba integráljával, plusz b-szer a hiba változása. Hangoláskor előbb a P és a D tagot állítom a kritikus csillapítás közelébe, utána kevés I tagot adok, korlátozott összeggel. A korszerű csuklóban kaszkád van: kívül pozíció, benne sebesség, legbelül áram.`),
        keyPoints: ["dE/dt = −b · ẋ²: a csillapító fogyasztja az energiát.", "Súrlódási sáv álló tömegre: |hiba| ≤ μ · m · g / k; a példában 9,8 mm.", "PID: k · hiba + az I tag erősítése · a hiba integrálja + b · a hiba változása.", "Hangolás: előbb P és D tag, utána kevés I tag; az I tag összegét korlátozzuk (anti-windup).", "Kaszkád: pozíció, sebesség, nyomaték (áram)."]
      },
      {
        id: "hajtas-keplettel", level: "intenziv", src: "C2; C3; C4; C6; R15; R16; H8–H13; H27",
        title: "Miért kap a motor induláskor tizenkét ampert?",
        html:
          STORY(`Bekapcsolod a porszívót, és egy pillanatra <strong>elhalványul a lámpa</strong>. Utána visszatér. Miért éppen az első pillanatban éhes ennyire a motor? A válasz három rövid képlet.`) +
          "<h3>A kefés DC motor három egyenlete</h3>" +
          "<p>A nyomaték az árammal arányos:</p><div class='eq' role='math' aria-label='τ egyenlő k m szorozva I'><i>τ</i> = <i>k</i><sub>m</sub> · <i>I</i></div><ul class='eq-parts'><li><strong>τ</strong>: a motor nyomatéka</li><li><strong>k<sub>m</sub></strong>: a motorállandó</li><li><strong>I</strong>: a tekercs árama</li></ul>" +
          "<p>A forgó motor a szögsebességgel arányos ellenfeszültséget kelt (back-EMF):</p><div class='eq' role='math' aria-label='U ind egyenlő k m szorozva ω'><i>U</i><sub>ind</sub> = <i>k</i><sub>m</sub> · <i>ω</i></div><ul class='eq-parts'><li><strong>U<sub>ind</sub></strong>: az indukált feszültség</li><li><strong>k<sub>m</sub></strong>: a motorállandó</li><li><strong>ω</strong>: a szögsebesség (rad/s)</li></ul>" +
          "<p>Az áramot a megmaradó feszültség hajtja:</p><div class='eq' role='math' aria-label='I egyenlő U mínusz U ind, osztva: R'><i>I</i> = <span class='fr'><span><i>U</i> − <i>U</i><sub>ind</sub></span><span><i>R</i></span></span></div><ul class='eq-parts'><li><strong>I</strong>: a tekercs árama</li><li><strong>U</strong>: a kapocsfeszültség</li><li><strong>U<sub>ind</sub></strong>: az indukált feszültség</li><li><strong>R</strong>: a tekercs ellenállása</li></ul>" +
          "<p>Ezek állandósult állapotra igazak, a tekercs induktivitását elhanyagoljuk. Az alapjuk a mágneses térre merőleges vezetőre ható erő:</p><div class='eq' role='math' aria-label='F egyenlő B szorozva I szorozva l'><i>F</i> = <i>B</i> · <i>I</i> · <i>l</i></div><ul class='eq-parts'><li><strong>F</strong>: a vezetőre ható erő</li><li><strong>B</strong>: a mágneses indukció</li><li><strong>I</strong>: a vezető árama</li><li><strong>l</strong>: a vezető hossza</li></ul>" +
          "<h3>Mi történik indításkor?</h3>" +
          "<ol><li>Áll a motor: nincs ellenfeszültség, nagy az áram és a nyomaték.</li><li>Gyorsul: nő az ellenfeszültség, csökken az áram és a nyomaték.</li><li>Egyensúly: a motor nyomatéka egyenlő a terhelésével, a fordulatszám állandó.</li></ol>" +
          "<p>Terhelés alatt " + UI + " kisebb U-nál, mert áram kell a nyomatékhoz. Csak terheletlenül igaz, hogy " + UI + " ≈ U. Nagyobb terhelésnél ezért kisebb a fordulatszám. A feszültség változtatása a nyomaték–szögsebesség egyenest párhuzamosan tolja el.</p>" +
          "<p><strong>Példa:</strong> U = 12 V, R = 1 Ω, " + KM + " = 0,05 N·m/A. Álló motornál I = 12 / 1 = <strong>12 A</strong> és τ = 0,05 · 12 = <strong>0,6 N·m</strong>. Terheletlenül ω = 12 / 0,05 = <strong>240 rad/s</strong>, kb. 2290 1/min.</p>" +
          "<h3>A H-híd kényes pontjai</h3>" +
          "<ul><li><strong>Fékezés:</strong> A + B vagy C + D zárva, a kapcsok összekötve: U = 0. Ekkor I = −" + UI + " / R, az áram és a nyomaték iránya megfordul. Álló motornál " + UI + " = 0, ezért nincs áram.</li>" +
          "<li><strong>Holtidő:</strong> a kapcsoló nem pillanatszerűen nyit. Azonos oldali felső és alsó kapcsoló váltásakor ezért rövid ideig mindkettő nyitva marad.</li></ul>" + FIG_DEAD +
          "<ul><li><strong>Szabadonfutó dióda:</strong> a kapcsolókkal párhuzamos dióda. A tekercs árama nem tud egyik pillanatról a másikra megszűnni; kikapcsoláskor a dióda vezeti tovább, különben nagy feszültségcsúcs keletkezne.</li></ul>" +
          "<h3>Kvadratúra és felbontás</h3>" + FIG_QUAD +
          "<p>Az állapotsor: <strong>00 → 10 → 11 → 01 → 00</strong>. Ebben az irányban minden lépés +1, visszafelé −1. Egyszerre egyetlen jel vált, ezért az átlós ugrás (00 ↔ 11 vagy 10 ↔ 01) hibát jelez: kimaradt egy lépés.</p>" +
          "<p>Egy periódusban a két jelnek összesen négy éle van. Egy 1000 impulzus/fordulatos enkóderrel ez 4000 lépés, tehát 360° / 4000 = <strong>0,09°</strong> a felbontás. A negyed periódusos eltolás negyed osztásnyi távolságot jelent a két kapu közt, vagy annak páratlan többszörösét.</p>" +
          "<h3>Szlip</h3><p>Aszinkron motornál a forgórész lemarad a forgó mezőtől:</p><div class='eq' role='math' aria-label='s egyenlő n 0 mínusz n, osztva: n 0'><i>s</i> = <span class='fr'><span><i>n</i><sub>0</sub> − <i>n</i></span><span><i>n</i><sub>0</sub></span></span></div><ul class='eq-parts'><li><strong>s</strong>: a szlip, vagyis a lemaradás aránya</li><li><strong>n<sub>0</sub></strong>: a forgó mező fordulatszáma</li><li><strong>n</strong>: a forgórész fordulatszáma</li></ul><p>Példa: 1500 és 1440 1/min esetén 60 / 1500 = <strong>4 %</strong>.</p>" +
          `<div data-widget></div>` +
          THINK(`Megfogod a forgó motor tengelyét, és lefékezed állóra. Nő vagy csökken az áram?`, `<strong>Nő.</strong> Eltűnik az ellenfeszültség, ami eddig visszafogta. Ezért ég le a beszorult motor.`) +
          SAY(`A nyomaték a motorállandó és az áram szorzata, az indukált feszültség a motorállandó és a szögsebesség szorzata, az áram a kettő különbsége osztva az ellenállással. Álló motornál nincs ellenfeszültség, ezért nagy az áram. A hídnál holtidő kell a váltáskor, és szabadonfutó dióda a tekercs áramának.`),
        widget: motorWidget,
        keyPoints: ["τ = motorállandó · I; indukált feszültség = motorállandó · ω; I = (U − indukált feszültség) / R.", "Példa: 12 V, 1 Ω, 0,05 N·m/A: állva 12 A és 0,6 N·m, terheletlenül 240 rad/s.", "Holtidő: váltáskor rövid ideig mindkét azonos oldali kapcsoló nyitva.", "Szabadonfutó dióda: továbbvezeti a tekercs áramát.", "1000 impulzus/fordulat négy éllel: 4000 lépés, 0,09°."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "B; C; R12–R17; R67; R68",
        title: "Felelet-vázlat: a teljes tétel sorrendben",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a kávéra: <strong>ajtócsukó</strong> (rugó, fék, PD) → <strong>hinta</strong> (energia) → <strong>beragadt fiók</strong> (súrlódás, I tag) → <strong>mágnes kergeti a mágnest</strong> (motorok) → <strong>hol jár a kar</strong> (útmérés) → <strong>négy kapcsoló</strong> (H-híd) → <strong>lökdösött kerék</strong> (PWM).`) +
          "<p>Négy rajzot tudj fejből: <strong>tömeg–rugó–csillapító</strong>, <strong>válaszgörbék</strong>, <strong>H-híd</strong>, <strong>PWM-jel</strong>.</p>" +
          "<h3>1. A robotcsukló egyszerűsített dinamikai modellje (1. rajz)</h3>" + FIG_MODEL +
          "<ul><li>Csuklónként külön vizsgáljuk. Csúszó: m, k, b, x. Forgó: J, torziós merevség, torziós csillapítás, φ. Matematikailag azonosak.</li>" +
          "<li>m · ẍ + b · ẋ + k · x = 0, ahol x a céltól mért kitérés.</li><li>Normálalak: ẍ + 2 · D · α · ẋ + α² · x = 0, ahol α = √(k / m) a saját körfrekvencia, D = b / (2 · m · α) a relatív csillapítási tényező.</li>" +
          "<li>Korlát: a valódi kar csatolt és nem lineáris.</li></ul>" +
          "<h3>2. A PD és a PID elvi működése (2. rajz)</h3>" + FIG_RESPD +
          "<ul><li>Hiba: " + Xe + " = " + Xd + " − x. <strong>P tag = rugó</strong> (k · " + Xe + "), <strong>D tag = csillapító</strong> (b · " + dXe + ").</li>" +
          "<li>Csak P tag: csillapítatlan lengés (D = 0). 0&nbsp;&lt; D &lt; 1: csillapodó lengés. D = 1: kritikus, erre hangolunk. D &gt; 1: lassú.</li>" +
          "<li><strong>PID:</strong> F = k · " + Xe + " + " + IT + " · ∫" + Xe + " dt + b · " + dXe + ". Az I tag a maradó hibát szünteti meg.</li>" +
          "<li>A P tag túl nagy erősítése a mintavételezés miatt instabil rendszert adhat. Hangolás: P és D tag, majd kevés I tag, korlátozott összeggel (anti-windup).</li></ul>" +
          "<h3>3. Energetikai viszonyok</h3>" +
          "<ul><li>Helyzeti: ½ · k · " + Xe + "², mozgási: ½ · m · ẋ². Csillapítás nélkül egymásba alakulnak, az összegük állandó.</li><li>A csillapító nem konzervatív: dE/dt = −b · ẋ². Hővé alakítja az energiát, ezért hal el a lengés.</li></ul>" +
          "<h3>4. Száraz súrlódás és kiküszöbölése</h3>" +
          "<ul><li>F<sub>s</sub> = −μ · m · g · sgn(ẋ): állandó nagyságú, a mozgással ellentétes, nem lineáris.</li><li>Hatása: maradó hiba, álló tömegre |" + Xe + "| ≤ μ · m · g / k.</li>" +
          "<li>Kiküszöbölés: <strong>I tag</strong>; ára a lengési hajlam. Más mód: súrlódáskompenzáció, jobb csapágyazás, kenés.</li></ul>" +
          "<h3>5. Motortípusok</h3>" +
          "<ul><li><strong>Kefés DC:</strong> kommutátor és kefe; egyszerű hajtás, de kopik. τ = " + KM + " · I, " + UI + " = " + KM + " · ω.</li>" +
          "<li><strong>Léptető:</strong> nyílt hurokban pozicionál, a billenőnyomaték fölött lépést veszít.</li>" +
          "<li><strong>BLDC, PMSM:</strong> mágnes a forgórészen, háromfázisú állórész, szinkron; nagy teljesítménysűrűség, a forgórész helyzete kell. Korszerű robotokban ez a jellemző.</li>" +
          "<li><strong>Aszinkron:</strong> kalickás forgórész, szlip, frekvenciaváltó; ipari hajtás.</li></ul>" +
          "<h3>6. Útmérő rendszerek</h3>" +
          "<ul><li>Analóg (potenciométer, rezolver) vagy digitális (enkóder).</li><li>Közvetlen (a csuklón) vagy közvetett (a motortengelyen).</li>" +
          "<li>Abszolút (Gray-kódos tárcsa) vagy inkrementális: A és B csatorna negyed periódus eltolással, 00 → 10 → 11 → 01, referenciafelvétel kell.</li></ul>" +
          "<p>A digitális hajtástechnika kapcsolókkal, számítógéppel vezérelve állítja az irányt (H-híd) és a sebességet (PWM).</p>" +
          "<h3>7. A H-híd működése (3. rajz)</h3>" + FIG_BRIDGE +
          "<ul><li>A + D: egyik irány. B + C: másik irány. A + B vagy C + D: fékezés. Egyik sem: kifutás.</li><li>A + C vagy B + D: rövidzár, tiltott. Váltáskor holtidő kell, a tekercs áramát szabadonfutó dióda vezeti tovább.</li></ul>" +
          "<h3>8. Impulzusszélesség-moduláció (4. rajz)</h3>" + FIG_PWM +
          "<ul><li>Állandó T, változó d; kitöltési tényező = d / T.</li><li>A hídon a felső kapcsoló (A vagy B) jár ki-be, a másik (D vagy C) zárva marad. A kikapcsolt szakaszban a motor kapcsain 0 V, az áram az alsó ágban, dióda segítségével kering tovább.</li><li>A motorra jutó átlagfeszültség a tápfeszültség d / T-szerese. A tekercs induktivitása és a forgórész tehetetlensége simítja ki.</li>" +
          "<li>Zárás: az irányt a H-híd átlója, a sebességet a kitöltési tényező adja.</li></ul>" +
          "<h3>Gyakori hibák</h3>" +
          "<ul><li>Összekevert D: a D tag erősítése b, a D szám a relatív csillapítási tényező, a D kapcsoló a híd jobb alsó eleme.</li><li>Rossz előjel: a rugó- és a csillapítóerő a mozgásegyenlet jobb oldalán negatív.</li><li>Az, hogy A + B-nél nem folyik áram, csak álló motorra igaz.</li></ul>",
        keyPoints: ["Négy rajz: modell, válaszgörbék, H-híd, PWM.", "Sorrend: modell, PD és PID, energia, súrlódás, motorok, útmérők, H-híd, PWM.", "Mindig mondd ki, melyik D-ről beszélsz.", "Zárás: irány a híd átlójából, sebesség a kitöltési tényezőből."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a robotcsukló feladata, és mi a hiba?", a: "A megadott helyzetbe menni és ott maradni. Hiba = cél − tényleges helyzet." },
      { level: "alap", q: "Mi a robotcsukló egyszerűsített dinamikai modellje?", a: "Egy tömeg, amelyet rugó és csillapító párhuzamosan köt a falhoz. Egyszerre egy csuklót nézünk." },
      { level: "alap", q: "Minek felel meg a P tag és a D tag a modellben?", a: "A P tag a rugó: a hibával arányosan húz. A D tag a csillapító: a sebességgel arányosan fékez." },
      { level: "alap", q: "Miért PD-szabályozó az ajtócsukó?", a: "A rugója a csukott állás felé húz (P tag), a csillapítója fékez (D tag). A cél állandó: a csukott állás." },
      { level: "alap", q: "Mi történik kevés, illetve túl sok csillapításnál?", a: "Kevésnél a tömeg túlfut és leng, túl soknál lassan simul be." },
      { level: "alap", q: "Miért fut túl a tömeg a célon csillapítás nélkül?", a: "A célnál a rugó már laza, de a tömeg éppen ott a leggyorsabb, a lendülete továbbviszi." },
      { level: "alap", q: "Mit okoz a száraz súrlódás a PD-szabályozónál?", a: "Maradó hibát: a cél közelében a gyenge rugóerő nem győzi le a súrlódást, a csukló előbb megáll." },
      { level: "alap", q: "Hogyan segít az I tag a súrlódás ellen?", a: "Összegyűjti a hibát, és az ereje addig nő, míg a csukló meg nem indul." },
      { level: "alap", q: "Sorold fel az aktív csukló hajtásának részeit!", a: "Vezérlő, teljesítményelektronika, motor, hajtómű, útmérő." },
      { level: "alap", q: "Mi a különbség az abszolút és az inkrementális útmérő között?", a: "Az abszolút azonnal a helyzetet adja. Az inkrementális csak a változást, ezért tudni kell, honnan indult." },
      { level: "alap", q: "Mire való a H-híd és a PWM?", a: "A H-híd a motor forgásirányát, a PWM a sebességét állítja, kapcsolókkal. PWM-nél az átló egyik kapcsolója jár ki-be, a másik zárva marad." },
      { level: "halado", q: "Mi a forgó csukló megfelelője az m, k, b és x mennyiségeknek?", a: "J tehetetlenségi nyomaték, torziós merevség, torziós csillapítás és φ szög." },
      { level: "halado", q: "Írd fel a PD-szabályozó erejét!", a: "F = k · x_e + b · ẋ_e, ahol x_e = x_d − x. Álló célnál a második tag −b · ẋ." },
      { level: "halado", q: "Mi a kritikus csillapítás?", a: "Az a csillapítás, amelynél a rendszer már nem leng. A lengésmentes beállások közül a leggyorsabb." },
      { level: "halado", q: "Milyen energiák vannak a modellben, és hogyan alakulnak csillapítás nélkül?", a: "Helyzeti: ½ · k · x_e². Mozgási: ½ · m · ẋ². Egymásba alakulnak, az összegük állandó." },
      { level: "halado", q: "Miért nem konzervatív erő a csillapítóé?", a: "Energiát von el a mozgásból, hővé alakítja, és nem adja vissza." },
      { level: "halado", q: "Miben tér el a száraz súrlódás a csillapítástól?", a: "Nagysága nem függ a sebességtől, és az álló tömeget is megfoghatja. A csillapítóerő álló tömegnél nulla." },
      { level: "halado", q: "Mi az I tag ára?", a: "Képzeletbeli energiatárolóként növeli a lengésre való hajlamot, rosszul beállítva instabil." },
      { level: "halado", q: "Mi a kommutátor és a kefe dolga a kefés DC motorban?", a: "Megfordítja a forgó tekercs áramát, hogy a nyomaték iránya állandó maradjon." },
      { level: "halado", q: "Mi a léptetőmotor előnye, hátránya és a billenőnyomaték?", a: "Nyílt hurokban is pozicionál, de lépést veszthet, és állva is áramot vesz fel. A billenőnyomaték a legnagyobb terhelés, amelynél még lép." },
      { level: "halado", q: "Miért jellemző a korszerű robotokban a BLDC (kefe nélküli egyenáramú) és a PMSM (állandó mágneses szinkron) motor?", a: "Nagy a teljesítménysűrűsége, nincs kopó kefe, jól hűthető. Cserébe ismerni kell a forgórész helyzetét." },
      { level: "halado", q: "Hogyan működik az aszinkron motor?", a: "A háromfázisú állórész forgó mezőt kelt, a kalickás forgórész kissé lemaradva követi (szlip). Fordulatszámát frekvenciaváltó állítja." },
      { level: "halado", q: "Hogyan adja meg az irányt a kétcsatornás enkóder?", a: "Az A és a B jel negyed periódussal eltolt. Az irányt az mutatja, melyik vált előbb." },
      { level: "halado", q: "Mi a referenciafelvétel, és melyik enkóderhez kell?", a: "Az inkrementálishoz: bekapcsolás után a csukló egy ismert pontra megy, és ott nullázza a számlálót." },
      { level: "halado", q: "Sorold fel a H-híd állásait!", a: "A + D: egyik irány. B + C: másik irány. A + B vagy C + D: fékezés. Egyik sem: kifutás. A + C vagy B + D: tiltott rövidzár." },
      { level: "halado", q: "Mi a kitöltési tényező, és miért működik a PWM?", a: "d / T: a bekapcsolt idő és a periódusidő aránya. A tekercs induktivitása és a forgórész tehetetlensége kisimítja a kapcsolgatást." },
      { level: "intenziv", q: "Írd fel a mozgásegyenletet és a normálalakját!", a: "m · ẍ + b · ẋ + k · x = 0, illetve ẍ + 2 · D · α · ẋ + α² · x = 0, ahol α = √(k/m) és D = b / (2 · m · α)." },
      { level: "intenziv", q: "Milyen gyökök tartoznak a 0\u00a0< D < 1, D = 1 és D > 1 esethez?", a: "Komplex konjugált pár (csillapodó lengés); két egyforma valós (kritikus); két különböző valós (túlcsillapított)." },
      { level: "intenziv", q: "m = 2 kg, k = 200 N/m. Mekkora α és a kritikus b?", a: "α = √(200/2) = 10 rad/s, b = 2 · m · α = 40 N·s/m." },
      { level: "intenziv", q: "Mekkora lehet a maradó hiba súrlódásnál, álló tömegre?", a: "Legfeljebb μ · m · g / k. Például μ = 0,1, m = 2 kg, k = 200 N/m esetén kb. 9,8 mm." },
      { level: "intenziv", q: "Írd fel a teljes PID-törvényt a modell jelöléseivel!", a: "F = k · x_e + I_t · ∫x_e dt + b · ẋ_e, ahol I_t az I tag erősítése." },
      { level: "intenziv", q: "Mi az anti-windup?", a: "Az I tag összegének korlátozása, hogy tartós hibánál, például elakadt karnál ne töltődjön túl." },
      { level: "intenziv", q: "Mi a kaszkád szabályozás három hurka?", a: "Kívül a pozíció, benne a sebesség, legbelül a nyomaték (áram)." },
      { level: "intenziv", q: "Írd fel a DC motor három egyenletét!", a: "τ = k_m · I; U_ind = k_m · ω; I = (U − U_ind) / R." },
      { level: "intenziv", q: "Mi a holtidő, és mi a szabadonfutó dióda szerepe a H-hídban?", a: "Holtidő: azonos oldali váltáskor rövid ideig mindkét kapcsoló nyitva, hogy ne legyen rövidzár. A dióda kikapcsoláskor továbbvezeti a tekercs áramát." },
      { level: "intenziv", q: "Mi az enkóder állapotsora, és mekkora a felbontás 1000 impulzus/fordulatnál?", a: "00 → 10 → 11 → 01 → 00, visszafelé fordítva. Négy éllel 4000 lépés, 0,09°." }
    ],

    quiz: [
      { level: "alap", q: "Egy csukló 20°-on áll, a célja 50°. A szabályozó P tagja rugóként dolgozik. Mikor húz a legerősebben ezen az úton?", options: ["20°-nál, mert ott a legnagyobb a hiba", "35°-nál, mert ott a leggyorsabb a kar", "49°-nál, mert ott van közel a célhoz", "50°-nál, mert ott már elérte a célt"], answer: 0, explain: "A P tag ereje a hibával arányos. Induláskor 30° a hiba, a célnál nulla, ott a P tag már nem húz." },
      { level: "alap", q: "Egy ajtócsukó csillapítójából kifolyt az olaj, ezért alig fékez. Olyan ajtóról van szó, amelyet nem állít meg az ajtókeret. Mit látunk?", options: ["félúton megáll, és nyitva marad", "lassabban csukódik, mint azelőtt", "a csukott álláson átlendül és leng", "nem indul el a csukott állás felé"], answer: 2, explain: "A rugó ugyanúgy húz, de kevés a fékezés. Az ajtó lendülete átviszi a csukott álláson, ezért leng." },
      { level: "alap", q: "Csillapítás nélkül leng egy rugóra kötött tömeg. Milyen az energiája, amikor éppen a célon halad át?", options: ["a rugóban tárolt energia a legnagyobb", "a mozgási energia a legnagyobb", "a kétféle energia egyforma nagy", "az összes energia hővé alakult"], answer: 1, explain: "A célnál a rugó laza, a helyzeti energia nulla. Az egész energia a mozgásban van, ezért fut túl a tömeg." },
      { level: "alap", q: "Egy PD-szabályozós csukló a súrlódás miatt kicsivel a cél előtt megállt. Miért indítja el az I tag?", options: ["mert csökkenti a felületek súrlódását", "mert a csukló sebességével együtt nő", "mert közelebb hozza a célt a karhoz", "mert a hibát gyűjti, és egyre jobban hajt"], answer: 3, explain: "Az I tag az idővel összegyűlő hibával arányos erőt ad. Amíg van hiba, ez nő, végül legyőzi a súrlódást." },
      { level: "alap", q: "Bekapcsoláskor a robotnak azonnal tudnia kell, hol állnak a csuklói, mozgatás nélkül. Milyen útmérő kell hozzá?", options: ["inkrementális", "abszolút", "közvetett", "digitális"], answer: 1, explain: "Az abszolút útmérő bekapcsoláskor is a helyzetet adja. Az inkrementális csak a változást számolja; a másik két szó a mérés helyére és a jel fajtájára utal." },
      { level: "alap", q: "Egy motor A + D állásban, folyamatosan zárt kapcsolókkal forog. Mit tegyünk, hogy ugyanabba az irányba, tartósan, de lassabban forogjon?", options: ["zárjuk az A és a C kapcsolót egyszerre", "váltsunk át a B és C kapcsolópárra", "nyissuk ki mind a négy kapcsolót", "kapcsolgassuk gyorsan az A-t, D zárva"], answer: 3, explain: "Ha az A gyorsan ki-be jár, a D pedig zárva marad, a motor az átlagfeszültséget érzi, ami kisebb. A B + C megfordítaná, az A + C rövidzár, nyitott kapcsolókkal pedig kifutna és megállna." },
      { level: "halado", q: "Forgó csuklónál melyik mennyiség játssza a tömeg szerepét?", options: ["a tehetetlenségi nyomaték", "a torziós merevség", "a torziós csillapítás", "a csukló szögsebessége"], answer: 0, explain: "A tehetetlenségi nyomaték mondja meg, mennyire nehéz forgásba hozni a kart. A torziós merevség a rugó, a torziós csillapítás a csillapító megfelelője." },
      { level: "halado", q: "Kritikusan csillapított PD-szabályozón csak a D tag erősítését növeljük tovább. Mi változik?", options: ["megjelenik a túllövés", "merevebb lesz a rugó", "lassabb lesz a beállás", "gyorsul a lengés üteme"], answer: 2, explain: "A kritikusnál nagyobb csillapítás túlcsillapított rendszert ad: nem leng, de lassabban simul be. A rugó merevségét a P tag erősítése adja." },
      { level: "halado", q: "A száraz súrlódás is energiát von el. Mi vele mégis a gond PD-szabályozásnál?", options: ["gyors mozgásnál sokkal nagyobb, mint lassúnál", "a mozgás irányába ható erőt is ad", "a rugóban tárolt energiát növeli meg", "az álló csuklót a cél előtt megfoghatja"], answer: 3, explain: "A célhoz közel kicsi a rugóerő, a tapadás pedig álló helyzetben is hat. Nagysága nem függ a sebességtől, iránya a mozgással ellentétes." },
      { level: "halado", q: "Egy olcsó asztali gépen mérőrendszer nélkül, nyílt hurokban szeretnénk pozicionálni, kis terheléssel. Melyik motor illik ide?", options: ["kefés DC motor", "léptetőmotor", "PMSM motor", "aszinkron motor"], answer: 1, explain: "A léptetőmotor minden kapcsolásra egy lépést fordul, ezért a lépések számából tudjuk a helyzetét. A terhelés maradjon a billenőnyomaték alatt." },
      { level: "halado", q: "Miért kell a BLDC motorhoz ismerni a forgórész helyzetét?", options: ["hogy a jó tekercset kapcsolja az elektronika", "hogy a szénkefe a megfelelő helyre kerüljön", "hogy a szlip értékét állandóan tartani lehessen", "hogy a forgórész tekercse ne melegedjen túl"], answer: 0, explain: "Itt nincs kommutátor, a tekercseket elektronika kapcsolja a mágneses forgórész állása szerint. Kefe, szlip és forgó tekercs ebben a motorban nincs." },
      { level: "halado", q: "Egy forgó motor H-hídjában nyitunk minden kapcsolót, majd zárjuk a C-t és a D-t. Mi történik a második lépésben?", options: ["a motor ellenkező irányba indul", "a tápfeszültség rövidre záródik", "a motor a saját áramától fékeződik", "a motor tovább gyorsul ugyanarra"], answer: 2, explain: "A két alsó kapcsoló összeköti a motor kapcsait. A forgó motorban keletkező feszültség áramot hajt, ennek nyomatéka fékez. A táp nincs a körben." },
      { level: "halado", q: "Egy PWM-jel periódusideje 100 µs, ebből 30 µs a bekapcsolt idő. A táp 24 V. Mekkora az átlagfeszültség a motoron?", options: ["3,0 V", "7,2 V", "8,0 V", "16,8 V"], answer: 1, explain: "A kitöltési tényező 30 / 100 = 0,3, tehát 0,3 · 24 = 7,2 V. A 16,8 V a kikapcsolt idő arányából jönne ki." },
      { level: "intenziv", q: "m = 1 kg, k = 100 N/m. Mekkora b kell a kritikus csillapításhoz?", options: ["5 N·s/m", "10 N·s/m", "40 N·s/m", "20 N·s/m"], answer: 3, explain: "α = √(100 / 1) = 10 rad/s, és b = 2 · m · α = 2 · 1 · 10 = 20 N·s/m." },
      { level: "intenziv", q: "Egy PD-szabályozású csukló karakterisztikus gyökei −3 + 4i és −3 − 4i (1/s). Mit csinál a csukló egy új cél megadása után?", options: ["csillapodó lengéssel áll be", "lengés nélkül, lassan áll be", "állandó amplitúdóval leng tovább", "egyre nagyobb amplitúdóval leng"], answer: 0, explain: "A komplex konjugált pár lengést, a negatív valós rész csillapodást jelent: 0 < D < 1. Állandó lengéshez a valós résznek nullának kellene lennie." },
      { level: "intenziv", q: "Súrlódásos PD-szabályozásnál a k-t 200-ról 400 N/m-re emeljük, minden más marad. Hogyan változik a súrlódási sáv?", options: ["a négyszeresére nő", "a kétszeresére nő", "a felére csökken", "nullára csökken"], answer: 2, explain: "A sáv széle μ · m · g / k, tehát kétszeres k-nál feleakkora. Véges k mellett nem lesz nulla." },
      { level: "intenziv", q: "Mi jellemzi a dE/dt = −b · ẋ² energiamérleget, ha a cél áll, és nincs külső erő?", options: ["az energia a hiba előjele szerint nő vagy fogy", "az energia a fordulópontokon fogy a leggyorsabban", "az energia a célba érésig állandó, utána fogy", "az energia nagy sebességnél fogy a leggyorsabban"], answer: 3, explain: "Az elvont teljesítmény a sebesség négyzetével arányos. A fordulópontokon a sebesség nulla, ott éppen nincs elvonás, az előjel pedig a négyzet miatt nem számít." },
      { level: "intenziv", q: "Egy kar órákra elakadt, a szabályozójában van I tag. Mi történhet kiszabaduláskor anti-windup nélkül?", options: ["megáll, mert az I tag összege közben nullára fogy", "nagyot lendül, mert az I tag összege túltöltődött", "lassan indul, mert a D tag összege túltöltődött", "a helyén marad, mert a P tag elvesztette a célt"], answer: 1, explain: "Tartós hibánál az I tag összege folyamatosan nő. Ezért korlátozzák: ez az anti-windup. A D tag nem gyűjt, a P tag a pillanatnyi hibát nézi." },
      { level: "intenziv", q: "U = 12 V, R = 1 Ω, a motorállandó 0,05 N·m/A, a motor 100 rad/s-mal forog. Mekkora az árama?", options: ["7 A", "12 A", "5 A", "17 A"], answer: 0, explain: "Az indukált feszültség 0,05 · 100 = 5 V, ezért I = (12 − 5) / 1 = 7 A. A 12 A az álló motor árama." },
      { level: "intenziv", q: "Egy kétcsatornás enkóder 500 impulzust ad fordulatonként, és mind a négy élt számoljuk. Mekkora szög egy lépés?", options: ["0,72°", "0,36°", "0,18°", "0,09°"], answer: 2, explain: "500 · 4 = 2000 lépés fordulatonként, 360° / 2000 = 0,18°. A 0,72° akkor jönne ki, ha csak az impulzusokat számolnánk." }
    ],

    sources: ["docs/forras/NBXRT1HBNF.md: B1–B5, C1–C6, hibatábla H1–H13, H24–H27", "docs/forras/NBXRT1HBNF.md: G2 (R12–R17, R67, R68) – jóváhagyott tankönyvi pótlás"]
  };
  window.STUDY_TOPICS["17"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
  window.STUDY_TOPICS["17"].cards.forEach(function (c) { c.q = nb(c.q); c.a = nb(c.a); });
})();

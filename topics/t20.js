/* Topic 20 – Pick-and-place feladat programozása. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only (A2, A4, D, F, G1 R8, R9, G3 R18–R24, G4 R28, R29, G5 R31–R36, R72, G6 R38–R43, R73, R74, G7 R44–R50, G8 R51–R66).
   Conventions: side views with X right, Z up, base origin at the foot of the arm; mm and degrees, counter-clockwise positive.
   Only the joints that move the arm in the drawing plane are modelled (R2, R3, R5). All dimensions, speeds and times are example values. */
(function () {
  "use strict";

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
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t20-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = nb(fmt(v)); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t20w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t20w *{box-sizing:border-box}" +
    ".t20w .t20-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t20w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t20w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t20w button:disabled{opacity:.45;cursor:default}" +
    ".t20w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t20w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t20w .t20-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t20w .t20-sl b{color:var(--accent)}" +
    ".t20w .t20-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t20w .t20-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t20w .t20-box p{margin:0 0 4px}" +
    ".t20w .t20-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t20w .t20-lab{font-weight:700;margin:10px 0 2px}" +
    ".t20w .t20-ok{color:var(--good);font-weight:700}" +
    ".t20w .t20-no{color:var(--bad);font-weight:700}" +
    ".t20w .t20-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t20w .t20-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t20w .t20-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t20w dl{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:4px 10px;margin:4px 0 8px}" +
    ".t20w .t20-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t20w .t20-four button{padding:6px 2px;font-size:14px}" +
    ".t20w .t20-three{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}" +
    ".t20w .t20-three button{padding:6px 2px;font-size:14px}" +
    ".t20w dt{color:var(--muted)}" +
    ".t20w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t20w" });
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
  function nb(x) { return x.replace(/(\d) (mm\/s²|mm\/s|m\/s²|mm|cm|°\/s|m|s|kg|N|%|fok|fokos|fokkal|pont|ponttal)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
  function nbf(x) { return nb(x).replace(/ ([·/−]) /g, "\u00a0$1\u00a0"); } // keep short formulas together
  var C1 = "var(--sig1)", C2 = "var(--sig2)", C3 = "var(--sig3)", C4 = "var(--sig4)", BR = "var(--muted)", GO = "var(--good)", BA = "var(--bad)", TX = "var(--text)";
  var AC = "var(--accent)";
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
    p.el = h("div", { class: "t20-four2" }, [bB, bN, bP, bR]);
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
  function plus(p, q, k) { k = k === undefined ? 1 : k; return [p[0] + k * q[0], p[1] + k * q[1]]; }
  function dist(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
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
  function SYM(n, p) { return FC(f1(p[0]), f1(p[1]), n ? 13 : 6, TX) + (n ? FT(f1(p[0]), f1(p[1] + 4.7), n, BOLD) : ""); } // rotary joint: circle
  function TUBE(a, b, w) { return FL(xy(a) + " " + xy(b), TX, (w || 8) + 4, "stroke-linecap:round;") + FL(xy(a) + " " + xy(b), "var(--soft)", w || 8, "stroke-linecap:round;"); }
  function TCPM(p, hollow) { return '<path d="M' + f1(p[0]) + " " + f1(p[1] - 6) + ' l6 6 l-6 6 l-6 -6 z" style="fill:' + (hollow ? "var(--surface)" : C4) + ";stroke:" + (hollow ? C4 : "var(--surface)") + ";stroke-width:" + (hollow ? 2 : 1) + '"/>'; }
  function GROUND(x1, x2, y) { var s = FL(x1 + "," + y + " " + x2 + "," + y, TX, 2), x; for (x = x1 + 6; x <= x2; x += 12) s += FL(x + "," + y + " " + (x - 6) + "," + (y + 7), BR, 1.2); return s; }

  function svgBox(hh, label) { return sv("svg", { viewBox: "0 0 340 " + hh, role: "img", "aria-label": label }); }
  function picker(ctx, label, list, cls, on) { // [[key, text]]
    var bs = {}, el = h("div", { class: cls, role: "group", "aria-label": label }, list.map(function (t) {
      bs[t[0]] = btn(t[1], function () { touch(ctx); set(t[0]); on(t[0]); }); return bs[t[0]];
    }));
    function set(k) { list.forEach(function (t) { press(bs[t[0]], t[0] === k); }); }
    return { el: el, set: set };
  }
  function live() { return h("div", { class: "t20-box", "aria-live": "polite" }); }
  function say(box, lines) { clear(box); lines.forEach(function (l) { box.appendChild(h("p", { class: l[1] || null, text: l[0] })); }); }
  // Speed profile: distance s, speed v, acceleration a (deceleration the same). at(t) -> [distance, speed]
  function prof(s, v, a) {
    var tri = v * v / a > s + 1e-9, p = tri ? Math.sqrt(s * a) : v, ta = p / a, tc = tri ? 0 : (s - p * p / a) / p, T = 2 * ta + tc;
    return { T: T, ta: ta, tc: tc, p: p, tri: tri, at: function (t) {
      t = clip(t, 0, T);
      if (t < ta) return [a * t * t / 2, a * t];
      if (t <= ta + tc) return [p * ta / 2 + p * (t - ta), p];
      var r = T - t; return [s - a * r * r / 2, a * r];
    } };
  }
  function DOT(x, y, c) { return FC(f1(x), f1(y), 6.5, c) + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="2.2" style="fill:' + c + '"/>'; } // axis towards the viewer
  function CROSS(x, y, c) { return FC(f1(x), f1(y), 6.5, c) + FL(f1(x - 4) + "," + f1(y - 4) + " " + f1(x + 4) + "," + f1(y + 4), c, 1.8) + FL(f1(x - 4) + "," + f1(y + 4) + " " + f1(x + 4) + "," + f1(y - 4), c, 1.8); } // away from the viewer
  function AXES(p, u, v, len, c, third, n, L) {
    function end(d) { return [p[0] + d[0] * len, p[1] + d[1] * len]; }
    var a = end(u), b = end(v);
    var s = FL(xy(p) + " " + xy(a), c, 3) + FA(+f1(p[0]), +f1(p[1]), +f1(a[0]), +f1(a[1]), c) + FL(xy(p) + " " + xy(b), c, 3) + FA(+f1(p[0]), +f1(p[1]), +f1(b[0]), +f1(b[1]), c) + (third === "dot" ? DOT : CROSS)(p[0], p[1], c);
    if (L) { L.block(p[0], p[1], 8, 1); L.block(a[0], a[1], 5, 1); L.block(b[0], b[1], 5, 1); L.block((p[0] + a[0]) / 2, (p[1] + a[1]) / 2, 5); L.block((p[0] + b[0]) / 2, (p[1] + b[1]) / 2, 5);
      L.put(a[0], a[1], n[0], fc(c)); L.put(b[0], b[1], n[1], fc(c)); if (n[2]) L.put(p[0], p[1], n[2], fc(c), 9); }
    return s;
  }
  function FOOT(x, y) { return '<path d="M' + (x - 24) + " " + y + " h48 l-11 -9 h-26 z\" style=\"fill:var(--muted)\"/>"; }

  // ---------------------------------------------------------------- arm in side view (X right, Z up, base origin at the foot, mm)
  var J0 = 320, J1 = 430, J2 = 400, JT = 190;                     // shoulder height, two links, wrist -> TCP
  function fk(q) { // absolute angle of link 1, elbow angle; the tool always hangs straight down
    var s = [0, J0], e = plus(s, [cs(q[0]), sn(q[0])], J1), w = plus(e, [cs(q[0] + q[1]), sn(q[0] + q[1])], J2);
    return { s: s, e: e, w: w, t: plus(w, [0, -1], JT) };
  }
  function ik(p) { // elbow up; null: out of reach
    var x = p[0], y = p[1] + JT - J0, c = (x * x + y * y - J1 * J1 - J2 * J2) / (2 * J1 * J2);
    if (c > 1 || c < -1) return null;
    var b = -Math.acos(c) / D2R;
    return [Math.atan2(y, x) / D2R - Math.atan2(J2 * sn(b), J1 + J2 * cs(b)) / D2R, b];
  }
  // R5 turns by minus the sum of the other two in the same rhythm, so the tool stays vertical in a joint move as well.
  var JV = 180, JA = 720;                                         // example joint limits, deg/s and deg/s2
  function moveJ(A, B, pct) { // at(f), f: share of the time
    var a = ik(A), b = ik(B), d = [b[0] - a[0], b[1] - a[1]], m = Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[0] + d[1]), 1e-6), P = prof(m, JV * pct / 100, JA);
    return { T: P.T, at: function (f) { var g = P.at(P.T * f)[0] / m; return fk([a[0] + d[0] * g, a[1] + d[1] * g]).t; } };
  }
  function moveL(A, B, v) {
    var L = Math.max(dist(A, B), 1e-6), P = prof(L, v, 1000);
    return { T: P.T, at: function (f) { return plus(A, plus(B, A, -1), P.at(P.T * f)[0] / L); } };
  }
  function pathOf(P, M) { var o = [], i; for (i = 0; i <= 40; i++) o.push(xy(P(M.at(i / 40)))); return o.join(" "); }

  var TB = 100, OW = 60, OH = 70;                                 // table top, width and height of the object
  var PF = [400, TB + OH / 2], PL = [740, TB + OH / 2], APP = 100, PM1 = [400, PF[1] + APP], PM2 = [740, PL[1] + APP], PA = [560, 470];
  var JC = C1, LC = C2, GC = C3;                                  // joint move, linear move, gripper
  function OBJ(P, S, c, tilt) { // object, c: its centre in mm
    var p = P(c), w = OW * S, k = OH * S;
    return '<rect x="' + f1(p[0] - w / 2) + '" y="' + f1(p[1] - k / 2) + '" width="' + f1(w) + '" height="' + f1(k) + '"' + (tilt ? ' transform="rotate(' + tilt + ")\"" : "") + ' style="fill:var(--warn);stroke:var(--text);stroke-width:1.5"/>';
  }
  // Gripper from height top (mm above the TCP) down to the finger tips; half: half opening in mm
  var GY = 72; // cross piece above the TCP: clears the object when the finger tips reach the table
  function JAWS(P, S, t, half, top) {
    var w = 10 * S, x = half + 5, a = P(plus(t, [0, top])), b = P(plus(t, [0, GY])), l = P(plus(t, [-x, GY])), l2 = P(plus(t, [-x, -15])), r = P(plus(t, [x, GY])), r2 = P(plus(t, [x, -15])), g = P(plus(t, [-50, GY])), k = P(plus(t, [50, GY]));
    return FL(xy(a) + " " + xy(b), GC, Math.max(4, w)) + FL(xy(g) + " " + xy(k), GC, Math.max(4, w * 1.3)) + FL(xy(l) + " " + xy(l2), GC, w) + FL(xy(r) + " " + xy(r2), GC, w);
  }
  function ARM(P, S, t, half, faded) {
    var k = fk(ik(t)), f = P([0, 0]), s = P(k.s), e = P(k.e), w = P(k.w), fl = P(plus(k.w, [0, -1], 62));
    return (faded ? '<g style="opacity:.45">' : "<g>") + FOOT(+f1(f[0]), +f1(f[1])) + TUBE([f[0], f[1] - 12], s) + TUBE(s, e) + TUBE(e, w) + TUBE(w, fl, 6) + FL(f1(fl[0] - 9) + "," + f1(fl[1] + 2) + " " + f1(fl[0] + 9) + "," + f1(fl[1] + 2), TX, 5) +
      JAWS(P, S, t, half, 125) + SYM("R1", [f[0], f[1] - 42]) + SYM("R2", s) + SYM("R3", e) + SYM("R5", w) + "</g>";
  }
  function TABLES(P, S, xs, floor) {
    return xs.map(function (x) { var a = P([x - 100, TB]), l = 200 * S; return FL(f1(a[0] + 8) + "," + f1(a[1] + 4) + " " + f1(a[0] + 8) + "," + floor, BR, 4) + FL(f1(a[0] + l - 8) + "," + f1(a[1] + 4) + " " + f1(a[0] + l - 8) + "," + floor, BR, 4) + FR(f1(a[0]), f1(a[1]), f1(l), 7, BR, "var(--soft)", 1); }).join("");
  }
  function dotP(p, c, r) { return FC(f1(p[0]), f1(p[1]), r || 5, c || TX, c || TX); }

  // The whole cycle. kind: j joint, l linear, g gripper, w wait. n: short name, e: explanation in plain words
  var CYC = [
    { k: "w", at: PA, d: 0.5, n: "alaphelyzet", e: "A robot biztonságos helyen áll, a megfogó nyitva. Ellenőrzi, hogy van-e tárgy, és szabad-e a lerakóhely.", v: "0", s: "áll" },
    { k: "j", a: PA, b: PM1, p: 60, n: "a felvétel fölé", e: "Gyors átállás a tárgy fölé, a megközelítési pontba.", v: "60 %", s: "itt elég átsimítás is" },
    { k: "l", a: PM1, b: PF, p: 80, n: "le a tárgyhoz", e: "Lassan, egyenesen lefelé. A nyitott pofák a tárgy két oldalára kerülnek.", v: "80 mm/s", s: "pontos megállás" },
    { k: "g", at: PF, d: 0.4, n: "a megfogó zár", e: "A kar pontosan a felvételi pontban áll, a pofák összezárnak.", v: "0", s: "áll" },
    { k: "w", at: PF, d: 0.3, n: "várakozás, ellenőrzés", e: "Megjön a jel, hogy a pofák tárgyat fogtak meg (tárgyra zártak). Utána a program átvált a nagyobb teherre.", v: "0", s: "áll" },
    { k: "l", a: PF, b: PM1, p: 120, n: "fel a tárggyal", e: "Egyenesen felfelé, így a tárgy nem akad a szomszédjába.", v: "120 mm/s", s: "itt elég átsimítás is" },
    { k: "j", a: PM1, b: PM2, p: 40, n: "a lerakás fölé", e: "Átvitel szabad térben a lerakóhely fölé.", v: "40 %", s: "itt elég átsimítás is" },
    { k: "l", a: PM2, b: PL, p: 80, n: "le a lerakóhelyre", e: "Lassan, egyenesen lefelé, amíg a tárgy az asztalra ér.", v: "80 mm/s", s: "pontos megállás" },
    { k: "g", at: PL, d: 0.4, n: "a megfogó nyit", e: "A kar pontosan a lerakási pontban áll, a pofák szétnyílnak.", v: "0", s: "áll" },
    { k: "w", at: PL, d: 0.3, n: "várakozás, ellenőrzés", e: "Megszűnt a tárgyjel, és a pofák nyitva vannak. A program visszavált az üres megfogó adataira.", v: "0", s: "áll" },
    { k: "l", a: PL, b: PM2, p: 120, n: "fel üresen", e: "Egyenesen felfelé, hogy a pofák ne lökjék meg a letett tárgyat.", v: "120 mm/s", s: "itt elég átsimítás is" },
    { k: "j", a: PM2, b: PA, p: 60, n: "vissza az alaphelyzetbe", e: "Kezdődhet a következő tárgy.", v: "60 %", s: "pontos megállás" }
  ];
  CYC.forEach(function (c) { c.m = c.k === "j" ? moveJ(c.a, c.b, c.p) : c.k === "l" ? moveL(c.a, c.b, c.p) : { T: c.d, at: function () { return c.at; } }; });
  var CT = CYC.reduce(function (s, c) { return s + c.m.T; }, 0);  // cycle time of the example, s
  function cycAt(pos) { // pos: 0..12, a whole number means "this step has just ended"
    var i = clip(Math.ceil(pos - 1e-9) - 1, 0, 11), f = clip(pos - i, 0, 1), t = CYC[i].m.at(f), half = 40;
    if (i === 3) half = 40 - 10 * f; else if (i > 3 && i < 8) half = 30; else if (i === 8) half = 30 + 10 * f;
    var held = i > 3 && i < 8;
    return { i: i, f: f, t: t, half: half, out: i >= 3 && i < 8, sig: (i === 4 && f >= 0.3) || (i > 4 && i < 8), load: (i === 4 && f >= 0.9) || (i > 4 && i < 9) || (i === 9 && f < 0.9), held: held, obj: held ? t : i >= 8 ? PL : PF, time: CYC.slice(0, i).reduce(function (s, c) { return s + c.m.T; }, 0) + CYC[i].m.T * f };
  }
  function view(S, x0, y0) { return function (p) { return [x0 + p[0] * S, y0 - p[1] * S]; }; }

  // ---------------------------------------------------------------- static figures
  var FIG_PANELS = (function () {
    var N = ["1. fölé", "2. le", "3. megfog", "4. fel", "5. át", "6. le", "7. elenged", "8. fel"], s = "";
    N.forEach(function (n, i) {
      var x = 2 + (i % 4) * 85, y = 2 + Math.floor(i / 4) * 134, S = 0.36, P = function (p) { return [x + p[0] * S, y + 110 - p[1] * S]; };
      var left = i < 4, cx = i === 4 ? 113 : left ? 58 : 168, up = i === 0 || i === 3 || i === 4 || i === 7, t = [cx, up ? 145 : 35], held = i >= 2 && i <= 5, half = held ? 30 : 40;
      s += FR(x, y, 81, 128, "var(--border)", "var(--surface)", 6) + FL(xy(P([4, -1])) + " " + xy(P([106, -1])), BR, 3) + FL(xy(P([120, -1])) + " " + xy(P([222, -1])), BR, 3) +
        OBJ(P, S, held ? t : i < 2 ? [58, 35] : [168, 35]) + JAWS(P, S, t, half, up ? 125 : 235) + FT(x + 40.5, y + 124, n, i === 2 || i === 6 ? fc(GC) : BOLD);
    });
    return fig(268, "Nyolc kép: a megfogó a tárgy fölé megy, leereszkedik, megfogja, felemeli, átviszi, leereszti, elengedi, és üresen felemelkedik", s, "Egy tárgy átrakása nyolc képben. Bal oldalon a felvétel, jobb oldalon a lerakás helye.");
  })();

  function pointsFig(cap) {
    var S = 0.33, P = view(S, 44, 276), L = new Labels(340, 300), pts = [[PA, "A", TX], [PM1, "M1", TX], [PF, "F", TX], [PM2, "M2", TX], [PL, "L", TX]], s = "";
    var k = fk(ik(PA)); [[0, 127], k.s, k.e, k.w].forEach(function (q) { var z = P(q); L.block(z[0], z[1], 15, 1); });
    for (var i = 0; i <= 30; i++) [moveJ(PA, PM1, 60), moveJ(PM1, PM2, 40), moveJ(PM2, PA, 60)].forEach(function (M) { var z = P(M.at(i / 30)); L.block(z[0], z[1], 3, 0.8); });
    s += GROUND(4, 336, 276) + TABLES(P, S, [400, 740], 275) + ARM(P, S, PA, 40, true) + OBJ(P, S, PF) + '<g style="opacity:.35">' + OBJ(P, S, PL) + "</g>";
    [[PA, PM1], [PM1, PM2], [PM2, PA]].forEach(function (m) { s += FL(pathOf(P, moveJ(m[0], m[1], 60)), JC, 3); });
    [[PM1, PF], [PM2, PL]].forEach(function (m) { s += FL(xy(P(m[0])) + " " + xy(P(m[1])), LC, 3.5, "stroke-dasharray:6 4;"); });
    pts.forEach(function (p) { var z = P(p[0]); s += dotP(z, p[2], 5); L.block(z[0], z[1], p[1] === "F" || p[1] === "L" ? 11 : 6, 1); });
    function tag(x, y, t, c) { s += FT(f1(x), f1(y + 4.5), t, fc(c) + HALO); L.block(x, y, 9, 1); }
    [[PM1, PF, "2↓", "3↑"], [PM2, PL, "5↓", "6↑"]].forEach(function (v) { var a = P(v[0]), b = P(v[1]), y = (a[1] + b[1]) / 2; tag(a[0] - 14, y, v[2], LC); tag(a[0] + 14, y, v[3], LC); });
    var heads = [[PA, PM1, "1"], [PM1, PM2, "4"], [PM2, PA, "7"]].map(function (m) { var M = moveJ(m[0], m[1], 60), a = P(M.at(0.47)), b = P(M.at(0.56)); s += FA(+f1(a[0]), +f1(a[1]), +f1(b[0]), +f1(b[1]), JC); L.block(b[0], b[1], 8, 1); return [b, m[2]]; });
    pts.forEach(function (p) { var z = P(p[0]); L.put(z[0], z[1], p[1], BOLD + "font-size:15px;"); });
    heads.forEach(function (q) { L.put(q[0][0], q[0][1], q[1], fc(JC), 9); });
    s += FL("10,16 34,16", JC, 3) + FT(40, 20, "csuklómozgás", fc(JC), "start") + FL("150,16 174,16", LC, 3.5, "stroke-dasharray:6 4;") + FT(180, 20, "lineáris mozgás", fc(LC), "start");

    return fig(300, "Robotkar oldalnézetben az A alaphelyzetben, az M1 és M2 megközelítési ponttal a két asztal fölött, alattuk az F felvételi és az L lerakási ponttal", s + L.svg(), cap);
  }
  var FIG_POINTS = pointsFig("A: alaphelyzet. M1: megközelítési pont a felvétel fölött. F: felvételi pont. M2: megközelítési pont a lerakás fölött. L: lerakási pont. Az 1–7 számok a haladás sorrendje. (R1, R2, R3, R5: a kar forgó csuklói; az R4 és R6 csuklót nem rajzoltuk.)");
  var FIG_POINTS2 = pointsFig("Ezt rajzold le! A: alaphelyzet, M1 és M2: megközelítési pontok, F: felvétel, L: lerakás. A le és fel vezető szakasz lineáris, a többi csuklómozgás. Az 1–7 a sorrend: A, M1, F, M1, M2, L, M2, A.");

  var FIG_GRIPS = fig(268, "Négy megfogótípus: kétpofás mechanikus, vákuumos tapadókorong lapon, mágnes acéllemezen, lágy ujjak gyümölcs körül", (function () {
    function cell(i, a, b, inner) { var x = 2 + (i % 2) * 170, y = 2 + Math.floor(i / 2) * 134; return FR(x, y, 166, 128, "var(--border)", "var(--surface)", 6) + FT(x + 83, y + 104, a, BOLD) + FT(x + 83, y + 120, b, "") + '<g transform="translate(' + (x + 83) + " " + y + ')">' + inner + "</g>"; }
    return cell(0, "mechanikus", "két vagy három pofa", FL("0,6 0,26", GC, 6) + FL("-30,28 30,28", GC, 7) + FL("-22,28 -22,78", GC, 6) + FL("22,28 22,78", GC, 6) + FR(-19, 44, 38, 40, TX, "var(--warn)", 1)) +
      cell(1, "vákuumos", "sima, zárt felület", FL("0,6 0,46", GC, 6) + '<path d="M-7 44 h14 l13 22 h-40 z" style="fill:' + GC + '"/>' + FR(-56, 67, 112, 10, TX, "var(--soft)", 1) + FA(8, 28, 34, 28, C1) + FT(39, 32, "elszív", fc(C1), "start")) +
      cell(2, "mágneses", "ferromágneses tárgy", FL("0,6 0,34", GC, 6) + FR(-26, 34, 52, 26, GC, "var(--soft)", 3) + FT(0, 52, "É   D", BOLD) + FR(-56, 62, 112, 12, TX, "var(--muted)", 1)) +
      cell(3, "lágy", "kényes tárgy", FL("0,6 0,20", GC, 6) + FL("-24,22 24,22", GC, 7) + '<path d="M-22 22 Q-44 52 -20 78 M22 22 Q44 52 20 78" style="fill:none;stroke:' + GC + ';stroke-width:7;stroke-linecap:round"/>' + FC(0, 56, 26, TX, "var(--warn)"));
  })(), "A tárgy anyaga, felülete és érzékenysége dönt a típusról.");

  // Free-body drawing. m kg, a m/s2, mu, F set force per jaw (N)
  var G9 = 9.81;
  function up1(v) { return Math.ceil(v * 10 - 1e-6) / 10; } // shown need, rounded up so that it agrees with the verdict
  function need(m, a, mu, S) { return m * (G9 + a) * S / (2 * mu); }
  function bodyFig(m, a, mu, F) {
    var hold = F * mu * 2 >= m * (G9 + a) - 1e-9, fr = hold ? m * (G9 + a) / 2 : mu * F, W = m * G9, k = Math.min(112 / F, 84 / Math.max(fr, W)), L = new Labels(340, 262), s = "", cx = 170, cy = 122, hw = 34, hh = 36, fl = Math.max(fr * k, 15), wl = Math.max(W * k, 15), Fl = Math.max(F * k, 15), big = fr * k < 15 || W * k < 15 || F * k < 15;
    function ar(x1, y1, x2, y2, c) { return Math.hypot(x2 - x1, y2 - y1) >= 9 ? FL(x1 + "," + y1 + " " + f1(x2) + "," + f1(y2), c, 3) + FA(x1, y1, +f1(x2), +f1(y2), c) : FL(x1 + "," + y1 + " " + f1(x2) + "," + f1(y2), c, 5); }
    s += FR(cx - hw - 13, cy - 30, 11, 60, BR, "var(--soft)", 2) + FR(cx + hw + 2, cy - 30, 11, 60, BR, "var(--soft)", 2) + FR(cx - hw, cy - hh, 2 * hw, 2 * hh, TX, "var(--bg)", 2);
    s += ar(cx - hw - Fl, cy + 12, cx - hw, cy + 12, C1) + ar(cx + hw + Fl, cy + 12, cx + hw, cy + 12, C1) + ar(cx - hw, cy, cx - hw, cy - fl, GO) + ar(cx + hw, cy, cx + hw, cy - fl, GO) + ar(cx, cy, cx, cy + wl, BA) + dotP([cx, cy], TX, 3.5);
    s += FT(78, cy + 52, "F = " + num(F, 0) + " N", fc(C1)) + FT(262, cy + 52, "F = " + num(F, 0) + " N", fc(C1));
    s += FT(cx - hw - 20, 62, "Fs = " + nf(fr), fc(GO), "end") + FT(cx + hw + 20, 62, "Fs = " + nf(fr), fc(GO), "start") + FT(cx, f1(Math.max(cy + hh + 18, cy + wl + 18)), "m·g = " + nf(W), fc(BA));
    s += (a > 0 ? FL("322,150 322,104", C4, 2.5, "stroke-dasharray:4 3;") + FA(322, 112, 322, 104, C4) : "") + (hold ? "" : FT(336, 78, "a robot:", fc(C4), "end")) + FT(336, 94, "a = " + num(a, 1) + " m/s²", fc(C4), "end") + FT(12, 20, "a tárgyra ható erők", BOLD, "start") + (big ? FT(12, 37, "a kis erők nyila nagyítva", "", "start") : "");
    return s;
  }
  function nf(v) { return v < 9.95 ? num(v, 1) + " N" : num(v, 0) + " N"; }
  var FIG_BODY = fig(196, "A tárgyra ható erők: a két pofa vízszintesen befelé nyomja, a két oldalán felfelé mutató súrlódási erő ébred, a közepén a súly lefelé mutat", bodyFig(1, 5, 0.3, 50), "m = 1 kg, a = 5 m/s², μ = 0,3, beállított erő pofánként 50 N. Az erőnyilak hossza arányos az erővel. A zöld szaggatott nyíl gyorsulás, nem erő.");

  var FIG_FLOW = fig(610, "Hibakezelés folyamatábrája: négy ellenőrzés igen és nem ággal; a várakozás és az újrapróbálás ága visszatér az első ellenőrzéshez, a megállás külön végállapot", (function () {
    var s = "", y = 34, first = y;
    function box(x, y, w, hh, lines, col, fill, rx, st) {
      s += FR(x, y, w, hh, col, fill, rx);
      lines.forEach(function (t, j) { s += FT(x + w / 2, y + hh / 2 + 4.5 + (j - (lines.length - 1) / 2) * 17, t, st); });
    }
    function stop(y, hh, lines) { box(208, y, 114, hh, lines, BA, "var(--soft)", 4, BOLD); }
    function back(y, label) { s += FL("322," + y + " 332," + y + " 332,8", TX) + FT(322, y - 26, label, "", "end"); }
    function down(y1, y2, label) { s += FA(230, y1, 230, y2, BA) + FT(238, y1 + 15, label, "", "start"); }
    [
      [1, ["Van tárgy? Szabad", "a lerakóhely?"], ["vár, figyel", "(időkorlát)"], ["ha teljesül", "lejárt"]],
      [0, ["fölé, le, a megfogó zár"]],
      [1, ["Időkorláton belül", "megjött a tárgyjel?"], ["nyit, felmegy,", "újra"], ["1. kísérlet után", "2. után"]],
      [0, ["fel, átvisz"]],
      [1, ["Útközben végig", "megvan a tárgyjel?"], ["megáll, jelez:", "elejtett tárgy"]],
      [0, ["le, a megfogó nyit"]],
      [1, ["Megszűnt a jel, és", "nyitva a megfogó?"], ["megáll, jelez:", "beragadt tárgy"]],
      [0, ["fel, jöhet a következő"]]
    ].forEach(function (r, i, all) {
      var hh = r[0] ? 58 : 34;
      box(4, y, 168, hh, r[1], r[0] ? "var(--warn)" : BR, r[0] ? "var(--surface)" : "var(--soft)", r[0] ? 16 : 4, r[0] ? BOLD : "");
      if (r[0]) {
        s += FA(172, y + 29, 208, y + 29, BA) + FT(190, y + 22, "nem", fc(BA));
        if (r[3]) { // retry: back to the first check, or stop
          box(208, y, 114, 42, r[2], BA, "var(--surface)", 4, "");
          back(y + 21, r[3][0]); down(y + 42, y + 64, r[3][1]); stop(y + 64, 26, ["megáll, jelez"]);
        } else stop(y, hh, r[2]);
      }
      var gap = r[3] ? 26 : i === 1 || i === 2 ? 50 : 26;
      if (i < all.length - 1) { s += FA(88, y + hh, 88, y + hh + gap, r[0] ? GO : TX); if (r[0]) s += FT(98, y + hh + 17, "igen", fc(GO), "start"); }
      y += hh + gap;
    });
    return s + FL("332,8 88,8", TX) + FA(88, 8, 88, first, TX);
  })(), "Balra a rendes menet, jobbra az, ami hibánál történik. A szürke hátterű, piros keretű dobozban a program megáll. A két kísérlet példaérték.");

  // Signals of the gripper during one cycle
  var FIG_SIGNALS = fig(318, "A megfogó jelsorozata egy ciklusban: robot mozgása, kimenet, pofák, tárgyjel és terhelési adat az idő függvényében", (function () {
    var x = [84, 126, 152, 174, 240, 262, 284, 334], s = "", c = [["robot", 34], ["kimenet", 84], ["pofák", 134], ["tárgyjel", 184], ["teher", 234]];
    c.forEach(function (r) { s += FT(4, r[1] + 20, r[0], BOLD, "start") + FL("84," + (r[1] + 28) + " 334," + (r[1] + 28), "var(--border)", 1); });
    [x[1], x[2], x[3], x[4], x[5], x[6]].forEach(function (v) { s += FL(v + ",28 " + v + ",272", BR, 1.2, "stroke-dasharray:3 4;"); });
    function box(a, b, y, t, col) { return FR(a, y, b - a, 26, col, "var(--surface)", 3) + FT((a + b) / 2, y + 18, t, ""); }
    s += box(x[0], x[1], 36, "le", LC) + box(x[1], x[3], 36, "áll", BR) + box(x[3], x[4], 36, "fel, át, le", JC) + box(x[4], x[6], 36, "áll", BR) + box(x[6], x[7], 36, "fel", LC);
    s += FL("84,112 126,112 126,90 240,90 240,112 334,112", C4, 3) + FT(207, 106, "zár", "") + FT(105, 106, "nyit", "") + FT(309, 106, "nyit", "");
    s += FL("84,140 126,140 152,160 240,160 262,140 334,140", GC, 3) + FT(103, 156, "nyitva", "") + FT(207, 154, "tárgyon", "") + FT(311, 156, "nyitva", "");
    s += FL("84,212 160,212 160,190 240,190 240,212 334,212", C1, 3) + FT(207, 206, "van", "") + FT(104, 206, "nincs", "") + FT(309, 206, "nincs", "");
    s += FL("84,262 174,262 174,240 284,240 284,262 334,262", C2, 3) + FT(207, 256, "+ tárgy", "") + FT(105, 256, "üres", "") + FT(312, 256, "üres", "");
    s += FT(126, 288, "zár", BOLD) + FT(174, 288, "indul", BOLD) + FT(240, 288, "nyit", BOLD) + FT(284, 288, "indul", BOLD) + FL("84,272 334,272", TX, 1.5) + FT(334, 308, "idő", BOLD, "end");
    return s;
  })(), "A kimenet melyik értéke zár, bekötés kérdése. Rugóval záró megfogónál a biztonságos: az 1 nyit; 0-nál, jelkieséskor is, a rugó szorít. A robot csak akkor indul a felvételi pontból, amikor megvan a tárgyjel, és átváltott a teher. Lerakáskor akkor, amikor a jel megszűnt, a pofák nyitva vannak, és a teher visszaváltott. Az időtengely nem arányos.");

  // ---------------------------------------------------------------- interactive figures
  function cont(o) { return { end: o.end || function () { return 1; }, ms: o.ms, cont: true, draw: o.draw, next: function (x) { var g = o.grid || 10; return Math.floor(x * g + 1 + 1e-6) / g; }, prev: function (x) { var g = o.grid || 10; return Math.ceil(x * g - 1 - 1e-6) / g; } }; }
  function facts(rows) { // definition list with cells that change only when their text changes
    var c = {}, el = h("dl", {}, []);
    rows.forEach(function (r) { c[r[0]] = h("dd"); el.appendChild(h("dt", { text: r[1] })); el.appendChild(c[r[0]]); });
    return { el: el, set: function (k, t, cls) { t = nb(t); if (c[k].textContent !== t) c[k].textContent = t; c[k].className = cls || ""; } };
  }
  function sayOnce(box, lines) { var key = JSON.stringify(lines); if (box.dataset.k !== key) { box.dataset.k = key; say(box, lines); } }

  // --- 1. the whole cycle. full: motion type, speed, signals and load as well
  function cycleWidget(full) {
    return function (el, ctx) {
      var r = root(el), svg = svgBox(300, "Robotkar oldalnézetben: felveszi a tárgyat a bal oldali asztalról, és leteszi a jobb oldalira"), box = live(), S = 0.33, P = view(S, 44, 276), SLOW = 1.6;
      var fx = facts(full ? [["m", "mozgástípus"], ["v", "sebesség"], ["s", "megállás"], ["o", "kimenet (parancs)"], ["j", "pofák"], ["g", "tárgyjel"], ["l", "beállított teher"], ["t", "eltelt idő"]] : [["m", "a kar"], ["j", "a megfogó"], ["g", "a tárgy"]]);
      var p = player(ctx, cont({ end: function () { return 12; }, grid: 1, ms: function () { return CYC[clip(Math.floor(p.pos), 0, 11)].m.T * 1000 * SLOW; }, draw: function () { draw(); } }));
      r.appendChild(svg); r.appendChild(p.el); r.appendChild(box); r.appendChild(fx.el);
      r.appendChild(h("p", { class: "t20-note", text: full ? "Példaértékek: 1 kg-os tárgy, 2 kg-os megfogó, 100 mm-es megközelítés; a kimenetnél a parancsot írjuk ki. A tárgyjel azt jelzi, hogy a pofák tárgyat fogtak meg (tárgyra zártak). A lejátszás kissé lassított. Az ábrán a kar minden pontban megáll; ahol átsimítás is elég, ott a valódi program megállás nélkül fordulhat tovább." : "A lejátszás kissé lassított. A „Lépés” gomb mindig a következő lépés végére ugrik." }));
      function draw() {
        var z = cycAt(p.pos), c = CYC[z.i], t = P(z.t), s, tr = [], i;
        s = GROUND(4, 336, 276) + TABLES(P, S, [400, 740], 275);
        CYC.forEach(function (d) { if (d.a) s += '<g style="opacity:.45">' + FL(pathOf(P, d.m), d.k === "j" ? JC : LC, 1.8, "stroke-dasharray:3 4;") + "</g>"; });
        if (c.a) { for (i = 0; i <= 20; i++) tr.push(xy(P(c.m.at(z.f * i / 20)))); }
        s += ARM(P, S, z.t, z.half) + OBJ(P, S, z.obj) + (c.a ? FL(tr.join(" "), c.k === "j" ? JC : LC, 3.5) : "") + TCPM(t);
        s += FT(176, 297, "felvétel", BOLD) + FT(288, 297, "lerakás", BOLD);
        svg.innerHTML = s;
        var how = { w: "nem mozog", g: "nem mozog", j: "gyors átállás, íves úton", l: c.p < 100 ? "egyenesen, lassan" : "egyenesen, mérsékelt sebességgel" }[c.k];
        sayOnce(box, [[z.i + 1 + ". lépés: " + c.n, "t20-lab"], [c.e]]);
        if (full) {
          fx.set("m", { w: "nincs mozgás", g: "nincs mozgás", j: "csuklómozgás", l: "lineáris mozgás" }[c.k]); fx.set("v", c.v); fx.set("s", c.s);
          fx.set("o", z.out ? "zár" : "nyit"); fx.set("g", z.sig ? "van (tárgy)" : "nincs", z.sig ? "t20-ok" : ""); fx.set("l", z.load ? "3 kg (megfogó + tárgy)" : "2 kg (üres megfogó)"); fx.set("t", num(z.time, 1) + " s");
        } else { fx.set("m", how); fx.set("g", z.held ? "a megfogóval együtt mozog" : z.i < 8 ? "a felvételi helyen" : "a lerakóhelyen"); if (z.i === 4 || (z.i === 3)) fx.set("g", "a pofák között"); }
        fx.set("j", z.i === 3 && z.f < 1 ? "éppen zár" : z.i === 8 && z.f < 1 ? "éppen nyílik" : z.half < 40 ? "zárva, a tárgyon" : "nyitva");
        p.ui();
      }
      draw();
      return function () { p.stop(); };
    };
  }

  // --- 2. offset of the approach point in two frames
  function offsetWidget(el, ctx) {
    var r = root(el), fr = "u", d = 100, S = 0.6, P = function (q) { return [q[0] * S - 70, 206 - (q[1] - TB) * S]; }, svg = svgBox(292, "Megfogó oldalnézetben a felvételi pont fölött, a felhasználói és a szerszámkeret Z tengelyével és az eltolással"), box = live();
    var pk = picker(ctx, "Melyik keretben adjuk meg az eltolást?", [["u", "Felhasználói keret"], ["t", "Szerszám\u00adkeret"]], "t20-four2", function (k) { fr = k; draw(); });
    var sl = slider(ctx, "eltolás a keret Z tengelye mentén", -150, 150, 10, d, function (v) { return (v > 0 ? "+" : "") + mm(v); }, function (v) { d = v; draw(); });
    r.appendChild(h("p", { class: "t20-lab", text: "Melyik keretben adjuk meg az eltolást?" })); r.appendChild(pk.el); r.appendChild(sl.el);
    r.appendChild(h("div", { class: "t20-three" }, [-100, 0, 100].map(function (v) { return btn((v > 0 ? "+" : "") + mm(v), function () { touch(ctx); d = v; sl.set(v); draw(); }); })));
    r.appendChild(svg); r.appendChild(box);
    r.appendChild(h("p", { class: "t20-note", text: "Oldalnézet. Az asztal vízszintes, a felhasználói keret Z tengelye felfelé, a szerszámé lefelé mutat. Az X mindkét keretben jobbra mutat, ezért az Y az egyikben a lapba, a másikban a lapból kifelé néz. A megfogót megállítottuk ott, ahol a pofák az asztalhoz érnek." }));
    function draw() {
      var up = fr === "u" ? d : -d, aim = plus(PF, [0, up]), lim = TB + 15, t = [aim[0], Math.max(aim[1], lim)], L = new Labels(340, 292), s, a = P(PF), b = P(aim), hit = aim[1] < lim;
      s = '<rect x="20" y="206" width="300" height="82" style="fill:var(--soft);stroke:var(--muted);stroke-width:2"/>' + FT(28, 280, "asztal", MUT, "start") + OBJ(P, S, PF);
      s += JAWS(P, S, t, 40, 110);
      var col = up < 0 ? BA : GO;
      if (d) s += FL(xy(a) + " " + xy(b), col, 3) + FA(+f1(a[0]), +f1(a[1]), +f1(b[0]), +f1(b[1]), col);
      s += dotP(a, TX, 4.5) + (d ? dotP(b, col, 5) : "");
      L.block(a[0], a[1], 9, 1); L.block(b[0], b[1], 9, 1); [-1, 1].forEach(function (k) { for (var i = 0; i < 6; i++) { var q = P(plus(t, [k * 45, -10 + i * 17])); L.block(q[0], q[1], 7, 1); } });
      var on = fr === "u"; s += '<g style="opacity:' + (on ? 1 : 0.4) + '">' + AXES([44, 206], [1, 0], [0, -1], 46, C2, "cross", ["X", "Z", "Y"], L) + "</g>";
      var tp = P(t); s += '<g style="opacity:' + (on ? 0.4 : 1) + '">' + AXES([270, 60], [1, 0], [0, 1], 46, C4, "dot", ["X", "Z", "Y"], L) + "</g>" + FL(f1(tp[0]) + "," + f1(tp[1]) + " 263,60", C4, 1.2, "stroke-dasharray:2 4;");
      [0, 22, 44, 66].forEach(function (k) { L.block(a[0] + 42 + k, a[1], 11, 1); }); s += FT(16, 136, "felhasználói", fc(C2), "start") + FT(334, 20, "szerszám (a TCP-ben)", fc(C4), "end"); s += FT(f1(a[0] + 36), f1(a[1] + 4.5), "felvételi pont", BOLD, "start"); if (hit && up <= -40) s += FT(f1(b[0] + 10), f1(b[1] - 2), (d > 0 ? "+" : "") + mm(d), fc(BA), "start"); else if (d) L.put(b[0] + 30, b[1], (d > 0 ? "+" : "") + mm(d), fc(col), 14);
      svg.innerHTML = s + L.svg();
      var other = (up === 0 ? "" : " A másik keretben ugyanez a pont: " + (fr === "u" ? "szerszám" : "felhasználói") + " Z " + (fr === "u" ? (-d > 0 ? "+" : "") + mm(-d) : (-d > 0 ? "+" : "") + mm(-d)) + ".");
      say(box, up === 0 ? [["Nincs eltolás: a pont maga a felvételi pont."]] : hit ? [["Rossz előjel! A cél " + mm(-up) + "-rel a felvételi pont alatt van. A pofák előbb az asztalnak ütköznének.", "t20-no"], [(fr === "u" ? "A felhasználói keret Z tengelye itt felfelé mutat, ezért pozitív eltolás kell." : "A szerszám Z tengelye a tárgy felé mutat, ezért negatív eltolás kell.")]] :
        up < 0 ? [["Rossz előjel! A cél " + mm(-up) + "-rel lejjebb van. " + (aim[1] > lim ? "A pofák még nem érik el az asztalt" : "A pofák alja éppen az asztalhoz ér") + ", de ez nem megközelítési pont.", "t20-no"]] :
        up <= 50 ? [["A pont a felvételi pont fölött van, de a pofák alja még nem emelkedik a tárgy teteje fölé." + other]] : [["Jó: a megközelítési pont " + mm(up) + "-rel a felvételi pont fölött van." + other, "t20-ok"]]);
    }
    pk.set(fr); draw();
  }

  // --- 3. approach and departure among neighbours
  var A0 = [680, 340], NBX = 110;                                 // start and end of the figure's path; pitch of the objects
  function overlap(a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.5; } // [x1, x2, z1, z2]
  function approachPlan(way, ht, nh) { // way "v": to the approach point, then straight down; "j": joint move straight to the object
    var M = [PF[0], PF[1] + ht], segs = way === "v" && ht > 0 ? [["j", A0, M], ["l", M, PF], ["g", PF, PF], ["l", PF, M], ["j", M, A0]] : [["j", A0, PF], ["g", PF, PF], ["j", PF, A0]], t0 = 0, held = false, hit = null;
    segs = segs.map(function (g) {
      var m = g[0] === "j" ? moveJ(g[1], g[2], held ? 40 : 60) : g[0] === "l" ? moveL(g[1], g[2], held ? 120 : 80) : { T: 0.7, at: function () { return PF; } }, o = { k: g[0], m: m, t0: t0, held: held };
      t0 += m.T; if (g[0] === "g") held = true; return o;
    });
    var R = { segs: segs, T: t0, M: M };
    function at(t) {
      var g = segs[0]; segs.forEach(function (q) { if (t >= q.t0 - 1e-9) g = q; }); var f = clip((t - g.t0) / g.m.T, 0, 1);
      return { k: g.k, t: g.m.at(f), held: g.held, half: g.held ? 30 : g.k === "g" ? 40 - 10 * f : 40 };
    }
    var nb3 = [["bal", -NBX], ["jobb", NBX]].map(function (n) { return [n[0], [PF[0] + n[1] - OW / 2, PF[0] + n[1] + OW / 2, TB, TB + nh]]; });
    for (var i = 0; i <= 1500 && !hit; i++) {
      var tt = t0 * i / 1500, z = at(tt), x = z.t[0], y = z.t[1], bodies = [["pofa", [x - z.half - 10, x - z.half, y - 15, y + GY]], ["pofa", [x + z.half, x + z.half + 10, y - 15, y + GY]], ["test", [x - 50, x + 50, y + GY - 6.5, y + GY + 6.5]]];
      if (z.held) bodies.push(["tárgy", [x - OW / 2, x + OW / 2, y - OH / 2, y + OH / 2]]);
      for (var j = 0; j < bodies.length && !hit; j++) {
        nb3.forEach(function (n) { if (!hit && overlap(bodies[j][1], n[1])) hit = { t: tt, who: n[0], by: bodies[j][0], held: z.held }; });
        if (!hit && z.k !== "g" && !z.held && overlap(bodies[j][1], [PF[0] - OW / 2, PF[0] + OW / 2, TB, TB + OH])) hit = { t: tt, who: "cel", by: bodies[j][0], held: false };
      }
    }
    R.hit = hit; R.end = hit ? hit.t : t0; R.at = at;
    R.slow = segs.filter(function (g) { return g.k === "l"; }).reduce(function (s, g) { return s + g.m.T; }, 0);
    return R;
  }
  function approachWidget(el, ctx) {
    var r = root(el), way = "v", ht = 100, nh = 70, M, S = 0.5, P = function (q) { return [q[0] * S - 100, 268 - (q[1] - 60) * S]; }, svg = svgBox(272, "A megfogó közelről: három tárgy az asztalon, a középsőt kell felvenni; látszik a megfogó útja"), box = live();
    var pw = picker(ctx, "Hogyan menjen a tárgyhoz?", [["v", "Fölé, majd egyenesen le"], ["j", "Csukló\u00admozgással rögtön a tárgyhoz"]], "t20-four2", function (k) { way = k; plan(); }), pn = picker(ctx, "Milyen magas a két szomszéd?", [["70", "70 mm"], ["150", "150 mm"]], "t20-four2", function (k) { nh = Number(k); plan(); });
    var sl = slider(ctx, "a megközelítési pont magassága a felvételi pont fölött", 0, 200, 10, ht, mm, function (v) { ht = v; plan(); });
    var p = player(ctx, cont({ ms: function () { return M.end * 1300; }, draw: function () { draw(); } }));
    r.appendChild(h("p", { class: "t20-lab", text: "Hogyan menjen a tárgyhoz?" })); r.appendChild(pw.el); r.appendChild(sl.el); r.appendChild(h("p", { class: "t20-lab", text: "Milyen magas a két szomszéd?" })); r.appendChild(pn.el); r.appendChild(svg); r.appendChild(p.el); r.appendChild(box);
    r.appendChild(h("p", { class: "t20-note", text: "Oldalnézet, a kart nem rajzoltuk. A csuklómozgás útját a teljes kar modelljéből számoltuk. A tárgyak 60 mm szélesek, 110 mm-enként állnak, a középső 70 mm magas. Az ábra ütközéskor megállítja a mozgást; egy valódi robot ezt nem feltétlenül veszi észre." }));
    function plan() { p.stop(); M = approachPlan(way, ht, nh); sl.el.querySelector("input").disabled = way === "j"; sl.el.style.opacity = way === "j" ? 0.45 : 1; p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    function draw() {
      var z = M.at(M.end * p.pos), H = M.hit, over = H && p.pos >= 1 - 1e-9, s = "", tilt = {}, L = new Labels(340, 272), grown = clip(p.pos * M.end, 0, M.end), done = !H && p.pos >= 1;
      s += '<rect x="4" y="' + f1(P([0, TB])[1]) + '" width="332" height="22" style="fill:var(--soft);stroke:var(--muted);stroke-width:2"/>';
      if (over) tilt[H.who] = H.held ? 38 : -24;
      M.segs.forEach(function (g) {
        if (g.k === "g") return; var c = g.k === "j" ? JC : LC, pts = [], i, f = clip((grown - g.t0) / g.m.T, 0, 1);
        s += '<g style="opacity:.5">' + FL(pathOf(P, g.m), c, 1.8, "stroke-dasharray:3 4;") + "</g>";
        if (f > 0) { for (i = 0; i <= 20; i++) pts.push(xy(P(g.m.at(f * i / 20)))); s += FL(pts.join(" "), c, 3.5); }
      });
      [["bal", -NBX], ["jobb", NBX]].forEach(function (n) {
        var a = P([PF[0] + n[1] - OW / 2, TB + nh]), q = P([PF[0] + n[1] + ((tilt[n[0]] || 0) > 0 ? OW / 2 : -OW / 2), TB]), hh = nh * S;
        s += '<rect x="' + f1(a[0]) + '" y="' + f1(a[1]) + '" width="' + OW * S + '" height="' + f1(hh) + '"' + (tilt[n[0]] ? ' transform="rotate(' + tilt[n[0]] + " " + xy(q).replace(",", " ") + ')"' : "") + ' style="fill:' + (tilt[n[0]] ? "var(--bad)" : "var(--soft)") + ';stroke:var(--text);stroke-width:1.5"/>';
      });
      var cq = P([PF[0] - OW / 2, TB]), tc = z.held ? z.t : PF;
      s += OBJ(P, S, tc, tilt.cel ? tilt.cel + " " + f1(cq[0]) + " " + f1(cq[1]) : 0) + JAWS(P, S, z.t, z.half, 105);
      if (way === "v" && ht > 0) { var m = P(M.M); s += dotP(m, TX, 4.5); L.block(m[0], m[1], 6, 1); }
      var a = P(PF), e = P(A0), tp = P(z.t); s += dotP(e, TX, 4.5) + TCPM(tp); s += FT(334, f1(e[1] - 12), "kiindulás", BOLD + HALO, "end");
      if (way === "v" && ht > 0) s += FL("16," + f1(a[1]) + " 16," + f1(P(M.M)[1]), LC, 2) + FL("11," + f1(a[1]) + " 21," + f1(a[1]), LC, 2) + FL("11," + f1(P(M.M)[1]) + " 21," + f1(P(M.M)[1]), LC, 2) + FT(26, f1(Math.min(P(M.M)[1] - 6, 268 - (TB + nh - 60) * S - 10)), mm(ht), fc(LC) + HALO, "start");
      s += FT(100, 264, "tárgy", BOLD) + FT(45, 264, "szomszéd", "") + FT(155, 264, "szomszéd", "");
      svg.innerHTML = s;
      var l = [];
      if (H) {
        l.push(over ? ["Ütközés!", "t20-no"] : ["Ez az út ütközéssel végződik. Játszd le!", "t20-no"]);
        l.push([H.held ? (H.by === "tárgy" ? "A kiemelt tárgy fellöki a jobb oldali szomszédot: túl alacsonyan indult oldalra." : "A megfogó fellöki a jobb oldali szomszédot: túl alacsonyan indult oldalra.") : H.who === "cel" ? "A megfogó pofája oldalról meglöki azt a tárgyat, amelyet fel kellene vennie." : way === "j" || ht === 0 ? "A megfogó oldalról, ferdén érkezik, és még a megfogás előtt fellöki a jobb oldali szomszédot." : "A megközelítési pont túl alacsonyan van: a megfogó már odafelé fellöki a jobb oldali szomszédot."]);
      } else if (way === "v" && ht > 0 && ht <= nh) {
        l.push([done ? "Éppen megúsztuk." : "Ez az út éppen csak szabad."]);
        l.push(["A felemelt tárgy alja még nincs a szomszédok teteje fölött. Csak azért nem ütközik, mert az oldalirányú út itt emelkedik. Erre ne építs: vidd a pontot " + mm(nh) + " fölé!", "t20-no"]);
      } else {
        l.push([done ? "Sikerült: a tárgy fent van, a szomszédok állva maradtak." : "Ez az út szabad.", "t20-ok"]);
        l.push([way === "j" || ht === 0 ? "Itt most nem történt baj, de az út a kar állásától függ." : "A két függőleges, egyenes szakasz együtt " + num(M.slow, 1) + " s." + (ht >= nh + 60 ? " Ennél alacsonyabb pont is elég lenne, azzal rövidebb a ciklus." : "")]);
      }
      sayOnce(box, l); p.ui();
    }
    pw.set(way); pn.set("70"); plan();
    return function () { p.stop(); };
  }

  // --- 4. put the steps in order. pre: steps that must come before, with the reason
  var ORD = {
    f: { t: "Felvétel", s: [
      ["a", "Alaphelyzet, a megfogó nyitva", {}],
      ["b", "Csuklómozgás a felvétel fölé, a megközelítési pontba", { a: "Előbb induljunk ismert, biztonságos helyről, nyitott megfogóval. Zárt pofákkal a megfogó nekimenne a tárgynak." }],
      ["c", "Lineárisan, lassan le a felvételi pontra", { b: "Előbb a tárgy fölé kell menni. Máshonnan indulva a megfogó oldalról, ferdén érkezne, és elsodorhatna valamit." }],
      ["d", "Pontos megállás, a megfogó zár", { c: "Itt még nincs mit megfogni: a megfogó nem ért le a tárgyhoz." }],
      ["e", "Várakozás, amíg megjön a tárgyjel", { d: "A megfogó még nem is kezdett zárni, így hiába várnánk a jelre." }],
      ["g", "Terhelési adat: megfogó + tárgy", { d: "Még nincs tárgy a megfogóban. Túl nagy beállított teherrel a vezérlő rosszul számolja a nyomatékot." }],
      ["h", "Lineárisan fel a megközelítési pontba", { d: "A megfogó még nem zárt, a robot tárgy nélkül emelkedne fel.", e: "Várd meg a tárgyjelet! Különben a robot a tárgy nélkül indulhat el, vagy félig fogva elejti.", g: "Emelés előtt váltsd át a terhelési adatot! Különben a vezérlő még az üres megfogó tömegével számolja a nyomatékot." }]
    ], done: "Kész a felvétel. A várakozás és a terhelésváltás sorrendje más is lehet, de indulás előtt mindkettő kell." },
    l: { t: "Lerakás", s: [
      ["a", "Csuklómozgás a lerakás fölé, a megközelítési pontba", {}],
      ["b", "Lineárisan, lassan le a lerakási pontra", { a: "Előbb a lerakóhely fölé kell menni, csak onnan ereszkedhetünk egyenesen." }],
      ["c", "Pontos megállás, a megfogó nyit", { b: "A tárgy még a levegőben van: ha most nyit a megfogó, leesik." }],
      ["d", "Várakozás, amíg a tárgyjel megszűnik, és a pofák nyitva vannak", { c: "A megfogó még zárva tart, a tárgyjel magától nem szűnik meg." }],
      ["e", "Terhelési adat: üres megfogó", { c: "A tárgy még a megfogóban van. Túl kicsi beállított teherrel a vezérlő rosszul számolja a nyomatékot." }],
      ["g", "Lineárisan fel a megközelítési pontba", { c: "A megfogó még tartja a tárgyat, így magával vinné.", d: "Várd meg az elengedés ellenőrzését! Félig nyitott pofákkal a robot magával ránthatja vagy felboríthatja a tárgyat.", e: "Indulás előtt váltsd vissza a terhelési adatot! Különben a vezérlő olyan tömeggel számol, amely már nincs a megfogóban." }],
      ["h", "Vissza az alaphelyzetbe vagy a következő tárgyhoz", { g: "Előbb egyenesen fel! Oldalra indulva a pofák fellökhetik a letett tárgyat." }]
    ], done: "Kész a lerakás. Az ellenőrzés és a terhelésváltás sorrendje más is lehet, de indulás előtt mindkettő kell." }
  };
  var MIX = { f: [[4, 1, 6, 0, 3, 5, 2], [2, 6, 3, 5, 0, 4, 1], [5, 3, 1, 6, 4, 2, 0]], l: [[3, 0, 5, 2, 6, 4, 1], [6, 2, 4, 0, 5, 1, 3], [1, 5, 3, 6, 0, 2, 4]] };
  function orderCheck(set, done, id) { // null: fine, else the reason
    var st = set.s.filter(function (x) { return x[0] === id; })[0], bad = Object.keys(st[2]).filter(function (k) { return done.indexOf(k) < 0; });
    return bad.length ? st[2][bad[0]] : null;
  }
  function orderWidget(el, ctx) {
    var r = root(el), key = "f", done = [], msg = null, mix = 0, box = live(), list = h("ol", { style: "margin:6px 0;padding-left:28px" }), pool = h("div", { style: "display:grid;gap:8px;margin:8px 0" });
    var pk = picker(ctx, "Melyik felét rakod sorba?", [["f", "Felvétel"], ["l", "Lerakás"]], "t20-four2", function (k) { key = k; reset(); });
    var bu = btn("← Utolsó vissza", function () { touch(ctx); done.pop(); msg = null; draw(); }), br = btn("↺ Újrakeverés", function () { touch(ctx); mix = (mix + 1) % 3; reset(); });
    function reset() { done = []; msg = null; draw(); }
    r.appendChild(h("p", { class: "t20-lab", text: "Melyik felét rakod sorba?" })); r.appendChild(pk.el); r.appendChild(box); r.appendChild(pool); r.appendChild(h("p", { class: "t20-lab", text: "A programod" })); r.appendChild(list); r.appendChild(h("div", { class: "t20-four2" }, [bu, br]));
    function draw() {
      var set = ORD[key]; clear(pool); clear(list);
      MIX[key][mix].forEach(function (i) {
        var st = set.s[i]; if (done.indexOf(st[0]) >= 0) return;
        pool.appendChild(h("button", { type: "button", style: "width:100%;text-align:left", onclick: function () {
          touch(ctx); var why = orderCheck(set, done, st[0]);
          if (why) msg = [["Ez még korai: " + st[1].toLowerCase() + ".", "t20-no"], [why]]; else { done.push(st[0]); msg = null; }
          draw();
        }, text: st[1] }));
      });
      done.forEach(function (id) { list.appendChild(h("li", { text: set.s.filter(function (x) { return x[0] === id; })[0][1] })); });
      if (!done.length) list.appendChild(h("li", { style: "list-style:none;color:var(--muted)", text: "még üres" }));
      bu.disabled = !done.length;
      say(box, done.length === set.s.length ? [["Jó sorrend!", "t20-ok"], [set.done]] : msg || [[done.length ? "Jó. Mi a következő lépés?" : "Koppints arra a lépésre, amelyik először jön!"]]);
    }
    pk.set(key); reset();
  }

  // --- 5. gripper timing. All times in ms
  var TM = { on: 200, sig: 100, lim: 2000, end: 3200 };
  function timing(mode, tc, wait, obj) { // tc: time until the fingers reach the object
    var c = TM.on + tc, rd = obj ? c + TM.sig : null, lv = mode === "n" ? TM.on : mode === "f" ? TM.on + wait : obj && tc + TM.sig <= TM.lim ? rd : null;
    return { contact: c, ready: rd, leave: lv, err: lv === null ? TM.on + TM.lim : null, ok: obj && lv !== null && lv >= rd, waste: obj && lv !== null && lv > rd ? lv - rd : 0 };
  }
  function timingWidget(el, ctx) {
    var r = root(el), mode = "s", tc = 600, wait = 1000, obj = true, R, svg = svgBox(346, "Fent a megfogó képe, alatta a kimenet, a pofák, a tárgyjel és a robot mozgása az idő függvényében"), box = live();
    var pk = picker(ctx, "Mire vár a robot?", [["n", "Nem vár"], ["f", "Fix idő"], ["s", "Jelre vár"]], "t20-three", function (k) { mode = k; reset(); });
    var p = player(ctx, cont({ ms: function () { return TM.end * 1.8; }, draw: function () { draw(); }, grid: 16 }));
    var s1 = slider(ctx, "zárási idő (amíg a pofák a tárgyhoz érnek)", 200, 2400, 100, tc, ts, function (v) { tc = v; reset(); }), s2 = slider(ctx, "fix várakozás", 200, 2400, 100, wait, ts, function (v) { wait = v; reset(); });
    var bo = btn("Nincs tárgy", function () { touch(ctx); obj = !obj; reset(); });
    function ts(v) { return num(v / 1000, 1) + " s"; }
    r.appendChild(h("p", { class: "t20-lab", text: "Mire vár a robot a zárás után?" })); r.appendChild(pk.el); r.appendChild(svg); r.appendChild(p.el); r.appendChild(box); r.appendChild(s1.el); r.appendChild(s2.el); r.appendChild(h("div", { class: "t20-row" }, [bo]));
    r.appendChild(h("p", { class: "t20-note", text: "Példaértékek: a tárgyjel 0,1 s-mal az érintés után jön, ennyi idő alatt épül fel a megfogóerő; az időkorlát a zárás indításától 2,0 s. A lejátszás lassított. Ha a robot túl korán indul, az ábrán a tárgy a helyén marad; a valóságban félig fogva ki is csúszhat." }));
    function reset() { p.stop(); R = timing(mode, tc, wait, obj); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    function half(t) { // half opening: 60 open, 30 on the object, 0 closed
      var g = t <= TM.on ? 60 : 60 - 30 * (t - TM.on) / tc; return Math.max(g, obj && (R.leave === null || R.leave >= R.contact) && !(R.leave !== null && !R.ok && t > R.leave) ? 30 : 0);
    }
    function sig(t) { return !!(obj && R.ready !== null && t >= R.ready && (R.leave === null || R.ok)); }
    function rise(t) { return R.leave === null || t <= R.leave ? 0 : Math.min(1, (t - R.leave) / 700); }
    function draw() {
      var now = TM.end * p.pos, x0 = 92, W = 240, X = function (t) { return x0 + t / TM.end * W; }, s = "", S = 0.42, up = rise(now) * 95, P = function (q) { return [170 + q[0] * S, 122 - q[1] * S]; }, T = [0, 35 + up], hf = half(now), i, pts;
      s += FL("110,122 230,122", BR, 4) + (obj ? OBJ(P, S, R.ok ? T : [0, 35]) : '<rect x="157" y="93" width="26" height="29" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 3"/>');
      s += FL(xy(P(plus(T, [0, 130]))) + " " + xy(P(plus(T, [0, GY]))), GC, 5) + FL(xy(P(plus(T, [-70, GY]))) + " " + xy(P(plus(T, [70, GY]))), GC, 6) + [-1, 1].map(function (k) { return FL(xy(P(plus(T, [k * (hf + 5), GY]))) + " " + xy(P(plus(T, [k * (hf + 5), -15]))), GC, 4.2); }).join("");
      var rows = [["kimenet", 140], ["pofák", 184], ["tárgyjel", 228], ["robot", 272]];
      rows.forEach(function (q) { s += FT(4, q[1] + 20, q[0], BOLD, "start") + FL(x0 + "," + (q[1] + 28) + " " + (x0 + W) + "," + (q[1] + 28), "var(--border)", 1); });
      function step(y, t1, c) { return FL(X(0) + "," + (y + 28) + (t1 === null ? "" : " " + f1(X(t1)) + "," + (y + 28) + " " + f1(X(t1)) + "," + (y + 6)) + " " + f1(X(TM.end)) + "," + (t1 === null ? y + 28 : y + 6), c, 3); }
      if (mode === "f" && R.waste) s += '<rect x="' + f1(X(R.ready)) + '" y="134" width="' + f1(X(R.leave) - X(R.ready)) + '" height="166" style="fill:var(--warn);opacity:.25"/>';
      s += step(140, TM.on, C4) + FT(x0 - 3, 168, "nyit", "", "end") + FT(f1(X(TM.on) + 7), 160, "zár", "", "start");
      pts = []; for (i = 0; i <= 160; i++) pts.push(f1(X(TM.end * i / 160)) + "," + f1(212 - (half(TM.end * i / 160)) / 60 * 24)); s += FL(pts.join(" "), GC, 3);
      s += step(228, obj && (R.leave === null || R.ok) ? R.ready : null, C1);
      s += FL(X(0) + ",300 " + (R.leave === null ? "" : f1(X(R.leave)) + ",300 " + f1(X(R.leave)) + ",278 " + f1(X(Math.min(TM.end, R.leave + 700))) + ",278 " + (R.leave + 700 < TM.end ? f1(X(R.leave + 700)) + ",300 " : "")) + (R.leave !== null && R.leave + 700 >= TM.end ? "" : X(TM.end) + ",300"), LC, 3);
      s += R.leave === null ? FT(f1(X(R.err) - 6), 293, "áll, vár", "", "end") : R.leave > 1200 ? FT(f1(X(R.leave) - 6), 293, "áll", "", "end") : "";
      if (R.leave !== null) s += FT(f1(clip(X(R.leave + 350), 0, 316)), 293, "emel", fc(LC) + HALO);
      if (mode === "s") s += FL(f1(X(TM.on + TM.lim)) + ",134 " + f1(X(TM.on + TM.lim)) + ",300", BA, 1.6, "stroke-dasharray:5 4;") + FT(f1(X(TM.on + TM.lim)), 130, "időkorlát", fc(BA), "start");
      [0, 1, 2, 3].forEach(function (k) { s += FL(f1(X(k * 1000)) + ",302 " + f1(X(k * 1000)) + ",307", TX, 1.5) + FT(f1(X(k * 1000)), 321, String(k), MUT); });
      s += FL(x0 + ",302 " + (x0 + W) + ",302", TX, 1.5) + FT(334, 339, "idő (s)", BOLD, "end") + FL(f1(X(now)) + ",132 " + f1(X(now)) + ",302", TX, 1.3, "stroke-dasharray:4 4;");
      s += FT(10, 20, "eltelt: " + num(now / 1000, 1) + " s", BOLD, "start") + (R.err !== null && now >= R.err ? FT(330, 20, "HIBA: időtúllépés", fc(BA), "end") : FT(330, 20, "tárgyjel: " + (sig(now) ? "van" : "nincs"), fc(C1), "end"));
      svg.innerHTML = s;
      var l;
      if (!obj) l = mode === "s" ? ["Nem jön tárgyjel, ezért az időkorlát végén a robot nem indul el, hanem hibát jelez. Ezt a kezelő észreveszi.", "t20-ok"] : ["A robot üres megfogóval indul tovább, és nem veszi észre, hogy nincs tárgy.", "t20-no"];
      else if (mode === "s") l = R.leave === null ? ["Az időkorlát lejártáig nem érkezik tárgyjel, ezért hibajelzés jön. Lassú zárásnál ez is hasznos figyelmeztetés: valami nincs rendben a megfogóval.", "t20-no"] : ["A robot a jel után rögtön indul, vagyis a zárás kezdete után " + ts(R.leave - TM.on) + "-mal. Lassabb zárásnál magától tovább vár, legfeljebb az időkorlátig.", "t20-ok"];
      else if (R.ok) l = [R.waste ? "A tárgy megvan, de a robot " + ts(R.waste) + "-ot fölöslegesen várt (színes sáv)." : "A tárgy megvan, éppen elég volt a várakozás. Ha a zárás egy kicsit is lassul, már kevés lesz.", R.waste ? null : "t20-ok"];
      else l = [mode === "n" ? "A robot a zárás indításával egy időben elindul: a pofák még nem fogják a tárgyat, az ott marad." : "Rövid a várakozás: " + ts(tc + TM.sig) + " kellene, de csak " + ts(wait) + " telik el. A robot a tárgy nélkül indul el.", "t20-no"];
      sayOnce(box, [l]); press(bo, !obj); s2.el.querySelector("input").disabled = mode !== "f"; s2.el.style.opacity = mode === "f" ? 1 : 0.45; p.ui();
    }
    pk.set(mode); reset();
    return function () { p.stop(); };
  }

  // --- 6. gripping force
  function forceWidget(el, ctx) {
    var r = root(el), v = {}, sl = {}, svg = svgBox(262, "A tárgyra ható erők léptékhelyes nyilakkal"), box = live(), eq = h("p", { style: "font-weight:600" });
    var D = [["m", "tömeg (m)", 0.1, 5, 0.1, function (x) { return num(x, 1) + " kg"; }], ["a", "gyorsulás felfelé (a)", 0, 10, 0.5, function (x) { return num(x, 1) + " m/s²"; }], ["u", "súrlódási tényező (μ)", 0.1, 0.8, 0.05, function (x) { return num(x, 2); }], ["S", "biztonsági tényező (S)", 1, 4, 0.1, function (x) { return num(x, 1); }], ["F", "beállított megfogóerő pofánként (F)", 5, 300, 1, function (x) { return num(x, 0) + " N"; }]];
    var pre = { p: ["Számpélda", 1, 5, 0.3, 2, 50], o: ["Olajos tárgy", 1, 5, 0.1, 2, 50], n: ["Nagy tömeg", 4, 5, 0.3, 2, 50] };
    var pk = picker(ctx, "Kiinduló helyzet", Object.keys(pre).map(function (k) { return [k, pre[k][0]]; }), "t20-three", load);
    r.appendChild(pk.el); r.appendChild(svg); r.appendChild(box);
    D.forEach(function (d, i) { sl[d[0]] = slider(ctx, d[1], d[2], d[3], d[4], d[2], d[5], function (x) { v[d[0]] = x; pk.set(""); draw(); }); r.appendChild(sl[d[0]].el); });
    r.appendChild(h("p", { class: "t20-note", text: "Feltételek: kétpofás megfogó, függőleges pofák, a tárgyat csak a súrlódás tartja, a robot felfelé gyorsít. A rajz nyilai egymáshoz képest arányosak az erővel, csak a nagyon kicsiket nagyítjuk fel; a lépték a legnagyobb erőhöz igazodik. A súrlódási tényezők példaértékek. g = 9,81 m/s²." }));
    function load(k) { D.forEach(function (d, i) { v[d[0]] = pre[k][i + 1]; sl[d[0]].set(v[d[0]]); }); pk.set(k); draw(); }
    function draw() {
      var bare = need(v.m, v.a, v.u, 1), nd = bare * v.S; svg.innerHTML = bodyFig(v.m, v.a, v.u, v.F);
      var slip = v.F < bare - 1e-9, res = v.F >= nd - 1e-9, max = 2 * v.u * v.F, hold = v.m * (G9 + v.a);
      say(box, [["Szükséges erő pofánként: " + num(v.m, 1) + " · (9,81 + " + num(v.a, 1) + ") · " + num(v.S, 1) + " / (2 · " + num(v.u, 2) + ") = " + num(up1(nd), 1) + " N", "t20-lab"],
        ["Felfelé " + num(up1(hold), 1) + " N kell. A két oldalon a súrlódás legfeljebb 2 · μ · F = " + num(max, 1) + " N."],
        slip ? ["Megcsúszik: a beállított " + num(v.F, 0) + " N" + " a biztonsági tartalék nélkül is kevés. A tárgy kicsúszik a pofák közül.", "t20-no"] : res ? ["Megtartja, és megvan a kívánt biztonsági tartalék is.", "t20-ok"] : ["Számítás szerint megtartja, de nincs meg a kívánt tartalék. Egy olajfolt vagy egy rántás elég lehet a bajhoz.", null]]);
    }
    load("p");
  }

  // --- 7. what if?
  var IFS = [
    { t: "A megfogó zárt, de az időkorláton belül nem jött tárgyjel.", o: [["Menjen tovább a lerakáshoz, a következő körben majd lesz tárgy.", 0, "Üresen lerakni értelmetlen, és a hiba rejtve marad. A sor végén hiányzik egy darab, és senki sem tudja, miért."], ["Nyisson, menjen fel, és próbálja újra néhányszor; ha úgy sem sikerül, álljon meg hibajelzéssel.", 1, "Ez a jó reakció. A kísérletek száma véges, a végén a kezelő jelzést kap."], ["Várjon tovább, amíg meg nem jön a jel.", 0, "Ha nincs ott tárgy, a jel soha nem jön meg, és a robot örökre ott marad. Ezért kell időkorlát."]] },
    { t: "Átvitel közben megszűnik a tárgyjel.", o: [["Álljon meg, és jelezze, hogy a tárgy valószínűleg leesett.", 1, "Ez a jó reakció. A leesett tárgy útban lehet, ezért a kezelőnek meg kell néznie, hol van."], ["Fejezze be a ciklust, és utána jelezzen.", 0, "A leesett tárgy a robot útjában fekhet, így a folytatás újabb ütközést okozhat."], ["Zárja erősebben a megfogót, és menjen tovább.", 0, "A tárgy már valószínűleg nincs a pofák között. A nagyobb erő nem hozza vissza."]] },
    { t: "Elmegy az áram, miközben a megfogó a tárgyat tartja.", o: [["A megfogó nyisson ki, hogy a tárgy ne terhelje a kart.", 0, "A leeső tárgy embert sérthet és kárt okozhat. Energia nélkül is tartani kell."], ["A robot gyorsan tegye le a tárgyat a legközelebbi asztalra.", 0, "Áram nélkül a robot erre általában már nem képes. A megoldásnak a megfogóban kell lennie."], ["A megfogó energia nélkül is tartson: önzáró vagy rugóval záró legyen.", 1, "Ez a jó felkészülés. Pneumatikus megfogónál visszacsapó szelep, vákuumosnál vákuumtartály is segít, de a szivárgás miatt mindkettő csak egy ideig."]] },
    { t: "Automata üzemben valaki belép a kerítés ajtaján.", o: [["Szólaljon meg egy hangjelzés, a robot menjen tovább lassabban.", 0, "A hangjelzés magában nem véd meg senkit. Kerítéssel védett cellában nyitott ajtónál az automata üzem nem folytatódhat."], ["Az ajtókapcsoló állítsa meg a robotot; újraindítás csak zárt ajtónál, ha már senki sincs bent.", 1, "Ez a jó reakció. Az újraindítást kívülről, tudatosan kell kérni."], ["A robot az érzékelőivel kerülje ki az embert.", 0, "Egy kerítéses cella robotja erre nincs felkészítve. Ahol ember és robot közös térben dolgozik, ott külön kockázatértékelés kell."]] },
    { t: "A robot tárggyal indulna, de az érzékelő szerint a lerakóhely foglalt.", o: [["Várjon a szabad helyre időkorláttal, és utána jelezzen hibát.", 1, "Ez a jó reakció. A robot biztonságos helyen vár, és ha a hely nem szabadul fel, a kezelő értesül róla."], ["Tegye a tárgyat a másikra, finoman.", 0, "A lerakási pont magassága üres helyre készült. Az ereszkedő tárgy nekiütközne a lent lévőnek."], ["Tegye le mellé, ahol éppen van hely.", 0, "A program nem tudja, mi van a hely mellett. Nem ellenőrzött pontra ne menjen."]] },
    { t: "Elkészült az új program. Hogyan fusson először?", o: [["Automata üzemben, teljes sebességgel, zárt ajtónál.", 0, "Egy rossz pont vagy előjel így teljes sebességű ütközést jelent."], ["Kézi üzemben, kis sebességgel, lépésenként, tárgy nélkül.", 1, "Ez a jó kezdés. Így minden lépés végén meg lehet állni. Utána jöhet a tárggyal végzett próba."], ["Kézi üzemben, kis sebességgel, rögtön a tárggyal.", 0, "Ha egy pont hibás, a tárgy is megsérülhet vagy leeshet. Előbb üresen próbáljuk."]] }
  ];
  function whatIfWidget(el, ctx) {
    var i = 0, ans = {}, r = root(el), lab = h("p", { class: "t20-lab" }), q = h("p"), op = h("div", { style: "display:grid;gap:8px;margin:8px 0" }), box = live();
    var bp = btn("← Előző", function () { touch(ctx); i--; draw(); }), bn = btn("Következő →", function () { touch(ctx); i++; draw(); });
    [lab, q, op, box, h("div", { class: "t20-four2" }, [bp, bn])].forEach(function (e) { r.appendChild(e); });
    function draw() {
      var T = IFS[i], a = ans[i], all = Object.keys(ans); lab.textContent = i + 1 + ". helyzet a " + IFS.length + "-ból"; q.textContent = T.t; clear(op);
      T.o.forEach(function (o, j) { var b = h("button", { type: "button", style: "width:100%;text-align:left", onclick: function () { touch(ctx); ans[i] = j; draw(); }, text: o[0] }); press(b, a === j); op.appendChild(b); });
      bp.disabled = i === 0; bn.disabled = i === IFS.length - 1;
      say(box, a === undefined ? [["Melyik a jó reakció?"]] : [[T.o[a][2], T.o[a][1] ? "t20-ok" : "t20-no"], [all.length === IFS.length ? "Mind a hat helyzetre válaszoltál. Jó reakció: " + all.filter(function (k) { return IFS[k].o[ans[k]][1]; }).length + "." : T.o[a][1] ? "Nézd meg a többi válasz indoklását is!" : "Próbálj másikat!"]]);
    }
    draw();
  }

  // ---------------------------------------------------------------- texts
  var WARN = '<p style="border:2px solid var(--warn);border-radius:10px;padding:10px 12px">';

  window.STUDY_TOPICS = window.STUDY_TOPICS || {};
  window.STUDY_TOPICS["20"] = {
    id: "20",
    sections: [
      {
        id: "alap-mi-ez", level: "alap", title: "Mi az a pick-and-place?", src: "A1, A2; G8 R51, R54; G1 R7",
        html: "<p>A robot <strong>felvesz</strong> egy tárgyat (pick), átviszi, és egy másik helyen <strong>leteszi</strong> (place). Ez a pick-and-place feladat, magyarul átrakás; az anyagmozgatás egyik alapfeladata.</p>" +
          "<p>Te is ezt csinálod, amikor kipakolod a mosogatógépet: a kezed a pohár fölé megy, leereszkedik, megfogja, felemeli, átviszi a polcra, leteszi és elengedi. A robotnak ugyanezeket a mozdulatokat egyenként le kell írni.</p>" +
          "<p>Ipari példák: alkatrész áttétele futószalagról dobozba, munkadarab berakása szerszámgépbe, alkatrészek ráültetése nyomtatott áramkörre, dobozok rakása raklapra.</p>" + FIG_PANELS +
          "<h3>Néhány szó, mielőtt elindulunk</h3><ul><li><strong>Robotkar:</strong> forgó tengelyek, vagyis <strong>csuklók</strong> kötik össze a részeit.</li><li><strong>Megfogó:</strong> a robot „keze”, itt két mozgó pofával. A kar végéhez rögzített szerszám.</li><li><strong>TCP</strong> (Tool Center Point): a szerszám munkapontja, megfogónál a két pofa közti pont. A robot ezt viszi a megadott helyre.</li><li><strong>Vezérlő:</strong> a robot számítógépe, ez hajtja végre a <strong>programot</strong>.</li></ul>" +
          "<p>Játszd le az egész munkamenetet, majd menj végig rajta lépésenként!</p>",
        widget: cycleWidget(false),
        keyPoints: ["Pick-and-place: a robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre.", "A menet: fölé, le, megfog, fel, át, le, elenged, fel.", "A robot a TCP-t (megfogónál a két pofa közti pontot) viszi a megadott helyre."]
      },
      {
        id: "alap-pontok", level: "alap", title: "Mely pontok kellenek, és miért nem megyünk egyenesen a tárgyhoz?", src: "G6 R38, R39, R73; G8 R53, R55, R56",
        html: "<p>A program legfontosabb adatai a <strong>robotpozíciók</strong>: azok a helyek, ahová a megfogónak el kell jutnia. Öt pont elég:</p>" + FIG_POINTS +
          "<ul><li><strong>Alaphelyzet</strong> (home): biztonságos hely, ahonnan a program indul, és ahová visszatér.</li><li><strong>Megközelítési pont:</strong> a tárgy fölött, például 100 mm-rel. Innen ereszkedik le a megfogó, és ide emelkedik vissza.</li><li><strong>Felvételi pont:</strong> itt fogja meg a tárgyat.</li><li><strong>Megközelítési pont a lerakás fölött.</strong></li><li><strong>Lerakási pont:</strong> itt engedi el.</li></ul>" +
          "<p>A pontokat többnyire úgy adjuk meg, hogy odavisszük a robotot, és elmentjük a helyét (<strong>betanítás</strong>). Lehet számolni is őket, vagy egy kamera is megmondhatja, hol a tárgy.</p>" +
          "<h3>Miért kell a megközelítési pont?</h3><p>Ha egy pohár két másik között áll, nem oldalról nyúlsz érte, mert felboríthatnád a szomszédját. A kezed előbb fölé megy, aztán egyenesen le. A robotnál ugyanez a szabály:</p><ul><li><strong>Megközelítés:</strong> a tárgy fölül egyenesen, lassan le.</li><li><strong>Eltávolodás:</strong> a megfogás vagy a lerakás után egyenesen fel. Csak utána indulhat oldalra.</li></ul>" +
          "<h3>Kétféle mozgás</h3><ul><li><strong>Lineáris mozgás:</strong> a TCP egyenes vonalon halad. Ez kell a tárgy közelében.</li><li><strong>Csuklómozgás:</strong> minden csukló a saját célszögére fordul. Gyors, de a TCP útja általában nem egyenes. Ez való a két hely közé, ahol szabad a tér.</li></ul>",
        keyPoints: ["Öt pont: alaphelyzet, két megközelítési pont, felvételi pont, lerakási pont.", "A tárgyhoz fölülről, egyenesen, lassan megyünk le, és egyenesen megyünk fel.", "A két hely között gyors csuklómozgás, a tárgynál lineáris mozgás."]
      },
      {
        id: "alap-megfogo", level: "alap", title: "Mit csinál a megfogó, és miért vár a robot?", src: "G6 R47; G8 R54, R59, R60, R61, R62",
        html: "<p>A <strong>megfogó vezérlése</strong> egyszerűnek hangzik: nyit és zár. A vezérlő ehhez egy kétállapotú jelet ad ki: be vagy ki, mint egy villanykapcsolónál. Ez a <strong>kimenet</strong>.</p>" +
          "<p>A pofák viszont nem azonnal zárnak. Mielőtt a robot elindul, meg kell várnia, hogy a megfogó tényleg tartsa a tárgyat. Ha túl hamar indul, a tárgy ott marad, vagy félig fogva kiesik.</p>" +
          "<h3>Honnan tudja a robot, hogy megvan a tárgy?</h3><ul><li><strong>Vár egy előre megadott ideig.</strong> Egyszerű, de vakon bízik abban, hogy ennyi idő elég, és van ott tárgy.</li><li><strong>Érzékelő szól neki.</strong> Az érzékelő jele a vezérlő <strong>bemenetére</strong> érkezik. Azt a jelet, amely szerint a pofák tárgyat fogtak meg (tárgyra zártak), <strong>tárgyjelnek</strong> fogjuk hívni.</li></ul>" +
          "<p>Olyan ez, mint amikor kulcsért nyúlsz a zsebedbe: csak akkor húzod ki a kezed, amikor érzed, hogy megvan.</p>" +
          "<h3>Még három dolog</h3><ul><li>Megfogáskor és elengedéskor a kar <strong>pontosan a pontban áll</strong>.</li><li>A szorítás legyen elég erős, hogy a tárgy ne csússzon ki, de ne törje össze.</li><li>A tárggyal együtt nagyobb a kar terhe. Ezt a vezérlőnek meg kell mondani, különben pontatlanul mozog.</li></ul>" +
          "<p>Próbáld ki: mi történik, ha a robot nem vár, ha mindig ugyanannyit vár, és ha a jelre vár!</p>",
        widget: timingWidget,
        keyPoints: ["A megfogót kimenet kapcsolja: nyit vagy zár.", "A zárás időt vesz igénybe, ezért a robotnak várnia kell az indulással.", "Biztosabb, ha érzékelő jelzi, hogy a pofák tárgyat fogtak meg (tárgyra zártak)."]
      },
      {
        id: "alap-biztonsag", level: "alap", title: "Mi védi az embert és a tárgyat?", src: "G3 R24; G8 R63–R66",
        html: "<p>A robotkar gyors és erős. A <strong>biztonságos végrehajtás szempontjai</strong> három kérdésre épülnek.</p>" +
          "<h3>1. Mi védi az embert?</h3><ul><li>Kerítés a robot körül. Ha kinyitják az ajtaját (ezt az ajtókapcsoló érzékeli), a robot megáll.</li><li><strong>Vészleállító:</strong> nagy piros gomb, amely megállítja a robotot.</li></ul>" +
          "<h3>2. Mi véd az ütközéstől?</h3><ul><li>Az új programot először lassan, lépésenként, tárgy nélkül próbáljuk ki.</li><li>A robot a tárgyat és a szomszédait fölülről közelíti meg, és egyenesen távolodik el tőlük.</li></ul>" +
          "<h3>3. Mi történik, ha valami nem sikerül?</h3><ul><li>Nincs ott a tárgy? A robot ne menjen tovább, mintha minden rendben volna. Próbálja újra, vagy álljon meg, és jelezzen.</li><li>Elmegy az áram? A megfogó akkor se ejtse el a tárgyat.</li></ul>" +
          "<p>Mindezt a programozónak és a cella tervezőjének kell előre kigondolnia. (A robotot és a környezetét együtt <strong>cellának</strong> hívjuk.) A robot magától nem feltétlenül veszi észre a bajt.</p>",
        keyPoints: ["Az embert kerítés, ajtókapcsoló és vészleállító védi.", "Új program: lassan, lépésenként, először tárgy nélkül.", "Hiányzó tárgynál a robot próbálja újra, vagy álljon meg hibajelzéssel.", "Áramszünetkor se essen le a tárgy."]
      },

      {
        id: "elokeszites", level: "halado", title: "Előkészítés: mielőtt az első utasítást megírnánk", src: "A2, A4; G1 R8; G4 R29, R30; G5 R31–R36; G8 R52, R59",
        html: "<p>A <strong>pick-and-place feladat programozásának lépései</strong> nem a mozgásokkal kezdődnek, hanem az előkészítéssel.</p>" +
          "<h3>1. A feladat elemzése</h3><p>Mekkora a tárgy tömege, milyen az alakja és a felülete? Honnan hová kerül? Mennyi lehet a <strong>ciklusidő</strong>, vagyis egy teljes munkamenet ideje? A robot <strong>teherbírásába</strong> a megfogó és a tárgy együtt számít bele.</p>" +
          "<h3>2. A megfogó kiválasztása</h3><p>Ferromágneses anyag az, amelyet a mágnes vonz.</p>" + FIG_GRIPS +
          table(["Típus", "Mihez jó?", "Mire figyelj?"], [["<strong>mecha~nikus</strong>, két vagy három pofa", "szilárd tárgy, megfog~ható oldallal", "a pofáknak hely kell a tárgy mellett"], ["<strong>vákuu~mos</strong>", "sima, zárt felületű tárgy: üveg, lemez, karton", "lyukas, durva felületen beszívja a levegőt"], ["<strong>mágne~ses</strong>", "ferro~mágneses anyag, például szénacél", "alumí~niumot, műanya~got nem tart"], ["<strong>lágy</strong>", "kényes tárgy, például gyümölcs", "a tárgyhoz simul, kímé~letes"]]) +
          "<p>A mechanikus megfogót sűrített levegő (pneumatikus) vagy villanymotor (elektromos) mozgatja.</p>" +
          "<h3>3. A TCP beállítása</h3><p>Megadjuk, hogy a szerszám munkapontja hol van, és merre néz a <strong>végperemhez</strong> képest. A végperem a kar végén lévő felület, erre szereljük a megfogót. Adatai: X, Y, Z és három szög. Rossz TCP-vel a számmal megadott pontnál a megfogó mellémegy.</p>" +
          "<h3>4. A terhelési adatok beállítása</h3><p>A teher tömege, súlypontjának helye és tehetetlenségi nyomatéka. A súlypontban képzelhetjük összesűrítve a teher súlyát, a tehetetlenségi nyomaték pedig azt írja le, mennyire nehéz a terhet forgásba hozni vagy a forgását megállítani. (A sima <strong>nyomaték</strong> mást jelent: forgató hatás, ennyivel kell a motornak a csuklót forgatnia.) Két készletet adunk meg: <strong>üres megfogó</strong>, illetve <strong>megfogó + tárgy</strong>.</p>" +
          "<h3>5. Felhasználói keret a két helyhez</h3><p>A <strong>felhasználói keret</strong> (felhasználói koordináta-rendszer) az asztalhoz, készülékhez rögzített X, Y, Z tengelyek együttese; ebben adjuk meg a pontokat. Külön keretet kap a felvételi és a lerakási hely. Ha az egyik asztal elmozdul, elég az ő keretét újramérni, a pontokat nem kell újratanítani.</p>",
        keyPoints: ["Sorrend: feladat elemzése, megfogó, TCP, terhelési adatok, felhasználói keretek.", "Megfogó: mechanikus, vákuumos (sima, zárt felület), mágneses (ferromágneses tárgy), lágy (kényes tárgy).", "Két terhelési adat kell: üres megfogó, illetve megfogó + tárgy.", "Külön felhasználói keret a felvételi és a lerakási helyhez."]
      },
      {
        id: "robotpoziciok", level: "halado", title: "A robotpozíciók meghatározása és az eltolás", src: "D; G1 R9; G3 R18, R19, R22; G4 R28, R29; G5 R72; G7 R49; G8 R53",
        html: "<p>Egy robotpozíció nem csak hely. A TCP X, Y, Z koordinátáin kívül hozzátartozik a szerszám iránya (<strong>orientáció</strong>, három szög) és a <strong>karállás</strong>, például „könyök fent”. Ha ez kimarad, a robot váratlanul átfordulhat.</p>" +
          "<h3>Három mód a megadásra</h3><p><strong>Eltolás</strong> (offset): egy ismert pont koordinátájához hozzáadunk egy távolságot, például Z irányban 100 mm-t.</p>" +
          table(["Mód", "Hogyan?", "Mikor jó?"], [["<strong>Betanítás</strong>", "a kezelő kézi üzemben (kézi egységről, lassan mozgatva) odaviszi a robotot, és elmenti a pontot", "a tárgy mindig ugyanott van"], ["<strong>Számítás</strong>", "ismert pontból eltolással, rajzból vagy 3D modellből", "sok, szabályosan elhelyezett tárgy, például raklap"], ["<strong>Kamera</strong>", "a kamera megméri a tárgy helyét és elfordulását", "a tárgy mindig máshol fekszik"]]) +
          "<p>Betanított pontnál az <strong>ismétlési pontosság</strong> számít: mennyire ugyanoda tér vissza a robot. Számolt pontnál az <strong>abszolút pontosság</strong> is: mennyire oda megy, ahová koordinátával küldjük. Az első jellemzően jobb. A kamera a saját képén mér, ezért az eredményt át kell számolni abba a keretbe, amelyben a robot mozog.</p>" +
          "<h3>A megközelítési pont eltolással</h3><p>A megközelítési pontot nem kell külön betanítani: a felvételi pontból <strong>eltolással</strong> kiszámolható. Ha a felvételi pontot módosítjuk, a megközelítési pont vele együtt változik. Ugyanazt a pontot két keretben is megadhatjuk:</p>" +
          "<ul><li><strong>Felhasználói keretben</strong>, ha a Z tengely felfelé mutat: Z irányban <strong>+100 mm</strong>.</li><li><strong>Szerszámkeretben</strong> (szerszám-koordináta-rendszerben) ugyanez <strong>−100 mm</strong>. Ennek origója a TCP, a megfogóval együtt mozog, és a Z tengelye szokásosan a munkairányba, vagyis a tárgy felé mutat. A hátrálás tehát mínusz irányú.</li></ul>" +
          WARN + "<strong>Vigyázz, csapda!</strong> Ha eltéveszted a keretet vagy az előjelet, a robot nem a tárgy fölé indul, hanem az asztalba. Próbáld ki az ábrán!</p>",
        widget: offsetWidget,
        keyPoints: ["Robotpozíció: hely (X, Y, Z), orientáció és karállás.", "Megadás: betanítással, számítással vagy kamerával.", "Megközelítési pont eltolással: felfelé mutató Z-jű felhasználói keretben +100 mm, szerszámkeretben −100 mm.", "A keret vagy az előjel eltévesztése ütközést okoz."]
      },
      {
        id: "megkozelites", level: "halado", title: "Megközelítési és eltávolodási mozgások", src: "G6 R38, R39, R73; G7 R48; G8 R53, R55–R57",
        html: "<h3>Miért lineáris a le és a fel?</h3><p>Mert a pálya <strong>kiszámítható</strong>. A TCP végig a függőleges egyenesen marad, ezért:</p><ul><li>a megfogó nem sodorja el a tárgyat;</li><li>nem ütközik az asztalba vagy a szomszédos darabba;</li><li>a tárgy egyenesen emelhető ki a <strong>fészekből</strong> (a mélyedésből, amelyben ül).</li></ul>" +
          "<p>Az <strong>eltávolodási mozgás</strong> a megközelítés fordítottja: ugyanoda, a megközelítési pontba megy vissza. Lerakás után is kell, különben a pofák fellökhetik a letett tárgyat.</p>" +
          "<h3>Miért csuklómozgás a két hely között?</h3><p>Szabad térben a pálya alakja mellékes. Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett a csuklómozgás a leggyorsabb. Feltétele: a TCP <strong>tényleges útja</strong> legyen szabad, és a kar se ütközzön semmibe. Ha ez nem teljesül, köztes pontot veszünk fel.</p>" +
          "<h3>Milyen magas legyen a megközelítési pont?</h3><ul><li><strong>Túl alacsony:</strong> a megfogó vagy a felemelt tárgy alja nekimegy a szomszédoknak.</li><li><strong>Túl magas:</strong> biztonságos, de hosszabb az egyenes, lassabb szakasz, így nő a ciklusidő.</li><li><strong>Jó:</strong> a felemelt tárgy <em>alja</em> is a legmagasabb akadály fölött van, tartalékkal. A 100 mm csak példa.</li></ul>" +
          "<p>Az ábrán a középső tárgyat kell kiemelni. Keresd meg, milyen magasság kell 70, illetve 150 mm magas szomszédoknál!</p>",
        widget: approachWidget,
        keyPoints: ["Megközelítés és eltávolodás: lineáris, mert az út kiszámítható, és nem sodor el semmit.", "Átvitel: csuklómozgás, ha a TCP tényleges útja és a kar környezete szabad.", "A megközelítési pont olyan magas, hogy a felemelt tárgy alja is átjusson az akadályok fölött.", "Túl magas pont: biztonságos, de hosszabb a ciklus."]
      },
      {
        id: "program-lepesei", level: "halado", title: "A program menete 12 lépésben", src: "G6 R47, R48; G8 R54, R56, R57, R60, R62",
        html: "<ol><li><strong>Alaphelyzet</strong>, megfogó nyitva. Ellenőrzés: van tárgy, és szabad a lerakóhely.</li><li>Csuklómozgás a felvétel fölé, a megközelítési pontba.</li><li>Lineárisan, lassan le a felvételi pontra.</li><li>Pontos megállás, <strong>a megfogó zár</strong>.</li><li>Várakozás, a megfogás ellenőrzése, terhelési adat: <strong>megfogó + tárgy</strong>.</li><li>Lineárisan fel.</li><li>Csuklómozgás a lerakás fölé.</li><li>Lineárisan, lassan le a lerakási pontra.</li><li>Pontos megállás, <strong>a megfogó nyit</strong>.</li><li>Várakozás, az elengedés ellenőrzése, terhelési adat: <strong>üres megfogó</strong>.</li><li>Lineárisan fel.</li><li>Vissza az alaphelyzetbe, vagy ismétlés a következő tárggyal.</li></ol>" +
          "<p>Vedd észre a szimmetriát: a 2–6. és a 7–11. lépés ugyanaz a minta, csak egyszer zár, egyszer nyit a megfogó. Megjegyezni is így könnyű: <em>fölé, le, kapcsol, ellenőriz, fel</em>.</p>" +
          "<p>Az ábrán a kar mellett a mozgástípust, a sebességet, a kimenetet, a tárgyjelet és a beállított terhet is látod. Figyeld meg, mikor vált át a teher!</p><p><strong>Pontos megállás:</strong> a robot eléri a pontot, és megáll. <strong>Átsimítás:</strong> a pont közelében megállás nélkül továbbfordul.</p>",
        widget: cycleWidget(true),
        keyPoints: ["Minta kétszer: fölé, le, kapcsol, ellenőriz, fel.", "Megfogás után a teher: megfogó + tárgy. Elengedés után: üres megfogó.", "A robot csak az ellenőrzés után indul tovább.", "A tárgy a 4. és a 9. lépés között mozog együtt a megfogóval."]
      },
      {
        id: "beallitasok", level: "halado", title: "Mozgástípus, sebesség, megállás: mit állítsunk be az egyes lépésekhez?", src: "G7 R45, R47, R48; G8 R54–R57",
        html: "<p>Két fogalom kell hozzá. <strong>Pontos megállás:</strong> a robot pontosan eléri a pontot, és megáll. <strong>Átsimítás:</strong> a pont közelébe érve megállás nélkül továbbfordul, a pontot nem érinti pontosan.</p>" +
          table(["Szakasz", "Mozgás", "Sebesség", "A végén"], [["alaphelyzet → felvétel fölé", "csukló", "gyors", "átsimítás is elég"], ["le a tárgyhoz", "lineáris", "lassú", "<strong>pontos megállás</strong>"], ["fel a tárggyal", "lineáris", "mérsékelt", "átsimítás is elég"], ["át a lerakás fölé", "csukló", "gyors, de a tárgyhoz igazítva", "átsimítás is elég"], ["le a lerakó~helyre", "lineáris", "lassú", "<strong>pontos megállás</strong>"], ["fel üresen", "lineáris", "mérsékelt", "átsimítás is elég"], ["vissza az alap~helyzetbe", "csukló", "gyors", "pontos megállás"]], true) +
          "<ul><li>A csuklómozgás sebessége jellemzően a legnagyobb csuklósebesség <strong>százaléka</strong> (gyártófüggő), a lineárisé a TCP sebessége, például <strong>mm/s</strong>.</li><li>Szabad térben lehet gyors. A tárgy közelében lassabb: lefelé lassú, felfelé mérsékelt.</li><li>Megközelítési pontnál az átsimítás csak kicsi lehet: a robot a kanyart levágja, és a levágott úton sem lehet akadály.</li></ul>" +
          "<h3>Rakd össze a programot!</h3><p>Koppints a lépésekre a helyes sorrendben. Ha valami még korai, az ábra megmondja, mi lenne belőle a baj.</p>",
        widget: orderWidget,
        keyPoints: ["Felvételi és lerakási ponton pontos megállás, köztes ponton átsimítás.", "Szabad térben gyors csuklómozgás, a tárgynál lineáris: lefelé lassú, felfelé mérsékelt.", "Emelés előtt két dolog kell: tárgyjel és átváltott terhelési adat."]
      },
      {
        id: "megfogo-vezerlese", level: "halado", title: "A megfogó vezérlése: kimenet, várakozás, visszajelzés", src: "G5 R35, R36; G8 R60, R62, R63",
        html: "<p>A <strong>megfogó vezérlése</strong> négy lépés: kapcsolás, várakozás, visszajelzés, terhelésváltás.</p>" +
          "<h3>1. Kapcsolás digitális kimenettel</h3><p>A <strong>digitális kimenet</strong> kétállapotú jel (0 vagy 1), amelyet a vezérlő ad ki. Pneumatikus megfogónál szelepet kapcsol, elektromosnál motort indít. Hogy a kimenet melyik értéke zár, az a bekötéstől függ. Rugóval záró megfogónál a biztonságos bekötés: a kimenet 1 értéke nyit; 0-nál, és akkor is, ha a jel kiesik, a rugó szorít. Az ábrákon ezért nem számot, hanem a parancsot írjuk: zár vagy nyit.</p>" +
          "<h3>2. Várakozás</h3><ul><li><strong>Fix idő:</strong> egyszerű, de ha a zárás lelassul, kevés lesz; ha bőven mérjük, minden ciklusban időt pazarol. Azt sem veszi észre, ha nincs tárgy.</li><li><strong>Várakozás jelre:</strong> a robot akkor indul, amikor az érzékelő jelez. Kell mellé <strong>időkorlát</strong>, különben hiányzó tárgynál örökké várna.</li></ul>" +
          "<h3>3. Visszajelzés digitális bemeneten</h3><p>Fontos tudni, melyik érzékelő mit mond meg, és mit nem:</p>" +
          table(["Érzékelő", "Mit jelez?", "Mit nem?"], [["<strong>véghelyzet</strong>", "a pofák elérték a nyitott vagy a zárt véget", "magában nem bizonyítja, hogy van tárgy a pofák között"], ["<strong>megfogott tárgy</strong>", "a pofák tárgyat fogtak meg (tárgyra zártak)", "azt nem, hogy elég erős-e a szorítás"], ["<strong>vákuumszint</strong>", "a korong alatt elég alacsony a nyomás", "ez csak közvetve utal a tárgyra"]]) +
          "<p>A véghelyzet-érzékelő is segíthet. <strong>Zárt véghelyzet:</strong> a pofák egészen összecsukódtak, tehát nincs köztük a tárgy.</p>" +
          "<h3>4. Terhelésváltás</h3><p>A vezérlő a terhelési adatból számolja, mekkora nyomaték kell a csuklókon. Megfogás után a <strong>megfogó + tárgy</strong>, elengedés után az <strong>üres megfogó</strong> adatait kell kiválasztani. Ha ez elmarad: pontatlan pálya, lengés, túlterhelés, hibás vagy elmaradó ütközésérzékelés lehet belőle.</p>" + FIG_SIGNALS,
        keyPoints: ["Digitális kimenet kapcsol (szelep vagy motor), digitális bemenet jelez vissza.", "Fix idő helyett jobb jelre várni, időkorláttal.", "A véghelyzet-érzékelő magában nem bizonyítja, hogy megvan a tárgy.", "Megfogás után: megfogó + tárgy, elengedés után: üres megfogó a terhelési adat."]
      },

      {
        id: "megfogoero", level: "intenziv", title: "Mekkora erővel szorítson a megfogó?", src: "F; G8 R61",
        html: "<p>A megfogóerő legyen elég nagy a tárgy súlya és a gyorsítás ellen, de ne sértse meg a tárgyat. A következő számítás akkor érvényes, ha:</p><ul><li>a megfogó <strong>kétpofás</strong>, a pofák <strong>függőlegesek</strong>;</li><li>a tárgyat <strong>csak a súrlódás</strong> tartja (nincs perem vagy horony, amelyen megül);</li><li>a robot a gyorsulással <strong>felfelé</strong> indul.</li></ul>" + FIG_BODY +
          "<h3>Levezetés</h3><ol><li><strong>Vízszintesen:</strong> a két pofa azonos F erővel nyomja a tárgyat két oldalról, ezek kiegyenlítik egymást.</li><li><strong>Függőlegesen:</strong> lefelé a súly húz, m · g. Felfelé mindkét pofánál egy-egy súrlódási erő tart, jelük F<sub>s</sub>.</li><li><strong>Newton törvénye</strong> a felfelé gyorsuló tárgyra: 2 · F<sub>s</sub> − m · g = m · a. Ebből F<sub>s</sub> = m · (g + a) / 2.</li><li><strong>A súrlódás határa:</strong> F<sub>s</sub> legfeljebb μ · F lehet, ahol μ a súrlódási tényező: megmondja, hogy a súrlódási erő legfeljebb hányszorosa lehet a nyomóerőnek (csúszós felületnél kicsi). Ezért kell: μ · F ≥ m · (g + a) / 2.</li><li><strong>Tartalékkal:</strong> F-re rendezve, és az S biztonsági tényezővel szorozva (ennyiszer nagyobb erőt állítunk be a számítottnál, S = 2 esetén kétszereset) megkapjuk a képletet:</li></ol>" +
          '<p style="text-align:center;font-size:1.1rem"><strong>F ≥ m · (g + a) · S / (2 · μ)</strong> pofánként</p>' +
          "<p>A nevezőben a 2 azért áll, mert <strong>két felületen</strong> ébred súrlódás.</p>" +
          "<h3>Számpélda</h3><p>m = 1 kg, a = 5 m/s², μ = 0,3, S = 2.</p><ol><li>m · (g + a) = 1 · (9,81 + 5) = 14,81 N</li><li>szorozva S-sel: 14,81 · 2 = 29,62 N</li><li>osztva 2 · 0,3 = 0,6-del: <strong>kb. 49 N pofánként</strong></li></ol>" +
          "<h3>Mit olvasunk ki a képletből?</h3><ul><li>Kisebb súrlódás (olajos felület) nagyobb erőt kíván: feleakkora μ mellett kétszer akkora F kell.</li><li>Kisebb gyorsulás kisebb erőt kíván. Kényes tárgynál ezért kisebb gyorsulással indulunk.</li><li>Felfelé mutató gyorsulás akkor is van, amikor a robot lefelé haladva fékez.</li></ul>",
        widget: forceWidget,
        keyPoints: ["F ≥ m · (g + a) · S / (2 · μ), pofánként.", "Feltételek: két függőleges pofa, csak súrlódás tart, felfelé gyorsítunk.", "Példa: 1 kg, 5 m/s², μ = 0,3, S = 2: kb. 49 N pofánként.", "A 2 a két súrlódó felületből jön, S a biztonsági tartalék."]
      },
      {
        id: "biztonsag", level: "intenziv", title: "A biztonságos végrehajtás szempontjai: cella, program, megfogó", src: "A4 (H17); G3 R24; G8 R64–R66",
        html: "<h3>1. A cella biztonsága</h3><ul><li><strong>Kerítés és ajtókapcsoló:</strong> ha nyílik az ajtó, a robot megáll.</li><li><strong>Fényfüggöny:</strong> fénysugarak sora; ha valami megszakítja, a robot megáll. <strong>Lézerszkenner:</strong> lézerfénnyel figyeli a robot körüli területet.</li><li><strong>Vészleállító:</strong> jól elérhető helyen. Ez a többi védelem mellé kell, nem helyettük.</li></ul>" +
          "<p><strong>Kollaboratív robot</strong> (emberrel közös térben dolgozó robot): erő- és sebességkorlát, valamint ütközésérzékelés védi az embert. A megengedett sebességet a <strong>kockázatértékelés</strong>, vagyis a veszélyek előzetes felmérése adja. Itt a megfogónak és a tárgynak is veszélytelennek kell lennie: egy éles lemezt vivő robot kis erővel is sérülést okozhat.</p>" +
          "<h3>2. A program biztonsága</h3><ul><li><strong>Ütközésmentes köztes pontok</strong> az akadályok körül.</li><li><strong>Munkatér-korlátozás:</strong> a robot csak a kijelölt területen mozoghat.</li><li><strong>Biztonságos alaphelyzet</strong>, ahonnan szabad az út.</li><li><strong>Hibakezelés</strong> és időkorlátok.</li></ul>" +
          "<h3>3. A megfogó biztonsága</h3><p>Energiakimaradáskor se ejtse el a tárgyat:</p>" +
          table(["Megoldás", "Hogyan segít?"], [["<strong>önzáró</strong> megfogó", "energia nélkül a pofák nem tudják visszanyomni a hajtást"], ["<strong>rugóval záró</strong> megfogó", "a rugó szorít, a nyitáshoz kell energia"], ["<strong>visszacsapó szelep</strong>", "nem engedi vissza a levegőt a vezetékbe"], ["<strong>vákuumtartály</strong>", "tartalék vákuum, amely egy ideig még tart"]]) +
          "<p>A szivárgás miatt a két utolsó csak korlátozott ideig tart meg. A felemelt tárgy alatt egyik megoldásnál sem tartózkodhat senki.</p>" +
          "<h3>A program kipróbálása lépésről lépésre</h3><ol><li><strong>Kézi üzemben, csökkentett sebességgel</strong> (a TCP legfeljebb 250 mm/s), az engedélyező gombot nyomva tartva. Ha elengedjük, a robot megáll.</li><li><strong>Léptetve:</strong> egyszerre egy utasítás. Minden pontnál megnézzük, jó helyen és jó irányban áll-e a megfogó.</li><li><strong>Először tárgy nélkül.</strong> Ilyenkor nincs tárgyjel, így az is kiderül, jól működik-e az időkorlát és a hibajelzés. A program így már az induló „van tárgy?” ellenőrzésnél, később pedig a megfogás ellenőrzésénél is megállna. A többi lépés kipróbálásához ezért ezt a két jelet kézi üzemben kézzel adjuk meg (szimuláljuk). A szimulációt a tárggyal végzett próba előtt ki kell kapcsolni.</li><li><strong>Utána tárggyal</strong>, még mindig lassan: megfogás, terhelésváltás, lerakás.</li><li><strong>Végül automata üzemben</strong> (a program magától fut), zárt védőtérrel (kollaboratív alkalmazásnál a kockázatértékelés szerinti védelemmel).</li></ol>",
        keyPoints: ["Cella: kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító; kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés.", "Program: próba kézi üzemben, csökkentett sebességgel, léptetve, először tárgy nélkül.", "Megfogó: önzáró vagy rugóval záró, visszacsapó szelep, vákuumtartály.", "Kézi, csökkentett sebességű üzem: a TCP legfeljebb 250 mm/s, engedélyező gombbal."]
      },
      {
        id: "hibakezeles", level: "intenziv", title: "Hibakezelés: a program számoljon azzal, ami nem sikerül", src: "G8 R54, R60, R63, R66",
        html: "<p>A 12 lépés a szerencsés eset. A jó program minden bizonytalan ponton ellenőriz, és hibánál <strong>nem megy tovább</strong>. Négy tipikus baj van:</p><ul><li><strong>Nincs tárgy</strong> a felvételi helyen.</li><li><strong>Foglalt</strong> a lerakóhely.</li><li><strong>Leesett</strong> a tárgy útközben.</li><li><strong>Nem jön meg a várt jel</strong> (időtúllépés).</li></ul>" + FIG_FLOW +
          "<h3>Négy szabály</h3><ol><li><strong>Indulás előtt</strong> bemenet jelezze, hogy van tárgy, és szabad a lerakóhely.</li><li><strong>Minden várakozásnak legyen időkorlátja.</strong></li><li><strong>Az újrapróbálás véges számú legyen</strong>, utána álljon meg a robot, és jelezzen hibát.</li><li><strong>Hiba után ne induljon vakon.</strong> A kezelő nézze meg, hol a tárgy és hol a kar, és csak azután indítsa újra a programot.</li></ol>" +
          "<h3>Te mit tennél?</h3><p>Hat helyzet, mindegyikben három lehetőség.</p>",
        widget: whatIfWidget,
        keyPoints: ["Ha nincs tárgyjel, a robot ne menjen tovább: ismételjen, vagy álljon meg hibajelzéssel.", "Minden várakozásnak legyen időkorlátja.", "Indulás előtt: van tárgy, és szabad a lerakóhely.", "Átvitel közben is figyeljük a tárgyjelet."]
      },
      {
        id: "kidolgozott-pelda", level: "intenziv", title: "Kidolgozott példa: a feladattól a kész lépéstáblázatig", src: "G4 R29; G5 R31, R35; G7 R46–R48; G8 R52–R63",
        html: "<p><strong>Feladat:</strong> egy robot kb. 1 kg-os acéldarabokat rak át egyenként egy asztalról egy másikra. A darab 60 mm széles és 70 mm magas. Minden számérték példa.</p>" +
          "<h3>1. Előkészítés</h3><ul><li><strong>Megfogó:</strong> kétpofás, pneumatikus, rugóval záró, tárgyérzékelővel és nyitott véghelyzet-érzékelővel. Tömege 2 kg.</li><li><strong>Erő:</strong> a = 5 m/s², μ = 0,3, S = 2 mellett legalább kb. 49 N pofánként. Legyen 55 N, amit a rugó egyedül is kifejt; az acéldarab ezt elbírja.</li><li><strong>TCP:</strong> a pofák között, a végperemtől 128 mm-re a szerszám tengelye mentén.</li><li><strong>Terhelési adat:</strong> „üres” 2 kg, „tárggyal” 3 kg, mindkettő a saját súlypontjával és tehetetlenségi nyomatékával.</li><li><strong>Felhasználói keretek:</strong> „felvétel” és „lerakás”, az asztalok sarkán, Z felfelé.</li></ul>" +
          "<h3>2. Pontok</h3>" +
          table(["Pont", "Keret", "Honnan van?"], [["A alap~helyzet", "bázis (a robot talpa)", "betanítva"], ["F felvétel", "„felvétel”", "betanítva; a TCP 35 mm-rel az asztal fölött, a darab közepén"], ["M1", "„felvétel”", "F-ből számolva: Z +100 mm"], ["L lerakás", "„lerakás”", "betanítva; a TCP 35 mm-rel az asztal fölött"], ["M2", "„lerakás”", "L-ből számolva: Z +100 mm"]]) +
          "<p>Ellenőrzés: M1-ben a felemelt darab alja 100 mm-rel van az asztal fölött, a 70 mm magas szomszédok fölött tehát 30 mm-rel átjut.</p>" +
          "<h3>3. A kész lépéstáblázat</h3>" +
          table(["Lépés", "Mozgás", "Sebesség", "Megállás, jel, adat"], [["1. A", "–", "–", "megfogó nyitva; van darab? szabad a hely?"], ["2. M1", "csukló", "60 %", "kis átsimítás"], ["3. F", "lineáris", "80 mm/s", "pontos megállás"], ["4. zár", "áll", "–", "kimenet: zár"], ["5. vár", "áll", "–", "tárgyjel: van (max. 2 s); teher: 3 kg"], ["6. M1", "lineáris", "120 mm/s", "kis átsimítás"], ["7. M2", "csukló", "40 %", "kis átsimítás; tárgyjel figyelése"], ["8. L", "lineáris", "80 mm/s", "pontos megállás"], ["9. nyit", "áll", "–", "kimenet: nyit"], ["10. vár", "áll", "–", "tárgyjel: nincs; nyitott véghelyzet; teher: 2 kg"], ["11. M2", "lineáris", "120 mm/s", "kis átsimítás"], ["12. A", "csukló", "60 %", "pontos megállás"]], true) +
          "<h3>4. Ciklusidő</h3><p>Ha a kar minden pontban megáll, a táblázat sebességeivel, példa-gyorsulásokkal és összesen kb. 1,9 s állással számolva egy kör kb. <strong>" + num(CT, 1) + " s</strong>. Ebből a négy lineáris szakasz " + num(CYC.filter(function (c) { return c.k === "l"; }).reduce(function (s, c) { return s + c.m.T; }, 0), 1) + " s, tehát itt a legtöbb idő a tárgyak közelében telik el.</p>" +
          table(["Szabad rövidíteni", "Nem szabad kihagyni"], [["átsimítás a köztes pontokon", "pontos megállás felvételnél és lerakásnál"], ["alacsonyabb megközelítési pont, amíg átjut az akadályok fölött", "a megközelítési pont maga"], ["jelre várás bőven mért fix idő helyett", "a tárgyjel ellenőrzése"], ["gyorsabb csuklómozgás szabad térben", "lassú leereszkedés, mérsékelt emelés"], ["nagyobb gyorsulás, ha a megfogóerő ezt is bírja", "védőberendezések, időkorlátok"]]),
        keyPoints: ["Menet: megfogó és erő, TCP, terhelés, keretek, pontok, lépéstáblázat, próba.", "Az M1 és M2 pont F-ből és L-ből számolható: a saját keretben Z +100 mm.", "Minden lépéshez: mozgástípus, sebesség, megállás, jel, terhelés.", "Ciklusidőt átsimítással és jelre várással nyerünk, nem az ellenőrzések kihagyásával."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "G3 R24; G4 R28, R29; G5 R31–R36; G6 R73; G8 R51–R66",
        html: "<p>Mondd végig hangosan, és rajzold le közben a három ábrát. A rajzolással együtt körülbelül 7–9 perc.</p>" +
          "<h3>1. Az ipari robottal megvalósított pick-and-place feladat programozásának lépései</h3><p><strong>Feladat:</strong> a robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre.</p>" +
          "<p><strong>Előkészítés:</strong> a feladat elemzése (tömeg, alak, ciklusidő); a megfogó kiválasztása; a TCP és a terhelési adatok beállítása; felhasználói koordináta-rendszer (keret) a felvételi és a lerakási helyhez.</p>" +
          "<p><strong>A program menete:</strong></p><ol><li>alaphelyzet, megfogó nyitva; van tárgy, szabad a hely;</li><li>csuklómozgás a felvétel fölé;</li><li>lineárisan, lassan le;</li><li>pontos megállás, a megfogó zár;</li><li>várakozás, a megfogás ellenőrzése, terhelés: megfogó + tárgy;</li><li>lineárisan fel;</li><li>csuklómozgás a lerakás fölé;</li><li>lineárisan, lassan le;</li><li>pontos megállás, a megfogó nyit;</li><li>várakozás, az elengedés ellenőrzése, terhelés: üres megfogó;</li><li>lineárisan fel;</li><li>vissza az alaphelyzetbe, vagy ismétlés.</li></ol>" +
          "<h3>2. A robotpozíciók meghatározása</h3><p><strong>Első rajz:</strong> oldalnézet az öt ponttal és a mozgástípusokkal.</p>" + FIG_POINTS2 +
          "<ul><li><strong>Pontok:</strong> alaphelyzet, megközelítési pont a felvétel fölött, felvételi pont, megközelítési pont a lerakás fölött, lerakási pont. Mindegyikhez hely, orientáció és karállás tartozik.</li><li><strong>Megadás:</strong> betanítással, számítással vagy kamerával.</li><li><strong>Eltolás:</strong> a megközelítési pont a felvételi pontból számolható. Felfelé mutató Z-jű felhasználói keretben például +100 mm, a szerszám-koordináta-rendszerben (szerszámkeretben) ugyanez −100 mm, mert ott a Z a tárgy felé mutat. A keret eltévesztése ütközést okoz.</li></ul>" +
          "<h3>3. Megközelítési és eltávolodási mozgások</h3><ul><li><strong>Lineáris</strong> (lefelé lassú, felfelé mérsékelt), mert a pálya kiszámítható: a megfogó nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédos darabba, és a tárgy egyenesen emelhető ki a fészekből.</li><li><strong>A két hely között csuklómozgás:</strong> szabad térben a pálya alakja mellékes, és két pont között, adott csuklósebesség- és gyorsuláshatárok mellett ez a leggyorsabb. A TCP tényleges útja legyen szabad, és a kar se ütközzön.</li><li>A megközelítési pont olyan magas, hogy a felemelt tárgy alja is tartalékkal átjusson a szomszédok fölött.</li><li>Köztes ponton átsimítás, felvételnél és lerakásnál pontos megállás.</li></ul>" +
          "<h3>4. A megfogó vezérlése</h3><ul><li><strong>Típusok:</strong> mechanikus (két- vagy hárompofás, pneumatikus vagy elektromos), vákuumos (sima, zárt felület), mágneses (ferromágneses tárgy), lágy (kényes tárgy).</li><li><strong>Vezérlés:</strong> digitális kimenet kapcsolja; hogy melyik értéke zár, a bekötéstől függ (rugóval záró megfogónál a biztonságos: 1 nyit, 0-nál és jelkieséskor a rugó szorít). A zárás idő, ezért várni kell: fix ideig, vagy jobb, ha érzékelő jelez vissza digitális bemeneten (véghelyzet, vákuumszint, megfogott tárgy), időkorláttal. A véghelyzet magában nem bizonyítja, hogy megvan a tárgy.</li><li><strong>Terhelésváltás:</strong> megfogás után megfogó + tárgy, elengedés után üres megfogó.</li></ul>" +
          "<p><strong>Második rajz:</strong> a megfogó jelsorozata.</p>" + FIG_SIGNALS +
          "<p><strong>Megfogóerő, harmadik rajz:</strong> a tárgyra ható erők. Két függőleges pofa, csak súrlódás tart, felfelé gyorsítunk: pofánként <strong>F ≥ m · (g + a) · S / (2 · μ)</strong>. Példa: 1 kg, 5 m/s², μ = 0,3, S = 2: kb. 49 N.</p>" + FIG_BODY +
          "<h3>5. A biztonságos végrehajtás szempontjai</h3><ul><li><strong>Cella:</strong> kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító. Kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés, veszélytelen megfogó és tárgy.</li><li><strong>Program:</strong> próba kézi üzemben, csökkentett sebességgel (a TCP legfeljebb 250 mm/s), léptetve, először tárgy nélkül. Ütközésmentes köztes pontok, munkatér-korlátozás, biztonságos alaphelyzet.</li><li><strong>Megfogó:</strong> energiakimaradáskor se ejtse el a tárgyat: önzáró vagy rugóval záró megfogó, visszacsapó szelep, vákuumtartály.</li><li><strong>Hibakezelés:</strong> ha nincs tárgyjel, ne menjen tovább: ismételjen, vagy álljon meg hibajelzéssel. Időkorlát minden várakozásra. Indulás előtt: van tárgy, és szabad a lerakóhely.</li></ul>" +
          "<h3>Zárómondat</h3><p>A jó átrakó program lényege: fölülről, egyenesen és lassan a tárgyhoz, indulás csak ellenőrzött megfogás után, és minden hibára előre kitalált válasz.</p>",
        keyPoints: ["Öt rész a tétel sorrendjében: lépések, pozíciók, megközelítés és eltávolodás, megfogó, biztonság.", "Három rajz: oldalnézet öt ponttal, a megfogó jelsorozata, a tárgyra ható erők.", "Fejből: +100 mm felhasználói, −100 mm szerszámkeretben; F ≥ m · (g + a) · S / (2 · μ), kb. 49 N."]
      }
    ],

    cards: [
      { level: "alap", q: "Mit jelent a pick-and-place feladat?", a: "A robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre." },
      { level: "alap", q: "Mondd el egy átrakás menetét nyolc szóban!", a: "Fölé, le, megfog, fel, át, le, elenged, fel." },
      { level: "alap", q: "Melyik öt pont kell egy átrakáshoz?", a: "Alaphelyzet, megközelítési pont a felvétel fölött, felvételi pont, megközelítési pont a lerakás fölött, lerakási pont." },
      { level: "alap", q: "Mi a megközelítési pont szerepe?", a: "A tárgy fölötti pont, ahonnan a megfogó egyenesen, lassan leereszkedik, és ahová egyenesen visszaemelkedik. Így nem sodor el semmit." },
      { level: "alap", q: "Mi az alaphelyzet (home)?", a: "Biztonságos hely, ahonnan a program indul, és ahová visszatér." },
      { level: "alap", q: "Miért vár a robot a megfogó zárása után?", a: "Mert a pofáknak idő kell, amíg rázárnak a tárgyra. Ha túl hamar indul, a tárgy ott marad vagy kiesik." },
      { level: "alap", q: "Mit jelent a TCP egy megfogónál?", a: "A szerszám munkapontja, itt a két pofa közti pont. A robot ezt viszi a megadott helyre." },
      { level: "alap", q: "Mi védi az embert a robot mellett?", a: "Például kerítés, amelynek ajtaját kinyitva a robot megáll, és vészleállító gomb." },
      { level: "alap", q: "Hogyan próbálunk ki egy új programot?", a: "Lassan, lépésenként, először tárgy nélkül." },

      { level: "halado", q: "Mi az előkészítés öt lépése?", a: "A feladat elemzése, a megfogó kiválasztása, a TCP beállítása, a terhelési adatok beállítása, felhasználói keret a felvételi és a lerakási helyhez." },
      { level: "halado", q: "Milyen három módon adhatók meg a robotpozíciók?", a: "Betanítással, számítással (például eltolással) vagy kamerával." },
      { level: "halado", q: "Mi tartozik egy robotpozícióhoz a helyen (X, Y, Z) kívül?", a: "Az orientáció (a szerszám iránya, három szög) és a karállás, például könyök fent." },
      { level: "halado", q: "Hogyan adod meg a 100 mm-rel magasabb megközelítési pontot a két keretben?", a: "Felfelé mutató Z-jű felhasználói keretben +100 mm, szerszámkeretben −100 mm, mert ott a Z a tárgy felé mutat." },
      { level: "halado", q: "Miért lineáris a megközelítés és az eltávolodás?", a: "Mert a pálya kiszámítható: a megfogó nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédba, és a tárgy egyenesen emelhető ki a fészekből." },
      { level: "halado", q: "Miért csuklómozgás a két hely között, és mi a feltétele?", a: "Szabad térben a pálya alakja mellékes, és adott csuklósebesség- és gyorsuláshatárok mellett két pont között ez a leggyorsabb. Feltétel: a TCP tényleges útja szabad, és a kar sem ütközik." },
      { level: "halado", q: "Hol kell pontos megállás, és hol elég az átsimítás?", a: "Pontos megállás a felvételi és a lerakási ponton. Átsimítás a köztes pontokon, például a megközelítési pontnál." },
      { level: "halado", q: "Milyen magas legyen a megközelítési pont?", a: "Akkora, hogy a felemelt tárgy alja is tartalékkal átjusson a legmagasabb akadály fölött. Ennél sokkal magasabb pont csak a ciklusidőt növeli." },
      { level: "halado", q: "Melyik megfogó illik sima üveglaphoz, szénacél lemezhez és gyümölcshöz?", a: "Üveglap: vákuumos. Szénacél lemez: mágneses (vagy sima felületnél vákuumos). Gyümölcs: lágy." },
      { level: "halado", q: "Hogyan vezérli a program a megfogót?", a: "Digitális kimenettel kapcsol egy szelepet vagy motort, vár, majd digitális bemeneten figyeli az érzékelő visszajelzését." },
      { level: "halado", q: "Miért jobb jelre várni, mint fix ideig?", a: "A fix idő kevés lehet, ha lassul a zárás, különben időt pazarol, és nem veszi észre a hiányzó tárgyat. A jelre váráshoz időkorlát is kell." },
      { level: "halado", q: "Mit nem bizonyít magában a zárt véghelyzet jele?", a: "Azt, hogy tárgy van a pofák között. A pofák helyzetéről szól: ha egészen összezártak, éppen hogy nincs köztük tárgy." },
      { level: "halado", q: "Mikor és mire váltjuk a terhelési adatot?", a: "Megfogás után megfogó + tárgy, elengedés után üres megfogó." },
      { level: "halado", q: "Mi legyen készen, mielőtt a robot felemeli a tárgyat?", a: "Megjött a tárgyjel, és a terhelési adat átváltott megfogó + tárgy értékre." },

      { level: "intenziv", q: "Írd fel a megfogóerő képletét!", a: "Pofánként F ≥ m · (g + a) · S / (2 · μ)." },
      { level: "intenziv", q: "Milyen feltételek mellett érvényes a megfogóerő képlete?", a: "Kétpofás megfogó, függőleges pofák, a tárgyat csak a súrlódás tartja, és a robot a gyorsulással felfelé indul." },
      { level: "intenziv", q: "Mekkora erő kell pofánként, ha m = 1 kg, a = 5 m/s², μ = 0,3, S = 2?", a: "1 · (9,81 + 5) · 2 / (2 · 0,3) = kb. 49 N." },
      { level: "intenziv", q: "Miért van 2 a megfogóerő képletének nevezőjében?", a: "Mert két felületen, mindkét pofánál ébred súrlódás, és ezek együtt tartják a tárgyat." },
      { level: "intenziv", q: "Mit tesz a jó program, ha nem jön tárgyjel?", a: "Az időkorlát után nem megy tovább: véges számban újrapróbálja, majd megáll hibajelzéssel." },
      { level: "intenziv", q: "Mit ellenőrizzen a program egy új ciklus előtt?", a: "Van-e tárgy a felvételi helyen, és szabad-e a lerakóhely." },
      { level: "intenziv", q: "Mi tartozik a cella biztonságához?", a: "Kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító. Kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés, veszélytelen megfogó és tárgy." },
      { level: "intenziv", q: "Hogyan érhető el, hogy energiakimaradáskor ne essen le a tárgy?", a: "Önzáró vagy rugóval záró megfogóval, visszacsapó szeleppel, vákuumtartállyal. Az utóbbi kettő csak korlátozott ideig tart." },
      { level: "intenziv", q: "Milyen sorrendben próbálod ki a programot?", a: "Kézi üzemben, csökkentett sebességgel (a TCP legfeljebb 250 mm/s), léptetve, először tárgy nélkül, utána tárggyal, végül automata üzemben zárt védőtérrel." },
      { level: "intenziv", q: "Hogyan rövidíthető a ciklusidő a biztonság rontása nélkül?", a: "Átsimítással a köztes pontokon, jelre várással a bőven mért fix idő helyett, a fölöslegesen magas megközelítési pont lejjebb vitelével." },
      { level: "intenziv", q: "Milyen három rajz kell a felelethez?", a: "Oldalnézet az öt ponttal és a mozgástípusokkal, a megfogó jelsorozata, valamint a tárgyra ható erők." }
    ],

    quiz: [
      { level: "alap", q: "Mit csinál a robot közvetlenül azután, hogy a pofák biztosan tartják a tárgyat?", options: ["oldalra indul a lerakóhely felé", "egyenesen felemeli a tárgyat", "visszatér az alaphelyzetbe", "még lejjebb ereszkedik vele"], answer: 1, explain: "Megfogás után egyenesen fel kell emelkedni. Ha rögtön oldalra indulna, a tárgy fellökhetné a szomszédait." },
      { level: "alap", q: "Hová viszi a robot a megfogót, mielőtt leereszkedik a tárgyra?", options: ["a tárgy mellé, az asztal szintjére", "a lerakási hely fölötti pontba", "az alaphelyzet alá, a robot talpához", "a tárgy fölé, a megközelítési pontba"], answer: 3, explain: "A megközelítési pont a tárgy fölött van. Innen a megfogó egyenesen, lassan ereszkedhet le." },
      { level: "alap", q: "A robot a zárás indításakor azonnal emelni kezd. Mi várható?", options: ["a tárgy ott marad vagy kicsúszik", "a pofák gyorsabban zárnak össze", "a megfogó erősebben szorítja a tárgyat", "a kar visszatér a megközelítési pont alá"], answer: 0, explain: "A pofáknak idő kell a záráshoz. Ha a robot nem vár, a tárgyat még nem fogják, amikor elindul." },
      { level: "alap", q: "Hogyan célszerű egy frissen megírt programot először lefuttatni?", options: ["teljes sebességgel, tárggyal", "lassan, egyben, tárggyal", "lassan, lépésenként, tárgy nélkül", "teljes sebességgel, tárgy nélkül"], answer: 2, explain: "Lassan és lépésenként van idő megállni, ha egy pont rossz helyen van, és tárgy nélkül kisebb a kár." },
      { level: "alap", q: "Milyen mozgás való a két asztal közé, ha szabad a tér?", options: ["lassú lineáris mozgás", "gyors csuklómozgás", "lassú csuklómozgás, leeresztve", "lineáris mozgás, az asztal szintjén"], answer: 1, explain: "Szabad térben az út alakja mellékes, itt a gyorsaság számít. A lassú, egyenes mozgás a tárgy közelébe való." },
      { level: "alap", q: "A megfogó zár, de az érzékelő szerint nincs tárgy. Mi a jó viselkedés?", options: ["továbbmegy a lerakóhelyre, és ott jelez", "üresen folytatja, amíg le nem állítják", "vár, amíg valaki tárgyat tesz a pofák közé", "újrapróbálja, vagy megáll, és jelez"], answer: 3, explain: "Hiányzó tárggyal nincs értelme továbbmenni. Próbálja újra, vagy álljon meg, és szóljon a kezelőnek." },

      { level: "halado", q: "A felhasználói keret Z tengelye felfelé, a szerszámkereté a tárgy felé mutat. Melyik eltolás adja a tárgy fölötti pontot?", options: ["szerszámkeretben Z −80 mm", "szerszámkeretben Z +80 mm", "felhasználói keretben Z −80 mm", "felhasználói keretben X +80 mm"], answer: 0, explain: "A szerszámkeret Z tengelye a tárgy felé mutat, ezért a hátrálás mínusz irány. Felhasználói keretben ugyanez Z +80 mm volna." },
      { level: "halado", q: "Futószalagon minden alkatrész más helyen és más irányban érkezik. Hogyan kapja meg a robot a felvételi pontot?", options: ["egyszer betanítjuk, és ezt ismétli", "az alaphelyzetből számolja, fix eltolással", "kamera méri meg, és átszámoljuk a robot keretébe", "a lerakási pontból számolja, tükrözéssel"], answer: 2, explain: "Változó helyzetű tárgynál mérni kell. A kamera a saját képén mér, ezért az eredményt át kell számolni abba a keretbe, amelyben a robot mozog." },
      { level: "halado", q: "Melyik megfogó való egy alumíniumból készült, sima, zárt felületű nagy lemezhez?", options: ["mágneses, kis tartóerővel", "vákuumos, több tapadókoronggal", "mágneses, nagy tartóerővel", "lágy, gyümölcshöz való ujjakkal"], answer: 1, explain: "A sima, zárt felületre a tapadókorong jól zár. Az alumínium nem ferromágneses, ezért a mágnes nem tartja. A lágy ujjak kényes tárgyhoz valók, nem nagy lemezhez." },
      { level: "halado", q: "Melyik ponton kell pontos megállás átsimítás helyett?", options: ["a felvétel fölötti megközelítési ponton", "a két asztal közötti köztes ponton", "a lerakás fölötti megközelítési ponton", "a lerakási ponton"], answer: 3, explain: "Megfogáskor és elengedéskor a robotnak pontosan a pontban, állva kell lennie. A többi felsorolt helyen csak áthalad." },
      { level: "halado", q: "Mit tudunk biztosan, ha csak a megfogó zárt véghelyzet-érzékelője jelez?", options: ["a pofák egészen összecsukódtak", "a pofák között ott van a tárgy", "a megfogóerő elég az emeléshez", "a tárgy a két pofa közepén áll"], answer: 0, explain: "A véghelyzet-érzékelő csak a pofák helyzetéről szól. Tárgyat és megfogóerőt nem igazol; ha a pofák egészen összezártak, éppen hogy nincs köztük tárgy." },
      { level: "halado", q: "A program elengedés után nem vált vissza az üres megfogó adataira. Mi a baj?", options: ["a TCP helye megváltozik a pofák között", "a megfogó a következő körben nem nyit ki", "a vezérlő a valóságosnál nagyobb teherrel számol", "a felhasználói keret elmozdul az asztalhoz képest"], answer: 2, explain: "A tárgy már az asztalon van, de a vezérlő még hozzászámolja a tömegét. Emiatt rossz nyomatékkal számol, és a mozgás pontatlan lehet." },
      { level: "halado", q: "A megfogó 0,9 s alatt zár, a program fixen 0,5 s-ot vár. Melyik javítás működik akkor is, ha a zárás később tovább lassul?", options: ["a fix várakozás 0,9 s-ra növelése", "várakozás a tárgyjelre, időkorláttal", "a megközelítési pont magasabbra tétele", "az emelés sebességének csökkentése"], answer: 1, explain: "A jelre váró robot magától tovább vár, ha lassabb a zárás. A 0,9 s-os fix idő az első lassulásnál már kevés lenne." },
      { level: "halado", q: "Miért emelkedik egyenesen a megfogó a lerakás után is, mielőtt oldalra indul?", options: ["hogy rövidebb út maradjon a következőig", "hogy a tárgyjel újra megjelenjen", "hogy a vezérlő újramérje a TCP helyét", "hogy a pofák ne lökjék fel a letett tárgyat"], answer: 3, explain: "A nyitott pofák még a tárgy két oldalán vannak. Oldalra indulva fellöknék azt, amit éppen letettek." },

      { level: "intenziv", q: "Mekkora erő kell pofánként, ha m = 2 kg, a = 2 m/s², μ = 0,4, S = 2? (g = 9,81 m/s², függőleges pofák, a gyorsulás felfelé mutat)", options: ["kb. 59 N", "kb. 118 N", "kb. 30 N", "kb. 49 N"], answer: 0, explain: "2 · (9,81 + 2) · 2 / (2 · 0,4) = 47,24 / 0,8 = kb. 59 N. A 118 N-nál kimaradt a két felület, a 30 N-nál a biztonsági tényező, a 49 N-nál a gyorsulás." },
      { level: "intenziv", q: "A tárgyak felülete olajos lett, a súrlódási tényező a felére csökkent. Hogyan változik a szükséges megfogóerő azonos gyorsulásnál?", options: ["a felére csökken", "négyszeresére nő", "kétszeresére nő", "nem változik"], answer: 2, explain: "A súrlódási tényező a képlet nevezőjében áll, ezért fele akkora érték kétszer akkora erőt kíván." },
      { level: "intenziv", q: "Átvitel közben megszűnik a tárgyjel. Mi a helyes programozott válasz?", options: ["a megfogó nyit, a robot folytatja a ciklust", "a robot megáll, és hibát jelez a kezelőnek", "a robot a felvételi pontra megy a következőért", "a robot lassabban befejezi a lerakást"], answer: 1, explain: "A tárgy valószínűleg leesett, és útban lehet. Meg kell állni, és meg kell nézni, hol van, mielőtt a robot továbbmegy." },
      { level: "intenziv", q: "Vákuumos megfogónál mit ad a vákuumtartály áramszünet esetén?", options: ["korlátlan ideig tartó vákuumot a tapadókorongnak", "áramot a szivattyú folyamatos működéséhez", "levegőt, amely azonnal elengedi a tárgyat", "tartalékot, amely egy ideig még tartja a tárgyat"], answer: 3, explain: "A tartályban lévő vákuum a szivárgás miatt lassan elfogy, ezért a tárgyat csak egy ideig tartja. A tárgy alatt ilyenkor sem tartózkodhat senki." },
      { level: "intenziv", q: "Rövidíteni kell a ciklusidőt. Melyik változtatás nem rontja a biztonságot?", options: ["átsimítás szabad téri köztes ponton", "a tárgyjel ellenőrzésének elhagyása megfogáskor", "átsimítás a felvételi ponton is", "az eltávolodás kihagyása lerakás után"], answer: 0, explain: "Szabad térben a köztes ponton nem kell megállni, ezzel idő nyerhető. A többi változtatás elejtett, elsodort vagy rosszul megfogott tárgyhoz vezethet." },
      { level: "intenziv", q: "A robot 150 mm magas szomszédok közül emel ki egy tárgyat, amelynek alja a pofák alá lóg. Minek a magasságát vessük össze a szomszédokéval, mielőtt oldalra indul?", options: ["a két pofa közti TCP magasságát", "a tárgy tetejének magasságát", "a tárgy aljának magasságát", "a végperem alsó síkjának magasságát"], answer: 2, explain: "Itt a tárgy alja a legalsó mozgó rész, mert a pofák nem nyúlnak alá. Ha ez átjut a szomszédok fölött, a tárgy többi része is. A TCP és a tárgy teteje feljebb van, ezért hamis biztonságot adna." }
    ],
    sources: ["docs/forras/NBXRT1HBNF.md: A1, A2, A4, D, F", "docs/forras/NBXRT1HBNF.md: G1 (R7–R9), G3 (R18–R24), G4 (R28–R30), G5 (R31–R36, R72), G6 (R38, R39, R73), G7 (R44–R49), G8 (R51–R66, R58 nélkül) – jóváhagyott tankönyvi pótlás"]
  };
  window.STUDY_TOPICS["20"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
  window.STUDY_TOPICS["20"].cards.forEach(function (c) { c.q = nbf(c.q); c.a = nbf(c.a); });
  window.STUDY_TOPICS["20"].quiz.forEach(function (c) { c.q = nbf(c.q); c.explain = nbf(c.explain); });
})();

/* Topic 20 – Pick-and-place feladat programozása. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only; primary: G9 (U1–U24, course exercises), supplementary: A, D, G1, G3–G8.
   Conventions: Base frame, X towards the viewer, Y right, Z up; mm and degrees. The arm is simplified (no sideways link offset);
   its link lengths, the size of the objects and the table heights in the figures are example values. */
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
  function nb(x) { return x.replace(/(\d) (mm\/s²|mm\/s|m\/s²|mm|cm|m|s|kg|N|%|rad|fok|fokos|fokkal|pont|ponttal)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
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
  function mm(v) { return num(v, 0) + " mm"; }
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

  // ---------------------------------------------------------------- arm seen from the front (viewer at +X of the Base frame, slightly above; Y right, Z up, mm)
  // Simplified: no sideways offset of the links, all rotary joints of the arm lie in one vertical plane that turns with the base joint.
  var J0 = 162, J1 = 425, J2 = 392, JT = 200;                     // shoulder height, two links, wrist -> TCP (example arm)
  var VJ = 60, AJ = 80, VL = 250, AL = 1200;                      // settings of the exercise: deg/s, deg/s2, mm/s, mm/s2
  function fk(q) { // base angle, absolute angle of link 1, elbow angle; the tool always hangs straight down
    var s = [0, J0], e = plus(s, [cs(q[1]), sn(q[1])], J1), w = plus(e, [cs(q[1] + q[2]), sn(q[1] + q[2])], J2);
    function out(p) { return [p[0] * cs(q[0]), p[0] * sn(q[0]), p[1]]; }
    return { s: out(s), e: out(e), w: out(w), t: out([w[0], w[1] - JT]) };
  }
  function ik(p) { // elbow up
    var x = Math.hypot(p[0], p[1]), y = p[2] + JT - J0, b = -Math.acos((x * x + y * y - J1 * J1 - J2 * J2) / (2 * J1 * J2)) / D2R;
    return [Math.atan2(p[1], p[0]) / D2R, Math.atan2(y, x) / D2R - Math.atan2(J2 * sn(b), J1 + J2 * cs(b)) / D2R, b];
  }
  function moveJ(A, B) { // at(f), f: share of the time; all joints start and arrive together
    var a = ik(A), b = ik(B), d = b.map(function (v, i) { return v - a[i]; }), m = Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2]), Math.abs(d[1] + d[2]), 1e-6), P = prof(m, VJ, AJ);
    return { T: P.T, at: function (f) { var g = P.at(P.T * f)[0] / m; return fk(a.map(function (v, i) { return v + d[i] * g; })).t; } };
  }
  function moveL(A, B) {
    var L = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], (A[2] || 0) - (B[2] || 0)), 1e-6), P = prof(L, VL, AL);
    return { T: P.T, at: function (f) { var g = P.at(P.T * f)[0] / L; return A.map(function (v, i) { return v + (B[i] - v) * g; }); } };
  }
  function pathOf(P, M) { var o = [], i; for (i = 0; i <= 40; i++) o.push(xy(P(M.at(i / 40)))); return o.join(" "); }

  // The five points of the exercise in the Base frame
  var HOME = [420, -190, 278], PAP = [420, -400, 178], PICK = [420, -400, 78], LAP = [420, 200, 178], PLACE = [420, 200, 78];
  var TB = 43, OW = 60, OH = 70;                                  // table top, width and height of the object (example values)
  var PF = [-400, 78], APP = 100;                                 // pick point in the front plane [y, z]
  var JC = C1, LC = C2, GC = C3;                                  // joint move, linear move, gripper
  function OBJ(P, S, c, tilt) { // object from the front, c: its centre in mm
    var p = P(c), w = OW * S, k = OH * S;
    return '<rect x="' + f1(p[0] - w / 2) + '" y="' + f1(p[1] - k / 2) + '" width="' + f1(w) + '" height="' + f1(k) + '"' + (tilt ? ' transform="rotate(' + tilt + ")\"" : "") + ' style="fill:var(--warn);stroke:var(--text);stroke-width:1.5"/>';
  }
  // Gripper from height top (mm above the TCP) down to the finger tips; half: half opening in mm
  var GY = 72; // cross piece above the TCP: clears the object when the finger tips reach the table
  function JAWS(P, S, t, half, top) {
    var w = 10 * S, x = half + 5, a = P(plus(t, [0, top])), b = P(plus(t, [0, GY])), l = P(plus(t, [-x, GY])), l2 = P(plus(t, [-x, -15])), r = P(plus(t, [x, GY])), r2 = P(plus(t, [x, -15])), g = P(plus(t, [-50, GY])), k = P(plus(t, [50, GY]));
    return FL(xy(a) + " " + xy(b), GC, Math.max(4, w)) + FL(xy(g) + " " + xy(k), GC, Math.max(4, w * 1.3)) + FL(xy(l) + " " + xy(l2), GC, w) + FL(xy(r) + " " + xy(r2), GC, w);
  }
  var TILT = 20, CB = cs(TILT), SB = sn(TILT);
  function view(S, x0, y0) { return function (p) { return [x0 + p[1] * S, y0 - (p[2] * CB - p[0] * SB) * S]; }; }
  function quad(P, x1, x2, y1, y2, z, st) { return '<polygon points="' + [[x1, y1, z], [x1, y2, z], [x2, y2, z], [x2, y1, z]].map(function (q) { return xy(P(q)); }).join(" ") + '" style="' + st + '"/>'; }
  function BOX(P, c, op) { // the object as a small block, c: its centre
    var h2 = OH / 2, w = OW / 2, a = P([c[0] + w, c[1] - w, c[2] + h2]), b = P([c[0] + w, c[1] + w, c[2] - h2]), st = "stroke:var(--text);stroke-width:1.4;stroke-linejoin:round;";
    return '<g style="opacity:' + (op || 1) + '"><rect x="' + f1(a[0]) + '" y="' + f1(a[1]) + '" width="' + f1(b[0] - a[0]) + '" height="' + f1(b[1] - a[1]) + '" style="fill:var(--warn);' + st + '"/>' + quad(P, c[0] - w, c[0] + w, c[1] - w, c[1] + w, c[2] + h2, "fill:var(--surface);" + st) + "</g>";
  }
  function SCENE(P, S) { // table plates under the two places
    return [-400, 200].map(function (y) { var a = P([530, y - 105, TB]), b = P([530, y + 105, TB]); return FL(f1(a[0] + 5) + "," + f1(a[1]) + " " + f1(a[0] + 5) + "," + f1(a[1] + 17), BR, 4) + FL(f1(b[0] - 5) + "," + f1(b[1]) + " " + f1(b[0] - 5) + "," + f1(b[1] + 17), BR, 4) + quad(P, 310, 530, y - 105, y + 105, TB, "fill:var(--soft);stroke:var(--muted);stroke-width:2;stroke-linejoin:round"); }).join("");
  }
  function ARM(P, S, t, half, faded) {
    var k = fk(ik(t)), f = P([0, 0, 0]), s = P(k.s), e = P(k.e), w = P(k.w), fl = P([k.w[0], k.w[1], k.w[2] - 80]), F = function (q) { return P([t[0], q[0], q[1]]); };
    return (faded ? '<g style="opacity:.4">' : "<g>") + FOOT(+f1(f[0]), +f1(f[1])) + TUBE([f[0], f[1] - 12], s, 12) + TUBE(s, e, 10) + TUBE(e, w, 9) + TUBE(w, fl, 6) + FL(f1(fl[0] - 9) + "," + f1(fl[1] + 2) + " " + f1(fl[0] + 9) + "," + f1(fl[1] + 2), TX, 5) +
      JAWS(F, S, [t[1], t[2]], half, 112) + SYM("", s) + SYM("", e) + SYM("", w) + "</g>";
  }
  function dotP(p, c, r) { return FC(f1(p[0]), f1(p[1]), r || 5, c || TX, c || TX); }

  // Steps. k: j joint, l linear, w standing. g: half opening of the jaws [start, end]; h: 0 object at pick, 1 held, 2 at place; load: 1 with object
  var NEUT = 40, GRIP = 30, VJT = "60°/s, 80°/s²", VLT = "250 mm/s, 1200 mm/s²";
  function mk(list) { list.forEach(function (c) { c.m = c.k === "j" ? moveJ(c.a, c.b) : c.k === "l" ? moveL(c.a, c.b) : { T: c.d, at: function () { return c.at; } }; }); return list; }
  var OPEN = [NEUT, NEUT], SHUT = [GRIP, GRIP], CLOSING = [NEUT, GRIP], OPENING = [GRIP, NEUT];
  var CYC16 = mk([
    { k: "w", at: LAP, d: 0.6, g: OPEN, h: 0, n: "nyitva van-e a megfogó?", e: "Csak nyitott pofákkal szabad a tárgyra ereszkedni. Az ábrán a kar onnan indul, ahol az előző kör véget ért." },
    { k: "w", at: LAP, d: 0.6, g: OPEN, h: 0, n: "terhelés beállítása: üres megfogó", e: "A vezérlő innentől 0,5 kg teherrel számol." },
    { k: "j", a: LAP, b: HOME, g: OPEN, h: 0, n: "Home", e: "Csuklómozgással az alaphelyzetbe." },
    { k: "j", a: HOME, b: PAP, g: OPEN, h: 0, bl: 1, n: "Pick Approach", e: "Csuklómozgással a felvételi hely fölé." },
    { k: "l", a: PAP, b: PICK, g: OPEN, h: 0, n: "Pick", e: "Egyenesen lefelé 100 mm-t. A nyitott pofák a tárgy két oldalára kerülnek." },
    { k: "w", at: PICK, d: 0.3, g: OPEN, h: 0, out: 1, n: "a megfogó zár", e: "A program kiadja a zárás parancsát. A pofák csak ezután kezdenek mozogni." },
    { k: "w", at: PICK, d: 0.5, g: CLOSING, h: 0, out: 1, n: "várakozás, amíg bezár", e: "0,5 s várakozás. Ezalatt a pofák rázárnak a tárgyra." },
    { k: "w", at: PICK, d: 0.6, g: SHUT, h: 1, out: 1, load: 1, n: "terhelés frissítése: tárggyal", e: "A teher mostantól 1,5 kg. Ennek az emelés előtt kell megtörténnie." },
    { k: "l", a: PICK, b: PAP, g: SHUT, h: 1, out: 1, load: 1, bl: 1, n: "vissza a Pick Approach-ba", e: "Egyenesen felfelé, így a tárgy nem akad a szomszédjába." },
    { k: "j", a: PAP, b: LAP, g: SHUT, h: 1, out: 1, load: 1, bl: 1, n: "Place Approach", e: "Csuklómozgással a lerakóhely fölé. A TCP útja íves." },
    { k: "l", a: LAP, b: PLACE, g: SHUT, h: 1, out: 1, load: 1, n: "Place", e: "Egyenesen lefelé 100 mm-t, amíg a tárgy leér." },
    { k: "w", at: PLACE, d: 0.3, g: SHUT, h: 1, load: 1, n: "a megfogó nyit", e: "A program kiadja a nyitás parancsát." },
    { k: "w", at: PLACE, d: 0.5, g: OPENING, h: 2, load: 1, n: "várakozás, amíg kinyílik", e: "Megint 0,5 s. A pofák elengedik a tárgyat." },
    { k: "w", at: PLACE, d: 0.6, g: OPEN, h: 2, n: "terhelés frissítése: üres megfogó", e: "A tárgy már az asztalon van, a teher újra 0,5 kg." },
    { k: "l", a: PLACE, b: LAP, g: OPEN, h: 2, bl: 1, n: "vissza a Place Approach-ba", e: "Egyenesen felfelé, hogy a pofák ne lökjék meg a letett tárgyat." },
    { k: "w", at: LAP, d: 0.6, g: OPEN, h: 2, n: "a ciklus ismétlése", e: "Jön a következő kör. A feladatban összesen öt van." }
  ]);
  var CYC12 = mk([
    { k: "w", at: HOME, d: 0.5, g: OPEN, h: 0, n: "alaphelyzet", e: "A robot biztonságos helyen áll, a megfogó nyitva." },
    { k: "j", a: HOME, b: PAP, g: OPEN, h: 0, n: "a felvétel fölé", e: "Gyors átállás a tárgy fölé, a megközelítési pontba." },
    { k: "l", a: PAP, b: PICK, g: OPEN, h: 0, n: "le a tárgyhoz", e: "Egyenesen lefelé. A nyitott pofák a tárgy két oldalára kerülnek." },
    { k: "w", at: PICK, d: 0.4, g: CLOSING, h: 0, n: "a megfogó zár", e: "A kar pontosan a felvételi pontban áll, a pofák összezárnak." },
    { k: "w", at: PICK, d: 0.5, g: SHUT, h: 1, n: "várakozás", e: "A robot megvárja, hogy a pofák biztosan tartsák a tárgyat. Utána a program átvált a nagyobb teherre." },
    { k: "l", a: PICK, b: PAP, g: SHUT, h: 1, n: "fel a tárggyal", e: "Egyenesen felfelé, így a tárgy nem akad a szomszédjába." },
    { k: "j", a: PAP, b: LAP, g: SHUT, h: 1, n: "a lerakás fölé", e: "Átvitel szabad térben a lerakóhely fölé." },
    { k: "l", a: LAP, b: PLACE, g: SHUT, h: 1, n: "le a lerakóhelyre", e: "Egyenesen lefelé, amíg a tárgy az asztalra ér." },
    { k: "w", at: PLACE, d: 0.4, g: OPENING, h: 2, n: "a megfogó nyit", e: "A kar pontosan a lerakási pontban áll, a pofák szétnyílnak." },
    { k: "w", at: PLACE, d: 0.5, g: OPEN, h: 2, n: "várakozás", e: "A robot megvárja, hogy a pofák biztosan elengedjék a tárgyat. Utána a program visszavált az üres megfogó terhére." },
    { k: "l", a: PLACE, b: LAP, g: OPEN, h: 2, n: "fel üresen", e: "Egyenesen felfelé, hogy a pofák ne lökjék meg a letett tárgyat." },
    { k: "j", a: LAP, b: HOME, g: OPEN, h: 2, n: "vissza az alaphelyzetbe", e: "Kezdődhet a következő tárgy." }
  ]);
  function cycAt(C, pos) { // a whole number means "this step has just ended"
    var i = clip(Math.ceil(pos - 1e-9) - 1, 0, C.length - 1), f = clip(pos - i, 0, 1), c = C[i], t = c.m.at(f), g = clip(f * 1.5, 0, 1);
    return { i: i, f: f, t: t, half: c.g[0] + (c.g[1] - c.g[0]) * g, obj: c.h === 1 ? t : c.h ? PLACE : PICK };
  }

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
    var S = 0.4, P = view(S, 204, 246), s = "", legs = [[HOME, PAP, "1"], [PAP, LAP, "4"], [LAP, HOME, "7"]];
    s += SCENE(P, S) + BOX(P, PICK) + BOX(P, PLACE, 0.35) + ARM(P, S, HOME, NEUT, true);
    legs.forEach(function (m) { s += FL(pathOf(P, moveJ(m[0], m[1])), JC, 3); });
    [[PAP, PICK], [LAP, PLACE]].forEach(function (m) { s += FL(xy(P(m[0])) + " " + xy(P(m[1])), LC, 3.5, "stroke-dasharray:6 4;"); });
    [HOME, PAP, PICK, LAP, PLACE].forEach(function (p) { s += dotP(P(p), TX, 5); });
    function tag(x, y, t, c) { s += FT(f1(x), f1(y + 4.5), t, fc(c) + HALO); }
    [[PAP, PICK, "2↓", "3↑"], [LAP, PLACE, "5↓", "6↑"]].forEach(function (v) { var a = P(v[0]), b = P(v[1]), y = a[1] + (b[1] - a[1]) * 0.42; tag(a[0] - 21, y, v[2], LC); tag(a[0] + 21, y, v[3], LC); });
    legs.forEach(function (m, i) { var M = moveJ(m[0], m[1]), f = i === 1 ? 0.62 : 0.5, a = P(M.at(f - 0.06)), b = P(M.at(f)); s += FA(+f1(a[0]), +f1(a[1]), +f1(b[0]), +f1(b[1]), JC); tag(b[0] + (i ? 0 : 7), b[1] + (i === 2 ? -14 : 14), m[2], JC); });
    var a = P(PAP), b = P(LAP), hm = P(HOME), pk = P(PICK), pl = P(PLACE);
    s += FT(f1(hm[0] + 25), f1(hm[1] - 3), "Home", BOLD + HALO, "start") + FT(4, f1(a[1] - 33), "Pick Approach", BOLD + HALO, "start") + FT(336, f1(b[1] - 12), "Place Approach", BOLD + HALO, "end") + FT(f1(pk[0]), f1(pk[1] + 46), "Pick", BOLD + HALO) + FT(f1(pl[0]), f1(pl[1] + 46), "Place", BOLD + HALO);
    s += FL("10,336 34,336", JC, 3) + FT(40, 340, "csuklómozgás", fc(JC), "start") + FL("170,336 194,336", LC, 3.5, "stroke-dasharray:6 4;") + FT(200, 340, "lineáris mozgás", fc(LC), "start");
    return fig(344, "Robotkar szemből: a Home alaphelyzet, a Pick Approach és a Place Approach megközelítési pont a két asztal fölött, alattuk a Pick felvételi és a Place lerakási pont", s, cap);
  }
  var FIG_POINTS = pointsFig("A kar szemből, kicsit felülről nézve. Pick: felvételi pont, Place: lerakási pont, fölöttük a két megközelítési pont. Az 1–7 a haladás sorrendje. A kart egyszerűsítve rajzoltuk.");
  var FIG_POINTS2 = pointsFig("Ezt rajzold le! Elég a két asztal, az öt pont és a nyilak. A le és fel vezető szakasz lineáris, a többi csuklómozgás. Az 1–7 a haladás sorrendje.");

  // Tool data: distances from the flange, mm
  var FIG_TOOL = fig(262, "Két megfogó oldalnézetben a végperemtől mért távolságokkal: üresen a súlypont 50 mm-re, tárggyal 100 mm-re van, a TCP mindkettőnél 100 mm-re", (function () {
    var s = "", y0 = 44, S = 1.15;
    function Y(d) { return f1(y0 + d * S); }
    function one(cx, full) {
      var hf = full ? 25 : 34, o = FT(cx, 18, full ? "tárggyal: 1,5 kg" : "üresen: 0,5 kg", BOLD);
      if (full) o += FR(cx - 25, Y(95), 50, 60 * S, TX, "var(--warn)", 1);
      o += FL((cx - 34) + "," + y0 + " " + (cx + 34) + "," + y0, TX, 6) + FL(cx + "," + (y0 + 3) + " " + cx + "," + Y(36), GC, 8) + FL((cx - 42) + "," + Y(38) + " " + (cx + 42) + "," + Y(38), GC, 9);
      [-1, 1].forEach(function (k) { o += FL((cx + k * (hf + 5)) + "," + Y(38) + " " + (cx + k * (hf + 5)) + "," + Y(115), GC, 9); });
      return o;
    }
    function cog(x, y) { return FC(x, y, 7, TX, "var(--surface)") + '<path d="M' + x + " " + y + " v-7 a7 7 0 0 1 7 7 z M" + x + " " + y + " v7 a7 7 0 0 1 -7 -7 z\" style=\"fill:var(--text)\"/>"; }
    s += one(92, false) + one(248, true);
    [0, 50, 100].forEach(function (d) { s += FL("34," + Y(d) + " 306," + Y(d), BR, 1, "stroke-dasharray:3 4;") + FT(28, y0 + d * S + 4.5, String(d), "", "end"); });
    s += cog(92, Y(50)) + TCPM([92, y0 + 100 * S]) + cog(248, Y(100)) + FT(336, y0 + 4.5, "mm", "", "end") + FT(170, y0 - 8, "végperem", "");
    s += cog(16, 250) + FT(28, 254.5, "súlypont", "", "start") + TCPM([112, 250]) + FT(123, 254.5, "TCP (jobbra egybeesik vele)", "", "start");
    return s;
  })(), "Balra az üres megfogó, jobbra a tárggyal. A tömeg és a súlypont változik, a TCP helye nem.");

  // Rotation vector: half turn round X
  var FIG_ROT = fig(178, "Balra a bázis keretének tengelyei: a Z felfelé mutat. Jobbra a szerszámé az X tengely körüli fél fordulat után: a Z lefelé mutat, az Y iránya is megfordul", (function () {
    var s = FT(78, 18, "Base keret", fc(C2)) + FT(262, 18, "szerszámkeret", fc(C4));
    function tri(x, y, d, c) { return FL(x + "," + y + " " + (x + d * 52) + "," + y, c, 3) + FA(x, y, x + d * 52, y, c) + FL(x + "," + y + " " + x + "," + (y - d * 52), c, 3) + FA(x, y, x, y - d * 52, c) + DOT(x, y, c); }
    s += tri(60, 102, 1, C2) + FT(122, 107, "Y", fc(C2)) + FT(60, 40, "Z", fc(C2)) + FT(44, 107, "X", fc(C2));
    s += tri(280, 84, -1, C4) + FT(218, 89, "Y", fc(C4)) + FT(280, 152, "Z", fc(C4)) + FT(296, 89, "X", fc(C4));
    s += '<path d="M146 76 Q170 46 194 76" style="fill:none;stroke:var(--text);stroke-width:2.5"/>' + FA(186, 66, 195, 77, TX) + FT(170, 98, "180°", BOLD) + FT(170, 114, "az X", "") + FT(170, 130, "körül", "");
    return s + FT(170, 172, "pontozott kör: az X tengely feléd mutat", MUT);
  })(), "A [3,142; 0; 0] irány képe: fél fordulat az X tengely körül. A szerszám Z tengelye ettől lefelé néz.");

  // Blend at the approach point, exact stop at the pick point
  var FIG_BLEND = fig(186, "A megfogó pályája a felvételnél: a megközelítési pontnál lekerekített sarok 10 mm sugarú körrel, a felvételi pontnál pontos megállás", (function () {
    var x = 80, y = 62, s = FL("20,176 320,176", BR, 3) + '<rect x="58" y="132" width="44" height="42" style="fill:var(--warn);stroke:var(--text);stroke-width:1.5"/>';
    s += '<circle cx="' + x + '" cy="' + y + '" r="32" style="fill:var(--soft);stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 3"/>' + FL("300,34 " + x + "," + y + " " + x + ",150", BR, 1.5, "stroke-dasharray:3 4;");
    s += '<path d="M300 34 L111.7 58 Q80 62 80 94" style="fill:none;stroke:' + JC + ';stroke-width:3.5"/>' + FL("80,94 80,150", LC, 3.5) + FA(210, 45.5, 194, 47.5, JC) + FA(80, 106, 80, 122, LC);
    s += dotP([x, y], TX, 4) + dotP([x, 150], BA, 6);
    s += FT(122, 84, "Approach: átsimítás, r = 10 mm,", BOLD, "start") + FT(122, 101, "a robot nem áll meg", "", "start") + FT(118, 155, "Pick: pontos megállás", fc(BA), "start");
    return s;
  })(), "A szaggatott kör a 10 mm-es környezet (nagyítva). Ezen belül a robot levágja a sarkot, magát a pontot nem érinti.");

  // Exercise 3: only the base joint turns
  var FIG_ARC = fig(300, "Felülnézet: a kar függőleges forgástengelye a középpont, a HomePose és a Pick Approach ugyanazon a 447 mm sugarú íven van, köztük a bázis csukló kb. 84 fokot fordul", (function () {
    var S = 0.46, ox = 138, oy = 40, s = ""; function P(x, y) { return [ox + x * S, oy - y * S]; }
    function pol(a, r) { return P(r * cs(a), r * sn(a)); }
    var A = P(-200, -400), B = P(375, -243), O = P(0, 0), pts = [], in1 = [], i, h1 = pol(-37, 447), h2 = pol(-34, 447), m = pol(-74, 205);
    for (i = 0; i <= 30; i++) { pts.push(xy(pol(-116.57 + 83.63 * i / 30, 447))); in1.push(xy(pol(-116.57 + 83.63 * i / 30, 130))); }
    s += FL(xy(O) + " " + xy(A), TX, 9, "stroke-linecap:round;opacity:.25;") + FL(xy(O) + " " + xy(B), TX, 9, "stroke-linecap:round;");
    s += FL(pts.join(" "), JC, 3.5) + FA(+f1(h1[0]), +f1(h1[1]), +f1(h2[0]), +f1(h2[1]), JC) + FL(in1.join(" "), BR, 1.8);
    s += FC(O[0], O[1], 14, TX, "var(--soft)") + dotP(O, TX, 3) + dotP(A, TX, 6) + dotP(B, TX, 6);
    s += FT(O[0] - 20, O[1] - 6, "bázis csukló", BOLD, "end") + FT(f1(m[0]), f1(m[1] + 12), "kb. 84°", BOLD) + FT(6, f1(A[1] + 22), "HomePose", BOLD, "start") + FT(6, f1(A[1] + 38), "(−200; −400)", "", "start") + FT(336, f1(B[1] - 62), "Pick Approach", BOLD, "end") + FT(336, f1(B[1] - 78), "(375; −243)", "", "end");
    s += FT(170, 272, "sugár: kb. 447 mm", fc(JC), "start");
    s += FA(270, 36, 304, 36, C2) + FA(270, 36, 270, 6, C2) + FT(310, 41, "X", fc(C2), "start") + FT(280, 14, "Y", fc(C2), "start");
    return s;
  })(), "Felülnézet. Mindkét pont 400 mm magasan van. A kar nem nyúlik és nem hajlik, csak a bázis csukló fordul.");

  var FIG_GRIPS = fig(268, "Négy megfogótípus: kétpofás mechanikus, vákuumos tapadókorong lapon, mágnes acéllemezen, lágy ujjak gyümölcs körül", (function () {
    function cell(i, a, b, inner) { var x = 2 + (i % 2) * 170, y = 2 + Math.floor(i / 2) * 134; return FR(x, y, 166, 128, "var(--border)", "var(--surface)", 6) + FT(x + 83, y + 104, a, BOLD) + FT(x + 83, y + 120, b, "") + '<g transform="translate(' + (x + 83) + " " + y + ')">' + inner + "</g>"; }
    return cell(0, "mechanikus", "két vagy három pofa", FL("0,6 0,26", GC, 6) + FL("-30,28 30,28", GC, 7) + FL("-22,28 -22,78", GC, 6) + FL("22,28 22,78", GC, 6) + FR(-19, 44, 38, 40, TX, "var(--warn)", 1)) +
      cell(1, "vákuumos", "sima, zárt felület", FL("0,6 0,46", GC, 6) + '<path d="M-7 44 h14 l13 22 h-40 z" style="fill:' + GC + '"/>' + FR(-56, 67, 112, 10, TX, "var(--soft)", 1) + FA(8, 28, 34, 28, C1) + FT(39, 32, "elszív", fc(C1), "start")) +
      cell(2, "mágneses", "ferromágneses tárgy", FL("0,6 0,34", GC, 6) + FR(-26, 34, 52, 26, GC, "var(--soft)", 3) + FT(0, 52, "É   D", BOLD) + FR(-56, 62, 112, 12, TX, "var(--muted)", 1)) +
      cell(3, "lágy", "kényes tárgy", FL("0,6 0,20", GC, 6) + FL("-24,22 24,22", GC, 7) + '<path d="M-22 22 Q-44 52 -20 78 M22 22 Q44 52 20 78" style="fill:none;stroke:' + GC + ';stroke-width:7;stroke-linecap:round"/>' + FC(0, 56, 26, TX, "var(--warn)"));
  })(), "A tárgy anyaga, felülete és érzékenysége dönt a típusról.");

  var FIG_FLOW = fig(448, "Hibakezelés folyamatábrája: négy ellenőrzés igen és nem ággal; a várakozás és az újrapróbálás ága visszatér az első ellenőrzéshez, a megállás külön végállapot", (function () {
    var s = "";
    function box(x, y, w, hh, lines, col, fill, rx, st) {
      s += FR(x, y, w, hh, col, fill, rx);
      lines.forEach(function (t, j) { s += FT(x + w / 2, y + hh / 2 + 4.5 + (j - (lines.length - 1) / 2) * 17, t, st); });
    }
    function stop(y, hh, lines) { box(204, y, 118, hh, lines, BA, "var(--soft)", 4, BOLD); }
    [ // y of the check, question, step after "yes", end of the "yes" arrow, retry branch
      [26, ["Van tárgy? Szabad", "a lerakóhely?"], ["igen: fölé, le,", "a megfogó zár"], 136, ["vár, figyel", "(időkorlát)"], "lejárt"],
      [136, ["Időkorláton belül", "megjött a tárgyjel?"], ["igen: fel, átvisz"], 246, ["1. hiba: nyit,", "felmegy, újra"], "2. hiba"],
      [246, ["Útközben végig", "megvan a tárgyjel?"], ["igen: le, a megfogó nyit"], 330, null, ["megáll, jelez:", "elejtett tárgy"]],
      [330, ["Megszűnt a jel, és", "nyitva a megfogó?"], ["igen"], 412, null, ["megáll, jelez:", "beragadt tárgy"]]
    ].forEach(function (r) {
      var y = r[0];
      box(4, y, 162, 50, r[1], "var(--warn)", "var(--surface)", 16, BOLD);
      s += FA(166, y + 25, 204, y + 25, BA) + FT(184, y + 18, "nem", fc(BA)) + FA(24, y + 50, 24, r[3], GO);
      r[2].forEach(function (t, j) { s += FT(33, y + 67 + j * 16, t, fc(GO), "start"); });
      if (r[4]) { // retry: back to the first check, or stop
        box(204, y + 2, 118, 46, r[4], BA, "var(--surface)", 4, "");
        s += FL("322," + (y + 25) + " 332," + (y + 25) + " 332,8", TX) + FA(262, y + 48, 262, y + 68, BA) + FT(270, y + 62, r[5], "", "start");
        stop(y + 68, 26, ["megáll, jelez"]);
      } else stop(y, 50, r[5]);
    });
    box(4, 412, 162, 30, ["jöhet a következő"], BR, "var(--soft)", 4, "");
    return s + FL("332,8 85,8", TX) + FA(85, 8, 85, 26, TX);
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

  // ---------------------------------------------------------------- 3D figures (assets/solid.js, assets/solid-kit.js)
  var K = window.Solid && Solid.kit, AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1], DN = [0, 0, -1];
  function fig3(name, html) { return html.replace('<div style="margin:14px 0">', '<div class="solid-fig" data-solid="' + name + '">').replace("<p style", "<p data-cap style"); }
  function three(box, sk, spec, ctx) { if (!K) { box.appendChild(sk); return null; } return K.into(box, sk, spec, function () { touch(ctx); }); }
  function on(b, fn) { b.over = true; fn(); b.over = false; } // seen through the bodies
  function up(p, z) { return [p[0], p[1], p[2] + z]; }
  function run3(M, a, z) { var o = [], i; for (i = 0; i <= 30; i++) o.push(M.at((a === undefined ? 1 : a) * i / 30)); return o; }
  // The arm of the exercise with its gripper; the jaws open along Y
  function pick3(b, t, half, o) { o = o || {}; var J = K.down(t); K.arm(b, J, { k: 0.85, a: o.a, names: o.names }); K.grip(b, [t[0], t[1], J.f[1]], t, AY, half, { palm: GY, tcp: false, a: o.a, over: 15 }); if (!o.a) on(b, function () { b.ball(t, 8, b.c.tcp); }); }
  function item3(b, p, x) { b.block(p, x || AX, AZ, [OW, OW, OH], b.c.warn, 1, 3); }
  function plates3(b) { [-400, 200].forEach(function (y) { K.table(b, { o: [315, y - 105], a: 0 }, 215, 0, 210, TB, { t: 12 }); }); }
  function tool3(b, t, half, z, o) { var f = up(t, z); K.grip(b, f, t, AY, half, Object.assign({ palm: GY, tcp: false, over: 15 }, o)); K.wrist(b, f, DN, { l: 62 }); on(b, function () { b.ball(t, 7, b.c.tcp); }); }
  var FRONT = { yaw: -14, pitch: 20 };

  // The eight pictures of one transfer: height above the place, side (0 pick, 1 place), jaws, where the object is
  var EIGHT = [["1. fölé", 1, 0, 40, 0], ["2. le", 0, 0, 40, 0], ["3. megfog", 0, 0, 30, 1], ["4. fel", 1, 0, 30, 1], ["5. át", 1, 1, 30, 1], ["6. le", 0, 1, 30, 1], ["7. elenged", 0, 1, 40, 2], ["8. fel", 1, 1, 40, 2]];
  function eight3(b, s) {
    var c = b.c, P = function (y, z) { return [0, y, z]; }, L = 130, i = clip(Math.floor(s.u), 0, 7), f = clip((s.u - i) * 1.6, 0, 1), a = EIGHT[Math.max(0, i - 1)], e = EIGHT[i], mix = function (k) { return a[k] + (e[k] - a[k]) * f; }, t = P(-L + 2 * L * mix(2), OH / 2 + 130 * mix(1));
    [-L, L].forEach(function (y) { b.block([0, y, -6], AX, AZ, [170, 190, 12], c.body, 1, 3); });
    item3(b, e[4] === 1 && (i > 2 || f > 0.9) ? t : e[4] < 2 ? P(-L, OH / 2) : P(L, OH / 2)); tool3(b, t, mix(3), 125);
    [[P(-L - 82, 175), P(-L - 82, 55), "2. le", 1], [P(-L - 112, 55), P(-L - 112, 175), "4. fel", 3], [P(L + 82, 175), P(L + 82, 55), "6. le", 5], [P(L + 112, 55), P(L + 112, 175), "8. fel", 7]].forEach(function (k, j) { b.air = true; b.arrow(k[0], k[1], i === k[3] ? 5 : 3, c.T); b.air = false; b.label(k[1], k[2], "orange", (j < 2 ? -1 : 1) * (j % 2 ? 26 : -26), j % 2 ? -12 : 12); });
    b.air = true; b.arrow(P(-62, 40), P(62, 40), i === 4 ? 5 : 3, c.R); b.air = false; b.label(P(0, 40), "5. át", "blue", 0, -14); b.label([86, -L, 0], "3. megfog", "purple", 0, 16); b.label([86, L, 0], "7. elenged", "purple", 0, 16);
  }
  var NAMED = [[HOME, "Home", 0, -14, 0], [PAP, "Pick Approach", -66, 0, 0], [PICK, "Pick", -34, 0, 0], [LAP, "Place Approach", 66, 0, 0], [PLACE, "Place", 36, 0, 0]];
  function five3(b, s) {
    var c = b.c, ts = s.t || HOME; plates3(b); item3(b, s.held ? ts : s.put ? PLACE : PICK); pick3(b, ts, s.held ? GRIP : NEUT, { a: s.t ? undefined : 0.38 });
    on(b, function () {
      [[HOME, PAP], [PAP, LAP], [LAP, HOME]].forEach(function (k) { b.tube(run3(moveJ(k[0], k[1])), 4, c.R); }); [[PAP, PICK], [LAP, PLACE]].forEach(function (k) { b.tube(k, 4.5, c.T); });
      NAMED.forEach(function (k) { b.ball(k[0], 11, c.text); });
    });
    NAMED.forEach(function (k) { b.label(k[0], k[1], "", k[2], k[3]); });
  }
  var ROUND = [[HOME, PAP, "j"], [PAP, PICK, "l"], [PICK, PAP, "l"], [PAP, LAP, "j"], [LAP, PLACE, "l"], [PLACE, LAP, "l"], [LAP, HOME, "j"]];
  function round(u) { var x = u * 7, i = Math.min(6, Math.floor(x)), g = ROUND[i], f = clip((x - i) * 1.15, 0, 1), m = (g[2] === "j" ? moveJ : moveL)(g[0], g[1]); return { t: m.at(f), held: i > 1 && i < 5, put: i > 4 }; }

  // Four kinds of grippers, each with its object; x: place in the row
  function grips3(b) {
    var c = b.c, Z = 92, q = function (x, z) { return [x, 0, z]; };
    [-195, -65, 65, 195].forEach(function (x) { b.block(q(x, -5), AX, AZ, [118, 110, 10], c.body, 1, 3); K.wrist(b, q(x, Z), DN, { l: 42, k: 0.72 }); });
    var x = -195; b.block(q(x, 24), AX, AZ, [34, 34, 48], c.warn); K.grip(b, q(x, Z), q(x, 26), AX, 17, { k: 0.62, palm: 62, over: 18, tcp: false, w: 120 });
    x = -65; b.block(q(x, 4), AX, AZ, [94, 74, 8], c.warn, 1, 1); b.rod(q(x, Z), q(x, 44), 7, c.G); b.block(q(x, 48), AX, AZ, [70, 16, 10], c.G); [-26, 26].forEach(function (d) { b.rod(q(x + d, 44), q(x + d, 30), 5, c.G); b.cone(q(x + d, 30), q(x + d, 8), 6, 17, c.dark); });
    x = 65; b.block(q(x, 5), AX, AZ, [94, 74, 10], c.steel, 1, 1); b.rod(q(x, Z), q(x, 40), 8, c.G); b.block(q(x, 28), AX, AZ, [60, 40, 34], c.bad); b.block(q(x, 43), AX, AZ, [64, 44, 8], c.G);
    x = 195; b.ball(q(x, 28), 28, c.warn); b.drum(q(x, 80), AZ, 26, 18, c.G); [0, 120, 240].forEach(function (g) { var L = [], i; for (i = 0; i <= 8; i++) { var r = 22 + 14 * Math.sin(i / 8 * Math.PI * 0.8); L.push([x + r * cs(g + 30), r * sn(g + 30), 76 - i * 7.4]); } b.tube(L, 6, c.G); });
    [["mechanikus", -195], ["vákuumos", -65], ["mágneses", 65], ["lágy", 195]].forEach(function (k) { b.label([k[1], -55, 0], k[0], "purple", 0, 16); });
  }
  // Arm of the base-joint exercise: only the yaw changes
  var AB = [-200, -400, 400], AE = [375, -243, 400];
  function base3(b, s) {
    var c = b.c, a0 = Math.atan2(-400, -200) / D2R, a1 = Math.atan2(-243, 375) / D2R, a = a0 + (a1 - a0) * s.f, R = 447.2, L = [], S = [], i, P = function (g, r, z) { return [r * cs(g), r * sn(g), z]; };
    for (i = 0; i <= 40; i++) { L.push(P(a0 + (a1 - a0) * i / 40, R, 400)); S.push(P(a0 + (a1 - a0) * i / 40, 210, 2)); }
    function one(g, o) { var t = P(g, R, 400), J = K.down(t); K.arm(b, J, Object.assign({ k: 0.85 }, o)); K.grip(b, [t[0], t[1], J.f[1]], t, [-sn(g), cs(g), 0], NEUT, { palm: GY, tcp: false, a: o && o.a }); }
    if (s.f > 0.12) one(a0, { a: 0.25, base: false }); one(a, { joint: c.steel });
    on(b, function () { b.tube(L, 5, c.R); b.ball(AB, 11, c.text); b.ball(AE, 11, c.text); b.tube([[0, 0, 0], [0, 0, 480]], 3, c.R, 18); });
    b.tube(S, 3, c.line); [a0, a1].forEach(function (g) { b.tube([[0, 0, 2], P(g, R + 30, 2)], 2, c.line, 14); }); b.turn([0, 0, 92], AZ, 118, 7, a - 60, a, c.R, AX);
    b.label(AB, "HomePose", "", -22, 18); b.label(AE, "Pick Approach", "", 20, 20); b.label(P((a0 + a1) / 2, 210, 2), "kb. 84°", "", 0, 14); b.label([0, 0, 480], "bázis csukló", "blue", 0, -10); b.label(P(a0 + 40, R, 400), "sugár: kb. 447 mm", "blue", 0, -14);
  }
  var ZR = 34; // radius of the enlarged zone
  function blend3(b, s) {
    var c = b.c, A = [0, 0, 150], T = [0, 0, 40], S = [0, 210, 185], v = Solid.unit(K.sub(S, A)), i, L = [S], p1 = Solid.add(A, v, ZR), p2 = [0, 0, 150 - ZR];
    for (i = 0; i <= 14; i++) { var t = i / 14, u = 1 - t; L.push([0, u * u * p1[1] + 2 * u * t * A[1] + t * t * p2[1], u * u * p1[2] + 2 * u * t * A[2] + t * t * p2[2]]); }
    b.block([0, 60, -5], AX, AZ, [170, 330, 10], c.body, 1, 3); item3(b, [0, 0, 35]);
    b.ball(A, ZR, c.steel, 0.3); on(b, function () { b.tube([S, A, T], 1.3, c.line, 7); b.tube(L, 3.6, c.R); b.tube([p2, T], 3.8, c.T); b.ball(A, 5, c.text); b.ball(T, 7, c.bad); });
    b.label(A, "Approach: r = 10 mm, nem áll meg", "", -100, -34); b.label(T, "Pick: pontos megállás", "bad", 92, 22);
    if (s.t !== undefined) { var W = L.concat([T]), d = [], n = 0, k; for (k = 1; k < W.length; k++) { d.push(K.len(K.sub(W[k], W[k - 1]))); n += d[k - 1]; } n *= s.t; k = 0; while (k < d.length - 1 && n > d[k]) n -= d[k++]; tool3(b, Solid.add(W[k], K.sub(W[k + 1], W[k]), clip(n / d[k], 0, 1)), 40, 120); }
  }

  var SOLIDS = {
    eight: { label: "Egy tárgy átrakása nyolc lépésben: fölé, le, megfog, fel, át, le, elenged, fel.", ratio: 1.4, sideYaw: 0, cam: Object.assign({ at: [0, 0, 138], r: 240 }, FRONT, { pitch: 14 }), floor: { z: -12 }, state: { u: 0.99 },
      cap: "Egy tárgy átrakása nyolc lépésben. Bal oldalon a felvétel, jobb oldalon a lerakás helye. Indítsd el a mozgást!", build: eight3,
      play: { secs: 12, steps: 8, at: function (u) { return { u: u * 8 }; }, text: function (u) { return EIGHT[Math.min(7, Math.floor(u * 8))][0]; } } },
    points: { label: "Robotkar két asztallal és az öt ponttal: Home, Pick Approach, Pick, Place Approach, Place.", ratio: 1.35, sideYaw: 0, cam: Object.assign({ at: [260, -90, 240], r: 460 }, FRONT, { pitch: 24 }), state: {},
      cap: "Pick: felvételi pont, Place: lerakási pont, fölöttük a megközelítési pontok (Approach). Kék: csuklómozgás, narancs: lineáris mozgás.", build: five3,
      play: { secs: 11, steps: 7, at: round, text: function (u) { return ["a felvétel fölé (csuklómozgás)", "le a tárgyhoz (lineáris)", "fel a tárggyal (lineáris)", "a lerakás fölé (csuklómozgás)", "le a lerakóhelyre (lineáris)", "fel üresen (lineáris)", "vissza a Home pontba (csuklómozgás)"][Math.min(6, Math.floor(u * 7))]; } } },
    tool: { label: "Két megfogó a végperemtől mért távolságokkal: üresen a súlypont 50 mm-re, tárggyal 100 mm-re van, a TCP mindkettőnél 100 mm-re.", ratio: 1.4, floor: false, cam: { yaw: -80, pitch: 8, at: [0, 0, -46], r: 142 },
      cap: "Balra az üres megfogó, jobbra a tárggyal. A tömeg és a súlypont (narancs) változik, a TCP helye (zöld, 100 mm) nem.", build: function (b) { K.cogPair(b, true); } },
    rot: { label: "A bázis kerete, mellette a szerszámé az X tengely körüli fél fordulat után: a Z lefelé mutat, az Y iránya is megfordul.", ratio: 1.6, floor: false, sideYaw: 0, cam: { yaw: 28, pitch: 16, at: [0, 0, 0], r: 128 }, state: { a: 180 },
      cap: "A [3,142; 0; 0] irány képe: fél fordulat az X tengely körül. A szerszám Z tengelye ettől lefelé néz.",
      build: function (b, s) { var c = b.c, y = [0, cs(s.a), sn(s.a)], z = [0, -sn(s.a), cs(s.a)], A = [0, -95, 0], B = [0, 95, 0]; K.frame(b, A, AX, AY, AZ, 66, c.T, "orange"); K.frame(b, B, AX, y, z, 66, c.tcp, "tcp"); b.label(A, "Base keret", "orange", -58, 22); b.label(B, "szerszámkeret", "tcp", 72, 30); b.turn([40, 95, 0], AX, 34, 3, 0, 180, c.dark, AY); b.label([40, 95, 34], num(s.a, 0) + "°", "", 0, -14); },
      play: { secs: 4, steps: 4, at: function (u) { return { a: Math.min(180, u * 220) }; }, text: function () { return "Fordulat az X tengely körül: az X iránya marad."; } } },
    blend: { label: "A megfogó pályája a felvételnél: a megközelítési pontnál lekerekített sarok, a felvételi pontnál pontos megállás.", ratio: 1.4, sideYaw: 0, cam: { yaw: -16, pitch: 12, at: [0, 60, 104], r: 168 }, floor: { z: -10 }, state: {}, build: blend3,
      cap: "A halvány gömb a 10 mm-es környezet (nagyítva). Ezen belül a robot levágja a sarkot, magát a pontot nem érinti.", play: { secs: 4, steps: 4, at: function (u) { return { t: Math.min(1, u * 1.15) }; }, text: function (u) { return u > 0.87 ? "A Pick pontban pontosan megáll." : "Az Approach pontnál nem áll meg."; } } },
    base: { label: "A kar függőleges forgástengelye körül kb. 84 fokot fordul, a HomePose és a Pick Approach ugyanazon a 447 mm sugarú íven van.", ratio: 1.25, cam: { yaw: -100, pitch: 34, at: [60, -170, 275], r: 480 }, state: { f: 1 }, build: base3,
      cap: "HomePose: (−200; −400), Pick Approach: (375; −243), mindkettő 400 mm magasan. A kar nem nyúlik és nem hajlik, csak a bázis csukló fordul.", play: { secs: 5, steps: 4, at: function (u) { return { f: Math.min(1, u * 1.2) }; }, text: function () { return "Csak a bázis csukló fordul."; } } },
    grips: { label: "Négy megfogótípus: kétpofás mechanikus, vákuumos tapadókorong lapon, mágnes acéllemezen, lágy ujjak kerek tárgyon.", ratio: 1.9, floor: { z: -10 }, cam: { yaw: -84, pitch: 14, at: [0, 0, 52], r: 146 }, build: grips3, cap: "Mechanikus: két vagy három pofa. Vákuumos: sima, zárt felülethez. Mágneses: ferromágneses tárgyhoz. Lágy: kényes tárgyhoz. A tárgy anyaga, felülete és érzékenysége dönt a típusról." }
  };

  // ---------- parts of the interactive figures ----------
  function cyc3(b, s) { // s: {C, c, f, t, half, obj, full}
    var c = b.c, g = s.c; plates3(b); item3(b, s.obj); pick3(b, s.t, s.half);
    on(b, function () { s.C.forEach(function (d) { if (d.a) b.tube(run3(d.m), 2, d.k === "j" ? c.R : c.T, 14); }); if (g.a && s.f > 0) b.tube(run3(g.m, s.f), 5, g.k === "j" ? c.R : c.T); });
    b.label([530, -400, 0], s.full ? "Pick" : "felvétel", "", 0, 14); b.label([530, 200, 0], s.full ? "Place" : "lerakás", "", 0, 14);
  }
  function off3(b, s) { // front plane of the pick point; s: {t, aim, fr, d, good}; [y, z]
    var c = b.c, P = function (q) { return [0, q[0] - PF[0], q[1] - TB]; }, a = P(PF), q = P(s.aim), t = P(s.t), col = s.good ? c.good : c.bad;
    b.block([0, 0, -9], AX, AZ, [220, 330, 18], c.body, 1, 3); item3(b, a); tool3(b, t, 40, 118);
    on(b, function () { if (s.d) b.arrow(a, q, 4, col); b.ball(a, 7, c.text); if (s.d) b.ball(q, 7, col); }); b.label(a, "felvételi pont", "", 74, 6); if (s.d) b.label(q, (s.d > 0 ? "+" : "") + num(s.d, 0) + " mm", s.good ? "good" : "bad", 64, 0);
    var B = [90, -150, 0], tf = s.fr === "t"; K.frame(b, B, AX, AY, AZ, tf ? 46 : 70, tf ? c.steel : c.T, tf ? "dim" : "orange"); b.label(B, "Base", tf ? "dim" : "orange", 0, 16);
    K.frame(b, t, AX, [0, -1, 0], DN, tf ? 78 : 50, tf ? c.tcp : c.steel, tf ? "tcp" : "dim");
  }
  function near3(b, s) { // three objects in the front plane; s: {M, z, nh, over, tilt, grown, way, ht}
    var c = b.c, P = function (q) { return [0, q[0] - PF[0], q[1] - TB]; }, H = s.M.hit;
    b.block([0, 60, -9], AX, AZ, [170, 420, 18], c.body, 1, 3);
    function fallen(y, w, hh, g, col) { // block standing at y, turned clockwise by g about its lower edge
      var d = g > 0 ? -1 : 1; b.block(g ? [0, y - d * w / 2 + d * w / 2 * cs(g) + hh / 2 * sn(g), -d * w / 2 * sn(g) + hh / 2 * cs(g)] : [0, y, hh / 2], AX, [0, sn(g), cs(g)], [OW, w, hh], col, 1, 3);
    }
    [["bal", -NBX], ["jobb", NBX]].forEach(function (n) { var g = s.tilt[n[0]] || 0; fallen(n[1], OW, s.nh, g, g ? c.bad : c.steel); b.label([0, n[1], s.nh], "szomszéd", "dim", 0, g ? -26 : -12); });
    var t = P(s.z.t), o = s.z.held ? t : P(PF); if (s.tilt.cel) fallen(0, OW, OH, s.tilt.cel, c.warn); else item3(b, o); b.label([OW / 2, 0, 0], "tárgy", "", 0, 18); tool3(b, t, s.z.half, 118);
    on(b, function () {
      s.M.segs.forEach(function (g) { if (g.k === "g") return; var f = clip((s.grown - g.t0) / g.m.T, 0, 1), i, L = [], D = []; for (i = 0; i <= 24; i++) { L.push(P(g.m.at(i / 24))); D.push(P(g.m.at(f * i / 24))); } b.tube(L, 1.8, g.k === "j" ? c.R : c.T, 8); if (f > 0) b.tube(D, 4, g.k === "j" ? c.R : c.T); });
      b.ball(P(A0), 6, c.text); if (s.way === "v" && s.ht > 0) b.ball(P(s.M.M), 6, c.text);
    });
    b.label(P(A0), "Home", "", 26, 6); if (s.way === "v" && s.ht > 0) { K.dim(b, [0, -200, OH / 2], [0, -200, OH / 2 + s.ht], num(s.ht, 0) + " mm", "orange", 2, 0, 0); }
  }
  function touch3(b, s) { // s: {H, n: [left on the pick stack, on the place stack], x, z, g, held, hit, mv, title}
    var c = b.c, i; function bl(x, z) { b.block([x, 0, z + s.H / 2], AX, AZ, [36, 36, s.H], c.warn, 1, 2); }
    b.block([-100, 0, -5], AX, AZ, [330, 130, 10], c.body, 1, 3); for (i = 0; i < s.n[0]; i++) bl(0, i * s.H); for (i = 0; i < s.n[1]; i++) bl(-200, i * s.H); if (s.held) bl(s.x, s.z + 10 - s.H);
    var t = [s.x, 0, s.z]; K.grip(b, up(t, 68), t, AX, s.g, { k: 0.8, palm: 52, w: 100, over: 0, tcp: false }); K.wrist(b, up(t, 68), DN, { l: 34, k: 0.72 }); on(b, function () { b.ball(t, 3.5, c.tcp); });
    b.tube([[-160, 0, HZ], [-40, 0, HZ]], 1.4, c.text, 7); b.label([-100, 0, HZ], "HomePose", "", 0, -12); b.air = true; b.arrow([-100, 0, HZ], [-100, 0, 1], 1.8, c.bad); b.air = false; b.label([-100, 0, 45], "95 mm", "bad", s.x > -100 ? -30 : 30, 0);
    if (s.mv) b.label([s.x, 0, s.z], s.mv, "tcp", s.x > -100 ? -56 : 60, -26); if (s.hit) { var z = s.held ? s.z + 10 - s.H : s.z; on(b, function () { b.tube([[s.x - 24, -20, z], [s.x + 24, -20, z]], 2.4, c.bad); }); b.label([s.x + 24, -20, z], "érintés", "bad", 30, 6); }
    b.label([0, -65, 0], "felvétel", "", 0, 14); b.label([-200, -65, 0], "lerakás", "", 0, 14); b.label([-100, 0, 172], s.title, "", 0, 0);
  }
  var LONG = { h: 200, a: 540, b: 500, t: 200, f: 88 }; // longer arm: the far corner of the pallet is 1000 mm away
  function pal3(b, s) { // s: {n, nx, dx, i, z, at, done(k), now}
    var c = b.c, k, p, w = Math.min(72, s.dx - 14), corner; b.block([-50, -600, -8], AX, AZ, [430, 540, 16], c.steel, 1, 4);
    for (k = 0; k < s.n; k++) {
      p = s.at(k); corner = (k % s.nx === 0 || k % s.nx === s.nx - 1) && (k < s.nx || k >= s.n - s.nx);
      if (s.done(k)) b.block([p[0], p[1], 50], AX, AZ, [Math.round(w), 72, 100], c.warn, 1, 3); else b.block([p[0], p[1], 2], AX, AZ, [Math.round(w), 72, 4], k === s.i && s.now ? c.tcp : corner ? c.dark : c.body, 1, 1);
      b.label([p[0], p[1], s.done(k) ? 100 : 4], String(k + 1), corner ? "" : "dim");
    }
    p = s.at(s.i); var t = [p[0], p[1], s.z], J = K.down(t, LONG); K.arm(b, J, { k: 0.95 }); K.grip(b, [t[0], t[1], J.f[1]], t, AX, s.carry ? w / 2 : w / 2 + 8, { palm: 60, tcp: false, w: w + 40, over: 10 }); if (s.carry) b.block([t[0], t[1], s.z - 50], AX, AZ, [Math.round(w), 72, 100], c.warn, 1, 3);
    on(b, function () { b.ball(t, 9, c.tcp); }); b.label(t, "z = " + num(s.z, 0) + " mm", "tcp", 58, -6); K.frame(b, [0, 0, 0], AX, AY, AZ, 230, c.R, "blue", ["X", "Y", ""]); b.label([-200, -870, 0], "(−200; −800)", "", -24, 8); b.label([100, -870, 0], "(100; −800)", "", 22, 28);
  }
  // ---------------------------------------------------------------- end of 3D figures
  // ---------------------------------------------------------------- interactive figures
  function cont(o) { return { end: o.end || function () { return 1; }, ms: o.ms, cont: true, draw: o.draw, next: function (x) { var g = o.grid || 10; return Math.floor(x * g + 1 + 1e-6) / g; }, prev: function (x) { var g = o.grid || 10; return Math.ceil(x * g - 1 - 1e-6) / g; } }; }
  function facts(rows) { // definition list with cells that change only when their text changes
    var c = {}, el = h("dl", {}, []);
    rows.forEach(function (r) { c[r[0]] = h("dd"); el.appendChild(h("dt", { text: r[1] })); el.appendChild(c[r[0]]); });
    return { el: el, set: function (k, t, cls) { t = nb(t); if (c[k].textContent !== t) c[k].textContent = t; c[k].className = cls || ""; } };
  }
  function sayOnce(box, lines) { var key = JSON.stringify(lines); if (box.dataset.k !== key) { box.dataset.k = key; say(box, lines); } }

  // --- 1. the whole cycle. full: the 16 steps with position, output and load as well
  function posText(t) { return "x " + num(t[0], 0) + ", y " + num(t[1], 0) + ", z " + num(t[2], 0); }
  function cycleWidget(full) {
    return function (el, ctx) {
      var C = full ? CYC16 : CYC12, N = C.length, r = root(el), svg = svgBox(330, "Robotkar szemből: felveszi a tárgyat a bal oldali asztalról, és leteszi a jobb oldalira"), box = live(), S = 0.4, P = view(S, 204, 246), SLOW = 1.4;
      var fx = facts(full ? [["p", "TCP helye (mm)"], ["m", "mozgás"], ["v", "sebesség, gyorsulás"], ["o", "kimenet (parancs)"], ["j", "pofák"], ["l", "beállított teher"], ["c", "a teher súlypontja"]] : [["m", "a kar"], ["j", "a megfogó"], ["g", "a tárgy"]]);
      var p = player(ctx, cont({ end: function () { return N; }, grid: 1, ms: function () { return C[clip(Math.floor(p.pos), 0, N - 1)].m.T * 1000 * SLOW; }, draw: function () { draw(); } }));
      var pic = h("div"), v3;
      [pic, p.el, box, fx.el].forEach(function (e) { r.appendChild(e); });
      r.appendChild(h("p", { class: "t20-note", text: full ? "A helyet a Base keretben írjuk ki. A lejátszás lassított, a pillanatszerű lépéseket (jelkiadás, terhelésváltás) is megállítjuk egy kicsit. Az ábrán a kar minden pontban megáll; a megközelítési pontoknál a valódi program átsimítással megy tovább. A kar és a tárgy mérete példa." : "A lejátszás lassított. A „Lépés” gomb mindig a következő lépés végére ugrik." }));
      v3 = three(pic, svg, { label: "Robotkar felveszi a tárgyat az egyik asztalról, és leteszi a másikra.", ratio: 1.3, sideYaw: 0, cam: Object.assign({ at: [250, -90, 215], r: 460 }, FRONT, { pitch: 22 }), build: cyc3 }, ctx);
      function draw() {
        var z = cycAt(C, p.pos), c = C[z.i], s = SCENE(P, S), tr = [], i;
        C.forEach(function (d) { if (d.a) s += '<g style="opacity:.45">' + FL(pathOf(P, d.m), d.k === "j" ? JC : LC, 1.8, "stroke-dasharray:3 4;") + "</g>"; });
        if (c.a) for (i = 0; i <= 20; i++) tr.push(xy(P(c.m.at(z.f * i / 20))));
        s += (c.h === 1 ? "" : BOX(P, z.obj)) + ARM(P, S, z.t, z.half) + (c.h === 1 ? BOX(P, z.obj) : "") + (c.a ? FL(tr.join(" "), c.k === "j" ? JC : LC, 3.5) : "") + TCPM(P(z.t));
        s += FT(f1(P(PICK)[0]), 324, full ? "Pick" : "felvétel", BOLD) + FT(f1(P(PLACE)[0]), 324, full ? "Place" : "lerakás", BOLD);
        svg.innerHTML = s; if (v3) v3.set({ C: C, c: c, f: z.f, t: z.t, half: z.half, obj: z.obj, full: full });
        sayOnce(box, [[z.i + 1 + ". lépés: " + c.n, "t20-lab"], [c.e]]);
        if (full) {
          fx.set("p", posText(z.t)); fx.set("m", { w: "áll", j: "MoveJ (csukló)", l: "MoveL (lineáris)" }[c.k]); fx.set("v", { w: "–", j: VJT, l: VLT }[c.k]);
          fx.set("o", c.out ? "zár" : "nyit"); fx.set("l", c.load ? "1,5 kg (megfogó + tárgy)" : z.i === 0 ? "az előző körből" : "0,5 kg (üres megfogó)"); fx.set("c", c.load ? "a végperemtől 100 mm" : z.i === 0 ? "az előző körből" : "a végperemtől 50 mm");
        } else { fx.set("m", { w: "nem mozog", j: "gyors átállás, íves úton", l: "egyenesen halad" }[c.k]); fx.set("g", c.h === 1 ? (c.k === "w" ? "a pofák között" : "a megfogóval együtt mozog") : c.h ? "a lerakóhelyen" : "a felvételi helyen"); }
        fx.set("j", c.g[0] !== c.g[1] && z.f < 0.66 ? (c.g[0] > c.g[1] ? "éppen zár" : "éppen nyílik") : z.half < NEUT ? "zárva, a tárgyon" : "nyitva");
        p.ui();
      }
      draw();
      return function () { p.stop(); if (v3) v3.stop(); };
    };
  }

  // --- 2. offset of the approach point in two frames
  function offsetWidget(el, ctx) {
    var r = root(el), pic = h("div"), v3, fr = "b", d = 100, S = 0.6, P = function (q) { return [q[0] * S + 410, 206 - (q[1] - TB) * S]; }, svg = svgBox(292, "Megfogó oldalnézetben a felvételi pont fölött, a Base és a szerszámkeret Z tengelyével és az eltolással"), box = live();
    var pk = picker(ctx, "Melyik keretben adjuk meg az eltolást?", [["b", "Base keret"], ["t", "Szerszám\u00adkeret"]], "t20-four2", function (k) { fr = k; draw(); });
    var sl = slider(ctx, "eltolás a keret Z tengelye mentén", -150, 150, 10, d, function (v) { return (v > 0 ? "+" : "") + mm(v); }, function (v) { d = v; draw(); });
    r.appendChild(h("p", { class: "t20-lab", text: "Melyik keretben adjuk meg az eltolást?" })); r.appendChild(pk.el); r.appendChild(sl.el);
    r.appendChild(h("div", { class: "t20-three" }, [-100, 0, 100].map(function (v) { return btn((v > 0 ? "+" : "") + mm(v), function () { touch(ctx); d = v; sl.set(v); draw(); }); })));
    r.appendChild(pic); r.appendChild(box);
    v3 = three(pic, svg, { label: "Megfogó a felvételi pont fölött, a Base és a szerszámkeret Z tengelyével és az eltolással.", ratio: 1.2, sideYaw: 0, cam: { yaw: -20, pitch: 12, at: [0, -10, 108], r: 208 }, floor: { z: -18 }, build: off3 }, ctx);
    r.appendChild(h("p", { class: "t20-note", text: "A Base keretet az asztal sarkához rajzoltuk, valójában a robot talpánál van; az iránya számít. A Base Z tengelye felfelé, a szerszámé lefelé mutat. Az X iránya mindkettőnél ugyanaz, ezért az Y iránya ellentétes. A megfogót megállítottuk ott, ahol a pofák az asztalhoz érnek." }));
    function draw() {
      var up = fr === "b" ? d : -d, aim = plus(PF, [0, up]), lim = TB + 15, t = [aim[0], Math.max(aim[1], lim)], L = new Labels(340, 292), s, a = P(PF), b = P(aim), hit = aim[1] < lim;
      s = '<rect x="20" y="206" width="300" height="82" style="fill:var(--soft);stroke:var(--muted);stroke-width:2"/>' + FT(28, 280, "asztal", MUT, "start") + OBJ(P, S, PF);
      s += JAWS(P, S, t, 40, 110);
      var col = up < 0 ? BA : GO;
      if (d) s += FL(xy(a) + " " + xy(b), col, 3) + FA(+f1(a[0]), +f1(a[1]), +f1(b[0]), +f1(b[1]), col);
      s += dotP(a, TX, 4.5) + (d ? dotP(b, col, 5) : "");
      L.block(a[0], a[1], 9, 1); L.block(b[0], b[1], 9, 1); [-1, 1].forEach(function (k) { for (var i = 0; i < 6; i++) { var q = P(plus(t, [k * 45, -10 + i * 17])); L.block(q[0], q[1], 7, 1); } });
      var on = fr === "b"; s += '<g style="opacity:' + (on ? 1 : 0.4) + '">' + AXES([44, 206], [1, 0], [0, -1], 46, C2, "dot", ["Y", "Z", "X"], L) + "</g>";
      var tp = P(t); s += '<g style="opacity:' + (on ? 0.4 : 1) + '">' + AXES([300, 60], [-1, 0], [0, 1], 46, C4, "dot", ["Y", "Z", "X"], L) + "</g>" + FL(f1(tp[0]) + "," + f1(tp[1]) + " 246,60", C4, 1.2, "stroke-dasharray:2 4;");
      [0, 22, 44, 66].forEach(function (k) { L.block(a[0] + 42 + k, a[1], 11, 1); }); s += FT(16, 136, "Base", fc(C2), "start") + FT(334, 20, "szerszám (a TCP-ben)", fc(C4), "end"); s += FT(f1(a[0] + 36), f1(a[1] + 4.5), "felvételi pont", BOLD, "start"); if (hit && up <= -40) s += FT(f1(b[0] + 10), f1(b[1] - 2), (d > 0 ? "+" : "") + mm(d), fc(BA), "start"); else if (d) L.put(b[0] + 30, b[1], (d > 0 ? "+" : "") + mm(d), fc(col), 14);
      svg.innerHTML = s + L.svg(); if (v3) v3.set({ t: t, aim: aim, fr: fr, d: d, good: up > 0 });
      var other = (up === 0 ? "" : " A másik keretben ugyanez a pont: " + (fr === "b" ? "szerszám" : "Base") + " Z " + (-d > 0 ? "+" : "") + mm(-d) + ".");
      say(box, up === 0 ? [["Nincs eltolás: a pont maga a felvételi pont."]] : hit ? [["Rossz előjel! A cél " + mm(-up) + "-rel a felvételi pont alatt van. A pofák előbb az asztalnak ütköznének.", "t20-no"], [(fr === "b" ? "A Base keret Z tengelye felfelé mutat, ezért pozitív eltolás kell." : "A szerszám Z tengelye a tárgy felé mutat, ezért negatív eltolás kell.")]] :
        up < 0 ? [["Rossz előjel! A cél " + mm(-up) + "-rel lejjebb van. " + (aim[1] > lim ? "A pofák még nem érik el az asztalt" : "A pofák alja éppen az asztalhoz ér") + ", de ez nem megközelítési pont.", "t20-no"]] :
        up <= 50 ? [["A pont a felvételi pont fölött van, de a pofák alja még nem emelkedik a tárgy teteje fölé." + other]] : [["Jó: a megközelítési pont " + mm(up) + "-rel a felvételi pont fölött van" + (up === 100 ? " (Base z = 178 mm)." : ".") + other, "t20-ok"]]);
    }
    pk.set(fr); draw();
    return function () { if (v3) v3.stop(); };
  }

  // --- 3. approach and departure among neighbours
  var A0 = [-190, 278], NBX = 110;                                // Home in the front plane: start and end of the path; pitch of the objects
  function moveF(A, B) { var M = moveJ([420, A[0], A[1]], [420, B[0], B[1]]); return { T: M.T, at: function (f) { return M.at(f).slice(1); } }; } // joint move seen from the front
  function overlap(a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.5; } // [x1, x2, z1, z2]
  function approachPlan(way, ht, nh) { // way "v": to the approach point, then straight down; "j": joint move straight to the object
    var M = [PF[0], PF[1] + ht], segs = way === "v" && ht > 0 ? [["j", A0, M], ["l", M, PF], ["g", PF, PF], ["l", PF, M], ["j", M, A0]] : [["j", A0, PF], ["g", PF, PF], ["j", PF, A0]], t0 = 0, held = false, hit = null;
    segs = segs.map(function (g) {
      var m = g[0] === "j" ? moveF(g[1], g[2]) : g[0] === "l" ? moveL(g[1], g[2]) : { T: 0.7, at: function () { return PF; } }, o = { k: g[0], m: m, t0: t0, held: held };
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
    var r = root(el), pic = h("div"), v3, way = "v", ht = 100, nh = 70, M, S = 0.5, P = function (q) { return [q[0] * S + 300, 268 - (q[1] - 3) * S]; }, svg = svgBox(272, "A megfogó közelről: három tárgy az asztalon, a középsőt kell felvenni; látszik a megfogó útja"), box = live();
    var pw = picker(ctx, "Hogyan menjen a tárgyhoz?", [["v", "Fölé, majd egyenesen le"], ["j", "Csukló\u00admozgással rögtön a tárgyhoz"]], "t20-four2", function (k) { way = k; plan(); }), pn = picker(ctx, "Milyen magas a két szomszéd?", [["70", "70 mm"], ["150", "150 mm"]], "t20-four2", function (k) { nh = Number(k); plan(); });
    var sl = slider(ctx, "a megközelítési pont magassága a felvételi pont fölött", 0, 200, 10, ht, mm, function (v) { ht = v; plan(); });
    var p = player(ctx, cont({ ms: function () { return M.end * 1300; }, draw: function () { draw(); } }));
    r.appendChild(h("p", { class: "t20-lab", text: "Hogyan menjen a tárgyhoz?" })); r.appendChild(pw.el); r.appendChild(sl.el); r.appendChild(h("p", { class: "t20-lab", text: "Milyen magas a két szomszéd?" })); r.appendChild(pn.el); r.appendChild(pic);
    v3 = three(pic, svg, { label: "A megfogó közelről: három tárgy az asztalon, a középsőt kell felvenni; látszik a megfogó útja.", ratio: 1.25, sideYaw: 0, cam: { yaw: -16, pitch: 12, at: [0, 30, 168], r: 258 }, floor: { z: -18 }, build: near3 }, ctx);
    r.appendChild(p.el); r.appendChild(box);
    r.appendChild(h("p", { class: "t20-note", text: "A kart nem rajzoltuk. A csuklómozgás útját egy egyszerűsített kar modelljéből számoltuk. A felvétel után is a Home pont felé indulunk. A tárgyak 60 mm szélesek, 110 mm-enként állnak, a középső 70 mm magas. Az ábra ütközéskor megállítja a mozgást; egy valódi robot ezt nem feltétlenül veszi észre." }));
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
      var a = P(PF), e = P(A0), tp = P(z.t); s += dotP(e, TX, 4.5) + TCPM(tp); s += FT(f1(e[0] + 34), f1(e[1] + 5), "Home", BOLD + HALO, "start");
      if (way === "v" && ht > 0) s += FL("16," + f1(a[1]) + " 16," + f1(P(M.M)[1]), LC, 2) + FL("11," + f1(a[1]) + " 21," + f1(a[1]), LC, 2) + FL("11," + f1(P(M.M)[1]) + " 21," + f1(P(M.M)[1]), LC, 2) + FT(26, f1(Math.min(P(M.M)[1] - 6, 268 - (TB + nh - 3) * S - 10)), mm(ht), fc(LC) + HALO, "start");
      s += FT(100, 264, "tárgy", BOLD) + FT(45, 264, "szomszéd", "") + FT(155, 264, "szomszéd", "");
      svg.innerHTML = s; if (v3) v3.set({ M: M, z: z, nh: nh, tilt: tilt, grown: grown, way: way, ht: ht });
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
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 4. put the steps in order. pre: steps that must come before, with the reason
  var ORD = {
    f: { t: "Felvétel", s: [
      ["a", "Nyitva van-e a megfogó?", {}],
      ["b", "Terhelés beállítása: üres megfogó", { a: "Előbb nézd meg, nyitva van-e a megfogó. Ha tárgy maradt benne, az üres megfogó adata hibás volna." }],
      ["c", "MoveJ: Home", { a: "Előbb nézd meg, nyitva van-e a megfogó. Zárt pofákkal nem ereszkedhet a tárgyra.", b: "Mozgás előtt állítsd be a terhelést! Az előző körből még a nagyobb teher maradhatott beállítva." }],
      ["d", "MoveJ: Pick Approach", { c: "Előbb a Home pontba megyünk, hogy ismert, biztonságos helyről induljunk." }],
      ["e", "MoveL: Pick", { d: "Előbb a tárgy fölé kell menni. Máshonnan indulva a megfogó ferdén érkezne, és elsodorhatna valamit." }],
      ["f", "A megfogó zár", { e: "Itt még nincs mit megfogni: a megfogó nem ért le a tárgyhoz." }],
      ["g", "Várakozás, amíg bezár", { f: "A megfogó még nem kapott parancsot a zárásra, így hiába várunk." }],
      ["h", "Terhelés frissítése: tárggyal", { f: "Még nincs tárgy a megfogóban. Túl nagy beállított teherrel a vezérlő rosszul számolja a nyomatékot." }],
      ["i", "MoveL: vissza a Pick Approach-ba", { f: "A megfogó még nem zárt, a robot tárgy nélkül emelkedne fel.", g: "Várd meg, amíg a pofák bezárnak! Különben a tárgy ott marad, vagy félig fogva kiesik.", h: "Emelés előtt frissítsd a terhelést! Különben a vezérlő még 0,5 kg-mal számol, pedig már 1,5 kg a teher." }]
    ], done: "Ez az 1–9. lépés. A várakozás és a terhelésváltás sorrendje felcserélhető, de indulás előtt mindkettő kell." },
    l: { t: "Lerakás", s: [
      ["a", "MoveJ: Place Approach", {}],
      ["b", "MoveL: Place", { a: "Előbb a lerakóhely fölé kell menni, csak onnan ereszkedhetünk egyenesen." }],
      ["c", "A megfogó nyit", { b: "A tárgy még a levegőben van: ha most nyit a megfogó, leesik." }],
      ["d", "Várakozás, amíg kinyílik", { c: "A megfogó még nem kapott parancsot a nyitásra, így hiába várunk." }],
      ["e", "Terhelés frissítése: üres megfogó", { c: "A tárgy még a megfogóban van. Túl kicsi beállított teherrel a vezérlő rosszul számolja a nyomatékot." }],
      ["g", "MoveL: vissza a Place Approach-ba", { c: "A megfogó még tartja a tárgyat, így magával vinné.", d: "Várd meg, amíg a pofák kinyílnak! Félig nyitott pofákkal a robot magával ránthatja a tárgyat.", e: "Indulás előtt frissítsd a terhelést! Különben a vezérlő olyan tömeggel számol, amely már nincs a megfogóban." }],
      ["h", "A ciklus ismétlése", { g: "Előbb egyenesen fel! Oldalra indulva a pofák fellökhetik a letett tárgyat." }]
    ], done: "Ez a 10–16. lépés. A várakozás és a terhelésváltás sorrendje felcserélhető, de indulás előtt mindkettő kell." }
  };
  var MIX = { f: [[4, 1, 8, 6, 0, 3, 7, 5, 2], [2, 6, 3, 8, 5, 0, 7, 4, 1], [5, 3, 1, 7, 6, 8, 4, 2, 0]], l: [[3, 0, 5, 2, 6, 4, 1], [6, 2, 4, 0, 5, 1, 3], [1, 5, 3, 6, 0, 2, 4]] };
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
          if (why) msg = [["Ez még korai: " + st[1].replace(/\?$/, "") + ".", "t20-no"], [why]]; else { done.push(st[0]); msg = null; }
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
    var r = root(el), mode = "s", tc = 300, wait = 500, obj = true, R, svg = svgBox(346, "Fent a megfogó képe, alatta a kimenet, a pofák, a tárgyjel és a robot mozgása az idő függvényében"), box = live();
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

  // --- 6. cycle time estimate (trapezoid profile, stops at the ends)
  var SWING = Math.atan2(400, 420) / D2R + Math.atan2(200, 420) / D2R; // base joint between the two places, about 69 degrees
  function cycleTime(bl, aj, al, w) {
    var lin = 4 * prof(100, VL, al).T, jo = 2 * prof(SWING, VJ, aj).T, save = bl ? 4 * Math.sqrt(2 * 10 / al) : 0;
    var r2 = function (x) { return Math.round(x * 100) / 100; }; // the total is the sum of the rounded parts shown in the bar
    return { lin: lin, jo: jo, save: save, wait: 2 * w, sum: r2(r2(lin - save) + r2(jo) + r2(2 * w)) };
  }
  function timeWidget(el, ctx) {
    var r = root(el), bl = "n", aj = AJ, al = AL, w = "0.5", LIM = 6.7, svg = svgBox(176, "Két vízszintes oszlop: az eredeti és a mostani beállítás becsült ciklusideje, függőleges vonallal 6,7 másodpercnél"), box = live();
    var pb = picker(ctx, "Átsimítás a megközelítési pontoknál", [["n", "Megáll"], ["y", "Átsimít (10 mm)"]], "t20-four2", function (k) { bl = k; draw(); }), pw = picker(ctx, "Várakozás a megfogóra", [["0.5", "0,5 s fix"], ["0.3", "0,3 s, jelre"]], "t20-four2", function (k) { w = k; draw(); });
    var s1 = slider(ctx, "csuklógyorsulás", 80, 160, 10, aj, function (v) { return num(v, 0) + "°/s²"; }, function (v) { aj = v; draw(); }), s2 = slider(ctx, "lineáris gyorsulás", 1200, 2400, 100, al, function (v) { return num(v, 0) + " mm/s²"; }, function (v) { al = v; draw(); });
    var br = btn("↺ Javasolt beállítás", function () { touch(ctx); bl = "n"; w = "0.5"; aj = AJ; al = AL; pb.set(bl); pw.set(w); s1.set(aj); s2.set(al); draw(); });
    [svg, box, h("p", { class: "t20-lab", text: "A megközelítési pontoknál" }), pb.el, s1.el, s2.el, h("p", { class: "t20-lab", text: "Várakozás megfogás és elengedés után" }), pw.el, h("div", { class: "t20-row" }, [br]),
      h("p", { class: "t20-note", text: "Becslés, nem mérés. A csuklómozgásnál csak a bázis csukló kb. 69°-os fordulásával számolunk. A sebesség végig 60°/s és 250 mm/s, ehhez nem nyúlunk. A gyorsulás csak addig növelhető, amíg a megfogó és a tárgy bírja. A 0,3 s példaérték arra, ha érzékelő jelzi a megfogást." })].forEach(function (e) { r.appendChild(e); });
    function bar(y, T, t) {
      var X = 10, k = 40, s = FT(10, y - 7, t, BOLD, "start") + FT(330, y - 7, num(T.sum, 2) + " s", fc(T.sum < LIM ? GO : BA), "end"), x = X;
      [[T.wait, BR], [T.lin - T.save, LC], [T.jo, JC]].forEach(function (q) { var wd = q[0] * k; s += '<rect x="' + f1(x) + '" y="' + y + '" width="' + f1(wd) + '" height="30" style="fill:var(--surface);stroke:' + q[1] + ';stroke-width:3"/>' + FT(f1(x + wd / 2), y + 20, num(q[0], wd < 34 ? 1 : 2), ""); x += wd; });
      return s;
    }
    function draw() {
      var A = cycleTime(false, AJ, AL, 0.5), B = cycleTime(bl === "y", aj, al, Number(w)), s = "", lx = 10 + LIM * 40;
      s += FR(10, 8, 12, 12, BR, "var(--surface)", 1) + FT(27, 19, "várakozás", "", "start") + FR(114, 8, 12, 12, LC, "var(--surface)", 1) + FT(131, 19, "lineáris", "", "start") + FR(200, 8, 12, 12, JC, "var(--surface)", 1) + FT(217, 19, "csuklómozgás", "", "start");
      s += bar(52, A, "javasolt beállítás, megállással") + bar(116, B, "a te beállításod");
      s += FL(lx + ",49 " + lx + ",152", BA, 2.5, "stroke-dasharray:5 3;") + FT(lx, 168, "6,7 s", fc(BA));
      svg.innerHTML = s;
      var ok = B.sum < LIM, l = [[ok ? "Becslés: " + num(B.sum, 2) + " s, ez 6,7 s alatt van. Öt kör így kb. " + num(5 * B.sum, 0) + " s." : "Becslés: " + num(B.sum, 2) + " s, ez még nincs 6,7 s alatt.", ok ? "t20-ok" : "t20-no"]];
      if (B.save) l.push(["Az átsimítás négy sarkon együtt kb. " + num(B.save, 2) + " s-ot hoz. Ezt a lineáris részből vontuk le."]);
      if (!ok) l.push([B.save ? "Kevés hiányzik. Emeld egy kicsit a csuklógyorsulást!" : "Próbáld ki az átsimítást! A Pick és a Place pontban továbbra is megáll a robot."]);
      sayOnce(box, l);
    }
    pb.set(bl); pw.set(w); draw();
  }

  // --- 7. touch sensing: pick stack shrinks, place stack grows, the robot returns to the home pose before every cycle
  // z: mm above the table; the table is 95 mm below the home pose (example)
  var HZ = 95, PCS = { 20: 3, 25: 3, 30: 2 };
  function touchPlan(H) {
    var n = PCS[H], L = [], k;
    function add(k, no, x, z, half, o, t, e) { L.push({ k: k, no: no, x: x, z: z, half: half, held: !!o.held, load: !!o.load, put: !!o.put, hit: !!o.hit, mv: o.mv || "", t: t, e: e }); }
    for (k = 0; k <= n; k++) {
      var top = (n - k) * H, g = top - 10, pl = k * H + H - 10, h1 = { held: 1 }, h2 = { held: 1, load: 1 };
      add(k, 1, 0, HZ, 0, { mv: "Home" }, "MoveJ a HomePose-ba", k ? "Minden új kör előtt visszatér ide. A pofák újra zárnak a kitapintáshoz." : "Innen indul minden kör. A pofák zárva vannak.");
      if (k === n) { add(k, 2, 0, 0, 0, { hit: 1, mv: "95 mm ↓" }, "lefelé, amíg el nem éri a 95 mm-t", "Már nincs darab: a TCP 95 mm-rel a HomePose alá ért. A feltétel teljesült, a ciklus leáll."); break; }
      add(k, 2, 0, top, 0, { hit: 1, mv: "↓ érint" }, "lefelé érintkezésig", "A zárt pofák elérik a felső darab tetejét, " + num(HZ - top, 0) + " mm-rel a HomePose alatt. Ezt nem a program tudta előre, hanem az érintés adta meg.");
      add(k, 3, 0, top + 5, 0, { mv: "5 mm ↑" }, "5 mm fel", "Hogy a pofák nyitáskor ne súrlódjanak a tárgyon.");
      add(k, 4, 0, top + 5, 27, {}, "a megfogó nyit", "A pofák a tárgynál szélesebbre nyílnak.");
      add(k, 5, 0, g, 27, { mv: "15 mm ↓" }, "15 mm le", "15 − 5 = 10: a pofák 10 mm-rel az érintkezési magasság alatt fognak.");
      add(k, 6, 0, g, 18, h1, "a megfogó zár", "A pofák két oldalról rázárnak a felső darabra.");
      add(k, 7, 0, g, 18, h2, "a terhelés módosítása", "Megfogó + tárgy.");
      add(k, 8, 0, g, 18, h2, "0,5 s várakozás", "Legyen idő a biztos megfogásra.");
      add(k, 9, 0, g + 60, 18, { held: 1, load: 1, mv: "60 mm ↑" }, "60 mm fel", "Relatív mozgás: onnan mérjük, ahol a kar éppen áll.");
      add(k, 10, -200, g + 60, 18, { held: 1, load: 1, mv: "← 200 mm" }, "200 mm X− irányba", "A lerakás így mindig ugyanabban az x, y helyzetben történik.");
      add(k, 11, -200, pl, 18, { held: 1, load: 1, hit: 1, mv: "↓ érint" }, "lefelé érintkezésig", k ? "Most a vitt tárgy alja ér hozzá az előző darabhoz." : "Most a vitt tárgy alja ér hozzá az asztalhoz.");
      add(k, 12, -200, pl + 2, 18, { held: 1, load: 1, mv: "2 mm ↑" }, "2 mm fel", "Oldódik a nyomás. A tárgy majd legfeljebb ennyit esik.");
      add(k, 13, -200, pl + 2, 27, { load: 1, put: 1 }, "a megfogó nyit", "A tárgy leül a helyére.");
      add(k, 14, -200, pl + 2, 27, { put: 1 }, "a terhelés módosítása", "Újra az üres megfogó.");
      add(k, 15, -200, pl + 2, 27, { put: 1 }, "0,5 s várakozás", "Legyen idő a teljes nyitásra.");
      add(k, 16, -200, pl + 62, 27, { put: 1, mv: "60 mm ↑" }, "60 mm fel", "A pofák elhagyják a letett darabot.");
    }
    return { n: n, L: L };
  }
  function touchWidget(el, ctx) {
    var r = root(el), pic = h("div"), v3, H = 25, M = touchPlan(H), S = 1.2, X = function (x) { return 290 + x * S; }, Y = function (z) { return 268 - z * S; }, svg = svgBox(300, "Megfogó oldalnézetben: jobbra a fogyó felvételi rakat, balra a növekvő lerakási rakat, középen a HomePose magassága és a 95 mm-es határ"), box = live(), fx = facts([["d", "a TCP a HomePose-hoz képest"], ["o", "megfogó"], ["l", "beállított teher"], ["c", "érintés"]]);
    var pk = picker(ctx, "Milyen magas egy darab?", [["20", "20 mm"], ["25", "25 mm"], ["30", "30 mm"]], "t20-three", function (k) { p.stop(); H = Number(k); M = touchPlan(H); p.pos = 0; draw(); });
    var p = player(ctx, cont({ end: function () { return M.L.length - 1; }, grid: 1, ms: function () { return 1100; }, draw: function () { draw(); } }));
    var bk = btn("Következő kör ⏭", function () { touch(ctx); p.stop(); var c = M.L[Math.ceil(p.pos)].k, i = 0; while (i < M.L.length - 1 && M.L[i].k <= c) i++; p.pos = i; draw(); });
    [h("p", { class: "t20-lab", text: "Milyen magas egy darab?" }), pk.el, pic, p.el, h("div", { class: "t20-row" }, [bk]), box, fx.el, h("p", { class: "t20-note", text: "X jobbra, Z felfelé. Csak a megfogót rajzoltuk, a TCP itt a pofák hegye. A darabok mérete és száma példa, az asztal az ábrán éppen 95 mm-rel van a HomePose alatt." })].forEach(function (e) { r.appendChild(e); });
    v3 = three(pic, svg, { label: "Megfogó: jobbra a fogyó felvételi rakat, balra a növekvő lerakási rakat, középen a HomePose magassága és a 95 mm-es határ.", ratio: 1.35, cam: { yaw: -78, pitch: 12, at: [-100, 0, 78], r: 172 }, floor: { z: -10 }, build: touch3 }, ctx);
    function block(x, z, op) { return '<rect x="' + f1(X(x) - 18 * S) + '" y="' + f1(Y(z + H)) + '" width="' + f1(36 * S) + '" height="' + f1(H * S) + '" style="fill:var(--warn);stroke:var(--text);stroke-width:1.5"/>'; }
    function draw() {
      var i = clip(Math.ceil(p.pos - 1e-9), 0, M.L.length - 1), b = M.L[i], a = M.L[Math.max(0, i - 1)], f = i ? clip(p.pos - i + 1, 0, 1) : 1, mix = function (q) { return a[q] + (b[q] - a[q]) * f; }, x = mix("x"), z = mix("z"), g = mix("half"), s = "", j;
      var held = b.held && (b.no > 6 || f > 0.9), end = b.k === M.n && b.no === 2, right = b.x === 0;
      s += '<rect x="4" y="268" width="332" height="9" style="fill:var(--soft);stroke:var(--muted);stroke-width:2"/>' + FT(X(0), 294, "felvétel", BOLD) + FT(X(-200), 294, "lerakás", BOLD) + FT(170, 18, end ? "vége" : b.k + 1 + ". kör", BOLD);
      s += FL("108," + Y(HZ) + " 232," + Y(HZ), BR, 1.6, "stroke-dasharray:5 4;") + FT(170, Y(HZ) - 7, "HomePose", "") + FL("108,266 232,266", BA, 2, "stroke-dasharray:5 4;") + FA(170, Y(HZ) + 2, 170, 262, BA) + FT(right ? 164 : 176, 246, "95 mm", fc(BA), right ? "end" : "start");
      for (j = 0; j < M.n - b.k - (held || b.no > 6 ? 1 : 0); j++) s += block(0, j * H);
      for (j = 0; j < b.k + (b.put ? 1 : 0); j++) s += block(-200, j * H);
      if (b.mv && b.no > 1 && !(b.no === 10 && f < 1)) s += right ? FT(178, 196, b.mv, fc(C4), "start") : FT(162, 196, b.mv, fc(C4), "end");
      if (held) s += block(x, z + 10 - H);
      var tx = X(x), pal = Y(z + 42), fg = function (k) { var q = tx + k * ((g + 4) * S - (g > 1 ? 1.5 : 0)); return FL(f1(q) + "," + f1(pal) + " " + f1(q) + "," + f1(Y(z)), GC, 8 * S - 4); };
      s += FL(f1(tx) + "," + f1(pal - 22) + " " + f1(tx) + "," + f1(pal), GC, 9) + FL(f1(tx - 40) + "," + f1(pal) + " " + f1(tx + 40) + "," + f1(pal), GC, 10) + fg(-1) + fg(1);
      if (b.hit && f > 0.9) { var hy = b.held ? Y(z + 10 - H) : Y(z); s += FL(f1(tx - 33) + "," + f1(hy) + " " + f1(tx + 33) + "," + f1(hy), BA, 4); }
      svg.innerHTML = s; if (v3) v3.set({ H: H, n: [M.n - b.k - (held || b.no > 6 ? 1 : 0), b.k + (b.put ? 1 : 0)], x: x, z: z, g: g, held: held, hit: b.hit && f > 0.9, mv: b.mv && b.no > 1 && !(b.no === 10 && f < 1) ? b.mv : "", title: end ? "vége" : b.k + 1 + ". kör" });
      sayOnce(box, [[end ? b.t : b.no + ". lépés: " + b.t, "t20-lab"], [b.e, end ? "t20-ok" : null]]);
      fx.set("d", z > HZ + 0.5 ? num(z - HZ, 0) + " mm fölötte" : num(HZ - z, 0) + " mm alatta"); fx.set("o", g < 1 ? "zárva" : b.held && held ? "a tárgyon" : g > 20 ? "nyitva" : "mozog"); fx.set("l", b.load ? "megfogó + tárgy" : "üres megfogó"); fx.set("c", b.hit && f > 0.9 ? "van" : "nincs", b.hit && f > 0.9 ? "t20-ok" : "");
      bk.disabled = b.k === M.n; p.ui();
    }
    pk.set("25"); if (ctx && ctx.reducedMotion) p.pos = 0; draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 8. pallet pattern from four corners
  var PH = ["megérkezik a hely fölé (Approach)", "egyenesen le a helyre", "a megfogó nyit", "egyenesen fel (Exit)"];
  function palletWidget(el, ctx) {
    var r = root(el), pic = h("div"), v3, nx = 4, ny = 3, S = 0.5, X = function (x) { return 52 + (x + 200) * S; }, Y = function (y) { return 62 - (y + 400) * S; }, svg = svgBox(312, "A paletta felülnézetben a négy sarokkal és a kiszámolt helyekkel, jobbra a TCP magassága"), box = live(), fx = facts([["x", "osztásköz x mentén"], ["y", "osztásköz y mentén"], ["n", "helyek egy rétegben"], ["p", "TCP helye (mm)"]]);
    var pk = picker(ctx, "Hány darab legyen?", [["4,3", "4 · 3"], ["3,4", "3 · 4"], ["5,3", "5 · 3"]], "t20-three", function (k) { p.stop(); nx = Number(k[0]); ny = Number(k[2]); p.pos = 0; draw(); });
    var p = player(ctx, cont({ end: function () { return nx * ny; }, grid: 4, ms: function () { return 2200; }, draw: function () { draw(); } }));
    var bk = btn("Következő hely ⏭", function () { touch(ctx); p.stop(); p.pos = Math.min(nx * ny, Math.floor(p.pos + 1e-6) + 1); draw(); });
    [pic, p.el, h("div", { class: "t20-row" }, [bk]), box, fx.el, h("p", { class: "t20-lab", text: "Mi lenne, ha más volna a darabszám? (x · y)" }), pk.el, h("p", { class: "t20-note", text: "A Base keretben ábrázolva. A gyakorlati feladat a 4 · 3-as eset. Két hely között a robot mindig visszamegy a következő darabért, ezt nem rajzoltuk. A helyek sorszámozása az ábra választása." })].forEach(function (e) { r.appendChild(e); });
    v3 = three(pic, svg, { label: "A raklap a négy sarokkal és a kiszámolt helyekkel, fölötte a robot a megfogott darabbal.", ratio: 1.15, cam: { yaw: -58, pitch: 34, at: [-20, -440, 225], r: 640 }, floor: { z: -16, r: 1050 }, build: pal3 }, ctx);
    function draw() {
      var n = nx * ny, dx = 300 / (nx - 1), dy = 400 / (ny - 1), q = Math.max(0, p.pos), i = clip(Math.ceil(q - 1e-9) - 1, 0, n - 1), f = q === 0 ? 0 : clip(q - i, 0, 1), ph = clip(Math.ceil(f * 4 - 1e-9) - 1, 0, 3), g = f * 4 - ph, z = ph === 1 ? 250 - 150 * g : ph === 2 ? 100 : ph === 3 ? 100 + 150 * g : 250, s = "", k, w = Math.min(36, dx * S - 6);
      function at(k) { return [-200 + (k % nx) * dx, -400 - Math.floor(k / nx) * dy]; }
      s += '<rect x="24" y="34" width="206" height="256" rx="6" style="fill:var(--soft);stroke:var(--muted);stroke-width:2"/>' + FL("52,62 202,62 202,262 52,262 52,62", BR, 1.5, "stroke-dasharray:4 4;");
      for (k = 0; k < n; k++) {
        var c = at(k), done = k < i || (k === i && (ph === 3 || (ph === 2 && g > 0.9))), now = k === i && q > 0 && q < n, corner = (k % nx === 0 || k % nx === nx - 1) && (k < nx || k >= n - nx);
        s += '<rect x="' + f1(X(c[0]) - w / 2) + '" y="' + f1(Y(c[1]) - 18) + '" width="' + f1(w) + '" height="36" rx="2" style="fill:' + (done ? "var(--warn)" : "var(--surface)") + ";stroke:" + (now ? BA : corner ? TX : BR) + ";stroke-width:" + (now ? 4 : corner ? 3 : 1.5) + '"/>' + FT(f1(X(c[0])), f1(Y(c[1]) + 4.7), String(k + 1), (corner ? BOLD : "") + (done ? "fill:var(--surface);" : ""));
      }
      s += FT(24, 24, "(−200; −400)", "", "start") + FT(230, 24, "(100; −400)", "", "end") + FT(24, 306, "(−200; −800)", "", "start") + FT(230, 306, "(100; −800)", "", "end");
      var G = function (v) { return 262 - v * 0.8; }, c0 = at(i);
      s += FT(292, 24, "TCP z (mm)", BOLD) + FL("290," + G(0) + " 290," + G(275), TX, 2) + [[250, "250"], [100, "100"], [0, "0"]].map(function (v) { return FL("284," + G(v[0]) + " 296," + G(v[0]), TX, 2) + FT(280, G(v[0]) + 4.5, v[1], "", "end"); }).join("") + TCPM([290, G(z)]);
      svg.innerHTML = s;
      if (v3) v3.set({ n: n, nx: nx, dx: dx, i: i, z: z, at: at, now: q > 0 && q < n, carry: q < n && (ph < 2 || (ph === 2 && g <= 0.9)), done: function (k) { return k < i || (k === i && q > 0 && (ph === 3 || (ph === 2 && g > 0.9))); } });
      fx.set("x", "300 / (" + nx + " − 1) = " + num(dx, dx % 1 ? 1 : 0) + " mm"); fx.set("y", "400 / (" + ny + " − 1) = " + num(dy, dy % 1 ? 1 : 0) + " mm"); fx.set("n", nx + " · " + ny + " = " + n); fx.set("p", "x " + num(c0[0], 0) + ", y " + num(c0[1], 0) + ", z " + num(z, 0));
      sayOnce(box, q === 0 ? [["A négy sarkot adtuk meg (vastag számok), a többi helyet a vezérlő számolja.", "t20-lab"], ["Játszd le, vagy lépj helyről helyre!"]] : q >= n ? [["Mind a " + n + " hely tele van.", "t20-ok"], ["Új rétegnél a z a tárgy magasságával, 100 mm-rel nő."]] : [[i + 1 + ". hely: " + PH[ph], "t20-lab"], [["A TCP 250 mm magasan van, 150 mm-rel a hely fölött.", "z = 250 mm-ről z = 100 mm-re, függőlegesen.", "A darab a helyén marad.", "Vissza z = 250 mm-re, és jöhet a következő darab."][ph]]]);
      bk.disabled = q >= n; p.ui();
    }
    pk.set("4,3"); if (ctx && ctx.reducedMotion) p.pos = 0; draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 9. what if?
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

  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var N = D.node, L = D.L, T = D.T, TX = "var(--text)";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }
    // n labels of one type, each of which must be nearest to one of the arrows given as [from, to]
    function byArrow(b, type, n, pairs, missing, why) {
      function mine(e) { return pairs.some(function (p) { return (e[0] === p[0] && e[1] === p[1]) || (e[0] === p[1] && e[1] === p[0]); }); }
      var A = b.arrows(); b.need(type, n, missing).forEach(function (l) {
        var a = 1e9, o = 1e9; A.forEach(function (e) { var d = b.toWire(l, e[2]); if (mine(e)) a = Math.min(a, d); else o = Math.min(o, d); });
        if (a < 1e9 && a > o + 16) b.issue("label", why, l);
      });
    }

    // ---- 1. five points and the moves
    var points = {
      id: "ot-pont", title: "Öt pont és a mozgások",
      notes: [["Hol van a megközelítési pont?", "z0 z1"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel oldalról egy átrakás öt pontját, és nyilakkal a robot útját a Home-ból indulva, egy teljes körön át! Írd az utakhoz a mozgásutasítást (kettő-kettő elég), és jelöld, hol van átsimítás és hol pontos megállás!",
      parts: [N("hom", "Home", 80), N("pa", ["Pick", "Approach"], 80), N("pi", "Pick", 60), N("la", ["Place", "Approach"], 80), N("pl", "Place", 60), N("tcp", "TCP", 60), N("bas", "Base", 60),
        D.label("mj", "MoveJ"), D.label("ml", "MoveL"), D.label("mc", "MoveC"), D.label("bl", "átsimítás"), D.label("st", "pontos megállás"), D.label("z0", "Approach = pont + 100 mm, Base Z+"), D.label("z1", "Approach = pont + 100 mm, Base Z−")],
      check: function (b) {
        b.foreign({ tcp: "A TCP a szerszám munkapontja, nem egy hely a cellában.", bas: "A Base a keret, amelyben a pontokat megadjuk, nem célpont.", mc: "Köríves út nem kell az átrakáshoz." });
        var h = b.one("hom", "Hiányzik a biztonságos alaphelyzet."), pa = b.one("pa", "Hiányzik a felvétel megközelítési pontja."), pi = b.one("pi", "Hiányzik a felvételi pont."), la = b.one("la", "Hiányzik a lerakás megközelítési pontja."), pl = b.one("pl", "Hiányzik a lerakási pont.");
        [[pa, pi], [la, pl]].forEach(function (x) { if (x[0] && x[1] && (Math.abs(x[0].x - x[1].x) > 20 || x[0].y >= x[1].y - 20)) b.issue("place", "A megközelítési pont pontosan a tárgy helye fölött van.", x[0], x[1]); });
        var short = b.arrows().some(function (e) { return e[0] === la && e[1] === pa; });
        b.flow([[h, pa, "A Home-ból a felvételi pont fölé megy."], [pa, pi, "A tárgyhoz fölülről ereszkedik le."], [pi, pa, "Megfogás után ugyanoda emelkedik vissza."], [pa, la, "A tárgyat a lerakóhely fölé viszi."], [la, pl, "A lerakóhelyre is fölülről ereszkedik."], [pl, la, "Elengedés után is felemelkedik, hogy ne lökje fel a tárgyat."], short ? [la, pa, "A kör végén visszatér."] : [la, h, "A kör végén visszatér az alaphelyzetbe vagy a felvételi pont fölé."]], [[la, h], [la, pa]]);
        byArrow(b, "ml", 2, [[pa, pi], [la, pl]], "Hiányzik, milyen mozgással megy le és fel.", "MoveL a függőleges szakaszokon kell: ott számít, hogy egyenesen menjen.");
        byArrow(b, "mj", 2, [[h, pa], [pa, la], [la, h]], "Hiányzik, milyen mozgással megy a két hely között.", "MoveJ a szabad térben kell, ahol csak a gyorsaság számít.");
        var box = [h, pa, pi, la, pl].filter(Boolean), s = b.one("bl", "Hiányzik, hol van átsimítás."), t = b.one("st", "Hiányzik, hol van pontos megállás.");
        if (s && box.length === 5 && !b.at(s, [pa, la], box)) b.issue("label", "Átsimítás csak a megközelítési pontoknál van, ott nem kell megállni.", s);
        if (t && box.length === 5 && !b.at(t, [pi, pl], box)) b.issue("label", "Pontosan ott kell megállni, ahol a megfogó kapcsol.", t);
        b.choice("z0", { z1: "A Base keret Z tengelye felfelé mutat. A szerszámkeretben volna mínusz, mert ott a Z a tárgy felé néz." }, "Hiányzik, hogyan számolod a megközelítési pontot.");
      },
      solution: { p: S([["h", 170, 40, "hom"], ["a", 70, 120, "pa"], ["p", 70, 240, "pi"], ["c", 270, 120, "la"], ["q", 270, 240, "pl"], ["m1", 112, 190, "ml"], ["m2", 230, 190, "ml"], ["m3", 100, 74, "mj"], ["m4", 170, 140, "mj"], ["s", 225, 85, "bl"], ["t", 75, 282, "st"], ["z", 170, 350, "z0"]]), w: W([["a", "c"], ["a", "p"], ["c", "q"], ["h", "a"], ["c", "h"], ["p", "a"], ["q", "c"]]) },
      say: ["Le és fel MoveL: így nem sodorja el a tárgyat, és egyenesen emeli ki.", "A két hely között MoveJ, mert szabad térben ez a leggyorsabb.", "Átsimítás csak a megközelítési pontoknál, a Pick és a Place pontban pontos megállás.", "Szerszámkeretben az eltolás −100 mm, mert ott a Z a tárgy felé mutat. A tévesztés ütközést okoz."]
    };

    // ---- 2. signals of the gripper; events: close 40, closed 64, part 72, lift 86, open 146, opened 168, up 188 (of 230)
    var EV = [40, 86, 146, 188];
    function row(id, name, body, h) { return { id: id, name: name, mag: [[0, 0, "col", "x"]], g: "part", w: 230, h: h || 40, vw: 230, rots: [0], solid: true, draw: function () { return EV.map(function (x) { return L(x - 115 + ",-20 " + (x - 115) + ",20", "var(--border)", 1.5, "stroke-dasharray:3 3;"); }).join("") + body; } }; }
    function sig(pts) { return L(pts.map(function (p) { return p[0] - 115 + "," + (p[1] ? -13 : 13); }).join(" "), TX, 2.5); }
    function pulse(a, z) { return sig([[2, 0], [a, 0], [a, 1], [z, 1], [z, 0], [228, 0]]); }
    var ROB = row("rob", "a robot mozgása", [["le", 2, 40], ["áll", 40, 86], ["fel, át, le", 86, 146], ["áll", 146, 188], ["fel", 188, 228]].map(function (s) { return '<rect x="' + (s[1] - 114) + '" y="-13" width="' + (s[2] - s[1] - 2) + '" height="26" rx="3" style="fill:var(--surface);stroke:var(--text);stroke-width:1.500"/>' + T((s[1] + s[2]) / 2 - 115, 4, s[0], "font-size:11px"); }).join(""));
    var gripper = {
      id: "megfogo-jelek", title: "A megfogó jelei",
      names: {"out": "jel: az 1. jelöléstől a 3. jelölésig magas", "jaw": "jel: ferde élekkel vált le, majd vissza", "det": "jel: nem sokkal az 1. jelölés után lesz magas, a 3. jelölésig", "pay": "jel: a 2. jelöléstől a 4. jelölésig magas", "d2": "jel: már az 1. jelölés előtt magas, a 3. jelölésig", "p2": "jel: a 2. jelölés után lesz magas, a 4. után vált vissza"},
      notes: [["Mikor indulhat el a robot felfelé?", "r0 r1"], ["Hogyan vár a robot a jelre?", "t0 t1"]], w: 340, h: 390,
      task: "Rajzold egymás alá közös időtengelyen a robot mozgását, a kimenetet (magas: zár), a pofákat (magas: nyitva), a tárgyjelet és a beállított terhelést (magas: tárggyal)! Nevezd meg a sorokat!",
      parts: [ROB, row("out", "jel", pulse(40, 146)), row("jaw", "jel", sig([[2, 1], [40, 1], [64, 0], [146, 0], [168, 1], [228, 1]])), row("det", "jel", pulse(72, 146)), row("pay", "jel", pulse(86, 188)), row("d2", "jel", pulse(24, 146)), row("p2", "jel", pulse(112, 214)),
        D.label("nr", "robot"), D.label("no", "kimenet"), D.label("nj", "pofák"), D.label("nd", "tárgyjel"), D.label("np", "teher"), D.label("nc", "órajel"), D.label("r0", "indul: tárgyjel és teherváltás után"), D.label("r1", "indul: a zárás parancsával együtt"), D.label("t0", "várakozás jelre, időkorláttal"), D.label("t1", "várakozás jelre, korlát nélkül")],
      check: function (b) {
        b.foreign({ d2: "Ez a jel már a zárás parancsa előtt megjön: tárgyat csak bezárt pofák jelezhetnek.", p2: "Itt a terhelés túl későn vált: a robot már emel, illetve már üres, amikor átáll.", nc: "Órajel nincs a megfogó jelei között." });
        b.choice("r0", { r1: "A parancs még nem fogás: a pofáknak idő kell a záráshoz." }, "Hiányzik, mikor indulhat a robot.");
        b.choice("t0", { t1: "Hiányzó tárgynál a robot örökké várna." }, "Hiányzik, hogyan vár a robot.");
        var R = ["rob", "out", "jaw", "det", "pay"].map(function (k) { return b.one(k, "Hiányzik az egyik sor."); }).filter(Boolean);
        if (R.some(function (p) { return Math.abs(p.x - R[0].x) > 5; })) { b.issue("place", "Közös az időtengely: a sorok pontosan egymás alatt legyenek."); return; }
        b.tags([["nr", "rob", "A robot sorában a mozgás szakaszai vannak."], ["no", "out", "A kimenet elsőként vált: ez a parancs."], ["nj", "jaw", "A pofák nem ugranak, idő kell a záráshoz és a nyitáshoz."], ["nd", "det", "A tárgyjel akkor jön, amikor a pofák már a tárgyon vannak, és a nyitás kezdetén megszűnik."], ["np", "pay", "A terhelés közvetlenül az elindulás előtt vált."]], "Hiányzik egy sor neve.");
      },
      solution: { p: S([["a", 220, 40, "rob"], ["b", 220, 90, "out"], ["c", 220, 140, "jaw"], ["d", 220, 190, "det"], ["e", 220, 240, "pay"], ["n1", 50, 40, "nr"], ["n2", 50, 90, "no"], ["n3", 50, 140, "nj"], ["n4", 50, 190, "nd"], ["n5", 50, 240, "np"], ["l1", 170, 310, "r0"], ["l2", 170, 350, "t0"]]), w: [] },
      say: ["Kapcsolás, várakozás, terhelésváltás: csak ezután indulhat a kar.", "Várni lehet fix ideig (0,5 s) vagy jobb esetben érzékelő jelére, időkorláttal.", "Emelés előtt 1,5 kg, elengedés után 0,5 kg; ha elmarad, pontatlan a mozgás vagy védelmi leállás jön.", "Hogy a kimenet melyik értéke zár, a bekötéstől függ. Rugóval záró megfogó energia nélkül is szorít."]
    };

    // ---- 3. error handling
    var err = {
      id: "hibakezeles", title: "Hibakezelés",
      notes: [["Hányszor próbálkozhat a program?", "k0 k1"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel egy átrakó program folyamatábráját a két ellenőrzéssel! Mi történik, ha nincs tárgy vagy foglalt a lerakóhely, és mi, ha a megfogó zárása után nem jön meg a tárgyjel? Írd a két ellenőrzés kimeneteire az igent és a nemet!",
      parts: [N("q1", ["van tárgy,", "szabad a hely?"], 120), N("do", ["fölé, le,", "a megfogó zár"], 120), N("q2", ["időben jött", "a tárgyjel?"], 100), N("up", ["fel, átviszi", "a tárgyat"], 100), N("wt", ["vár", "(időkorlát)"], 80), N("re", ["nyit, felmegy,", "újra"], 100), N("er", ["megáll,", "hibát jelez"], 80), N("go", ["továbbmegy", "tárgy nélkül"], 100), N("fa", ["nagyobb", "sebesség"], 80),
        D.label("y", "igen"), D.label("n", "nem"), D.label("k0", "az újrapróbálás véges számú"), D.label("k1", "addig próbálja, amíg sikerül")],
      check: function (b) {
        b.foreign({ go: "Hibánál a program nem mehet tovább.", fa: "A sebesség növelése egyik hibán sem segít." });
        b.choice("k0", { k1: "Véges számú kísérlet után meg kell állni és jelezni, különben a robot örökké próbálkozna." }, "Hiányzik, hányszor próbálkozhat a program.");
        var p = {}; [["q1", "Hiányzik az indulás előtti ellenőrzés."], ["do", "Hiányzik a felvétel."], ["q2", "Hiányzik a megfogás ellenőrzése."], ["up", "Hiányzik, ami sikeres fogás után jön."], ["wt", "Hiányzik, mit tesz a program, ha még nincs tárgy."], ["re", "Hiányzik, mit tesz a program sikertelen fogás után."], ["er", "Hiányzik, ahol a program végleg megáll."]].forEach(function (x) { p[x[0]] = b.one(x[0], x[1]); });
        b.flow([["q1", "do", "Ha minden rendben, jöhet a felvétel."], ["do", "q2", "Zárás után ellenőrizni kell a fogást."], ["q2", "up", "Csak biztos fogás után szabad felemelni."], ["q1", "wt", "Ha nincs tárgy vagy foglalt a hely, a robot várjon."], ["wt", "q1", "Várakozás közben újra meg kell nézni a feltételt."], ["wt", "er", "Ha a várakozás időkorlátja lejár, álljon meg."], ["q2", "re", "Ha nem jött jel, nyisson ki, és menjen fel."], ["re", "q1", "Az új kísérlet az első ellenőrzéssel kezdődik."], ["re", "er", "Többszöri sikertelen kísérlet után álljon meg."]].map(function (e) { return [p[e[0]], p[e[1]], e[2]]; }));
        byArrow(b, "y", 2, [[p.q1, p.do], [p.q2, p.up]], "Hiányzik az egyik igen ág jelölése.", "Az igen a rendes menet felé visz tovább.");
        byArrow(b, "n", 2, [[p.q1, p.wt], [p.q2, p.re]], "Hiányzik az egyik nem ág jelölése.", "A nem a várakozás, illetve az újrapróbálás felé visz.");
      },
      solution: { p: S([["a", 100, 50, "q1"], ["b", 100, 130, "do"], ["c", 100, 210, "q2"], ["d", 100, 290, "up"], ["e", 270, 50, "wt"], ["f", 270, 210, "re"], ["g", 270, 130, "er"], ["y1", 130, 90, "y"], ["y2", 130, 250, "y"], ["n1", 195, 35, "n"], ["n2", 185, 228, "n"], ["k", 170, 350, "k0"]]), w: W([["a", "b"], ["b", "c"], ["c", "d"], ["a", "e"], ["c", "f"], ["e", "g"], ["f", "g"], ["e", "a"], ["f", "a"]]) },
      say: ["Indulás előtt egy-egy bemenet jelzi, hogy van tárgy, és szabad a lerakóhely.", "Minden várakozásnak van időkorlátja, minden újrapróbálásnak darabszáma.", "Hiba után a robot nem indul vakon: a kezelő nézi meg, hol a tárgy és hol a kar.", "Ugyanez az elv: útközben elejtett vagy a megfogóban ragadt tárgynál is megáll és jelez."]
    };
    return [points, gripper, err];
  }






  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L;
    // gripper seen from the side: x, y = the point between the jaws, w = opening 0 (closed on the part) … 1 (open)
    function grip(x, y, w, top) { var d = 10 + 9 * w; return L([[x, top], [x, y - 32]], K.OFF, 9) + K.R(x - 25, y - 34, 50, 12, K.ON, K.ON, 3, 1) + L([[x - d - 3, y - 24], [x - d - 3, y + 8]], K.LO, 6) + L([[x + d + 3, y - 24], [x + d + 3, y + 8]], K.LO, 6); }
    function part(x, y) { return K.R(x - 10, y - 10, 20, 22, K.CUR, K.CUR, 2, 1); }
    var ST = [[0, "Fölé"], [0.09, "Le"], [0.2, "Zár, vár"], [0.32, "Fel"], [0.42, "Át"], [0.58, "Le"], [0.69, "Nyit, vár"], [0.81, "Fel"], [0.91, "Vissza"], [1.001, ""]];
    return {
      cycle: { h: 262, secs: 16, still: 0.5, label: "Pick-and-place egy köre: fölé, le, megfog, fel, át, le, elenged, fel; közben a megfogó parancsa és a teher értéke.",
        steps: [[0, "Fölé megy, aztán egyenesen, lassan le a tárgyhoz."], [0.2, "Megáll. Zár, megvárja, amíg tényleg fogja, és a terhet átállítja 1,5 kg-ra. Csak ezután emel."], [0.42, "Gyorsan átviszi a másik hely fölé, és egyenesen leereszti."], [0.69, "Nyit, megvárja, amíg kinyílt, visszaállítja a terhet, felemelkedik. Jöhet a következő."]],
        draw: function (u) {
          var e = K.ease, r = function (a, b) { return e(K.clamp((u - a) / (b - a), 0, 1)); }, xa = 78, xb = 262, yu = 72, yd = 148, x = xa + (xb - xa) * (r(0.42, 0.58) - r(0.91, 1)), y = yu + (yd - yu) * (r(0.09, 0.2) - r(0.32, 0.42) + r(0.58, 0.69) - r(0.81, 0.91)), w = 1 - r(0.21, 0.26) + r(0.7, 0.75), held = u > 0.26 && u < 0.7, k = 0, i, o = "";
          for (i = 0; i < 9; i++) if (u >= ST[i][0]) k = i;
          o += L([[34, 161], [122, 161]], K.ON, 4) + L([[218, 161], [306, 161]], K.ON, 4) + L([[xa, yu], [xa, yd]], K.HI, 1.6, "stroke-dasharray:4 5;") + L([[xb, yu], [xb, yd]], K.HI, 1.6, "stroke-dasharray:4 5;") + '<path d="M' + xa + " " + yu + " Q170 34 " + xb + " " + yu + '" style="fill:none;stroke:var(--sig1);stroke-width:1.6;stroke-dasharray:4 5"/>';
          var yy = y - (u > 0.42 && u < 0.58 || u > 0.91 ? 19 * 4 * ((x - xa) / (xb - xa)) * (1 - (x - xa) / (xb - xa)) : 0); if (u > 0.91) yy = Math.min(yy, y);
          o += (u < 0.93 || !held) && !held ? part(u < 0.3 ? xa : xb, yd) : ""; if (held) o += part(x, yy); o += grip(x, yy, w, 4) + K.DOT(x, yy, K.HI, 3.5) + T(78, 180, "felvétel", K.MUT) + T(262, 180, "lerakás", K.MUT) + T(170, 120, (k + 1) + ". " + ST[k][1], K.fc(K.ELE) + "font-size:18px;");
          var cl = u >= 0.2 && u < 0.69, hv = u >= 0.29 && u < 0.78; o += K.R(20, 200, 140, 46, cl ? K.LO : K.OFF, "var(--surface)", 8) + T(90, 218, "parancs", K.MUT) + T(90, 238, cl ? "zár" : "nyit", K.fc(cl ? K.LO : K.ON) + "font-size:16px;") + K.R(180, 200, 140, 46, hv ? K.CUR : K.OFF, "var(--surface)", 8) + T(250, 218, "beállított teher", K.MUT) + T(250, 238, hv ? "1,5 kg" : "0,5 kg", K.fc(hv ? K.CUR : K.ON) + "font-size:16px;");
          return o;
        } },
      wait: { h: 236, secs: 11, still: 0.72, label: "Várakozás a megfogóra: aki nem vár, üresen emel; aki megvárja a zárást, magával viszi a tárgyat.",
        steps: [[0, "Mindkettő kiadja a parancsot: „zárj!” A pofák elindulnak, de ez időbe telik."], [0.24, "A bal oldali máris emel. A pofák még nem érték el a tárgyat, így az ott marad."], [0.5, "A jobb oldali kivárta, amíg a pofák tárgyra zártak. Csak most emel, és viszi is."]],
        draw: function (u) {
          var o = L([[170, 10], [170, 200]], "var(--border)", 1.2), cl = K.clamp((u - 0.06) / 0.38, 0, 1); [[86, 0.2, "nem vár"], [254, 0.5, "vár"]].forEach(function (r, i) {
            var g = K.ease(K.clamp((u - r[1]) / 0.22, 0, 1)), y = 154 - 84 * g, w = i ? 1 - cl : Math.max(1 - cl, 0), ok = i === 1; o += L([[r[0] - 50, 167], [r[0] + 50, 167]], K.ON, 4) + part(r[0], ok ? y : 154) + grip(r[0], y, ok || g < 0.3 ? w : Math.max(0, w), 4);
            o += T(r[0], 192, r[2], K.B + "font-size:15px;") + T(r[0], 214, u < r[1] ? (cl < 1 ? "a pofák záródnak…" : "tárgyra zárt!") : g < 1 ? "emel" : ok ? "viszi a tárgyat" : "üresen ment el", K.fc(u < r[1] ? K.ON : ok ? K.HI : K.BAD));
          }); return o;
        } },
      grid: { h: 256, secs: 13, still: 0.95, label: "Palettázás: a négy megadott sarokból a vezérlő kiszámolja mind a tizenkét helyet, és sorban feltölti őket.",
        steps: [[0, "Megadod a négy sarkot. Ennyi a te dolgod."], [0.24, "A vezérlő egyenlő közökre osztja az oldalakat: 4 darab között 3 köz, 3 darab között 2 köz."], [0.45, "Sorban lerakja mind a tizenkettőt. Minden darabnál ugyanaz a mozgás, csak eltolva."]],
        draw: function (u) {
          var X = function (i) { return 74 + i * 64; }, Y = function (j) { return 50 + j * 66; }, o = K.R(44, 22, 252, 188, K.OFF, "var(--surface)", 8), i, j, c, n = u < 0.45 ? 0 : Math.floor((u - 0.45) / 0.48 * 12 + 0.6), C = [[0, 0], [0, 2], [3, 2], [3, 0]];
          if (u > 0.22) { var k = K.ramp(u, 0.24, 0.36); for (i = 0; i < 4; i++) o += L([[X(i), Y(0)], [X(i), Y(0) + 132 * k]], K.ELE, 1.6, "stroke-dasharray:4 4;"); for (j = 0; j < 3; j++) o += L([[X(0), Y(j)], [X(0) + 192 * k, Y(j)]], K.ELE, 1.6, "stroke-dasharray:4 4;"); }
          for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) { var id = j * 4 + i, cr = (i === 0 || i === 3) && (j === 0 || j === 2); if (id < n) o += K.R(X(i) - 19, Y(j) - 19, 38, 38, K.CUR, K.CUR, 4, 1) + T(X(i), Y(j) + 6, id + 1, "font-weight:700;font-size:16px;fill:var(--bg);"); else if (cr) { c = C.findIndex(function (q) { return q[0] === i && q[1] === j; }); if (u > c * 0.045) o += K.C(X(i), Y(j), 12, K.HI, "var(--bg)", 3.5) + T(X(i), Y(j) + 5, c + 1, K.fc(K.HI)); } else if (u > 0.34) o += K.DOT(X(i), Y(j), K.ELE, 5); }
          if (u > 0.3 && u < 0.5) o += T((X(0) + X(1)) / 2, Y(0) - 12, "100 mm", K.fc(K.ELE) + "font-size:12px;") + T(X(0) + 8, (Y(0) + Y(1)) / 2 + 5, "200 mm", K.fc(K.ELE) + "font-size:12px;", "start");
          return o + T(170, 238, u < 0.24 ? "4 megadott sarok" : u < 0.45 ? "12 kiszámolt hely" : Math.min(12, n) + " / 12 darab", K.B + "font-size:16px;");
        } }
    };
  })(Loop.kit) : {};

  window.STUDY_TOPICS = window.STUDY_TOPICS || {};
  window.STUDY_TOPICS["20"] = {
    id: "20",
    drawings: drawings,
    solids: SOLIDS,
    loops: LOOPS,
    sections: [
      {
        id: "alap-mi-ez", level: "alap", title: "Tanítsd meg kipakolni a mosogatógépet", src: "A1, A2; G8 R51, R54; G1 R7; G9 U5",
        html: STORY(`<p>Vettél egy robotkart, és azt szeretnéd, hogy ő pakolja ki a mosogatógépet. Mondanád neki: „Tedd a poharat a polcra!” Rád néz, és <strong>nem csinál semmit</strong>. Vagy ami rosszabb: nekiindul, és lesöpri az egész tálcát.</p><p>Mert ami neked egyetlen mozdulat, az a robotnak <strong>nyolc külön utasítás</strong>. Írjuk meg neki együtt!</p>`) +
          "<p>A robot <strong>felvesz</strong> egy tárgyat (pick), átviszi, és egy másik helyen <strong>leteszi</strong> (place). Ez a pick-and-place feladat, magyarul átrakás; az anyagmozgatás egyik alapfeladata.</p>" +
          "<p>Te is ezt csinálod, amikor kipakolod a mosogatógépet: a kezed a pohár fölé megy, leereszkedik, megfogja, felemeli, átviszi a polcra, leteszi és elengedi. A robotnak ugyanezeket a mozdulatokat egyenként le kell írni.</p>" +
          "<p>Ipari példák: alkatrész áttétele futószalagról dobozba, munkadarab berakása szerszámgépbe, alkatrészek ráültetése nyomtatott áramkörre, dobozok rakása raklapra.</p>" + fig3("eight", FIG_PANELS) +
          `<p>Így néz ki egyben, folyamatosan:</p>` +
          LOOP("cycle", `Egyszerűsített oldalnézet. Lent a megfogó parancsa és a robotnak megadott teher.`) +
          "<h3>Néhány szó, mielőtt elindulunk</h3><ul><li><strong>Robotkar:</strong> forgó tengelyek, vagyis <strong>csuklók</strong> kötik össze a részeit. A példáinkban a gyakorlatokon használt <strong>Universal Robots</strong> kar dolgozik.</li><li><strong>Megfogó:</strong> a robot „keze”, itt két mozgó pofával. A kar végéhez rögzített szerszám.</li><li><strong>TCP</strong> (Tool Center Point): a szerszám munkapontja, megfogónál a két pofa közti pont. A robot ezt viszi a megadott helyre.</li><li><strong>Vezérlő:</strong> a robot számítógépe, ez hajtja végre a <strong>programot</strong>.</li></ul>" +
          TRY(`Játszd le az egész munkamenetet, majd menj végig rajta lépésenként!`) +
          THINK(`Becsukott szemmel is felsorolható a nyolc mozdulat? Próbáld meg!`, `<strong>Fölé, le, megfog, fel, át, le, elenged, fel.</strong> Kétszer ugyanaz a minta, csak középen megfog helyett elenged.`) +
          SAY(`A pick-and-place feladatban a robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre. A menet: fölé, le, megfog, fel, át, le, elenged, fel. A robot a TCP-t, megfogónál a két pofa közti pontot viszi a megadott helyre. Ez az anyagmozgatás egyik alapfeladata.`),
        widget: cycleWidget(false),
        keyPoints: ["Pick-and-place: a robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre.", "A menet: fölé, le, megfog, fel, át, le, elenged, fel.", "A robot a TCP-t (megfogónál a két pofa közti pontot) viszi a megadott helyre."]
      },
      {
        id: "alap-pontok", level: "alap", title: "Öt hely, amit meg kell jegyeznie", src: "G6 R38, R39, R73; G8 R53, R55, R56; G9 U3, U4, U7",
        html: STORY(`A pohár két másik között áll. Ha <strong>oldalról</strong> nyúlsz érte, borul a szomszéd. Ezt te gondolkodás nélkül tudod. A robotnak viszont külön meg kell mondani, hogy előbb <strong>fölé</strong> menjen.`) +
          `<h3>Az öt pont</h3>` +
          "<p>A program legfontosabb adatai a <strong>robotpozíciók</strong>: azok a helyek, ahová a megfogónak el kell jutnia. Öt pont elég:</p>" + fig3("points", FIG_POINTS) +
          "<ul><li><strong>Alaphelyzet</strong> (Home): biztonságos hely, ahonnan a program indul.</li><li><strong>Megközelítési pont a felvétel fölött</strong> (Pick Approach): a példánkban 100 mm-rel van a felvételi pont fölött. Innen ereszkedik le a megfogó, és ide emelkedik vissza.</li><li><strong>Felvételi pont</strong> (Pick): itt fogja meg a tárgyat.</li><li><strong>Megközelítési pont a lerakás fölött</strong> (Place Approach).</li><li><strong>Lerakási pont</strong> (Place): itt engedi el.</li></ul>" +
          "<p>A pontokat többnyire úgy adjuk meg, hogy odavisszük a robotot, és elmentjük a helyét (<strong>betanítás</strong>). Lehet számolni is őket, vagy egy kamera is megmondhatja, hol a tárgy.</p>" +
          "<h3>Miért kell a megközelítési pont?</h3><p>Ha egy pohár két másik között áll, nem oldalról nyúlsz érte, mert felboríthatnád a szomszédját. A kezed előbb fölé megy, aztán egyenesen le. A robotnál ugyanez a szabály:</p><ul><li><strong>Megközelítés:</strong> a tárgy fölül egyenesen le.</li><li><strong>Eltávolodás:</strong> a megfogás vagy a lerakás után egyenesen fel. Csak utána indulhat oldalra.</li></ul>" +
          "<h3>Kétféle mozgás</h3><ul><li><strong>Lineáris mozgás:</strong> a TCP egyenes vonalon halad. Ez kell a tárgy közelében.</li><li><strong>Csuklómozgás:</strong> minden csukló a saját célszögére fordul. Gyors, de a TCP útja általában nem egyenes. Ez való a két hely közé, ahol szabad a tér.</li></ul>" +
          THINK(`Kihagyod a lerakás fölötti megközelítési pontot, a robot egyből a lerakási pontra megy. Mi lehet a baj?`, `<strong>Ferdén érkezik</strong>, és fellökheti, ami már ott van. Elengedés után pedig oldalra indulva a pofák a letett tárgyat döntik fel.`) +
          SAY(`Öt robotpozíció elég: az alaphelyzet, a megközelítési pont a felvétel fölött, a felvételi pont, a megközelítési pont a lerakás fölött és a lerakási pont. A tárgyhoz fölülről, lineárisan megyünk le, és egyenesen megyünk fel. A két hely között gyors csuklómozgás van.`),
        keyPoints: ["Öt pont: Home, Pick Approach, Pick, Place Approach, Place.", "A tárgyhoz fölülről, egyenesen megyünk le, és egyenesen megyünk fel.", "A két hely között gyors csuklómozgás, a tárgynál lineáris mozgás."]
      },
      {
        id: "alap-megfogo", level: "alap", title: "„Megvan? Biztos megvan?”", src: "G6 R47; G8 R54, R60–R62, R75; G9 U8",
        html: STORY(`A robot leereszkedik, kiadja a parancsot: „zárj!”, és már emel is. A pofák még félúton járnak. A pohár <strong>ott marad</strong>. A robot pedig büszkén átviszi a semmit a polcra.`) +
          `<h3>Zár, vár, indul</h3>` +
          LOOP("wait", `Két robot, ugyanaz a feladat. A bal oldali nem vár, a jobb oldali igen. A zárás ideje lassított.`) +
          "<p>A <strong>megfogó vezérlése</strong> egyszerűnek hangzik: nyit és zár. A vezérlő ehhez egy kétállapotú jelet ad ki: be vagy ki, mint egy villanykapcsolónál. Ez a <strong>kimenet</strong>.</p>" +
          "<p>A pofák viszont nem azonnal zárnak. Mielőtt a robot elindul, meg kell várnia, hogy a megfogó tényleg tartsa a tárgyat. Ha túl hamar indul, a tárgy ott marad, vagy félig fogva kiesik.</p>" +
          "<h3>Honnan tudja a robot, hogy megvan a tárgy?</h3><ul><li><strong>Vár egy előre megadott ideig</strong>, a példánkban 0,5 s-ot. Egyszerű, de vakon bízik abban, hogy ennyi idő elég, és van ott tárgy.</li><li><strong>Érzékelő szól neki.</strong> Az érzékelő jele a vezérlő <strong>bemenetére</strong> érkezik. Azt a jelet, amely szerint a pofák tárgyat fogtak meg (tárgyra zártak), <strong>tárgyjelnek</strong> fogjuk hívni.</li></ul>" +
          "<p>Olyan ez, mint amikor kulcsért nyúlsz a zsebedbe: csak akkor húzod ki a kezed, amikor érzed, hogy megvan.</p>" +
          "<h3>Még három dolog</h3><ul><li>Megfogáskor és elengedéskor a kar <strong>pontosan a pontban áll</strong>.</li><li>A szorítás legyen elég erős, hogy a tárgy ne csússzon ki, de ne törje össze.</li><li>A tárggyal együtt nagyobb a kar terhe. Ezt a vezérlőnek meg kell mondani, különben pontatlanul mozog.</li></ul>" +
          TRY(`Próbáld ki: mi történik, ha a robot nem vár, ha mindig 0,5 s-ot vár, és ha a jelre vár! Lassítsd közben a zárást!`) +
          THINK(`Fél másodpercet várunk, a megfogó tökéletesen bezár. De a tárgy elfogyott. Mit csinál a robot?`, `<strong>Átviszi a levegőt</strong>, és „leteszi”. A fix idő nem tudja, van-e ott valami. Ezt csak érzékelő mondja meg.`) +
          SAY(`A megfogót a vezérlő kimenete nyitja és zárja. A zárás időt vesz igénybe, ezért a robotnak várnia kell az indulással. Várhat fix ideig, a példában 0,5 másodpercig, vagy egy érzékelő jelére, ez a biztosabb. Megfogáskor a kar pontosan a pontban áll.`),
        widget: timingWidget,
        keyPoints: ["A megfogót kimenet kapcsolja: nyit vagy zár.", "A zárás időt vesz igénybe, ezért a robotnak várnia kell az indulással.", "Biztosabb, ha érzékelő jelzi, hogy a pofák tárgyat fogtak meg (tárgyra zártak)."]
      },
      {
        id: "alap-biztonsag", level: "alap", title: "És ha valami elromlik?", src: "G3 R24; G8 R63–R66",
        html: STORY(`A robotkar erős, gyors, és <strong>nem lát téged</strong>. Ha a kezed útban van, nem kér bocsánatot. Ha elmegy az áram, a tárgy a lábadra eshet. Ezeket előre kell kigondolni.`) +
          `<h3>Három kérdés</h3>` +
          "<p>A robotkar gyors és erős. A <strong>biztonságos végrehajtás szempontjai</strong> három kérdésre épülnek.</p>" +
          "<h3>1. Mi védi az embert?</h3><ul><li>Kerítés a robot körül. Ha kinyitják az ajtaját (ezt az ajtókapcsoló érzékeli), a robot megáll.</li><li><strong>Vészleállító:</strong> nagy piros gomb, amely megállítja a robotot.</li></ul>" +
          "<h3>2. Mi véd az ütközéstől?</h3><ul><li>Az új programot először lassan, lépésenként, tárgy nélkül próbáljuk ki.</li><li>A robot a tárgyat és a szomszédait fölülről közelíti meg, és egyenesen távolodik el tőlük.</li></ul>" +
          "<h3>3. Mi történik, ha valami nem sikerül?</h3><ul><li>Nincs ott a tárgy? A robot ne menjen tovább, mintha minden rendben volna. Próbálja újra, vagy álljon meg, és jelezzen.</li><li>Elmegy az áram? A megfogó akkor se ejtse el a tárgyat.</li></ul>" +
          "<p>Mindezt a programozónak és a cella tervezőjének kell előre kigondolnia. (A robotot és a környezetét együtt <strong>cellának</strong> hívjuk.) A robot magától nem feltétlenül veszi észre a bajt.</p>" +
          THINK(`Van vészleállító gomb. Elhagyható miatta a kerítés?`, `<strong>Nem.</strong> A gombot valakinek meg is kell nyomnia, és időben. A kerítés akkor is véd, amikor senki sem figyel.`) +
          SAY(`Az embert kerítés, ajtókapcsoló és vészleállító védi. Az ütközéstől a lassú, léptetett próba tárgy nélkül, és a fölülről való megközelítés. Ha hiányzik a tárgy, a robot próbálja újra, vagy álljon meg hibajelzéssel. Áramkimaradáskor a megfogó akkor sem ejtheti el a tárgyat.`),
        keyPoints: ["Az embert kerítés, ajtókapcsoló és vészleállító védi.", "Új program: lassan, lépésenként, először tárgy nélkül.", "Hiányzó tárgynál a robot próbálja újra, vagy álljon meg hibajelzéssel.", "Áramszünetkor se essen le a tárgy."]
      },

      {
        id: "elokeszites", level: "halado", title: "Mielőtt egyetlen mozdulatot is tenne", src: "A2, A4; G5 R31, R32, R35, R36; G8 R52, R59; G9 U1, U2, U5, U6",
        html: STORY(`Fogsz egy új segédet. Mielőtt dolgozni kezd, elmondod: ez a pohár, <strong>ilyen nehéz</strong>, ez a kesztyű a kezeden, <strong>ennyivel hosszabb</strong> tőle a kezed, és <strong>ettől a saroktól</strong> mérünk. A robotnál is ezzel kezdődik.`) +
          `<h3>A feladat</h3>` +
          "<p>A <strong>pick-and-place feladat programozásának lépései</strong> nem a mozgásokkal kezdődnek, hanem az előkészítéssel. Végig ugyanazon a <strong>gyakorlati feladaton</strong> haladunk:</p>" +
          "<p><strong>A feladat:</strong> a robot egy tárgyat felvesz egy megadott helyről, és leteszi a célhelyre. Ezt <strong>ötször</strong> ismétli. Minden kör idejét, vagyis a <strong>ciklusidőt</strong> mérni kell, és 6,7 s alá kell vinni.</p>" +
          "<h3>1. A feladat elemzése és a megfogó</h3><p>Mekkora a tárgy tömege, milyen az alakja és a felülete? Ebből következik a megfogó típusa.</p>" + fig3("grips", FIG_GRIPS) +
          "<p>A mechanikus megfogót sűrített levegő (pneumatikus) vagy villanymotor (elektromos) mozgatja. A ferromágneses anyagot vonzza a mágnes, ilyen a szénacél; az alumínium nem ilyen.</p>" +
          "<h3>2. TCP: [0; 0; 100; 0; 0; 0]</h3><p>Megadjuk, hol van a szerszám munkapontja a <strong>végperemhez</strong> képest. A végperem a kar végén lévő felület, erre szereljük a megfogót. A hat számból az első három a hely (x, y, z, mm-ben), a másik három az irány. Itt a TCP a végperemtől <strong>100 mm-re</strong> van a szerszám Z tengelye mentén, és nincs elfordítva.</p><p>Rossz TCP-vel a számmal megadott pontnál a megfogó mellémegy.</p>" +
          "<h3>3. Terhelési adatok (Payload)</h3><p>A vezérlőnek tudnia kell, mekkora terhet mozgat a kar, és hol van a teher <strong>súlypontja</strong> (CoG). A súlypontban képzelhetjük összesűrítve a teher súlyát. Két adatsor kell:</p>" + fig3("tool", FIG_TOOL) +
          table(["Mikor?", "Tömeg", "Súlypont a peremtől"], [["üres megfogó", "0,5 kg", "[0; 0; 50] mm"], ["megfogó + tárgy", "1,5 kg", "[0; 0; 100] mm"]]) +
          "<p>A tárgy tehát 1,5 − 0,5 = <strong>1,0 kg</strong>. A robot <strong>teherbírásába</strong> a megfogó és a tárgy együtt számít bele.</p>" +
          "<h3>4. Melyik keretben adjuk meg a pontokat?</h3><p>A <strong>keret</strong> (koordináta-rendszer) X, Y, Z tengelyek együttese, ebben mérjük a helyeket. A feladatban az aktív keret (Active Feature) a <strong>Base</strong>, vagyis a robot talpához rögzített bázis-koordinátarendszer. Asztalra állított karnál a Z tengelye felfelé mutat.</p>" +
          "<p>Ha az asztal elmozdulhat, jobb az asztalhoz rögzített <strong>felhasználói keret</strong>: ilyenkor elég azt újramérni, a pontokat nem kell újratanítani.</p>" +
          THINK(`Kilencven darab acéllemezt kell átrakni, egyenként. Milyen megfogót választasz?`, `<strong>Mágnest</strong> vagy <strong>vákuumosat</strong>. A lapos lemezt pofákkal nehéz megfogni. Ha alumínium volna, a mágnes kiesik.`) +
          SAY(`A programozás az előkészítéssel kezdődik: a feladat elemzése és a megfogó kiválasztása, a TCP megadása, a terhelési adatok üresen és tárggyal, végül a keret kiválasztása. A példában a TCP 100 milliméterre van a végperemtől, a teher üresen 0,5, tárggyal 1,5 kilogramm, a pontok a Base keretben vannak.`),
        keyPoints: ["Sorrend: feladat elemzése, megfogó, TCP, terhelési adatok, keret.", "TCP: 100 mm-re a végperemtől a szerszám Z tengelye mentén.", "Két terhelési adat: üresen 0,5 kg (súlypont 50 mm), tárggyal 1,5 kg (súlypont 100 mm).", "A pontokat a Base keretben adjuk meg."]
      },
      {
        id: "robotpoziciok", level: "halado", title: "Hol és merre? A póz", src: "D; G1 R9; G3 R18, R19, R22; G4 R27, R28; G7 R49; G8 R53; G9 U1, U2, U7",
        html: STORY(`„A pohár 42 centire van.” Jó, de <strong>merre nézzen a kezem</strong>? Fentről nyúljak érte, vagy oldalról? Egy hely nem elég, irány is kell hozzá.`) +
          "<h3>A póz hat szám</h3><p>Egy robotpozíció nem csak hely, hanem irány is. A kettő együtt a <strong>póz</strong> (Pose): <strong>[x; y; z; rx; ry; rz]</strong>. Az első három a TCP helye mm-ben, a másik három a szerszám iránya radiánban (3,142 rad = 180°).</p>" +
          "<p>Az rx, ry, rz Universal Robots karnál <strong>forgásvektor</strong>. Képzelj el egy nyilat: az iránya megmutatja, <em>melyik tengely körül</em> fordul el a szerszám, a hossza pedig azt, <em>mekkora szöggel</em>.</p><p>[3,142; 0; 0] tehát egyetlen 180°-os fordulat az X tengely körül. Ettől a szerszám lefelé néz:</p>" + fig3("rot", FIG_ROT) +
          "<p>A [0; 3,142; 0] az Y tengely körüli fél fordulat. A szerszám Z tengelye ilyenkor is lefelé néz.</p><p>Gyakori tévedés, hogy az rx, ry, rz három egymás utáni forgatás. Valójában együtt egyetlen forgatást írnak le.</p>" +
          "<h3>Az öt pont a feladatban</h3>" +
          table(["Pont", "x", "y", "z"], [["<strong>Home</strong>", "420", "−190", "278"], ["<strong>Pick Approach</strong>", "420", "−400", "178"], ["<strong>Pick</strong>", "420", "−400", "78"], ["<strong>Place Approach</strong>", "420", "200", "178"], ["<strong>Place</strong>", "420", "200", "78"]], true) +
          "<p>Base keret, mm. Az irány mindenhol [3,142; 0; 0], vagyis a megfogó végig lefelé néz. Olvasd ki belőle: a megközelítési pont mindkét helyen <strong>100 mm-rel</strong> a felvételi, illetve a lerakási pont fölött van, a két hely pedig <strong>600 mm-re</strong> van egymástól az y tengely mentén.</p>" +
          "<h3>Három mód a megadásra</h3>" +
          table(["Mód", "Hogyan?", "Mikor jó?"], [["<strong>Betanítás</strong>", "a kezelő lassan odaviszi a robotot, és elmenti a pontot", "a tárgy mindig ugyanott van"], ["<strong>Számítás</strong>", "ismert pontból, rajzból vagy 3D modellből", "sok, szabályosan elhelyezett tárgy, például paletta"], ["<strong>Kamera</strong>", "a kamera megméri a tárgy helyét és elfordulását", "a tárgy mindig máshol fekszik"]]) +
          "<h3>Eltolás: Base-ben +100, szerszámkeretben −100</h3><p>A megközelítési pont <strong>eltolással</strong> (offset) kiszámolható a felvételi pontból:</p>" +
          "<ul><li><strong>Base keretben</strong> a Z felfelé mutat: Z irányban <strong>+100 mm</strong>.</li><li><strong>Szerszámkeretben</strong> ugyanez <strong>−100 mm</strong>. Ennek origója a TCP, a megfogóval együtt mozog, és a Z tengelye a tárgy felé mutat. A hátrálás tehát mínusz irányú.</li></ul>" +
          WARN + "<strong>Vigyázz, csapda!</strong> Ha eltéveszted a keretet vagy az előjelet, a robot nem a tárgy fölé indul, hanem az asztalba. Próbáld ki az ábrán!</p>" +
          `<div data-widget></div>` +
          THINK(`A felvételi pont z = 78 mm a Base keretben. Mennyi a 100 mm-rel fölötte lévő megközelítési pont z-je?`, `<strong>178 mm.</strong> Base-ben a Z felfelé mutat, tehát hozzáadunk. Szerszámkeretben ugyanez −100 volna.`) +
          SAY(`A robotpozíció póz: hat szám, három a hely, három az irány. Universal Robots karnál az utolsó három forgásvektor: iránya a forgástengely, hossza a szög radiánban. A pontokat betanítással, számítással vagy kamerával adjuk meg. A megközelítési pont eltolással számolható: Base keretben Z plusz 100, szerszámkeretben mínusz 100.`),
        widget: offsetWidget,
        keyPoints: ["Póz: hely (x, y, z) és irány (rx, ry, rz), együtt hat szám.", "Forgásvektor: iránya a forgástengely, hossza a szög radiánban.", "Megközelítési pont: Base keretben Z +100 mm, szerszámkeretben Z −100 mm.", "Megadás: betanítással, számítással vagy kamerával.", "A keret vagy az előjel eltévesztése ütközést okoz."]
      },
      {
        id: "megkozelites", level: "halado", title: "Milyen magasról ereszkedjen?", src: "G6 R38, R39, R73; G7 R48; G8 R53, R55–R57; G9 U3, U7",
        html: STORY(`Kiemelsz egy üveget a sörösrekeszből. Ha nem húzod ki <strong>elég magasra</strong>, mielőtt oldalra indulsz, beleakad a szomszédba. Ha a plafonig emeled, biztonságos, csak röhejes és lassú.`) +
          "<h3>Miért lineáris a le és a fel?</h3><p>Mert a pálya <strong>kiszámítható</strong>. A TCP végig a függőleges egyenesen marad, ezért:</p><ul><li>a megfogó nem sodorja el a tárgyat;</li><li>nem ütközik az asztalba vagy a szomszédos darabba;</li><li>a tárgy egyenesen emelhető ki a <strong>fészekből</strong> (a mélyedésből, amelyben ül).</li></ul>" +
          "<p>Az <strong>eltávolodási mozgás</strong> a megközelítés fordítottja: ugyanoda, a megközelítési pontba megy vissza. Lerakás után is kell, különben a pofák fellökhetik a letett tárgyat.</p>" +
          "<h3>Miért csuklómozgás a két hely között?</h3><p>Szabad térben a pálya alakja mellékes. Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett a csuklómozgás a leggyorsabb. Feltétele: a TCP <strong>tényleges útja</strong> legyen szabad, és a kar se ütközzön semmibe. Ha ez nem teljesül, köztes pontot veszünk fel.</p>" +
          "<h3>Milyen magas legyen a megközelítési pont?</h3><ul><li><strong>Túl alacsony:</strong> a megfogó vagy a felemelt tárgy alja nekimegy a szomszédoknak.</li><li><strong>Túl magas:</strong> biztonságos, de hosszabb az egyenes szakasz, így nő a ciklusidő.</li><li><strong>Jó:</strong> a felemelt tárgy <em>alja</em> is a legmagasabb akadály fölött van, tartalékkal. A feladatban ez 100 mm; máshol a szomszédok magassága dönt.</li></ul>" +
          "<p>Az ábrán a középső tárgyat kell kiemelni. Keresd meg, milyen magasság kell 70, illetve 150 mm magas szomszédoknál!</p>" +
          `<div data-widget></div>` +
          THINK(`A tárgy 80 mm magas, a szomszédok 60 mm-esek. Elég 60 mm-rel emelni?`, `Éppen csak: a felemelt tárgy <strong>alja</strong> akkor van egy magasságban a szomszédok tetejével. <strong>Tartalék</strong> kell, tehát legyen inkább 80–100 mm.`) +
          SAY(`A megközelítés és az eltávolodás lineáris, mert az út kiszámítható, és a megfogó nem sodor el semmit. A két hely között csuklómozgás van, ha a TCP tényleges útja szabad. A megközelítési pont olyan magas, hogy a felemelt tárgy alja is átjusson az akadályok fölött, de a túl magas pont növeli a ciklusidőt.`),
        widget: approachWidget,
        keyPoints: ["Megközelítés és eltávolodás: lineáris, mert az út kiszámítható, és nem sodor el semmit.", "Átvitel: csuklómozgás, ha a TCP tényleges útja és a kar környezete szabad.", "A megközelítési pont olyan magas, hogy a felemelt tárgy alja is átjusson az akadályok fölött.", "Túl magas pont: biztonságos, de hosszabb a ciklus."]
      },
      {
        id: "program-lepesei", level: "halado", title: "Tizenhat lépés, amit könnyű megjegyezni", src: "G9 U3, U5, U10",
        html: STORY(`Tizenhat lépés. Ijesztően sok? Nézd meg jobban: három lépés készülődés, aztán <strong>ugyanaz a hatos kétszer</strong>, és egy „kezdd elölről”. Tehát igazából hatot kell megjegyezned.`) +
          `<h3>Két mozgás, egy minta</h3>` +
          "<p>Két mozgásutasítás kell hozzá. <strong>MoveJ:</strong> csuklómozgás, ahol nincs ütközésveszély. <strong>MoveL:</strong> lineáris mozgás a megközelítési pont és a felvételi vagy lerakási pont között.</p>" +
          "<h3>Felkészülés</h3><ol><li>Nyitva van-e a megfogó?</li><li>Terhelés beállítása: <strong>üres megfogó</strong>.</li><li>MoveJ: Home.</li></ol>" +
          "<h3>Felvétel</h3><ol start=\"4\"><li>MoveJ: Pick Approach.</li><li>MoveL: Pick.</li><li><strong>A megfogó zár.</strong></li><li>Várakozás, amíg bezár.</li><li>Terhelés frissítése: <strong>tárggyal</strong>.</li><li>MoveL: vissza a Pick Approach-ba.</li></ol>" +
          "<h3>Lerakás</h3><ol start=\"10\"><li>MoveJ: Place Approach.</li><li>MoveL: Place.</li><li><strong>A megfogó nyit.</strong></li><li>Várakozás, amíg kinyílik.</li><li>Terhelés frissítése: <strong>üres megfogó</strong>.</li><li>MoveL: vissza a Place Approach-ba.</li><li>A ciklus ismétlése, összesen ötször.</li></ol>" +
          "<p>Vedd észre a szimmetriát: a 4–9. és a 10–15. lépés ugyanaz a hatos minta. Megjegyezni is így könnyű: <em>fölé, le, kapcsol, vár, terhet vált, fel</em>.</p>" +
          "<p>Az ábrán a kar mellett a TCP helyét, a kimenetet és a beállított terhet is látod. Figyeld meg, hogy a teher mindig a várakozás után és az emelkedés előtt vált!</p>" +
          `<div data-widget></div>` +
          THINK(`Felcseréled a 8. és a 9. lépést: előbb emel, aztán vált terhet. Mi történik?`, `Az emelés pillanatában a vezérlő <strong>még üres megfogót hisz</strong>. A kar megsüllyed, nyugtalanul mozog, vagy védelmi leállással megáll.`) +
          SAY(`A program 16 lépés. Felkészülés: a megfogó nyitva van-e, üres terhelés beállítása, MoveJ a Home pontba. Aztán kétszer ugyanaz a hat lépés: fölé MoveJ-vel, le MoveL-lel, kapcsol, vár, terhet vált, fel MoveL-lel. Először felvétel, másodszor lerakás. Végül ismétlés.`),
        widget: cycleWidget(true),
        keyPoints: ["Három felkészülő lépés, utána kétszer hat lépés, végül az ismétlés.", "A minta: fölé (MoveJ), le (MoveL), kapcsol, vár, terhet vált, fel (MoveL).", "Megfogás után 1,5 kg, elengedés után 0,5 kg a beállított teher.", "A robot csak a várakozás és a terhelésváltás után indul tovább."]
      },
      {
        id: "beallitasok", level: "halado", title: "Mennyi az annyi? Sebesség, gyorsulás, átsimítás", src: "G7 R45–R48; G8 R56, R57; G9 U3, U9, U10",
        html: STORY(`A robot tudja, hová menjen. Azt még nem, hogy <strong>rohanjon vagy osonjon</strong>, és hogy hol álljon meg egészen, hol elég csak „elsuhannia”.`) +
          `<h3>A két mozgás beállításai</h3>` +
          "<p>A gyakorlati feladat javasolt beállításai:</p>" +
          table(["Mozgás", "Sebesség", "Gyorsulás", "Hol?"], [["<strong>MoveJ</strong>", "60°/s", "80°/s²", "Home, a két hely között"], ["<strong>MoveL</strong>", "250 mm/s", "1200 mm/s²", "le a tárgyhoz és fel"]], true) +
          "<ul><li>A csuklómozgásnál a <strong>csukló</strong> fordulási sebességét adjuk meg, a lineárisnál a <strong>TCP</strong> sebességét.</li><li>A <strong>gyorsulás</strong> azt mondja meg, milyen hamar éri el a robot ezt a sebességet, és milyen hamar fékez le.</li></ul>" +
          "<h3>Megálljon a pontban, vagy ne?</h3><ul><li><strong>Pontos megállás:</strong> a robot eléri a pontot, és megáll.</li><li><strong>Átsimítás</strong> (blending): a pont közelébe érve megállás nélkül továbbfordul, a pontot nem érinti pontosan. A sugár megadja, milyen közel érve kezdheti el.</li></ul>" + fig3("blend", FIG_BLEND) +
          table(["Hol?", "Megállás"], [["Pick Approach, Place Approach", "átsimítás, r = <strong>10 mm</strong>"], ["Pick, Place", "<strong>pontos megállás</strong>: itt kapcsol a megfogó"]]) +
          "<p>Az átsimítás csak a megközelítési pontoknál szerepel. A levágott sarok útjában sem lehet akadály.</p>" +
          "<h3>Rakd össze a programot!</h3><p>Koppints a lépésekre a helyes sorrendben. A 16 lépést két részre bontottuk. Ha valami még korai, az ábra megmondja, mi lenne belőle a baj.</p>" +
          `<div data-widget></div>` +
          THINK(`Valaki a Pick pontra is 10 mm-es átsimítást állít. Mit fogsz látni?`, `A megfogó <strong>meg sem áll</strong> a tárgynál, 1 cm-es ívben elsuhan fölötte, és a levegőben csukódik össze.`) +
          SAY(`A csuklómozgás javasolt sebessége 60 fok per szekundum, gyorsulása 80 fok per szekundum négyzet. A lineárisé 250 milliméter per szekundum és 1200 milliméter per szekundum négyzet. A megközelítési pontoknál 10 milliméteres átsimítás van, a felvételi és a lerakási pontban pontos megállás.`),
        widget: orderWidget,
        keyPoints: ["MoveJ: 60°/s és 80°/s². MoveL: 250 mm/s és 1200 mm/s².", "Átsimítás 10 mm-rel, csak a megközelítési pontoknál.", "A Pick és a Place pontban pontos megállás.", "Emelés előtt két dolog kell: bezárt megfogó és frissített terhelés."]
      },
      {
        id: "megfogo-vezerlese", level: "halado", title: "Kapcsol, vár, terhet vált", src: "G5 R35, R36; G8 R60–R63, R75, R76; G9 U6, U8, U10, U24",
        html: STORY(`Három szó, és ha ezt a hármast a vizsgán ritmusra mondod, nem hagysz ki semmit: <strong>kapcsol, vár, terhet vált</strong>. Csak ezután mozdulhat a kar.`) +
          `<h3>Mindig ebben a sorrendben</h3>` +
          "<p>A <strong>megfogó vezérlése</strong> három lépés: kapcsolás, várakozás, terhelésváltás. Csak ezután indulhat a kar.</p>" +
          "<h3>1. Kapcsolás digitális kimenettel</h3><p>A <strong>digitális kimenet</strong> (DO) kétállapotú jel: alacsony (0) vagy magas (1). Pneumatikus megfogónál szelepet kapcsol, elektromosnál motort indít.</p>" +
          "<p>Példa egy bekötésre két kimenettel: ha a <strong>DO0 alacsony</strong>, a megfogó zárt; ha a <strong>DO1 magas</strong>, nyitott. Ez nem általános szabály: hogy melyik érték zár, az a bekötéstől függ. Az ábrákon ezért a parancsot írjuk: zár vagy nyit.</p>" +
          "<h3>2. Várakozás</h3><ul><li><strong>Fix idő:</strong> a feladatban <strong>0,5 s</strong> megfogás és elengedés után is. Egyszerű, de ha a zárás lelassul, kevés lesz, és azt sem veszi észre, ha nincs tárgy.</li><li><strong>Várakozás jelre:</strong> ez a jobb megoldás. A robot akkor indul, amikor az érzékelő jelez a <strong>digitális bemeneten</strong>. Kell mellé <strong>időkorlát</strong>, különben hiányzó tárgynál örökké várna.</li></ul>" +
          table(["Érzékelő", "Mit jelez?", "Mit nem?"], [["<strong>véghelyzet</strong>", "a pofák elérték a nyitott vagy a zárt véget", "magában nem bizonyítja, hogy van tárgy a pofák között"], ["<strong>megfogott tárgy</strong>", "a pofák tárgyra zártak", "azt nem, hogy elég erős-e a szorítás"], ["<strong>vákuumszint</strong>", "a korong alatt elég alacsony a nyomás", "ez csak közvetve utal a tárgyra"]]) +
          "<h3>3. Terhelésváltás</h3><p>A vezérlő a terhelési adatból számolja, mekkora <strong>nyomaték</strong> (forgató hatás) kell a csuklókon. Ezért <strong>emelés előtt</strong> 1,5 kg-ra, elengedés után 0,5 kg-ra váltunk, a hozzá tartozó súlyponttal együtt.</p>" +
          "<p>Ha ez elmarad, a mozgás pontatlan és nyugtalan lesz. Universal Robots karnál <strong>védelmi leállás</strong> (protective stop) is jöhet: a robot magától megáll.</p>" + FIG_SIGNALS +
          "<h3>Mekkora erővel szorítson?</h3><p>Az erő legyen elég a tárgy súlya és a gyorsítás ellen, de ne sértse meg a tárgyat. Csúszós felületnél nagyobb erő kell.</p>" +
          THINK(`A „zárt véghelyzet” érzékelő jelez. Megvan a tárgy?`, `<strong>Éppen ellenkezőleg</strong>, gyanús: ha a pofák teljesen összezárultak, valószínűleg nincs köztük semmi. A „tárgyra zárt” jel kell.`) +
          SAY(`A megfogó vezérlése három lépés: kapcsolás digitális kimenettel, várakozás, terhelésváltás. Hogy melyik jelszint zár, az a bekötéstől függ. Várni lehet fix ideig vagy érzékelő jelére, időkorláttal. Emelés előtt 1,5, elengedés után 0,5 kilogrammra váltunk. Hibás terhelésnél pontatlan a mozgás, és védelmi leállás jöhet.`),
        keyPoints: ["Sorrend: kapcsol, vár, terhelést vált, és csak utána indul.", "Digitális kimenet kapcsol; hogy melyik értéke zár, a bekötéstől függ.", "0,5 s fix várakozás; jobb az érzékelő jele, időkorláttal.", "Emelés előtt 1,5 kg, elengedés után 0,5 kg a beállított teher.", "Hibás terhelésnél pontatlan mozgás és védelmi leállás várható."]
      },

      {
        id: "ciklusido", level: "intenziv", title: "Hogyan farag le fél másodpercet?", src: "G7 R46–R48; G8 R60; G9 U5, U8, U9, U11, U12",
        html: STORY(`7,2 másodperc. A főnök 6,7-et kér. Fél másodperc semmiség? Egy nap alatt <strong>több ezer kör</strong> van, abból órák lesznek. De a sebességet <strong>nem emelheted</strong>. Honnan szedsz el időt?`) +
          "<p>A gyakorlati feladatban a kör <strong>ötször</strong> fut le. Minden kör idejét megmérjük: az elején órát indítunk, a végén leolvassuk. A cél <strong>6,7 s alatt</strong> maradni úgy, hogy a javasolt sebességeket <strong>nem lépjük túl</strong>.</p>" +
          "<h3>Becslés: mi mennyi ideig tart?</h3><p>Tegyük fel, hogy a robot minden pontban megáll. Ha a mozgás eléri a beállított sebességet, az ideje: <strong>út / sebesség + sebesség / gyorsulás</strong>. A második tag a gyorsítás és a fékezés miatt kell.</p>" +
          table(["Mi?", "Számítás", "Idő"], [["egy 100 mm-es egyenes", "100 / 250 + 250 / 1200", "0,61 s"], ["négy ilyen szakasz", "4 · 0,61", "kb. 2,4 s"], ["egy átvitel (a bázis csukló kb. 69°-ot fordul)", "69 / 60 + 60 / 80", "kb. 1,9 s"], ["oda és vissza", "2 · 1,9", "kb. 3,8 s"], ["két várakozás", "2 · 0,5", "1,0 s"], ["<strong>összesen</strong>", "", "<strong>kb. 7,2 s</strong>"]]) +
          "<p>Ez 6,7 s fölött van, tehát hangolni kell. A legnagyobb tétel a csuklómozgás. (A becslésben a kar a lerakás után egyből a felvétel fölé megy vissza, vagyis a 4. lépéssel folytatja. Ha minden körben megáll a Home pontban is, a kör kb. 7,9 s.)</p>" +
          "<h3>Mihez szabad nyúlni?</h3>" +
          table(["Rövidíthető", "Nem hagyható el"], [["átsimítás a megközelítési pontokon: ott nem kell megállni", "a pontos megállás a Pick és a Place pontban"], ["nagyobb gyorsulás, ha a megfogó és a tárgy bírja", "a várakozás és a terhelésváltás megfogás és elengedés után"]]) +
          "<p>Gyakori tévedés, hogy a rövidebb ciklushoz a sebességet kell emelni. Valójában a megállások elhagyása és a nagyobb gyorsulás is időt hoz, a sebességhatár átlépése nélkül.</p><p>Állítgasd az ábrát, amíg a becslés a piros vonal alá nem kerül! A végső szót mindig a valódi roboton mért idő mondja ki.</p>" +
          `<div data-widget></div>` +
          THINK(`Miért nem hagyhatod el a két fél másodperces várakozást? Az pont egy másodperc!`, `Mert akkor a megfogó még nem zárt be, és a tárgy ott marad. Jelre várással viszont <strong>csak annyit vársz, amennyi tényleg kell</strong>.`) +
          SAY(`A cél öt kör, egyenként 6,7 másodperc alatt, a sebességhatárok túllépése nélkül. Megállásokkal a becslés kb. 7,2 másodperc: 2,4 az egyenes szakaszok, 3,8 a két átvitel, 1 a várakozás. Rövidíteni átsimítással és nagyobb gyorsulással lehet. A várakozás és a terhelésváltás nem hagyható el.`),
        widget: timeWidget,
        keyPoints: ["Cél: öt kör, mindegyik 6,7 s alatt, a sebességhatárok túllépése nélkül.", "Becslés megállásokkal: 2,4 + 3,8 + 1,0 = kb. 7,2 s.", "Rövidíteni átsimítással és nagyobb gyorsulással lehet.", "A várakozás és a terhelésváltás nem hagyható el."]
      },
      {
        id: "erinteses-felvetel", level: "intenziv", title: "Tapogatózva: felvétel érintéssel", src: "G9 U13–U18",
        html: STORY(`Sötétben leveszel egy palacsintát a kupac tetejéről. Nem tudod, milyen magas a kupac. Mit csinálsz? <strong>Lassan leereszted a kezed, amíg hozzá nem ér.</strong> A robot is tud ilyet.`) +
          "<p>Az első feladatban pontosan tudtuk, milyen magasan van a tárgy. Mi van, ha <strong>egy rakatból</strong> veszünk el darabokat, és a rakat teteje körről körre lejjebb kerül? A második gyakorlati feladatban a robot <strong>érintéssel</strong> keresi meg a magasságot.</p>" +
          "<h3>Két új fogalom</h3><ul><li><strong>Érintésérzékelés:</strong> a robot lassan ereszkedik, és figyeli a rá ható erőt. Amikor az megváltozik, hozzáért valamihez.</li><li><strong>Relatív mozgás:</strong> onnan mérjük, ahol a kar éppen áll („innen 60 mm-t fel”). Az <strong>abszolút pont</strong> ezzel szemben mindig ugyanaz a hely a keretben.</li></ul>" +
          "<p>A kiinduló pont (HomePose) a Base keretben: x = 210, y = −600, z = −300 mm, az irány [0; 3,142; 0]. A negatív z azt jelenti, hogy a pont lejjebb van, mint a bázis origója.</p>" +
          "<h3>Egy kör lépései</h3><ol><li>MoveJ a HomePose-ba.</li><li>Lineárisan lefelé (Base Z−) <strong>érintkezésig</strong>.</li><li><strong>5 mm</strong> fel.</li><li>A megfogó nyit.</li><li><strong>15 mm</strong> le.</li><li>A megfogó zár.</li><li>A terhelés módosítása.</li><li>0,5 s várakozás.</li><li><strong>60 mm</strong> fel.</li><li><strong>200 mm</strong> X− irányba.</li><li>Lineárisan lefelé <strong>érintkezésig</strong>.</li><li><strong>2 mm</strong> fel.</li><li>A megfogó nyit.</li><li>A terhelés módosítása.</li><li>0,5 s várakozás.</li><li><strong>60 mm</strong> fel.</li><li>Ismétlés az 1. lépéstől, amíg a TCP 95 mm-re nem kerül a HomePose alá.</li></ol>" +
          "<h3>Miért pont így?</h3><ul><li><strong>5 fel, 15 le:</strong> zárt pofákkal tapintjuk ki a tárgy tetejét. Emelünk, hogy nyitáskor a pofák ne súrlódjanak rajta. Végül a pofák 15 − 5 = <strong>10 mm-rel</strong> az érintkezési magasság alatt fognak. (Az előző kör végén a megfogó nyitva maradt, ezért az új tapintás előtt be kell zárni.)</li><li><strong>2 mm fel:</strong> lerakáskor a vitt tárgy ér hozzá az asztalhoz vagy az előző darabhoz. A kis emelés oldja a nyomást, elengedéskor a tárgy legfeljebb ennyit esik.</li><li><strong>Terhelés, majd várakozás:</strong> itt a sorrend az első feladathoz képest fordított. Mindkét sorrend jó. A lényeg, hogy a terhelés beállítása és a várakozás is megtörténjen a továbbindulás előtt.</li></ul>" +
          "<h3>Mikor áll meg a ciklus?</h3><p>A robot minden új kör előtt <strong>visszatér a HomePose-ba</strong>. Így a felvétel mindig ugyanabban az x, y helyzetben történik, a lerakás pedig ettől 200 mm-re, X− irányban. Csak az érintkezés magassága változik: a felvételi rakat fogy, a lerakási nő.</p>" +
          "<p>A ciklus addig ismétlődik, amíg a TCP Base Z− irányban <strong>95 mm-re</strong> nem kerül a HomePose alá. A feltétel tehát <strong>helyzethez</strong> kötött, nem darabszámhoz. A gyakorlatban ez azt jelenti, hogy a rakat elfogyott.</p>" +
          "<h3>Mire figyelj?</h3><ul><li>Lassú közelítés és <strong>helyes terhelési adat</strong> kell. A robot az erőhatás változásából következtet az érintésre, ezért rossz teherrel hamis vagy késői lehet a jel.</li><li>Kell egy <strong>legnagyobb út</strong> is arra az esetre, ha a robot nem ér hozzá semmihez.</li></ul>" +
          `<div data-widget></div>` +
          THINK(`Elfogyott a rakat, és nincs megadva legnagyobb út. Mi történik?`, `A robot csak ereszkedik, ereszkedik, míg az <strong>asztalhoz</strong> nem ér, és azt hiszi, az a tárgy. Megpróbálja megfogni az asztalt.`) +
          SAY(`Ha a tárgy magassága nem ismert, a robot érintéssel keresi meg: lassan ereszkedik, és figyeli a rá ható erőt. Az érintés után relatív mozgásokkal dolgozik: 5 milliméter fel, nyit, 15 le, zár. Minden kör a HomePose-ból indul, és addig ismétlődik, amíg a TCP 95 milliméterrel alá nem kerül.`),
        widget: touchWidget,
        keyPoints: ["Érintéssel nem kell előre pontosan tudni a rakat magasságát.", "5 mm fel, nyit, 15 mm le: a pofák 10 mm-rel az érintkezési magasság alatt fognak.", "Minden kör a HomePose-ból indul; csak az érintkezés magassága változik.", "Vége: a TCP 95 mm-rel a HomePose alatt van, vagyis a feltétel helyzethez kötött.", "Lassú közelítés, helyes terhelési adat és legnagyobb út kell hozzá."]
      },
      {
        id: "palettazas", level: "intenziv", title: "Négy sarokból tizenkét hely", src: "G9 U19–U23",
        html: STORY(`Süteményt raksz tepsire, négyszer három darabot. Megméred mind a tizenkettő helyét? Dehogy. Kiteszed a <strong>négy sarkot</strong>, a többit egyenletesen közé. A robot is így dolgozik.`) +
          LOOP("grid", `Felülnézet. A négy sarok ismert, a többi helyet a vezérlő számolja.`) +
          "<p><strong>Palettázás:</strong> sok darabot rakunk le szabályos rendben. A harmadik gyakorlati feladatban 4 · 3 = <strong>12 hely</strong> van egy rétegben. Nem kell mindet betanítani: elég a <strong>négy sarok</strong>, a többit a vezérlő kiszámolja.</p><p>A megfogó a HomePose-ban és minden helyen függőlegesen lefelé néz, az irány [0; 3,142; 0].</p>" +
          "<h3>1. A darab felvétele: csak a bázis csukló fordul</h3><p>A HomePose (−200; −400; 400), a Pick Approach (375; −243; 400). A két pont között <strong>csak a Base csukló</strong>, vagyis a kar legalsó, függőleges tengelyű csuklója fordul el, −10°-os állásba. A többi csukló nem mozdul, ezért két dolog nem változik: a <strong>magasság</strong> (400 mm) és a <strong>távolság a kar függőleges forgástengelyétől</strong>. A megfogó is ugyanannyit fordul, de végig lefelé néz.</p><p>A −10° a csukló szöge, nem az az irány, amerre felülnézetben a TCP áll (az kb. −33°). A kettő azért más, mert a kar oldalirányban eltolva ül a forgástengely mellett.</p>" + fig3("base", FIG_ARC) +
          "<p>A Pick pont ugyanitt van, csak z = 200 mm-en. A robot lemegy érte, visszatér a Pick Approach-ba, és indul a palettázás.</p>" +
          "<h3>2. A rács (Grid Pattern)</h3><p>A Universal Robots palettázó programrészében ezeket kell megadni:</p>" +
          table(["Név", "Jelentése", "Érték"], [["Object Height", "a tárgy magassága", "100 mm"], ["Rows, Columns", "sorok és oszlopok száma", "4 és 3"], ["CornerItem_1", "1. sarok (x; y)", "−200; −400"], ["CornerItem_2", "2. sarok", "−200; −800"], ["CornerItem_3", "3. sarok", "100; −800"], ["CornerItem_4", "4. sarok", "100; −400"], ["At Each Item", "a minden darabnál ismétlődő mozgások", "Approach, lerakás, Exit"]]) +
          "<p>A sarkokon körbe haladunk, mindegyik z = 100 mm-en van.</p><ul><li>A négy sarok 300 mm-es (x) és 400 mm-es (y) oldalú téglalapot ad.</li><li>A 300 mm-es oldalon <strong>4</strong>, a 400 mm-esen <strong>3</strong> darab van.</li></ul><div class='eq' role='math' aria-label='osztásköz egyenlő oldalhossz, osztva: darabszám mínusz 1'>osztásköz = <span class='fr'><span>oldalhossz</span><span>darabszám − 1</span></span></div><ul class='eq-parts'><li><strong>osztásköz</strong>: két szomszédos hely távolsága</li><li><strong>oldalhossz</strong>: a két szélső hely távolsága</li><li><strong>darabszám − 1</strong>: a közök száma: 4 darab között csak 3 köz van</li></ul><p>x mentén 300 / 3 = <strong>100 mm</strong>, y mentén 400 / 2 = <strong>200 mm</strong>.</p>" +
          "<p>Gyakori tévedés, hogy az oldalt a darabszámmal kell osztani. Valójában a közök számával osztunk, az pedig eggyel kevesebb.</p>" +
          "<h3>3. Minden darabnál ugyanaz</h3><p>A megközelítés (Approach) és az eltávolodás (Exit) z = <strong>250 mm</strong>, a lerakás z = <strong>100 mm</strong>. A megközelítési pont tehát 150 mm-rel van a hely fölött. Ezt elég <strong>egy</strong> darabnál megadni, a vezérlő helyről helyre eltolja.</p>" +
          "<p><strong>Új réteg:</strong> a tárgy magassága 100 mm, ezért rétegenként ennyivel nő a z.</p>" +
          `<div data-widget></div>` +
          THINK(`500 mm-es oldalra 6 darabot teszel. Mekkora az osztásköz?`, `6 darab között <strong>5 köz</strong> van: 500 / 5 = <strong>100 mm</strong>. Mint a kerítés: mindig eggyel több az oszlop, mint a köz.`) +
          SAY(`Palettázásnál négy sarkot adunk meg, a többi helyet a vezérlő számolja. Az osztásköz az oldalhossz osztva a darabszám mínusz eggyel. A példában 4-szer 3, vagyis 12 hely van, 100 és 200 milliméteres közökkel. A megközelítést egyetlen darabnál adjuk meg, új rétegnél a z a tárgy magasságával nő.`),
        widget: palletWidget,
        keyPoints: ["Négy sarok megadása elég, a többi helyet a vezérlő számolja.", "Osztásköz = oldalhossz / (darabszám − 1): itt 100 mm és 200 mm.", "4 · 3 = 12 hely; megközelítés és eltávolodás z = 250 mm, lerakás z = 100 mm.", "Ha csak a bázis csukló fordul, a magasság és a sugár nem változik.", "Új rétegnél a z a tárgy magasságával nő."]
      },
      {
        id: "biztonsag", level: "intenziv", title: "A három védelmi kör", src: "A4 (H17); G3 R24; G8 R64–R66, R77; G9 U6, U24",
        html: STORY(`Gondolj egy várra: <strong>fal, őrség, páncélszoba</strong>. Ha az egyiken átjut a baj, ott a következő. A robotcellánál a cella, a program és a megfogó ez a három kör.`) +
          "<h3>1. A cella biztonsága</h3><ul><li><strong>Kerítés és ajtókapcsoló:</strong> ha nyílik az ajtó, a robot megáll.</li><li><strong>Fényfüggöny:</strong> fénysugarak sora; ha valami megszakítja, a robot megáll. <strong>Lézerszkenner:</strong> lézerfénnyel figyeli a robot körüli területet.</li><li><strong>Vészleállító:</strong> jól elérhető helyen. Ez a többi védelem mellé kell, nem helyettük.</li></ul>" +
          "<p><strong>Kollaboratív robot</strong> (emberrel közös térben dolgozó robot): erő- és sebességkorlát, valamint ütközésérzékelés védi az embert. A megengedett sebességet a <strong>kockázatértékelés</strong>, vagyis a veszélyek előzetes felmérése adja. Itt a megfogónak és a tárgynak is veszélytelennek kell lennie: egy éles lemezt vivő robot kis erővel is sérülést okozhat.</p>" +
          "<h3>2. A program biztonsága</h3><ul><li><strong>Ütközésmentes köztes pontok</strong> az akadályok körül.</li><li><strong>Munkatér-korlátozás:</strong> a robot csak a kijelölt területen mozoghat.</li><li><strong>Biztonságos alaphelyzet</strong>, ahonnan szabad az út.</li><li><strong>Hibakezelés</strong> és időkorlátok.</li></ul>" +
          "<h3>3. A megfogó biztonsága</h3><p>Energiakimaradáskor se ejtse el a tárgyat:</p>" +
          table(["Megoldás", "Hogyan segít?"], [["<strong>önzáró</strong> megfogó", "energia nélkül a pofák nem tudják visszanyomni a hajtást"], ["<strong>rugóval záró</strong> megfogó", "a rugó szorít, a nyitáshoz kell energia"], ["<strong>visszacsapó szelep</strong>", "nem engedi vissza a sűrített levegőt a vezetékbe, így a nyomás egy ideig megmarad"], ["<strong>vákuumtartály</strong>", "tartalék vákuum, amely egy ideig még tart"]]) +
          "<p>A szivárgás miatt a két utolsó csak korlátozott ideig tart meg. A felemelt tárgy alatt egyik megoldásnál sem tartózkodhat senki.</p>" +
          "<h3>A program kipróbálása lépésről lépésre</h3><ol><li><strong>Kézi üzemben, csökkentett sebességgel</strong> (a TCP legfeljebb 250 mm/s), az engedélyező gombot nyomva tartva. Ha elengedjük, a robot megáll.</li><li><strong>Léptetve:</strong> egyszerre egy utasítás. Minden pontnál megnézzük, jó helyen és jó irányban áll-e a megfogó.</li><li><strong>Először tárgy nélkül.</strong> Ilyenkor a beállított teher végig az üres megfogóé (0,5 kg) maradjon, mert a kar valóban csak ennyit visz. Ha a program tárgyjelet is figyel, tárgy nélkül megállna. Ezt a jelet ezért kézi üzemben kézzel adjuk meg (szimuláljuk).</li><li><strong>A tárgyas próba előtt</strong> kapcsoljuk ki a szimulációt, és állítsuk vissza a terhelésváltást.</li><li><strong>Utána tárggyal</strong>, még mindig lassan: megfogás, terhelésváltás, lerakás.</li><li><strong>Végül automata üzemben</strong> (a program magától fut), zárt védőtérrel (kollaboratív alkalmazásnál a kockázatértékelés szerinti védelemmel).</li></ol>" +
          THINK(`Vákuumos megfogó üveglapot visz, elmegy az áram. Mi menti meg az üveget, és meddig?`, `A <strong>vákuumtartály</strong> és a visszacsapó szelep, de csak <strong>egy ideig</strong>, mert szivárog. Alatta ilyenkor sem állhat senki.`) +
          SAY(`A cellát kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner és vészleállító védi, kollaboratív robotnál erő- és sebességkorlát. A programot kézi üzemben, legfeljebb 250 milliméter per szekundummal, léptetve, először tárgy nélkül próbáljuk. A megfogó legyen önzáró vagy rugóval záró, vagy legyen szelepe, vákuumtartálya.`),
        keyPoints: ["Cella: kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító; kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés.", "Program: próba kézi üzemben, csökkentett sebességgel, léptetve, először tárgy nélkül.", "Megfogó: önzáró vagy rugóval záró, visszacsapó szelep, vákuumtartály.", "Kézi, csökkentett sebességű üzem: a TCP legfeljebb 250 mm/s, engedélyező gombbal."]
      },
      {
        id: "hibakezeles", level: "intenziv", title: "A jó program kételkedik", src: "G8 R54, R60, R63, R66; G9 U8, U10",
        html: STORY(`A tizenhat lépés a <strong>szerencsés nap</strong>. És ha nincs ott a tárgy? Ha útközben leesett? A rossz program vidáman folytatja. A jó program megáll, és megkérdezi: „Biztos?”`) +
          `<h3>A négy tipikus baj</h3>` +
          "<p>A 16 lépés a szerencsés eset: a fix 0,5 s várakozás nem veszi észre, ha valami hiányzik. A jó program minden bizonytalan ponton ellenőriz, és hibánál <strong>nem megy tovább</strong>. Ehhez érzékelők kellenek. Négy tipikus baj van:</p><ul><li><strong>Nincs tárgy</strong> a felvételi helyen.</li><li><strong>Foglalt</strong> a lerakóhely.</li><li><strong>Leesett</strong> a tárgy útközben.</li><li><strong>Nem jön meg a várt jel</strong> (időtúllépés).</li></ul>" + FIG_FLOW +
          "<h3>Négy szabály</h3><ol><li><strong>Indulás előtt</strong> egy-egy bemenet jelezze, hogy van tárgy, és hogy szabad a lerakóhely.</li><li><strong>Minden várakozásnak legyen időkorlátja.</strong></li><li><strong>Az újrapróbálás véges számú legyen</strong>, utána álljon meg a robot, és jelezzen hibát.</li><li><strong>Hiba után ne induljon vakon.</strong> A kezelő nézze meg, hol a tárgy és hol a kar, és csak azután indítsa újra a programot.</li></ol>" +
          "<h3>Te mit tennél?</h3><p>Hat helyzet, mindegyikben három lehetőség.</p>" +
          `<div data-widget></div>` +
          THINK(`Miért nem jó, ha a robot örökké újrapróbálja a felvételt?`, `Mert ha tényleg elfogyott a tárgy, <strong>estig próbálkozna</strong>, és senki sem tudna róla. Két-három kísérlet, aztán álljon meg, és szóljon.`) +
          SAY(`Négy tipikus hiba van: nincs tárgy, foglalt a lerakóhely, útközben leesett a tárgy, vagy nem jön meg a várt jel. Négy szabály: indulás előtt ellenőrzés, minden várakozásnak időkorlát, véges számú újrapróbálás, és hiba után nincs vakon indulás.`),
        widget: whatIfWidget,
        keyPoints: ["Ha nincs tárgyjel, a robot ne menjen tovább: ismételjen, vagy álljon meg hibajelzéssel.", "Minden várakozásnak legyen időkorlátja.", "Indulás előtt: van tárgy, és szabad a lerakóhely.", "Átvitel közben is figyeljük a tárgyjelet."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "G3 R24; G6 R73; G8 R51–R66, R77; G9 U1–U24",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a mosogatógépre: <strong>mi ez, milyen nehéz, honnan mérünk</strong> (előkészítés) → <strong>öt hely</strong> (pozíciók) → <strong>fölülről, egyenesen</strong> (megközelítés) → <strong>kapcsol, vár, terhet vált</strong> (megfogó) → <strong>a hatos kétszer</strong> (a program) → <strong>és ha elromlik?</strong> (biztonság).`) +
          "<p>Mondd végig hangosan, és rajzold le közben a két ábrát. A rajzolással együtt körülbelül 8–10 perc. A példa végig a gyakorlati feladat.</p>" +
          "<h3>1. Az ipari robottal megvalósított pick-and-place feladat programozásának lépései</h3><p><strong>Feladat:</strong> a robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre. A példában ezt ötször ismétli, és egy kör 6,7 s alatt legyen.</p>" +
          "<p><strong>Előkészítés:</strong> a feladat elemzése, a megfogó kiválasztása (mechanikus, vákuumos, mágneses, lágy), a TCP (100 mm-re a végperemtől), a két terhelési adat (üresen 0,5 kg, tárggyal 1,5 kg, súlyponttal), a keret (Base).</p>" +
          "<p><strong>A program 16 lépése:</strong></p><ul><li><strong>1–3. Felkészülés:</strong> nyitva van-e a megfogó; terhelés: üres; Home.</li><li><strong>4–9. Felvétel:</strong> csuklómozgás a Pick Approach-ba; lineárisan le a Pick pontba; zár; vár; terhelés: tárggyal; lineárisan fel.</li><li><strong>10–15. Lerakás:</strong> csuklómozgás a Place Approach-ba; lineárisan le a Place pontba; nyit; vár; terhelés: üres; lineárisan fel.</li><li><strong>16. Ismétlés.</strong></li></ul>" +
          "<h3>2. A robotpozíciók meghatározása</h3><p><strong>Első rajz:</strong> az öt pont és a mozgástípusok.</p>" + FIG_POINTS2 +
          "<ul><li><strong>Póz:</strong> hat szám, x, y, z és rx, ry, rz. Az utóbbi három forgásvektor: iránya a tengely, hossza a szög. A [3,142; 0; 0] fél fordulat az X körül, a szerszám lefelé néz.</li><li><strong>Megadás:</strong> betanítással, számítással vagy kamerával.</li><li><strong>Eltolás:</strong> a megközelítési pont Base keretben Z +100 mm, szerszámkeretben −100 mm, mert ott a Z a tárgy felé mutat. A keret eltévesztése ütközést okoz.</li><li><strong>Sok hely:</strong> palettánál négy sarokból számol a vezérlő, osztásköz = oldalhossz / (darabszám − 1).</li></ul>" +
          "<h3>3. Megközelítési és eltávolodási mozgások</h3><ul><li><strong>Lineáris (MoveL),</strong> mert a pálya kiszámítható: a megfogó nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédba, és a tárgy egyenesen emelhető ki. 250 mm/s, 1200 mm/s².</li><li><strong>A két hely között csuklómozgás (MoveJ),</strong> mert szabad térben ez a leggyorsabb. 60°/s, 80°/s².</li><li><strong>Átsimítás</strong> 10 mm-rel, csak a megközelítési pontoknál; a Pick és a Place pontban pontos megállás.</li><li><strong>Ciklusidő:</strong> megállásokkal kb. 7,2 s a becslés. Átsimítással és nagyobb gyorsulással megy 6,7 s alá.</li><li><strong>Ismeretlen magasság:</strong> lefelé érintkezésig, 5 mm fel, nyit, 15 mm le, zár.</li></ul>" +
          "<h3>4. A megfogó vezérlése</h3><p><strong>Második rajz:</strong> a megfogó jelsorozata.</p>" + FIG_SIGNALS +
          "<ul><li><strong>Kapcsolás:</strong> digitális kimenettel; hogy melyik értéke zár, a bekötéstől függ.</li><li><strong>Várakozás:</strong> 0,5 s, vagy jobb, ha érzékelő jelez digitális bemeneten, időkorláttal.</li><li><strong>Terhelésváltás:</strong> emelés előtt 1,5 kg, elengedés után 0,5 kg. Ha elmarad: pontatlan mozgás, Universal Robots karnál védelmi leállás.</li><li><strong>Erő:</strong> elég a súly és a gyorsítás ellen, de ne sértse a tárgyat.</li></ul>" +
          "<h3>5. A biztonságos végrehajtás szempontjai</h3><ul><li><strong>Cella:</strong> kerítés, ajtókapcsoló, fényfüggöny vagy lézerszkenner, vészleállító. Kollaboratív robotnál erő- és sebességkorlát, ütközésérzékelés.</li><li><strong>Program:</strong> próba kézi üzemben, csökkentett sebességgel (a TCP legfeljebb 250 mm/s), léptetve, először tárgy nélkül.</li><li><strong>Megfogó:</strong> energiakimaradáskor se ejtse el a tárgyat: önzáró vagy rugóval záró megfogó, visszacsapó szelep, vákuumtartály.</li><li><strong>Hibakezelés:</strong> ha nincs tárgy, ne menjen tovább: ismételjen, vagy álljon meg hibajelzéssel.</li></ul>" +
          "<h3>Zárómondat</h3><p>A jó átrakó program lényege: fölülről, egyenesen a tárgyhoz, indulás csak biztos megfogás és terhelésváltás után, és minden hibára előre kitalált válasz.</p>",
        keyPoints: ["Öt rész a tétel sorrendjében: lépések, pozíciók, megközelítés és eltávolodás, megfogó, biztonság.", "Két rajz: az öt pont a mozgásokkal, és a megfogó jelsorozata.", "Fejből: +100 mm Base-ben, −100 mm szerszámkeretben; 0,5 és 1,5 kg; 10 mm; 0,5 s; 6,7 s."]
      }
    ],

    cards: [
      { level: "alap", q: "Mit jelent a pick-and-place feladat?", a: "A robot felvesz egy tárgyat, átviszi, és leteszi egy másik helyre." },
      { level: "alap", q: "Mondd el egy átrakás menetét nyolc mozdulatban!", a: "Fölé, le, megfog, fel, át, le, elenged, fel." },
      { level: "alap", q: "Melyik öt pont kell egy átrakáshoz?", a: "Home (alaphelyzet), Pick Approach (a felvétel fölött), Pick (felvétel), Place Approach (a lerakás fölött), Place (lerakás)." },
      { level: "alap", q: "Mi a megközelítési pont szerepe?", a: "A tárgy fölötti pont, ahonnan a megfogó egyenesen leereszkedik, és ahová egyenesen visszaemelkedik. Így nem sodor el semmit." },
      { level: "alap", q: "Miért vár a robot a megfogó zárása után?", a: "Mert a pofáknak idő kell, amíg rázárnak a tárgyra. Ha túl hamar indul, a tárgy ott marad vagy kiesik." },
      { level: "alap", q: "Mit jelent a TCP egy megfogónál?", a: "A szerszám munkapontja, itt a két pofa közti pont. A robot ezt viszi a megadott helyre." },
      { level: "alap", q: "Mi védi az embert a robot mellett?", a: "Például kerítés, amelynek ajtaját kinyitva a robot megáll, és vészleállító gomb." },
      { level: "alap", q: "Hogyan próbálunk ki egy új programot?", a: "Lassan, lépésenként, először tárgy nélkül." },

      { level: "halado", q: "Mi az előkészítés öt lépése?", a: "A feladat elemzése, a megfogó kiválasztása, a TCP beállítása, a terhelési adatok beállítása, a keret kiválasztása." },
      { level: "halado", q: "Mit jelent a [0; 0; 100; 0; 0; 0] TCP-beállítás?", a: "A TCP a végperemtől 100 mm-re van a szerszám Z tengelye mentén, és nincs elfordítva." },
      { level: "halado", q: "Milyen két terhelési adat kell a gyakorlati feladatban?", a: "Üres megfogó: 0,5 kg, súlypont 50 mm-re a peremtől. Megfogó + tárgy: 1,5 kg, súlypont 100 mm-re." },
      { level: "halado", q: "Mi a póz (Pose)?", a: "A TCP helye és iránya hat számmal: x, y, z (mm) és rx, ry, rz (radián)." },
      { level: "halado", q: "Mit mond meg a forgásvektor iránya és hossza?", a: "Az iránya a forgástengely, a hossza a szög radiánban. Példa: [3,142; 0; 0] = 180° az X tengely körül." },
      { level: "halado", q: "Hogyan adod meg a 100 mm-rel magasabb megközelítési pontot a két keretben?", a: "Base keretben Z +100 mm, szerszámkeretben Z −100 mm, mert ott a Z a tárgy felé mutat." },
      { level: "halado", q: "Milyen három módon adhatók meg a robotpozíciók?", a: "Betanítással, számítással (például eltolással) vagy kamerával." },
      { level: "halado", q: "Miért lineáris a megközelítés és az eltávolodás?", a: "Mert a pálya kiszámítható: a megfogó nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédba, és a tárgy egyenesen emelhető ki." },
      { level: "halado", q: "Miért csuklómozgás a két hely között, és mi a feltétele?", a: "Szabad térben a pálya alakja mellékes, és adott csuklósebesség- és gyorsuláshatárok mellett két pont között ez a leggyorsabb. Feltétel: a TCP tényleges útja szabad, és a kar sem ütközik." },
      { level: "halado", q: "Mi a felvétel hat lépése a Home után?", a: "MoveJ: Pick Approach; MoveL: Pick; zár; vár; terhelés: tárggyal; MoveL: vissza a Pick Approach-ba." },
      { level: "halado", q: "Milyen javasolt sebesség és gyorsulás tartozik a két mozgáshoz?", a: "MoveJ: 60°/s és 80°/s². MoveL: 250 mm/s és 1200 mm/s²." },
      { level: "halado", q: "Hol van átsimítás, és hol kell pontos megállás?", a: "Átsimítás 10 mm-rel csak a két megközelítési pontnál. Pontos megállás a Pick és a Place pontban." },
      { level: "halado", q: "Milyen három lépésből áll a megfogó vezérlése?", a: "Kapcsolás digitális kimenettel, várakozás (0,5 s vagy érzékelő jele), terhelésváltás." },
      { level: "halado", q: "Miért jobb jelre várni, mint fix ideig?", a: "A fix idő kevés lehet, ha lassul a zárás, és nem veszi észre a hiányzó tárgyat. A jelre váráshoz időkorlát is kell." },
      { level: "halado", q: "Mi történik hibás terhelési adatnál?", a: "Pontatlan, nyugtalan mozgás. Universal Robots karnál védelmi leállás (protective stop) is jöhet." },

      { level: "intenziv", q: "Mi a ciklusidő-cél a gyakorlati feladatban?", a: "Öt kör, mindegyik 6,7 s alatt, a javasolt sebességhatárok túllépése nélkül." },
      { level: "intenziv", q: "Hogyan becsülöd meg a ciklusidőt, ha minden pontban megáll a robot?", a: "Négy egyenes szakasz kb. 2,4 s, két átvitel kb. 3,8 s, két várakozás 1,0 s: összesen kb. 7,2 s." },
      { level: "intenziv", q: "Mivel rövidíthető a ciklus a sebesség emelése nélkül?", a: "Átsimítással a megközelítési pontokon, és nagyobb gyorsulással, ha a megfogó és a tárgy bírja." },
      { level: "intenziv", q: "Miért jó az érintéses felvétel?", a: "Nem kell előre pontosan tudni a tárgy vagy a rakat magasságát: a robot érintkezésig ereszkedik." },
      { level: "intenziv", q: "Miért van az érintés után 5 mm fel és 15 mm le?", a: "Fel azért, hogy a pofák nyitáskor ne súrlódjanak a tárgyon. Utána 15 − 5 = 10 mm-rel az érintkezési magasság alatt fognak." },
      { level: "intenziv", q: "Mikor áll le az érintéses ciklus?", a: "Amikor a TCP Base Z− irányban 95 mm-re van a HomePose alatt. A feltétel helyzethez kötött: azt jelenti, hogy a rakat elfogyott." },
      { level: "intenziv", q: "Mi a különbség a relatív mozgás és az abszolút pont között?", a: "A relatív mozgás az aktuális helytől mér, ezért a kiindulással együtt eltolódik. Az abszolút pont mindig ugyanaz a hely a keretben." },
      { level: "intenziv", q: "Hogyan számolod az osztásközt a palettán?", a: "Oldalhossz / (darabszám − 1). Itt 300 / 3 = 100 mm és 400 / 2 = 200 mm." },
      { level: "intenziv", q: "Mi nem változik, ha csak a bázis csukló fordul?", a: "A TCP magassága és a kar függőleges forgástengelyétől mért távolsága. A szerszám iránya viszont együtt fordul a karral." },
      { level: "intenziv", q: "Mit tesz a jó program, ha nem jön tárgyjel?", a: "Az időkorlát után nem megy tovább: véges számban újrapróbálja, majd megáll hibajelzéssel." },
      { level: "intenziv", q: "Milyen sorrendben próbálod ki a programot?", a: "Kézi üzemben, csökkentett sebességgel (a TCP legfeljebb 250 mm/s), léptetve, először tárgy nélkül, utána tárggyal, végül automata üzemben zárt védőtérrel." },
      { level: "intenziv", q: "Hogyan érhető el, hogy energiakimaradáskor ne essen le a tárgy?", a: "Önzáró vagy rugóval záró megfogóval, visszacsapó szeleppel, vákuumtartállyal. Az utóbbi kettő csak korlátozott ideig tart." }
    ],

    quiz: [
      { level: "alap", q: "Mit csinál a robot közvetlenül azután, hogy a pofák biztosan tartják a tárgyat, és a terhelés is frissült?", options: ["oldalra indul a lerakóhely felé", "egyenesen felemeli a tárgyat", "visszatér az alaphelyzetbe", "még lejjebb ereszkedik vele"], answer: 1, explain: "Megfogás után egyenesen fel kell emelkedni. Ha rögtön oldalra indulna, a tárgy fellökhetné a szomszédait." },
      { level: "alap", q: "Az alaphelyzetből indulva hová viszi a robot először a megfogót?", options: ["a tárgy mellé, az asztal szintjére", "a lerakási hely fölötti pontba", "az alaphelyzet alá, a robot talpához", "a tárgy fölé, a megközelítési pontba"], answer: 3, explain: "A megközelítési pont a tárgy fölött van. Innen a megfogó egyenesen ereszkedhet le." },
      { level: "alap", q: "A robot a zárás indításakor azonnal emelni kezd. Mi várható?", options: ["a tárgy ott marad vagy kicsúszik", "a pofák gyorsabban zárnak össze", "a megfogó erősebben szorítja a tárgyat", "a kar visszatér a felvételi pontra"], answer: 0, explain: "A pofáknak idő kell a záráshoz. Ha a robot nem vár, a tárgyat még nem fogják, amikor elindul." },
      { level: "alap", q: "Hogyan célszerű egy frissen megírt programot először lefuttatni?", options: ["teljes sebességgel, tárggyal", "lassan, egyben, tárggyal", "lassan, lépésenként, tárgy nélkül", "teljes sebességgel, tárgy nélkül"], answer: 2, explain: "Lassan és lépésenként van idő megállni, ha egy pont rossz helyen van, és tárgy nélkül kisebb a kár." },
      { level: "alap", q: "Milyen mozgás való a két asztal közé, ha szabad a tér?", options: ["lassú lineáris mozgás", "gyors csuklómozgás", "lassú csuklómozgás, leeresztve", "lineáris mozgás, az asztal szintjén"], answer: 1, explain: "Szabad térben az út alakja mellékes, itt a gyorsaság számít. Az egyenes mozgás a tárgy közelébe való." },

      { level: "halado", q: "Az üres megfogó 0,5 kg, a megfogó a tárggyal együtt 1,5 kg. Mekkora terhet kell beállítani közvetlenül az emelés előtt?", options: ["0,5 kg-ot", "1,0 kg-ot", "2,0 kg-ot", "1,5 kg-ot"], answer: 3, explain: "A kar a megfogót és a tárgyat együtt emeli, ez 1,5 kg. Az 1,0 kg csak a tárgy tömege." },
      { level: "halado", q: "A Pick pont z = 78 mm a Base keretben, a szerszám Z tengelye a tárgy felé mutat. Melyik adja a 100 mm-rel magasabb megközelítési pontot?", options: ["szerszámkeretben Z −100 mm", "szerszámkeretben Z +100 mm", "Base keretben Z −100 mm", "Base keretben z = 100 mm"], answer: 0, explain: "A szerszám Z tengelye a tárgy felé mutat, ezért a hátrálás mínusz irány. Base keretben ugyanez a pont z = 78 + 100 = 178 mm." },
      { level: "halado", q: "Universal Robots karnál a szerszám iránya [3,142; 0; 0]. Mit jelent ez?", options: ["180°-os fordulatot a Z tengely körül", "3,142°-os fordulatot az X tengely körül", "180°-os fordulatot az X tengely körül", "3,142 mm-es eltolást az X tengely mentén"], answer: 2, explain: "A forgásvektor az X tengely irányába mutat, a hossza 3,142 radián, ez 180°. A szerszám ettől lefelé néz." },
      { level: "halado", q: "Melyik lépés következik közvetlenül azután, hogy a megfogó megkapta a zárás parancsát?", options: ["felemelkedés a megközelítési pontba", "várakozás a megadott ideig", "csuklómozgás a lerakóhely fölé", "visszatérés a Home pontba"], answer: 1, explain: "A pofák nem azonnal zárnak. Várakozás és terhelésváltás után jöhet az emelés." },
      { level: "halado", q: "Hol használunk 10 mm-es átsimítást a gyakorlati feladatban?", options: ["a felvételi és a lerakási pontban", "a program minden pontjában", "csak a lerakási pontban", "a megközelítési pontoknál"], answer: 3, explain: "A megközelítési pontokon a robot csak áthalad. A felvételi és a lerakási pontban pontosan meg kell állnia, mert ott kapcsol a megfogó." },
      { level: "halado", q: "A program elengedés után nem vált vissza az üres megfogó adataira. Mi a baj?", options: ["a TCP helye megváltozik a pofák között", "a megfogó a következő körben nem nyit ki", "a vezérlő a valóságosnál nagyobb teherrel számol", "a Base keret elmozdul az asztalhoz képest"], answer: 2, explain: "A tárgy már az asztalon van, de a vezérlő még hozzászámolja a tömegét. Emiatt pontatlan lehet a mozgás, vagy védelmi leállás jöhet." },
      { level: "halado", q: "A megfogó zárása 0,4 s-ról 0,9 s-ra lassult, a program fixen 0,5 s-ot vár. Melyik javítás működik akkor is, ha a zárás tovább lassul?", options: ["várakozás a tárgyjelre, időkorláttal", "a fix várakozás növelése 0,9 s-ra", "a megközelítési pont magasabbra tétele", "az emelés gyorsulásának csökkentése"], answer: 0, explain: "A jelre váró robot magától tovább vár, ha lassabb a zárás. A 0,9 s-os fix idő az első további lassulásnál már kevés lenne." },
      { level: "halado", q: "Mit tudunk biztosan, ha csak a megfogó zárt véghelyzet-érzékelője jelez?", options: ["a megfogóerő elég az emeléshez", "a pofák között ott van a tárgy", "a pofák egészen összecsukódtak", "a tárgy a két pofa közepén áll"], answer: 2, explain: "A véghelyzet-érzékelő csak a pofák helyzetéről szól. Ha egészen összezártak, éppen hogy nincs köztük tárgy." },
      { level: "halado", q: "Miért emelkedik egyenesen a megfogó a lerakás után is, mielőtt oldalra indul?", options: ["hogy a vezérlő újramérje a TCP helyét", "hogy a pofák ne lökjék fel a letett tárgyat", "hogy a tárgyjel újra megjelenjen", "hogy rövidebb út maradjon a következőig"], answer: 1, explain: "A nyitott pofák még a tárgy két oldalán vannak. Oldalra indulva fellöknék azt, amit éppen letettek." },

      { level: "intenziv", q: "A ciklusidő becslése 7,2 s, a cél 6,7 s alatt van. Melyik változtatás segít szabályosan?", options: ["átsimítás a megközelítési pontoknál", "a várakozások elhagyása a megfogónál", "átsimítás a felvételi ponton", "MoveL sebesség 400 mm/s-ra emelve"], answer: 0, explain: "A megközelítési ponton nem kell megállni, ezzel idő nyerhető. A 400 mm/s átlépné a 250 mm/s-os határt, a többi pedig rosszul megfogott tárgyhoz vezethet." },
      { level: "intenziv", q: "Az érintkezési ponttól a robot 5 mm-t fel, majd 15 mm-t le megy, és zár. Hol fognak a pofák?", options: ["20 mm-rel az érintkezési magasság alatt", "15 mm-rel az érintkezési magasság alatt", "5 mm-rel az érintkezési magasság fölött", "10 mm-rel az érintkezési magasság alatt"], answer: 3, explain: "Mindkét mozgás relatív: 15 − 5 = 10 mm-rel kerülnek a pofák az érintkezés magassága alá." },
      { level: "intenziv", q: "Az érintéses feladatban minden kör a HomePose-ból indul. Mi változik körről körre?", options: ["a felvétel x, y helyzete", "az érintkezés magassága", "az oldalirányú út hossza", "a megfogás utáni emelés"], answer: 1, explain: "A felvételi rakat fogy, a lerakási nő, ezért máshol van érintkezés. A 200 mm-es oldalirányú út és a 60 mm-es emelés minden körben ugyanakkora." },
      { level: "intenziv", q: "Egy 300 mm-es palettaoldalon 4 darab van, az elsőt és az utolsót a két sarok adja. Mekkora az osztásköz?", options: ["75 mm", "60 mm", "100 mm", "150 mm"], answer: 2, explain: "Négy darab között három köz van: 300 / (4 − 1) = 100 mm. A 75 mm akkor jönne ki, ha a darabszámmal osztanánk." },
      { level: "intenziv", q: "Két pont között csak a bázis csukló fordul el. Mi marad ugyanakkora a TCP-nél?", options: ["az x koordináta és a magasság", "a magasság és az y koordináta", "az x és az y koordináta", "a magasság és a kartengelytől mért sugár"], answer: 3, explain: "A TCP a kar függőleges forgástengelye körül, egy vízszintes körön mozog. Az x és az y ezért változik, a magasság és a sugár nem." },
      { level: "intenziv", q: "Átvitel közben megszűnik a tárgyjel. Mi a helyes programozott válasz?", options: ["a robot megáll, és hibát jelez a kezelőnek", "a megfogó nyit, a robot folytatja a ciklust", "a robot a felvételi pontra megy a következőért", "a robot lassabban befejezi a lerakást"], answer: 0, explain: "A tárgy valószínűleg leesett, és útban lehet. Meg kell állni, és meg kell nézni, hol van, mielőtt a robot továbbmegy." }
    ],
    sources: ["docs/forras/NBXRT1HBNF.md: G9 (U1–U24), elsődleges", "docs/forras/NBXRT1HBNF.md: A1, A2, A4, D; G1 (R7–R9), G3 (R18–R24), G4 (R27–R29), G5 (R31, R32, R35, R36), G6 (R38, R39, R73), G7 (R45–R49), G8 (R51–R57, R59–R66, R75–R77)"]
  };
  window.STUDY_TOPICS["20"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
  window.STUDY_TOPICS["20"].cards.forEach(function (c) { c.q = nbf(c.q); c.a = nbf(c.a); });
  window.STUDY_TOPICS["20"].quiz.forEach(function (c) { c.q = nbf(c.q); c.explain = nbf(c.explain); });
})();

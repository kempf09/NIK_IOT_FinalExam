/* Topic 19 – Robotmozgások: csukló, lineáris, kör. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only (A1, A2, G4 R25, R28, G5 R32, G6 R37–R43, G7 R44–R50, R73, R74, G8 R53–R57, G3 R24,
   G9 U2–U12 = Universal Robots exercise, G10 V1–V13 = simulated colour-sorting cell, Delta Electronics arm; never mix the two).
   Conventions: top views with X right, Y up. Two-link arm (R1, R2), links 400 mm each. Angles counter-clockwise positive. Dimensions,
   speeds and limits are example values unless a "Példa" box gives them. */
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
  function row(kids) { return h("div", { class: "t19-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t19-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = nb(fmt(v)); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t19w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t19w *{box-sizing:border-box}" +
    ".t19w .t19-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t19w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t19w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t19w button:disabled{opacity:.45;cursor:default}" +
    ".t19w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t19w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t19w .t19-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t19w .t19-sl b{color:var(--accent)}" +
    ".t19w .t19-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t19w .t19-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t19w .t19-box p{margin:0 0 4px}" +
    ".t19w .t19-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t19w .t19-lab{font-weight:700;margin:10px 0 2px}" +
    ".t19w .t19-ok{color:var(--good);font-weight:700}" +
    ".t19w .t19-no{color:var(--bad);font-weight:700}" +
    ".t19w .t19-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t19w .t19-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t19w .t19-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t19w dl{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:4px 10px;margin:4px 0 8px}" +
    ".t19w .t19-four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}" +
    ".t19w .t19-four button{padding:6px 2px;font-size:14px}" +
    ".t19w .t19-three{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}" +
    ".t19w .t19-three button{padding:6px 2px;font-size:14px}" +
    ".t19w dt{color:var(--muted)}" +
    ".t19w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t19w" });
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
  function EX(inner, title) { return '<div style="border-left:4px solid var(--border);padding:2px 0 2px 12px;margin:14px 0"><h4 style="margin:0 0 6px">Példa: ' + title + "</h4>" + inner + "</div>"; }
  // No-break space between a number and its unit.
  function nb(x) { return x.replace(/(\d) (mm\/s²|mm\/s|mm|cm|°\/s|m|s|%|fok|fokos|fokkal|pont|ponttal)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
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
    p.el = h("div", { class: "t19-four2" }, [bB, bN, bP, bR]);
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
  function dashed(a, b, c) { return FL(xy(a) + " " + xy(b), c, 2, "stroke-dasharray:5 4;"); }

  function svgBox(hh, label) { return sv("svg", { viewBox: "0 0 340 " + hh, role: "img", "aria-label": label }); }
  function picker(ctx, label, list, cls, on) { // [[key, text]]
    var bs = {}, el = h("div", { class: cls, role: "group", "aria-label": label }, list.map(function (t) {
      bs[t[0]] = btn(t[1], function () { touch(ctx); set(t[0]); on(t[0]); }); return bs[t[0]];
    }));
    function set(k) { list.forEach(function (t) { press(bs[t[0]], t[0] === k); }); }
    return { el: el, set: set };
  }
  function live() { return h("div", { class: "t19-box", "aria-live": "polite" }); }
  function say(box, lines) { clear(box); lines.forEach(function (l) { box.appendChild(h("p", { class: l[1] || null, text: l[0] })); }); }

  // ---------------------------------------------------------------- motion models
  var LK = 400;                                                   // both links of the planar arm, mm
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
  function fk(q) { var e = [LK * cs(q[0]), LK * sn(q[0])]; return { e: e, t: plus(e, [cs(q[0] + q[1]), sn(q[0] + q[1])], LK) }; }
  // TCP -> [q1, q2]; side +1: elbow counter-clockwise from the direction of the TCP, -1: the other elbow. null: out of reach
  function ik(p, side) {
    var r = Math.hypot(p[0], p[1]), c = r / (2 * LK); if (c > 1 + 1e-9) return null;
    var hf = Math.acos(Math.min(1, c)) / D2R, d = r < 1e-6 ? 90 : Math.atan2(p[1], p[0]) / D2R;
    return [d + side * hf, -2 * side * hf];
  }
  // Circle through three points: {c, R, a0 (deg), sw (signed sweep, deg), at(f)}; null when (nearly) on one line
  function arc3(p, q, r) {
    var ax = q[0] - p[0], ay = q[1] - p[1], bx = r[0] - p[0], by = r[1] - p[1], D = 2 * (ax * by - ay * bx), m = Math.max(dist(p, q), dist(q, r), dist(p, r));
    if (m < 1e-9 || Math.abs(D) / (2 * m) < 12 || Math.min(dist(p, q), dist(q, r), dist(p, r)) < 1e-9) return null; // smallest height of the triangle under 12 mm
    var A = ax * ax + ay * ay, B = bx * bx + by * by, c = [p[0] + (by * A - ay * B) / D, p[1] + (ax * B - bx * A) / D], R = dist(c, p);
    function an(z) { return Math.atan2(z[1] - c[1], z[0] - c[0]) / D2R; }
    function m360(x) { return ((x % 360) + 360) % 360; }
    var a0 = an(p), sw = m360(an(r) - a0); if (m360(an(q) - a0) > sw) sw -= 360;
    return { c: c, R: R, a0: a0, sw: sw, len: R * Math.abs(sw) * D2R, at: function (f) { return plus(c, [cs(a0 + sw * f), sn(a0 + sw * f)], R); } };
  }
  function helperOf(A, B) { var d = plus(B, A, -1), m = plus(A, d, 0.5), n = [-d[1], d[0]]; if (n[1] < 0) n = [-n[0], -n[1]]; return plus(m, n, 0.1); }
  var JV = 180, JA = 720, TV = 400, TA = 2000;                    // example limits: joints deg/s, deg/s2; TCP mm/s, mm/s2
  // One move of the planar arm. at(t) -> {q, t}
  function move(type, A, B) {
    if (type === "j") {
      var q0 = ik(A, 1), q1 = ik(B, 1), d = [q1[0] - q0[0], q1[1] - q0[1]], P = prof(Math.max(Math.abs(d[0]), Math.abs(d[1]), 1e-6), JV, JA), mx = Math.max(Math.abs(d[0]), Math.abs(d[1]), 1e-6);
      return { T: P.T, at: function (t) { var f = P.at(t)[0] / mx, q = [q0[0] + d[0] * f, q0[1] + d[1] * f]; return { q: q, t: fk(q).t }; } };
    }
    var arc = type === "c" ? arc3(A, helperOf(A, B), B) : null, L = arc ? arc.len : dist(A, B), Q = prof(L, TV, TA);
    return { T: Q.T, at: function (t) { var f = Q.at(t)[0] / L, p = arc ? arc.at(f) : plus(A, plus(B, A, -1), f); return { q: ik(p, 1), t: p }; } };
  }
  function samples(M, n) { var o = [], i; for (i = 0; i <= n; i++) o.push(M.at(M.T * i / n)); return o; }
  function hitAt(M, O, R) { for (var i = 0; i <= 400; i++) if (dist(M.at(M.T * i / 400).t, O) <= R) return i / 400; return null; }

  // Joint speeds needed for a TCP velocity (inverse of the Jacobian), deg/s; null in a singular pose
  function qdot(q, v) {
    var a = q[0], b = q[0] + q[1], D = LK * LK * sn(q[1]);
    if (Math.abs(sn(q[1])) < 1e-7) return null;
    var w1 = (LK * cs(b) * v[0] + LK * sn(b) * v[1]) / D, w2 = (-(LK * cs(a) + LK * cs(b)) * v[0] - (LK * sn(a) + LK * sn(b)) * v[1]) / D;
    return [w1 / D2R, w2 / D2R];
  }
  // Singularity figure. kind "out": towards the stretched pose, "in": past the axis of R1; dl: distance from the singular pose, mm
  var SV = 400;
  function singPath(kind, dl) {
    var A = kind === "out" ? [200, 200] : [-400, dl], B = kind === "out" ? [Math.sqrt((2 * LK - dl) * (2 * LK - dl) - 200 * 200), 200] : [400, dl];
    return { A: A, B: B, T: (B[0] - A[0]) / SV };
  }
  function singAt(kind, dl, type, f) { // f: 0..1 -> {q, w (joint speeds)}
    var S = singPath(kind, dl), side = -1;
    if (type === "l") { var p = plus(S.A, plus(S.B, S.A, -1), f), q = ik(p, side); return { q: q, w: qdot(q, [SV, 0]) }; }
    var q0 = ik(S.A, side), q1 = ik(S.B, side), d = [q1[0] - q0[0], q1[1] - q0[1]], T = S.T, ta = T / 4, pk = 1 / (T - ta), t = f * T; // same time, trapezoid with T/4 ramps
    var k = t < ta ? pk * t * t / (2 * ta) : t <= T - ta ? pk * (t - ta / 2) : 1 - pk * (T - t) * (T - t) / (2 * ta), sp = t < ta ? pk * t / ta : t <= T - ta ? pk : pk * (T - t) / ta;
    return { q: [q0[0] + d[0] * k, q0[1] + d[1] * k], w: [d[0] * sp, d[1] * sp] };
  }

  // Corner P1 -> P2 -> P3, both legs LEG long, right angle. r: distance from P2 where the path leaves the line (0: exact stop); quarter circle in between.
  var LEG = 300, CA = 600;
  function corner(r, v) {
    var vc = r > 0 ? Math.min(v, Math.sqrt(CA * r)) : 0, s = LEG - r, up = v * v / (2 * CA), dn = (v * v - vc * vc) / (2 * CA), pk = v;
    if (up + dn > s) { pk = Math.sqrt((2 * CA * s + vc * vc) / 2); up = pk * pk / (2 * CA); dn = (pk * pk - vc * vc) / (2 * CA); }
    var t1 = pk / CA, t2 = (s - up - dn) / pk, t3 = (pk - vc) / CA, al = r * Math.PI / 2, t4 = r > 0 ? al / vc : 0, H = t1 + t2 + t3, T = 2 * H + t4;
    function half(t) { // from the start: distance, speed
      if (t < t1) return [CA * t * t / 2, CA * t];
      if (t < t1 + t2) return [up + pk * (t - t1), pk];
      var z = Math.min(t - t1 - t2, t3); return [up + pk * t2 + pk * z - CA * z * z / 2, pk - CA * z];
    }
    return { T: T, vc: vc, gap: r * (Math.SQRT2 - 1), len: 2 * s + al, at: function (t) { // -> {p: [x, y] with P1 = (0,0), P2 = (LEG,0), P3 = (LEG,LEG), v}
      t = clip(t, 0, T); var z;
      if (t <= H) { z = half(t); return { p: [z[0], 0], v: z[1] }; }
      if (t >= T - H) { z = half(T - t); return { p: [LEG, LEG - z[0]], v: z[1] }; }
      var w = (t - H) * vc / r / D2R; return { p: [LEG - r + r * sn(w), r - r * cs(w)], v: vc };
    } };
  }

  // Chart frame. o: x, y, w, h (screen), tx: time end, y0, y1: value range, yt: [[value, label]], xt: [[time, label]], xl, yl: axis names
  function plot(o) {
    function X(t) { return o.x + t / o.tx * o.w; }
    function Y(v) { return o.y + o.h - (clip(v, o.y0, o.y1) - o.y0) / (o.y1 - o.y0) * o.h; }
    var s = "";
    (o.yt || []).forEach(function (k) { s += FL(o.x + "," + f1(Y(k[0])) + " " + (o.x + o.w) + "," + f1(Y(k[0])), "var(--border)", 1) + FT(o.x - 5, f1(Y(k[0]) + 4.5), k[1], MUT, "end"); });
    (o.xt || []).forEach(function (k) { s += FL(f1(X(k[0])) + "," + (o.y + o.h) + " " + f1(X(k[0])) + "," + (o.y + o.h + 4), TX, 1.5) + FT(f1(X(k[0])), o.y + o.h + 19, k[1], MUT); });
    s += FL(o.x + "," + (o.y - 4) + " " + o.x + "," + (o.y + o.h) + " " + (o.x + o.w + 4) + "," + (o.y + o.h), TX, 1.5);
    if (o.yl) s += FT(o.x - 5, o.y - 10, o.yl, BOLD, "start");
    if (o.xl) s += FT(o.x + o.w, o.y + o.h + 34, o.xl, BOLD, "end");
    return { X: X, Y: Y, svg: s, line: function (pts, c, w, ex) { return FL(pts.map(function (p) { return f1(X(p[0])) + "," + f1(Y(p[1])); }).join(" "), c, w || 2.5, ex); } };
  }
  function ticks(T) { // whole, readable time marks
    var st = [0.1, 0.2, 0.5, 1, 2, 5].filter(function (k) { return T / k <= 5.01; })[0] || 10, o = [], t;
    for (t = 0; t <= T + 1e-9; t += st) o.push([t, num(t, st < 1 ? 1 : 0)]);
    return o;
  }
  function sec(v) { return num(v, 2) + " s"; }
  function dps(v) { return num(v, 0) + " °/s"; }

  // ---------------------------------------------------------------- static figures
  var JC = C1, LC = C2, CC = C3;                                  // colours of the three motion types everywhere in this topic
  function armV(P, q, faded) { // two-link arm from above
    var k = fk(q), b = P([0, 0]), e = P(k.e), t = P(k.t);
    return (faded ? '<g style="opacity:.45">' : "<g>") + FR(f1(b[0] - 18), f1(b[1] - 18), 36, 36, BR, "var(--soft)", 5) + TUBE(b, e) + TUBE(e, t) + SYM("R1", b) + SYM("R2", e) + TCPM(t) + "</g>";
  }
  function path(P, M, n) { return samples(M, n || 60).map(function (z) { return xy(P(z.t)); }).join(" "); }
  function dotP(p, c, r) { return FC(f1(p[0]), f1(p[1]), r || 5, c || TX, c || TX); }
  var PA = [-550, 260], PB = [450, 450];

  var FIG_DOTS = fig(120, "Két megadott pont, köztük a vezérlő által kiszámolt sok köztes hely",
    (function () {
      var s = "", i, x, y; for (i = 1; i < 17; i++) { x = 40 + i * 260 / 17; y = 78 - 44 * i / 17; s += FC(f1(x), f1(y), 2.6, C2, C2); }
      return s + dotP([40, 78], TX, 7) + dotP([300, 34], TX, 7) + FT(40, 102, "A pont", BOLD) + FT(300, 18, "B pont", BOLD) + FT(214, 86, "kiszámolt köztes helyek", fc(C2));
    })(),
    "Példa egyenes útra. Te két pontot adsz meg, a köztes helyeket a vezérlő számolja, a valóságban sokkal sűrűbben.");

  function waysFig(cap, exam) {
    return fig(268, "Felülnézet: két forgó csuklós kar, az A és a B pont között három különböző út: a csuklómozgás görbe vonala, az egyenes és a körív", (function () {
      var P = function (p) { return [166 + p[0] * 0.23, 218 - p[1] * 0.23]; }, a = P(PA), b = P(PB), S = P(helperOf(PA, PB));
      return armV(P, ik(PA, 1), true) + FL(path(P, move("j", PA, PB)), JC, 3) + FL(path(P, move("l", PA, PB)), LC, 3, "stroke-dasharray:9 5;") + FL(path(P, move("c", PA, PB)), CC, 3, "stroke-dasharray:2 5;stroke-linecap:round;") +
        dotP(a, TX, 6) + dotP(b, TX, 6) + FT(f1(a[0] - 11), f1(a[1] - 9), "A", BOLD + "font-size:16px;") + FT(f1(b[0] + 13), f1(b[1] - 6), "B", BOLD + "font-size:16px;") +
        (exam ? dotP(S, CC, 4.5) + FT(f1(S[0] - 6), f1(S[1] - 8), "S", fc(CC) + HALO) : "") +
        FT(150, 54, "csuklómozgás", fc(JC)) + FT(206, 98, "kör", fc(CC) + HALO) + FT(214, 152, "lineáris", fc(LC) + HALO);
    })(), cap);
  }
  var FIG_WAYS = waysFig("Felülnézet. Mindhárom út ugyanott kezdődik és ugyanott végződik. A csuklómozgás vonala a kar felépítésétől és állásától függ, itt egy kétcsuklós karra számoltuk ki.");
  var FIG_WAYS2 = waysFig("Rajzold le: A és B, folytonos görbe a csuklómozgás, szaggatott egyenes a lineáris, pontozott körív a kör, rajta az S segédpont.", true);

  var FIG_ORDER = fig(238, "Egy mozgásutasítás részei: mozgástípus, célpont, sebesség és gyorsulás, megállás vagy átsimítás, szerszám, keret",
    [["Hogyan?", "lineárisan", LC], ["Hová?", "a tárgyhoz, a felvételi pontba", TX], ["Milyen gyorsan?", "250 mm/s, 1200 mm/s²", TX], ["Megálljon?", "igen, pontosan a pontban", TX], ["Mivel?", "szerszám: megfogó", C4], ["Honnan mérve?", "keret: a robot talpától mérve", C1]].map(function (t, i) {
      var y = 4 + i * 39; return FR(4, y, 122, 33, BR, "var(--soft)", 6) + FT(12, y + 21, t[0], BOLD, "start") + FR(130, y, 206, 33, BR, "var(--surface)", 6) + FT(140, y + 21, nb(t[1]), t[2] === TX ? "" : fc(t[2]), "start");
    }).join(""),
    "Egy mozgásutasítás hat kérdésre válaszol. A válaszok egy laborgyakorlatból valók: így ereszkedik a megfogó a tárgyhoz.");

  var FIG_ARC3 = fig(196, "Balra: körív a kezdőpontból a segédponton át a végpontba. Jobbra: teljes kör két ívből, mindkettőnek saját segédpontja van",
    (function () {
      function p(c, r, a) { return [c[0] + r * cs(a), c[1] - r * sn(a)]; }
      function arcs(c, r, a, b) { var o = [], i; for (i = 0; i <= 30; i++) o.push(xy(p(c, r, a + (b - a) * i / 30))); return o.join(" "); }
      var c = [88, 118], r = 62, K = p(c, r, 200), S = p(c, r, 110), V = p(c, r, 10), d = [262, 112], R = 46, h1 = p(c, r, 58), h0 = p(c, r, 62), g1 = p(d, R, 48), g0 = p(d, R, 52), g3 = p(d, R, 228), g2 = p(d, R, 232);
      function head(a, b, col) { return FA(+f1(a[0]), +f1(a[1]), +f1(b[0]), +f1(b[1]), col); }
      return FL("174,8 174,188", "var(--border)", 1.5) + FT(88, 16, "egy körív", BOLD) + FT(260, 16, "teljes kör: két ív", BOLD) +
        FL(arcs(c, r, 10, -160), BR, 1.5, "stroke-dasharray:3 5;") + FL(arcs(c, r, 200, 10), CC, 3.5) + head(h0, h1, CC) + dotP(K, TX) + dotP(V, TX) + dotP(S, CC) +
        FT(f1(K[0] + 9), f1(K[1] + 5), "kezdőpont", HALO, "start") + FT(86, 88, "segédpont", fc(CC) + HALO) + FT(f1(V[0] - 9), f1(V[1] - 2), "végpont", HALO, "end") +
        FL(arcs(d, R, 180, 0), CC, 3.5) + FL(arcs(d, R, 0, -180), C2, 3.5) + head(g0, g1, CC) + head(g2, g3, C2) + dotP(p(d, R, 90), CC) + dotP(p(d, R, -90), C2) + dotP(p(d, R, 180), TX) + dotP(p(d, R, 0), TX) +
        FT(262, 58, "1. ív", fc(CC)) + FT(262, 180, "2. ív", fc(C2)) + FT(262, 88, "S1", fc(CC)) + FT(262, 146, "S2", fc(C2)) + FT(206, 117, "K", BOLD, "end") + FT(318, 117, "F", BOLD, "start");
    })(),
    "Balra: három pontból egyetlen kör adódik. Jobbra: az első ív K-ból S1-en át F-be, a második F-ből S2-n át vissza K-ba.");

  var FIG_ZONE = fig(150, "Balra pontos megállás: az út eléri a P2 pontot. Jobbra átsimítás: az út a P2 környezetében lekerekítve halad el mellette",
    FL("170,8 170,142", "var(--border)", 1.5) + FT(85, 16, "pontos megállás", BOLD) + FT(255, 16, "átsimítás", BOLD) +
    FL("20,56 110,56 110,130", LC, 3.5) + dotP([110, 56], TX, 6) + FT(122, 50, "P2", BOLD, "start") + FT(100, 80, "itt megáll", "", "end") +
    FC(280, 56, 30, BR, "none") + FL("190,56 250,56", LC, 3.5) + '<path d="M250 56 A30 30 0 0 1 280 86" style="fill:none;stroke:var(--sig2);stroke-width:3.5"/>' + FL("280,86 280,130", LC, 3.5) + dotP([280, 56], TX, 6) + FT(315, 60, "P2", BOLD, "start") + FT(228, 108, "nem áll meg", "", "middle"),
    "A szürke kör a P2 megadott környezete, a zóna. Átsimításkor az út a zónában letér az egyenesről, és a P2-t nem érinti.");

  function trapFig(x, y, w, hh, s, v, a, col) { // small profile, screen box
    var p = prof(s, v, a); return FL([[0, 0], [p.ta, p.p], [p.ta + p.tc, p.p], [p.T, 0]].map(function (k) { return f1(x + k[0] / 2.5 * w) + "," + f1(y - k[1] / 250 * hh); }).join(" "), col, 3.5);
  }
  var FIG_PROF = fig(206, "Balra trapéz alakú sebességprofil 0,5; 1,5 és 0,5 másodperces szakaszokkal, jobbra háromszög alakú profil rövid úton",
    FT(262, 14, "rövid út: háromszög", BOLD) + '<g transform="translate(0 18)">' + FT(30, 24, "sebesség", BOLD, "start") + FT(250, 24, "sebesség", BOLD, "start") + FT(336, 180, "idő", BOLD, "end") +
    FL("30,34 30,130 224,130", TX, 1.5) + dashed([30, 52], [222, 52], BR) + trapFig(30, 130, 180, 78, 500, 250, 500, LC) +
    dashed([66, 52], [66, 130], BR) + dashed([174, 52], [174, 130], BR) + FT(120, 46, "250 mm/s", fc(LC)) + FT(48, 146, "0,5 s") + FT(120, 146, "1,5 s") + FT(192, 146, "0,5 s") + FT(44, 164, "gyorsít", MUT) + FT(120, 164, "állandó", MUT) + FT(192, 164, "lassít", MUT) + FT(224, 180, "idő", BOLD, "end") +
    FL("250,34 250,130 334,130", TX, 1.5) + dashed([250, 52], [332, 52], BR) + trapFig(250, 130, 180, 78, 80, 250, 500, LC) + FT(279, 146, "0,8 s") + FT(279, 164, "80 mm", MUT) + "</g>",
    "Balra 500 mm út: összesen 2,5 s. Jobbra 80 mm út ugyanazzal a gyorsulással: az előírt 250 mm/s-ot (szaggatott) el sem éri.");

  var FIG_ELBOW = fig(216, "Ugyanaz a TCP-helyzet két karállással: könyök fent és könyök lent",
    (function () {
      var B = [56, 116], T = [262, 100], L = 118, d = dist(B, T), hh = Math.sqrt(L * L - d * d / 4), m = [(B[0] + T[0]) / 2, (B[1] + T[1]) / 2], n = [(T[1] - B[1]) / d, -(T[0] - B[0]) / d], u = plus(m, n, hh), l = plus(m, n, -hh);
      return GROUND(14, 98, 196) + FL("56,196 56,120", TX, 8) + '<g style="opacity:.6">' + TUBE(B, l) + TUBE(l, T) + SYM("R3", l) + "</g>" + TUBE(B, u) + TUBE(u, T) + SYM("R2", B) + SYM("R3", u) + TCPM(T) +
        FT(f1(u[0]), f1(u[1] - 20), "könyök fent", BOLD) + FT(f1(l[0]), f1(l[1] + 28), "könyök lent", BOLD) + FT(274, 105, "TCP", fc(C4), "start") + FT(196, 208, "", "");
    })(),
    "Oldalnézet, két csukló. A csuklószögekből egyetlen TCP-helyzet adódik. Ebből a TCP-helyzetből visszafelé két megoldás van.");

  var FIG_SING = fig(424, "Gömbcsuklós hattengelyes kar három szinguláris helyzete: a 4. és a 6. tengely egy egyenesben, kinyújtott kar, a kézcsukló középpontja az 1. tengely fölött",
    (function () {
      function ax(a, b) { return FL(xy(a) + " " + xy(b), C1, 2.5, "stroke-dasharray:8 4;"); }
      function head(y, a, b) { return FT(8, y + 18, a, BOLD, "start") + FT(8, y + 35, b, "", "start"); }
      var a = 76, s = head(0, "1. Kézcsukló", "a 4. és a 6. tengely egy egyenesben");
      s += TUBE([40, a + 6], [296, a + 6]) + ax([10, a + 6], [332, a + 6]) + SYM("R4", [84, a + 6]) + SYM("R5", [180, a + 6]) + SYM("R6", [252, a + 6]) + TCPM([300, a + 6]) + FT(84, a + 38, "4. tengely", fc(C1)) + FT(180, a + 38, "5. tengely", MUT) + FT(262, a + 38, "6. tengely", fc(C1));
      s += FL("4,128 336,128", "var(--border)", 1.5) + head(130, "2. Könyök", "a kar teljesen kinyúlik") + GROUND(20, 100, 268) + FL("60,268 60,240", TX, 8) + dashed([60, 236], [322, 154], BR) + TUBE([60, 236], [166, 203]) + TUBE([166, 203], [272, 170]) + SYM("R2", [60, 236]) + SYM("R3", [166, 203]) + SYM("R5", [272, 170]) + FT(332, 204, "kézcsukló közepe", "", "end") + FT(332, 240, "R2, R3 és R5 egy vonalban", fc(BR), "end");
      s += FL("4,282 336,282", "var(--border)", 1.5) + FT(332, 302, "3. Váll", BOLD, "end") + FT(332, 319, "a kézcsukló közepe", "", "end") + FT(332, 336, "az 1. tengely fölött", "", "end") + GROUND(50, 130, 412) + FL("90,412 90,372 116,372", TX, 8) + TUBE([116, 372], [150, 330]) + TUBE([150, 330], [90, 308]) + ax([90, 288], [90, 410]) + SYM("R1", [90, 394]) + SYM("R2", [116, 372]) + SYM("R3", [150, 330]) + SYM("R5", [90, 308]) + FT(76, 350, "1. tengely", fc(C1), "end");
      return s;
    })(),
    "A kék szaggatott vonal forgástengely; amelyik körön nem megy át ilyen, annak a tengelye merőleges a rajzra (az 1. és a 3. képen az R5-é is).");

  var FIG_GLUE = fig(218, "Lekerekített sarkú keret ragasztása: az út egyenes és negyedkör szakaszokból áll, a kezdőpont az alsó oldal közepén van",
    (function () {
      var x0 = 56, x1 = 281, y0 = 24, y1 = 174, r = 30, G = Math.SQRT1_2, s = "";
      function q(cx, cy, sx, sy) { return dotP([cx + sx * r * G, cy + sy * r * G], CC, 4); }
      s += '<rect x="' + (x0 - 14) + '" y="' + (y0 - 14) + '" width="' + (x1 - x0 + 28) + '" height="' + (y1 - y0 + 28) + '" rx="42" style="fill:var(--soft);stroke:var(--muted);stroke-width:1.5"/><rect x="' + (x0 + 18) + '" y="' + (y0 + 18) + '" width="' + (x1 - x0 - 36) + '" height="' + (y1 - y0 - 36) + '" rx="14" style="fill:var(--bg);stroke:var(--muted);stroke-width:1.5"/>';
      s += [[x0 + r, y1, x1 - r, y1], [x1, y1 - r, x1, y0 + r], [x1 - r, y0, x0 + r, y0], [x0, y0 + r, x0, y1 - r]].map(function (l) { return FL(l[0] + "," + l[1] + " " + l[2] + "," + l[3], LC, 3.5); }).join("");
      s += '<path d="M' + (x1 - r) + " " + y1 + " A30 30 0 0 0 " + x1 + " " + (y1 - r) + " M" + x1 + " " + (y0 + r) + " A30 30 0 0 0 " + (x1 - r) + " " + y0 + " M" + (x0 + r) + " " + y0 + " A30 30 0 0 0 " + x0 + " " + (y0 + r) + " M" + x0 + " " + (y1 - r) + " A30 30 0 0 0 " + (x0 + r) + " " + y1 + '" style="fill:none;stroke:' + CC + ';stroke-width:3.5"/>';
      s += q(x1 - r, y1 - r, 1, 1) + q(x1 - r, y0 + r, 1, -1) + q(x0 + r, y0 + r, -1, -1) + q(x0 + r, y1 - r, -1, 1) + FA(200, y1, 226, y1, LC) + dotP([168, y1], TX, 6) + FT(168, 150, "kezdő- és végpont", BOLD) + FT(168, 66, "lineáris: egyenes oldalak", fc(LC)) + FT(168, 88, "kör: négy sarok", fc(CC)) + FT(168, 110, "lila pont: segédpont", fc(CC));
      return s + FT(168, 210, "csík 300 × 200 mm, sarok sugara 40 mm");
    })(),
    "Felülnézet. Öt egyenes és négy körív követi egymást, mert a kezdőpont kettévágja az alsó oldalt.");

  // ---------------------------------------------------------------- 3D figures (assets/solid.js, assets/solid-kit.js)
  var K = window.Solid && Solid.kit, AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1], DN = [0, 0, -1];
  function fig3(name, html) { return html.replace('<div style="margin:14px 0">', '<div class="solid-fig" data-solid="' + name + '">').replace("<p style", "<p data-cap style"); }
  function three(box, sk, spec, ctx) { if (!K) { box.appendChild(sk); return null; } return K.into(box, sk, spec, function () { touch(ctx); }); }
  function p3(p, z) { return [p[0], p[1], z]; }
  function on(b, fn) { b.over = true; fn(); b.over = false; } // seen through the bodies
  function tcol(b, t) { return { j: b.c.R, l: b.c.T, c: b.c.G }[t]; }
  // two-link arm (both links 400 mm) with its tool on the floor plane
  function arm2(b, q, o) { return K.planar(b, [0, 0], q, Object.assign({ l1: LK, l2: LK, z: 250, tz: 4, tcol: b.c.dark, names: true }, o)); }
  function line3(M, n) { return samples(M, n || 48).map(function (z) { return p3(z.t, 5); }); }
  function mark3(b, p, t, kind, dx, dy, col, r) { K.dot(b, p, r || 11, col); if (t) b.label(p, t, kind || "", dx || 0, dy || 0); }
  function paths3(b, s) { // s: {A, B, O, type, z: {q, t}, M, pos}
    ["j", "l", "c"].forEach(function (t) {
      var now = t === s.type, M = now ? s.M : move(t, s.A, s.B); b.tube(line3(M), now ? 5 : 3, tcol(b, t), now ? 26 : 12);
    });
    if (s.pos > 0) { var L = [], i, n = Math.max(1, Math.round(s.pos * 48)); for (i = 0; i <= n; i++) L.push(p3(s.M.at(s.M.T * s.pos * i / n).t, 6)); b.tube(L, 9, tcol(b, s.type)); }
    arm2(b, s.z.q); mark3(b, p3(s.A, 6), "A", "", -16, 8); mark3(b, p3(s.B, 6), "B", "", 16, 8);
    if (s.type === "c") mark3(b, p3(helperOf(s.A, s.B), 6), "segédpont", "purple", 0, -16, b.c.G, 9);
    if (s.O) { b.drum(p3(s.O, 35), AZ, 50, 70, b.c.bad); b.label(p3(s.O, 70), "akadály", "bad", 0, -16); }
  }
  // Three cameras of the plane arm: the elbow of the arm stays in the picture
  var CAM2 = { yaw: -76, pitch: 44, at: [-10, 235, 80], r: 510 };

  // Path of the glue: 300 x 200 mm, corners of 40 mm, start in the middle of the front side
  var GL = (function () {
    var L = [], a = 150, c = 100, r = 40, segs = [];
    function ln(p, q) { segs.push({ t: "l", n: dist(p, q), at: function (f) { return plus(p, plus(q, p, -1), f); } }); }
    function ar(x, y, g) { segs.push({ t: "c", n: r * Math.PI / 2, m: plus([x, y], [cs(g + 45), sn(g + 45)], r), at: function (f) { return plus([x, y], [cs(g + 90 * f), sn(g + 90 * f)], r); } }); }
    ln([0, -c], [a - r, -c]); ar(a - r, r - c, -90); ln([a, r - c], [a, c - r]); ar(a - r, c - r, 0); ln([a - r, c], [r - a, c]); ar(r - a, c - r, 90); ln([-a, c - r], [-a, r - c]); ar(r - a, r - c, 180); ln([r - a, -c], [0, -c]);
    var T = segs.reduce(function (s, g) { return s + g.n; }, 0);
    segs.forEach(function (g) { var i, n = g.t === "l" ? 1 : 10; g.pts = []; for (i = 0; i <= n; i++) g.pts.push(p3(g.at(i / n), 14)); L.push(g); });
    return { segs: L, at: function (f) { var d = f * T, i = 0; while (i < L.length - 1 && d > L[i].n) d -= L[i++].n; return { p: L[i].at(clip(d / L[i].n, 0, 1)), i: i }; } };
  })();
  function toolAt(b, p, col, k, l) { K.pen(b, [p[0], p[1], p[2] + 105 * k], p, { col: col, k: k }); K.wrist(b, [p[0], p[1], p[2] + 105 * k], DN, { k: k, l: l || 60 }); }
  function corner3(b, x, r, s) { // one corner path on its own plate; r: zone, s: distance covered 0…1 of the time
    var c = b.c, Z = corner(r, 250), i, P = function (q, z) { return [x + q[0] * 0.6, 90 - q[1] * 0.6, z]; }, pts = [], q = Z.at(Z.T * s);
    b.block([x + 90, 0, -6], AX, AZ, [250, 250, 12], c.body, 1, 3);
    b.tube([P([0, 0], 2), P([LEG, 0], 2), P([LEG, LEG], 2)], 1.6, c.line, 7); for (i = 0; i <= 60; i++) pts.push(P(Z.at(Z.T * i / 60).p, 3)); b.tube(pts, 3.4, r ? c.tcp : c.T);
    if (r) b.tube([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (k) { return P([LEG - r * cs(k * 7.5), r * sn(k * 7.5)], 2); }), 1.4, c.line, 5);
    [["P1", [0, 0], -14, -8], ["P2", [LEG, 0], 14, -10], ["P3", [LEG, LEG], 14, 8]].forEach(function (k) { mark3(b, P(k[1], 3), k[0], "", k[2], k[3], c.text, 6); });
    toolAt(b, P(q.p, 5), r ? c.tcp : c.T, 0.62);
  }

  var UPN = { h: 230, a: 330, b: 330 };
  function elbow(b, side, o) { // TCP and wrist stay, the elbow changes side
    var s = [0, UPN.h], w = [500, 300], d = dist(s, w), m = [(s[0] + w[0]) / 2, (s[1] + w[1]) / 2], n = [-(w[1] - s[1]) / d, (w[0] - s[0]) / d], e = plus(m, n, side * Math.sqrt(UPN.a * UPN.a - d * d / 4));
    K.arm(b, { s: s, e: e, w: w, f: [586, 300] }, o); return [e[0], 0, e[1]];
  }
  // Singular positions of a six-axis arm; line: axes that fall together
  var SI = [
    { J: { s: [0, 260], e: [150, 560], w: [440, 470], f: [527, 443] }, n: { R4: 1 } },
    { J: { s: [0, 260], e: [262, 460], w: [518, 655.5], f: [588, 709] }, n: { R2: 1, R3: 1, R5: 1 } },
    { J: { s: [110, 260], e: [270, 520], w: [0, 640], f: [-80, 675] }, n: { R1: 1, R5: 1 } }
  ];
  function sing6(b, s) {
    var c = b.c, k = s.k, J = SI[k].J, u, P = function (q) { return [q[0], 0, q[1]]; }, e = P(J.e), w = P(J.w), f = P(J.f);
    K.arm(b, J, { joint: c.steel, names: SI[k].n }); var d = Solid.unit(K.sub(f, w)), t = Solid.add(f, d, 105); K.pen(b, f, t, { col: c.dark }); b.ball(t, 11, c.tcp); b.label(t, "TCP", "tcp", 16, 14);
    if (k === 0) {
      u = Solid.unit(K.sub(w, e)); on(b, function () { b.tube([Solid.add(e, u, -90), Solid.add(w, u, 330)], 5, c.R, 26); });
      b.turn(Solid.add(e, u, 150), u, 62, 7, -140, 120, c.R, AZ); b.turn(Solid.add(f, d, 26), u, 50, 7, -140, 120, c.R, AZ); b.label(Solid.add(e, u, 150), "4. tengely", "blue", 14, -46); b.label(Solid.add(f, d, 26), "6. tengely", "blue", 30, -42); b.label(Solid.add(w, AY, -46), "5. tengely", "", -8, 36);
    } else if (k === 1) { u = Solid.unit(K.sub(w, P(J.s))); on(b, function () { b.tube([Solid.add(P(J.s), u, -110), Solid.add(w, u, 270)], 5, c.R, 26); }); b.label(Solid.add(P(J.s), u, 170), "R2, R3 és R5 egy vonalban", "blue", -92, -26); }
    else { on(b, function () { b.tube([[0, 0, 0], [0, 0, 800]], 5, c.R, 26); b.ball(w, 13, c.R); }); b.turn([0, 0, 770], AZ, 62, 7, -140, 120, c.R, AX); b.label([0, 0, 770], "1. tengely", "blue", 62, -4); b.label(w, "a kézcsukló közepe", "", -96, 24); }
  }

  var SOLIDS = {
    ways: { label: "Két forgó csuklós kar, az A és a B pont között három különböző út: a csuklómozgás görbe vonala, az egyenes és a körív.", ratio: 1.3, cam: CAM2, state: { t: "j", f: 1 },
      cap: "Kék: csuklómozgás, narancs: lineáris, lila: kör. Mindhárom út ugyanott kezdődik és végződik. A csuklómozgás vonala a kar felépítésétől és állásától függ, itt egy kétcsuklós karra számoltuk ki.",
      build: function (b, s) {
        var c = b.c, M = move(s.t, PA, PB); ["j", "l", "c"].forEach(function (t) { b.tube(line3(move(t, PA, PB)), s.go && s.t === t ? 9 : 6, tcol(b, t), t === "l" ? 30 : t === "c" ? 12 : 0); });
        arm2(b, M.at(M.T * s.f).q); mark3(b, p3(PA, 6), "A", "", -16, 8); mark3(b, p3(PB, 6), "B", "", 16, 8);
        b.label(p3(move("j", PA, PB).at(move("j", PA, PB).T * 0.5).t, 6), "csuklómozgás", "blue", 0, -16); b.label(p3(plus(PA, plus(PB, PA, -1), 0.5), 6), "lineáris", "orange", 40, 16); b.label(p3(move("c", PA, PB).at(move("c", PA, PB).T * 0.42).t, 6), "kör", "purple", -8, 16);
      }, play: { secs: 9, steps: 6, at: function (u) { var i = Math.min(2, Math.floor(u * 3)), f = clip((u * 3 - i) * 1.25, 0, 1); return { t: "jlc".charAt(i), f: f, go: true }; }, text: function (u) { return ["csuklómozgás: a csuklók egyenletesen fordulnak", "lineáris: a TCP egyenesen halad", "kör: a TCP köríven halad"][Math.min(2, Math.floor(u * 3))]; } } },
    arcs: { label: "Balra: körív a kezdőpontból a segédponton át a végpontba. Jobbra: teljes kör két ívből, mindkettőnek saját segédpontja van.", ratio: 1.6, sideYaw: -90, cam: { yaw: -84, pitch: 50, at: [0, 0, 0], r: 196 }, floor: { z: -12 },
      cap: "Balra: három pontból egyetlen kör adódik. Jobbra: az első ív K-ból S1-en át F-be, a második F-ből S2-n át vissza K-ba.",
      build: function (b) {
        var c = b.c, A = [-140, 0], B = [140, 0], r = 78, P = function (o, g) { return [o[0] + r * cs(g), o[1] + r * sn(g), 4]; };
        function arc(o, a0, a1, col) { var i, L = [], e = P(o, (a0 + a1) / 2 - Math.sign(a1 - a0) * 38); for (i = 0; i <= 40; i++) L.push(P(o, a0 + (a1 - a0) * i / 40)); b.tube(L, 4, col); var g = (a0 + a1) / 2 - Math.sign(a1 - a0) * 38, t = Math.sign(a1 - a0); b.cone(e, [e[0] - t * 20 * sn(g), e[1] + t * 20 * cs(g), 4], 10, 0.5, col); }
        [A, B].forEach(function (o) { b.block([o[0], o[1], -6], AX, AZ, [250, 250, 12], c.body, 1, 3); });
        arc(A, 200, 10, c.G); var i, L = []; for (i = 0; i <= 30; i++) L.push(P(A, 10 - 170 * i / 30)); b.tube(L, 1.6, c.line, 7);
        mark3(b, P(A, 200), "kezdőpont", "", 6, 20, c.text, 8); mark3(b, P(A, 110), "segédpont", "purple", 0, -18, c.G, 8); mark3(b, P(A, 10), "végpont", "", -10, 20, c.text, 8);
        arc(B, 180, 0, c.G); arc(B, 0, -180, c.T); mark3(b, P(B, 90), "S1", "purple", 0, -18, c.G, 8); mark3(b, P(B, -90), "S2", "orange", 0, 18, c.T, 8); mark3(b, P(B, 180), "K", "", 18, 0, c.text, 8); mark3(b, P(B, 0), "F", "", -18, 0, c.text, 8);
        b.label([B[0], 26, 0], "1. ív", "purple"); b.label([B[0], -26, 0], "2. ív", "orange");
      } },
    zone: { label: "Balra pontos megállás: a szerszám eléri a P2 pontot. Jobbra átsimítás: lekerekítve halad el mellette.", ratio: 1.7, cam: { yaw: -82, pitch: 42, at: [0, 0, 14], r: 178 }, floor: { z: -12 }, state: { t: 0.62 },
      cap: "Balra a szerszám a P2-ben megáll. Jobbra a zónában (szaggatott ív) letér az egyenesről, nem áll meg, és a P2-t nem érinti.",
      build: function (b, s) { var a = corner(0, 250).T, z = corner(90, 250).T; corner3(b, -230, 0, clip(s.t, 0, 1)); corner3(b, 50, 90, clip(s.t * a / z, 0, 1)); b.label([-140, -122, 0], "pontos megállás", "orange", 0, 16); b.label([140, -122, 0], "átsimítás", "tcp", 0, 16); },
      play: { secs: 4.5, steps: 6, at: function (u) { return { t: Math.min(1, u * 1.15) }; }, text: function (u) { return u * 1.15 > 0.86 ? "Az átsimított út hamarabb véget ér." : "Mindkettő ugyanakkor indul."; } } },
    elbow: { label: "Ugyanaz a TCP-helyzet két karállással: könyök fent és könyök lent.", ratio: 1.3, cam: { yaw: -72, pitch: 12, at: [285, 0, 270], r: 345 },
      cap: "A csuklószögekből egyetlen TCP-helyzet adódik. Ebből a TCP-helyzetből visszafelé két megoldás van: könyök fent, vagy (halványan) könyök lent.",
      build: function (b) {
        var c = b.c, u = elbow(b, 1, { joint: c.R, names: { R2: 1, R3: 1 } }), l = elbow(b, -1, { a: 0.35, joint: c.R, base: false }); K.pen(b, [586, 0, 300], [680, 0, 300]);
        b.ball([680, 0, 300], 12, c.tcp); b.label([680, 0, 300], "TCP", "tcp", 0, 20); b.label(u, "könyök fent", "", 0, -40); b.label(l, "könyök lent", "", 20, 40);
      } },
    sing: { label: "Gömbcsuklós hattengelyes kar három szinguláris helyzete.", ratio: 1.25, cam: { yaw: -72, pitch: 10, at: [215, 0, 385], r: 470 }, picks: [["1. Kézcsukló", { k: 0 }], ["2. Könyök", { k: 1 }], ["3. Váll", { k: 2 }]],
      cap: "Válts a három helyzet között! Kézcsukló: a 4. és a 6. tengely egy egyenesben. Könyök: a kar teljesen kinyúlik. Váll: a kézcsukló közepe az 1. tengely fölött van.", build: sing6 },
    glue: { label: "Lekerekített sarkú keret ragasztása: az út egyenes és negyedkör szakaszokból áll, a kezdőpont az első oldal közepén van.", ratio: 1.4, cam: { yaw: -76, pitch: 44, at: [0, 0, 26], r: 205 }, state: { f: 0 },
      cap: "Öt egyenes (narancs) és négy körív (lila) követi egymást, mert a kezdőpont kettévágja az első oldalt. Lila pont: segédpont.",
      build: function (b, s) {
        var c = b.c; [[0, -100, 346, 44], [0, 100, 346, 44]].forEach(function (q) { b.block([q[0], q[1], 5], AX, AZ, [q[2], q[3], 12], c.body, 1, 3); }); [-151, 151].forEach(function (x) { b.block([x, 0, 5], AX, AZ, [44, 170, 12], c.body, 1, 3); });
        GL.segs.forEach(function (g) { b.tube(g.pts, 4, g.t === "l" ? c.T : c.G); if (g.m) K.dot(b, p3(g.m, 14), 7, c.G); }); mark3(b, [0, -100, 14], "kezdő- és végpont", "", 0, 22, c.text, 8);
        b.arrow([38, -128, 8], [92, -128, 8], 2.4, c.T); b.label([0, 100, 12], "lineáris: egyenes oldalak", "orange", 0, -18); b.label([150, 60, 12], "kör: négy sarok", "purple", -52, 4); toolAt(b, p3(GL.at(s.f).p, 18), c.dark, 0.8);
      }, play: { secs: 9, steps: 9, at: function (u) { return { f: u }; }, text: function (u) { var i = GL.at(u).i; return i + 1 + ". szakasz: " + (GL.segs[i].t === "l" ? "lineáris" : "kör, segédponttal"); } } }
  };

  // ---------- parts of the interactive figures ----------
  function circ3(b, s) { // s: {K, H, E, C: circle or null, pos}
    var c = b.c, C = s.C, L = [], D = [], i, t = C ? C.at(s.pos) : s.K, w = [[-WX, -WY], [WX, -WY], [WX, WY], [-WX, WY], [-WX, -WY]];
    b.block([0, 0, -6], AX, AZ, [2 * WX + 40, 2 * WY + 40, 12], c.body, 1, 3); b.tube(w.map(function (p) { return p3(p, 2); }), 2.4, c.line, 16);
    if (C) {
      for (i = 0; i <= 60; i++) { L.push(p3(C.at(i / 60), 4)); D.push(p3(C.at(i / 60 * s.pos), 5)); } b.tube(L, 3.5, c.G, 14); if (s.pos > 0) b.tube(D, 6.5, c.G);
      if (Math.abs(C.c[0]) + C.R < WX - 4 && Math.abs(C.c[1]) + C.R < WY - 4) { D = []; for (i = 0; i <= 60; i++) D.push(p3(plus(C.c, [cs(i * 6), sn(i * 6)], C.R), 2)); b.tube(D, 1.5, c.steel); K.dot(b, p3(C.c, 3), 5, c.line); }
    }
    mark3(b, p3(s.K, 5), "kezdőpont", "", 0, 20); mark3(b, p3(s.H, 5), "segédpont", "purple", 0, -18, c.G); mark3(b, p3(s.E, 5), "végpont", "", 0, 20); toolAt(b, p3(t, 10), c.dark, 1.15);
  }
  function sing3(b, s) { // s: {kind, type, tr, q, A, B}
    var L = [], i, c = b.c;
    if (s.kind === "out") { for (i = -14; i <= 46; i += 2) L.push([800 * cs(i), 800 * sn(i), 3]); b.tube(L, 2.4, c.line, 14); b.label([800 * cs(-10), 800 * sn(-10), 0], "a kar határa", "dim", -16, 14); }
    b.tube(s.tr.map(function (p) { return p3(p, 5); }), 6, tcol(b, s.type), 24); arm2(b, s.q, { hang: s.kind === "in" });
    mark3(b, p3(s.A, 6), "A", "", -16, 8); mark3(b, p3(s.B, 6), "B", "", 16, 8);
    if (s.kind === "in") { on(b, function () { b.tube([[0, 0, 0], [0, 0, 520]], 3.5, c.R, 18); }); b.label([0, 0, 0], "az R1 tengelye", "blue", 58, 16); }
  }
  function zone3(b, s) { // s: {R, e, z: points of the two tools, pts}
    var c = b.c, P = function (q, z) { return [q[0], -q[1], z]; }, i, Z = [];
    b.block([150, -150, -8], AX, AZ, [420, 420, 14], c.body, 1, 3); b.tube([P([0, 0], 2), P([LEG, 0], 2), P([LEG, LEG], 2)], 4, c.T, 16); b.tube(s.pts.map(function (q) { return P(q, 4); }), 6, c.tcp);
    for (i = 0; i <= 20; i++) Z.push(P([LEG - s.R * cs(i * 4.5), s.R * sn(i * 4.5)], 2)); b.tube(Z, 2.4, c.line, 8);
    [["P1", [0, 0], -16, -6], ["P2", [LEG, 0], 16, -8], ["P3", [LEG, LEG], 18, 6]].forEach(function (k) { mark3(b, P(k[1], 4), k[0], "", k[2], k[3]); });
    toolAt(b, P(s.e, 8), c.T, 1); if (dist(s.e, s.z) > 34 || s.end) toolAt(b, P(s.z, 8), c.tcp, 1); else on(b, function () { b.ball(P(s.z, 8), 10, c.tcp); });
    b.label([0, -300, 0], "narancs: pontos megállás", "orange", 40, -22); b.label([0, -300, 0], "zöld: átsimítás", "tcp", 12, 0);
  }
  function stand3(b, x, y, t, h2) { h2 = Math.round(h2 - 8); b.block([x, y, h2 / 2], AX, AZ, [210, 210, h2], b.c.steel, 1, 4); b.label([x, y - 105, 20], t, "", 0, 16); }
  function lid3(b, s) { // the arm flips over the robot; s: {f, lin}
    var c = b.c, k = lidArm(s.f), A = lidArm(0)[3], B = lidArm(1)[3], q, i, all = [], d, t = [k[3][0], 0, k[3][1]];
    stand3(b, A[0], 0, "A: tálca", A[1]); stand3(b, B[0], 0, "B: lerakóhely", B[1]);
    for (i = 0; i <= 80; i++) { q = lidArm(i / 80)[3]; all.push([q[0], 0, q[1]]); }
    d = Solid.unit([k[3][0] - k[2][0], 0, k[3][1] - k[2][1]]); q = [t[0] - d[0] * 90, 0, t[2] - d[2] * 90];
    K.arm(b, { s: k[0], e: k[1], w: k[2], f: [q[0], q[2]] }, { k: 0.9 }); b.rod(q, [t[0] - d[0] * 8, 0, t[2] - d[2] * 8], 13, c.G); b.drum(t, d, 92, 12, c.warn);
    on(b, function () { b.tube(all, s.lin ? 4 : 6, c.R, s.lin ? 16 : 28); b.tube([[A[0], 0, A[1]], [B[0], 0, B[1]]], s.lin ? 8 : 4, c.T, s.lin ? 0 : 16); if (s.lin) [[1, 1], [1, -1]].forEach(function (v) { b.rod([-55 * v[0], 0, A[1] - 55 * v[1]], [55 * v[0], 0, A[1] + 55 * v[1]], 11, c.bad); }); });
    b.tube([[0, 0, 1193], [760, 0, 1193]], 2.4, c.line, 16); K.dim(b, [700, 0, A[1]], [700, 0, 1193], "kb. 1 m", "", 3.5); b.label([-300, 0, 1080], "csuklómozgás", "blue", -30, -14); b.label([-240, 0, A[1]], "lineáris", "orange", 0, -16);
  }
  function near3(b, s) { // short moves above the tray; tray frame, robot axis at (0, -568); s: {T, lin, n: bulge}
    var c = b.c, a = s.T.A, d = s.T.B, v = plus(d, a, -1), m = plus(plus(a, v, 0.5), s.n, 0.3), i, L = [], Z = 170;
    b.block([0, 0, 6], AX, AZ, [430, 430, 12], c.body, 1, 3); b.label([-215, -215, 0], "tálca", "", 14, 14);
    [-150, 0, 150].forEach(function (x) { [-150, 0, 150].forEach(function (y) { if (y < 150) b.block([x, y, 38], AX, AZ, [52, 52, 52], c.warn); }); });
    for (i = 0; i <= 24; i++) { var t = i / 24, u = 1 - t; L.push([u * u * a[0] + 2 * u * t * m[0] + t * t * d[0], u * u * a[1] + 2 * u * t * m[1] + t * t * d[1], Z]); }
    var J = K.down(p3(a, Z), null, [0, -568, 0]); K.arm(b, J, { k: 0.85 }); K.grip(b, [a[0], a[1], J.f[1]], p3(a, Z), Solid.unit([568 + a[1], -a[0], 0]), 36, { tcp: false });
    on(b, function () { b.tube(L, s.lin ? 4 : 7, c.R, s.lin ? 12 : 24); b.tube([p3(a, Z), p3(d, Z)], s.lin ? 7 : 4, c.T, s.lin ? 0 : 12); b.ball(p3(a, Z), 11, c.text); b.ball(p3(d, Z), 11, c.text); b.tube([[0, -568, 0], [0, -568, 330]], 3, c.line, 14); });
    b.label(p3(a, Z), "A", "", 14, -14); b.label(p3(d, Z), "B", "", -14, -14); b.label([0, -568, 0], "a robot saját tengelye", "", 0, 34);
  }
  // ---------------------------------------------------------------- end of 3D figures
  // ---------------------------------------------------------------- interactive figures
  var MT = { j: "Csukló", l: "Lineáris", c: "Kör" }, MC = { j: JC, l: LC, c: CC };
  function cont(o) { return { end: function () { return 1; }, ms: o.ms, cont: true, draw: o.draw, next: function (x) { return Math.floor(x * 10 + 1 + 1e-6) / 10; }, prev: function (x) { return Math.ceil(x * 10 - 1 - 1e-6) / 10; } }; }

  // --- 1. same two points, three paths. full: sliders, obstacle, joint angles
  function pathsWidget(full) {
    return function (el, ctx) {
      var SETS = { sza: { A: PA, B: PB, o: null }, kul: { A: [-550, 250], B: [450, 450], o: [0, 615] }, bel: { A: [-550, 250], B: [450, 450], o: [-100, 335] } };
      var r = root(el), type = "j", A, B, O, OR = 50, M, svg = svgBox(262, "Felülnézet: kétcsuklós kar az A pontból a B pontba megy a választott mozgástípussal"), pic = h("div"), v3, g2 = full ? svgBox(168, "A két csukló szöge az idő függvényében") : null, box = live();
      var pt = picker(ctx, "Mozgástípus", [["j", "Csukló"], ["l", "Lineáris"], ["c", "Kör"]], "t19-three", function (k) { type = k; plan(); if (!full) p.run(); });
      var p = player(ctx, cont({ ms: function () { return M.T * 1500; }, draw: function () { draw(); } }));
      r.appendChild(h("p", { class: "t19-lab", text: "Mozgástípus" })); r.appendChild(pt.el); r.appendChild(pic); if (g2) r.appendChild(g2); r.appendChild(p.el); r.appendChild(box);
      v3 = three(pic, svg, { label: "Kétcsuklós kar az A pontból a B pontba megy a választott mozgástípussal.", ratio: 1.3, cam: CAM2, build: paths3 }, ctx);
      var sl = {}, ps;
      if (full) {
        ps = picker(ctx, "Akadály", [["sza", "Nincs akadály"], ["kul", "Akadály kívül"], ["bel", "Akadály belül"]], "t19-three", load);
        r.appendChild(h("p", { class: "t19-lab", text: "Akadály (a gomb a pontokat is visszaállítja)" })); r.appendChild(ps.el);
        [["ax", "A pont, X", -600, -150, function (v) { A = [v, A[1]]; }], ["ay", "A pont, Y", 200, 500, function (v) { A = [A[0], v]; }], ["bx", "B pont, X", 150, 600, function (v) { B = [v, B[1]]; }], ["by", "B pont, Y", 200, 500, function (v) { B = [B[0], v]; }]].forEach(function (d) {
          sl[d[0]] = slider(ctx, d[1], d[2], d[3], 10, 200, mm, function (v) { d[4](v); plan(); }); r.appendChild(sl[d[0]].el);
        });
      }
      r.appendChild(h("p", { class: "t19-note", text: full ? "Két forgó csuklós kar, vízszintes síkban; a kar az akadály fölött jár, csak a lelógó szerszám ütközhet. A szerszámot egyetlen pontnak vesszük, a valóságban a szélessége is számít. Példahatárok: csuklónként 180 °/s, a TCP 400 mm/s. A lejátszás másfélszer lassabb a valóságnál." : "Két forgó csuklós kar, vízszintes síkban. A vékony vonalak a másik két út. A lejátszás másfélszer lassabb a valóságnál." }));
      function load(k) { var S = SETS[k]; A = S.A.slice(); B = S.B.slice(); O = S.o; if (full) { ps.set(k); sl.ax.set(A[0]); sl.ay.set(A[1]); sl.bx.set(B[0]); sl.by.set(B[1]); } plan(); }
      function plan() { p.stop(); M = move(type, A, B); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
      function draw() {
        var P = function (q) { return [170 + q[0] * 0.22, 204 - q[1] * 0.22]; }, L = new Labels(340, 262), z = M.at(M.T * p.pos), a = P(A), b = P(B), k = fk(z.q), n = Math.max(1, Math.round(p.pos * 60)), done = [], i, hit = O ? hitAt(M, O, OR) : null, s = "";
        [P([0, 0]), P(k.e), P(z.t)].forEach(function (q, j) { L.block(q[0], q[1], j === 2 ? 8 : 15, 1); }); L.block(a[0], a[1], 6, 1); L.block(b[0], b[1], 6, 1);
        for (i = 0; i <= n; i++) done.push(xy(P(M.at(M.T * p.pos * i / n).t)));
        if (O) { var o = P(O); s += FC(f1(o[0]), f1(o[1]), OR * 0.22, BA, "var(--soft)"); L.block(o[0], o[1], 12, 1); }
        ["j", "l", "c"].forEach(function (t) { if (t !== type) s += '<g style="opacity:.55">' + FL(path(P, move(t, A, B), 40), MC[t], 1.8, "stroke-dasharray:3 5;") + "</g>"; });
        s += FL(path(P, M), MC[type], 2, "stroke-dasharray:7 4;") + armV(P, z.q) + (p.pos > 0 ? FL(done.join(" "), MC[type], 4) : "") + dotP(a, TX, 5) + dotP(b, TX, 5) + TCPM(P(z.t));
        if (type === "c") { var S = P(helperOf(A, B)); s += dotP(S, CC, 4); L.block(S[0], S[1], 5, 1); L.put(S[0], S[1], "segédpont", fc(CC)); }
        L.put(a[0], a[1], "A", BOLD + "font-size:15px;"); L.put(b[0], b[1], "B", BOLD + "font-size:15px;"); if (O) L.put(P(O)[0], P(O)[1], "akadály", fc(BA), 12);
        svg.innerHTML = s + L.svg(); if (v3) v3.set({ A: A, B: B, O: O, type: type, z: z, M: M, pos: p.pos });
        if (g2) {
          var Z = samples(M, 60), T = M.T, c = plot({ x: 46, y: 24, w: 270, h: 104, tx: T, y0: -180, y1: 240, yt: [[-180, "−180"], [0, "0"], [180, "180"]], xt: ticks(T), xl: "idő (s)", yl: "csuklószög (fok)" });
          g2.innerHTML = c.svg + c.line(Z.map(function (q, j) { return [T * j / 60, q.q[0]]; }), C4) + c.line(Z.map(function (q, j) { return [T * j / 60, q.q[1]]; }), BR) + FL(f1(c.X(T * p.pos)) + ",20 " + f1(c.X(T * p.pos)) + ",128", TX, 1.2, DASH) +
            dotP([c.X(T * p.pos), c.Y(z.q[0])], C4, 4) + dotP([c.X(T * p.pos), c.Y(z.q[1])], BR, 4) + FT(262, 14, "R1", fc(C4)) + FT(300, 14, "R2", fc(BR));
        }
        var tx = { j: "Csuklómozgás: a két csukló egyszerre indul és egyszerre ér célba. A TCP útja ebből adódik, itt nem egyenes.", l: "Lineáris mozgás: a TCP az A és a B közti egyenesen halad. A csuklók ehhez igazodnak.", c: "Körmozgás: a TCP az A ponton, a segédponton és a B ponton átmenő köríven halad." }[type];
        var l = [[tx]];
        if (full) {
          l.push(["Idő a példahatárokkal: " + ["j", "l", "c"].map(function (t) { return { j: "csukló ", l: "lineáris ", c: "kör " }[t] + sec(move(t, A, B).T); }).join(", ") + "."]);
          if (O) l.push(hit === null ? ["Ez az út elkerüli az akadályt.", "t19-ok"] : [p.pos >= hit ? "Ütközés! A szerszám belement az akadályba. (Az ábra csak jelzi, a rajzolt kar továbbmegy.)" : "Ez az út belemegy az akadályba.", "t19-no"]);
        }
        say(box, l); p.ui();
      }
      pt.set(type); load("sza");
      return function () { p.stop(); if (v3) v3.stop(); };
    };
  }

  // --- 2. synchronised and unsynchronised joint move
  function syncWidget(el, ctx) {
    var V = [120, 120, 240], D = [90, 45, 60], NM = ["R1", "R2", "R3"], CO = [C1, C2, C4], mode = "s", r = root(el), svg = svgBox(214, "Három csukló elfordulása az idő függvényében"), box = live();
    var p = player(ctx, cont({ ms: function () { return Tm() * 1500; }, draw: function () { draw(); } }));
    var pk = picker(ctx, "Összehangolás", [["s", "Szinkron"], ["n", "Külön-külön"]], "t19-four2", function (k) { mode = k; reset(); });
    function t0(i) { return D[i] / V[i]; }
    function Tm() { return Math.max(t0(0), t0(1), t0(2)); }
    function reset() { p.stop(); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    r.appendChild(pk.el); r.appendChild(svg); r.appendChild(p.el); r.appendChild(box);
    NM.forEach(function (n, i) { r.appendChild(slider(ctx, n + " elfordulása", 10, 150, 5, D[i], deg, function (v) { D[i] = v; reset(); }).el); });
    r.appendChild(h("p", { class: "t19-note", text: "Példahatárok: R1 és R2 legfeljebb 120 °/s, R3 legfeljebb 240 °/s. A gyorsítást és a lassítást itt elhagytuk, ezért egyenesek a vonalak. A lejátszás másfélszer lassabb a valóságnál." }));
    function draw() {
      var T = Tm(), c = plot({ x: 40, y: 26, w: 250, h: 140, tx: T, y0: 0, y1: 160, yt: [[0, "0"], [50, "50"], [100, "100"], [150, "150"]], xt: ticks(T), xl: "idő (s)", yl: "elfordulás (fok)" }), s = c.svg, now = T * p.pos, ys = [], slow = [0, 1, 2].filter(function (i) { return Math.abs(t0(i) - T) < 1e-9; });
      var ord = [0, 1, 2].sort(function (a, b) { return D[b] - D[a]; }), last = -99;
      [0, 1, 2].forEach(function (i) { var e = mode === "s" ? T : t0(i); s += c.line([[0, 0], [e, D[i]], [T, D[i]]], CO[i], 3); s += dotP([c.X(Math.min(now, T)), c.Y(D[i] * Math.min(1, now / e))], CO[i], 4.5); });
      ord.forEach(function (i) { ys[i] = Math.max(c.Y(D[i]) + 4.5, last + 15); last = ys[i]; });
      var over = Math.max(0, last - 168); // keep the lowest label above the axis
      ord.forEach(function (i) { s += FT(296, f1(ys[i] - over), NM[i], fc(CO[i]), "start"); });
      s += FL(f1(c.X(now)) + ",24 " + f1(c.X(now)) + ",166", TX, 1.2, DASH);
      svg.innerHTML = s;
      var w = slow.map(function (i) { return NM[i]; }).join(" és "), l = [];
      l.push([(slow.length === 3 ? "Mindhárom csuklónak ugyanannyi idő kell: " : (slow.length > 1 ? "A legtöbb idő ezeknek a csuklóknak kell: " : "A legtöbb idő a következő csuklónak kell: ") + w + ", ") + sec(T) + "."]);
      if (mode === "s") l.push(["Szinkron: mindhárom egyszerre érkezik. Sebességük: " + NM.map(function (n, i) { return n + " " + dps(D[i] / T); }).join(", ") + ".", "t19-ok"]);
      else l.push(slow.length === 3 ? ["Most véletlenül egyszerre érnek célba."] : ["Összehangolás nélkül mindegyik a saját határán fut: " + NM.map(function (n, i) { return n + " " + sec(t0(i)); }).join(", ") + ". A mozgás így sem ér véget hamarabb."]);
      say(box, l); p.ui();
    }
    pk.set(mode); reset();
    return function () { p.stop(); };
  }

  // --- 3. circular move from three points
  var WX = 340, WY = 240, CS = 0.49;                              // workspace half sizes (mm) and drawing scale
  function inWork(C) { // exact: the end points and every axis-direction extreme that lies on the arc
    var fs = [0, 1].concat([0, 90, 180, 270].map(function (a) { return ((((a - C.a0) * (C.sw > 0 ? 1 : -1)) % 360 + 360) % 360) / Math.abs(C.sw); }).filter(function (f) { return f < 1; }));
    return fs.every(function (f) { var q = C.at(f); return Math.abs(q[0]) <= WX + 1e-6 && Math.abs(q[1]) <= WY + 1e-6; });
  }
  function circleWidget(el, ctx) {
    var K0 = [-180, -60], H, E, r = root(el), svg = svgBox(252, "Körmozgás: rögzített kezdőpont, mozgatható segédpont és végpont, a rajtuk átmenő körív"), box = live(), sl = {}, C, bad, pic = h("div"), v3;
    var SETS = { fel: [[0, 100], [180, -60]], le: [[0, -200], [180, -60]], nagy: [[60, 160], [-60, -160]], egy: [[20, -60], [200, -60]] };
    var p = player(ctx, cont({ ms: function () { return C ? Math.max(900, C.len / 300 * 1000) : 1000; }, draw: function () { draw(); } }));
    var pk = picker(ctx, "Kiinduló helyzet", [["fel", "Fölső ív"], ["le", "Alsó ív"], ["nagy", "Hosszú ív"], ["egy", "Egy egyenesen"]], "t19-four2", load);
    r.appendChild(pk.el); r.appendChild(pic); r.appendChild(p.el); r.appendChild(box);
    v3 = three(pic, svg, { label: "Körmozgás: rögzített kezdőpont, mozgatható segédpont és végpont, a rajtuk átmenő körív.", ratio: 1.4, cam: { yaw: -80, pitch: 50, at: [0, 5, 30], r: 325 }, floor: { z: -12 }, build: circ3 }, ctx);
    [["hx", "segédpont, X", 300, function (v) { H = [v, H[1]]; }], ["hy", "segédpont, Y", 200, function (v) { H = [H[0], v]; }], ["ex", "végpont, X", 300, function (v) { E = [v, E[1]]; }], ["ey", "végpont, Y", 200, function (v) { E = [E[0], v]; }]].forEach(function (d) {
      sl[d[0]] = slider(ctx, d[1], -d[2], d[2], 20, 0, mm, function (v) { d[3](v); pk.set(""); plan(); }); r.appendChild(sl[d[0]].el);
    });
    r.appendChild(h("p", { class: "t19-note", text: "A szaggatott téglalap a robot munkatere ebben a példában (" + 2 * WX + "\u00a0×\u00a0" + 2 * WY + "\u00a0mm). A kezdőpont az, ahol a szerszám éppen áll, ezért nem mozgatható." }));
    function load(k) { H = SETS[k][0].slice(); E = SETS[k][1].slice(); pk.set(k); sl.hx.set(H[0]); sl.hy.set(H[1]); sl.ex.set(E[0]); sl.ey.set(E[1]); plan(); }
    function plan() {
      p.stop(); C = arc3(K0, H, E); bad = null;
      if (dist(K0, E) < 1) bad = "A végpont a kezdőpontra esik, így csak két különböző pont van. Végtelen sok kör megy át rajtuk, ezért a teljes kört jellemzően két ívből rakjuk össze.";
      else if (dist(K0, H) < 1 || dist(H, E) < 1) bad = "A segédpont egy másik pontra esik, így csak két különböző pont van. Ez nem határoz meg kört.";
      else if (!C) { var m = Math.abs((H[0] - K0[0]) * (E[1] - K0[1]) - (H[1] - K0[1]) * (E[0] - K0[0])); var R0 = m < 1e-6 ? 0 : dist(K0, H) * dist(H, E) * dist(K0, E) / (2 * m); bad = (m < 1e-6 ? "A három pont egy egyenesen van: nincs kör, amely mindhármon átmegy." : R0 >= 1000 ? "A három pont szinte egy egyenesen van: a kör óriási lenne (sugara " + mm(R0) + "), és egy apró hiba is egészen más ívet adna." : "A három pont túl közel van egymáshoz, vagy majdnem egy egyenesre esik: egy apró hiba is egészen más ívet adna. Vidd távolabb egymástól a pontokat!") + " A körmozgás így nem indítható."; }
      else if (!inWork(C)) { bad = "Az ív kilógna a robot munkateréből, ezért ez a mozgás nem hajtható végre. Mozgasd közelebb a pontokat!"; }
      if (bad) C = null;
      p.pos = ctx && ctx.reducedMotion && C ? 1 : 0; draw();
    }
    function draw() {
      var S = CS, P = function (q) { return [170 + q[0] * S, 126 - q[1] * S]; }, L = new Labels(340, 252), k = P(K0), g = P(H), e = P(E), s = '<rect x="' + f1(170 - WX * S) + '" y="' + f1(126 - WY * S) + '" width="' + f1(2 * WX * S) + '" height="' + f1(2 * WY * S) + '" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 5"/>', i, d = [], f = [], t = C ? P(C.at(p.pos)) : k;
      if (C) {
        for (i = 0; i <= 80; i++) { d.push(xy(P(C.at(i / 80)))); f.push(xy(P(C.at(i / 80 * p.pos)))); }
        if (Math.abs(C.c[0]) + C.R < WX - 4 && Math.abs(C.c[1]) + C.R < WY - 4) { var c = P(C.c); s += FC(f1(c[0]), f1(c[1]), f1(C.R * S), "var(--border)", "none") + FL(f1(c[0] - 4) + "," + f1(c[1]) + " " + f1(c[0] + 4) + "," + f1(c[1]), BR, 1.5) + FL(f1(c[0]) + "," + f1(c[1] - 4) + " " + f1(c[0]) + "," + f1(c[1] + 4), BR, 1.5); L.block(c[0], c[1], 5, 1); }
        s += FL(d.join(" "), CC, 2, "stroke-dasharray:6 4;") + (p.pos > 0 ? FL(f.join(" "), CC, 4.5) : "");
        for (i = 0; i <= 16; i++) { var z = P(C.at(i / 16)); L.block(z[0], z[1], 6, 0.5); }
        var m1 = P(C.at(0.72)), m2 = P(C.at(0.74)); s += FA(+f1(m1[0]), +f1(m1[1]), +f1(m2[0]), +f1(m2[1]), CC);
      }
      [k, g, e, t].forEach(function (q) { L.block(q[0], q[1], 7, 1); });
      s += dotP(k, TX, 5.5) + dotP(e, TX, 5.5) + dotP(g, CC, 5.5) + TCPM(t);
      L.put(k[0], k[1], "kezdőpont", BOLD); L.put(g[0], g[1], "segédpont", fc(CC)); L.put(e[0], e[1], "végpont", BOLD);
      svg.innerHTML = s + L.svg(); if (v3) v3.set({ K: K0, H: H, E: E, C: C, pos: p.pos });
      say(box, bad ? [[bad, "t19-no"]] : [["A körív sugara " + mm(C.R) + ", hossza " + mm(C.len) + ", középponti szöge " + deg(Math.abs(C.sw)) + "."], ["Az irány az óramutató járásával " + (C.sw > 0 ? "ellentétes" : "megegyező") + ", mert a szerszám a segédponton át megy a végpontba."]]);
      p.ui(); if (!C) p.el.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
    }
    load("fel");
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 4. which motion type?
  var TASKS = [
    { t: "A fúvóka 100 mm-t ereszkedik a munkadarab felszínéhez. Mellette, 5 mm-re egy szorító áll.", v: { l: [2, "Jó választás. Az egyenes út kiszámítható, a fúvóka nem tér ki a szorító felé."], j: [0, "Nem célszerű. A csuklómozgás útja általában nem egyenes, és kis kitérés is ütközés lehet."], c: [0, "Nem célszerű. A körív oldalra tér ki, éppen a szorító mellett."] } },
    { t: "Ragasztócsíkot kell húzni egy egyenes él mentén, végig azonos sebességgel.", v: { l: [2, "Jó választás. Egyenes pálya és előírt TCP-sebesség kell, a lineáris mozgás mindkettőt adja."], j: [0, "Nem célszerű. Nem követi biztosan az élt, és a TCP sebessége sincs előírva."], c: [0, "Nem célszerű. Az egyenes élt a körív nem követi."] } },
    { t: "A ragasztócsík egy 40 mm sugarú, lekerekített sarokhoz ér.", v: { c: [2, "Jó választás. Egy segédponttal a sarok közepén pontosan leírható az ív."], l: [1, "Megoldható sok rövid egyenessel, de sok pont kell hozzá, és a sarok szögletes marad."], j: [0, "Nem célszerű. A TCP útja nincs előírva, a csík letérne a sarokról."] } },
    { t: "Egy kerek fedél pereme mentén, teljes körben kell tömítőanyagot felhordani.", v: { c: [2, "Jó választás. A teljes kört jellemzően két ívből rakjuk össze."], l: [1, "Megoldható sok rövid egyenessel, de sok pont kell hozzá, és csak közelíti a kört."], j: [0, "Nem célszerű. A csuklómozgás nem írja elő a TCP útját."] } },
    { t: "Egy csapot kell betolni egy szűk furatba.", v: { l: [2, "Jó választás. A csap a furat tengelye mentén, egyenesen halad, nem feszül be."], j: [0, "Nem célszerű. Ha a TCP letér a furat tengelyéről, a csap megszorul."], c: [0, "Nem célszerű. A furat egyenes, a csap útja sem lehet íves."] } },
    { t: "Két pont között egy oszlop áll a csuklómozgás útjában. Az egyenes út szabad.", v: { l: [2, "Jó választás. Az egyenes útról tudjuk, hogy szabad, és nem kell hozzá újabb pont."], j: [2, "Jó választás, ha egy köztes pontot is felveszünk, amely elviszi a kart az oszlop mellett. Ott átsimítással nem kell megállni."], c: [1, "Megoldható, ha az ív az oszlop mellett halad el, de ellenőrizni kell az egész ívet."] } },
    { t: "Egy fedelet a robot egyik oldaláról az ellentétes oldalára kell vinni, azonos magasságban. A két pontot összekötő egyenes a robot saját függőleges tengelyén menne át.", v: { j: [2, "Jó választás. A csuklók a célszögükre fordulnak, a szerszám nagy ívben kerüli meg a robot törzsét. A tényleges utat azért itt is ellenőrizni kell."], l: [0, "Nem jó. Az egyenes ott vezetne át, ahol maga a robot áll, ezért nem járható végig."], c: [1, "Megoldható lehet, ha az ív kikerüli a robotot, és minden pontja elérhető. Segédpont is kell hozzá, pedig semmi nem kíván körívet."] } },
    { t: "Karbantartás után a kar tetszőleges helyzetben áll. Vissza kell vinni az alaphelyzetbe, a környék szabad.", v: { j: [2, "Jó választás. A csuklók a saját célszögükre fordulnak, közben szingularitás sem akasztja meg."], l: [1, "Megoldható lehet, de útközben szingularitáson vagy csuklóhatáron megakadhat."], c: [0, "Nem célszerű. Ívre nincs szükség, és az út közben szintén megakadhat."] } }
  ];
  function chooserWidget(el, ctx) {
    var i = 0, ans = {}, r = root(el), lab = h("p", { class: "t19-lab" }), q = h("p"), box = live();
    var pk = picker(ctx, "Mozgástípus", [["j", "Csukló"], ["l", "Lineáris"], ["c", "Kör"]], "t19-three", function (k) { ans[i] = k; draw(); });
    var bp = btn("← Előző", function () { touch(ctx); i--; draw(); }), bn = btn("Következő →", function () { touch(ctx); i++; draw(); });
    [lab, q, pk.el, box, h("div", { class: "t19-four2" }, [bp, bn])].forEach(function (e) { r.appendChild(e); });
    function draw() {
      var T = TASKS[i], a = ans[i], n = Object.keys(ans).length;
      lab.textContent = i + 1 + ". helyzet a " + TASKS.length + "-ból"; q.textContent = nb(T.t); pk.set(a || ""); bp.disabled = i === 0; bn.disabled = i === TASKS.length - 1;
      say(box, a ? [[T.v[a][1], ["t19-no", null, "t19-ok"][T.v[a][0]]], [n === TASKS.length ? "Mind a nyolc helyzetre válaszoltál. Jól illő választás: " + Object.keys(ans).filter(function (k) { return TASKS[k].v[ans[k]][0] === 2; }).length + "." : "Nézd meg a másik két típus indoklását is!"]] : [["Válassz mozgástípust! Néhol több jó megoldás is van."]]);
    }
    draw();
  }

  // --- 5. singularity
  function singWidget(el, ctx) {
    var kind = "out", type = "l", dl = 30, r = root(el), svg = svgBox(272, "Felülnézet: kétcsuklós kar egyenes út mentén, a szinguláris helyzet közelében"), g = svgBox(196, "A két csukló szükséges sebessége az idő függvényében"), box = live(), CAP = 400, pic = h("div"), v3;
    var p = player(ctx, cont({ ms: function () { return singPath(kind, dl).T * 2000; }, draw: function () { draw(); } }));
    var pk = picker(ctx, "Hol van a szinguláris helyzet?", [["out", "Kinyújtás felé"], ["in", "A talp mellett"]], "t19-four2", function (k) { kind = k; if (v3) v3.look({ at: k === "out" ? [300, 130, 110] : [0, 90, 170] }); reset(); });
    var pt = picker(ctx, "Mozgástípus", [["l", "Lineáris"], ["j", "Csukló"]], "t19-four2", function (k) { type = k; reset(); });
    r.appendChild(h("p", { class: "t19-lab", text: "Melyik szinguláris helyzet felé?" })); r.appendChild(pk.el); r.appendChild(h("p", { class: "t19-lab", text: "Mozgástípus" })); r.appendChild(pt.el); r.appendChild(pic); r.appendChild(g); r.appendChild(p.el);
    v3 = three(pic, svg, { label: "Kétcsuklós kar egyenes út mentén, a szinguláris helyzet közelében.", ratio: 1.35, cam: { yaw: -78, pitch: 40, at: [300, 130, 110], r: 500 }, build: sing3 }, ctx);
    var sd = slider(ctx, "távolság a szinguláris helyzettől", 0, 150, 5, dl, mm, function (v) { dl = v; reset(); }); r.appendChild(sd.el); r.appendChild(box);
    r.appendChild(h("p", { class: "t19-note", text: "Modell: két egyforma, 400 mm-es tagból álló kar, amely vízszintes síkban mozog. Szinguláris helyzete a teljesen kinyújtott helyzet, és az is, amikor a TCP az R1 tengelyére kerül (összecsukott kar). A lineáris mozgásnál a TCP végig 400 mm/s-mal halad, a gyorsítást elhagytuk. A csuklómozgás ugyanannyi idő alatt ér ugyanabba a pontba. A 180 °/s-os csuklósebesség-határ példaérték. A lejátszás fele olyan gyors, mint a valóság." }));
    function reset() { p.stop(); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    function draw() {
      var S = kind === "out" ? 0.34 : 0.29, O = kind === "out" ? [54, 162] : [170, 136], P = function (q) { return [O[0] + q[0] * S, O[1] - q[1] * S]; }, W = singPath(kind, dl), L = new Labels(340, 272), z = singAt(kind, dl, type, p.pos), s = "", i, k = fk(z.q), a = P(W.A), b = P(W.B), N = 240, w = [[], []], tr = [], mx = [0, 0], inf = dl === 0 && type === "l";
      [P([0, 0]), P(k.e)].forEach(function (q) { L.block(q[0], q[1], 15, 1); }); L.block(P(k.t)[0], P(k.t)[1], 7, 1);
      for (i = 0; i <= N; i++) { var q = singAt(kind, dl, type, i / N), v = q.w; tr.push(xy(P(fk(q.q).t))); if (v) [0, 1].forEach(function (j) { mx[j] = Math.max(mx[j], Math.abs(v[j])); w[j].push([W.T * i / N, v[j]]); }); }
      if (kind === "out") { var o = []; for (i = -36; i <= 36; i++) o.push(xy(P([800 * cs(i), 800 * sn(i)]))); s += FL(o.slice(20).join(" "), BR, 1.5, "stroke-dasharray:3 4;") + FT(300, 262, "a kar határa", MUT, "end"); }
      s += FL(tr.join(" "), MC[type], 2.5, "stroke-dasharray:7 4;") + armV(P, z.q) + dotP(a, TX, 4.5) + dotP(b, TX, 4.5) + TCPM(P(k.t));
      L.put(a[0], a[1], "A", BOLD + "font-size:15px;"); L.put(b[0], b[1], "B", BOLD + "font-size:15px;"); svg.innerHTML = s + L.svg();
      if (v3) { var TR3 = []; for (i = 0; i <= 60; i++) TR3.push(fk(singAt(kind, dl, type, i / 60).q).t); v3.set({ kind: kind, type: type, tr: TR3, q: z.q, A: W.A, B: W.B }); }
      var c = plot({ x: 46, y: 26, w: 276, h: 130, tx: W.T, y0: -CAP, y1: CAP, yt: [[-400, "−400"], [-180, "−180"], [0, "0"], [180, "180"], [400, "400"]], xt: ticks(W.T), xl: "idő (s)", yl: "csuklósebesség (°/s)" }), X = c.X(W.T * p.pos), lim = [180, -180].map(function (v) { return dashed([46, c.Y(v)], [322, c.Y(v)], BA); }).join("");
      s = c.svg + lim + c.line(w[0], C4, 3) + c.line(w[1], BR, 3) + FL(f1(X) + ",24 " + f1(X) + ",156", TX, 1.2, DASH) + FT(262, 14, "R1", fc(C4)) + FT(300, 14, "R2", fc(BR));
      if (inf && kind === "in") s += FL(f1(c.X(W.T / 2)) + "," + f1(c.Y(0)) + " " + f1(c.X(W.T / 2)) + "," + f1(c.Y(-CAP)), C4, 3); // the half turn in no time
      if (z.w) s += dotP([X, c.Y(z.w[0])], C4, 4) + dotP([X, c.Y(z.w[1])], BR, 4);
      g.innerHTML = s;
      var top = Math.max(mx[0], mx[1]), wh = mx[0] >= mx[1] ? "R1" : "R2", l = [];
      if (type === "j") l.push(["Csuklómozgás: a legnagyobb csuklósebesség " + dps(top) + ", a határ alatt marad.", "t19-ok"], ["Mindkét csukló egyszerűen a célszögére fordul. A TCP közben nem az egyenesen halad."]);
      else if (inf) l.push([kind === "out" ? "Az út vége maga a kinyújtott helyzet: a csuklóknak ott elvileg végtelen gyorsan kellene fordulniuk." : "Az út áthalad az R1 tengelyén: ha a kar megtartja a könyökállását, az R1-nek egyetlen pillanat alatt fél fordulatot kellene tennie.", "t19-no"], ["Ilyen sebesség nincs, a TCP nem tarthatja a 400 mm/s-ot." + (kind === "in" ? " A grafikonon a függőleges vonal jelzi ezt a pillanatot." : "")]);
      else if (top > JV) l.push(["A legnagyobb szükséges csuklósebesség " + dps(top) + " (" + wh + "), a határ 180 °/s.", "t19-no"], ["Ezt a csukló nem tudja. A robot az előírt sebességgel nem mehet végig: gyártótól függően lelassul vagy hibával megáll."]);
      else l.push(["A legnagyobb szükséges csuklósebesség " + dps(top) + " (" + wh + "), a határ alatt marad.", "t19-ok"], ["Elég messze vagyunk a szinguláris helyzettől, az egyenes végigjárható."]);
      if (top > CAP && !inf) l.push(["A grafikon 400 °/s-nál levágja a vonalat."]);
      say(box, l); p.ui();
    }
    pk.set(kind); pt.set(type); reset();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 6. speed profile
  function profWidget(el, ctx) {
    var st = { s: 500, v: 250, a: 500 }, r = root(el), svg = svgBox(222, "Sebességprofil: a sebesség az idő függvényében, alatta a megtett út"), box = live(), M, sl = {};
    var SETS = { pl: [500, 250, 500], ha: [125, 250, 500], ro: [80, 250, 500], la: [100, 250, 1200] };
    var p = player(ctx, cont({ ms: function () { return clip(M.T, 0.8, 5) * 1000; }, draw: function () { draw(); } }));
    var pk = picker(ctx, "Példák", [["pl", "500 mm"], ["ha", "125 mm"], ["ro", "80 mm"], ["la", "Labor: 100 mm"]], "t19-four2", function (k) { st = { s: SETS[k][0], v: SETS[k][1], a: SETS[k][2] }; ["s", "v", "a"].forEach(function (j) { sl[j].set(st[j]); }); reset(); });
    r.appendChild(h("p", { class: "t19-lab", text: "Példák 250 mm/s sebességgel, 500 mm/s² gyorsulással (a laborpéldánál 1200 mm/s²)" })); r.appendChild(pk.el); r.appendChild(svg); r.appendChild(p.el);
    [["s", "út", 20, 1000, 5, mm], ["v", "előírt sebesség", 50, 500, 10, function (v) { return num(v, 0) + " mm/s"; }], ["a", "gyorsulás és lassulás", 100, 2000, 50, function (v) { return num(v, 0) + " mm/s²"; }]].forEach(function (d) { sl[d[0]] = slider(ctx, d[1], d[2], d[3], d[4], st[d[0]], d[5], function (v) { st[d[0]] = v; pk.set(""); reset(); }); r.appendChild(sl[d[0]].el); });
    r.appendChild(box); r.appendChild(h("p", { class: "t19-note", text: "A gyorsulás és a lassulás itt egyforma. Az 5 másodpercnél hosszabb mozgásokat felgyorsítva, a 0,8 másodpercnél rövidebbeket lassítva játsszuk le." }));
    function reset() { p.stop(); M = prof(st.s, st.v, st.a); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    function draw() {
      var c = plot({ x: 46, y: 26, w: 276, h: 110, tx: M.T, y0: 0, y1: 520, yt: [[0, "0"], [250, "250"], [500, "500"]], xt: ticks(M.T), xl: "idő (s)", yl: "sebesség (mm/s)" }), now = M.T * p.pos, z = M.at(now), pts = [[0, 0], [M.ta, M.p], [M.ta + M.tc, M.p], [M.T, 0]], x = 24 + z[0] / st.s * 292;
      svg.innerHTML = c.svg + '<polygon points="' + pts.map(function (k) { return f1(c.X(k[0])) + "," + f1(c.Y(k[1])); }).join(" ") + '" style="fill:var(--soft);stroke:none"/>' + dashed([46, c.Y(st.v)], [322, c.Y(st.v)], BA) + c.line(pts, LC, 3.5) + FL(f1(c.X(now)) + ",22 " + f1(c.X(now)) + ",136", TX, 1.2, DASH) + dotP([c.X(now), c.Y(z[1])], C4, 5) +
        FL("24,190 316,190", BR, 5, "stroke-linecap:round;") + dotP([24, 190], TX, 4) + dotP([316, 190], TX, 4) + TCPM([x, 190]) + FT(24, 214, "0 mm", "", "middle") + FT(316, 214, nb(st.s + " mm"), "", "end") + FT(170, 214, nb("megtett út: " + num(z[0], 0) + " mm"), fc(C4));
      var L = st.v * st.v / st.a, l = [];
      if (M.tri) l.push(["Háromszög: a mozgás csak " + num(M.p, 0) + " mm/s-ig gyorsul, az előírt " + num(st.v, 0) + " mm/s-ot nem éri el."], ["Gyorsít " + sec(M.ta) + ", lassít " + sec(M.ta) + ", összesen " + sec(M.T) + "."]);
      else if (M.tc < 1e-9) l.push(["Határeset: a mozgás éppen eléri az előírt sebességet, és rögtön lassít."], ["Gyorsít " + sec(M.ta) + ", lassít " + sec(M.ta) + ", összesen " + sec(M.T) + "."]);
      else l.push(["Trapéz: gyorsít, állandó sebességgel halad, lassít."], ["Gyorsít " + sec(M.ta) + ", állandó " + sec(M.tc) + ", lassít " + sec(M.ta) + ", összesen " + sec(M.T) + "."]);
      l.push(["Határ: v²/a = " + num(L, L < 10 ? 1 : 0) + " mm. Ennél rövidebb úton lesz háromszög a profil."]);
      say(box, l); p.ui();
    }
    pk.set("pl"); reset();
    return function () { p.stop(); };
  }

  // --- 7. exact stop and smoothing side by side
  function zoneWidget(el, ctx) {
    var R = 50, V = 300, r = root(el), svg = svgBox(236, "Két robot útja a P1, P2, P3 pontokon: pontos megállással és átsimítással"), g = svgBox(176, "A két robot sebessége az idő függvényében"), box = live(), E, Z, pic = h("div"), v3;
    var p = player(ctx, cont({ ms: function () { return E.T * 1300; }, draw: function () { draw(); } }));
    r.appendChild(pic); r.appendChild(g); r.appendChild(p.el);
    v3 = three(pic, svg, { label: "Két szerszám útja a P1, P2, P3 pontokon: pontos megállással és átsimítással.", ratio: 1.3, cam: { yaw: -80, pitch: 46, at: [150, -140, 30], r: 262 }, floor: { z: -16 }, build: zone3 }, ctx);
    r.appendChild(slider(ctx, "átsimítás sugara (zóna)", 10, 150, 5, R, mm, function (v) { R = v; reset(); }).el); r.appendChild(box);
    r.appendChild(h("p", { class: "t19-note", text: "A szürke szaggatott ív a zóna széle: itt tér le az út az egyenesről. Mindkét szakasz 300 mm, az előírt sebesség 300 mm/s, a gyorsulás 600 mm/s². A lekerekítést negyedkörnek vettük, amelyen a szerszám annyira lassít, hogy a kanyarodáshoz szükséges gyorsulás se legyen több 600 mm/s²-nél. A valódi vezérlők gyártónként más görbét is használhatnak. A lejátszás kissé lassított." }));
    function reset() { p.stop(); E = corner(0, V); Z = corner(R, V); p.pos = ctx && ctx.reducedMotion ? 1 : 0; draw(); }
    function draw() {
      var S = 0.6, P = function (q) { return [70 + q[0] * S, 34 + q[1] * S]; }, now = E.T * p.pos, e = E.at(now), z = Z.at(now), c2 = P([LEG, 0]), pts = [], i, L = new Labels(340, 236);
      for (i = 0; i <= 120; i++) pts.push(Z.at(Z.T * i / 120));
      var a = P([0, 0]), b = P([LEG, LEG]), zo = []; // edge of the zone, only the part between the two legs
      for (i = 0; i <= 20; i++) zo.push(xy(P([LEG - R * cs(i * 4.5), R * sn(i * 4.5)])));
      var s = FL(zo.join(" "), BR, 1.5, "stroke-dasharray:3 4;");
      s += FL([a, c2, b].map(xy).join(" "), LC, 2.5, "stroke-dasharray:6 4;") + FL(pts.map(function (k) { return xy(P(k.p)); }).join(" "), C4, 3.5) + dotP(a, TX, 5) + dotP(c2, TX, 5) + dotP(b, TX, 5);
      s += FT(f1(a[0]), 22, "P1", BOLD) + FT(f1(c2[0] + 14), 22, "P2", BOLD) + FT(f1(b[0] + 12), f1(b[1] + 5), "P3", BOLD, "start") + dotP(P(e.p), LC, 6) + TCPM(P(z.p)) +
        FC(24, 134, 6, LC, LC) + FT(38, 139, "pontos megállás", fc(LC), "start") + TCPM([24, 160]) + FT(38, 165, "átsimítás", fc(C4), "start");
      svg.innerHTML = s; if (v3) v3.set({ R: R, e: e.p, z: z.p, pts: pts.map(function (k) { return k.p; }) });
      var c = plot({ x: 46, y: 26, w: 276, h: 106, tx: E.T, y0: 0, y1: 330, yt: [[0, "0"], [150, "150"], [300, "300"]], xt: ticks(E.T), xl: "idő (s)", yl: "sebesség (mm/s)" }), v1 = [], v2 = [];
      for (i = 0; i <= 300; i++) { v1.push([E.T * i / 300, E.at(E.T * i / 300).v]); v2.push([Z.T * i / 300, Z.at(Z.T * i / 300).v]); }
      g.innerHTML = c.svg + c.line(v1, LC, 2.5, "stroke-dasharray:6 4;") + c.line(v2, C4, 3) + FL(f1(c.X(now)) + ",22 " + f1(c.X(now)) + ",132", TX, 1.2, DASH) + dotP([c.X(now), c.Y(e.v)], LC, 4.5) + dotP([c.X(now), c.Y(z.v)], C4, 4.5);
      say(box, [["Pontos megállás: " + sec(E.T) + ". Átsimítás: " + sec(Z.T) + ", tehát " + sec(E.T - Z.T) + "-mal rövidebb."], ["Az átsimított út " + num(Z.gap, 0) + " mm-re halad el a P2 mellett, nem érinti."], [Z.vc < V - 0.5 ? "A kanyarban " + num(Z.vc, 0) + " mm/s-ra lassul, de nem áll meg." : "Ekkora sugárnál a kanyarban sem kell lassítania."]]);
      p.ui();
    }
    reset();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // --- 8. moves of the simulated cell: straight distance and measured length of the joint move.
  // Lid: side view, curve calculated from the stored joint angles (joint 1 stays at 0, the arm flips over the robot; 2904 mm).
  // Cubes: top view in the tray frame, robot axis at (0, -568); there the arc is only a sketch.
  var TR = {
    f: { n: "Fedél", d: 1200, L: 2904 },
    a: { n: "1. átállás", A: [150, -150], B: [-150, 150], d: 425, L: 459 },
    b: { n: "2. átállás", A: [-150, 150], B: [150, 0], d: 336, L: 349 },
    c: { n: "3. átállás", A: [-150, 150], B: [-150, 0], d: 151, L: 153 }
  };
  function lidArm(f) { // f 0..1 -> [shoulder, elbow, wrist, TCP], x from the robot axis, z above the base (mm)
    var q2 = 24.13 - 58.35 * f, q3 = 76.25 - 137.92 * f, q5 = 79.62 - 163.73 * f, a = q2, b = q2 + q3, c = q2 + q3 + q5, p = [[0, 154.5]];
    [[380, a], [420, b], [240, c]].forEach(function (k, i) { p.push([p[i][0] + k[0] * sn(k[1]), p[i][1] + k[0] * cs(k[1])]); });
    return p;
  }
  var LID = { yaw: -72, pitch: 12, at: [0, 0, 560], r: 760 }, NEAR = { yaw: -58, pitch: 40, at: [0, -230, 170], r: 530 };
  function lidWidget(el, ctx) {
    var k = "f", type = "l", r = root(el), svg = svgBox(310, ""), g = svgBox(104, "Az egyenes távolság és a csuklómozgás útjának összehasonlítása"), box = live(), note = h("p", { class: "t19-note" }), pic = h("div"), v3;
    var p = player(ctx, cont({ ms: function () { return 4500; }, draw: function () { draw(); } }));
    var pk = picker(ctx, "Átállás", Object.keys(TR).map(function (i) { return [i, TR[i].n + ", " + mm(TR[i].d)]; }), "t19-four2", function (i) { k = i; if (v3) v3.look(k === "f" ? LID : NEAR); reset(); });
    var pt = picker(ctx, "Mozgástípus", [["l", "Lineáris"], ["j", "Csukló"]], "t19-four2", function (i) { type = i; reset(); });
    [h("p", { class: "t19-lab", text: "Melyik átállás?" }), pk.el, h("p", { class: "t19-lab", text: "Mozgástípus" }), pt.el, pic, p.el, g, box, note].forEach(function (e) { r.appendChild(e); });
    v3 = three(pic, svg, { label: "A robot átteszi a tárgyat az A pontból a B pontba: az egyenes és a csuklómozgás útja.", ratio: 1.2, cam: LID, build: function (b, s) { (s.T ? near3 : lid3)(b, s); } }, ctx);
    function reset() { p.stop(); p.pos = ctx && ctx.reducedMotion ? 0.5 : 0; draw(); }
    function side(lin) {
      var P = function (q) { return [165 + q[0] * 0.2, 280 - q[1] * 0.2]; }, f = lin ? 0 : p.pos, K = lidArm(f), J = K.map(P), a = P(lidArm(0)[3]), b = P(lidArm(1)[3]), top = P([0, 1193]), all = [], done = [], i, s = "";
      for (i = 0; i <= 80; i++) { all.push(xy(P(lidArm(i / 80)[3]))); done.push(xy(P(lidArm(i / 80 * f)[3]))); }
      s += GROUND(120, 210, 280) + '<path d="M141 280 L141 246 Q141 226 165 226 Q189 226 189 246 L189 280 Z" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/>' + FT(165, 304, "a robot törzse", BOLD);
      s += dashed([top[0], top[1]], [330, top[1]], BR) + dashed([a[0], a[1]], [330, a[1]], BR) + FL("324," + f1(top[1]) + " 324," + f1(a[1]), BR, 1.5) + FT(318, 74, "kb. 1 m", fc(BR), "end");
      s += '<g style="opacity:' + (lin ? 0.5 : 1) + '">' + FL(all.join(" "), JC, 2, "stroke-dasharray:7 4;") + "</g>";
      s += '<g style="opacity:' + (lin ? 0.55 : 1) + '">' + TUBE(J[0], J[1]) + TUBE(J[1], J[2]) + TUBE(J[2], J[3], 5) + SYM("", J[0]) + SYM("", J[1]) + SYM("", J[2]) + "</g>";
      if (!lin && f > 0) s += FL(done.join(" "), JC, 4);
      s += '<g style="opacity:' + (lin ? 1 : 0.5) + '">' + FL(xy(a) + " " + xy(b), LC, lin ? 4 : 2) + "</g>";
      if (lin) s += FL("154," + f1(a[1] - 11) + " 176," + f1(a[1] + 11), BA, 4) + FL("154," + f1(a[1] + 11) + " 176," + f1(a[1] - 11), BA, 4);
      s += dotP(a, TX, 5) + dotP(b, TX, 5) + TCPM(J[3]);
      s += FT(f1(a[0]), 263, "A", BOLD + "font-size:15px;") + FT(f1(a[0]), 279, "tálca", MUT) + FT(f1(b[0]), 263, "B", BOLD + "font-size:15px;") + FT(f1(b[0] + 4), 279, "lerakóhely", MUT);
      s += FT(6, 16, "oldalnézet", BOLD, "start") + (lin ? "" : FT(334, 16, nb("magasság: " + mm(K[3][1])), fc(JC), "end"));
      svg.setAttribute("aria-label", "Oldalnézet: a fedél az A pontból a robot túloldalán lévő B pontba kerül. Az egyenes a robot törzsén menne át, a csuklómozgás íve a robot fölött vezet.");
      return s;
    }
    function above(lin) {
      var T = TR[k], P = function (q) { return [150 + q[0] * 0.24, 74 - q[1] * 0.24]; }, a = P(T.A), b = P(T.B), o = P([0, -568]), v = plus(b, a, -1), m = plus(a, v, 0.5), n = [v[1], -v[0]], w = plus(m, o, -1), s = "";
      if (n[0] * w[0] + n[1] * w[1] < 0) n = [-n[0], -n[1]]; // bulges away from the robot
      s += FR(95, 19, 110, 110, "var(--border)", "var(--soft)", 6) + FT(150, 145, "tálca", MUT) + FC(o[0], f1(o[1]), 30, BR, "var(--soft)") + FC(o[0], f1(o[1]), 4, TX, TX) + FT(110, f1(o[1] - 3), "a robot", BOLD, "end") + FT(110, f1(o[1] + 13), "saját tengelye", "", "end");
      s += '<g style="opacity:' + (lin ? 1 : 0.5) + '">' + FL(xy(a) + " " + xy(b), LC, lin ? 4 : 2) + "</g>" + '<g style="opacity:' + (lin ? 0.5 : 1) + '"><path d="M' + xy(a) + " Q " + xy(plus(m, n, 0.3)) + " " + xy(b) + '" style="fill:none;stroke:' + JC + ";stroke-width:" + (lin ? 2 : 4) + ';stroke-dasharray:8 5"/></g>' + dotP(a, TX, 5) + dotP(b, TX, 5);
      [[a, "A"], [b, "B"]].forEach(function (z) { var left = z[0][0] < 150; s += FT(left ? 88 : 212, f1(z[0][1] + 5), z[1], BOLD + "font-size:15px;", left ? "end" : "start"); });
      s += FT(212, 30, "az ív vázlat", fc(JC), "start") + FT(6, 16, "felülnézet", BOLD, "start");
      svg.setAttribute("aria-label", "Felülnézet: rövid átállás a tálca fölött, a robot tengelyétől távol. Az egyenes és a csuklómozgás vázlatos íve.");
      return s;
    }
    function draw() {
      var T = TR[k], lid = k === "f", lin = type === "l", U = 118, q = T.L / T.d;
      svg.setAttribute("viewBox", "0 0 340 " + (lid ? 310 : 252)); svg.innerHTML = lid ? side(lin) : above(lin);
      if (v3) { var v = lid ? null : plus(T.B, T.A, -1), nn = v && [v[1], -v[0]]; if (v && nn[0] * (T.A[0] + T.B[0]) / 2 + nn[1] * ((T.A[1] + T.B[1]) / 2 + 568) < 0) nn = [-nn[0], -nn[1]]; v3.set(lid ? { f: lin ? 0 : p.pos, lin: lin } : { T: T, lin: lin, n: nn }); }
      p.el.style.display = lid && !lin ? "" : "none";
      g.innerHTML = FT(8, 16, nb("egyenes távolság: " + mm(T.d)), fc(LC), "start") + '<rect x="8" y="23" width="' + U + '" height="16" rx="3" style="fill:' + LC + '"/>' + FT(8, 64, nb("csuklómozgás útja: " + mm(T.L)), fc(JC), "start") + '<rect x="8" y="71" width="' + f1(U * q) + '" height="16" rx="3" style="fill:' + JC + '"/>' + dashed([8 + U, 21], [8 + U, 43], TX) + dashed([8 + U, 69], [8 + U, 91], TX);
      var len = lid ? "A csuklómozgás útja 2,4-szerese az egyenes távolságnak. A robot fölött is szabad térnek kell lennie, a fedélnek is el kell férnie." : "A csuklómozgás útja csak " + num((q - 1) * 100, 0) + " %-kal hosszabb az egyenesnél.";
      say(box, lin ? (lid ? [["Lineáris mozgásra nem alkalmas: az egyenes a robot saját tengelyén menne át, ott pedig maga a robot áll.", "t19-no"], ["Hiába elérhető külön-külön mindkét pont."]] : [["Az egyenes messze elkerüli a robot tengelyét, ezért ebből a szempontból járható.", "t19-ok"], ["Szabad térben mégis csuklómozgást szokás választani, mert ott az út alakja mellékes."]]) :
        lid ? [["Csuklómozgással megoldható: a kar a robot fölött átbillen, a szerszám nagy ívben kerül.", "t19-ok"], [len]] : [["Csuklómozgással megoldható, szabad térben ez a szokásos választás.", "t19-ok"], [len]]);
      note.textContent = nb(lid ? "A görbét a 3D modell csuklószögeiből számoltuk, a kar rajza egyszerűsített. A legmagasabb pont kb. 1193 mm. A lejátszás üteme nem a valódi." :
        "A pontok helye és a két hossz a 3D modellből való, az ív alakja vázlat. " + (k === "a" ? "Itt a robot kockát visz a lerakóhely fölé." : "Itt a robot üresen megy a következő kockáért."));
      p.ui();
    }
    pk.set(k); pt.set(type); reset();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // ---------------------------------------------------------------- content
  var WARN = '<p style="border:2px solid var(--warn);border-radius:10px;padding:10px 12px">';
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, T = D.T, TX = "var(--text)", MU = "var(--muted)", BO = "font-weight:700";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    function point(id, s, col, right) { return { id: id, name: s + " pont", mag: [[0, 0, "-p"], [0, 0, "+q"]], g: "part", w: 34, h: 34, rots: [0], solid: true, draw: function () { return '<circle r="7" style="fill:' + (col || TX) + '"/>' + T(right ? 14 : -14, -9, s, "font-weight:700;font-size:15px"); } }; }

    // ---- 1. three paths between A and B; f gives the height above the chord, x runs from -120 to 120
    function path(id, name, f, dash, col) {
      var top = 0, p = []; for (var x = -120; x <= 120; x += 4) { var h = f(x); top = Math.max(top, h); p.push([x, h]); }
      var H = Math.max(24, top + 24), base = H / 2 - 12;
      return { id: id, name: name, f: f, base: base, mag: [[-120, base, "+p"], [120, base, "+p"]].concat(p.filter(function (q, i) { return i % 3 === 0 && Math.abs(q[0]) < 104; }).map(function (q) { return [q[0], base - q[1], "-q"]; })), g: "part", w: 240, h: H, vw: 250, rots: [0], back: true, draw: function () { return L(p.map(function (q) { return q[0] + "," + Math.round((base - q[1]) * 10) / 10; }).join(" "), col, 3, dash || ""); } };
    }
    var R = 120 * 120 / 80 + 20; // circle with a sagitta of 40 over a chord of 240
    var LIN = path("lin", "vonal", function () { return 0; }, "stroke-dasharray:9 6;", "var(--sig2)"), ARC = path("arc", "vonal", function (x) { return Math.sqrt(R * R - x * x) - (R - 40); }, "stroke-dasharray:3 5;", "var(--sig3)"),
      PTP = path("ptp", "vonal", function (x) { var u = (x + 120) / 240; return 100 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85); }, "", "var(--sig1)"), STEP = path("step", "vonal", function (x) { return Math.abs(x) > 118 ? 0 : 60; }, "", MU);
    var ways = {
      id: "harom-ut", title: "Három út két pont között",
      names: {"lin": "egyenes", "arc": "szabályos ív", "ptp": "magas, ferde görbe", "step": "szögletes út"},
      notes: [["Mit interpolál a csuklómozgás?", "a0 a1"], ["Hol kell inverz kinematika?", "b0 b1"], ["Melyik a leggyorsabb?", "c0 c1"]], w: 340, h: 390,
      task: "Ugyanaz a két pont, három út: rajzold fel A és B között a csukló-, a lineáris és a körmozgás útját! Nevezd meg őket! Tedd a helyére a körmozgás harmadik pontját (S)!",
      parts: [point("A", "A"), point("B", "B", TX, true), point("S", "S", "var(--sig3)"), LIN, ARC, PTP, STEP, D.label("nl", "lineáris"), D.label("na", "kör"), D.label("np", "csuklómozgás"), D.label("nx", "átsimítás"),
        D.label("a0", "csuklómozgás: a szögeket interpolálja"), D.label("a1", "csuklómozgás: a TCP helyét interpolálja"), D.label("b0", "lineáris, kör: végig inverz kinematika"), D.label("b1", "lineáris, kör: csak a célnál inverz kinematika"), D.label("c0", "leggyorsabb: a csuklómozgás"), D.label("c1", "leggyorsabb: a lineáris, mert rövidebb")],
      check: function (b) {
        b.foreign({ step: "Ilyen útja egyik mozgástípusnak sincs.", nx: "Az átsimítás a pontoknál való viselkedés, nem mozgástípus." });
        b.choice("a0", { a1: "A csuklómozgás a TCP útjával nem foglalkozik, a szögeket osztja el." }, "Hiányzik, mit interpolál a csuklómozgás.");
        b.choice("b0", { b1: "A pálya minden pontjára kell csuklószög-megoldás, nem csak a végére." }, "Hiányzik, hol kell inverz kinematika.");
        b.choice("c0", { c1: "Az egyenes út rövidebb, de a csuklók közben egyenletlenül fordulnak, ezért lassabb lehet." }, "Hiányzik, melyik a leggyorsabb.");
        var A = b.one("A", "Hiányzik a kezdőpont."), B = b.one("B", "Hiányzik a célpont."), s = b.one("S", "Hiányzik a körmozgás segédpontja."), p = {}; [["lin", "Hiányzik az egyik út."], ["arc", "Hiányzik az egyik út."], ["ptp", "Hiányzik az egyik út."]].forEach(function (x) { p[x[0]] = b.one(x[0], x[1]); });
        if (!A || !B) return; var ok = {};
        ["lin", "arc", "ptp"].forEach(function (k) {
          var q = p[k]; if (!q) return; var y = q.y + q.def.base; ok[k] = false;
          function at(e, x) { return Math.hypot(e.x - x, e.y - y) <= 18; }
          if ((at(A, q.x - 120) && at(B, q.x + 120)) || (at(B, q.x - 120) && at(A, q.x + 120))) ok[k] = true; else b.issue("place", "Mindhárom út A-ból indul és B-be érkezik.", q);
        });
        function gap(l, k) { var q = p[k], m = 1e9; for (var x = -120; x <= 120; x += 6) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(l.x - q.x - x) - l.w / 2 + 6), l.y - (q.y + q.def.base - q.def.f(x)))); return m; }
        var all = ["lin", "arc", "ptp"].filter(function (k) { return ok[k]; });
        [["nl", "lin", "A lineáris mozgás útja egyenes."], ["na", "arc", "A körmozgás útja szabályos körív."], ["np", "ptp", "A csuklómozgás útja általában nem egyenes és nem is szabályos ív."]].forEach(function (x) {
          var l = b.one(x[0], "Hiányzik egy út neve."); if (!l || !ok[x[1]] || all.length < 2) return;
          if (gap(l, x[1]) > Math.min.apply(null, all.map(function (k) { return gap(l, k); })) + 9) b.issue("label", x[2], l);
        });
        if (s && ok.arc) { var q = p.arc, dx = s.x - q.x; if (Math.abs(dx) > 100 || Math.abs(s.y - (q.y + q.def.base - q.def.f(dx))) > 16) b.issue("place", "A segédpont a köríven van, a kezdő- és a végpont között.", s); }
      },
      solution: { p: S([["A", 50, 170], ["B", 290, 170], ["l", 170, 170, "lin"], ["a", 170, 150, "arc"], ["p", 170, 120, "ptp"], ["S", 170, 130], ["n1", 170, 190, "nl"], ["n2", 235, 152, "na"], ["n3", 150, 50, "np"], ["t1", 170, 260, "a0"], ["t2", 170, 300, "b0"], ["t3", 170, 340, "c0"]]), w: [] },
      say: ["Csuklómozgás (PTP, MoveJ): a szögeket osztja el, az út nem előírt; két pont között ez a leggyorsabb.", "Lineáris (LIN, MoveL): a TCP egyenesen halad, előírt sebességgel.", "Kör (CIRC, MoveC): kezdőpont, segédpont, végpont; a három nem eshet egy egyenesre.", "Lineáris és körmozgásnál szingularitáson vagy csuklóhatáron a robot megakadhat."]
    };

    // ---- 2. full circle from two arcs, radius 70; dir 1: to the right
    function arc(id, up, dir) {
      return { id: id, up: up, dir: dir, mag: [[-70, up ? 35 : -35, "j"], [70, up ? 35 : -35, "j"]].concat([0, 45, 90, 135, 180].map(function (g) { var t = g * Math.PI / 180; return [-70 * Math.cos(t), (up ? 35 : -35) + (up ? -70 : 70) * Math.sin(t), "-q"]; })), name: "félkör nyíllal", g: "part", w: 150, h: 74, vw: 146, rots: [0], back: true, draw: function () {
        var y = up ? 35 : -35, s = up ? -1 : 1, p = []; for (var i = 0; i <= 40; i++) { var t = Math.PI * i / 40; p.push(Math.round(-70 * Math.cos(t) * 10) / 10 + "," + Math.round((y + s * 70 * Math.sin(t)) * 10) / 10); }
        var ax = dir * 42, ay = y + s * 56, d = Math.atan2(-s * (ax) / 56 * dir, dir) * 180 / Math.PI;
        return L(p.join(" "), "var(--sig3)", 3) + '<g transform="translate(' + ax + " " + ay + ") rotate(" + d + ')">' + L("-7,-7 3,0 -7,7", "var(--sig3)", 3) + "</g>"; } };
    }
    var circ = {
      id: "teljes-kor", title: "Teljes kör két ívből",
      names: {"tr": "felső félkör, jobbra visz", "tl": "felső félkör, balra visz", "br": "alsó félkör, jobbra visz", "bl": "alsó félkör, balra visz"},
      notes: [["Mi határoz meg egy ívet?", "a0 a1"], ["Hogyan állhat a három pont?", "b0 b1"], ["Melyik pont nem szerepel az utasításban?", "c0 c1"]], w: 340, h: 380,
      task: "A robot a K pontból indul, és körmozgásokkal teljes kört ír le. Válaszd ki a két ívet a haladás irányával! Tedd fel a K és az F pontot! Tedd fel a két segédpontot is (S1 az első, S2 a második ívé)!",
      parts: [arc("tr", true, 1), arc("tl", true, -1), arc("br", false, 1), arc("bl", false, -1), point("K", "K"), point("F", "F", TX, true), point("S1", "S1", "var(--sig3)"), point("S2", "S2", "var(--sig3)"), point("S3", "S3", "var(--sig3)"),
        D.label("a0", "egy ív: kezdő-, segéd- és végpont"), D.label("a1", "egy ív: csak kezdő- és végpont"), D.label("b0", "a három pont nem eshet egy egyenesre"), D.label("b1", "a három pont egy egyenesre esik"), D.label("c0", "a kezdőpont nincs az utasításban"), D.label("c1", "a végpont nincs az utasításban")],
      check: function (b) {
        b.foreign({ S3: "Két ív van, ívenként egy segédponttal." });
        b.choice("a0", { a1: "Két ponton át végtelen sok kör rajzolható, a segédpont választja ki az egyiket." }, "Hiányzik, hány pont határoz meg egy ívet.");
        b.choice("b0", { b1: "Egy egyenes három pontján nem megy át kör." }, "Hiányzik, hogyan nem állhat a három pont.");
        b.choice("c0", { c1: "A kezdőpont az, ahol a robot éppen áll; a segéd- és a végpontot adjuk meg." }, "Hiányzik, melyik pontot nem kell megadni.");
        var up = b.all("tr").concat(b.all("tl")), dn = b.all("br").concat(b.all("bl")), K = b.one("K", "Hiányzik a kezdőpont."), F = b.one("F", "Hiányzik az első ív végpontja."), s1 = b.one("S1", "Hiányzik az első ív segédpontja."), s2 = b.one("S2", "Hiányzik a második ív segédpontja.");
        if (!up.length || !dn.length) { b.issue("missing", "A teljes körhöz két ív kell: egy oda és egy vissza."); if (up.length + dn.length < 2) return; }
        up.slice(1).concat(dn.slice(1)).forEach(function (p) { b.issue("extra", "Két ív elég a teljes körhöz.", p); });
        var u = up[0], d = dn[0]; if (!u || !d) return;
        var cy = u.y + 35; if (Math.abs(u.x - d.x) > 12 || Math.abs(cy - (d.y - 35)) > 12) { b.issue("place", "A két ív a végpontjainál érjen össze, hogy teljes kör legyen.", u, d); return; }
        if (u.def.dir === d.def.dir) { b.issue("dir", "Mindkét ív ugyanarra visz. A másodiknak vissza kell térnie a kezdőpontba.", u, d); return; }
        function at(p, x, y, r) { return Math.hypot(p.x - x, p.y - y) <= (r || 18); }
        var left = u.x - 70, right = u.x + 70; if (!K) return; var kl = at(K, left, cy), kr = at(K, right, cy);
        if (!kl && !kr) { b.issue("place", "A K pont ott van, ahol az egyik ív kezdődik.", K); return; }
        if (F && !at(F, kl ? right : left, cy)) b.issue("place", "Az F pont az első ív vége, a K-val szemben.", F);
        var first = (kl ? 1 : -1) === u.def.dir ? u : d;
        [[s1, first], [s2, first === u ? d : u]].forEach(function (x) { var p = x[0], a = x[1]; if (!p) return; var on = Math.abs(Math.hypot(p.x - u.x, p.y - cy) - 70) <= 16 && Math.abs(p.x - u.x) < 62 && (a === u ? p.y < cy : p.y > cy); if (!on) b.issue("place", x[1] === first ? "Az S1 az első íven van: azon, amelyik K-ból indul." : "Az S2 a második íven van: azon, amelyik K-ba tér vissza.", p); });
      },
      solution: { p: S([["u", 170, 65, "tr"], ["d", 170, 135, "bl"], ["K", 100, 100], ["F", 240, 100], ["S1", 170, 30], ["S2", 170, 170], ["l1", 170, 240, "a0"], ["l2", 170, 285, "b0"], ["l3", 170, 330, "c0"]]), w: [] },
      say: ["Egyetlen ívnél a kezdő- és a végpont egybeesne, ezért a teljes kör két ívből áll.", "Az első ív K-ból S1-en át F-be visz, a második F-ből S2-n át vissza K-ba.", "A segédpontot az ív közepe tájára érdemes tenni: ha majdnem egy egyenesbe esnek a pontok, kis hiba is más ívet ad."]
    };

    // ---- 3. speed profile: 80 units per second, 60 units for 250 mm/s
    function prof(id, w, pts, lim) { return { id: id, name: "sebességprofil", g: "part", w: w, h: 100, vw: w > 150 ? w : 100, big: true, rots: [0], solid: true, draw: function () { var x0 = 12 - w / 2; return '<rect x="' + (1 - w / 2) + '" y="-49" width="' + (w - 2) + '" height="98" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:1.500"/>' + L(x0 + ",-42 " + x0 + ",36 " + (w / 2 - 4) + ",36", MU, 1.5) + (lim ? L(x0 + ",-24 " + (w / 2 - 4) + ",-24", MU, 1.5, "stroke-dasharray:5 4;") : "") + L(pts.map(function (p) { return x0 + p[0] + "," + (36 - p[1]); }).join(" "), "var(--sig2)", 3); } }; }
    var profile = {
      id: "sebessegprofil", title: "Sebességprofil",
      names: {"trap": "trapéz alakú profil", "tri": "háromszög alakú profil", "box": "téglalap alakú profil", "over": "háromszög, amely túllépi a szaggatott vonalat"},
      notes: [["Mennyi ideig tart az 500 mm-es mozgás?", "t0 t1"], ["Mikor lesz a profil háromszög?", "v0 v1"]], w: 340, h: 380,
      task: "Egy lineáris mozgás előírt sebessége 250 mm/s, gyorsulása 500 mm/s². Rajzold fel a sebességprofilt egy 500 mm-es és egy 80 mm-es útra! (A szaggatott vonal az előírt sebesség.) Írd alájuk, melyik melyik! Nevezd meg a hosszabbik három szakaszát!",
      parts: [prof("trap", 220, [[0, 0], [40, 60], [160, 60], [200, 0]], true), prof("tri", 100, [[0, 0], [32, 48], [64, 0]], true), prof("box", 180, [[0, 0], [0, 60], [160, 60], [160, 0]], true), prof("over", 100, [[0, 0], [40, 74], [80, 0]], true),
        D.label("n5", "500 mm"), D.label("n8", "80 mm"), D.label("s1", "gyorsít"), D.label("s2", "állandó"), D.label("s3", "lassít"), D.label("s4", "vár"), D.label("t0", "500 mm-hez összesen 2,5 s"), D.label("t1", "500 mm-hez összesen 2 s"), D.label("v0", "háromszög, ha az út < v² / a"), D.label("v1", "háromszög, ha az út > v² / a")],
      check: function (b) {
        b.foreign({ box: "A robot nem ugrik azonnal az előírt sebességre, gyorsulnia és lassítania kell.", over: "A robot soha nem lépi túl az előírt sebességet.", s4: "A mozgás közben nincs várakozás." });
        b.choice("t0", { t1: "500 / 250 = 2 s csak gyorsítás nélkül lenne; a gyorsítás és a lassítás még v / a = 0,5 s-ot ad hozzá." }, "Hiányzik a hosszabb mozgás ideje.");
        b.choice("v0", { v1: "Rövid úton nincs idő elérni az előírt sebességet: 250² / 500 = 125 mm a határ." }, "Hiányzik, mikor lesz a profil háromszög.");
        var t = b.one("trap", "Hiányzik az egyik út profilja."); b.one("tri", "Hiányzik az egyik út profilja.");
        b.tags([["n5", "trap", "500 mm hosszabb, mint v² / a = 125 mm, ezért a profil trapéz."], ["n8", "tri", "80 mm rövidebb, mint v² / a = 125 mm: az előírt sebességet el sem éri."]], "Hiányzik, melyik út profilja melyik.");
        [["s1", 0, 40, "Az első szakaszon nő a sebesség."], ["s2", 40, 160, "A középső szakaszon a sebesség nem változik."], ["s3", 160, 200, "Az utolsó szakaszon csökken a sebesség."]].forEach(function (x) { var l = b.one(x[0], "Hiányzik egy szakasz neve."); if (!l || !t) return; var u = l.x - (t.x - 98); if (u < x[1] - 18 || u > x[2] + 18) b.issue("label", x[3], l); });
      },
      solution: { p: S([["a", 114, 70, "trap"], ["b", 284, 70, "tri"], ["g1", 36, 135, "s1"], ["g2", 114, 135, "s2"], ["g3", 196, 135, "s3"], ["n1", 114, 165, "n5"], ["n2", 284, 135, "n8"], ["l1", 170, 240, "t0"], ["l2", 170, 290, "v0"]]), w: [] },
      say: ["Gyorsítás 250 / 500 = 0,5 s, közben 62,5 mm; lassításkor ugyanennyi, a maradék 375 mm-hez 1,5 s kell.", "Trapéznál gyorsan: út / sebesség + sebesség / gyorsulás = 2 + 0,5 = 2,5 s.", "Rövid úton hiába írunk elő nagyobb sebességet: csak a nagyobb gyorsulás segít.", "Megfogásnál pontos megállás, köztes pontnál átsimítás kell."]
    };
    return [ways, circ, profile];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, PI = Math.PI, B = [170, 206], l1 = 98, l2 = 92, PA = [62, 92], PB = [292, 118], MID = [180, 80];
    function ik(p) { var dx = p[0] - B[0], dy = p[1] - B[1], d = Math.min(l1 + l2 - 0.2, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), g = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), h = Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)); return [a - g, PI - h]; }
    function fk(q) { var e = [B[0] + l1 * Math.cos(q[0]), B[1] + l1 * Math.sin(q[0])]; return [e, [e[0] + l2 * Math.cos(q[0] + q[1]), e[1] + l2 * Math.sin(q[0] + q[1])]]; }
    function circ(a, b, c) { var D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), A2 = a[0] * a[0] + a[1] * a[1], B2 = b[0] * b[0] + b[1] * b[1], C2 = c[0] * c[0] + c[1] * c[1]; return [(A2 * (b[1] - c[1]) + B2 * (c[1] - a[1]) + C2 * (a[1] - b[1])) / D, (A2 * (c[0] - b[0]) + B2 * (a[0] - c[0]) + C2 * (b[0] - a[0])) / D]; }
    var QA = ik(PA), QB = ik(PB), CC = circ(PA, MID, PB), RR = Math.hypot(PA[0] - CC[0], PA[1] - CC[1]), a0 = Math.atan2(PA[1] - CC[1], PA[0] - CC[0]), a1 = Math.atan2(PB[1] - CC[1], PB[0] - CC[0]); if (a1 < a0) a1 += 2 * PI;
    var WAY = [function (k) { return fk([QA[0] + (QB[0] - QA[0]) * k, QA[1] + (QB[1] - QA[1]) * k])[1]; }, function (k) { return [PA[0] + (PB[0] - PA[0]) * k, PA[1] + (PB[1] - PA[1]) * k]; }, function (k) { var a = a0 + (a1 - a0) * k; return [CC[0] + RR * Math.cos(a), CC[1] + RR * Math.sin(a)]; }], NM = [["csuklómozgás", "a csuklók fordulnak, az út „csak úgy” adódik", "var(--sig1)"], ["lineáris mozgás", "a hegy egyenest húz, a csuklók igazodnak", "var(--good)"], ["körmozgás", "a hegy köríven megy, a segédponton át", "var(--sig2)"]];
    function trapv(t, s, v, a) { var tg = Math.min(v / a, Math.sqrt(s / a)), vm = tg * a, tc = (s - vm * tg) / vm, TT = 2 * tg + tc; if (t <= 0) return [0, 0, TT]; if (t >= TT) return [0, s, TT]; if (t < tg) return [a * t, a * t * t / 2, TT]; if (t < tg + tc) return [vm, vm * tg / 2 + vm * (t - tg), TT]; var r = TT - t; return [a * r, s - a * r * r / 2, TT]; }
    return {
      three: { h: 276, secs: 15, still: 0.17, label: "Három mozgás ugyanaz a két pont között: a csuklómozgás görbéje, az egyenes és a körív.",
        steps: [[0, "Csuklómozgás: mindkét csukló egyenletesen fordul. A hegy útja görbe, senki sem írta elő."], [0.34, "Lineáris: a hegy egyenest húz. Figyeld a könyököt, folyton igazodnia kell."], [0.67, "Kör: a hegy köríven megy, a segédponton (S) keresztül."]],
        draw: function (u) {
          var i = u < 0.34 ? 0 : u < 0.67 ? 1 : 2, k = K.ease(K.clamp((u - [0, 0.34, 0.67][i]) / 0.27 - 0.06, 0, 1)), p = WAY[i](k), q = i === 0 ? [QA[0] + (QB[0] - QA[0]) * k, QA[1] + (QB[1] - QA[1]) * k] : ik(p), F = fk(q), o = "", j, m;
          for (j = 0; j < 3; j++) { var P = [], done = j < i || j === i, lim = j < i ? 1 : j === i ? k : 0; for (m = 0; m <= 40; m++) P.push(WAY[j](m / 40)); o += L(P, NM[j][2], 1.6, "stroke-dasharray:4 5;opacity:" + (done ? 0.55 : 0.25) + ";"); if (lim > 0.01) { P = []; for (m = 0; m <= 40; m++) P.push(WAY[j](lim * m / 40)); o += L(P, NM[j][2], j === i ? 4 : 2.5); } }
          o += L([B, F[0]], K.OFF, 13) + L([F[0], F[1]], K.OFF, 10) + K.C(B[0], B[1], 14, K.ON, "var(--surface)", 3) + K.C(F[0][0], F[0][1], 8, K.ON, "var(--bg)", 3) + K.DOT(F[1][0], F[1][1], NM[i][2], 7);
          o += K.C(PA[0], PA[1], 5, K.ON, "var(--bg)", 2.5) + K.C(PB[0], PB[1], 5, K.ON, "var(--bg)", 2.5) + T(PA[0] - 14, PA[1] + 5, "A", K.B + "font-size:16px;", "end") + T(PB[0] + 14, PB[1] + 5, "B", K.B + "font-size:16px;", "start"); if (i === 2) o += K.DOT(MID[0], MID[1], NM[2][2], 5) + T(MID[0], MID[1] - 30, "S", K.fc(NM[2][2]) + "font-size:16px;");
          return o + T(170, 246, NM[i][0], K.fc(NM[i][2]) + "font-size:17px;") + T(170, 267, NM[i][1], K.MUT);
        } },
      sync: { h: 236, secs: 12, still: 0.85, label: "Szinkron csuklómozgás: külön-külön a csuklók más-más időben érnek célba, szinkronban egyszerre.",
        steps: [[0, "Ha mindegyik a saját tempójában fordulna: a 3. már rég kész, az 1. még dolgozik."], [0.5, "Szinkronban: a legtöbbet forduló csukló diktál, a többi hozzá lassul. Együtt indulnak, együtt érkeznek."]],
        draw: function (u) {
          var sy = u >= 0.5, t = K.clamp(((u % 0.5) / 0.5 - 0.08) / 0.7, 0, 1), o = T(170, 20, sy ? "szinkron" : "mindenki magának", K.fc(sy ? K.HI : K.BAD) + "font-size:16px;");
          [["1. csukló", 90], ["2. csukló", 55], ["3. csukló", 30]].forEach(function (j, i) { var y = 62 + i * 56, k = sy ? t : Math.min(1, t * 90 / j[1]), d = j[1] * k, c = k >= 1 ? K.HI : K.ELE, a = (-160 + d * 1.35) * PI / 180, x = 122, e = (-160 + j[1] * 1.35) * PI / 180; o += T(8, y + 6, j[0], K.B, "start") + L([[x, y + 8], [x + 36 * Math.cos(e), y + 8 + 36 * Math.sin(e)]], K.HI, 2, "stroke-dasharray:4 4;") + L([[x, y + 8], [x + 34 * Math.cos(a), y + 8 + 34 * Math.sin(a)]], c, 8) + K.C(x, y + 8, 7, K.ON, "var(--bg)", 3); o += K.R(184, y - 6, 104, 16, K.OFF, null, 7, 1.5) + K.R(184, y - 6, Math.max(2, 104 * k), 16, c, c, 7, 1) + T(334, y + 7, Math.round(d) + "°", K.fc(c), "end"); });
          return o + T(170, 226, t >= 1 ? (sy ? "mind egyszerre ért oda" : "az 1. is megérkezett, utolsónak") : sy ? "mind ugyanannyi százaléknál tart" : "a 3. már vár a többire", sy ? K.fc(K.HI) : K.MUT);
        } },
      trap: { h: 276, secs: 12, still: 0.5, label: "Sebességprofil: hosszú úton trapéz, rövid úton háromszög.",
        steps: [[0, "Mindkettő gyorsít, ugyanolyan meredeken."], [0.2, "Fent eléri az előírt sebességet, és tartja. Lent félúton máris fékeznie kell."], [0.68, "Fent is lassít és megáll. Fent trapéz, lent háromszög a görbe. A görbe alatti terület a megtett út."]],
        draw: function (u) {
          var t = K.clamp((u - 0.03) / 0.88, 0, 1) * 2.6, o = ""; [["hosszú út: 500 mm", 500], ["rövid út: 80 mm", 80]].forEach(function (r, i) {
            var y = 34 + i * 132, V = trapv(t, r[1], 250, 500), P = [], F = [], k, X = function (q) { return 40 + q * 110; }, Y = function (v) { return y + 94 - v * 0.2; };
            o += T(8, y - 14, r[0], K.B, "start") + L([[40, y], [40 + 270 * r[1] / 500, y]], K.OFF, 3) + K.DOT(40 + 270 * V[1] / 500, y, K.ELE, 8);
            for (k = 0; k <= 130; k++) { var q = k / 130 * V[2]; P.push([X(q), Y(trapv(q, r[1], 250, 500)[0])]); if (q <= t) F.push([X(q), Y(trapv(q, r[1], 250, 500)[0])]); }
            var te = Math.min(t, V[2]); F.push([X(te), Y(trapv(te, r[1], 250, 500)[0])]); o += L(F.concat([[X(te), Y(0)], [X(0), Y(0)]]), "none", 0.01, "fill:var(--good);fill-opacity:.25;") + L(P, "var(--border)", 2) + L(F, K.HI, 3.5) + L([[40, Y(0)], [330, Y(0)]], K.OFF, 1.5) + L([[40, Y(250)], [330, Y(250)]], K.LO, 1.5, "stroke-dasharray:5 5;") + K.DOT(X(te), Y(V[0]), K.HI, 5) + T(330, Y(250) - 6, "előírt: 250 mm/s", K.fc(K.LO) + "font-size:12px;", "end");
            o += T(34, Y(125), "v", K.MUT, "end"); if (t >= V[2]) o += T(330, Y(100), i ? "háromszög" : "trapéz", K.fc(K.HI), "end");
          }); return o + T(330, 274, "idő", K.MUT, "end");
        } },
      blend: { h: 226, secs: 10, still: 0.62, label: "Pontos megállás és átsimítás: az átsimító robot a sarkot levágja, nem áll meg, és hamarabb ér célba.",
        steps: [[0, "Egyszerre indulnak a P1-ből a P2 felé."], [0.3, "Bal: a P2-ben teljesen megáll, aztán újra gyorsít. Jobb: a zónában lekerekíti a sarkot, lendületben marad."], [0.66, "Az átsimító robot már célba ért. Cserébe a P2-t nem érintette."]],
        draw: function (u) {
          var t = K.clamp((u - 0.03) / 0.85, 0, 1) * 3.1, o = "", v = 110, a = 150, S = 108, R = 34; [[0, "pontos megállás"], [1, "átsimítás"]].forEach(function (m) {
            var ox = 26 + m[0] * 172, P1 = [ox, 164], P2 = [ox, 56], P3 = [ox + S, 56], p, sp, fin;
            if (!m[0]) { var A = trapv(t, S, v, a), C = trapv(t - A[2], S, v, a); p = t < A[2] ? [ox, 164 - A[1]] : [ox + C[1], 56]; sp = t < A[2] ? A[0] : C[0]; fin = t >= 2 * A[2]; } else { var arc = PI / 2 * R, Lg = 2 * (S - R) + arc, V = trapv(t, Lg, v, a), d = V[1]; p = d < S - R ? [ox, 164 - d] : d < S - R + arc ? [ox + R - R * Math.cos((d - S + R) / R), 56 + R - R * Math.sin((d - S + R) / R)] : [ox + R + d - (S - R) - arc, 56]; sp = V[0]; fin = t >= V[2]; }
            if (m[0]) o += K.C(P2[0], P2[1], R, "var(--border)", "var(--soft)", 1.5) + '<path d="M' + P1.join(" ") + " L" + ox + " " + (56 + R) + " A" + R + " " + R + " 0 0 1 " + (ox + R) + " 56 L" + P3.join(" ") + '" style="fill:none;stroke:var(--good);stroke-width:3"/>' + L([[ox, 56 + R], P2, [ox + R, 56]], K.OFF, 1.5, "stroke-dasharray:4 4;"); else o += L([P1, P2, P3], K.ELE, 3);
            [P1, P2, P3].forEach(function (q, i) { o += K.C(q[0], q[1], 4.5, K.ON, "var(--bg)", 2.5) + T(q[0] + (i === 2 ? 0 : -4), q[1] + (i === 0 ? 20 : -12), "P" + (i + 1), K.MUT); });
            o += K.DOT(p[0], p[1], K.LO, 8) + T(ox + 62, 20, m[1], K.fc(m[0] ? K.HI : K.ELE)) + K.R(ox + 34, 122, 86, 12, K.OFF, null, 6, 1.5) + K.R(ox + 34, 122, Math.max(1, 86 * sp / v), 12, K.CUR, K.CUR, 6, 1) + T(ox + 77, 152, "sebesség", K.MUT) + T(ox + 62, 206, fin ? "célba ért" : !m[0] && sp < 9 && t > 0.4 ? "áll!" : "", K.fc(fin ? K.HI : K.BAD));
          }); return o;
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["19"] = {
    id: "19",
    drawings: drawings,
    solids: SOLIDS,
    loops: LOOPS,
    sections: [
      {
        id: "alap-harom-ut", level: "alap", title: "Pohár, kulcs, kávéskanál", src: "A1; A2; G6 R37–R40; G9 U3",
        html: STORY(`<p>Reggel van. <strong>Nyúlsz egy pohárért</strong>: a kezed valami ívben odaér, nem is figyelsz rá, merre jár. <strong>Bedugod a kulcsot a zárba</strong>: itt nyílegyenesen kell haladnod, különben nem megy be. <strong>Megkevered a kávét</strong>: a kanál körbejár.</p><p>Három mozdulat, három egészen más feladat az agyadnak. A robotnak is pont ez a három mozgása van.</p>`) +
          "<h3>Kevés pontot kap, a többit kiszámolja</h3><p>A robotnak csak néhány pontot adunk meg: „itt az A, ott a B”. Azt, hogy közben hol járjon, a <strong>vezérlő</strong>, vagyis a robot számítógépe számolja ki. Ennek a neve <strong>interpoláció</strong>: a megadott pontok közötti köztes helyzetek kiszámítása.</p>" + FIG_DOTS +
          `<h3>Három mód A-ból B-be</h3>` +
          LOOP("three", `Felülnézet, kétcsuklós kar. A két végpont mindhárom mozgásnál ugyanaz.`) +
          "<ul><li><strong>Csuklómozgás</strong> (csuklóinterpoláció): minden csukló egyszerűen elfordul a saját célszögéig. Hogy közben a TCP milyen vonalat rajzol, azt nem írjuk elő. Ez a vonal általában görbe.</li>" +
          "<li><strong>Lineáris mozgás</strong> (lineáris interpoláció): a TCP egyenes vonalat húz A-ból B-be.</li>" +
          "<li><strong>Körmozgás</strong> (körinterpoláció): a TCP köríven megy. Ehhez egy harmadik pont is kell, a segédpont, amelyen az ív átmegy.</li></ul>" +
          "<h3>A nevük</h3>" + table(["Mozgás", "Általános rövidítés", "Universal Robots karnál"], [["csukló", "PTP (point-to-point)", "MoveJ"], ["lineáris", "LIN", "MoveL"], ["kör", "CIRC", "movec (a MoveP része)"]]) + "<p>A PTP jelentése pont–pont mozgás: csak a két pontot írjuk elő, a köztük lévő utat nem.</p><p>Universal Robots karnál a körmozgás a programnyelvben a movec utasítás, a kezelőfelületen pedig a MoveP mozgástípuson belül vehető fel. Más gyártónál más név is előfordulhat (a körmozgásé több rendszerben MoveC), a három mozgás elve ugyanaz.</p>" +
          TRY(`Válts a három mozgás között, és figyeld a kart!`) +
          THINK(`Pohár, kulcs, kávé: melyik melyik mozgás?`, `Pohár: <strong>csuklómozgás</strong>, az út mellékes. Kulcs: <strong>lineáris</strong>. Kávé: <strong>körmozgás</strong>.`) +
          SAY(`Az interpoláció a megadott pontok közti köztes helyzetek kiszámítása. Csuklómozgásnál a csuklók a célszögükig fordulnak, a TCP útja általában görbe. Lineáris mozgásnál a TCP egyenesen, körmozgásnál köríven halad, ehhez segédpont is kell. A végpontok lehetnek ugyanazok, az út különbözik.`),
        widget: pathsWidget(false),
        keyPoints: ["Interpoláció: a vezérlő kiszámolja a megadott pontok közötti köztes helyzeteket.", "Csuklómozgás: a csuklók a célszögükig fordulnak, a TCP útja általában görbe.", "Lineáris mozgás: a TCP egyenesen halad. Körmozgás: a TCP köríven halad.", "A kezdő- és a végpont mindháromnál lehet ugyanaz, az út különbözik.", "Universal Robots karnál: MoveJ, MoveL, a körmozgás a programnyelvben movec."]
      },
      {
        id: "alap-parameterek", level: "alap", title: "„Menj oda!” – de hogyan?", src: "G4 R28, R29; G7 R44–R48; G9 U2, U9",
        html: STORY(`Elküldöd az öcséd a boltba. „Menj!” Hová? Mivel? Rohanjon vagy sétáljon? Ha nem mondod meg, <strong>valamit majd csinál</strong>. A robot is. Csak ő 200 kilós.`) +
          `<h3>Hat kérdés</h3>` +
          "<p>A robot programja mozgásutasításokból áll. Egy <strong>mozgásutasítás</strong> ennyit jelent: „menj oda, így”. A mozgásutasítások legfontosabb <strong>paraméterei</strong>, vagyis beállítható adatai hat kérdésre válaszolnak.</p>" + FIG_ORDER +
          "<ul><li><strong>Hogyan?</strong> A mozgástípus: csukló-, lineáris vagy körmozgás.</li>" +
          "<li><strong>Hová?</strong> A célpont. Körmozgásnál még a segédpont, amelyen az ív átmegy.</li>" +
          "<li><strong>Milyen gyorsan?</strong> A sebesség, és a gyorsulás: milyen hirtelen indul és fékez.</li>" +
          "<li><strong>Megálljon?</strong> Vagy pontosan megáll a pontban, vagy megállás nélkül, lekerekítve elhalad mellette. Olyan ez, mint amikor egy sarkon megállsz és elfordulsz, vagy lendületből levágod a sarkot.</li>" +
          "<li><strong>Mivel?</strong> Melyik szerszám van a robotkaron. Ebből tudja a vezérlő, hol a TCP.</li>" +
          "<li><strong>Honnan mérve?</strong> Melyik <strong>keretben</strong> (koordináta-rendszerben) értjük a célpont számait, például az asztal sarkától mérve.</li></ul>" +
          "<p>Ha bármelyik rossz, a robot máshová vagy máshogy megy, mint ahogy szeretnéd.</p>" +
          THINK(`A program azt mondja: „Lineárisan, a (100; 50; 20) pontba, 250 mm/s-mal.” Mi hiányzik, amitől máshol köthet ki?`, `A <strong>keret</strong>: honnan mérve 100, 50, 20? És a szerszám: minek kell odaérnie? E nélkül a három szám semmit sem jelent.`) +
          SAY(`Egy mozgásutasítás hat kérdésre felel: hogyan, vagyis a mozgástípus; hová, a célpont, körnél a segédpont is; milyen gyorsan, a sebesség és a gyorsulás; megálljon-e, vagy átsimítson; mivel, a szerszám; és honnan mérve, a keret.`),
        keyPoints: ["Mozgásutasítás: mozgástípus, célpont, sebesség és gyorsulás, megállás vagy továbbhaladás, szerszám, keret.", "Körmozgásnál a célponton kívül a segédpont is kell az ívhez.", "Megfogás előtt meg kell állni a pontban; egy köztes pont mellett elég elhaladni."]
      },
      {
        id: "alap-mire-jo", level: "alap", title: "Egy kérdés dönt el mindent", src: "G7 R47, R50; G8 R55, R56",
        html: STORY(`Nem kell három mozgást megjegyezned három listával. Egyetlen kérdést jegyezz meg: <strong>számít-e, milyen úton megy a szerszám?</strong> A pohárnál nem. A kulcsnál igen. A kávénál is.`) +
          `<h3>Számít az út?</h3>` +
          "<p>A gyakorlati alkalmazási lehetőségek egy kérdésből adódnak: <strong>számít-e, milyen úton megy a szerszám?</strong></p>" +
          "<ul><li><strong>Nem számít, csak érjen oda: csuklómozgás.</strong> Például a robot üres térben átmegy az egyik asztaltól a másikig.</li>" +
          "<li><strong>Egyenesen kell mennie: lineáris mozgás.</strong> Például a megfogó egyenesen leereszkedik egy tárgyra, hogy ne sodorja el.</li>" +
          "<li><strong>Körív mentén kell mennie: körmozgás.</strong> Például ragasztót húz egy kerek fedél peremére.</li></ul>" +
          table(["Mozgás", "A TCP útja", "Tipikus feladat"], [["Csukló", "általában görbe, nem írjuk elő", "gyors átállás szabad térben"], ["Lineáris", "egyenes", "ráereszkedés a tárgyra"], ["Kör", "körív", "ragasztás kerek perem mentén"]]) +
          "<h3>Egy kis program szavakkal</h3><ol><li>Csuklómozgással a doboz fölé.</li><li>Lineárisan, lassan le a dobozig. Pontosan megáll.</li><li>A megfogó bezár.</li><li>Lineárisan fel.</li><li>Csuklómozgással a másik asztal fölé.</li></ol>" +
          "<p>A leereszkedés azért egyenes, mert így tudjuk, merre jár a megfogó. Az átmenet azért csuklómozgás, mert ott csak az számít, hogy gyors legyen, és szabad legyen a tér.</p>" +
          THINK(`A megfogó egy tojásra ereszkedik a tojástartóban. Csukló vagy lineáris?`, `<strong>Lineáris</strong>, egyenesen lefelé. Csuklómozgással a megfogó oldalról érkezhetne, és feldönti a szomszédot.`) +
          SAY(`Az első kérdés mindig az, hogy számít-e, milyen úton megy a szerszám. Ha nem, és szabad a tér, csuklómozgást használok, mert gyors. Ha egyenesen kell mennie, például ráereszkedésnél, lineárist. Ha ív mentén, például kerek perem ragasztásánál, körmozgást.`),
        keyPoints: ["Szabad térben, gyorsan: csuklómozgás.", "Ráereszkedés, egyenes él: lineáris mozgás.", "Kerek él, ív: körmozgás.", "Az első kérdés mindig: számít-e, milyen úton megy a szerszám?"]
      },

      {
        id: "csuklomozgas", level: "halado", title: "A pohárért nyúlás: csuklómozgás", src: "G4 R25; G6 R38, R43; G7 R45, R50, R73; G9 U3, U9",
        html: STORY(`Nyúlj a poharadért! A vállad, a könyököd és a csuklód <strong>egyszerre indul, és egyszerre ér oda</strong>. Nem előbb a váll, aztán a könyök. Senki sem tanította, mégis így csinálod. A robotnak ezt ki kell számolnia.`) +
          "<p>Más néven pont–pont mozgás (PTP), Universal Robots karnál <strong>MoveJ</strong>. A legegyszerűbb mozgás: csak azt írjuk elő, hová érjen a robot, azt nem, hogy milyen úton.</p>" +
          "<h3>Mit interpolál?</h3><p>A <strong>csuklók szögeit</strong>. Úgy is mondjuk: az interpoláció a <strong>csuklók terében</strong> történik. A vezérlő tudja, hány fokon áll most minden csukló, és hány fokon kell állnia a célban. A kettő között osztja el a szögeket, a TCP útjával közben nem foglalkozik.</p>" +
          "<h3>Hogyan működik, lépésenként?</h3><ol><li>A vezérlő kiolvassa a csuklók mostani szögét.</li><li>Megállapítja a célszögeket. Ha a célpontot a TCP helyzetével adtuk meg, a hozzá tartozó szögeket egyszer, a célpontra kiszámolja.</li><li>Minden csuklónál kiszámolja, mekkora az elfordulás, és legalább mennyi idő kell hozzá.</li><li>A leghosszabb idő lesz a közös idő.</li><li>Minden csukló ennyi idő alatt fordul a célszögére.</li></ol>" +
          `<h3>Szinkron csuklómozgás</h3>` +
          LOOP("sync", `Három csukló, három különböző elfordulás. A számok csak példák.`) +
          "<p>Az egyik csuklónak sokat, a másiknak keveset kell fordulnia. <strong>Szinkron</strong> mozgásnál mégis <strong>egyszerre indulnak és egyszerre érkeznek</strong>. A tempót a leglassabb adja: az a csukló, amelyiknek a legtöbb időre van szüksége. A többi ehhez lassul.</p>" +
          TRY(`Állítsd be a három csukló elfordulását, és hasonlítsd össze a két módot!`) +
          "<h3>Röviden</h3><ul><li><strong>A TCP pályája:</strong> nem előírt, általában nem egyenes.</li>" +
          "<li><strong>Sebesség:</strong> jellemzően a legnagyobb csuklósebesség százalékában adjuk meg, de ez gyártófüggő. Universal Robots karnál fok per másodpercben (°/s).</li>" +
          "<li><strong>Meg kell adni:</strong> a célpontot.</li>" +
          "<li><strong>Előny:</strong> két pont között, adott csuklósebesség- és gyorsuláshatárok mellett ez a leggyorsabb, mert a leglassabb csukló végig a saját határai szerint mozoghat. A szingularitás sem okoz gondot. (Szingularitás: olyan karhelyzet, ahol a robot elveszít egy mozgásirányt. Később részletesen is lesz róla szó.)</li>" +
          "<li><strong>Hátrány:</strong> ránézésre nem látszik, merre megy közben a szerszám.</li>" +
          "<li><strong>Használat:</strong> gyors átállás szabad térben, a kiinduló helyzet felvétele.</li></ul>" +
          EX("<p>A laborgyakorlaton egy Universal Robots kar tárgyat visz át egyik helyről a másikra. A két hely közti csuklómozgás javasolt sebessége <strong>60 °/s</strong>, gyorsulása <strong>80 °/s²</strong>. Ez nem a TCP sebessége: azt mondja meg, milyen gyorsan fordulhat a csukló.</p>", "csuklómozgás beállítása") +
          THINK(`Az 1. csuklónak 90 fokot kell fordulnia, a 2.-nak 30-at, a sebességhatáruk egyforma. Mennyivel lassul a 2.?`, `A <strong>harmadára</strong>, hogy ugyanakkor érjen oda. Lassítani nem kötelező, de így simább és kíméletesebb a mozgás.`) +
          SAY(`A csuklómozgás a csuklók szögeit interpolálja, a TCP útját nem írja elő. Szinkron mozgásnál a csuklók egyszerre indulnak és érkeznek, a leglassabbhoz igazodva. Sebességét jellemzően százalékban vagy fok per szekundumban adjuk meg. Adott csuklóhatárok mellett két pont között ez a leggyorsabb.`),
        widget: syncWidget,
        keyPoints: ["Interpoláció a csuklók terében: a szögeket osztja el, nem a TCP útját.", "Szinkron: a csuklók egyszerre indulnak és érkeznek, a leglassabbhoz igazodva.", "Sebessége jellemzően a legnagyobb csuklósebesség százaléka; gyártófüggő, Universal Robots karnál °/s.", "Adott csuklósebesség- és gyorsuláshatárok mellett két pont között ez a leggyorsabb mozgás."]
      },
      {
        id: "ut-nem-egyenes", level: "halado", title: "Pont odaér, csak nem arra jár", src: "G6 R38, R39; G7 R73; G8 R55, R56; A2; G10 V1, V2, V10",
        html: STORY(`A pohár mellett ott a váza. Nyúlsz a pohárért, megfogod, tökéletes. Csak közben a könyököddel <strong>leverted a vázát</strong>. A célpont jó volt, az út nem.`) +
          "<p>Forgó csuklónál a kar vége köríven mozdul. Ha két ilyen csukló egyszerre fordul, a két elfordulásból összetett görbe lesz. Egyenes általában csak akkor jönne ki, ha a szögek éppen a megfelelő, folyton változó arányban változnának. A csuklómozgás ilyen arányra nem figyel.</p>" +
          "<h3>Két dolog, amit külön kell választani</h3><ul><li><strong>A célpont pontos.</strong> A csuklómozgás a végén ugyanoda ér, mint a lineáris.</li><li><strong>A köztes út nem magától értetődő.</strong> A TCP tényleges útjának szabadnak kell lennie, és a kar sem ütközhet semmibe. Ez az út általában nem az egyenes.</li></ul>" +
          "<h3>Mennyire tér el az egyenestől?</h3><p>Ez a kar felépítésétől, a kiinduló helyzettől és az elmozdulás nagyságától függ. Kis elmozdulásnál általában a csuklók is keveset fordulnak, és a görbe közel marad az egyeneshez. Nagy elmozdulásnál az eltérés nagy lehet. Tehát a csuklómozgás útja nem mindig látványosan íves, de sosem szabad egyenesnek feltételezni.</p>" +
          EX("<p>Egy <strong>színválogató robotcella</strong> (a robot és a közvetlen környezete: asztalok, tálca, tárgyak) csak számítógépen, 3D modellként létezik. Egy hattengelyes Delta Electronics kar kockákat rak át benne szín szerint. Három rövid csuklómozgásának útja a szimulációban:</p>" + table(["Egyenes távolság", "Megtett út", "Többlet"], [["151 mm", "153 mm", "1 %"], ["336 mm", "349 mm", "4 %"], ["425 mm", "459 mm", "8 %"]]) + "<p>Egyik sem egyenes, de mindhárom közel van hozzá. A kis többlet sem ártalmatlan: a 425 mm-es átállásnál az út akár több centiméterre is eltérhet oldalra az egyenestől.</p>", "rövid átállások egy szimulációban") +
          "<h3>Próbáld ki!</h3><p>Az „Akadály kívül” helyzetben a csuklómozgás ütközik, a lineáris nem. Az „Akadály belül” helyzetben fordítva. Egyik mozgás sem biztonságos önmagában: mindig a tényleges utat kell ellenőrizni.</p>" +
          "<p>Az alsó grafikonon a két csukló szöge látszik. Csuklómozgásnál a két csukló együtt indul és együtt áll meg, és minden pillanatban a saját teljes elfordulásának ugyanakkora hányadánál tart. Lineáris mozgásnál a csuklók szöge egymáshoz képest változó ütemben halad, így marad a TCP az egyenesen.</p>" +
          `<div data-widget></div>` +
          THINK(`Csuklómozgással ütközik, tehát átírod lineárisra. Most már biztos jó?`, `<strong>Nem biztos.</strong> Az egyenes is mehet akadályon át. Bármelyik mozgásnál a tényleges utat kell ellenőrizni.`) +
          SAY(`A csuklómozgás célpontja pontos, de a közbenső út általában nem egyenes, mert a forgó csuklók íveket rajzolnak. Kis elmozdulásnál közel van az egyeneshez, nagynál messze eltérhet. Ezért a TCP tényleges útjának szabadnak kell lennie, és a kar sem ütközhet semmibe.`),
        widget: pathsWidget(true),
        keyPoints: ["A csuklómozgás célpontja pontos, a közbenső útja általában nem egyenes.", "Ezért a TCP tényleges útjának szabadnak kell lennie, és a kar sem ütközhet semmibe. Ez az út általában nem az egyenes.", "Kis elmozdulásnál az út általában közel van az egyeneshez, nagynál messze eltérhet tőle.", "A lineáris mozgás is ütközhet: a tényleges utat mindig ellenőrizni kell."]
      },
      {
        id: "linearis-mozgas", level: "halado", title: "Kulcs a zárba: lineáris mozgás", src: "G4 R25; G5 R32; G6 R39, R41, R43; G7 R45, R46, R50; G8 R55; G9 U3, U7, U9",
        html: STORY(`Dugd be lassan a kulcsot, és közben figyeld a karodat. A kulcs egyenesen megy. A vállad és a könyököd viszont <strong>folyamatosan igazgatja magát</strong>, hogy egyenes maradjon. A robotnak ez sok számolás.`) +
          "<p>Rövidítése LIN, Universal Robots karnál <strong>MoveL</strong>. Itt már nem csak a cél, hanem az odavezető út is számít.</p>" +
          "<h3>Mit interpolál?</h3><p>A <strong>TCP helyét és irányát</strong> a <strong>derékszögű térben</strong>. A helyét X, Y, Z koordináták, az irányát három szög írja le.</p>" +
          "<h3>Hogyan működik, lépésenként?</h3><ol><li>A vezérlő kijelöli az egyenest a mostani hely és a célpont között.</li><li>Az előírt sebességből és gyorsulásból kiszámolja, mikor hol kell járnia rajta a TCP-nek.</li><li>Az egyenesen sűrűn egymást követő köztes helyzeteket vesz fel.</li><li>Mindegyikhez kiszámolja a csuklószögeket. Ez az <strong>inverz kinematika</strong>: a TCP helyzetéből csuklószögek.</li><li>A csuklók ezeket a szögeket követik.</li></ol><p>A csuklók közben nem egyenletesen fordulnak. Éppen ettől marad egyenes a TCP útja.</p>" +
          "<p>A szerszám iránya, az <strong>orientáció</strong> is változhat közben: folyamatosan megy át a kezdeti irányból a célpontban megadottba.</p>" +
          "<h3>Röviden</h3><ul><li><strong>A TCP pályája:</strong> egyenes.</li>" +
          "<li><strong>Sebesség:</strong> a TCP pályasebessége, például mm/s-ban. A <strong>pályasebesség</strong> az, amilyen gyorsan a TCP a pályán halad.</li>" +
          "<li><strong>Meg kell adni:</strong> a célpontot. A kezdőpont az a hely, ahol a robot éppen áll.</li>" +
          "<li><strong>Előny:</strong> az út és a sebesség is előírt, ezért kiszámítható.</li>" +
          "<li><strong>Hátrány:</strong> lassabb lehet, mint a csuklómozgás. Szingularitáson vagy csuklóhatáron (ahol egy csukló nem fordulhat tovább) megakadhat, pedig a két végpont külön-külön elérhető.</li>" +
          "<li><strong>Használat:</strong> megközelítés, visszahúzás, beillesztés; hegesztés, ragasztás, vágás egyenes mentén.</li></ul>" +
          EX("<p>A laborgyakorlaton a megfogó 100 mm-rel a tárgy fölül, lineáris mozgással ereszkedik le. A javasolt pályasebesség <strong>250 mm/s</strong>, a gyorsulás <strong>1200 mm/s²</strong>. Mindkettő a TCP-re vonatkozik.</p>", "lineáris mozgás beállítása") +
          WARN + "<strong>Vigyázz, csapda!</strong> Az egyenest a <strong>TCP</strong> húzza, nem a kar vége. Ha a TCP rosszul van beállítva, és a szerszám útközben átfordul, a valódi csúcsa nem egyenesen halad, és a sebessége sem az előírt.</p>" +
          THINK(`Miért adható meg itt a sebesség mm/s-ban, a csuklómozgásnál viszont fok/s-ban?`, `Mert itt a <strong>TCP</strong> útját írjuk elő, az milliméterben mérhető. Ott a <strong>csuklókat</strong>, azok fokokat fordulnak.`) +
          SAY(`A lineáris mozgás a TCP helyét és irányát interpolálja a derékszögű térben, közben sűrűn inverz kinematikát számol. Az út egyenes, a TCP pályasebessége előírt, például milliméter per szekundumban. Az orientáció folyamatosan megy át a célbeli irányba. Szingularitáson vagy csuklóhatáron megakadhat.`),
        keyPoints: ["Interpoláció a derékszögű térben, közben sűrű inverz kinematika.", "Előírt az út (egyenes) és a TCP pályasebessége, például mm/s-ban.", "Az orientáció folyamatosan megy át a célpontban megadottba.", "Szingularitáson vagy csuklóhatáron megakadhat."]
      },
      {
        id: "kormozgas", level: "halado", title: "A kávéskanál: körmozgás", src: "G6 R40, R43; G7 R45, R50",
        html: STORY(`Kösd össze két barátod házát egy körívvel a térképen! Végtelen sokféleképpen lehet: laposan, domborúan, erre, arra. Ha viszont kikötöd, hogy <strong>menjen át a pékségen</strong>, már csak egyetlen ív marad.`) +
          `<h3>A pékség neve: segédpont</h3>` +
          "<p>Rövidítése CIRC, több rendszerben <strong>MoveC</strong>. Universal Robots karnál a programnyelvben movec, a kezelőfelületen a MoveP része. A TCP köríven halad, előírt sebességgel.</p>" +
          "<h3>Három pont</h3><ul><li><strong>Kezdőpont:</strong> ahol a robot éppen áll. Ezt nem írjuk az utasításba.</li><li><strong>Segédpont:</strong> az íven, a kezdő- és a végpont között.</li><li><strong>Végpont:</strong> a cél, ahol az ív véget ér.</li></ul>" + fig3("arcs", FIG_ARC3) +
          "<p>Miért éppen három? Két ponton át végtelen sok kör rajzolható. A harmadik pont választja ki közülük az egyetlen jót, és azt is megmondja, melyik irányban menjen a robot. Ugyanazon a körön ugyanis két ív is összeköti a kezdő- és a végpontot, egyik az egyik, másik a másik oldalon. A robot azon megy végig, amelyiken a segédpont van.</p>" +
          "<p><strong>A három pont nem eshet egy egyenesre</strong>, mert azon nem megy át kör. Ha majdnem egy egyenesen vannak, a kör óriási lesz, és egy apró pontatlanság is egészen más ívet ad. A segédpontot ezért érdemes az ív közepe tájára tenni.</p>" +
          "<p><strong>Teljes kör</strong> jellemzően két ívből áll. Egyetlen ívnél a kezdő- és a végpont egybeesne, és csak két különböző pontunk maradna. Ezért az első ív a kör egy távolabbi pontjáig visz, a második onnan vissza a kezdőpontba, másik segédponton át.</p>" +
          "<h3>Röviden</h3><ul><li><strong>Mit interpolál:</strong> a TCP helyét a derékszögű térben, sűrű inverz kinematikával.</li><li><strong>A TCP pályája:</strong> körív.</li><li><strong>Sebesség:</strong> a TCP pályasebessége, például mm/s-ban.</li><li><strong>Meg kell adni:</strong> a segédpontot és a végpontot.</li><li><strong>Előny:</strong> egy ívhez egyetlen utasítás elég, sok apró egyenes szakasz helyett.</li><li><strong>Hátrány:</strong> eggyel több pont kell, és ez is megakadhat szingularitáson vagy csuklóhatáron.</li><li><strong>Használat:</strong> köríves varrat, tömítőanyag felhordása, kerek él sorjázása (a vágás után maradt éles perem leszedése).</li></ul><p>Mozgasd a segédpontot és a végpontot!</p>" +
          `<div data-widget></div>` +
          THINK(`A kezdő-, a segéd- és a végpont pont egy egyenesen van. Mit csinál a robot?`, `<strong>Nem tudja végrehajtani</strong>, jellemzően hibát jelez: ilyen kör nincs. A segédpontot tedd az ív közepe tájára.`) +
          SAY(`A körmozgáshoz három pont kell: a kezdőpont, ahol a robot áll, a segédpont az íven, és a végpont. Nem eshetnek egy egyenesre. A segédpont dönti el, melyik ív és melyik irány. Teljes kört jellemzően két ívből készítünk. A TCP pályasebessége itt is előírt.`),
        widget: circleWidget,
        keyPoints: ["Három pont: kezdőpont (ahol áll), segédpont az íven, végpont.", "A három pont nem eshet egy egyenesre.", "A segédpont dönti el, melyik irányban fut az ív.", "Teljes kör jellemzően két ívből készül."]
      },
      {
        id: "parameterek", level: "halado", title: "A mozgásutasítás minden mezője", src: "G4 R28, R29; G5 R32; G7 R44–R49; G8 R57; G3 R24; G9 U2, U3, U6, U7, U9, U12",
        html: STORY(`Ott ülsz a betanító pult előtt, és egy űrlap néz veled szembe. Hét mező. Menjünk végig rajta, és mindegyiknél jegyezd meg, <strong>mi történik, ha elrontod</strong>.`) +
          "<h3>1. Mozgástípus</h3><p>Csukló-, lineáris vagy körmozgás.</p>" +
          "<h3>2. Célpont</h3><p>Több adat együtt:</p><ul><li><strong>Hely:</strong> hol legyen a TCP.</li><li><strong>Orientáció:</strong> merre nézzen a szerszám.</li><li><strong>Karállás (konfiguráció):</strong> hogyan álljon közben a kar, például könyök fent vagy lent. Ugyanazt a helyet többféle karállással is el lehet érni. Ha ez nincs megadva, a robot váratlanul átfordulhat.</li><li><strong>Segédpont:</strong> csak körmozgásnál, az íven.</li></ul>" +
          "<h3>3. Sebesség</h3><ul><li>Csuklómozgásnál jellemzően a legnagyobb csuklósebesség százaléka. Gyártónként eltérhet: Universal Robots karnál °/s.</li><li>Lineáris és körmozgásnál a TCP pályasebessége, például mm/s-ban.</li></ul><p>Szabad térben, teher nélkül lehet gyors, a tárgy közelében legyen lassú. Kézi, csökkentett sebességű üzemben a TCP legfeljebb 250 mm/s-mal mehet, akármit írunk a programba.</p>" +
          "<h3>4. Gyorsulás</h3><p>Megmondja, milyen gyorsan éri el a robot az előírt sebességet, és milyen gyorsan fékez le. Csuklómozgásnál a csuklókra, lineáris és körmozgásnál a TCP-re vonatkozik. Nagyobb gyorsulással rövidebb ideig tart a mozgás, de csak akkora adható meg, amekkorát a megfogó és a tárgy is elbír.</p>" +
          "<h3>5. Pontos megállás vagy átsimítás</h3>" + fig3("zone", FIG_ZONE) +
          "<ul><li><strong>Pontos megállás</strong> (fine, exact stop): a robot pontosan eléri a pontot, és megáll. Megfogáskor és elengedéskor ez kell.</li><li><strong>Átsimítás</strong> (blending): a robot a pont megadott környezetébe, a <strong>zónába</strong> érve megállás nélkül továbbfordul a következő pont felé. A pontot nem érinti pontosan. Rövidebb a ciklusidő (egy teljes munkamenet ideje), egyenletesebb a mozgás. Köztes, akadálykerülő pontoknál jó.</li></ul><p>Az átsimítás mértéke gyártótól függően sugár mm-ben, vagy egy 0 és 100 közötti érték.</p>" +
          "<h3>6. Szerszám (TCP)</h3><p>Lineáris és körmozgásnál a pálya és a sebesség is a TCP-re vonatkozik. Rossz szerszámadattal a vezérlő egy másik pontot visz végig a pályán.</p>" +
          "<h3>7. Felhasználói keret</h3><p>Az asztalhoz vagy a munkadarabhoz rögzített koordináta-rendszer, ebben értjük a célpont számait. Ha az asztal elmozdul, elég ezt az egy keretet újramérni.</p>" +
          EX("<p>A laborgyakorlaton, Universal Robots karon két egymás utáni mozgásutasítás. Az első a tárgy fölé viszi a megfogót, a második leereszti a tárgyhoz.</p>" +
          table(["Paraméter", "A tárgy fölé", "Le a tárgyhoz"], [["Mozgástípus", "csukló (MoveJ)", "lineáris (MoveL)"], ["Célpont", "megközelí~tési pont", "felvételi pont"], ["Sebesség", "60 °/s", "250 mm/s"], ["Gyorsulás", "80 °/s²", "1200 mm/s²"], ["Megállás, átsimítás", "átsimítás, 10 mm sugár", "pontos megállás"], ["Szerszám", "megfogó", "megfogó"], ["Keret", "a robot bázisa", "a robot bázisa"]]) +
          "<p>A két pont orientációja azonos: a szerszám mindkettőben ugyanúgy, lefelé néz. A robot bázisa a robot talpához rögzített keret; ha nincs külön felhasználói keret, ebben adjuk meg a pontokat.</p>", "két mozgásutasítás minden adata") +
          THINK(`A robot a megfogásnál rendre 1 cm-rel a tárgy mellett zár, menet közben. Melyik mezőt nézed meg először?`, `Az <strong>5.-et</strong>: átsimítás maradt bekapcsolva, ezért nem áll meg pontosan. Megfogáshoz pontos megállás kell.`) +
          SAY(`Hét paraméter van: mozgástípus, célpont orientációval és karállással, sebesség, gyorsulás, pontos megállás vagy átsimítás, szerszám és felhasználói keret. Csuklómozgásnál a sebesség százalék vagy fok per szekundum, lineáris és körmozgásnál a TCP sebessége. Megfogáskor pontos megállás, köztes pontokon átsimítás kell.`),
        keyPoints: ["Hét paraméter: mozgástípus, célpont, sebesség, gyorsulás, pontos megállás vagy átsimítás, szerszám, felhasználói keret.", "Sebesség: csuklómozgásnál jellemzően % (gyártófüggő, van, ahol °/s), lineáris és körmozgásnál TCP-sebesség, például mm/s.", "Pontos megállás: megfogáskor, elengedéskor. Átsimítás: köztes pontokon.", "Átsimításkor a robot nem érinti pontosan a pontot, de rövidebb a ciklusidő."]
      },
      {
        id: "alkalmazasok", level: "halado", title: "A valódi munka: átrakás, ragasztás, varrat", src: "G7 R47, R48, R50; G8 R53–R57; G9 U3, U7, U9, U10; G10 V5, V8",
        html: STORY(`Nézz meg egy robotot dobozolás közben! <strong>Hopp, átlendül. Lassan le. Csipp. Lassan fel. Hopp, vissza.</strong> Ha ezt a ritmust hallod, máris tudod, melyik mozgás hol van.`) +
          table(["Feladat", "Mozgás", "Miért?"], [["Átállás szabad térben", "csukló", "gyors, az út alakja mellékes"], ["Kiinduló helyzet felvétele", "csukló", "a csuklók célszögre fordulnak"], ["Megközelí~tés, vissza~húzás", "lineáris", "kiszámítható, nem sodor el semmit"], ["Beillesztés", "lineáris", "a furat tengelye mentén kell haladni"], ["Egyenes hegesztés, ragasztás, vágás", "lineáris", "egyenes pálya, előírt sebesség"], ["Köríves varrat, tömítő~anyag", "kör", "ív és előírt sebesség"], ["Kerek él sorjázása", "kör", "a szerszám az él ívét követi"]]) +
          "<h3>Átrakási feladat (pick-and-place)</h3><p>Az átrakás a csukló- és a lineáris mozgás tipikus párosa. A <strong>megközelítési pont</strong> a tárgy fölött van. Idáig gyorsan jöhet a robot, innen már lassan, egyenesen ereszkedik.</p>" +
          "<ol><li>Csuklómozgás a tárgy fölé, a megközelítési pontba.</li><li>Lineárisan, lassan le a tárgyhoz, pontos megállás, a megfogó zár.</li><li>Lineárisan fel.</li><li>Csuklómozgás a lerakóhely fölé. A tárgyak fölötti pontokban nem kell megállni, ott jó az átsimítás.</li><li>Lineárisan, lassan le, pontos megállás, a megfogó nyit.</li><li>Lineárisan fel.</li></ol>" +
          "<p><strong>Miért lineáris a le és a fel?</strong> A megfogó így nem sodorja el a tárgyat, nem ütközik az asztalba vagy a szomszédos darabba, és a tárgy egyenesen emelhető ki a helyéről. <strong>Miért csuklómozgás a két hely között?</strong> Szabad térben az út alakja mellékes, a sebesség számít.</p>" +
          EX("<p>A laborgyakorlat (Universal Robots kar) és a színválogató cella (Delta Electronics kar, csak szimuláció) két külön feladat, mégis azonos a mintájuk: <strong>csuklómozgás a tárgy fölé, lineárisan le, megfogás, lineárisan fel</strong>. A laborgyakorlaton a megközelítési pont 100 mm-rel van a felvételi pont fölött, a cella kockáinál 190 mm-rel.</p>", "két feladat, egy minta") +
          "<h3>Te hogyan döntenél?</h3><p>Nyolc helyzet, három mozgástípus. Válassz, és olvasd el az indoklást!</p>" +
          `<div data-widget></div>` +
          THINK(`Miért nem csuklómozgás az egész átrakás, ha az a leggyorsabb?`, `Mert a tárgy közelében az út <strong>számít</strong>: csuklómozgásnál a megfogó ívben érkezne, és elsodorná a tárgyat vagy a szomszédját.`) +
          SAY(`Csuklómozgás: gyors átállás szabad térben, kiinduló helyzet felvétele. Lineáris: megközelítés, visszahúzás, beillesztés, egyenes varrat, ragasztás. Kör: köríves varrat, kerek él sorjázása. Átrakásnál a két hely között csuklómozgás, a tárgynál le és fel lineáris, megfogáskor pontos megállással.`),
        widget: chooserWidget,
        keyPoints: ["Csukló: gyors átállás szabad térben, kiinduló helyzet felvétele.", "Lineáris: megközelítés, visszahúzás, beillesztés; egyenes hegesztés, ragasztás, vágás.", "Kör: köríves varrat, tömítőanyag felhordása, kerek él sorjázása.", "Átrakásnál: a két hely között csukló-, a tárgynál le és fel lineáris mozgás."]
      },

      {
        id: "kinematika", level: "intenziv", title: "Oda is, vissza is: direkt és inverz kinematika", src: "G6 R39–R41; G7 R49; A2",
        html: STORY(`Tedd a mutatóujjad az asztal egy pontjára. Most, anélkül hogy az ujjad elmozdulna, <strong>emeld fel a könyököd</strong>. Ugyanaz a pont, másik kartartás. A robotnak ezért nehéz a kérdés: „milyen szögekkel érek oda?”`) +
          "<h3>Két irányú számolás</h3><ul><li><strong>Direkt kinematika:</strong> csuklószögekből a TCP helyzete. Soros karnál (ahol a tagok egymás után, egyetlen láncban kapcsolódnak) az eredmény egyértelmű.</li><li><strong>Inverz kinematika:</strong> a TCP helyzetéből csuklószögek. Itt több megoldás is lehet, vagy egy sem, ha a pont a kar hatótávolságán kívül van.</li></ul>" + fig3("elbow", FIG_ELBOW) +
          "<h3>Miért kell az inverz kinematika végig a pályán?</h3><p>A motorok csuklókat forgatnak, a lineáris és a körpálya viszont a TCP-re van előírva. A vezérlőnek ezért a pálya sűrűn egymást követő pontjain mindenütt ki kell számolnia a csuklószögeket. Így a pálya <strong>minden</strong> pontjának elérhetőnek kell lennie, nem csak a két végének.</p>" +
          "<p>Csuklómozgásnál erre nincs szükség. Ha a célpontot csuklószögekkel adtuk meg, egyáltalán nem kell inverz kinematika. Ha a TCP helyzetével, akkor elég a célpontra kiszámolni.</p>" +
          "<h3>Karállás (konfiguráció)</h3><p>Az, hogy a kar a lehetséges megoldások közül melyikben áll, például könyök fent vagy könyök lent. A célponttal együtt ezt is meg kell adni, különben a robot váratlanul átfordulhat a másik állásba.</p>" +
          "<h3>Az orientáció változása a pályán</h3><ul><li><strong>Lineáris mozgásnál</strong> az orientáció folyamatosan megy át a kezdetiből a célpontban megadottba.</li><li><strong>Körmozgásnál</strong> gyártófüggő, hogyan alakul az orientáció az ív mentén: ezt a robot leírásában kell megnézni.</li><li><strong>Csuklómozgásnál</strong> az orientációt sem írjuk elő útközben, csak a célban.</li></ul>" +
          "<p>Ha a TCP alig mozdul, de a szerszám nagyot fordul, akkor az út hossza helyett az átfordulás szabhatja meg a mozgás idejét.</p>" +
          THINK(`Miért könnyű a direkt, és nehéz az inverz?`, `Ha tudod a szögeket, csak <strong>végigméred</strong> a kart, egy eredmény van. Visszafelé <strong>több megoldás</strong> is lehet, vagy egy sem.`) +
          SAY(`A direkt kinematika csuklószögekből számol TCP-helyzetet, soros karnál egyértelmű. Az inverz a TCP helyzetéből csuklószögeket, ennek több megoldása is lehet, vagy egy sem. Lineáris és körmozgásnál a pálya minden sűrűn vett pontjára kell. A célponthoz az orientációt és a karállást is meg kell adni.`),
        keyPoints: ["Direkt: csuklószögekből TCP-helyzet, soros karnál egyértelmű.", "Inverz: TCP-helyzetből csuklószögek, több megoldás is lehet (könyök fent, könyök lent), vagy egy sem.", "Lineáris és körmozgásnál a pálya minden sűrűn vett pontjára kell inverz kinematika.", "A célponthoz az orientációt és a karállást is meg kell adni, különben a robot váratlanul átfordulhat."]
      },
      {
        id: "szingularitas", level: "intenziv", title: "Ahol a kar elveszti a fonalat", src: "G6 R38, R39, R42; G7 R74; A2; A3",
        html: STORY(`Kövesd az ujjaddal a repülőt, amely <strong>pontosan a fejed fölött</strong> húz el! Amíg messze van, alig mozdul a kezed. Föléd ér, és hirtelen villámgyorsan meg kellene pördülnöd. Pedig a repülő végig egyenletesen ment.`) +
          "<p>A <strong>szingularitás</strong> (szinguláris helyzet) olyan karhelyzet, ahol a robot elveszít egy mozgásirányt. Próbáld ki: nyújtsd ki teljesen a karod. A kezed oldalra és fel-le mozgatható, de a kar irányában kifelé már nem, és befelé is csak úgy indul el, ha a könyököd behajlik.</p>" +
          "<h3>Mi történik a közelében?</h3><p>Ha a TCP-nek állandó sebességgel kell haladnia, a szinguláris helyzet közelében egyes csuklóknak egyre gyorsabban kellene fordulniuk. Magában a szinguláris helyzetben a szükséges csuklósebesség elvileg végtelen lehet. Valódi motor erre nem képes, ezért a lineáris vagy a körmozgás megakadhat: a robot gyártótól függően lelassul vagy hibával megáll.</p>" +
          "<h3>A hattengelyes kar három tipikus helye</h3><p>A <strong>kézcsukló</strong> az utolsó három csukló együttese. Sok ipari karnál a 4., 5. és 6. tengely egy közös pontban metszi egymást; ez a kézcsukló középpontja (gömbcsuklós kar). A három tipikus szinguláris helyzetet ilyen karra szokás megadni.</p>" + fig3("sing", FIG_SING) +
          "<ol><li><strong>Kézcsukló:</strong> a 4. és a 6. tengely egy egyenesbe esik. Ilyenkor mindkettő ugyanazt a forgatást végzi.</li><li><strong>Könyök:</strong> a kar teljesen kinyúlik.</li><li><strong>Váll:</strong> a kézcsukló középpontja az 1. tengely fölé kerül.</li></ol><p>Universal Robots karnál a csukló tengelyei eltolva vannak, nincs közös pontjuk. Ezért ott a feltételek kissé mások: a kézcsuklónál például a 4. és a 6. tengely párhuzamos lesz, nem esik egy egyenesbe.</p>" +
          "<h3>Hogyan kerüljük el?</h3><ul><li>más orientációt adunk meg, például kissé megdöntjük a szerszámot;</li><li>más pontokat vagy másik munkadarab-helyet választunk;</li><li>ahol a pálya alakja nem számít, csuklómozgást használunk.</li></ul>" +
          "<p><strong>Miért nem gond a csuklómozgásnak?</strong> Mert nem a TCP sebességét írjuk elő. A csuklók a saját célszögük felé fordulnak, a saját sebességhatárukon belül.</p>" +
          "<p>Az ábrán egy kétcsuklós kar két szinguláris helyzetét közelítheted meg. Vidd a csúszkát 0 felé!</p>" +
          `<div data-widget></div>` +
          THINK(`Egy lineáris mozgás a pálya közepén rendre hibával megáll. A két végpont külön-külön elérhető. Mire gyanakszol, és mit próbálsz?`, `<strong>Szingularitásra.</strong> Kissé megdöntöd a szerszámot, arrébb teszed a munkadarabot, vagy ha az út mindegy, csuklómozgásra váltasz.`) +
          SAY(`A szingularitás olyan karhelyzet, ahol a robot elveszít egy mozgásirányt. A közelében egyes csuklóknak nagyon gyorsan kellene fordulniuk. Tipikus esetei: a 4. és a 6. tengely egy egyenesben, a kinyújtott kar, és amikor a kézcsukló középpontja az 1. tengely fölött van. Csuklómozgásnál nem gond, mert ott nem a TCP sebessége előírt.`),
        widget: singWidget,
        keyPoints: ["Szingularitás: a robot elveszít egy mozgásirányt; a közelében egyes csuklóknak nagyon gyorsan, magában a szinguláris helyzetben elvileg végtelen gyorsan kellene fordulniuk.", "Gömbcsuklós hattengelyes karnál: 4. és 6. tengely egy egyenesben; kinyújtott kar; kézcsukló középpontja az 1. tengely fölött.", "Elkerülés: más orientáció, más pont vagy csuklómozgás.", "Csuklómozgásnál nem gond, mert nem a TCP sebessége az előírt."]
      },
      {
        id: "palya-ellenorzes", level: "intenziv", title: "Négy kérdés, mielőtt elindítod", src: "G6 R38–R42; G7 R73, R74; G10 V1, V2, V6, V10, V11",
        html: STORY(`A robot bal oldalán van a tálca, jobb oldalán a doboz. „Vidd át egyenesen!” Csakhogy a kettő között <strong>ott áll maga a robot</strong>. Nem mindig jut eszünkbe, hogy ő is útban lehet.`) +
          "<p>Gyakori tévedés, hogy ha a kezdő- és a végpont elérhető, a köztük lévő egyenes is végigjárható. Valójában a lineáris és a körpálya <strong>minden</strong> pontjának teljesítenie kell a feltételeket.</p>" +
          "<h3>Négy kérdés</h3><ol><li><strong>Elérhető?</strong> Van-e a pálya minden pontjához csuklószög-megoldás.</li><li><strong>Belefér a csuklóhatárokba?</strong> A csuklóhatár az a legnagyobb szög, ameddig egy csukló elfordulhat.</li><li><strong>Elkerüli a szingularitást?</strong> A közelében a szükséges csuklósebesség túl nagy lehet.</li><li><strong>Szabad?</strong> Sem a szerszám, sem a kar nem ütközhet a környezetbe, és a robot saját törzse sem lehet útban.</li></ol>" +
          table(["Kérdés", "Csukló", "Lineáris és kör"], [["Elérhető? Csukló~határ?", "elég a két végpontot nézni", "végig ellenőrizni kell"], ["Szingularitás", "nem gond", "végig ellenőrizni kell"], ["Ütközés", "a tényleges utat ellenőrizni kell", "a tényleges utat ellenőrizni kell"]]) + "<p>Miért elég csuklómozgásnál a két végpont a csuklóhatárhoz? Mert útközben minden csukló szöge a kezdő- és a célszöge között marad.</p>" +
          "<h3>Mit tegyünk, ha nem járható?</h3><ul><li>Ha a pálya alakja nem számít: csuklómozgás.</li><li>Ha számít: köztes pont, más orientáció, más karállás, vagy máshová tesszük a munkadarabot.</li></ul>" +
          "<h3>Tipikus eset: két pont a robot két oldalán</h3><p>Ha a két pont a robot két ellentétes oldalán van, az összekötő egyenes a robot saját függőleges tengelyén mehet át. Ott a robot törzse áll, a szerszám tehát nem mehet át rajta. A csuklómozgásnak ez nem akadály: a kar a karállástól függően oldalt fordul körbe, vagy a robot fölött billen át, és a szerszám nagy ívben kerül. Az ára a hosszabb út, amelynek szintén szabadnak kell lennie, oldalt vagy a robot <strong>fölött</strong> is.</p>" +
          EX("<p>A színválogató cella Delta Electronics karja a tálca fedelét a saját túloldalára teszi át. A két pont egyforma magasan, <strong>1200 mm</strong>-re van egymástól. A csuklómozgás közben a kar a robot fölött billent át, a szerszám <strong>2904 mm</strong>-t tett meg, vagyis 2,4-szer annyit. A legmagasabb ponton kb. 1 m-rel járt a két pont fölött.</p><p>A tanulság: a robot fölötti térnek is szabadnak kell lennie, és ott a megfogóban tartott fedélnek is el kell férnie. Az ábrán hasonlítsd össze ezt az utat a tálca fölötti rövid átállásokkal!</p>", "fedél a robot túloldalára") +
          `<div data-widget></div>` +
          THINK(`Csuklómozgásnál a csuklóhatárhoz miért elég a két végpontot nézni?`, `Mert minden csukló a kezdő- és a célszöge <strong>között</strong> marad. Ha a két vége belefér, a közepe is.`) +
          SAY(`Lineáris és körmozgásnál a pálya minden pontját ellenőrizni kell, nem csak a két végét. Négy kérdés: elérhető-e, belefér-e a csuklóhatárokba, elkerüli-e a szingularitást, és szabad-e az út. Ha a két pont a robot két oldalán van, csuklómozgást választunk, de annak az íve is szabad kell legyen.`),
        widget: lidWidget,
        keyPoints: ["Lineáris és körmozgásnál a pálya minden pontját ellenőrizni kell, nem csak a két végét.", "Négy kérdés: elérhető-e, csuklóhatár, szingularitás, ütközés.", "Ha a két pont a robot két ellentétes oldalán van, az egyenes a robot saját tengelyén mehet át: ilyenkor csuklómozgást választunk.", "A csuklómozgás ilyenkor nagy ívben kerül, a karállástól függően oldalt vagy a robot fölött. Ennek az útnak is szabadnak kell lennie."]
      },
      {
        id: "sebessegprofil", level: "intenziv", title: "Piros lámpától piros lámpáig", src: "G7 R45, R46; G9 U7, U9, U11",
        html: STORY(`Autóban ülsz. Zöld: gyorsítasz. Aztán tempósan haladsz. Aztán fékezel a következő pirosig. Ha a két lámpa közel van, <strong>el sem éred az ötvenet</strong>, máris fékezned kell. A robot pontosan így közlekedik.`) +
          LOOP("trap", `Fent hosszú út, lent rövid. A pont a robot, a görbe a sebessége az idő függvényében.`) +
          "<p>A robot nem ugrik azonnal az előírt sebességre. <strong>Gyorsít, állandó sebességgel halad, majd lassít.</strong> Ha a sebességet az idő függvényében rajzoljuk, trapéz jön ki. Ez a <strong>sebességprofil</strong>.</p>" + FIG_PROF +
          "<h3>Számpélda</h3><p>Út: 500 mm, előírt sebesség: 250 mm/s, gyorsulás és lassulás: 500 mm/s².</p><p>A két képlet a gyorsításhoz:</p><div class='eq' role='math' aria-label='t gy egyenlő v, osztva: a; s gy egyenlő v négyzet, osztva: 2 szorozva a'><i>t</i><sub>gy</sub> = <span class='fr'><span><i>v</i></span><span><i>a</i></span></span><br><i>s</i><sub>gy</sub> = <span class='fr'><span><i>v</i><sup>2</sup></span><span>2 · <i>a</i></span></span></div><ul class='eq-parts'><li><strong>t<sub>gy</sub></strong>: a gyorsítás ideje</li><li><strong>s<sub>gy</sub></strong>: a gyorsítás közben megtett út</li><li><strong>v</strong>: az előírt sebesség</li><li><strong>a</strong>: a gyorsulás</li></ul><ol><li>Gyorsítás ideje: 250 / 500 = 0,5 s.</li><li>Közben megtett út: 250² / (2 · 500) = 62,5 mm. Lassításkor ugyanennyi.</li><li>Állandó sebességre marad: 500 − 2 · 62,5 = 375 mm, ez 375 / 250 = 1,5 s.</li><li>Összesen: 0,5 + 1,5 + 0,5 = <strong>2,5 s</strong>.</li></ol><p>Gyorsítás nélkül 500 / 250 = 2 s lenne. A gyorsítás és a lassítás fél másodpercet tesz hozzá. Trapéznál ezért gyorsan is számolható:</p><div class='eq' role='math' aria-label='t egyenlő s, osztva: v, plusz v, osztva: a'><i>t</i> = <span class='fr'><span><i>s</i></span><span><i>v</i></span></span> + <span class='fr'><span><i>v</i></span><span><i>a</i></span></span></div><ul class='eq-parts'><li><strong>t</strong>: a mozgás teljes ideje</li><li><strong>s</strong>: a teljes út</li><li><strong>v</strong>: az előírt sebesség</li><li><strong>a</strong>: a gyorsulás; a lassulás ugyanekkora</li></ul>" +
          "<h3>Mikor lesz háromszög?</h3><p>Rövid úton nincs idő elérni az előírt sebességet: a robot félútig gyorsít, utána rögtön lassít. A határeset az az út, amelyen éppen eléri:</p><div class='eq' role='math' aria-label='s határ egyenlő v négyzet, osztva: a'><i>s</i><sub>határ</sub> = <span class='fr'><span><i>v</i><sup>2</sup></span><span><i>a</i></span></span></div><ul class='eq-parts'><li><strong>s<sub>határ</sub></strong>: az az út, amelyen a robot éppen eléri az előírt sebességet</li><li><strong>v</strong>: az előírt sebesség</li><li><strong>a</strong>: a gyorsulás</li></ul><p>A példában ez 2 · 62,5 = <strong>125 mm</strong>. Ennél rövidebb úton a profil háromszög. Ilyenkor hiába írunk elő nagyobb sebességet, a mozgás ideje nem lesz rövidebb; csak a nagyobb gyorsulás segít.</p>" +
          EX("<p>A laborgyakorlat leereszkedése: 100 mm út, 250 mm/s, 1200 mm/s². Úgy számolunk, hogy a robot az út elején és végén is áll. A gyorsítás 250 / 1200 ≈ 0,21 s, közben kb. 26 mm az út, lassításkor ugyanennyi. Középen marad kb. 48 mm, ez 0,19 s. Összesen kb. <strong>0,61 s</strong>. A határ v² / a ≈ 52 mm, a 100 mm ennél hosszabb, tehát a profil <strong>trapéz</strong>.</p>", "100 mm leereszkedés") +
          "<p>Csuklómozgásnál ugyanez a gondolatmenet érvényes, csak mm helyett fokkal számolunk: a tempót adó csukló gyorsít, állandó sebességgel fordul, majd lassít.</p><p>Az ábrán a görbe alatti terület a megtett út.</p>" +
          `<div data-widget></div>` +
          THINK(`Egy 40 mm-es mozgást akarsz gyorsítani. A sebességet 250-ről 500 mm/s-ra emeled. Semmi sem változik. Miért?`, `Mert <strong>el sem éri</strong> a 250-et (háromszög profil). Itt a <strong>gyorsulást</strong> kell növelni.`) +
          SAY(`A robot gyorsít, állandó sebességgel halad, majd lassít, a sebesség-idő görbe trapéz alakú. A teljes idő az út per sebesség plusz a sebesség per gyorsulás. Ha az út rövidebb, mint a sebesség négyzete osztva a gyorsulással, a profil háromszög, és az előírt sebesség növelése már nem segít.`),
        widget: profWidget,
        keyPoints: ["Trapéz: gyorsítás, állandó sebesség, lassítás.", "500 mm, 250 mm/s, 500 mm/s²: 0,5 + 1,5 + 0,5 = 2,5 s.", "Határeset: v²/a, a példában 125 mm. Rövidebb úton háromszög a profil.", "Háromszögnél az előírt sebesség növelése nem rövidíti a mozgás idejét."]
      },
      {
        id: "atsimitas", level: "intenziv", title: "Megállni a sarkon, vagy lendületből bevenni?", src: "G7 R46–R48; G8 R56; G9 U9, U12",
        html: STORY(`Biciklizel, jön egy derékszögű kanyar. Megállhatsz pontosan a sarkon, elfordulhatsz, és újraindulhatsz. Vagy <strong>levágod egy szép ívvel</strong>, meg sem állsz. Melyik a gyorsabb? És melyik a pontosabb?`) +
          LOOP("blend", `Két robot, ugyanaz a három pont, ugyanaz a sebesség és gyorsulás. Lassított felvétel.`) +
          "<p>Pontos megállásnál a robot a pont előtt nullára lassít, aztán újra gyorsít. Átsimításnál a zónába érve letér az egyenesről, és lendületben marad.</p>" +
          table(["Szempont", "Pontos megállás", "Átsimítás"], [["Eléri a pontot?", "igen, pontosan", "nem, elhalad mellette"], ["Sebesség a pontnál", "nulla", "nem csökken nullára"], ["Ciklusidő", "hosszabb", "rövidebb"], ["Hol kell?", "megfogás, elengedés, beillesztés vége", "köztes, akadály~kerülő pontok"]]) +
          "<p>Minél nagyobb a zóna, annál gyorsabban vehető a kanyar (legfeljebb az előírt sebességgel), de annál messzebb marad az út a ponttól. A nagy zóna <strong>levágja a sarkot</strong>. Ha a pontot éppen egy akadály kikerülésére vettük fel, a levágott úton is szabadnak kell lennie a térnek.</p>" +
          "<p>A zóna mértékét gyártótól függően sugárral (mm) vagy 0 és 100 közötti értékkel adjuk meg.</p><p><strong>Mi történik, ha rossz helyen simítunk át?</strong> Ha a felvételi pontnál van átsimítás, a robot nem éri el pontosan a tárgyat, és nem áll meg a záráshoz. Ha viszont minden köztes pontban megállunk, feleslegesen nő a ciklusidő.</p>" +
          EX("<p>A laborgyakorlaton az átsimítás sugara <strong>10 mm</strong>, és csak a megközelítési pontoknál van bekapcsolva. A felvételi és a lerakási pontban a robot pontosan megáll.</p>", "hol van átsimítás?") + "<p>Az ábrán két robot egyszerre indul ugyanazon a három ponton. Növeld a sugarat!</p>" +
          `<div data-widget></div>` +
          THINK(`Egy pontot azért vettél fel, hogy kikerülj egy oszlopot. Nagy zónát állítasz be. Mi a veszély?`, `A robot <strong>levágja a sarkot</strong>, éppen arra, ahol az oszlop áll. Ellenőrizd a levágott utat is.`) +
          SAY(`Pontos megállásnál a robot a pontban nullára lassít. Átsimításnál a zónába érve letér, és lendületben marad: rövidebb a ciklusidő, de a pontot nem érinti. Nagyobb zóna gyorsabb kanyart ad, de nagyobb eltérést. Megfogásnál és elengedésnél pontos megállás kell.`),
        widget: zoneWidget,
        keyPoints: ["Átsimítás: nem áll meg, rövidebb a ciklusidő, de a pontot nem érinti.", "Nagyobb zóna: gyorsabb kanyar, nagyobb eltérés a ponttól.", "A levágott sarok helyén is szabad térnek kell lennie.", "Ahol a pontos helyzet számít (megfogás, elengedés), pontos megállás kell."]
      },
      {
        id: "osszevetes-valasztas", level: "intenziv", title: "Minden egy táblázatban, és egy igazi feladat", src: "G6 R38–R43; G7 R44–R50; G8 R55, R56",
        html: STORY(`Utolsó erőpróba: egy keretre kell ragasztócsíkot húzni, négy egyenes oldallal és négy lekerekített sarokkal. Egyetlen feladat, amelyben <strong>mindhárom mozgásra szükséged lesz</strong>.`) +
          table(["", "Csukló", "Lineáris", "Kör"], [["Universal Robots neve", "MoveJ", "MoveL", "movec (MoveP-ben)"], ["Mit inter~polál?", "csukló~szögeket", "TCP-t, derék~szögű térben", "TCP-t, derék~szögű térben"], ["TCP pályája", "nem előírt, általában görbe", "egyenes", "körív"], ["Sebesség", "jellem~zően %, van, ahol °/s", "TCP, pl. mm/s", "TCP, pl. mm/s"], ["Megadott pont", "cél", "cél", "segéd~pont és cél"], ["Inverz kinema~tika", "legfel~jebb a célnál", "végig a pályán", "végig a pályán"], ["Szingu~laritás", "nem gond", "gond lehet", "gond lehet"], ["Előny", "a leg~gyorsabb*", "ismert út és sebes~ség", "ív egyetlen utasí~tással"], ["Hátrány", "az út nem látszik előre", "lassabb lehet, meg~akadhat", "több pont, meg~akadhat"], ["Ellen~őrizni", "a tényle~ges utat", "a pálya minden pontját", "a pálya minden pontját"], ["Hol?", "szabad tér", "megkö~zelítés, egyenes varrat", "köríves varrat, kerek él"]], true) +
          "<p>* Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett.</p>" +
          "<h3>A választás menete</h3><ol><li><strong>Előírt a szerszám útja?</strong> Ha nem, és szabad a tér: csuklómozgás.</li><li><strong>Ha előírt, milyen alakú?</strong> Egyenes: lineáris. Körív: kör.</li><li><strong>Történik valami a pontban?</strong> Ha igen (megfogás, elengedés): pontos megállás. Ha csak áthaladunk: átsimítás.</li><li><strong>Végigjárható?</strong> Ellenőrizzük az ütközést, a szingularitást, a csuklóhatárokat.</li></ol>" +
          "<h3>Gyakorlófeladat: keret ragasztása</h3><p>Kitalált feladat, amelyben mindhárom mozgás szerepel. Egy keretre körben ragasztócsíkot húzunk. A csík 300 × 200 mm-es, az oldalai egyenesek, a sarkai 40 mm sugarú negyedkörök. Ez egy lehetséges jó megoldás:</p>" + fig3("glue", FIG_GLUE) +
          table(["Lépés", "Mozgás", "Beállítás"], [["1. A keret fölé", "csukló", "gyors, a megkö~zelítési pontba"], ["2. Le a kezdő~pontra", "lineáris", "lassú, pontos megállás, ragasztó be"], ["3. Egyenes oldalak", "lineáris", "100 mm/s, átsimítás"], ["4. Négy sarok", "kör", "100 mm/s, segédpont a sarok közepén"], ["5. Vissza a kezdő~pontra", "lineáris", "pontos megállás, ragasztó ki"], ["6. Fel", "lineáris", "a visszahúzási pontba"], ["7. Alap~helyzetbe", "csukló", "gyors"]]) +
          "<p><strong>Miért?</strong> A ragasztásnál végig azonos TCP-sebesség kell: ha a robot megállna a sarkon, ott több ragasztó gyűlne össze. Az egyenesek érintőlegesen, törés nélkül futnak bele az ívekbe, ezért a csatlakozásnál nem kell megállni, és az átsimítás is alig térít el.</p>" +
          "<p><strong>Mennyi idő?</strong> A csík hossza: 2 · 220 + 2 · 120 + 2 · π · 40 ≈ 931 mm. 100 mm/s-mal ez kb. 9,3 s, a rövid gyorsítást és lassítást nem számolva.</p>" +
          "<p>A pontokat a kerethez rögzített felhasználói keretben érdemes megadni: ha a munkadarab odébb kerül, csak ezt a koordináta-rendszert kell újramérni.</p>" +
          THINK(`Miért ne lassítson a robot a sarkoknál ragasztás közben?`, `Mert a ragasztó <strong>egyenletesen folyik</strong>. Ahol a szerszám lassít, ott csomó lesz, ahol gyorsít, ott elvékonyodik a csík.`) +
          SAY(`A választás menete: előírt-e az út, ha nem, csuklómozgás. Ha igen, egyenesre lineáris, ívre kör. Ha a pontban történik valami, pontos megállás, ha csak áthaladunk, átsimítás. Végül ellenőrzöm az ütközést, a szingularitást és a csuklóhatárokat. Ragasztásnál az állandó TCP-sebesség is fontos.`),
        keyPoints: ["Első kérdés: előírt-e a szerszám útja. Ha nem: csuklómozgás, ha a tér szabad.", "Előírt út: egyenes szakaszra lineáris, ívre körmozgás.", "Ha a pontban történik valami, pontos megállás; ha csak áthaladunk, átsimítás.", "Ragasztásnál, hegesztésnél az állandó TCP-sebesség is fontos, ezért ott lineáris és körmozgás kell."]
      },
      {
        id: "felelet-vazlat", level: "intenziv", title: "Felelet-vázlat a szóbelire", src: "G6 R37–R43; G7 R44–R50, R73, R74; G8 R53–R56; G9 U3, U7, U9–U11; G10 V2, V6, V10, V11",
        html: STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a reggeledre: <strong>pohár, kulcs, kávéskanál</strong> (csukló, lineáris, kör) → <strong>„menj a boltba!”</strong> (a paraméterek) → <strong>piros lámpától piros lámpáig</strong> (sebességprofil) → <strong>bicikli a sarkon</strong> (átsimítás) → <strong>számít-e az út?</strong> (alkalmazás).`) +
          "<p>Mondd végig hangosan, és rajzold le közben a három ábrát. A rajzolással együtt körülbelül 8–10 perc. A „Példa” mondatok elhagyhatók.</p>" +
          "<h3>1. A csukló-, lineáris és körinterpolációs robotmozgások közötti különbségek</h3><p><strong>Interpoláció:</strong> a vezérlő a megadott pontok között kiszámolja a közbülső helyzeteket. A három mozgás abban tér el, hogy <strong>mit</strong> interpolál, és milyen úton viszi a TCP-t. A TCP a szerszám munkapontja, ezt viszi a robot a célba.</p><p><strong>Első rajz:</strong> ugyanaz a két pont, három út.</p>" + FIG_WAYS2 +
          "<ul><li><strong>Csuklómozgás</strong> (PTP, Universal Robots karnál MoveJ): a csuklók terében interpolál, a szögeket osztja el. Szinkron: a csuklók egyszerre indulnak és egyszerre érkeznek, a leglassabbhoz igazodva. A célpont pontos, a TCP pályája nem előírt, általában nem egyenes. Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett ez a leggyorsabb. A szingularitás nem okoz gondot. Hátránya, hogy az út nem látszik előre: a tényleges útnak kell szabadnak lennie, és a kar sem ütközhet.</li>" +
          "<li><strong>Lineáris mozgás</strong> (LIN, MoveL): a derékszögű térben interpolál. A TCP egyenesen halad, előírt pályasebességgel, az orientáció folyamatosan megy át a célpontban megadottba. A vezérlő közben sűrűn inverz kinematikát számol. Előnye a kiszámítható út és sebesség. Hátránya, hogy lassabb lehet, és szingularitáson vagy csuklóhatáron megakadhat.</li>" +
          "<li><strong>Körmozgás</strong> (CIRC, több rendszerben MoveC): szintén a derékszögű térben interpolál, a TCP köríven halad, előírt pályasebességgel. Három pont határozza meg: a kezdőpont, ahol a robot áll, egy segédpont az íven és a végpont. Nem eshetnek egy egyenesre. A teljes kör jellemzően két ívből áll. Előnye, hogy egy ívhez egyetlen utasítás elég. Hátránya, hogy eggyel több pont kell, és szingularitáson vagy csuklóhatáron ez is megakadhat.</li></ul>" +
          "<p><strong>Második rajz:</strong> körmozgás három ponttal, mellette a teljes kör.</p>" + FIG_ARC3 +
          "<p><strong>Kinematika:</strong> a direkt kinematika csuklószögekből számol TCP-helyzetet, ez soros karnál egyértelmű. Az inverz kinematika TCP-helyzetből csuklószögeket ad; több megoldás is lehet, például könyök fent vagy lent, vagy egy sem. Lineáris és körmozgásnál a pálya minden pontjára kell megoldás.</p>" +
          "<p><strong>Szingularitás:</strong> olyan karhelyzet, ahol a robot elveszít egy mozgásirányt. A közelében egyes csuklóknak nagyon gyorsan, magában a szinguláris helyzetben elvileg végtelen gyorsan kellene fordulniuk, ha a TCP sebességét tartani akarjuk. Ezért lineáris és körmozgásnál a robot gyártótól függően lelassul vagy hibával megáll. Gömbcsuklós hattengelyes karnál (a 4., 5. és 6. tengely egy pontban metszi egymást) három tipikus eset van: a 4. és a 6. tengely egy egyenesbe esik; a kar teljesen kinyúlik; a kézcsukló középpontja az 1. tengely fölé kerül. Universal Robots karnál a csukló eltolt, ott a feltételek kissé mások. Elkerülés: más orientáció, más pont, csuklómozgás.</p>" +
          "<p><strong>Példa:</strong> egy szimulált cellában a robot egy fedelet a saját túloldalára visz. A két pont 1200 mm-re van egymástól, de az egyenes a robot saját tengelyén menne át. Csuklómozgást választunk: a kar a robot fölött billen át, a szerszám nagy ívben, 2904 mm-es úton jut el a célba. Ezért a robot fölött is szabad térnek kell lennie.</p>" +
          "<h3>2. A mozgásutasítások legfontosabb paraméterei</h3><ul><li><strong>Mozgástípus.</strong></li><li><strong>Célpont:</strong> hely, orientáció és karállás; körnél segédpont is. Karállás nélkül a robot váratlanul átfordulhat.</li><li><strong>Sebesség:</strong> csuklómozgásnál jellemzően a legnagyobb csuklósebesség százaléka, de gyártófüggő: Universal Robots karnál °/s. Lineáris és körmozgásnál a TCP pályasebessége, például mm/s-ban.</li><li><strong>Gyorsulás:</strong> milyen gyorsan éri el a robot az előírt sebességet, és milyen gyorsan fékez le. A robot gyorsít, állandó sebességgel halad, majd lassít: a sebességprofil trapéz. Ha az út rövidebb, mint v²/a, nem éri el az előírt sebességet, és a profil háromszög. <strong>Harmadik rajz:</strong></li></ul>" + FIG_PROF +
          "<ul><li><strong>Pontos megállás</strong> (fine): eléri a pontot és megáll; megfogáskor, elengedéskor kell. <strong>Átsimítás</strong> (blending, zóna): megállás nélkül továbbfordul, a pontot nem érinti pontosan; rövidebb a ciklusidő, egyenletesebb a mozgás; köztes pontoknál jó. Mértéke gyártótól függően sugár (mm) vagy 0 és 100 közötti érték.</li><li><strong>Szerszám (TCP):</strong> a lineáris és a körpálya és a sebesség erre a pontra vonatkozik.</li><li><strong>Felhasználói keret:</strong> ebben értjük a célpontot; ha az asztal elmozdul, elég ezt újramérni.</li></ul>" +
          "<p><strong>Példa:</strong> a laborgyakorlaton a javasolt beállítás: csuklómozgásnál 60 °/s, lineárisnál 250 mm/s és 1200 mm/s², az átsimítás sugara 10 mm, és csak a megközelítési pontoknál van. A 100 mm-es leereszkedés, ha a robot mindkét végén áll, kb. 0,61 s, trapéz profillal.</p>" +
          "<h3>3. Az egyes mozgástípusok gyakorlati alkalmazási lehetőségei</h3><p>A választás alapja: számít-e, milyen úton megy a szerszám?</p><ul><li><strong>Csukló:</strong> ha nem számít. Gyors átállás szabad térben, a kiinduló helyzet felvétele.</li><li><strong>Lineáris:</strong> ha egyenesen kell mennie. Megközelítés, visszahúzás, beillesztés; hegesztés, ragasztás, vágás egyenes mentén.</li><li><strong>Kör:</strong> ha ív mentén kell mennie. Köríves varrat, tömítőanyag felhordása, kerek él sorjázása.</li></ul>" +
          "<p><strong>Példa:</strong> átrakásnál csuklómozgás a tárgy fölé, lineárisan le, pontos megállás, megfogás, lineárisan fel, csuklómozgás a lerakóhely fölé. Az egyenes leereszkedés nem sodorja el a tárgyat, a két hely között pedig csak a gyorsaság számít.</p><p><strong>Példa:</strong> keret ragasztásánál az egyenes oldalakon lineáris, a lekerekített sarkokon körmozgás, állandó TCP-sebességgel.</p>" +
          "<h3>Zárómondat</h3><p>Ha csak a célpont számít, és szabad a tér, csuklómozgást választok; ha a szerszám útja és sebessége is számít, akkor egyenes szakaszra lineáris, ívre körmozgást.</p>",
        keyPoints: ["Sorrend: különbségek, paraméterek, alkalmazások.", "Három rajz: három út két pont között; kör három pontból; trapéz és háromszög profil.", "Minden mozgásnál: mit interpolál, a TCP pályája, a sebesség megadása, a megadott pontok, szingularitás.", "Számok a rajzhoz: 0,5 + 1,5 + 0,5 = 2,5 s, a határeset v²/a, itt 125 mm."]
      }
    ],

    cards: [
      { level: "alap", q: "Mit jelent az interpoláció a robotmozgásoknál?", a: "A vezérlő a megadott pontok között kiszámolja a közbülső helyzeteket." },
      { level: "alap", q: "Mi történik csuklómozgásnál?", a: "Minden csukló elfordul a saját célszögéig. A TCP útját nem írjuk elő, ez általában görbe." },
      { level: "alap", q: "Milyen vonalat ír le a TCP lineáris, és milyet körmozgásnál?", a: "Lineárisnál egyenest, körmozgásnál körívet." },
      { level: "alap", q: "Milyen kérdésekre válaszol egy mozgásutasítás?", a: "Hogyan (mozgástípus), hová, milyen gyorsan, megálljon-e a pontban, melyik szerszámmal, és melyik keretben mérve." },
      { level: "alap", q: "Mikor elég a csuklómozgás?", a: "Ha nem számít, milyen úton megy a szerszám, és szabad a tér. Például átállás egyik asztaltól a másikig." },
      { level: "alap", q: "Miért lineáris mozgással ereszkedik a megfogó a tárgyra?", a: "Mert az egyenes út kiszámítható, és így nem sodorja el a tárgyat." },
      { level: "alap", q: "Mi a három mozgástípus általános rövidítése és Universal Robots neve?", a: "Csukló: PTP, MoveJ. Lineáris: LIN, MoveL. Kör: CIRC, movec (a kezelőfelületen a MoveP része)." },
      { level: "halado", q: "Melyik térben interpolál a csuklómozgás, és melyikben a lineáris és a kör?", a: "A csuklómozgás a csuklók terében (szögeket oszt el), a lineáris és a kör a derékszögű térben (a TCP helyét)." },
      { level: "halado", q: "Mit jelent a szinkron csuklómozgás?", a: "A csuklók egyszerre indulnak és egyszerre érkeznek. A tempót a leglassabb adja, vagyis amelyiknek a legtöbb idő kell." },
      { level: "halado", q: "Milyen feltétellel mondhatjuk, hogy a csuklómozgás a leggyorsabb?", a: "Két pont között, adott csuklósebesség- és gyorsuláshatárok mellett." },
      { level: "halado", q: "Mi pontos és mi nem magától értetődő a csuklómozgásnál?", a: "A célpont pontos. A TCP tényleges útjának szabadnak kell lennie, és a kar sem ütközhet semmibe. Ez az út általában nem az egyenes." },
      { level: "halado", q: "Hogyan adjuk meg a sebességet a három mozgástípusnál?", a: "Csuklómozgásnál jellemzően a legnagyobb csuklósebesség százalékában; gyártófüggő, Universal Robots karnál °/s-ban. Lineáris és körmozgásnál a TCP pályasebességével, például mm/s-ban." },
      { level: "halado", q: "Mi a lineáris mozgás előnye és hátránya?", a: "Előny: az út és a sebesség előírt, kiszámítható. Hátrány: lassabb lehet, és szingularitáson vagy csuklóhatáron megakadhat." },
      { level: "halado", q: "Melyik három pont határozza meg a körmozgást?", a: "A kezdőpont (ahol a robot áll), egy segédpont az íven és a végpont. Nem eshetnek egy egyenesre." },
      { level: "halado", q: "Miért rakják össze jellemzően két ívből a teljes kört?", a: "Egyetlen ívnél a kezdő- és a végpont egybeesne, és a maradék két különböző pont nem határoz meg kört." },
      { level: "halado", q: "Sorold fel a mozgásutasítás hét paraméterét!", a: "Mozgástípus, célpont (körnél segédpont is), sebesség, gyorsulás, pontos megállás vagy átsimítás, szerszám (TCP), felhasználói keret." },
      { level: "halado", q: "Mi a pontos megállás, és mikor kell?", a: "A robot pontosan eléri a pontot, és megáll. Megfogáskor és elengedéskor kell." },
      { level: "halado", q: "Mi az átsimítás (blending, zóna)?", a: "A robot a pont megadott környezetébe érve megállás nélkül továbbfordul a következő pont felé. A pontot nem érinti pontosan, de rövidebb a ciklusidő." },
      { level: "halado", q: "Hogyan adják meg az átsimítás mértékét?", a: "Gyártófüggő: sugárral mm-ben, vagy 0 és 100 közötti értékkel." },
      { level: "halado", q: "Mik a lineáris mozgás tipikus alkalmazásai?", a: "Megközelítés, visszahúzás, beillesztés; hegesztés, ragasztás, vágás egyenes mentén." },
      { level: "halado", q: "Mik a körmozgás tipikus alkalmazásai?", a: "Köríves varrat, tömítőanyag felhordása, kerek él sorjázása." },
      { level: "halado", q: "Átrakásnál melyik szakasz csukló-, és melyik lineáris mozgás?", a: "A két hely között csuklómozgás. A tárgyhoz le és onnan fel lineáris, lent lassan, pontos megállással." },

      { level: "intenziv", q: "Mi a direkt és mi az inverz kinematika?", a: "Direkt: csuklószögekből TCP-helyzet, soros karnál egyértelmű. Inverz: TCP-helyzetből csuklószögek, több megoldás is lehet, vagy egy sem." },
      { level: "intenziv", q: "Miért kell lineáris és körmozgásnál végig inverz kinematikát számolni?", a: "A pálya a TCP-re van előírva, a motorok viszont csuklókat forgatnak. A pálya sűrűn egymást követő pontjain ki kell számolni a csuklószögeket." },
      { level: "intenziv", q: "Miért kell a célponthoz a karállást (konfigurációt) is megadni?", a: "Ugyanazt a helyzetet több karállás is adhatja, például könyök fent vagy lent. Nélküle a robot váratlanul átfordulhat." },
      { level: "intenziv", q: "Mi a szingularitás?", a: "Olyan karhelyzet, ahol a robot elveszít egy mozgásirányt. A közelében egyes csuklóknak nagyon gyorsan, magában a szinguláris helyzetben elvileg végtelen gyorsan kellene fordulniuk, ha a TCP sebességét tartani akarjuk." },
      { level: "intenziv", q: "Mi a gömbcsuklós hattengelyes kar három tipikus szinguláris helyzete?", a: "A 4. és a 6. tengely egy egyenesbe esik; a kar teljesen kinyúlik; a kézcsukló középpontja az 1. tengely fölé kerül." },
      { level: "intenziv", q: "Hogyan kerülhető el a szingularitás?", a: "Más orientációval, más ponttal, vagy csuklómozgással, ha a pálya alakja nem számít." },
      { level: "intenziv", q: "Miért nem okoz gondot a szingularitás csuklómozgásnál?", a: "Mert nem a TCP sebessége az előírt: a csuklók a saját célszögük felé fordulnak, a saját sebességhatárukon belül." },
      { level: "intenziv", q: "Miért nem elég a lineáris mozgáshoz, hogy a két végpont elérhető?", a: "A pálya minden pontjának elérhetőnek kell lennie, csuklóhatáron belül, szingularitástól távol, ütközés nélkül." },
      { level: "intenziv", q: "A két pontot összekötő egyenes a robot saját tengelyén menne át. Miért csuklómozgást választunk?", a: "Az egyenes útjában a robot törzse áll. A csuklómozgás nagy ívben kerüli meg, a karállástól függően oldalt vagy a robot fölött." },
      { level: "intenziv", q: "Mennyi ideig tart 500 mm út 250 mm/s sebességgel és 500 mm/s² gyorsulással?", a: "Gyorsít 0,5 s-ig, állandó sebességgel megy 1,5 s-ig, lassít 0,5 s-ig: összesen 2,5 s." },
      { level: "intenziv", q: "Mikor lesz háromszög alakú a sebességprofil?", a: "Ha az út rövidebb, mint v²/a: a robot nem éri el az előírt sebességet. 250 mm/s és 500 mm/s² mellett ez 125 mm." },
      { level: "intenziv", q: "Mi az ára a nagyobb átsimítási zónának?", a: "Az út messzebb marad a ponttól, levágja a sarkot. Ezért a levágott úton is szabadnak kell lennie a térnek." },
      { level: "intenziv", q: "Mi a mozgástípus kiválasztásának menete?", a: "Előírt-e a szerszám útja? Ha nem, és szabad a tér: csukló. Ha igen: egyenesre lineáris, ívre kör. Utána: megállás vagy átsimítás, végül ütközés, szingularitás és csuklóhatár ellenőrzése." },
      { level: "intenziv", q: "Hogyan ragasztanál körbe egy lekerekített sarkú keretet?", a: "Csuklómozgással a keret fölé, lineárisan le; az oldalakon lineáris, a sarkokon körmozgás, állandó TCP-sebességgel, átsimítva; lineárisan fel, csuklómozgással vissza." }
    ],

    quiz: [
      { level: "alap", q: "Két megadott pont között ki vagy mi dönti el, hol jár a szerszám útközben?", options: ["a kezelő, aki a kart kézzel végigvezeti A-ból B-be", "a megfogó érzékelője, menet közben mérve", "a vezérlő, a köztes helyzetek kiszámításával", "a munkadarab alakja, amelyet a kar letapogat"], answer: 2, explain: "A vezérlő kiszámolja a köztes helyzeteket, ez az interpoláció. A kezelő csak a pontokat és a mozgás módját adta meg." },
      { level: "alap", q: "Milyen út várható, ha két forgó csukló egyszerűen a célszögéig fordul?", options: ["görbe, a kar felépítésétől függő alakú", "szabályos félkör a két pont között", "két egyenes szakasz, egy töréssel", "a legrövidebb egyenes a két pont között"], answer: 0, explain: "Forgó csuklónál a kar vége íven mozdul, a két elfordulásból rendszerint görbe út lesz. Az egyeneshez a szögeket külön össze kellene hangolni." },
      { level: "alap", q: "Egy kerek tányér pereme mentén kell végigvinni az ecsetet. Melyik mozgás illik hozzá a legjobban?", options: ["csuklómozgás, kis, egyenletes sebességgel", "körmozgás, egyenletes sebességgel", "lineáris mozgás, lassan", "csuklómozgás, megállással"], answer: 1, explain: "A perem körív, ezt a körmozgás írja le. Csuklómozgásnál a TCP útja nincs előírva, egyenes szakaszokkal pedig csak közelíteni lehetne." },
      { level: "alap", q: "A megfogó egy pohár fölött áll, a pohár két másik között van. Hogyan ereszkedjen le?", options: ["csuklómozgással, hogy minél gyorsabb legyen", "körmozgással, a pohárhoz oldalról érkezve", "csuklómozgással, a pohár mellé, onnan oldalról hozzá", "lineáris mozgással, lassan, függőlegesen lefelé"], answer: 3, explain: "Az egyenes út kiszámítható, így a megfogó nem sodorja el a szomszédos poharakat. A tárgy közelében lassú sebesség való." },
      { level: "alap", q: "Melyik adat mondja meg a vezérlőnek, honnan mérjük a célpont számait?", options: ["a sebesség (a TCP pályasebessége)", "a gyorsulás", "a szerszám (a TCP adatai)", "a keret (koordináta-rendszer)"], answer: 3, explain: "A keret (koordináta-rendszer) adja meg, honnan és merre mérünk. A szerszám azt mondja meg, hol a TCP." },

      { level: "halado", q: "Szinkron csuklómozgásnál R1-nek 60°-ot, R2-nek 30°-ot kell fordulnia, a sebességhatáruk azonos. Mi történik?", options: ["R2 feleakkora sebességgel fordul", "R2 előbb ér célba, majd vár", "R2 ugyanakkora sebességgel fordul", "R2 csak R1 megállása után indul"], answer: 0, explain: "R1-nek kell a több idő, ő adja a tempót. R2 ugyanennyi idő alatt fele akkora szöget tesz meg, így egyszerre érkeznek." },
      { level: "halado", q: "Lineáris mozgásnál 200 mm/s sebességet írunk elő. Minek a sebessége ez?", options: ["a leggyorsabb csuklóé", "a TCP-é a pályán", "a kar végéé", "a könyökcsuklóé"], answer: 1, explain: "Lineáris és körmozgásnál a TCP pályasebességét adjuk meg. A kar vége (ahová a szerszámot szereljük) ettől eltérő sebességgel is mozoghat, ha a szerszám közben átfordul." },
      { level: "halado", q: "Egy robot a P1 pontban áll. Milyen pontokat kell a körmozgás utasításában megadni?", options: ["a kör középpontját és a végpontot", "a kezdőpontot és a segédpontot", "a segédpontot és a végpontot", "a kezdőpontot és a középpontot"], answer: 2, explain: "A kezdőpont az a hely, ahol a robot áll. Ehhez jön a segédpont az íven és a végpont." },
      { level: "halado", q: "A kezdőpont (0; 0), a segédpont (50; 50), a végpont (100; 100). Mi lesz a körmozgással?", options: ["félkört ír le, 100 mm-es sugárral a pontokon át", "a segédpontnál megáll, majd onnan visszafordul", "negyedkörrel éri el a megadott végpontot", "nem hajtható végre, mert nincs ilyen kör"], answer: 3, explain: "A három pont egy egyenesen van, ezért nincs kör, amely mindhármon átmegy. A segédpontot az egyenesen kívül kell felvenni." },
      { level: "halado", q: "Hol indokolt a pontos megállás?", options: ["egy akadályt kerülő köztes pontnál", "a tárgy megfogásának pontjában", "a két asztal közti út felénél", "két összefüggő varratszakasz határán"], answer: 1, explain: "Megfogáskor a robotnak pontosan a helyén kell állnia. Köztes pontokon az átsimítás rövidebb ciklusidőt ad, a varratnál pedig a megállás látszana." },
      { level: "halado", q: "A robot egy akadály mellett felvett köztes ponton 40 mm-es sugárral átsimít. Mi igaz erre a pontra?", options: ["a robot elhalad mellette", "a robot megáll benne", "a robot kétszer érinti", "a robot kihagyja, és visszatér"], answer: 0, explain: "A zónába érve az út letér az egyenesről, és a következő pont felé fordul. A sarok levágott részén is szabad térnek kell lennie." },
      { level: "halado", q: "Csuklómozgással a robot nekiment egy oszlopnak, pedig a kezdő- és a célpont közti egyenes szabad volt. Mi a magyarázat?", options: ["a vezérlő az egyenes végén pontatlanul számolta ki a célt", "a csuklók nem egyszerre, hanem különböző időben érkeztek", "a TCP útközben görbe vonalat írt le", "a sebességet százalék helyett mm/s-ban adták meg"], answer: 2, explain: "A csuklómozgás útja általában nem egyenes, ezért a TCP tényleges útjának kell szabadnak lennie, és a kar sem ütközhet semmibe. A célpontot egyébként pontosan elérte volna." },
      { level: "halado", q: "Melyik feladatnál a legkevésbé fontos a TCP útjának alakja?", options: ["csap betolása furatba", "tömítőanyag felhordása", "egyenes varrat hegesztése", "átállás szabad térben"], answer: 3, explain: "Szabad térben csak az számít, hogy a robot gyorsan odaérjen, ezért ott csuklómozgás való. A másik háromnál az út maga a feladat része." },

      { level: "intenziv", q: "Egy lineáris mozgás kezdő- és végpontja is elérhető, a robot mégis hibával megáll útközben. Mi lehet az oka?", options: ["a pálya egy szakasza szingularitás közelében halad", "a direkt kinematikának két megoldása van", "a csuklók egyszerre indultak el", "a célpontnál átsimítás van beállítva"], answer: 0, explain: "A lineáris pálya minden pontján teljesülnie kell a feltételeknek. A szingularitás közelében a szükséges csuklósebesség túl nagy lehet. A direkt kinematika soros karnál egyértelmű." },
      { level: "intenziv", q: "Melyik karhelyzet szinguláris egy gömbcsuklós hattengelyes karnál?", options: ["a 4. tengely merőleges a 6. tengelyre", "a könyök 90 fokban be van hajlítva", "a 4. és a 6. tengely egy egyenesben van", "a szerszám függőlegesen lefelé néz"], answer: 2, explain: "Ilyenkor a 4. és a 6. tengely ugyanazt a forgatást végzi, egy mozgásirány elvész. A függőleges szerszám önmagában nem jelent szinguláris helyzetet." },
      { level: "intenziv", q: "Út 300 mm, előírt sebesség 200 mm/s, gyorsulás és lassulás 400 mm/s². Mennyi ideig tart a mozgás?", options: ["1,5 s", "2,0 s", "2,5 s", "1,0 s"], answer: 1, explain: "Gyorsítás 200 / 400 = 0,5 s, közben 50 mm; lassítás ugyanennyi. Marad 200 mm, ez 1 s. Összesen 0,5 + 1 + 0,5 = 2 s." },
      { level: "intenziv", q: "Két pont egyforma magasan, a robot két ellentétes oldalán van, mindkettő elérhető. Miért nem jut el egyikből a másikba lineáris mozgással?", options: ["a lineáris mozgás legfeljebb a kar feléig érhet el", "a két végponthoz más felhasználói keret tartozik", "a szerszám iránya lineáris mozgásnál nem tartható", "az egyenes a robot saját tengelyén vezetne át"], answer: 3, explain: "A pálya minden pontjának járhatónak kell lennie, itt viszont a robot törzse áll az egyenes útjában. Csuklómozgással a szerszám ívben kerül." },
      { level: "intenziv", q: "Egy 60 mm-es mozgás sebességprofilja háromszög. Mitől lesz rövidebb az ideje?", options: ["nagyobb gyorsulástól", "nagyobb előírt sebességtől", "másik felhasználói kerettől", "pontos megállástól"], answer: 0, explain: "Háromszögnél a robot el sem éri az előírt sebességet, ezért annak növelése nem segít. Nagyobb gyorsulással hamarabb ér a felezőpontig, és hamarabb meg is áll." },
      { level: "intenziv", q: "Mi a következménye, ha a célpontnál a karállás nincs rögzítve?", options: ["a robot a célponttól távolabb áll meg", "a TCP sebessége nullára csökken a pályán", "a könyök a várttal ellentétes oldalra kerülhet", "a szerszám adatai elvesznek a mozgás végén"], answer: 2, explain: "Ugyanahhoz a TCP-helyzethez több csuklóállás tartozhat, például könyök fent és könyök lent. Ha nem adjuk meg, melyik kell, a robot a másikat is választhatja." },
      { level: "intenziv", q: "Ragasztócsík egyenes oldallal és negyedkör alakú sarokkal, egyenletes vastagságban. Melyik beállítás a jó?", options: ["két lineáris mozgás, a sarokponton pontos megállással", "lineáris és körmozgás, azonos TCP-sebességgel, átsimítva", "két csuklómozgás, azonos százalékos sebességgel", "lineáris és körmozgás, köztük pontos megállással"], answer: 1, explain: "Az egyenletes vastagsághoz állandó TCP-sebesség kell, ezért nem állhat meg a robot az oldal és a sarok között. Megállásnál több ragasztó gyűlne össze egy helyen." }
    ],

    sources: ["docs/forras/NBXRT1HBNF.md: A1, A2, A3", "docs/forras/NBXRT1HBNF.md: G3 (R24), G4 (R25, R28, R29), G5 (R32), G6 (R37–R43), G7 (R44–R50, R73, R74), G8 (R53–R57) – jóváhagyott tankönyvi pótlás", "docs/forras/NBXRT1HBNF.md: G9 (U2, U3, U6, U7, U9–U12), G10 (V1, V2, V5–V8, V10, V11) – példák"]
  };
  window.STUDY_TOPICS["19"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
  window.STUDY_TOPICS["19"].cards.forEach(function (c) { c.q = nb(c.q); c.a = nb(c.a); });
})();
